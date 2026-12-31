'use strict';
/* The 3D picture of the hill country. These replace the flat drawing in render.js when the
   computer can do WebGL2. One tile is T units; tile x runs along X, tile y along Z. */
const T = 40;
const EDGE = 16, CHUNK = 11; /* tiles of hills beyond the map, and tiles to a ground piece */

const View3D = {
  is3d: true,
  cam: { x: 26, y: 28, z: 1, yaw: Math.PI / 4, tilt: 0 },
  chunks: [], world: null, born: new Map(), seen: null,

  init(canvas) {
    this.cv = canvas;
    this.over = document.getElementById('over');
    this.og = this.over.getContext('2d');
    GL3.shadows = true;
    if (!GL3.init(canvas)) return false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); GL3.ok = false; });
    canvas.addEventListener('webglcontextrestored', () => { GL3.cache = {}; this.chunks = []; this.world = null; GL3.pic = GL3.big = null; GL3.init(canvas); });
    this.resize();
    return true;
  },
  resize() {
    for (const c of [this.cv, this.over]) { c.style.width = '100%'; c.style.height = '100%'; }
    /* on a screen that magnifies, draw as many dots as it has, up to half as many again */
    const k = Math.min(1.5, window.devicePixelRatio || 1);
    this.cv.width = Math.round(window.innerWidth * k); this.cv.height = Math.round(window.innerHeight * k);
    this.over.width = window.innerWidth; this.over.height = window.innerHeight;
  },

  /* ---------------- the camera ---------------- */
  FOV: 0.6,
  /* with the pictures the eye looks without perspective, thirty degrees down and always from the same quarter,
     which is how they were drawn. Without them it may still be turned and tipped. */
  iso() { return typeof Sprites !== 'undefined' && Sprites.usable(); },
  camera() {
    const c = Polish.view(), dist = 1100 / c.z, iso = this.iso(), yaw = iso ? Math.PI / 4 : c.yaw;
    const pitch = iso ? Math.PI / 6 : Math.max(0.36, Math.min(1.25, 0.8 - (c.z - 1) * 0.13 + c.tilt));
    const at = [c.x * T, 6, c.y * T];
    const eye = [at[0] + dist * Math.cos(pitch) * Math.sin(yaw), at[1] + dist * Math.sin(pitch), at[2] + dist * Math.cos(pitch) * Math.cos(yaw)];
    const view = M4.look(eye, at), aspect = window.innerWidth / window.innerHeight;
    this.eye = eye; this.at = at; this.view = view; this.dist = dist; this.pitch = pitch; this.aspect = aspect;
    /* half the height and breadth of what is seen, in world units */
    const hh = dist * Math.tan(this.FOV / 2);
    this.half = [hh * aspect, hh];
    this.vp = M4.mul(iso ? M4.box(hh * aspect, hh, -2500, 9000) : M4.persp(this.FOV, aspect, 20, 9000), view.m);
    /* a jolt slides the picture without moving the eye */
    const o = Polish.offset;
    if (o.x || o.y) { const m = this.vp, sx = 2 * o.x / window.innerWidth, sy = -2 * o.y / window.innerHeight; for (let i = 0; i < 16; i += 4) { m[i] += sx * m[i + 3]; m[i + 1] += sy * m[i + 3]; } }
  },
  centre(x, y) { this.cam.x = x; this.cam.y = y; },
  clamp() {
    const c = this.cam;
    c.z = Math.max(this.iso() ? 0.65 : 0.5, Math.min(2.8, c.z));
    c.x = Math.max(5, Math.min(N - 5, c.x));
    c.y = Math.max(5, Math.min(N - 5, c.y));
  },
  /* slide the view by so many screen pixels */
  move(right, down) {
    const c = this.cam;
    const unit = 2 * (1100 / c.z) * Math.tan(this.FOV / 2) / window.innerHeight / T;
    const dn = down * unit / Math.sin(this.pitch || 0.86), rt = right * unit;
    const x = c.x + Math.cos(c.yaw) * rt + Math.sin(c.yaw) * dn, y = c.y - Math.sin(c.yaw) * rt + Math.cos(c.yaw) * dn;
    c.x = x; c.y = y;
    this.clamp();
    Polish.bump(x - c.x, y - c.y);
  },
  rotate(d, up) { if (this.iso()) return; this.cam.yaw += d; this.cam.tilt = Math.max(-0.45, Math.min(0.45, this.cam.tilt + (up || 0))); },
  zoomAt(sx, sy, k) {
    /* reckoned on the camera asked for, not on the eye still catching up with it */
    Polish.aiming = true;
    this.camera();
    const a = this.toTile(sx, sy);
    this.cam.z *= k; this.clamp(); this.camera();
    const b = this.toTile(sx, sy);
    this.cam.x += a.x - b.x; this.cam.y += a.y - b.y; this.clamp();
    Polish.aiming = false;
    this.camera();
  },
  snap() { return { x: this.cam.x, y: this.cam.y }; },
  restore(s) { this.cam.x = s.x; this.cam.y = s.y; },
  home() { this.cam.yaw = Math.PI / 4; this.cam.tilt = 0; },
  sway(now) { this.cam.x = 27 + Math.sin(now / 11000) * 4; this.cam.y = 27 - Math.sin(now / 11000) * 4; this.cam.yaw = Math.PI / 4 + (this.iso() ? 0 : Math.sin(now / 17000) * 0.35); },

  project(x, y, z) {
    const p = M4.apply(this.vp, x, y, z);
    if (p[3] < 1) return null;
    return { x: (p[0] / p[3] * 0.5 + 0.5) * window.innerWidth, y: (0.5 - p[1] / p[3] * 0.5) * window.innerHeight, w: p[3] };
  },
  toScreen(x, y, h) { if (!this.vp) this.camera(); return this.project(x * T, h || 0, y * T) || { x: -999, y: -999 }; },
  /* how high a man on a wall, gate or tower stands */
  lift3(u) { return !u.up ? 0 : u.upOn === 'tower' ? (u.upLvl > 2 ? 55 : 47) : u.upOn === 'gate' ? 37 : 30; },
  unitScreen(u) { return this.toScreen(u.x, u.y, (u.k === 'elephant' ? 40 : UNITS[u.k].mount || u.k === 'king' || u.who === 'king' ? 28 : 17) + this.lift3(u)); },
  ray(sx, sy) {
    if (!this.view) this.camera();
    const t = Math.tan(this.FOV / 2), nx = (sx / window.innerWidth * 2 - 1) * t * this.aspect, ny = (1 - sy / window.innerHeight * 2) * t, v = this.view;
    return [0, 1, 2].map((i) => v.fwd[i] + v.right[i] * nx + v.up[i] * ny);
  },
  /* where the line of sight through a point of the screen begins, and which way it goes */
  sight(sx, sy) {
    if (!this.view) this.camera();
    if (!this.iso()) return [this.eye, this.ray(sx, sy)];
    const nx = (sx / window.innerWidth * 2 - 1) * this.half[0], ny = (1 - sy / window.innerHeight * 2) * this.half[1], v = this.view;
    return [[0, 1, 2].map((i) => this.eye[i] + v.right[i] * nx + v.up[i] * ny), v.fwd];
  },
  /* the point of level ground under the pointer, in tiles */
  toTile(sx, sy) {
    const [o, d] = this.sight(sx, sy), k = d[1] < -0.03 ? -o[1] / d[1] : 4000;
    return { x: (o[0] + d[0] * k) / T, y: (o[2] + d[2] * k) / T };
  },
  pickBuilding(S, sx, sy) {
    const [o, d] = this.sight(sx, sy);
    let best = null, bt = 1e9;
    for (const b of S.blds) {
      const s = BUILDINGS[b.type].size, lo = [(b.x + 0.08) * T, 0, (b.y + 0.08) * T], hi = [(b.x + s - 0.08) * T, Models.tall(b), (b.y + s - 0.08) * T];
      let near = 0, far = 1e9;
      for (let i = 0; i < 3; i++) {
        const k = Math.abs(d[i]) < 1e-6 ? 1e6 : 1 / d[i], a = (lo[i] - o[i]) * k, c = (hi[i] - o[i]) * k;
        near = Math.max(near, Math.min(a, c)); far = Math.min(far, Math.max(a, c));
      }
      if (near <= far && near < bt) { bt = near; best = b; }
    }
    return best;
  },

  /* ---------------- the land ---------------- */
  noise(x, y) {
    const h = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
  },
  freeWorld() { for (const c of this.chunks) { for (const m of [c.ground, c.stuff, c.water, c.river, c.shade]) GL3.free(m); if (c.boards) Sprites.unbatch(c.boards); if (c.low) Sprites.unbatch(c.low); } this.chunks = []; },

  buildWorld(S) {
    const map = S.C.map, t = map.t, parched = Sim.riverDry(S), land = Landscape.of(S);
    const tile = (x, y) => {
      if (x >= 0 && y >= 0 && x < N && y < N) return t[y * N + x];
      /* the river runs on beyond the map; all else is hill */
      const cy = Math.max(0, Math.min(N - 1, y));
      return x >= 0 && x < N && t[cy * N + x] === WATER ? WATER : MOUNTAIN;
    };
    const wet = (k) => k === WATER || k === FORD;
    const flows = (x, y) => wet(tile(x, y)) && (!parched || (x >= 0 && y >= 0 && x < N && y < N && Sim.inLake(S, x, y)));
    const banks = []; /* the outline of every square under water, for the water map */
    /* how far into the hills each hill tile is */
    const W = N + EDGE * 2, depth = new Float32Array(W * W).fill(99), q = [];
    for (let y = -EDGE; y < N + EDGE; y++) for (let x = -EDGE; x < N + EDGE; x++) if (tile(x, y) !== MOUNTAIN) { depth[(y + EDGE) * W + x + EDGE] = 0; q.push([x, y]); }
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i], d = depth[(y + EDGE) * W + x + EDGE] + 1;
      for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (a < -EDGE || b < -EDGE || a >= N + EDGE || b >= N + EDGE) continue;
        const k = (b + EDGE) * W + a + EDGE;
        if (depth[k] > d) { depth[k] = d; q.push([a, b]); }
      }
    }
    const deep = (x, y) => (x >= -EDGE && y >= -EDGE && x < N + EDGE && y < N + EDGE) ? depth[(y + EDGE) * W + x + EDGE] : 8;
    /* height at the corner (i, j) shared by four tiles: the valley floor is level */
    const memo = new Map();
    const height = (i, j) => {
      const key = j * 1000 + i;
      let h = memo.get(key);
      if (h !== undefined) return h;
      const around = [tile(i - 1, j - 1), tile(i, j - 1), tile(i - 1, j), tile(i, j)];
      const water = around.filter(wet).length;
      if (water === 4) h = around.includes(FORD) ? -9 : -18;
      else if (water) h = -6.5;
      else if (around.every((k) => k === MOUNTAIN)) {
        const d = Math.min(deep(i - 1, j - 1), deep(i, j - 1), deep(i - 1, j), deep(i, j));
        h = Math.min(300, 16 + (d - 1) * 30 + this.noise(i * 0.45, j * 0.45) * 60 * Math.min(1, d / 2) + this.noise(i * 0.13 + 9, j * 0.13) * 120 * Math.min(1, d / 4)) * land.peaks + Landscape.peak(i, j);
        /* slopes cut into steps for rice */
        if (land.terraces && h < 170) h = Math.max(9, Math.round(h / 21) * 21);
      } else h = 0;
      memo.set(key, h);
      return h;
    };
    const rgb = (c) => Shape.rgb(c);
    const BASE = { [GRASS]: rgb(land.grass), [FOREST]: rgb(land.forest), [ROCK]: rgb(land.rock), [WATER]: rgb('#6e6440'), [MOUNTAIN]: rgb(land.mountain), [ROAD]: rgb(land.grass) /* the road itself is laid on by the ground's map */, [ORE]: rgb('#816544'), [FORD]: rgb('#b8a474') };
    const SUN = rgb(land.sunny), SHADE = rgb(land.shade), SAND = rgb(land.sand), STONE = rgb(land.stone), DRY = rgb(land.dry);
    const SOIL = rgb(land.soil), LIME = rgb(land.lime), LUSH = rgb(land.lush), PATNA = rgb(land.patna), dryAt = land.dryAt || 0.66, redAt = land.redAt || 0.67;
    const RICE = [rgb('#b4d044'), rgb('#d6c24c'), rgb('#7cb03a')], BUND = rgb('#6e5a34'), ASH = rgb('#2c2620');
    const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    /* broad patches of sun, shade and dry earth over everything green */
    const tint = (col, x, y, h) => {
      let c = col;
      const a = this.noise(x * 0.17 + 3, y * 0.17), b = this.noise(x * 0.09 + 40, y * 0.09 + 7), fine = this.noise(x * 0.9, y * 0.9);
      if (a > 0.55) c = mix(c, SUN, (a - 0.55) * 1.3); else if (a < 0.45) c = mix(c, SHADE, (0.45 - a) * 1.4);
      if (b > dryAt) c = mix(c, DRY, Math.min(0.85, (b - dryAt) * 2));
      if (h <= 0) {
        /* the red earth showing through, and young grass in the hollows */
        const red = this.noise(x * 0.23 + 91, y * 0.23 + 17), young = this.noise(x * 0.31 + 11, y * 0.31 + 53);
        if (red > redAt) c = mix(c, SOIL, Math.min(0.8, (red - redAt) * 2.6));
        if (land.ash) { const burnt = this.noise(x * 0.27 + 5, y * 0.27 + 71); if (burnt > 0.55) c = mix(c, ASH, Math.min(0.85, (burnt - 0.55) * 4)); }
        if (young > 0.6) c = mix(c, LIME, Math.min(0.6, (young - 0.6) * 2));
      }
      if (h > 0) c = mix(c, SHADE, Math.min(0.42, h / 200) * (land.bare || land.terraces ? 0.4 : 1));
      /* open grass on the shoulders of the hills, between the woods */
      const patna = this.noise(x * 0.16 + 61, y * 0.16 + 29);
      if (land.bare) { if (h > 8) c = mix(c, PATNA, Math.min(0.9, 0.35 + Math.max(0, patna - 0.35) * 2)); }
      else if (h > 30 && patna > 0.56) c = mix(c, PATNA, Math.min(0.85, (patna - 0.56) * 4));
      /* each step of a terrace has its own stage of the crop, and a dark bund at its lip */
      if (land.terraces && h > 4 && h < 176) { const step = h / 21; c = mix(c, Math.abs(step - Math.round(step)) > 0.16 ? BUND : RICE[Math.round(step) % 3], 0.78); }
      if (h > 270) c = mix(c, STONE, Math.min(0.8, (h - 270) / 120));
      const k = 0.93 + fine * 0.14;
      return [c[0] * k, c[1] * k, c[2] * k];
    };
    /* banks are not ruled lines: a corner on the water's edge is drawn toward its neighbours
       along the bank, which turns a flight of square steps into a slope. The lake keeps its walls. */
    const L = map.lake, around4 = (i, j) => [tile(i - 1, j - 1), tile(i, j - 1), tile(i - 1, j), tile(i, j)];
    const bank = new Map();
    const place = (i, j) => {
      const key = j * 1000 + i;
      let p = bank.get(key);
      if (p) return p;
      p = [i * T, j * T];
      const [a, b, c, d] = around4(i, j).map(wet), inLake = i >= L.x && i <= L.x + L.w && j >= L.y && j <= L.y + L.h;
      if (!inLake && (a || b || c || d) && !(a && b && c && d)) {
        const next = [];
        if (a !== b) next.push([i, j - 1]);
        if (c !== d) next.push([i, j + 1]);
        if (a !== c) next.push([i - 1, j]);
        if (b !== d) next.push([i + 1, j]);
        if (next.length === 2) {
          const h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453, k = Math.sin(i * 269.5 + j * 183.3) * 43758.5453;
          p = [T * (i * 0.5 + (next[0][0] + next[1][0]) * 0.25) + (h - Math.floor(h) - 0.5) * 9, T * (j * 0.5 + (next[0][1] + next[1][1]) * 0.25) + (k - Math.floor(k) - 0.5) * 9];
        }
      }
      bank.set(key, p);
      return p;
    };
    const corner = (i, j) => {
      const h = height(i, j), around = [tile(i - 1, j - 1), tile(i, j - 1), tile(i - 1, j), tile(i, j)];
      const c = [0, 0, 0];
      for (const k of around) for (let n = 0; n < 3; n++) c[n] += BASE[k][n] / 4;
      let col = tint(c, i, j, h);
      if (around.some(wet) && !around.every(wet)) col = mix(col, SAND, 0.75);
      /* slopes are tipped a little more than they are, so that the sun picks them out */
      const n = [(height(i - 1, j) - height(i + 1, j)) * 1.5, T * 2, (height(i, j - 1) - height(i, j + 1)) * 1.5], l = Math.hypot(n[0], n[1], n[2]);
      const steep = 1 - n[1] / l;
      if (steep > 0.3) col = mix(col, STONE, Math.min(0.6, (steep - 0.3) * 2));
      const [px, pz] = place(i, j);
      return { p: [px, h, pz], n: [n[0] / l, n[1] / l, n[2] / l], c: col };
    };

    this.freeWorld();
    const paths = this.roadPaths(map);
    /* where the road runs, so that no tuft or bush is planted in the middle of it */
    const trodden = new Set(), mark = (x, z) => trodden.add(Math.floor(x / 8) * 4096 + Math.floor(z / 8));
    for (const p of paths) for (let i = 0; i < p.length - 1; i++) for (const u of [0, 0.5, 1]) { const x = (p[i][0] + (p[i + 1][0] - p[i][0]) * u) * T, z = (p[i][1] + (p[i + 1][1] - p[i][1]) * u) * T; for (const dx of [-9, 0, 9]) for (const dz of [-9, 0, 9]) mark(x + dx, z + dz); }
    const onRoad = (x, z) => trodden.has(Math.floor(x / 8) * 4096 + Math.floor(z / 8));
    this.peaks = []; this.meadows = [];
    const sights = { egret: [], peacock: [], monkey: [] }, P = map.palace;
    /* one waterfall, and the shrine on the sacred peak */
    const fall = Landscape.falls(S, tile, deep, height, T);
    this.fall = null;
    const spot = (v) => { const h = Math.sin(v[0] * 127.1 + v[1] * 311.7) * 43758.5453; return h - Math.floor(h); };
    for (let cy = -EDGE; cy < N + EDGE; cy += CHUNK) for (let cx = -EDGE; cx < N + EDGE; cx += CHUNK) {
      const ground = new Shape(), stuff = new Shape(), water = new Shape(), river = new Shape(), under = [], trees = [], cover = [], iso = this.iso();
      let top = 0;
      for (let y = cy; y < Math.min(cy + CHUNK, N + EDGE); y++) for (let x = cx; x < Math.min(cx + CHUNK, N + EDGE); x++) {
        const k = tile(x, y), r = World.rng(map.seed * 131 + (y + 40) * 211 + x + 40);
        const a = corner(x, y), b = corner(x + 1, y), c = corner(x + 1, y + 1), d = corner(x, y + 1);
        const mh = k === WATER ? -16 : k === FORD ? -7 : (a.p[1] + b.p[1] + c.p[1] + d.p[1]) / 4 + (k === MOUNTAIN && deep(x, y) > 1 ? (r() - 0.5) * 16 : 0);
        let mc = tint(BASE[k], x + 0.5, y + 0.5, mh);
        /* greener where the water is near */
        if ((k === GRASS || k === FOREST) && [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([i, j]) => wet(tile(x + i, y + j)))) mc = mix(mc, LUSH, 0.5);
        const mn = [0, 1, 2].map((i) => (a.n[i] + b.n[i] + c.n[i] + d.n[i]) / 4);
        const m = { p: [(x + 0.5) * T, mh, (y + 0.5) * T], n: mn, c: mc };
        ground.mat = Textures.LAND;
        for (const [p, q2] of [[a, d], [d, c], [c, b], [b, a]]) for (const v of [p, q2, m]) ground.vert(v.p, v.n, v.c, 0);
        ground.mat = null;
        top = Math.max(top, mh);
        const X = (x + 0.5) * T, Z = (y + 0.5) * T, inside = x >= 0 && y >= 0 && x < N && y < N;
        /* the sheet of water runs a square past the bank; the shader finds the true edge */
        let near = false;
        for (let j = -1; j <= 1 && !near; j++) for (let i = -1; i <= 1; i++) if (flows(x + i, y + j)) { near = true; break; }
        if (near) river.quad([x * T, -5, (y + 1) * T], [(x + 1) * T, -5, (y + 1) * T], [(x + 1) * T, -5, y * T], [x * T, -5, y * T], '#2a687e');
        if (flows(x, y)) banks.push([a.p, b.p, c.p, d.p]);
        if (wet(k) && parched && !(inside && Sim.inLake(S, x, y))) {
          /* the dry months: a bed of sand, a few pools left behind, reeds gone brown */
          const bed = k === FORD ? -8 : -15.5;
          Landscape.bed(water, X, Z, r, bed);
          for (let i = 0; i < 3; i++) stuff.ball(X - 16 + r() * 32, bed, Z - 16 + r() * 32, 3 + r() * 3, 2, 3 + r() * 3, r() < 0.5 ? '#a9a79d' : '#8f8a7a', 4);
          if (r() < 0.25) for (let i = 0; i < 4; i++) { const rx = X + r() * 24 - 12, rz = Z + r() * 24 - 12; stuff.tri([rx - 1.5, bed, rz], [rx + 1.5, bed, rz], [rx + r() * 8 - 4, bed + 8 + r() * 6, rz], '#a9924e', 3); }
        } else if (wet(k)) {
          for (let i = 0; k === FORD && i < 12; i++) r(); /* the throws the stones of the ford used to take */
          if (k === WATER) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            if (wet(tile(x + dx, y + dy)) || (S.projects.lake >= 1 && inside && Sim.inLake(S, x, y))) continue;
            for (let i = 0; i < 3; i++) {
              const along = r() * 34 - 17, rx = X + dx * (16 + r() * 5) + (dy ? along : 0), rz = Z + dy * (16 + r() * 5) + (dx ? along : 0), size = 1.6 + r() * r() * 6;
              stuff.mat = Textures.ROCK; stuff.ball(rx, -4.4, rz, size, size * 0.66, size, r() < 0.5 ? '#8f8c80' : '#77766a', 5); stuff.mat = null;
            }
          }
          if (iso && !parched && inside && k === WATER) {
            const bank = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([i, j]) => !wet(tile(x + i, y + j)));
            for (const [dx, dy] of bank) if (r() < 0.17) { const along = r() * 30 - 15; cover.push({ item: 'boulder:' + ((r() * 4) | 0), x: X + dx * 19 + (dy ? along : 0), y: -6, z: Z + dy * 19 + (dx ? along : 0), size: 0.5 + r() * 0.55, flip: r() < 0.5, tile: -1 }); }
            /* a dug-out drawn up here and there, lying along the water */
            const lengthX = wet(tile(x - 1, y)) && wet(tile(x + 1, y)), lengthZ = wet(tile(x, y - 1)) && wet(tile(x, y + 1));
            if ((lengthX || lengthZ) && bank.length === 1 && (x * 11 + y * 17 + map.seed) % 9 === 0) cover.push({ item: 'canoe:' + ((r() * 2) | 0), x: X + bank[0][0] * 7, y: -5, z: Z + bank[0][1] * 7, size: 1, flip: lengthZ && !(lengthX && !bank[0][0]), tile: -1 });
          }
          if (k === WATER) {
            /* rushes, lily leaves and duckweed keep to the banks; the open water is left clear */
            const still = inside && S.projects.lake >= 1 && Sim.inLake(S, x, y);
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              if (wet(tile(x + dx, y + dy))) continue;
              const along = r() * 22 - 11, rx = X + dx * 14 + (dy ? along : 0), rz = Z + dy * 14 + (dx ? along : 0), what = r();
              if (what < 0.42) Models.rushes(stuff, rx, -5, rz, r, 13, 17);
              else if (what < 0.6) { Models.lilyPads(stuff, rx - dx * 5, -5, rz - dy * 5, r, 5); Models.duckweed(stuff, rx, -4.8, rz, r, 18); }
              /* now and then an old log with turtles on it, lying along the shore */
              else if (what > (still ? 0.88 : 0.965)) Models.turtleLog(stuff, rx - dx * 9, -5, rz - dy * 9, (dx ? 1.5708 : 0) + r() * 0.7 - 0.35, 18 + r() * 9, r);
            }
          }
        }
        /* where the road crosses water it goes over on timber */
        if (k === FORD) {
          const way = (i, j) => { const q = tile(x + i, y + j); return q === ROAD || q === FORD; };
          Landscape.bridge(stuff, X, Z, (way(1, 0) ? 1 : 0) + (way(-1, 0) ? 1 : 0) >= (way(0, 1) ? 1 : 0) + (way(0, -1) ? 1 : 0), [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([i, j]) => tile(x + i, y + j) === WATER));
        }
        /* what grows on a tank's own ground is drawn into nothing: left out, but with the same throws of chance,
           so that the country round about does not rearrange itself when a tank is dug */
        const built = inside ? S.C.occ[y * N + x] : 0, pond = built && (S.C.byId.get(built) || {}).type === 'tank';
        const herb = pond ? new Shape() : stuff, turf = pond ? new Shape() : ground;
        /* pictured ground cover: kept by tile, so that a new building clears what grew where it stands */
        const put = !iso || pond ? null : (kind, px, pz, size, py, always) => { if (!onRoad(px, pz)) cover.push({ item: kind + ':' + ((r() * Sprites.KINDS[kind]) | 0), x: px, y: py || 0, z: pz, size: size * (0.85 + r() * 0.3), flip: r() < 0.5, sway: kind === 'fern' || kind === 'tuft' || kind === 'shrub', tile: inside && !always ? y * N + x : -1 }); };
        if (put && (k === GRASS || k === FOREST) && Math.hypot(x - map.palace.x, y - map.palace.y) > 4) Landscape.cover(put, { x, y, X, Z, T, r, land, open: k === GRASS, damp: [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => wet(tile(x + i, y + j))), edge: [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => tile(x + i, y + j) === (k === GRASS ? FOREST : GRASS)), noise: (u, v) => this.noise(u, v) });
        if (k === GRASS || k === FOREST) {
          /* a few standing blades only: the ground itself now shows its grass */
          for (let i = 0; i < (iso ? 0 : k === FOREST ? 2 : r() < 0.3 ? 1 : 0); i++) {
            const gx = x * T + r() * T, gz = y * T + r() * T, col = land.blades[r() < 0.5 ? 0 : 1];
            if (onRoad(gx, gz)) continue;
            turf.tri([gx - 2.6, 0.2, gz], [gx + 0.4, 0.2, gz], [gx - 3.4, 5 + r() * 3, gz - 1], col).tri([gx, 0.2, gz], [gx + 2.8, 0.2, gz], [gx + 3.6, 4 + r() * 3, gz + 1], col);
          }
          const court = y === map.palace.y + 3 && Math.abs(x - map.palace.x - 1) <= 1; /* the forecourt is kept clear */
          if (k === GRASS && r() < land.bloom) { const col = land.flowers[(r() * land.flowers.length) | 0]; for (let i = 0; i < (iso ? 2 : 4); i++) { const fx = X - 9 + r() * 18, fz = Z - 9 + r() * 18; if (!onRoad(fx, fz)) herb.ball(fx, 1.3, fz, 1.35, 1, 1.35, col, 4); } }
          if (k === GRASS && r() < 0.03) { const bx = X + r() * 16 - 8, bz = Z + r() * 16 - 8; if (!court && !onRoad(bx, bz)) { if (!iso) herb.ball(bx, 4, bz, 9, 7, 9, land.bushes[0], 6).ball(bx + 6, 3, bz + 3, 6, 5, 6, land.bushes[1], 5); else if (!pond) trees.push({ item: 'shrub:' + ((r() * 3) | 0), x: bx, y: 0, z: bz, size: 0.8 + r() * 0.4, flip: r() < 0.5, sway: true }); } }
        }
        if (inside && (k === GRASS || k === FOREST)) {
          const nextTo = (kind) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => tile(x + i, y + j) === kind);
          const far = Math.hypot(x - P.x, y - P.y);
          if (far > 4) Landscape.growth(herb, turf, { x, y, X, Z, T, r, open: k === GRASS, forest: k === FOREST, edge: k === FOREST && nextTo(GRASS), noise: (u, v) => this.noise(u, v), onRoad, land, put });
          if (k === GRASS && far > 9 && nextTo(FOREST) && !onRoad(X, Z)) sights.peacock.push([x, y]);
          if (k === GRASS && this.noise(x * 0.21 + 7, y * 0.21 + 2) > 0.7) this.meadows.push([X, Z]);
          /* coconut and areca stand about in the open, in groves and along the water. Placed by the square's own
             number, not by the throws of chance, and cleared like other growth when something is built there */
          if (iso && !pond && k === GRASS && far > 6 && !onRoad(X, Z)) {
            const h = (n) => { const v = Math.sin(x * 12.9898 + y * 78.233 + n * 37.719) * 43758.5453; return v - Math.floor(v); };
            const damp = [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => wet(tile(x + i, y + j)));
            /* thin near the town, where men must be seen; thicker the further out */
            const room = Math.min(1, (far - 6) / 9);
            if (this.noise(x * 0.16 + 91, y * 0.16 + 57) > 0.68 ? h(1) < 0.24 * land.thick * room : damp ? h(1) < 0.06 + 0.12 * room : h(1) < 0.008) {
              const kind = (land.bare || land.thick < 0.7 ? ['coconut', 'tala', 'coconut', 'tala'] : ['coconut', 'coconut', 'coconut', 'areca', 'banana', 'bamboo'])[(h(2) * (land.bare || land.thick < 0.7 ? 4 : 6)) | 0];
              if (SPRITE_LIST.items[kind + ':0']) { const px = X + h(3) * 22 - 11, pz = Z + h(4) * 22 - 11, grown = (0.62 + h(5) * 0.3) * land.tall; cover.push({ item: kind + ':' + ((h(6) * 3) | 0), x: px, y: 0, z: pz, size: grown, flip: h(7) < 0.5, sway: true, tile: y * N + x }); under.push([px, 0.9, pz, 24 * grown, [0, 0, 0], 0.2, 0.1]); }
            }
          }
        }
        if (inside && k === WATER && !parched && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => tile(x + i, y + j) === GRASS)) sights.egret.push([x, y]);
        if (inside && k === ROCK) sights.monkey.push([x, y]);
        const ruin = land.ruins && inside && k === FOREST && (x * 31 + y * 17) % 13 === 0;
        if (ruin) Landscape.ruins(stuff, X, Z, r);
        if (k === FOREST && !ruin) {
          /* each part of the woods leans to its own kinds */
          const shore = land.bare || land.ash || land.thick < 0.7 ? ['kumbuk', 'kumbuk', 'bamboo', 'tala'] : ['kumbuk', 'bamboo', 'kumbuk', 'mango', 'banana', 'areca'];
          const kinds = wet(tile(x + 2, y)) || wet(tile(x - 2, y)) || wet(tile(x, y + 2)) || wet(tile(x, y - 2)) ? shore : land.woods[Math.min(3, Math.floor(this.noise(x * 0.14 + 77, y * 0.14 + 13) * 4.4))];
          const many = (r() < 0.55 ? 2 : 1) * land.thick, n = Math.floor(many) + (r() < many % 1 ? 1 : 0);
          const nuga = iso && inside && (x * 7 + y * 13 + map.seed) % 19 === 0 && land.thick >= 0.6 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => tile(x + i, y + j) === GRASS);
          if (nuga) trees.push({ item: 'banyan:' + ((r() * 2) | 0), x: X, y: 0, z: Z, size: 0.82 + r() * 0.24, flip: r() < 0.5, sway: false });
          for (let i = 0; i < (nuga ? 0 : n); i++) {
            const kind = kinds[(r() * kinds.length) | 0];
            const tx = X - 13 + r() * 26 + (n > 1 ? (i ? 8 : -8) : 0), tz = Z - 13 + r() * 26, grown = (0.66 + r() * 0.34) * land.tall;
            if (iso) trees.push({ item: (SPRITE_LIST.items[kind + ':0'] ? kind : 'default') + ':' + ((r() * 3) | 0), x: tx, y: 0, z: tz, size: grown * 1.06, flip: r() < 0.5, sway: true });
            else Models.tree(stuff, kind, tx, tz, grown, r);
            under.push([tx, 0.9, tz, 30 * grown, [0, 0, 0], iso ? 0.22 : 0.34, 0.1]);
          }
          top = Math.max(top, 80);
        }
        if (k === ROCK) for (let i = 0; i < 2; i++) { const rx = X - 11 + r() * 22, rz = Z - 11 + r() * 22, size = (0.55 + r() * 0.6) * (land.bigRocks || (land.giant ? 1.5 : 1)); if (iso) trees.push({ item: 'rock:' + ((r() * 4) | 0), x: rx, y: 0, z: rz, size, flip: r() < 0.5 }); else Models.rock(stuff, rx, 0, rz, size); }
        if (k === ORE) for (let i = 0; i < 9; i++) { const s = 3 + r() * 4; stuff.ball(X - 15 + r() * 30, s * 0.6, Z - 15 + r() * 30, s, s * 0.8, s, ['#a4542f', '#7e3a28', '#c47444'][i % 3], 5); }
        if (k === MOUNTAIN && deep(x, y) >= 1) {
          const n = 2;
          for (let i = 0; i < n; i++) {
            if (r() > (mh > 150 ? 0.35 : 0.85) * Math.min(1, land.cover) || (land.terraces && mh < 176 && r() < 0.6)) continue;
            const ox = r() * 30 - 15, oz = r() * 30 - 15;
            if (mh > 175 && r() < 0.22 && this.noise(x * 0.3 + 4, y * 0.3 + 44) > 0.55) Models.rock(stuff, X + ox, mh - 6, Z + oz, 0.8 + r() * 0.8);
            else {
              const s = 0.6 + r() * 0.6 - (deep(x, y) === 1 ? 0.25 : 0);
              if (!iso) { Models.farTree(stuff, X + ox, mh - 8, Z + oz, s, land.far[(r() * land.far.length) | 0]); continue; }
              /* the hill woods are the same kinds as the low country's, seen smaller */
              const kinds = land.woods[Math.min(3, Math.floor(this.noise(x * 0.14 + 77, y * 0.14 + 13) * 4.4))], kind = kinds[(r() * kinds.length) | 0];
              trees.push({ item: (SPRITE_LIST.items[kind + ':0'] ? kind : 'default') + ':' + ((r() * 3) | 0), x: X + ox, y: mh - 8, z: Z + oz, size: s * 0.68, flip: r() < 0.5 });
            }
          }
          if (iso && this.noise(x * 0.27 + 61, y * 0.27 + 19) > (land.crags ? 0.52 : 0.63) && r() < 0.5 && [1, 2, 3].every((n) => tile(x - n, y - n) === MOUNTAIN)) {
            trees.push({ item: 'crag:' + ((r() * 4) | 0), x: X + r() * 20 - 10, y: mh - 12, z: Z + r() * 20 - 10, size: 0.85 + r() * 0.75 + (deep(x, y) > 1 ? 0.2 : 0), flip: r() < 0.5 });
            top = Math.max(top, mh + 140);
          }
          /* bare crags break out of the steeper country */
          if (land.crags && deep(x, y) >= 2 && this.noise(x * 0.24 + 33, y * 0.24 + 8) > 0.66 && r() < 0.55) Models.rock(stuff, X + r() * 20 - 10, mh - 12, Z + r() * 20 - 10, 1.5 + r() * 1.3);
          if (inside && mh > 90 && (x * 7 + y * 11) % 29 === 0) this.peaks.push([x, y, mh]);
        }
      }
      const here = (p) => p[0] >= cx && p[1] >= cy && p[0] < cx + CHUNK && p[1] < cy + CHUNK;
      /* the great sights of the country, out on the far hills */
      if (land.stupa) for (const q of [[14, -5], [-5, 24]]) if (here(q)) { const h = height(q[0], q[1]); Landscape.stupa(stuff, q[0] * T, h, q[1] * T); top = Math.max(top, h + 90); }
      if (land.giant) for (const q of [[-3, 21], [31, -3]]) if (here(q)) { const h = height(q[0], q[1]); Landscape.giant(stuff, q[0] * T, h - 20, q[1] * T); top = Math.max(top, h + 260); }
      if (fall && here(fall)) { this.fall = Landscape.paintFalls(stuff, water, fall, height, T); top = Math.max(top, this.fall.foot[1] + 200); }
      const peak = Landscape.SRIPADA;
      if (here(peak)) { const h = height(peak[0], peak[1]); Landscape.shrine(stuff, peak[0] * T, h, peak[1] * T); this.summit = [peak[0] * T, h + 20, peak[1] * T]; top = Math.max(top, h + 60); }
      const size = CHUNK * T;
      this.chunks.push({ ground: GL3.upload(ground), stuff: GL3.upload(stuff), water: GL3.upload(water), river: GL3.upload(river), shade: GL3.stains(under), trees, cover, boards: null, low: null, mid: [cx * T + size / 2, top / 2, cy * T + size / 2], r: Math.hypot(size, size, top + 90) / 2 + 30 });
    }
    this.smokes = [];
    if (land.smoke) for (let y = 3; y < N - 3; y++) for (let x = 3; x < N - 3; x++) {
      const d = Math.hypot(x - P.x, y - P.y);
      if (d > 8 && d < 24 && t[y * N + x] === FOREST && (x * 19 + y * 7) % 11 === 0 && this.smokes.every(([a, b]) => Math.hypot(a - x, b - y) > 6) && this.smokes.length < 7) this.smokes.push([x, y]);
    }
    /* a few of each creature, well apart, the same every time the ground is painted */
    this.sights = [];
    for (const [kind, max, apart] of [['egret', 7, 5], ['peacock', 4, 11], ['monkey', 4, 9]]) {
      const taken = [];
      for (const p of sights[kind].sort((a, b) => spot(a) - spot(b))) {
        if (taken.length >= max) break;
        if (taken.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < apart)) continue;
        taken.push(p);
        this.sights.push({ id: kind + taken.length, kind, x: p[0] + 0.3 + spot([p[1], p[0]]) * 0.4, y: p[1] + 0.3 + spot([p[0] + 9, p[1]]) * 0.4, lift: kind === 'egret' ? -7 : 0, dir: spot([p[0], p[1] + 5]) * 6.3 });
      }
    }
    this.waterMap(S, banks, tile, paths, (x, y) => wet(tile(x, y)) && !flows(x, y));
    this.yardKey = null;
    this.world = map; this.lake = S.projects.lake >= 1; this.parched = parched;
    S.C.terrainDirty = false;
    this.mini = null;
    Scenery.survey(S);
  },

  /* a map of the water, eight dots to a square. R: how far the dot is from the bank, in or out; G: the ford;
     B: the built lake, whose edge is left straight and without foam. */
  waterMap(S, banks, tile, paths, dried) {
    const P = 8, W = (N + EDGE * 2) * P, wet = new Uint8Array(W * W), dot = (v) => (v / T + EDGE) * P;
    for (const q of banks) {
      const pts = q.map((p) => [dot(p[0]), dot(p[2])]), ys = pts.map((p) => p[1]);
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(W, Math.ceil(Math.max(...ys))); y++) {
        const at = y + 0.5, xs = [];
        for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; if ((a[1] <= at) !== (b[1] <= at)) xs.push(a[0] + (at - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.round(xs[i])); x < Math.min(W, Math.round(xs[i + 1])); x++) wet[y * W + x] = 1;
      }
    }
    /* steps to the nearest dot of the other kind, swept down the map and back up */
    const reach = (kind) => {
      const d = new Float32Array(W * W);
      for (let i = 0; i < d.length; i++) d[i] = wet[i] === kind ? 1e4 : 0;
      for (const [from, to, step] of [[0, W, 1], [W - 1, -1, -1]]) for (let y = from; y !== to; y += step) for (let x = from; x !== to; x += step) {
        const i = y * W + x;
        if (!d[i]) continue;
        const py = y - step, px = x - step;
        if (px >= 0 && px < W) d[i] = Math.min(d[i], d[i - step] + 1);
        if (py >= 0 && py < W) {
          d[i] = Math.min(d[i], d[i - step * W] + 1);
          if (px >= 0 && px < W) d[i] = Math.min(d[i], d[py * W + px] + 1.414);
          if (x + step >= 0 && x + step < W) d[i] = Math.min(d[i], d[py * W + x + step] + 1.414);
        }
      }
      return d;
    };
    const dIn = reach(1), dOut = reach(0), data = new Uint8Array(W * W * 4), L = S.C.map.lake, full = S.projects.lake >= 1;
    const fordAt = (x, y) => (tile(x, y) === FORD ? 1 : 0);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, o = i * 4, d = (wet[i] ? dIn[i] - 0.5 : 0.5 - dOut[i]) / P;
      data[o] = Math.max(0, Math.min(255, Math.round(127.5 + d * 63.75)));
      const u = (x + 0.5) / P - EDGE - 0.5, v = (y + 0.5) / P - EDGE - 0.5, a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b;
      data[o + 1] = Math.round(255 * ((fordAt(a, b) * (1 - f) + fordAt(a + 1, b) * f) * (1 - g) + (fordAt(a, b + 1) * (1 - f) + fordAt(a + 1, b + 1) * f) * g));
      const tx = u + 0.5, ty = v + 0.5;
      data[o + 2] = full && tx > L.x - 1 && tx < L.x + L.w + 1 && ty > L.y - 1 && ty < L.y + L.h + 1 ? 255 : 0;
      data[o + 3] = 255;
    }
    GL3.setWaterMap(data, W, W, -EDGE * T, -EDGE * T, (N + EDGE * 2) * T, (N + EDGE * 2) * T);

    /* what the ground is, the same size: R the road (stronger toward its middle), G the woods' floor, B rock, A red earth */
    const kinds = new Uint8Array(W * W * 4), more = new Uint8Array(W * W * 4);
    const near = (x, y, kind) => (tile(x, y) === kind ? 1 : 0);
    const soft = (u, v, kind) => { const a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b; return (near(a, b, kind) * (1 - f) + near(a + 1, b, kind) * f) * (1 - g) + (near(a, b + 1, kind) * (1 - f) + near(a + 1, b + 1, kind) * f) * g; };
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, o = i * 4, u = (x + 0.5) / P - EDGE - 0.5, v = (y + 0.5) / P - EDGE - 0.5;
      kinds[o + 1] = Math.round(255 * soft(u, v, FOREST));
      kinds[o + 2] = Math.round(255 * soft(u, v, ROCK));
      kinds[o + 3] = Math.round(255 * soft(u, v, ORE));
      /* a margin of bare earth where the water laps */
      if (!wet[i]) more[o + 1] = Math.round(255 * Math.max(0, 1 - (dOut[i] - 0.5) / (P * 0.55)));
      else more[o + 1] = 255;
      /* and where the river has drawn back, its bed */
      const a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b, d = (p, q) => (dried(p, q) ? 1 : 0);
      more[o + 2] = Math.round(255 * Math.min(1, ((d(a, b) * (1 - f) + d(a + 1, b) * f) * (1 - g) + (d(a, b + 1) * (1 - f) + d(a + 1, b + 1) * f) * g) * 1.15));
    }
    /* the road: how near each dot is to the middle of it, half a square each way */
    const reachR = P * 0.86;
    for (const path of paths) for (let k = 0; k + 1 < path.length; k++) {
      const ax = (path[k][0] + EDGE) * P, ay = (path[k][1] + EDGE) * P, bx = (path[k + 1][0] + EDGE) * P, by = (path[k + 1][1] + EDGE) * P;
      const ex = bx - ax, ey = by - ay, len = ex * ex + ey * ey || 1;
      for (let y = Math.max(0, Math.floor(Math.min(ay, by) - reachR)); y < Math.min(W, Math.ceil(Math.max(ay, by) + reachR)); y++)
        for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - reachR)); x < Math.min(W, Math.ceil(Math.max(ax, bx) + reachR)); x++) {
          const px = x + 0.5 - ax, py = y + 0.5 - ay, q = Math.max(0, Math.min(1, (px * ex + py * ey) / len)), d = Math.hypot(px - ex * q, py - ey * q);
          const o = (y * W + x) * 4, val = Math.round(255 * Math.max(0, 1 - d / reachR));
          if (val > kinds[o]) kinds[o] = val;
        }
    }
    GL3.setGroundMap(0, kinds, W, W);
    this.more = more;
  },

  /* trodden earth round whatever has been built: painted again whenever a building goes up or comes down */
  yards(S) {
    let key = S.blds.length;
    for (const b of S.blds) key = (key * 31 + b.id * 7 + b.x * 61 + b.y) % 1000000007;
    if (key === this.yardKey) return;
    this.yardKey = key;
    const P = 8, W = (N + EDGE * 2) * P, data = this.more;
    for (let i = 0; i < data.length; i += 4) data[i] = 0;
    for (const b of S.blds) {
      const B = BUILDINGS[b.type];
      if (B.line || b.type === 'paddy') continue;
      const reach = P * (B.size > 2 ? 2.2 : 1.35), x0 = (b.x + EDGE + 0.1) * P, y0 = (b.y + EDGE + 0.1) * P, x1 = (b.x + B.size + EDGE - 0.1) * P, y1 = (b.y + B.size + EDGE - 0.1) * P;
      for (let y = Math.max(0, Math.floor(y0 - reach)); y < Math.min(W, Math.ceil(y1 + reach)); y++)
        for (let x = Math.max(0, Math.floor(x0 - reach)); x < Math.min(W, Math.ceil(x1 + reach)); x++) {
          const d = Math.hypot(Math.max(x0 - x - 0.5, 0, x + 0.5 - x1), Math.max(y0 - y - 0.5, 0, y + 0.5 - y1));
          const o = (y * W + x) * 4, val = Math.round(255 * Math.max(0, 1 - d / reach));
          if (val > data[o]) data[o] = val;
        }
    }
    GL3.setGroundMap(1, data, W, W);
  },

  /* ---------------- meshes, built once ---------------- */
  bmesh(type, v) { return GL3.mesh('b:' + type + '|' + v, (s) => Models.building(s, type, v, World.rng(type.length * 977 + type.charCodeAt(0) * 31 + (v ? v.charCodeAt(0) : 0)))); },
  umesh(k, pose) { return GL3.mesh('u:' + k + pose, (s) => Models.unit(s, k, pose)); },
  vmesh(k, pose) { return GL3.mesh('v:' + k + pose, (s) => Models.person(s, Models.LOOKS[k], pose, 0.74)); },
  variant3(S, b) { return this.variant(S, b); },
  marker(kind) {
    return GL3.mesh('mk:' + kind, (s) => {
      const ring = (r0, r1, y, col, seg, turn) => { for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832 + turn, b = (i + 1) / seg * 6.2832 + turn, p = (r, t) => [Math.cos(t) * r, y, Math.sin(t) * r]; s.quad(p(r0, a), p(r0, b), p(r1, b), p(r1, a), col, 2); } };
      if (kind === 'foe') { ring(10, 16.5, 0.9, '#140404', 4, 0); ring(11.4, 15, 1.2, '#ff4a32', 4, 0); }
      else { ring(9, 15, 0.9, '#04141c', 18, 0); ring(10.4, 13.6, 1.2, kind === 'sel' ? '#ffe23a' : kind === 'hover' ? '#ffffff' : '#7fd8ff', 18, 0); }
    });
  },
  /* pale streaks that travel the way the water is going */
  ripples(S, b, X, Z, now) {
    let dx = 0, dz = 0;
    for (const [i, j] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const id = S.C.occ[(b.y + j) * N + b.x + i], q = id ? S.C.byId.get(id) : null;
      if (!q || q.type !== 'canal') continue;
      if (q.reach === b.reach - 1) { dx = i; dz = j; break; }
      if (q.reach === b.reach + 1) { dx = -i; dz = -j; }
    }
    if (!dx && !dz) dx = 1;
    for (let k = 0; k < 2; k++) {
      const s = (((now / 1100 + k / 2 + (b.x + b.y) * 0.13) % 1) - 0.5) * T, off = k ? 4 : -4;
      this.put(this.bit('foam'), X + dx * s + (dz ? off : 0), 3.6, Z + dz * s + (dx ? off : 0), 0, 1, [1, 1, 1, 0.45], true);
    }
  },
  /* the heaps in the treasury yard: a place for each kind of goods, and the more there is the higher it stands */
  heaps(S, X, Z) {
    Object.keys(HEAP).forEach((g, i) => {
      const level = Math.ceil(Math.min(1, Math.floor(S.res[g]) / HEAP[g]) * 4);
      if (level <= 0) return;
      const x = X - 30 + (i % 5) * 15, z = Z - 27 + ((i / 5) | 0) * 18, mesh = GL3.mesh('ware:' + g, (m) => Models.ware(m, g));
      for (const [dx, dy, dz] of [[-3, 0, -3], [3.2, 0, -1.5], [-1.5, 0, 3.2], [0, 6, -0.5]].slice(0, level)) this.put(mesh, x + dx, 1.4 + dy, z + dz, 0, 0.7);
    });
  },
  /* a frame exactly round the ground a building stands on */
  outline(s) {
    return GL3.mesh('outline:' + s, (m) => {
      const w = s * T, t = 3.4, c = '#ffe23a';
      m.box(w / 2, 0, t / 2, w, 1.4, t, c, 2).box(w / 2, 0, w - t / 2, w, 1.4, t, c, 2).box(t / 2, 0, w / 2, t, 1.4, w, c, 2).box(w - t / 2, 0, w / 2, t, 1.4, w, c, 2);
    });
  },
  bit(name) {
    return GL3.mesh('fx:' + name, (s) => {
      if (name === 'arrow') { s.rod([0, 0, -10], [0, 0, 8], 0.6, 0.6, '#f4e2b0', 4).rod([0, 0, 8], [0, 0, 13], 1.6, 0.1, '#dfe4ea', 4).tri([0, 0, -10], [0, 3, -13], [0, 0, -6], '#c0402c'); }
      else if (name === 'ball') s.ball(0, 0, 0, 2.6, 2.6, 2.6, '#1b1b1f', 6);
      else if (name === 'puff') s.ball(0, 0, 0, 8, 6, 8, '#ffffff', 6, 2);
      else if (name === 'stone') s.ball(0, 0, 0, 8, 7, 8, '#8e897f', 5);
      else if (name === 'flag') s.cyl(0, 0, 0, 1.6, 1.2, 74, '#4c3318', 6).ball(0, 76, 0, 2.6, 3.4, 2.6, '#f2c84a', 6).flag(1, 44, 0, 46, 27, 1);
      else if (name === 'sq') s.quad([0, 0, T], [T, 0, T], [T, 0, 0], [0, 0, 0], '#ffffff', 2);
      else if (name === 'dot') s.ball(0, 0, 0, 2, 2, 2, '#ffd24a', 5, 2);
      else if (name === 'foam') s.ball(0, 0, 0, 2.4, 0.8, 2.4, '#e4f8ff', 5, 2);
      /* a clay oil lamp: saucer, lip, oil and wick */
      else if (name === 'diya') s.cyl(0, 0, 0, 1.8, 3.8, 2.6, '#a9552e', 9).cyl(0, 2.6, 0, 4.2, 4.2, 0.6, '#c9703c', 9).cyl(0, 3.1, 0, 3.4, 3.4, 0.2, '#e8b83a', 9).rod([1.4, 3, 0], [2, 4.4, 0], 0.4, 0.3, '#2a1a0c', 4);
      /* the flame: a bright heart, and a skin of orange light round it */
      else if (name === 'heart') s.rod([0, 0.4, 0], [0, 2.4, 0], 0.5, 1.3, '#ffe9a0', 6, 2).rod([0, 2.4, 0], [0, 6.2, 0], 1.3, 0.05, '#fff6cc', 6, 2);
      else if (name === 'flame') s.rod([0, -0.2, 0], [0, 2.8, 0], 0.9, 2.5, '#ff6a10', 8, 2).rod([0, 2.8, 0], [0, 10.5, 0], 2.5, 0.05, '#ff8c1c', 8, 2);
      /* a soft round glow: warm at the middle, nothing at the rim */
      else if (name === 'halo') {
        const rgb = (r, g, b) => [r, g, b], mid = rgb(0.6, 0.34, 0.11), half = rgb(0.25, 0.12, 0.03), dark = rgb(0, 0, 0), n = [0, 0, 1];
        const at = (r, i) => [Math.cos(i / 20 * 6.2832) * r, Math.sin(i / 20 * 6.2832) * r, 0];
        for (let i = 0; i < 20; i++) {
          s.vert([0, 0, 0], n, mid, 2); s.vert(at(4, i), n, half, 2); s.vert(at(4, i + 1), n, half, 2);
          s.vert(at(4, i), n, half, 2); s.vert(at(10, i), n, dark, 2); s.vert(at(10, i + 1), n, dark, 2);
          s.vert(at(4, i), n, half, 2); s.vert(at(10, i + 1), n, dark, 2); s.vert(at(4, i + 1), n, half, 2);
        }
      }
      /* a tall brass lamp of five wicks, and the stone ledge that carries the small ones */
      else if (name === 'standlamp') {
        s.cyl(0, 0, 0, 6, 4.5, 2, '#8a6420', 10).cyl(0, 2, 0, 2, 1.3, 20, '#d8a62e', 8).ball(0, 12, 0, 2.8, 2, 2.8, '#f2c84a', 8).cyl(0, 22, 0, 2, 7, 3, '#c8902c', 10).cyl(0, 25, 0, 7.4, 7.4, 0.8, '#f2c84a', 10).rod([0, 25, 0], [0, 33, 0], 0.9, 0.3, '#d8a62e', 5).ball(0, 34, 0, 1.6, 2.2, 1.6, '#f2c84a', 6);
      }
      else if (name === 'ledge') s.box(0, 0, 0, 10, 4, 7, '#d8d0bc').box(0, 4, 0, 11, 1, 8, '#efe8d6');
      else if (name === 'ember') s.ball(0, 0, 0, 0.8, 1.1, 0.8, '#ffc040', 4, 2);
    });
  },

  /* pictures of the models for the buttons */
  thumb(cv, type) {
    const s = BUILDINGS[type].size, mesh = this.bmesh(type, type === 'garden' ? 'areca' : type === 'house' ? 'a' : type === 'tower' ? '1' : '');
    const pic = GL3.picture(mesh, cv.width, cv.height, Models.TALL[type], s * T * 0.56);
    cv.getContext('2d').drawImage(pic, 0, 0, cv.width, cv.height);
  },
  unitThumb(cv, k) {
    if (this.card(cv, 'u_' + k)) return;
    const big = k === 'elephant', mount = UNITS[k] && (UNITS[k].mount || k === 'king');
    const pic = GL3.picture(this.umesh(k, 0), cv.width, cv.height, big ? 72 : k === 'king' ? 94 : mount ? 64 : 42, big ? 46 : k === 'king' ? 44 : mount ? 28 : k === 'cannon' || k === 'gingal' || k === 'mortar' || k === 'relic' ? 30 : 15);
    cv.getContext('2d').drawImage(pic, 0, 0, cv.width, cv.height);
  },

  /* ---------------- the frame ---------------- */
  planes() {
    const m = this.vp, row = (i) => [m[i], m[i + 4], m[i + 8], m[i + 12]], r = row(3), out = [];
    for (const [i, k] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1]]) { const q = row(i), p = [r[0] + q[0] * k, r[1] + q[1] * k, r[2] + q[2] * k, r[3] + q[3] * k], l = Math.hypot(p[0], p[1], p[2]) || 1; out.push(p.map((v) => v / l)); }
    return out;
  },
  seeing(planes, x, y, z, r) { for (const p of planes) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false; return true; },

  put(mesh, x, y, z, ry, s, tint, noShadow, look) { GL3.add(mesh, M4.trs(x, y, z, ry || 0, 0, 0, s === undefined ? 1 : s), tint, noShadow, false, look); },

  /* a flame that stands on a wick at x, y, z: it leans and stretches, and throws a glow round itself */
  flame(x, y, z, size, seed, now, power) {
    const a = Math.sin(now / 83 + seed * 2.1), b = Math.sin(now / 47 + seed * 5.3), tall = size * (1 + 0.16 * a + 0.1 * b), wide = size * (1 - 0.07 * a), lean = 0.09 * Math.sin(now / 131 + seed);
    GL3.add(this.bit('heart'), M4.trs(x, y, z, 0, 0, lean, wide, tall, wide), undefined, true);
    GL3.glow(this.bit('flame'), M4.trs(x, y, z, 0, 0, lean, wide, tall, wide), [1, 0.85, 0.8, 0.85]);
    /* the halo turns its face to the eye */
    const hy = y + 3.5 * size, dx = this.eye[0] - x, dy = this.eye[1] - hy, dz = this.eye[2] - z, d = Math.hypot(dx, dy, dz) || 1;
    GL3.glow(this.bit('halo'), M4.trs(x, hy, z, Math.atan2(dx, dz), -Math.asin(dy / d), 0, size * (1.25 + 0.08 * b)), [1, 1, 1, Math.min(1, power)]);
  },
  /* one clay lamp on the ground or a ledge, with its light falling round it */
  diya(x, y, z, size, seed, now, power) {
    this.put(this.bit('diya'), x, y, z, seed, size, undefined, true);
    if (power <= 0) return;
    this.flame(x + Math.cos(seed) * 2 * size, y + 4.2 * size, z - Math.sin(seed) * 2 * size, size * 0.95, seed, now, power);
    GL3.glow(this.bit('halo'), M4.trs(x, y + 0.7, z, 0, -Math.PI / 2, 0, size * 2), [0.8, 0.7, 0.6, Math.min(1, power) * 0.55]);
  },

  /* how far the evening has been drawn in for the lamp offering */
  rite(S) { return S.lamps > S.t ? Math.max(0, Math.min(1, (40 - (S.lamps - S.t)) / 1.5, (S.lamps - S.t) / 3)) : 0; },

  /* the offering of lamps round a temple: a ledge of clay lamps lit one after another, tall brass lamps at the corners */
  offering(S, b, X, Z, now) {
    const side = BUILDINGS[b.type].size * T, half = side / 2 + 9, age = 40 - (S.lamps - S.t), fade = Math.min(1, (S.lamps - S.t) / 3), per = Math.max(5, Math.round(half * 2 / 14));
    let n = 0;
    for (let e = 0; e < 4; e++) for (let i = 0; i < per; i++, n++) {
      const t = -half + (i + 0.5) * (half * 2 / per), x = X + (e === 0 ? t : e === 1 ? half : e === 2 ? -t : -half), z = Z + (e === 0 ? half : e === 1 ? -t : e === 2 ? -half : t);
      this.put(this.bit('ledge'), x, 0, z, e % 2 ? Math.PI / 2 : 0, 1, undefined, true);
      this.diya(x, 5, z, 1, n * 1.7 + b.id, now, age > n * 0.07 ? fade : 0);
    }
    for (const [k, dx, dz] of [[0, -1, 1], [1, 1, 1], [2, 1, -1], [3, -1, -1]]) {
      const x = X + dx * (half + 7), z = Z + dz * (half + 7);
      this.put(this.bit('standlamp'), x, 0, z, 0, 1);
      if (age > 1.2 + k * 0.25) {
        for (let w = 0; w < 5; w++) { const a = w / 5 * 6.2832; this.flame(x + Math.cos(a) * 6.4, 26, z + Math.sin(a) * 6.4, 0.75, w * 2.3 + k, now, fade * 0.55); }
        this.flame(x, 35.5, z, 1.25, k * 3.1, now, fade);
        GL3.glow(this.bit('halo'), M4.trs(x, 0.9, z, 0, -Math.PI / 2, 0, 4), [1, 0.85, 0.7, fade * 0.8]);
      }
    }
    /* sparks and warmth rising */
    if (age > 1.5) for (let i = 0; i < 18; i++) {
      const q = (now / 2600 + i * 0.173) % 1, a = i * 2.4 + Math.sin(now / 900 + i) * 0.3, r = half * (0.35 + (i % 5) * 0.14);
      GL3.glow(this.bit('ember'), M4.trs(X + Math.cos(a) * r, 8 + q * 80, Z + Math.sin(a) * r, 0, 0, 0, 1), [1, 1, 1, (1 - q) * fade]);
    }
  },

  env(S) {
    const [r, g, b, lamps] = Scenery.hour(S), k = [r / 255, g / 255, b / 255], rain = Weather.rain, night = lamps, flash = Weather.flash;
    const p = Scenery.daynight ? (S.t / Scenery.DAY + 0.12) % 1 : 0.3, mixc = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t);
    /* the sun comes up to the right of the view, climbs, and goes down on the near side, so the shade it
       throws falls where it can be seen: long at dawn and dusk, short at noon. At night the moon takes over. */
    const q = Math.min(1, p / 0.72), way = Math.PI / 4 + (118 - 62 * q) * Math.PI / 180, high = (27 + 33 * Math.sin(q * Math.PI)) * Math.PI / 180;
    const sun = mixc([Math.sin(way) * Math.cos(high), Math.sin(high), Math.cos(way) * Math.cos(high)], [0.5, 0.74, 0.45], night); /* the moon stands on the viewer's side, so faces can be made out */
    const land = Landscape.of(S), day = 1 - night;
    const sunCol = [0.82, 0.74, 0.57].map((v, i) => v * k[i] * k[i] * (1 - night * 0.3) * (1 - 0.55 * rain) * (1 + (land.sun[i] - 1) * day));
    const amb = [0.44, 0.48, 0.57].map((v, i) => v * k[i] * (1 - night * 0.08) * (1 + 0.14 * rain + 0.3 * rain * night) * (1 + (land.amb[i] - 1) * day));
    let fog = mixc(land.fog, [0.45, 0.53, 0.60], rain);
    /* mist lies in the valley in the early morning */
    const mist = Scenery.daynight ? Math.max(0, 1 - Math.abs(p - 0.05) / 0.09) * (1 - night) : 0;
    fog = mixc(fog, [0.90, 0.86, 0.80], mist * 0.6);
    fog = mixc(fog, [0.12, 0.16, 0.28], night);
    fog = fog.map((v, i) => v * (0.5 + 0.5 * k[i]));
    const lamp = new Float32Array(32), rite = this.rite(S) * (1 - night);
    if (rite > 0) { [0.5, 0.46, 0.42].forEach((v, i) => { sunCol[i] *= 1 - v * rite; }); [0.3, 0.3, 0.2].forEach((v, i) => { amb[i] *= 1 - v * rite; }); fog = mixc(fog, [0.3, 0.22, 0.3], rite * 0.6); }
    if (lamps > 0.05) {
      const list = [], c = this.cam;
      for (const q of S.blds) { const L = Scenery.LAMPS[q.type]; if (!L) continue; const s = BUILDINGS[q.type].size; list.push([(q.x + s / 2), q.type === 'palace' ? 50 : 24, (q.y + s / 2 + 0.3), L[0] * 1.7]); }
      if (Scenery.allNight(S) > 0) { const [x, y] = Scenery.stage(S); list.push([x, 50, y + 0.8, 250, -300]); }
      const age = Scenery.parading(S);
      if (age >= 0) { let back = 0; const P = S.C.map.palace; for (const kind of Scenery.PARADE) { back += kind === 'elephant' || kind === 'tusker' ? 1.5 : 0.8; const s = 9 + age * 0.75 - back; if (s >= 0 && (kind === 'tusker' || (kind === 'torch' && back < 8))) { const [x, y] = Scenery.spot(P, s); list.push([x, 36, y, kind === 'tusker' ? 190 : 120, -100]); } } }
      list.sort((a, d) => (Math.hypot(a[0] - c.x, a[2] - c.y) + (a[4] || 0)) - (Math.hypot(d[0] - c.x, d[2] - c.y) + (d[4] || 0)));
      list.slice(0, 8).forEach((q, i) => lamp.set([q[0] * T, q[1], q[2] * T, q[3] * lamps], i * 4));
    }
    /* a musket or a gun going off lights the men round it */
    let free = 7;
    for (const u of S.units) {
      if (free < 6) break;
      const since = u.swing === undefined ? 1 : S.t - u.swing;
      if (since < 0 || since > 0.09 || !UNITS[u.k].powder) continue;
      lamp.set([u.x * T, 30, u.y * T, u.k === 'cannon' || u.k === 'gingal' || u.k === 'mortar' ? 240 : 130], free * 4); free--;
    }
    if (this.rite(S) > 0) S.blds.filter((q) => q.type === 'vihara' || q.type === 'devale').slice(0, 3).forEach((q, i) => { const s = BUILDINGS[q.type].size; lamp.set([(q.x + s / 2) * T, 22, (q.y + s / 2) * T, (s * T / 2 + 62) * this.rite(S) * (1 + 0.03 * Math.sin(S.t * 9))], i * 4); });
    if (S.omen && S.omen.k === 'drought') { [1.14, 1.02, 0.8].forEach((v, i) => { sunCol[i] *= v; }); fog = mixc(fog, [0.86, 0.74, 0.52], 0.5 * (1 - night)); }
    if (flash) { [0.7, 0.76, 0.95].forEach((v, i) => { amb[i] += v * flash; }); fog = mixc(fog, [0.86, 0.89, 0.98], flash * 0.8); }
    const water = Shape.rgb(land.water), sand = Shape.rgb(land.sand);
    const soil = Shape.rgb(land.soil);
    /* clear water is blue with the sky in it; a little of each country's own colour stays */
    const clear = (col, blue) => col.map((v, i) => v * 0.25 + blue[i] * 0.75);
    /* trodden roads and yards are pale tan, with a little of each country's earth in them */
    const out = { road: [0, 1, 2].map((i) => (soil[i] * 0.2 + sand[i] * 0.8) * 0.3 + [0.63, 0.53, 0.38][i] * 0.7), soil, forest: Shape.rgb(land.forest), dry: Sim.riverDry(S) ? 1 : 0, deep: clear([water[0] * 0.5, water[1] * 0.82, water[2] * 0.9], [0.08, 0.25, 0.47]), shallow: clear([0, 1, 2].map((i) => water[i] * [0.9, 1.05, 1.02][i] + sand[i] * 0.24), [0.22, 0.45, 0.6]), rain: Weather.rain, sun, sunCol, amb, fog, sky: land.sky, haze: [1e7, 2e7] /* the air is laid on afterwards, by Post */, lamps: lamp, cloud: 0.22 * (1 - rain),
      wet: Weather.wet * (1 - 0.6 * night), right: this.view.right, up: this.view.up, focus: this.at, span: Math.max(520, this.dist * 0.66), night };
    out.look = this.look(S, land, fog, night, rain, mist);
    if (this.iso()) {
      /* the sun stands where it stood when the pictures were drawn; only its colour changes through the day */
      out.sun = this.SUN;
      const noon = [0.82, 0.74, 0.57].map((v, i) => v * 0.62 + [0.44, 0.48, 0.57][i]);
      out.boards = { vp: this.vp, right: this.view.right, toward: [Math.SQRT1_2, 0, Math.SQRT1_2], fwd: this.view.fwd, light: out.sunCol.map((v, i) => (v * 0.62 + out.amb[i]) / noon[i]), fog: Shape.rgb(fog), eye: this.eye, haze: out.haze, lamps: lamp, wet: out.wet, time: 0 };
    }
    return out;
  },
  SUN: [-0.24, 0.95, 0.778],

  /* how the finished picture is to be toned: the colour of the air and the sky, how thick the air lies over the
     far country, the warmth of the sun's side, and where the view lies over the land */
  look(S, land, fog, night, rain, mist) {
    const day = 1 - night, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
    const air = mix(Shape.rgb(fog), [0.75, 0.82, 0.78], 0.6 * day * (1 - rain) * (S.omen && S.omen.k === 'drought' ? 0.2 : 1));
    const sky = air.map((v, i) => Math.min(1, v * (0.45 + 0.55 * land.sky[i])));
    const low = Scenery.daynight ? 1 - Math.min(1, Math.abs((S.t / Scenery.DAY + 0.12) % 1 - 0.36) / 0.36) : 1;
    const sun = [0.11, 0.08, 0.028].map((v, i) => v * day * (1 - rain) * (1.35 - 0.45 * low) * (i ? 1 : land.sun[0]));
    const c = this.cam, hx = this.half[0] * 2, hy = this.half[1] * 2;
    return { air, sky, sun, night, rain, haze: Math.min(0.92, 0.66 / land.haze + 0.3 * rain + 0.3 * mist),
      off: [(c.x - c.y) * T * Math.SQRT1_2 / 900, -(c.x + c.y) * T * Math.SQRT1_2 * 0.5 / 900], span: [hx / 900, hy / 900] };
  },

  draw(S, view, now) {
    if (!GL3.ok) return;
    /* bushes and grass tufts are cleared from the bed of a new tank, or they would stand up out of its water */
    const tanks = S.blds.reduce((k, b) => (b.type === 'tank' ? k + b.id + ',' : k), '');
    if (S.C.terrainDirty || this.world !== S.C.map || this.tanks !== tanks || this.lake !== S.projects.lake >= 1 || this.parched !== Sim.riverDry(S)) { this.tanks = tanks; this.buildWorld(S); }
    this.yards(S);
    /* what is built clears the ferns and grass under it, and pulling it down lets them back */
    const built = this.iso() ? S.blds.reduce((k, b) => (k * 31 + b.id * 7 + b.x * 131 + b.y) | 0, S.blds.length) : 0;
    if (this.built !== built) { this.built = built; for (const c of this.chunks) if (c.low) { Sprites.unbatch(c.low); c.low = null; } }
    if (this.seen !== S) { this.seen = S; this.born = new Map(S.blds.map((b) => [b.id, -1e9])); this.ghostWas = null; }
    this.camera();
    GL3.clear();
    this.dusk = Math.max(Scenery.hour(S)[3], this.rite(S));
    const planes = this.planes(), land = { mute: [polishConfig.world.saturation, polishConfig.world.brightness] };
    Polish.boxed(S, view);
    for (const c of this.chunks) {
      if (!this.seeing(planes, c.mid[0], c.mid[1], c.mid[2], c.r)) continue;
      const still = M4.trs(0, 0, 0, 0, 0, 0, 1);
      GL3.add(c.ground, still, S.omen && S.omen.k === 'drought' ? [1.2, 0.99, 0.66, 1] : undefined, true, false, land); GL3.add(c.stuff, still, undefined, false, true, land); GL3.add(c.water, still, undefined, true, false, land);
      GL3.addWater(c.river, S.omen && S.omen.k === 'drought' ? [1.12, 1, 0.82, 1] : undefined, land);
      GL3.woods.push(c.shade);
      /* the trees and stones are pictures: they are set on the card as soon as their pack has come */
      if (c.trees.length) { if (!c.boards) c.boards = Sprites.batch(c.trees); if (c.boards) Sprites.addBatch(c.boards, land.mute); }
      if (c.cover.length) { if (!c.low) c.low = Sprites.batch(c.cover.filter((q) => q.tile < 0 || !S.C.occ[q.tile])); if (c.low) Sprites.addBatch(c.low, land.mute); }
    }
    const bars = [], labels = [];
    this.drawBuildings(S, view, now, planes, bars, labels);
    this.drawUnits(S, view, now, planes, bars, labels);
    this.drawPeople(S, now, planes);
    this.drawWild(S, planes);
    this.drawSights(S, now, planes);
    for (const [x, y] of this.smokes || []) for (let i = 0; i < 6; i++) {
      const k = (now / 4200 + i / 6 + x * 0.13) % 1, X = (x + 0.5) * T + k * k * 44, Z = (y + 0.5) * T + Math.sin(k * 6 + y) * 7;
      GL3.spot('puff', X, 12 + k * 150, Z, 9 + k * 30, [0.3, 0.27, 0.25], 0.5 * (1 - k), false, 0.1);
      if (!i) GL3.spot('glow', (x + 0.5) * T, 7, (y + 0.5) * T, 13 + Math.sin(now / 90 + x) * 3, [1, 0.45, 0.12], 0.75, false, 0.2);
    }
    this.drawBeastMarks(S, view, labels);
    for (const c of view.calls || []) if (c.until > now) labels.push([c.x * T, 90, c.y * T, c.text, '#ffd27a', 16]);
    this.drawOmen(S, now, labels);
    this.drawEffects(S);
    this.drawGhost(S, view);
    Polish.ground3(S, view, now);
    if (Weather.rain < 0.05 && Math.max(this.dusk, Scenery.allNight(S)) > 0.5) this.fireflies(now, Math.max(this.dusk, Scenery.allNight(S)));
    const env = this.env(S);
    if (env.boards) env.boards.time = now / 1000;
    GL3.render(this.vp, this.eye, env, now / 1000);
    this.drawOver(S, view, now, bars, labels);
  },

  drawBuildings(S, view, now, planes, bars, labels) {
    for (const b of S.blds) {
      const B = BUILDINGS[b.type], s = B.size, X = (b.x + s / 2) * T, Z = (b.y + s / 2) * T;
      if (!this.seeing(planes, X, 30, Z, s * T + 60)) continue;
      let born = this.born.get(b.id);
      if (born === undefined) { born = now; this.born.set(b.id, now); }
      const k = Math.min(1, (now - born) / 420), grow = k < 1 ? 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2) : 1;
      const hurt = b.hp < b.max * 0.5 ? [0.72, 0.66, 0.62, 1] : undefined;
      const burnt = b.burnt > S.t, shut = b.shut > S.t;
      const doomed = view.demolish && view.hoverB === b.id;
      const lit = view.selB === b.id ? { rim: [1, 0.82, 0.3, polishConfig.rim.selected * 0.6] } : view.hoverB === b.id && !doomed ? { rim: [1, 0.97, 0.85, polishConfig.rim.hover * 0.55] } : undefined;
      const form = this.variant3(S, b), cast = doomed ? [1.25, 0.5, 0.42, 1] : burnt ? [0.3, 0.23, 0.2, 1] : shut ? [0.6, 0.64, 0.75, 1] : hurt;
      if (!Sprites.still(b.type + ':' + form, X, 0, Z, { tint: cast, rim: lit && lit.rim, grow: Math.max(0.05, grow) })) GL3.add(this.bmesh(b.type, form), M4.trs(X, 0, Z, 0, 0, 0, 1, Math.max(0.05, grow), 1), cast, false, true, lit);
      /* the ground darkens where a wall or a house stands on it */
      if (!B.open && !B.yard && Models.tall(b) > 10) { const big = !B.line && Models.tall(b) > 20; GL3.spot('shade', X, 1.1, Z, s * T * (big ? 0.8 : 0.66), [0, 0, 0], (big ? polishConfig.shadows.building : polishConfig.shadows.wall) * grow, true, big ? 0.5 : 0.45); }
      if (burnt || (hurt && b.hp < b.max * 0.35 && !B.line && !B.open && !B.yard && B.cat !== 'defence')) this.fire(b, X, Z, s, now);
      if (b.type === 'store') this.heaps(S, X, Z);
      if (b.type === 'canal' && b.reach > 0) this.ripples(S, b, X, Z, now);
      if (b.type === 'sekkuwa') GL3.add(this.bmesh('sekkubeam', ''), M4.trs(X, 0, Z, -(b.staff && !Sim.stalled(S, b) ? now / 1400 : 0.6), 0, 0, 1, Math.max(0.05, grow), 1));
      if (S.lamps > S.t && (b.type === 'vihara' || b.type === 'devale')) this.offering(S, b, X, Z, now);
      if (b.type === 'paddy' && !b.water && (view.build === 'canal' || view.build === 'tank' || view.selB === b.id)) labels.push([X, 26, Z, ts('noWaterTag'), '#ffb08a', 13]);
      if (burnt) for (const dx of [-18, 16]) this.smoke(X + dx, 6, Z, now, b.id + dx, 1.3, '#4a4440');
      if (view.selB === b.id || view.hoverB === b.id) this.put(this.outline(s), b.x * T, 6, b.y * T, 0, 1, doomed ? [1, 0.25, 0.2, 1] : view.selB === b.id ? undefined : [1, 1, 1, 0.5], true);
      if (b.hp < b.max - 1 || (view.selB === b.id && !B.line)) bars.push([X, Models.tall(b) + 12, Z, s * 34, b.hp / b.max, B.enemy]);
      if (B.jobs && !b.staff) labels.push([X, (Models.TALL[b.type] || 30) + 6, Z, 'zz', '#ffdf6a', 17]);
      else if (Sim.stalled(S, b)) labels.push([X, (Models.TALL[b.type] || 30) + 8, Z, ts('stalledTag'), '#ffc59a', 13]);
      if (hurt) this.smoke(X, 20, Z, now, b.id, 1.4, '#3a3430');
      if (b.type === 'palace') { this.put(this.bit('flag'), X - 66, 0, Z + 66, 0, 1); this.put(this.bit('flag'), X + 70, 0, Z + 46, 0, 0.8); }
      if (Scenery.allNight(S) > 0 || this.dusk > 0.15) this.doorLamps(b, X, Z, s, now);
      if (b.type === 'house' && b.id % 3 === 0) this.smoke(X - 4, 36, Z, now, b.id, 0.8, '#e6e2d8');
      if (b.type === 'furnace' && b.staff) this.smoke(X - 2, 34, Z - 4, now, b.id, 1.2, '#cfccc4');
      if (b.type === 'smithy' && b.staff) this.smoke(X + 10, 46, Z - 9, now, b.id, 1, '#b8b4ac');
      if (b.type === 'paddy' && b.id % 3 === 1 && b.staff) { const q = Scenery.buffaloAt(S, b), turn = q.f * Math.PI / 2; if (!Sprites.unit('buffalo', 'walk', S.t * 6, turn, q.x * T, 0, q.y * T)) this.put(GL3.mesh('buffalo', (m) => Models.buffalo(m)), q.x * T, 0, q.y * T, turn); }
    }
  },
  /* a house alight: tongues of flame about the roof, sparks going up, and its red on the ground */
  fire(b, X, Z, s, now) {
    const tall = Models.tall(b), n = 4;
    for (let i = 0; i < n; i++) {
      const h = Math.sin(b.id * 12.9 + i * 78.2) * 43758.5453, part = h - Math.floor(h), a = i * 1.9 + b.id;
      this.flame(X + Math.cos(a) * s * T * 0.3, tall * (0.3 + part * 0.35), Z + Math.sin(a) * s * T * 0.3, 2.4 + part * 2, b.id + i * 7, now, 0.85);
    }
    for (let i = 0; i < 10; i++) { const age = (now / 1500 + i * 0.173 + b.id) % 1; GL3.spot('glow', X + Math.sin(i * 4.7 + age * 4) * s * T * 0.34, tall * 0.5 + age * 70, Z + Math.cos(i * 3.1 + age * 3) * s * T * 0.34, 2.6, [1, 0.55, 0.15], 1 - age, false, 0.2); }
    GL3.spot('glow', X, 2, Z, s * T * 1.1, [0.5, 0.2, 0.05], 0.55 + 0.1 * Math.sin(now / 90 + b.id), true, 0);
  },
  /* on a dry night the fireflies are out. Each keeps to its own patch of ground as the view moves. */
  fireflies(now, night) {
    const span = 900, cx = this.at[0] - span / 2, cz = this.at[2] - span / 2, wrap = (v) => ((v % span) + span) % span;
    for (let i = 0; i < 46; i++) {
      const blink = Math.max(0, Math.sin(now / 520 + i * 4.7)) ** 3;
      if (blink < 0.02) continue;
      const u = Math.sin(i * 12.9) * 43758.5453, v = Math.sin(i * 78.2) * 24634.6345;
      const x = cx + wrap((u - Math.floor(u)) * span - cx) + Math.sin(now / 1700 + i * 3) * 24, z = cz + wrap((v - Math.floor(v)) * span - cz) + Math.cos(now / 2100 + i * 5) * 24, y = 16 + 10 * Math.sin(now / 900 + i);
      const lit = blink * Math.min(1, (night - 0.5) * 2);
      GL3.spot('glow', x, y, z, 8, [0.55, 0.85, 0.2], lit * 0.8, false, 0);
      GL3.spot('glow', x, y, z, 2.2, [1, 1, 0.6], lit, false, 0.3);
    }
  },
  smoke(x, y, z, now, id, size, col) {
    const rgb = Shape.rgb(col);
    for (let i = 0; i < 3; i++) {
      const k = (now / 2600 + i / 3 + id * 0.17) % 1;
      this.put(this.bit('puff'), x + k * 20, y + k * 44, z, 0, size * (0.35 + k * 0.9), [rgb[0], rgb[1], rgb[2], 0.42 * (1 - k)], true);
    }
  },

  /* which moment of a blow a fighter is at: [pose, how far it carries him forward, how high] */
  motion(S, u) {
    const U = UNITS[u.k], since = u.swing === undefined ? 1e9 : S.t - u.swing, fighting = since < U.cd + 0.7;
    const walk = u.moving ? Polish.walkPose('u' + u.id, u.x, u.y, S.t) : 0, kick = u.k === 'angam';
    if (!U.shot) {
      if (since < 0.15) return [3, kick ? 11 : 8, kick ? 6 : 0];
      if (since < 0.32) return [5, 5, 0];
      if (u.moving) return [walk, 0, 0];
      if (fighting) return u.cd > 0 && u.cd < 0.26 ? [4, -3, 0] : [6, 0, 0];
      return [0, 0, 0];
    }
    if (since < 0.2) return [3, U.powder ? -3 : 0, 0];
    if (u.moving) return [walk, 0, 0];
    if (!fighting) return [0, 0, 0];
    if (u.cd > 0 && u.cd < (U.powder ? 0.9 : 0.55)) return [4, 0, 0];
    return [since < (U.powder ? U.cd - 0.9 : 0.6) ? 5 : 6, 0, 0];
  },

  drawUnits(S, view, now, planes, bars, labels) {
    const t = S.C.map.t;
    for (const u of S.units) {
      const X = u.x * T, Z = u.y * T;
      if (!this.seeing(planes, X, 20, Z, 80)) continue;
      const [pose, reach, hop] = this.motion(S, u);
      const big = u.k === 'elephant', hidden = Sim.hidden(S, u), sel = view.sel.has(u.id);
      const look = Sim.shownAs(S, u), mount = UNITS[look].mount || look === 'king', gun = u.k === 'cannon' || u.k === 'gingal' || u.k === 'mortar';
      const h = u.dir !== undefined ? Polish.face('u' + u.id, u.dir, now) : Math.PI / 4;
      const sink = t[Math.floor(u.y) * N + Math.floor(u.x)] === FORD ? 1 : 0; /* up on the planks of the bridge */
      /* a blow that lands knocks a man back and flushes him */
      const I = polishConfig.impact, since = u.hitT === undefined ? 1 : (S.t - u.hitT) * 1000 / I.ms, struck = since >= 0 && since < 1, sx = Math.sin(h), sz = Math.cos(h);
      /* a slow, hard blow is seen coming: he draws back and glows */
      const wind = Polish.windup(S, u), hot = 1 + wind * polishConfig.windup.flash, go = reach - (struck && !big ? I.knock * (1 - since) * (1 - since) : 0) - wind * 5;
      const up = this.lift3(u), reachOut = up ? 0 : go;
      /* at home by his door he stands before the lion throne */
      const P = S.C.map.palace, throned = u.k === 'king' && !u.moving && !up && Math.hypot(u.x - P.x - 1.5, u.y - P.y - 3) < 2.5 && S.t - (u.hitT || -9) > 4;
      const flush = hidden ? [0.8, 1, 0.8, 0.62] : struck ? [1.5, 0.74, 0.66, 1] : wind ? [hot, 1 + wind * polishConfig.windup.flash * 0.45, 1, 1] : undefined, rim = Polish.rim(u, view);
      /* which moment of which movement. The picture carries its own lunge, so the man is shifted only a little */
      const step = u.moving ? Polish.gait('u' + u.id, u.x, u.y, S.t) : null, walking = step && S.t - step.moved <= 0.3 ? step.d % 1 : null;
      const [clip, at] = Motion.unit(S, u, UNITS[u.k], walking, !!UNITS[u.k].shot) || ['idle', S.t * 2.2 + u.id * 0.7];
      if (!Sprites.unit(throned ? 'throne' : look, clip, at, throned ? 0.5 : h, X + sx * reachOut * 0.3, sink + up, Z + sz * reachOut * 0.3, { tint: flush, rim: rim || (u.side === 0 ? [0.36, 0.66, 1, 0] : [1, 0.36, 0.28, 0]), ghost: u.k !== 'relic' && !hidden }))
        this.put(throned ? GL3.mesh('king:throne', (s) => Models.king(s, 0, true, 1.3)) : this.umesh(look, pose), X + sx * reachOut, sink + up + hop + (big && pose >= 10 ? Math.abs(Math.sin((pose - 10) / 16 * 6.2832)) * 1.6 : 0), Z + sz * reachOut, throned ? 0.5 : h, big ? 0.95 : 0.86, flush, false, { rim });
      if (wind) { GL3.spot('glow', X + sx * 22, sink + up + (big ? 44 : 20), Z + sz * 22, 6 + wind * 20, [1, 0.62, 0.2], 0.85 * wind, false, 0.1); GL3.spot('glow', X, sink + up + 2, Z, (big ? 46 : 30) * (1.25 - wind * 0.4), [0.8, 0.22, 0.08], 0.75 * wind, true, 0.55); }
      this.blow(S, u, X + sx * reachOut, sink + up, Z + sz * reachOut, sx, sz);
      /* where the blow lands: a glint and a few chips flying off */
      if (struck && I.enabled && u.k !== 'relic') {
        const q = 1 - since, hy = sink + up + (big ? 40 : mount ? 34 : 24), gx = X + sx * (big ? 24 : 7), gz = Z + sz * (big ? 24 : 7);
        GL3.spot('glow', gx, hy, gz, (big ? 13 : 8) * (0.5 + since), [1, 0.8, 0.45], 0.85 * q * q, false, 0.3);
        for (let i = 0; i < 3; i++) { const a = i * 2.1 + u.id, r = 3 + since * 13; this.put(this.bit('dot'), gx + Math.cos(a) * r, hy + Math.sin(a * 1.7) * r - since * since * 8, gz + Math.sin(a) * r, 0, 0.55 * q, [1.5, 1.2, 0.7, 1], true); }
      }
      if (u.k !== 'relic') {
        /* a soft shade round him, and a darker heart where his feet are */
        const wide = big ? 34 : gun || mount ? 22 : 13;
        GL3.spot('shade', X, sink + up + 1.3, Z, wide, [0, 0, 0], 0.42, true, 0.2);
        GL3.spot('shade', X, sink + up + 1.35, Z, wide * 0.55, [0, 0, 0], polishConfig.shadows.unit, true, 0.35);
      }
      /* dust from marching feet on a dry day */
      if (u.moving && !up && !sink && Weather.wet < 0.3) for (let i = 0; i < 2; i++) { const age = (now / 520 + u.id * 0.37 + i * 0.5) % 1, back = 7 + age * 15; GL3.spot('puff', X - sx * back, 4 + age * 9, Z - sz * back, 4 + age * (big ? 14 : 7), [0.74, 0.63, 0.45], 0.3 * (1 - age), false, 0.1); }
      if (u.k !== 'relic') {
        const over = view.hoverU === u.id || Polish.under.has(u.id), size = (big ? 2.2 : gun ? 1.6 : mount ? 1.45 : 0.95) * Polish.grow(u.id, sel, now) * (sel ? 1 + 0.05 * Math.sin(now / 230) : 1);
        const solid = sel || over || u.side === 1 ? 1 : polishConfig.rings.idle;
        this.put(this.marker(sel ? 'sel' : u.side === 1 ? 'foe' : over ? 'hover' : 'own'), X, sink + up, Z, this.cam.yaw, size, solid < 1 ? [1, 1, 1, solid] : undefined, true);
      }
      else { this.put(this.marker('sel'), X, sink, Z, 0, 1.8, undefined, true); }
      const top = (big ? 88 : look === 'king' ? 100 : mount ? 72 : 50) + up;
      bars.push([X, top, Z, big ? 44 : 24, u.hp / u.max, u.side === 1]);
      if (view.say && view.say.id === u.id && view.say.until > now) labels.push([X, top + 20, Z, view.say.text, '#fff6d0', 13]);
      if (hidden) labels.push([X, top - 6, Z, '●', '#8cd05a', 9]);
      if (u.k === 'king') labels.push([X, top + 10, Z, sel || view.hoverU === u.id ? I18n.t(WHO.king.n) : I18n.t(UNITS.king.n), '#ffe08a', 14]);
      else if (u.who) {
        if (sel || view.hoverU === u.id) labels.push([X, top + 10, Z, I18n.t(WHO[u.who].n), '#ffe9b0', 13]);
        else labels.push([X, top + 8, Z, '❖', '#ffd95a', 14]);
      }
    }
  },

  /* sparks where steel meets, smoke and flame at a muzzle */
  blow(S, u, X, y, Z, sx, sz) {
    if (u.swing === undefined || u.k === 'relic' || u.k === 'porter') return;
    const U = UNITS[u.k], since = S.t - u.swing;
    if (since < 0 || since > 0.9) return;
    if (!U.shot) {
      if (since < 0.11) for (let i = 0; i < 4; i++) { const a = i * 1.7 + u.id + since * 20, r = 2 + since * 70; this.put(this.bit('dot'), X + sx * 19 + Math.cos(a) * r, y + 24 + Math.sin(a) * r, Z + sz * 19, 0, 0.85 - since * 5, [2, 1.7, 0.75, 1], true); }
    } else if (U.powder) {
      const big = u.k === 'cannon' || u.k === 'gingal' || u.k === 'mortar', far = u.k === 'mortar' ? 10 : big ? 26 : 27, mx = X + sx * far, mz = Z + sz * far, my = y + (u.k === 'mortar' ? 22 : big ? 15 : 24);
      if (since < 0.08 && !this.iso()) this.put(this.bit('dot'), mx, my, mz, 0, big ? 5 : 2.8, [2.2, 1.6, 0.5, 1], true);
      if (since < 0.11) GL3.spot('glow', mx, my, mz, big ? 42 : 22, [1, 0.68, 0.26], 0.95 * (1 - since / 0.11), false, 0.05);
      for (let i = 0; i < 3; i++) { const q = since / 0.9, f = 4 + i * 7 * q; this.put(this.bit('puff'), mx + sx * f, my + q * (10 + i * 5), mz + sz * f, 0, (big ? 0.85 : 0.45) * (0.5 + q), [0.86, 0.86, 0.83, 0.62 * (1 - q)], true); }
    }
  },

  /* the wild herds, and the hunters who are out after meat */
  /* where a beast is on the screen, and how big it looks there */
  animalScreen(a) {
    const h = a.low ? 9 : a.big ? 34 : 14, p = this.toScreen(a.x, a.y, h), q = this.toScreen(a.x, a.y, h * 2);
    return { x: p.x, y: p.y, r: Math.max(15, Math.abs(p.y - q.y) * 1.25) };
  },
  /* the ring and the name of the one clicked, or under the pointer */
  drawBeastMarks(S, view, labels) {
    if (!view.selA && !view.hoverA) return;
    for (const a of Scenery.animals(S, performance.now())) {
      if (a.id !== view.selA && a.id !== view.hoverA) continue;
      this.put(this.marker(a.id === view.selA ? 'sel' : 'own'), a.x * T, 0, a.y * T, this.cam.yaw, a.big ? 2.2 : 1.15, undefined, true);
      labels.push([a.x * T, a.low ? 40 : a.big ? 84 : 46, a.y * T, ts('an_' + a.kind), '#ffe9b0', 13]);
    }
  },

  /* when it grows dark a lamp or two is set out before the door */
  doorLamps(b, X, Z, s, now) {
    const at = { palace: [-0.36, -0.2, 0.2, 0.36], vihara: [-0.3, 0.3], devale: [-0.3, 0.3], house: [0.22], ambalama: [0.25], barracks: [-0.3] }[b.type];
    if (!at) return;
    const power = Math.min(1, Math.max(this.dusk, Scenery.allNight(this.seen)) * 1.4);
    at.forEach((k, i) => this.diya(X + k * s * T, 0, Z + s * T / 2 - 2, 0.9, b.id * 1.3 + i * 2, now, power));
  },

  drawWild(S, planes) {
    const show = (x, y) => this.seeing(planes, x * T, 16, y * T, 60);
    /* gait: how a beast on the move goes, at a walk in the herd and at a run when hunted */
    const beast = (kind, x, y, dir, pose, down, gait) => {
      const item = kind === 'elephant' ? 'wild' : kind, lot = x * 7 + y * 3;
      const clip = down ? 'die' : pose >= 2 ? gait || 'walk' : pose === 1 ? 'graze' : 'idle', at = down ? down * 6 : pose >= 2 ? S.t * (gait === 'run' ? 14 : 8) + lot : S.t * 1.6 + lot;
      if (Sprites.unit(item, clip, at, dir, x * T, 0, y * T)) { GL3.spot('shade', x * T, 1.2, y * T, kind === 'buffalo' || kind === 'elephant' ? 26 : 13, [0, 0, 0], 0.34, true, 0.2); return; }
      const mesh = GL3.mesh('beast:' + kind + pose, (m) => Models.beast(m, kind, pose));
      if (down) GL3.add(mesh, M4.trs(x * T, 5 * down, y * T, dir, 0, down * 1.5, 0.9)); else this.put(mesh, x * T, pose > 1 ? 0.8 : 0, y * T, dir, 0.9);
      GL3.spot('shade', x * T, 1.2, y * T, kind === 'buffalo' || kind === 'elephant' ? 26 : 13, [0, 0, 0], 0.34, true, 0.2);
    };
    for (const [kind, x, y, dir, pose] of Scenery.beasts(S)) if (show(x, y)) beast(kind, x, y, dir, pose);
    for (const b of S.blds) {
      if (b.type !== 'hunter' || !b.staff || !b.prey || Sim.stalled(S, b)) continue;
      const H = Scenery.hunt(S, b);
      if (H.carry) { const c = H.carry; if (show(c.x, c.y)) { const w = Polish.walkPose('h' + b.id, c.x, c.y, S.t) || c.pose; if (!Sprites.unit('home_' + c.kind, 'walk', Polish.gait('h' + b.id, c.x, c.y, S.t).d * 8, c.dir, c.x * T, 0, c.y * T)) this.put(GL3.mesh('home:' + c.kind + w, (m) => Models.homeward(m, c.kind, w)), c.x * T, 0.6, c.y * T, c.dir, 0.82); } continue; }
      H.men.forEach(([look, x, y, dir, pose], i) => {
        if (!show(x, y)) return;
        const going = pose === 1 || pose === 2, key = 'h' + b.id + '.' + i;
        const clip = going ? 'walk' : pose >= 3 ? 'attack' : 'idle', at = going ? Polish.gait(key, x, y, S.t).d * 8 : pose === 3 ? 4 : pose >= 3 ? 2 : S.t * 2 + i;
        if (!Sprites.unit(look, clip, at, dir, x * T, 0, y * T)) this.put(this.vmesh(look, (going && Polish.walkPose(key, x, y, S.t)) || pose), x * T, 0, y * T, dir);
      });
      const q = H.beast;
      if (show(q.x, q.y)) beast(q.kind, q.x, q.y, q.dir, q.pose, q.down, 'run');
      const a = H.arrow;
      if (a) this.put(this.bit('arrow'), (a.from[0] + (a.to[0] - a.from[0]) * a.k) * T, 22 - a.k * 6 + Math.sin(a.k * Math.PI) * 6, (a.from[1] + (a.to[1] - a.from[1]) * a.k) * T, a.dir);
    }
  },

  /* the creatures of the place, the butterflies of a dry day, mist on the hills and spray at the fall */
  inOpen(S, q) {
    return !S.blds.some((b) => { const s = BUILDINGS[b.type].size; return q.x > b.x - 0.3 && q.x < b.x + s + 0.3 && q.y > b.y - 0.3 && q.y < b.y + s + 0.3; });
  },
  drawSights(S, now, planes) {
    for (const [i, q] of (this.sights || []).entries()) {
      if (!this.seeing(planes, q.x * T, 16, q.y * T, 60) || !this.inOpen(S, q)) continue;
      const beat = now / 1000 + i * 2.7, pose = q.kind === 'peacock' ? (beat % 17 < 8 ? 1 : 0) : q.kind === 'egret' ? (beat % 6 < 1.4 ? 1 : 0) : (beat % 5 < 1.6 ? 1 : 0);
      const turn = q.dir + (q.kind === 'peacock' ? Math.sin(beat * 0.21) * 0.6 : 0), clip = pose && q.kind === 'peacock' ? 'fan' : pose && q.kind === 'egret' ? 'peck' : 'idle';
      if (!Sprites.unit(q.kind, clip, beat * (clip === 'peck' ? 5 : 3), turn, q.x * T, q.lift, q.y * T)) this.put(GL3.mesh('sight:' + q.kind + pose, (m) => Landscape.creature(m, q.kind, pose)), q.x * T, q.lift, q.y * T, turn, q.kind === 'monkey' ? 1.05 : 1);
      GL3.spot('shade', q.x * T, q.lift + 1.2, q.y * T, 9, [0, 0, 0], 0.34, true, 0.2);
    }
    const day = Scenery.hour(S)[3] < 0.3 && Weather.rain < 0.05;
    if (day) {
      const wing = GL3.mesh('fx:wing', (m) => m.tri([0, 0, 0], [3.4, 0, 2.4], [2.8, 0, -2], '#f2c230', 2).tri([0, 0, 0], [2.8, 0, -2], [3.4, 0, 2.4], '#f2c230', 2));
      let shown = 0;
      for (let i = 0; i < this.meadows.length && shown < 9; i++) {
        const [mx, mz] = this.meadows[(i * 37) % this.meadows.length];
        if (!this.seeing(planes, mx, 16, mz, 60)) continue;
        shown++;
        const t = now / 1000 + i * 1.9, x = mx + Math.sin(t * 0.9) * 26 + Math.sin(t * 2.3) * 6, z = mz + Math.cos(t * 0.7) * 26 + Math.cos(t * 2.9) * 6, y = 12 + Math.sin(t * 3.1) * 6, dir = Math.atan2(Math.cos(t * 0.9), -Math.sin(t * 0.7)), flap = Math.sin(now / 55 + i) * 1.1;
        const tint = i % 3 === 0 ? [0.5, 0.75, 1.9, 1] : i % 3 === 1 ? [1.1, 1.1, 1.1, 1] : [1.1, 0.7, 0.4, 1];
        GL3.add(wing, M4.trs(x, y, z, dir, 0, flap, 1), tint, true); GL3.add(wing, M4.trs(x, y, z, dir + Math.PI, 0, flap, 1), tint, true);
      }
    }
    const F = this.fall;
    if (F && this.seeing(planes, F.foot[0], 20, F.foot[2], 120)) for (let k = 0; k < 8; k++) {
      const age = (now / 900 + k * 0.137) % 1, off = Math.sin(k * 7.3) * 12;
      GL3.spot('puff', F.foot[0] + F.side[0] * off, 4 + age * 26, F.foot[2] + F.side[1] * off, 8 + age * 16, [0.93, 0.97, 1], 0.45 * (1 - age), false, 0.1);
    }
    if (this.summit && this.dusk > 0.4) GL3.spot('glow', this.summit[0], this.summit[1], this.summit[2], 34, [1, 0.7, 0.3], 0.75 * this.dusk, false, 0.05);
  },

  drawPeople(S, now, planes) {
    const show = (x, y) => this.seeing(planes, x * T, 20, y * T, 70);
    for (const p of Scenery.people(S)) {
      if (!show(p.x, p.y)) continue;
      const lift = p.kind === 'dancer' ? Math.abs(Math.sin(S.t * 6 + p.i)) * 3 : 0;
      const key = p.kind + p.i, going = p.stand || p.kind === 'dancer' ? 0 : Polish.walkPose(key, p.x, p.y, S.t);
      const facing = going ? Polish.face(key, p.dir, now) : p.dir;
      let drawn = false;
      if (p.kind === 'elephant' || p.kind === 'tusker') {
        const big = p.kind === 'tusker', s = big ? 1.12 : 0.92, X = p.x * T, Z = p.y * T;
        const stride = going ? 0.3 * Math.cos((going - 10) / 16 * 6.2832) : p.step ? 0.28 : -0.28;
        if (!Sprites.unit(big ? 'tusker' : 'perahera', going ? 'walk' : 'idle', going ? Polish.gait(key, p.x, p.y, S.t).d * 8 : S.t * 2 + p.i, facing, X, 0, Z, { size: big ? 1 : 0.86 }))
        GL3.add(GL3.mesh('parade:' + p.kind + (going || p.step), (m) => {
          Models.elephant(m, stride, big ? '#a8202a' : '#6a2a78');
          for (let j = -3; j <= 3; j++) for (const k of [-16.6, 16.6]) m.ball(k, 30 + Math.abs(j), -5 + j * 3.6, 1.2, 1.2, 1.2, j % 2 ? '#ffe27a' : '#ff7a4a', 4, 2);
          if (big) { m.cyl(0, 51, -5, 7, 6, 5, '#e6b43e', 8).ball(0, 61, -5, 6, 8, 6, '#ffd860', 10, 2).cyl(0, 68, -5, 1.8, 0.3, 8, '#f2c84a', 6); for (const x of [-12, 12]) for (const z of [-15, 5]) m.cyl(x, 51, z, 0.8, 0.8, 30, '#d8a62e', 4); m.cyl(0, 81, -5, 18, 2, 9, '#f8f4e6', 10).cyl(0, 80, -5, 18.4, 18.4, 1.4, '#e6b43e', 10); }
          else { m.push(0, 44, -4); Models.person(m, Models.LOOKS.drum, 0, 0.66); m.pop(); }
        }), M4.trs(X, 0, Z, facing, 0, 0, s));
      } else {
        const look = p.job ? Models.dress(p.kind, p.job) : p.kind;
        /* a dancer dances as he goes; a worker standing at his door is at his work */
        const clip = p.kind === 'dancer' || (p.kind === 'drum' && !going) || (p.stand && p.job) ? 'work' : going ? (p.kind === 'woman' && p.goods && !p.job ? 'carry' : 'walk') : 'idle';
        const at = clip === 'work' ? S.t * 7 + p.i * 3 : going ? Polish.gait(key, p.x, p.y, S.t).d * 8 : S.t * 2.2 + p.i;
        if (!Sprites.unit(look, clip, at, facing, p.x * T, clip === 'work' ? 0 : lift, p.y * T, { size: 0.95 })) this.put(this.vmesh(look, p.stand ? 0 : going || (p.step ? 1 : 2)), p.x * T, lift, p.y * T, facing);
        else drawn = true;
      }
      GL3.spot('shade', p.x * T, 1.2, p.y * T, p.kind === 'elephant' || p.kind === 'tusker' ? 34 : 10, [0, 0, 0], 0.4, true, 0.2);
      /* the old little figure had a ball for his load: the picture carries the thing itself */
      if (p.goods && !drawn) GL3.add(GL3.mesh('goods' + p.goods, (m) => m.ball(0, 0, 0, 5, 3.6, 5, p.goods, 7, 4)), M4.trs(p.x * T, 30, p.y * T, p.dir, 0, 0, 1));
    }
    if (!Scenery.pool) return;
    /* elephants at their bath in the Mahaweli */
    const [x, y] = Scenery.pool;
    [[0.6, 0.5, 0.9, 0.85], [1.3, 1.9, -2.4, 0.62]].forEach(([dx, dy, turn, s], i) => {
      if (!show(x + dx, y + dy)) return;
      const spray = Math.sin(S.t * 0.7 + i * 3) > 0.55, X = (x + dx) * T, Z = (y + dy) * T;
      const deep = -24 * s + Math.sin(now / 700 + i * 2) * 1.2;
      if (!Sprites.unit('wild', 'idle', S.t * 1.5 + i * 2, turn, X, deep, Z, { size: s })) this.put(GL3.mesh('bather', (m) => Models.elephant(m, 0, null)), X, deep, Z, turn, s);
      if (spray) for (let j = 0; j < 8; j++) { const q = (now / 500 + j / 8) % 1, f = 38 - q * 26; this.put(this.bit('puff'), X + Math.sin(turn) * f * s, (20 + Math.sin(q * Math.PI) * 26) * s, Z + Math.cos(turn) * f * s, 0, 0.22, [0.85, 0.95, 1, 1 - q], true); }
    });
  },

  /* the trouble of the moment, and whoever has come to deal with it */
  drawOmen(S, now, labels) {
    const O = S.omen;
    if (!O) return;
    const { out, props } = Scenery.troupe(S);
    for (const [look, x, y, dir, pose, i] of out) {
      const X = x * T, Z = y * T, dancing = look === 'dancer' || look === 'sanni';
      /* a dancer leaps, and now and then spins right round */
      const leap = dancing ? Math.abs(Math.sin(S.t * 7 + i * 2)) * 9 : 0, turn = look === 'dancer' && (S.t + i * 0.7) % 4 < 0.8 ? (S.t + i * 0.7) % 4 / 0.8 * 6.2832 : 0;
      const going = !dancing && (pose === 1 || pose === 2) ? Polish.walkPose('o' + look + i, x, y, S.t) : 0;
      const clip = dancing || look === 'kattadiya' || (look === 'drum' && !going) ? 'work' : going ? 'walk' : 'idle';
      const at = clip === 'work' ? S.t * 8 + i * 3 : going ? Polish.gait('o' + look + i, x, y, S.t).d * 8 : S.t * 2 + i;
      if (!Sprites.unit(look, clip, at, dir + turn, X, leap, Z, { size: look === 'sanni' ? 1.5 : 1.2 })) this.put(this.vmesh(look, going || pose), X, leap, Z, dir + turn, look === 'sanni' ? 1.75 : 1.45);
      if (look === 'torch') {
        const f = Math.sin(now / 70 + i * 5);
        this.put(this.bit('dot'), X + Math.sin(dir) * 6, 45 + f, Z + Math.cos(dir) * 6, 0, 2.3 + f * 0.4, [1.6, 0.7, 0.2, 1], true);
        const k = (now / 900 + i * 0.37) % 1;
        this.put(this.bit('puff'), X + k * 6, 48 + k * 34, Z, 0, 0.2 + k * 0.3, [1, 0.55, 0.2, 0.7 * (1 - k)], true);
      }
    }
    for (const [kind, x, y, dir, k, done] of props) {
      const X = x * T, Z = y * T;
      if (kind === 'holman' || kind === 'avathara') {
        /* half there: a shroud that drifts and flickers, lit eyes, a cold glow and ground mist */
        const pale = kind === 'holman', bob = 6 + Math.sin(now / 520) * 4 + done * done * 70, size = (pale ? 1.55 : 1.85) * (0.4 + k * 0.6);
        const flicker = 0.82 + 0.12 * Math.sin(now / 130) + 0.06 * Math.sin(now / 47), pose = Math.floor(now / 480) % 2;
        const sn = Math.sin(dir), cs = Math.cos(dir), veil = pale ? [0.8, 0.96, 1.25, (0.34 + 0.34 * k) * flicker] : [1.1, 0.8, 0.95, (0.5 + 0.34 * k) * flicker];
        if (!Sprites.unit(kind, 'idle', now / 130, dir, X, bob, Z, { size: size * 0.95, tint: veil })) {
          this.put(GL3.mesh('ghost:' + kind + pose, (m) => Models.ghost(m, kind, pose)), X, bob, Z, dir, size, pale ? [0.8, 0.96, 1.25, (0.18 + 0.22 * k) * flicker] : veil, true);
          for (const dx of [-1.5, 1.5]) this.put(this.bit('dot'), X + sn * 8.4 * size + cs * dx * size, bob + 48.6 * size, Z + cs * 8.4 * size - sn * dx * size, 0, 0.85, pale ? [1.1, 1.9, 2.2, 1] : [2.2, 0.35, 0.2, 1], true);
        }
        GL3.spot('glow', X, bob + 34 * size, Z, 34 * size, pale ? [0.5, 0.68, 0.9] : [0.7, 0.08, 0.14], 0.22 * k * flicker, false, 0.1);
        for (let j = 0; j < 9; j++) { const a = now / 1400 + j * 0.7, q = (now / 2600 + j / 9) % 1; GL3.spot('puff', X + Math.cos(a) * (9 + q * 30), 3 + q * 14, Z + Math.sin(a) * (9 + q * 30), 8 + q * 12, pale ? [0.82, 0.88, 0.95] : [0.3, 0.06, 0.12], 0.3 * (1 - q) * k, false, 0.1); }
      } else if (kind === 'wild') { if (!Sprites.unit('wild', 'walk', Polish.gait('wild', x, y, S.t).d * 8, dir, X, 0, Z, { size: 1.05 })) this.put(GL3.mesh('wild', (m) => Models.elephant(m, 0.2, null)), X, 0, Z, dir, 1.05); }
      else if (kind === 'thorana') this.put(GL3.mesh('thorana', (m) => Models.thorana(m)), X, 0, Z, 0, 1.8);
      else if (kind === 'lamp') this.diya(X, 0, Z, 1.1, x * 7 + y * 3, now, 1);
    }
    if (!O.busy) labels.push([O.x * T, 96 + Math.sin(now / 260) * 5, O.y * T, '!', '#ff6a3a', 34]);
  },

  drawEffects(S) {
    for (const f of S.fx) {
      const k = f.t / f.d, X = f.x * T, Z = f.y * T;
      if (f.k === 'arrow' || f.k === 'ball') {
        const tx = f.tx * T, tz = f.ty * T, h = f.high ? 56 : 22, x = X + (tx - X) * k, z = Z + (tz - Z) * k, y = h + (18 - h) * k + Math.sin(k * Math.PI) * 18;
        const flat = Math.hypot(tx - X, tz - Z) || 1, slope = (18 - h + Math.cos(k * Math.PI) * Math.PI * 18) / flat;
        GL3.add(this.bit(f.k), M4.trs(x, y, z, Math.atan2(tx - X, tz - Z), -Math.atan(slope), 0, 1), undefined, true);
        for (let i = 0; i <= polishConfig.projectiles.trail; i++) {
          const q = k - i * 0.075;
          if (q < 0 || !polishConfig.projectiles.trail) break;
          GL3.spot('glow', X + (tx - X) * q, h + (18 - h) * q + Math.sin(q * Math.PI) * 18, Z + (tz - Z) * q, (f.k === 'ball' ? 6 : 4) * (1 - i * 0.2), f.k === 'ball' ? [1, 0.66, 0.26] : [1, 0.9, 0.55], 0.75 - i * 0.18, false, 0.2);
        }
        if (f.k === 'arrow' && k > 0.7 && polishConfig.impact.enabled) { const b = (k - 0.7) / 0.3; for (let i = 0; i < 3; i++) GL3.spot('puff', tx + Math.cos(i * 2.2) * b * 10, 5 + b * 8, tz + Math.sin(i * 2.2) * b * 10, 3 + b * 5, [0.74, 0.63, 0.45], 0.55 * (1 - b * 0.6), false, 0.1); }
        if (f.k === 'ball') {
          this.put(this.bit('puff'), X, h, Z, 0, 0.5 + k, [0.92, 0.92, 0.88, 0.7 * (1 - k)], true);
          if (k > 0.6) { const burst = (k - 0.6) / 0.4; GL3.spot('glow', tx, 14, tz, 20 + burst * 40, [1, 0.6, 0.2], 1 - burst * 0.6, false, 0.1); for (let i = 0; i < 5; i++) GL3.spot('puff', tx + Math.cos(i * 1.3) * burst * 30, 8 + burst * 18, tz + Math.sin(i * 1.3) * burst * 30, 7 + burst * 13, [0.35, 0.31, 0.27], 0.7, false, 0.2); }
        }
      } else if (f.k === 'dust' || f.k === 'fizz') {
        const c = f.k === 'fizz' ? [0.66, 0.7, 0.74] : [0.76, 0.66, 0.48];
        for (let i = 0; i < 6; i++) this.put(this.bit('puff'), X + Math.cos(i) * k * 30, 8 + k * 16 + Math.sin(i * 2) * k * 8, Z + Math.sin(i) * k * 30, 0, 0.5 + k * 0.7, [c[0], c[1], c[2], 0.75 * (1 - k)], true);
      } else if (f.k === 'collapse') {
        /* down it comes: stones thrown out and a great cloud of dust */
        const wide = (f.s || 1) * T * 0.5, out = Math.min(1, k * 1.8);
        for (let i = 0; i < 14; i++) { const a = i * 2.4; GL3.spot('puff', X + Math.cos(a) * wide * (0.3 + out), 6 + out * (10 + (i % 4) * 11), Z + Math.sin(a) * wide * (0.3 + out), 9 + out * 20, [0.68, 0.59, 0.45], 0.75 * (1 - k), false, 0.2); }
        for (let i = 0; i < 9; i++) { const a = i * 0.71 + 1, fly = Math.min(1, k * 2.4); this.put(this.bit('stone'), X + Math.cos(a) * fly * wide * 1.6, 2 + Math.sin(fly * Math.PI) * (20 + (i % 3) * 14), Z + Math.sin(a) * fly * wide * 1.6, i + fly * 5, 0.35 + (i % 3) * 0.14); }
      } else if (f.k === 'rocks') {
        for (let i = 0; i < 9; i++) { const q = Math.min(1, k * 1.6 + i * 0.03); this.put(this.bit('stone'), X + Math.cos(i * 2.1) * 52 * q, 5 + (1 - q) * 110, Z + Math.sin(i * 2.1) * 52 * q, i + q * 4, 0.7 + (i % 3) * 0.2); }
      } else if (f.k === 'fall') {
        /* he topples backwards, lies a moment and fades */
        const dying = f.who && f.who !== 'relic' && Sprites.unit(Sim.kindOf(S, f.who, f.side), 'die', f.t / 0.7 * Motion.CLIPS.die, f.dir === undefined ? Math.PI / 4 : f.dir, X, 0, Z, { tint: [0.92, 0.86, 0.84, Math.max(0, Math.min(1, (f.d - f.t) / 0.7))] });
        if (!dying && f.who && f.who !== 'relic' && f.who !== 'cannon' && f.who !== 'gingal' && f.who !== 'mortar') {
          const tip = Math.min(1, f.t / 0.45), fade = Math.min(1, (f.d - f.t) / 0.7), lay = tip * tip * 1.5, big = f.who === 'elephant';
          GL3.add(this.umesh(Sim.kindOf(S, f.who, f.side), 0), M4.trs(X, big ? 14 * tip : 2.5 * tip, Z, f.dir, big ? 0 : -lay, big ? lay : 0, big ? 0.95 : 0.86), [0.86, 0.72, 0.68, fade], fade < 1);
        }
        if (f.t < 0.9) this.put(this.bit('puff'), X, 4, Z, 0, 0.7 + f.t, [0.55, 0.44, 0.3, 0.6 * (1 - f.t / 0.9)], true);
        /* and a ring of dust as he strikes the ground */
        const land = (f.t - 0.35) / 0.8;
        if (land > 0 && land < 1 && polishConfig.impact.enabled) {
          const size = f.who === 'elephant' ? 2.6 : f.who === 'cannon' || f.who === 'mortar' ? 1.8 : 1, out = (8 + 20 * Math.sqrt(land)) * size;
          for (let i = 0; i < 6; i++) GL3.spot('puff', X + Math.cos(i * 1.05) * out, 4 + land * 7 * size, Z + Math.sin(i * 1.05) * out, (4 + land * 7) * size, [0.74, 0.63, 0.45], 0.5 * (1 - land), false, 0.1);
        }
      }
    }
  },

  drawGhost(S, view) {
    if (!view.build || !view.hover) return;
    const B = BUILDINGS[view.build], x = view.hover.x, y = view.hover.y, ok = Sim.canPlace(S, view.build, x, y) === true, s = B.size;
    const X = (x + s / 2) * T, Z = (y + s / 2) * T;
    const form = view.build === 'garden' ? 'areca' : view.build === 'house' ? 'a' : view.build === 'tower' || view.build === 'barracks' || view.build === 'angam' ? '1' : view.build === 'armory' ? '1,0' : BUILDINGS[view.build].part ? '10' : '';
    const cast = ok ? [0.6, 1.65, 0.6, 0.62] : [1.8, 0.45, 0.4, 0.7];
    if (!Sprites.still(view.build + ':' + form, X, 1, Z, { tint: cast })) this.put(this.bmesh(view.build, form), X, 1, Z, 0, 1, cast, true);
  },

  /* bars, names, weather and the selection box, flat on top of the picture */
  drawOver(S, view, now, bars, labels) {
    const g = this.og, W = this.over.width, H = this.over.height;
    g.clearRect(0, 0, W, H);
    const scale = Math.max(0.75, Math.min(1.5, 1100 / this.dist)), place = (x, y, h) => this.project(x * T, h, y * T);
    for (const [x, y, z, w, k, bad] of bars) {
      const p = this.project(x, y, z);
      if (p) this.bar(g, p.x, p.y, w * scale, k, bad);
    }
    for (const b of S.blds) {
      const k = this.cropOf(b);
      if (!k) continue;
      const s = BUILDINGS[b.type].size, p = this.project((b.x + s / 2) * T, (Models.TALL[b.type] || 30) + 30, (b.y + s / 2) * T);
      if (p && p.x > -20 && p.x < W + 20 && p.y > -20 && p.y < H + 20) this.sign(g, p.x, p.y, k, this.cam.z >= 1.4 || view.selB === b.id || view.hoverB === b.id);
    }
    g.textAlign = 'center';
    for (const [x, y, z, text, col, size] of labels) {
      const p = this.project(x, y, z);
      if (!p) continue;
      g.font = 'bold ' + size + 'px "Senkadagala", "LK Sinhala", serif';
      g.lineWidth = 3; g.strokeStyle = '#000c'; g.strokeText(text, p.x, p.y); g.fillStyle = col; g.fillText(text, p.x, p.y);
    }
    Polish.orders(g, S, view, place, now);
    Polish.numbers(g, place, now);
    Scenery.birds(g, this.over, now);
    if (view.box) Polish.box(g, view.box);
    this.splashes(g, now);
    Weather.streaks(g, W, H, now);
    Weather.sky(g, W, H, now);
  },
  /* drops breaking on the ground near the middle of the view */
  splashes(g, now) {
    if (Weather.rain < 0.05) return;
    const span = Math.min(1300, this.dist * 0.9), px = window.innerHeight / 2 / (this.iso() ? this.half[1] : Math.tan(this.FOV / 2));
    g.lineWidth = 1;
    for (let i = 0; i < 130 * Weather.rain; i++) {
      const t = now / 460 + i * 0.137, turn = Math.floor(t), age = t - turn;
      const u = Math.sin(i * 127.1 + turn * 311.7) * 43758.5453, v = Math.sin(i * 269.5 + turn * 74.7) * 43758.5453;
      const p = this.project(this.at[0] + (u - Math.floor(u) - 0.5) * span, 1, this.at[2] + (v - Math.floor(v) - 0.5) * span);
      if (!p) continue;
      const r = (1 + age * 5) * px / p.w;
      g.strokeStyle = 'rgba(218,234,252,' + ((1 - age) * 0.55).toFixed(2) + ')';
      g.beginPath(); g.ellipse(p.x, p.y, r, r * 0.45, 0, 0, 6.2832); g.stroke();
    }
  },
};
