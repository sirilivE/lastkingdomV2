'use strict';
/* The rest of the campaign, the order of it all, and the dated chronicle.
   kind 'history': built round a dated incident (the play itself is invented).
   kind 'story': wholly invented, placed between the dated ones. */
WHO.kattadiya = { n: ['The kattadiya', 'කට්ටඩියා'], look: 'villager', cloth: '#8a2020', beard: '#2a1c10' };

const HILL = [...TOWN, ['vihara', 1, -5], ['madige', -3, -4], ['garden', 8, 9]];
const HOST = [...CITY, ['devale', -5, -8], ['angam', 4, 7]];
const WALAUWA = { look: 'walauwa', n: ['The walauwa', 'වලව්ව'] };
const PEACE = ['house', 'paddy', 'granary', 'woodcutter', 'quarry', 'furnace', 'smithy', 'garden', 'madige', 'ambalama', 'vihara', 'devale', 'barracks', 'angam', 'tower', 'thorn', 'wall', 'gate'];

MISSIONS.push(
  {
    id: 'drought', kind: 'story', year: 1798, month: 11, map: { seed: 47, passes: 'wns' },
    title: ['The First Dry Season', 'පළමු නියඟය'],
    brief: ['The rains that should have come do not. In the new king’s first year the village tanks sink and the people look to the palace. Build them a vihara, and be ready to hold a Bodhi puja.',
      'එන්නට තිබූ වැස්ස නැත. නව රජුගේ පළමු වසරේම ගමේ වැව් සිඳී යයි; ජනතාව මාළිගාව දෙස බලයි. විහාරයක් තනා, බෝධි පූජාවකට සූදානම් වන්න.'],
    start: { pop: 24, res: { rice: 190, wood: 120, stone: 50, silver: 160, salt: 30, cloth: 8 }, chiefs: { pilima: 68 }, blds: TOWN },
    build: PEACE,
    omens: { list: ['drought'], first: 700, gap: [260, 340] },
    goals: [{ k: 'build', type: 'vihara', n: 1 }, { k: 'build', type: 'paddy', n: 5 },
      { s: 2, k: 'rite', r: 'bodhi', n: 1 }, { s: 2, k: 'stock', g: 'rice', n: 260 },
      { s: 3, k: 'pop', n: 56 }, { s: 3, k: 'build', type: 'devale', n: 1 }, { s: 3, k: 'mood', n: 55, hold: true }, { s: 3, k: 'time', sec: 600 }],
    events: [
      { s: 150, at: 3, who: 'trader', t: ['Rice fetches a great price while others starve. Shall I sell from your stores?', 'අන් අය බඩගිනිව සිටින විට සහල්වලට හොඳ මිලක් ලැබේ. ඔබේ ගබඩාවෙන් විකුණන්නද?'],
        choices: [
          { t: ['Sell some', 'ටිකක් විකුණන්න'], fx: { res: { rice: -100, silver: 160 }, mood: [-6, 200, ['Rice sold in a hard year', 'අමාරු වසරක සහල් විකිණීම']] }, then: ['Silver comes in. The villages remember.', 'රිදී ලැබේ. ගම්වලට එය මතකයි.'] },
          { t: ['Keep it for the people', 'ජනතාවට තබන්න'], fx: { mood: [8, 240, ['The king guards the grain', 'රජු ධාන්‍ය රකී']] }, then: ['A full store is a king’s promise.', 'පිරුණු අටුව රජෙකුගේ පොරොන්දුවයි.'] },
        ] },
      { at: 3, who: 'monk', t: ['The sky has been hard for many weeks, Majesty. Begin with a vihara. When the need comes, the people will gather there.', 'දේවයන් වහන්ස, සති ගණනාවක් අහස තද වී ඇත. පළමුව විහාරයක් තනන්න. අවශ්‍යතාව ආ විට ජනතාව එතැනට රැස්වේවි.'] },
      { on: 'stage', n: 2, who: 'scout', fx: { omen: 'drought' }, t: ['The paddy is cracking. This is niyangaya, a true drought.', 'කුඹුරු ඉරිතලනවා. මේ නම් සැබෑ නියඟයක්.'] },
      { on: 'rite', r: 'bodhi', who: 'monk', t: ['The lamps were lit and the water poured. Now tend the fields, and do not forget this day in times of plenty.', 'පහන් දැල්වූවා, පැන් වැඩුවා. දැන් කුඹුරු රැකබලාගන්න; සමෘද්ධි කාලයේ මේ දවස අමතක නොකරන්න.'] },
      { on: 'stage', n: 3, who: 'king', t: ['We are not the last to see a dry year. Let the stores be full and a devale stand beside the vihara.', 'නියං වසරක් දකින අන්තිම අය අපි නොවෙමු. අටු පිරී තිබේවා; විහාරය අසල දේවාලයක්ද නැගිටීවා.'] },
    ],
    epilogue: [['The tanks are filling. A young king has learned what his people fear most.', 'වැව් නැවත පිරෙනවා. තම ජනතාව වැඩිපුරම බිය වන්නේ කුමකටදැයි තරුණ රජු ඉගෙන ගත්තේය.']],
  },
  {
    id: 'holman', kind: 'story', year: 1799, month: 6, map: { seed: 53, passes: 'ws' },
    title: ['The Night of the Holman', 'හොල්මන් රාත්‍රිය'],
    brief: ['Something walks among the houses after dark. Do not laugh at your people’s fear: send the kattadiya to hold a thovil.',
      'අඳුර වැටුණු පසු නිවාස අතර යමක් ඇවිදී. ජනතාවගේ බියට හිනා නොවන්න: තොවිලයක් නටවීමට කට්ටඩියා යවන්න.'],
    start: { pop: 32, res: { rice: 300, wood: 150, stone: 70, silver: 240, salt: 45, cloth: 14 }, chiefs: { pilima: 62 }, blds: HILL },
    build: PEACE,
    omens: { list: ['holman', 'avathara'], first: 40, gap: [100, 150] },
    goals: [{ k: 'rite', r: 'thovil', n: 1 }, { k: 'build', type: 'house', n: 6 },
      { s: 2, k: 'rite', r: 'thovil', n: 3 }, { s: 2, k: 'build', type: 'devale', n: 1 }, { s: 2, k: 'pop', n: 56 },
      { s: 3, k: 'waves' }, { s: 3, k: 'mood', n: 50, hold: true }, { s: 3, k: 'time', sec: 540 }],
    waves: [{ s: 3, at: 60, side: 'w', u: { rebel: 6 } }, { s: 3, at: 240, side: 's', u: { rebel: 9 } }, { s: 3, at: 430, side: 'w', u: { rebel: 12 } }],
    events: [
      { at: 3, who: 'kattadiya', t: ['I am called when lamps go out by themselves. Keep rice and silver ready for the drums, and I will hold the thovil.', 'පහන් නිකම්ම නිවෙන විට මාව කැඳවති. බෙරකරුවන්ට සහල් සහ රිදී සූදානම් කර තබන්න; තොවිලය මම නටවන්නම්.'] },
      { on: 'rite', r: 'thovil', who: 'narrator', t: ['All night the drummers played and the masked dancers turned in the torchlight. At dawn the village slept.', 'රැය පුරා බෙර හඬ නැගිණි; හුලු එළියේ වෙස් මුහුණු පැළඳි නැට්ටුවෝ නැටූහ. පාන්දර ගම නින්දට ගියේය.'] },
      { on: 'stage', n: 3, who: 'scout', t: ['While the village feared ghosts, living men were watching the granaries. Bandits are coming.', 'ගම හොල්මන්වලට බියවී සිටියදී ජීවමාන මිනිසුන් අටු දෙස බලා සිටියා. මංකොල්ලකරුවන් එනවා.'] },
    ],
    epilogue: [['The houses are quiet, and the watch is kept. Some nights the drums are still heard far off.', 'නිවාස නිස්කලංකයි; මුර කරුවෝ අවදිව සිටිති. ඇතැම් රාත්‍රිවල ඈත බෙර හඬ තවමත් ඇසේ.']],
  },
  {
    id: 'embassy', kind: 'history', date: ['12 March 1800', '1800 මාර්තු 12'], year: 1800, month: 2, map: { seed: 59, passes: 'wns' },
    title: ['The Embassy', 'දූත මෙහෙවර'],
    brief: ['On 12 March 1800 Major-General Macdowall set out for Senkadagala with gifts and soldiers, carrying Governor North’s terms. Receive him as a king should, and give nothing away.',
      '1800 මාර්තු 12 වනදා මේජර් ජෙනරාල් මැක්ඩවල් තෑගි සහ හේවායින් සමග ආණ්ඩුකාර නෝත්ගේ කොන්දේසි රැගෙන සෙංකඩගල බලා පිටත් විය. රජෙකුට සුදුසු ලෙස ඔහු පිළිගන්න; කිසිවක් පාවා නොදෙන්න.'],
    start: { pop: 46, res: { rice: 300, wood: 180, stone: 90, silver: 260, salt: 45, cloth: 14 }, chiefs: { pilima: 60 }, blds: HILL },
    build: PEACE,
    omens: { list: ['elephant', 'holman', 'storm', 'avathara'] },
    goals: [{ k: 'build', type: 'ambalama', n: 2 }, { k: 'stock', g: 'rice', n: 380 }, { k: 'build', type: 'devale', n: 1 },
      { s: 2, k: 'stock', g: 'cloth', n: 35 }, { s: 2, k: 'stock', g: 'silver', n: 550 }, { s: 2, k: 'perahera' },
      { s: 3, k: 'trips', n: 16 }, { s: 3, k: 'pop', n: 72 }, { s: 3, k: 'mood', n: 58, hold: true }, { s: 3, k: 'time', sec: 540 }],
    events: [
      { at: 3, who: 'pilima', t: ['The English come with an escort too large for friendship and too small for war. Lodge them well, Majesty, and watch them.', 'ඉංග්‍රීසීහු මිත්‍රත්වයට වැඩි, යුද්ධයට මදි හේවා පිරිසක් සමග එති. දේවයන් වහන්ස, ඔවුන්ට හොඳින් නවාතැන් දී හොඳින් ඇස ගසා සිටින්න.'] },
      { on: 'stage', n: 2, who: 'envoy', t: ['His Excellency proposes that a British garrison be placed in your city for Your Majesty’s own protection.', 'ඔබ වහන්සේගේම ආරක්ෂාව සඳහා ඔබේ නගරයේ බ්‍රිතාන්‍ය හමුදාවක් රැඳවීමට උතුමාණන් යෝජනා කරයි.'],
        choices: [
          { t: ['No foreign soldiers', 'විදේශ හේවායින් නොවේ'], fx: { mood: [8, 260, ['The city stays our own', 'නගරය අපේමයි']] }, then: ['So it was: the court refused, and the mission went home without a treaty.', 'එසේම විය: රජවාසල එය ප්‍රතික්ෂේප කළ අතර දූත පිරිස ගිවිසුමක් නොමැතිව ආපසු ගියේය.'] },
          { t: ['Accept their gifts, delay the answer', 'තෑගි ගෙන පිළිතුර කල් දමන්න'], fx: { res: { silver: 120, cloth: 12 }, mood: [-5, 200, ['Talk of foreign troops', 'විදේශ හේවා කතා']] }, then: ['The gifts are fine. In the end history’s court refused, and no treaty was signed.', 'තෑගි අගනේය. අවසානයේ රජවාසල එය ප්‍රතික්ෂේප කළ අතර ගිවිසුමක් අත්සන් නොවිණි.'] },
        ] },
      { on: 'stage', n: 3, who: 'narrator', t: ['The embassy has gone down the road to Colombo empty-handed. Fill the treasury: the next visitors may not bring gifts.', 'දූත පිරිස හිස් අතින් කොළඹ මාවතේ ආපසු ගියේය. භාණ්ඩාගාරය පුරවන්න: ඊළඟට එන අය තෑගි නොගෙනෙන්නට පුළුවන.'] },
    ],
    epilogue: [['No treaty was signed in 1800. North would try other means.', '1800දී කිසිදු ගිවිසුමක් අත්සන් නොවිණි. නෝත් වෙනත් ක්‍රම සොයන්නට විය.']],
  },
  {
    id: 'fever', kind: 'story', year: 1801, month: 0, map: { seed: 61, passes: 'wn' },
    title: ['Lamps for Pattini', 'පත්තිනියට පහන්'],
    brief: ['A sickness moves from house to house. Keep the stores full and the salt coming, and when the people call on Pattini, give them their gam-maduwa.',
      'රෝගයක් ගෙයින් ගෙට පැතිරේ. අටු පුරවා තබාගන්න, ලුණු ගෙන්වාගන්න; ජනතාව පත්තිනි දෙවියන් යදින විට ඔවුන්ට ගම්මඩුවක් පවත්වන්න.'],
    start: { pop: 44, res: { rice: 300, wood: 180, stone: 90, silver: 250, salt: 30, cloth: 14 }, chiefs: { pilima: 56, molligoda: 66 }, blds: HILL },
    build: PEACE,
    omens: { list: ['fever', 'holman', 'elephant'], first: 500, gap: [170, 240] },
    goals: [{ k: 'build', type: 'devale', n: 1 }, { k: 'stock', g: 'rice', n: 340 },
      { s: 2, k: 'rite', r: 'gammaduwa', n: 1 }, { s: 2, k: 'stock', g: 'salt', n: 70 }, { s: 2, k: 'trips', n: 12 },
      { s: 3, k: 'pop', n: 78 }, { s: 3, k: 'omens', n: 3 }, { s: 3, k: 'mood', n: 55, hold: true }, { s: 3, k: 'time', sec: 540 }],
    events: [
      { s: 140, at: 3, who: 'monk', t: ['Pilgrims are coming for the festival. With sickness about, shall the gates be open to them?', 'උත්සවයට වන්දනාකරුවෝ එති. රෝගය පවතින විට ඔවුන්ට දොර විවර කරනවාද?'],
        choices: [
          { t: ['Welcome them', 'පිළිගන්න'], fx: { res: { silver: 90 }, pop: -4, mood: [7, 220, ['Pilgrims welcomed', 'වන්දනාකරුවන් පිළිගැනිණි']] }, then: ['Gifts are many, and so are the coughs.', 'පූජා බොහෝය; කැස්සද බොහෝය.'] },
          { t: ['Ask them to wait', 'බලා සිටින්න කියන්න'], fx: { mood: [-5, 180, ['The festival put off', 'උත්සවය කල් ගියා']] }, then: ['A hard word, and perhaps a wise one.', 'තද වචනයකි; නමුත් නුවණට හුරුය.'] },
        ] },
      { at: 3, who: 'molligoda', t: ['There is fever in the lower villages, Majesty. Build a devale while we are still well enough to carry stone.', 'දේවයන් වහන්ස, පහළ ගම්වල උණක් පවතී. ගල් උසුලන්නට තරම් නිරෝගීව සිටියදීම දේවාලයක් තනන්න.'] },
      { on: 'stage', n: 2, who: 'scout', fx: { omen: 'fever' }, t: ['It has reached the city.', 'එය නගරයටද පැමිණියා.'] },
      { on: 'rite', r: 'gammaduwa', who: 'narrator', t: ['The story of Pattini was sung until the cocks crowed.', 'කුකුළන් හඬලන තුරු පත්තිනි කතාව ගායනා කෙරිණි.'] },
    ],
    epilogue: [['The sick rise from their mats. The city has weathered it.', 'රෝගීහු පැදුරුවලින් නැගිටිති. නගරය එය තරණය කළේය.']],
  },
  {
    id: 'hanwella', kind: 'history', date: ['3 September 1803', '1803 සැප්තැම්බර් 3'], year: 1803, month: 8, map: { seed: 67, passes: 'wn' }, fallen: 26,
    title: ['The Road to Hanwella', 'හංවැල්ල මාවත'],
    brief: ['Senkadagala is retaken, and the king carries the war to the low country. On 3 September 1803 his army falls upon the British fort at Hanwella. Strike, and be ready to bring the king home.',
      'සෙංකඩගල නැවත අල්ලාගෙන ඇත; රජු යුද්ධය පහතරටට ගෙනයයි. 1803 සැප්තැම්බර් 3 වනදා ඔහුගේ හමුදාව හංවැල්ල ඉංග්‍රීසි බලකොටුවට පහර දෙයි. පහර දෙන්න; රජු ආපසු ගෙන ඒමට සූදානම් වන්න.'],
    start: {
      pop: 58, res: { rice: 500, wood: 240, stone: 140, silver: 480, iron: 40, salt: 50, cloth: 20, spear: 10, bow: 8, gun: 6 }, chiefs: { pilima: 62, molligoda: 70 },
      blds: [...HOST, ['fort', -19, 5], ['camp', 12, -12]], guard: { sepoy: 6, redcoat: 3 },
      units: [['leader', 1, -4, 4, 'king'], ['angam', 6, -6, 8], ['spear', 8, -2, 9], ['archer', 6, 2, 8], ['gunner', 4, -7, 2]],
    },
    build: PEACE,
    omens: false,
    goals: [{ k: 'army', n: 30 }, { k: 'stock', g: 'rice', n: 450 },
      { s: 2, k: 'kills', n: 7 }, { s: 2, k: 'time', sec: 210 },
      { s: 3, k: 'reach', who: 'king' }, { s: 3, k: 'waves' }, { s: 3, k: 'time', sec: 480 }],
    waves: [{ s: 3, at: 20, side: 'w', u: { redcoat: 9, sepoy: 9, cannon: 2, officer: 1 } }, { s: 3, at: 110, side: 'w', u: { sepoy: 10, malay: 6 } }, { s: 3, at: 280, side: 'n', u: { sepoy: 9, redcoat: 5, officer: 1 } }, { s: 3, at: 420, side: 'w', u: { sepoy: 8, malay: 8 } }],
    events: [
      { at: 3, who: 'pilima', t: ['The fort at Hanwella is small, Majesty. Gather every man before we go down to it.', 'දේවයන් වහන්ස, හංවැල්ල බලකොටුව කුඩාය. පහළට යාමට පෙර හැම හේවායෙක්ම රැස්කරගන්න.'] },
      { on: 'stage', n: 2, who: 'king', t: ['I will see it fall with my own eyes. Strike their garrison!', 'එය බිඳ වැටෙනු මම මගේම ඇසින් දකිමි. ඔවුන්ගේ හමුදාවට පහර දෙන්න!'] },
      { on: 'stage', n: 3, who: 'scout', t: ['Relief for the fort, Majesty, with field guns! We cannot stand in the open against them. Take the king to the hills, now.', 'දේවයන් වහන්ස, බලකොටුවට කාලතුවක්කු සහිත අමතර හමුදාවක් එනවා! එළිමහනේ ඔවුන් ඉදිරියේ නැවතිය නොහැක. රජතුමා දැන්ම කඳුකරයට ගෙනයන්න.'] },
    ],
    epilogue: [['The attack on Hanwella was thrown back, and relief reached the fort on 6 September 1803. The king got away into the mountains.', 'හංවැල්ල ප්‍රහාරය ආපසු හරවන ලද අතර 1803 සැප්තැම්බර් 6 වනදා බලකොටුවට අමතර හමුදාව පැමිණියේය. රජු කඳුකරයට පසුබැස ගියේය.']],
  },
  {
    id: 'katuwana', kind: 'history', date: ['1805 (day not recorded in our sources)', '1805 (දිනය අපගේ මූලාශ්‍රවල නැත)'], year: 1805, month: 2, map: { seed: 71, passes: 'wsn' }, fallen: 14,
    title: ['The Gate of Katuwana', 'කටුවාන දොරටුව'],
    brief: ['In 1805 the Kandyans, grown bold, took the frontier town of Katuwana. It was among the last great successes of their arms. Train well, then go down through the forest.',
      '1805දී ධෛර්යවත් වූ උඩරට හමුදා කටුවාන මායිම් නගරය අල්ලාගත්හ. එය ඔවුන්ගේ අවසන් මහා ජයග්‍රහණවලින් එකකි. හොඳින් පුහුණු වී, කැලය හරහා පහළට යන්න.'],
    start: {
      pop: 56, res: { rice: 420, wood: 230, stone: 130, silver: 420, iron: 30, salt: 50, cloth: 20, spear: 6, bow: 6, gun: 4 }, chiefs: { pilima: 58, molligoda: 70 },
      blds: [...HOST, ['fort', 1, 19]], guard: { sepoy: 8, redcoat: 4 },
      units: [['angam', 4, -4, 10], ['archer', 4, 2, 9]],
    },
    build: PEACE,
    omens: { list: ['avathara', 'storm', 'elephant'] },
    goals: [{ k: 'army', type: 'angam', n: 10 }, { k: 'army', n: 28 }, { k: 'stock', g: 'rice', n: 400 },
      { s: 2, k: 'destroy', type: 'fort' },
      { s: 3, k: 'waves' }, { s: 3, k: 'pop', n: 68 }, { s: 3, k: 'time', sec: 540 }],
    waves: [{ s: 3, at: 60, side: 's', u: { sepoy: 9, malay: 5 } }, { s: 3, at: 220, side: 's', u: { redcoat: 8, sepoy: 8, officer: 1 } }, { s: 3, at: 390, side: 'w', u: { redcoat: 9, sepoy: 9, cannon: 1 } }],
    events: [
      { at: 3, who: 'master', t: ['Ten angam men through the trees are worth a hundred on the road. Give me time to make them.', 'ගස් අතරින් යන අංගම්කරුවන් දසදෙනෙක් මාවතේ සියයකට සමානයි. ඔවුන් සාදන්න මට කාලය දෙන්න.'] },
      { on: 'stage', n: 2, who: 'scout', t: ['The post lies to the south. Its sepoys do not watch the forest side.', 'බලකොටුව දකුණින් ඇත. එහි සිපොයිවරු කැලය පැත්ත බලන්නේ නැත.'] },
      { on: 'stage', n: 3, who: 'molligoda', t: ['Katuwana is ours. They will answer. Stand at the pass.', 'කටුවාන අපේයි. ඔවුන් පිළිතුරු දේවි. කඩවතේ රැඳෙන්න.'] },
    ],
    epilogue: [['Later in 1805 a new Governor, Maitland, took office and the open war died away without a treaty.', '1805 වසරේම නව ආණ්ඩුකාර මේට්ලන්ඩ් බලයට පත් වූ අතර ගිවිසුමක් නොමැතිව විවෘත යුද්ධය නිවී ගියේය.']],
  },
  {
    id: 'monsoon', kind: 'story', year: 1806, month: 4, map: { seed: 73, passes: 'wns' },
    title: ['The Heavy Monsoon', 'මහා මෝසම'],
    brief: ['The south-west wind brings rain such as old men do not remember. Drain the fields, fill the granaries and keep the roads open.',
      'නිරිත දිග සුළඟ වැඩිහිටියන්ටවත් මතක නැති තරම් වැස්සක් ගෙන එයි. කුඹුරුවල ජලය බස්වන්න, අටු පුරවන්න, මාවත් විවෘතව තබන්න.'],
    start: { pop: 56, res: { rice: 260, wood: 220, stone: 110, silver: 300, salt: 45, cloth: 20 }, chiefs: { pilima: 55, molligoda: 68, ehelepola: 68 }, blds: [...HILL, ['paddy', 7, 8], ['paddy', 10, 5]] },
    build: PEACE,
    omens: { list: ['storm', 'fever', 'elephant', 'holman', 'avathara'], first: 30, gap: [110, 160] },
    goals: [{ k: 'build', type: 'paddy', n: 10 }, { k: 'build', type: 'granary', n: 2 },
      { s: 2, k: 'rite', r: 'drain', n: 2 }, { s: 2, k: 'stock', g: 'rice', n: 650 },
      { s: 3, k: 'pop', n: 96 }, { s: 3, k: 'trips', n: 26 }, { s: 3, k: 'mood', n: 55, hold: true }, { s: 3, k: 'time', sec: 360 }],
    events: [
      { s: 120, at: 3, who: 'ehelepola', t: ['The road bund at the ford is breaking. Shall I take men from the fields to mend it?', 'තොටුපළේ මාවත් බැම්ම කැඩී යයි. එය තැනීමට කුඹුරුවලින් මිනිසුන් ගන්නද?'],
        choices: [
          { t: ['Mend it now', 'දැන්ම තනන්න'], fx: { res: { wood: -60, silver: 80 }, mood: [-4, 160, ['Called from the fields', 'කුඹුරුවලින් කැඳවීම']] }, then: ['The caravans pass, and pay their way.', 'තවලම් යයි; ගාස්තු ගෙවයි.'] },
          { t: ['Let the fields come first', 'කුඹුරු පළමුවෙන්'], fx: { res: { rice: 110, silver: -40 } }, then: ['The sowing is good. The road waits for dry weather.', 'වැපිරීම සාර්ථකයි. මාවත අව්ව එනතුරු බලා සිටී.'] },
        ] },
      { at: 3, who: 'ehelepola', t: ['Fields by the water give the most and drown the first. When the cloudburst comes, send men to cut drains.', 'ජලය අසල කුඹුරු වැඩිම අස්වැන්න දෙන අතර පළමුවෙන්ම යටවේ. මහ වැස්ස එන විට කාණු කැපීමට මිනිසුන් යවන්න.'] },
      { on: 'stage', n: 2, who: 'scout', fx: { omen: 'storm' }, t: ['The sky has opened over the valley!', 'නිම්නයට උඩින් අහස විවර වුණා!'] },
      { on: 'rite', r: 'drain', who: 'narrator', fx: { omen: 'storm', after: 75 }, t: ['The bunds hold. Learn the sound of this rain: it will come again.', 'වැටි රැඳී තිබේ. මේ වැස්සේ හඬ මතක තබාගන්න: එය නැවත එනු ඇත.'] },
      { on: 'stage', n: 3, who: 'trader', fx: { omen: 'storm' }, t: ['One more cloudburst, and then the roads will be mine again.', 'තව මහ වැස්සක්, ඉන් පසු මාවත් නැවත මගේයි.'] },
    ],
    epilogue: [['The paddy stands green to the foot of the hills.', 'කුඹුරු යාය කඳු පාමුල දක්වා කොළ පාටින් බැබළේ.']],
  },
  {
    id: 'tavalama', kind: 'story', year: 1808, month: 0, map: { seed: 79, passes: 'wns' }, fallen: 8,
    title: ['Tavalam to the Sea', 'මුහුදු බඩට තවලම්'],
    brief: ['The hills must trade or go without. Send more bullock caravans than ever, shelter them in ambalamas, and guard the roads they walk.',
      'කඳුකරය වෙළඳාම් කළ යුතුයි, නැත්නම් නැතිවම ඉන්නට වේ. පෙරට වඩා තවලම් යවන්න, අම්බලම්වල ඔවුන්ට රැකවරණ දෙන්න, ඔවුන් යන මාවත් රැකගන්න.'],
    start: { pop: 58, res: { rice: 340, wood: 240, stone: 130, silver: 220, salt: 30, cloth: 10, areca: 40, pepper: 20, spear: 4, bow: 4 }, chiefs: { pilima: 55, molligoda: 68, ehelepola: 68 }, blds: [...HILL, ['garden', -10, 1], ['barracks', -4, 8]] },
    build: PEACE,
    omens: { list: ['elephant', 'holman', 'avathara', 'storm'] },
    goals: [{ k: 'build', type: 'madige', n: 3 }, { k: 'build', type: 'ambalama', n: 2 }, { k: 'build', type: 'garden', n: 3 },
      { s: 2, k: 'trips', n: 24 }, { s: 2, k: 'stock', g: 'salt', n: 100 }, { s: 2, k: 'stock', g: 'silver', n: 900 },
      { s: 3, k: 'stock', g: 'cloth', n: 70 }, { s: 3, k: 'trips', n: 48 }, { s: 3, k: 'waves' }, { s: 3, k: 'time', sec: 300 }],
    waves: [{ s: 2, at: 200, side: 's', u: { rebel: 8 } }, { s: 3, at: 70, side: 'w', u: { rebel: 10 } }, { s: 3, at: 240, side: 'n', u: { rebel: 13 } }],
    events: [
      { s: 90, at: 2, who: 'trader', t: ['A village headman takes a toll on every bullock. Pay him, or send men to stop it?', 'ගම් ප්‍රධානියෙක් හැම ගවයෙකුටම බද්දක් ගනී. ගෙවමුද, නැත්නම් නවත්වන්න මිනිසුන් යවමුද?'],
        choices: [
          { t: ['Pay the toll', 'බද්ද ගෙවන්න'], fx: { res: { silver: -90 }, mood: [3, 160, ['Peace on the road', 'මාවතේ සාමය']] }, then: ['The bells go by without trouble.', 'තවලම් කරදරයක් නැතිව යයි.'] },
          { t: ['Put a stop to it', 'නවත්වන්න'], fx: { spawn: { side: 's', u: { rebel: 6 } } }, then: ['He does not take it quietly.', 'ඔහු එය නිහඬව නොඉවසයි.'] },
        ] },
      { at: 3, who: 'trader', t: ['Three stations, Majesty, and places to rest between. Then I will show you silver.', 'දේවයන් වහන්ස, තවලම් මඩම් තුනක් සහ අතරමග විවේක ස්ථාන දෙන්න. එවිට රිදී පෙන්වන්නම්.'] },
      { on: 'stage', n: 2, who: 'scout', t: ['Word of your wealth has travelled. Keep fighters ready.', 'ඔබේ ධනය ගැන ආරංචි පැතිර ගිහින්. හේවායින් සූදානම්ව තබන්න.'] },
      { on: 'stage', n: 3, who: 'trader', t: ['Cloth for the court and the temples. Triple the journeys and you will have it.', 'රජවාසලට සහ පන්සල්වලට රෙදි. ගමන් තුන්ගුණ කරන්න, එය ලැබේවි.'] },
    ],
    epilogue: [['Bells on the passes, day and night. The hill kingdom has not been richer in your reign.', 'කඩවත්වල දිවා රාත්‍රී තවලම් මිණි නාද. ඔබේ කාලයේ උඩරට මෙතරම් ධනවත් වී නැත.']],
  },
  {
    id: 'perahera', kind: 'story', year: 1812, month: 6, map: { seed: 83, passes: 'wns' },
    title: ['The Great Perahera', 'මහා පෙරහැර'],
    brief: ['After the troubles of the court, the king would show the people a Perahera to be remembered: elephants, drummers, dancers, and the Relic carried beneath its canopy.',
      'රජවාසලේ කැලඹීම්වලින් පසු, අමතක නොවන පෙරහැරක් ජනතාවට පෙන්වීමට රජු අදහස් කරයි: අලි ඇතුන්, බෙරකරුවන්, නැට්ටුවන් සහ වියන යට වැඩමවන ධාතුව.'],
    start: { pop: 66, res: { rice: 420, wood: 250, stone: 160, silver: 420, iron: 20, salt: 50, cloth: 20 }, chiefs: { molligoda: 66, ehelepola: 60 }, blds: [...CITY, ['devale', -5, -8]] },
    build: PEACE,
    omens: { list: ['elephant', 'holman', 'avathara', 'fever'] },
    goals: [{ k: 'build', type: 'devale', n: 2 }, { k: 'build', type: 'vihara', n: 2 }, { k: 'army', type: 'elephant', n: 2 },
      { s: 2, k: 'perahera', n: 1 }, { s: 2, k: 'stock', g: 'cloth', n: 45 }, { s: 2, k: 'omens', n: 2 },
      { s: 3, k: 'perahera', n: 2 }, { s: 3, k: 'pop', n: 100 }, { s: 3, k: 'mood', n: 70, hold: true }, { s: 3, k: 'time', sec: 480 }],
    events: [
      { s: 60, at: 2, who: 'molligoda', t: ['Two chiefs quarrel over who walks nearer the Relic. Your judgement, Majesty?', 'ධාතුවට වඩා ළඟින් ගමන් කරන්නේ කවුදැයි ප්‍රධානීන් දෙදෙනෙක් ආරවුල් කරති. තීන්දුව කුමක්ද, දේවයන් වහන්ස?'],
        choices: [
          { t: ['By old custom', 'පැරණි සිරිතට අනුව'], fx: { chief: { molligoda: 8, ehelepola: -6 }, mood: [5, 200, ['Custom kept', 'සිරිත රැකුණා']] }, then: ['Custom is kept, and one face darkens.', 'සිරිත රැකේ; එක් මුහුණක් අඳුරු වේ.'] },
          { t: ['By the king’s favour', 'රජුගේ කැමැත්තට අනුව'], fx: { chief: { ehelepola: 8, molligoda: -6 } }, then: ['The king’s will is done. It is noted.', 'රජුගේ කැමැත්ත ඉටුවේ. එය සටහන් වේ.'] },
        ] },
      { at: 3, who: 'monk', t: ['A Perahera needs two devales to walk from, two viharas to bless it, and tuskers to lead. Begin.', 'පෙරහැරකට නික්මෙන්නට දේවාල දෙකක්, ආශිර්වාදයට විහාර දෙකක්, පෙරගමනට ඇතුන් අවශ්‍යයි. අරඹන්න.'] },
      { on: 'stage', n: 2, who: 'king', t: ['Let the drums be heard at the frontier.', 'බෙර හඬ කඩවත් දක්වා ඇසේවා.'] },
      { on: 'stage', n: 3, who: 'monk', t: ['Once more, and grander. A glad people is the wall that does not fall.', 'තවත් වරක්, වඩාත් උත්කර්ෂවත්ව. සතුටු ජනතාව නොබිඳෙන පවුරයි.'] },
    ],
    epilogue: [['For ten nights the city was bright with torches.', 'රාත්‍රි දහයක් පුරා නගරය හුලු එළියෙන් බැබළිණි.']],
  },
  {
    id: 'saba', kind: 'history', date: ['1814', '1814'], year: 1814, month: 1, map: { seed: 89, passes: 'wsn' }, fallen: 16,
    title: ['Sabaragamuwa Rises', 'සබරගමුව නැගිටී'],
    brief: ['In 1814 Ehelepola, Adigar and Dissava of Sabaragamuwa, is suspected by the king. His people take up arms. Molligoda is sent against them.',
      '1814දී අධිකාරම් සහ සබරගමුවේ දිසාව වූ ඇහැලේපොළ රජුගේ සැකයට ලක්වේ. ඔහුගේ පිරිස ආයුධ අතට ගනී. ඔවුන්ට එරෙහිව මොල්ලිගොඩ යවනු ලැබේ.'],
    start: {
      pop: 66, res: { rice: 440, wood: 240, stone: 160, silver: 430, iron: 35, salt: 50, cloth: 25, spear: 8, bow: 8, gun: 4 }, chiefs: { molligoda: 74, keppetipola: 66 },
      blds: [...HOST, ['rebelcamp', 12, -13], ['rebelcamp', -16, 9]], guard: { rebel: 9 },
      units: [['leader', 1, 3, 4, 'molligoda'], ['angam', 4, -4, 10], ['spear', 6, -1, 9]],
    },
    build: PEACE,
    omens: { list: ['holman', 'avathara', 'fever', 'elephant'] },
    goals: [{ k: 'army', n: 28 }, { k: 'stock', g: 'rice', n: 450 }, { k: 'build', type: 'tower', n: 3 },
      { s: 2, k: 'destroy', type: 'rebelcamp', n: 2 },
      { s: 3, k: 'pop', n: 82 }, { s: 3, k: 'mood', n: 48, hold: true }, { s: 3, k: 'waves' }, { s: 3, k: 'time', sec: 540 }],
    waves: [{ at: 420, side: 'camp', u: { rebel: 7 } }, { s: 2, at: 120, side: 'camp', u: { rebel: 9 } }, { s: 3, at: 120, side: 'w', u: { rebel: 11 } }, { s: 3, at: 330, side: 's', u: { rebel: 14 } }],
    events: [
      { at: 3, who: 'molligoda', t: ['Two camps hold the hills against us, Majesty. Give me twenty-eight fighters and towers to guard the city while we are gone.', 'දේවයන් වහන්ස, කඳුකරයේ කඳවුරු දෙකක් අපට එරෙහිව ඇත. හේවායින් විසිඅටක් සහ අප නැති විට නගරය රැකීමට අට්ටාල දෙන්න.'] },
      { on: 'stage', n: 3, who: 'molligoda', t: ['The rising is broken. Ehelepola has slipped away to Colombo and the British. What of the men we took?', 'කැරැල්ල බිඳ දැම්මා. ඇහැලේපොළ කොළඹට, ඉංග්‍රීසීන් වෙත පලාගියා. අප අල්ලාගත් මිනිසුන්ට කුමක් කරමුද?'],
        choices: [
          { t: ['Send them home', 'ගෙදර යවන්න'], fx: { mood: [8, 260, ['Mercy after the rising', 'කැරැල්ලෙන් පසු කරුණාව']] }, then: ['A merciful answer. The history of 1814 is a harsher one.', 'කාරුණික පිළිතුරක්. 1814 ඉතිහාසය නම් මෙයට වඩා කටුකය.'] },
          { t: ['Make an example of them', 'ආදර්ශයක් කරන්න'], fx: { res: { silver: 120 }, mood: [-12, 260, ['Terror in the villages', 'ගම්වල භීතිය']] }, then: ['The villages are silent, and not from loyalty.', 'ගම් නිහඬයි; ඒ පක්ෂපාතිත්වය නිසා නොවේ.'] },
        ] },
    ],
    epilogue: [['Ehelepola was now with the British. What the king did next to his family is remembered to this day.', 'ඇහැලේපොළ දැන් ඉංග්‍රීසීන් සමගය. රජු ඊළඟට ඔහුගේ පවුලට කළ දේ අදත් සිහිපත් වේ.']],
  },
  {
    id: 'sitawaka', kind: 'history', date: ['1814 (day not recorded in our sources)', '1814 (දිනය අපගේ මූලාශ්‍රවල නැත)'], year: 1814, month: 10, map: { seed: 97, passes: 'wsn' }, fallen: 18,
    title: ['Across the Border at Sitawaka', 'සීතාවක මායිම තරණය'],
    brief: ['Seeking Ehelepola, the king’s men cross the border and fall upon the British post at Sitawaka. Brownrigg will not forget it.',
      'ඇහැලේපොළ සොයා රජුගේ හමුදා මායිම තරණය කර සීතාවක ඉංග්‍රීසි මුරපොළට පහර දෙයි. බ්‍රවුන්රිග් මෙය අමතක නොකරයි.'],
    start: {
      pop: 70, res: { rice: 460, wood: 260, stone: 180, silver: 460, iron: 40, salt: 40, cloth: 20, spear: 8, bow: 8, gun: 6 }, chiefs: { molligoda: 66, keppetipola: 74 },
      blds: [...HOST, ['fort', -19, 5]], guard: { sepoy: 9, redcoat: 5, officer: 1 },
      units: [['leader', 1, 3, 4, 'keppetipola'], ['angam', 4, -4, 10], ['archer', 4, 2, 9]],
    },
    build: PEACE,
    omens: { list: ['holman', 'avathara', 'storm', 'elephant'] },
    goals: [{ k: 'army', type: 'gunner', n: 8 }, { k: 'army', n: 30 },
      { s: 2, k: 'destroy', type: 'fort' }, { s: 2, k: 'porters', n: 4 },
      { s: 3, k: 'waves' }, { s: 3, k: 'pop', n: 80 }, { s: 3, k: 'time', sec: 540 }],
    waves: [{ s: 2, at: 40, side: 'w', u: { porter: 4, sepoy: 4 } }, { s: 3, at: 50, side: 'w', u: { redcoat: 10, sepoy: 9, officer: 1 } }, { s: 3, at: 220, side: 's', u: { sepoy: 12, malay: 8, cannon: 1 } }, { s: 3, at: 390, side: 'n', u: { redcoat: 11, sepoy: 10, officer: 1 } }],
    events: [
      { at: 3, who: 'keppetipola', t: ['For this we need muskets. Build a gun workshop, or buy them while Colombo still sells.', 'මේකට තුවක්කු ඕනෑ. තුවක්කු මඩුවක් සාදන්න, නැත්නම් කොළඹ තවම විකුණන විට මිලදී ගන්න.'] },
      { on: 'stage', n: 2, who: 'scout', t: ['Porters are carrying rice and powder to Sitawaka. Take them, and then the post.', 'බර උසුලන්නෝ සීතාවකට සහල් සහ වෙඩිබෙහෙත් ගෙනයති. ඔවුන් අල්ලාගන්න; ඉන්පසු මුරපොළ.'] },
      { on: 'stage', n: 3, who: 'narrator', fx: { close: ['colombo'] }, t: ['The road to Colombo is closed to you, and columns are coming up it.', 'කොළඹ මාවත ඔබට වැසී ඇත; එම මාවතේ සේනා ඉහළට එති.'] },
    ],
    epilogue: [['The raid was one of the causes the Governor named. War was coming.', 'ආණ්ඩුකාරයා යුද්ධයට දැක්වූ හේතුවලින් එකක් වූයේ මේ ප්‍රහාරයයි. යුද්ධය ළඟා වෙමින් තිබිණි.']],
  },
  {
    id: 'columns', kind: 'history', date: ['10 January 1815', '1815 ජනවාරි 10'], year: 1815, month: 0, map: { seed: 101, passes: 'wsne' }, fallen: 24,
    title: ['War Is Declared', 'යුද්ධය ප්‍රකාශ කෙරේ'],
    brief: ['On 10 January 1815 Governor Brownrigg declares war. Columns start up into the hills from every side. Close the passes.',
      '1815 ජනවාරි 10 වනදා ආණ්ඩුකාර බ්‍රවුන්රිග් යුද්ධය ප්‍රකාශ කරයි. හැම පැත්තෙන්ම සේනා කඳුකරයට නගී. කඩවත් වසන්න.'],
    start: {
      pop: 74, res: { rice: 560, wood: 320, stone: 320, silver: 560, iron: 55, salt: 45, cloth: 25, spear: 10, bow: 10, gun: 6 }, chiefs: { molligoda: 60, keppetipola: 80 },
      blds: [...HOST, ['smithy', -8, -3]],
      units: [['leader', 1, 3, 4, 'keppetipola'], ['angam', 6, -4, 10], ['archer', 6, 2, 9], ['spear', 6, -1, 9]],
    },
    build: [...PEACE, 'rockfall'],
    omens: { list: ['holman', 'avathara', 'fever'] },
    goals: [{ k: 'build', type: 'rockfall', n: 4 }, { k: 'build', type: 'thorn', n: 10 }, { k: 'build', type: 'tower', n: 4 },
      { s: 2, k: 'kills', n: 45 }, { s: 2, k: 'waves' },
      { s: 3, k: 'waves' }, { s: 3, k: 'mood', n: 40, hold: true }, { s: 3, k: 'time', sec: 480 }],
    waves: [
      { s: 2, at: 30, side: 'w', u: { redcoat: 6, sepoy: 8, porter: 2 } }, { s: 2, at: 150, side: 'n', u: { sepoy: 9, malay: 6 } }, { s: 2, at: 270, side: 's', u: { redcoat: 8, sepoy: 8, cannon: 1 } },
      { s: 3, at: 40, side: 'e', u: { sepoy: 10, malay: 8, officer: 1 } }, { s: 3, at: 150, side: 'w', u: { redcoat: 12, sepoy: 8, cannon: 2, officer: 1 } },
      { s: 3, at: 280, side: 's', u: { sepoy: 11, malay: 9, officer: 1 } }, { s: 3, at: 400, side: 'n', u: { redcoat: 12, sepoy: 10, cannon: 1, officer: 1 } },
    ],
    events: [
      { at: 3, who: 'keppetipola', t: ['Thorn on the roads, boulders over them, towers behind. Do it before their drums reach the passes.', 'මාවත්වල කටු, උඩින් ගල්, පිටුපසින් අට්ටාල. ඔවුන්ගේ බෙර හඬ කඩවත්වලට ළඟාවීමට පෙර මේවා කරන්න.'] },
      { on: 'stage', n: 2, who: 'scout', t: ['They are on the roads!', 'ඔවුන් මාවත්වලට ඇවිත්!'] },
      { on: 'stage', n: 3, who: 'doyly', t: ['To the chiefs: your offices and your faith are safe with us. Why die for one man?', 'ප්‍රධානීන් වෙත: ඔබේ තනතුරු සහ ආගම අප අතේ සුරක්ෂිතයි. එක් මිනිසෙකු වෙනුවෙන් මියයන්නේ ඇයි?'] },
    ],
    epilogue: [['The passes held for a while. But more columns were coming, and the chiefs were reading letters.', 'කඩවත් ටික කලකට රැඳිණි. එහෙත් තවත් සේනා එමින් තිබිණි; ප්‍රධානීහු ලිපි කියවමින් සිටියහ.']],
  },
  {
    id: 'flight', kind: 'history', date: ['18 February 1815', '1815 පෙබරවාරි 18'], year: 1815, month: 1, map: { seed: 103, passes: 'wsn' }, palaceFree: true, fallen: 18,
    title: ['The Last Road', 'අවසන් මාවත'],
    brief: ['The city is lost. With a few who remain loyal, the king makes for the hills of Medamahanuwara. Bring him there, and hold as long as men can.',
      'නගරය අහිමිය. තවමත් පක්ෂපාත කිහිපදෙනෙකු සමග රජු මැදමහනුවර කඳු බලා යයි. ඔහුව එහි ගෙනයන්න; මිනිසුන්ට හැකිතාක් කල් රැඳෙන්න.'],
    start: {
      pop: 40, res: { rice: 300, wood: 220, stone: 160, silver: 300, iron: 25, salt: 30, cloth: 10, spear: 6, bow: 6, gun: 4 }, chiefs: { keppetipola: 70 },
      blds: [...TOWN, ['barracks', -4, 8], ['camp', 13, 14]],
      units: [['leader', 1, 1, 4, 'king'], ['angam', 8, -4, 10], ['archer', 6, 2, 9], ['spear', 8, -1, 9]],
    },
    build: ['house', 'paddy', 'woodcutter', 'quarry', 'barracks', 'tower', 'thorn', 'wall', 'gate'],
    omens: false,
    goals: [{ k: 'reach', who: 'king' }, { s: 2, k: 'waves' }, { s: 2, k: 'time', sec: 420 }, { s: 3, k: 'time', sec: 420 }, { s: 3, k: 'build', type: 'tower', n: 3 }],
    waves: [
      { at: 75, side: 'w', u: { sepoy: 8, redcoat: 4 } },
      { s: 2, at: 90, goal: 'camp', side: 's', u: { sepoy: 9, malay: 5 } }, { s: 2, at: 260, goal: 'camp', side: 'w', u: { redcoat: 9, sepoy: 7, officer: 1 } },
      { s: 3, at: 120, goal: 'camp', side: 'n', u: { sepoy: 11, malay: 8 } }, { s: 3, at: 300, goal: 'camp', side: 's', u: { redcoat: 12, sepoy: 8, officer: 1 } },
    ],
    events: [
      { at: 3, who: 'keppetipola', t: ['Do not stop to fight for the city, Majesty. South and east, to Medamahanuwara. Now.', 'දේවයන් වහන්ස, නගරය වෙනුවෙන් සටන් කිරීමට නොනවතින්න. ගිනිකොන දෙසට, මැදමහනුවරට. දැන්ම.'] },
      { on: 'stage', n: 2, who: 'king', t: ['So this is what remains of a kingdom. Stand with me a while.', 'රාජධානියකින් ඉතිරි වූයේ මෙපමණකි. ටික වේලාවක් මා සමග සිටින්න.'] },
      { on: 'stage', n: 3, who: 'scout', t: ['Those who were ours are guiding them to us.', 'අපේ වූ අයම ඔවුන්ට පාර පෙන්වති.'] },
    ],
    epilogue: [['On 18 February 1815 Sri Vikrama Rajasinha was taken near Medamahanuwara by followers of Ehelepola. On 2 March the Kandyan Convention gave the kingdom to the British Crown.', '1815 පෙබරවාරි 18 වනදා ඇහැලේපොළගේ අනුගාමිකයෝ ශ්‍රී වික්‍රම රාජසිංහ රජු මැදමහනුවර අසලදී අත්අඩංගුවට ගත්හ. මාර්තු 2 වනදා උඩරට ගිවිසුමෙන් රාජධානිය බ්‍රිතාන්‍ය කිරුළට පැවරිණි.']],
  },
  {
    id: 'uva', kind: 'history', date: ['16 October 1817', '1817 ඔක්තෝබර් 16'], year: 1817, month: 9, map: { seed: 107, passes: 'wne' }, seat: WALAUWA, fallen: 16,
    title: ['Uva-Wellassa Rises', 'ඌව වෙල්ලස්ස නැගිටී'],
    brief: ['Two years under the British. On 16 October 1817 Major Wilson is killed by arrows near Bibile, and Uva-Wellassa is in arms. You now hold a village, not a throne.',
      'බ්‍රිතාන්‍ය පාලනයට වසර දෙකකි. 1817 ඔක්තෝබර් 16 වනදා බිබිල අසලදී මේජර් විල්සන් ඊතල පහරින් මියයයි; ඌව වෙල්ලස්ස ආයුධ අතට ගනී. දැන් ඔබ රකින්නේ සිහසුනක් නොව ගමකි.'],
    start: {
      pop: 34, res: { rice: 260, wood: 200, stone: 90, silver: 220, iron: 20, salt: 35, cloth: 8, spear: 8, bow: 10 }, chiefs: {},
      blds: [...TOWN, ['madige', -3, -4], ['barracks', -4, 8]],
      units: [['angam', 4, -4, 10], ['archer', 4, 2, 9]],
    },
    build: [...PEACE, 'rockfall'],
    omens: { list: ['holman', 'fever', 'elephant', 'avathara'] },
    goals: [{ k: 'build', type: 'paddy', n: 7 }, { k: 'army', n: 22 }, { k: 'build', type: 'angam', n: 1 },
      { s: 2, k: 'porters', n: 6 }, { s: 2, k: 'kills', n: 18 },
      { s: 3, k: 'waves' }, { s: 3, k: 'pop', n: 62 }, { s: 3, k: 'mood', n: 50, hold: true }, { s: 3, k: 'time', sec: 480 }],
    waves: [
      { s: 2, at: 30, side: 'w', u: { porter: 4, sepoy: 5 } }, { s: 2, at: 180, side: 'n', u: { porter: 3, malay: 6 } }, { s: 2, at: 330, side: 'e', u: { porter: 2, sepoy: 8 } },
      { s: 3, at: 40, side: 'w', u: { sepoy: 9, malay: 6 } }, { s: 3, at: 180, side: 'e', u: { redcoat: 9, sepoy: 8, officer: 1 } },
      { s: 3, at: 340, side: 'n', u: { redcoat: 10, sepoy: 9, malay: 5, officer: 1 } },
    ],
    events: [
      { at: 3, who: 'narrator', t: ['A claimant called Wilbawe is proclaimed king. Feed your people, and arm them.', 'විල්බාවේ නම් උරුමක්කාරයෙකු රජු ලෙස ප්‍රකාශයට පත්වේ. ජනතාවට කන්න දෙන්න; ඔවුන් සන්නද්ධ කරන්න.'] },
      { on: 'stage', n: 2, who: 'keppetipola', fx: { join: { keppetipola: 80 }, units: [['gunner', 6], ['spear', 4]] }, t: ['I was sent to put you down. I have sent their guns and powder back to them, and I stay with you.', 'මා එව්වේ ඔබව මැඩීමටයි. මම ඔවුන්ගේ තුවක්කු සහ වෙඩිබෙහෙත් ආපසු යවා, ඔබ සමග නවතිනවා.'] },
      { on: 'stage', n: 3, who: 'scout', t: ['Columns from Badulla and Kandy. Meet them in the trees.', 'බදුල්ලෙන් සහ නුවරින් සේනා. ගස් අතරදී ඔවුන් හමුවන්න.'] },
    ],
    epilogue: [['The rising spread through the hills. On 1 January 1818 the Governor declared Keppetipola and sixteen others rebels.', 'කැරැල්ල කඳුකරය පුරා පැතිරිණි. 1818 ජනවාරි 1 වනදා ආණ්ඩුකාරයා කැප්පෙටිපොළ ඇතුළු දහහත් දෙනෙකු කැරලිකරුවන් ලෙස නම් කළේය.']],
  },
  {
    id: 'macdonald', kind: 'history', date: ['February–March 1818', '1818 පෙබරවාරි–මාර්තු'], year: 1818, month: 1, map: { seed: 109, passes: 'wne' }, seat: WALAUWA, fallen: 22,
    title: ['The Siege of Fort MacDonald', 'මැක්ඩොනල්ඩ් බලකොටුව වටලෑම'],
    brief: ['At Paranagama the British have built a fort and named it MacDonald. In February 1818 Keppetipola closes around it. Starve it.',
      'පරණගම ඉංග්‍රීසීහු බලකොටුවක් තනා එයට මැක්ඩොනල්ඩ් යයි නම් තබා ඇත. 1818 පෙබරවාරියේ කැප්පෙටිපොළ එය වටලයි. එයට ආහාර යාම නවත්වන්න.'],
    start: {
      pop: 56, res: { rice: 420, wood: 240, stone: 140, silver: 380, iron: 30, salt: 40, cloth: 12, spear: 10, bow: 10, gun: 6 }, chiefs: { keppetipola: 82 },
      blds: [...HOST, ['fort', 13, -13]], guard: { sepoy: 9, redcoat: 6, officer: 1 },
      units: [['leader', 1, 3, 4, 'keppetipola'], ['angam', 6, -4, 10], ['archer', 6, 2, 9], ['spear', 4, -1, 9]],
    },
    build: [...PEACE, 'rockfall'],
    omens: { list: ['holman', 'avathara', 'fever', 'drought'] },
    goals: [{ k: 'army', n: 30 }, { k: 'stock', g: 'rice', n: 450 },
      { s: 2, k: 'porters', n: 8 }, { s: 2, k: 'time', sec: 360 },
      { s: 3, k: 'waves' }, { s: 3, k: 'time', sec: 420 }],
    waves: [
      { s: 2, at: 30, side: 'n', u: { porter: 4, sepoy: 4 } }, { s: 2, at: 140, side: 'e', u: { porter: 4, malay: 5 } }, { s: 2, at: 260, side: 'n', u: { porter: 4, sepoy: 6 } },
      { s: 3, at: 40, side: 'e', u: { redcoat: 11, sepoy: 9, officer: 1 } }, { s: 3, at: 190, side: 'w', u: { redcoat: 10, malay: 8, cannon: 2, officer: 1 } },
      { s: 3, at: 320, side: 'n', u: { redcoat: 11, sepoy: 11, officer: 1 } },
    ],
    events: [
      { at: 3, who: 'keppetipola', t: ['We have no guns to break a fort. We have the forest, and they have to eat.', 'බලකොටුවක් බිඳින්නට අපට තුවක්කු නැහැ. අපට කැලය තිබෙනවා; ඔවුන්ට කන්න ඕනෑ.'] },
      { on: 'stage', n: 2, who: 'scout', t: ['Supply parties on the paths. Take every sack.', 'මාවත්වල සැපයුම් පිරිස්. හැම මල්ලක්ම අල්ලාගන්න.'] },
      { on: 'stage', n: 3, who: 'scout', t: ['Fresh troops, shipped from India, are marching to relieve them.', 'ඉන්දියාවෙන් නැව්ගත කළ නැවුම් හමුදා ඔවුන් මුදා ගැනීමට එනවා.'] },
    ],
    epilogue: [['The siege lasted until March 1818. Then fresh troops from Madras turned the war.', 'වටලෑම 1818 මාර්තු දක්වා පැවතිණි. ඉන්පසු මදුරාසියෙන් ආ නැවුම් හමුදා යුද්ධයේ දිශාව වෙනස් කළහ.']],
  },
  {
    id: 'scorched', kind: 'history', date: ['1818', '1818'], year: 1818, month: 4, map: { seed: 113, passes: 'wne' }, seat: WALAUWA, fallen: 20,
    title: ['Scorched Earth', 'පිළිස්සූ පොළොව'],
    brief: ['The army now makes war on the land itself: cattle killed, houses and salt destroyed, paddy burnt. Keep your people alive.',
      'හමුදාව දැන් යුද්ධ කරන්නේ බිමටම එරෙහිවයි: ගවයන් මරති, නිවාස සහ ලුණු විනාශ කරති, කුඹුරු ගිනිතබති. ජනතාව පණ පිටින් රැකගන්න.'],
    start: {
      pop: 54, res: { rice: 380, wood: 260, stone: 150, silver: 320, iron: 25, salt: 45, cloth: 10, spear: 8, bow: 8, gun: 4 }, chiefs: { keppetipola: 76 },
      blds: [...HOST, ['paddy', 7, 8], ['paddy', 10, 5]],
      units: [['leader', 1, 3, 4, 'keppetipola'], ['angam', 6, -4, 10], ['archer', 6, 2, 9]],
    },
    build: [...PEACE, 'rockfall'],
    omens: { list: ['holman', 'fever', 'drought', 'elephant', 'avathara'] },
    goals: [{ k: 'build', type: 'granary', n: 2 }, { k: 'stock', g: 'rice', n: 420 }, { k: 'build', type: 'tower', n: 3 },
      { s: 2, k: 'build', type: 'paddy', n: 12 }, { s: 2, k: 'waves' }, { s: 2, k: 'time', sec: 420 },
      { s: 3, k: 'pop', n: 64 }, { s: 3, k: 'mood', n: 42, hold: true }, { s: 3, k: 'time', sec: 480 }],
    waves: [
      { s: 2, at: 90, side: 'w', u: { sepoy: 8, malay: 5 } }, { s: 2, at: 230, side: 'n', u: { redcoat: 7, sepoy: 7 } }, { s: 2, at: 370, side: 'e', u: { sepoy: 10, malay: 6, officer: 1 } },
    ],
    events: [
      { s: 90, at: 3, who: 'keppetipola', t: ['Fugitives from burnt villages are at our edge. There is little enough rice. Take them in?', 'ගිනිබත් වූ ගම්වලින් පලා ආ අය අපේ මායිමේ සිටිති. සහල් මදියි. ඔවුන් ගන්නවාද?'],
        choices: [
          { t: ['Take them in', 'පිළිගන්න'], fx: { res: { rice: -120 }, pop: 8, mood: [8, 240, ['No one turned away', 'කිසිවෙකු හරවා නොයැවිණි']] }, then: ['More mouths, and more hands.', 'කටවල් වැඩියි; අත්ද වැඩියි.'] },
          { t: ['We cannot', 'අපට බැහැ'], fx: { mood: [-9, 240, ['The door was shut', 'දොර වැසිණි']] }, then: ['They go on into the forest.', 'ඔවුහු කැලයට යති.'] },
        ] },
      { at: 3, who: 'keppetipola', t: ['Store what you can before the fires come.', 'ගිනි එන්නට පෙර හැකි දේ ගබඩා කරන්න.'] },
      { on: 'stage', n: 2, who: 'scout', fx: { burn: 3 }, t: ['Smoke over the fields! They are burning the paddy.', 'කුඹුරු යායට උඩින් දුමක්! ඔවුන් ගොයම් ගිනිතබනවා.'] },
      { s: 2, at: 150, who: 'narrator', fx: { burn: 4, res: { salt: -20 } }, t: ['Again the fires. The salt stores are broken open and spoiled.', 'නැවතත් ගිනි. ලුණු ගබඩා කඩා විනාශ කර ඇත.'] },
      { s: 2, at: 320, who: 'narrator', fx: { burn: 3 }, t: ['Thousands are dying across the hills, more of hunger than of battle.', 'කඳුකරය පුරා දහස් ගණනක් මියයති; සටනට වඩා කුසගින්නෙන්.'] },
      { on: 'stage', n: 3, who: 'monk', t: ['Sow again. That too is resistance.', 'නැවත වපුරන්න. එයද සටනකි.'] },
    ],
    epilogue: [['More than ten thousand died in the uprising and in what was done to put it down.', 'නැගිටීමේදී සහ එය මැඩීමට කළ දේවල්වලදී දසදහසකට වැඩි පිරිසක් මියගියහ.']],
  },
  {
    id: 'march18', kind: 'history', date: ['October–November 1818', '1818 ඔක්තෝබර්–නොවැම්බර්'], year: 1818, month: 9, map: { seed: 127, passes: 'wsne' }, seat: WALAUWA, palaceFree: true, fallen: 30,
    title: ['Keppetipola’s Last Stand', 'කැප්පෙටිපොළගේ අවසන් සටන'],
    brief: ['The rising is failing, and the hunt is close. Guard the Tooth Relic, keep faith with those still beside you, and hold as long as the hills allow.',
      'අරගලය බිඳ වැටෙමින් පවතී; දඩයම ළඟයි. දන්ත ධාතුව රැකගන්න, තවමත් ඔබ සමග සිටින අයට පක්ෂපාත වන්න, කඳුකරය ඉඩ දෙන තාක් රැඳෙන්න.'],
    start: {
      pop: 50, res: { rice: 420, wood: 280, stone: 240, silver: 380, iron: 40, salt: 30, cloth: 10, spear: 10, bow: 10, gun: 6 }, chiefs: { keppetipola: 84 },
      blds: [...HOST, ['camp', -14, -10]],
      units: [['relic', 1, 1, 4], ['leader', 1, 3, 4, 'keppetipola'], ['angam', 10, -4, 10], ['archer', 8, 2, 9], ['spear', 8, -1, 9], ['gunner', 4, -4, 4]],
    },
    build: [...PEACE, 'rockfall'],
    omens: false,
    goals: [{ k: 'relic' }, { s: 2, k: 'waves' }, { s: 2, k: 'time', sec: 420 }, { s: 3, k: 'time', sec: 480 }],
    waves: [
      { at: 120, side: 'w', u: { redcoat: 6, sepoy: 8, porter: 2 } },
      { s: 2, at: 60, side: 'n', u: { sepoy: 10, malay: 6 } }, { s: 2, at: 220, side: 's', u: { redcoat: 10, sepoy: 8, officer: 1 } },
      { s: 3, at: 60, goal: 'camp', side: 'w', u: { redcoat: 11, sepoy: 9, cannon: 1 } }, { s: 3, at: 210, goal: 'camp', side: 'n', u: { sepoy: 12, malay: 10, officer: 1 } }, { s: 3, at: 360, goal: 'camp', side: 's', u: { redcoat: 16, sepoy: 12, cannon: 2, officer: 2 } },
    ],
    events: [
      { at: 3, who: 'monk', t: ['I have carried the Relic out to those who rose. Take it to the camp.', 'නැගී සිටි අය වෙත මම ධාතුව වැඩමවා ඇත. එය කඳවුරට ගෙනයන්න.'] },
      { on: 'stage', n: 2, who: 'keppetipola', t: ['While the Relic is with us, the people still hope. Hold.', 'ධාතුව අප සතුව තිබෙන තුරු ජනතාවට බලාපොරොත්තුවක් ඇත. රැඳෙන්න.'] },
      { on: 'stage', n: 3, who: 'scout', t: ['They know where we are.', 'අප සිටින තැන ඔවුන් දනී.'] },
    ],
    epilogue: [
      ['The Relic came back into British hands, and with it went the heart of the rising.', 'ධාතුව නැවත බ්‍රිතාන්‍ය අතට පත්විය; ඒ සමගම අරගලයේ හදවතද නැති විය.'],
      ['Keppetipola was captured on 28 October 1818 and beheaded at Bogambara on 25 November 1818. It is remembered that he met the sword reciting the Dhamma.', '1818 ඔක්තෝබර් 28 වනදා කැප්පෙටිපොළ අත්අඩංගුවට පත් වූ අතර 1818 නොවැම්බර් 25 වනදා බෝගම්බරදී හිස ගසා දැමිණි. ඔහු ගාථා සජ්ඣායනා කරමින් කඩුවට මුහුණ දුන් බව සිහිපත් කෙරේ.'],
      ['Sri Vikrama Rajasinha died a prisoner at Vellore on 30 January 1832. You have seen the last Sinhala kingdom to its end.', 'ශ්‍රී වික්‍රම රාජසිංහ රජු 1832 ජනවාරි 30 වනදා වේලූර්හිදී සිරකරුවෙකුව මියගියේය. අවසන් සිංහල රාජධානියේ අවසානය දක්වා ඔබ පැමිණියා.'],
    ],
  },
);

