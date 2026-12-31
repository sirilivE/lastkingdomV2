'use strict';
/* Every number of the finishing touches is here. Change one and reload the page.
   The rules of the game (sim.js) never read this: it only changes what is seen and felt. */
const polishConfig = {
  /* the camera follows where you point it on a spring */
  camera: {
    panStiffness: 14,   /* higher: the view catches up sooner */
    zoomStiffness: 11,
    turnStiffness: 12,
    dragStiffness: 40,  /* while the map is being dragged by the mouse */
    edgeGive: 1.2,      /* squares the view may run past the edge before springing back; 0 = hard edge */
  },

  shake: {
    enabled: true,
    intensity: 1,       /* 0.5 = half, 2 = double */
    maxPixels: 10,      /* the furthest the picture moves */
    decay: 2.6,         /* higher: dies sooner */
    hz: 11,             /* how fast it rattles */
    offscreen: 0.35,    /* share felt from something out of sight */
    hitKick: 0.18,      /* a very heavy hit */
    heavyKick: 0.4,     /* a great man, beast or gun falling */
  },

  /* the battle holds its breath for an instant on a great blow */
  hitStop: {
    enabled: true,
    ms: 30,             /* a very heavy hit */
    heavyMs: 50,        /* a building coming down, a great man or beast falling */
    minDamage: 28,      /* one blow of this much counts as very heavy */
    cooldownMs: 450,    /* never more often than this, so that a big battle does not stutter */
  },

  /* what is seen where a blow lands and where a man falls. Small on purpose: a battle has hundreds of blows */
  impact: {
    enabled: true,
    ms: 180,            /* how long, in game time */
    knock: 5,           /* how far the man struck is thrown back, in world units (40 to a square) */
  },

  /* a warning glow before the slow, hard blows */
  windup: {
    ms: 700,            /* how long before the blow, in game time */
    kinds: ['cannon', 'mortar', 'gingal', 'elephant'],
    flash: 0.9,         /* how bright */
  },

  shadows: { unit: 0.34, building: 0.3, wall: 0.24 }, /* darkness under feet and walls */

  world: { saturation: 1, brightness: 1 },      /* the land and trees only; 1 = as painted */

  rim: { idle: 0.14, hover: 0.6, selected: 0.75 },    /* light round the edges of men; 0 = none */

  rings: {
    idle: 0.6,          /* how solid the ring under a man not chosen is */
    ranged: 3,          /* a chosen company shows a range circle for at most so many kinds of weapon */
    flags: 3,           /* at most so many pennants where the chosen men are bound */
    objectives: true,   /* pulsing ring round what must be destroyed or reached */
  },

  popups: {
    enabled: true,
    damage: true,
    resources: true,
    max: 40,            /* at most so many on the screen (they are reused) */
    lifeMs: 1100,
    rise: 34,           /* pixels */
    everyMs: 320,       /* one man shows one number this often at most */
    mergeMs: 700,       /* loads arriving together are added up */
    minHit: 1.5,        /* smaller drops (sickness, thorns) are not shown */
  },

  projectiles: { trail: 3 }, /* glowing points behind arrows and shot; 0 = none */

  walk: {
    frames: 8,          /* moments in a pair of steps: 4, 8 or 16. More is smoother and takes more memory */
    lightFrames: 4,     /* the same on the light 3D setting, for weak machines */
    stride: 0.95,       /* squares covered by a pair of steps: smaller = quicker little steps */
    turnRate: 14,       /* how fast a man swings round to a new heading */
  },

  input: {
    tapMs: 110,         /* a key tapped quicker than a frame still moves the view */
    quickClickMs: 220,  /* a short, shaky press is still a click... */
    quickClickSlop: 14, /* ...if the pointer moved no more than this */
    graceMs: 180,       /* a man who has just walked out from under the pointer can still be clicked */
    graceRadius: 46,
  },
};
