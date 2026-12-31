'use strict';
/* Goods, buildings, fighters, places and people. Text pairs are [English, Sinhala]. */
const GOODS = {
  rice: { n: ['Rice', 'සහල්'], c: '#f2e3a0', price: 1 },
  kurakkan: { n: ['Kurakkan', 'කුරක්කන්'], c: '#b0563a', price: 0.9 },
  jak: { n: ['Jak', 'කොස්'], c: '#c6c93a', price: 0.8 },
  veg: { n: ['Vegetables', 'එළවළු'], c: '#4cbf63', price: 0.9 },
  flour: { n: ['Kurakkan flour', 'කුරක්කන් පිටි'], c: '#d8b394', price: 1.6 },
  coconut: { n: ['Coconuts', 'පොල්'], c: '#9a6436', price: 1 },
  oil: { n: ['Coconut oil', 'පොල්තෙල්'], c: '#f2c636', price: 4.5 },
  fish: { n: ['Fish', 'මාළු'], c: '#8fc0dc', price: 1.4 },
  meat: { n: ['Meat', 'මස්'], c: '#c4604a', price: 1.8 },
  cotton: { n: ['Cotton', 'කපු'], c: '#f3efe0', price: 2 },
  wood: { n: ['Timber', 'දැව'], c: '#b3773c', price: 0.8 },
  stone: { n: ['Stone', 'ගල්'], c: '#b0aa9e', price: 1 },
  iron: { n: ['Iron', 'යකඩ'], c: '#93a2b5', price: 5 },
  salt: { n: ['Salt', 'ලුණු'], c: '#f6f6f2', price: 3 },
  cloth: { n: ['Cloth', 'රෙදි'], c: '#74a9e0', price: 6 },
  areca: { n: ['Areca nut', 'පුවක්'], c: '#ea8f35', price: 2.5 },
  pepper: { n: ['Pepper', 'ගම්මිරිස්'], c: '#84963f', price: 4 },
  cardamom: { n: ['Cardamom', 'එනසාල්'], c: '#a8d65c', price: 8 },
  silver: { n: ['Silver', 'රිදී'], c: '#dfe4ec', price: 1 },
  spear: { n: ['Spears', 'හෙලි'], c: '#d8bd92', price: 6 },
  bow: { n: ['Bows', 'දුනු'], c: '#d28f4a', price: 7 },
  sword: { n: ['Swords', 'කඩු'], c: '#b9c2cc', price: 9 },
  gun: { n: ['Muskets', 'තුවක්කු'], c: '#7b8290', price: 18 },
};

