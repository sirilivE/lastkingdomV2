'use strict';
/* The look of the frame round the game: carved jak-wood and ola-leaf parchment, painted when the page opens,
   and the words that tell the player what to do next. */
const Deck = {
  /* which building makes each thing */
  MAKER: { rice: 'paddy', kurakkan: 'chena', veg: 'vegplot', jak: 'kos', coconut: 'polwatta', fish: 'fishery', meat: 'hunter', cotton: 'cottonfield', cloth: 'loom', wood: 'woodcutter', stone: 'quarry', iron: 'furnace', spear: 'smithy', bow: 'fletcher', sword: 'swordsmith', gun: 'gunsmith', oil: 'sekkuwa', flour: 'mill', areca: 'garden', pepper: 'garden', cardamom: 'garden' },

  paint() {
    const css = document.documentElement.style;
    let seed = 99;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

    /* jak wood: grain, then lotus medallions and a running vine cut into it */
    const [wood, g] = canvas(128, 196);
    const base = g.createLinearGradient(0, 0, 0, 196);
    base.addColorStop(0, '#8a5122'); base.addColorStop(0.5, '#6e3c17'); base.addColorStop(1, '#4a260d');
    g.fillStyle = base; g.fillRect(0, 0, 128, 196);
    for (let i = 0; i < 190; i++) {
      const y = r() * 196, x = r() * 128, len = 20 + r() * 80;
      g.strokeStyle = r() < 0.5 ? 'rgba(40,18,4,.35)' : 'rgba(214,150,80,.2)';
      g.lineWidth = 0.6 + r() * 1.3;
      for (const dx of [0, -128]) { g.beginPath(); g.moveTo(x + dx, y); g.bezierCurveTo(x + dx + len * 0.3, y - 2 + r() * 4, x + dx + len * 0.6, y - 2 + r() * 4, x + dx + len, y); g.stroke(); }
    }
    /* cut a shape: shadow below, light above, the wood itself between */
    const carve = (path, fill) => {
      for (const [dx, dy, col] of [[1.6, 2, 'rgba(25,10,2,.85)'], [-1.1, -1.3, 'rgba(255,205,130,.6)'], [0, 0, fill || '#8b5223']]) { g.save(); g.translate(dx, dy); g.beginPath(); path(); g.fillStyle = col; g.fill(); g.restore(); }
    };
    const petal = (cx, cy, a, len, wide) => () => {
      const ex = cx + Math.cos(a) * len, ey = cy + Math.sin(a) * len, px = -Math.sin(a) * wide, py = Math.cos(a) * wide, mx = cx + Math.cos(a) * len * 0.5, my = cy + Math.sin(a) * len * 0.5;
      g.moveTo(cx, cy); g.quadraticCurveTo(mx + px, my + py, ex, ey); g.quadraticCurveTo(mx - px, my - py, cx, cy);
    };
    const flower = (cx, cy, R) => {
      carve(() => g.arc(cx, cy, R + 5, 0, 7), '#5d3112');
      for (let i = 0; i < 8; i++) carve(petal(cx, cy, i * Math.PI / 4, R, R * 0.42), '#9a5d28');
      for (let i = 0; i < 8; i++) carve(petal(cx, cy, i * Math.PI / 4 + Math.PI / 8, R * 0.62, R * 0.26), '#b07433');
      carve(() => g.arc(cx, cy, R * 0.2, 0, 7), '#d8a62e');
    };
    flower(64, 100, 33);
    for (const y of [34, 166]) {
      for (let i = 0; i < 4; i++) {
        const x = i * 32 + 8, up = i % 2 ? 1 : -1;
        carve(petal(x, y, up * 0.7, 19, 8), '#8f5626');
        carve(petal(x + 16, y, -up * 2.45, 19, 8), '#8f5626');
        carve(() => g.arc(x + 8, y - up * 4, 3.4, 0, 7), '#c08a3c');
      }
    }
    for (const y of [3, 58, 142, 187]) { g.fillStyle = 'rgba(25,10,2,.8)'; g.fillRect(0, y + 2, 128, 3); g.fillStyle = '#c9933f'; g.fillRect(0, y, 128, 2.4); g.fillStyle = 'rgba(255,225,150,.55)'; g.fillRect(0, y - 1, 128, 1); }
    css.setProperty('--wood', 'url(' + wood.toDataURL() + ')');

    /* the leaf the scribe writes on */
    const [leaf, p] = canvas(256, 256);
    p.fillStyle = '#e6cf96'; p.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) {
      const x = r() * 256, y = r() * 256, R = 3 + r() * r() * 34, col = r() < 0.5 ? '150,104,44' : '255,244,206';
      for (const dx of [0, -256, 256]) for (const dy of [0, -256, 256]) {
        const q = p.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, R);
        q.addColorStop(0, 'rgba(' + col + ',.16)'); q.addColorStop(1, 'rgba(' + col + ',0)');
        p.fillStyle = q; p.fillRect(x + dx - R, y + dy - R, R * 2, R * 2);
      }
    }
    for (let i = 0; i < 1500; i++) { p.fillStyle = r() < 0.6 ? 'rgba(110,70,28,.18)' : 'rgba(255,250,224,.3)'; p.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1); }
    css.setProperty('--parch', 'url(' + leaf.toDataURL() + ')');
  },

  /* the buildings the goals in hand still call for */
  wanted(S) {
    const out = new Set(), m = MISSIONS[S.mi];
    m.goals.forEach((g, i) => {
      if (S.goals[i] || (g.s || 1) > S.stage) return;
      if (g.k === 'build') out.add(g.type);
      else if (g.k === 'stock' && this.MAKER[g.g] && Sim.allowed(S, this.MAKER[g.g]) && !Sim.count(S, this.MAKER[g.g])) out.add(this.MAKER[g.g]);
      else if (g.k === 'army') { const U = g.type ? UNITS[g.type] : UNITS.spear; if (U.at && !Sim.count(S, U.at)) out.add(U.at); }
      else if (g.k === 'perahera' && !Sim.count(S, 'devale')) out.add('devale');
      else if (g.k === 'work') { /* works are ordered from the panel */ }
    });
    return out;
  },

  /* one sentence on how to get on with a goal */
  hint(S, g) {
    const build = (type) => {
      const B = BUILDINGS[type], lack = Object.keys(B.cost).filter((q) => S.res[q] < B.cost[q]);
      return ts('h_build', { cat: tr(CATS[B.cat]), name: tr(B.n) }) + (lack.length ? ' ' + ts('h_lack', { list: lack.map((q) => tr(GOODS[q].n) + ' ' + (B.cost[q] - Math.floor(S.res[q]))).join(', ') }) : '');
    };
    switch (g.k) {
      case 'build': return build(g.type);
      case 'stock': {
        const mk = this.MAKER[g.g];
        if (!mk || (!Sim.allowed(S, mk) && !Sim.count(S, mk))) return ts('h_trade', { name: tr(GOODS[g.g].n) });
        return Sim.count(S, mk) ? ts('h_wait', { name: tr(BUILDINGS[mk].n) }) : build(mk);
      }
      case 'army': {
        const k = g.type || 'spear', U = UNITS[k];
        return U.at && !Sim.count(S, U.at) ? build(U.at) : ts('h_train', { name: tr(U.n) });
      }
      case 'perahera': return Sim.count(S, 'devale') ? ts('h_perahera') : build('devale');
      default: return STR['h_' + g.k] ? ts('h_' + g.k) : '';
    }
  },
};
