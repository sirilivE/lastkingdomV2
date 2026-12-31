'use strict';
/* The rules of the game. Nothing here touches the page, so a bot can play it in node. */
const Sim = {
  TAX: [0, 0.006, 0.012, 0.019],
  RATION: [0, 0.5, 1, 1.5],
  LABOUR: [0.8, 1, 1.22, 1.42],
  DIFF: { easy: { hp: 0.75, dmg: 0.7, n: 0.75 }, normal: { hp: 1, dmg: 1, n: 1 }, hard: { hp: 1.2, dmg: 1.15, n: 1.25 } },
  RECIPE: { spear: { iron: 1, wood: 2, t: 12 }, bow: { wood: 3, t: 13 }, sword: { iron: 2, wood: 1, t: 16 }, gun: { iron: 4, wood: 2, t: 24 } },
  GROW: { areca: 0.14, pepper: 0.09, cardamom: 0.045 },
  ROUND: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]],
  RAIDABLE: ['paddy', 'chena', 'vegplot', 'polwatta', 'kos', 'cottonfield', 'garden', 'woodcutter', 'quarry', 'furnace', 'hunter', 'mill', 'sekkuwa', 'loom', 'fishery'],

  /* ---------------- setting up ---------------- */
  create(mi, diff) {
    const m = MISSIONS[mi];
    const S = {
      v: 5, mapv: 2, mi, diff: diff || 'normal', t: 0, month: m.month, year: m.year, monthT: 0, seed: 7919 + mi * 131,
      res: {}, pop: m.start.pop || 14, popularity: 62, tax: 1, ration: 2, labour: 1,
      blds: [], units: [], caravans: [], queue: [], chiefs: Object.assign({}, m.start.chiefs || {}),
      prices: {}, closed: {}, moods: [], projects: {}, working: null, buff: {},
      waveIdx: 0, warned: 0, fired: {}, pending: [], goals: (m.goals || []).map(() => false),
      msgs: [], sfx: [], fx: [], trips: 0, porters: 0, peraheras: 0, perAt: -999, growT: 0, goalT: 0,
      revoltT: 0, over: null, why: null, nextId: 1, cityTaken: false, relicSafe: false, idle: 0,
      cues: [], log: [], stats: { lost: 0, kills: 0, ambush: 0 }, minMood: 100, fighting: false,
      stage: 1, stageAt: { 1: 0 }, omen: null, omensMet: 0, rites: {}, reached: {}, razed: {},
    };
    for (const g in GOODS) S.res[g] = (m.start.res && m.start.res[g]) || 0;
    for (const p in PLACES) { S.prices[p] = {}; for (const g in GOODS) S.prices[p][g] = 1; }
    for (const p of m.start.closed || []) S.closed[p] = true;
    this.attach(S);
    const map = S.C.map, P = map.palace;
    const seat = this.addBuilding(S, 'palace', P.x, P.y);
    if (m.seat) seat.look = m.seat.look;
    /* a map that has its own ground for the enemy's posts and our camp puts them there */
    const given = {};
    for (const k in map.places || {}) given[k] = k === 'rebelcamp' ? map.places[k].slice() : [map.places[k]];
    for (const [type, dx, dy, mode] of m.start.blds || []) {
      const spot = given[type] && given[type].shift();
      const at = spot ? this.findSpot(S, type, spot[0], spot[1]) : this.findSpot(S, type, P.x + dx, P.y + dy);
      if (at) { const b = this.addBuilding(S, type, at.x, at.y); if (mode) b.mode = mode; }
    }
    for (const b of S.blds.filter((q) => (map.walls || []).includes(q.type))) this.rampart(S, b);
    for (const [k, n, dx, dy, who] of m.start.units || []) for (let i = 0; i < n; i++) {
      const at = this.freeTile(S, P.x + dx + (i % 4), P.y + dy + ((i / 4) | 0), 0);
      this.addUnit(S, k, 0, at.x + 0.5, at.y + 0.5, who);
    }
    if (m.start.guard) for (const lair of S.blds.filter((b) => BUILDINGS[b.type].lair)) for (const k in m.start.guard) for (let i = 0; i < Math.round(m.start.guard[k] * this.DIFF[S.diff].n); i++) {
      const s = BUILDINGS[lair.type].size, at = this.freeTile(S, lair.x - 1 + (i % 5), lair.y + s + ((i / 5) | 0), 1);
      const u = this.addUnit(S, k, 1, at.x + 0.5, at.y + 0.5);
      u.hold = { x: u.x, y: u.y };
      u.guard = true;
    }
    this.placeStore(S);
    this.villageTank(S);
    this.placeKing(S);
    if (S.units.some((u) => u.k === 'king') && ((m.waves && m.waves.length) || m.endless)) this.msg(S, ['The king is in the palace. If enemies get in, they will go for him.', 'රජතුමා මාලිගාවේ සිටී. සතුරන් ඇතුළු වුවහොත් ඔවුන් රජතුමා සොයා එනු ඇත.']);
    this.staff(S);
    return S;
  },

  /* a square of wall round an enemy post, its gate toward the city and a tower at each corner */
  rampart(S, keep) {
    const size = BUILDINGS[keep.type].size, stone = keep.type === 'fort', out = stone ? 3 : 2;
    const x0 = keep.x - out, y0 = keep.y - out, x1 = keep.x + size - 1 + out, y1 = keep.y + size - 1 + out, P = S.C.map.palace;
    const dx = P.x - keep.x, dy = P.y - keep.y, face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : (dy > 0 ? 's' : 'n');
    const mx = Math.floor((x0 + x1) / 2), my = Math.floor((y0 + y1) / 2);
    const onEdge = (x, y) => x === x0 || x === x1 || y === y0 || y === y1, corners = (x, y) => (x === x0 || x === x1) && (y === y0 || y === y1);
    /* where a road comes up to the wall there is the gate; failing a road, it faces the city */
    let paved = false;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (onEdge(x, y) && !corners(x, y) && x > 0 && y > 0 && x < N - 1 && y < N - 1 && S.C.map.t[y * N + x] === ROAD) paved = true;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const edge = x === x0 || x === x1 || y === y0 || y === y1;
      if (!edge || x < 1 || y < 1 || x >= N - 1 || y >= N - 1) continue;
      const i = y * N + x, k = S.C.map.t[i];
      if (S.C.occ[i] || k === WATER || k === MOUNTAIN) continue;
      const corner = corners(x, y);
      const gate = paved ? !corner && k === ROAD : face === 'e' ? x === x1 && (y === my || y === my + 1) : face === 'w' ? x === x0 && (y === my || y === my + 1) : face === 's' ? y === y1 && (x === mx || x === mx + 1) : y === y0 && (x === mx || x === mx + 1);
      if (k === ROCK || k === FOREST) S.C.map.t[i] = GRASS;
      this.addBuilding(S, gate ? (stone ? 'egate' : 'stockgate') : corner && stone ? 'etower' : stone ? 'ewall' : 'stockade', x, y);
    }
  },

  /* the piece of enemy wall a man should break to get to (x, y): one of those round that place, a gate for choice */
  breach(S, u, x, y) {
    let best = null, bd = Infinity;
    for (const b of S.blds) {
      if (!BUILDINGS[b.type].part || Math.hypot(b.x + 0.5 - x, b.y + 0.5 - y) > 8) continue;
      const d = this.bdist(u, b) - (BUILDINGS[b.type].gate ? 3 : 0);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  },
  /* walk toward (x, y); if it lies shut behind an enemy wall, break the wall down first */
  approach(S, u, x, y, dt) {
    const flow = this.ourFlow(S, Math.floor(x), Math.floor(y), u.k === 'angam');
    const wall = flow[Math.floor(u.y) * N + Math.floor(u.x)] === Infinity && this.breach(S, u, x, y);
    if (!wall) return this.goTo(S, u, x, y, dt);
    if (this.bdist(u, wall) <= Math.max(UNITS[u.k].range, 1.2)) this.strike(S, u, null, wall);
    else { const f = this.foot(S, wall); this.goTo(S, u, f.x + 0.5, f.y + 0.5, dt); }
    return false;
  },

  /* he is at home unless the city is emptied, the seat is a chief's house, or the chapter already has him in the field */
  kingAtHome(m) { return !m.palaceFree && !m.seat && !(m.start.units || []).some((u) => u[4] === 'king'); },
  placeKing(S) {
    if (S.over || !this.kingAtHome(MISSIONS[S.mi]) || S.units.some((u) => u.who === 'king')) return;
    const P = S.C.map.palace, at = this.freeTile(S, P.x + 1, P.y + 3, 0);
    const king = this.addUnit(S, 'king', 0, at.x + 0.5, at.y + 0.5, 'king');
    king.stance = 'hold'; king.dir = 0.5;
  },

  /* an enemy who gets into the palace leaves the walls alone and goes for the king */
  huntKing(S, u, slow, dt) {
    const king = S.C.king, U = UNITS[u.k];
    if (!king || king.hp <= 0 || u.k === 'porter' || u.k === 'cannon' || u.k === 'mortar' || u.hold) return false;
    if (!u.hunt) {
      if (!S.C.kingHome || this.bdist(u, S.C.seat) >= 1.8) return false;
      u.hunt = true;
      if (S.t - (S.stormAt === undefined ? -99 : S.stormAt) > 30) {
        this.msg(S, ['The enemy is inside the palace! They are after the king!', 'සතුරා මාලිගාවට ඇතුළු වුණා! ඔවුන් රජතුමා මරන්න එනවා!'], 'bad');
        this.sound(S, 'horn');
        this.cue(S, { k: 'shake', v: 0.4 });
        this.cue(S, { k: 'callout', x: king.x, y: king.y, t: ['Save the king!', 'රජතුමා බේරාගන්න!'] });
        this.cue(S, { k: 'foe', t: 'storm' });
      }
      S.stormAt = S.t;
    }
    /* whoever stands in the way must be fought first */
    const near = this.nearest(S, u, 0, 1.2);
    if (near) { this.strike(S, u, near); return true; }
    if (Math.hypot(king.x - u.x, king.y - u.y) <= Math.max(U.range, 1.1)) { this.strike(S, u, king); return true; }
    const step = this.speed(S, u) * slow * dt;
    if (Math.floor(u.x) === Math.floor(king.x) && Math.floor(u.y) === Math.floor(king.y)) { this.walk(S, u, king.x, king.y, step); return true; }
    const flow = this.kingFlow(S, king), n = this.downhill(flow, u.x, u.y);
    if (n < 0) return false; /* walled off from him: go on breaking through */
    this.walk(S, u, (n % N) + 0.5, ((n / N) | 0) + 0.5, step);
    return true;
  },
  kingFlow(S, king) {
    const at = Math.floor(king.y) * N + Math.floor(king.x);
    if (S.C.kingPath && S.C.kingPath.at === at) return S.C.kingPath.flow;
    const m = S.C.map;
    const flow = World.flow([at], (i) => !this.passable(S, i % N, (i / N) | 0, 1) ? Infinity : m.t[i] === ROAD ? 0.85 : m.t[i] === FOREST ? 1.8 : 1);
    S.C.kingPath = { at, flow };
    return flow;
  },

  /* every town has its treasury yard by the seat of rule; a game saved without one is given one */
  placeStore(S) {
    if (S.blds.some((b) => b.type === 'store')) return;
    const P = S.C.map.palace, at = this.findSpot(S, 'store', P.x + 5, P.y);
    if (at) this.addBuilding(S, 'store', at.x, at.y);
  },

  /* rebuild everything that is not saved */
  attach(S) {
    /* a game saved before a new kind of goods existed has none of it yet */
    for (const g in GOODS) { if (S.res[g] === undefined) S.res[g] = 0; for (const p in PLACES) if (S.prices[p] && S.prices[p][g] === undefined) S.prices[p][g] = 1; }
    /* once one smithy made every weapon: give its bows and muskets workshops of their own */
    for (const b of S.blds) if (b.type === 'smithy' && b.mode && b.mode !== 'spear') b.type = b.mode === 'bow' ? 'fletcher' : 'gunsmith';
    this.pack(S);
    const m = MISSIONS[S.mi];
    const C = { map: World.make(mapOf(m, S.mapv)), occ: new Int32Array(N * N), byId: new Map(), flows: new Map(), enemy: {}, routes: new Map(), hauls: new Map(), terrainDirty: true };
    Object.defineProperty(S, 'C', { value: C, writable: true, enumerable: false, configurable: true });
    for (const b of S.blds) { C.byId.set(b.id, b); this.mark(S, b, b.id); if (b.type === 'tank' && b.level === undefined) b.level = 0; }
    this.water(S);
    if (S.projects.lake >= 1) this.floodLake(S);
    return S;
  },

  rand(S) {
    S.seed = (S.seed + 0x6d2b79f5) >>> 0;
    let t = S.seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },

  msg(S, t, kind) { S.msgs.push({ t, kind: kind || 'info' }); if (S.msgs.length > 30) S.msgs.shift(); },
  sound(S, k) { if (S.sfx.length < 12) S.sfx.push(k); },
  /* things worth showing: the screen reads and empties these, the rules never do */
  cue(S, c) { if (S.cues.length < 40) S.cues.push(c); },

  /* ---------------- buildings ---------------- */
  mark(S, b, v) {
    const s = BUILDINGS[b.type].size;
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) S.C.occ[(b.y + y) * N + b.x + x] = v;
  },

  touches(S, type, x, y, code, r) {
    const s = BUILDINGS[type].size, t = S.C.map.t;
    for (let j = y - r; j < y + s + r; j++) for (let i = x - r; i < x + s + r; i++)
      if (i >= 0 && j >= 0 && i < N && j < N && t[j * N + i] === code) return true;
    return false;
  },

  canPlace(S, type, x, y, free) {
    const B = BUILDINGS[type], t = S.C.map.t;
    const onRoad = B.cat === 'defence' || !!B.line;
    for (let j = y; j < y + B.size; j++) for (let i = x; i < x + B.size; i++) {
      if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) return 'terrain';
      if (S.C.occ[j * N + i]) return 'occupied';
      const k = t[j * N + i];
      if (!(k === GRASS || (onRoad && (k === ROAD || k === FOREST)))) return 'terrain';
      if (S.projects.lake !== undefined && S.projects.lake < 1 && this.inLake(S, i, j)) return 'lake';
    }
    if (B.need) {
      const code = { forest: FOREST, rock: ROCK, ore: ORE, mountain: MOUNTAIN }[B.need[0]];
      if (!this.touches(S, type, x, y, code, B.need[0] === 'mountain' ? 3 : B.need[1])) return 'need_' + B.need[0];
    }
    if (B.shore && !this.shore(S, type, x, y)) return 'need_water';
    if (!free) {
      for (const u of S.units) {
        if (u.side === 1 && Math.abs(u.x - x) < 4 && Math.abs(u.y - y) < 4) return 'enemy';
        /* never build on top of our own people */
        if (u.side === 0 && B.cat !== 'defence' && !B.open && u.x > x - 0.2 && u.y > y - 0.2 && u.x < x + B.size + 0.2 && u.y < y + B.size + 0.2) return 'standing';
      }
      for (const g in B.cost) if (S.res[g] < B.cost[g]) return 'cost';
    }
    return true;
  },

  /* is the river or a tank right beside this ground? */
  shore(S, type, x, y) {
    if (this.touches(S, type, x, y, WATER, 1) || this.touches(S, type, x, y, FORD, 1)) return true;
    const s = BUILDINGS[type].size;
    for (let j = y - 1; j <= y + s; j++) for (let i = x - 1; i <= x + s; i++) {
      const id = i >= 0 && j >= 0 && i < N && j < N ? S.C.occ[j * N + i] : 0, q = id ? S.C.byId.get(id) : null;
      if (q && q.type === 'tank') return true;
    }
    return false;
  },

  inLake(S, x, y) { const L = S.C.map.lake; return x >= L.x && y >= L.y && x < L.x + L.w && y < L.y + L.h; },

  findSpot(S, type, cx, cy) {
    for (let r = 0; r < 14; r++) for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
      if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) !== r) continue;
      if (this.canPlace(S, type, x, y, true) === true && !(type !== 'wall' && this.inLake(S, x, y))) return { x, y };
    }
    return null;
  },

  addBuilding(S, type, x, y) {
    const B = BUILDINGS[type];
    const b = { id: S.nextId++, type, x, y, hp: B.hp, max: B.hp, staff: 0, prog: 0, cd: 0 };
    if (B.modes) b.mode = B.modes[0];
    if (B.makes) b.mode = B.makes;
    if (type === 'paddy' || type === 'vegplot') b.wet = this.touches(S, type, x, y, WATER, 3) || this.touches(S, type, x, y, FORD, 3);
    if (type === 'tank') b.level = 0;
    S.blds.push(b);
    S.C.byId.set(b.id, b);
    this.mark(S, b, b.id);
    this.dirty(S);
    this.water(S);
    if (type === 'madige') S.caravans.push({ id: S.nextId++, b: b.id, state: 'idle', order: null, t: 0, total: 0 });
    return b;
  },

  place(S, type, x, y) {
    const ok = this.canPlace(S, type, x, y);
    if (ok !== true) return ok;
    for (const g in BUILDINGS[type].cost) S.res[g] -= BUILDINGS[type].cost[g];
    const b = this.addBuilding(S, type, x, y);
    this.staff(S);
    this.sound(S, 'build');
    this.cue(S, { k: 'built', id: b.id, x: x + BUILDINGS[type].size / 2, y: y + BUILDINGS[type].size / 2 });
    return true;
  },

  removeBuilding(S, b) {
    this.mark(S, b, 0);
    S.C.byId.delete(b.id);
    S.blds.splice(S.blds.indexOf(b), 1);
    S.caravans = S.caravans.filter((c) => c.b !== b.id);
    this.dirty(S);
    this.water(S);
  },

  /* ---------------- water ---------------- */
  /* Which canal squares run, which tanks are fed, and where each field drinks from.
     River water runs along canals and fills the tanks it reaches; a tank that holds water feeds new canals.
     When the river dries, only what the tanks hold is left. The lake at Kandy never runs dry. */
  water(S) {
    const t = S.C.map.t, occ = S.C.occ;
    const at = (x, y) => { const id = x >= 0 && y >= 0 && x < N && y < N ? occ[y * N + x] : 0; return id ? S.C.byId.get(id) : null; };
    const low = this.riverDry(S);
    const river = (x, y) => x >= 0 && y >= 0 && x < N && y < N && (t[y * N + x] === WATER || t[y * N + x] === FORD) && (!low || this.inLake(S, x, y));
    const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    /* the squares along the outside of a building, corners too if asked */
    const around = (b, corners) => {
      const s = BUILDINGS[b.type].size, list = [];
      for (let y = -1; y <= s; y++) for (let x = -1; x <= s; x++) {
        const ex = x < 0 || x >= s, ey = y < 0 || y >= s;
        if ((ex || ey) && (corners || !(ex && ey))) list.push([b.x + x, b.y + y]);
      }
      return list;
    };
    const canals = S.blds.filter((b) => b.type === 'canal'), tanks = S.blds.filter((b) => b.type === 'tank');
    for (const c of canals) { c.reach = 0; c.from = 0; }
    let queue = [];
    const give = (c, reach, from) => { if (reach > c.reach) { c.reach = reach; c.from = from; queue.push(c); } };
    const outlet = (k) => { for (const [x, y] of around(k)) { const q = at(x, y); if (q && q.type === 'canal') give(q, REACH.tank, k.id); } };
    const run = (fill) => {
      for (let i = 0; i < queue.length; i++) {
        const c = queue[i];
        for (const [dx, dy] of SIDES) {
          const q = at(c.x + dx, c.y + dy);
          if (!q) continue;
          if (q.type === 'canal' && c.reach > 1) give(q, c.reach - 1, c.from);
          else if (fill && q.type === 'tank' && !q.fed) { q.fed = true; if (q.level > 0) outlet(q); }
        }
      }
      queue = [];
    };
    for (const k of tanks) k.fed = around(k).some(([x, y]) => river(x, y));
    for (const c of canals) if (SIDES.some(([dx, dy]) => river(c.x + dx, c.y + dy))) give(c, REACH.river, 0);
    for (const k of tanks) if (k.fed && k.level > 0) outlet(k);
    run(true);
    for (const k of tanks) if (k.level > 0) outlet(k);
    run(false);
    for (const k of tanks) k.fields = 0;
    for (const b of S.blds) {
      if (b.type === 'fishery') {
        b.water = null; b.tank = 0;
        for (const [x, y] of around(b, true)) {
          const q = at(x, y);
          if (river(x, y)) { b.water = 'river'; break; }
          if (q && q.type === 'tank' && q.level > 0.02) { b.water = 'tank'; b.tank = q.id; }
        }
        continue;
      }
      if (b.type !== 'paddy' && b.type !== 'vegplot') continue;
      let from = b.wet && !low ? 'river' : null, tank = 0;
      if (!from) for (const [x, y] of around(b, true)) {
        const q = at(x, y);
        if (!q) continue;
        if (q.type === 'canal' && q.reach > 0) { from = 'canal'; tank = q.from; if (!tank) break; } else if (q.type === 'tank' && q.level > 0 && !from) { from = 'tank'; tank = q.id; }
      }
      b.water = from;
      const k = tank ? S.C.byId.get(tank) : null;
      if (k) k.fields++;
    }
    /* what each house has to drink: a tank has springs of its own and never fails them */
    const middle = (q) => { const s = BUILDINGS[q.type].size; return [q.x + s / 2, q.y + s / 2]; };
    const within = (h, q, r) => { const [a, c] = middle(h), [x, y] = middle(q); return Math.max(Math.abs(a - x), Math.abs(c - y)) <= r; };
    const flowing = canals.filter((c) => c.reach > 0);
    for (const h of S.blds) {
      if (h.type !== 'house') continue;
      let from = tanks.some((k) => within(h, k, DRINK.tank)) ? 'tank' : flowing.some((c) => within(h, c, DRINK.canal)) ? 'canal' : null;
      const s = BUILDINGS.house.size;
      for (let y = h.y - DRINK.river; !from && y < h.y + s + DRINK.river; y++) for (let x = h.x - DRINK.river; !from && x < h.x + s + DRINK.river; x++) if (river(x, y)) from = 'river';
      h.drink = from;
    }
  },

  /* a town that stands already has its tank, where the chapter does not set the player to build one */
  villageTank(S) {
    const m = MISSIONS[S.mi];
    this.water(S);
    const q = this.thirst(S);
    if (!q.dry || !this.allowed(S, 'tank') || (m.goals || []).some((g) => g.type === 'tank')) return;
    const homes = S.blds.filter((b) => b.type === 'house');
    /* beyond the houses, away from the temple */
    const at = this.findSpot(S, 'tank', Math.round(homes.reduce((n, h) => n + h.x, 0) / homes.length) - 7, Math.round(homes.reduce((n, h) => n + h.y, 0) / homes.length) + 2);
    if (!at) return;
    this.addBuilding(S, 'tank', at.x, at.y).level = 0.5;
    this.water(S);
  },

  /* the houses, and how many of them must go without water to drink */
  thirst(S) {
    let all = 0, dry = 0;
    for (const h of S.blds) if (h.type === 'house' && h.drink !== undefined) { all++; if (!h.drink) dry++; }
    return { all, dry };
  },

  /* tanks fill from the river and the rains, and fall as the fields drink */
  stepWater(S, dt) {
    S.waterT = (S.waterT || 0) - dt;
    if (S.waterT > 0) return;
    const step = 0.5 - S.waterT;
    S.waterT = 0.5;
    const rain = this.raining(S), low = this.riverDry(S), drought = S.omen && S.omen.k === 'drought';
    for (const k of S.blds) {
      if (k.type !== 'tank') continue;
      /* the rains alone fill a tank in under a minute; in the dry months the fields and the sun drink it down */
      /* the springs in its bed give a little all the year round */
      const gain = (k.fed ? 0.01 : 0) + (rain ? 0.022 : 0) + 0.0009;
      const loss = (k.fields || 0) * (rain ? 0.0002 : 0.0008) + (low ? 0.0006 : 0) + (drought ? 0.003 : 0);
      k.level = Math.max(0, Math.min(1, k.level + (gain - loss) * step));
    }
    this.water(S);
  },

  /* ---------------- merit ---------------- */
  canOffer(S) { return (this.count(S, 'vihara') || this.count(S, 'devale')) && S.res.oil >= LAMPS.oil ? true : 'cost'; },
  offer(S) {
    const ok = this.canOffer(S);
    if (ok !== true) return ok;
    S.res.oil -= LAMPS.oil;
    S.merit = (S.merit || 0) + LAMPS.merit;
    S.lamps = S.t + 40;
    S.moods.push({ v: 5, until: S.t + 150, n: ['Lamps lit at the temple', 'විහාරයේ පහන් පූජාව'] });
    this.sound(S, 'bell');
    return true;
  },

  demolish(S, id) {
    const b = S.C.byId.get(id);
    if (!b || b.type === 'palace' || b.type === 'camp' || BUILDINGS[b.type].enemy || BUILDINGS[b.type].yard) return false;
    const spent = Object.assign({}, BUILDINGS[b.type].cost);
    for (let l = 1; l < (b.lvl || 1); l++) for (const g in BUILDINGS[b.type].up[l].cost) spent[g] = (spent[g] || 0) + BUILDINGS[b.type].up[l].cost[g];
    for (const g in spent) S.res[g] += Math.floor(spent[g] / 2);
    this.cue(S, { k: 'dust', x: b.x + BUILDINGS[b.type].size / 2, y: b.y + BUILDINGS[b.type].size / 2 });
    this.removeBuilding(S, b);
    this.staff(S);
    this.sound(S, 'click');
    return true;
  },

  /* ---------------- towers ---------------- */
  towerStats(b) {
    const B = BUILDINGS[b.type], u = B.up && b.lvl > 1 ? B.up[b.lvl - 1] : null;
    return { dmg: u ? u.dmg : B.dmg, range: u ? u.range : B.range };
  },
  /* how many of each kind of weapon there is room for */
  armsRoom(S) {
    let n = 30;
    for (const b of S.blds) if (b.type === 'armory') n += b.lvl > 1 ? BUILDINGS.armory.up[b.lvl - 1].holds : BUILDINGS.armory.holds;
    return n;
  },

  nextUpgrade(b) { const B = BUILDINGS[b.type]; return B.up ? B.up[b.lvl || 1] || null : null; },
  upgrade(S, id) {
    const b = S.C.byId.get(id), up = b && this.nextUpgrade(b);
    if (!up) return false;
    for (const g in up.cost) if (S.res[g] < up.cost[g]) return 'cost';
    for (const g in up.cost) S.res[g] -= up.cost[g];
    b.lvl = (b.lvl || 1) + 1;
    b.max = b.hp = up.hp;
    this.sound(S, 'build');
    const half = BUILDINGS[b.type].size / 2, name = BUILDINGS[b.type].n;
    S.fx.push({ k: 'dust', x: b.x + half, y: b.y + half, t: 0, d: 1.4 });
    this.msg(S, [name[0] + ' raised to level ' + b.lvl + '.', name[1] + ' ' + b.lvl + ' වන මට්ටමට දියුණු කළා.'], 'good');
    this.cue(S, { k: 'built', id: b.id, x: b.x + 0.5, y: b.y + 0.5 });
    return true;
  },
  setAim(S, id, aim) { const b = S.C.byId.get(id); if (b) { b.aim = aim; this.sound(S, 'click'); } },
  /* first = nearest to the Temple of the Tooth by road, the one about to do harm */
  towerTarget(S, b, range) {
    const cx = b.x + 0.5, cy = b.y + 0.5, theirs = !!BUILDINGS[b.type].enemy, aim = theirs ? 'near' : b.aim || 'first', flow = aim === 'first' ? this.enemyFlow(S, 'palace') : null;
    let best = null, score = Infinity;
    for (const e of S.units) {
      if (e.side !== (theirs ? 0 : 1) || e.hp <= 0 || e.k === 'relic') continue;
      const d = Math.hypot(e.x - cx, e.y - cy);
      if (d > range) continue;
      const v = aim === 'near' ? d : aim === 'strong' ? -e.hp : aim === 'weak' ? e.hp : flow[Math.floor(e.y) * N + Math.floor(e.x)] + d * 0.001;
      if (v < score || !best) { score = v; best = e; }
    }
    return best;
  },

  count(S, type) { let n = 0; for (const b of S.blds) if (b.type === type) n++; return n; },
  capacity(S) { return 12 + 6 * this.count(S, 'house'); },
  /* may this chapter build it? */
  allowed(S, type) { const m = MISSIONS[S.mi]; return !m.build || m.build.includes(type); },
  riceCap(S) { return 250 + 350 * this.count(S, 'granary'); },

  food(S) { return FOODS.reduce((n, g) => n + S.res[g], 0); },
  appetite(S) { return S.pop * 0.011 * this.RATION[S.ration] + S.units.reduce((n, u) => n + (u.side === 0 && u.k !== 'relic' && u.k !== 'king' ? 1 : 0), 0) * 0.006; },
  /* a meal is made of what there is, most of it from what there is most of */
  eat(S, need) {
    const all = this.food(S);
    if (all <= 0) return;
    const left = Math.max(0, 1 - need / all);
    for (const g of FOODS) S.res[g] *= left;
  },

  staff(S) {
    let free = S.pop;
    for (const type of ['paddy', 'chena', 'vegplot', 'fishery', 'kos', 'polwatta', 'mill', 'sekkuwa', 'woodcutter', 'quarry', 'furnace', 'smithy', 'fletcher', 'swordsmith', 'gunsmith', 'garden', 'madige', 'hunter', 'cottonfield', 'loom']) for (const b of S.blds) {
      if (b.type !== type) continue;
      b.staff = Math.min(BUILDINGS[type].jobs, free);
      free -= b.staff;
    }
    S.idle = free;
  },

  /* ---------------- units ---------------- */
  addUnit(S, k, side, x, y, who) {
    const U = UNITS[k], D = this.DIFF[S.diff];
    let hp = U.hp * (side === 1 ? D.hp : 1);
    if (k === 'angam' && S.buff.angamHp) hp *= 1.2;
    const u = { id: S.nextId++, k, side, x, y, hp, max: hp, cd: 0, order: null, last: -99, moving: false, face: 1, post: { x, y } };
    if (who) u.who = who;
    S.units.push(u);
    return u;
  },

  passable(S, x, y, side, angam) {
    if (x < 0 || y < 0 || x >= N || y >= N) return false;
    const k = S.C.map.t[y * N + x];
    if (k === WATER || k === MOUNTAIN || (k === ROCK && !angam)) return false;
    const id = S.C.occ[y * N + x];
    if (!id) return true;
    const b = S.C.byId.get(id);
    if (b.type === 'thorn' || b.type === 'rockfall' || BUILDINGS[b.type].yard || BUILDINGS[b.type].open) return true;
    return !!BUILDINGS[b.type].gate && side === (BUILDINGS[b.type].enemy ? 1 : 0);
  },

  freeTile(S, cx, cy, side) {
    cx = Math.max(0, Math.min(N - 1, cx)); cy = Math.max(0, Math.min(N - 1, cy));
    for (let r = 0; r < 12; r++) for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
      if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) !== r) continue;
      if (this.passable(S, x, y, side)) return { x, y };
    }
    return { x: cx, y: cy };
  },

  hall(S, type) { let best = null; for (const b of S.blds) if (b.type === type && (!best || (b.lvl || 1) > (best.lvl || 1))) best = b; return best; },

  canTrain(S, k) {
    const U = UNITS[k];
    if (!this.unitOpen(S, k)) return 'need_' + U.at;
    if (!this.count(S, U.at)) return 'need_' + U.at;
    for (const g in U.cost) if (S.res[g] < U.cost[g]) return 'cost';
    if (S.pop <= 6) return 'people';
    if (S.units.filter((u) => u.side === 0 && u.k !== 'king').length + S.queue.length >= 70) return 'army';
    return true;
  },

  /* some kinds of fighter are not to be had before their year */
  rising(S) { const m = MISSIONS[S.mi]; return !m.endless && m.year >= RISING_YEAR; },
  unitOpen(S, k) {
    const m = MISSIONS[S.mi], U = UNITS[k];
    if (U.rising) return this.rising(S);
    if (m.endless) return true;
    return !(U.from && m.year < U.from) && !(U.royal && m.year >= RISING_YEAR);
  },
  /* what a man is called and how he looks: in the rising ours are rebels */
  kindOf(S, k, side) { return (!side && this.rising(S) && RISING[k]) || k; },
  /* what a man is drawn as: the king is always the king, mounted, though in the field he fights as a commander */
  shownAs(S, u) { return u.who === 'king' ? 'king' : this.kindOf(S, u.k, u.side); },

  train(S, k) {
    const ok = this.canTrain(S, k);
    if (ok !== true) return ok;
    for (const g in UNITS[k].cost) S.res[g] -= UNITS[k].cost[g];
    S.pop -= 1;
    S.queue.push({ k, left: UNITS[k].time });
    this.staff(S);
    this.sound(S, 'click');
    return true;
  },

  /* ---------------- calling up the provinces ---------------- */
  levyOpen(S) { const b = MISSIONS[S.mi].build; return !b || b.includes('barracks') || b.includes('angam'); },
  levyState(S) { return S.levy || (S.levy = { asked: {}, due: [], last: {} }); },
  loyalty(S, id) {
    let v = DISAVAS[id].loyal;
    for (const y of DISAVA_YEARS) if (MISSIONS[S.mi].year >= y.from && MISSIONS[S.mi].year <= y.to) v += y.add[id] || 0;
    return Math.max(0, Math.min(100, v));
  },
  /* every point that decides the answer, so the player can see why */
  levyPoints(S, id, gift) {
    const D = DISAVAS[id], L = this.levyState(S), out = [['base', 10], ['loyalty', Math.round(this.loyalty(S, id) * 0.6)], ['people', Math.round((S.popularity - 50) * 0.5)]];
    const chiefs = Object.values(S.chiefs || {});
    if (chiefs.length) out.push(['chiefs', Math.round((chiefs.reduce((a, v) => a + v, 0) / chiefs.length - 50) * 0.3)]);
    if (GIFTS[gift].pts) out.push(['gift', GIFTS[gift].pts]);
    out.push(['far', -4 * D.far]);
    /* the weeks of sowing and reaping */
    if ([1, 2, 3, 8, 9].includes(S.month)) out.push(['fields', -10]);
    if (L.asked[id] !== undefined && S.t - L.asked[id] < 240) out.push(['again', -25]);
    const others = Object.keys(L.asked).filter((k) => k !== id && S.t - L.asked[k] < 240 && L.last[k] && L.last[k].men).length;
    if (others) out.push(['many', -10 * others]);
    return out;
  },
  levyMen(score) { return score >= 60 ? 8 : score >= 45 ? 5 : score >= 30 ? 2 : 0; },
  canLevy(S, id, gift) {
    const L = this.levyState(S);
    if (!this.levyOpen(S)) return 'peace';
    if (L.due.some((d) => d.id === id)) return 'coming';
    if (L.asked[id] !== undefined && S.t - L.asked[id] < 60) return 'soon';
    for (const g in GIFTS[gift].cost) if (S.res[g] < GIFTS[gift].cost[g]) return 'cost';
    return true;
  },
  levy(S, id, gift) {
    const ok = this.canLevy(S, id, gift);
    if (ok !== true) return ok;
    const L = this.levyState(S), parts = this.levyPoints(S, id, gift), score = parts.reduce((a, p) => a + p[1], 0);
    const men = this.levyMen(score), wait = DISAVAS[id].far * 35;
    for (const g in GIFTS[gift].cost) S.res[g] -= GIFTS[gift].cost[g];
    L.asked[id] = S.t;
    const reply = (L.last[id] = { parts, score, men, wait, gift });
    if (men) L.due.push({ id, n: men, at: S.t + wait });
    this.sound(S, men ? 'bell' : 'click');
    return reply;
  },
  /* the men arrive at the palace steps */
  stepLevy(S) {
    const L = S.levy;
    if (!L || !L.due.length) return;
    const P = S.C.map.palace;
    for (const d of L.due.filter((q) => q.at <= S.t)) {
      const D = DISAVAS[d.id];
      let room = 70 - S.units.filter((u) => u.side === 0 && u.k !== 'king').length - S.queue.length, came = 0;
      for (let i = 0; i < d.n && room > 0; i++, room--, came++) { const at = this.freeTile(S, P.x + (i % 4), P.y + 5 + ((i / 4) | 0), 0); this.addUnit(S, D.k, 0, at.x + 0.5, at.y + 0.5); }
      this.msg(S, [came + ' men have come from ' + D.n[0] + '.', D.n[1] + ' දිසාවෙන් හේවායින් ' + came + ' දෙනෙක් පැමිණියා.'], 'good');
      this.sound(S, 'ready');
    }
    L.due = L.due.filter((q) => q.at > S.t);
  },

  picked(S, ids) { const set = new Set(ids); return S.units.filter((u) => set.has(u.id) && u.side === 0); },

  order(S, ids, x, y, target) {
    const list = this.picked(S, ids);
    if (!list.length) return;
    for (const u of list) { u.stance = u.k === 'king' ? 'hold' : null; u.patrol = null; }
    if (target) for (const u of list) u.order = { a: target };
    else {
      this.places(S, list, x, y).forEach(([u, p]) => { u.order = { x: p.x, y: p.y }; u.post = { x: p.x, y: p.y }; });
    }
    this.sound(S, 'order');
  },

  /* ---------------- formations and standing orders ---------------- */
  /* the places of n fighters as [to the right, to the front], front rank first */
  slots(form, n) {
    const out = [];
    if (form === 'column') for (let i = 0; i < n; i++) out.push([(i % 2) - 0.5, -((i / 2) | 0)]);
    else if (form === 'wedge') for (let i = 0, row = 0; i < n; row++) for (let j = 0; j <= row && i < n; j++, i++) out.push([j - row / 2, -row]);
    else {
      const w = form === 'line' ? Math.min(n, 12) : Math.ceil(Math.sqrt(n)), gap = form === 'loose' ? 2.2 : 1;
      for (let i = 0; i < n; i++) out.push([((i % w) - (w - 1) / 2) * gap, -((i / w) | 0) * gap]);
    }
    return out;
  },

  /* where each of the group should stand round (x, y): facing the way it goes, blades in front, bows and guns behind */
  places(S, list, x, y, face) {
    const n = list.length;
    let cx = 0, cy = 0;
    for (const u of list) { cx += u.x / n; cy += u.y / n; }
    let [fx, fy] = face || [x - cx, y - cy];
    let d = Math.hypot(fx, fy);
    if (d < 0.6) {
      /* standing still: turn to the nearest enemy */
      const e = this.nearest(S, { x: cx, y: cy }, 1, 99);
      [fx, fy] = e ? [e.x - cx, e.y - cy] : [1, 1];
      d = Math.hypot(fx, fy) || 1;
    }
    fx /= d; fy /= d;
    const slots = this.slots(list[0].form || 'square', n), mean = slots.reduce((a, s) => a + s[1] / n, 0);
    return [...list].sort((a, b) => UNITS[a.k].range - UNITS[b.k].range).map((u, i) => {
      const [r, f] = slots[i];
      let tx = x + (-fy * r + fx * (f - mean)) * 0.75, ty = y + (fx * r + fy * (f - mean)) * 0.75;
      if (!this.passable(S, Math.floor(tx), Math.floor(ty), 0, u.k === 'angam')) {
        const q = this.freeTile(S, Math.floor(tx), Math.floor(ty), 0); tx = q.x + 0.5; ty = q.y + 0.5;
      }
      return [u, { x: tx, y: ty }];
    });
  },

  form(S, ids, form) {
    const list = this.picked(S, ids).filter((u) => u.k !== 'relic' && u.k !== 'king');
    if (list.length < 2) return;
    let cx = 0, cy = 0;
    for (const u of list) { u.form = form; cx += u.x / list.length; cy += u.y / list.length; }
    this.places(S, list, cx, cy, [0, 0]).forEach(([u, p]) => { u.stance = u.stance === 'hold' ? 'hold' : null; u.patrol = null; u.order = { x: p.x, y: p.y }; u.post = { x: p.x, y: p.y }; });
    this.sound(S, 'order');
  },

  /* 'hunt': go and attack. 'hold': stand fast. 'stop': leave off */
  command(S, ids, what) {
    const list = this.picked(S, ids).filter((u) => u.k !== 'relic');
    if (what === 'hunt' && !S.units.some((u) => u.side === 1) && !S.blds.some((b) => BUILDINGS[b.type].enemy)) return 'noenemy';
    for (const u of list) {
      u.order = null; u.patrol = null;
      u.stance = u.k === 'king' ? 'hold' : what === 'stop' ? null : what;
      u.post = { x: u.x, y: u.y };
    }
    if (list.length) this.sound(S, what === 'hunt' ? 'horn' : 'order');
    return true;
  },

  /* walk to and fro between here and there, fighting whatever is met */
  patrol(S, ids, x, y) {
    const list = this.picked(S, ids).filter((u) => u.k !== 'relic');
    if (!list.length) return;
    this.places(S, list, x, y).forEach(([u, p]) => {
      if (u.up) this.climbDown(S, u);
      u.order = null; u.stance = 'patrol';
      u.patrol = { a: { x: u.x, y: u.y }, b: p, to: 'b' };
      u.post = { x: u.x, y: u.y };
    });
    this.sound(S, 'order');
  },

  hidden(S, u) {
    if (u.side !== 0 || u.k === 'relic' || u.k === 'elephant') return false;
    if (S.C.map.t[Math.floor(u.y) * N + Math.floor(u.x)] !== FOREST) return false;
    return (u.k === 'angam' || UNITS[u.k].stalks || !u.moving) && S.t - u.last > 4;
  },

  loyal(S, c) { return (S.chiefs[c] || 0) >= 60; },
  raining(S) { return RAINY.includes(S.month) || (!!S.omen && S.omen.k === 'storm') || S.rainUntil > S.t; },
  /* in the rainless months, and in a great drought, the river is a bed of sand */
  riverDry(S) { return !this.raining(S) && (DRY.includes(S.month) || (!!S.omen && S.omen.k === 'drought')); },

  /* ---------------- path finding ---------------- */
  dirty(S) { if (S.C) { S.C.flows.clear(); S.C.enemy = {}; S.C.kingPath = null; S.C.routes.clear(); S.C.hauls.clear(); } },

  enemyFlow(S, goal) {
    if (S.C.enemy[goal]) return S.C.enemy[goal];
    const b = S.blds.find((q) => q.type === goal) || S.blds.find((q) => q.type === 'palace');
    return b ? (S.C.enemy[goal] = this.flowTo(S, b)) : null;
  },

  /* the way in for an enemy making for building b: round walls if he can, through them if he must */
  flowTo(S, b) {
    const m = S.C.map, s = BUILDINGS[b.type].size, goals = [];
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) goals.push((b.y + y) * N + b.x + x);
    const cost = (i) => {
      const k = m.t[i];
      if (k === WATER || k === MOUNTAIN || k === ROCK) return Infinity;
      let c = k === ROAD ? 1 : k === FOREST ? 2.2 : k === FORD ? 2.5 : 1.3;
      const id = S.C.occ[i];
      if (id && BUILDINGS[S.C.byId.get(id).type].part) return BUILDINGS[S.C.byId.get(id).type].gate ? 1.3 : Infinity;
      if (id) { const q = S.C.byId.get(id); if (BUILDINGS[q.type].block || BUILDINGS[q.type].gate) c += 25; else if (q.type === 'thorn') c += 4; else if (q.type !== 'rockfall' && !BUILDINGS[q.type].yard && !BUILDINGS[q.type].open && q !== b) c += 9; }
      return c;
    };
    return World.flow(goals, cost);
  },

  ourFlow(S, x, y, angam) {
    const key = (angam ? 'a' : 'n') + (y * N + x);
    let f = S.C.flows.get(key);
    if (f) return f;
    const m = S.C.map;
    f = World.flow([y * N + x], (i) => {
      if (!this.passable(S, i % N, (i / N) | 0, 0, angam)) return Infinity;
      const k = m.t[i];
      return k === ROAD ? 0.85 : k === FOREST ? (angam ? 1 : 1.5) : k === FORD || k === ROCK ? 2.2 : 1;
    });
    if (S.C.flows.size > 40) S.C.flows.delete(S.C.flows.keys().next().value);
    S.C.flows.set(key, f);
    return f;
  },

  /* the next tile downhill on a flow field, or -1 */
  downhill(flow, x, y) {
    const cx = Math.floor(x), cy = Math.floor(y);
    let best = -1, bd = flow[cy * N + cx];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const d = flow[ny * N + nx];
      if (d >= bd) continue;
      if (dx && dy && (flow[cy * N + nx] === Infinity || flow[ny * N + cx] === Infinity)) continue;
      bd = d; best = ny * N + nx;
    }
    return best;
  },

  walk(S, u, tx, ty, dist) {
    const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy);
    if (d < 1e-4) return true;
    const s = Math.min(1, dist / d);
    u.x += dx * s; u.y += dy * s;
    if (Math.abs(dx - dy) > 0.05) u.face = dx - dy > 0 ? 1 : -1;
    u.dir = Math.atan2(dx, dy);
    if (UNITS[u.k].mount) { if (u.ran === undefined || S.t - u.still > 0.25) u.ran = S.t; u.still = S.t; }
    u.moving = true;
    return s >= 1;
  },

  speed(S, u) {
    let v = UNITS[u.k].speed;
    const k = S.C.map.t[Math.floor(u.y) * N + Math.floor(u.x)];
    if (u.form === 'column') v *= 1.15;
    if (k === FORD) v *= this.raining(S) && u.side === 1 ? 0.35 : 0.65;
    else if (k === ROAD) v *= 1.15;
    else if (k === FOREST && u.k !== 'angam') v *= UNITS[u.k].mount ? 0.45 : u.k === 'vedda' ? 1 : u.side === 1 ? 0.65 : 0.8;
    return v;
  },

  /* move one of ours towards a point */
  goTo(S, u, x, y, dt) {
    const step = this.speed(S, u) * dt;
    if (Math.floor(u.x) === Math.floor(x) && Math.floor(u.y) === Math.floor(y)) return this.walk(S, u, x, y, step);
    const flow = this.ourFlow(S, Math.floor(x), Math.floor(y), u.k === 'angam');
    const n = this.downhill(flow, u.x, u.y);
    if (n < 0) return true; /* no way there */
    this.walk(S, u, (n % N) + 0.5, ((n / N) | 0) + 0.5, step);
    return false;
  },

  /* ---------------- carrying ---------------- */
  /* What a building makes lies beside it until a man has carried it in. He goes to the nearest store:
     the treasury, or a granary, which takes any load, so one built beside a far quarry shortens the walk.
     Weapons go to an armory if there is one. A long walk also costs output, down to seven tenths. */
  CARRIES: ['paddy', 'chena', 'vegplot', 'polwatta', 'fishery', 'kos', 'cottonfield', 'woodcutter', 'quarry', 'furnace', 'garden', 'mill', 'sekkuwa', 'loom'],
  PACE: 1.6, /* squares a second; faster where the way is paved */
  carries(type) { return this.CARRIES.includes(type) || !!BUILDINGS[type].makes; },
  centre(type, x, y) { const h = BUILDINGS[type].size / 2; return { x: x + h, y: y + h }; },
  /* where a load from a building of this kind, standing here, would be taken */
  depot(S, type, x, y) {
    const kinds = !BUILDINGS[type].makes ? ['store', 'granary', 'palace'] : S.blds.some((q) => q.type === 'armory') ? ['armory'] : ['store', 'palace'];
    const a = this.centre(type, x, y);
    let best = null, bd = Infinity;
    for (const q of S.blds) if (kinds.includes(q.type)) {
      const c = this.centre(q.type, q.x, q.y), d = Math.hypot(c.x - a.x, c.y - a.y);
      if (d < bd) { bd = d; best = q; }
    }
    return best && { b: best, d: bd };
  },
  haulAt(d) { return Math.max(0.7, Math.min(1, 1 - (d - 9) * 0.02)); },
  haul(S, b) {
    let h = S.C.hauls.get(b.id);
    if (h === undefined) {
      const to = this.carries(b.type) && this.depot(S, b.type, b.x, b.y);
      S.C.hauls.set(b.id, (h = to ? this.haulAt(to.d) : 1));
    }
    return h;
  },
  door(S, b) {
    const s = BUILDINGS[b.type].size, x = b.x + (s >> 1), y = b.y + s;
    return this.passable(S, x, y, 0) ? { x, y } : this.freeTile(S, x, y, 0);
  },
  /* the way from a building's door to its store's door, worked out once until something is built or broken */
  route(S, b) {
    let r = S.C.routes.get(b.id);
    if (r !== undefined) return r;
    const to = this.depot(S, b.type, b.x, b.y);
    r = null;
    if (to) {
      const a = this.door(S, b), z = this.door(S, to.b), flow = this.ourFlow(S, z.x, z.y), pts = [[a.x + 0.5, a.y + 0.5]], at = [0];
      let x = pts[0][0], y = pts[0][1], len = 0, paved = 0;
      const step = (nx, ny) => { len += Math.hypot(nx - x, ny - y); x = nx; y = ny; pts.push([x, y]); at.push(len); if (S.C.map.t[Math.floor(y) * N + Math.floor(x)] === ROAD) paved++; };
      for (let i = 0; i < 160 && (Math.floor(x) !== z.x || Math.floor(y) !== z.y); i++) {
        const n = this.downhill(flow, x, y);
        if (n < 0) { step(z.x + 0.5, z.y + 0.5); break; }
        step((n % N) + 0.5, ((n / N) | 0) + 0.5);
      }
      r = { pts, at, len, pace: this.PACE * (1 + 0.4 * paved / Math.max(1, pts.length - 1)) };
    }
    S.C.routes.set(b.id, r);
    return r;
  },
  /* where a carrier is, for the screen to draw him */
  carrierAt(S, b) {
    const c = b.carry, r = c && this.route(S, b);
    if (!r) return null;
    const s = Math.max(0, Math.min(r.len, c.back ? r.len - c.s : c.s));
    let i = 1;
    while (i < r.at.length - 1 && r.at[i] < s) i++;
    const p = r.pts[i - 1], q = r.pts[i] || p, k = (s - r.at[i - 1]) / ((r.at[i] - r.at[i - 1]) || 1);
    const way = c.back ? -1 : 1;
    return { x: p[0] + (q[0] - p[0]) * k, y: p[1] + (q[1] - p[1]) * k, dir: Math.atan2((q[0] - p[0]) * way, (q[1] - p[1]) * way), g: c.g, back: c.back };
  },
  /* put by what has been made, send a man off with it, and count it in when he gets there */
  made(b, g, n) { if (!b.pile) b.pile = {}; b.pile[g] = (b.pile[g] || 0) + n; },
  /* what is made but not yet in */
  coming(S, g) {
    let n = 0;
    for (const b of S.blds) n += ((b.pile && b.pile[g]) || 0) + (b.carry && b.carry.g === g ? b.carry.n : 0);
    return n;
  },
  stepCarry(S, b, dt) {
    const c = b.carry;
    if (c) {
      const r = this.route(S, b);
      c.s += (r ? r.pace : this.PACE) * dt;
      if (r && c.s < r.len) return;
      if (c.back) delete b.carry;
      else { S.res[c.g] += c.n; c.n = 0; c.back = true; c.s = 0; }
      return;
    }
    let g = null, most = 0;
    for (const k in b.pile) if (b.pile[k] > most) { most = b.pile[k]; g = k; }
    /* a weapon goes at once; other things when there is a load worth the walk */
    if (most < (BUILDINGS[b.type].makes ? 1 : 2)) return;
    const n = Math.floor(most);
    b.pile[g] -= n;
    if (!this.route(S, b)) { S.res[g] += n; return; }
    b.carry = { g, n, s: 0, back: false };
  },

  /* ---------------- men on the walls ---------------- */
  /* where on each defence a man can stand (in squares), and how much farther he shoots from there */
  WALLS: { wall: [[0.5, 0.5]], gate: [[0.14, 0.5], [0.86, 0.5]], tower: [[0.24, 0.78], [0.78, 0.74]] },
  HEIGHT: { wall: 1, gate: 1.5, tower: 2 },
  canMount(u) { return u.side === 0 && (u.k === 'archer' || u.k === 'gunner' || u.k === 'vedda'); },
  reach(u) { return UNITS[u.k].range + (u.up ? this.HEIGHT[u.upOn] || 1 : 0); },
  /* the defences joined to this one, nearest first */
  stretch(S, b) {
    const out = [b], seen = new Set([b.id]);
    for (let i = 0; i < out.length && out.length < 60; i++) for (const [dx, dy] of this.ROUND) {
      const x = out[i].x + dx, y = out[i].y + dy;
      if (x < 0 || y < 0 || x >= N || y >= N) continue;
      const n = S.C.occ[y * N + x] && S.C.byId.get(S.C.occ[y * N + x]);
      if (n && this.WALLS[n.type] && !seen.has(n.id)) { seen.add(n.id); out.push(n); }
    }
    return out;
  },
  /* who stands on a place, or is on the way to it */
  onPlace(S, id, slot) { return S.units.some((u) => (u.up === id && u.slot === slot) || (u.order && u.order.up === id && u.order.slot === slot)); },
  /* send the bowmen and musketeers among `ids` up, spreading along the wall from the stone pointed at; gives how many went */
  mount(S, ids, bid) {
    const b = S.C.byId.get(bid);
    if (!b || !this.WALLS[b.type]) return 0;
    const men = this.picked(S, ids).filter((u) => this.canMount(u));
    if (!men.length) return 0;
    for (const u of men) if (u.order && u.order.up) u.order = null;
    const run = this.stretch(S, b), on = new Set(run.map((q) => q.id)), free = [];
    for (const q of run) this.WALLS[q.type].forEach((_, slot) => { if (!this.onPlace(S, q.id, slot)) free.push([q.id, slot]); });
    men.sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y));
    let n = 0;
    for (const u of men) {
      if (u.up && on.has(u.up)) { u.order = null; n++; continue; }
      const place = free.shift();
      if (!place) break;
      u.order = { up: place[0], slot: place[1] }; u.stance = null; u.patrol = null; n++;
    }
    if (n) this.sound(S, 'order');
    return n;
  },
  /* the ground beside a defence, on the palace's side of it */
  foot(S, b) {
    const P = S.C.map.palace;
    let best = null, bd = Infinity;
    for (const [dx, dy] of this.ROUND) {
      const x = b.x + dx, y = b.y + dy;
      if (!this.passable(S, x, y, 0)) continue;
      const d = Math.hypot(x - P.x - 1, y - P.y - 1) + (dx && dy ? 0.4 : 0);
      if (d < bd) { bd = d; best = { x, y }; }
    }
    return best || this.freeTile(S, b.x, b.y, 0);
  },
  climbDown(S, u) {
    const b = S.C.byId.get(u.up), f = b ? this.foot(S, b) : this.freeTile(S, Math.floor(u.x), Math.floor(u.y), 0);
    u.x = f.x + 0.5; u.y = f.y + 0.5; u.post = { x: u.x, y: u.y };
    delete u.up; delete u.upOn; delete u.upLvl; delete u.slot;
  },
  /* a man up on the stones shoots what he can reach and stays; true while he stays */
  stepUp(S, u) {
    const b = S.C.byId.get(u.up), o = u.order;
    if (!b || (o && (o.x !== undefined || (o.up && o.up !== u.up))) || u.stance === 'hunt' || u.stance === 'patrol') { this.climbDown(S, u); return false; }
    u.upOn = b.type; u.upLvl = b.lvl || 1;
    const r = this.reach(u), named = o && o.a && S.units.find((q) => q.id === o.a && q.hp > 0 && Math.hypot(q.x - u.x, q.y - u.y) <= r);
    const foe = named || this.nearest(S, u, 1, r);
    if (foe) this.strike(S, u, foe);
    return true;
  },

  /* ---------------- fighting ---------------- */
  bdist(u, b) {
    const s = BUILDINGS[b.type].size;
    return Math.hypot(u.x - Math.max(b.x, Math.min(u.x, b.x + s)), u.y - Math.max(b.y, Math.min(u.y, b.y + s)));
  },

  nearest(S, u, side, r) {
    let best = null, bd = r;
    for (const e of S.units) {
      if (e.side !== side || e.hp <= 0) continue;
      const d = Math.hypot(e.x - u.x, e.y - u.y);
      if (d >= bd) continue;
      if (side === 0 && d > 1.7 && this.hidden(S, e)) continue;
      /* no blade reaches a man on the wall */
      if (side === 0 && e.up && !(u.k && UNITS[u.k].shot)) continue;
      if (e.k === 'king' && S.C.kingHome && !u.hunt) continue;
      best = e; bd = d;
    }
    return best;
  },

  hurt(S, e, dmg) {
    if (e.hp <= 0) return;
    if (e.form === 'square') dmg *= 0.85;
    if (e.up) dmg *= 0.5; /* the parapet takes half of it */
    if (e.k === 'king' && S.C.kingHome) dmg *= 0.6; /* his guards and his own halls shield him */
    e.hp -= dmg;
    e.hitT = S.t;
    if (e.hp > 0) return;
    if (e.side === 1) S.stats.kills++; else if (e.k !== 'relic') S.stats.lost++;
    this.sound(S, 'fall');
    S.fx.push({ k: 'fall', x: e.x, y: e.y, t: 0, d: 2.6, who: e.k, side: e.side, dir: e.dir || 0 });
    if (e.k === 'porter') { S.porters++; this.msg(S, ['A supply porter is taken. The enemy goes hungrier.', 'සැපයුම් උසුලන්නෙක් අල්ලා ගත්තා. සතුරා තව බඩගිනි වේවි.'], 'good'); }
    if (e.k === 'relic') this.lose(S, ['The Sacred Tooth Relic is lost. No king can rule without it.', 'ශ්‍රී දන්ත ධාතුව අහිමි විය. එය නොමැතිව කිසිවෙකුට රජකම් කළ නොහැක.']);
    if (e.who === 'king') this.lose(S, ['The king has fallen.', 'රජතුමා සටනේ වැටුණා.']);
    if (e.who && e.who !== 'king') this.msg(S, [WHO[e.who].n[0] + ' is wounded and carried from the field.', WHO[e.who].n[1] + ' තුවාල ලබා යුද බිමෙන් ගෙන යයි.'], 'bad');
  },

  hitBuilding(S, b, dmg) {
    if ((b.type === 'wall' || b.type === 'tower' || b.type === 'gate') && this.loyal(S, 'molligoda')) dmg *= 0.7;
    if (b.type === 'palace' && MISSIONS[S.mi].palaceFree) return;
    if (b.type === 'palace' && S.t - (b.hit || -9) > 0.6) this.cue(S, { k: 'shake', v: 0.22 });
    b.hp -= dmg;
    b.hit = S.t;
    if (b.type === 'palace' && S.t - (S.alarm || -99) > 12) { S.alarm = S.t; const n = this.seatName(S); this.msg(S, [n[0] + ' is under attack!', n[1] + 'ට පහර දෙනවා!'], 'bad'); this.sound(S, 'horn'); this.cue(S, { k: 'foe', t: 'storm' }); }
    if (b.hp > 0) return;
    /* the men on it come down with the stones */
    for (const u of S.units) if (u.up === b.id) { this.climbDown(S, u); u.hp = Math.max(1, u.hp - u.max * 0.2); }
    this.removeBuilding(S, b);
    this.sound(S, 'crash');
    this.cue(S, { k: 'shake', v: 0.5 });
    S.fx.push({ k: 'collapse', x: b.x + BUILDINGS[b.type].size / 2, y: b.y + BUILDINGS[b.type].size / 2, t: 0, d: 2.2, s: BUILDINGS[b.type].size });
    if (b.type === 'palace') { const n = this.seatName(S); this.lose(S, [n[0] + ' has fallen.', n[1] + ' බිඳ වැටුණා.']); }
    else if (b.type === 'camp') this.lose(S, ['The hidden camp was found and destroyed.', 'රහස් කඳවුර සොයාගෙන විනාශ කළා.']);
    else if (BUILDINGS[b.type].part) { if (BUILDINGS[b.type].gate) this.msg(S, ['The gate is broken in!', 'දොරටුව බිඳගත්තා!'], 'good'); }
    else if (BUILDINGS[b.type].enemy) { S.razed[b.type] = (S.razed[b.type] || 0) + 1; const n = BUILDINGS[b.type].n; this.msg(S, [n[0] + ' is destroyed!', n[1] + ' විනාශ කළා!'], 'good'); }
    this.staff(S);
  },

  damageOf(S, u) {
    let dmg = UNITS[u.k].dmg;
    if (u.side === 1) {
      /* rebels fight the harder with their chief among them */
      const led = UNITS[u.k].rebel && !UNITS[u.k].chief && S.units.some((q) => q.k === 'rebchief' && q.hp > 0 && Math.abs(q.x - u.x) < 4 && Math.abs(q.y - u.y) < 4);
      return dmg * this.DIFF[S.diff].dmg * (led ? 1.15 : 1);
    }
    if (u.pow) dmg *= u.pow;
    if (u.up) dmg *= 1.15;
    if ((u.form === 'wedge' && UNITS[u.k].range < 2) || (u.form === 'line' && UNITS[u.k].range >= 2)) dmg *= 1.15;
    if (this.loyal(S, 'ehelepola')) dmg *= 1.15;
    if (u.k === 'angam' && S.buff.angamDmg) dmg *= 1.2;
    if (this.hidden(S, u)) dmg *= this.loyal(S, 'keppetipola') ? 2.7 : 2;
    for (const q of S.units) if (q.k === 'leader' && q.side === 0 && q !== u && Math.abs(q.x - u.x) < 4 && Math.abs(q.y - u.y) < 4) { dmg *= 1.15; break; }
    return dmg;
  },

  /* strike a unit (e) or a building (b) */
  strike(S, u, e, b) {
    if (u.cd > 0) return;
    const U = UNITS[u.k], dmg = this.damageOf(S, u);
    u.cd = U.cd * (0.9 + this.rand(S) * 0.2);
    let hard = dmg;
    if (e) {
      const V2 = UNITS[e.k];
      /* a set spear stops a horse; a mace gets through a shield wall and wrecks a gun; a great shield turns shot */
      if (V2.mount && (u.k === 'spear' || u.k === 'rebspear')) hard *= 1.8;
      if (U.breaker && (V2.armour || e.k === 'cannon' || e.k === 'mortar' || e.k === 'gingal')) hard *= 1.5;
      if (V2.shield && U.shot) hard *= V2.shield;
    }
    /* a horseman who comes in at the gallop strikes twice as hard */
    if (U.mount && u.ran !== undefined && S.t - u.ran > 1.2 && S.t - u.still < 0.6) { hard *= 2; this.cue(S, { k: 'shake', v: 0.08 }); }
    u.ran = undefined;
    const s = b ? BUILDINGS[b.type].size / 2 : 0;
    const tx = e ? e.x : b.x + s, ty = e ? e.y : b.y + s;
    if (U.powder && this.raining(S) && this.rand(S) < 0.45) { S.fx.push({ k: 'fizz', x: u.x, y: u.y, t: 0, d: 0.5 }); return; }
    if (u.side === 0 && this.hidden(S, u) && S.t - (S.ambAt || -9) > 6) {
      S.ambAt = S.t; S.stats.ambush++;
      this.cue(S, { k: 'ambush', x: u.x, y: u.y });
      this.sound(S, 'ambush');
    }
    if (u.k === 'cannon' || u.k === 'gingal' || u.k === 'mortar') this.cue(S, { k: 'shake', v: 0.16 });
    u.last = S.t;
    u.swing = S.t;
    u.dir = Math.atan2(tx - u.x, ty - u.y);
    if (Math.abs((tx - u.x) - (ty - u.y)) > 0.05) u.face = (tx - u.x) - (ty - u.y) > 0 ? 1 : -1;
    if (U.shot) { S.fx.push({ k: U.shot, x: u.x, y: u.y, tx, ty, t: 0, d: 0.25, high: !!u.up }); this.sound(S, U.shot === 'arrow' ? 'arrow' : u.k === 'cannon' || u.k === 'gingal' || u.k === 'mortar' ? 'boom' : 'shot'); }
    else this.sound(S, 'clash');
    if (e) {
      if (U.splash) { for (const q of S.units) if (q.side === e.side && !(q.k === 'king' && q !== e && S.C.kingHome) && Math.hypot(q.x - e.x, q.y - e.y) <= U.splash) this.hurt(S, q, hard * (q === e ? 1 : q.form === 'loose' ? 0.3 : 0.6)); S.fx.push({ k: 'dust', x: e.x, y: e.y, t: 0, d: 0.5 }); }
      else this.hurt(S, e, hard);
    } else this.hitBuilding(S, b, hard * (u.k === 'cannon' || u.k === 'gingal' || u.k === 'elephant' ? 2.2 : u.k === 'mortar' ? 1.8 : U.sapper ? 3 : U.breaker ? 1.5 : U.shot ? 0.45 : 0.8));
  },

  /* ---------------- each side thinks ---------------- */
  stepOurs(S, u, dt) {
    if (u.up && this.stepUp(S, u)) return;
    const U = UNITS[u.k], o = u.order;
    if (o && o.up) {
      const b = S.C.byId.get(o.up);
      if (!b) { u.order = null; return; }
      if (this.bdist(u, b) <= 1.05) {
        const [ox, oy] = this.WALLS[b.type][o.slot] || [0.5, 0.5];
        u.up = b.id; u.slot = o.slot; u.upOn = b.type; u.upLvl = b.lvl || 1;
        u.x = b.x + ox; u.y = b.y + oy; u.order = null; u.post = { x: u.x, y: u.y };
        return;
      }
      const f = this.foot(S, b);
      if (this.goTo(S, u, f.x + 0.5, f.y + 0.5, dt) && this.bdist(u, b) > 1.05) u.order = null;
      return;
    }
    if (o && o.a) {
      const e = S.units.find((q) => q.id === o.a && q.hp > 0), b = e ? null : S.C.byId.get(o.a);
      if (!e && !b) { u.order = null; u.post = { x: u.x, y: u.y }; return; }
      const d = e ? Math.hypot(e.x - u.x, e.y - u.y) : this.bdist(u, b);
      if (d <= Math.max(U.range, 1.1)) this.strike(S, u, e, b);
      else if (e) this.approach(S, u, e.x, e.y, dt);
      else {
        const t = this.freeTile(S, Math.round(b.x + (u.x > b.x ? BUILDINGS[b.type].size : -1)), Math.round(b.y + (u.y > b.y ? BUILDINGS[b.type].size : -1)), 0);
        this.approach(S, u, t.x + 0.5, t.y + 0.5, dt);
      }
      return;
    }
    if (u.k === 'relic') { if (o && this.goTo(S, u, o.x, o.y, dt)) u.order = null; return; }
    if (o) {
      /* marching: still defend against a blade at arm's length */
      const near = this.nearest(S, u, 1, 1.2);
      if (near && U.range < 2) { this.strike(S, u, near); return; }
      if (this.approach(S, u, o.x, o.y, dt)) u.order = null;
      return;
    }
    if (u.stance === 'hunt') { this.stepHunt(S, u, dt); return; }
    if (u.stance === 'patrol') {
      const foe = this.nearest(S, u, 1, Math.max(U.range, 4));
      if (foe) {
        if (Math.hypot(foe.x - u.x, foe.y - u.y) <= Math.max(U.range, 1.1)) this.strike(S, u, foe);
        else this.goTo(S, u, foe.x, foe.y, dt);
        return;
      }
      const p = u.patrol[u.patrol.to];
      if (this.goTo(S, u, p.x, p.y, dt)) u.patrol.to = u.patrol.to === 'a' ? 'b' : 'a';
      u.post = { x: u.x, y: u.y };
      return;
    }
    const e = this.nearest(S, u, 1, Math.max(U.range, 4.2));
    /* idle men run to the king when the enemy has got in to him; men told to stand fast stay */
    if (!e && !u.stance && u.k !== 'king' && S.C.intruders.length && Math.hypot(u.x - S.C.king.x, u.y - S.C.king.y) < 12) {
      let foe = null, bd = Infinity;
      for (const q of S.C.intruders) { const d = Math.hypot(q.x - u.x, q.y - u.y); if (d < bd) { bd = d; foe = q; } }
      this.goTo(S, u, foe.x, foe.y, dt);
      u.post = { x: u.x, y: u.y };
      return;
    }
    if (e) {
      const d = Math.hypot(e.x - u.x, e.y - u.y);
      if (d <= Math.max(U.range, 1.1)) { this.strike(S, u, e); return; }
      /* told to stand fast: nobody leaves the line; otherwise lie in wait if hidden */
      const wait = u.stance === 'hold' || (this.hidden(S, u) && d > 2.4);
      if (!wait && Math.hypot(e.x - u.post.x, e.y - u.post.y) < 6) { this.goTo(S, u, e.x, e.y, dt); return; }
    } else {
      const camp = S.blds.find((b) => BUILDINGS[b.type].enemy && this.bdist(u, b) <= Math.max(U.range, 1.2));
      if (camp) { this.strike(S, u, null, camp); return; }
    }
    if (Math.hypot(u.post.x - u.x, u.post.y - u.y) > 0.3 && !(e && this.hidden(S, u))) this.goTo(S, u, u.post.x, u.post.y, dt);
  },

  /* ordered to attack: the nearest enemy first, then the enemy's camps */
  stepHunt(S, u, dt) {
    const U = UNITS[u.k], reach = Math.max(U.range, 1.2);
    const e = this.nearest(S, u, 1, 999);
    if (e) {
      if (Math.hypot(e.x - u.x, e.y - u.y) <= reach) this.strike(S, u, e);
      else this.approach(S, u, e.x, e.y, dt);
      return;
    }
    let camp = null, bd = Infinity;
    for (const b of S.blds) if (BUILDINGS[b.type].enemy) { const d = this.bdist(u, b); if (d < bd) { bd = d; camp = b; } }
    if (!camp) { u.stance = null; u.post = { x: u.x, y: u.y }; return; }
    if (bd <= reach) { this.strike(S, u, null, camp); return; }
    const t = this.freeTile(S, Math.round(camp.x + (u.x > camp.x ? BUILDINGS[camp.type].size : -1)), Math.round(camp.y + (u.y > camp.y ? BUILDINGS[camp.type].size : -1)), 0);
    this.approach(S, u, t.x + 0.5, t.y + 0.5, dt);
  },

  stepEnemy(S, u, dt) {
    const U = UNITS[u.k], ti = Math.floor(u.y) * N + Math.floor(u.x);
    const occ = S.C.occ[ti] ? S.C.byId.get(S.C.occ[ti]) : null;
    let slow = 1;
    if (occ && occ.type === 'thorn') { slow = 0.35; this.hurt(S, u, 5 * dt); occ.hp -= 2.5 * dt; if (occ.hp <= 0) this.removeBuilding(S, occ); }
    if (U.brit) {
      let sick = (this.raining(S) ? 0.22 : 0) + (S.C.map.t[ti] === FOREST ? 0.3 : 0);
      if (S.cityTaken && Math.hypot(u.x - S.C.map.palace.x - 1.5, u.y - S.C.map.palace.y - 1.5) < 9) sick += 0.12 + 0.05 * Math.min(12, S.porters);
      if (sick) this.hurt(S, u, sick * dt);
    }
    if (u.hp <= 0) return;
    if (this.huntKing(S, u, slow, dt)) return;
    if (u.k !== 'porter') {
      const e = this.nearest(S, u, 0, Math.max(U.range, 3.5));
      if (e) {
        const d = Math.hypot(e.x - u.x, e.y - u.y);
        if (d <= Math.max(U.range, 1.1)) { this.strike(S, u, e); return; }
        if (d < 3.5 && this.passable(S, Math.floor(u.x + (e.x - u.x) / d * 0.6), Math.floor(u.y + (e.y - u.y) / d * 0.6), 1)) { this.walk(S, u, e.x, e.y, this.speed(S, u) * slow * dt); return; }
      }
    }
    if (u.hold) {
      /* a garrison stands its ground */
      if (Math.hypot(u.hold.x - u.x, u.hold.y - u.y) > 0.6) this.walk(S, u, u.hold.x, u.hold.y, this.speed(S, u) * 0.6 * dt);
      return;
    }
    if (u.raid && this.stepRaid(S, u, slow, dt)) return;
    if (u.k !== 'porter' && u.cd <= 0) {
      const r = Math.max(U.range, 1.2);
      let tgt = null, bd = r;
      for (const b of S.blds) {
        if (BUILDINGS[b.type].enemy || b.type === 'thorn' || b.type === 'rockfall' || BUILDINGS[b.type].yard || BUILDINGS[b.type].open) continue;
        /* with the king indoors they storm in; only the great guns stand off and pound the walls */
        if (b.type === 'palace' && (MISSIONS[S.mi].palaceFree || (S.C.kingHome && u.k !== 'cannon' && u.k !== 'mortar'))) continue;
        const d = this.bdist(u, b);
        if (d < bd) { bd = d; tgt = b; }
      }
      if (tgt) { this.strike(S, u, null, tgt); return; }
    }
    const goal = u.goal || 'palace', flow = this.enemyFlow(S, goal);
    if (!flow) return;
    const n = this.downhill(flow, u.x, u.y);
    const dest = S.blds.find((b) => b.type === goal);
    if (dest && this.bdist(u, dest) < 1.6) {
      if (u.k === 'porter') { u.gone = true; return; }
      if (goal === 'palace' && MISSIONS[S.mi].palaceFree) {
        if (!S.cityTaken) { S.cityTaken = true; this.msg(S, ['The enemy has entered Senkadagala. It is empty.', 'සතුරා සෙංකඩගලට ඇතුළු විය. නගරය හිස්ය.'], 'bad'); this.sound(S, 'horn'); }
        u.hold = { x: u.x + this.rand(S) * 2 - 1, y: u.y + this.rand(S) * 2 - 1 };
        if (!this.passable(S, Math.floor(u.hold.x), Math.floor(u.hold.y), 1)) u.hold = { x: u.x, y: u.y };
        return;
      }
    }
    if (n < 0) return;
    const id = S.C.occ[n];
    if (id) {
      const b = S.C.byId.get(id);
      if (b.type !== 'thorn' && b.type !== 'rockfall' && !BUILDINGS[b.type].yard && !BUILDINGS[b.type].open && !BUILDINGS[b.type].enemy) { if (u.k !== 'porter') this.strike(S, u, null, b); return; }
    }
    this.walk(S, u, (n % N) + 0.5, ((n / N) | 0) + 0.5, this.speed(S, u) * slow * dt);
  },

  separate(S) {
    const a = S.units;
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
      const p = a[i], q = a[j], dx = q.x - p.x, dy = q.y - p.y;
      if (p.up || q.up) continue;
      if (dx > 0.45 || dx < -0.45 || dy > 0.45 || dy < -0.45) continue;
      const d = Math.hypot(dx, dy);
      if (d >= 0.45) continue;
      const push = (0.45 - d) * 0.25, nx = d > 0.001 ? dx / d : 1, ny = d > 0.001 ? dy / d : 0.3;
      if (this.passable(S, Math.floor(p.x - nx * push), Math.floor(p.y - ny * push), p.side)) { p.x -= nx * push; p.y -= ny * push; }
      if (this.passable(S, Math.floor(q.x + nx * push), Math.floor(q.y + ny * push), q.side)) { q.x += nx * push; q.y += ny * push; }
    }
  },

  /* ---------------- trade ---------------- */
  sellPrice(S, place, g) { const P = PLACES[place]; return GOODS[g].price * (P.buys[g] || 0.7) * S.prices[place][g]; },
  buyPrice(S, place, g) { const P = PLACES[place]; return P.sells[g] ? GOODS[g].price * P.sells[g] * 1.15 * S.prices[place][g] : null; },

  send(S, cid, o) {
    const c = S.caravans.find((q) => q.id === cid);
    if (!c || c.state !== 'idle') return 'busy';
    if (S.closed[o.place]) return 'closed';
    const load = o.sell ? Math.min(o.sellQty, Math.floor(S.res[o.sell])) : 0;
    if (load <= 0 && !o.buy) return 'nothing';
    if (load <= 0 && o.sell && S.res.silver < 5) return 'nothing';
    if (o.escort) { if (S.res.silver < 10) return 'cost'; S.res.silver -= 10; }
    if (load > 0) S.res[o.sell] -= load;
    c.order = Object.assign({}, o);
    c.load = load;
    c.state = 'away';
    c.t = 0;
    c.total = PLACES[o.place].time * (this.count(S, 'ambalama') ? 0.85 : 1);
    c.rolled = false;
    this.sound(S, 'bell');
    return true;
  },

  stepCaravans(S, dt) {
    for (const c of S.caravans) {
      if (c.state !== 'away') continue;
      const b = S.C.byId.get(c.b), o = c.order, P = PLACES[o.place];
      c.t += dt * (b && b.staff ? 1 : 0.5);
      if (!c.rolled && c.t > c.total / 2) {
        c.rolled = true;
        let risk = P.risk * (o.escort ? 0.2 : 1) * (this.count(S, 'ambalama') ? 0.6 : 1);
        if (S.closed[o.place]) risk = 0.8;
        if (this.rand(S) < risk) {
          c.load = 0; c.robbed = true;
          this.msg(S, ['Robbers seized the goods of the ' + P.n[0] + ' caravan. An escort would have helped.', P.n[1] + ' තවලමේ බඩු මංකොල්ලකරුවන් පැහැරගත්තා. ආරක්ෂකයින් සිටියානම්...'], 'bad');
        }
      }
      if (c.t < c.total) continue;
      c.state = 'idle';
      if (!c.robbed) {
        const got = Math.round(c.load * (o.sell ? this.sellPrice(S, o.place, o.sell) : 0));
        S.res.silver += got;
        let bought = 0;
        const price = o.buy ? this.buyPrice(S, o.place, o.buy) : null;
        if (price) { bought = Math.min(o.buyQty, Math.floor(S.res.silver / price)); S.res.silver = Math.max(0, S.res.silver - Math.round(bought * price)); S.res[o.buy] += bought; }
        S.trips++;
        const n = got;
        if (b) this.cue(S, { k: 'float', x: b.x + 1, y: b.y + 1, c: '#ffe27a', t: ['+' + n + ' silver', 'රිදී +' + n] });
        this.msg(S, ['Caravan back from ' + P.n[0] + ': +' + n + ' silver' + (bought ? ', ' + bought + ' ' + GOODS[o.buy].n[0].toLowerCase() : '') + '.', P.n[1] + ' තවලම ආවා: රිදී +' + n + (bought ? ', ' + GOODS[o.buy].n[1] + ' ' + bought : '') + '.'], 'good');
        this.sound(S, 'coin');
      }
      c.robbed = false;
      if (o.auto && !S.closed[o.place]) this.send(S, c.id, o);
    }
  },

  /* ---------------- the people ---------------- */
  /* why the people feel as they do. With `all`, the standing causes are listed even when they count for nothing */
  moodParts(S, all) {
    const p = [];
    const add = (v, en, si, standing) => { if (v || (all && standing)) p.push([v, [en, si]]); };
    add([-32, -11, 4, 13][S.ration], 'Food rations', 'ආහාර සලාකය', true);
    add([10, 0, -10, -23][S.tax], 'Taxes', 'බදු', true);
    add([7, 0, -11, -23][S.labour], 'Rajakariya (forced service)', 'රාජකාරිය', true);
    if (this.food(S) <= 0) add(-24, 'Hunger', 'කුසගින්න');
    const kinds = FOODS.filter((g) => S.res[g] >= 5).length;
    add([0, 0, 3, 6, 8, 10, 11, 12][kinds], 'Different foods to eat', 'විවිධ කෑම වර්ග', true);
    add(Math.min(10, Math.floor((S.merit || 0) / 10)), 'Merit of the kingdom', 'රාජධානියේ පින්', true);
    add(S.res.salt > 0 ? 4 : -11, 'Salt', 'ලුණු', true);
    add(S.res.cloth > 0 ? 6 : 0, 'Cloth', 'රෙදි', true);
    if (this.allowed(S, 'tank')) { const q = this.thirst(S); if (q.all) add(Math.round(4 - 14 * q.dry / q.all), 'Water to drink', 'බොන වතුර', true); }
    const v = this.count(S, 'vihara'), d = this.count(S, 'devale');
    add((v ? 9 : 0) + (d ? 6 : 0) + Math.min(4, Math.max(0, v - 1) * 2 + Math.max(0, d - 1) * 2), 'Temples', 'පූජනීය ස්ථාන', true);
    for (const m of S.moods) add(m.v, m.n[0], m.n[1]);
    if (S.omen && OMENS[S.omen.k].mood) add(OMENS[S.omen.k].mood, OMENS[S.omen.k].n[0], OMENS[S.omen.k].n[1]);
    return p;
  },

  moodTarget(S) { let v = 55; for (const [d] of this.moodParts(S)) v += d; return Math.max(0, Math.min(100, v)); },

  /* a workplace that has hands but cannot work: nothing to put in, nothing to draw from, or a fright */
  stalled(S, b) {
    if (!b.staff || !BUILDINGS[b.type].jobs) return false;
    if (!this.yieldOf(S, b)) return true;
    const craft = CRAFT[b.type];
    if (craft) return S.res[craft.from] < 0.5;
    if (b.type === 'fishery') return !b.water;
    if (BUILDINGS[b.type].makes && !b.prog) { const rec = this.RECIPE[b.mode]; return S.res[b.mode] >= this.armsRoom(S) || (rec.iron || 0) > S.res.iron || rec.wood > S.res.wood; }
    return false;
  },

  /* what a building gives in a second, as [goods, amount] */
  rateOf(S, b) {
    const jobs = BUILDINGS[b.type].jobs;
    if (!jobs) return null;
    const f = b.staff / jobs * this.LABOUR[S.labour] * this.yieldOf(S, b) * this.haul(S, b), wet = this.raining(S) ? 1.2 : 1;
    const thirst = !b.water && this.riverDry(S);
    switch (b.type) {
      case 'paddy': return ['rice', 0.26 * f * wet * (b.water ? 1.4 : thirst ? 0.5 : 1)];
      case 'chena': return ['kurakkan', 0.2 * f * wet];
      case 'vegplot': return ['veg', 0.11 * f * wet * (b.water ? 1.3 : thirst ? 0.6 : 1)];
      case 'polwatta': return ['coconut', 0.14 * f];
      case 'fishery': {
        /* a full tank holds more fish than a shrunken one */
        const k = b.water === 'tank' ? S.C.byId.get(b.tank) : null;
        return ['fish', !b.water ? 0 : 0.14 * f * (k ? 0.4 + 0.6 * k.level : 1)];
      }
      case 'mill': case 'sekkuwa': return [CRAFT[b.type].to, CRAFT[b.type].give * f];
      case 'kos': return ['jak', 0.1 * f];
      case 'cottonfield': return ['cotton', 0.13 * f * wet];
      case 'hunter': return ['meat', HUNT.meat / HUNT.time * f];
      case 'woodcutter': return ['wood', 0.24 * f];
      case 'quarry': return ['stone', 0.19 * f];
      case 'furnace': return ['iron', 0.065 * f];
      case 'garden': return [b.mode, this.GROW[b.mode] * f];
      default: return null;
    }
  },
  /* the two growing seasons: Yala from Bak to Nikini, Maha from Binara to Medin */
  kanna(month) { return month >= 3 && month <= 7 ? 'yala' : 'maha'; },

  /* alms at the vihara: a little rice for a little contentment, and a little merit */
  canAlms(S) {
    if (!this.count(S, 'vihara')) return 'cost';
    if (S.almsAt !== undefined && S.t - S.almsAt < 180) return 'soon';
    return S.res.rice < 30 ? 'cost' : true;
  },
  alms(S) {
    const ok = this.canAlms(S);
    if (ok !== true) return ok;
    S.res.rice -= 30; S.almsAt = S.t;
    S.merit = (S.merit || 0) + 3;
    S.moods.push({ v: 6, until: S.t + 120, n: ['Alms at the vihara', 'විහාරයේ දානය'] });
    this.sound(S, 'build');
    return true;
  },

  /* silver a second from a tax level */
  taxIncome(S, level) { return S.pop * this.TAX[level] * (this.loyal(S, 'pilima') ? 1.25 : 1); },

  /* the hunters are out: when they are home again the meat is in the store */
  /* which hunters' hut could go after a beast standing there, or why none can */
  hunterFor(S, q) {
    let best = null, near = 25, why = 'none';
    for (const b of S.blds) {
      if (b.type !== 'hunter') continue;
      if (!b.staff || this.stalled(S, b)) { if (why === 'none') why = 'idle'; continue; }
      if (b.prog >= 0.69) { why = 'busy'; continue; } /* they are carrying one home */
      const d = Math.hypot(q.x - b.x - 0.5, q.y - b.y - 0.5);
      if (d < near) { near = d; best = b; } else why = 'far';
    }
    return best ? { b: best } : { why };
  },
  sendHunters(S, q) {
    const r = this.hunterFor(S, q);
    if (!r.b) return r.why;
    r.b.prey = { x: q.x, y: q.y, k: q.kind, id: q.id };
    r.b.prog = 0;
    return true;
  },

  /* the men of the hunters' hut */
  stepHunter(S, b, part) {
    if (!b.prey) this.newPrey(S, b);
    b.prog += part;
    if (b.prog < 1) return;
    b.prog -= 1; S.res.meat += HUNT.meat; b.hunts = (b.hunts || 0) + 1;
    this.newPrey(S, b);
  },
  /* the next beast to be taken: on open ground at the edge of the forest, not too far from the hut.
     Chosen by counting, not by chance, so the dice of the chapter are not disturbed. */
  newPrey(S, b) {
    const t = S.C.map.t, spots = [];
    for (let y = b.y - 7; y <= b.y + 7; y++) for (let x = b.x - 7; x <= b.x + 7; x++) {
      if (x < 2 || y < 2 || x >= N - 2 || y >= N - 2 || t[y * N + x] !== GRASS || S.C.occ[y * N + x]) continue;
      const d = Math.hypot(x - b.x, y - b.y);
      if (d < 3 || d > 7.5) continue;
      if (t[y * N + x + 1] === FOREST || t[y * N + x - 1] === FOREST || t[(y + 1) * N + x] === FOREST || t[(y - 1) * N + x] === FOREST) spots.push([x, y]);
    }
    const n = (b.hunts || 0) * 7 + b.id * 13, at = spots.length ? spots[n % spots.length] : [b.x, b.y + 3];
    b.prey = { x: at[0] + 0.5, y: at[1] + 0.5, k: ['deer', 'boar', 'deer', 'sambar'][(b.id + (b.hunts || 0)) % 4] };
  },

  stepTown(S, dt) {
    const R = S.res, work = this.LABOUR[S.labour], wet = this.raining(S) ? 1.2 : 1;
    for (const b of S.blds) {
      if (b.carry || b.pile) this.stepCarry(S, b, dt);
      if (!b.staff) continue;
      const f = b.staff / BUILDINGS[b.type].jobs * work * this.yieldOf(S, b) * this.haul(S, b);
      if (!f) continue;
      const gives = this.rateOf(S, b), craft = CRAFT[b.type];
      if (craft) {
        /* nothing comes out unless there is something to put in */
        const take = Math.min(R[craft.from], craft.use * f * dt);
        R[craft.from] -= take;
        this.made(b, craft.to, take * craft.give / craft.use);
      } else if (b.type === 'hunter') this.stepHunter(S, b, dt * f / HUNT.time);
      else if (gives) this.made(b, gives[0], gives[1] * dt);
      else if (BUILDINGS[b.type].makes) {
        const rec = this.RECIPE[b.mode];
        if (!b.prog) {
          if (R[b.mode] + this.coming(S, b.mode) >= this.armsRoom(S) || (rec.iron || 0) > R.iron || rec.wood > R.wood) continue;
          R.iron -= rec.iron || 0; R.wood -= rec.wood; b.prog = 1e-6; b.making = b.mode;
        }
        b.prog += dt * f / this.RECIPE[b.making].t;
        if (b.prog >= 1) { this.made(b, b.making, 1); b.prog = 0; }
      }
    }
    this.eat(S, this.appetite(S) * dt);
    const bin = this.riceCap(S);
    for (const g of FOODS) R[g] = Math.max(0, Math.min(bin, R[g]));
    R.coconut = Math.min(400, R.coconut);
    R.cotton = Math.min(200, R.cotton);
    R.oil = Math.min(200, R.oil);
    R.salt = Math.max(0, R.salt - S.pop * 0.0016 * dt);
    R.cloth = Math.max(0, R.cloth - S.pop * 0.0006 * dt);
    /* the headmen bring the tax to the treasury in whole coins, every ten seconds */
    S.purse = (S.purse || 0) + this.taxIncome(S, S.tax) * dt;
    if (S.t >= (S.taxDay || 10)) {
      S.taxDay = S.t + 10;
      const coins = Math.floor(S.purse);
      if (coins > 0) {
        S.purse -= coins;
        R.silver += coins;
        const seat = S.blds.find((b) => b.type === 'store') || S.blds.find((b) => b.type === 'palace');
        if (seat) this.cue(S, { k: 'float', x: seat.x + 1, y: seat.y + 1, c: '#ffe27a', t: ['Tax +' + coins + ' silver', 'බදු රිදී +' + coins] });
      }
    }

    S.moods = S.moods.filter((m) => m.until > S.t);
    const target = this.moodTarget(S);
    S.popularity += Math.max(-0.9 * dt, Math.min(0.9 * dt, target - S.popularity));
    S.minMood = Math.min(S.minMood, S.popularity);

    S.growT += dt;
    if (S.growT >= 4) {
      S.growT = 0;
      const cap = this.capacity(S);
      if (S.popularity >= 50 && S.pop < cap) S.pop = Math.min(cap, S.pop + (S.popularity >= 72 ? 2 : 1));
      else if (S.popularity < 40 && S.pop > 5) S.pop -= S.popularity < 25 ? 2 : 1;
      if (S.pop > cap) S.pop = cap;
      this.staff(S);
    }
    S.revoltT = S.popularity < 15 ? S.revoltT + dt : 0;
    if (S.revoltT > 90) this.lose(S, ['The people have risen against you.', 'ජනතාව ඔබට එරෙහිව නැගී සිටියා.']);

    /* great works */
    if (S.working) {
      const W = WORKS[S.working], rate = dt / W.time * work;
      let can = true;
      for (const g in W.cost) if (R[g] < W.cost[g] * rate) can = false;
      S.stalled = !can;
      if (can) {
        for (const g in W.cost) R[g] -= W.cost[g] * rate;
        S.projects[S.working] = Math.min(1, (S.projects[S.working] || 0) + rate);
        if (S.projects[S.working] >= 1) this.finishWork(S, S.working);
      }
    }
  },

  startWork(S, k) { if ((S.projects[k] || 0) >= 1) return false; S.working = S.working === k ? null : k; if (S.working && S.projects[k] === undefined) S.projects[k] = 0; this.sound(S, 'click'); return true; },

  /* the Paththirippuwa stands from the chapter that builds it onward; in Free Rule, once you build it */
  octagon(S) {
    const m = MISSIONS[S.mi], at = MISSIONS.findIndex((q) => q.id === 'octagon');
    return (!m.endless && at >= 0 && S.mi > at) || (S.projects.path || 0) >= 1;
  },

  floodLake(S) {
    const m = S.C.map, L = m.lake;
    for (let y = L.y; y < L.y + L.h; y++) for (let x = L.x; x < L.x + L.w; x++) {
      const corner = (x === L.x || x === L.x + L.w - 1) && (y === L.y || y === L.y + L.h - 1);
      if (!corner && !S.C.occ[y * N + x] && m.t[y * N + x] !== ROAD) m.t[y * N + x] = WATER;
    }
    for (const u of S.units) if (!this.passable(S, Math.floor(u.x), Math.floor(u.y), u.side)) { const f = this.freeTile(S, Math.floor(u.x), Math.floor(u.y), u.side); u.x = f.x + 0.5; u.y = f.y + 0.5; u.post = { x: u.x, y: u.y }; }
    S.C.terrainDirty = true;
    this.dirty(S);
  },

  finishWork(S, k) {
    S.working = null;
    if (k === 'lake') this.floodLake(S);
    this.msg(S, [WORKS[k].n[0] + ' is complete!', WORKS[k].n[1] + ' නිම විය!'], 'good');
    this.sound(S, 'horn');
    S.moods.push({ v: 10, until: S.t + 200, n: ['Pride in the great work', 'මහා කර්මාන්තය ගැන ආඩම්බරය'] });
  },

  canPerahera(S) {
    if (!this.count(S, 'devale')) return 'need_devale';
    if (S.t - S.perAt < 240) return 'soon';
    if (S.res.rice < 80 || S.res.silver < 60 || S.res.cloth < 10) return 'cost';
    return true;
  },

  perahera(S) {
    const ok = this.canPerahera(S);
    if (ok !== true) return ok;
    S.res.rice -= 80; S.res.silver -= 60; S.res.cloth -= 10;
    S.perAt = S.t; S.peraheras++;
    S.moods.push({ v: 20, until: S.t + 180, n: ['The Perahera', 'පෙරහැර'] });
    for (const c in S.chiefs) S.chiefs[c] = Math.min(100, S.chiefs[c] + 8);
    this.msg(S, ['Drums, dancers and elephants fill the streets of Senkadagala.', 'බෙර හඬ, නැට්ටුවෝ සහ අලි ඇතුන්ගෙන් සෙංකඩගල වීදි පිරී යයි.'], 'good');
    this.sound(S, 'perahera');
    return true;
  },

  setPolicy(S, key, v) { S[key] = Math.max(0, Math.min(3, v)); this.sound(S, 'click'); },

  /* ---------------- waves, events and goals ---------------- */
  waveAt(S, n) {
    const m = MISSIONS[S.mi];
    if (m.waves && m.waves[n]) return m.waves[n];
    if (!m.endless) return null;
    return { at: 420 + n * 270, side: 'wns'[n % 3], u: n % 2 ? { sepoy: 3 + n, redcoat: 1 + (n >> 1), porter: 1 } : { rebel: 5 + n } };
  },
  waveFrom(S, w) {
    const map = S.C.map;
    if (w.side === 'camp') { const c = S.blds.find((b) => BUILDINGS[b.type].lair); return c ? { x: c.x, y: c.y + BUILDINGS[c.type].size } : null; }
    return map.entries[w.side] || map.entries.w || map.entries.n;
  },
  waveCounts(S, w) {
    const out = {};
    for (const k in w.u) out[k] = k === 'porter' || k === 'officer' ? w.u[k] : Math.max(1, Math.round(w.u[k] * this.DIFF[S.diff].n));
    return Object.entries(this.varied(S, out)).filter((e) => e[1] > 0);
  },
  /* a column is not all one kind of man: a share of each body is of its other arms, by the year of the campaign */
  varied(S, out) {
    const year = MISSIONS[S.mi].year || 1815;
    const split = (from, others) => {
      const n = out[from];
      if (!(n >= 3)) return;
      let left = n;
      for (const [to, share, since] of others) {
        const m = year < since ? 0 : Math.min(left - 1, Math.round(n * share));
        if (m > 0) { out[to] = (out[to] || 0) + m; left -= m; }
      }
      out[from] = left;
    };
    split('redcoat', [['grenadier', 0.25, 1803], ['dragoon', 0.2, 1815]]);
    split('sepoy', [['rifle', 0.25, 1803], ['pioneer', 0.15, 1804]]);
    /* a band of any size has its chief */
    if (out.rebel >= 6) { out.rebel -= 1; out.rebchief = 1; }
    split('rebel', [['rebspear', 0.22, 0], ['rebow', 0.2, 0], ['rebsword', 0.15, 0], ['rebtorch', 0.1, 0], ['rebgun', 0.1, 1803]]);
    if (year >= 1815 && out.cannon >= 2) { out.cannon -= 1; out.mortar = (out.mortar || 0) + 1; }
    return out;
  },
  /* what is coming next, so the player can prepare */
  nextWave(S) {
    const w = this.waveAt(S, S.waveIdx), from = w && (w.s || 1) <= S.stage && this.waveFrom(S, w);
    if (!from) return null;
    const m = MISSIONS[S.mi];
    return { w, from, side: w.side, goal: w.goal, in: Math.max(0, this.due(S, w) - S.t), units: this.waveCounts(S, w), n: S.waveIdx + 1, of: m.endless ? 0 : m.waves.length };
  },
  /* waves and events of a later stage are counted from when that stage began */
  due(S, q) { return (q.s ? S.stageAt[q.s] || 0 : 0) + q.at; },
  seatName(S) { const m = MISSIONS[S.mi]; return m.seat ? m.seat.n : BUILDINGS.palace.n; },
  earlyBonus(S) {
    const next = this.nextWave(S);
    if (!next || next.in < 8 || S.t < 45 || S.fighting || S.over) return 0;
    return Math.min(150, Math.round(next.in * 0.4));
  },
  callWave(S) {
    const bonus = this.earlyBonus(S);
    if (!bonus) return false;
    const w = this.waveAt(S, S.waveIdx);
    this.sendRaiders(S, w, this.spawnWave(S, w) || []);
    S.waveIdx++;
    S.warned = S.waveIdx;
    this.cue(S, { k: 'foe', t: 'warn' });
    S.res.silver += bonus;
    this.msg(S, ['You call the enemy on. The treasury gains ' + bonus + ' silver.', 'ඔබ සතුරා කැඳවා ගත්තා. භාණ්ඩාගාරයට රිදී ' + bonus + 'ක්.'], 'good');
    this.sound(S, 'horn');
    return bonus;
  },

  spawnWave(S, w) {
    const from = this.waveFrom(S, w);
    if (!from) return;
    const out = [];
    let i = 0;
    for (const [k, n] of this.waveCounts(S, w)) {
      for (let j = 0; j < n; j++, i++) {
        const inx = from.x === 0 ? 1 : from.x === N - 1 ? -1 : 0, iny = from.y === 0 ? 1 : from.y === N - 1 ? -1 : 0;
        const at = this.freeTile(S, from.x + inx * (1 + ((i / 3) | 0)) + (inx ? 0 : (i % 3)), from.y + iny * (1 + ((i / 3) | 0)) + (iny ? 0 : (i % 3)), 1);
        const u = this.addUnit(S, k, 1, at.x + 0.5, at.y + 0.5);
        if (w.goal) u.goal = w.goal;
        out.push(u);
      }
    }
    S.fighting = true;
    return out;
  },

  /* ---------------- raiding parties ---------------- */
  /* the fields and workshops that stand away from the palace, which a raider may burn. Only what the
     player can build again is ever chosen, and never the last woodcutter */
  outlying(S) {
    const can = MISSIONS[S.mi].build, P = S.C.map.palace, out = [];
    for (const b of S.blds) {
      if (!this.RAIDABLE.includes(b.type) || (can && !can.includes(b.type))) continue;
      if (b.type === 'woodcutter' && this.count(S, 'woodcutter') < 2) continue;
      if (Math.hypot(b.x - P.x, b.y - P.y) >= 8) out.push(b);
    }
    return out;
  },
  closest(list, x, y) {
    let best = null, bd = Infinity;
    for (const b of list) { const d = Math.hypot(b.x - x, b.y - y); if (d < bd) { bd = d; best = b; } }
    return best;
  },
  /* part of a column, from the second one on, leaves it to go after the nearest outlying work */
  sendRaiders(S, w, list) {
    if (S.waveIdx < 1 || w.goal) return;
    const men = list.filter((u) => u.k !== 'cannon' && u.k !== 'mortar' && u.k !== 'officer' && u.k !== 'porter');
    if (men.length < 4) return;
    const b = this.closest(this.outlying(S), men[0].x, men[0].y);
    if (!b) return;
    const n = Math.min({ easy: 2, normal: 3, hard: 5 }[S.diff], Math.max(2, Math.round(men.length * 0.3)));
    for (const u of men.slice(-n)) u.raid = { id: b.id, left: 2, until: S.t + 80 };
    const name = BUILDINGS[b.type].n;
    this.msg(S, ['A raiding party makes for your ' + name[0].toLowerCase() + '!', 'සතුරු කල්ලියක් ඔබේ ' + name[1] + ' වෙත එනවා!'], 'bad');
    this.cue(S, { k: 'raid' });
    this.cue(S, { k: 'callout', x: b.x + BUILDINGS[b.type].size / 2, y: b.y + BUILDINGS[b.type].size / 2, t: ['Raiders!', 'කොල්ලකරුවන්!'] });
  },
  /* true while he is busy raiding; false sends him back to the column's business */
  stepRaid(S, u, slow, dt) {
    const R = u.raid, U = UNITS[u.k];
    let b = S.C.byId.get(R.id);
    if (!b) {
      R.left--;
      b = R.left > 0 && this.closest(this.outlying(S), u.x, u.y);
      if (b && this.bdist(u, b) < 14) R.id = b.id; else b = null;
    }
    if (!b || S.t > R.until) { delete u.raid; return false; }
    if (this.bdist(u, b) <= Math.max(U.range, 1.2)) { this.strike(S, u, null, b); return true; }
    const key = 'r' + b.id, flow = S.C.enemy[key] || (S.C.enemy[key] = this.flowTo(S, b)), n = this.downhill(flow, u.x, u.y);
    if (n < 0) { delete u.raid; return false; }
    const id = S.C.occ[n];
    if (id && id !== b.id) {
      /* something stands across the path: break it */
      const q = S.C.byId.get(id), B = BUILDINGS[q.type];
      if (q.type !== 'thorn' && q.type !== 'rockfall' && !B.yard && !B.open && !B.enemy) { this.strike(S, u, null, q); return true; }
    }
    this.walk(S, u, (n % N) + 0.5, ((n / N) | 0) + 0.5, this.speed(S, u) * slow * dt);
    return true;
  },

  /* a small reward once a column is gone */
  stepCleared(S) {
    if (!S.fighting || S.units.some((u) => u.side === 1 && !u.hold)) return;
    S.fighting = false;
    if (S.cityTaken) return;
    const bonus = 15 + 5 * S.waveIdx;
    S.res.silver += bonus;
    this.msg(S, ['The column is gone. +' + bonus + ' silver.', 'සතුරු සේනාව නැත. රිදී +' + bonus + '.'], 'good');
    this.cue(S, { k: 'foe', t: 'beaten' });
  },

  sideName(side) { return { w: ['the western pass', 'බටහිර කඩවත'], n: ['the northern pass', 'උතුරු කඩවත'], s: ['the southern pass', 'දකුණු කඩවත'], e: ['the eastern pass', 'නැගෙනහිර කඩවත'], camp: ['the conspirators’ camp', 'කුමන්ත්‍රණකරුවන්ගේ කඳවුර'] }[side]; },

  stepWaves(S) {
    const m = MISSIONS[S.mi], w = this.waveAt(S, S.waveIdx);
    if (!w || (w.s || 1) > S.stage) { this.convoy(S, m); return; }
    const due = this.due(S, w);
    if (S.warned <= S.waveIdx && S.t >= due - 30) {
      S.warned = S.waveIdx + 1;
      const s = this.sideName(w.side);
      this.msg(S, ['Scouts: an enemy column nears ' + s[0] + '!', 'ඔත්තුකරුවන්: සතුරු සේනාවක් ' + s[1] + ' වෙත එනවා!'], 'bad');
      this.sound(S, 'horn');
      this.cue(S, { k: 'foe', t: 'warn' });
    }
    if (S.t >= due) { this.sendRaiders(S, w, this.spawnWave(S, w) || []); S.waveIdx++; }
  },

  /* more columns come while an order still needs them, so no chapter can stick */
  convoy(S, m) {
    const want = (k) => (m.goals || []).some((q, i) => q.k === k && (q.s || 1) === S.stage && !S.goals[i]);
    const porters = want('porters'), kills = want('kills');
    if (!porters && !kills) return;
    if (S.units.some((u) => (porters ? u.k === 'porter' : u.side === 1 && !u.guard))) return;
    if (S.nextConvoy === undefined) S.nextConvoy = S.t + 60;
    if (S.t < S.nextConvoy) return;
    S.nextConvoy = S.t + 120;
    const sides = Object.keys(S.C.map.entries), side = sides[((S.t / 120) | 0) % sides.length];
    this.spawnWave(S, { side, u: porters ? { porter: 3, sepoy: 3 } : { sepoy: 5, malay: 3 } });
    const n = this.sideName(side);
    this.msg(S, [(porters ? 'Another supply convoy nears ' : 'Another column nears ') + n[0] + '.', (porters ? 'තවත් සැපයුම් පිරිසක් ' : 'තවත් සේනාවක් ') + n[1] + ' වෙත එයි.'], 'bad');
  },

  apply(S, fx) {
    if (!fx) return;
    if (fx.res) for (const g in fx.res) S.res[g] = Math.max(0, S.res[g] + fx.res[g]);
    if (fx.mood) S.moods.push({ v: fx.mood[0], until: S.t + fx.mood[1], n: fx.mood[2] });
    if (fx.chief) for (const c in fx.chief) if (S.chiefs[c] !== undefined) S.chiefs[c] = Math.max(0, Math.min(100, S.chiefs[c] + fx.chief[c]));
    if (fx.join) for (const c in fx.join) S.chiefs[c] = fx.join[c];
    if (fx.leave) { delete S.chiefs[fx.leave]; S.units = S.units.filter((u) => u.who !== fx.leave); }
    if (fx.close) for (const p of fx.close) S.closed[p] = true;
    if (fx.open) for (const p of fx.open) delete S.closed[p];
    if (fx.buff) S.buff[fx.buff] = true;
    if (fx.pop) S.pop = Math.max(5, S.pop + fx.pop);
    if (fx.spawn) this.spawnWave(S, fx.spawn);
    if (fx.omen) { S.omenForce = fx.omen; S.omenForceAt = S.t + (fx.after || 0); }
    if (fx.burn) {
      const fields = S.blds.filter((b) => ['paddy', 'chena', 'vegplot', 'kos', 'garden', 'polwatta'].includes(b.type) && !(b.burnt > S.t));
      for (let i = 0; i < fx.burn && fields.length; i++) { const b = fields.splice((this.rand(S) * fields.length) | 0, 1)[0]; b.burnt = S.t + 150; this.cue(S, { k: 'dust', x: b.x + 1, y: b.y + 1 }); }
      this.sound(S, 'crash');
    }
    if (fx.units) for (const [k, n] of fx.units) for (let i = 0; i < n; i++) {
      const P = S.C.map.palace, at = this.freeTile(S, P.x + 1 + (i % 3), P.y + 4, 0);
      this.addUnit(S, k, 0, at.x + 0.5, at.y + 0.5);
    }
    this.staff(S);
  },

  stepEvents(S) {
    const list = MISSIONS[S.mi].events || [];
    for (let i = 0; i < list.length; i++) {
      if (S.fired[i]) continue;
      const e = list[i];
      if (e.s && S.stage < e.s) continue;
      let go = false;
      if (e.at !== undefined) go = S.t >= this.due(S, e);
      else if (e.on === 'stage') go = S.stage >= e.n;
      else if (e.on === 'razed') go = (S.razed[e.type] || 0) >= (e.n || 1);
      else if (e.on === 'rite') go = (S.rites[e.r] || 0) >= (e.n || 1);
      else if (e.on === 'reach') go = !!S.reached[e.who2];
      else if (e.on === 'city') go = S.cityTaken;
      else if (e.on === 'relic') go = S.relicSafe;
      else if (e.on === 'porters') go = S.porters >= e.n;
      else if (e.on === 'campGone') go = (S.razed.rebelcamp || 0) >= 1;
      else if (e.on === 'trips') go = S.trips >= e.n;
      else if (e.on === 'work') go = (S.projects[e.k] || 0) >= 1;
      if (!go) continue;
      S.fired[i] = true;
      this.apply(S, e.fx);
      S.pending.push(i);
    }
  },

  /* the player has read (and perhaps answered) the oldest event */
  answer(S, choice) {
    const i = S.pending.shift();
    if (i === undefined) return null;
    const e = MISSIONS[S.mi].events[i];
    S.log.push([i, e.choices ? choice || 0 : -1]);
    if (!e.choices) return null;
    const c = e.choices[Math.max(0, Math.min(e.choices.length - 1, choice || 0))];
    this.apply(S, c.fx);
    return c;
  },

  goalValue(S, g) {
    switch (g.k) {
      case 'build': return [this.count(S, g.type), g.n];
      case 'pop': return [S.pop, g.n];
      case 'mood': return [Math.round(S.popularity), g.n];
      case 'stock': return [Math.floor(S.res[g.g]), g.n];
      case 'trips': return [S.trips, g.n];
      case 'army': return [S.units.filter((u) => u.side === 0 && u.k !== 'relic' && u.k !== 'leader' && u.k !== 'king' && (!g.type || u.k === g.type)).length, g.n];
      case 'time': return [Math.max(0, Math.min(Math.floor(S.t - (S.stageAt[g.s || 1] || 0)), g.sec)), g.sec];
      case 'waves': {
        const n = MISSIONS[S.mi].waves.filter((w) => (w.s || 1) <= (g.s || 1)).length;
        const alive = S.units.some((u) => u.side === 1 && !u.guard);
        return [S.waveIdx >= n && !alive ? n : Math.min(S.waveIdx, n - 1), n];
      }
      case 'destroy': return [S.razed[g.type] || 0, g.n || 1];
      case 'rite': return [S.rites[g.r] || 0, g.n || 1];
      case 'omens': return [S.omensMet, g.n];
      case 'lesson': return [S.lesson || 0, g.n];
      case 'kills': return [S.stats.kills, g.n];
      case 'ambush': return [S.stats.ambush, g.n];
      case 'reach': return [S.reached[g.who] ? 1 : 0, 1];
      case 'work': return [Math.floor((S.projects[g.w] || 0) * 100), 100];
      case 'perahera': return [S.peraheras, g.n || 1];
      case 'porters': return [S.porters, g.n];
      case 'relic': return [S.relicSafe ? 1 : 0, 1];
      case 'retake': {
        const P = S.C.map.palace;
        const left = S.units.some((u) => u.side === 1 && Math.hypot(u.x - P.x - 1.5, u.y - P.y - 1.5) < 9);
        return [S.cityTaken && !left && S.waveIdx >= MISSIONS[S.mi].waves.length ? 1 : 0, 1];
      }
    }
    return [0, 1];
  },

  stepGoals(S) {
    const m = MISSIONS[S.mi], relic = S.units.find((u) => u.k === 'relic'), camp = S.blds.find((b) => b.type === 'camp');
    if (relic && camp && this.bdist(relic, camp) < 1.8) {
      S.relicSafe = true;
      S.units.splice(S.units.indexOf(relic), 1);
      this.msg(S, ['The Sacred Tooth Relic is safe in the hidden camp.', 'ශ්‍රී දන්ත ධාතුව රහස් කඳවුරේ සුරක්ෂිතයි.'], 'good');
      this.sound(S, 'bell');
    }
    const king = camp && S.units.find((u) => u.side === 0 && u.who === 'king');
    if (king && (m.goals || []).some((g) => g.k === 'reach') && this.bdist(king, camp) < 1.8) {
      S.reached.king = true;
      S.units.splice(S.units.indexOf(king), 1);
      this.msg(S, ['The king is safe in the hills.', 'රජතුමා කඳුකරයේ සුරක්ෂිතයි.'], 'good');
      this.sound(S, 'bell');
    }
    if (!m.goals || !m.goals.length) return;
    /* only the orders of the present stage are being worked on */
    let all = true, later = false;
    m.goals.forEach((g, i) => {
      const s = g.s || 1;
      if (s > S.stage) { later = true; return; }
      if (s < S.stage) return;
      const [have, need] = this.goalValue(S, g);
      const now = have >= need;
      if (g.hold) S.goals[i] = now;
      else if (now && !S.goals[i]) { S.goals[i] = true; if (g.k !== 'time') this.sound(S, 'goal'); }
      if (!S.goals[i]) all = false;
    });
    if (!all || S.pending.length) return;
    if (later) {
      S.stage++;
      S.stageAt[S.stage] = S.t;
      this.msg(S, ['New orders from the king.', 'රජුගෙන් නව අණක්.'], 'good');
      this.sound(S, 'horn');
      return;
    }
    S.over = 'win';
    this.sound(S, 'win');
  },

  /* the three seals of a chapter: won, kept the people, and spared your men */
  seals(S) {
    const m = MISSIONS[S.mi], war = !!(m.waves && m.waves.length);
    return S.over === 'win' ? [true, S.minMood >= 45, war ? S.stats.lost <= (m.fallen || 6) : S.popularity >= 65] : [false, false, false];
  },

  /* a chapter's score: the seals count for most, then the fighting and how content the people stayed */
  score(S) {
    const seals = this.seals(S).filter(Boolean).length;
    return Math.max(0, seals * 1000 + S.stats.kills * 10 - S.stats.lost * 25 + Math.round(S.minMood) * 5);
  },

  lose(S, why) { if (S.over) return; S.over = 'lose'; S.why = why; this.sound(S, 'lose'); },

  /* ---------------- one tick ---------------- */
  /* stores are counted in whole goods. What is made or used in parts waits aside in S.part
     and reaches the store only when it adds up to a whole one. */
  unpack(S) { for (const g in S.part) S.res[g] += S.part[g]; S.part = {}; },
  pack(S) {
    const part = S.part || (S.part = {});
    for (const g in S.res) {
      const v = S.res[g] + (part[g] || 0), whole = Math.max(0, Math.floor(v + 1e-9));
      part[g] = Math.max(0, v - whole);
      S.res[g] = whole;
    }
  },

  step(S, dt) {
    if (S.over) return;
    this.unpack(S);
    this.advance(S, dt);
    this.pack(S);
  },

  advance(S, dt) {
    S.t += dt;
    S.monthT += dt;
    if (S.monthT >= MONTH_SECONDS) {
      S.monthT -= MONTH_SECONDS;
      S.month = (S.month + 1) % 12;
      if (S.month === 0) S.year++;
      for (const p in PLACES) for (const g in GOODS) S.prices[p][g] = Math.max(0.72, Math.min(1.35, S.prices[p][g] + this.rand(S) * 0.24 - 0.12));
      if (this.raining(S) && !RAINY.includes((S.month + 11) % 12)) this.msg(S, ['The monsoon breaks. Muskets will often misfire; fords run deep.', 'වැසි කාලය ඇරඹුණා. තුවක්කු නිතර පත්තු නොවේවි; තොටුපළවල් ගැඹුරු වේවි.']);
    }
    this.stepWater(S, dt);
    this.stepTown(S, dt);
    this.stepCaravans(S, dt);
    this.stepWaves(S);
    this.stepOmens(S, dt);
    this.stepLevy(S);

    for (let i = 0; i < S.queue.length; i++) {
      const q = S.queue[i], at = UNITS[q.k].at;
      if (S.queue.findIndex((p) => UNITS[p.k].at === at) !== i) continue;
      const b = this.hall(S, at);
      if (!b) continue;
      q.left -= dt * Math.min(2, this.count(S, at));
      if (q.left <= 0) {
        const f = this.freeTile(S, b.x + (i % 2), b.y + BUILDINGS[at].size, 0);
        const u = this.addUnit(S, q.k, 0, f.x + 0.5, f.y + 0.5), up = BUILDINGS[at].up;
        if (up && b.lvl > 1) { u.pow = up[b.lvl - 1].power; u.hp = u.max = u.max * u.pow; }
        S.queue.splice(i--, 1);
        this.sound(S, 'ready');
      }
    }

    const king = S.units.find((u) => u.k === 'king'), seat = S.blds.find((b) => b.type === 'palace');
    S.C.king = king; S.C.seat = seat; S.C.kingHome = !!(king && seat && this.bdist(king, seat) < 2.2);
    S.C.intruders = king ? S.units.filter((u) => u.side === 1 && u.hunt && u.hp > 0) : [];
    for (const u of S.units) {
      u.moving = false;
      if (u.cd > 0) u.cd -= dt;
      if (u.hp <= 0 || S.over) continue;
      /* anyone walled in (by a new wall or gate) steps out to open ground */
      if (!u.up && !this.passable(S, Math.floor(u.x), Math.floor(u.y), u.side, u.k === 'angam')) { const f = this.freeTile(S, Math.floor(u.x), Math.floor(u.y), u.side); u.x = f.x + 0.5; u.y = f.y + 0.5; }
      if (u.side === 0) this.stepOurs(S, u, dt); else this.stepEnemy(S, u, dt);
    }
    this.separate(S);
    S.units = S.units.filter((u) => u.hp > 0 && !u.gone);
    this.stepCleared(S);

    for (let i = S.blds.length - 1; i >= 0; i--) {
      const b = S.blds[i];
      if (!b) continue;
      const B = BUILDINGS[b.type];
      if (B.range) {
        if (b.cd > 0) { b.cd -= dt; continue; }
        const c = { x: b.x + 0.5, y: b.y + 0.5 }, L = this.towerStats(b), e = this.towerTarget(S, b, L.range);
        if (e) { b.cd = B.cd; this.hurt(S, e, L.dmg); S.fx.push({ k: 'arrow', x: c.x, y: c.y, tx: e.x, ty: e.y, t: 0, d: 0.25, high: true }); this.sound(S, 'arrow'); }
      } else if (b.type === 'rockfall') {
        const x = b.x + 0.5, y = b.y + 0.5;
        if (S.units.some((u) => u.side === 1 && Math.hypot(u.x - x, u.y - y) < 1.7)) {
          for (const u of S.units) if (u.side === 1 && Math.hypot(u.x - x, u.y - y) < 2.5) this.hurt(S, u, 130);
          S.fx.push({ k: 'rocks', x, y, t: 0, d: 1.3 });
          this.sound(S, 'crash');
          this.cue(S, { k: 'shake', v: 0.8 });
          this.cue(S, { k: 'callout', x, y, t: ['Rockfall!', 'ගල් පෙරළිය!'] });
          this.msg(S, ['The rocks thunder down on the enemy!', 'ගල් පර්වත සතුරා මතට කඩා වැටුණා!'], 'good');
          this.removeBuilding(S, b);
        }
      } else if (b.hp < b.max && S.t - (b.hit || 0) > 20) b.hp = Math.min(b.max, b.hp + b.max * 0.006 * dt);
    }
    S.units = S.units.filter((u) => u.hp > 0);
    for (const u of S.units) if (u.side === 0 && u.k !== 'king' && u.hp < u.max && S.t - u.last > 12) u.hp = Math.min(u.max, u.hp + (u.k === 'angam' ? 3 : 1.2) * dt);
    /* the royal physicians see to the king as soon as the blows stop */
    for (const u of S.units) if (u.k === 'king' && u.hp < u.max && S.t - Math.max(u.last, u.hitT || 0) > 8) u.hp = Math.min(u.max, u.hp + 6 * dt);

    for (const f of S.fx) f.t += dt;
    S.fx = S.fx.filter((f) => f.t < f.d);
    if (S.fx.length > 80) S.fx.splice(0, S.fx.length - 80);

    this.stepEvents(S);
    S.goalT += dt;
    if (S.goalT >= 0.5) { S.goalT = 0; this.stepGoals(S); }
  },
};

const WORKS = {
  path: { n: ['The Paththirippuwa', 'පත්තිරිප්පුව'], cost: { stone: 80, wood: 120, silver: 90 }, time: 150 },
  lake: { n: ['Kandy Lake (Kiri Muhuda)', 'නුවර වැව (කිරි මුහුද)'], cost: { stone: 260, wood: 120, silver: 260 }, time: 420 },
};