/* 1802: the Paththirippuwa is raised. A chapter of trade and craft, with no enemy at the gates */
MISSIONS.push({
  id: 'octagon', kind: 'history', date: ['1802', '1802'], year: 1802, month: 0, map: { seed: 14, passes: 'wn' },
  title: ['The Octagon by the Temple', 'පත්තිරිප්පුව'],
  brief: ['The king wishes for an eight-sided pavilion at the front of the Temple of the Tooth, from which the Sacred Relic may be shown and the city may see its king. The royal builder Devendra Moolacharya will raise it where the old temple kitchen stood. Cut stone, bring down timber and earn silver by trade — and let nobody go hungry for it.',
    'දළදා මාලිගාවේ ඉදිරිපස අටපට්ටම් මන්දිරයක් තනවන්නට රජතුමා කැමතිය. එතැනින් දළදා වහන්සේ ප්‍රදර්ශනය කළ හැකිය; නගරයටද තම රජු දැකිය හැකිය. රාජකීය වඩු මඩුවේ දේවේන්ද්‍ර මූලාචාරී, පරණ විහාර මුළුතැන්ගෙය තිබූ තැන එය තනනු ඇත. ගල් කපන්න, දැව ගෙන එන්න, වෙළඳාමෙන් රිදී උපයන්න. ඒ නිසා කිසිවෙකු කුසගින්නේ නොසිටිය යුතුය.'],
  start: { pop: 46, res: { rice: 260, wood: 90, stone: 50, silver: 150, salt: 40, cloth: 20, areca: 30, cardamom: 10 }, chiefs: { pilima: 60, molligoda: 68 }, blds: [...CITY, ['devale', -5, -8]] },
  works: ['path'],
  goals: [{ k: 'work', w: 'path' }, { k: 'trips', n: 10 }, { k: 'stock', g: 'silver', n: 350 }, { k: 'stock', g: 'rice', n: 400 }, { k: 'pop', n: 64 }, { k: 'time', sec: 540 }, { k: 'perahera', n: 1, s: 2 }],
  omens: { list: ['storm', 'elephant'], first: 260, gap: [220, 300] },
  events: [
    { at: 2, who: 'king', t: ['Raise me an octagon beside the Temple. From it my people shall see me, and I shall see every road into the city.', 'මාලිගාව අසල අටපට්ටම් මන්දිරයක් තනන්න. එතැනින් මගේ ජනතාවට මා පෙනිය යුතුයි; නගරයට එන හැම මාවතක්ම මටත් පෙනිය යුතුයි.'] },
    { at: 24, who: 'mula', t: ['I am Devendra. The work needs stone, timber and silver. Set more men to the quarry and the axe, and when you are ready, order the work from the panel.', 'මම දේවේන්ද්‍ර. මේ වැඩේට ගල්, දැව සහ රිදී ඕනෑ. ගල්වළටත් දැව කැපීමටත් තව මිනිසුන් යොදවන්න; සූදානම් වූ විට පුවරුවෙන් වැඩ අණ කරන්න.'] },
    { at: 100, who: 'trader', t: ['If silver is short, Majesty, send the tavalama. The coast pays well for areca and cardamom.', 'රිදී මදි නම් තවලම් යවන්න, දේවයන් වහන්ස. පුවක් සහ කරදමුංගු වලට මුහුදු බඩ හොඳ මිලක් ගෙවනවා.'] },
    { at: 200, who: 'molligoda', t: ['The work is heavy. Shall I call out more men on rajakariya, or will you pay craftsmen in silver?', 'වැඩේ බරයි. රාජකාරියට තව මිනිසුන් කැඳවන්නද, නැත්නම් කාර්මිකයන්ට රිදී ගෙවන්නද?'],
      choices: [
        { t: ['Call out more rajakariya', 'රාජකාරියට කැඳවන්න'], fx: { res: { stone: 40, wood: 40 }, mood: [-8, 220, ['Forced work for the octagon', 'පත්තිරිප්පුවට රාජකාරිය']] }, then: ['Stone and timber come quickly. The villages grumble.', 'ගල් සහ දැව ඉක්මනින් ලැබේ. ගම්වල මැසිවිලි නැගේ.'] },
        { t: ['Pay the craftsmen', 'කාර්මිකයන්ට ගෙවන්න'], fx: { res: { silver: -60 }, mood: [6, 220, ['The craftsmen are well paid', 'කාර්මිකයන්ට හොඳ වැටුප්']] }, then: ['The craftsmen sing at their work.', 'කාර්මිකයෝ කවි කියමින් වැඩ කරති.'] },
      ] },
    { on: 'work', k: 'path', who: 'mula', t: ['It is done. From this octagon Your Majesty will be seen by all the city, and will watch the Perahera pass below.', 'නිමයි. මේ පත්තිරිප්පුවෙන් මුළු නගරයටම දේවයන් වහන්සේ පෙනේවි; යටින් වඩින පෙරහරත් මෙතැනින් බලන්න පුළුවන්.'] },
    { on: 'stage', n: 2, who: 'monk', t: ['Let the first Perahera pass beneath it, and let the city rejoice.', 'පළමු පෙරහර මේ මන්දිරය යටින් වඩම්මවා, නගරයට සතුටු වන්නට ඉඩ දෙන්න.'] },
  ],
  epilogue: [['The Paththirippuwa stands above the moat. From it the king looks down on the procession, and the people look up to him. But in the villages of the frontier they speak of nothing except the English.', 'පත්තිරිප්පුව දිය අගලට ඉහළින් නැගී සිටී. එතැනින් රජු පෙරහර දෙස බලයි; ජනතාව රජු දෙස බලයි. එහෙත් කඩවත් ගම්වල කතා වන්නේ ඉංග්‍රීසීන් ගැන පමණි.']],
});