const BUILDINGS = {
  palace: { n: ['Temple of the Tooth', 'ශ්‍රී දළදා මාලිගාව'], size: 3, hp: 2600, d: ['The heart of the kingdom. If it falls, all is lost.', 'රාජධානියේ හදවත. මෙය බිඳ වැටුණොත් සියල්ල අවසන්.'] },
  /* the yard where the goods of the kingdom are heaped: soldiers walk across it, so no one can pull it down */
  store: { n: ['Royal treasury', 'රාජ්‍ය භාණ්ඩාගාරය'], size: 2, hp: 900, yard: true, d: ['All that the kingdom has is heaped here.', 'රාජධානිය සතු සියල්ල මෙහි ගොඩගසා ඇත.'] },
  house: { n: ['House', 'නිවස'], size: 1, hp: 70, cost: { wood: 8 }, cat: 'town', d: ['Room for 6 more people.', 'තවත් 6 දෙනෙකුට වාසස්ථාන.'] },
  paddy: { n: ['Paddy field', 'කුඹුර'], size: 2, hp: 50, cost: { wood: 6 }, jobs: 2, cat: 'town', d: ['Grows rice. 40% more with water from a river, canal or tank; poor in a dry Yala without it.', 'සහල් නිපදවයි. ගඟ, ඇළ හෝ වැවකින් වතුර ලැබුණොත් 40%ක් වැඩියි; වතුර නැති යල කන්නයේ අස්වැන්න අඩුයි.'] },
  cottonfield: { n: ['Cotton chena', 'කපු හේන'], size: 2, hp: 50, cost: { wood: 4 }, jobs: 2, cat: 'work', d: ['Grows cotton for the weaving shed.', 'රෙදි වියන මඩුවට කපු වවයි.'] },
  loom: { n: ['Weaving shed', 'රෙදි වියන මඩුව'], size: 1, hp: 80, cost: { wood: 16 }, jobs: 2, cat: 'work', d: ['Spins cotton and weaves it into cloth. Cloth gladdens the people.', 'කපු කැට කැටයා රෙදි වියයි. රෙදි ලැබීමෙන් ජනතාව සතුටු වේ.'] },
  hunter: { n: ['Hunters’ hut', 'දඩයම් මඩුව'], size: 1, hp: 60, cost: { wood: 8 }, jobs: 2, cat: 'town', need: ['forest', 3], d: ['Two hunters take deer, sambar and boar in the jungle and bring home the meat. Build beside forest.', 'දඩයක්කාරයන් දෙදෙනෙකු කැලෑවෙන් මුවන්, ගෝනුන් සහ වල් ඌරන් දඩයම් කර මස් ගෙනෙයි. කැලයක් අසල සාදන්න.'] },
  /* open: walked over, never fought over. line: laid square after square by dragging */
  canal: { n: ['Canal', 'ඇළ'], size: 1, hp: 30, cost: { wood: 1 }, cat: 'water', open: true, line: true, d: ['Drag to lead water from the river or a tank. It runs 8 squares from the river, 12 from a tank.', 'ගඟෙන් හෝ වැවෙන් වතුර ගෙන යාමට ඇදගෙන යන්න. ගඟේ සිට කොටු 8ක්, වැවක සිට කොටු 12ක් වතුර යයි.'] },
  tank: { n: ['Tank (wewa)', 'වැව'], size: 3, hp: 600, cost: { wood: 30, stone: 30, silver: 40 }, cat: 'water', d: ['Holds the Maha rains for the dry Yala and carries water on along new canals. Its own springs give drinking water to the houses near it all year.', 'මහ කන්නයේ වැසි ජලය යල කන්නයට රැක, නව ඇළවල් ඔස්සේ වතුර තවත් දුරට යවයි. වැවේ උල්පත් වලින් අවට ගෙවල්වලට අවුරුද්ද පුරා බොන වතුර ලැබේ.'] },
  polwatta: { n: ['Coconut estate', 'පොල් වත්ත'], size: 2, hp: 80, cost: { wood: 10 }, jobs: 2, cat: 'town', d: ['Grows coconuts for the oil press.', 'සෙක්කුවට පොල් වවයි.'] },
  mill: { n: ['Kurakkan mill', 'කුරක්කන් මෝල'], size: 1, hp: 90, cost: { wood: 14, stone: 8 }, jobs: 1, cat: 'work', d: ['Grinds kurakkan into flour: two measures make three.', 'කුරක්කන් කොටා පිටි කරයි: කුරක්කන් 2කින් පිටි 3ක්.'] },
  sekkuwa: { n: ['Oil press (sekkuwa)', 'පොල් සෙක්කුව'], size: 2, hp: 100, cost: { wood: 22, stone: 6 }, jobs: 2, cat: 'work', d: ['A bullock walks round and presses coconut oil for the temple lamps.', 'ගොනා වටේ යද්දී විහාරයේ පහන් සඳහා පොල්තෙල් හිඳේ.'] },
  /* shore: only beside the river or a tank */
  fishery: { n: ['Fishing hut', 'ධීවර වාඩිය'], size: 1, hp: 60, cost: { wood: 12 }, jobs: 2, cat: 'water', shore: true, d: ['Only beside the river or a tank. A dried river gives no fish.', 'ගඟක් හෝ වැවක් අසල පමණයි. ගඟ හිඳුණු විට ගඟෙන් මාළු නැත.'] },
  chena: { n: ['Chena', 'හේන'], size: 2, hp: 50, cost: { wood: 4 }, jobs: 2, cat: 'town', d: ['Grows kurakkan on dry ground. A drought hardly touches it.', 'වියළි බිමේ කුරක්කන් වවයි. නියඟයට වැඩිය හසු නොවේ.'] },
  vegplot: { n: ['Vegetable plot', 'එළවළු කොටුව'], size: 1, hp: 40, cost: { wood: 4 }, jobs: 1, cat: 'town', d: ['Gourds, brinjals and greens. 30% more beside water.', 'වට්ටක්කා, වම්බටු, පලා වර්ග. ජලය අසල 30%ක් වැඩියි.'] },
  kos: { n: ['Jak grove', 'කොස් වත්ත'], size: 2, hp: 80, cost: { wood: 8 }, jobs: 1, cat: 'town', d: ['The jak tree feeds a village in lean months, with few hands.', 'හිඟ කාලයේ ගම රකින කොස් ගස්. සේවකයින් අවශ්‍ය අඩුයි.'] },
  granary: { n: ['Granary', 'වී අටුව'], size: 2, hp: 140, cost: { wood: 24 }, cat: 'town', d: ['Holds 350 more of every kind of food, and carriers from nearby work leave their loads here. Click it to see what is in store.', 'ළඟ පාත වැඩපොළවලින් බඩු ගෙනෙන අය මෙතනටත් බාර දෙනවා. සෑම කෑම වර්ගයකින්ම තවත් 350ක් ගබඩා කරයි. ඇතුළේ ඇති දේ බැලීමට click කරන්න.'] },
  woodcutter: { n: ['Woodcutter', 'දැව මඩුව'], size: 1, hp: 60, cost: { wood: 4 }, jobs: 1, cat: 'work', need: ['forest', 2], d: ['Cuts timber. Build beside forest.', 'දැව කපයි. කැලයක් අසල සාදන්න.'] },
  quarry: { n: ['Stone quarry', 'ගල් වළ'], size: 1, hp: 80, cost: { wood: 10 }, jobs: 2, cat: 'work', need: ['rock', 2], d: ['Breaks stone. Build beside rocks.', 'ගල් කඩයි. ගල් පර්වත අසල සාදන්න.'] },
  furnace: { n: ['Iron furnace', 'යකඩ පෝරණුව'], size: 1, hp: 90, cost: { wood: 12, stone: 6 }, jobs: 2, cat: 'work', need: ['ore', 1], d: ['Smelts iron. Build beside red ore.', 'යකඩ උණු කරයි. රතු යපස් අසල සාදන්න.'] },
  /* each kind of weapon has its own craftsmen and its own roof */
  smithy: { n: ['Spear smithy', 'හෙලි කම්මල'], size: 1, hp: 100, cost: { wood: 15, stone: 10 }, jobs: 1, cat: 'arms', makes: 'spear', d: ['Forges spears from iron and timber.', 'යකඩ සහ දැවයෙන් හෙලි තනයි.'] },
  fletcher: { n: ['Bow workshop', 'දුනු මඩුව'], size: 1, hp: 80, cost: { wood: 14 }, jobs: 1, cat: 'arms', makes: 'bow', d: ['Bows from seasoned timber. No iron needed.', 'දැවයෙන් දුනු තනයි. යකඩ අවශ්‍ය නැත.'] },
  swordsmith: { n: ['Sword forge', 'කඩු කම්මල'], size: 1, hp: 100, cost: { wood: 14, stone: 14 }, jobs: 1, cat: 'arms', makes: 'sword', d: ['Beats out swords. Needs iron and a little timber.', 'කඩු තළා තනයි. යකඩ සහ දැව ස්වල්පයක් අවශ්‍යයි.'] },
  gunsmith: { n: ['Gun workshop', 'තුවක්කු මඩුව'], size: 1, hp: 100, cost: { wood: 16, stone: 16 }, jobs: 1, cat: 'arms', makes: 'gun', d: ['Matchlocks and flintlocks. Slow, costly work.', 'ගිනි අවි තනයි. කල් ගතවන, මිල අධික වැඩකි.'] },
  garden: { n: ['Home garden', 'වත්ත'], size: 2, hp: 60, cost: { wood: 10 }, jobs: 2, cat: 'trade', modes: ['areca', 'pepper', 'cardamom'], d: ['Grows spice and areca for trade.', 'වෙළඳාමට කුළුබඩු සහ පුවක් වවයි.'] },
  madige: { n: ['Caravan station', 'තවලම් මඩම'], size: 2, hp: 160, cost: { wood: 30, stone: 10 }, jobs: 1, cat: 'trade', d: ['One pack-bullock caravan (tavalama) for trade.', 'වෙළඳාමට තවලමක් ලැබේ.'] },
  ambalama: { n: ['Wayside rest', 'අම්බලම'], size: 1, hp: 90, cost: { wood: 12, stone: 4 }, cat: 'trade', d: ['Travellers bless you. Safer, faster caravans.', 'මගීහු ආශිර්වාද කරති. තවලම් ආරක්ෂිතයි, වේගවත්.'] },
  vihara: { n: ['Vihara', 'විහාරය'], size: 2, hp: 320, cost: { wood: 30, stone: 25 }, cat: 'faith', d: ['The people are glad of it.', 'ජනතාව මහත් සතුටට පත්වේ.'] },
  devale: { n: ['Devale shrine', 'දේවාලය'], size: 2, hp: 260, cost: { wood: 25, stone: 20 }, cat: 'faith', d: ['Glad hearts, and the Perahera can be held.', 'ජන සිත් සතුටුයි. පෙරහැර පැවැත්විය හැක.'] },
  barracks: { n: ['Muster hall', 'හේවා මඩුව'], size: 2, hp: 280, cost: { wood: 35, stone: 10 }, cat: 'army', d: ['Villagers take up arms here.', 'ගැමියන් මෙහිදී ආයුධ අතට ගනී.'],
    up: [null, { cost: { wood: 30, stone: 15, silver: 40 }, hp: 380, power: 1.15 }, { cost: { stone: 30, silver: 90 }, hp: 500, power: 1.3 }] },
  angam: { n: ['Angam school', 'අංගම් මඩුව'], size: 2, hp: 160, cost: { wood: 25, stone: 5 }, cat: 'army', d: ['Trains Angampora fighters, unseen in the forest.', 'කැලයේ සැඟවිය හැකි අංගම්පොර සටන්කරුවන් පුහුණු කරයි.'],
    up: [null, { cost: { wood: 20, silver: 50 }, hp: 230, power: 1.25 }, { cost: { stone: 20, silver: 100 }, hp: 320, power: 1.5 }] },
  armory: { n: ['Armory', 'අවි ගබඩාව'], size: 2, hp: 360, cost: { wood: 30, stone: 30 }, cat: 'arms', holds: 60, d: ['Keeps weapons. While there is room the smithy goes on making them.', 'ආයුධ තබා ගනී. ඉඩ ඇති තාක් කම්මල ආයුධ තනයි.'],
    up: [null, { cost: { wood: 20, stone: 30, silver: 40 }, hp: 480, holds: 100 }, { cost: { stone: 40, silver: 90 }, hp: 620, holds: 150 }] },
  wall: { n: ['Stone wall', 'ගල් පවුර'], size: 1, hp: 340, cost: { stone: 4 }, cat: 'defence', block: true, d: ['Stops the enemy until broken.', 'බිඳ දමන තුරු සතුරා නවතී.'] },
  gate: { n: ['Gateway', 'වාහල්කඩ'], size: 1, hp: 400, cost: { stone: 8, wood: 8 }, cat: 'defence', gate: true, d: ['Your people pass; the enemy does not.', 'ඔබේ අයට යා හැක. සතුරාට බැහැ.'] },
  tower: { n: ['Watch tower', 'මුර අට්ටාලය'], size: 1, hp: 280, cost: { stone: 14, wood: 10 }, cat: 'defence', block: true, range: 5.5, dmg: 9, cd: 1.1, d: ['Guards shoot from it.', 'මුරකරුවන් මෙයින් විදිති.'],
    up: [null, { cost: { stone: 14, wood: 8 }, dmg: 13, range: 6.2, hp: 370 }, { cost: { stone: 20, silver: 45 }, dmg: 19, range: 7, hp: 470 }] },
  thorn: { n: ['Thorn barrier', 'කටු වැට'], size: 1, hp: 100, cost: { wood: 3 }, cat: 'defence', d: ['Slows and wounds those who push through.', 'ඇතුළුවන සතුරන් මන්දගාමී කර තුවාල කරයි.'] },
  rockfall: { n: ['Rock trap', 'ගල් පෙරළිය'], size: 1, hp: 60, cost: { stone: 12, wood: 4 }, cat: 'defence', need: ['mountain', 1], d: ['Loose boulders above a path. Falls on the enemy.', 'මාවතට ඉහළින් රඳවූ ගල්. සතුරා මතට පෙරළේ.'] },
  camp: { n: ['Hidden camp', 'රහස් කඳවුර'], size: 2, hp: 1100, d: ['The king’s refuge in the hills.', 'කඳුකරයේ රජුගේ රැකවරණය.'] },
  rebelcamp: { n: ['Conspirators’ camp', 'කුමන්ත්‍රණකරුවන්ගේ කඳවුර'], size: 2, hp: 600, enemy: true, lair: true, d: ['Destroy it to end the plot.', 'කුමන්ත්‍රණය අවසන් කිරීමට විනාශ කරන්න.'] },
  fort: { n: ['British post', 'ඉංග්‍රීසි බලකොටුව'], size: 3, hp: 1100, enemy: true, lair: true, d: ['Break it down.', 'එය බිඳ දමන්න.'] },
  /* the ramparts round an enemy stronghold: a gate to batter, towers that shoot */
  ewall: { n: ['British rampart', 'ඉංග්‍රීසි පවුර'], size: 1, hp: 260, enemy: true, block: true, part: true, d: ['Break through, or go by the gate.', 'බිඳගෙන යන්න, නැත්නම් දොරටුවෙන් යන්න.'] },
  egate: { n: ['Fort gate', 'බලකොටු දොරටුව'], size: 1, hp: 380, enemy: true, gate: true, part: true, d: ['The weakest way in.', 'ඇතුළු වීමට පහසුම මඟ.'] },
  etower: { n: ['Fort tower', 'බලකොටු අට්ටාලය'], size: 1, hp: 300, enemy: true, block: true, part: true, range: 5, dmg: 6, cd: 1.5, d: ['Sepoys shoot from it.', 'සිපොයි භටයෝ මෙයින් වෙඩි තබති.'] },
  stockade: { n: ['Stockade', 'ලී වැට'], size: 1, hp: 120, enemy: true, block: true, part: true, d: ['A fence of sharpened timber.', 'උල් කළ ලී වලින් තැනූ වැටකි.'] },
  stockgate: { n: ['Stockade gate', 'වැටේ දොරටුව'], size: 1, hp: 160, enemy: true, gate: true, part: true, d: ['The way into the camp.', 'කඳවුරට යන මඟ.'] },
  path: { n: ['Paththirippuwa', 'පත්තිරිප්පුව'], size: 2, hp: 700, d: ['The octagon where the king greets the people.', 'රජු ජනතාව අමතන අටපට්ටම් මන්දිරය.'] },
};

