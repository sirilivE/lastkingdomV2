'use strict';
/* Things that happen without warning, and how the people answer them.
   These are game events, not history: none of them carries a date. No page code here. */
const RITES = {
  thovil: { n: ['Send the kattadiya to hold a thovil', 'කට්ටඩියා යවා තොවිලයක් නටවන්න'], cost: { rice: 40, silver: 50 }, time: 24,
    say: [['The kattadiya walks the ground with his torch and names what is there.', 'කට්ටඩියා හුලු අත්තක් ගෙන බිම වටේ ගොස් එතැන ඇත්තේ කුමක්දැයි හඳුනාගනී.'], ['Night falls. The drums begin.', 'රෑ බෝවේ. බෙර හඬ නැගේ.'], ['The ves dancers leap and turn in the torchlight.', 'හුලු එළියේ වෙස් නැට්ටුවෝ පනිමින් කරකැවෙති.'], ['The masked one calls the spirit by name.', 'වෙස් මුහුණ පැළඳි ඇදුරා නමින් අඬගසයි.'], ['It shrinks from the drums. Dawn is near.', 'බෙර හඬින් එය හැකිලී යයි. පාන්දර ළංවේ.']] },
  bodhi: { n: ['Hold a Bodhi puja', 'බෝධි පූජාවක් පවත්වන්න'], cost: { rice: 40, silver: 30 }, time: 20, need: 'vihara',
    say: [['Lamps are lit all round.', 'වටේටම පහන් දැල්වේ.'], ['The women carry water round in their pots.', 'කාන්තාවෝ කළ ගෙන වට වන්දනා කරති.'], ['The monks chant. Clouds gather.', 'හිමිවරු පිරිත් සජ්ඣායනා කරති. වලාකුළු එක්රැස් වේ.']] },
  gammaduwa: { n: ['Hold a gam-maduwa for Pattini', 'පත්තිනි ගම්මඩුවක් පවත්වන්න'], cost: { rice: 60, silver: 40 }, time: 24, need: 'devale',
    say: [['The lamps of the gam-maduwa are lit.', 'ගම්මඩුවේ පහන් දැල්වේ.'], ['The story of Pattini is sung.', 'පත්තිනි කතාව ගායනා කෙරේ.'], ['The dancers turn until dawn.', 'පාන්දර වන තුරු නැටුම් පැවැත්වේ.']] },
  drain: { n: ['Cut drains and raise the bunds', 'කාණු කපා වැටි බඳින්න'], cost: { wood: 30, silver: 10 }, time: 8, say: [['Men cut the drains.', 'මිනිසුන් කාණු කපති.']] },
  drive: { n: ['Send drummers with torches', 'බෙර හා හුලු අතු සමග යවන්න'], cost: { silver: 15 }, time: 8, say: [['Drums and torches press him back.', 'බෙර හඬ සහ හුලු එළිය ඌ පසුපසට තල්ලු කරයි.']] },
};