/* the campaign in the order of time; Free Rule comes last */
const ORDER = ['tutorial', 'newking', 'drought', 'salt', 'holman', 'embassy', 'fever', 'octagon', 'angam', 'empty', 'hanwella', 'johnston', 'katuwana', 'monsoon', 'lake', 'tavalama', 'plot', 'perahera', 'saba', 'salt14', 'sitawaka', 'columns', 'lastdays', 'flight', 'uva', 'macdonald', 'scorched', 'march18', 'free'];
MISSIONS.push({
  id: 'tutorial', kind: 'story', lesson: true, omens: false, date: ['July 1798', '1798 ජූලි'], year: 1798, month: 6, map: { seed: 3, passes: 'wns' },
  title: ['The Scribe’s Lessons', 'ලේකම් රාළගේ පාඩම්'],
  brief: ['A new king must first learn how a village is made. Your old scribe will walk you through it: where to build, what each building needs, and how your people are fed. Follow the golden arrows. Nothing here can harm you.',
    'අලුත් රජෙක් මුලින්ම ඉගෙනගන්න ඕනේ ගමක් හැදෙන හැටියි. පරණ ලේකම් රාළ ඔබට අතින් අල්ලා කියාදේවි: හදන්නේ කොහෙද, එක් එක් ගොඩනැගිල්ලට ඕනේ මොනවද, ජනතාවට කන්න දෙන්නේ කොහොමද කියලා. රන්වන් ඊතල අනුගමනය කරන්න. මෙහිදී කිසිම අනතුරක් නැහැ.'],
  start: { pop: 12, res: { rice: 260, wood: 180, stone: 40, silver: 100, salt: 40 }, chiefs: { pilima: 70 }, blds: [] },
  goals: [{ k: 'build', type: 'house', n: 2 }, { k: 'build', type: 'paddy', n: 2 }, { k: 'build', type: 'woodcutter', n: 1 }, { k: 'build', type: 'quarry', n: 1 }, { k: 'build', type: 'granary', n: 1 }, { k: 'build', type: 'vihara', n: 1 }, { k: 'lesson', n: 9 }],
  events: [],
  epilogue: [['You know now how a village is made. The court is waiting, Majesty.', 'දැන් ඔබ ගමක් හදන හැටි දන්නවා. රජවාසල බලා සිටිනවා, දේවයන් වහන්ස.']],
});
MISSIONS.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

