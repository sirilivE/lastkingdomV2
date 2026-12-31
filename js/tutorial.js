'use strict';
/* The first lessons, and the golden arrows that show where things go.
   Arrows and outlined ground belong to the lesson chapter only: a card says what to do and they point
   at the button and at the ground. The other chapters mark nothing on the land. */
const Tutorial = {
  STEPS: [
    { k: 'look', t: ['Look around your valley', 'ඔබේ නිම්නය බලන්න'],
      d: ['Push the pointer to the edge of the screen, or press W A S D, to move. Turn the wheel to come closer or go farther.', 'සිතියම ගෙනයන්න pointer එක තිරයේ අද්දරට ගෙනියන්න, නැත්නම් W A S D ඔබන්න. ළං වෙන්න හෝ ඈත් වෙන්න mouse wheel එක කරකවන්න.'] },
    { build: 'house', n: 2, t: ['Give your people homes', 'ජනතාවට නිවාස දෙන්න'],
      d: ['Each house lets 6 more people live here. Open “Town”, pick “House”, then click the glowing ground. Build 2.', 'එක නිවසකින් තවත් 6 දෙනෙකුට ඉන්න පුළුවන්. “ගම” ඔබන්න, “නිවස” තෝරන්න, දිලිසෙන බිම click කරන්න. නිවාස 2ක් හදන්න.'] },
    { build: 'paddy', n: 2, near: true, resName: ['Water', 'වතුර'], t: ['Grow rice', 'සහල් වවන්න'],
      d: ['Your people live on rice. A field beside a river, canal or tank gives 40% more. Build 2 fields.', 'ජනතාව ජීවත් වෙන්නේ බතින්. ගඟක්, ඇළක් හෝ වැවක් ළඟ කුඹුරක් 40%ක් වැඩිපුර අස්වැන්න දෙනවා. කුඹුරු 2ක් හදන්න.'] },
    { build: 'woodcutter', n: 1, res: 'FOREST', resName: ['Forest', 'කැලය'], t: ['Cut timber', 'දැව කපන්න'],
      d: ['A woodcutter must stand beside forest. Nearly everything is built of timber.', 'දැව මඩුව හදන්න ඕනේ කැලයක් ළඟමයි. බොහෝ දේ හදන්නේ දැවවලින්.'] },
    { build: 'quarry', n: 1, res: 'ROCK', resName: ['Rocks', 'ගල් පර්වත'], t: ['Break stone', 'ගල් කඩන්න'],
      d: ['A quarry can only be built beside rocks, nowhere else. Follow the arrow to the rocks.', 'ගල් වළ හදන්න පුළුවන් ගල් පර්වත ළඟ විතරයි, වෙන කොහේවත් බැහැ. ඊතලය පෙන්වන ගල් ළඟ එය තියන්න.'] },
    { build: 'granary', n: 1, t: ['Store the harvest', 'අස්වැන්න අටු ගහන්න'],
      d: ['A granary holds more food, and workers near it carry their loads there.', 'වී අටුවක් හැදුවාම තවත් ආහාර තියාගන්න පුළුවන්. ළඟ වැඩ කරන අය බඩු ගෙනියන්නේ එතනට.'] },
    { build: 'vihara', n: 1, t: ['Gladden the people', 'ජනතාව සතුටු කරන්න'],
      d: ['A vihara makes the people glad. It needs timber and stone: that is why you built the quarry.', 'විහාරයෙන් ජනතාව සතුටු වෙනවා. ඒකට දැවත් ගලුත් ඕනේ: ගල් වළ හැදුවේ ඒකටයි.'] },
    { k: 'people', t: ['Know your people', 'ජනතාවගේ තත්ත්වය දැනගන්න'],
      d: ['Above 50 in popularity people come to you; below 40 they leave. Press “People” to see why they are glad or unhappy.', 'ජනප්‍රියතාව 50ට වැඩි නම් මිනිස්සු එනවා, 40ට අඩු නම් යනවා. ඔවුන් සතුටු හෝ අසතුටු ඇයි කියා බලන්න “ජනතාව” ඔබන්න.'] },
    { k: 'inspect', t: ['Ask any building', 'ගොඩනැගිල්ලකින් විස්තර අහන්න'],
      d: ['Click a building to see what it does and what it lacks. Click one of your paddy fields.', 'ගොඩනැගිල්ලක් click කළාම එය කරන දේත් එහි අඩුපාඩුත් පේනවා. ඔබේ කුඹුරක් click කරන්න.'] },
  ],

  S: null, at: -1, voiced: -1, spot: null, res: null, from: null, since: 0, card: '',

  on(S) { return !!(S && MISSIONS[S.mi].lesson); },

  key(s) { return 't_' + (s.k || s.build); },

  /* every frame: the card and the arrows follow what the player is doing */
  tick(S, view, now) {
    if (S !== this.S) { this.S = S; this.at = this.voiced = -1; this.spot = this.res = null; }
    this.used = 0; this.polys = '';
    const away = Game.inMenu || S.over || !$('screen').classList.contains('hidden');
    /* a lesson left half read is read again on the way back */
    if (away && this.voiced >= 0) { this.voiced = -1; Advisor.hush(); }
    if (!away && this.on(S)) this.lesson(S, view, now);
    if (away || !this.on(S) || (S.lesson || 0) >= this.STEPS.length) this.say('');
    this.flush();
  },

  /* ---------------- the lesson ---------------- */
  eye() { return Render.toTile(window.innerWidth / 2, (window.innerHeight - 180 * (UI.u || 1)) / 2); },

  done(S, view, s, i) {
    if (s.build) return Sim.count(S, s.build) >= s.n;
    if (this.at !== i) return false;
    if (s.k === 'look') {
      /* moving about is what he asks for here, so it must not cut him off half way */
      const a = Advisor.audio;
      if (performance.now() - this.since < 2500 || (a && !a.paused && !a.ended)) return false;
      const c = this.eye();
      return Math.hypot(c.x - this.from.x, c.y - this.from.y) > 4 || Math.abs(Render.cam.z - this.from.z) > 0.15;
    }
    if (s.k === 'people') return view.pop || (UI.panelOpen() && UI.tab === 'people');
    return !!view.selB;
  },

  lesson(S, view) {
    let i = S.lesson || 0;
    while (i < this.STEPS.length && this.done(S, view, this.STEPS[i], i)) { i++; Audio2.play('bell'); }
    S.lesson = i;
    if (i >= this.STEPS.length) return;
    const s = this.STEPS[i];
    if (this.at !== i) this.enter(S, view, s, i);
    /* read it aloud, once the scribe has taken up this game (he falls silent as he does) */
    if (this.voiced !== i && Advisor.S === S) { this.voiced = i; Advisor.speak(this.key(s), tr(LINES[this.key(s)]), 1); }
    this.write(S, s, i);
    if (s.build) this.pointBuild(S, view, s);
    else if (s.k === 'people') this.pointButton('#strip button[data-k="people"]', 'left');
    else if (s.k === 'inspect') {
      const b = S.blds.find((q) => q.type === 'paddy') || S.blds.find((q) => q.type === 'house');
      if (b) this.mark(b.x + 1, b.y + 1, ['Click here', 'මෙතන click කරන්න']);
    }
  },

  enter(S, view, s, i) {
    this.at = i; this.since = performance.now(); this.spot = this.res = null;
    this.from = Object.assign(this.eye(), { z: Render.cam.z });
    view.selB = null; view.pop = false;
    if (s.k === 'inspect') {
      /* clear the page he opened, so the field asked for is in sight */
      UI.panelChoice = false; UI.last.strip = null;
      const b = S.blds.find((q) => q.type === 'paddy');
      if (b) this.lookAt(b.x + 1, b.y + 1);
    }
    if (!s.build) return;
    /* a learner is never left short of what the lesson asks for */
    const cost = BUILDINGS[s.build].cost, left = s.n - Sim.count(S, s.build);
    for (const g in cost) S.res[g] = Math.max(S.res[g], cost[g] * left);
    this.aim(S, s);
    if (this.spot) this.lookAt(this.spot.x + BUILDINGS[s.build].size / 2, this.spot.y + BUILDINGS[s.build].size / 2);
  },

  /* a good place for this step, and the thing that makes it good */
  aim(S, s) {
    this.spot = this.find(S, s.build, S.C.map.palace, s.near);
    const codes = s.res === 'FOREST' ? [FOREST] : s.res === 'ROCK' ? [ROCK] : s.near ? [WATER, FORD] : null;
    this.res = this.spot && codes ? this.nearest(S, codes, this.spot, s.near ? 4 : 6) : null;
  },

  pointBuild(S, view, s) {
    const B = BUILDINGS[s.build];
    if (!this.spot || Sim.canPlace(S, s.build, this.spot.x, this.spot.y, true) !== true) this.aim(S, s);
    if (view.build !== s.build) this.pointButton(UI.cat !== B.cat ? '#cats button[data-k="' + B.cat + '"]' : '#tiles button[data-k="' + s.build + '"]', 'down');
    if (this.res) this.mark(this.res.x + 0.5, this.res.y + 0.5, s.resName, true);
    if (this.spot) {
      this.ground(this.spot.x, this.spot.y, B.size);
      this.mark(this.spot.x + B.size / 2, this.spot.y + B.size / 2, view.build === s.build ? ['Click here', 'මෙතන click කරන්න'] : ['Build here', 'මෙතන හදන්න']);
    }
  },

  /* ---------------- finding ground ---------------- */
  find(S, type, at, near, taken) {
    const s = BUILDINGS[type].size;
    let best = null, bd = 1e9;
    for (let y = 2; y < N - 3; y++) for (let x = 2; x < N - 3; x++) {
      const d = Math.hypot(x + s / 2 - at.x - 1, y + s / 2 - at.y - 1);
      if (d >= bd || d < 3) continue;
      if (taken && taken.some((q) => Math.hypot(q.x - x, q.y - y) < 4)) continue;
      if (Sim.canPlace(S, type, x, y, true) !== true || (type !== 'wall' && Sim.inLake(S, x, y))) continue;
      const poor = near && !Sim.touches(S, type, x, y, WATER, 3) && !Sim.touches(S, type, x, y, FORD, 3) ? 16 : 0;
      if (d + poor < bd) { bd = d + poor; best = { x, y }; }
    }
    return best;
  },

  nearest(S, codes, from, reach) {
    const t = S.C.map.t;
    let best = null, bd = reach;
    for (let y = from.y - reach; y <= from.y + reach; y++) for (let x = from.x - reach; x <= from.x + reach; x++) {
      if (x < 0 || y < 0 || x >= N || y >= N || !codes.includes(t[y * N + x])) continue;
      const d = Math.hypot(x - from.x, y - from.y);
      if (d < bd) { bd = d; best = { x, y }; }
    }
    return best;
  },

  /* slide the view there if it is off the open part of the screen */
  lookAt(x, y) {
    const p = Render.toScreen(x, y, 0);
    const u = UI.u || 1;
    if (p.x > 240 * u && p.x < window.innerWidth - 340 * u && p.y > 285 * u && p.y < window.innerHeight - 225 * u) return;
    const from = Render.snap();
    Render.centre(x - 1.6, y - 1.6); /* a little low on the screen, clear of the card */
    const to = Render.snap();
    Render.restore(from);
    Game.glide = { to, stay: true };
  },

  /* ---------------- drawing ---------------- */
  layer() {
    if (this.el) return this.el;
    const el = document.createElement('div');
    el.id = 'pointers';
    el.innerHTML = '<svg></svg>';
    document.body.appendChild(el);
    this.list = [];
    return (this.el = el);
  },

  pointer(x, y, turn, label, soft, small) {
    const el = this.layer();
    let p = this.list[this.used];
    if (!p) {
      p = document.createElement('div');
      p.innerHTML = '<div class="turn"><svg class="arrow" viewBox="0 0 40 52"><path d="M20 50 L3 27 H12.5 V3 H27.5 V27 H37 Z"/></svg></div><b></b>';
      el.appendChild(p);
      this.list.push(p);
    }
    this.used++;
    const cls = 'ptr' + (soft ? ' soft' : '') + (small ? ' small' : '');
    if (p.className !== cls) p.className = cls;
    p.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    p.firstChild.style.transform = 'rotate(' + turn + 'rad)';
    const b = p.lastChild, text = label ? tr(label) : '';
    if (b.textContent !== text) b.textContent = text;
    b.style.display = text ? '' : 'none';
    b.style.top = Math.cos(turn) > 0.3 ? '-86px' : Math.cos(turn) < -0.3 ? '62px' : '-42px';
  },

  /* an arrow over a place on the land; if it is out of sight, one at the edge of the screen that points to it */
  mark(x, y, label, soft) {
    const p = Render.toScreen(x, y, soft ? 26 : 8), W = window.innerWidth, H = window.innerHeight - 200 * (UI.u || 1);
    const inside = p.x > 40 && p.x < W - 40 && p.y > 90 && p.y < H;
    if (inside) { this.pointer(p.x, p.y - (soft ? 6 : 2), 0, label, soft); return; }
    if (soft) return;
    const cx = W / 2, cy = H / 2, q = Render.toScreen(x, y, 8), dx = q.x - cx, dy = q.y - cy, k = Math.min((W / 2 - 80) / Math.abs(dx || 1), (H / 2 - 100) / Math.abs(dy || 1));
    this.pointer(cx + dx * k, cy + dy * k, Math.atan2(dy, dx) - Math.PI / 2, ['This way', 'මේ පැත්තේ'], soft);
  },

  pointButton(sel, side) {
    const b = document.querySelector(sel);
    if (!b) return;
    const r = b.getBoundingClientRect();
    if (side === 'left') this.pointer(r.left - 2, r.top + r.height / 2, -Math.PI / 2, null);
    /* on a picture of a thing to build or make, a smaller arrow sits on the picture itself: the goods counted just above stay readable */
    else if (b.closest('#tiles')) this.pointer(r.left + r.width / 2, r.top + r.height * 0.3, 0, null, false, true);
    else this.pointer(r.left + r.width / 2, r.top + 2, 0, null);
  },

  /* the square of ground that is meant, traced on the land */
  ground(x, y, s) {
    const pts = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]].map(([a, b]) => { const p = Render.toScreen(a, b, 2); return Math.round(p.x) + ',' + Math.round(p.y); });
    this.polys += '<polygon points="' + pts.join(' ') + '"/>';
  },

  flush() {
    if (!this.el && !this.used && !this.polys) return;
    const el = this.layer();
    this.list.forEach((p, i) => { const show = i < this.used ? '' : 'none'; if (p.style.display !== show) p.style.display = show; });
    if (this.drawn !== this.polys) { this.drawn = this.polys; el.firstChild.innerHTML = this.polys; }
  },

  /* the card with the scribe's lesson */
  write(S, s, i) {
    const n = this.STEPS.length, soft = !s.build;
    const have = s.build ? ' <b>' + Math.min(s.n, Sim.count(S, s.build)) + '/' + s.n + '</b>' : '';
    this.say('<small>' + ts('lessonStep', { n: i + 1, of: n }) + '</small><h4>' + tr(s.t) + have + '</h4><p>' + tr(s.d) + '</p>' +
      '<div class="dots">' + this.STEPS.map((q, k) => '<i class="' + (k < i ? 'done' : k === i ? 'on' : '') + '"></i>').join('') + '</div>' +
      '<div class="row">' + (soft ? '<button class="go" data-act="lessonNext">' + ts('onward') + '</button>' : '') + '<button data-act="lessonEnd">' + ts('lessonEnd') + '</button></div>');
  },

  say(h) {
    if (h === this.card) return;
    this.card = h;
    let el = $('coach');
    if (!el) return;
    el.innerHTML = h;
    el.classList.toggle('hidden', !h);
    document.body.classList.toggle('coaching', !!h);
  },
};
/* what the scribe says for each lesson: its title, then what to do */
for (const s of Tutorial.STEPS) LINES[Tutorial.key(s)] = [s.t[0] + '. ' + s.d[0], s.t[1] + '. ' + s.d[1]];