const OMENS = {
  holman: {
    n: ['A holman is seen', 'හොල්මනක් පෙනෙයි'], site: ['house'], steps: ['thovil'], chapter: 'holman', limit: 150, mood: -7,
    d: ['Something pale walks by a house at night. Nobody sleeps, and the work nearby is half done.', 'රාත්‍රියේ නිවසක් අසල සුදු සෙවණැල්ලක් ඇවිදී. කිසිවෙකුට නින්ද නැත; අවට වැඩ අඩාල වේ.'],
    won: ['The drums fall silent at dawn. The house is at peace.', 'පාන්දර බෙර හඬ නිහඬ වේ. නිවස නැවත සාමකාමීය.'],
    lost: ['The families flee the place in fear.', 'බියෙන් පවුල් ගම හැර යති.'],
  },
  avathara: {
    n: ['An avathara at the workplace', 'වැඩබිමේ අවතාරයක්'], site: ['quarry', 'woodcutter', 'furnace', 'smithy', 'fletcher', 'swordsmith', 'gunsmith', 'hunter', 'cottonfield', 'loom', 'garden', 'paddy', 'mill', 'sekkuwa', 'polwatta'], steps: ['thovil'], chapter: 'holman', limit: 160, mood: -4,
    d: ['The workers swear a spirit stands there after dusk. They will not go near.', 'සවස් වූ පසු එතැන අවතාරයක් සිටිනා බව කම්කරුවෝ දිවුරා කියති. ඔවුහු ළං නොවෙති.'],
    won: ['The spirit is sent away. The workers go back.', 'අවතාරය පලවා හැරිණි. කම්කරුවෝ ආපසු වැඩට යති.'],
    lost: ['The place stands empty for a long while.', 'බොහෝ කල් ඒ තැන හිස්ව පවතී.'],
  },
  drought: {
    n: ['Niyangaya: the drought', 'නියඟය'], steps: ['bodhi'], limit: 200, mood: -6, season: 'dry',
    d: ['No rain. The paddy cracks and yields little.', 'වැස්ස නැත. කුඹුරු ඉරිතලා යයි; අස්වැන්න අඩු වේ.'],
    won: ['Water is poured at the bo tree, and the sky darkens. Rain!', 'බෝධියට පැන් වඩනු ලැබේ; අහස කළු වේ. වැස්ස!'],
    lost: ['The drought burns the crop, and the stores are eaten bare.', 'නියඟයෙන් වගාව පිළිස්සේ; ගබඩා හිස් වේ.'],
  },
  fever: {
    n: ['A fever spreads', 'වසංගත උණක් පැතිරේ'], steps: ['gammaduwa'], limit: 180, mood: -6,
    d: ['House after house falls sick. The people call on the goddess Pattini.', 'ගෙයින් ගෙට රෝග පැතිරේ. ජනතාව පත්තිනි දෙවියන්ගේ පිහිට පතති.'],
    won: ['The lamps of the gam-maduwa burn all night. The fever breaks.', 'ගම්මඩුවේ පහන් රැය පුරා දැල්වේ. උණ සමනය වේ.'],
    lost: ['Many are lost to the fever.', 'උණ රෝගයෙන් බොහෝ දෙනෙක් අහිමි වේ.'],
  },
  storm: {
    n: ['Cloudburst and flood', 'මහා වැස්ස සහ ගංවතුර'], steps: ['drain'], limit: 70, season: 'rain',
    d: ['The monsoon comes down in sheets. Fields by the water are drowning.', 'මෝසම් වැස්ස ඇදහැලේ. ජලය අසල කුඹුරු යටවේ.'],
    won: ['The water runs off. The fields are saved.', 'ජලය බැස යයි. කුඹුරු බේරිණි.'],
    lost: ['The flood takes the fields and spoils the rice.', 'ගංවතුරෙන් කුඹුරු විනාශ වී සහල් නරක් වේ.'],
  },
  elephant: {
    n: ['A wild elephant in the fields', 'කුඹුරට වල් අලියෙක්'], site: ['paddy', 'garden'], steps: ['drive'], limit: 55,
    d: ['He is eating what the village sowed.', 'ගම වැපිරූ දේ ඌ කා දමයි.'],
    won: ['Drums and torches turn him back to the forest.', 'බෙර හඬින් සහ හුලු එළියෙන් ඌ ආපසු කැලයට යයි.'],
    lost: ['He tramples the field flat.', 'ඌ කුඹුර පාගා විනාශ කරයි.'],
  },
};