const ACTS = [
  { to: 1802, n: ['I · The young king (1798–1802)', 'I · තරුණ රජු (1798–1802)'] },
  { to: 1805, n: ['II · War with the English (1803–1805)', 'II · ඉංග්‍රීසීන් සමග යුද්ධය (1803–1805)'] },
  { to: 1812, n: ['III · The court divides (1806–1812)', 'III · රජවාසල බෙදෙයි (1806–1812)'] },
  { to: 1815, n: ['IV · The fall (1814–1815)', 'IV · බිඳවැටීම (1814–1815)'] },
  { to: 9999, n: ['V · The rising (1817–1818)', 'V · නිදහස් අරගලය (1817–1818)'] },
];

/* what happened, and when. Dates are as the sources give them; where they give less than a day, or disagree, this says so. */
const CHRONICLE = [
  [['17 July 1798', '1798 ජූලි 17'], ['Sri Vikrama Rajasinha is made king at about eighteen.', 'දහඅට හැවිරිදි වියේදී පමණ ශ්‍රී වික්‍රම රාජසිංහ රජු වේ.'], 'newking'],
  [['12 March 1800', '1800 මාර්තු 12'], ['Macdowall sets out with an embassy to Senkadagala. No treaty is signed.', 'මැක්ඩවල් දූත පිරිසක් සමග සෙංකඩගල බලා පිටත් වේ. ගිවිසුමක් අත්සන් නොවේ.'], 'embassy'],
  [['1802', '1802'], ['The Paththirippuwa is built by Devendra Moolacharya.', 'දේවේන්ද්‍ර මූලාචාරී පත්තිරිප්පුව තනයි.'], 'octagon'],
  [['31 January 1803', '1803 ජනවාරි 31'], ['British columns march on the kingdom.', 'බ්‍රිතාන්‍ය සේනා රාජධානිය බලා ගමන් අරඹයි.'], 'empty'],
  [['February 1803', '1803 පෙබරවාරි'], ['They enter a deserted Senkadagala.', 'ඔවුහු පාළු සෙංකඩගලට ඇතුළු වෙති.'], 'empty'],
  [['24 June 1803', '1803 ජූනි 24'], ['The British garrison under Major Davie surrenders and is destroyed.', 'මේජර් ඩේවිගේ බ්‍රිතාන්‍ය හමුදාව යටත් වී විනාශ වේ.'], 'empty'],
  [['3 September 1803', '1803 සැප්තැම්බර් 3'], ['The Kandyans attack the fort at Hanwella and are beaten back.', 'උඩරට හමුදා හංවැල්ල බලකොටුවට පහර දී පසුබසිති.'], 'hanwella'],
  [['20 September 1804', '1804 සැප්තැම්බර් 20'], ['Captain Johnston marches out of Batticaloa toward Senkadagala.', 'කපිතාන් ජොන්ස්ටන් මඩකලපුවෙන් සෙංකඩගල බලා පිටත් වේ.'], 'johnston'],
  [['1805', '1805'], ['The Kandyans take Katuwana. Open war dies away.', 'උඩරට හමුදා කටුවාන අල්ලාගනී. විවෘත යුද්ධය නිවී යයි.'], 'katuwana'],
  [['1807 – 1812', '1807 – 1812'], ['Kandy Lake is made. Sources differ on the years of the work.', 'නුවර වැව තැනේ. වැඩ කළ වසර ගැන මූලාශ්‍ර එකිනෙකට වෙනස්ය.'], 'lake'],
  [['1810', '1810'], ['Pilimatalawe is removed from office.', 'පිළිමතලව්වේ තනතුරෙන් ඉවත් කෙරේ.'], 'plot'],
  [['1811', '1811'], ['Pilimatalawe is executed for treason.', 'රාජද්‍රෝහී චෝදනාවට පිළිමතලව්වේ මරණයට පත් කෙරේ.'], 'plot'],
  [['1814', '1814'], ['Ehelepola’s followers rise; he goes over to the British. The king has his family put to death.', 'ඇහැලේපොළගේ පිරිස නැගිටී; ඔහු ඉංග්‍රීසීන් වෙත යයි. රජු ඔහුගේ පවුල මරණයට පත් කරයි.'], 'saba'],
  [['1814', '1814'], ['Traders from British territory are mutilated. Kandyan troops attack Sitawaka.', 'බ්‍රිතාන්‍ය බිමෙන් ආ වෙළෙන්දන් අංගවිකල කෙරේ. උඩරට හමුදා සීතාවකට පහර දේ.'], 'sitawaka'],
  [['10 January 1815', '1815 ජනවාරි 10'], ['Governor Brownrigg declares war.', 'ආණ්ඩුකාර බ්‍රවුන්රිග් යුද්ධය ප්‍රකාශ කරයි.'], 'columns'],
  [['February 1815', '1815 පෙබරවාරි'], ['The British enter Senkadagala. Sources give the 10th or the 14th.', 'ඉංග්‍රීසීහු සෙංකඩගලට ඇතුළු වෙති. මූලාශ්‍රවල 10 හෝ 14 වනදා ලෙස දැක්වේ.'], 'lastdays'],
  [['18 February 1815', '1815 පෙබරවාරි 18'], ['The king is taken near Medamahanuwara.', 'රජු මැදමහනුවර අසලදී අත්අඩංගුවට පත්වේ.'], 'flight'],
  [['2 March 1815', '1815 මාර්තු 2'], ['The Kandyan Convention: the kingdom passes to the British Crown.', 'උඩරට ගිවිසුම: රාජධානිය බ්‍රිතාන්‍ය කිරුළට පැවරේ.'], 'flight'],
  [['16 October 1817', '1817 ඔක්තෝබර් 16'], ['Major Wilson is killed; Uva-Wellassa rises. Keppetipola soon joins.', 'මේජර් විල්සන් මියයයි; ඌව වෙල්ලස්ස නැගිටී. නොබෝ කලකින් කැප්පෙටිපොළ එක්වේ.'], 'uva'],
  [['February – March 1818', '1818 පෙබරවාරි – මාර්තු'], ['Fort MacDonald is besieged.', 'මැක්ඩොනල්ඩ් බලකොටුව වටලනු ලැබේ.'], 'macdonald'],
  [['1818', '1818'], ['The hills are laid waste to end the rising.', 'අරගලය අවසන් කිරීමට කඳුකරය විනාශ කෙරේ.'], 'scorched'],
  [['28 October 1818', '1818 ඔක්තෝබර් 28'], ['Keppetipola is captured.', 'කැප්පෙටිපොළ අත්අඩංගුවට පත්වේ.'], 'march18'],
  [['25 November 1818', '1818 නොවැම්බර් 25'], ['Keppetipola is beheaded.', 'කැප්පෙටිපොළගේ හිස ගසා දැමේ.'], 'march18'],
  [['30 January 1832', '1832 ජනවාරි 30'], ['The last king dies a prisoner at Vellore.', 'අවසන් රජු වේලූර්හිදී සිරකරුවෙකුව මියයයි.'], 'march18'],
];

