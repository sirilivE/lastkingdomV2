'use strict';
/* The finishing touches: a sprung camera, shake and hit-stop, floating numbers, rings and range marks.
   It only reads the state of the game. Nothing here is saved, and the rules never look at it.
   Every number it uses is in polish-config.js. */
const Polish = {
  lens: null, vel: { x: 0, y: 0, z: 0, tilt: 0, yaw: 0 }, aiming: false,
  offset: { x: 0, y: 0 }, trauma: 0, phase: 0, way: [0, 1],
  hold: 0, stopped: -1e9,
  S: null, men: new Map(), walls: new Map(), carts: new Map(), seen: new WeakSet(), boom: null, boomAt: -1e9,
  PING: 850, gaits: new Map(), pool: [], pings: [], picked: new Map(), under: new Set(), taps: {}, hot: null, quiet: new WeakMap(),

  /* ---------------- the camera ---------------- */
  /* where the eye is now: it trails the camera the game has asked for */
  view() { return this.aiming || !this.lens ? Render.cam : this.lens; },
  snap() { this.lens = null; this.trauma = 0; this.offset.x = this.offset.y = 0; for (const k in this.vel) this.vel[k] = 0; },
  update(dt, dragging) {
    const cam = Render.cam, C = polishConfig.camera;
    if (!this.lens) this.lens = Object.assign({}, cam);
    const L = this.lens;
    /* turning home must go the short way round */
    if (cam.yaw !== undefined) L.yaw += Math.round((cam.yaw - L.yaw) / (Math.PI * 2)) * Math.PI * 2;
    const spring = (k, w) => {
      if (cam[k] === undefined) return;
      const x = L[k] - cam[k], v = this.vel[k], t = (v + w * x) * dt, e = Math.exp(-w * dt);
      this.vel[k] = (v - w * t) * e;
      L[k] = cam[k] + (x + t) * e;
    };
    const pan = dragging ? C.dragStiffness : C.panStiffness;
    spring('x', pan); spring('y', pan); spring('z', C.zoomStiffness); spring('tilt', C.turnStiffness); spring('yaw', C.turnStiffness);
    this.rattle(dt);
  },
  /* the camera ran into the edge of the map: let the eye go on a little, and spring back */
  bump(dx, dy) {
    const C = polishConfig.camera, w = C.panStiffness, most = C.edgeGive * w * Math.E;
    const push = (k, d) => { if (d) this.vel[k] = Math.max(-most, Math.min(most, this.vel[k] + d * w)); };
    push('x', dx); push('y', dy);
  },

  /* ---------------- shake and hit-stop ---------------- */
  /* a jolt of strength v (0 to 1), pushed away from the place it came from */
  kick(v, at) {
    const K = polishConfig.shake;
    if (!K.enabled || !K.intensity) return;
    let way = [0, 1];
    if (at) {
      const p = Render.toScreen(at.x, at.y, 0), dx = window.innerWidth / 2 - p.x, dy = window.innerHeight / 2 - p.y, l = Math.hypot(dx, dy);
      if (p.x < 0 || p.y < 0 || p.x > window.innerWidth || p.y > window.innerHeight) v *= K.offscreen;
      if (l > 1) way = [dx / l, dy / l];
    }
    if (v > this.trauma) { this.way = way; this.phase = 0; this.trauma = Math.min(1, v); }
  },
  rattle(dt) {
    const K = polishConfig.shake, o = this.offset;
    this.trauma = Math.max(0, this.trauma - dt * K.decay);
    if (!this.trauma) { o.x = o.y = 0; return; }
    this.phase += dt * K.hz * Math.PI * 2;
    const a = K.maxPixels * K.intensity * this.trauma, [x, y] = this.way, c = Math.cos(this.phase), s = 0.35 * Math.sin(this.phase * 1.7);
    o.x = a * (x * c - y * s); o.y = a * (y * c + x * s);
  },
  stop(ms, now) {
    const H = polishConfig.hitStop;
    if (!H.enabled || ms <= 0 || now - this.stopped < H.cooldownMs) return false;
    this.stopped = now; this.hold = Math.min(120, ms);
    return true;
  },
  /* of so many milliseconds just gone by, how many the battle may use */
  take(ms) { const used = Math.min(this.hold, ms); this.hold -= used; return ms - used; },

  /* ---------------- watching what happens ---------------- */
  reset(S) {
    this.S = S; this.men.clear(); this.walls.clear(); this.carts.clear(); this.picked.clear(); this.under.clear();
    this.land = S && Landscape.OF[MISSIONS[S.mi].id]; this.quiet = new WeakMap(); this.seen = new WeakSet(); this.pool.length = 0; this.pings.length = 0; this.gaits.clear(); this.hot = null; this.hold = 0; this.boom = null;
    for (const f of S.fx) this.seen.add(f);
  },
  inView(x, y) { const p = Render.toScreen(x, y, 0); return p.x > -40 && p.y > -40 && p.x < window.innerWidth + 40 && p.y < window.innerHeight + 40; },
  /* called once a frame, after the rules have moved on: compare with what was there before */
  watch(S, now) {
    const P = polishConfig.popups, H = polishConfig.hitStop, K = polishConfig.shake;
    if (S !== this.S) this.reset(S);
    let ms = 0, at = null, jolt = 0;
    const great = (p, m, j) => { if (m >= ms) { ms = m; at = p; } jolt = Math.max(jolt, j); };
    const fell = [];
    for (const f of S.fx) {
      if (this.seen.has(f)) continue;
      this.seen.add(f);
      if (f.k === 'fall') fell.push(f);
      else if (f.k === 'collapse' || f.k === 'rocks') { this.boom = f; this.boomAt = now; great(f, H.heavyMs, K.heavyKick); }
    }

    const alive = new Set();
    for (const u of S.units) {
      alive.add(u.id);
      let w = this.men.get(u.id);
      if (!w) { this.men.set(u.id, (w = { hp: u.hp, k: u.k, side: u.side, x: u.x, y: u.y, lift: 0, sum: 0, at: 0 })); continue; }
      const d = w.hp - u.hp;
      w.hp = u.hp; w.x = u.x; w.y = u.y; w.lift = Render.lift3(u);
      if (d >= P.minHit) { w.sum += d; if (d >= H.minDamage && this.inView(u.x, u.y)) great(u, H.ms, K.hitKick); }
      if (w.sum && now - w.at >= P.everyMs) this.hit('u' + u.id, w, now);
    }
    /* the last blow: the man is already gone from the list */
    for (const [id, w] of this.men) {
      if (alive.has(id)) continue;
      const i = fell.findIndex((f) => f.who === w.k && Math.hypot(f.x - w.x, f.y - w.y) < 1.5);
      if (i >= 0) {
        fell.splice(i, 1); w.sum += Math.max(0, w.hp); this.hit('u' + id, w, now);
        if (w.k === 'elephant' || w.k === 'king' || w.k === 'leader' || w.k === 'cannon' || w.k === 'mortar') great(w, H.heavyMs, K.heavyKick);
      }
      this.men.delete(id);
    }

    for (const b of S.blds) {
      const half = BUILDINGS[b.type].size / 2;
      let w = this.walls.get(b.id);
      if (!w) this.walls.set(b.id, (w = { hp: b.hp, x: b.x + half, y: b.y + half, lift: 26, side: BUILDINGS[b.type].enemy ? 1 : 0, sum: 0, at: 0, wall: true }));
      const d = w.hp - b.hp;
      w.hp = b.hp;
      /* thorns wear away by themselves: only real blows are worth a number */
      if (d >= P.minHit) { w.sum += d; if (d >= H.minDamage && this.inView(w.x, w.y)) great(w, H.ms, K.hitKick); }
      if (w.sum && now - w.at >= P.everyMs) this.hit('b' + b.id, w, now);

      /* a load set down at the store */
      const c = b.carry, was = this.carts.get(b.id);
      if (was && !was.back && c && c.back && P.resources) { const p = Sim.carrierAt(S, b); if (p) this.gain(p.x, p.y, was.g, was.n, now); }
      if (c) { if (was) { was.g = c.g; was.n = c.n; was.back = c.back; } else this.carts.set(b.id, { g: c.g, n: c.n, back: c.back }); }
      else if (was) this.carts.delete(b.id);
    }

    /* forget what has been pulled down or has fallen, so that nothing piles up over a long chapter */
    if (this.walls.size > S.blds.length + 8) for (const id of this.walls.keys()) if (!S.C.byId.has(id)) { this.walls.delete(id); this.carts.delete(id); }
    if (this.picked.size > this.men.size) for (const id of this.picked.keys()) if (!this.men.has(id)) this.picked.delete(id);

    if (this.gaits.size > 600) this.gaits.clear();

    if (ms && this.stop(ms, now)) this.kick(jolt, at);
  },

  /* ---------------- floating numbers, from a small pool that is used over and over ---------------- */
  pop(key, x, y, h, n, word, col, size, now) {
    const P = polishConfig.popups;
    if (!P.enabled) return;
    let q = key && this.pool.find((p) => p.on && p.key === key && now - p.born < P.mergeMs);
    if (q) { if (n !== null) q.n += n; }
    else {
      q = this.pool.find((p) => !p.on);
      if (!q) {
        if (this.pool.length < P.max) this.pool.push((q = {}));
        else q = this.pool.reduce((a, b) => (a.born < b.born ? a : b));
      }
      q.on = true; q.key = key; q.n = n; q.born = now;
    }
    q.x = x; q.y = y; q.h = h; q.col = col; q.size = size;
    q.text = q.n === null ? word : (word ? '+' : '−') + Math.max(1, Math.round(q.n)) + (word ? ' ' + word : '');
  },
  hit(key, w, now) {
    const P = polishConfig.popups, n = w.sum;
    w.sum = 0; w.at = now;
    if (!P.damage || !this.inView(w.x, w.y)) return;
    this.pop(key, w.x, w.y, (w.wall ? w.lift : 40 + w.lift), n, '', w.side === 1 ? (w.wall ? '#ffc27a' : '#fff1c4') : '#ff8a70', n >= polishConfig.hitStop.minDamage ? 19 : 14, now);
  },
  gain(x, y, g, n, now) {
    if (n < 1 || !this.inView(x, y)) return;
    this.pop('g' + g + Math.round(x) + ',' + Math.round(y), x, y, 46, n, I18n.t(GOODS[g].n), GOODS[g].c, 14, now);
  },
  /* words the rules want shown over a place */
  say(x, y, text, col) { this.pop('t' + Math.round(x) + ',' + Math.round(y), x, y, 58, null, text, col, 17, performance.now()); },
  numbers(g, place, now) {
    const P = polishConfig.popups;
    g.textAlign = 'center';
    for (const q of this.pool) {
      if (!q.on) continue;
      const k = Math.max(0, (now - q.born) / P.lifeMs);
      if (k >= 1) { q.on = false; continue; }
      const p = place(q.x, q.y, q.h);
      if (!p) continue;
      const x = Math.round(p.x), y = Math.round(p.y - P.rise * (1 - (1 - k) * (1 - k)));
      g.globalAlpha = k > 0.65 ? (1 - k) / 0.35 : 1;
      g.font = 'bold ' + Math.round(q.size * (1 + 0.5 * Math.max(0, 1 - k * 7))) + 'px "Senkadagala", "LK Sinhala", serif';
      g.lineWidth = 3.5; g.strokeStyle = '#1a0a04'; g.strokeText(q.text, x, y);
      g.fillStyle = q.col; g.fillText(q.text, x, y);
    }
    g.globalAlpha = 1;
  },

  /* ---------------- small answers to the hand ---------------- */
  tap(code) { this.taps[code] = performance.now(); },
  held(keys) {
    const now = performance.now(), out = Object.assign({}, keys);
    for (const c in this.taps) if (now - this.taps[c] < polishConfig.input.tapMs) out[c] = true;
    return out;
  },
  touch(u) { if (u) this.hot = { id: u.id, at: performance.now() }; },
  /* the man who was under the pointer a moment ago */
  recent(S, e, side) {
    const I = polishConfig.input, h = this.hot;
    if (!h || performance.now() - h.at > I.graceMs) return null;
    const u = S.units.find((q) => q.id === h.id);
    if (!u || (side !== undefined && u.side !== side)) return null;
    const p = Render.unitScreen(u);
    return Math.hypot(p.x - e.clientX, p.y - e.clientY) < I.graceRadius ? u : null;
  },
  ping(x, y, attack) { this.pings.push({ x, y, attack, born: performance.now() }); if (this.pings.length > 8) this.pings.shift(); },
  cursor(cv, S, v, panning) {
    let c = '';
    if (panning) c = 'grabbing';
    else if (!v.build && !v.demolish && !v.pick && !v.hoverA) {
      const u = v.hoverU && S.units.find((q) => q.id === v.hoverU);
      if (u && u.side === 1 && v.sel.size) c = this.ATTACK;
      else if (u || v.hoverB) c = 'pointer';
    }
    if (cv.style.cursor !== c) cv.style.cursor = c;
  },
  ATTACK: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'28\' height=\'28\' fill=\'none\'%3E%3Cg stroke=\'%23000\' stroke-width=\'4.5\'%3E%3Ccircle cx=\'14\' cy=\'14\' r=\'8\'/%3E%3Cpath d=\'M14 1v8M14 19v8M1 14h8M19 14h8\'/%3E%3C/g%3E%3Cg stroke=\'%23ff5a3c\' stroke-width=\'2\'%3E%3Ccircle cx=\'14\' cy=\'14\' r=\'8\'/%3E%3Cpath d=\'M14 2v6M14 20v6M2 14h6M20 14h6\'/%3E%3C/g%3E%3C/svg%3E") 14 14, crosshair',

  /* ---------------- what a man is doing, for the two pictures ---------------- */
  /* 0 to 1 as a slow, hard blow is about to fall */
  windup(S, u) {
    const W = polishConfig.windup;
    if (u.moving || u.swing === undefined || !(u.cd > 0) || u.cd * 1000 > W.ms || !W.kinds.includes(u.k)) return 0;
    return S.t - u.swing > UNITS[u.k].cd + 0.7 ? 0 : 1 - u.cd * 1000 / W.ms;
  },
  /* a ring just chosen starts wide and closes in */
  grow(id, chosen, now) {
    if (!chosen) { this.picked.delete(id); return 1; }
    let t = this.picked.get(id);
    if (t === undefined) this.picked.set(id, (t = now));
    const k = Math.min(1, (now - t) / 170);
    return 1 + 0.55 * (1 - k) * (1 - k);
  },
  /* who the box being dragged would take */
  boxed(S, v) {
    this.under.clear();
    const b = v.box;
    if (!b) return;
    for (const u of S.units) { if (u.side !== 0) continue; const p = Render.unitScreen(u); if (p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1) this.under.add(u.id); }
  },
  rim(u, v) {
    const R = polishConfig.rim;
    if (v.sel.has(u.id)) return [1, 0.82, 0.3, R.selected];
    if (v.hoverU === u.id || this.under.has(u.id)) return u.side === 1 ? [1, 0.35, 0.25, R.hover] : [1, 0.97, 0.85, R.hover];
    return !R.idle ? null : u.side === 1 ? [1, 0.3, 0.2, R.idle] : [0.55, 0.8, 1, R.idle];
  },

  /* circles on the ground: who can reach where, where an order was sent, what must be taken */
  marks(S, v, now) {
    const out = [], circle = (x, y, r, col, fill, edge, spin) => out.push({ x, y, r, col, fill, edge, spin: spin || 0 });
    const GOLD = [1, 0.84, 0.35], RED = [1, 0.33, 0.24], GREEN = [0.55, 0.95, 0.45], R = polishConfig.rings;
    const chosen = v.selB && S.C.byId.get(v.selB);
    if (chosen && BUILDINGS[chosen.type].range) circle(chosen.x + 0.5, chosen.y + 0.5, Sim.towerStats(chosen).range, GOLD, 0.16, 0.85);
    if (v.build && v.hover && BUILDINGS[v.build].range) circle(v.hover.x + 0.5, v.hover.y + 0.5, BUILDINGS[v.build].range, GOLD, 0.16, 0.85);
    /* one man chosen shows his reach; a company shows one circle for each kind of weapon in it */
    const kinds = new Set();
    for (const u of S.units) {
      if (!v.sel.has(u.id) || u.moving || Sim.reach(u) < 2 || kinds.has(u.k) || kinds.size >= R.ranged) continue;
      kinds.add(u.k);
      circle(u.x, u.y, Sim.reach(u), GOLD, v.sel.size === 1 ? 0.1 : 0, v.sel.size === 1 ? 0.8 : 0.45);
    }
    const foe = v.hoverU && S.units.find((q) => q.id === v.hoverU && q.side === 1);
    if (foe) {
      if (UNITS[foe.k].range >= 2) circle(foe.x, foe.y, UNITS[foe.k].range, RED, 0.08, 0.6);
      if (v.sel.size) circle(foe.x, foe.y, 0.75, RED, 0.18, 0.95, now / 260);
    }
    if (R.objectives) {
      const beat = (now / 900) % 1;
      for (const g of MISSIONS[S.mi].goals || []) {
        if ((g.s || 1) > S.stage) continue;
        const type = g.k === 'destroy' ? g.type : g.k === 'relic' || g.k === 'reach' ? 'camp' : null;
        if (!type) continue;
        for (const b of S.blds) if (b.type === type) { const s = BUILDINGS[type].size; circle(b.x + s / 2, b.y + s / 2, s * (0.72 + beat * 0.3), g.k === 'destroy' ? RED : GOLD, 0, 0.9 * (1 - beat * 0.7), now / 900); }
      }
    }
    for (let i = this.pings.length - 1; i >= 0; i--) {
      const q = this.pings[i], k = (now - q.born) / this.PING;
      if (k >= 1) { this.pings.splice(i, 1); continue; }
      /* two rings spread where the arrow strikes */
      for (const late of [0.25, 0.48]) { const j = (k - late) / 0.5; if (j > 0 && j < 1) circle(q.x, q.y, 0.2 + j * 0.75, q.attack ? RED : GREEN, 0.14 * (1 - j), 0.95 * (1 - j)); }
    }
    return out;
  },
  /* the same circles in the 3D picture */
  ground3(S, v, now) {
    const flat = (inner, outer) => (m) => {
      for (let i = 0; i < 64; i++) {
        const a = i / 64 * 6.2832, b = (i + 1) / 64 * 6.2832, p = (r, t) => [Math.cos(t) * r, 0, Math.sin(t) * r];
        if (inner) m.quad(p(inner, a), p(inner, b), p(outer, b), p(outer, a), '#ffffff', 2); else m.tri([0, 0, 0], p(outer, b), p(outer, a), '#ffffff', 2);
      }
    };
    for (const c of this.marks(S, v, now)) {
      const X = c.x * T, Z = c.y * T, r = c.r * T, [cr, cg, cb] = c.col;
      if (c.fill > 0.004) GL3.add(GL3.mesh('pl:disc', flat(0, 1)), M4.trs(X, 2.2, Z, 0, 0, 0, r, 1, r), [cr, cg, cb, c.fill], true);
      /* the line round it keeps much the same thickness however wide the circle */
      const thin = c.r > 2.5 ? 'pl:wide' : 'pl:small';
      GL3.add(GL3.mesh(thin, flat(c.r > 2.5 ? 0.988 : 0.86, 1)), M4.trs(X, 2.6, Z, c.spin, 0, 0, r, 1, r), [cr, cg, cb, Math.min(0.95, c.edge)], true);
    }
  },

  /* ---------------- flat on top of the picture ---------------- */
  /* where an order was given an arrow drops on the spot, and a pennant waves where the chosen men are bound */
  orders(g, S, v, place, now) {
    g.lineJoin = 'round';
    for (const q of this.pings) {
      const k = (now - q.born) / this.PING;
      if (k < 0 || k >= 1) continue;
      const p = place(q.x, q.y, 0);
      if (!p) continue;
      /* it falls, strikes, and hops once before it is gone */
      const lift = k < 0.3 ? 44 * (1 - (k / 0.3) ** 2) : Math.abs(Math.sin((k - 0.3) / 0.45 * Math.PI)) * 11 * Math.max(0, 1 - k);
      const y = p.y - 6 - lift;
      g.globalAlpha = k > 0.72 ? (1 - k) / 0.28 : 1;
      g.beginPath();
      g.moveTo(p.x, y); g.lineTo(p.x - 11, y - 13); g.lineTo(p.x - 4.5, y - 13); g.lineTo(p.x - 4.5, y - 26); g.lineTo(p.x + 4.5, y - 26); g.lineTo(p.x + 4.5, y - 13); g.lineTo(p.x + 11, y - 13);
      g.closePath();
      g.lineWidth = 3; g.strokeStyle = '#1a0d04'; g.stroke();
      g.fillStyle = q.attack ? '#ff5a3c' : '#9be86a'; g.fill();
      g.globalAlpha = 1;
    }
    if (!v.sel.size) return;
    const spots = [], most = polishConfig.rings.flags;
    /* men bound for nearly the same place share one pennant */
    const mark = (x, y, col) => {
      const s = spots.find((o) => o.col === col && Math.hypot(o.x - x, o.y - y) < 4);
      if (s) { s.n++; s.x += (x - s.x) / s.n; s.y += (y - s.y) / s.n; } else if (spots.length < most) spots.push({ x, y, col, n: 1 });
    };
    for (const u of S.units) {
      if (!v.sel.has(u.id) || u.up) continue;
      const o = u.order;
      if (u.stance === 'patrol' && u.patrol) { mark(u.patrol.a.x, u.patrol.a.y, '#6fc3ff'); mark(u.patrol.b.x, u.patrol.b.y, '#6fc3ff'); }
      else if (u.moving && o && !o.a && !o.up && o.x !== undefined) mark(o.x, o.y, '#e9b93a');
    }
    for (const s of spots) {
      const p = place(s.x, s.y, 0);
      if (p) this.pennant(g, p.x, p.y, s.col, now);
    }
  },
  pennant(g, x, y, col, now) {
    const wave = (t) => Math.sin(now / 190 - t * 4.2) * 3 * t;
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y, 8, 3.5, 0, 0, Math.PI * 2); g.fill();
    g.lineWidth = 3.5; g.strokeStyle = '#2a1608'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 34); g.stroke();
    g.beginPath(); g.moveTo(x + 1, y - 34);
    for (let i = 1; i <= 6; i++) { const t = i / 6; g.lineTo(x + 1 + t * 22, y - 34 + t * 7 + wave(t)); }
    for (let i = 6; i >= 0; i--) { const t = i / 6; g.lineTo(x + 1 + t * 22, y - 20 - t * 7 + wave(t)); }
    g.closePath();
    g.fillStyle = col; g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#2a1608'; g.stroke();
    g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(x, y - 35.5, 2.6, 0, Math.PI * 2); g.fill();
  },

  /* ---------------- walking ---------------- */
  /* each walker is followed, so that the feet keep time with the ground he covers (read only) */
  gait(key, x, y, t) {
    let q = this.gaits.get(key);
    if (!q) { this.gaits.set(key, q = { x, y, d: (this.gaits.size * 0.37) % 1, moved: -1e9, h: null, at: 0 }); return q; }
    const far = Math.hypot(x - q.x, y - q.y);
    if (far > 0.0005) {
      if (far < 1.5) { q.d += far / polishConfig.walk.stride; q.moved = t; } /* further than that is not a step */
      q.x = x; q.y = y;
    }
    return q;
  },
  /* 0 if he is not getting anywhere, else a pose from 10 to 25: sixteenths of the way through a pair of steps */
  walkPose(key, x, y, t) {
    const q = this.gait(key, x, y, t);
    if (t - q.moved > 0.3) return 0;
    const n = polishConfig.walk.frames;
    return 10 + Math.floor((q.d % 1) * n) * (16 / n);
  },
  /* the flat picture has four moments: 3 to 6 */
  walkStep(key, x, y, t) {
    const q = this.gait(key, x, y, t);
    return t - q.moved > 0.3 ? 0 : 3 + Math.floor((q.d % 1) * 4);
  },
  /* a man turns to his new heading instead of jumping to it */
  face(key, dir, now) {
    const q = this.gaits.get(key);
    if (!q) return dir;
    if (q.h === null) q.h = dir;
    else {
      const d = dir - q.h, dt = Math.min(0.1, Math.max(0, now - q.at) / 1000);
      q.h += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-polishConfig.walk.turnRate * dt));
    }
    q.at = now;
    return q.h;
  },

  box(g, b) {
    const w = b.x1 - b.x0, h = b.y1 - b.y0, c = Math.min(14, w / 2, h / 2);
    g.fillStyle = 'rgba(255,230,150,.10)'; g.fillRect(b.x0, b.y0, w, h);
    g.lineWidth = 1; g.strokeStyle = 'rgba(255,233,160,.6)'; g.strokeRect(b.x0, b.y0, w, h);
    g.lineWidth = 3; g.strokeStyle = '#ffe9a0'; g.beginPath();
    for (const [x, y, dx, dy] of [[b.x0, b.y0, 1, 1], [b.x1, b.y0, -1, 1], [b.x0, b.y1, 1, -1], [b.x1, b.y1, -1, -1]]) { g.moveTo(x + dx * c, y); g.lineTo(x, y); g.lineTo(x, y + dy * c); }
    g.stroke();
    if (this.under.size) { g.font = 'bold 14px "Senkadagala", "LK Sinhala", serif'; g.textAlign = 'right'; g.lineWidth = 3; g.strokeStyle = '#000c'; g.strokeText(this.under.size, b.x1, b.y0 - 5); g.fillStyle = '#ffe9a0'; g.fillText(this.under.size, b.x1, b.y0 - 5); }
  },


};
