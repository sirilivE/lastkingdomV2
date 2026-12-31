'use strict';
/* All sound is made here: a bamboo flute, plucked strings and soft drums, birds and rain, and the noises of work and war.
   The music follows what is happening: peace, night, rain, a cloudburst, drought, a night of rites, the Perahera, war, and
   the enemy at the walls each have their own, and one fades into the next. */
const Audio2 = {
  on: true,
  ctx: null,
  war: false,
  rain: 0, /* 0 dry to 1 cloudburst */
  night: false,
  drought: false,
  rite: false,
  festival: false,
  assault: false,
  now: '', /* the music playing */
  wetUntil: 0,
  quiet: false, /* turned down while someone speaks */
  last: {},

  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = (this.ctx = new AC());
    this.out = c.createGain(); this.out.gain.value = this.on ? 0.7 : 0; this.out.connect(c.destination);
    this.music = c.createGain(); this.music.gain.value = this.level();
    /* nothing shrill gets through, and a soft echo gives the music room */
    const soft = c.createBiquadFilter(), late = c.createDelay(1), dull = c.createBiquadFilter(), back = c.createGain(), send = c.createGain();
    soft.type = 'lowpass'; soft.frequency.value = 3200;
    late.delayTime.value = 0.42; dull.type = 'lowpass'; dull.frequency.value = 1500; back.gain.value = 0.3; send.gain.value = 0.35;
    this.music.connect(soft); soft.connect(this.out);
    soft.connect(send); send.connect(late); late.connect(dull); dull.connect(back); back.connect(late); dull.connect(this.out);
    const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = n;
    /* the rain is one hiss that goes round and round, turned up when it rains */
    const wet = c.createBufferSource(), high = c.createBiquadFilter();
    wet.buffer = n; wet.loop = true; high.type = 'highpass'; high.frequency.value = 2600;
    this.rainGain = c.createGain(); this.rainGain.gain.value = 0;
    wet.connect(high); high.connect(this.rainGain); this.rainGain.connect(this.out); wet.start();
    /* under the hiss, the roar of water on roofs and leaves; and in a storm, the wind */
    const loop = (type, freq, q) => {
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = n; src.loop = true; src.playbackRate.value = 0.7 + Math.random() * 0.2; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(this.out); src.start();
      return { f, g };
    };
    this.roar = loop('lowpass', 520, 0.5);
    this.wind = loop('bandpass', 340, 2.4);
    this.barNo = 0; this.when = c.currentTime + 0.3;
    this.timer = setInterval(() => this.schedule(), 120);
  },

  setOn(v) { this.on = v; if (this.out) this.out.gain.value = v ? 0.7 : 0; },

  tone(t, f, dur, type, vol, to, dest) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.out);
    o.start(t); o.stop(t + dur + 0.05);
  },

  hiss(t, dur, freq, vol, q, dest) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.out);
    s.start(t, Math.random() * 0.5, dur + 0.02);
  },

  /* how loud the music plays: the player's choice of 0 to 10, with 5 as it was composed */
  LOUD: 0.5,
  vol: 5,
  level() { const full = this.LOUD * (this.vol / 5) ** 2; return this.quiet ? Math.min(0.12, full) : full; },
  setVolume(v) { this.vol = v; this.glide(0.08); },
  glide(time) { if (this.music) this.music.gain.setTargetAtTime(this.level(), this.ctx.currentTime, time); },
  duck(on) {
    this.quiet = on;
    this.glide(0.2);
  },

  /* a note that swells and dies away gently */
  soft(t, f, dur, vol, type, attack) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(attack, dur * 0.4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.bus);
    o.start(t); o.stop(t + dur + 0.05);
  },

  /* the bamboo flute: a clear tone, a little breath, and a slow shake that comes in as the note is held */
  flute(t, f, dur, vol) {
    const c = this.ctx, g = c.createGain(), shake = c.createOscillator(), depth = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.11);
    g.gain.setValueAtTime(vol, t + Math.max(0.12, dur - 0.18));
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.12);
    shake.frequency.value = 4.8;
    depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(dur, 0.8));
    shake.connect(depth);
    for (const [type, mul, part] of [['sine', 1, 1], ['triangle', 2, 0.09]]) {
      const o = c.createOscillator(), share = c.createGain();
      o.type = type; o.frequency.value = f * mul; share.gain.value = part;
      depth.connect(o.frequency); o.connect(share); share.connect(g);
      o.start(t); o.stop(t + dur + 0.2);
    }
    shake.start(t); shake.stop(t + dur + 0.2);
    g.connect(this.bus);
    this.hiss(t, 0.12, f * 2, vol * 0.12, 6, this.bus);
  },

  /* a plucked string */
  pluck(t, f, vol) {
    this.soft(t, f, 1.5, vol, 'triangle', 0.006);
    this.soft(t, f * 2, 0.6, vol * 0.18, 'sine', 0.006);
  },

  /* the deep hand drum, played quietly */
  thud(t, vol) { this.tone(t, 96, 0.34, 'sine', vol, 54, this.bus); },
  tap(t, vol) { this.hiss(t, 0.05, 750, vol, 1.4, this.bus); },
  /* the little brass cymbals that keep the time */
  ting(t, vol) { this.tone(t, 2350, 0.22, 'sine', vol, undefined, this.bus); this.tone(t, 3140, 0.14, 'sine', vol * 0.6, undefined, this.bus); },
  /* the horanewa: a reed pipe, nasal and wavering */
  reed(t, f, dur, vol) {
    const c = this.ctx, o = c.createOscillator(), band = c.createBiquadFilter(), g = c.createGain(), shake = c.createOscillator(), depth = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = f; band.type = 'bandpass'; band.frequency.value = f * 3; band.Q.value = 1.6;
    shake.frequency.value = 6.2; depth.gain.value = f * 0.013; shake.connect(depth); depth.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.05); g.gain.setValueAtTime(vol, t + Math.max(0.06, dur - 0.1)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(band); band.connect(g); g.connect(this.bus);
    o.start(t); shake.start(t); o.stop(t + dur + 0.05); shake.stop(t + dur + 0.05);
  },

  /* four chords go round: the low note and the strings of each */
  CHORDS: [[73.42, [146.83, 220, 293.66, 369.99]], [98, [146.83, 196, 246.94, 293.66]], [61.74, [123.47, 185, 246.94, 293.66]], [110, [138.59, 164.81, 220, 329.63]]],
  /* two flute tunes of four bars: [note, beat, beats] */
  TUNES: [
    [[[0, 0, 1.5], [2, 1.5, 0.5], [3, 2, 2]], [[4, 0, 1], [3, 1, 1], [2, 2, 2]], [[3, 0, 1.5], [4, 1.5, 0.5], [5, 2, 2]], [[3, 0, 1], [2, 1, 1], [0, 2, 2]]],
    [[[5, 0, 2], [4, 2, 1], [5, 3, 1]], [[6, 0, 1.5], [5, 1.5, 0.5], [4, 2, 2]], [[2, 0, 1], [3, 1, 1], [4, 2, 1], [3, 3, 1]], [[2, 0, 1], [1, 1, 1], [0, 2, 2]]],
  ],
  SCALE: [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99],

  /* what is going on decides the music; the first of these that holds */
  mood() {
    return this.festival ? 'festival' : this.assault ? 'assault' : this.war ? 'war' : this.rite ? 'rite' : this.rain >= 0.8 ? 'storm' : this.drought ? 'drought' : this.rain > 0.05 ? 'rain' : this.night ? 'night' : 'peace';
  },

  /* one bar of music, starting at t; gives back how long it lasts */
  bar(n, t, mood) {
    if (mood === 'festival') {
      /* hewisi: drums in full cry, cymbals, and the horanewa over them */
      const beat = 0.46;
      for (let i = 0; i < 8; i++) { if (i % 4 === 0 || i === 3 || i === 6) this.thud(t + i * beat / 2, 0.26); this.tap(t + i * beat / 2, i % 2 ? 0.14 : 0.08); this.tap(t + i * beat / 2 + beat / 4, 0.05); if (i % 2 === 0) this.ting(t + i * beat / 2, 0.028); }
      const tune = [[0, 2, 3, 2], [4, 3, 2, 3], [5, 4, 3, 2], [3, 2, 1, 0]][n % 4];
      tune.forEach((note, i) => this.reed(t + i * beat, this.SCALE[note], beat * 0.95, 0.06));
      this.soft(t, 146.83, beat * 4.3, 0.04, 'sine', 0.1);
      return beat * 4;
    }
    if (mood === 'assault') {
      /* the enemy at the walls: the drum will not stop */
      const beat = 0.38, low = [73.42, 77.78, 73.42, 65.41][n % 4];
      this.soft(t, low, beat * 4.4, 0.11, 'sine', 0.1);
      this.soft(t, low * 1.5, beat * 4.4, 0.03, 'triangle', 0.4);
      for (let i = 0; i < 8; i++) { if (i % 2 === 0 || i === 7) this.thud(t + i * beat / 2, i % 4 ? 0.17 : 0.27); this.tap(t + i * beat / 2 + beat / 4, 0.09); this.pluck(t + i * beat / 2, low * (i % 4 === 3 ? 3 : 2), 0.024); }
      if (n % 4 > 1) [[440, 466.16], [392, 349.23]][n % 2].forEach((f, i) => this.flute(t + i * beat * 2, f, beat * 1.8, 0.08));
      return beat * 4;
    }
    if (mood === 'rite') {
      /* a night of rites: the yak bera and a drone that does not sit easy */
      const beat = 0.5;
      this.soft(t, 65.41, beat * 4.8, 0.09, 'sine', 0.8);
      this.soft(t, 69.3, beat * 4.8, 0.035, 'sine', 1.4);
      for (const [at, deep] of [[0, 1], [0.75, 0], [1, 0], [1.5, 1], [2, 0], [2.33, 0], [2.66, 0], [3, 1], [3.5, 1]]) { if (deep) this.thud(t + at * beat, 0.14); else this.tap(t + at * beat, 0.07); }
      if (n % 2) { this.flute(t + beat, 311.13, beat * 1.4, 0.04); this.flute(t + beat * 2.5, 293.66, beat * 1.4, 0.035); }
      if (n % 4 === 3) this.ting(t + beat * 3, 0.03);
      return beat * 4;
    }
    if (mood === 'storm') {
      /* the cloudburst: a deep drone, far drums, one long anxious note */
      const beat = 0.9, low = [61.74, 55, 61.74, 65.41][n % 4];
      this.soft(t, low, beat * 4.8, 0.11, 'sine', 1.4);
      this.soft(t, low * 1.5, beat * 4.8, 0.035, 'triangle', 2);
      if (n % 2) for (let i = 0; i < 5; i++) this.thud(t + beat * 2 + i * 0.13, 0.05 + i * 0.012);
      else this.flute(t + beat, [246.94, 220, 261.63, 196][(n / 2) % 4], beat * 2.6, 0.05);
      return beat * 4;
    }
    if (mood === 'rain') {
      /* the rains: strings let fall like drops, and the flute low and slow */
      const beat = 0.92, [low, strings] = this.CHORDS[[2, 1, 0, 3][n % 4]];
      this.soft(t, low, beat * 4.8, 0.075, 'sine', 1.6);
      this.soft(t, strings[1], beat * 4.6, 0.016, 'triangle', 1.8);
      [[0, 3], [0.5, 2], [1.25, 3], [1.75, 1], [2.5, 2], [3, 0], [3.66, 3]].forEach(([at, i], k) => this.pluck(t + at * beat, strings[i] * (k % 3 ? 2 : 1), k % 3 ? 0.017 : 0.03));
      if (n % 8 > 3) for (const [note, at, len] of this.TUNES[0][n % 4]) this.flute(t + at * beat, this.SCALE[note] / 2, len * beat * 0.95, 0.07);
      return beat * 4;
    }
    if (mood === 'drought') {
      /* no rain: one bare note held, strings far apart, a flute that sags */
      const beat = 0.95;
      this.soft(t, 73.42, beat * 4.8, 0.085, 'sine', 1.8);
      this.soft(t, 110, beat * 4.8, 0.025, 'triangle', 2.2);
      this.pluck(t + beat * (n % 2 ? 1.5 : 0.5), [293.66, 311.13, 440, 392][n % 4], 0.03);
      if (n % 4 === 2) { this.flute(t + beat, 440, beat * 1.2, 0.055); this.flute(t + beat * 2.3, 415.3, beat * 1.6, 0.045); }
      return beat * 4;
    }
    if (mood === 'night') {
      /* night: hardly anything, and soft */
      const beat = 1.05, [low, strings] = this.CHORDS[[0, 2][n % 2]];
      this.soft(t, low, beat * 4.8, 0.06, 'sine', 2);
      for (const [at, i] of [[0, 0], [2, 2], [3, 1]]) this.pluck(t + at * beat, strings[i], 0.022);
      if (n % 4 > 1) for (const [note, at, len] of this.TUNES[n % 8 > 3 ? 1 : 0][n % 4]) this.flute(t + at * beat, this.SCALE[note] / 2, len * beat * 0.95, 0.048);
      return beat * 4;
    }
    if (mood === 'war') {
      /* war: a steady drum and a low, watchful flute */
      const beat = 0.52, low = [73.42, 73.42, 87.31, 65.41][n % 4];
      this.soft(t, low, beat * 4.4, 0.09, 'sine', 0.3);
      for (let i = 0; i < 4; i++) { this.thud(t + i * beat, i ? 0.17 : 0.24); this.tap(t + (i + 0.5) * beat, i % 2 ? 0.07 : 0.03); this.pluck(t + i * beat, low * 2, 0.03); }
      if (n % 8 > 3) { const notes = [[293.66, 349.23], [392, 349.23], [440, 392], [293.66, 261.63]][n % 4]; this.flute(t, notes[0], beat * 1.8, 0.07); this.flute(t + beat * 2, notes[1], beat * 1.8, 0.07); }
      return beat * 4;
    }
    /* peace: strings all the time, the flute for eight bars of every twelve, a soft drum under the second tune */
    const beat = 0.8, [low, strings] = this.CHORDS[n % 4], part = Math.floor(n / 4) % 3;
    this.soft(t, low, beat * 4.6, 0.075, 'sine', 1.2);
    this.soft(t, low * 2, beat * 4.6, 0.02, 'sine', 1.5);
    for (const [at, i] of [[0, 0], [1, 1], [1.5, 2], [2.5, 3], [3, 2]]) this.pluck(t + at * beat, strings[i], at ? 0.028 : 0.042);
    if (part) for (const [note, at, len] of this.TUNES[part - 1][n % 4]) this.flute(t + at * beat, this.SCALE[note], len * beat * 0.92, 0.075);
    if (part === 2) { this.thud(t, 0.08); this.thud(t + beat * 2.5, 0.05); this.tap(t + beat, 0.018); this.tap(t + beat * 3, 0.018); }
    return beat * 4;
  },

  schedule() {
    const c = this.ctx;
    if (!c || c.state !== 'running' || !this.on) return;
    const now = c.currentTime, rain = this.rain, hush = this.quiet ? 0.4 : 1;
    this.rainGain.gain.setTargetAtTime(rain * 0.026 * hush, now, 0.8);
    this.roar.g.gain.setTargetAtTime(rain * rain * 0.11 * hush, now, 0.8);
    this.wind.g.gain.setTargetAtTime(Math.max(0, rain - 0.6) * 0.32 * hush, now, 1.2);
    this.wind.f.frequency.setTargetAtTime(280 + Math.random() * 260, now, 0.9);
    if (rain > 0.05) this.wetUntil = now + 40;
    const mood = this.mood();
    if (mood !== this.now) {
      const old = this.bus, fighting = (m) => m === 'war' || m === 'assault';
      if (old) { old.gain.setTargetAtTime(0, now, 0.35); setTimeout(() => old.disconnect(), 5000); }
      this.bus = c.createGain(); this.bus.gain.setValueAtTime(old ? 0.0001 : 1, now); this.bus.gain.setTargetAtTime(1, now, 0.3); this.bus.connect(this.music);
      if (fighting(mood) && !fighting(this.now)) this.play('horn');
      this.now = mood; this.barNo = 0; this.when = now + 0.12;
    }
    if (this.when < now) this.when = now + 0.05;
    while (this.when < now + 0.6) this.when += this.bar(this.barNo++, this.when, mood);
    this.ambience(now);
  },

  /* thunder: the crack, if it is near, and the long rolling after it */
  thunder(near) {
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), dur = near ? 3.8 : 3, loud = near ? 1 : 0.5;
    s.buffer = this.noise; s.loop = true; s.playbackRate.value = 0.55;
    f.type = 'lowpass'; f.frequency.setValueAtTime(near ? 900 : 320, t); f.frequency.exponentialRampToValueAtTime(70, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(loud * 0.9, t + (near ? 0.02 : 0.25));
    let at = 0.3;
    for (const share of [0.3, 0.65, 0.22, 0.42, 0.12, 0.2]) { g.gain.linearRampToValueAtTime(loud * share, t + at); at += dur / 8 + Math.random() * 0.12; }
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.6);
    s.connect(f); f.connect(g); g.connect(this.out);
    s.start(t); s.stop(t + dur + 0.7);
    if (near) this.hiss(t, 0.22, 2100, 0.5, 0.6);
    this.tone(t + 0.02, 62, dur * 0.7, 'sine', loud * 0.3, 34);
  },

  /* a bird now and then by day, crickets by night, drops and frogs when it has rained */
  ambience(now) {
    if (this.rain > 0.05) for (let i = 0; i < this.rain * 4; i++) if (Math.random() < 0.6) this.tone(now + Math.random() * 0.12, 900 + Math.random() * 1500, 0.035, 'sine', 0.006 + Math.random() * 0.01, 500);
    if (this.war || now < (this.nextCall || 0)) return;
    if (this.night && now < this.wetUntil && this.rain < 0.8) {
      const f = 150 + Math.random() * 90;
      for (let i = 0; i < 2 + ((Math.random() * 3) | 0); i++) this.tone(now + 0.05 + i * 0.2, f * 1.6, 0.11, 'triangle', 0.028, f);
      this.nextCall = now + 1.2 + Math.random() * 2.4;
      return;
    }
    if (this.rain > 0.05) return;
    if (this.night) {
      for (let i = 0; i < 4; i++) this.tone(now + 0.05 + i * 0.08, 3900, 0.04, 'sine', 0.008);
      this.nextCall = now + 2 + Math.random() * 2;
    } else {
      const f = 1700 + Math.random() * 700, n = 2 + ((Math.random() * 2) | 0);
      for (let i = 0; i < n; i++) this.tone(now + 0.05 + i * 0.17, f * (1 + (i % 2) * 0.1), 0.11, 'sine', 0.016, f * 1.25);
      this.nextCall = now + 7 + Math.random() * 9;
    }
  },

  play(k) {
    const c = this.ctx;
    if (!c || !this.on || c.state !== 'running') return;
    const t = c.currentTime;
    if (t - (this.last[k] || 0) < 0.09) return;
    this.last[k] = t;
    switch (k) {
      case 'click': this.tone(t, 620, 0.05, 'triangle', 0.15); break;
      case 'call': this.tone(t, 392, 0.18, 'triangle', 0.2); this.tone(t + 0.19, 523, 0.3, 'triangle', 0.2); break;
      /* a low gong and two uneasy notes */
      /* a thovil's drums: the deep and the sharp of the yak bera */
      case 'drum': for (const [at, deep] of [[0, 1], [0.24, 0], [0.36, 0], [0.48, 1], [0.72, 0], [0.96, 1], [1.08, 1], [1.2, 0], [1.44, 1], [1.68, 0]]) { if (deep) this.tone(t + at, 118, 0.2, 'sine', 0.34, 70); else this.hiss(t + at, 0.07, 1500, 0.3, 2); } break;
      case 'omen': this.tone(t, 98, 1.6, 'sine', 0.3); this.tone(t, 147.5, 1.2, 'triangle', 0.1); this.tone(t + 0.35, 311, 0.9, 'sine', 0.07, 293); break;
      case 'ambush': this.hiss(t, 0.18, 2400, 0.3, 3); this.tone(t + 0.05, 740, 0.12, 'square', 0.05, 370); break;
      case 'build': this.hiss(t, 0.09, 700, 0.4, 2); this.hiss(t + 0.12, 0.09, 900, 0.3, 2); break;
      case 'order': this.tone(t, 392, 0.08, 'triangle', 0.09); this.tone(t + 0.07, 523, 0.1, 'triangle', 0.09); break;
      case 'coin': [1180, 1560, 1980].forEach((f, i) => this.tone(t + i * 0.06, f, 0.14, 'triangle', 0.14)); break;
      case 'bell': this.tone(t, 880, 0.5, 'sine', 0.13); this.tone(t, 1320, 0.4, 'sine', 0.07); break;
      case 'shot': this.hiss(t, 0.16, 500, 0.45, 0.6); this.tone(t, 160, 0.12, 'square', 0.08, 50); break;
      case 'boom': this.hiss(t, 0.5, 180, 0.8, 0.7); this.tone(t, 90, 0.45, 'sine', 0.5, 35); break;
      case 'arrow': this.hiss(t, 0.09, 3200, 0.12, 4); break;
      case 'clash': this.tone(t, 1900, 0.05, 'square', 0.04, 900); this.hiss(t, 0.04, 4000, 0.1, 3); break;
      case 'fall': this.tone(t, 220, 0.16, 'triangle', 0.08, 90); break;
      case 'crash': this.hiss(t, 0.7, 250, 0.8, 0.5); break;
      case 'thunder': this.thunder(false); break;
      case 'thunderNear': this.thunder(true); break;
      case 'ready': this.tone(t, 523, 0.1, 'triangle', 0.14); this.tone(t + 0.1, 784, 0.16, 'triangle', 0.14); break;
      case 'goal': [523, 659, 784].forEach((f, i) => this.tone(t + i * 0.09, f, 0.2, 'triangle', 0.14)); break;
      case 'horn': this.tone(t, 196, 0.9, 'triangle', 0.16, 220); this.tone(t + 0.05, 294, 0.8, 'sine', 0.07, 330); break;
      case 'win': [392, 494, 587, 784].forEach((f, i) => this.tone(t + i * 0.18, f, 0.6, 'triangle', 0.2)); break;
      case 'lose': [330, 294, 247, 196].forEach((f, i) => this.tone(t + i * 0.3, f, 0.7, 'sine', 0.22)); break;
      case 'perahera': for (let i = 0; i < 24; i++) { this.hiss(t + i * 0.12, 0.07, i % 3 ? 1100 : 320, 0.2, 2); if (i % 6 === 0) this.tone(t + i * 0.12, 440 + (i % 12) * 12, 0.6, 'triangle', 0.08); } break;
    }
  },
};