/* what the people can eat; a granary keeps a bin for each */
const FOODS = ['rice', 'kurakkan', 'flour', 'fish', 'meat', 'jak', 'veg'];

/* how many squares water will run along a canal */
const REACH = { river: 8, tank: 12 };
/* how far people will walk for water to drink */
const DRINK = { tank: 12, canal: 6, river: 8 };
/* workshops that turn one thing into another: how much each takes and gives in a second */
const CRAFT = { mill: { from: 'kurakkan', use: 0.14, to: 'flour', give: 0.21 }, sekkuwa: { from: 'coconut', use: 0.15, to: 'oil', give: 0.05 }, loom: { from: 'cotton', use: 0.13, to: 'cloth', give: 0.055 } };
/* one hunt: how long two hunters take over it and what they carry home */
const HUNT = { time: 38, meat: 7 };
/* oil for one offering of lamps, and the merit it earns */
const LAMPS = { oil: 10, merit: 10 };

/* how much makes a full heap in the treasury yard */
const HEAP = { rice: 300, kurakkan: 200, flour: 200, fish: 200, meat: 150, cotton: 120, jak: 200, veg: 200, coconut: 150, oil: 60, wood: 300, stone: 200, iron: 80, salt: 80, cloth: 60, areca: 100, pepper: 80, cardamom: 50, silver: 600, spear: 20, bow: 20, sword: 20, gun: 16 };