Object.assign(Sim, {
  /* no chapter is troubled more than three times. A trouble the chapter's aims still call for may
     come again if an earlier try at it was lost, or the chapter could never be finished. */
  MOST: 3,
  troublesSpent(S) { return (S.omensBegun || 0) >= this.MOST; },
  aimsNeed(S, k) {
    return (MISSIONS[S.mi].goals || []).some((g, i) => !S.goals[i] && (g.s || 1) <= S.stage &&
      ((g.k === 'omens' && S.omensMet < g.n) || (g.k === 'rite' && OMENS[k].steps.includes(g.r) && (S.rites[g.r] || 0) < (g.n || 1))));
  },

  omenList(S) {
    const m = MISSIONS[S.mi];
    if (m.omens === false) return [];
    /* spirits walk only in the chapter that tells of them */
    return ((m.omens && m.omens.list) || Object.keys(OMENS)).filter((k) => !OMENS[k].chapter || OMENS[k].chapter === m.id);
  },

  /* an aim that waits on a rite must not be left to chance: its trouble comes round again */
  owedOmen(S) {
    if (S.omenForce) return;
    (MISSIONS[S.mi].goals || []).forEach((g, i) => {
      if (S.omenForce || g.k !== 'rite' || S.goals[i] || (g.s || 1) !== S.stage) return;
      const k = this.omenList(S).find((q) => OMENS[q].steps.includes(g.r));
      if (k) { S.omenForce = k; S.omenForceAt = S.t + 150; }
    });
  },

  omenSites(S, k) { const D = OMENS[k]; return D.site ? S.blds.filter((b) => D.site.includes(b.type) && !(b.shut > S.t) && !(b.burnt > S.t)) : null; },

  omenValid(S, k) {
    const D = OMENS[k], wet = RAINY.includes(S.month);
    if ((D.season === 'rain' && !wet) || (D.season === 'dry' && wet)) return false;
    if (k === 'fever' && S.pop < 24) return false;
    /* no trouble whose remedy asks for a building the player has not yet learnt to raise */
    if (D.steps.some((r) => RITES[r].need && !this.count(S, RITES[r].need) && !this.allowed(S, RITES[r].need))) return false;
    const sites = this.omenSites(S, k);
    return !sites || sites.length > 0;
  },

  /* forced: asked for by the story, so the season does not matter */
  startOmen(S, k, forced) {
    if (S.omen || S.over) return false;
    if (this.troublesSpent(S) && !this.aimsNeed(S, k)) return false;
    const sites = this.omenSites(S, k);
    if (sites ? !sites.length : false) return false;
    if (!forced && !this.omenValid(S, k)) return false;
    const P = S.C.map.palace;
    const b = sites ? sites[(this.rand(S) * sites.length) | 0] : S.blds.find((q) => q.type === (k === 'fever' ? 'devale' : 'vihara'));
    const size = b ? BUILDINGS[b.type].size : 3;
    S.omen = { k, step: 0, left: OMENS[k].limit, tick: 0, busy: null, b: b ? b.id : null, x: b ? b.x + size / 2 : P.x + 1.5, y: b ? b.y + size / 2 : P.y + 4, born: S.t };
    S.omensBegun = (S.omensBegun || 0) + 1;
    this.sound(S, 'omen'); /* the moving picture in the map box does the telling */
    return true;
  },

  omenRite(S) { const O = S.omen; return O ? OMENS[O.k].steps[O.step] : null; },

  /* a game saved while a trouble was still answered in two parts, or a spirit that no longer belongs to its chapter */
  mendOmen(S) {
    const O = S.omen;
    if (!O) return;
    if (OMENS[O.k].chapter && OMENS[O.k].chapter !== MISSIONS[S.mi].id) { S.omen = null; return; }
    if (O.step >= OMENS[O.k].steps.length) O.step = 0;
    if (O.busy && !RITES[O.busy.r]) O.busy = null;
  },

  canRite(S) {
    const O = S.omen;
    if (!O) return false;
    if (O.busy) return 'busy';
    const R = RITES[this.omenRite(S)];
    if (R.need && !this.count(S, R.need)) return 'need_' + R.need;
    for (const g in R.cost) if (S.res[g] < R.cost[g]) return 'cost';
    return true;
  },

  doRite(S) {
    const ok = this.canRite(S);
    if (ok !== true) return ok;
    const r = this.omenRite(S), R = RITES[r];
    for (const g in R.cost) S.res[g] -= R.cost[g];
    S.omen.busy = { r, t: 0, d: R.time };
    this.sound(S, r === 'bodhi' ? 'bell' : 'perahera');
    return true;
  },

  stepOmens(S, dt) {
    const m = MISSIONS[S.mi], O = S.omen, set = m.omens || {};
    if (!O) {
      if (S.omenNext === undefined) S.omenNext = S.t + (set.first !== undefined ? set.first : 140 + this.rand(S) * 90);
      if (S.pending.length || S.fighting) return;
      this.owedOmen(S);
      if (S.omenForce && !(S.t < S.omenForceAt)) {
        const k = S.omenForce;
        /* a tale that would bring a fourth trouble goes without it */
        if (this.startOmen(S, k, true) || (this.troublesSpent(S) && !this.aimsNeed(S, k))) delete S.omenForce;
        return;
      }
      if (S.t < S.omenNext || this.troublesSpent(S)) return;
      const can = this.omenList(S).filter((k) => this.omenValid(S, k));
      if (can.length) this.startOmen(S, can[(this.rand(S) * can.length) | 0]);
      /* a kingdom rich in merit is troubled less often */
      const gap = set.gap || [180, 300];
      S.omenNext = S.t + (gap[0] + this.rand(S) * (gap[1] - gap[0])) * ((S.merit || 0) >= 60 ? 1.3 : 1);
      return;
    }
    if (O.k === 'drought' && RAINY.includes(S.month) && !O.busy && S.t - O.born > 60) {
      S.omen = null;
      this.msg(S, ['The monsoon ends the drought.', 'මෝසම් වැස්සෙන් නියඟය අවසන් වේ.'], 'good');
      return;
    }
    if (O.busy) {
      O.busy.t += dt;
      if (O.busy.r === 'thovil' || O.busy.r === 'gammaduwa') { O.busy.beat = (O.busy.beat || 0) - dt; if (O.busy.beat <= 0) { O.busy.beat = 1.9; this.sound(S, 'drum'); } }
      if (O.busy.t < O.busy.d) return;
      const r = O.busy.r;
      O.busy = null;
      S.rites[r] = (S.rites[r] || 0) + 1;
      if (r === 'bodhi' || r === 'gammaduwa') S.merit = (S.merit || 0) + 5;
      if (O.step < OMENS[O.k].steps.length - 1) { O.step++; this.msg(S, OMENS[O.k].found); this.sound(S, 'bell'); }
      else this.endOmen(S, true);
      return;
    }
    O.left -= dt;
    if (O.k === 'fever') { O.tick += dt; if (O.tick >= 20) { O.tick = 0; S.pop = Math.max(8, S.pop - 1); this.staff(S); } }
    if (O.left <= 0) this.endOmen(S, false);
  },

  endOmen(S, won) {
    const O = S.omen, D = OMENS[O.k], b = O.b ? S.C.byId.get(O.b) : null;
    S.omen = null;
    S.omenNext = Math.max(S.omenNext || 0, S.t + 90);
    this.msg(S, won ? D.won : D.lost, won ? 'good' : 'bad');
    const mood = (v, n) => S.moods.push({ v, until: S.t + 180, n });
    if (won) {
      S.omensMet++;
      mood(7, ['The trouble is past', 'විපත පහව ගියා']);
      if (O.k === 'drought') S.rainUntil = S.t + 35;
      this.sound(S, 'goal');
      return;
    }
    this.sound(S, 'lose');
    mood(O.k === 'drought' || O.k === 'holman' ? -10 : -6, D.n);
    if (O.k === 'holman') S.pop = Math.max(8, S.pop - 5);
    if (O.k === 'fever') S.pop = Math.max(8, S.pop - 6);
    if (O.k === 'avathara' && b) b.shut = S.t + 120;
    if (O.k === 'drought') S.res.rice = Math.floor(S.res.rice * 0.6);
    if (O.k === 'elephant') { if (b) b.burnt = S.t + 100; S.res.rice = Math.max(0, S.res.rice - 40); }
    if (O.k === 'storm') {
      S.res.rice = Math.floor(S.res.rice * 0.8);
      const wet = S.blds.filter((q) => q.type === 'paddy' && q.wet);
      if (wet.length) wet[(this.rand(S) * wet.length) | 0].burnt = S.t + 100;
    }
    this.staff(S);
  },

  /* how much of a building's work gets done just now */
  yieldOf(S, b) {
    if (b.shut > S.t || b.burnt > S.t) return 0;
    const O = S.omen;
    if (!O) return 1;
    const near = (r) => Math.abs(b.x + 0.5 - O.x) <= r && Math.abs(b.y + 0.5 - O.y) <= r;
    if (O.k === 'drought') return b.water ? 0.85 : { paddy: 0.3, vegplot: 0.35, garden: 0.5, polwatta: 0.7, kos: 0.85, chena: 0.85 }[b.type] || 1;
    if (O.k === 'storm') return b.type === 'paddy' ? (b.wet ? 0.2 : 0.8) : { vegplot: 0.4, chena: 0.7, quarry: 0.5, furnace: 0.5 }[b.type] || 1;
    if (O.k === 'holman') return near(3.5) ? 0.5 : 1;
    if (O.k === 'avathara') return b.id === O.b || near(2.5) ? 0 : 1;
    if (O.k === 'elephant') return b.id === O.b ? 0 : 1;
    return 1;
  },
});
