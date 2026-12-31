'use strict';
/* The country of each chapter: where the city stands, where the roads come in, and where the woods, rivers,
   ridges and enemy strongholds lie. World.make reads these for games begun with map version 2; a game saved
   before keeps the old ground under it. Positions are map squares, 0 to 55, x east and y south.

   home   the seat of rule (top left square). The town is laid out round it, so it keeps 12 squares from an edge.
   passes where each road enters, one on the edge of its own side: w, n, s, e
   river  one or more lines of points, two squares wide; roads cross them by fords
   woods  how thickly small groves are scattered    jungle  [x, y, across, down] solid forest
   clear  [x, y, radius] open ground                ridges  lines of mountain the roads must break through
   crags  [x, y, radius] rock                       tank    [x, y, w, h] water already standing
   places where the enemy's posts and our camp stand (absolute), instead of the offsets in the mission
   walls  which enemy posts have ramparts round them: 'fort' stone, 'rebelcamp' stockade */
const MAPS = {
  /* ---- the early reign: Senkadagala among its hills, the Mahaweli looping round it ---- */
  newking: { home: [24, 27], passes: { w: [0, 30], n: [20, 0], s: [28, 55] }, woods: 0.9,
    river: [[[55, 10], [44, 12], [40, 20], [43, 30], [38, 42], [44, 55]]],
    ridges: [[[6, 14], [14, 16], [18, 10]], [[36, 50], [40, 46], [50, 45]]] },
  drought: { home: [20, 26], passes: { w: [0, 22], n: [32, 0], s: [18, 55] }, woods: 0.45,
    river: [[[47, 0], [45, 14], [49, 30], [44, 42], [46, 55]]], tank: [34, 34, 6, 4],
    crags: [[36, 14, 3], [12, 40, 3], [40, 46, 2], [10, 12, 2]] },
  salt: { home: [16, 36], passes: { w: [0, 40], n: [34, 0], s: [20, 55] }, woods: 0.7,
    river: [[[10, 0], [18, 10], [30, 18], [36, 30], [46, 40], [55, 46]]],
    jungle: [[42, 12, 8, 7], [46, 30, 5, 6]], crags: [[40, 50, 2]] },
  /* a clearing in deep forest, where the night closes in */
  holman: { home: [26, 26], passes: { w: [0, 24], s: [34, 55] }, woods: 1.3,
    jungle: [[12, 14, 9, 8], [44, 12, 9, 8], [46, 40, 8, 10], [12, 44, 8, 8], [28, 8, 10, 4]],
    river: [[[0, 36], [10, 36], [18, 42], [30, 46], [42, 55]]], clear: [[28, 28, 9]] },
  embassy: { home: [36, 28], passes: { w: [0, 34], n: [40, 0], s: [30, 55] }, woods: 0.9,
    ridges: [[[16, 6], [18, 18], [14, 26]], [[16, 40], [22, 46], [20, 55]], [[30, 6], [34, 14]]],
    river: [[[52, 0], [48, 18], [50, 34], [46, 55]]] },
  fever: { home: [34, 17], passes: { w: [0, 26], n: [28, 0] }, woods: 1,
    river: [[[0, 36], [12, 32], [22, 36], [32, 34], [42, 40], [55, 38]], [[22, 36], [20, 46], [24, 55]]],
    jungle: [[12, 12, 7, 7], [44, 48, 9, 6]] },

  /* ---- the city before the war: temple, palace and the ground where the lake will be ---- */
  octagon: { home: [23, 20], passes: { w: [0, 28], n: [24, 0] }, woods: 0.8, lake: [28, 27, 10, 7],
    river: [[[46, 0], [44, 12], [48, 26], [43, 40], [45, 55]], [[8, 0], [10, 14], [6, 24], [8, 38], [4, 55]]],
    ridges: [[[8, 40], [18, 46], [30, 44]], [[36, 10], [40, 6]]] },
  angam: { home: [34, 34], passes: { w: [0, 34], n: [28, 0] }, woods: 0.6,
    crags: [[14, 18, 4], [22, 26, 3], [40, 16, 3], [16, 46, 3], [46, 46, 2]],
    ridges: [[[0, 22], [10, 24], [18, 18]]], river: [[[55, 24], [44, 26], [46, 40], [50, 55]]] },
  /* the city left empty: the king's camp lies hidden in the forest to the north-west */
  empty: { home: [27, 30], passes: { w: [0, 40], n: [36, 0], e: [55, 26] }, woods: 0.9,
    jungle: [[11, 14, 11, 10], [8, 30, 5, 7], [26, 8, 7, 5]], clear: [[13, 20, 3]], places: { camp: [12, 19] },
    river: [[[47, 0], [43, 16], [46, 34], [42, 55]]] },
  /* a long road west down the low country to the British post at Hanwella */
  hanwella: { home: [39, 26], passes: { w: [0, 15], n: [24, 0] }, woods: 0.85,
    river: [[[18, 0], [20, 14], [15, 24], [20, 38], [16, 55]]], jungle: [[28, 12, 6, 6], [30, 44, 8, 7]],
    places: { fort: [7, 31], camp: [45, 12] }, walls: ['fort'] },
  johnston: { home: [25, 27], passes: { w: [0, 30], n: [26, 0], s: [30, 55], e: [55, 24] }, woods: 1.1,
    ridges: [[[11, 0], [13, 18], [10, 24]], [[10, 37], [14, 44], [13, 55]], [[43, 0], [42, 14], [46, 19]], [[46, 31], [42, 40], [44, 55]], [[14, 9], [20, 11]], [[36, 47], [38, 55]]],
    jungle: [[18, 14, 5, 6], [38, 40, 5, 7], [18, 45, 5, 5], [38, 12, 4, 5]], river: [[[36, 0], [37, 14], [40, 26], [36, 38], [34, 55]]] },
  /* our city in the north-west, the Dutch-built fort at the far south-east */
  katuwana: { home: [15, 15], passes: { w: [0, 18], s: [44, 55], n: [20, 0] }, woods: 0.5,
    river: [[[0, 40], [14, 37], [26, 32], [38, 26], [55, 22]]], crags: [[38, 12, 3], [14, 46, 3], [32, 46, 2], [50, 34, 2]],
    jungle: [[46, 12, 6, 6]], places: { fort: [41, 42] }, walls: ['fort'] },
  monsoon: { home: [22, 22], passes: { w: [0, 24], n: [30, 0], s: [24, 55] }, woods: 0.55,
    river: [[[40, 0], [38, 16], [44, 28], [40, 42], [44, 55]], [[0, 40], [14, 38], [28, 42], [40, 42]], [[0, 10], [14, 12], [24, 6], [30, 0]]] },
  /* the digging of the lake before the palace */
  lake: { home: [22, 20], passes: { w: [0, 26], n: [26, 0], s: [20, 55] }, woods: 0.8, lake: [26, 28, 11, 8],
    river: [[[45, 0], [39, 16], [42, 32], [40, 55]], [[8, 0], [10, 12], [6, 24]]], ridges: [[[6, 42], [16, 46], [30, 45]], [[34, 6], [42, 8]]] },
  /* the long road of the bullock trains, from the salt coast to the hills */
  tavalama: { home: [38, 17], passes: { w: [0, 44], n: [26, 0], s: [38, 55] }, woods: 0.55,
    crags: [[20, 20, 3], [30, 34, 3], [12, 30, 2], [46, 44, 3]], ridges: [[[6, 14], [16, 24], [22, 30]], [[28, 44], [38, 38], [48, 34]]],
    river: [[[10, 55], [16, 44], [26, 38], [30, 24], [42, 0]]] },
  /* the conspirators have built themselves a stockade across the valley */
  plot: { home: [15, 37], passes: { w: [0, 34], n: [18, 0] }, woods: 0.8,
    river: [[[0, 14], [14, 20], [28, 26], [40, 36], [55, 44]]], jungle: [[46, 24, 7, 7], [30, 10, 7, 6]],
    places: { rebelcamp: [[40, 11]] }, walls: ['rebelcamp'] },
  /* the great procession round the finished lake */
  perahera: { home: [23, 18], passes: { w: [0, 24], n: [28, 0], s: [22, 55] }, woods: 0.75, tank: [27, 27, 11, 8],
    river: [[[46, 0], [44, 14], [48, 28], [43, 42], [46, 55]]], ridges: [[[8, 40], [18, 46], [28, 44]]] },
  /* two rebel strongholds in the forests of Sabaragamuwa */
  saba: { home: [28, 34], passes: { w: [0, 36], s: [34, 55], n: [26, 0] }, woods: 1.2,
    jungle: [[30, 18, 9, 6], [46, 30, 6, 8], [10, 46, 7, 6], [16, 26, 4, 5]],
    river: [[[0, 22], [10, 24], [20, 18], [22, 8], [18, 0]]],
    places: { rebelcamp: [[43, 11], [8, 9]] }, walls: ['rebelcamp'] },
  salt14: { home: [26, 25], passes: { w: [0, 32], n: [18, 0], s: [36, 55], e: [55, 20] }, woods: 0.45,
    river: [[[44, 0], [42, 14], [46, 30], [41, 55]]], crags: [[14, 14, 3], [34, 44, 3], [12, 44, 2]], tank: [14, 36, 5, 4] },
  /* over the river at Sitawaka, a British fort on the far bank */
  sitawaka: { home: [34, 16], passes: { w: [0, 38], s: [26, 55], n: [32, 0] }, woods: 0.8,
    river: [[[0, 18], [10, 22], [20, 30], [30, 38], [42, 42], [55, 40]]],
    jungle: [[12, 8, 8, 6], [46, 48, 7, 5]], places: { fort: [9, 42] }, walls: ['fort'] },
  columns: { home: [25, 26], passes: { w: [0, 34], n: [32, 0], s: [20, 55], e: [55, 22] }, woods: 0.9,
    ridges: [[[12, 4], [16, 14]], [[12, 44], [22, 46]], [[40, 4], [44, 14]], [[46, 36], [44, 44]]],
    river: [[[44, 0], [40, 14], [42, 28], [37, 42], [40, 55]]] },
  /* February 1815: the columns close on the city from every side */
  lastdays: { home: [24, 22], passes: { w: [0, 30], n: [36, 0], s: [34, 55], e: [55, 18] }, woods: 0.9, tank: [28, 30, 10, 7],
    jungle: [[10, 10, 9, 8]], clear: [[17, 18, 4]], places: { camp: [16, 17] },
    river: [[[46, 0], [44, 14], [48, 30], [43, 55]]] },
  /* the last road: out of the burning city, through trackless forest, to the hills of Medamahanuwara */
  flight: { home: [15, 15], passes: { w: [0, 30], n: [24, 0], s: [12, 55] }, woods: 1.6,
    jungle: [[38, 10, 14, 9], [46, 28, 10, 12], [30, 30, 8, 8], [12, 40, 12, 11], [32, 48, 14, 8], [48, 50, 8, 6], [8, 8, 5, 5]],
    river: [[[55, 16], [44, 22], [36, 24], [30, 36], [18, 40], [8, 50], [0, 52]]],
    clear: [[41, 41, 6], [30, 30, 3], [36, 35, 3], [22, 22, 3]], crags: [[50, 40, 3], [40, 52, 2], [24, 34, 2]],
    ridges: [[[52, 34], [46, 38], [48, 40]], [[34, 52], [38, 55]]],
    roads: [[[17, 20], [26, 24], [30, 30], [36, 35], [41, 42]]], places: { camp: [40, 40] } },

  /* ---- the rising of 1817-18, among the hills of Uva ---- */
  uva: { home: [15, 26], passes: { w: [0, 40], n: [24, 0], e: [55, 28] }, woods: 0.55, tank: [24, 38, 6, 4],
    ridges: [[[26, 6], [30, 16], [38, 18]], [[24, 40], [32, 46], [34, 55]]], crags: [[40, 30, 3], [30, 26, 2], [46, 44, 3], [10, 46, 2]],
    river: [[[46, 0], [36, 12], [34, 26], [38, 40], [40, 55]]] },
  macdonald: { home: [15, 38], passes: { w: [0, 30], n: [22, 0], e: [55, 36] }, woods: 0.6,
    river: [[[0, 16], [12, 20], [24, 24], [34, 34], [46, 46], [55, 48]]], crags: [[48, 24, 3], [30, 44, 2], [20, 8, 2]],
    ridges: [[[26, 0], [28, 8], [24, 14]]], places: { fort: [41, 12] }, walls: ['fort'] },
  scorched: { home: [19, 27], passes: { w: [0, 20], n: [34, 0], e: [55, 34] }, woods: 0.3,
    river: [[[42, 0], [38, 14], [37, 28], [42, 44], [40, 55]]], crags: [[34, 14, 3], [32, 44, 3], [10, 44, 2]] },
  march18: { home: [30, 29], passes: { w: [0, 34], n: [26, 0], s: [34, 55], e: [55, 30] }, woods: 0.8,
    jungle: [[11, 12, 10, 9]], clear: [[17, 20, 4]], places: { camp: [16, 19] }, river: [[[55, 14], [46, 24], [47, 38], [42, 48], [44, 55]]],
    ridges: [[[0, 22], [10, 26], [18, 22]], [[24, 6], [30, 14], [42, 16]], [[16, 44], [20, 50], [18, 55]]], crags: [[44, 46, 3], [22, 34, 2]] },

  free: { home: [24, 25], passes: { w: [0, 30], n: [22, 0], s: [28, 55] }, woods: 1,
    river: [[[44, 0], [41, 16], [46, 30], [40, 44], [43, 55]]], tank: [12, 38, 6, 5], jungle: [[12, 12, 7, 7]], crags: [[34, 10, 3], [50, 46, 2]] },
};

/* the map a game is played on: the chapter's own ground, or the old one for a game saved before there was any */
const mapOf = (m, version) => (version >= 2 && MAPS[m.id] ? Object.assign({ layout: MAPS[m.id] }, m.map) : m.map);
