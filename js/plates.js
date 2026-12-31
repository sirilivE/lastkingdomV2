'use strict';
/* The pictures that go with the telling. What happens at court is told over the painting of the
   king; everything else is a little stage set with the game's own houses, people and beasts, and
   then washed like a painting. */
const Plates = {
  W: 960, H: 540, court: null, king: null, done: new Map(),

  load() {
    this.court = new Image(); this.court.src = 'art/court.webp';
    this.king = new Image(); this.king.src = 'art/king.webp';
  },

  /* a part of a painting, filling the canvas; it waits for the picture if it is still coming */
  photo(cv, img, box, wash) {
    const put = () => {
      const g = cv.getContext('2d'), [x, y, w, h] = box || [0, 0, img.naturalWidth, img.naturalHeight];
      const k = Math.max(cv.width / w, cv.height / h), sw = cv.width / k, sh = cv.height / k;
      g.drawImage(img, x + (w - sw) / 2, y + (h - sh) / 2, sw, sh, 0, 0, cv.width, cv.height);
      if (wash) { g.globalCompositeOperation = 'multiply'; g.fillStyle = wash; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over'; }
    };
    if (img.complete && img.naturalWidth) put(); else img.addEventListener('load', put, { once: true });
  },

  /* the king's face, for the places that show who is speaking */
  face(cv) { this.photo(cv, this.king, [152, 28, 192, 192]); },

  draw(cv, kind) {
    if (kind === 'court') return this.photo(cv, this.court);
    if (kind === 'plot') return this.photo(cv, this.court, null, '#6a5a9a');
    if (!GL3.ok || !this.SETS[kind]) return this.flat(cv, kind);
    let pic = this.done.get(kind);
    if (!pic) { pic = this.compose(kind); this.done.set(kind, pic); if (this.done.size > 6) this.done.delete(this.done.keys().next().value); }
    cv.getContext('2d').drawImage(pic, 0, 0, cv.width, cv.height);
  },

  /* where there is no scene to set up: the painted picture, set high enough to stand clear of the words */
  flat(cv, kind) {
    const a = document.createElement('canvas'); a.width = 720; a.height = 270;
    Story.paint(a, kind);
    const g = cv.getContext('2d'), h = 270 * cv.width / 720, y = Math.round(cv.height * 0.12);
    g.drawImage(a, 0, 0, 720, 1, 0, 0, cv.width, y + 1);
    g.drawImage(a, 0, 269, 720, 1, 0, y + h - 1, cv.width, cv.height - y - h + 1);
    g.drawImage(a, 0, y, cv.width, h);
  },

  /* ---------------- the stage ---------------- */
  /* what a set may put on it */
  stage(m, rand) {
    const at = (x, z, yaw, f) => { m.push(x, 0, z, yaw || 0); f(); m.pop(); };
    return {
      m, rand, at,
      house: (type, x, z, yaw, v) => at(x, z, yaw, () => Models.building(m, type, v === undefined ? (type === 'house' ? 'a' : '') : v, rand)),
      man: (look, x, z, yaw, pose, s, y) => { m.push(x, y || 0, z, yaw || 0); if (look === 'king') Models.king(m, pose || 0, false, s || 1); else Models.person(m, typeof look === 'string' ? Models.LOOKS[look] : look, pose || 0, s || 0.95); m.pop(); },
      tree: (kind, x, z, s) => Models.tree(m, kind, x, z, s || 1, rand),
      elephant: (x, z, yaw, cloth, s) => { m.push(x, 0, z, yaw || 0, 0, 0, s || 1.05); Models.elephant(m, 0.2 - rand() * 0.4, cloth, 0); m.pop(); },
      ox: (x, z, yaw, packed) => { m.push(x, 0, z, yaw || 0, 0, 0, 1.25); Models.bullock(m, '#8a6a4a', packed !== false); m.pop(); },
      rock: (x, z, s) => Models.rock(m, x, 0, z, s),
      fire: (x, z) => Models.fire(m, x, z),
      ghost: (kind, x, z, yaw, s) => { m.push(x, 6, z, yaw || 0, 0, 0, s || 1); Models.ghost(m, kind, 0); m.pop(); },
      flag: (x, z, british) => {
        m.cyl(x, 0, z, 1.6, 1.2, 92, '#5a3a1c', 6).ball(x, 94, z, 2.6, 2.6, 2.6, '#f2c84a', 6);
        if (british) { m.box(x + 19, 68, z, 36, 22, 1, '#1d2a66').box(x + 19, 77, z + 0.4, 36, 4, 1, '#f2efe6').box(x + 19, 68, z + 0.5, 4, 22, 1, '#f2efe6').box(x + 19, 78, z + 0.8, 36, 2, 1, '#c01f1f').box(x + 19, 68, z + 0.9, 2, 22, 1, '#c01f1f'); }
        else m.flag(x + 1.4, 66, z, 42, 25, 1);
      },
      /* earth and grass, never the grain a brown colour would pick by itself */
      ground: (col) => { m.mat = /^#[0-9a-f]{2}[89a-f]/i.test(col) && parseInt(col.slice(3, 5), 16) > parseInt(col.slice(1, 3), 16) ? Textures.GRASS : Textures.EARTH; m.box(0, -6, 30, 2600, 6, 1300, col); m.mat = null; },
      road: (w, col) => m.box(0, 0, 0, 2000, 0.8, w || 90, col || '#b08a5c'),
      water: (x, z, w, d) => { m.quad([x - w / 2, 1.4, z - d / 2], [x - w / 2, 1.4, z + d / 2], [x + w / 2, 1.4, z + d / 2], [x + w / 2, 1.4, z - d / 2], '#3f7f8c', 1); },
      dead: (x, z, s) => { const c = '#6a5440'; m.rod([x, 0, z], [x + 3 * s, 44 * s, z], 4 * s, 2 * s, c, 6); for (const [dx, dy, dz] of [[-20, 66, 3], [22, 70, -4], [-6, 80, -12], [12, 58, 12]]) m.rod([x + 2 * s, 40 * s, z], [x + dx * s, dy * s, z + dz * s], 1.8 * s, 0.4 * s, c, 5); },
      pot: (x, z) => m.ball(x, 5, z, 5.4, 5, 5.4, '#a8572c', 7).cyl(x, 8.6, z, 2.6, 3.4, 3, '#7a3a18', 7),
    };
  },

  SETS: {
    village: { time: 'morning', make(P) {
      P.house('house', -150, -90, 0.3, 'a'); P.house('house', 120, -110, -0.4, 'b'); P.house('granary', -20, -170, 0.1); P.house('paddy', -165, 70, 0.05, 'young'); P.house('house', 185, -10, -0.8, 'c');
      P.tree('coconut', -240, -80, 1.25); P.tree('areca', -95, -150, 1.2); P.tree('jak', 70, -200, 1.2); P.tree('banana', 185, -90, 1); P.tree('coconut', 250, -150, 1.1);
      P.man('woman', -30, 40, 0.5, 1); P.man('load', 30, 0, -1.4, 2); P.man('man', 80, 55, -0.5); P.man('woman', 115, 30, -0.9, 2); P.man('man', -105, 10, 1.3, 1); P.pot(60, 80); P.pot(72, 86); } },
    perahera: { time: 'dusk', road: true, make(P) {
      P.house('palace', 0, -250, 0, 'octagon');
      P.elephant(-20, -5, 1.5708, '#8a1f26', 1.25); P.elephant(-170, -25, 1.5708, '#6a2a78'); P.elephant(140, 10, 1.5708, '#2a5a7a', 0.95);
      P.m.box(-24, 76, -5, 26, 4, 24, '#e6b43e').cyl(-24, 80, -5, 13, 1, 18, '#f2c84a', 8).ball(-24, 100, -5, 3, 4, 3, '#ffe9a0', 6, 2);
      for (let i = 0; i < 4; i++) P.man('drum', 90 + i * 34, 45 + (i % 2) * 12, 1.57, 3);
      for (let i = 0; i < 4; i++) P.man('dancer', -240 + i * 36, 52 - (i % 2) * 14, 1.57, 3);
      for (let i = 0; i < 6; i++) { P.man('torch', -260 + i * 100, -48, 1.57, 1 + (i % 2)); P.fire(-253 + i * 100, -40); }
      for (let i = 0; i < 9; i++) P.man(i % 3 ? 'man' : 'woman', -260 + i * 66, 110 + (i % 3) * 10, 3.14 - 0.3 + P.rand() * 0.6);
      P.tree('coconut', -300, -130, 1.3); P.tree('coconut', 290, -140, 1.2); } },
    drought: { time: 'noon', ground: '#a8875a', bare: true, make(P) {
      P.house('paddy', -90, 30, 0, 'dry'); P.house('paddy', 110, -30, 0.05, 'dry'); P.house('house', -190, -130, 0.4, 'a'); P.house('house', 190, -140, -0.3, 'c');
      P.dead(-20, -130, 1.3); P.dead(250, 20, 0.9); P.dead(-260, 40, 1);
      P.man('man', -15, 70, 0.3); P.man('woman', 25, 80, -0.2); P.man('man', 190, 70, -0.9); P.pot(45, 92); P.pot(8, 96);
      for (const [x, z] of [[-150, 110], [90, 120], [210, -10], [-230, -40]]) P.rock(x, z, 0.5 + P.rand() * 0.5); } },
    rain: { time: 'wet', make(P) {
      P.house('tank', -90, -60, 0); P.house('paddy', 80, 40, 0, 'young'); P.house('paddy', 160, 40, 0, 'young'); P.house('house', 150, -110, -0.4, 'a'); P.house('house', -230, -90, 0.5, 'b');
      P.tree('coconut', -230, 40, 1.2); P.tree('kumbuk', 40, -170, 1.4); P.tree('areca', 240, -40, 1.2); P.tree('banana', -150, -150, 1.1);
      P.man('man', 20, 90, 0.2, 1); P.man('woman', -20, 75, 0.7, 2); P.man('man', 120, 100, -0.6); P.ox(-120, 80, 1.3, false); } },
    road: { time: 'morning', road: true, make(P) {
      for (let i = 0; i < 4; i++) P.ox(-170 + i * 90, (i % 2) * 14 - 8, 1.5708);
      for (let i = 0; i < 4; i++) P.man(i % 2 ? 'trader' : 'load', -125 + i * 90, 26, 1.5708, 1 + (i % 2));
      P.house('ambalama', 190, -110, -0.3); P.man('man', 170, -60, 0.2);
      P.tree('na', -220, -120, 1.3); P.tree('bamboo', -90, -150, 1.2); P.tree('kithul', 30, -170, 1.3); P.tree('mango', 90, -130, 1.1); P.tree('coconut', 270, -60, 1.2); P.tree('treefern', -260, 90, 1);
      for (const [x, z] of [[-60, 90], [140, 100], [250, 70]]) P.rock(x, z, 0.7); } },
    night: { time: 'night', make(P) {
      P.house('house', -130, -80, 0.3, 'a'); P.house('house', 150, -100, -0.4, 'b'); P.tree('coconut', -250, -60, 1.3); P.tree('areca', 40, -170, 1.3); P.tree('coconut', 260, -20, 1.2); P.tree('banana', -190, 10, 1);
      P.man('kattadiya', -30, 60, 0.9, 3, 1.05); P.fire(-12, 66); P.man('drum', -85, 80, 1.2, 3); P.man('man', -150, 60, 1.1); P.man('woman', -185, 80, 1.3); P.fire(40, 75); },
      lamps: [[-12, 24, 66, 190], [40, 18, 75, 150], [60, 50, -45, 90], [-130, 20, -50, 80]], spirit: [70, 50, -45, 0.8] },
    march: { time: 'noon', road: true, make(P) {
      for (let i = 0; i < 6; i++) for (const z of [-14, 16]) P.man(i % 3 === 2 ? 'sepoy' : 'redcoat', -60 + i * 40, z, -1.5708, 1 + ((i + (z > 0)) % 2));
      P.man('officer', -108, 2, -1.5708, 1, 1.05); P.flag(-85, -34, true);
      for (let i = 0; i < 3; i++) P.man('load', 190 + i * 34, 0, -1.5708, 1 + (i % 2));
      P.tree('kumbuk', -240, -130, 1.4); P.tree('coconut', -170, -90, 1.2); P.tree('mango', 60, -150, 1.3); P.tree('kithul', 180, -130, 1.3); P.tree('bamboo', 270, -80, 1.2); P.tree('treefern', -250, 100, 1.1);
      for (const [x, z] of [[-130, 110], [100, 120]]) P.rock(x, z, 0.8); } },
    lamps: { time: 'evening', make(P) {
      P.house('devale', 0, -90, 0); P.house('house', -200, -100, 0.4, 'b'); P.house('house', 210, -100, -0.4, 'b'); P.tree('bo', 140, -170, 1.3); P.tree('coconut', -260, -10, 1.2); P.tree('areca', 260, 0, 1.2);
      for (let i = 0; i < 9; i++) { const x = -150 + i * 37, z = 45 + (i % 2) * 22; P.man(i % 3 === 0 ? 'monk' : i % 2 ? 'woman' : 'man', x, z, 3.14 + (x / 500)); P.m.ball(x + 7, 20, z - 10, 2, 3, 2, '#ffd86a', 5, 2); }
      for (let i = 0; i < 11; i++) P.m.ball(-125 + i * 25, 3, -12, 2.2, 3.4, 2.2, '#ffd86a', 5, 2); },
      lamps: [[-90, 14, -5, 130], [0, 14, -5, 160], [90, 14, -5, 130], [0, 24, 55, 140]] },
    angam: { time: 'morning', ground: '#9a8458', make(P) {
      P.house('angam', -20, -130, 0); P.tree('jak', -220, -100, 1.3); P.tree('coconut', 210, -120, 1.2); P.tree('mango', 130, -170, 1.2);
      P.man('angam', -40, 40, 1.45, 3, 1.25); P.man('angam', 45, 40, -1.45, 4, 1.25); P.man('leader', 0, -35, 0, 0, 1.05);
      for (let i = 0; i < 5; i++) { P.man('angam', -190 + i * 12, -10 + i * 26, 1.3, 6); P.man('angam', 190 - i * 12, -10 + i * 26, -1.3, 6); }
      P.man('king', -130, -60, 0.6, 0, 1.05); } },
    war: { time: 'dusk', ground: '#7a7a40', smoke: [[60, 20, -90, 16, '226,218,206'], [45, 20, -10, 16, '226,218,206'], [50, 20, 60, 16, '226,218,206']], make(P) {
      for (let i = 0; i < 5; i++) { P.man('spear', -70 - (i % 2) * 34, -80 + i * 38, 1.5708, i % 2 ? 3 : 6); P.man('swordsman', -145 - (i % 2) * 20, -70 + i * 38, 1.5708, i % 2 ? 4 : 1); }
      for (let i = 0; i < 6; i++) { P.man('redcoat', 80, -95 + i * 36, -1.5708, i % 3 === 0 ? 3 : 4); P.man('redcoat', 122, -80 + i * 36, -1.5708, 6); }
      P.man('officer', 170, 40, -1.5708, 0, 1.05); P.flag(-190, -90); P.flag(190, -80, true); P.man('leader', -200, 20, 1.57, 3, 1.1);
      P.tree('kumbuk', -270, -130, 1.3); P.tree('coconut', 260, -150, 1.2); P.tree('mango', -20, -190, 1.3); for (const [x, z] of [[-10, 100], [40, -130]]) P.rock(x, z, 0.8); } },
    battle: { time: 'morning', road: true, ground: '#5a7034', make(P) {
      for (let i = 0; i < 6; i++) P.man(i % 3 ? 'redcoat' : 'sepoy', -90 + i * 40, (i % 2) * 24 - 12, -1.5708, i % 3 === 0 ? 4 : 2);
      for (let i = 0; i < 5; i++) P.man('archer', -150 + i * 62, -92 - (i % 2) * 20, 0.15, i % 2 ? 4 : 3, 1.05);
      for (let i = 0; i < 4; i++) P.man(i % 2 ? 'angam' : 'spear', -130 + i * 85, 90 + (i % 2) * 14, 3.14, i % 2 ? 3 : 4, 1.05);
      for (let i = 0; i < 14; i++) { const x = -300 + i * 46, back = i % 2; P.tree(['kumbuk', 'bamboo', 'kithul', 'mango', 'treefern', 'na', 'jak'][i % 7], x, back ? -170 : -135, 1.1 + P.rand() * 0.4); }
      P.tree('treefern', -240, 80, 1.3); P.tree('bamboo', 230, 90, 1.1); for (const [x, z] of [[-190, -60], [170, -70], [20, 120]]) P.rock(x, z, 1); } },
    fort: { time: 'evening', ground: '#8a8458', make(P) {
      for (const x of [-180, -108, 108, 180]) P.house('wall', x, -70, 0); P.house('gate', 0, -70, 0); P.house('tower', -250, -70, 0, '1'); P.house('tower', 250, -70, 0, '1');
      P.flag(30, -110, true); P.man('redcoat', -45, 10, 0, 6); P.man('redcoat', 45, 10, 0, 6); P.man('sepoy', -130, 30, 0.4, 1); P.man('officer', 110, 45, -0.5, 0, 1.05);
      for (let i = 0; i < 4; i++) P.man(i % 2 ? 'archer' : 'spear', -230 + i * 26, 110 - i * 12, 2.6, 6);
      P.tree('coconut', -290, 40, 1.3); P.tree('coconut', 290, -20, 1.2); P.tree('areca', 100, -170, 1.3); for (const [x, z] of [[170, 100], [200, 80]]) P.rock(x, z, 1); } },
    lake: { time: 'evening', make(P) {
      P.water(0, 5, 1400, 170); P.house('palace', 40, -200, 0, 'octagon');
      for (let i = 0; i < 6; i++) P.man('load', -250 + i * 40, 112 - (i % 2) * 8, 1.9, 1 + (i % 2), 1.05);
      P.man('man', 45, 106, 2.6); P.man('leader', 95, 102, 3.0, 0, 1.1); P.man('king', 135, 108, 3.4, 0, 1.2);
      P.tree('coconut', -260, -120, 1.3); P.tree('bo', 230, -160, 1.3); P.tree('coconut', 300, -70, 1.1); P.tree('mango', -180, -190, 1.3); } },
    uprising: { time: 'fire', ground: '#7a6438', make(P) {
      P.house('palace', 0, -190, 0, 'walauwa'); P.flag(-150, -40); P.flag(130, -60);
      P.man('leader', 0, 0, 0, 3, 1.3, 10); P.m.box(0, 0, 0, 40, 10, 30, '#8a8470');
      for (let i = 0; i < 22; i++) { const x = -250 + (i % 11) * 50 + (i > 10 ? 22 : 0), z = 55 + (i > 10 ? 48 : 0) + P.rand() * 14, k = ['rebel', 'spear', 'torch', 'rebel', 'man', 'archer'][i % 6]; P.man(k, x, z, 3.14 - x / 320, i % 3 === 0 ? 3 : 0); if (k === 'torch') P.fire(x + 8, z - 4); }
      P.tree('coconut', -270, -110, 1.3); P.tree('kithul', 260, -100, 1.3); },
      lamps: [[-150, 40, 60, 170], [0, 40, 40, 190], [150, 40, 70, 170]] },
    ash: { time: 'grey', ground: '#5a5048', make(P) {
      const burnt = (x, z, yaw) => { P.m.push(x, 0, z, yaw); P.m.box(0, 0, 0, 34, 4, 30, '#3a3430'); for (const [a, b, h] of [[-12, -10, 24], [12, -10, 14], [-12, 10, 9], [12, 10, 19]]) P.m.box(a, 4, b, 3, h, 3, '#1c1612'); P.m.box(0, 4, -10, 26, 7, 3, '#2a2420').rod([-14, 25, -10], [14, 6, 8], 1.6, 1.6, '#1c1612', 4); P.m.pop(); };
      burnt(-150, -80, 0.3); burnt(-30, -140, 0.1); burnt(140, -90, -0.4); burnt(200, 30, -0.9);
      P.dead(-250, -40, 1.2); P.dead(70, -180, 1.4); P.man('woman', -50, 50, 0.3); P.man('man', -10, 65, -0.2); P.man('monk', 45, 55, -0.4); P.man('redcoat', 160, 100, -1.9, 1); P.man('redcoat', 200, 90, -1.9, 2);
      P.fire(-150, -70); P.fire(140, -80); },
      bare: true, smoke: [[-150, 25, -80, 26, '176,164,152'], [-30, 20, -140, 22, '150,140,130'], [140, 25, -90, 28, '176,164,152']],
      lamps: [[-150, 20, -60, 120], [140, 20, -70, 120]] },
    fall: { time: 'fire', ground: '#8a7a52', make(P) {
      P.house('palace', 0, -170, 0, 'octagon'); P.flag(-60, -40, true);
      for (let i = 0; i < 9; i++) P.man('redcoat', -190 + i * 34, 35, 3.14, i % 4 === 0 ? 0 : 6);
      for (let i = 0; i < 9; i++) P.man(i % 3 ? 'redcoat' : 'sepoy', -175 + i * 34, 75, 3.14, 1 + (i % 2));
      P.man('officer', 150, -10, 2.7, 0, 1.1); P.man('officer', -20, -25, 3.14, 0, 1.05);
      P.tree('coconut', -250, -100, 1.3); P.tree('bo', 240, -140, 1.3); P.fire(-190, -180); },
      lamps: [[-190, 60, -200, 170]], smoke: [[-190, 30, -190, 36, '128,96,86'], [170, 40, -220, 30, '150,112,96']] },
    dawn: { time: 'dawn', make(P) {
      P.house('palace', 0, -140, 0, 'octagon'); P.flag(-140, -20); P.flag(105, -20);
      P.man('king', 0, -10, 0, 0, 1.25);
      for (let i = 0; i < 6; i++) { P.man('spear', -190 + i * 26, 45 - i * 6, 0.5, 0); P.man('spear', 190 - i * 26, 45 - i * 6, -0.5, 0); }
      for (let i = 0; i < 10; i++) P.man(i % 2 ? 'woman' : 'man', -160 + i * 36, 105 + (i % 3) * 8, 3.14 - 0.25 + P.rand() * 0.5, i % 4 === 0 ? 3 : 0);
      P.tree('coconut', -260, -80, 1.3); P.tree('coconut', 270, -90, 1.2); P.tree('bo', 190, -190, 1.3); P.tree('areca', -190, -170, 1.3); } },
    octagon: { time: 'morning', ground: '#96855a', make(P) {
      P.house('palace', -70, -130, 0); P.water(120, -40, 210, 130);
      /* the eight-sided base rises out of the moat, caged in poles */
      const x = 95, z = -55;
      P.m.cyl(x, 0, z, 46, 44, 26, '#b9b09a', 8).cyl(x, 26, z, 48, 48, 4, '#e4dcc4', 8);
      for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39, px = x + Math.cos(a) * 34, pz = z + Math.sin(a) * 34; P.m.cyl(px, 30, pz, 2.4, 2.4, 30, '#8e5f30', 6); P.m.cyl(x + Math.cos(a) * 58, 0, z + Math.sin(a) * 58, 1.4, 1.4, 86, '#c9a466', 5); P.m.rod([x + Math.cos(a) * 58, 52, z + Math.sin(a) * 58], [x + Math.cos(a + 0.785) * 58, 52, z + Math.sin(a + 0.785) * 58], 1, 1, '#c9a466', 4); }
      P.man('mula', x - 90, z + 90, 0.7, 3, 1.1); P.man('king', x - 130, z + 100, 0.9, 0, 1.15);
      for (let i = 0; i < 5; i++) P.man('load', -210 + i * 46, 100 + (i % 2) * 10, 1.57, 1 + (i % 2), 1.05);
      P.man('man', x - 30, z + 60, 0.4, 3); P.man('man', x + 62, z + 52, -1.0, 4);
      for (let i = 0; i < 6; i++) P.m.rod([150 + i * 7, 4 + (i % 2) * 7, 100], [215 + i * 7, 4 + (i % 2) * 7, 60], 4, 4, '#8a5a2a', 6);
      for (let i = 0; i < 9; i++) P.m.box(-255 + (i % 3) * 19, Math.floor(i / 3) * 11, 40, 17, 10, 17, '#a5a192');
      P.tree('coconut', -250, -100, 1.3); P.tree('mango', 250, -160, 1.4); P.tree('bo', 120, -230, 1.4); } },
  },

  /* the hour of the day: sky above and at the rim, the far hills, and the light on everything */
  HOURS: {
    morning: { sky: ['#5f97c8', '#f3dcae'], hill: ['#7a9aa0', '#4d7458'], sun: [0.45, 0.7, 0.5], sunCol: [0.98, 0.86, 0.62], amb: [0.46, 0.5, 0.6], wash: 'rgba(255,190,90,.20)' },
    noon: { sky: ['#4f8cc8', '#dfe4d8'], hill: ['#8a9ea2', '#66805a'], sun: [0.25, 0.9, 0.35], sunCol: [1.02, 0.94, 0.72], amb: [0.48, 0.5, 0.55], wash: 'rgba(255,214,130,.18)' },
    evening: { sky: ['#4a5f8f', '#f0b070'], hill: ['#6a5a78', '#3d4a40'], sun: [-0.55, 0.42, 0.5], sunCol: [1.0, 0.68, 0.38], amb: [0.42, 0.4, 0.55], wash: 'rgba(255,140,60,.20)' },
    dusk: { sky: ['#33315f', '#e8825a'], hill: ['#5a3f62', '#2f3638'], sun: [-0.6, 0.34, 0.5], sunCol: [0.95, 0.55, 0.32], amb: [0.4, 0.36, 0.55], wash: 'rgba(230,90,50,.20)' },
    dawn: { sky: ['#5a6aa0', '#ffd08a'], hill: ['#8a7490', '#4f6650'], sun: [0.65, 0.36, 0.45], sunCol: [1.05, 0.78, 0.46], amb: [0.46, 0.44, 0.58], wash: 'rgba(255,170,80,.22)', ball: true },
    wet: { sky: ['#4d5866', '#a8b0b0'], hill: ['#6a7880', '#43584c'], sun: [0.2, 0.8, 0.5], sunCol: [0.5, 0.54, 0.6], amb: [0.52, 0.58, 0.68], wash: 'rgba(90,130,170,.18)', rain: true },
    grey: { sky: ['#4a4444', '#b09a86'], hill: ['#6a5c58', '#3c3632'], sun: [0.3, 0.6, 0.4], sunCol: [0.66, 0.56, 0.46], amb: [0.44, 0.42, 0.46], wash: 'rgba(120,80,60,.22)' },
    fire: { sky: ['#24142a', '#d8622a'], hill: ['#4a2430', '#22191c'], sun: [-0.5, 0.4, 0.4], sunCol: [0.85, 0.42, 0.22], amb: [0.36, 0.28, 0.4], wash: 'rgba(230,80,30,.22)' },
    night: { sky: ['#060a22', '#27406a'], hill: ['#142446', '#0a121c'], sun: [0.4, 0.7, -0.3], sunCol: [0.26, 0.34, 0.56], amb: [0.24, 0.28, 0.46], wash: 'rgba(30,50,120,.16)', moon: true, stars: true },
  },

  compose(kind) {
    const set = this.SETS[kind], hour = this.HOURS[set.time], W = this.W, H = this.H;
    let seed = 11; for (const c of kind) seed = (seed * 31 + c.charCodeAt(0)) % 100003;
    const rand = World.rng(seed), m = new Shape(), P = this.stage(m, rand);
    const ground = set.ground || '#6c8a3c';
    P.ground(ground);
    if (set.road) P.road(100);
    /* the ground is never one flat colour: patches and grass */
    for (let i = 0; i < 260; i++) {
      const x = rand() * 900 - 450, z = rand() * 700 - 430;
      if (set.road && Math.abs(z) < 56) continue;
      if (i % 3) m.tri([x - 3, 0, z], [x + 3, 0, z], [x + rand() * 6 - 3, 6 + rand() * 7, z], i % 2 ? '#86a648' : '#b0a050', 3);
      else { m.mat = i % 2 ? Textures.GRASS : Textures.EARTH; m.box(x, -0.4, z, 20 + rand() * 40, 0.7, 14 + rand() * 30, i % 2 ? '#7c9440' : '#9a8450'); m.mat = null; }
    }
    set.make(P);
    /* the edge of the jungle, far off */
    for (let i = 0; i < 40; i++) { const x = -820 + i * 42 + rand() * 30, z = -540 - rand() * 70; if (set.bare) P.dead(x, z, 0.8 + rand() * 0.6); else P.tree(['coconut', 'jak', 'mango', 'kumbuk', 'kithul', 'areca'][Math.floor(rand() * 6)], x, z, 1 + rand() * 0.7); }
    const mesh = GL3.upload(m);
    const lamps = new Float32Array(32);
    (set.lamps || []).slice(0, 8).forEach((l, i) => lamps.set(l, i * 4));
    const cam = { fov: 0.55, aim: [0, 55, -30], eye: [100, 175, 420] };
    const env = { sun: hour.sun, sunCol: hour.sunCol, amb: hour.amb, fog: hour.sky[1], haze: [620, 1900], lamps };
    const big = 1.5, shot = GL3.shot(mesh, Math.round(W * big), Math.round(H * big), cam, env);
    GL3.gl.deleteVertexArray(mesh.vao); GL3.gl.deleteBuffer(mesh.buf);

    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, H * 0.46);
    sky.addColorStop(0, hour.sky[0]); sky.addColorStop(1, hour.sky[1]);
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const orb = (x, y, r, col, halo) => { const q = g.createRadialGradient(x, y, 0, x, y, r * 6); q.addColorStop(0, halo); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r * 6, y - r * 6, r * 12, r * 12); g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    if (hour.stars) for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.3 + rand() * 0.6) + ')'; g.fillRect(rand() * W, rand() * H * 0.3, 1.5, 1.5); }
    if (hour.moon) orb(W * 0.76, H * 0.1, 22, '#f2f4e6', 'rgba(190,210,255,.35)');
    if (hour.ball) orb(W * 0.72, H * 0.17, 30, '#fff0c0', 'rgba(255,200,100,.55)');
    /* two ranges of hills, the farther the paler; the tall one is Sri Pada */
    for (let k = 0; k < 2; k++) {
      g.fillStyle = hour.hill[k]; g.beginPath(); g.moveTo(0, H * 0.5);
      for (let x = 0; x <= W; x += 40) g.lineTo(x, H * (0.15 + k * 0.08) - rand() * 34 + (k === 0 && Math.abs(x - W * 0.3) < 130 ? -(130 - Math.abs(x - W * 0.3)) * 0.6 : 0));
      g.lineTo(W, H * 0.5); g.closePath(); g.fill();
    }
    /* the land itself hides the foot of the hills */
    g.drawImage(shot, 0, 0, W, H);
    /* what a camera of this kind sees of a point on the stage, for things painted on afterwards */
    const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const f = unit(cam.aim.map((v, i) => v - cam.eye[i])), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), lens = H / 2 / Math.tan(cam.fov / 2);
    const seen = (p) => { const d = p.map((v, i) => v - cam.eye[i]), far = dot(d, f); return [W / 2 + dot(d, r) / far * lens, H / 2 - dot(d, u) / far * lens, lens / far]; };
    for (const [x, y, z, size, col] of set.smoke || []) {
      for (let i = 0; i < 9; i++) {
        const [px, py, k] = seen([x + (rand() - 0.5) * size * 2 + i * size * 0.22, y + i * size * 0.55, z]), rad = size * (0.8 + i * 0.22) * k;
        const q = g.createRadialGradient(px, py, 0, px, py, rad);
        q.addColorStop(0, 'rgba(' + col + ',' + (0.5 - i * 0.04) + ')'); q.addColorStop(1, 'rgba(' + col + ',0)');
        g.fillStyle = q; g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      }
    }
    if (set.spirit) { const [x, y, z, size] = set.spirit, [px, py, k] = seen([x, y, z]); Cinema.spirit(g, px, py, size * k, 0.95, 1.3); }
    this.finish(g, W, H, hour, rand);
    return cv;
  },

  /* the washes of a painter: a bloom of light, the colour of the hour, weave of the cloth, dark edges */
  finish(g, W, H, hour, rand) {
    if ('filter' in g) { g.save(); g.filter = 'blur(7px)'; g.globalAlpha = 0.34; g.globalCompositeOperation = 'soft-light'; g.drawImage(g.canvas, 0, 0); g.restore(); }
    g.globalCompositeOperation = 'soft-light'; g.fillStyle = hour.wash; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
    if (hour.rain) { g.strokeStyle = 'rgba(220,232,255,.34)'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 420; i++) { const x = rand() * W, y = rand() * H; g.moveTo(x, y); g.lineTo(x - 7, y + 24); } g.stroke(); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? 'rgba(255,240,200,.07)' : 'rgba(40,20,0,.08)'; g.fillRect(rand() * W, rand() * H, 1 + rand() * 7, 1); }
    const v = g.createRadialGradient(W / 2, H * 0.52, H * 0.4, W / 2, H * 0.52, W * 0.66);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(30,8,0,.62)');
    g.fillStyle = v; g.fillRect(0, 0, W, H);
  },
};
