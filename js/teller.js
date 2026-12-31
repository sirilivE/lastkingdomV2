'use strict';
/* The telling aloud: a recorded voice, with the words taking colour as they are said. Where there
   is no recording, or the sound is off, the colour still moves on at a reading pace. */
const Teller = {
  playing: false, el: null, ticket: 0, audio: null, timer: 0,

  /* how a line is looked up: the same sum as tools/voice_lines.js makes. STORY_FILES gives its recording's name */
  key(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
    return h.toString(16).padStart(8, '0');
  },
  has(si) { return !!(window.STORY_AUDIO && window.STORY_AUDIO[this.key(si)]); },

  /* the words of an element, each in its own mark */
  split(el) {
    const parts = el.textContent.split(/(\s+)/), words = [];
    el.textContent = '';
    for (const p of parts) {
      if (!p) continue;
      if (/^\s+$/.test(p)) { el.appendChild(document.createTextNode(p)); continue; }
      const w = document.createElement('i');
      w.className = 'w'; w.textContent = p;
      el.appendChild(w); words.push(w);
    }
    return words;
  },

  /* el shows the words in the language of the day; si is the Sinhala they were recorded from.
     done(true) when the voice has been heard to the end */
  say(el, si, done) {
    this.stop();
    if (!el || !el.textContent) return;
    const words = this.split(el), ticket = this.ticket;
    if (!words.length) return;
    Advisor.hush();
    this.playing = true; this.el = el;
    const sound = Audio2.on && !Advisor.muted;
    const times = I18n.lang === 'si' && sound && window.STORY_AUDIO && window.STORY_AUDIO[this.key(si)];
    let at = -1;
    const mark = (n) => {
      if (n === at) return;
      at = n;
      words.forEach((w, i) => { w.className = 'w' + (i < n ? ' said' : i === n ? ' now' : ''); });
      /* a long telling in a small frame follows its own words */
      const box = el.closest('.st-cap'), w = words[n];
      if (box && w && box.scrollHeight > box.clientHeight) { const y = (w.getBoundingClientRect().top - box.getBoundingClientRect().top) / (UI.u || 1); if (y > box.clientHeight - 48 || y < 0) box.scrollTop += y - 24; }
    };
    const end = (heard) => {
      if (ticket !== this.ticket) return;
      clearInterval(this.timer);
      mark(words.length);
      this.quiet();
      if (done) done(heard);
    };
    /* the pace of reading: each word takes time by its length */
    const paced = () => {
      clearInterval(this.timer);
      const starts = [];
      let t = 0.5;
      for (const w of words) { starts.push(t); t += 0.16 + w.textContent.length * 0.062; }
      const from = performance.now();
      this.timer = setInterval(() => {
        const now = (performance.now() - from) / 1000;
        let n = -1;
        while (n + 1 < starts.length && starts[n + 1] <= now) n++;
        mark(n);
        if (now > t + 0.4) end(false);
      }, 90);
    };
    if (!times) { paced(); return; }
    const a = (this.audio = new Audio('audio/si/' + window.STORY_FILES[this.key(si)] + '.mp3'));
    a.volume = 0.8;
    a.onended = () => end(true);
    a.onerror = () => { if (ticket === this.ticket) { this.audio = null; paced(); } };
    Audio2.duck(true);
    const playing = a.play();
    if (playing) playing.catch(() => { if (ticket === this.ticket) { this.audio = null; paced(); } });
    this.timer = setInterval(() => {
      if (!this.audio) return;
      let n = -1;
      while (n + 1 < times.length && n + 1 < words.length && times[n + 1] <= a.currentTime + 0.08) n++;
      mark(n);
    }, 60);
  },

  quiet() {
    this.playing = false;
    if (this.audio) { this.audio.pause(); this.audio = null; }
    if (Audio2.ctx) Audio2.duck(false);
  },

  stop() {
    this.ticket++;
    clearInterval(this.timer);
    if (this.playing) this.quiet();
    this.el = null;
  },
};
