'use strict';
/* What the picture needs that is plain drawing: the shape of the roads, the signs over the fields, the map and
   the painted faces. The land itself is drawn by view3d.js, which is laid over this object at start. */
const TW = 32, TH = 16; /* half a tile, for the few marks still counted this way */

const Render = {
  canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; },

  disc(g, x, y, rx, ry, fill) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); },
  line(g, x1, y1, x2, y2, c, w) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokeStyle = c; g.lineWidth = w || 1; g.stroke(); },
  shade(hex, k) {
    const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
    return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
  },

  /* the roads as smooth lines, in tile units: the tile-by-tile zigzag of the map is eased out */
  roadPaths(map) {
    const t = map.t, at = (x, y) => (x >= 0 && y >= 0 && x < N && y < N) ? t[y * N + x] : -1;
    const way = (x, y) => at(x, y) === ROAD || at(x, y) === FORD;
    const nodes = new Map();
    const node = (key, x, y) => { let n = nodes.get(key); if (!n) nodes.set(key, n = { x, y, hx: x, hy: y, to: [] }); return n; };
    const tile = (x, y) => node(y * N + x, x + 0.5, y + 0.5);
    const join = (a, b) => { if (!a.to.includes(b)) { a.to.push(b); b.to.push(a); } };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!way(x, y)) continue;
      const a = tile(x, y);
      /* where two roads run side by side, leave out a rung so that they do not make a ladder */
      if (way(x + 1, y) && !(way(x, y - 1) && way(x + 1, y - 1))) join(a, tile(x + 1, y));
      if (way(x, y + 1)) join(a, tile(x, y + 1));
      for (const dx of [-1, 1]) if (way(x + dx, y + 1) && !way(x + dx, y) && !way(x, y + 1)) join(a, tile(x + dx, y + 1));
      /* a road that reaches the edge of the map carries on into the hills */
      if (at(x, y) === ROAD) {
        if (x === 0 || x === N - 1) join(a, node('x' + (y * N + x), x + 0.5 + (x ? 4 : -4), y + 0.5));
        if (y === 0 || y === N - 1) join(a, node('y' + (y * N + x), x + 0.5, y + 0.5 + (y ? 4 : -4)));
      }
    }
    const list = [...nodes.values()];
    for (let pass = 0; pass < 14; pass++) {
      const next = list.map((n) => n.to.length === 2 ? [n.x * 0.5 + (n.to[0].x + n.to[1].x) * 0.25, n.y * 0.5 + (n.to[0].y + n.to[1].y) * 0.25] : null);
      list.forEach((n, i) => { const p = next[i]; if (!p) return; const dx = p[0] - n.hx, dy = p[1] - n.hy, d = Math.hypot(dx, dy), k = d > 0.45 ? 0.45 / d : 1; n.x = n.hx + dx * k; n.y = n.hy + dy * k; });
    }
    const id = new Map(list.map((n, i) => [n, i])), seen = new Set(), chains = [];
    const key = (a, b) => { const i = id.get(a), j = id.get(b); return i < j ? i + ':' + j : j + ':' + i; };
    const walk = (a, b) => {
      const pts = [a, b];
      seen.add(key(a, b));
      while (b.to.length === 2) {
        const c = b.to[0] === a ? b.to[1] : b.to[0];
        if (seen.has(key(b, c))) break;
        seen.add(key(b, c)); pts.push(c); a = b; b = c;
      }
      chains.push(pts);
    };
    /* from the ends and crossings first, then whatever is left in rings */
    for (const n of list) if (n.to.length !== 2) for (const m of n.to) if (!seen.has(key(n, m))) walk(n, m);
    for (const n of list) for (const m of n.to) if (!seen.has(key(n, m))) walk(n, m);
    return chains.map((c) => {
      const out = [];
      for (let i = 0; i < c.length - 1; i++) {
        const p0 = c[Math.max(0, i - 1)], p1 = c[i], p2 = c[i + 1], p3 = c[Math.min(c.length - 1, i + 2)];
        for (let s = 0; s < 4; s++) {
          const u = s / 4, f = (k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u * u * u);
          out.push([f('x'), f('y')]);
        }
      }
      out.push([c[c.length - 1].x, c[c.length - 1].y]);
      return out;
    });
  },

  /* what a plot grows, for the sign over it */
  cropOf(b) { return b.type === 'garden' ? b.mode : { paddy: 'rice', chena: 'kurakkan', vegplot: 'veg', kos: 'jak', polwatta: 'coconut' }[b.type]; },
  cropPicture(k) {
    const c = this.pictures || (this.pictures = {});
    if (!c[k]) { c[k] = new Image(); c[k].src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#2b1a0e" stroke-width="0.9" stroke-linejoin="round" stroke-linecap="round">' + Icons.art[k] + '</svg>'); }
    return c[k];
  },
  /* a round sign with the produce on it, and its name when looked at closely */
  sign(g, x, y, k, named) {
    const img = this.cropPicture(k);
    g.beginPath(); g.moveTo(x - 6, y + 9); g.lineTo(x, y + 18); g.lineTo(x + 6, y + 9); g.closePath(); g.fillStyle = GOODS[k].c; g.fill();
    g.beginPath(); g.arc(x, y, 12, 0, 6.2832); g.fillStyle = '#fbf1d6'; g.fill(); g.lineWidth = 3; g.strokeStyle = GOODS[k].c; g.stroke();
    if (img.complete && img.naturalWidth) g.drawImage(img, x - 9, y - 9, 18, 18);
    if (!named) return;
    const text = I18n.t(GOODS[k].n);
    g.font = 'bold 13px "Senkadagala", "LK Sinhala", serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#000c'; g.strokeText(text, x, y - 17); g.fillStyle = '#fff3c8'; g.fillText(text, x, y - 17);
  },

  variant(S, b) {
    if (b.look) return b.look;
    /* a rampart joins its neighbours: bits for north, east, south and west */
    if (BUILDINGS[b.type].part) {
      let mask = 0;
      [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], i) => {
        const x = b.x + dx, y = b.y + dy;
        if (x < 0 || y < 0 || x >= N || y >= N) return;
        const id = S.C.occ[y * N + x], q = id ? S.C.byId.get(id) : null;
        if ((q && BUILDINGS[q.type].part) || S.C.map.t[y * N + x] === MOUNTAIN) mask |= 1 << i;
      });
      return String(mask);
    }
    if (b.type === 'fort' && (S.C.map.walls || []).includes('fort')) return 'keep';
    if (b.type === 'palace') return Sim.octagon(S) ? 'octagon' : '';
    if (b.type === 'armory') { /* level, and how full the racks look */
      const n = S.res.spear + S.res.bow + S.res.gun;
      return (b.lvl || 1) + ',' + (!n ? 0 : n < 30 ? 1 : n < 90 ? 2 : 3);
    }
    if (BUILDINGS[b.type].up) return String(b.lvl || 1);
    if (b.type === 'paddy') return this.raining(S) ? 'young' : !b.water ? 'dry' : (S.month === 2 || S.month === 8) ? 'ripe' : '';
    if (b.type === 'canal') {
      const t = S.C.map.t;
      let mask = 0;
      [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], i) => {
        const x = b.x + dx, y = b.y + dy, k = x >= 0 && y >= 0 && x < N && y < N ? t[y * N + x] : 0, id = x >= 0 && y >= 0 && x < N && y < N ? S.C.occ[y * N + x] : 0, q = id ? S.C.byId.get(id) : null;
        if (k === WATER || k === FORD || (q && (q.type === 'canal' || q.type === 'tank'))) mask |= 1 << i;
      });
      /* a stretch with one neighbour or none still reads as a channel */
      if (!mask) mask = 10;
      return (b.reach > 0 ? 'w' : 'd') + mask;
    }
    if (b.type === 'tank') return String(b.level > 0.02 ? 1 + Math.min(2, Math.floor(b.level * 3)) : 0);
    if (b.type === 'garden') return b.mode;
    if (b.type === 'house') return 'abc'[b.id % 3];
    return '';
  },
  raining(S) { return Sim.raining(S); },

  bar(g, x, y, w, k, bad) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w / 2) * 2;
    g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(x - w / 2 - 1, y - 1, w + 2, 5);
    g.fillStyle = bad ? '#e0503a' : k > 0.5 ? '#7fd04a' : k > 0.25 ? '#e8b83a' : '#e0503a';
    g.fillRect(x - w / 2, y, w * Math.max(0, k), 3);
  },

  /* ---------------- little map ---------------- */
  minimap(S, cv) {
    const g = cv.getContext('2d'), s = cv.width / (N * 2), put = (x, y) => [cv.width / 2 + (x - y) * s, (x + y) * s / 2];
    const base = () => {
      const c = this.canvas(cv.width, cv.height), q = c.getContext('2d');
      const cols = ['#64953a', '#345e20', '#9a958a', '#3a86a8', '#27401e', '#c2a066', '#a4542f', '#7fb0b4'];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [px, py] = put(x, y); q.fillStyle = cols[S.C.map.t[y * N + x]]; q.fillRect(px - s, py, s * 2, s + 0.6); }
      return c;
    };
    if (!this.mini) this.mini = base();
    g.clearRect(0, 0, cv.width, cv.height);
    g.drawImage(this.mini, 0, 0);
    for (const b of S.blds) { const [px, py] = put(b.x, b.y), k = BUILDINGS[b.type].size; g.fillStyle = BUILDINGS[b.type].enemy ? '#111' : b.type === 'palace' ? '#ffd24a' : '#f0e6cc'; g.fillRect(px - k, py, k * 2, k * 1.4); }
    if (S.omen && Math.floor(S.t * 2) % 2 === 0) { const [px, py] = put(S.omen.x, S.omen.y); this.disc(g, px, py, 5, 5, '#ff5a1c'); this.disc(g, px, py, 2, 2, '#fff2a0'); }
    for (const u of S.units) { const [px, py] = put(u.x, u.y), r = u.k === 'king' ? 2.8 : 1.5; g.fillStyle = u.side ? '#ff3b2a' : u.k === 'relic' || u.k === 'king' ? '#ffe000' : '#5ad0ff'; g.fillRect(px - r, py - r, r * 2, r * 2); }
    const W = window.innerWidth, H = window.innerHeight, a = this.toTile(0, 0), b = this.toTile(W, 0), c = this.toTile(W, H), d = this.toTile(0, H);
    g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath();
    [a, b, c, d, a].forEach((p, i) => { const [px, py] = put(p.x, p.y); if (i) g.lineTo(px, py); else g.moveTo(px, py); });
    g.stroke();
  },

  /* ---- the painted people of the reference sheets (js/cards.js, cut out by tools/art/cut.py) ---- */
  arts: new Map(),
  /* hands the picture to 'then' as soon as it is decoded. false if there is none of that name */
  art(set, name, then) {
    const url = CARDS[set][name];
    if (!url) return false;
    let img = this.arts.get(set + name);
    if (!img) { img = new Image(); img.src = url; this.arts.set(set + name, img); }
    if (img.complete && img.naturalWidth) then(img); else img.addEventListener('load', () => then(img), { once: true });
    return true;
  },
  /* the whole figure, standing on the foot of the canvas */
  card(cv, name, fill) {
    return this.art('cards', name, (img) => {
      const g = cv.getContext('2d'), k = Math.min(cv.width / img.naturalWidth, cv.height / img.naturalHeight) * (fill || 1);
      const w = img.naturalWidth * k, h = img.naturalHeight * k;
      g.clearRect(0, 0, cv.width, cv.height);
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, (cv.width - w) / 2, cv.height - h, w, h);
    });
  },

  /* painted faces for those who speak; where the sheets have none, one is drawn here with light and shade */
  portrait(cv, who) {
    const g = cv.getContext('2d'), w = cv.width, W = WHO[who], look = W.look;
    g.clearRect(0, 0, w, w);
    const painted = this.art('faces', who, (img) => {
      const q = g.createRadialGradient(w * 0.5, w * 0.34, w * 0.06, w * 0.5, w * 0.34, w * 0.82);
      q.addColorStop(0, '#9a7a44'); q.addColorStop(0.6, '#553a1c'); q.addColorStop(1, '#1d1008');
      g.fillStyle = q; g.fillRect(0, 0, w, w);
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, w * 0.02, w * 0.03, w * 0.97, w * 0.97);
      g.strokeStyle = '#d8a62e'; g.lineWidth = Math.max(2, w * 0.03); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, w - g.lineWidth);
    });
    if (painted) return;
    const radial = (x, y, r0, r1, stops) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([at, c]) => q.addColorStop(at, c)); return q; };
    const linear = (x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, c]) => q.addColorStop(at, c)); return q; };
    /* a path written like a little drawing: M move, L line, Q curve, C curve, Z close */
    const path = (d) => new Path2D(d);
    const fill = (d, c) => { g.fillStyle = c; g.fill(path(d)); };
    const stroke = (d, c, width) => { g.strokeStyle = c; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(path(d)); };
    const oval = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };

    g.fillStyle = radial(50, 34, 6, 80, [[0, '#8a6a38'], [0.6, '#4a3018'], [1, '#1d1008']]);
    g.fillRect(0, 0, w, w);
    g.save(); g.scale(w / 100, w / 100);

    if (look === 'scroll') {
      /* the chronicle: an ola book open under its cord */
      fill('M12 30 L88 26 L88 70 L12 74 Z', linear(0, 26, 0, 74, [[0, '#ead9a4'], [1, '#c3a666']]));
      for (let i = 0; i < 6; i++) stroke('M20 ' + (36 + i * 6) + ' Q50 ' + (33 + i * 6) + ' 80 ' + (34 + i * 6), '#6b4a24', 1.1);
      for (const x of [13, 87]) { oval(x, 50, 5, 25, linear(x - 5, 0, x + 5, 0, [[0, '#5a3412'], [0.5, '#a8702c'], [1, '#4a2a0e']])); oval(x, 24, 4, 3, '#d8a62e'); oval(x, 76, 4, 3, '#d8a62e'); }
      stroke('M50 27 Q56 50 50 74 Q47 84 56 90', '#9e2a1c', 2);
      g.restore(); g.strokeStyle = '#d8a62e'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, w - 3);
      return;
    }

    const british = look === 'british', monk = look === 'monk', king = look === 'king', chief = look === 'chief';
    const skin = british ? ['#f6d3b4', '#e0ac88', '#a86e52'] : ['#c98a58', '#a86838', '#663a1e'];
    const age = { pilima: 2, mula: 2, master: 2, monk: 1, molligoda: 1, brownrigg: 2, macdowall: 1 }[who] || 0;
    const beard = W.beard || (king ? '#140b05' : look === 'trader' ? '#33241a' : null);
    const hair = age === 2 ? '#d6d0c4' : who === 'doyly' ? '#5a3a20' : who === 'envoy' ? '#8a6232' : '#150c06';
    const cloth = king ? '#8a1c2c' : monk ? '#d8791c' : british ? '#1f3358' : look === 'trader' ? '#4f6a3a' : W.cloth || '#6a4a2a';

    /* shoulders and dress */
    const coat = linear(0, 68, 0, 100, [[0, this.shade(cloth, 1.18)], [1, this.shade(cloth, 0.62)]]);
    fill('M4 100 Q8 76 34 70 L50 74 L66 70 Q92 76 96 100 Z', coat);
    for (const d of ['M22 84 Q26 92 24 100', 'M78 84 Q74 92 76 100', 'M36 82 Q40 92 38 100']) stroke(d, this.shade(cloth, 0.6), 1.2);

    /* the neck, in the shadow of the chin */
    fill('M40 58 L60 58 L61 73 Q50 80 39 73 Z', linear(0, 58, 0, 78, [[0, skin[2]], [1, skin[1]]]));

    /* dress that lies over the neck */
    if (monk) { fill('M4 100 Q10 76 36 70 L44 75 Q30 86 28 100 Z', skin[1]); fill('M24 100 Q40 74 68 70 Q92 76 96 100 Z', linear(30, 70, 80, 100, [[0, '#e8902a'], [1, '#a85a10']])); for (const d of ['M36 92 Q52 76 72 74', 'M46 100 Q60 84 82 80']) stroke(d, '#9a5210', 1.3); }
    else if (british) {
      fill('M38 70 L50 92 L62 70 L58 66 L50 74 L42 66 Z', '#f4f1e6'); stroke('M50 74 L47 80 L50 92 L53 80 Z', '#d8d4c4', 1);
      stroke('M36 69 L48 96', '#e8c34a', 1.6); stroke('M64 69 L52 96', '#e8c34a', 1.6);
      for (let i = 0; i < 4; i++) for (const k of [-1, 1]) oval(50 + k * (15 - i * 2.2), 78 + i * 6.4, 1.7, 1.7, '#f0d070');
    } else {
      stroke('M38 70 Q50 82 62 70', '#e8d9b4', 3.2);
      if (king || chief) {
        for (let i = 0; i <= 10; i++) { const t = i / 10, x = 30 + t * 40, y = 74 + Math.sin(t * Math.PI) * 14; oval(x, y, 2.3, 2.3, radial(x - 0.8, y - 0.8, 0, 3, [[0, '#fff0b0'], [1, '#a87414']])); }
        oval(50, 90, 4, 4.6, '#d8a62e'); oval(50, 90, 2, 2.4, '#a81a22');
        for (const k of [-1, 1]) { fill('M' + (50 + k * 20) + ' 74 Q' + (50 + k * 34) + ' 66 ' + (50 + k * 40) + ' 84 Q' + (50 + k * 28) + ' 82 ' + (50 + k * 20) + ' 74 Z', linear(0, 68, 0, 86, [[0, '#f4ecd8'], [1, '#c9b98c']])); stroke('M' + (50 + k * 22) + ' 75 Q' + (50 + k * 32) + ' 70 ' + (50 + k * 38) + ' 82', '#d8a62e', 1.4); }
      }
    }

    /* ears, then the head with its jaw, lit from the upper left */
    for (const k of [-1, 1]) { oval(50 + k * 20.5, 45, 3.6, 6, skin[1]); stroke('M' + (50 + k * 21) + ' 41.500 Q' + (50 + k * 23) + ' 45 ' + (50 + k * 20.5) + ' 48.500', skin[2], 1); }
    const head = 'M30 38 C30 18 70 18 70 38 C70 50 68 57 63 63 C59 68 55 71 50 71 C45 71 41 68 37 63 C32 57 30 50 30 38 Z';
    fill(head, radial(43, 34, 4, 42, [[0, skin[0]], [0.55, skin[1]], [1, skin[2]]]));
    g.save(); g.clip(path(head));
    oval(73, 52, 13, 30, 'rgba(50,20,6,.26)');
    for (const k of [-1, 1]) oval(50 + k * 12, 53, 6.5, 4.5, radial(50 + k * 12, 53, 0, 7, [[0, british ? 'rgba(210,90,70,.3)' : 'rgba(150,50,30,.2)'], [1, 'rgba(150,50,30,0)']]));
    g.restore();

    /* eyes: the hollow, the white, the dark iris with its spark, and the lids over them */
    for (const k of [-1, 1]) {
      const x = 50 + k * 8.6;
      oval(x, 42.600, 6.600, 4.400, 'rgba(70,30,10,.2)');
      const eye = 'M' + (x - 4.700) + ' 43.200 Q' + x + ' 39.200 ' + (x + 4.700) + ' 42.800 Q' + x + ' 46 ' + (x - 4.700) + ' 43.200 Z';
      fill(eye, '#f2e8da');
      g.save(); g.clip(path(eye)); oval(x, 42.800, 2.500, 2.600, '#3a1c0c'); oval(x, 42.800, 1.200, 1.300, '#0e0603'); oval(x - 0.800, 41.900, 0.650, 0.650, '#fff'); g.restore();
      stroke('M' + (x - 5) + ' 43.200 Q' + x + ' 38.700 ' + (x + 5) + ' 42.600', '#1c0e06', 1.300);
      stroke('M' + (x - 4) + ' 45 Q' + x + ' 46.800 ' + (x + 4) + ' 44.800', 'rgba(70,30,10,.45)', 0.600);
      stroke('M' + (x - 4.600) + ' 39.600 Q' + x + ' 36.600 ' + (x + 4.600) + ' 39', 'rgba(70,30,10,.35)', 0.700);
      /* brows, heavier inward */
      fill('M' + (50 + k * 2.600) + ' 37 Q' + (x + k * 0.500) + ' 32.600 ' + (50 + k * 15.800) + ' 36.800 Q' + (x + k * 0.500) + ' 35.600 ' + (50 + k * 2.800) + ' 38.600 Z', age === 2 ? '#b9b2a4' : hair);
    }

    /* the nose: its shaded side, the tip and the nostrils */
    fill('M50.500 41 Q53.500 50 55.500 54 Q53 57 50 56.600 Q52 50 50.500 41 Z', 'rgba(70,30,10,.28)');
    stroke('M48.400 41.500 Q47.600 49 45.800 53.600', 'rgba(255,225,190,.35)', 1.300);
    stroke('M45 54.400 Q46 57.200 48.400 55.800 Q50 57.600 51.600 55.800 Q54 57.200 55 54.400', skin[2], 1.100);
    oval(49.400, 52.800, 2.200, 1.700, 'rgba(255,215,175,.3)');
    /* the mouth */
    fill('M42 61.400 Q46 59.200 50 60.400 Q54 59.200 58 61.400 Q50 62.600 42 61.400 Z', british ? '#a85a4c' : '#6e2a1e');
    fill('M42.800 61.800 Q50 63 57.200 61.800 Q54 65.600 50 65.600 Q46 65.600 42.800 61.800 Z', british ? '#c4786a' : '#94483a');
    stroke('M42 61.400 Q50 62.800 58 61.400', '#3a120c', 0.800);
    stroke('M46 68 Q50 69.200 54 68', 'rgba(70,30,10,.3)', 0.800);

    /* the marks of age */
    if (age) for (const d of ['M36 30 Q50 27 64 30', 'M39 33.500 Q50 31.500 61 33.500', 'M32.500 43 L29.500 41.500', 'M32.500 45 L29.500 45.500', 'M67.500 43 L70.500 41.500', 'M67.500 45 L70.500 45.500', 'M42 55 Q39 59 39.500 63', 'M58 55 Q61 59 60.500 63']) stroke(d, 'rgba(70,30,10,' + (age === 2 ? 0.45 : 0.28) + ')', 0.700);

    /* moustache and beard, hair by hair */
    const rnd = World.rng(who.length * 131 + who.charCodeAt(0));
    const strands = (n, at, len, lean) => { for (let i = 0; i < n; i++) { const [x, y] = at(); stroke('M' + x + ' ' + y + ' q' + (lean(x) * 0.5) + ' ' + (len * 0.6) + ' ' + (lean(x) + rnd() - 0.5) + ' ' + len, rnd() < 0.3 ? this.shade(beard || hair, 1.45) : this.shade(beard || hair, 0.85), 0.550); } };
    if (beard) {
      const long = age === 2 ? 14 : 8;
      fill('M31.500 47 Q34 60 44 63.500 Q50 66.500 56 63.500 Q66 60 68.500 47 Q70 62 62 ' + (69 + long * 0.4) + ' Q50 ' + (73 + long) + ' 38 ' + (69 + long * 0.4) + ' Q30 62 31.500 47 Z', linear(0, 50, 0, 80, [[0, this.shade(beard, 0.95)], [1, this.shade(beard, 0.72)]]));
      strands(120, () => { const x = 34 + rnd() * 32, m = 1 - Math.abs(x - 50) / 18; return [x, 60 + rnd() * (5 + long * m) - Math.abs(x - 50) * 0.3]; }, 5, (x) => (x - 50) * 0.08);
    }
    if (!british && !monk) {
      fill('M50 57.600 Q44 55.800 38.500 61.400 Q36 64 33.500 63 Q37 67 42 63.600 Q46 60.800 50 60.400 Q54 60.800 58 63.600 Q63 67 66.500 63 Q64 64 61.500 61.400 Q56 55.800 50 57.600 Z', beard || hair);
      stroke('M49 58.400 Q43 58 39 63', 'rgba(255,235,210,.22)', 0.600); stroke('M51 58.400 Q57 58 61 63', 'rgba(255,235,210,.22)', 0.600);
    }

    /* hair and headdress */
    const hairFill = linear(0, 16, 0, 40, [[0, this.shade(hair, 1.35)], [1, hair]]);
    if (monk) { fill('M30.500 36 C31 17 69 17 69.500 36 Q62 25 50 25 Q38 25 30.500 36 Z', 'rgba(60,40,30,.22)'); oval(42, 26, 6, 3.500, 'rgba(255,230,200,.25)'); }
    else if (king) {
      fill('M30 40 Q28 24 40 24 L60 24 Q72 24 70 40 Q66 30 60 30 L40 30 Q34 30 30 40 Z', hairFill);
      const gold = linear(30, 6, 70, 30, [[0, '#ffe9a0'], [0.45, '#e8b83a'], [1, '#8a5a10']]);
      fill('M28.500 31 L31 14 L39 22 L43 9 L47 18 L50 2 L53 18 L57 9 L61 22 L69 14 L71.500 31 Q50 25 28.500 31 Z', gold);
      fill('M28.500 31 Q50 25 71.500 31 L71 36 Q50 30.500 29 36 Z', gold); stroke('M29 33.500 Q50 28 71 33.500', '#8a5a10', 0.700);
      for (const [x, y, c] of [[38, 30.800, '#1f6ab0'], [50, 29.200, '#b01c28'], [62, 30.800, '#1f6ab0'], [50, 14, '#b01c28']]) { oval(x, y, 2.100, 2.400, c); oval(x - 0.700, y - 0.800, 0.600, 0.600, '#fff'); }
      for (const k of [-1, 1]) { oval(50 + k * 21.500, 52, 2.600, 3.200, '#e8b83a'); oval(50 + k * 21.500, 57.500, 1.800, 2.600, '#b01c28'); }
    } else if (chief) {
      for (const k of [-1, 1]) fill('M' + (50 + k * 20) + ' 38 Q' + (50 + k * 22) + ' 28 ' + (50 + k * 16) + ' 27 L' + (50 + k * 18) + ' 45 Z', hairFill);
      /* the four-cornered hat of a Kandyan lord */
      const linen = linear(0, 10, 0, 32, [[0, '#fffdf4'], [1, '#c9bc98']]);
      fill('M19 30 Q17 20 27 16 Q50 8 73 16 Q83 20 81 30 Q66 25 50 25 Q34 25 19 30 Z', linen);
      for (const d of ['M27 17 Q50 24 73 17', 'M23 24 Q50 17 77 24', 'M37 12.500 Q40 20 36 27', 'M63 12.500 Q60 20 64 27']) stroke(d, '#c0b08a', 0.800);
      stroke('M19.500 30 Q50 21 80.500 30', '#d8a62e', 2.400); stroke('M50 11 L50 4.500', '#d8a62e', 1.800); oval(50, 4.500, 2.800, 2.800, '#f2c84a'); oval(50, 23.500, 2.600, 2.600, '#a81a22');
    } else if (british) {
      fill('M29 46 Q24 16 50 17 Q76 16 71 46 Q69 34 66 31 Q58 25 46 29 Q36 33 33 32 Q31 36 29 46 Z', hairFill);
      for (const k of [-1, 1]) fill('M' + (50 + k * 20) + ' 40 Q' + (50 + k * 22) + ' 52 ' + (50 + k * 17) + ' 56 Q' + (50 + k * 18) + ' 48 ' + (50 + k * 18) + ' 40 Z', hair);
      for (let i = 0; i < 16; i++) stroke('M' + (34 + i * 2.200) + ' ' + (28 - Math.sin(i / 15 * Math.PI) * 7) + ' q5 -3 9 1', this.shade(hair, 1.5), 0.500);
    } else {
      /* a turban, wound fold over fold */
      const c = look === 'trader' ? '#ddd4bc' : who === 'master' ? '#e4dfd4' : who === 'scout' ? '#8a5a28' : '#efe7d2';
      fill('M30 40 Q28 30 34 28 L36 44 Z M70 40 Q72 30 66 28 L64 44 Z', hairFill);
      fill('M27.500 33 Q24 16 50 14 Q76 16 72.500 33 Q62 26 50 27 Q38 26 27.500 33 Z', linear(30, 12, 70, 34, [[0, this.shade(c, 1.08)], [1, this.shade(c, 0.66)]]));
      for (const d of ['M29 27 Q48 30 68 17', 'M31 21 Q50 23 61 15.500', 'M34 31 Q56 26 72 25', 'M29 32 Q50 24 71 32']) stroke(d, this.shade(c, 0.58), 1);
      oval(66, 15, 6, 5, this.shade(c, 0.9));
    }
    g.restore();
    g.strokeStyle = '#d8a62e'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, w - 3);
    g.strokeStyle = '#3a2008'; g.lineWidth = 1; g.strokeRect(4, 4, w - 8, w - 8);
  },
};
