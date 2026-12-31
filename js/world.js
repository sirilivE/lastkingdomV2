'use strict';
/* The hill country: a 56 x 56 map and path finding over it. */
const N = 56;
const GRASS = 0, FOREST = 1, ROCK = 2, WATER = 3, MOUNTAIN = 4, ROAD = 5, ORE = 6, FORD = 7;

const World = {
  rng(seed) {
    let a = seed >>> 0 || 1;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  },

  /* a chapter's own country, as js/maps.js lays it out */
  lay(cfg) {
    const L = cfg.layout, s = cfg.seed, t = new Uint8Array(N * N), rand = this.rng(s * 977 + 13);
    const inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
    const set = (x, y, v) => { if (inside(x, y)) t[y * N + x] = v; };
    const get = (x, y) => inside(x, y) ? t[y * N + x] : MOUNTAIN;
    /* smooth noise, so that edges wander like real ones */
    const wob = (x, y) => Math.sin(x * 0.33 + s) * Math.cos(y * 0.29 + s * 2) + 0.65 * Math.sin((x + y) * 0.21 + s * 3) + 0.4 * Math.sin(x * 0.9 - y * 0.7 + s);
    const each = (f) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) f(x, y); };
    const patch = (cx, cy, rx, ry, v, only) => each((x, y) => {
      if (Math.hypot((x - cx) / rx, (y - cy) / ry) < 1 + 0.16 * wob(x * 1.7, y * 1.7) && (!only || only(get(x, y)))) set(x, y, v);
    });
    const blob = (cx, cy, r, v, chance) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + rand() * 2 && rand() < chance && get(cx + x, cy + y) !== MOUNTAIN && get(cx + x, cy + y) !== WATER) set(cx + x, cy + y, v); };
    /* every square within half a width of a line of points */
    const along = (pts, width, f) => each((x, y) => {
      for (let i = 0; i + 1 < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
        if (Math.hypot(x - ax - dx * k + 0.55 * Math.sin(y * 0.55 + s), y - ay - dy * k + 0.55 * Math.sin(x * 0.5 + s)) <= width / 2) { f(x, y); return; }
      }
    });
    const palace = { x: L.home[0], y: L.home[1] };
    /* the ring of mountains */
    each((x, y) => { if (Math.min(x, y, N - 1 - x, N - 1 - y) < 3.1 + 1.7 * wob(x, y)) set(x, y, MOUNTAIN); });
    for (const pts of L.ridges || []) along(pts, 3.4, (x, y) => set(x, y, MOUNTAIN));
    for (let i = 0; i < 30 * (L.woods || 0); i++) blob(5 + Math.floor(rand() * 46), 5 + Math.floor(rand() * 46), 1 + Math.floor(rand() * 3), FOREST, 0.75);
    for (const [x, y, rx, ry] of L.jungle || []) patch(x, y, rx, ry, FOREST, (k) => k !== MOUNTAIN);
    for (const [x, y, r] of L.crags || []) { blob(x, y, r, ROCK, 0.8); blob(x + 2, y - 1, 1, ROCK, 0.7); }
    for (const [x, y, r] of L.clear || []) patch(x, y, r, r, GRASS, (k) => k !== MOUNTAIN);
    for (const pts of L.river || []) along(pts, 2.3, (x, y) => set(x, y, WATER));
    if (L.tank) { const [x0, y0, w, h] = L.tank; each((x, y) => { if (x >= x0 && y >= y0 && x < x0 + w && y < y0 + h && !((x === x0 || x === x0 + w - 1) && (y === y0 || y === y0 + h - 1))) set(x, y, WATER); }); }

    /* clear the valley floor round the palace; what already stands as water stays */
    each((x, y) => { const dx = x - palace.x - 1, dy = y - palace.y - 1; if (dx * dx * 0.7 + dy * dy < 66 && get(x, y) !== WATER) set(x, y, GRASS); });
    /* what every town needs within reach */
    blob(palace.x - 9, palace.y + 6, 3, FOREST, 0.95);
    blob(palace.x + 3, palace.y - 10, 2, ROCK, 0.9);
    blob(palace.x + 11, palace.y + 11, 2, ROCK, 0.9);
    for (const [dx, dy] of [[-11, -5], [-10, -5], [-11, -4], [9, -9], [10, -9]]) set(palace.x + dx, palace.y + dy, ORE);

    /* roads: the cheapest way from each pass to the city, so that they wind where the ground bids them */
    const doors = { w: [-2, 1], n: [1, -2], s: [1, 5], e: [5, 1] };
    const cost = (i) => {
      const x = i % N, y = (i / N) | 0, k = t[i];
      if (x < 1 || y < 1 || x > N - 2 || y > N - 2) return 40;
      const toll = k === MOUNTAIN ? 7 : k === WATER ? 6 : k === ROCK ? 5 : k === FOREST ? 2.2 : k === ROAD || k === FORD ? 0.6 : 1;
      return toll * (1.35 + 0.45 * wob(x * 2.1, y * 2.1));
    };
    const pave = (from, to) => {
      const flow = this.flow([to[1] * N + to[0]], cost);
      let x = from[0], y = from[1];
      for (let guard = 0; guard < 400; guard++) {
        const here = get(x, y);
        set(x, y, here === WATER || here === FORD ? FORD : ROAD);
        /* two squares wide */
        const wx = inside(x + 1, y) ? x + 1 : x - 1, side = get(wx, y);
        if (side === WATER) set(wx, y, FORD); else if (side === MOUNTAIN || side === ROCK || side === FOREST) set(wx, y, GRASS);
        if (x === to[0] && y === to[1]) break;
        let best = flow[y * N + x], nx = x, ny = y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (inside(x + dx, y + dy) && flow[(y + dy) * N + x + dx] < best) { best = flow[(y + dy) * N + x + dx]; nx = x + dx; ny = y + dy; }
        if (nx === x && ny === y) break;
        /* a step cornerwise is paved through, so that nobody has to squeeze between two rocks */
        if (nx !== x && ny !== y) { const k = get(nx, y); set(nx, y, k === WATER || k === FORD ? FORD : ROAD); }
        x = nx; y = ny;
      }
    };
    const passes = {};
    for (const side in L.passes) {
      const [ex, ey] = L.passes[side], door = [palace.x + doors[side][0], palace.y + doors[side][1]];
      pave([ex, ey], door);
      passes[side] = { x: ex, y: ey };
    }
    /* the way to each enemy post, and ground to stand it on */
    const places = L.places || {};
    for (const [x, y] of [].concat(places.fort ? [places.fort] : [], places.rebelcamp || [])) {
      patch(x + 1, y + 1, 6.5, 6.5, GRASS, (k) => k !== WATER && k !== ROAD && k !== FORD && k !== ORE);
      pave([x + 1, y + 1], [palace.x + 1, palace.y + 5]);
    }
    if (places.camp) patch(places.camp[0] + 0.5, places.camp[1] + 0.5, 3.4, 3.4, GRASS, (k) => k !== WATER && k !== ROAD && k !== FORD && k !== ORE);
    for (const pts of L.roads || []) for (let i = 0; i + 1 < pts.length; i++) pave(pts[i], pts[i + 1]);

    const lake = L.lake ? { x: L.lake[0], y: L.lake[1], w: L.lake[2], h: L.lake[3] } : { x: palace.x + 5, y: palace.y + 3, w: 8, h: 6 };
    return { t, palace, entries: passes, lake, seed: s, places, walls: L.walls || [], jungle: L.jungle || [] };
  },

  /* cfg: {seed, passes: 'wns', woods: 1, layout} */
  make(cfg) {
    if (cfg.layout) return this.lay(cfg);
    const t = new Uint8Array(N * N), rand = this.rng(cfg.seed * 977 + 13), s = cfg.seed;
    const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) t[y * N + x] = v; };
    const get = (x, y) => (x >= 0 && y >= 0 && x < N && y < N) ? t[y * N + x] : MOUNTAIN;
    const blob = (cx, cy, r, v, chance) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + rand() * 2 && rand() < chance && get(cx + x, cy + y) !== MOUNTAIN) set(cx + x, cy + y, v); };
    const palace = { x: 25, y: 25 };
    /* the ring of mountains */
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const d = Math.min(x, y, N - 1 - x, N - 1 - y);
      const wob = 3.2 + 2.2 * Math.sin(x * 0.33 + s) * Math.cos(y * 0.29 + s * 2) + 1.4 * Math.sin((x + y) * 0.21 + s * 3);
      if (d < wob) set(x, y, MOUNTAIN);
    }
    for (let i = 0; i < 34 * (cfg.woods || 1); i++) blob(6 + Math.floor(rand() * 44), 6 + Math.floor(rand() * 44), 1 + Math.floor(rand() * 3), FOREST, 0.75);
    for (let i = 0; i < 7; i++) blob(7 + Math.floor(rand() * 42), 7 + Math.floor(rand() * 42), 1, ROCK, 0.7);
    /* the Mahaweli, winding down the eastern side */
    for (let y = 0; y < N; y++) { const x = Math.round(42 + 3 * Math.sin(y / 6 + s) + Math.sin(y / 2.7)); for (let k = 0; k < 2; k++) set(x + k, y, WATER); }
    /* clear the valley floor around the palace */
    for (let y = -7; y <= 9; y++) for (let x = -7; x <= 12; x++) if (x * x * 0.7 + y * y < 66) set(palace.x + 1 + x, palace.y + 1 + y, GRASS);
    /* what every town needs within reach */
    blob(palace.x - 9, palace.y + 6, 3, FOREST, 0.95);
    blob(palace.x + 3, palace.y - 10, 2, ROCK, 0.9);
    blob(palace.x + 11, palace.y + 12, 2, ROCK, 0.9);
    for (const [dx, dy] of [[-11, -5], [-10, -5], [-11, -4], [9, -9], [10, -9]]) set(palace.x + dx, palace.y + dy, ORE);
    /* passes through the mountains, with roads to the city */
    const entries = { w: { x: 0, y: 31 }, n: { x: 22, y: 0 }, s: { x: 29, y: 55 }, e: { x: 55, y: 22 } };
    const doors = { w: { x: 23, y: 26 }, n: { x: 26, y: 23 }, s: { x: 26, y: 30 }, e: { x: 30, y: 25 } };
    const passes = {};
    for (const side of cfg.passes || 'wns') {
      const a = entries[side], b = doors[side];
      let x = a.x, y = a.y, guard = 0;
      while ((x !== b.x || y !== b.y) && guard++ < 200) {
        const horiz = side === 'w' || side === 'e';
        const inMountains = Math.min(x, y, N - 1 - x, N - 1 - y) < 8;
        for (let k = -1; k <= 2; k++) {
          const px = horiz ? x : x + k, py = horiz ? y + k : y;
          if (inMountains && get(px, py) === MOUNTAIN) set(px, py, GRASS);
          else if (get(px, py) === ROCK || get(px, py) === FOREST) { if (k === 0 || k === 1) set(px, py, GRASS); }
        }
        const here = get(x, y);
        set(x, y, here === WATER || here === FORD ? FORD : ROAD);
        if (here === WATER) for (const k of [1]) { const px = horiz ? x : x + k, py = horiz ? y + k : y; if (get(px, py) === WATER) set(px, py, FORD); }
        const wander = Math.round(Math.sin((horiz ? x : y) / 4 + s) * 1.4);
        if (horiz) {
          if (y !== b.y + wander && Math.abs(b.x - x) > 3 && rand() < 0.45) y += Math.sign(b.y + wander - y);
          else if (x !== b.x) x += Math.sign(b.x - x);
          else y += Math.sign(b.y - y);
        } else {
          if (x !== b.x + wander && Math.abs(b.y - y) > 3 && rand() < 0.45) x += Math.sign(b.x + wander - x);
          else if (y !== b.y) y += Math.sign(b.y - y);
          else x += Math.sign(b.x - x);
        }
      }
      passes[side] = { x: a.x, y: a.y };
    }
    return { t, palace, entries: passes, lake: { x: 30, y: 28, w: 8, h: 6 }, seed: s };
  },

  /* distance to the goal from every tile; cost(i) is Infinity where one cannot walk */
  flow(goals, cost) {
    const dist = new Float64Array(N * N).fill(Infinity), heap = [];
    const push = (i, d) => { let k = heap.length; heap.push([d, i]); while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= d) break; heap[k] = heap[p]; k = p; } heap[k] = [d, i]; };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) { let k = 0; for (;;) { let c = k * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[k] = heap[c]; k = c; } heap[k] = last; }
      return top;
    };
    for (const g of goals) { dist[g] = 0; push(g, 0); }
    while (heap.length) {
      const [d, i] = pop();
      if (d > dist[i]) continue;
      const x = i % N, y = (i / N) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        const j = ny * N + nx, c = cost(j);
        if (c === Infinity) continue;
        if (dx && dy && (cost(y * N + nx) === Infinity || cost(ny * N + x) === Infinity)) continue;
        const nd = d + c * (dx && dy ? 1.414 : 1);
        if (nd < dist[j]) { dist[j] = nd; push(j, nd); }
      }
    }
    return dist;
  },
};
