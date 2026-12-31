'use strict';
/* The man on the other side. He threatens before he comes, curses when he is driven off and
   gloats at the door: a face and a few words at the top of the screen. The game does not stop for him.
   The names and years are from history; what they say is imagined. */
Object.assign(WHO, {
  foe_rebel: { n: ['Rebel captain', 'කැරලිකරුවන්ගේ නායකයා'], look: 'villager', cloth: '#5a4630', beard: '#1d1108' },
  foe_adigar: { n: ['Captain of the Adigar’s men', 'අධිකාරම්ගේ සේනාධිපති'], look: 'chief', cloth: '#5a2030', beard: '#2a1c10' },
  foe_sabara: { n: ['Sabaragamuwa captain', 'සබරගමුවේ නායකයා'], look: 'chief', cloth: '#2c4a2a', beard: '#4a3a2c' },
  britcom: { n: ['British commander', 'ඉංග්‍රීසි හමුදා නායකයා'], look: 'british' },
  macdowall: { n: ['General Macdowall', 'මැක්ඩවල් සෙන්පති'], look: 'british' },
  johnston: { n: ['Captain Johnston', 'කපිතාන් ජොන්ස්ටන්'], look: 'british' },
  brownrigg: { n: ['Governor Brownrigg', 'බ්‍රවුන්රිග් ආණ්ඩුකාරයා'], look: 'british' },
  macdonald: { n: ['Major Macdonald', 'මේජර් මැක්ඩොනල්ඩ්'], look: 'british' },
});

/* who commands: his face, which stock of lines is his, and the words he opens with */
const FOES = {
  rebel: { who: 'foe_rebel', set: 'reb' },
  adigar: { who: 'foe_adigar', set: 'reb', open: 'f_adigar' },
  sabara: { who: 'foe_sabara', set: 'reb', open: 'f_sabara' },
  brit: { who: 'britcom', set: 'bri' },
  macdowall: { who: 'macdowall', set: 'bri', open: 'f_macdowall' },
  johnston: { who: 'johnston', set: 'bri', open: 'f_johnston' },
  brownrigg: { who: 'brownrigg', set: 'bri', open: 'f_brownrigg' },
  scorched: { who: 'brownrigg', set: 'bri', open: 'f_scorched' },
  doyly: { who: 'doyly', set: 'bri', open: 'f_doyly' },
  macdonald: { who: 'macdonald', set: 'bri', open: 'f_macdonald' },
};
const FOE_OF = {
  salt: 'rebel', holman: 'rebel', angam: 'rebel', tavalama: 'rebel', salt14: 'rebel', plot: 'adigar', saba: 'sabara',
  empty: 'macdowall', hanwella: 'brit', johnston: 'johnston', katuwana: 'brit', sitawaka: 'brit',
  columns: 'brownrigg', lastdays: 'brownrigg', flight: 'doyly', uva: 'brit', macdonald: 'macdonald', scorched: 'scorched', march18: 'brit',
};

const Foe = {
  S: null, waiting: null, turn: {}, last: {},

  reset(S) {
    this.S = S; this.waiting = null; this.turn = {}; this.last = {};
    if (this.el) this.close();
  },

  /* the chapter's own commander; in free play, whoever leads the column that is coming */
  who(S) {
    const named = FOE_OF[MISSIONS[S.mi].id];
    if (named) return FOES[named];
    const w = Sim.waveAt(S, Math.max(0, S.waveIdx - 1)) || Sim.waveAt(S, S.waveIdx);
    return FOES[w && Object.keys(w.u).some((k) => UNITS[k].brit) ? 'brit' : 'rebel'];
  },

  /* something has happened that he would speak of: 'warn', 'beaten' or 'storm' */
  hear(S, kind) {
    if (S !== this.S) this.reset(S);
    const now = performance.now(), gap = kind === 'storm' ? 60000 : 8000;
    if (now - (this.last[kind] || -1e9) < gap) return;
    this.last[kind] = now;
    const F = this.who(S);
    let key;
    if (kind === 'warn' && F.open && !this.turn.open) { key = F.open; this.turn.open = 1; }
    else {
      const stock = [], c = { warn: 'w', beaten: 'b', storm: 's' }[kind];
      for (let i = 1; LINES['f_' + F.set + '_' + c + i]; i++) stock.push('f_' + F.set + '_' + c + i);
      if (!stock.length) return;
      const i = this.turn[kind] === undefined ? S.mi % stock.length : this.turn[kind];
      key = stock[i % stock.length];
      this.turn[kind] = i + 1;
    }
    this.waiting = { key, who: F.who, at: now };
  },

  /* he waits for the scribe to finish, but not for ever */
  tick() {
    const q = this.waiting, now = performance.now();
    if (this.el && this.until && now > this.until) this.close();
    if (!q) return;
    const busy = now < Advisor.busy;
    if (busy && now - q.at < 7000) return;
    this.waiting = null;
    this.show(q.who, q.key, !busy);
  },

  build() {
    if (this.el) return this.el;
    const el = document.createElement('div');
    el.id = 'foe';
    el.className = 'hidden';
    el.innerHTML = '<canvas width="84" height="84"></canvas><div><b></b><p></p></div>';
    el.addEventListener('click', () => { Advisor.hush(); this.close(); });
    document.getElementById('hud').appendChild(el);
    return (this.el = el);
  },

  show(who, key, aloud) {
    const el = this.build(), text = I18n.t(LINES[key]);
    el.querySelector('b').textContent = I18n.t(WHO[who].n);
    el.querySelector('p').textContent = '“' + text + '”';
    Render.portrait(el.querySelector('canvas'), who);
    el.classList.remove('hidden');
    document.body.classList.add('foe');
    this.until = performance.now() + Math.max(7000, 2500 + text.length * 90);
    if (aloud) Advisor.speak(key, text, 0.6, true);
  },

  close() {
    this.until = 0;
    if (this.el) this.el.classList.add('hidden');
    document.body.classList.remove('foe');
  },
};
