'use strict';
/* Panels, menus and story boxes (plain HTML over the canvas). */
const $ = (id) => document.getElementById(id);
const tr = (p) => I18n.t(p);
const ts = (k, v) => I18n.s(k, v);

const UI = {
  tab: 'goals', cat: 'town', trade: {}, last: {}, dialogOpen: false,

  /* the side panel stays shut until the player asks for it */
  panelChoice: null,
  panelOpen() { return this.panelChoice === true; },
  chrome() {
    const open = this.panelOpen();
    document.body.classList.toggle('nopanel', !open);
    const deck = $('deck').offsetHeight;
    if (deck && deck !== this.deckH) { this.deckH = deck; document.documentElement.style.setProperty('--deck', deck + 'px'); }
    if (this.menuLabel !== ts('menuBtn')) { this.menuLabel = ts('menuBtn'); $('menuBtn').innerHTML = this.icon('lotus') + ' ' + this.menuLabel; }
  },

  /* set only when changed, so that buttons under the pointer survive */
  put(id, html) {
    if (this.last[id] === html) return false;
    const el = $(id);
    if (!el) return false; /* a page and a script of different ages must not take the other panels down with them */
    if (el.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return false;
    /* a button that is being pressed is not redrawn from under the pointer */
    if (el.matches(':active')) return false;
    this.last[id] = html;
    el.innerHTML = html;
    return true;
  },
  reset() { this.last = {}; this.trade = {}; this.tab = 'goals'; this.cat = 'town'; this.panelChoice = null; this.dialogOpen = false; $('toasts').innerHTML = ''; $('dialog').classList.add('hidden'); $('omen').classList.add('hidden'); $('popbox').classList.add('hidden'); document.body.classList.remove('demolishing'); },

  icon(g) { return Icons.svg(g); },
  costText(cost) { return Object.keys(cost || {}).map((g) => '<span class="c">' + this.icon(g) + cost[g] + '</span>').join(''); },
  costTitle(cost) { return Object.keys(cost || {}).map((g) => tr(GOODS[g].n) + ' ' + cost[g]).join(', '); },

  /* ---------------- the frame: what there is, what day it is, what to do next ---------------- */
  top(S) {
    const R = S.res;
    const goods = ['rice', 'kurakkan', 'flour', 'fish', 'meat', 'jak', 'veg', 'coconut', 'cotton', 'oil', 'wood', 'stone', 'iron', 'salt', 'cloth', 'areca', 'pepper', 'cardamom', 'spear', 'bow', 'sword', 'gun'];
    let h = '';
    for (const g of goods) {
      const n = Math.floor(R[g]);
      if (!n && !['rice', 'wood', 'stone', 'salt'].includes(g)) continue;
      h += '<span data-g="' + g + '" class="res' + (g === 'salt' && n <= 0 || g === 'rice' && Sim.food(S) < 1 ? ' low' : '') + '" title="' + tr(GOODS[g].n) + '">' + this.icon(g) + '<b>' + n + '</b></span>';
    }
    this.put('goods', h);
    /* a rich kingdom has too many goods for one line */
    $('goods').classList.toggle('many', h.split('class="res').length > 13);
    $('goods').title = ts('vaultTip');
    const pop = Math.round(S.popularity), going = Sim.moodTarget(S);
    const line = (icon, n, label, low, act) => '<span class="line' + (low ? ' low' : '') + (act ? ' ask" data-act="' + act : '') + '" title="' + label + '">' + this.icon(icon) + '<b>' + n + '</b><small>' + label + '</small></span>';
    let k = line('silver', Math.floor(R.silver), tr(GOODS.silver.n));
    k += line(pop >= 50 ? 'happy' : pop >= 40 ? 'calm' : 'angry', pop + (going > S.popularity + 1 ? ' ▲' : going < S.popularity - 1 ? ' ▼' : ''), ts('popularity') + ' — ' + ts('popAsk'), pop < 50, 'pop');
    k += line('people', S.pop + '/' + Sim.capacity(S), ts('population') + ' · ' + S.idle + ' ' + ts('idle'));
    if (S.merit) k += line('merit', S.merit, ts('merit'));
    this.put('book', k);
    this.strip();
    this.quest(S);
    this.chrome();
  },

  /* the year and the season, and nothing more */
  timeline(S) {
    const m = MISSIONS[S.mi], year = m.endless ? S.year : m.year;
    const sky = Sim.raining(S) ? '<em class="sky wet">' + this.icon('rain') + ts('seasonRain') + '</em>' : Sim.riverDry(S) ? '<em class="sky dry">' + this.icon('sun') + ts('seasonDry') + '</em>' : '<em class="sky">' + this.icon('water') + ts('seasonFlow') + '</em>';
    this.put('tlNow', '<b>' + year + '</b><span class="sub" title="' + ts('kannaTip') + '">' + ts(Sim.kanna(S.month)) + ' ' + sky + '</span>');
  },

  /* why the people are glad or sorry, at a glance: opened by clicking the face in the scribe's book */
  pop(S, view) {
    const el = $('popbox');
    el.classList.toggle('hidden', !view.pop);
    if (!view.pop) return;
    const face = (v) => '<span class="face ' + (v > 0 ? 'good' : v < 0 ? 'bad' : 'calm') + '">' + this.icon(v > 0 ? 'happy' : v < 0 ? 'angry' : 'calm') + '</span>';
    const now = Math.round(S.popularity), next = Math.round(Sim.moodTarget(S));
    let h = '<button class="shut" data-act="pop">✕</button><b class="head">' + ts('popularity') + ' ' + now + '</b>' +
      '<p class="going ' + (next > now ? 'good' : next < now ? 'bad' : '') + '">' + (next > now ? '▲ ' : next < now ? '▼ ' : '● ') + ts('popNext', { n: next }) + '</p><ul>';
    for (const [v, n] of Sim.moodParts(S, true)) h += '<li>' + face(v) + '<em>' + tr(n) + '</em><i class="' + (v > 0 ? 'good' : v < 0 ? 'bad' : '') + '">' + (v > 0 ? '+' : '') + v + '</i></li>';
    h += '</ul>';
    for (const [key, names] of [['ration', 'ratL'], ['tax', 'taxL']]) {
      h += '<div class="set"><em>' + ts(key) + '</em><span class="seg">';
      for (const v of [0, 1, 2, 3]) h += '<button data-act="policy" data-k="' + key + '" data-v="' + v + '" class="' + (S[key] === v ? 'on' : '') + '">' + tr(STR[names])[v] + '</button>';
      h += '</span></div>';
    }
    this.put('popbox', h + '<small>' + ts('popRule') + '</small>');
  },

  /* the upright row of buttons beside the map */
  strip() {
    const open = this.panelOpen();
    const btn = (k, icon, label) => '<button data-act="sheet" data-k="' + k + '" class="' + (open && this.tab === k ? 'on' : '') + '" title="' + label + '">' + this.icon(icon) + '<span>' + label + '</span></button>';
    /* nothing is offered before it has a use: no trade without caravans, no army page without the means of one */
    const S = Game.S, lesson = MISSIONS[S.mi].lesson;
    const trade = !lesson && (Sim.allowed(S, 'madige') || S.caravans.length), forces = !lesson && (Sim.allowed(S, 'barracks') || Sim.allowed(S, 'angam') || S.units.some((u) => u.side === 0 && u.k !== 'king'));
    this.put('strip', '<button data-act="delmode" id="delBtn" class="' + (Game.view.demolish ? 'on' : '') + '" title="' + ts('delTip') + '">' + this.icon('del') + '<span>' + ts('del') + '</span></button>'
      + btn('goals', 'goals', ts('goals')) + btn('people', 'people', ts('people')) + (trade ? btn('trade', 'scales', ts('trade')) : '') + (lesson ? '' : btn('court', 'parasol', ts('court'))) + (forces ? btn('forces', 'arms', ts('forces')) : ''));
  },

  /* what to do next, always in sight */
  quest(S) {
    const m = MISSIONS[S.mi], el = $('quest');
    el.classList.toggle('hidden', !m.goals.length);
    if (!m.goals.length) return;
    const parts = Math.max(1, ...m.goals.map((g) => g.s || 1));
    let h = '<b>' + tr(m.title) + '</b>' + (parts > 1 ? '<small>' + ts('part', { n: S.stage, of: parts }) + '</small>' : '') + '<ul class="goals">', hint = '', done = 0, shown = 0;
    m.goals.forEach((g, i) => {
      if ((g.s || 1) > S.stage) return;
      if (S.goals[i]) { done++; return; }
      const [have, need] = Sim.goalValue(S, g);
      if (!hint && !m.lesson) hint = Deck.hint(S, g);
      if (++shown > 4) return;
      const count = ['time', 'relic', 'retake', 'reach', 'waves'].includes(g.k) || (g.k === 'destroy' && need < 2) ? '' : ' <b>' + (g.k === 'work' ? have + '%' : Math.min(have, need) + '/' + need) + '</b>';
      h += '<li>' + this.goalText(S, g) + count + '</li>';
    });
    h += '</ul>' + (done ? '<small class="good">' + ts('doneCount', { n: done }) + '</small>' : '') + (hint ? '<p class="next"><em>' + ts('next_') + '</em> ' + hint + '</p>' : '');
    this.put('quest', h);
  },

  /* ---------------- right panel ---------------- */
  goalText(S, g) {
    switch (g.k) {
      case 'build': return ts('g_build', { name: tr(BUILDINGS[g.type].n), n: g.n });
      case 'lesson': return ts('g_lesson');
      case 'stock': return ts('g_stock', { name: tr(GOODS[g.g].n), n: g.n });
      case 'army': return ts('g_army', { name: g.type ? tr(UNITS[Sim.kindOf(Game.S, g.type, 0)].n) : ts('g_fighters'), n: g.n });
      case 'time': { const left = Math.max(0, Math.ceil(g.sec - S.t)); return ts('g_time', { left: Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') }); }
      case 'work': return ts('g_work', { name: tr(WORKS[g.w].n) });
      case 'rite': return tr(RITES[g.r].n);
      case 'destroy': return ts('g_destroy_' + g.type);
      default: return ts('g_' + g.k, { n: g.n });
    }
  },

  side(S) {
    for (const b of document.querySelectorAll('#tabs button[data-tab]')) {
      b.textContent = ts(b.dataset.tab);
      b.classList.toggle('on', b.dataset.tab === this.tab);
    }
    let h = '';
    const m = MISSIONS[S.mi];
    if (this.tab === 'goals') {
      h += '<h3>' + tr(m.title) + '</h3>';
      const parts = Math.max(1, ...m.goals.map((g) => g.s || 1));
      if (parts > 1) h += '<small class="part">' + ts('part', { n: S.stage, of: parts }) + '</small>';
      if (!m.goals.length) h += '<p>' + ts('freeGoal') + '</p>';
      h += '<ul class="goals">';
      m.goals.forEach((g, i) => {
        if ((g.s || 1) > S.stage) return;
        const [have, need] = Sim.goalValue(S, g);
        const count = ['time', 'relic', 'retake', 'reach', 'waves', 'work0'].includes(g.k) || (g.k === 'destroy' && need < 2) ? '' : ' <b>' + (g.k === 'work' ? have + '%' : Math.min(have, need) + '/' + need) + '</b>';
        h += '<li class="' + (S.goals[i] ? 'done' : '') + '">' + this.goalText(S, g) + (S.goals[i] ? '' : count) + '</li>';
      });
      h += '</ul>';
      if (S.stage < parts) h += '<small>' + ts('moreOrders') + '</small>';
      const works = m.works || [];
      if (works.length) {
        h += '<h4>' + ts('works') + '</h4>';
        for (const k of works) {
          const p = S.projects[k] || 0, W = WORKS[k];
          h += '<div class="work"><b>' + tr(W.n) + '</b><div class="costs">' + this.costText(W.cost) + '</div>';
          if (p >= 1) h += '<em>' + ts('done') + '</em>';
          else h += '<div class="meter"><i style="width:' + Math.floor(p * 100) + '%"></i></div><button data-act="work" data-k="' + k + '">' + ts(S.working === k ? 'workStop' : 'workStart') + '</button>' + (S.working === k && S.stalled ? ' <em>' + ts('workStall') + '</em>' : '');
          h += '</div>';
        }
      }
      if (Sim.count(S, 'devale') || m.goals.some((g) => g.k === 'perahera')) {
        const can = Sim.canPerahera(S);
        h += '<button class="wide" data-act="perahera"' + (can === true ? '' : ' disabled') + '>' + ts('perahera') + '</button><small>' + (can === true || can === 'cost' ? ts('peraCost') : ts(can)) + '</small>';
      }
    } else if (this.tab === 'people') {
      for (const [key, names, vals] of [['ration', 'ratL', [0, 1, 2, 3]], ['tax', 'taxL', [0, 1, 2, 3]], ['labour', 'labL', [0, 1, 2, 3]]]) {
        h += '<h4>' + ts(key) + '</h4><div class="seg">';
        for (const v of vals) h += '<button data-act="policy" data-k="' + key + '" data-v="' + v + '" class="' + (S[key] === v ? 'on' : '') + '">' + tr(STR[names])[v] + (key === 'tax' ? '<small>+' + Math.round(Sim.taxIncome(S, v) * 60) + '</small>' : '') + '</button>';
        h += '</div>';
        if (key === 'tax') h += '<p class="taxnow">' + this.icon('silver') + ts('taxNow', { n: Math.round(Sim.taxIncome(S, S.tax) * 60) }) + '</p>';
      }
      h += '<small>' + ts('labHint') + '</small><h4>' + ts('moodWhy') + '</h4><table>';
      for (const [v, n] of Sim.moodParts(S)) h += '<tr><td>' + tr(n) + '</td><td class="' + (v < 0 ? 'bad' : 'good') + '">' + (v > 0 ? '+' : '') + v + '</td></tr>';
      h += '</table><p>' + ts('popularity') + ' <b>' + Math.round(S.popularity) + '</b> — ' + ts('moodGoing', { n: Math.round(Sim.moodTarget(S)) }) + '</p>';
    } else if (this.tab === 'trade') h += this.tradeHtml(S);
    else if (this.tab === 'forces') h += this.forcesHtml(S);
    else {
      for (const c in S.chiefs) {
        const C = CHIEFS[c], v = Math.round(S.chiefs[c]);
        h += '<div class="chief"><canvas class="face" data-who="' + c + '" width="52" height="52"></canvas><div><b>' + tr(C.n) + '</b><small>' + tr(C.role) + '</small><div class="meter"><i style="width:' + v + '%" class="' + (v >= 60 ? '' : 'low') + '"></i></div><small>' + ts(v >= 60 ? 'loyal' : 'wavering') + ' · ' + tr(C.b) + '</small></div></div>';
      }
      h += this.levyHtml(S);
    }
    if (this.put('panel', h)) for (const cv of document.querySelectorAll('#panel canvas.face')) this.face(cv, cv.dataset.who);
  },

  /* the provinces, and what each would answer */
  levyHtml(S) {
    let h = '<h4>' + ts('levy') + '</h4>';
    if (!Sim.levyOpen(S)) return h + '<small>' + ts('levy_peace') + '</small>';
    h += '<small>' + ts('levyNote') + '</small>';
    const L = Sim.levyState(S);
    for (const id in DISAVAS) {
      const D = DISAVAS[id], loyal = Sim.loyalty(S, id), due = L.due.find((d) => d.id === id), last = L.last[id];
      h += '<div class="caravan"><b>' + tr(D.n) + '</b> <span class="kindof">' + tr(UNITS[Sim.kindOf(S, D.k, 0)].n) + ' · ' + ts('levyFar', { n: D.far * 35 }) + '</span>';
      h += '<div class="meter"><i style="width:' + loyal + '%" class="' + (loyal >= 50 ? '' : 'low') + '"></i></div><small>' + ts('loyalty') + ' ' + loyal + '/100</small>';
      if (due) h += '<p class="good"><b>' + ts('levyComing', { n: due.n, s: Math.max(0, Math.ceil(due.at - S.t)) }) + '</b></p>';
      else h += '<div class="seg">' + GIFTS.map((G, i) => {
        const can = Sim.canLevy(S, id, i);
        return '<button data-act="levy" data-k="' + id + '" data-v="' + i + '"' + (can === true ? '' : ' disabled') + ' title="' + (can === true ? this.costTitle(G.cost) : ts('levy_' + can)) + '">' + tr(G.n) + (G.pts ? '<small>+' + G.pts + ' · ' + this.costText(G.cost) + '</small>' : '<small>&nbsp;</small>') + '</button>';
      }).join('') + '</div>';
      if (last) h += '<small>' + ts('levyLast', { score: last.score, n: last.men }) + ' <button data-act="letter" data-k="' + id + '">' + ts('levyRead') + '</button></small>';
      h += '</div>';
    }
    return h;
  },

  /* the disava's answer, with the reckoning that led to it */
  letter(S, id) {
    const D = DISAVAS[id], R = Sim.levyState(S).last[id];
    if (!R) return;
    const kind = R.men >= 8 ? 'full' : R.men >= 5 ? 'half' : R.men ? 'few' : 'none';
    let h = '<div class="letter"><h2>' + ts('letterFrom', { p: tr(D.n) }) + '</h2><p class="story">“' + ts('reply_' + kind, { p: tr(D.n), n: R.men }) + '”</p><table>';
    for (const [k, v] of R.parts) h += '<tr><td>' + ts('pt_' + k) + '</td><td class="' + (v < 0 ? 'bad' : 'good') + '">' + (v > 0 ? '+' : '') + v + '</td></tr>';
    h += '<tr class="sum"><td>' + ts('pt_total') + '</td><td>' + R.score + '</td></tr></table>';
    h += '<p class="note">' + ts('levyScale') + '</p>';
    h += '<p><b>' + (R.men ? ts('levySends', { n: R.men, unit: tr(UNITS[Sim.kindOf(S, D.k, 0)].n), s: R.wait }) : ts('levyRefused')) + '</b></p><button data-act="resume">' + ts('resume') + '</button></div>';
    this.screen(h, 'veil');
  },

  tradeState(S, c) {
    let o = this.trade[c.id];
    if (!o) o = this.trade[c.id] = c.order ? Object.assign({}, c.order) : { place: 'puttalam', sell: 'areca', sellQty: 40, buy: 'salt', buyQty: 30, escort: false, auto: false };
    return o;
  },

  tradeHtml(S) {
    let h = '';
    if (!S.caravans.length) h += '<p>' + ts('noCaravan') + '</p>';
    const sel = (c, key, options, value) => '<select data-change="trade" data-c="' + c.id + '" data-k="' + key + '">' + options.map(([v, label]) => '<option value="' + v + '"' + (v === value ? ' selected' : '') + '>' + label + '</option>').join('') + '</select>';
    S.caravans.forEach((c, i) => {
      h += '<div class="caravan"><b>' + ts('caravan', { n: i + 1 }) + '</b>';
      if (c.state === 'away') {
        h += ' <span>' + ts('away', { p: tr(PLACES[c.order.place].n) }) + '</span><div class="meter"><i id="car' + c.id + '"></i></div>';
        if (c.order.auto) h += '<button data-act="stopauto" data-c="' + c.id + '">' + ts('stopAuto') + '</button>';
      } else {
        const o = this.tradeState(S, c), P = PLACES[o.place];
        const goods = Object.keys(GOODS).filter((g) => g !== 'silver');
        const sells = [['', ts('nothingSel')], ...goods.map((g) => [g, tr(GOODS[g].n) + (P.buys[g] ? ' ★' : '')])];
        const buys = [['', ts('nothingSel')], ...Object.keys(P.sells).map((g) => [g, tr(GOODS[g].n)])];
        if (o.buy && !P.sells[o.buy]) o.buy = '';
        h += '<label>' + ts('to') + sel(c, 'place', Object.keys(PLACES).map((p) => [p, tr(PLACES[p].n) + (S.closed[p] ? ' — ' + ts('closedRoad') : '')]), o.place) + '</label>';
        h += '<label>' + ts('sell') + sel(c, 'sell', sells, o.sell) + sel(c, 'sellQty', [[10, '10'], [20, '20'], [40, '40']], o.sellQty) + '</label>';
        h += '<label>' + ts('buy') + sel(c, 'buy', buys, o.buy) + sel(c, 'buyQty', [[10, '10'], [30, '30'], [60, '60']], o.buyQty) + '</label>';
        h += '<label class="chk"><input type="checkbox" data-change="trade" data-c="' + c.id + '" data-k="escort"' + (o.escort ? ' checked' : '') + '> ' + ts('escort') + '</label>';
        h += '<label class="chk"><input type="checkbox" data-change="trade" data-c="' + c.id + '" data-k="auto"' + (o.auto ? ' checked' : '') + '> ' + ts('auto') + '</label>';
        h += '<button class="wide" data-act="send" data-c="' + c.id + '"' + (S.closed[o.place] ? ' disabled' : '') + '>' + ts('send') + '</button>';
      }
      h += '</div>';
    });
    h += '<h4>' + ts('prices') + '</h4>';
    for (const p in PLACES) {
      const P = PLACES[p];
      h += '<div class="price' + (S.closed[p] ? ' shut' : '') + '"><b>' + tr(P.n) + '</b>';
      h += '<div>' + ts('theyPay') + ': ' + Object.keys(P.buys).map((g) => tr(GOODS[g].n) + ' ' + Math.round(Sim.sellPrice(S, p, g) * 10)).join(', ') + '</div>';
      h += '<div>' + ts('theySell') + ': ' + Object.keys(P.sells).map((g) => tr(GOODS[g].n) + ' ' + Math.round(Sim.buyPrice(S, p, g) * 10)).join(', ') + '</div></div>';
    }
    return h;
  },

  /* every soldier on the field, ours and theirs; the figures are filled in by bars() so the rows stay under the pointer */
  forcesHtml(S) {
    let h = '';
    for (const [side, key] of [[0, 'ours'], [1, 'foes']]) {
      const list = S.units.filter((u) => u.side === side);
      h += '<h4>' + ts(key) + ' (' + list.length + ')</h4>';
      if (!list.length) h += '<p>' + ts('nobody') + '</p>';
      for (const u of list) h += '<button class="fighter' + (side ? ' foe' : '') + '" data-act="pick" data-id="' + u.id + '"><b>' + this.unitName(u) + '</b><span id="fs' + u.id + '"></span><i class="meter"><i id="fb' + u.id + '"></i></i></button>';
    }
    return h;
  },
  unitName(u) { return tr(u.who ? WHO[u.who].n : UNITS[Sim.kindOf(Game.S, u.k, u.side)].n); },
  unitStats(S, u) { return ts('health') + ' <b>' + Math.ceil(u.hp) + '/' + Math.round(u.max) + '</b> · ' + ts('attack') + ' <b>' + Math.round(Sim.damageOf(S, u)) + '</b>'; },

  bars(S) {
    if (this.tab === 'forces') for (const u of S.units) {
      const t = $('fs' + u.id), bar = $('fb' + u.id);
      if (!t || !bar) continue;
      const text = this.unitStats(S, u);
      if (t.innerHTML !== text) t.innerHTML = text;
      bar.style.width = Math.max(0, Math.min(100, u.hp / u.max * 100)) + '%';
    }
    for (const c of S.caravans) { const el = $('car' + c.id); if (el) el.style.width = Math.min(100, c.t / c.total * 100) + '%'; }
  },

  /* ---------------- bottom: building and mustering ---------------- */
  build(S, view) {
    const allow = MISSIONS[S.mi].build;
    const cats = Object.keys(CATS).filter((c) => Object.keys(BUILDINGS).some((k) => BUILDINGS[k].cat === c && (!allow || allow.includes(k))));
    if (!cats.includes(this.cat)) this.cat = cats[0];
    const want = Deck.wanted(S), wantCat = new Set([...want].map((k) => BUILDINGS[k].cat));
    this.put('cats', cats.map((c) => '<button data-act="cat" data-k="' + c + '" class="' + (c === this.cat ? 'on' : '') + (wantCat.has(c) ? ' want' : '') + '">' + tr(CATS[c]) + '</button>').join(''));
    let h = '';
    for (const k in BUILDINGS) {
      const B = BUILDINGS[k];
      if (B.cat !== this.cat || (allow && !allow.includes(k))) continue;
      const poor = Object.keys(B.cost).some((g) => S.res[g] < B.cost[g]);
      const fresh = MISSIONS[S.mi].fresh && MISSIONS[S.mi].fresh.includes(k) && !Sim.count(S, k);
      h += '<button class="tile' + (view.build === k ? ' on' : '') + (poor ? ' poor' : '') + (want.has(k) ? ' want' : '') + (fresh ? ' fresh" data-new="' + ts('new_') : '') + '" data-act="build" data-k="' + k + '" title="' + tr(B.n) + ' — ' + tr(B.d) + ' (' + this.costTitle(B.cost) + ')"><canvas class="thumb" data-type="' + k + '" width="76" height="52"></canvas><span>' + tr(B.n) + '</span><span class="costs">' + this.costText(B.cost) + '</span></button>';
    }
    if (this.cat === 'army') {
      for (const k in UNITS) {
        const U = UNITS[k];
        if (!U.cost || !Sim.unitOpen(S, k)) continue;
        const can = Sim.canTrain(S, k), look = Sim.kindOf(S, k, 0), name = UNITS[look].n;
        const n = S.units.filter((u) => u.side === 0 && u.k === k).length, q = S.queue.filter((p) => p.k === k).length;
        h += '<button class="tile unit' + (can === true ? '' : ' poor') + '" data-act="train" data-k="' + k + '" title="' + ts('train') + ': ' + tr(name) + ' (' + this.costTitle(U.cost) + ')"><canvas class="who" data-type="' + look + '" width="120" height="112"></canvas><span>' + tr(name) + ' <b>' + n + (q ? ' +' + q : '') + '</b></span><span class="costs">' + this.costText(U.cost) + '</span></button>';
      }
      h += '<button class="tile text" data-act="all">' + ts('selectAll') + '</button>';
    }
    if (this.put('tiles', h)) {
      for (const cv of document.querySelectorAll('#tiles canvas.thumb')) Render.thumb(cv, cv.dataset.type);
      for (const cv of document.querySelectorAll('#tiles canvas.who')) Render.unitThumb(cv, cv.dataset.type);
    }
  },

  /* who is chosen: the name in both tongues, how much life is left in them, and what they can do */
  unitCard(S, list, by, hid) {
    const one = list.length === 1 ? list[0] : null, other = I18n.lang === 'si' ? 0 : 1;
    const names = one ? (one.who ? WHO[one.who].n : UNITS[Sim.kindOf(S, one.k, one.side)].n) : null;
    const hp = list.reduce((a, u) => a + u.hp, 0), max = list.reduce((a, u) => a + u.max, 0);
    /* the painting of him, or of the most numerous kind among them */
    const top = one ? null : Object.keys(by).sort((a, z) => by[z] - by[a])[0];
    const kind = Sim.kindOf(S, one ? one.k : top, list[0].side);
    const card = one && one.who && CARDS.cards[one.who] ? one.who : CARDS.cards['u_' + kind] ? 'u_' + kind : null;
    let h = (card ? '<canvas class="ucard" data-card="' + card + '" width="168" height="240"></canvas>' : '') + '<div class="uhead"><b>' + (one ? tr(names) : ts('selected', { n: list.length })) + '</b>' + (one ? '<i>' + names[other] + '</i>' : '') + '</div>';
    h += '<div class="meter life"><i class="' + (hp < max * 0.35 ? 'low' : '') + '" style="width:' + Math.round(Math.max(0, Math.min(100, hp / max * 100))) + '%"></i></div>';
    h += '<span class="ustats">' + (one ? this.unitStats(S, one) : Object.keys(by).map((k) => tr(UNITS[Sim.kindOf(S, k, list[0].side)].n) + ' ×' + by[k]).join(' · '));
    return h + (hid ? ' · <em>' + hid + ' ' + ts('hiddenTag') + '</em>' : '') + '</span>';
  },

  info(S, view) {
    let h = '', card = false;
    if (view.demolish) h = '<b>' + this.icon('del') + ' ' + ts('del') + '</b> <span>' + ts('delHelp') + '</span>';
    else if (view.build) {
      const B = BUILDINGS[view.build];
      /* how far a load would have to go from where the pointer is */
      const to = view.hover && Sim.carries(view.build) && Sim.depot(S, view.build, view.hover.x, view.hover.y);
      h = '<b>' + tr(B.n) + '</b> <span>' + tr(B.d) + '</span><br><small>' + (view.why ? '<em class="bad">' + ts(view.why) + '</em> · ' : '') + (to ? this.haulText(S, to) + ' · ' : '') + ts('cancel') + '</small>';
    } else if (view.sel.size) {
      const list = S.units.filter((u) => view.sel.has(u.id));
      if (list.length) {
        const by = {};
        for (const u of list) by[u.k] = (by[u.k] || 0) + 1;
        const hid = list.filter((u) => Sim.hidden(S, u)).length;
        const climb = list.some((u) => Sim.canMount(u)) && S.blds.some((b) => Sim.WALLS[b.type]);
        h = this.unitCard(S, list, by, hid) + this.ordersHtml(list, view) + '<small>' + ts(view.pick === 'patrol' ? 'patrolHint' : 'moveHint') + (climb ? ' ' + ts('wallSel') : '') + '</small>';
        card = true;
      }
    } else if (view.selB) {
      const b = S.C.byId.get(view.selB);
      if (b) {
        const B = BUILDINGS[b.type];
        h = '<b>' + tr(B.n) + '</b> <span>' + tr(B.d) + '</span><br>' + this.waterHtml(S, b) + '<small>' + (B.yard || B.line ? '' : ts('health') + ' ' + Math.ceil(b.hp) + '/' + b.max);
        if (B.jobs) h += ' · ' + ts('workers') + ' ' + b.staff + '/' + B.jobs;
        if (B.up) h += ' · ' + ts('level', { n: b.lvl || 1 });
        h += '</small> ';
        h += this.actsHtml(S, b);
        if (b.type === 'granary' || b.type === 'palace') h += this.storeHtml(S);
        if (b.type === 'armory') h += this.armsHtml(S);
        if (B.yard) h += this.vaultHtml(S);
        if (B.modes) h += '<span class="seg">' + ts('makes') + ': ' + B.modes.map((m) => '<button data-act="mode" data-k="' + m + '" class="' + (b.mode === m ? 'on' : '') + '">' + tr(GOODS[m].n) + '</button>').join('') + '</span> ';
      }
    } else if (view.selA) {
      const a = Game.animals().find((q) => q.id === view.selA);
      if (a) h = this.animalHtml(S, a);
    }
    if (S.queue.length) h += (h ? '<br>' : '') + '<small>' + ts('training') + ': ' + S.queue.map((q) => tr(UNITS[Sim.kindOf(S, q.k, 0)].n) + ' ' + Math.ceil(q.left) + 's').slice(0, 5).join(', ') + '</small>';
    if (this.put('info', h)) for (const cv of document.querySelectorAll('#info canvas.ucard')) Render.card(cv, cv.dataset.card);
    $('info').classList.toggle('hidden', !h);
    $('info').classList.toggle('unit', card);
    document.body.classList.toggle('carded', card);
  },

  haulText(S, to) {
    const p = Math.round(Sim.haulAt(to.d) * 100), text = ts('haulNote', { d: Math.round(to.d), p });
    return p < 90 ? '<em class="bad">' + text + '</em>' : text;
  },

  /* what has been clicked in the fields and the forest */
  animalHtml(S, a) {
    const game = a.kind === 'deer' || a.kind === 'sambar' || a.kind === 'boar';
    let h = '<b>' + ts('an_' + a.kind) + '</b> <span>' + ts('ad_' + a.kind) + '</span>';
    if (!game) return h;
    if (a.hunted) return h + '<br><small><em>' + ts('huntOn') + '</em></small>';
    const r = Sim.hunterFor(S, a);
    if (!r.b) return h + '<br><small><em class="bad">' + ts('hunt_' + r.why) + '</em></small>';
    return h + '<div class="acts"><button class="act" data-act="sendHunt">' + this.icon('meat') + '<span>' + ts('huntThis', { n: HUNT.meat }) + '</span></button></div>';
  },

  /* the standing orders, and for more than one fighter the formations */
  ordersHtml(list, view) {
    const men = list.filter((u) => u.k !== 'relic');
    if (!men.length) return '';
    const all = (key, v) => men.every((u) => u[key] === v);
    const btn = (act, k, icon, label, on, tip) => '<button class="act cmd' + (on ? ' on' : '') + '" data-act="' + act + '" data-k="' + k + '"' + (tip ? ' title="' + tip + '"' : '') + '>' + this.icon(icon) + '<span>' + label + '</span></button>';
    let h = '<div class="acts">' + btn('cmd', 'hunt', 'c_hunt', ts('cmd_hunt'), all('stance', 'hunt')) + btn('cmd', 'hold', 'c_hold', ts('cmd_hold'), all('stance', 'hold'))
      + btn('cmd', 'patrol', 'c_patrol', ts('cmd_patrol'), view.pick === 'patrol' || all('stance', 'patrol')) + btn('cmd', 'stop', 'c_stop', ts('cmd_stop'), false) + '</div>';
    if (men.length > 1) {
      h += '<div class="acts">' + FORMS.map((f) => btn('form', f, 'f_' + f, ts('form_' + f), all('form', f), ts('form_' + f + '_tip'))).join('') + '</div>';
      const now = FORMS.find((f) => all('form', f));
      if (now) h += '<small><em>' + ts('form_' + now + '_tip') + '</em></small><br>';
    }
    return h;
  },

  /* the royal treasury: everything there is, sorted */
  vaultHtml(S) {
    let h = '<div class="vault">';
    for (const [key, goods] of [['vFood', FOODS], ['vMat', ['wood', 'stone', 'iron', 'salt', 'cloth', 'coconut', 'cotton']], ['vTrade', ['silver', 'oil', 'areca', 'pepper', 'cardamom']], ['vArms', ['spear', 'bow', 'gun']]]) {
      h += '<div><b>' + ts(key) + '</b>';
      for (const g of goods) {
        const n = Math.floor(S.res[g]);
        h += '<span class="item' + (n ? '' : ' none') + '">' + this.icon(g) + '<span>' + tr(GOODS[g].n) + '</span><em>' + n + '</em></span>';
      }
      h += '</div>';
    }
    return h + '</div>';
  },

  /* the first thing to know about a field, a canal or a tank: where its water is */
  waterHtml(S, b) {
    const line = (good, text) => '<div class="water ' + (good ? 'yes' : 'no') + '">' + this.icon('water') + '<span>' + text + '</span></div>';
    const line2 = (text) => '<div class="water yes">' + this.icon('meat') + '<span>' + text + '</span></div>';
    if (b.type === 'house' && b.drink !== undefined && Sim.allowed(S, 'tank')) return line(!!b.drink, ts('drink_' + (b.drink || 'none')));
    if (b.type === 'hunter' && b.prey) return line2(ts('huntNow', { beast: ts('beast_' + b.prey.k) }));
    if (b.type === 'fishery') return b.water ? line(true, ts('fish_' + b.water)) : line(false, ts(Sim.riverDry(S) ? 'fishDry' : 'fishNone'));
    if (b.type === 'paddy' || b.type === 'vegplot') return b.water ? line(true, ts('water_' + b.water)) : line(false, ts(Sim.riverDry(S) ? 'noWaterDry' : 'noWater'));
    if (b.type === 'canal') return b.reach > 0 ? line(true, ts('canalRuns', { n: b.reach - 1 })) : line(false, ts(Sim.riverDry(S) ? 'canalLow' : 'canalDry'));
    if (b.type === 'tank') return line(b.level > 0.02, ts('tankLevel', { n: Math.round(b.level * 100) }) + ' · ' + ts('tankFields', { n: b.fields || 0 }) + ' · ' + ts(b.fed ? 'tankRiver' : Sim.raining(S) ? 'tankRain' : Sim.riverDry(S) ? 'tankStore' : 'tankStill') + ' · ' + ts('tankSprings'));
    return '';
  },

  /* what can be done at the building that has been clicked */
  actsHtml(S, b) {
    const B = BUILDINGS[b.type];
    if (B.enemy) return '';
    const btn = (act, k, label, cost, poor) => '<button class="act' + (poor ? ' poor' : '') + '" data-act="' + act + '"' + (k ? ' data-k="' + k + '"' : '') + '><span>' + label + '</span>' + (cost ? '<span class="costs">' + this.costText(cost) + '</span>' : '') + '</button>';
    const notes = [];
    let acts = '';
    const gives = Sim.rateOf(S, b), craft = CRAFT[b.type];
    if (craft && S.res[craft.from] < 1) notes.push('<em class="bad">' + ts('noInput', { g: tr(GOODS[craft.from].n) }) + '</em>');
    else if (gives) notes.push(b.staff ? ts('makesRate', { g: tr(GOODS[gives[0]].n), n: gives[1] > 0 ? Math.max(1, Math.round(gives[1] * 60)) : 0 }) : ts('noWorkers'));
    if (b.type === 'paddy' || b.type === 'chena') notes.push(ts(Sim.kanna(S.month)));
    if (BUILDINGS[b.type].makes && S.res[b.mode] >= Sim.armsRoom(S)) notes.push('<em class="bad">' + ts('armsFull') + '</em>');
    if (b.type === 'house') notes.push(ts('rooms', { cap: Sim.capacity(S), pop: S.pop }));
    if (Sim.carries(b.type)) { const to = Sim.depot(S, b.type, b.x, b.y); if (to) notes.push(this.haulText(S, to)); }
    if (Sim.WALLS[b.type]) notes.push(ts('onWall', { n: S.units.filter((u) => u.up === b.id).length, of: Sim.WALLS[b.type].length }), ts('wallHint'));
    for (const k in UNITS) {
      const U = UNITS[k];
      if (!U.cost || U.at !== b.type || !Sim.unitOpen(S, k)) continue;
      const n = S.units.filter((u) => u.side === 0 && u.k === k).length, q = S.queue.filter((p) => p.k === k).length;
      acts += btn('train', k, ts('train') + ': ' + tr(UNITS[Sim.kindOf(S, k, 0)].n) + ' <b>' + n + (q ? ' +' + q : '') + '</b>', U.cost, Sim.canTrain(S, k) !== true);
    }
    if (B.up) {
      const up = Sim.nextUpgrade(b);
      if (up) acts += btn('upgrade', '', '⬆ ' + ts('upgrade', { n: (b.lvl || 1) + 1 }) + ' — ' + (up.holds ? ts('nextHolds', { n: up.holds }) : up.power ? ts('nextStronger', { n: Math.round((up.power - 1) * 100) }) : ts('towerNext', { d: up.dmg, r: up.range })), up.cost, Object.keys(up.cost).some((g) => S.res[g] < up.cost[g]));
      else notes.push(ts('topLevel'));
    }
    if (B.range) acts += '<span class="seg">' + ts('aim') + ': ' + ['first', 'near', 'strong', 'weak'].map((a) => '<button data-act="aim" data-k="' + a + '" class="' + ((b.aim || 'first') === a ? 'on' : '') + '">' + ts('aim_' + a) + '</button>').join('') + '</span>';
    if (b.type === 'vihara') { notes.push(ts('almsNote')); acts += btn('alms', '', ts('alms'), { rice: 30 }, Sim.canAlms(S) !== true); }
    if (b.type === 'devale') acts += btn('perahera', '', ts('perahera'), { rice: 80, silver: 60, cloth: 10 }, Sim.canPerahera(S) !== true);
    if (b.type === 'vihara' || b.type === 'devale') { notes.push(ts('meritNow', { n: S.merit || 0 })); acts += btn('offer', '', ts('offer', { n: LAMPS.merit }), { oil: LAMPS.oil }, Sim.canOffer(S) !== true); }
    if (b.type === 'madige') acts += btn('open', 'trade', ts('openTrade'));
    const king = b.type === 'palace' && S.units.find((u) => u.k === 'king');
    if (king) notes.push(Sim.bdist(king, b) < 2.2 ? ts('kingHere', { h: Math.ceil(king.hp) + '/' + Math.round(king.max) }) : '<em class="bad">' + ts('kingAway') + '</em>');
    if (b.type === 'palace') acts += btn('open', 'goals', ts('goals')) + btn('open', 'court', ts('court')) + btn('open', 'forces', ts('forces'));
    return (notes.length ? '<small>' + notes.join(' · ') + '</small>' : '') + (acts ? '<div class="acts">' + acts + '</div>' : '');
  },

  /* the weapons put by, and the room left for more */
  armsHtml(S) {
    const room = Sim.armsRoom(S);
    let h = '<div class="store"><b>' + ts('armsIn') + '</b><div class="bins">';
    for (const g of ['spear', 'bow', 'sword', 'gun']) {
      const n = Math.floor(S.res[g]);
      h += '<div class="bin">' + this.icon(g) + '<span>' + tr(GOODS[g].n) + '</span><div class="meter"><i style="width:' + Math.min(100, Math.round(n / room * 100)) + '%"></i></div><em>' + n + ' / ' + room + '</em></div>';
    }
    return h + '</div></div>';
  },

  /* what is in the granaries, kind by kind */
  storeHtml(S) {
    const bin = Sim.riceCap(S), eats = Sim.appetite(S) * 60;
    let h = '<div class="store"><b>' + ts('inStore') + '</b><div class="bins">';
    for (const g of FOODS) {
      const n = Math.floor(S.res[g]);
      h += '<div class="bin">' + this.icon(g) + '<span>' + tr(GOODS[g].n) + '</span><div class="meter"><i style="width:' + Math.min(100, Math.round(n / bin * 100)) + '%"></i></div><em>' + n + ' / ' + bin + '</em></div>';
    }
    return h + '</div><small>' + (eats > 0 ? ts('lasts', { n: Math.floor(Sim.food(S) / eats), e: Math.ceil(eats) }) : '') + '</small></div>';
  },

  /* ---------------- the trouble of the moment ---------------- */
  omen(S) {
    const O = S.omen, el = $('omen');
    el.classList.toggle('hidden', !O);
    if (!O) return;
    const D = OMENS[O.k], r = Sim.omenRite(S), R = RITES[r], can = Sim.canRite(S);
    let h = '<b>' + tr(D.n) + '</b><p>' + tr(O.step ? D.found : D.d) + '</p>';
    if (O.busy) h += '<p class="doing">' + tr(R.n) + '…</p><p class="say">' + tr(R.say[Math.min(R.say.length - 1, Math.floor(O.busy.t / O.busy.d * R.say.length))]) + '</p><div class="meter"><i id="omenBar"></i></div>';
    else {
      h += '<small>' + ts('timeLeft') + ' ' + Math.ceil(O.left) + 's</small><div class="meter"><i id="omenBar" class="low"></i></div>';
      h += '<button class="wide" data-act="rite"' + (can === true ? '' : ' disabled') + '>' + tr(R.n) + '</button><div class="costs">' + this.costText(R.cost) + '</div>';
      if (can !== true) h += '<small class="bad">' + (can === 'cost' ? ts('cost') : ts('need_' + R.need)) + '</small>';
    }
    h += '<button class="look" data-act="lookOmen">' + ts('look') + '</button>';
    this.put('omen', h);
    const bar = $('omenBar');
    if (bar) bar.style.width = Math.max(0, Math.min(100, O.busy ? O.busy.t / O.busy.d * 100 : O.left / D.limit * 100)) + '%';
  },

  /* ---------------- messages and story ---------------- */
  toasts(S) {
    while (S.msgs.length) {
      const m = S.msgs.shift(), d = document.createElement('div');
      d.className = 'toast ' + m.kind;
      d.textContent = tr(m.t);
      $('toasts').appendChild(d);
      while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
      setTimeout(() => d.remove(), 7000);
    }
  },

  dialog(S) {
    if (!S.pending.length) { if (this.dialogOpen) { $('dialog').classList.add('hidden'); this.dialogOpen = false; } return; }
    const e = MISSIONS[S.mi].events[S.pending[0]];
    const h = '<canvas id="face" width="112" height="112"></canvas><div><b>' + tr(WHO[e.who].n) + '</b><p class="told">' + tr(e.t) + '</p><div class="choices">' +
      (e.choices ? e.choices.map((c, i) => '<button data-act="answer" data-v="' + i + '">' + tr(c.t) + '</button>').join('') : '<button data-act="answer" data-v="0">▶</button>') + '</div></div>';
    this.dialogOpen = true;
    $('dialog').classList.remove('hidden');
    if (this.put('dialog', h)) { this.face($('face'), e.who); Teller.say($('dialog').querySelector('.told'), e.t[1]); }
  },

  after(who, text) {
    const d = document.createElement('div');
    d.className = 'toast note';
    d.textContent = tr(text);
    $('toasts').appendChild(d);
    if (Teller.has(text[1])) Teller.say(d, text[1]);
    setTimeout(() => d.remove(), 11000);
  },

  frame(S, view) {
    this.top(S);
    this.timeline(S, view);
    this.pop(S, view);
    this.side(S);
    this.bars(S);
    this.build(S, view);
    this.info(S, view);
    this.omen(S);
    this.toasts(S);
    this.dialog(S);
  },

  /* ---------------- menus ---------------- */
  screen(h, cls) {
    const el = $('screen');
    Teller.stop(); clearTimeout(this.turning);
    if (!h) { el.classList.add('hidden'); el.innerHTML = ''; return; }
    el.className = cls || '';
    el.innerHTML = '<div class="sheet">' + h + '</div>';
    for (const cv of el.querySelectorAll('canvas.face')) this.face(cv, cv.dataset.who);
    for (const cv of el.querySelectorAll('canvas[data-plate]')) Plates.draw(cv, cv.dataset.plate);
    for (const cv of el.querySelectorAll('.unlocks canvas, .st-new canvas')) Render.thumb(cv, cv.dataset.type);
    el.scrollTop = 0;
    const said = el.querySelector('[data-say] .told');
    if (said) {
      /* once a page has been heard through, turn to the next */
      const next = el.querySelector('[data-turn]');
      Teller.say(said, said.parentElement.dataset.say, (heard) => { if (heard && next) this.turning = setTimeout(() => next.click(), 1600); });
    }
  },

  /* the king is shown from his painting, the others as the game draws them */
  face(cv, who) { if (who === 'king') Plates.face(cv); else Render.portrait(cv, who); },

  langButtons() { return '<div class="lang"><button data-act="lang" data-v="en" class="' + (I18n.lang === 'en' ? 'on' : '') + '">English</button><button data-act="lang" data-v="si" class="' + (I18n.lang === 'si' ? 'on' : '') + '">සිංහල</button></div>'; },

  menu(save, opts) {
    const learnt = (Game.load('best') || {}).tutorial || opts.unlocked > 1;
    let h = '<h1>' + ts('title') + '</h1><h2>' + ts('subtitle') + '</h2><div class="rule"></div><div class="menu">';
    if (save) h += '<button class="go" data-act="continue">' + ts('cont') + ' — ' + tr(MISSIONS[save.mi].title) + '</button>';
    h += '<button class="' + (learnt || save ? '' : 'go') + '" data-act="brief" data-v="0">' + ts('learn') + '</button>';
    h += '<button class="' + (learnt && !save ? 'go' : '') + '" data-act="chapters">' + ts('campaign') + '</button><button data-act="play" data-v="' + (MISSIONS.length - 1) + '">' + ts('free') + '</button><button data-act="chronicle">' + ts('chronicle') + '</button><button data-act="leaders">' + ts('leaders') + '</button><button data-act="help">' + ts('howto') + '</button></div>';
    const pick = (label, act, list, on, name) => '<span>' + label + '</span><div>' + list.map((d) => '<button data-act="' + act + '" data-v="' + d + '" class="' + (on === d ? 'on' : '') + '">' + name(d) + '</button>').join('') + '</div>';
    h += '<div class="rule"></div><div class="opts">' + pick(ts('difficulty'), 'diff', ['easy', 'normal', 'hard'], opts.diff, (d) => ts(d)) + pick(ts('language'), 'lang', ['en', 'si'], I18n.lang, (d) => d === 'en' ? 'English' : 'සිංහල') + '</div>';
    this.screen(h, 'title');
  },

  /* a board for the menus: its name at the head, what it holds in the middle, the way back always at the foot */
  page(title, body, foot, cls) { this.screen('<header><h2>' + title + '</h2><div class="rule"></div></header><div class="body">' + body + '</div><footer>' + foot + '</footer>', (cls || 'plain') + ' book'); },
  backButton(act) { return '<button data-act="' + act + '">' + ts('back') + '</button>'; },

  /* one size for all that lies over the land: drawn for a 1366×768 screen, enlarged to suit a bigger one */
  scale() {
    this.u = Math.round(Math.max(1, Math.min(2, Math.min(window.innerWidth / 1366, window.innerHeight / 768))) * 20) / 20;
    document.documentElement.style.setProperty('--u', String(this.u));
    /* a screen query sees the real width, not the width left after enlarging */
    document.body.classList.toggle('tight', window.innerWidth / this.u <= 1500);
  },

  /* the date a chapter stands on */
  when(m) { return m.date ? tr(m.date) : String(m.year); },

  chapterName(i) { return MISSIONS[i].lesson ? ts('lessonName') : ts('chapter', { n: i }); },

  chapters(unlocked, best) {
    const open = Math.max(1, unlocked), done = best || {}; /* the lessons and the first chapter are always open */
    let h = '', act = null, next = -1;
    MISSIONS.forEach((m, i) => { if (!m.endless && i <= open && !done[m.id]) next = i; });
    MISSIONS.forEach((m, i) => {
      if (m.endless) return;
      const a = ACTS.find((q) => m.year <= q.to);
      if (a !== act) { h += (act ? '</div>' : '') + '<h3>' + tr(a.n) + '</h3><div class="chapters">'; act = a; }
      const won = done[m.id];
      h += '<button class="' + (i === next ? 'next' : '') + '" data-act="' + (i === 1 ? 'prologue' : 'brief') + '" data-v="' + (i === 1 ? 0 : i) + '"' + (i <= open ? '' : ' disabled title="' + ts('locked') + '"') + '><i class="no">' + (m.lesson ? '✦' : i) + '</i><span><small>' + (m.lesson ? this.chapterName(i) + ' · ' : '') + this.when(m) + '</small><b>' + tr(m.title) + '</b><span class="tags"><em class="kind ' + m.kind + '">' + ts('kind_' + m.kind) + '</em>' + (won ? '<span class="won">' + [0, 1, 2].map((n) => '<i class="' + (n < won.seals ? 'on' : '') + '"></i>').join('') + '</span>' : '') + '</span></span></button>';
    });
    this.page(ts('campaign'), h + '</div>', this.backButton('menu'));
  },

  /* a page of the telling, like a painted leaf: the picture fills the screen, a title above it and
     the words in a gilt frame at its foot */
  story(o) {
    this.screen('<canvas class="paint" data-plate="' + o.plate + '" width="960" height="540"></canvas>' +
      '<div class="st-head">' + o.head + '</div>' + (o.side ? '<div class="st-side">' + o.side + '</div>' : '') +
      '<div class="st-foot"><div class="st-cap">' + (o.face ? '<div class="face">' + Advisor.FACE + '</div>' : '') + '<div class="words">' + o.text + '</div></div>' +
      (o.of > 1 ? '<div class="dots">' + Array.from({ length: o.of }, (v, i) => '<i class="' + (i === o.at ? 'on' : '') + '"></i>').join('') + '</div>' : '') +
      '<div class="row">' + o.buttons + '</div></div>', 'story ' + (o.cls || ''));
  },

  /* words to be read, and told aloud: they take colour as they are spoken */
  telling(pair, lead) { return '<p data-say="' + pair[1].replace(/"/g, '&quot;') + '">' + (lead ? '<b>' + lead + '</b> ' : '') + '<span class="told">' + tr(pair) + '</span></p>'; },

  /* the scribe tells how it all began, a page at a time */
  prologue(n) {
    const page = Story.PROLOGUE[n], last = n === Story.PROLOGUE.length - 1;
    this.story({
      plate: page.scene, face: true, at: n, of: Story.PROLOGUE.length, cls: 'telling',
      head: '<small>' + ts('subtitle') + '</small><h2>' + ts('title') + '</h2>',
      text: this.telling(page.t),
      buttons: (last ? '<button data-act="chapters">' + ts('back') + '</button>' : '<button data-act="brief" data-v="1">' + ts('skip') + '</button>') +
        '<button class="go" ' + (last ? '' : 'data-turn ') + 'data-act="' + (last ? 'brief" data-v="1' : 'prologue" data-v="' + (n + 1)) + '">' + ts('onward') + '</button>',
    });
  },

  /* before a chapter: first how the last one left things, then what is now to be done */
  brief(i, page) {
    const m = MISSIONS[i], act = m.endless || m.lesson ? null : ACTS.find((q) => m.year <= q.to), was = i > 1 && !m.endless ? MISSIONS[i - 1] : null;
    const at = was ? page || 0 : 0, first = was && at === 0;
    const fresh = !first && m.fresh && m.fresh.length ? '<b>' + ts('unlocks') + '</b>' + m.fresh.map((k) => '<span title="' + tr(BUILDINGS[k].d) + '"><canvas data-type="' + k + '" width="76" height="52"></canvas>' + tr(BUILDINGS[k].n) + '</span>').join('') : '';
    const back = '<button data-act="chapters">' + ts('back') + '</button>', start = '<button class="' + (first ? '' : 'go') + '" data-act="play" data-v="' + i + '">' + ts('start') + '</button>';
    this.story({
      plate: first ? Story.after(was) : 'court', at, of: was ? 2 : 1,
      head: (act ? '<small class="act-name">' + tr(act.n) + '</small>' : '') + '<small>' + (m.endless ? '' : this.chapterName(i) + ' · ') + this.when(m) + '</small><h2>' + tr(m.title) + '</h2>',
      side: fresh ? '<div class="st-new">' + fresh.replace('</b>', '</b><div>') + '</div></div>' : '',
      text: first ? this.telling(was.epilogue[was.epilogue.length - 1], ts('soFar'))
        : this.telling(m.brief) + (m.endless || m.lesson ? '' : '<p class="note">' + ts('note_' + m.kind) + '</p>'),
      buttons: first ? back + start + '<button class="go" data-turn data-act="brief" data-v="' + i + '" data-p="1">' + ts('onward') + '</button>' : back + start,
    });
  },

  /* what happened, in order, with its dates */
  chronicle() {
    let h = '<p class="note">' + ts('chronNote') + '</p><ol class="chron">';
    for (const [date, text] of CHRONICLE) h += '<li><b>' + tr(date) + '</b><span>' + tr(text) + '</span></li>';
    this.page(ts('chronicle'), h + '</ol>', this.backButton('menu'));
  },

  leaders() {
    let h = '<div class="leaders">';
    for (const l of LEADERS) h += '<div class="leader"><canvas class="face" data-who="' + l.who + '" width="96" height="96"></canvas><div><h3>' + tr(l.t) + '</h3><p>' + tr(l.d) + '</p></div></div>';
    this.page(ts('leaders'), h + '</div>', this.backButton('menu'));
  },

  help(inGame) { this.page(ts('howto'), '<div class="help">' + ts('help') + '</div>', this.backButton(inGame ? 'resume' : 'menu')); },

  pauseMenu() {
    this.page(ts('paused'), '<div class="menu"><button class="go" data-act="resume">' + ts('resume') + '</button><button data-act="ingameHelp">' + ts('howto') + '</button><button data-act="restart">' + ts('restart') + '</button><button data-act="quit">' + ts('menu') + '</button></div>', this.langButtons(), 'veil');
  },

  clock(sec) { return Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0'); },

  /* how the chapter went: the three seals, the count of it all, and the best so far */
  result(S, was) {
    const m = MISSIONS[S.mi], win = S.over === 'win', war = !!(m.waves && m.waves.length);
    let h = '';
    if (win && !m.endless && !m.lesson) {
      const got = Sim.seals(S), names = [['seal_won', ''], ['seal_mood', 'seal_mood_d'], war ? ['seal_men', 'seal_men_d'] : ['seal_rich', 'seal_rich_d']];
      h += '<div class="seals">' + names.map(([n, d], i) => '<div class="seal' + (got[i] ? ' on' : '') + '"><span>' + this.icon(i === 0 ? 'goals' : i === 1 ? 'happy' : war ? 'arms' : 'silver') + '</span><b>' + ts(n) + '</b><small>' + (d ? ts(d, { n: m.fallen || 6 }) : '') + '</small></div>').join('') + '</div>';
    }
    const rows = [['r_time', this.clock(S.t)], ['r_kills', S.stats.kills], ['r_lost', S.stats.lost], ['r_mood', Math.round(Math.min(S.minMood, S.popularity))], ['r_people', S.pop]];
    if (S.stats.ambush) rows.push(['r_ambush', S.stats.ambush]);
    h += '<table class="result">' + rows.map(([k, v]) => '<tr><td>' + ts(k) + '</td><td>' + v + '</td></tr>').join('');
    if (win && !m.endless && !m.lesson) {
      const score = Sim.score(S);
      h += '<tr class="sum"><td>' + ts('r_score') + '</td><td>' + score + '</td></tr>';
      if (was) h += '<tr><td>' + ts('r_best') + '</td><td>' + was.score + ' · ' + this.clock(was.t) + '</td></tr>';
      if (!was || score > was.score) h += '<tr class="new"><td colspan="2">' + ts('r_new') + '</td></tr>';
    }
    return h + '</table>';
  },

  end(S, was, page) {
    const m = MISSIONS[S.mi], win = S.over === 'win', next = MISSIONS[S.mi + 1];
    const pages = win ? m.epilogue : [S.why], at = Math.min(page || 0, pages.length - 1), last = at === pages.length - 1;
    this.ending = [S, was];
    let buttons = '<button data-act="quit">' + ts('menu') + '</button>';
    if (!last) buttons += '<button class="go" data-act="endpage" data-v="' + (at + 1) + '">' + ts('onward') + '</button>';
    else if (!win) buttons += '<button class="go" data-act="restart">' + ts('retry') + '</button>';
    else if (next && !next.endless) buttons += '<button class="go" data-act="' + (m.lesson ? 'prologue" data-v="0' : 'brief" data-v="' + (S.mi + 1)) + '">' + ts('next') + '</button>';
    this.story({
      plate: win ? Story.after(m) : 'fall', at, of: pages.length, cls: 'ending',
      head: '<small>' + tr(m.title) + '</small><h2>' + ts(win ? 'win' : 'lose') + '</h2>',
      side: this.result(S, was),
      text: this.telling(pages[at]) + (win && last && next && !next.endless ? '<p class="note"><b>' + ts('comingNext') + '</b> ' + tr(next.title) + ' — ' + this.when(next) + '</p>' : ''),
      buttons,
    });
  },
};

UI.scale();
window.addEventListener('resize', () => UI.scale());
