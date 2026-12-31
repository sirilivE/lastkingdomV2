'use strict';
/* The loop, the mouse and keys, and saving. */
const Game = {
  S: null,
  view: { sel: new Set(), selB: null, build: null, hover: null, box: null, why: null },
  speed: 1,
  paused: false,
  inMenu: true,
  opts: { diff: 'normal', lang: 'en', sound: true, vol: 5, voice: true, unlocked: 0 },
  keys: {},
  lastFrame: 0,
  uiT: 0,
  saveT: 0,

  store(k, v) { try { localStorage.setItem('lsk2_' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  load(k) { try { return JSON.parse(localStorage.getItem('lsk2_' + k)); } catch (e) { return null; } },

  boot() {
    Object.assign(this.opts, this.load('opts') || {});
    I18n.set(this.opts.lang);
    Audio2.on = this.opts.sound;
    Audio2.vol = this.opts.vol;
    Advisor.muted = !this.opts.voice;
    Object.assign(Render, View3D);
    if (!GL3.supported() || !Render.init($('game'))) { UI.screen('<h1>' + ts('title') + '</h1><div class="rule"></div><p>' + ts('noGl') + '</p>', 'title'); return; }
    Deck.paint();
    ['pause', 'go1', 'go2', 'go3'].forEach((n, v) => { document.querySelector('#speed [data-v="' + v + '"]').innerHTML = Icons.svg(n); });
    document.querySelector('#speed [data-act="save"]').innerHTML = Icons.svg('book');
    document.querySelector('#scribe .face').innerHTML = Advisor.FACE;
    document.body.classList.add('three');
    this.input();
    this.migrate();
    Peek.init();
    Plates.load();
    /* a small town behind the title */
    this.begin(MISSIONS.length - 1, true);
    this.showMenu();
    requestAnimationFrame((t) => this.frame(t));
  },

  /* the lessons went in before the first chapter: what was saved or unlocked under the old numbering moves up one */
  migrate() {
    const s = this.load('save');
    if (s && s.v === 3) { s.mi += 1; s.v = 4; this.store('save', s); }
    if (!this.opts.lessons) { if (this.opts.unlocked > 0) this.opts.unlocked += 1; this.opts.lessons = 1; this.store('opts', this.opts); }
    /* and again when the chapter of the Paththirippuwa went in before the angam schools */
    const at = MISSIONS.findIndex((q) => q.id === 'octagon'), t = this.load('save');
    if (t && t.v === 4) { if (t.mi >= at) t.mi += 1; t.v = 5; this.store('save', t); }
    if (!this.opts.octagon) { if (this.opts.unlocked >= at) this.opts.unlocked += 1; this.opts.octagon = 1; this.store('opts', this.opts); }
  },

  showMenu() {
    this.inMenu = true;
    Advisor.hush(); Advisor.close(); Foe.close();
    document.body.classList.add('menuing');
    const save = this.load('save');
    UI.menu(save && save.v === 5 && MISSIONS[save.mi] ? save : null, this.opts);
  },

  begin(mi, backdrop, saved) {
    this.S = saved ? Sim.attach(saved) : Sim.create(mi, this.opts.diff);
    if (saved) { Sim.placeStore(this.S); Sim.placeKing(this.S); Sim.mendOmen(this.S); }
    this.view.sel = new Set(); this.view.selB = null; this.view.selA = null; this.view.hoverA = null; this.view.pop = false; this.view.calls = []; this.view.say = null;
    Foe.reset(this.S); this.view.build = null; this.view.box = null; this.view.why = null; this.view.demolish = false;
    this.speed = 1; this.paused = false;
    this.glide = null; this.view.hoverB = null;
    Render.mini = null;
    this.home();
    Polish.snap(); Polish.reset(this.S);
    UI.reset();
    if (backdrop) return;
    if (!MISSIONS[this.S.mi].lesson) UI.after('narrator', STR.mapHint);
    this.inMenu = false;
    document.body.classList.remove('menuing');
    UI.screen(null);
    this.speedButtons();
  },

  home() { const P = this.S.C.map.palace; Render.centre(P.x + 1.5, P.y + 3); Render.cam.z = window.innerWidth < 1100 ? 0.95 : 1.15; Render.home(); },

  save() {
    if (!this.S || this.inMenu || this.S.over) return false;
    const S = this.S, copy = Object.assign({}, S, { msgs: [], sfx: [], fx: [], cues: [] });
    return this.store('save', copy);
  },

  setLang(l) { this.opts.lang = l; I18n.set(l); this.store('opts', this.opts); UI.last = {}; this.speedButtons(); },

  speedButtons() {
    for (const b of document.querySelectorAll('#speed button[data-v]')) b.classList.toggle('on', this.paused ? b.dataset.v === '0' : Number(b.dataset.v) === this.speed);
    this.soundPanel();
  },

  /* the little box under the drum: louder, softer, silent */
  soundPanel() {
    const on = this.opts.sound, v = this.opts.vol;
    $('soundBtn').innerHTML = Icons.svg(on ? 'drum' : 'mute');
    $('soundBtn').classList.toggle('off', !on);
    $('soundBtn').title = ts('sound');
    $('volTitle').textContent = ts('musicVol') + ' · ' + (on ? v * 10 + '%' : ts('muted'));
    $('volBar').innerHTML = Array.from({ length: 10 }, (_, i) => '<i class="' + (i < v && on ? 'lit' : '') + '" style="height:' + (6 + i * 1.6) + 'px"></i>').join('');
    $('muteBtn').innerHTML = Icons.svg(on ? 'mute' : 'drum') + ' ' + ts(on ? 'mute' : 'unmute');
    const talks = this.opts.voice, label = ts(talks ? 'voiceOff' : 'voiceOn');
    $('voiceBtn').innerHTML = Icons.svg(talks ? 'mute' : 'drum') + ' ' + label;
    /* and a button on the man himself */
    $('scribeMute').innerHTML = Icons.svg(talks && on ? 'drum' : 'mute');
    $('scribeMute').title = label;
  },

  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    const elapsed = now - this.lastFrame;
    if (elapsed < 31) return; /* about 30 frames a second is plenty, and kind to old machines */
    this.lastFrame = now;
    const dt = Math.min(0.1, elapsed / 1000), S = this.S;
    if (!S) return;

    const menuOpen = !$('screen').classList.contains('hidden');
    Polish.update(dt, this.dragging);
    if (!this.inMenu && !menuOpen) {
      this.scroll(dt);
      this.follow(dt);
      if (!this.paused && !S.pending.length && !S.over) {
        /* after a great blow the battle holds its breath for an instant */
        let left = Math.min(0.1, Polish.take(elapsed) / 1000) * this.speed;
        while (left > 1e-4) { const h = Math.min(0.05, left); Sim.step(S, h); left -= h; if (S.over || S.pending.length) break; }
        this.saveT += dt;
        if (this.saveT > 30) { this.saveT = 0; this.save(); }
      }
    } else if (this.inMenu) Render.sway(now);
    if (!this.inMenu) Polish.watch(S, now);

    for (const k of S.sfx.splice(0)) if (!this.inMenu) Audio2.play(k);
    for (const c of S.cues.splice(0)) if (!this.inMenu) this.cue(S, c);
    if (!this.inMenu) Foe.tick();
    Weather.tick(S, now);
    const O = !this.inMenu && S.omen;
    Audio2.war = !this.inMenu && S.units.some((u) => u.side === 1 && !u.hold);
    Audio2.assault = Audio2.war && S.t - (S.alarm === undefined ? -99 : S.alarm) < 14;
    Audio2.rain = !this.inMenu ? Weather.rain : 0;
    Audio2.night = !this.inMenu && Scenery.hour(S)[3] > 0.5;
    Audio2.drought = !!O && O.k === 'drought';
    Audio2.rite = !!O && (O.k === 'holman' || O.k === 'avathara' || (!!O.busy && (O.busy.r === 'thovil' || O.busy.r === 'gammaduwa')));
    Audio2.festival = !this.inMenu && Scenery.parading(S) >= 0;
    Render.draw(S, this.view, now);
    Tutorial.tick(S, this.view, now);
    Cinema.tick(S, now);
    Peek.tick(S, this.view, now);
    if (this.inMenu) return;

    this.uiT += dt;
    if (this.uiT > 0.2 || S.pending.length !== this.pendingWas) {
      this.uiT = 0;
      this.pendingWas = S.pending.length;
      for (const id of this.view.sel) if (!S.units.some((u) => u.id === id)) this.view.sel.delete(id);
      if (this.view.selB && !S.C.byId.has(this.view.selB)) this.view.selB = null;
      if (this.view.selA && (this.view.sel.size || this.view.selB || this.view.build || this.view.demolish || !this.animals().some((a) => a.id === this.view.selA))) this.view.selA = null;
      UI.frame(S, this.view);
      Advisor.tick(S);
      Render.minimap(S, $('mini'));
    }
    if (S.over && !menuOpen) this.finish();
  },

  /* something the rules want shown */
  cue(S, c) {
    if (c.k === 'foe') Foe.hear(S, c.t);
    else if (c.k === 'callout') this.view.calls.push({ x: c.x, y: c.y, text: I18n.t(c.t), until: performance.now() + 2600 });
    else if (c.k === 'raid') Advisor.note('raid');
    else if (c.k === 'shake') Polish.kick(c.v, performance.now() - Polish.boomAt < 250 ? Polish.boom : null);
    else if (c.k === 'float') Polish.say(c.x, c.y, I18n.t(c.t), c.c);
    else if (c.k === 'ambush') Polish.say(c.x, c.y, I18n.t(['Ambush!', 'සැඟවුම් ප්‍රහාරය!']), '#b6f27a');
  },

  /* the men answer in the words of their own kind: the most numerous among those chosen speaks for all */
  reply(act) {
    const picked = this.S.units.filter((u) => this.view.sel.has(u.id) && u.k !== 'relic');
    if (!picked.length) return;
    const n = {};
    for (const u of picked) n[u.k] = (n[u.k] || 0) + 1;
    /* the newer kinds answer in the voice of their nearest fellows */
    const k = Object.keys(n).sort((a, b) => n[b] - n[a])[0], v = { horse: 'spear', guard: 'swordsman', mace: 'swordsman', vedda: 'archer', rebtorch: 'spear' }[k] || k;
    const key = LINES['u_' + v + '_' + act] ? 'u_' + v + '_' + act : 'u_' + v + '_go';
    if (!LINES[key]) return;
    this.view.say = { id: picked.find((u) => u.k === k).id, text: I18n.t(LINES[key]), until: performance.now() + 1900 };
    Advisor.bark(key);
  },

  finish() {
    const S = this.S;
    if (S.over === 'win' && S.mi + 1 > this.opts.unlocked) { this.opts.unlocked = Math.min(S.mi + 1, MISSIONS.length - 2); this.store('opts', this.opts); }
    try { localStorage.removeItem('lsk2_save'); } catch (e) { /* storage may be shut */ }
    /* keep the best showing of every chapter won, and remember what it was before this one */
    const best = this.load('best') || {}, id = MISSIONS[S.mi].id, was = best[id] || null;
    if (S.over === 'win' && !MISSIONS[S.mi].endless) {
      const now = { score: Sim.score(S), seals: Sim.seals(S).filter(Boolean).length, t: Math.floor(S.t) };
      if (!was || now.score > was.score) { best[id] = now; this.store('best', best); }
    }
    UI.end(S, was);
  },

  scroll(dt) {
    const k = Polish.held(this.keys), v = 620 * dt;
    let x = (k.KeyD || k.ArrowRight ? v : 0) - (k.KeyA || k.ArrowLeft ? v : 0), y = (k.KeyS || k.ArrowDown ? v : 0) - (k.KeyW || k.ArrowUp ? v : 0);
    /* pushing the pointer against the edge of the screen slides the map, as in the old strategy games */
    const M = this.mouse;
    if (M && !this.dragging && !x && !y) {
      const E = 14;
      x = M.x < E ? -v : M.x > window.innerWidth - E ? v : 0;
      y = M.y < E ? -v : M.y > window.innerHeight - E ? v : 0;
    }
    if (x || y) { this.glide = null; Render.move(x, y); }
    const turn = (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0);
    const tip = (k.PageUp ? 1 : 0) - (k.PageDown ? 1 : 0);
    if (turn || tip) Render.rotate(turn * dt * 1.7, tip * dt * 0.8);
  },

  /* take the player to where a rite is being done, and bring them back after */
  watch(O, stay) {
    const from = Object.assign(Render.snap(), { z: Render.cam.z, tilt: Render.cam.tilt, yaw: Render.cam.yaw });
    const b = O.b ? this.S.C.byId.get(O.b) : null, half = b ? BUILDINGS[b.type].size / 2 : 1.5;
    const open = Scenery.inOpen(O.busy && O.busy.r);
    const [x, y] = open ? Scenery.stage(this.S) : [O.x, O.y + half + 0.9];
    Render.centre(x, y - (open ? 0.7 : 0)); /* a little high, clear of the card above */
    /* face the ceremony from the front, whichever way the view had been turned */
    const yaw = from.yaw === undefined ? undefined : Math.PI / 4 + Math.round((from.yaw - Math.PI / 4) / (Math.PI * 2)) * Math.PI * 2;
    const to = Object.assign(Render.snap(), { z: 2.3, tilt: open ? 0.04 : -0.04, yaw: open ? yaw : from.yaw });
    Render.restore(from);
    this.glide = { to, back: this.glide && !this.glide.leaving ? this.glide.back : from, born: O.born, stay: !!stay, wait: 2.5 };
  },
  follow(dt) {
    const G = this.glide;
    if (!G) return;
    const O = this.S.omen, cam = Render.cam;
    if (!G.stay && !(O && O.born === G.born && O.busy) && (G.wait -= dt) <= 0) { G.to = G.back; G.stay = true; G.leaving = true; }
    const k = 1 - Math.exp(-dt * 3.2);
    let far = 0;
    for (const p of ['x', 'y', 'z', 'tilt', 'yaw']) {
      if (G.to[p] === undefined || cam[p] === undefined) continue;
      cam[p] += (G.to[p] - cam[p]) * k;
      far = Math.max(far, Math.abs(G.to[p] - cam[p]) / (p === 'x' || p === 'y' ? 1 : 0.2));
    }
    if (G.stay && far < 0.05) this.glide = null;
  },

  /* ---------------- pointer ---------------- */
  tileAt(e) { const p = Render.toTile(e.clientX, e.clientY); return { x: Math.floor(p.x), y: Math.floor(p.y), fx: p.x, fy: p.y }; },

  unitAt(e, side) {
    let best = null, bd = 22 * Math.max(1, Render.cam.z);
    for (const u of this.S.units) {
      if (side !== undefined && u.side !== side) continue;
      const p = Render.unitScreen(u);
      const d = Math.hypot(p.x - e.clientX, p.y - e.clientY);
      if (d < bd) { bd = d; best = u; }
    }
    return best;
  },

  buildingAt(e) { return Render.pickBuilding(this.S, e.clientX, e.clientY); },

  animals() { return Scenery.animals(this.S, performance.now()); },

  /* the beast under the pointer: its size on the screen decides how near is near enough */
  animalAt(e) {
    let best = null, bd = 1;
    for (const a of this.animals()) {
      const p = Render.animalScreen(a), d = Math.hypot(p.x - e.clientX, p.y - e.clientY) / p.r;
      if (d < bd) { bd = d; best = a; }
    }
    return best;
  },

  /* a canal is laid square by square from where the pointer last was, so that it has no gaps */
  layLine(type, x, y) {
    const S = this.S, to = { x, y };
    let cx = this.lineAt ? this.lineAt.x : x, cy = this.lineAt ? this.lineAt.y : y, ok = true;
    for (let i = 0; i < 80; i++) {
      const id = S.C.occ[cy * N + cx], q = id ? S.C.byId.get(id) : null;
      if (!q || q.type !== type) ok = Sim.place(S, type, cx, cy);
      if (cx === x && cy === y) break;
      if (Math.abs(x - cx) >= Math.abs(y - cy)) cx += Math.sign(x - cx); else cy += Math.sign(y - cy);
    }
    this.lineAt = to;
    this.view.why = ok === true ? null : ok;
    UI.last.info = null;
  },

  tryBuild(e) {
    const t = this.tileAt(e), type = this.view.build, s = BUILDINGS[type].size;
    const x = t.x - ((s - 1) >> 1), y = t.y - ((s - 1) >> 1);
    if (BUILDINGS[type].line) { this.layLine(type, x, y); return; }
    const ok = Sim.place(this.S, type, x, y);
    this.view.why = ok === true ? null : ok;
    if (ok !== true) return;
    UI.last.info = null;
    /* one click, one building; Shift keeps the tool in hand, and walls are laid in lines */
    if (!e.shiftKey && type !== 'wall' && type !== 'thorn') { this.view.build = null; this.view.hover = null; }
  },

  /* the delete tool: one click takes down whatever stands there */
  setDemolish(on) {
    const v = this.view;
    v.demolish = on; v.build = null; v.hover = null; v.why = null; v.pick = null;
    if (on) { v.sel = new Set(); v.selB = null; }
    document.body.classList.toggle('demolishing', on);
    UI.last.info = null; UI.last.strip = null;
  },
  pullDown(b) {
    if (!b) return;
    if (!Sim.demolish(this.S, b.id)) UI.after('narrator', STR.noDelete);
    this.view.hoverB = null; UI.last.info = null;
  },

  rightClick(e) {
    const v = this.view, S = this.S;
    if (v.demolish) { this.setDemolish(false); return; }
    if (v.build) { v.build = null; v.why = null; return; }
    if (v.pick) { v.pick = null; return; }
    if (!v.sel.size) { v.selA = null; return; }
    const enemy = this.unitAt(e, 1) || Polish.recent(S, e, 1), b = this.buildingAt(e);
    const target = enemy ? enemy.id : b && BUILDINGS[b.type].enemy ? b.id : null;
    const t = this.tileAt(e);
    let x = t.fx, y = t.fy;
    /* bowmen and musketeers sent at a wall go up on it; the rest wait below */
    if (!target && b && Sim.WALLS[b.type] && Sim.mount(S, [...v.sel], b.id)) {
      const rest = S.units.filter((u) => v.sel.has(u.id) && !Sim.canMount(u)).map((u) => u.id), f = Sim.foot(S, b);
      if (rest.length) Sim.order(S, rest, f.x + 0.5, f.y + 0.5);
      this.reply('wall');
      return;
    }
    if (b && b.type === 'camp') { x = b.x + 1; y = b.y + 2.4; }
    Sim.order(S, [...v.sel], x, y, target);
    this.reply(target ? 'attack' : 'go');
    if (!target) S.fx.push({ k: 'dust', x, y, t: 0, d: 0.35 });
    const mark = enemy || (target ? { x: b.x + BUILDINGS[b.type].size / 2, y: b.y + BUILDINGS[b.type].size / 2 } : { x, y });
    Polish.ping(mark.x, mark.y, !!target);
  },

  input() {
    const cv = $('game'), v = this.view;
    let down = null, drag = null;
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('mousedown', (e) => {
      if (this.inMenu) return;
      e.preventDefault();
      if (document.activeElement) document.activeElement.blur();
      down = { x: e.clientX, y: e.clientY, b: e.button, at: Render.snap(), last: e.clientX, lastY: e.clientY, t: performance.now() };
      drag = null;
      this.dragging = true;
      this.glide = null;
      this.lineAt = null;
      if (e.button === 0 && v.pick === 'patrol') {
        const t = this.tileAt(e);
        Sim.patrol(this.S, [...v.sel], t.fx, t.fy);
        this.S.fx.push({ k: 'dust', x: t.fx, y: t.fy, t: 0, d: 0.5 });
        Polish.ping(t.fx, t.fy, false);
        v.pick = null; down.used = true; UI.last.info = null;
        return;
      }
      if (e.button === 0 && v.build) { down.used = true; this.tryBuild(e); }
      else if (e.button === 0 && v.demolish) { down.used = true; this.pullDown(this.buildingAt(e)); }
    });
    window.addEventListener('mousemove', (e) => {
      if (this.inMenu) return;
      this.mouse = e.target.closest && e.target.closest('button, select, input, #mini, #dialog, #soundbox, #timeline, #quest, #cinema, #coach') ? null : { x: e.clientX, y: e.clientY };
      v.hoverB = !v.build && this.S && e.target === cv ? (this.buildingAt(e) || {}).id : null;
      const t = this.tileAt(e);
      if (v.build) { const s = BUILDINGS[v.build].size; v.hover = { x: t.x - ((s - 1) >> 1), y: t.y - ((s - 1) >> 1) }; }
      v.hoverU = !v.build && this.S ? (this.unitAt(e) || {}).id : null;
      v.hoverA = !v.build && !v.demolish && this.S && e.target === cv && !v.hoverU ? (this.animalAt(e) || {}).id : null;
      if (v.hoverA) v.hoverB = null; /* the beast, not the ground it stands on */
      document.body.classList.toggle('onbeast', !!v.hoverA);
      if (v.hoverU) Polish.touch({ id: v.hoverU });
      if (this.S) Polish.cursor(cv, this.S, v, down && (drag === 'pan' || drag === 'turn'));
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6;
      /* with no fighters there is nothing to draw a box round, so the left button drags the map too */
      if (moved && !drag) drag = down.b === 0 ? (!v.build && !down.used && !this.S.units.some((u) => u.side === 0 && u.k !== 'king') ? 'pan' : 'box') : down.b === 1 ? 'turn' : 'pan';
      if (drag === 'turn') { Render.rotate((down.last - e.clientX) * 0.006, (e.clientY - down.lastY) * 0.004); down.last = e.clientX; down.lastY = e.clientY; return; }
      if (drag === 'pan') { Render.restore(down.at); Render.move(down.x - e.clientX, down.y - e.clientY); }
      else if (drag === 'box' && !v.build && !down.used) v.box = { x0: Math.min(down.x, e.clientX), y0: Math.min(down.y, e.clientY), x1: Math.max(down.x, e.clientX), y1: Math.max(down.y, e.clientY) };
      else if (drag === 'box' && v.build && BUILDINGS[v.build].size === 1) this.tryBuild(e); /* drag out a line of wall or thorn */
      else if (drag === 'box' && v.demolish) { const b = this.buildingAt(e); if (b && BUILDINGS[b.type].size === 1) this.pullDown(b); } /* and sweep a line away */
    });
    window.addEventListener('mouseup', (e) => {
      if (!down) return;
      const d = down;
      let dr = drag;
      down = null; drag = null;
      this.dragging = false;
      if (this.inMenu) return;
      Polish.cursor(cv, this.S, v, false);
      /* a quick press with a shaking hand is a click, not a drag */
      const I = polishConfig.input;
      if ((dr === 'box' || dr === 'pan') && !d.used && !v.build && !v.demolish && performance.now() - d.t < I.quickClickMs && Math.hypot(e.clientX - d.x, e.clientY - d.y) < I.quickClickSlop) {
        if (dr === 'pan') Render.restore(d.at);
        dr = null; v.box = null;
      }
      if (d.b === 2 && !dr) { this.rightClick(e); UI.last.info = null; return; }
      if (d.b !== 0 || v.build || v.demolish || d.used || dr === 'pan') { v.box = null; return; }
      if (v.box) {
        const b = v.box; v.box = null;
        const ids = this.S.units.filter((u) => { if (u.side !== 0) return false; const p = Render.unitScreen(u); return p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1; }).map((u) => u.id);
        v.sel = new Set(ids); v.selB = null;
        if (ids.length) this.reply('ready');
      } else {
        const u = this.unitAt(e, 0) || Polish.recent(this.S, e, 0), beast = u ? null : this.animalAt(e);
        v.selA = null;
        if (u) { if (e.shiftKey) v.sel.add(u.id); else v.sel = new Set([u.id]); v.selB = null; this.reply('ready'); }
        else if (beast) { v.sel = new Set(); v.selB = null; v.selA = beast.id; UI.last.info = null; }
        else {
          const b = this.buildingAt(e);
          v.sel = new Set(); v.selB = b ? b.id : null;
          if (b && (b.type === 'barracks' || b.type === 'angam')) UI.cat = 'army';
        }
      }
      Audio2.play('click');
    });
    /* a row of buildings too long for the screen rolls with the wheel */
    document.getElementById('tiles').addEventListener('wheel', (e) => {
      const row = e.currentTarget;
      if (row.scrollWidth <= row.clientWidth) return;
      e.preventDefault();
      row.scrollLeft += e.deltaY || e.deltaX;
    }, { passive: false });
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (this.inMenu) return;
      this.glide = null;
      Render.zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.12 : 0.89);
    }, { passive: false });

    $('mini').addEventListener('mousedown', (e) => {
      const m = $('mini'), r = m.getBoundingClientRect(), s = m.width / (N * 2);
      const px = (e.clientX - r.left) * m.width / r.width - m.width / 2, py = (e.clientY - r.top) * m.height / r.height;
      this.glide = null;
      Render.centre((px / s + 2 * py / s) / 2, (2 * py / s - px / s) / 2);
      Render.clamp();
    });

    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (!e.repeat) Polish.tap(e.code);
      if (this.inMenu || !this.S) return;
      const open = !$('screen').classList.contains('hidden');
      if (e.code === 'Escape') {
        if (open && !this.S.over) UI.screen(null);
        else if (v.pop) v.pop = false;
        else if (v.demolish) this.setDemolish(false);
        else if (v.build) { v.build = null; v.why = null; }
        else if (v.pick) v.pick = null;
        else if (v.sel.size || v.selB || v.selA) { v.sel = new Set(); v.selB = null; v.selA = null; }
        else if (!this.S.over) UI.pauseMenu();
        return;
      }
      if (open) return;
      if (e.code === 'Space') { e.preventDefault(); if (this.S.pending.length) return; this.paused = !this.paused; this.speedButtons(); }
      else if (/^Digit[123]$/.test(e.code)) { this.speed = Number(e.code[5]); this.paused = false; this.speedButtons(); }
      else if (e.code === 'KeyF') this.selectAll();
      else if (e.code === 'KeyH') this.home();
      else if (e.code === 'Delete' && v.selB) Sim.demolish(this.S, v.selB);
      else if (e.code === 'Enter' && this.S.pending.length) { const ev = MISSIONS[this.S.mi].events[this.S.pending[0]]; if (!ev.choices) this.act('answer', { v: '0' }); }
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    window.addEventListener('blur', () => { this.keys = {}; this.mouse = null; });
    document.documentElement.addEventListener('mouseleave', () => { this.mouse = null; });
    /* the map must not slide on after the pointer has gone to another part of the screen */
    document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) this.mouse = null; });
    window.addEventListener('resize', () => Render.resize());
    window.addEventListener('beforeunload', () => this.save());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });

    document.addEventListener('click', (e) => {
      Audio2.start();
      if (!e.target.closest('#soundbox, #soundBtn')) $('soundbox').classList.add('hidden');
      const b = e.target.closest('[data-act]');
      if (b && !b.disabled) this.act(b.dataset.act, b.dataset);
    });
    document.addEventListener('change', (e) => {
      const el = e.target;
      if (el.dataset.change !== 'trade') return;
      const c = this.S.caravans.find((q) => q.id === Number(el.dataset.c));
      if (!c) return;
      const o = UI.tradeState(this.S, c), k = el.dataset.k;
      o[k] = el.type === 'checkbox' ? el.checked : k === 'sellQty' || k === 'buyQty' ? Number(el.value) : el.value;
      el.blur();
      UI.last.panel = null;
    });
  },

  selectAll() {
    this.view.sel = new Set(this.S.units.filter((u) => u.side === 0 && u.k !== 'relic' && u.k !== 'king').map((u) => u.id));
    this.view.selB = null; this.view.build = null;
  },

  act(a, d) {
    const S = this.S, v = this.view;
    switch (a) {
      case 'lang': {
        const paused = !this.inMenu && !$('screen').classList.contains('hidden');
        this.setLang(d.v);
        if (paused) UI.pauseMenu(); else this.showMenu();
        break;
      }
      case 'diff': this.opts.diff = d.v; this.store('opts', this.opts); this.showMenu(); break;
      case 'menu': this.showMenu(); break;
      case 'quit': if (!S.over) this.save(); this.begin(MISSIONS.length - 1, true); this.showMenu(); break;
      case 'continue': { const s = this.load('save'); if (s) this.begin(s.mi, false, s); break; }
      case 'chapters': this.inMenu = true; document.body.classList.add('menuing'); UI.chapters(this.opts.unlocked, this.load('best') || {}); break;
      case 'brief': this.inMenu = true; document.body.classList.add('menuing'); UI.brief(Number(d.v), Number(d.p || 0)); break;
      case 'prologue': this.inMenu = true; document.body.classList.add('menuing'); UI.prologue(Number(d.v)); break;
      case 'endpage': UI.end(UI.ending[0], UI.ending[1], Number(d.v)); break;
      case 'leaders': UI.leaders(); break;
      case 'chronicle': UI.chronicle(); break;
      case 'rite': { const ok = Sim.doRite(S); if (ok === true) this.watch(S.omen); else if (ok) UI.after('narrator', STR[ok] || STR.busy); UI.last.omen = null; break; }
      case 'lookOmen': if (S.omen) { Cinema.fold(); this.watch(S.omen, true); } break;
      case 'filmSkip': Cinema.skip(); break;
      case 'peekShut': Peek.close(); break;
      case 'filmFold': Cinema.fold(); break;
      case 'filmOpen': Cinema.unfold(); break;
      case 'help': UI.help(false); break;
      case 'ingameHelp': UI.help(true); break;
      case 'play': this.begin(Number(d.v)); break;
      case 'lessonNext': S.lesson = (S.lesson || 0) + 1; break;
      case 'lessonEnd': this.opts.unlocked = Math.max(1, this.opts.unlocked); this.store('opts', this.opts); this.begin(MISSIONS.length - 1, true); this.showMenu(); UI.prologue(0); break;
      case 'restart': this.begin(S.mi); break;
      case 'resume': UI.screen(null); break;
      case 'pausemenu': UI.pauseMenu(); break;
      case 'shut': UI.panelChoice = false; UI.last.strip = null; break;
      case 'pop': v.pop = !v.pop; UI.last.popbox = null; break;
      case 'sheet': { const shut = UI.panelOpen() && UI.tab === d.k; UI.panelChoice = !shut; UI.tab = d.k; UI.last.panel = null; UI.last.strip = null; break; }
      case 'delmode': this.setDemolish(!v.demolish); break;
      case 'levy': { const r = Sim.levy(S, d.k, Number(d.v)); if (typeof r !== 'string') UI.letter(S, d.k); UI.last.panel = null; break; }
      case 'letter': UI.letter(S, d.k); break;
      case 'speed': { const n = Number(d.v); if (n === 0) this.paused = !this.paused; else { this.speed = n; this.paused = false; } this.speedButtons(); break; }
      case 'voice': this.opts.voice = !this.opts.voice; Advisor.setMuted(!this.opts.voice); this.store('opts', this.opts); this.soundPanel(); break;
      case 'soundmenu': $('soundbox').classList.toggle('hidden'); this.soundPanel(); break;
      case 'vol':
        this.opts.vol = Math.max(0, Math.min(10, this.opts.vol + Number(d.v)));
        if (!this.opts.sound && Number(d.v) > 0) { this.opts.sound = true; Audio2.setOn(true); }
        Audio2.setVolume(this.opts.vol); this.store('opts', this.opts); this.soundPanel(); Audio2.play('click'); break;
      case 'sound': this.opts.sound = !this.opts.sound; Audio2.setOn(this.opts.sound); this.store('opts', this.opts); this.soundPanel(); break;
      case 'save': if (this.save()) UI.after('narrator', STR.saved); break;
      case 'tab': UI.tab = d.tab; UI.last.panel = null; break;
      case 'cat': UI.cat = d.k; v.build = null; v.why = null; break;
      case 'build': if (v.demolish) this.setDemolish(false); v.build = v.build === d.k ? null : d.k; v.why = null; v.hover = null; v.sel = new Set(); v.selB = null; break;
      case 'train': { const ok = Sim.train(S, d.k); if (ok !== true) UI.after('narrator', STR[ok === 'people' ? 'people_' : ok === 'army' ? 'army_' : ok]); break; }
      case 'all': this.selectAll(); break;
      case 'policy': Sim.setPolicy(S, d.k, Number(d.v)); break;
      case 'work': Sim.startWork(S, d.k); break;
      case 'perahera': Sim.perahera(S); break;
      case 'send': {
        const c = S.caravans.find((q) => q.id === Number(d.c));
        if (c) { const ok = Sim.send(S, c.id, UI.tradeState(S, c)); if (ok !== true) UI.after('narrator', STR[ok]); UI.last.panel = null; }
        break;
      }
      case 'stopauto': { const c = S.caravans.find((q) => q.id === Number(d.c)); if (c && c.order) { c.order.auto = false; delete UI.trade[c.id]; } break; }
      case 'mode': { const b = S.C.byId.get(v.selB); if (b) { b.mode = d.k; Audio2.play('click'); } break; }
      case 'upgrade': if (Sim.upgrade(S, v.selB) === 'cost') UI.after('narrator', STR.cost); break;
      case 'aim': Sim.setAim(S, v.selB, d.k); break;
      case 'sendHunt': { const a = this.animals().find((q) => q.id === v.selA); if (a && Sim.sendHunters(S, a) === true) { Audio2.play('click'); UI.last.info = null; } break; }
      case 'alms': { const ok = Sim.alms(S); if (ok !== true) UI.after('narrator', ok === 'soon' ? STR.almsSoon : STR.cost); break; }
      case 'open': UI.tab = d.k; UI.panelChoice = true; UI.last.panel = null; break;
      case 'cmd':
        v.pick = null;
        if (d.k === 'patrol') v.pick = 'patrol';
        else if (Sim.command(S, [...v.sel], d.k) === 'noenemy') UI.after('narrator', STR.noEnemy);
        else this.reply(d.k === 'hunt' ? 'attack' : d.k === 'hold' ? 'hold' : 'go');
        UI.last.info = null;
        break;
      case 'form': Sim.form(S, [...v.sel], d.k); UI.last.info = null; break;
      case 'offer': Sim.offer(S); UI.last.info = null; break;
      case 'vault': {
        const b = S.blds.find((q) => q.type === 'store');
        if (!b) break;
        v.sel = new Set(); v.build = null; v.hover = null;
        v.selB = v.selB === b.id ? null : b.id;
        break;
      }
      case 'pick': {
        const u = S.units.find((q) => q.id === Number(d.id));
        if (!u) break;
        if (u.side === 0) { v.sel = new Set([u.id]); v.selB = null; v.build = null; }
        this.glide = null; Render.centre(u.x, u.y); Render.clamp();
        break;
      }
      case 'answer': {
        Teller.stop();
        const c = Sim.answer(S, Number(d.v));
        if (c && c.then) UI.after('narrator', c.then);
        UI.last.dialog = null;
        break;
      }
    }
    if (!this.inMenu && this.S && !this.S.over) { UI.frame(this.S, v); this.uiT = 0; }
  },
};

window.addEventListener('load', () => Game.boot());