const CATS = { town: ['Town', 'ගම'], water: ['Water', 'වාරිමාර්ග'], work: ['Craft', 'කර්මාන්ත'], arms: ['Arms', 'ආයුධ'], trade: ['Trade', 'වෙළඳාම'], faith: ['Faith', 'ආගම'], army: ['Army', 'හමුදා'], defence: ['Defence', 'ආරක්ෂාව'] };

/* after 1815 there is no king: in the rising of 1817 the player leads villagers in arms, an army of another sort,
   and his own kinds of fighter go by these */
const RISING_YEAR = 1817;
const RISING = { spear: 'rebspear', archer: 'rebow', swordsman: 'rebsword', gunner: 'rebgun', leader: 'rebchief' };

const UNITS = {
  spear: { n: ['Spearman', 'හෙලි හේවායා'], hp: 75, dmg: 11, range: 1.2, cd: 1.0, speed: 1.9, cost: { spear: 1, silver: 4 }, at: 'barracks', time: 5 },
  archer: { n: ['Archer', 'දුනුවායා'], hp: 45, dmg: 8, range: 5, cd: 1.4, speed: 2.0, cost: { bow: 1, silver: 6 }, at: 'barracks', time: 6, shot: 'arrow' },
  gunner: { n: ['Musketeer', 'තුවක්කුකරු'], hp: 55, dmg: 24, range: 4.6, cd: 3.0, speed: 1.8, cost: { gun: 1, silver: 10 }, at: 'barracks', time: 8, shot: 'ball', powder: true },
  gingal: { n: ['Gingal crew', 'කොඩිතුවක්කුව'], hp: 80, dmg: 40, range: 7, cd: 5.5, speed: 1.2, splash: 1.3, cost: { iron: 8, silver: 25 }, at: 'barracks', time: 12, shot: 'ball', powder: true },
  angam: { n: ['Angam fighter', 'අංගම් සටන්කරු'], hp: 100, dmg: 14, range: 1.2, cd: 0.6, speed: 2.7, cost: { silver: 24 }, at: 'angam', time: 14 },
  swordsman: { n: ['Swordsman', 'කඩු හේවායා'], hp: 88, dmg: 14, range: 1.2, cd: 0.9, speed: 2.1, cost: { sword: 1, silver: 8 }, at: 'barracks', time: 7 },
  elephant: { n: ['War elephant', 'යුද ඇතා'], hp: 430, dmg: 30, range: 1.5, cd: 1.8, speed: 1.6, splash: 1.1, cost: { silver: 150, rice: 60 }, royal: true, at: 'barracks', time: 20 },
  /* mounted men run down bowmen and gunners; a spear is what stops them */
  horse: { n: ['Horseman', 'අශ්වාරෝහකයා'], hp: 130, dmg: 16, range: 1.3, cd: 1.0, speed: 3.3, cost: { spear: 1, rice: 20, silver: 20 }, at: 'barracks', time: 12, mount: true, from: 1800, royal: true },
  guard: { n: ['Royal guard', 'අතපත්තු රාජ ආරක්ෂකයා'], hp: 150, dmg: 13, range: 1.2, cd: 1.0, speed: 1.8, cost: { sword: 1, silver: 22 }, at: 'barracks', time: 12, shield: 0.6, armour: true, from: 1802, royal: true },
  mace: { n: ['Mace fighter', 'මුගුරු හේවායා'], hp: 96, dmg: 18, range: 1.2, cd: 1.3, speed: 2.0, cost: { iron: 4, silver: 8 }, at: 'barracks', time: 8, breaker: true },
  vedda: { n: ['Vedda archer', 'වැදි දුනුවායා'], hp: 42, dmg: 10, range: 5.6, cd: 1.6, speed: 2.6, cost: { bow: 1, silver: 10 }, at: 'barracks', time: 8, shot: 'arrow', stalks: true, from: 1801 },
  /* the king himself, in his palace: never mustered, and lost only once */
  king: { n: ['The king', 'රජතුමා'], hp: 600, dmg: 12, range: 1.3, cd: 1.1, speed: 2.4 },
  leader: { n: ['Commander', 'සේනාපති'], hp: 240, dmg: 16, range: 1.3, cd: 0.9, speed: 2.3 },
  relic: { n: ['Sacred Tooth Relic', 'ශ්‍රී දන්ත ධාතුව'], hp: 320, dmg: 0, range: 0, cd: 9, speed: 1.25 },
  /* the other side */
  sepoy: { n: ['Sepoy', 'සිපොයි සෙබළා'], hp: 55, dmg: 9, range: 4, cd: 3.2, speed: 1.2, shot: 'ball', powder: true, brit: true },
  redcoat: { n: ['Redcoat', 'රතු කබා භටයා'], hp: 72, dmg: 13, range: 4.2, cd: 3.2, speed: 1.1, shot: 'ball', powder: true, brit: true },
  malay: { n: ['Malay soldier', 'මැලේ සෙබළා'], hp: 62, dmg: 10, range: 1.2, cd: 1.0, speed: 1.5, brit: true },
  grenadier: { n: ['Grenadier', 'ග්‍රනේඩියර් භටයා'], hp: 110, dmg: 16, range: 4, cd: 3.4, speed: 1.0, shot: 'ball', powder: true, brit: true, armour: true },
  rifle: { n: ['Light infantryman', 'ලඝු පාබළ භටයා'], hp: 56, dmg: 13, range: 5.6, cd: 3.4, speed: 1.5, shot: 'ball', powder: true, brit: true },
  dragoon: { n: ['Dragoon', 'ඉංග්‍රීසි අශ්වාරෝහකයා'], hp: 100, dmg: 11, range: 1.3, cd: 1.0, speed: 2.8, mount: true, brit: true },
  pioneer: { n: ['Pioneer', 'පයනියර් (පවුරු කඩන්නා)'], hp: 70, dmg: 8, range: 1.2, cd: 1.1, speed: 1.2, brit: true, breaker: true, sapper: true },
  cannon: { n: ['Field gun', 'කාලතුවක්කුව'], hp: 140, dmg: 40, range: 6.5, cd: 7, speed: 0.75, splash: 1.2, shot: 'ball', powder: true, brit: true },
  mortar: { n: ['Mortar crew', 'මෝටාර් කණ්ඩායම'], hp: 95, dmg: 28, range: 6, cd: 6, speed: 0.9, splash: 1.5, shot: 'ball', powder: true, brit: true },
  officer: { n: ['Officer', 'හමුදා නිලධාරියා'], hp: 160, dmg: 16, range: 4, cd: 2.6, speed: 1.2, shot: 'ball', brit: true },
  porter: { n: ['Supply porter', 'සැපයුම් බර උසුලන්නා'], hp: 50, dmg: 0, range: 0, cd: 9, speed: 1.05, brit: true },
  /* ---- the Sinhala rebels: an army of their own, villagers in arms with whatever came to hand ---- */
  rebel: { n: ['Rebel', 'කැරලිකරු'], hp: 55, dmg: 8, range: 1.2, cd: 1.1, speed: 1.6, rebel: true },
  rebspear: { n: ['Rebel spearman', 'කැරලි හෙලිකරු'], hp: 62, dmg: 9, range: 1.25, cd: 1.1, speed: 1.6, rebel: true },
  rebsword: { n: ['Rebel swordsman', 'කැරලි කඩුකරු'], hp: 70, dmg: 11, range: 1.2, cd: 1.0, speed: 1.7, rebel: true },
  rebow: { n: ['Rebel bowman', 'කැරලි දුනුවායා'], hp: 40, dmg: 7, range: 4.6, cd: 1.6, speed: 1.6, shot: 'arrow', rebel: true },
  rebgun: { n: ['Rebel musketeer', 'කැරලි තුවක්කුකරු'], hp: 46, dmg: 18, range: 4.2, cd: 4.2, speed: 1.5, shot: 'ball', powder: true, rebel: true },
  rebtorch: { n: ['Rebel torch-bearer', 'කැරලි පන්දම්කරු'], hp: 45, dmg: 6, range: 1.2, cd: 1.1, speed: 1.9, rebel: true, sapper: true, cost: { silver: 4 }, at: 'barracks', time: 5, rising: true },
  rebchief: { n: ['Rebel chief', 'කැරලි නායකයා'], hp: 165, dmg: 14, range: 1.3, cd: 1.0, speed: 1.6, rebel: true, chief: true },
};

