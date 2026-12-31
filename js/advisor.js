'use strict';
/* The king's scribe: he stands at the corner of the screen and says aloud what is happening.
   His voice is a recording (audio/si, audio/en) if there is one, else a voice the browser has. */
const LINES = {
  hello: ['My lord, I am at your side. Give your orders.', 'ස්වාමීනි, මම ඔබේ සේවයට සූදානම්. අණ කරන්න.'],
  hungry: ['My lord, the people are starving!', 'ස්වාමීනි, ජනතාව බඩගින්නේ!'],
  foodLow: ['The grain is running out, my lord.', 'ස්වාමීනි, ධාන්‍ය අවසන් වෙමින් පවතිනවා.'],
  angry: ['The people are unhappy, my lord.', 'ස්වාමීනි, ජනතාව නොසතුටින් ඉන්නේ.'],
  glad: ['The people praise your name!', 'ස්වාමීනි, ජනතාව ඔබට ස්තුති කරනවා!'],
  enemy: ['The enemy is coming! Ready the soldiers!', 'සතුරා එනවා! හේවායන් සූදානම් කරන්න!'],
  palace: ['My lord, they are striking at the palace!', 'ස්වාමීනි, මාලිගාවට පහර දෙනවා!'],
  cleared: ['The enemy is driven off. Well done, my lord!', 'සතුරා පලවා හැරියා. ජයවේවා, ස්වාමීනි!'],
  holman: ['The village speaks of a holman. Shall we send for the kattadiya?', 'ගමේ හොල්මනක් ගැන කතාවක්. කට්ටඩියා කැඳවමුද?'],
  avathara: ['The workers have seen a spirit. Send the kattadiya.', 'වැඩ කරන අය අවතාරයක් දැකලා. කට්ටඩියා යවන්න.'],
  drought: ['A great drought, my lord. Let us hold a Bodhi puja.', 'ස්වාමීනි, මහා නියඟයක්. බෝධි පූජාවක් පවත්වමු.'],
  storm: ['A cloudburst! Cut drains, quickly!', 'මහා වැස්සක්! ඉක්මනින් කාණු කපන්න!'],
  fever: ['Fever is spreading through the houses.', 'ගෙවල්වල උණ රෝගයක් පැතිරෙනවා.'],
  elephant: ['A wild elephant is in the fields!', 'කුඹුරට වල් අලියෙක් ඇවිත්!'],
  rains: ['The rains have come. The tanks will fill.', 'වැසි කාලය ආවා. දැන් වැව් පිරේවි.'],
  dryRiver: ['The river is drying. Only the tanks hold water now.', 'ගඟ හිඳෙනවා. දැන් වතුර තියෙන්නේ වැව්වල විතරයි.'],
  thirst: ['Some houses have no water to drink. A tank has springs of its own and serves every house near it.', 'ස්වාමීනි, සමහර ගෙවල්වලට බොන්න වතුර නැහැ. වැවක් බඳින්න; වැවේ උල්පත් වලින් අවට ගෙවල්වලට අවුරුද්ද පුරා වතුර ලැබෙනවා.'],
  noWater: ['Your fields have no water. Lead a canal, or build a tank.', 'ස්වාමීනි, කුඹුරුවලට වතුර නැහැ. ඇළක් කපන්න, නැත්නම් වැවක් බඳින්න.'],
  wood: ['We have no timber, my lord.', 'ස්වාමීනි, දැව අවසන්.'],
  salt: ['The salt is finished. Send a caravan.', 'ලුණු අවසන්. තවලමක් යවන්න.'],
  oil: ['There is oil in store. Shall we light the temple lamps?', 'තෙල් තොග තියෙනවා. විහාරයේ පහන් පූජාවක් කරමුද?'],
  idle: ['Some workshops stand idle, my lord.', 'ස්වාමීනි, සමහර කර්මාන්ත වැඩ නැතිව නතර වෙලා.'],
  goal: ['One aim is won, my lord.', 'ස්වාමීනි, එක් අරමුණක් සපුරා ගත්තා.'],
  won: ['Victory! Your name will be remembered.', 'ජයග්‍රහණයයි! ඔබේ නම සදාකල් මතක හිටීවි.'],
  /* the enemy's commander (js/foe.js): w before he comes, b when driven off, s at the door */
  f_reb_w1: ['Enough of the king\'s service and the king\'s tax. We are coming!', 'රජකාරියත් බදුත් දැන් ඇති. අපි එනවා!'],
  f_reb_w2: ['Your granary will feed us tonight.', 'අද රෑ අපි කන්නේ ඔයාලගේ වී අටුවෙන්.'],
  f_reb_w3: ['The hills bow to Senkadagala no longer.', 'කඳුකරය තවදුරටත් සෙංකඩගලට හිස නමන්නේ නැහැ.'],
  f_reb_b1: ['Into the jungle! We fight another day.', 'කැලේට! තව දවසක සටන් කරමු.'],
  f_reb_b2: ['You have not seen the last of us.', 'අපිව දැක්කා අන්තිම වතාව මේක නෙවෙයි.'],
  f_reb_b3: ['Those archers! Run!', 'අර දුනුවායෝ! දුවපල්ලා!'],
  f_reb_s1: ['Break down the doors!', 'දොරවල් කඩාපල්ලා!'],
  f_bri_w1: ['The soldiers of the King of England do not turn back.', 'එංගලන්ත රජුගේ හමුදාව ආපසු හැරෙන්නේ නැහැ.'],
  f_bri_w2: ['Your hills will not save you this time.', 'මේ වතාවේ ඔයාලගේ කඳු ඔයාලව බේරගන්නේ නැහැ.'],
  f_bri_w3: ['Lay down your arms and your houses will be spared.', 'ආයුධ බිම තියන්න. එවිට ඔයාලගේ ගෙවල් ඉතිරි වේවි.'],
  f_bri_w4: ['We have powder and patience. What have you?', 'අපට වෙඩි බෙහෙත් සහ ඉවසීම තියෙනවා. ඔයාලට තියෙන්නේ මොනවාද?'],
  f_bri_b1: ['A small loss. More ships follow us.', 'මේක පොඩි පාඩුවක්. අපට පිටිපස්සෙන් තව නැව් එනවා.'],
  f_bri_b2: ['These cursed forests! We shall return.', 'මේ කැලෑවල්! අපි නැවත එනවා.'],
  f_bri_b3: ['Fall back to the road!', 'පාර දිහාවට පසුබසිනවා!'],
  f_bri_s1: ['We are at your door. Yield!', 'අපි ඔයාලගේ දොරකඩටම ඇවිත්. යටත් වෙන්න!'],
  f_adigar: ['The Adigar made this king. The Adigar can unmake him.', 'මේ රජා හැදුවේ අධිකාරම්. නැති කරන්නත් අධිකාරම්ට පුළුවන්.'],
  f_sabara: ['Sabaragamuwa takes no more orders from Senkadagala.', 'සබරගමුව තවදුරටත් සෙංකඩගලෙන් අණ ගන්නේ නැහැ.'],
  f_macdowall: ['I am General Macdowall. Colombo and Trincomalee march together.', 'මම මැක්ඩවල් සෙන්පති. කොළඹිනුත් ත්‍රිකුණාමලයෙනුත් එකවර හමුදා එනවා.'],
  f_johnston: ['Captain Johnston, out of Batticaloa. I shall march into your city.', 'මඩකලපුවෙන් එන කපිතාන් ජොන්ස්ටන් මම. මම ඔයාලගේ නුවරටම එනවා.'],
  f_brownrigg: ['My war is with your king, not with his people.', 'මගේ යුද්ධය ඔබේ රජු සමඟයි, ජනතාව සමඟ නොවෙයි.'],
  f_doyly: ['Every path has eyes, and they are mine.', 'හැම මාවතකටම ඇස් තියෙනවා. ඒ ඇස් මගේ.'],
  f_macdonald: ['You besiege my post? Relief is already on the road.', 'මගේ බලකොටුව වටලනවාද? උදව් හමුදා දැනටමත් පාරේ එනවා.'],
  f_scorched: ['Every field that feeds a rebel will burn.', 'කැරලිකරුවන්ට කන්න දෙන හැම කුඹුරක්ම ගිනිබත් වෙනවා.'],
  /* each kind of fighter answers in its own words */
  u_spear_ready: ['Spears ready, my lord.', 'හෙලි සූදානම්, ස්වාමීනි.'],
  u_spear_go: ['The spear line moves.', 'හෙලි පෙළ යනවා.'],
  u_spear_attack: ['Level spears!', 'හෙලි දික් කරපල්ලා!'],
  u_spear_hold: ['Not one step back.', 'අඩියක්වත් පස්සට නැහැ.'],
  u_archer_ready: ['Our bowstrings are tight.', 'දුනු දිය තද කරලා තියෙන්නේ.'],
  u_archer_go: ['We find our ground.', 'හොඳ තැනක් හොයාගෙන යනවා.'],
  u_archer_attack: ['Arrows upon them!', 'ඊතල වැස්සක් වස්සමු!'],
  u_archer_hold: ['We watch from here.', 'මෙතන ඉඳන් මුර කරනවා.'],
  u_archer_wall: ['Up to the wall!', 'පවුර උඩට නගිමු!'],
  u_swordsman_ready: ['My blade is yours.', 'මගේ කඩුව ඔබ වෙනුවෙන්.'],
  u_swordsman_go: ['On our way.', 'දැන්ම යනවා.'],
  u_swordsman_attack: ['Cut them down!', 'කපාගෙන යමු!'],
  u_swordsman_hold: ['We hold this ground.', 'මේ බිම අපි අතාරින්නේ නැහැ.'],
  u_gunner_ready: ['The powder is dry, my lord.', 'වෙඩි බෙහෙත් වියළියි, ස්වාමීනි.'],
  u_gunner_go: ['Shoulder the muskets.', 'තුවක්කු කර තියාගෙන යනවා.'],
  u_gunner_attack: ['Light the match!', 'වැටිය පත්තු කරපල්ලා!'],
  u_gunner_hold: ['Muskets laid and waiting.', 'තුවක්කු එල්ල කරගෙන ඉන්නවා.'],
  u_gunner_wall: ['Muskets to the wall!', 'තුවක්කු පවුර උඩට!'],
  u_gingal_ready: ['The gingal is loaded.', 'කොඩිතුවක්කුව පුරවලා.'],
  u_gingal_go: ['Heave her along!', 'ඇදපල්ලා ඉස්සරහට!'],
  u_gingal_attack: ['Stand clear! Firing!', 'අයින් වෙයල්ලා! පත්තු කරනවා!'],
  u_gingal_hold: ['Here she stays.', 'මෙතනම හිටවනවා.'],
  u_angam_ready: ['The master\'s pupil stands ready.', 'ගුරුන්නාන්සේගේ ගෝලයා සූදානම්.'],
  u_angam_go: ['We go unseen.', 'කාටවත් නොපෙනී යනවා.'],
  u_angam_attack: ['Strike the vital points!', 'මර්මස්ථානවලට පහර!'],
  u_angam_hold: ['We wait in the shadows.', 'හෙවණැල්ලේ බලා ඉන්නවා.'],
  u_elephant_ready: ['The great one listens.', 'හස්තියා අණට සවන් දෙනවා.'],
  u_elephant_go: ['Walk on, old friend.', 'යමු පුතා, හෙමිහිට.'],
  u_elephant_attack: ['Break their ranks!', 'සතුරු පෙළ පාගාගෙන යමු!'],
  u_elephant_hold: ['Stand, mighty one.', 'නවතින්න පුතා, නවතින්න.'],
  u_king_ready: ['Speak.', 'කියන්න.'],
  u_king_go: ['Let us go.', 'අපි යමු.'],
  u_king_attack: ['For the Sacred Relic!', 'දළදා වහන්සේ උදෙසා!'],
  u_king_hold: ['We remain here.', 'අපි මෙහිම ඉන්නවා.'],
  u_leader_ready: ['Your commander awaits.', 'සේනාපති අණ බලාපොරොත්තුවෙන්.'],
  u_leader_go: ['Men, follow me.', 'මගේ පස්සෙන් එන්න.'],
  u_leader_attack: ['Strike as one!', 'එකට පහර දියල්ලා!'],
  u_leader_hold: ['We stand here.', 'මෙතන හිටගමු.'],
  raid: ['My lord, a band is raiding our workshops!', 'ස්වාමීනි, සතුරු කල්ලියක් අපේ වැඩපොළවලට කඩා වදිනවා!'],
  lost: ['Alas, my lord, all is lost.', 'අහෝ ස්වාමීනි, අප පරාජය වුණා.'],
};

