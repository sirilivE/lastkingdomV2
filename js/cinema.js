'use strict';
/* A sudden trouble is told in the green map box: first a short moving picture of it, drawn here,
   then the card that answers it. The box can be folded away to a slim strip and opened again. */
const Cinema = {
  S: null, born: null, state: 'off', t0: 0, step: 0, frame: 0, warned: false, W: 600, H: 338, LONG: 6.5,

  tick(S, now) {
    const el = $('cinema');
    if (!el) return;
    const O = !Game.inMenu && !S.over && $('screen').classList.contains('hidden') ? S.omen : null;
    if (!O) { if (this.state !== 'off') this.set('off'); this.S = S; return; }
    if (S !== this.S || O.born !== this.born) {
      this.S = S; this.born = O.born; this.step = O.step; this.warned = false; this.t0 = now; this.set('intro');
    }
    /* what the kattadiya found, or time running short, brings a folded box back */
    if (O.step !== this.step) { this.step = O.step; if (this.state === 'min') this.set('card'); }
    if (this.state === 'min' && !this.warned && !O.busy && O.left < 30) { this.warned = true; this.set('card'); }
    if (this.state === 'off') this.set('card'); /* back from a menu */
    /* the picture stays as long as the voice is still telling it */
    if (this.state === 'intro' && now - this.t0 > this.LONG * 1000 && !(Teller.playing && this.telling)) this.set('card');
    this.place(el);
    const D = OMENS[O.k];
    if (this.state === 'min') {
      const strip = el.querySelector('.fstrip'), text = '⚠ ' + tr(D.n) + (O.busy ? ' …' : ' · ' + Math.ceil(O.left) + 's') + ' ▲';
      if (strip.textContent !== text) strip.textContent = text;
      return;
    }
    const t = (now - this.t0) / 1000;
    this.words(el, D, t);
    /* the small picture beside the card need not move so fast */
    if (this.state === 'intro' || this.frame++ % 3 === 0) this.draw(el.querySelector('canvas'), O.k, t);
  },

  set(state) {
    if (state !== 'intro' && this.telling) { this.telling = false; Teller.stop(); }
    this.state = state;
    const el = $('cinema');
    el.className = state === 'off' ? 'hidden' : state;
    document.body.classList.toggle('filming', state === 'intro' || state === 'card');
    document.body.classList.toggle('folded', state === 'min');
    this.frame = 0;
  },
  skip() { if (this.state === 'intro') this.set('card'); },
  fold() { if (this.state !== 'off') this.set('min'); },
  unfold() { if (this.state === 'min') this.set('card'); },

  /* over the map box, or in the corner where the screen is too small to have one */
  place(el) {
    const u = UI.u || 1, m = $('mapbox').getBoundingClientRect(), W = window.innerWidth / u;
    const wide = Math.min(this.state === 'intro' ? 380 : this.state === 'card' ? 300 : 250, W - 8);
    const left = Math.round(Math.max(4, Math.min(W - wide - 4, m.width ? (m.left + m.width / 2) / u - wide / 2 : W - wide - 6)));
    const bottom = m.width && this.state !== 'min' ? 5 : Math.round($('deck').getBoundingClientRect().height / u + 6);
    const key = left + ',' + bottom + ',' + wide;
    if (key === this.at) return;
    this.at = key;
    el.style.left = left + 'px'; el.style.bottom = bottom + 'px'; el.style.width = wide + 'px';
    document.documentElement.style.setProperty('--film-right', (W - left + 8) + 'px');
  },

  words(el, D, t) {
    const title = el.querySelector('.ftitle'), cap = el.querySelector('.fcap');
    const name = tr(D.n), said = this.state === 'intro' ? tr(D.d) : '';
    if (title.textContent !== name) title.textContent = name;
    if (this.state === 'intro' && Teller.has(D.d[1])) {
      /* recorded: the whole of it is shown, and takes colour as it is told */
      if (cap.textContent !== said) { cap.textContent = said; this.telling = true; Teller.say(cap, D.d[1]); }
    } else {
      /* the telling comes a word at a time */
      const parts = said.split(' '), text = parts.slice(0, Math.max(0, Math.floor((t - 1.1) * 4.5))).join(' ');
      if (cap.textContent !== text) cap.textContent = text;
    }
    title.style.opacity = this.state === 'intro' ? Math.max(0, Math.min(1, (t - 0.35) * 2)) : 1;
  },

  /* ---------------- the pictures ---------------- */
  draw(cv, kind, t) {
    const g = cv.getContext('2d'), W = this.W, H = this.H;
    let seed = 41;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.save();
    /* the eye draws slowly in */
    const z = 1 + 0.07 * Math.min(1, t / this.LONG);
    g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
    (this['film_' + kind] || this.film_holman).call(this, g, W, H, t, r);
    g.restore();
    const v = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.62);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)');
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    if (t < 0.6) { g.fillStyle = 'rgba(0,0,0,' + (1 - t / 0.6) + ')'; g.fillRect(0, 0, W, H); }
  },

  sky(g, W, H, top, low) {
    const s = g.createLinearGradient(0, 0, 0, H * 0.75);
    s.addColorStop(0, top); s.addColorStop(1, low);
    g.fillStyle = s; g.fillRect(-30, -30, W + 60, H + 60);
  },
  dot(g, x, y, rad, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, rad, 0, 6.2832); g.fill(); },
  oval(g, x, y, rx, ry, col, turn) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), turn || 0, 0, 6.2832); g.fill(); },
  poly(g, pts, col) { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); },
  glow(g, x, y, rad, col, a) {
    const q = g.createRadialGradient(x, y, 0, x, y, rad);
    q.addColorStop(0, 'rgba(' + col + ',' + a + ')'); q.addColorStop(1, 'rgba(' + col + ',0)');
    g.fillStyle = q; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  },
  hills(g, W, y, rough, col, r) {
    const pts = [[-30, 400]];
    for (let x = -30; x <= W + 60; x += 60) pts.push([x, y - r() * rough]);
    pts.push([W + 60, 400]);
    this.poly(g, pts, col);
  },
  palm(g, x, y, h, lean, col) {
    g.strokeStyle = col; g.lineWidth = h * 0.05; g.lineCap = 'round';
    const tx = x + lean, ty = y - h;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.1, y - h * 0.6, tx, ty); g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785 + 0.2, len = h * 0.42, ex = tx + Math.cos(a) * len + lean * 0.45, ey = ty + Math.sin(a) * len * 0.55 + len * 0.28;
      g.fillStyle = col; g.beginPath(); g.moveTo(tx, ty);
      g.quadraticCurveTo(tx + Math.cos(a) * len * 0.55 + lean * 0.2, ty + Math.sin(a) * len * 0.4 - len * 0.38, ex, ey);
      g.quadraticCurveTo(tx + Math.cos(a) * len * 0.45, ty + Math.sin(a) * len * 0.3 - len * 0.1, tx, ty); g.fill();
    }
  },
  house(g, x, y, s, wall, roof, lamp) {
    this.poly(g, [[x, y], [x, y - 34 * s], [x + 70 * s, y - 34 * s], [x + 70 * s, y]], wall);
    this.poly(g, [[x - 14 * s, y - 30 * s], [x + 35 * s, y - 72 * s], [x + 84 * s, y - 30 * s]], roof);
    if (lamp) { this.glow(g, x + 22 * s, y - 16 * s, 34 * s, '255,176,70', lamp * 0.7); g.fillStyle = 'rgba(255,190,90,' + lamp + ')'; g.fillRect(x + 15 * s, y - 25 * s, 14 * s, 15 * s); }
    g.fillStyle = '#0a0806'; g.fillRect(x + 44 * s, y - 24 * s, 13 * s, 24 * s);
  },
  flicker(t, k) { return 0.72 + 0.18 * Math.sin(t * 11 + k * 3) + 0.1 * Math.sin(t * 23 + k * 7); },
  stars(g, W, H, t, r, n) { for (let i = 0; i < n; i++) this.dot(g, r() * W, r() * H * 0.55, 0.6 + r() * 1.1, 'rgba(235,240,255,' + (0.35 + 0.5 * Math.abs(Math.sin(t * 1.3 + i))) + ')'); },

  /* a thing with no feet: a shroud torn into mist, long black hair over a hollow face, thin long arms */
  spirit(g, x, y, k, a, t) {
    if (a <= 0.01) return;
    g.save(); g.translate(x, y); g.scale(k, k);
    this.glow(g, 0, -34, 96, '170,200,255', a * 0.3);
    const veil = g.createLinearGradient(0, -74, 0, 56);
    veil.addColorStop(0, 'rgba(214,228,248,' + a * 0.9 + ')'); veil.addColorStop(0.55, 'rgba(160,186,220,' + a * 0.55 + ')'); veil.addColorStop(1, 'rgba(120,150,190,0)');
    for (let layer = 0; layer < 2; layer++) {
      const w = layer ? 0.72 : 1, sway = Math.sin(t * 2 + layer * 2) * 6;
      g.fillStyle = veil; g.beginPath(); g.moveTo(-13 * w, -52);
      g.bezierCurveTo(-26 * w, -30, -16 * w, -4, -30 * w + sway, 30);
      for (let i = 0; i <= 8; i++) g.quadraticCurveTo(-30 * w + i * 7.5 * w + sway, 8 + (i % 2) * 8, -27 * w + i * 7.6 * w + sway + Math.sin(t * 3 + i) * 4, 28 + ((i * 5) % 4) * 8);
      g.bezierCurveTo(16 * w, -4, 26 * w, -30, 13 * w, -52);
      g.closePath(); g.fill();
    }
    /* arms reaching, with fingers like roots */
    g.strokeStyle = 'rgba(190,208,232,' + a * 0.85 + ')'; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const d of [-1, 1]) {
      const hx = d * 30 + Math.sin(t * 1.7 + d) * 3, hy = -18 + Math.cos(t * 2.1 + d) * 4;
      g.lineWidth = 5; g.beginPath(); g.moveTo(d * 12, -46); g.quadraticCurveTo(d * 32, -40, hx, hy); g.stroke();
      g.lineWidth = 1.3; for (let f = -2; f <= 2; f++) { g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(hx + d * 3 + f * 3, hy + 6, hx + d * 2 + f * 5, hy + 15 - Math.abs(f) * 2); g.stroke(); }
    }
    /* the face, and the hair that hangs about it */
    this.oval(g, 0, -61, 10, 13.5, 'rgba(176,192,214,' + a * 0.95 + ')');
    this.oval(g, -4, -63, 3.4, 4.2, 'rgba(6,8,18,' + a + ')', 0.3); this.oval(g, 4, -63, 3.4, 4.2, 'rgba(6,8,18,' + a + ')', -0.3);
    for (const d of [-4, 4]) { this.glow(g, d, -62.5, 6, '150,235,255', a * 0.9); this.dot(g, d, -62.5, 0.9, 'rgba(235,255,255,' + a + ')'); }
    this.oval(g, 0, -52.5, 2.4, 4 + Math.sin(t * 3), 'rgba(8,6,14,' + a * 0.92 + ')');
    g.strokeStyle = 'rgba(8,10,18,' + a * 0.92 + ')';
    for (let i = 0; i < 30; i++) {
      const d = i % 2 ? 1 : -1, n = (i >> 1) / 15, from = d * (1 + n * 9);
      g.lineWidth = 2.4 - n * 1.2; g.beginPath(); g.moveTo(from * 0.5, -74 + n * 4);
      g.bezierCurveTo(from * 1.7, -72, d * (9 + n * 8) + Math.sin(t * 2 + i) * 3, -46, d * (7 + n * 17) + Math.sin(t * 1.6 + i * 0.7) * 6, -26 + ((i * 7) % 11) * 3);
      g.stroke();
    }
    g.restore();
  },

  film_holman(g, W, H, t, r) {
    this.sky(g, W, H, '#070c24', '#2a3c62');
    this.stars(g, W, H, t, r, 60);
    this.glow(g, W * 0.8, 62, 90, '200,220,255', 0.35); this.dot(g, W * 0.8, 62, 26, '#eef2ff'); this.dot(g, W * 0.8 - 9, 56, 5, '#cfd6ea'); this.dot(g, W * 0.8 + 8, 70, 3.5, '#cfd6ea');
    this.hills(g, W, H * 0.66, 50, '#16233c', r);
    g.fillStyle = '#0d150f'; g.fillRect(-30, H * 0.72, W + 60, H);
    this.palm(g, 60, H * 0.84, 180, 26 + Math.sin(t * 0.9) * 4, '#05090a'); this.palm(g, W - 50, H * 0.8, 150, -30 + Math.sin(t * 0.8 + 2) * 4, '#05090a');
    this.house(g, 100, H * 0.82, 1.6, '#1b140f', '#100c09', this.flicker(t, 1) * 0.8);
    /* the pale thing that walks by */
    const p = (t * 0.12) % 1, x = W * (0.92 - p * 0.62), y = H * 0.66 + Math.sin(t * 1.6) * 7, a = Math.max(0, Math.min(1, p * 5, (1 - p) * 4)) * (0.8 + 0.16 * Math.sin(t * 7) * Math.sin(t * 2.3));
    this.spirit(g, x, y, 1.25, a, t);
    for (let i = 0; i < 12; i++) this.glow(g, r() * W + Math.sin(t + i) * 18, H * (0.6 + r() * 0.34) + Math.cos(t * 1.4 + i) * 10, 6, '220,255,120', Math.max(0, Math.sin(t * 2.4 + i * 1.7)));
  },

  film_avathara(g, W, H, t, r) {
    this.sky(g, W, H, '#050b10', '#173433');
    this.stars(g, W, H, t, r, 30);
    this.hills(g, W, H * 0.62, 60, '#0d1d1e', r);
    g.fillStyle = '#10130c'; g.fillRect(-30, H * 0.74, W + 60, H);
    /* what stands behind the stones */
    const x = W * 0.55, rise = Math.min(1, t / 3), y = H * (0.9 - 0.36 * rise);
    this.glow(g, x, y - 20, 130, '90,240,190', 0.16 + 0.05 * Math.sin(t * 5));
    g.fillStyle = 'rgba(3,6,8,.93)'; g.beginPath(); g.moveTo(x - 62, H);
    for (let i = 0; i <= 10; i++) g.lineTo(x - 56 + i * 3 + Math.sin(t * 3 + i * 1.7) * 7, H * 0.95 - i * (H * 0.95 - y + 46) / 10);
    for (let i = 10; i >= 0; i--) g.lineTo(x + 56 - i * 3 + Math.sin(t * 2.6 + i * 2.3) * 7, H * 0.95 - i * (H * 0.95 - y + 46) / 10);
    g.lineTo(x + 62, H); g.fill();
    const blink = t % 2.9 < 0.12 ? 0 : 1;
    for (const k of [-1, 1]) { this.glow(g, x + k * 13, y - 26, 20, '255,110,40', 0.75 * blink); this.oval(g, x + k * 13, y - 26, 7, 3.4 * blink, '#ffd070', k * 0.3); }
    for (let i = 0; i < 6; i++) {
      const a = t * 0.9 + i * 1.047, fx = x + Math.cos(a) * 110, fy = y + 6 + Math.sin(a) * 34, s = 7 + 3 * Math.sin(t * 9 + i);
      this.glow(g, fx, fy, s * 3, '80,200,255', 0.7);
      this.poly(g, [[fx - s * 0.6, fy], [fx, fy - s * 2], [fx + s * 0.6, fy], [fx, fy + s * 0.6]], '#d6f6ff');
    }
    for (const [bx, by, bw, bh] of [[40, H, 190, 120], [150, H, 130, 70], [W - 210, H, 200, 100], [W - 100, H, 150, 140]]) this.poly(g, [[bx, by], [bx + bw * 0.14, by - bh * 0.72], [bx + bw * 0.46, by - bh], [bx + bw * 0.8, by - bh * 0.66], [bx + bw, by]], '#1c2420');
    g.strokeStyle = '#3a2a18'; g.lineWidth = 6; g.beginPath(); g.moveTo(230, H - 10); g.lineTo(300, H - 44); g.stroke();
    g.strokeStyle = '#59636a'; g.lineWidth = 7; g.beginPath(); g.arc(302, H - 44, 20, -2.2, 0.5); g.stroke();
    for (let i = 0; i < 6; i++) this.oval(g, ((r() * W + t * 22 * (i % 2 ? 1 : -1)) % (W + 200) + W + 200) % (W + 200) - 100, H * (0.72 + r() * 0.24), 90, 16, 'rgba(140,200,190,.09)');
  },

  film_drought(g, W, H, t, r) {
    this.sky(g, W, H, '#e8862e', '#ffdf94');
    const sx = W * 0.68, sy = 82;
    for (let i = 0; i < 4; i++) this.glow(g, sx, sy, 90 + i * 45 + Math.sin(t * 2 + i) * 8, '255,244,190', 0.3 - i * 0.05);
    g.save(); g.translate(sx, sy); g.rotate(t * 0.09);
    for (let i = 0; i < 16; i++) { g.rotate(0.3927); this.poly(g, [[-5, 46], [0, 96 + (i % 2) * 30], [5, 46]], 'rgba(255,236,160,.55)'); }
    g.restore();
    this.dot(g, sx, sy, 40, '#fff6cc');
    this.hills(g, W, H * 0.6, 46, '#b0713a', r);
    this.hills(g, W, H * 0.64, 16, '#96582c', r);
    g.fillStyle = '#b98550'; g.fillRect(-30, H * 0.62, W + 60, H);
    /* the earth splits into plates, small far off and broad near by; the near cracks open first */
    const open = Math.min(1, 0.35 + t / 4), rows = [];
    for (let y = H * 0.635, step = 7; y < H + step; y += step, step *= 1.34) {
      const row = [], wide = step * 2.6;
      for (let x = -40 - (rows.length % 2) * wide / 2; x < W + 60; x += wide) row.push([x + (r() - 0.5) * wide * 0.6, y + (r() - 0.5) * step * 0.6]);
      rows.push(row);
    }
    g.strokeStyle = '#4a2812'; g.lineCap = 'round';
    rows.forEach((row, j) => {
      g.lineWidth = (0.7 + j * 0.62) * open; g.beginPath();
      row.forEach(([x, y], i) => {
        if (i) { g.moveTo(row[i - 1][0], row[i - 1][1]); g.lineTo((row[i - 1][0] + x) / 2 + (r() - 0.5) * 9, (row[i - 1][1] + y) / 2 + (r() - 0.5) * 6); g.lineTo(x, y); }
        const under = rows[j + 1];
        if (under && i % 2 === 0) { let best = under[0]; for (const q of under) if (Math.abs(q[0] - x) < Math.abs(best[0] - x)) best = q; g.moveTo(x, y); g.lineTo((x + best[0]) / 2 + (r() - 0.5) * 12, (y + best[1]) / 2); g.lineTo(best[0], best[1]); }
      });
      g.stroke();
    });
    g.strokeStyle = '#6a4a1c';
    for (let i = 0; i < 46; i++) {
      const x = r() * W, y = H * (0.66 + r() * 0.34), h = 8 + (y / H - 0.6) * 60, bend = (r() - 0.5) * 22 + Math.sin(t * 1.5 + i) * 1.5;
      g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h, x + bend, y - h * 0.62); g.stroke();
    }
    g.strokeStyle = '#3a2210'; g.lineWidth = 9; g.beginPath(); g.moveTo(72, H * 0.86); g.lineTo(80, H * 0.44); g.stroke();
    g.lineWidth = 4;
    for (const [a, b, c, d] of [[79, 0.56, 36, 0.44], [80, 0.5, 128, 0.36], [80, 0.45, 56, 0.3], [106, 0.42, 140, 0.44]]) { g.beginPath(); g.moveTo(a, H * b); g.lineTo(c, H * d); g.stroke(); }
    for (let i = 0; i < 3; i++) {
      const x = ((t * (38 + i * 9) + i * 190) % (W + 80)) - 40, y = 60 + i * 26 + Math.sin(t * 2 + i) * 8, f = Math.sin(t * 7 + i * 2) * 8;
      g.strokeStyle = '#2a1608'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 12, y - f); g.quadraticCurveTo(x - 5, y - 2, x, y + 2); g.quadraticCurveTo(x + 5, y - 2, x + 12, y - f); g.stroke();
    }
  },

  film_fever(g, W, H, t, r) {
    this.sky(g, W, H, '#1a1030', '#6a4a52');
    this.hills(g, W, H * 0.62, 50, '#2a1e34', r);
    g.fillStyle = '#1c1712'; g.fillRect(-30, H * 0.72, W + 60, H);
    /* the face of the sickness, as the old masks show it, rising in the haze */
    const x = W * 0.5, y = H * 0.34 + Math.sin(t * 1.1) * 5, a = Math.min(0.85, Math.max(0, (t - 0.8) / 3)) * (0.86 + 0.14 * Math.sin(t * 3));
    g.save(); g.globalAlpha = a;
    this.glow(g, x, y, 150, '130,200,90', 0.5);
    for (let i = -5; i <= 5; i++) this.oval(g, x + i * 15, y - 62 + Math.abs(i) * 7, 8, 24, i % 2 ? '#8a2a1a' : '#b8862a', i * 0.22);
    this.oval(g, x, y, 66, 74, '#4f7a3a');
    for (const k of [-1, 1]) {
      this.dot(g, x + k * 26, y - 14, 20, '#f4ecd0'); this.dot(g, x + k * 26 + Math.sin(t * 2) * 5, y - 12, 8, '#140804');
      g.strokeStyle = '#1c1008'; g.lineWidth = 6; g.beginPath(); g.arc(x + k * 26, y - 16, 25, 3.5, 5.9); g.stroke();
      this.oval(g, x + k * 74, y - 2, 12, 24, '#b8862a');
    }
    this.oval(g, x, y + 8, 13, 17, '#3c5e2c');
    this.oval(g, x, y + 42, 38, 17, '#5a1008');
    for (let i = -3; i <= 3; i++) this.poly(g, [[x + i * 9 - 4, y + 28], [x + i * 9, y + 38 + (Math.abs(i) === 2 ? 12 : 0)], [x + i * 9 + 4, y + 28]], '#f4ecd0');
    g.restore();
    for (const [hx, hs, k] of [[24, 1.25, 1], [150, 1, 2], [W - 250, 1.05, 3], [W - 128, 1.35, 4]]) this.house(g, hx, H * 0.84, hs, '#2c1f16', '#171009', this.flicker(t, k) * 0.75);
    for (let i = 0; i < 9; i++) this.oval(g, ((r() * W + t * (14 + i * 3)) % (W + 200)) - 100, H * (0.55 + r() * 0.34), 80 + r() * 40, 18, 'rgba(150,200,90,.13)');
    const lx = W * 0.5, ly = H - 30, f = this.flicker(t, 9);
    this.glow(g, lx, ly - 16, 70, '255,170,60', 0.6 * f);
    this.oval(g, lx, ly, 24, 9, '#8a4a22'); this.poly(g, [[lx - 6, ly - 6], [lx + Math.sin(t * 9) * 2, ly - 8 - 22 * f], [lx + 6, ly - 6]], '#ffd86a');
  },

  film_storm(g, W, H, t, r) {
    const flash = t % 2.3 < 0.16 || (t % 2.3 > 0.26 && t % 2.3 < 0.32);
    this.sky(g, W, H, flash ? '#8fa6bf' : '#141c28', flash ? '#d8e6f2' : '#46596a');
    for (let i = 0; i < 16; i++) this.oval(g, ((r() * W + t * (16 + i * 2)) % (W + 260)) - 130, r() * 90, 80 + r() * 70, 26 + r() * 18, 'rgba(16,22,32,' + (flash ? 0.35 : 0.6) + ')');
    this.hills(g, W, H * 0.62, 50, '#22303a', r);
    if (flash) {
      let x = W * (0.25 + (Math.floor(t / 2.3) * 0.37) % 0.55), y = 20;
      g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y);
      while (y < H * 0.62) { x += (r() - 0.5) * 46; y += 16 + r() * 20; g.lineTo(x, y); }
      g.stroke(); this.glow(g, x, y, 90, '255,255,255', 0.7);
    }
    g.fillStyle = '#263a1c'; g.fillRect(-30, H * 0.66, W + 60, H);
    for (let i = 0; i < 4; i++) this.palm(g, 50 + i * 172, H * (0.78 + (i % 2) * 0.06), 140 - (i % 2) * 30, 54 + Math.sin(t * 3 + i) * 14, '#0a130c');
    const level = H * (1.02 - 0.28 * Math.min(1, t / 6));
    g.fillStyle = 'rgba(96,120,128,.82)'; g.fillRect(-30, level, W + 60, H);
    for (let i = 0; i < 26; i++) { const x = r() * W, y = level + r() * (H - level), s = (t * 1.6 + r()) % 1; g.strokeStyle = 'rgba(220,238,244,' + (0.55 * (1 - s)) + ')'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, 3 + s * 18, 1 + s * 5, 0, 0, 6.2832); g.stroke(); }
    g.strokeStyle = 'rgba(190,212,235,.55)'; g.lineWidth = 1.2; g.beginPath();
    for (let i = 0; i < 260; i++) { const x = (r() * (W + 160) + t * 120) % (W + 160) - 80, y = (r() * H + t * 620) % H; g.moveTo(x, y); g.lineTo(x + 6, y + 24); }
    g.stroke();
  },

  film_elephant(g, W, H, t, r) {
    this.sky(g, W, H, '#5a3a66', '#f2a85a');
    this.glow(g, W * 0.2, H * 0.5, 150, '255,200,110', 0.6); this.dot(g, W * 0.2, H * 0.5, 32, '#ffd98a');
    this.hills(g, W, H * 0.56, 46, '#4a3a52', r);
    for (let i = 0; i < 46; i++) this.oval(g, i * 15 - 30, H * 0.6 - r() * 26, 18 + r() * 12, 24 + r() * 16, '#182414');
    g.fillStyle = '#5c7a2c'; g.fillRect(-30, H * 0.62, W + 60, H);
    for (let i = 0; i < 170; i++) { const x = r() * W, y = H * (0.64 + r() * 0.36), h = 6 + (y / H - 0.6) * 46; g.strokeStyle = r() < 0.4 ? '#c9b24a' : '#8fae3a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(t * 2 + i) * 3, y - h); g.stroke(); }
    /* he comes on, and fills more of the picture with each step */
    const near = Math.min(1, t / this.LONG), s = 0.55 + near * 0.62, x = W * 0.55, y = H * (0.72 + near * 0.2), step = Math.sin(t * 4.2), body = '#4a4340', dark = '#35302e';
    g.save(); g.translate(x, y + Math.abs(step) * -4); g.scale(s, s);
    this.oval(g, 0, -4, 130, 16, 'rgba(10,8,4,.45)');
    for (const [lx, k] of [[-46, -1], [46, 1]]) { g.fillStyle = dark; g.fillRect(lx - 17, -80 + Math.max(0, step * k) * -9, 34, 80); }
    this.oval(g, 0, -108, 90, 70, dark);
    for (const [lx, k] of [[-34, 1], [34, -1]]) { g.fillStyle = body; g.fillRect(lx - 16, -84 + Math.max(0, step * k) * -13, 32, 84); for (let i = -1; i <= 1; i++) this.dot(g, lx + i * 9, Math.max(0, step * k) * -13 - 4, 4.5, '#cfc3a8'); }
    for (const k of [-1, 1]) { const flap = 1 + 0.14 * Math.sin(t * 3 + (k > 0 ? 0 : 0.6)); this.oval(g, k * 76 * flap, -130, 44 * flap, 58, body, k * 0.18); this.oval(g, k * 78 * flap, -126, 26 * flap, 40, '#6a524c', k * 0.18); }
    this.oval(g, 0, -134, 52, 60, body); this.oval(g, -18, -172, 26, 22, body); this.oval(g, 18, -172, 26, 22, body);
    g.lineCap = 'round';
    /* the trunk, edged dark so that it stands out from the legs behind it */
    const trunk = [[0, -112]];
    for (let i = 1; i <= 9; i++) trunk.push([Math.sin(t * 2.2 + i * 0.35) * i * 3.6, -112 + i * 12 - (i > 7 ? (i - 7) * 14 : 0)]);
    for (const [col, extra] of [['#221d1b', 6], ['#6b605a', 0]]) for (let i = 1; i <= 9; i++) { g.strokeStyle = col; g.lineWidth = 36 - i * 2.6 + extra; g.beginPath(); g.moveTo(trunk[i - 1][0], trunk[i - 1][1]); g.lineTo(trunk[i][0], trunk[i][1]); g.stroke(); }
    g.strokeStyle = '#453c38'; g.lineWidth = 1.6;
    for (let i = 2; i <= 8; i++) { g.beginPath(); g.moveTo(trunk[i][0] - 14 + i, trunk[i][1]); g.quadraticCurveTo(trunk[i][0], trunk[i][1] + 4, trunk[i][0] + 14 - i, trunk[i][1]); g.stroke(); }
    for (const k of [-1, 1]) { g.strokeStyle = '#f2ead2'; g.lineWidth = 8; g.beginPath(); g.moveTo(k * 26, -104); g.quadraticCurveTo(k * 40, -62, k * 58, -74); g.stroke(); this.dot(g, k * 26, -140, 5, '#120a04'); this.dot(g, k * 26 - 1.5, -141.5, 1.6, '#ffffff'); }
    g.restore();
    for (let i = 0; i < 10; i++) { const p = (t * 1.1 + i / 10) % 1; this.oval(g, x + (i % 2 ? 1 : -1) * (40 + p * 120) * s, y - p * 24, 10 + p * 26, 6 + p * 14, 'rgba(214,180,120,' + 0.32 * (1 - p) + ')'); }
    /* men with torches, keeping their distance */
    for (const [mx, k] of [[46, 1], [92, 2], [W - 60, 3]]) {
      const my = H - 8, f = this.flicker(t, k);
      this.oval(g, mx, my - 34, 11, 22, '#1a100a'); this.dot(g, mx, my - 64, 9, '#1a100a'); g.fillStyle = '#1a100a'; g.fillRect(mx - 9, my - 18, 6, 22); g.fillRect(mx + 3, my - 18, 6, 22);
      g.strokeStyle = '#3a2412'; g.lineWidth = 4; g.beginPath(); g.moveTo(mx + 6, my - 36); g.lineTo(mx + 22, my - 76); g.stroke();
      this.glow(g, mx + 23, my - 84, 46, '255,160,50', 0.75 * f); this.poly(g, [[mx + 17, my - 76], [mx + 23 + Math.sin(t * 13 + k) * 3, my - 78 - 24 * f], [mx + 29, my - 76]], '#ffcf50');
    }
  },
};