/* the shapes a body of fighters can take */
const FORMS = ['line', 'column', 'square', 'wedge', 'loose'];

/* where the caravans go: sells = what you can buy cheaply there, buys = what they pay well for */
const PLACES = {
  puttalam: { n: ['Puttalam', 'පුත්තලම'], time: 55, risk: 0.12, sells: { salt: 0.6 }, buys: { areca: 1.35, pepper: 1.1, rice: 0.9 } },
  trinco: { n: ['Trincomalee', 'ත්‍රිකුණාමලය'], time: 75, risk: 0.14, sells: { cloth: 0.8, iron: 0.75, salt: 1 }, buys: { cardamom: 1.4, pepper: 1.3, wood: 1.3 } },
  batti: { n: ['Batticaloa', 'මඩකලපුව'], time: 80, risk: 0.18, sells: { salt: 0.75, cloth: 0.9, rice: 0.8 }, buys: { areca: 1.2, iron: 1.1, stone: 1.1 } },
  colombo: { n: ['Colombo', 'කොළඹ'], time: 45, risk: 0.07, british: true, sells: { cloth: 0.7, iron: 0.65, gun: 0.85, salt: 1.05 }, buys: { areca: 1.55, pepper: 1.45, cardamom: 1.65 } },
};

/* the provinces the king may call on for men: how far (1 to 3), how loyal to begin with, and what they send */
const DISAVAS = {
  matale: { n: ['Matale', 'මාතලේ'], far: 1, loyal: 65, k: 'archer' },
  fourkorales: { n: ['Four Korales', 'හතර කෝරළය'], far: 1, loyal: 55, k: 'gunner' },
  sevenkorales: { n: ['Seven Korales', 'හත් කෝරළය'], far: 2, loyal: 55, k: 'spear' },
  sabaragamuwa: { n: ['Sabaragamuwa', 'සබරගමුව'], far: 2, loyal: 55, k: 'spear' },
  uva: { n: ['Uva', 'ඌව'], far: 3, loyal: 62, k: 'archer' },
  wellassa: { n: ['Wellassa', 'වෙල්ලස්ස'], far: 3, loyal: 50, k: 'archer' },
};
/* how the years move them (up to and including `to`): Sabaragamuwa rises in 1814, many fall away in the war of 1815, Uva-Wellassa rises in 1817 */
const DISAVA_YEARS = [
  { from: 1814, to: 1814, add: { sabaragamuwa: -40 } },
  { from: 1815, to: 1815, add: { sabaragamuwa: -28, fourkorales: -20, sevenkorales: -15, uva: -10 } },
  { from: 1817, to: 1818, add: { uva: 25, wellassa: 32, matale: 10, sevenkorales: 8, fourkorales: -15, sabaragamuwa: -20 } },
];
/* what may go with the letter, and what it is worth to them */
const GIFTS = [
  { n: ['Letter only', 'ලිපිය පමණයි'], cost: {}, pts: 0 },
  { n: ['With gifts', 'තෑගි සමග'], cost: { rice: 40, silver: 20 }, pts: 12 },
  { n: ['With honours', 'ගරු නම්බු සමග'], cost: { rice: 80, silver: 80, cloth: 10 }, pts: 26 },
];

