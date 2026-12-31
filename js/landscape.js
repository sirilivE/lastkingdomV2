'use strict';
/* The country itself, beyond what the rules need: undergrowth and meadows, lotus on the water, the stones of a
   dry river, a waterfall, the sacred peak on the far skyline, and the peacocks, egrets and monkeys that live there.
   Only small things stand on open ground, so that nothing pokes through what the player builds. */
const Landscape = {
  /* ---------------- the lie of the land: each chapter is played in its own country ----------------
     Only the look differs. Where water, woods and rock lie is decided by the map, not here.
     ground: the colour of each kind of square; tones: what is brushed over it; woods: which trees grow;
     thick and tall: how many and how big; far and cover: the trees on the hills; peaks: how high the hills stand;
     fog, sky, sun, amb and haze: the air and the light. */
  LANDS: {
    /* the green valley of Senkadagala, in blossom */
    valley: { grass: '#55803a', forest: '#3d602b', rock: '#73765a', road: '#6c7a3e', mountain: '#3f6430',
      sunny: '#98b046', shade: '#27481f', dry: '#a89248', soil: '#965a34', lime: '#8cb83e', lush: '#2f6c28', patna: '#96944c', stone: '#8a867a', sand: '#b29c70',
      blades: ['#90b84a', '#4c8232'], flowers: ['#ffe25a', '#fff6ff', '#ff7a7a', '#b79cff'], bloom: 0.08, bushes: ['#3f7a28', '#5c9a38'],
      woods: [['jak', 'mango', 'na', 'ehela', 'kumbuk', 'ehela', 'mango', 'jak'], ['kithul', 'jak', 'erabadu', 'na', 'coconut', 'mango', 'areca', 'bamboo'], ['kumbuk', 'mango', 'erabadu', 'tala', 'jak', 'bamboo', 'ehela', 'banana'], ['na', 'jak', 'kumbuk', 'mango', 'kithul', 'ehela', 'treefern', 'jak']],
      thick: 1, tall: 1, far: ['#3a6c2a', '#4c7f33', '#2f5a24', '#5c8c34', '#3f7a3a'], cover: 1, peaks: 1, water: '#2a687e', ford: '#60907e',
      fog: [0.70, 0.83, 0.88], sky: [0.58, 0.79, 1], sun: [1.03, 1, 0.96], amb: [1, 1, 1], haze: 1, stupa: true },

    /* terraced rice on every slope */
    paddy: { grass: '#6c9636', forest: '#48692a', rock: '#7c7a5c', road: '#93723f', mountain: '#5d8a30',
      sunny: '#b4c84a', shade: '#35561f', dry: '#c0a84e', soil: '#9c6036', lime: '#a8cc40', lush: '#3c7a28', patna: '#a8b04a', stone: '#8c8878', sand: '#bca672',
      blades: ['#b6d24e', '#659030'], flowers: ['#ffffff', '#ff6a5a', '#ffd23a'], bloom: 0.05, bushes: ['#4c8a28', '#74a838'],
      woods: [['areca', 'coconut', 'banana', 'areca', 'jak', 'coconut'], ['coconut', 'areca', 'mango', 'banana', 'kithul'], ['banana', 'areca', 'jak', 'coconut', 'bamboo'], ['mango', 'areca', 'coconut', 'kumbuk']],
      thick: 0.85, tall: 1, far: ['#4f8a2e', '#6a9c34', '#3f7428', '#7aa83c'], cover: 0.45, peaks: 0.85, terraces: true, water: '#3a7c80', ford: '#72a084',
      fog: [0.76, 0.87, 0.86], sky: [0.55, 0.78, 1], sun: [1.08, 1.05, 0.94], amb: [1.03, 1.03, 0.98], haze: 1.1, stupa: true },

    /* Nuwarakalaviya, the dry zone: tawny earth, thorn and palmyra, old stones, great bare rock */
    dry: { grass: '#a89050', forest: '#85743a', rock: '#97805e', road: '#b98a52', mountain: '#8f7844',
      sunny: '#d0b260', shade: '#6c5a2e', dry: '#d8b474', soil: '#b0603a', lime: '#aaa446', lush: '#687e30', patna: '#c2a25c', stone: '#a08c70', sand: '#d4bc8a',
      redAt: 0.6, dryAt: 0.54, blades: ['#d8bc68', '#9c8a3c'], flowers: ['#ff8c34', '#ffd23a'], bloom: 0.02, bushes: ['#76762f', '#918c38'],
      woods: [['thorn', 'thorn', 'tala', 'thorn'], ['tala', 'thorn', 'thorn', 'kumbuk'], ['thorn', 'erabadu', 'thorn', 'tala'], ['thorn', 'thorn', 'mango', 'tala']],
      thick: 0.6, tall: 1, far: ['#6e7030', '#857a36', '#5c6028', '#94823c'], cover: 0.4, peaks: 0.72, water: '#4c7058', ford: '#8c9062',
      fog: [0.90, 0.80, 0.62], sky: [0.66, 0.77, 0.96], sun: [1.16, 1.03, 0.82], amb: [1.05, 0.98, 0.88], haze: 1.05, grass_clumps: 0.3, anthills: 0.05, ruins: true, giant: true },

    /* the patana grasslands of Uva: gold hills, crags and falls under a wide blue sky */
    patana: { grass: '#8c9c46', forest: '#58702e', rock: '#80806a', road: '#9a7c46', mountain: '#8a9040',
      sunny: '#c4c25a', shade: '#495c26', dry: '#cfb052', soil: '#9e5c38', lime: '#a4bc44', lush: '#47762c', patna: '#c6b054', stone: '#96928a', sand: '#baa676',
      dryAt: 0.6, blades: ['#d6c45c', '#7c9234'], flowers: ['#c79cff', '#ffffff', '#ffd23a'], bloom: 0.06, bushes: ['#5a7c2c', '#809838'],
      woods: [['na', 'ehela', 'kumbuk', 'na'], ['erabadu', 'na', 'kumbuk', 'mango'], ['na', 'na', 'ehela', 'jak'], ['kumbuk', 'erabadu', 'na', 'ehela']],
      thick: 0.55, tall: 0.92, far: ['#6f8434', '#8a9440', '#5c7230', '#a09c48'], cover: 0.16, peaks: 1.16, bare: true, water: '#2c70a0', ford: '#649a9a',
      fog: [0.67, 0.81, 0.94], sky: [0.44, 0.69, 1], sun: [1.06, 1.02, 0.94], amb: [1, 1.02, 1.06], haze: 1.2, grass_clumps: 0.45, crags: true },

    /* deep jungle of Bintenne: dark, close and green */
    jungle: { grass: '#3c5e2c', forest: '#24401c', rock: '#5c6650', road: '#5c5a30', mountain: '#264820',
      sunny: '#628a34', shade: '#142c12', dry: '#73722e', soil: '#6c4428', lime: '#5c902c', lush: '#1f5420', patna: '#4c6a2c', stone: '#666a5c', sand: '#8c7e58',
      blades: ['#62963a', '#2c5a22'], flowers: ['#d49cff', '#fff6ff'], bloom: 0.04, bushes: ['#245a1e', '#38742a'],
      woods: [['na', 'kithul', 'treefern', 'jak', 'na', 'jak'], ['treefern', 'jak', 'na', 'bamboo', 'kithul', 'na'], ['jak', 'mango', 'treefern', 'na', 'kithul', 'kumbuk'], ['na', 'treefern', 'jak', 'bamboo', 'na', 'mango']],
      thick: 1.55, tall: 1.2, far: ['#1f4a1e', '#2c5c24', '#17401a', '#386a28'], cover: 1.25, peaks: 1.05, water: '#1e524c', ford: '#45705a',
      fog: [0.52, 0.69, 0.64], sky: [0.56, 0.76, 0.86], sun: [0.92, 0.98, 0.86], amb: [0.9, 0.98, 0.94], haze: 0.8, ferns: true },

    /* the low country by the Kelani: red earth, coconut, a broad brown river, warm haze */
    river: { grass: '#619230', forest: '#456a28', rock: '#8a6c54', road: '#ac5c36', mountain: '#4c7a2c',
      sunny: '#a4be40', shade: '#2c5020', dry: '#c49448', soil: '#ae4e2a', lime: '#94c234', lush: '#2e7426', patna: '#a89c44', stone: '#948270', sand: '#d0a86c',
      redAt: 0.54, blades: ['#a2c642', '#4e8426'], flowers: ['#ff5a4a', '#ffd23a', '#fff6ff'], bloom: 0.05, bushes: ['#3c7c24', '#629a30'],
      woods: [['coconut', 'coconut', 'banana', 'areca', 'mango'], ['coconut', 'bamboo', 'coconut', 'jak', 'banana'], ['areca', 'coconut', 'kumbuk', 'banana'], ['coconut', 'mango', 'coconut', 'areca', 'bamboo']],
      thick: 1.05, tall: 1.05, far: ['#437a28', '#5c902e', '#33641f', '#6e9a34'], cover: 0.9, peaks: 0.62, water: '#726c44', ford: '#93875a',
      fog: [0.92, 0.82, 0.66], sky: [0.64, 0.78, 0.98], sun: [1.14, 1.0, 0.82], amb: [1.04, 0.99, 0.92], haze: 0.95 },

    /* the high passes: grey crags, red rathmal and cloud */
    mist: { grass: '#58744e', forest: '#39543a', rock: '#70767a', road: '#77705a', mountain: '#47664a',
      sunny: '#7c9a5c', shade: '#243c2c', dry: '#8c8a56', soil: '#7c5442', lime: '#6e9a4c', lush: '#2e5c38', patna: '#7e8a58', stone: '#8c9296', sand: '#9c9482',
      blades: ['#86a866', '#416a3c'], flowers: ['#ff4a5c', '#ff9ab8', '#ffffff'], bloom: 0.07, bushes: ['#356034', '#507c44'],
      woods: [['rathmal', 'na', 'treefern', 'rathmal'], ['na', 'rathmal', 'kumbuk', 'treefern'], ['rathmal', 'treefern', 'na', 'jak'], ['na', 'na', 'rathmal', 'kithul']],
      thick: 0.95, tall: 0.95, far: ['#35583c', '#476a46', '#2a4a34', '#57764c'], cover: 0.75, peaks: 1.2, water: '#3a6a82', ford: '#6c9094',
      fog: [0.80, 0.85, 0.89], sky: [0.72, 0.81, 0.91], sun: [0.9, 0.95, 1.02], amb: [0.99, 1.03, 1.1], haze: 0.68, crags: true, bigRocks: 1.35 },

    /* the land after the burning of 1818 */
    burnt: { grass: '#7e6a42', forest: '#4a402c', rock: '#706656', road: '#7a5e44', mountain: '#6a5a3a',
      sunny: '#a08650', shade: '#2a2418', dry: '#b08c4e', soil: '#4c2c1e', lime: '#7c7a34', lush: '#4c5a28', patna: '#98804a', stone: '#80786c', sand: '#a08c6c',
      redAt: 0.55, dryAt: 0.55, blades: ['#98804a', '#3a3020'], flowers: [], bloom: 0, bushes: ['#3c3420', '#5a4c28'],
      woods: [['dead', 'dead', 'jak'], ['dead', 'kumbuk', 'dead', 'dead'], ['dead', 'areca', 'dead'], ['dead', 'dead', 'mango']],
      thick: 0.75, tall: 1, far: ['#4a4426', '#6a5830', '#2e281a', '#5c6030'], cover: 0.6, peaks: 1.05, water: '#4a5a54', ford: '#75765e',
      fog: [0.76, 0.62, 0.50], sky: [0.66, 0.64, 0.72], sun: [1.1, 0.9, 0.72], amb: [1.02, 0.94, 0.9], haze: 0.85, ash: true, smoke: true, grass_clumps: 0.12 },
  },
  /* which chapter is played where; no two that follow one another are alike */
  OF: { tutorial: 'valley', newking: 'valley', drought: 'dry', salt: 'paddy', holman: 'jungle', embassy: 'mist', fever: 'river', octagon: 'valley', angam: 'patana', empty: 'mist',
    hanwella: 'river', johnston: 'jungle', katuwana: 'dry', monsoon: 'paddy', lake: 'valley', tavalama: 'patana', plot: 'paddy', perahera: 'valley', saba: 'jungle', salt14: 'dry',
    sitawaka: 'river', columns: 'mist', lastdays: 'valley', flight: 'jungle', uva: 'patana', macdonald: 'paddy', scorched: 'burnt', march18: 'mist', free: 'paddy' },
  of(S) { return this.LANDS[this.OF[MISSIONS[S.mi].id] || 'valley']; },

  SRIPADA: [-7, -7], /* in the far corner of the hills, where the eye looks */
  peak(i, j) {
    const d = Math.hypot(i - this.SRIPADA[0], j - this.SRIPADA[1]) / 11;
    return d < 1 ? Math.pow(1 - d, 1.7) * 330 : 0;
  },

  /* a fern: a rosette of bent blades */
  fern(s, x, z, size, r, col) {
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + r(), c = Math.cos(a), d = Math.sin(a), mid = [x + c * size * 0.55, size * 0.72, z + d * size * 0.55], tip = [x + c * size * 1.15, size * 0.24, z + d * size * 1.15];
      s.tri([x, 0, z], [mid[0] - d * size * 0.24, mid[1], mid[2] + c * size * 0.24], tip, col, 3).tri([x, 0, z], tip, [mid[0] + d * size * 0.24, mid[1], mid[2] - c * size * 0.24], '#3a6e2a', 3);
    }
  },
  /* tall hill grass, straw at the tips */
  clump(s, x, z, r, col) {
    for (let i = 0; i < 11; i++) {
      const a = i * 0.57 + r() * 0.5, out = 2 + r() * 5, h = 6 + r() * 6;
      s.tri([x + Math.cos(a) * 1.4 - 0.8, 0, z + Math.sin(a) * 1.4], [x + Math.cos(a) * 1.4 + 0.8, 0, z + Math.sin(a) * 1.4], [x + Math.cos(a) * out, h, z + Math.sin(a) * out], col, 3);
    }
  },

  /* one square of a timber bridge: split planks across the way, on piles, with a rail where the water is.
     alongX: the road runs east and west. open: the sides that look on water */
  bridge(s, X, Z, alongX, open) {
    const tones = ['#86653c', '#76572f', '#946f42', '#6e5030'];
    for (let i = 0; i < 8; i++) {
      const at = -17.5 + i * 5, col = tones[(Math.abs(Math.round((X + Z) / 40)) + i * 3) % 4];
      if (alongX) s.box(X + at, -1, Z, 4.5, 2, 40.4, col); else s.box(X, -1, Z + at, 40.4, 2, 4.5, col);
    }
    for (const k of [-13, 13]) { if (alongX) s.box(X, -3.4, Z + k, 40.4, 2.6, 3, '#4f3820'); else s.box(X + k, -3.4, Z, 3, 2.6, 40.4, '#4f3820'); }
    for (const i of [-16, 16]) for (const j of [-16, 16]) s.cyl(X + i, -18, Z + j, 2.4, 2.2, 17, '#4a3420', 6);
    for (const [dx, dz] of open) {
      for (const u of [-18, -6, 6, 18]) s.cyl(X + dx * 19 + (dz ? u : 0), 1, Z + dz * 19 + (dx ? u : 0), 1.5, 1.2, 10, '#5a4024', 6);
      for (const h of [5.4, 9.4]) s.box(X + dx * 19, h, Z + dz * 19, dx ? 1.8 : 40.4, 1.4, dz ? 1.8 : 40.4, '#7c5c34');
    }
  },

  /* what grows on one square of open or wooded ground */
  /* the thick green of the island, as pictures: put(kind, x, z, size) */
  cover(put, info) {
    const { x, y, T, r, land, open, damp, edge, noise } = info;
    const lush = Math.min(1.4, land.thick + 0.15), any = (kind, size) => put(kind, x * T + r() * T, y * T + r() * T, size);
    if (open) {
      const drift = noise(x * 0.17 + 40, y * 0.17 + 9);
      /* grass stands in clumps, with clean ground between: an even scatter reads as noise */
      if (drift > 0.66) { for (let i = 0, n = 2.6 * lush + r(); i < n - 0.5; i++) any('tuft', 1.05); if (r() < 0.1) any('shrub', 0.5); }
      else if (r() < 0.14 * lush) any('tuft', 0.8);
      if (damp) { if (r() < 0.6) any('fern', 0.9); if (r() < 0.5) any('tuft', 1.4); }
      if (edge) { if (r() < 0.8 * lush) any('fern', 0.9); if (r() < 0.3 * lush) any('shrub', 0.55); }
      if (r() < 0.025 * (land.bare ? 3 : 1)) any('boulder', 0.55);
    } else {
      for (let i = 0; i < 3; i++) if (r() < 0.75 * lush) any('fern', 1.05);
      if (r() < 0.8 * lush) any('tuft', 1.2);
      if (r() < 0.22 * lush) any('shrub', 0.7);
      if (r() < 0.05) any('boulder', 0.7);
    }
  },
  growth(s, ground, info) {
    const { x, y, X, Z, T, r, open, forest, edge, noise, onRoad, land, put } = info;
    if (open) {
      /* flowers come in drifts of one kind, not singly */
      const drift = noise(x * 0.21 + 7, y * 0.21 + 2);
      if (drift > 0.66 && land.flowers.length) {
        const col = land.flowers[Math.floor(noise(x * 0.06 + 31, y * 0.06 + 5) * 5) % land.flowers.length];
        for (let i = 0; i < (put ? 2 : 6); i++) { const fx = x * T + r() * T, fz = y * T + r() * T; if (!onRoad(fx, fz)) { ground.tri([fx - 0.5, 0.1, fz], [fx + 0.5, 0.1, fz], [fx, 3.4, fz], '#57823a'); ground.ball(fx, 3.6, fz, 1.5, 1, 1.5, col, 4); } }
      }
      if (!put && noise(x * 0.13 + 20, y * 0.13 + 3) > 0.6 && r() < 0.45) {
        const gx = x * T + 6 + r() * (T - 12), gz = y * T + 6 + r() * (T - 12);
        if (!onRoad(gx, gz)) this.clump(ground, gx, gz, r, land.blades[r() < 0.55 ? 0 : 1]);
      }
      /* open country where the tall grass stands thick */
      if (!put && land.grass_clumps && r() < land.grass_clumps) for (let i = 0; i < 2; i++) { const gx = x * T + r() * T, gz = y * T + r() * T; if (!onRoad(gx, gz)) this.clump(ground, gx, gz, r, land.blades[i]); }
    }
    if (forest) {
      for (let i = 0; i < (put ? 0 : edge ? 3 : 1); i++) {
        const fx = x * T + r() * T, fz = y * T + r() * T, what = r();
        if (onRoad(fx, fz)) continue;
        if (what < 0.55) this.fern(s, fx, fz, 7 + r() * 6, r, what < 0.3 ? '#57a23c' : '#4a8c34');
        else if (what < 0.82) { s.ball(fx, 4, fz, 7 + r() * 3, 5 + r() * 2, 7, '#3d7a2c', 5); const col = ['#f4c430', '#e8443a', '#fbf6ff', '#e07ab0'][(r() * 4) | 0]; for (let k = 0; k < 5; k++) s.ball(fx + r() * 11 - 5.5, 7 + r() * 3, fz + r() * 11 - 5.5, 1.3, 1.1, 1.3, col, 4); }
        else this.clump(s, fx, fz, r, land.blades[1]);
      }
      if (land.ferns && !put) for (let i = 0; i < 2; i++) { const fx = x * T + r() * T, fz = y * T + r() * T; if (!onRoad(fx, fz)) this.fern(s, fx, fz, 9 + r() * 8, r, i ? '#4a9a34' : '#2f7a2a'); }
      const odd = r();
      const ox = X + r() * 20 - 10, oz = Z + r() * 20 - 10;
      if (onRoad(ox, oz)) return;
      if (odd < 0.035) { /* a fallen trunk, mossed over */ const a = r() * 6.3, dx = Math.cos(a) * 16, dz = Math.sin(a) * 16; s.rod([ox - dx, 3.4, oz - dz], [ox + dx, 3, oz + dz], 3.8, 3.2, '#5a3a1c', 7).ball(ox, 5.6, oz, 6, 2.2, 3.4, '#64893c', 5); }
      else if (odd < 0.065) s.cyl(ox, 0, oz, 5.4, 4.4, 7, '#6b4a28', 8).cyl(ox, 7, oz, 4.4, 4.4, 0.6, '#b3854a', 8);
      else if (odd < (land.anthills || 0.095)) { /* a termite hill: red earth in spires */ s.cyl(ox, 0, oz, 8, 3, 9, '#a4603a', 7); for (let i = 0; i < 4; i++) { const a = i * 1.7; s.rod([ox + Math.cos(a) * 3.5, 3, oz + Math.sin(a) * 3.5], [ox + Math.cos(a) * 2, 10 + r() * 9, oz + Math.sin(a) * 2], 2.6, 0.3, i % 2 ? '#a4603a' : '#b5643a', 5); } }
    }
  },

  /* broken pillars and the stump of an old brick stupa, in the woods of the dry country */
  ruins(s, X, Z, r) {
    s.cyl(X, 0, Z, 17, 14, 7, '#a0583a', 10).cyl(X, 7, Z, 12, 7, 9, '#b56a44', 10).ball(X - 2, 17, Z + 1, 6, 3, 6, '#5c7030', 5);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9, px = X + Math.cos(a) * 25, pz = Z + Math.sin(a) * 22, h = i % 3 ? 14 + r() * 20 : 5 + r() * 4;
      s.box(px, 0, pz, 7, 2, 7, '#8a8272').cyl(px, 2, pz, 2.8, 2.6, h, '#b4ab96', 6);
      if (h > 20) s.box(px, h + 2, pz, 8, 3, 8, '#c4bba6');
    }
    s.rod([X - 20, 3, Z + 27], [X + 8, 2.6, Z + 31], 3, 2.8, '#a49b88', 6);
  },
  /* a white stupa on a shoulder of the hills */
  stupa(s, x, y, z) {
    s.box(x, y - 30, z, 74, 36, 74, '#c9c1aa').box(x, y + 6, z, 56, 6, 56, '#e4ddc8');
    s.ball(x, y + 14, z, 25, 27, 25, '#f7f3e6', 14).box(x, y + 38, z, 15, 9, 15, '#efe9d8').rod([x, y + 47, z], [x, y + 78, z], 5.5, 0.6, '#f2c84a', 8).ball(x, y + 80, z, 2.4, 3, 2.4, '#ffe27a', 6);
  },
  /* a great bare rock standing alone, as at Sigiriya and Dambulla, with old brickwork on its head */
  giant(s, x, y, z) {
    const tiers = [[0, 96, 80], [68, 82, 66], [124, 70, 62], [176, 60, 56]];
    s.mat = Textures.ROCK;
    tiers.forEach(([up, rad, h], i) => {
      const ring = (k, dy) => [0, 1, 2, 3, 4, 5, 6, 7, 8].map((j) => { const a = j / 9 * 6.2832 + i * 0.4, q = rad * k * (0.84 + ((j * 29 + i * 13) % 7) * 0.05); return [x + Math.cos(a) * q, y + up + dy, z + Math.sin(a) * q * 0.82]; });
      const a = ring(1, -14), b = ring(0.9, h);
      for (let j = 0; j < 9; j++) { const n = (j + 1) % 9; s.quad(a[n], a[j], b[j], b[n], j % 3 === 0 ? '#8a5f44' : j % 3 === 1 ? '#a87a54' : '#96705a'); s.tri(b[n], b[j], [x, y + up + h + 4, z], i === 3 ? '#8a7a58' : '#977a60'); }
    });
    s.mat = null;
    s.box(x - 8, y + 232, z, 46, 7, 30, '#b0603c').box(x - 8, y + 239, z, 30, 5, 20, '#c47a4e');
    for (let j = 0; j < 7; j++) s.ball(x + Math.cos(j * 0.9) * 42, y + 232 + (j % 2) * 4, z + Math.sin(j * 0.9) * 32, 13, 9, 13, j % 2 ? '#5c7030' : '#6c8036', 6);
  },

  /* lilies and lotus riding on still water */
  lilies(stuff, X, Z, r) {
    for (let i = 0; i < 5; i++) {
      const lx = X - 15 + r() * 30, lz = Z - 15 + r() * 30, size = 3.6 + r() * 3.6;
      stuff.cyl(lx, -4.5, lz, size, size, 0.7, i % 2 ? '#4f9a46' : '#3f8a44', 7, 1);
      if (r() < 0.45) {
        const col = r() < 0.55 ? '#7f8ef0' : '#f0a0c4';
        for (let p = 0; p < 7; p++) { const a = p * 0.898; stuff.tri([lx, -3.4, lz], [lx + Math.cos(a - 0.3) * 3.4, -1.4, lz + Math.sin(a - 0.3) * 3.4], [lx + Math.cos(a) * 4.6, 0.2, lz + Math.sin(a) * 4.6], col, 2); }
        stuff.ball(lx, -2.6, lz, 1.2, 1, 1.2, '#f6d24a', 4);
      }
    }
  },

  /* a river bed in the dry months: the sand itself is painted by the ground, and here and there a pool is left behind */
  bed(water, X, Z, r, level) {
    if (r() >= 0.14) return;
    const px = X - 8 + r() * 16, pz = Z - 8 + r() * 16, ring = [];
    for (let i = 0; i < 9; i++) { const a = i * 0.698, q = 6 + r() * 8; ring.push([px + Math.cos(a) * q * 1.25, level + 0.5, pz - Math.sin(a) * q * 0.8]); }
    for (let i = 0; i < 9; i++) water.tri([px, level + 0.5, pz], ring[i], ring[(i + 1) % 9], '#4f8c94', 1);
  },

  /* a fall of white water down the hills, where the slope faces the eye */
  falls(S, tile, deep, height, T) {
    const P = S.C.map.palace;
    let best = null, score = 1e9;
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      if (tile(x, y) !== MOUNTAIN) continue;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        if (tile(x + dx, y + dy) === MOUNTAIN || [1, 2, 3].some((k) => tile(x - dx * k, y - dy * k) !== MOUNTAIN) || deep(x - dx * 3, y - dy * 3) < 3) continue;
        const d = Math.hypot(x - P.x, y - P.y) + (x + y > P.x + P.y ? 30 : 0);
        if (d < score && d > 6) { score = d; best = [x, y, dx, dy]; }
      }
    }
    return best;
  },
  paintFalls(stuff, water, fall, height, T) {
    const [x, y, dx, dy] = fall, path = [];
    /* from the lip, four squares back and up, down to the foot */
    for (let k = 16; k >= 0; k--) {
      const u = k / 4, cx = x + 0.5 - dx * u + dx * 0.6, cy = y + 0.5 - dy * u + dy * 0.6, i = Math.floor(cx), j = Math.floor(cy), a = cx - i, b = cy - j;
      const h = (height(i, j) * (1 - a) + height(i + 1, j) * a) * (1 - b) + (height(i, j + 1) * (1 - a) + height(i + 1, j + 1) * a) * b;
      const jog = Math.sin(u * 1.9) * 4.5 * Math.min(1, u);
      path.push([cx * T + dy * jog, Math.max(1, h) + 9, cy * T - dx * jog]);
    }
    const side = [dy, -dx];
    for (let i = 0; i < path.length - 1; i++) {
      const p = path[i], q = path[i + 1], w0 = 4 + i * 0.55 + (i % 3) * 1.2, w1 = 4 + (i + 1) * 0.55 + ((i + 1) % 3) * 1.2;
      const edge = (v, w, off) => [v[0] + side[0] * (w * off), v[1] + (off ? 0 : 1.5), v[2] + side[1] * (w * off)];
      water.quad(edge(p, w0, -1), edge(q, w1, -1), edge(q, w1, 1), edge(p, w0, 1), '#b9dbe6', 1);
      water.quad(edge(p, w0, -0.35), edge(q, w1, -0.35), edge(q, w1, 0.3), edge(p, w0, 0.3), '#f6fcff', 2);
      if (i % 2 === 0) for (const k of [-1, 1]) stuff.ball(p[0] + side[0] * (w0 + 4) * k, p[1] - 8, p[2] + side[1] * (w0 + 4) * k, 8, 7, 8, '#77766a', 5);
    }
    const foot = path[path.length - 1];
    water.cyl(foot[0] + dx * 10, 0.4, foot[2] + dy * 10, 26, 26, 0.6, '#4f8c94', 12, 1);
    for (let i = 0; i < 12; i++) { const a = i * 0.52; stuff.ball(foot[0] + dx * 10 + Math.cos(a) * 27, 1.5, foot[2] + dy * 10 + Math.sin(a) * 27, 5.5, 4, 5.5, i % 2 ? '#8f8c80' : '#77766a', 5); }
    return { foot: [foot[0] + dx * 4, 8, foot[2] + dy * 4], side };
  },

  /* the little shrine on the summit where the footprint is */
  shrine(s, x, y, z) {
    s.box(x, y - 14, z, 44, 16, 44, '#cfc7ae').box(x, y + 2, z, 24, 14, 24, '#f3efe2');
    s.tri([x - 18, y + 16, z + 18], [x + 18, y + 16, z + 18], [x, y + 32, z], '#8c2f24').tri([x + 18, y + 16, z + 18], [x + 18, y + 16, z - 18], [x, y + 32, z], '#a64e30').tri([x + 18, y + 16, z - 18], [x - 18, y + 16, z - 18], [x, y + 32, z], '#8c2f24').tri([x - 18, y + 16, z - 18], [x - 18, y + 16, z + 18], [x, y + 32, z], '#853b24');
    s.rod([x, y + 31, z], [x, y + 48, z], 3, 0.4, '#f2c84a', 6).ball(x, y + 36, z, 4, 3, 4, '#f2c84a', 6);
  },

  /* ---------------- creatures of the place ---------------- */
  NAMES: { peacock: ['Peacock', 'මොනරා'], egret: ['Egret', 'කොකා'], monkey: ['Toque monkey', 'රිළවා'] },
  creature(m, kind, pose) {
    if (kind === 'egret') {
      const white = '#fbf8ee';
      for (const k of [-1.6, 1.6]) m.rod([k, 0, 0], [k * 0.6, 13, -0.5], 0.45, 0.5, '#3a3a30', 4);
      m.ball(0, 16, -1, 3.4, 3.8, 6.4, white, 8).rod([0, 15.5, -6], [0, 13.5, -11], 2.4, 0.3, white, 5);
      const head = pose ? [0, 8, 10] : [0, 27, 5.5];
      m.rod([0, 17, 3.5], pose ? [0, 17, 8] : [0, 22, 6.5], 1.4, 1.1, white, 5).rod(pose ? [0, 17, 8] : [0, 22, 6.5], head, 1.1, 0.9, white, 5);
      m.ball(head[0], head[1], head[2], 1.7, 1.7, 2.1, white, 6).rod([0, head[1] - 0.3, head[2] + 1.5], [0, head[1] - (pose ? 4 : 1.2), head[2] + 6], 0.6, 0.1, '#e8a020', 4);
    } else if (kind === 'monkey') {
      const fur = '#8a6238', face = '#d9a070', dark = '#4a2e18';
      m.ball(0, 6.6, -1, 4.2, 5.6, 3.8, fur, 8).ball(0, 5.6, 1.2, 2.8, 3.8, 2.2, '#c99a6a', 7);
      for (const k of [-1, 1]) m.rod([k * 3, 9, 0], [k * 3.6, 2, 3.6], 1.3, 0.9, fur, 5).rod([k * 2.6, 3, -1], [k * 4.4, 1, 3], 1.6, 1, dark, 5);
      const turn = pose ? 2.4 : 0;
      m.ball(turn * 0.5, 14, 0.4, 3.1, 3, 3, fur, 8).ball(turn, 13.4, 2.6, 2, 2, 1.4, face, 7).ball(turn * 0.5, 17, 0.4, 2.6, 1, 2.6, dark, 6);
      for (const k of [-1, 1]) { m.ball(turn * 0.5 + k * 3.1, 14.6, 0.2, 1.1, 1.3, 0.6, face, 5); m.ball(turn + k * 0.8, 14.1, 3.9, 0.4, 0.4, 0.4, '#140a06', 4); }
      m.rod([0, 3, -4], [3, 1.4, -10], 1, 0.8, fur, 4).rod([3, 1.4, -10], [6.6, 7, -9], 0.8, 0.6, fur, 4).rod([6.6, 7, -9], [5.4, 11, -7], 0.6, 0.4, fur, 4);
    } else {
      const blue = '#1f4f9e', green = '#2f8a5a', gold = '#d8a62e';
      for (const k of [-1.8, 1.8]) m.rod([k, 0, 0], [k * 0.8, 9, -0.6], 0.55, 0.7, '#8a7a5a', 4);
      m.ball(0, 12.5, -1, 4.6, 4.8, 7, blue, 9);
      m.rod([0, 14, 3.6], [0, 23, 6.4], 2.2, 1.1, blue, 7).ball(0, 24, 7, 1.9, 1.8, 2.2, blue, 7).rod([0, 23.6, 8.6], [0, 22.8, 11.4], 0.7, 0.1, '#c9bfa8', 4);
      for (let i = -1; i <= 1; i++) { m.rod([0, 25.6, 6.6], [i * 1.6, 30, 5.8], 0.18, 0.18, '#140a06', 3); m.ball(i * 1.6, 30.3, 5.8, 0.8, 0.8, 0.8, blue, 4); }
      if (pose) {
        /* the train raised and spread, every feather with its eye */
        for (let i = 0; i <= 16; i++) {
          const a = -0.12 + i / 16 * 3.38, b = a + 0.2, R = 27, tip = (t, k) => [Math.cos(t) * R * k, 11 + Math.sin(t) * R * k, -6 - Math.sin(t) * 3];
          m.tri([0, 11, -5], tip(a, 1), tip(b, 1), i % 2 ? green : '#3a9c4c', 4);
          const e = tip(a + 0.1, 0.8); m.ball(e[0], e[1], e[2] + 0.7, 2.1, 2.3, 0.6, gold, 6); m.ball(e[0], e[1], e[2] + 1.3, 1.1, 1.2, 0.5, blue, 5);
          const f = tip(a + 0.05, 0.54); m.ball(f[0], f[1], f[2] + 0.6, 1.2, 1.3, 0.4, gold, 5);
        }
      } else {
        for (let i = -2; i <= 2; i++) m.tri([i * 0.9, 13.6, -6], [i * 4.2 - 1.6, 4 + Math.abs(i), -30 + Math.abs(i) * 3], [i * 4.2 + 1.6, 4 + Math.abs(i), -30 + Math.abs(i) * 3], i % 2 ? green : '#3a9c4c', 4);
        for (let i = -1; i <= 1; i++) m.ball(i * 4, 5.6, -28 + Math.abs(i) * 3, 1.5, 0.8, 1.9, gold, 5);
      }
    }
    return m;
  },
};
