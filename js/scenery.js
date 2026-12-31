'use strict';
/* Everything that makes the hills feel alive: people about their day, water, weather and light.
   It only looks at the game and never changes it. All movement follows the game clock,
   so pausing stops the world. */
const Scenery = {
  daynight: true,
  waters: [], peaks: [], pool: null, herds: [],

  /* note where the water and the peaks are, each time the ground is painted */
  survey(S) {
    const t = S.C.map.t;
    this.waters = []; this.peaks = []; this.pool = null;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const k = t[y * N + x];
      if (k === WATER) {
        this.waters.push([x, y]);
        if (y > 34 && y < 40 && x > 36 && t[y * N + x + 1] === WATER && !this.pool) this.pool = [x, y];
      }
      if (k === MOUNTAIN && (x * 7 + y * 11) % 23 === 0) this.peaks.push([x, y]);
    }
    this.settleHerds(S);
  },

  /* where the wild game grazes: open ground under the forest edge, well away from the palace and from each other */
  settleHerds(S) {
    const t = S.C.map.t, P = S.C.map.palace, edge = [];
    for (let y = 5; y < N - 5; y++) for (let x = 5; x < N - 5; x++) {
      if (t[y * N + x] !== GRASS || Math.hypot(x - P.x, y - P.y) < 11) continue;
      if (t[y * N + x + 2] === FOREST || t[y * N + x - 2] === FOREST || t[(y + 2) * N + x] === FOREST || t[(y - 2) * N + x] === FOREST) edge.push([x, y]);
    }
    this.herds = [];
    const want = 6;
    for (let i = 0; edge.length && i < 400 && this.herds.length < want; i++) {
      const [x, y] = edge[(i * 137 + 29) % edge.length];
      if (this.herds.every((h) => Math.hypot(h.x - x, h.y - y) > 12)) this.herds.push({ x: x + 0.5, y: y + 0.5, kind: ['deer', 'boar', 'deer', 'sambar'][this.herds.length % 4], n: 2 + (this.herds.length % 2) });
    }
  },

  /* [kind, x, y, facing, pose, id] for every beast in the herds: graze a while, then move a few steps on */
  beasts(S) {
    const out = [], hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    /* one the hunters have been sent after is drawn with their hunt instead */
    const taken = new Set(S.blds.filter((b) => b.type === 'hunter' && b.staff && b.prey && b.prey.id && !Sim.stalled(S, b)).map((b) => b.prey.id));
    this.herds.forEach((h, j) => {
      for (let i = 0; i < h.n; i++) {
        if (taken.has('w' + j + '.' + i)) continue;
        const seed = j * 7 + i * 1.9, c = S.t / 11 + seed * 0.37, n = Math.floor(c), q = c - n;
        const at = (m) => [h.x + (hash(seed, m) - 0.5) * 3.4 + (i - 1) * 0.5, h.y + (hash(m, seed) - 0.5) * 3.4];
        const a = at(n), b = at(n + 1), walking = q < 0.28, k = walking ? q / 0.28 : 1;
        const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, tx = Math.floor(x), ty = Math.floor(y);
        const tile = S.C.map.t[ty * N + tx];
        if (S.C.occ[ty * N + tx] || tile === WATER || tile === MOUNTAIN || tile === ROCK) continue;
        const pose = walking ? 2 + (Math.floor(S.t * 4 + i) % 2) : (S.t * 0.23 + seed) % 1 < 0.62 ? 1 : 0;
        out.push([h.kind, x, y, Math.atan2(b[0] - a[0], b[1] - a[1]), pose, 'w' + j + '.' + i]);
      }
    });
    return out;
  },

  /* the working buffalo walks to and fro below its field */
  buffaloAt(S, b) {
    const a = S.t * 0.07 + b.id, s = BUILDINGS[b.type].size;
    return { x: b.x + s / 2 + Math.cos(a) * 0.42, y: b.y + s / 2 + 0.48, f: Math.sin(a) > 0 ? 1 : -1 };
  },

  /* every four-footed creature that can be clicked, where it is drawn just now (in tiles).
     The two pictures put some of them in slightly different places. */
  animals(S, now) {
    const out = [], add = (id, kind, x, y, more) => out.push(Object.assign({ id, kind, x, y }, more));
    for (const [kind, x, y, , , id] of this.beasts(S)) add(id, kind, x, y);
    for (const b of S.blds) {
      if (b.type === 'hunter' && b.staff && b.prey && !Sim.stalled(S, b)) {
        const H = this.hunt(S, b);
        if (H.beast) add(b.prey.id || 'q' + b.id + '.' + (b.hunts || 0), H.beast.kind, H.beast.x, H.beast.y, { hunted: true });
      } else if (b.type === 'paddy' && b.id % 3 === 1 && b.staff) {
        const q = this.buffaloAt(S, b); add('f' + b.id, 'buffalo', q.x, q.y);
      } else if (b.type === 'madige') {
        const at = [[1.4, 1.35], [0.75, 1.55]];
        at.forEach(([u, v], i) => add('m' + b.id + '.' + i, 'bullock', b.x + u, b.y + v));
      } else if (b.type === 'sekkuwa') {
        const a = b.staff && !Sim.stalled(S, b) ? now / 1400 : 0.6;
        add('s' + b.id, 'bullock', b.x + 1 + 0.68 * Math.cos(a), b.y + 1 + 0.68 * Math.sin(a));
      }
    }
    for (const p of this.people(S)) if (p.kind === 'elephant' || p.kind === 'tusker') add('p' + p.i, p.kind === 'tusker' ? 'tusker' : 'perahera', p.x, p.y, { big: true });
    if (this.pool) [[0.6, 0.5], [1.3, 1.9]].forEach(([u, v], i) => add('b' + i, 'bather', this.pool[0] + u, this.pool[1] + v, { big: true, low: true }));
    if (S.omen && S.omen.k === 'elephant') for (const [kind, x, y] of this.troupe(S).props) if (kind === 'wild') add('wild', 'wild', x, y, { big: true });
    return out;
  },

  /* a hunt, told from how far along it is: what the two men and their quarry are doing now */
  hunt(S, b) {
    const p = b.prog, door = [b.x + 0.5, b.y + 1.15], prey = [b.prey.x, b.prey.y], kind = b.prey.k;
    const dx = prey[0] - door[0], dy = prey[1] - door[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    const stop = Math.max(0, d - 2.2), stand = [door[0] + ux * stop, door[1] + uy * stop], ahead = Math.atan2(ux, uy);
    const mix = (a, c, k) => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k], step = 1 + (Math.floor(S.t * 4) % 2);
    const men = (at, pose, other, poseB) => [['hunter', at[0] - uy * 0.3, at[1] + ux * 0.3, ahead, pose], [other || 'tracker', at[0] + uy * 0.3 - ux * 0.25, at[1] - ux * 0.3 - uy * 0.25, ahead, poseB === undefined ? pose : poseB]];
    const beast = (pose, down) => ({ kind, x: prey[0], y: prey[1], dir: ahead + 1.4, pose, down: down || 0 });
    if (p < 0.36) return { men: men(mix(door, stand, p / 0.36), step), beast: beast((S.t * 0.4 + b.id) % 1 < 0.6 ? 1 : 0) };
    if (p < 0.52) return { men: men(stand, 4, 'tracker', 6), beast: beast(p < 0.46 ? 1 : 0) };
    if (p < 0.57) return { men: men(stand, 3, 'tracker', 6), beast: beast(0), arrow: { from: stand, to: prey, k: (p - 0.52) / 0.05, dir: ahead } };
    if (p < 0.69) { const k = (p - 0.57) / 0.12; return { men: men(mix(stand, [prey[0] - ux * 0.7, prey[1] - uy * 0.7], Math.min(1, k * 1.3)), k < 0.77 ? step : 0), beast: beast(0, Math.min(1, (p - 0.57) / 0.025)) }; }
    const home = mix(prey, door, (p - 0.69) / 0.31);
    return { carry: { kind, x: home[0], y: home[1], dir: ahead + Math.PI, pose: step } };
  },

  /* everyone out and about, in tiles, with the way they face (atan2 of the step) */
  people(S) {
    const out = [];
    this.villagers(S, out);
    this.carriers(S, out);
    this.monks(S, out);
    this.procession(S, out);
    return out;
  },

  /* from a house to the work and home again */
  villagers(S, list) {
    const homes = S.blds.filter((b) => b.type === 'house'), P = S.C.map.palace;
    let n = 0;
    const max = 28;
    for (const b of S.blds) {
      if (n >= max) break;
      /* the hunters have their own comings and goings */
      if (!b.staff || !BUILDINGS[b.type].jobs || (b.type === 'hunter' && !Sim.stalled(S, b))) continue;
      if (Sim.stalled(S, b)) {
        /* with nothing to do they stand where they are and stare, turning now and then */
        const size = BUILDINGS[b.type].size;
        for (let i = 0; i < Math.min(3, b.staff); i++) {
          const turn = Math.floor((S.t + b.id * 1.7 + i * 2.3) / 4) % 4;
          list.push({ kind: (b.id + i) % 3 ? 'man' : 'woman', x: b.x + size * 0.5 + (i - (Math.min(3, b.staff) - 1) / 2) * 0.42, y: b.y + size + 0.28 + (i % 2) * 0.14, dir: [0.78, 0.2, 1.4, 0.78][turn] + (i - 1) * 0.25, step: 0, stand: true, i: b.id * 10 + i, job: b.type });
        }
        continue;
      }
      let home = { x: P.x + 1, y: P.y + 3 }, bd = 1e9;
      for (const h of homes) { const d = Math.abs(h.x - b.x) + Math.abs(h.y - b.y) + ((h.id + b.id) % 3); if (d < bd) { bd = d; home = { x: h.x + 0.5, y: h.y + 1.05 }; } }
      const size = BUILDINGS[b.type].size, tx = b.x + size * 0.5, ty = b.y + size + 0.15;
      const dist = Math.hypot(tx - home.x, ty - home.y);
      if (dist > 20) continue;
      n++;
      const go = Math.max(1, dist / 0.85), cycle = go * 2 + 9, q = (S.t + b.id * 7.3) % cycle;
      if (q < 3 || (q >= 3 + go && q < 9 + go)) continue;
      const out = q < 3 + go, k = out ? (q - 3) / go : 1 - (q - 9 - go) / go;
      const sway = Math.sin(k * Math.PI) * ((b.id % 5) - 2) * 0.22;
      const x = home.x + (tx - home.x) * k - sway, y = home.y + (ty - home.y) * k + sway;
      const way = out ? 1 : -1;
      const kind = b.id % 3 ? 'man' : 'woman';
      list.push({ kind, x, y, dir: Math.atan2((tx - home.x) * way, (ty - home.y) * way), step: Math.floor(S.t * 5 + b.id) % 2, i: b.id, job: b.type });
    }
  },

  /* the men taking what was made to the store, with what they carry showing over the load */
  LOADS: { rice: '#e8d27a', kurakkan: '#8a4a3a', flour: '#e6d9c0', veg: '#5a9a3a', jak: '#b4a83a', fish: '#9ab4c4', meat: '#b0503a', coconut: '#6a4a22', oil: '#d8a42a', salt: '#f4f4ee', cotton: '#f0f0f0', cloth: '#b8323a', wood: '#7a4e26', stone: '#9a968c', iron: '#4a4a52', areca: '#d8782a', pepper: '#2e2a22', cardamom: '#8ab45a', spear: '#c9ced4', bow: '#a4702c', sword: '#dfe4ea', gun: '#3a3a42' },
  carriers(S, list) {
    let n = 0;
    for (const b of S.blds) {
      if (!b.carry) continue;
      const p = Sim.carrierAt(S, b);
      if (!p) continue;
      list.push({ kind: p.back ? 'man' : 'load', x: p.x, y: p.y, dir: p.dir, step: Math.floor(S.t * 6 + b.id) % 2, i: b.id, goods: p.back ? null : this.LOADS[p.g] || '#c9ad76', job: b.type });
      if (++n >= 60) break;
    }
  },

  monks(S, list) {
    for (const b of S.blds) {
      if (b.type !== 'vihara') continue;
      for (let i = 0; i < 2; i++) {
        const a = S.t * 0.16 + i * 2.4 + b.id, x = b.x + 1 + Math.cos(a) * 1.7, y = b.y + 1 + Math.sin(a) * 1.7;
        list.push({ kind: 'monk', x, y, dir: Math.atan2(-Math.sin(a), Math.cos(a)), step: Math.floor(S.t * 3 + i) % 2, i });
      }
    }
  },

  /* ---------------- the Esala Perahera ---------------- */
  PARADE: ['torch', 'drum', 'drum', 'dancer', 'dancer', 'dancer', 'torch', 'elephant', 'torch', 'tusker', 'torch', 'elephant', 'dancer', 'dancer', 'drum', 'drum', 'torch'],
  LASTS: 75,
  /* who is about, and where, while a trouble is being dealt with: [look, x, y, facing, pose, extra] */
  /* the rites that are done out in the open, so that they can be watched */
  inOpen(r) { return r === 'thovil' || r === 'gammaduwa'; },

  /* the nearest open ground for a ceremony, with no trees or roofs between it and the eye */
  stage(S) {
    const O = S.omen;
    if (O.stage) return O.stage;
    const t = S.C.map.t, occ = S.C.occ, ox = Math.floor(O.x), oy = Math.floor(O.y);
    let best = null, score = 1e9;
    for (let y = oy - 14; y <= oy + 14; y++) for (let x = ox - 14; x <= ox + 14; x++) {
      if (x < 6 || y < 6 || x >= N - 8 || y >= N - 8) continue;
      let bad = Math.hypot(x + 0.5 - O.x, y + 0.5 - O.y);
      for (let dy = -3; dy <= 6; dy++) for (let dx = -3; dx <= 6; dx++) {
        const i = (y + dy) * N + x + dx, k = t[i], inner = Math.abs(dx) <= 3 && dy >= -2 && dy <= 3;
        if (k === FOREST) bad += inner ? 30 : 8;
        else if (k !== GRASS && k !== ROAD) bad += inner ? 30 : 3;
        if (occ[i]) bad += inner ? 20 : 4;
      }
      if (bad < score) { score = bad; best = [x + 0.5, y + 0.5]; }
    }
    return (O.stage = best || [O.x, O.y + 3]);
  },

  troupe(S) {
    const O = S.omen, out = [], props = [];
    if (!O) return { out, props };
    const t = S.t, busy = O.busy, r = busy && busy.r, done = busy ? Math.min(1, busy.t / busy.d) : 0;
    const walk = 1 + (Math.floor(t * 5) % 2), beat = (i) => ((Math.floor(t * 6) + i) % 2 ? 3 : 0);
    const b = O.b ? S.C.byId.get(O.b) : null, half = b ? BUILDINGS[b.type].size / 2 : 1.5;
    /* the spirit is called out to swept open ground; the rest is done at the place itself */
    const [cx, cy] = this.inOpen(r) ? this.stage(S) : [O.x, O.y + half + 1.5];
    const put = (look, x, y, pose, i, facing) => out.push([look, x, y, facing === undefined ? Math.atan2(cx - x, cy - y) : facing, pose, i]);
    const round = (look, n, rad, speed, phase, ox, oy) => { for (let i = 0; i < n; i++) { const a = t * speed + phase + i / n * 6.2832, x = (ox === undefined ? cx : ox) + Math.cos(a) * rad, y = (oy === undefined ? cy : oy) + Math.sin(a) * rad * 0.8; put(look, x, y, walk, i, Math.atan2(-Math.sin(a) * speed, Math.cos(a) * speed * 0.8)); } };
    const lamps = (n, rad, ox, oy) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832; props.push(['lamp', ox + Math.cos(a) * rad, oy + Math.sin(a) * rad * 0.8, 0, 1]); } };
    if (O.k === 'holman' || O.k === 'avathara') {
      /* it drifts about the place until the drums pen it in, then it dwindles away */
      if (r === 'thovil') props.push([O.k, cx + Math.sin(t * 9) * 0.3 * done, cy - done * done * 0.9, Math.sin(t * 2) * 0.9, 1 - done * 0.8, done]);
      else { const a = t * 0.45; props.push([O.k, cx + Math.cos(a) * 1.5, cy - 0.5 + Math.sin(a * 1.7) * 0.8, -a, 1, 0]); }
    }
    if (O.k === 'elephant') { const away = r === 'drive' ? done : 0; props.push(['wild', O.x + Math.sin(t * 0.35) * 0.5 - away * 4, O.y + 0.3 - away * 4, away ? Math.PI * 1.25 : Math.sin(t * 0.3), 1]); }
    if (r === 'thovil') round('kattadiya', 1, 2, 0.8, 0);
    if (r === 'thovil' || r === 'gammaduwa') {
      props.push(['thorana', cx, cy - 1.4, 0, 1]);
      round('dancer', 4, 1.15, 1.8, 0);
      /* the masked one, who calls the spirit out by name */
      if (r === 'thovil') put('sanni', cx + 1.3 + Math.sin(t * 2.6) * 0.4, cy + 0.7 + Math.cos(t * 2.6) * 0.3, walk, 0);
      put('drum', cx - 2.3, cy - 0.5, beat(0), 0); put('drum', cx - 2.4, cy + 0.4, beat(1), 1); put('drum', cx + 2.3, cy - 0.2, beat(1), 2);
      for (let i = 0; i < 6; i++) { const a = -0.5 + i * 0.83; put('torch', cx + Math.cos(a) * 2.9, cy + Math.sin(a) * 2, 0, i); }
      for (let i = 0; i < 6; i++) put(i % 2 ? 'woman' : 'man', cx - 2.5 + i, cy + 2.7 + (i % 3) * 0.25, 0, i);
    }
    if (r === 'bodhi') {
      for (let i = 0; i < 3; i++) put('monk', cx - 0.9 + i * 0.9, cy + 0.3, 0, i, Math.PI);
      round('woman', 7, half + 1.3, 0.35, 1, O.x, O.y);
      for (let i = 0; i < 6; i++) put(i % 2 ? 'woman' : 'man', cx - 2 + i * 0.8, cy + 1.4 + (i % 2) * 0.3, 0, i, Math.PI);
      lamps(22, half + 2, O.x, O.y);
    }
    if (r === 'gammaduwa') lamps(16, 2.8, cx, cy);
    if (r === 'drain') { let n = 0; for (const q of S.blds) if (q.type === 'paddy' && n < 3) { n++; put('load', q.x + 0.4, q.y + 2.1, beat(n), n, 3.1); put('man', q.x + 1.6, q.y + 2.2, beat(n + 1), n, 3.1); } }
    if (r === 'drive') { put('drum', O.x + 1.8 - done * 3, O.y + 1.8 - done * 3, walk, 0, -2.4); put('torch', O.x + 0.4 - done * 3, O.y + 2.4 - done * 3, walk, 1, -2.4); put('torch', O.x + 2.5 - done * 3, O.y + 0.6 - done * 3, walk, 2, -2.4); }
    return { out, props };
  },

  parading(S) { const age = S.t - S.perAt; return S.peraheras > 0 && age >= 0 && age < this.LASTS ? age : -1; },

  spot(P, s) {
    /* a square road of 9 tiles a side around the Temple of the Tooth */
    const side = 8, q = ((s % (side * 4)) + side * 4) % (side * 4), x0 = P.x - 2.5, y0 = P.y - 2.5;
    if (q < side) return [x0 + q, y0, 1];
    if (q < side * 2) return [x0 + side, y0 + q - side, -1];
    if (q < side * 3) return [x0 + side - (q - side * 2), y0 + side, -1];
    return [x0, y0 + side - (q - side * 3), 1];
  },

  procession(S, list) {
    const age = this.parading(S);
    if (age < 0) return;
    const P = S.C.map.palace;
    let back = 0;
    this.PARADE.forEach((kind, i) => {
      back += kind === 'elephant' || kind === 'tusker' ? 1.5 : 0.8;
      const s = 9 + age * 0.75 - back;
      if (s < 0) return;
      const [x, y] = this.spot(P, s), [nx, ny] = this.spot(P, s + 0.05);
      list.push({ kind, x, y, dir: Math.atan2(nx - x, ny - y), step: Math.floor(S.t * 4 + i) % 2, i });
    });
  },

  /* egrets crossing the valley now and then */
  birds(g, cv, now) {
    const period = 34000, q = (now % period) / 14000;
    if (q > 1) return;
    const row = Math.floor(now / period), y = 70 + (row * 211) % Math.max(80, cv.height * 0.6), dir = row % 2 ? 1 : -1;
    g.strokeStyle = 'rgba(255,255,250,.9)'; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i < 7; i++) {
      const back = Math.ceil(i / 2) * 26, side = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 13;
      const x = (dir > 0 ? -60 + q * (cv.width + 220) : cv.width + 60 - q * (cv.width + 220)) - dir * back;
      const by = y + side + q * 60, flap = Math.sin(now / 130 + i) * 4;
      g.moveTo(x - 7, by - flap); g.quadraticCurveTo(x - 3, by - 2, x, by); g.quadraticCurveTo(x + 3, by - 2, x + 7, by - flap);
    }
    g.stroke();
  },

  /* ---------------- light ---------------- */
  DAY: 210, /* seconds of one day and night */
  KEYS: [[0, 255, 214, 182, 0.25], [0.09, 255, 255, 255, 0], [0.55, 255, 255, 255, 0], [0.66, 255, 196, 140, 0.3], [0.74, 140, 156, 218, 1], [0.9, 140, 156, 218, 1], [1, 255, 214, 182, 0.25]],
  hour(S) {
    if (!this.daynight) return [255, 255, 255, 0];
    const p = (S.t / this.DAY + 0.12) % 1, K = this.KEYS;
    let i = 1;
    while (i < K.length - 1 && K[i][0] < p) i++;
    const a = K[i - 1], b = K[i], k = (p - a[0]) / (b[0] - a[0] || 1);
    const out = [1, 2, 3, 4].map((j) => a[j] + (b[j] - a[j]) * k);
    /* the Perahera walks by torchlight */
    const age = this.parading(S);
    if (age >= 0) { const n = Math.min(1, age / 4, (this.LASTS - age) / 6), night = [128, 142, 206, 1]; for (let j = 0; j < 4; j++) out[j] += (night[j] - out[j]) * n; }
    /* a thovil and a gam-maduwa are held through the night */
    const rite = this.allNight(S);
    if (rite > 0) { const night = [118, 130, 196, 1]; for (let j = 0; j < 4; j++) out[j] += (night[j] - out[j]) * rite; }
    return out;
  },

  allNight(S) {
    const B = S.omen && S.omen.busy;
    return B && (B.r === 'thovil' || B.r === 'gammaduwa') ? Math.max(0, Math.min(1, B.t / 2.5, (B.d - B.t) / 2.5)) : 0;
  },

  LAMPS: { palace: [120, 3], vihara: [66, 2], devale: [58, 2], house: [30, 1], barracks: [50, 2], ambalama: [34, 1], camp: [56, 2], rebelcamp: [52, 2], path: [70, 2], madige: [38, 2], angam: [40, 2], gate: [30, 1], tower: [30, 1] },

};