/* the chiefs of the court, and what each brings while loyal (60 or more) */
const CHIEFS = {
  pilima: { n: ['Pilimatalawe', 'පිළිමතලව්වේ'], role: ['First Adigar', 'පළමු අධිකාරම්'], b: ['Taxes bring 25% more', 'බදු ආදායම 25%ක් වැඩියි'] },
  ehelepola: { n: ['Ehelepola', 'ඇහැලේපොළ'], role: ['Adigar', 'අධිකාරම්'], b: ['Fighters strike 15% harder', 'සටන්කරුවන්ගේ පහර 15%ක් ප්‍රබලයි'] },
  molligoda: { n: ['Molligoda', 'මොල්ලිගොඩ'], role: ['Dissava', 'දිසාවේ'], b: ['Walls and towers take 30% less harm', 'පවුරු හා අට්ටාල හානිය 30%කින් අඩුයි'] },
  keppetipola: { n: ['Keppetipola', 'කැප්පෙටිපොළ'], role: ['Chief of the hills', 'කඳුකර ප්‍රධානියා'], b: ['Ambushes hit 35% harder', 'සැඟවී ගසන පහර 35%ක් ප්‍රබලයි'] },
};

/* the people who speak; look is used to paint the portrait */
const WHO = {
  narrator: { n: ['Chronicler', 'වංශකථාකරු'], look: 'scroll' },
  king: { n: ['King Sri Vikrama Rajasinha', 'ශ්‍රී වික්‍රම රාජසිංහ රජු'], look: 'king' },
  pilima: { n: ['Pilimatalawe Adigar', 'පිළිමතලව්වේ අධිකාරම්'], look: 'chief', cloth: '#7a2438', beard: '#d8d2c6' },
  ehelepola: { n: ['Ehelepola Nilame', 'ඇහැලේපොළ නිලමේ'], look: 'chief', cloth: '#1f5c4a', beard: '#2a1c10' },
  molligoda: { n: ['Molligoda Dissava', 'මොල්ලිගොඩ දිසාවේ'], look: 'chief', cloth: '#41367a', beard: '#4a3a2c' },
  keppetipola: { n: ['Monaravila Keppetipola', 'මොණරවිල කැප්පෙටිපොළ'], look: 'chief', cloth: '#8a5a14', beard: '#1d1108' },
  mula: { n: ['Devendra Mulachari, master builder', 'දේවේන්ද්‍ර මූලාචාරී'], look: 'villager', cloth: '#7a6a4a', beard: '#b9b2a4' },
  trader: { n: ['Caravan master', 'තවලම් නායකයා'], look: 'trader' },
  master: { n: ['Angam master', 'අංගම් ගුරුන්නාන්සේ'], look: 'villager', cloth: '#3a2a20', beard: '#e4dfd4' },
  scout: { n: ['Scout from the passes', 'කඩවත් ඔත්තුකරු'], look: 'villager', cloth: '#3f5c34' },
  monk: { n: ['Wariyapola Sri Sumangala Thera', 'වාරියපොළ ශ්‍රී සුමංගල හිමි'], look: 'monk' },
  envoy: { n: ['British envoy', 'ඉංග්‍රීසි දූතයා'], look: 'british' },
  doyly: { n: ['John D’Oyly', 'ජෝන් ඩොයිලි'], look: 'british' },
};

const MONTHS = [['Duruthu', 'දුරුතු'], ['Navam', 'නවම්'], ['Medin', 'මැදින්'], ['Bak', 'බක්'], ['Vesak', 'වෙසක්'], ['Poson', 'පොසොන්'], ['Esala', 'ඇසළ'], ['Nikini', 'නිකිණි'], ['Binara', 'බිනර'], ['Vap', 'වප්'], ['Il', 'ඉල්'], ['Unduvap', 'උඳුවප්']];
/* the year turns in quarters: dry, rains, dry, rains */
const RAINY = [3, 4, 5, 9, 10, 11]; /* Bak to Poson, and Vap to Unduvap: the monsoons */
const DRY = [0, 1, 2, 6, 7, 8]; /* Duruthu to Medin, and Esala to Binara: the river runs dry */
const MONTH_SECONDS = 60;
