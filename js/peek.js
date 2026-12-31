'use strict';
/* Whatever is clicked, a house, a beast, a fighter or a heap of goods, is shown in the map box:
   its picture sweeps in with its name, and the map comes back when nothing is chosen. */
const Peek = {
  key: null, sub: null, shut: null, good: null, was: '', t0: 0, frames: [], n: 0, flash: null,
  W: 400, H: 328,

  init() {
    /* the goods along the top of the bench, and the mustering tiles */
    document.addEventListener('click', (e) => {
      const g = e.target.closest && e.target.closest('#goods [data-g]');
      if (g) { this.good = g.dataset.g; this.shut = null; }
      const u = e.target.closest && e.target.closest('#tiles [data-act="train"]');
      if (u) { this.flash = { k: u.dataset.k, until: performance.now() + 3500 }; this.shut = null; }
    }, true);
  },

  /* what is being looked at just now */
  subject(S, view, now) {
    const sel = [view.selB, view.selA, [...view.sel].join(), view.build].join('|');
    if (sel !== this.was) {
      /* a fresh choice on the land puts the goods out of mind */
      const store = view.selB && (S.C.byId.get(view.selB) || {}).type === 'store';
      if (!store && (view.selB || view.selA || view.sel.size || view.build)) this.good = null;
      else if (!sel.replace(/\|/g, '')) this.good = null;
      this.was = sel; this.shut = null;
    }
    if (this.good) return { key: 'g:' + this.good, good: this.good };
    if (view.build) return { key: 'h:' + view.build, type: view.build };
    if (this.flash && now < this.flash.until) return { key: 'u:' + this.flash.k, unit: Sim.kindOf(S, this.flash.k, 0), n: 1 };
    const b = view.selB && S.C.byId.get(view.selB);
    if (b) return { key: 'b:' + b.id, type: b.type, b };
    if (view.selA) { const a = Game.animals().find((q) => q.id === view.selA); if (a) return { key: 'a:' + a.id, animal: a.kind }; }
    if (view.sel.size) {
      const count = {};
      for (const u of S.units) if (view.sel.has(u.id)) { const seen = Sim.shownAs(S, u); count[seen] = (count[seen] || 0) + 1; }
      const k = Object.keys(count).sort((a, z) => count[z] - count[a])[0];
      if (k) return { key: 'u:' + k, unit: k, n: count[k] };
    }
    return null;
  },

  tick(S, view, now) {
    const el = $('peek');
    if (!el) return;
    const on = !Game.inMenu && !S.over && $('screen').classList.contains('hidden') && $('mapbox').offsetParent !== null;
    const sub = on ? this.subject(S, view, now) : null;
    if (!sub || sub.key === this.shut) { if (this.key) { this.key = null; el.classList.add('hidden'); } return; }
    if (sub.key !== this.key) {
      this.key = sub.key; this.t0 = now; this.n = 0;
      this.frames = this.shoot(S, sub);
      el.classList.remove('hidden');
      /* an opened event card would hide the picture */
      if (Cinema.state === 'card') Cinema.fold();
    }
    this.sub = sub;
    const t = (now - this.t0) / 1000;
    if (t < 1.3 || this.n++ % 4 === 0) this.draw(el.querySelector('canvas'), sub, t);
    const name = this.name(S, sub), label = el.querySelector('b');
    if (label.textContent !== name) label.textContent = name;
  },

  close() { this.shut = this.key; },

  name(S, sub) {
    if (sub.good) return tr(GOODS[sub.good].n) + ' · ' + Math.floor(S.res[sub.good]);
    if (sub.type) return tr(BUILDINGS[sub.type].n);
    if (sub.animal) return ts('an_' + sub.animal);
    return tr(UNITS[sub.unit].n) + (sub.n > 1 ? ' × ' + sub.n : '');
  },

  /* ---------------- the pictures of the thing itself ---------------- */
  blank(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; },

  shoot(S, sub) {
    try { return this.shoot3(S, sub); }
    catch (e) { console.warn('peek', e); return []; }
  },

  building(sub) { return sub.good ? Deck.MAKER[sub.good] || 'store' : sub.type; },

  shoot3(S, sub) {
    /* a man or beast that the sheets have painted is shown so; it may still be decoding, so the canvas fills in by itself */
    const painted = sub.unit ? 'u_' + sub.unit : sub.animal ? 'a_' + ({ wild: 'wildel' }[sub.animal] || sub.animal) : null;
    if (painted && CARDS.cards[painted]) {
      const c = this.blank(this.W / 2, this.H / 2);
      Render.card(c, painted, 0.94);
      return [c];
    }
    const pic = (mesh, tall, round) => GL3.picture(mesh, this.W / 2, this.H / 2, tall, round);
    const type = this.building(sub);
    if (type) {
      const v = sub.b ? Render.variant(S, sub.b) : type === 'garden' ? 'areca' : type === 'house' ? 'a' : type === 'tower' ? '1' : '';
      return [pic(Render.bmesh(type, v), Models.TALL[type], BUILDINGS[type].size * T * 0.56)];
    }
    if (sub.unit) {
      const k = sub.unit, big = k === 'elephant', mount = UNITS[k].mount || k === 'king', round = big ? 46 : mount ? 28 : k === 'cannon' || k === 'gingal' || k === 'mortar' || k === 'relic' ? 30 : 15;
      return [0, 1, 0, 2].map((p) => pic(Render.umesh(k, p), big ? 72 : k === 'king' ? 94 : mount ? 64 : 42, k === 'king' ? 44 : round));
    }
    const k = sub.animal;
    if (k === 'deer' || k === 'sambar' || k === 'boar') {
      const size = { deer: [40, 21], sambar: [50, 25], boar: [27, 20] }[k];
      return [0, 0, 1, 1].map((p) => pic(GL3.mesh('beast:' + k + p, (m) => Models.beast(m, k, p)), size[0], size[1]));
    }
    if (k === 'buffalo') return [pic(GL3.mesh('buffalo', (m) => Models.buffalo(m)), 34, 24)];
    if (k === 'bullock') return [pic(GL3.mesh('peek:bullock', (m) => Models.bullock(m, '#8a6a4a', true)), 32, 24)];
    const cloth = k === 'perahera' ? '#6a2a78' : k === 'tusker' ? '#a8202a' : null;
    return [0.22, 0, -0.22, 0].map((s, i) => pic(GL3.mesh('peek:ele' + k + i, (m) => Models.elephant(m, s, cloth)), 62, 36));
  },

  /* ---------------- the sweep that brings it in ---------------- */
  draw(cv, sub, t) {
    const g = cv.getContext('2d'), W = this.W, H = this.H;
    const [top, low, ground] = sub.animal ? ['#1f4a3a', '#9ac48a', '#35561f'] : sub.unit ? ['#4a140c', '#e2a04a', '#6a4222'] : sub.good ? ['#5a3410', '#f0d287', '#7a5a2a'] : ['#2f5f8f', '#f6d99a', '#55762c'];
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, top); sky.addColorStop(0.72, low); sky.addColorStop(0.73, ground); sky.addColorStop(1, '#1c220c');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    /* light fans out behind it */
    g.save(); g.translate(W / 2, H * 0.5); g.rotate(t * 0.25);
    g.fillStyle = 'rgba(255,238,170,' + (0.1 + 0.22 * Math.max(0, 1 - t / 1.2)) + ')';
    for (let i = 0; i < 12; i++) { g.rotate(0.5236); g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, -300); g.lineTo(30, -300); g.fill(); }
    g.restore();
    const halo = g.createRadialGradient(W / 2, H * 0.5, 10, W / 2, H * 0.5, 190);
    halo.addColorStop(0, 'rgba(255,240,190,.55)'); halo.addColorStop(1, 'rgba(255,240,190,0)');
    g.fillStyle = halo; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(12,16,4,.4)'; g.beginPath(); g.ellipse(W / 2, H * 0.76, 130, 22, 0, 0, 6.2832); g.fill();
    const pic = this.frames[Math.floor(t * 3.2) % (this.frames.length || 1)];
    if (pic) {
      const e = 1 - Math.pow(1 - Math.min(1, t / 0.7), 3), s = 1.6 - 0.6 * e + (e === 1 ? Math.sin(t * 1.7) * 0.012 : 0);
      g.globalAlpha = Math.min(1, t / 0.3);
      g.drawImage(pic, W / 2 - W * s / 2, H * 0.47 - H * s / 2, W * s, H * s);
      g.globalAlpha = 1;
    }
    if (t < 0.3) { g.fillStyle = 'rgba(255,250,225,' + 0.75 * (1 - t / 0.3) + ')'; g.fillRect(0, 0, W, H); }
  },
};
