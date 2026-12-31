'use strict';
/* The sky: how hard the monsoon is coming down at this moment, how wet the ground is, and lightning with
   its thunder. Only the look and sound of the weather: whether it rains at all is the rules' business. */
const Weather = {
  S: null, rain: 0, wet: 0, flash: 0, last: 0, next: 0, struck: -1e9, thunderAt: 0, far: 0, bolt: null,
  HEAVY: 0.8, /* rain as hard as this brings lightning */

  /* showers come and go: 0 is dry, a third a drizzle, 1 a cloudburst */
  strength(S) {
    if (!Sim.raining(S)) return 0;
    if (S.omen && S.omen.k === 'storm') return 1;
    const t = S.t / 31;
    return Math.max(0.35, Math.min(1, 0.64 + 0.24 * Math.sin(t) + 0.2 * Math.sin(t * 2.3 + 1.7)));
  },

  tick(S, now) {
    if (S !== this.S) { this.S = S; this.rain = this.strength(S); this.wet = this.rain ? 1 : 0; this.next = now + 4000; this.struck = -1e9; this.thunderAt = 0; this.last = now; }
    const dt = Math.max(0, Math.min(0.1, (now - this.last) / 1000)), want = this.strength(S);
    this.last = now;
    this.rain += Math.max(-dt / 3, Math.min(dt / 3, want - this.rain));
    this.wet = want ? Math.min(1, this.wet + dt / 7) : Math.max(0, this.wet - dt / 45);
    if (this.rain < this.HEAVY) this.next = Math.max(this.next, now + 3000);
    else if (now > this.next) { this.strike(now); this.next = now + 7000 + Math.random() * 11000; }
    const a = (now - this.struck) / 1000;
    this.flash = a >= 0 && a < 0.6 ? Math.min(1, Math.exp(-a * 12) + 0.7 * Math.exp(-(((a - 0.22) * 20) ** 2))) : 0;
    if (this.thunderAt && now > this.thunderAt) { this.thunderAt = 0; if (!Game.inMenu) Audio2.play(this.far < 0.4 ? 'thunderNear' : 'thunder'); }
  },

  strike(now) {
    this.struck = now;
    this.far = Math.random();
    this.thunderAt = now + 150 + this.far * 2200; /* the further off, the later it is heard */
    let x = 0.12 + Math.random() * 0.76, y = -0.02;
    const pts = [[x, y]], foot = 0.2 + Math.random() * 0.25;
    while (y < foot) { y += 0.02 + Math.random() * 0.04; x += (Math.random() - 0.5) * 0.06; pts.push([x, y]); }
    this.bolt = pts;
  },

  /* the stroke itself and the white of it, drawn over the picture */
  sky(g, W, H, now) {
    if (!this.flash) return;
    if (this.bolt && now - this.struck < 240 && this.far < 0.75) {
      g.lineJoin = 'round';
      for (const [w, c] of [[9, 'rgba(170,190,255,.3)'], [2.2, '#ffffff']]) {
        g.lineWidth = w; g.strokeStyle = c; g.beginPath();
        this.bolt.forEach(([x, y], i) => (i ? g.lineTo(x * W, y * H) : g.moveTo(x * W, y * H)));
        g.stroke();
      }
    }
    g.fillStyle = 'rgba(215,226,255,' + (this.flash * 0.2).toFixed(3) + ')';
    g.fillRect(0, 0, W, H);
  },

  /* slanting rain in two depths */
  streaks(g, W, H, now, few) {
    if (this.rain < 0.02) return;
    const n = Math.round((few ? 110 : 300) * this.rain);
    for (const [share, len, speed, width, alpha] of [[0.55, 13, 0.75, 1, 0.3], [0.45, 24, 1.1, 1.4, 0.42]]) {
      g.strokeStyle = 'rgba(205,225,248,' + alpha + ')'; g.lineWidth = width; g.beginPath();
      for (let i = 0; i < n * share; i++) {
        const y = (i * 89.7 + now * (speed + (i % 5) * 0.05)) % H, x = ((i * 197.3 + len * 31 + now * 0.14) % (W + 60)) - 30 - y * 0.06;
        g.moveTo(x, y); g.lineTo(x - len * 0.26, y + len);
      }
      g.stroke();
    }
  },
};