/* wherever a paddy field may be laid out, so may the other food plots */
for (const m of MISSIONS) if (m.build && m.build.includes('paddy')) for (const k of ['chena', 'vegplot', 'kos', 'canal', 'tank', 'fishery', 'polwatta', 'mill', 'sekkuwa', 'hunter', 'cottonfield', 'loom']) if (!m.build.includes(k)) m.build = m.build.concat(k);
for (const m of MISSIONS) if (m.build && m.build.includes('barracks') && !m.build.includes('armory')) m.build = m.build.concat('armory');
/* wherever an army may be mustered, its weapons may be made at home */
for (const m of MISSIONS) if (m.build && m.build.includes('barracks')) for (const k of ['furnace', 'smithy', 'fletcher', 'swordsmith', 'gunsmith']) if (!m.build.includes(k)) m.build = m.build.concat(k);

/* The craft is learnt a little at a time: each chapter adds to what may be built, and a chapter may use only
   what has been taught by then, besides whatever its own aims call for. Free rule has everything. */
const UNLOCKS = {
  tutorial: ['house', 'paddy', 'woodcutter', 'quarry', 'granary', 'vihara'],
  newking: ['vegplot', 'kos', 'hunter'],
  drought: ['canal', 'tank', 'chena', 'fishery', 'devale'],
  salt: ['garden', 'madige', 'ambalama', 'tower', 'thorn', 'barracks', 'furnace', 'smithy'],
  holman: ['polwatta', 'sekkuwa'],
  embassy: ['cottonfield', 'loom', 'mill'],
  fever: ['fletcher', 'armory'],
  angam: ['angam'],
  empty: ['swordsmith', 'wall', 'gate'],
  hanwella: ['gunsmith'],
  johnston: ['rockfall'],
};
{
  const known = [];
  for (const m of MISSIONS) {
    if (m.endless) continue;
    const all = m.build || Object.keys(BUILDINGS).filter((k) => BUILDINGS[k].cost);
    const fresh = (UNLOCKS[m.id] || []);
    known.push(...fresh);
    const aims = m.goals.filter((g) => g.k === 'build').map((g) => g.type);
    m.build = [...new Set([...all.filter((k) => known.includes(k)), ...aims])];
    m.fresh = m.lesson ? [] : fresh.filter((k) => m.build.includes(k));
  }
}