const Advisor = {
  S: null, was: null, queue: [], said: {}, lastAt: -1e9, busy: 0, checked: 0, voiceless: false, muted: false,
  REPEAT: 120000, /* a standing trouble is not repeated sooner than this */

  /* the old secretary: the white pleated hat of the court, white jacket, an ola-leaf book; lit from the upper left */
  get FACE() {
    /* every copy names its own paints: a picture cannot borrow them from a hidden twin */
    const n = (this.faces = (this.faces || 0) + 1);
    return ('<svg viewBox="0 0 96 108" aria-hidden="true"><defs>' +
    '<radialGradient id="sk§" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#cf9260"/><stop offset=".55" stop-color="#ac6c3a"/><stop offset="1" stop-color="#6c3e20"/></radialGradient>' +
    '<radialGradient id="bg§" cx="40%" cy="30%" r="85%"><stop offset="0" stop-color="#9a7038"/><stop offset="1" stop-color="#241206"/></radialGradient>' +
    '<linearGradient id="ln§" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf4"/><stop offset="1" stop-color="#c9bc98"/></linearGradient></defs>' +
    '<rect width="96" height="108" rx="8" fill="url(#bg§)"/>' +
    '<path d="M6 108c3-28 20-36 42-36s39 8 42 36z" fill="url(#ln§)"/><path d="M22 90q4 8 2 18M74 90q-4 8-2 18" fill="none" stroke="#b4a47c"/>' +
    '<path d="M39 62h18l1 16q-10 8-20 0z" fill="#7c4824"/><path d="M36 74l12 22 12-22-4-3-8 8-8-8z" fill="#9a6030"/>' +
    '<path d="M35 73l13 26 13-26" fill="none" stroke="#d8a62e" stroke-width="2.600"/><circle cx="48" cy="100" r="3.200" fill="#d8a62e"/><circle cx="48" cy="100" r="1.400" fill="#a81a22"/>' +
    '<ellipse cx="28.500" cy="50" rx="3.600" ry="5.600" fill="#a86a3a"/><ellipse cx="67.500" cy="50" rx="3.600" ry="5.600" fill="#a86a3a"/><circle cx="28.500" cy="55.500" r="1.800" fill="#f2c84a"/><circle cx="67.500" cy="55.500" r="1.800" fill="#f2c84a"/>' +
    '<path d="M29 40q-3 9 1 16l3-18zM67 40q3 9-1 16l-3-18z" fill="#d6d0c4"/>' +
    '<path d="M30 44c0-24 36-24 36 0 0 12-2 19-7 25-4 5-7 7-11 7s-7-2-11-7c-5-6-7-13-7-25z" fill="url(#sk§)"/>' +
    '<path d="M50 45q3 9 5 13-2.500 3-5.500 2.600 2-6 .500-15.600z" fill="#5a2a10" opacity=".3"/><path d="M46.400 46q-.8 7-2.600 12" fill="none" stroke="#ffe1be" stroke-opacity=".4" stroke-width="1.300"/>' +
    '<path d="M43 58.500q1 2.800 3.400 1.400 1.600 1.800 3.200 0 2.400 1.400 3.400-1.400" fill="none" stroke="#6c3e20" stroke-width="1.100"/>' +
    '<path d="M36 33q12-3 24 0M39 36.500q9-2 18 0M32.500 47.500l-2.500-1.500M32.500 50h-2.700M63.500 47.500l2.500-1.500M63.500 50h2.700" fill="none" stroke="#5a2a10" stroke-opacity=".45" stroke-width=".8"/>' +
    '<path d="M45.500 41q-6-5-13.500-.6 7-2 13.500 2.200z" fill="#8a8274"/><path d="M50.500 41q6-5 13.500-.6-7-2-13.500 2.200z" fill="#8a8274"/>' +
    '<g class="eyes"><path d="M35.7 47q4.6-4.4 9.2-.4q-4.600 3.600-9.200.4z" fill="#f2e8da"/><circle cx="40.3" cy="46.500" r="2.300" fill="#3a1c0c"/><circle cx="40.3" cy="46.500" r="1.100" fill="#0e0603"/><circle cx="39.6" cy="45.700" r=".6" fill="#fff"/><path d="M35.3 47q5-5 10-.6" fill="none" stroke="#1c0e06" stroke-width="1.300"/><path d="M51.1 47q4.6-4.4 9.2-.4q-4.600 3.600-9.200.4z" fill="#f2e8da"/><circle cx="55.7" cy="46.500" r="2.300" fill="#3a1c0c"/><circle cx="55.7" cy="46.500" r="1.100" fill="#0e0603"/><circle cx="55.0" cy="45.700" r=".6" fill="#fff"/><path d="M50.7 47q5-5 10-.6" fill="none" stroke="#1c0e06" stroke-width="1.300"/></g>' +
    '<path d="M31 56q3 14 11 16 6 3 12 0 8-2 11-16 3 18-6 25-11 12-22 0-9-7-6-25z" fill="#cfc9bc"/>' +
    '<path d="M44.1 70.3q-0.2 2.4 -0.4 4M51.3 69.9q0.2 2.4 0.3 4M48.8 71.9q0.0 2.4 0.1 4M38.3 70.8q-0.5 2.4 -1.0 4M37.8 70.5q-0.5 2.4 -1.0 4M38.5 69.7q-0.5 2.4 -0.9 4M46.3 74.7q-0.1 2.4 -0.2 4M39.7 70.2q-0.4 2.4 -0.8 4M50.8 74.9q0.1 2.4 0.3 4M49.7 72.0q0.1 2.4 0.2 4M58.5 69.6q0.5 2.4 1.0 4M55.9 70.5q0.4 2.4 0.8 4M40.2 69.9q-0.4 2.4 -0.8 4M43.8 73.7q-0.2 2.4 -0.4 4M41.0 71.7q-0.4 2.4 -0.7 4M51.1 71.6q0.2 2.4 0.3 4M49.1 69.9q0.1 2.4 0.1 4M38.3 70.0q-0.5 2.4 -1.0 4M52.0 71.7q0.2 2.4 0.4 4M43.9 72.5q-0.2 2.4 -0.4 4M47.0 71.5q-0.1 2.4 -0.1 4M54.5 72.4q0.3 2.4 0.6 4M42.4 72.1q-0.3 2.4 -0.6 4M48.6 75.4q0.0 2.4 0.1 4M53.0 70.9q0.3 2.4 0.5 4M58.6 69.8q0.5 2.4 1.1 4M46.2 74.2q-0.1 2.4 -0.2 4M40.3 71.2q-0.4 2.4 -0.8 4M37.9 71.1q-0.5 2.4 -1.0 4M53.8 72.0q0.3 2.4 0.6 4M56.3 70.5q0.4 2.4 0.8 4M52.3 72.5q0.2 2.4 0.4 4M49.8 72.3q0.1 2.4 0.2 4M55.5 72.9q0.4 2.4 0.7 4M47.4 74.0q-0.0 2.4 -0.1 4M38.3 71.4q-0.5 2.4 -1.0 4M51.2 75.0q0.2 2.4 0.3 4M55.1 70.6q0.4 2.4 0.7 4M45.5 73.4q-0.1 2.4 -0.3 4M37.5 70.5q-0.5 2.4 -1.1 4M40.7 69.9q-0.4 2.4 -0.7 4M38.3 71.5q-0.5 2.4 -1.0 4M39.8 70.3q-0.4 2.4 -0.8 4M45.6 74.7q-0.1 2.4 -0.2 4M38.8 70.8q-0.5 2.4 -0.9 4M49.1 75.3q0.1 2.4 0.1 4" fill="none" stroke="#f4f1ea" stroke-width=".55"/>' +
    '<ellipse class="mouth" cx="48" cy="68" rx="5.600" ry="1.500" fill="#4a1a10"/>' +
    '<path d="M48 61.500c-5-2.500-10 .5-14.500 6-1.500 1.800-3 2-4.500 1.200 3 4 7 3.600 11-.2 3-2.600 5.500-3.800 8-3.500 2.500-.3 5 .9 8 3.500 4 3.800 8 4.200 11 .2-1.500.8-3 .6-4.500-1.200-4.500-5.500-9.500-8.500-14.500-6z" fill="#e4dfd4" stroke="#a8a294" stroke-width=".4"/>' +
    '<path d="M19 33q-3-19 29-22 32 3 29 22-12-7-29-6-17-1-29 6z" fill="url(#ln§)"/><path d="M21 27q27-13 54 0M25 19.500q23-9 46 0M36 13q3 7-1 15M60 13q-3 7 1 15" fill="none" stroke="#bdae88" stroke-width=".8"/>' +
    '<path d="M19.500 32.500q28.500-13 57 0" fill="none" stroke="#d8a62e" stroke-width="2.400"/><circle cx="48" cy="21" r="3.600" fill="#d8a62e"/><circle cx="48" cy="21" r="1.600" fill="#a81a22"/>' +
    '<g transform="rotate(-12 76 90)"><rect x="62" y="84" width="30" height="11" rx="2" fill="#dcc07a" stroke="#7a5a26"/><path d="M62 87h30M62 90h30" stroke="#7a5a26"/><path d="M77 84v11" stroke="#8a1f1f" stroke-width="2"/></g></svg>').replace(/§/g, n);
  },

  build() {
    if (this.el) return this.el;
    const el = document.createElement('div');
    el.id = 'advisor';
    el.className = 'hidden';
    el.innerHTML = '<div class="words"><b></b><p></p><small></small></div>';
    el.addEventListener('click', () => { this.hush(); this.close(); });
    document.getElementById('hud').appendChild(el);
    return (this.el = el);
  },

  /* what matters about the kingdom just now */
  look(S) {
    const foes = S.units.filter((u) => u.side === 1 && !u.hold && !u.guard).length;
    return {
      over: S.over, foes,
      palace: S.alarm !== undefined && S.t - S.alarm < 4,
      omen: S.omen ? S.omen.k : null,
      goals: (S.goals || []).filter((g) => g === true).length,
      season: Sim.raining(S) ? 'rain' : Sim.riverDry(S) ? 'dry' : 'flow',
    };
  },

  /* the troubles that last, worst first */
  trouble(S) {
    const food = Sim.food(S), list = [], may = (k) => !MISSIONS[S.mi].build || MISSIONS[S.mi].build.includes(k);
    if (S.t < 20) return list;
    if (food < 1) list.push('hungry');
    else if (food < Sim.appetite(S) * 90) list.push('foodLow');
    if (S.popularity < 40) list.push('angry');
    if (S.res.wood < 4 && may('woodcutter')) list.push('wood');
    if (S.res.salt <= 0 && may('madige')) list.push('salt');
    if (may('tank')) { const q = Sim.thirst(S); if (q.dry > q.all * 0.34) list.push('thirst'); }
    if (may('canal') && Sim.riverDry(S) && S.blds.some((b) => b.type === 'paddy' && !b.water)) list.push('noWater');
    if (S.blds.some((b) => Sim.stalled(S, b))) list.push('idle');
    if (may('sekkuwa') && Sim.canOffer(S) === true) list.push('oil');
    if (S.popularity > 78) list.push('glad');
    return list;
  },

  tick(S) {
    const now = performance.now();
    if (S !== this.S) {
      this.hush(); this.close();
      this.S = S; this.said = {}; this.queue = []; this.was = this.look(S); this.lastAt = -1e9; this.busy = 0;
      this.queue.push({ k: 'hello', until: now + 20000 });
      return;
    }
    if (MISSIONS[S.mi].lesson) return; /* the lesson card speaks for him there */
    if (now - this.checked < 400) return;
    if (Teller.playing) return;
    this.checked = now;
    const p = this.was, c = this.look(S), soon = (k) => this.queue.push({ k, until: now + 20000 });
    this.was = c;
    /* what cannot wait cuts in on whatever he is saying */
    if (c.over && !p.over) return this.say(c.over === 'win' ? 'won' : 'lost', true);
    if (c.palace && !p.palace) return this.say('palace', true);
    if (c.foes && !p.foes) return this.say('enemy', true);
    if (c.omen && c.omen !== p.omen) return this.say(c.omen, true);
    if (!c.foes && p.foes) soon('cleared');
    if (c.goals > p.goals) soon('goal');
    if (c.season !== p.season && c.season !== 'flow') soon(c.season === 'rain' ? 'rains' : 'dryRiver');
    if (now < this.busy || now - this.lastAt < 9000) return;
    this.queue = this.queue.filter((q) => q.until > now);
    if (this.queue.length) return this.say(this.queue.shift().k);
    for (const k of this.trouble(S)) if (!(now - this.said[k] < this.REPEAT)) return this.say(k);
  },

  say(k, urgent) {
    const line = LINES[k];
    if (!line) return;
    const now = performance.now();
    if (urgent && now - this.said[k] < 15000) return;
    this.said[k] = now; this.lastAt = now;
    const el = this.build(), text = I18n.t(line);
    el.querySelector('b').textContent = I18n.s('scribe');
    el.querySelector('p').textContent = text;
    el.classList.remove('hidden');
    el.classList.toggle('urgent', !!urgent);
    this.shift();
    this.speak(k, text, 1);
    el.querySelector('small').textContent = this.voiceless ? I18n.s('noVoice') : '';
  },

  /* a short answer from the soldiers: voice only, no picture */
  bark(k) {
    if (Teller.playing) return;
    const now = performance.now();
    if (now < this.busy || now - (this.said[k] || -1e9) < 3500 || !LINES[k]) return;
    this.said[k] = now;
    this.speak(k, I18n.t(LINES[k]), 0.75, true);
  },

  /* a thing worth interrupting nothing for, but not to be lost either */
  note(k) { if (this.S) this.queue.push({ k, until: performance.now() + 15000 }); },

  /* the player may silence him and still read what he says */
  setMuted(on) {
    this.muted = on;
    if (on) { this.hush(); this.closing = setTimeout(() => this.close(), 4000); }
  },

  /* speak a line by whatever means there are */
  speak(k, text, pitch, other) {
    if (Teller.playing) Teller.stop();
    this.hush();
    const lang = I18n.lang, long = 900 + text.length * 80, ticket = (this.ticket = (this.ticket || 0) + 1);
    const over = () => { if (ticket === this.ticket) this.done(); };
    /* the scribe's lips move only when the words are his */
    this.talk(!other);
    this.busy = performance.now() + long;
    this.timer = setTimeout(over, long + 2500);
    this.voiceless = false;
    if (this.muted) this.talk(false);
    if (!Audio2.on || this.muted) return;
    /* which recording says this line (the list is written by tools/make_advisor_voices.py) */
    const file = window.ADVISOR_AUDIO && window.ADVISOR_AUDIO[lang + '/' + k];
    if (file) {
      const a = (this.audio = new Audio('audio/' + file + '.mp3'));
      a.volume = 0.7; /* the recordings are far louder than the music */
      a.onended = over;
      a.onloadedmetadata = () => { if (ticket === this.ticket && isFinite(a.duration)) { this.busy = performance.now() + a.duration * 1000; clearTimeout(this.timer); this.timer = setTimeout(over, a.duration * 1000 + 1000); } };
      a.play().catch(() => {});
      Audio2.duck(true);
      return;
    }
    /* the robot voices that come with some systems (espeak) are worse than none */
    const synth = window.speechSynthesis, voices = synth ? synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang) && (!v.localService || /natural|neural|online|google|microsoft/i.test(v.name))) : [];
    if (voices.length) {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voices.find((v) => /natural|neural|online/i.test(v.name)) || voices[0];
      u.lang = u.voice.lang;
      u.rate = 0.96;
      u.pitch = pitch;
      u.onend = over;
      synth.speak(u);
      Audio2.duck(true);
      return;
    }
    /* no voice for this language on this machine: a call to make the player look */
    this.voiceless = true;
    Audio2.play('call');
  },

  talk(on) { if (this.el) this.el.classList.toggle('talking', on); const s = document.getElementById('scribe'); if (s) s.classList.toggle('talking', on); },

  done() {
    this.talk(false);
    Audio2.duck(false);
    clearTimeout(this.closing);
    this.closing = setTimeout(() => this.close(), 2600);
  },

  hush() {
    clearTimeout(this.timer); clearTimeout(this.closing);
    if (this.audio) { this.audio.pause(); this.audio = null; }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    this.talk(false);
    if (Audio2.ctx) Audio2.duck(false);
  },

  close() { if (this.el) { this.el.classList.add('hidden'); this.shift(); } },

  shift() {},
};
/* browsers load their voices late: ask once now so they are there when wanted */
if (window.speechSynthesis) window.speechSynthesis.getVoices();
