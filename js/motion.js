'use strict';
/* How every man and beast moves. The clips are written once, here, and used twice: tools/sprites bakes each
   frame of them into a picture, and the game picks which picture to show (Motion.unit and the rest at the
   foot of the file).

   A pose is in metres. The figure faces +z, its left hand is at +x, y is up.
     y, x, z    the hips, moved from where they stand (0.93 m up)
     lean       the body tips forward      twist  the chest turns (+ to the man's left)    roll  it leans aside
     head       [turn, nod]
     rh, lh     right and left hand, measured from the hips (they tip with lean, but do not turn with twist)
     rf, lf     right and left ankle on the ground (from the hips instead when 'seat' is set, for riders)
     w, wl      which way the thing in the right (left) hand points
     grip       the left hand holds the same shaft, this far along it
     draw       the bowstring is drawn    flash  the gun goes off    ram  the ramrod is in
     fall       the whole body tips over backwards (1.57 lies flat)  drop  what was held lies on the ground  */

const Motion = {
  /* how many frames each clip is baked with, and which frame of an attack is the blow itself */
  CLIPS: { idle: 4, walk: 8, attack: 8, die: 7, work: 8, carry: 8 },
  HIT: 4,

  BASE: {
    x: 0, y: 0, z: 0, lean: 0.03, twist: 0, roll: 0, head: [0, 0],
    rh: [-0.255, -0.155, 0.03], lh: [0.255, -0.155, 0.03], rf: [-0.11, 0, 0], lf: [0.11, 0, 0.02],
    w: [0, 1, 0.08], wl: [0, 1, 0.1], grip: 0, draw: 0, flash: 0, ram: 0, fall: 0, drop: 0,
  },

  merge(a, b) { return Object.assign({}, a, b || {}); },
  smooth(t) { return t * t * (3 - 2 * t); },
  mix(a, b, t) {
    const o = {};
    for (const k in a) {
      const p = a[k], q = b[k] === undefined ? p : b[k];
      o[k] = Array.isArray(p) ? p.map((v, i) => v + (q[i] - v) * t) : typeof p === 'number' ? p + (q - p) * t : t < 0.5 ? p : q;
    }
    return o;
  },
  /* keys: [[t, pose], ...] going round in a circle */
  loop(base, keys, t) {
    t = ((t % 1) + 1) % 1;
    let i = keys.length - 1;
    while (i > 0 && keys[i][0] > t) i--;
    const [t0, a] = keys[i], [t1, b] = i + 1 < keys.length ? keys[i + 1] : [keys[0][0] + 1, keys[0][1]];
    const u = t1 > t0 ? this.smooth((t - t0) / (t1 - t0)) : 0;
    return this.mix(this.merge(base, a), this.merge(base, b), u);
  },

  /* ---------------- walking ---------------- */
  /* two steps, t from 0 to 1. The planted foot travels back at an even pace (so it does not slide on the
     ground), the free one lifts and swings through, the hips rise over the standing leg. */
  foot(p, stride, lift, x) {
    p = ((p % 1) + 1) % 1;
    if (p < 0.6) return [x, 0, stride * (0.5 - p / 0.6)];
    const q = (p - 0.6) / 0.4;
    return [x, lift * Math.sin(q * Math.PI), stride * (-0.5 + this.smooth(q))];
  },
  gait(base, t, o) {
    const c = Math.cos(t * Math.PI * 2), s = Math.sin(t * Math.PI * 2), stride = (o && o.stride) || 0.62, swing = o && o.swing !== undefined ? o.swing : 1;
    const P = this.merge(base);
    P.rf = this.foot(t, stride, 0.13, -0.11);
    P.lf = this.foot(t + 0.5, stride, 0.13, 0.11);
    P.y = base.y - 0.035 + 0.026 * Math.cos((t - 0.3) * Math.PI * 4);
    P.x = -0.018 * s;
    P.lean = base.lean + 0.06;
    P.twist = base.twist - 0.1 * c * swing;
    P.roll = 0.025 * s;
    P.rh = [base.rh[0], base.rh[1] + 0.05 * Math.max(0, -c) * swing, base.rh[2] - 0.2 * c * swing];
    P.lh = [base.lh[0], base.lh[1] + 0.05 * Math.max(0, c) * swing, base.lh[2] + 0.2 * c * swing];
    P.head = [0.04 * c, 0.02];
    return P;
  },

  /* ---------------- the fighting arts ---------------- */
  /* ready: how he stands with his weapon when nothing is near (and how he carries it walking).
     guard: on his guard. attack: eight frames, the fifth of them the blow. */
  ARTS: {
    blade: {
      ready: { rh: [-0.29, -0.02, 0.12], w: [-0.12, 0.6, 0.8], lh: [0.29, 0.04, 0.12] },
      swing: 0.45,
      guard: { y: -0.07, lean: 0.12, twist: -0.25, lf: [0.16, 0, 0.22], rf: [-0.16, 0, -0.2], lh: [0.14, 0.24, 0.34], rh: [-0.34, 0.2, 0.04], w: [-0.1, 0.9, 0.35] },
      attack: [
        {},
        { twist: -0.4, lean: -0.02, rh: [-0.38, 0.55, -0.06], w: [-0.2, 0.9, -0.25] },
        { twist: -0.55, lean: -0.1, rh: [-0.28, 0.74, -0.16], w: [0.05, 0.45, -0.9], lh: [0.18, 0.28, 0.36] },
        { twist: -0.1, lean: 0.14, y: -0.09, rh: [-0.2, 0.68, 0.24], w: [0.02, 0.75, 0.66], lf: [0.17, 0, 0.3] },
        { twist: 0.4, lean: 0.34, y: -0.13, rh: [0.0, 0.26, 0.55], w: [0.24, -0.12, 0.96], lf: [0.18, 0, 0.38], lh: [0.34, 0.14, 0.12] },
        { twist: 0.55, lean: 0.36, y: -0.13, rh: [0.18, -0.03, 0.4], w: [0.55, -0.66, 0.5], lf: [0.18, 0, 0.38], lh: [0.36, 0.14, 0.08] },
        { twist: 0.12, lean: 0.22, y: -0.1, rh: [-0.14, 0.08, 0.3], w: [0.1, 0.35, 0.93], lf: [0.17, 0, 0.28] },
        { twist: -0.18, lean: 0.14, rh: [-0.3, 0.18, 0.1], w: [-0.1, 0.85, 0.45] },
      ],
    },
    /* a spear behind a shield, thrust underarm */
    spear: {
      ready: { rh: [-0.3, 0.02, 0.1], w: [0.02, 1, 0.06], lh: [0.29, 0.02, 0.1] },
      swing: 0.45,
      guard: { y: -0.07, lean: 0.12, twist: -0.25, lf: [0.16, 0, 0.24], rf: [-0.16, 0, -0.2], lh: [0.12, 0.24, 0.34], rh: [-0.32, 0.08, -0.04], w: [0.08, 0.06, 1] },
      attack: [
        {},
        { twist: -0.4, lean: 0.02, rh: [-0.35, 0.1, -0.24], w: [0.08, 0.04, 1] },
        { twist: -0.55, lean: -0.1, rh: [-0.36, 0.14, -0.42], w: [0.1, 0.03, 1], lh: [0.18, 0.28, 0.36] },
        { twist: -0.05, lean: 0.16, y: -0.1, rh: [-0.27, 0.2, 0.08], w: [0.1, 0, 1], lf: [0.17, 0, 0.34] },
        { twist: 0.38, lean: 0.38, y: -0.16, rh: [-0.14, 0.26, 0.56], w: [0.08, -0.06, 1], lf: [0.18, 0, 0.5], rf: [-0.18, 0, -0.3], lh: [0.34, 0.16, 0.08] },
        { twist: 0.32, lean: 0.34, y: -0.15, rh: [-0.16, 0.22, 0.44], w: [0.08, -0.08, 1], lf: [0.18, 0, 0.48], rf: [-0.18, 0, -0.28] },
        { twist: 0.0, lean: 0.2, y: -0.1, rh: [-0.3, 0.14, 0.12], w: [0.08, 0.02, 1], lf: [0.17, 0, 0.34] },
        { twist: -0.2, lean: 0.13, rh: [-0.32, 0.1, -0.02], w: [0.08, 0.06, 1] },
      ],
    },
    /* a long spear in both hands */
    pike: {
      ready: { rh: [-0.27, 0.04, 0.1], w: [0.03, 1, 0.08], lh: [0.27, -0.04, 0.08] },
      swing: 0.4,
      guard: { y: -0.08, lean: 0.14, twist: -0.3, lf: [0.16, 0, 0.26], rf: [-0.16, 0, -0.2], rh: [-0.2, 0.02, -0.04], w: [0.24, 0.2, 0.95], grip: 0.44 },
      attack: [
        {},
        { twist: -0.45, rh: [-0.24, 0.05, -0.2], w: [0.22, 0.16, 0.96], grip: 0.42 },
        { twist: -0.55, lean: 0.0, rh: [-0.26, 0.08, -0.34], w: [0.2, 0.13, 0.97], grip: 0.4 },
        { twist: -0.1, lean: 0.2, y: -0.11, rh: [-0.17, 0.1, 0.02], w: [0.14, 0.05, 0.99], grip: 0.4, lf: [0.17, 0, 0.36] },
        { twist: 0.25, lean: 0.4, y: -0.17, rh: [-0.08, 0.14, 0.34], w: [0.08, -0.04, 1], grip: 0.38, lf: [0.18, 0, 0.52], rf: [-0.18, 0, -0.32] },
        { twist: 0.2, lean: 0.36, y: -0.16, rh: [-0.1, 0.12, 0.26], w: [0.08, -0.06, 1], grip: 0.38, lf: [0.18, 0, 0.5], rf: [-0.18, 0, -0.3] },
        { twist: -0.15, lean: 0.22, y: -0.1, rh: [-0.18, 0.06, 0.04], w: [0.18, 0.1, 0.98], grip: 0.42, lf: [0.17, 0, 0.34] },
        { twist: -0.28, rh: [-0.2, 0.03, -0.03], w: [0.23, 0.18, 0.96] },
      ],
    },
    /* angampora: two sticks and a high kick */
    sticks: {
      ready: { rh: [-0.28, -0.04, 0.16], w: [-0.1, 0.55, 0.83], lh: [0.28, -0.04, 0.16], wl: [0.1, 0.55, 0.83] },
      swing: 0.6,
      guard: { y: -0.14, lean: 0.2, twist: -0.1, lf: [0.23, 0, 0.22], rf: [-0.23, 0, -0.16], rh: [-0.24, 0.3, 0.27], w: [0, 0.8, 0.6], lh: [0.22, 0.28, 0.32], wl: [0, 0.9, 0.44] },
      attack: [
        {},
        { twist: -0.4, rh: [-0.34, 0.6, 0.0], w: [-0.2, 0.9, -0.35], lh: [0.24, 0.32, 0.34] },
        { twist: -0.55, lean: 0.05, rh: [-0.28, 0.74, -0.08], w: [-0.15, 0.45, -0.88], lh: [0.26, 0.36, 0.32], rf: [-0.14, 0.12, -0.1] },
        { twist: -0.2, lean: -0.14, y: -0.02, rf: [-0.1, 0.5, 0.36], lf: [0.12, 0, -0.02], rh: [-0.48, 0.45, -0.02], w: [-0.6, 0.6, -0.5], lh: [0.42, 0.48, 0.14], wl: [0.6, 0.7, 0.3] },
        { twist: -0.1, lean: -0.34, y: 0.02, rf: [-0.04, 0.92, 0.74], lf: [0.12, 0, -0.02], rh: [-0.56, 0.3, -0.2], w: [-0.8, 0.3, -0.5], lh: [0.52, 0.4, 0.1], wl: [0.85, 0.4, 0.2], head: [0, 0.2] },
        { twist: 0.45, lean: 0.3, y: -0.14, rf: [-0.2, 0, 0.36], lf: [0.2, 0, -0.18], rh: [0.02, 0.32, 0.5], w: [0.35, 0.05, 0.93], lh: [0.34, 0.2, 0.1] },
        { twist: 0.55, lean: 0.26, y: -0.14, rf: [-0.2, 0, 0.36], lf: [0.2, 0, -0.18], rh: [0.2, 0.08, 0.36], w: [0.7, -0.4, 0.55], lh: [0.3, 0.3, 0.18] },
        { twist: 0.05, lean: 0.2, rh: [-0.2, 0.26, 0.3], w: [-0.05, 0.7, 0.7] },
      ],
    },
    /* a porter or anyone with bare hands */
    fist: {
      ready: {},
      swing: 1,
      guard: { y: -0.08, lean: 0.14, twist: -0.2, lf: [0.16, 0, 0.2], rf: [-0.16, 0, -0.16], rh: [-0.16, 0.36, 0.22], lh: [0.14, 0.4, 0.32] },
      attack: [
        {},
        { twist: -0.35, rh: [-0.24, 0.34, 0.08] },
        { twist: -0.55, lean: 0.05, rh: [-0.3, 0.34, -0.1] },
        { twist: -0.05, lean: 0.18, rh: [-0.16, 0.4, 0.34], lh: [0.2, 0.34, 0.2], lf: [0.16, 0, 0.3] },
        { twist: 0.4, lean: 0.34, y: -0.12, rh: [-0.02, 0.4, 0.66], lh: [0.24, 0.28, 0.1], lf: [0.17, 0, 0.36] },
        { twist: 0.42, lean: 0.34, y: -0.12, rh: [0.04, 0.34, 0.55], lh: [0.24, 0.28, 0.1], lf: [0.17, 0, 0.36] },
        { twist: 0.05, lean: 0.2, rh: [-0.14, 0.34, 0.3] },
        { twist: -0.18, rh: [-0.16, 0.36, 0.22] },
      ],
    },
    bow: {
      ready: { lh: [0.29, -0.02, 0.12], wl: [0.05, 1, 0.12], rh: [-0.27, -0.1, 0.05] },
      swing: 0.7,
      guard: { y: -0.04, twist: -0.6, head: [0.55, 0], lf: [0.14, 0, 0.26], rf: [-0.16, 0, -0.18], lh: [0.12, 0.2, 0.44], wl: [0.05, 1, 0], rh: [-0.06, 0.14, 0.3] },
      attack: [
        {},
        { twist: -0.85, head: [0.75, 0], lh: [0.06, 0.44, 0.54], rh: [-0.02, 0.44, 0.38] },
        { twist: -1.1, head: [1.0, 0], lh: [0.04, 0.52, 0.56], rh: [-0.06, 0.53, 0.08], draw: 1 },
        { twist: -1.2, head: [1.1, 0], lh: [0.04, 0.53, 0.57], rh: [-0.1, 0.56, -0.06], draw: 1 },
        { twist: -1.2, head: [1.1, 0], lh: [0.04, 0.52, 0.58], rh: [-0.18, 0.55, -0.14] },
        { twist: -1.1, head: [1.0, 0], lh: [0.04, 0.48, 0.56], rh: [-0.3, 0.55, -0.22] },
        { twist: -0.75, head: [0.65, 0], lh: [0.1, 0.24, 0.46], rh: [-0.14, 0.66, -0.2] },
        { twist: -0.65, head: [0.6, 0.15], lh: [0.11, 0.2, 0.45], rh: [-0.04, 0.24, 0.34] },
      ],
    },
    gun: {
      ready: { rh: [-0.2, -0.02, 0.1], w: [0.4, 0.62, 0.68], grip: 0.34 },
      swing: 0.15,
      guard: { y: -0.05, lean: 0.07, twist: -0.3, lf: [0.14, 0, 0.24], rf: [-0.16, 0, -0.18], rh: [-0.2, 0.06, 0.02], w: [0.3, 0.3, 0.9], grip: 0.38 },
      attack: [
        {},
        { twist: -0.45, head: [0.3, 0.05], rh: [-0.15, 0.3, 0.06], w: [0.12, 0.16, 0.98], grip: 0.42 },
        { twist: -0.6, head: [0.45, 0.1], lean: 0.1, rh: [-0.1, 0.48, 0.08], w: [0.02, 0.03, 1], grip: 0.44 },
        { twist: -0.65, head: [0.5, 0.12], lean: 0.12, y: -0.08, rh: [-0.09, 0.5, 0.06], w: [0.01, 0.0, 1], grip: 0.44 },
        { twist: -0.65, head: [0.5, 0.12], lean: 0.06, y: -0.08, rh: [-0.09, 0.51, 0.01], w: [0.01, 0.06, 1], grip: 0.44, flash: 1 },
        { twist: -0.6, head: [0.4, 0], lean: -0.1, y: -0.05, rh: [-0.11, 0.52, -0.03], w: [0.01, 0.26, 0.96], grip: 0.44 },
        /* the butt to the ground and the charge rammed home */
        { twist: -0.1, head: [0, 0.3], rh: [-0.05, -0.5, 0.24], w: [0.02, 1, 0.03], grip: 0, lh: [-0.02, 0.62, 0.28], ram: 1 },
        { twist: -0.1, head: [0, 0.2], rh: [-0.05, -0.5, 0.24], w: [0.02, 1, 0.03], grip: 0, lh: [-0.02, 0.82, 0.28], ram: 1 },
      ],
    },
    torch: {
      ready: { rh: [-0.28, 0.2, 0.2], w: [-0.1, 1, 0.14] },
      swing: 0.8,
      guard: { y: -0.08, lean: 0.14, twist: -0.2, lf: [0.16, 0, 0.22], rf: [-0.16, 0, -0.18], rh: [-0.3, 0.36, 0.2], w: [-0.1, 1, 0.2], lh: [0.24, 0.2, 0.26] },
      attack: [
        {},
        { twist: -0.4, rh: [-0.36, 0.58, -0.04], w: [-0.1, 0.95, -0.3] },
        { twist: -0.55, lean: -0.06, rh: [-0.3, 0.68, -0.2], w: [0, 0.6, -0.8] },
        { twist: -0.1, lean: 0.14, rh: [-0.2, 0.66, 0.24], w: [0, 0.9, 0.44] },
        { twist: 0.4, lean: 0.34, y: -0.13, rh: [-0.02, 0.34, 0.54], w: [0.15, 0.3, 0.94], lf: [0.17, 0, 0.38] },
        { twist: 0.5, lean: 0.34, y: -0.13, rh: [0.14, 0.1, 0.42], w: [0.45, -0.2, 0.87], lf: [0.17, 0, 0.38] },
        { twist: 0.1, lean: 0.2, rh: [-0.18, 0.26, 0.28], w: [0, 0.9, 0.4] },
        { twist: -0.18, rh: [-0.3, 0.34, 0.2], w: [-0.1, 1, 0.2] },
      ],
    },
  },

  /* which art a look fights in */
  art(L) {
    const w = L.weapon;
    if (w === 'spear') return L.shield || L.mount ? 'spear' : 'pike';
    if (w === 'sword' || w === 'club' || w === 'mace' || w === 'axe' || w === 'banner') return 'blade';
    if (w === 'musket' || w === 'bayonet') return 'gun';
    if (w === 'bow') return 'bow';
    if (w === 'sticks') return 'sticks';
    if (w === 'torch') return 'torch';
    return 'fist';
  },

  /* ---------------- dying ---------------- */
  DIE: [
    { lean: -0.2, head: [0.1, -0.35], rh: [-0.46, 0.26, 0.06], lh: [0.46, 0.3, 0.12] },
    { lean: -0.34, y: -0.14, head: [0.15, -0.4], fall: 0.2, rh: [-0.52, 0.42, 0.02], lh: [0.5, 0.44, 0.1], rf: [-0.14, 0, 0.1], lf: [0.14, 0, -0.14] },
    { lean: -0.12, y: -0.32, head: [0.2, -0.25], fall: 0.52, rh: [-0.54, 0.5, 0.06], lh: [0.46, 0.34, 0.2], rf: [-0.15, 0, 0.26], lf: [0.15, 0, -0.06], drop: 1 },
    { lean: 0.0, y: -0.38, head: [0.3, -0.1], fall: 0.98, rh: [-0.56, 0.46, 0.14], lh: [0.5, 0.28, 0.22], rf: [-0.16, 0.06, 0.36], lf: [0.15, 0, 0.1], drop: 1 },
    { lean: 0.04, y: -0.3, head: [0.45, 0.1], fall: 1.44, rh: [-0.54, 0.36, 0.14], lh: [0.5, 0.14, 0.2], rf: [-0.18, 0.12, 0.42], lf: [0.14, 0.04, 0.16], drop: 1 },
    { lean: 0.0, y: -0.14, head: [0.65, 0.1], fall: 1.57, rh: [-0.52, 0.34, 0.04], lh: [0.46, -0.02, 0.06], rf: [-0.18, 0.02, 0.2], lf: [0.15, 0.04, 0.06], drop: 1 },
    { lean: 0.0, y: -0.1, head: [0.8, 0.05], fall: 1.57, rh: [-0.54, 0.3, 0.0], lh: [0.46, -0.06, 0.02], rf: [-0.19, 0.01, 0.14], lf: [0.15, 0.01, 0.02], drop: 1 },
  ],

  /* the pose of a fighting man. art: from art(L). clip: idle walk attack die. i: the frame */
  human(art, clip, i) {
    const A = this.ARTS[art], ready = this.merge(this.BASE, A.ready);
    if (clip === 'walk') return this.gait(ready, i / this.CLIPS.walk, { swing: A.swing });
    if (clip === 'attack') return this.merge(this.merge(ready, A.guard), A.attack[i]);
    if (clip === 'die') return this.merge(ready, this.DIE[i]);
    return this.idle(ready, i);
  },
  /* he breathes, and now and then looks about him */
  idle(ready, i) {
    const k = [[0, 0, 0], [0.008, 0.03, 0.12], [0.012, 0.045, 0.3], [0.004, 0.015, 0.1]][i % 4];
    /* he stands easy, a foot forward and the shoulders a little turned, not square like a post */
    return this.merge(ready, { twist: ready.twist - 0.2, lf: [ready.lf[0] + 0.05, 0, ready.lf[2] + 0.13], rf: [ready.rf[0] - 0.05, 0, ready.rf[2] - 0.07], y: ready.y - 0.015 - k[0], head: [ready.head[0] + 0.14 + k[2], ready.head[1]], lean: ready.lean + k[1] * 0.3, rh: [ready.rh[0], ready.rh[1] - k[0], ready.rh[2]], lh: [ready.lh[0], ready.lh[1] - k[0], ready.lh[2]] });
  },

  /* ---------------- work ---------------- */
  /* stand: how he is at it; keys: the round of one stroke. 'thing' is what is in his hands while he does it */
  WORK: {
    /* the mammoty: up over the shoulder and down into the clod */
    hoe: { thing: 'hoe', stand: { lf: [0.18, 0, 0.18], rf: [-0.16, 0, -0.14], grip: 0.34 }, keys: [
      [0, { lean: 0.12, rh: [-0.14, 0.42, 0.06], w: [0.04, 0.72, -0.7] }],
      [0.22, { lean: 0.02, rh: [-0.14, 0.56, 0.1], w: [0.02, 0.55, -0.84], y: -0.02 }],
      [0.46, { lean: 0.62, rh: [-0.08, 0.02, 0.42], w: [0, -0.55, 0.83], y: -0.14, head: [0, 0.25] }],
      [0.64, { lean: 0.66, rh: [-0.08, -0.02, 0.4], w: [0, -0.62, 0.78], y: -0.16, head: [0, 0.25] }],
      [0.82, { lean: 0.4, rh: [-0.1, 0.08, 0.26], w: [0, -0.42, 0.9], y: -0.1 }],
    ] },
    /* reaping: bent low, the left hand gathers the stalks and the sickle draws through them */
    sickle: { thing: 'sickle', stand: { y: -0.22, lean: 0.92, lf: [0.17, 0, 0.16], rf: [-0.17, 0, -0.12], head: [0, -0.4] }, keys: [
      [0, { rh: [-0.46, -0.16, 0.32], w: [-0.85, 0, 0.5], lh: [0.06, -0.16, 0.54], twist: -0.3 }],
      [0.4, { rh: [-0.08, -0.22, 0.52], w: [0.3, 0, 0.95], lh: [0.04, -0.18, 0.52], twist: 0.05 }],
      [0.62, { rh: [0.1, -0.14, 0.4], w: [0.9, 0.1, 0.4], lh: [0.18, 0.04, 0.42], twist: 0.2 }],
      [0.82, { rh: [-0.3, -0.06, 0.34], w: [-0.4, 0.1, 0.9], lh: [0.14, -0.04, 0.48], twist: -0.1 }],
    ] },
    /* plucking from the bush into the basket */
    pick: { thing: 'none', stand: { lf: [0.13, 0, 0.08], rf: [-0.13, 0, -0.06] }, keys: [
      [0, { rh: [-0.16, 0.66, 0.4], lh: [0.14, 0.22, 0.26], head: [-0.15, -0.3], lean: 0.02 }],
      [0.25, { rh: [-0.2, 0.3, 0.3], lh: [0.16, 0.42, 0.36], head: [0, -0.05], lean: 0.1 }],
      [0.5, { rh: [-0.1, 0.22, 0.24], lh: [0.18, 0.7, 0.36], head: [0.15, -0.3], lean: 0.02 }],
      [0.75, { rh: [-0.2, 0.46, 0.38], lh: [0.14, 0.3, 0.28], head: [0, -0.05], lean: 0.1 }],
    ] },
    /* the axe, across and into the trunk */
    chop: { thing: 'axe', stand: { lf: [0.2, 0, 0.2], rf: [-0.2, 0, -0.16], grip: 0.3 }, keys: [
      [0, { twist: -0.5, lean: 0.06, rh: [-0.34, 0.5, -0.06], w: [-0.3, 0.7, -0.65] }],
      [0.24, { twist: -0.72, lean: 0.0, rh: [-0.38, 0.58, -0.14], w: [-0.2, 0.45, -0.87] }],
      [0.46, { twist: 0.38, lean: 0.4, y: -0.12, rh: [0.02, 0.12, 0.44], w: [0.55, -0.24, 0.8] }],
      [0.68, { twist: 0.42, lean: 0.4, y: -0.12, rh: [0.04, 0.1, 0.42], w: [0.58, -0.3, 0.76] }],
      [0.85, { twist: -0.05, lean: 0.2, rh: [-0.18, 0.24, 0.24], w: [0.1, 0.3, 0.95] }],
    ] },
    /* at the anvil, the tongs in the left hand */
    hammer: { thing: 'hammer', stand: { y: -0.14, lean: 0.36, lf: [0.16, 0, 0.2], rf: [-0.16, 0, -0.14], lh: [0.14, 0.02, 0.46], wl: [-0.3, -0.1, 0.95], head: [0, 0.1] }, keys: [
      [0, { rh: [-0.3, 0.56, 0.06], w: [-0.05, 0.75, -0.66], twist: -0.3 }],
      [0.3, { rh: [-0.32, 0.62, 0.02], w: [-0.05, 0.55, -0.83], twist: -0.36 }],
      [0.52, { rh: [-0.08, 0.06, 0.44], w: [0.2, -0.3, 0.93], twist: 0.08, lean: 0.46 }],
      [0.68, { rh: [-0.14, 0.2, 0.38], w: [0.1, 0.2, 0.97], twist: -0.02 }],
      [0.82, { rh: [-0.24, 0.4, 0.22], w: [0, 0.8, 0.3], twist: -0.18 }],
    ] },
    /* the casting net: gathered at the hip, flung wide, drawn home */
    net: { thing: 'net', stand: { lf: [0.18, 0, 0.18], rf: [-0.18, 0, -0.14] }, keys: [
      [0, { twist: -0.75, rh: [-0.36, 0.12, -0.04], lh: [-0.08, 0.2, 0.28], lean: 0.2 }],
      [0.28, { twist: -0.95, rh: [-0.42, 0.22, -0.18], lh: [-0.14, 0.24, 0.24], lean: 0.16 }],
      [0.48, { twist: 0.45, rh: [0.04, 0.54, 0.54], lh: [0.42, 0.46, 0.4], lean: 0.14 }],
      [0.66, { twist: 0.25, rh: [-0.2, 0.32, 0.56], lh: [0.26, 0.3, 0.54], lean: 0.3 }],
      [0.84, { twist: -0.2, rh: [-0.2, 0.1, 0.24], lh: [0.12, 0.14, 0.36], lean: 0.3, y: -0.08 }],
    ] },
    /* writing up the store's palm-leaf book */
    write: { thing: 'ola', stand: { lh: [0.1, 0.22, 0.32], head: [0, 0.4], lf: [0.12, 0, 0.04], rf: [-0.12, 0, -0.03] }, keys: [
      [0, { rh: [-0.06, 0.26, 0.3] }], [0.25, { rh: [0.0, 0.27, 0.32] }], [0.5, { rh: [-0.05, 0.25, 0.3] }],
      [0.75, { rh: [-0.24, 0.06, 0.12], head: [-0.35, 0.05] }],
    ] },
    /* stooping for a sack and setting it on the heap */
    lift: { thing: 'sackup', stand: { lf: [0.18, 0, 0.14], rf: [-0.18, 0, -0.1] }, keys: [
      [0, { y: -0.4, lean: 0.82, rh: [-0.18, -0.34, 0.46], lh: [0.18, -0.34, 0.46] }],
      [0.3, { y: -0.16, lean: 0.34, rh: [-0.2, -0.04, 0.4], lh: [0.2, -0.04, 0.4] }],
      [0.55, { y: -0.02, lean: -0.06, rh: [-0.2, 0.24, 0.34], lh: [0.2, 0.24, 0.34], twist: 0.2 }],
      [0.78, { y: -0.12, lean: 0.3, rh: [-0.14, 0.14, 0.44], lh: [0.24, 0.1, 0.4], twist: 0.4 }],
    ] },
    /* pouring water from the pot */
    pour: { thing: 'potheld', stand: { lf: [0.14, 0, 0.14], rf: [-0.14, 0, -0.1] }, keys: [
      [0, { lean: 0.06, rh: [-0.16, 0.14, 0.3], lh: [0.16, 0.14, 0.3], w: [0, 1, 0] }],
      [0.35, { lean: 0.46, rh: [-0.14, 0.1, 0.46], lh: [0.14, 0.1, 0.46], w: [0, 0.3, 0.95], head: [0, 0.2] }],
      [0.65, { lean: 0.52, rh: [-0.14, 0.04, 0.46], lh: [0.14, 0.04, 0.46], w: [0, -0.1, 1], head: [0, 0.2] }],
      [0.85, { lean: 0.2, rh: [-0.16, 0.1, 0.34], lh: [0.16, 0.1, 0.34], w: [0, 0.8, 0.5] }],
    ] },
    /* seated at the loom: the shuttle goes through and the beater comes home */
    weave: { thing: 'none', stand: { y: -0.5, lean: 0.14, rf: [-0.2, 0, 0.42], lf: [0.2, 0, 0.42], head: [0, 0.3] }, keys: [
      [0, { rh: [-0.36, 0.16, 0.34], lh: [0.1, 0.16, 0.42], twist: -0.2 }],
      [0.25, { rh: [-0.14, 0.2, 0.46], lh: [0.14, 0.2, 0.46], twist: 0 }],
      [0.5, { rh: [-0.1, 0.16, 0.42], lh: [0.36, 0.16, 0.34], twist: 0.2 }],
      [0.75, { rh: [-0.16, 0.22, 0.26], lh: [0.16, 0.22, 0.26], twist: 0, lean: 0.06 }],
    ] },
    /* stirring, at the press or the pot */
    stir: { thing: 'ladle', stand: { y: -0.08, lean: 0.34, lf: [0.16, 0, 0.14], rf: [-0.16, 0, -0.1], grip: 0.3, head: [0, 0.2] }, keys: [
      [0, { rh: [-0.2, 0.3, 0.28], w: [0.2, -0.8, 0.56] }], [0.25, { rh: [-0.04, 0.3, 0.36], w: [-0.1, -0.76, 0.64], twist: 0.16 }],
      [0.5, { rh: [-0.12, 0.3, 0.44], w: [0, -0.7, 0.71] }], [0.75, { rh: [-0.28, 0.3, 0.36], w: [0.3, -0.76, 0.58], twist: -0.16 }],
    ] },
    /* standing and talking it over, one hand going */
    talk: { thing: 'none', stand: {}, keys: [
      [0, { rh: [-0.2, 0.2, 0.26], head: [0.2, 0] }], [0.25, { rh: [-0.32, 0.28, 0.24], head: [0.25, -0.05] }],
      [0.5, { rh: [-0.14, 0.24, 0.3], head: [-0.1, 0.05] }], [0.75, { rh: [-0.26, -0.08, 0.05], lh: [0.2, 0.2, 0.26], head: [-0.25, 0] }],
    ] },
    /* the drum at the hip, both hands on the skins */
    drum: { thing: 'drum', stand: { lf: [0.13, 0, 0.06], rf: [-0.13, 0, -0.04] }, keys: [
      [0, { rh: [-0.42, 0.22, 0.16], lh: [0.34, 0.06, 0.24], y: 0, head: [-0.12, 0] }],
      [0.25, { rh: [-0.34, 0.02, 0.24], lh: [0.44, 0.22, 0.16], y: -0.05, head: [0, 0.1] }],
      [0.5, { rh: [-0.44, 0.26, 0.14], lh: [0.34, 0.04, 0.24], y: 0, head: [0.12, 0] }],
      [0.75, { rh: [-0.34, 0.0, 0.26], lh: [0.42, 0.16, 0.18], y: -0.05, head: [0, 0.1] }],
    ] },
    /* the dance: the knees bent wide, the arms thrown, a foot lifted high */
    dance: { thing: 'none', stand: { y: -0.16 }, keys: [
      [0, { rh: [-0.5, 0.56, 0.1], lh: [0.5, 0.2, 0.16], rf: [-0.3, 0, 0.04], lf: [0.3, 0, 0], head: [-0.3, 0], twist: -0.2 }],
      [0.25, { rh: [-0.28, 0.82, 0.14], lh: [0.56, 0.42, 0], rf: [-0.3, 0.42, 0.14], lf: [0.2, 0, 0], head: [0, -0.2], twist: 0.1, y: -0.1, roll: 0.12 }],
      [0.5, { rh: [-0.5, 0.2, 0.16], lh: [0.5, 0.56, 0.1], rf: [-0.3, 0, 0], lf: [0.3, 0, 0.04], head: [0.3, 0], twist: 0.2 }],
      [0.75, { rh: [-0.56, 0.42, 0], lh: [0.28, 0.82, 0.14], lf: [0.3, 0.42, 0.14], rf: [-0.2, 0, 0], head: [0, -0.2], twist: -0.1, y: -0.1, roll: -0.12 }],
    ] },
    /* the kattadiya over the sick: the torch circles, the body sways */
    chant: { thing: 'torch', stand: { lf: [0.16, 0, 0.1], rf: [-0.16, 0, -0.06], lh: [0.14, 0.36, 0.28] }, keys: [
      [0, { rh: [-0.36, 0.5, 0.2], w: [-0.2, 1, 0.1], roll: 0.1, head: [-0.2, -0.1], y: -0.02 }],
      [0.25, { rh: [-0.12, 0.64, 0.34], w: [0.1, 1, 0.3], roll: 0, head: [0, 0.15], y: -0.1, lean: 0.2 }],
      [0.5, { rh: [0.1, 0.46, 0.34], w: [0.35, 1, 0.15], roll: -0.1, head: [0.2, -0.1], y: -0.02 }],
      [0.75, { rh: [-0.2, 0.28, 0.4], w: [0, 1, 0.4], roll: 0, head: [0, 0.15], y: -0.1, lean: 0.14 }],
    ] },
    /* with the hands empty, just being there */
    rest: { thing: 'none', stand: {}, keys: [[0, {}], [0.3, { head: [0.3, 0] }], [0.55, { y: -0.01, head: [0.3, 0.05] }], [0.8, { head: [-0.25, 0] }]] },
  },

  /* what each trade does with its hands, by the weapon it is shown with in Models.TRADES */
  CRAFT: { hoe: 'hoe', sickle: 'sickle', basket: 'pick', axe: 'chop', hammer: 'hammer', net: 'net', ola: 'write', sack: 'lift', pot: 'pour', none: 'stir', bow: 'rest', torch: 'chant', pole: 'talk' },
  /* which work a look does */
  craft(key, L) {
    if (L.weapon === 'drum') return 'drum';
    if (key === 'dancer' || key === 'sanni') return 'dance';
    if (key === 'kattadiya') return 'chant';
    if (key.startsWith('job_loom') || key === 'job_armory') return key === 'job_armory' ? 'talk' : 'weave';
    if (key === 'job_fletcher') return 'write';
    if (key === 'woman' || key === 'job_ambalama') return 'pour';
    return this.CRAFT[L.weapon || 'none'] || 'talk';
  },
  work(name, i) {
    const W = this.WORK[name], stand = this.merge(this.BASE, W.stand);
    return this.loop(stand, W.keys, i / this.CLIPS.work);
  },

  /* how one who does not fight carries his load while he walks */
  CARRY: {
    basket: { rh: [-0.2, 0.74, 0.02], lh: [0.25, -0.1, 0.03], on: 'head' },
    pot: { lh: [0.3, 0.2, 0.06], rh: [-0.25, -0.1, 0.03], on: 'hip' },
    sack: { rh: [-0.16, 0.56, -0.14], lh: [0.16, 0.56, -0.14], lean: 0.24, head: [0, 0.1], on: 'back' },
    pole: { rh: [-0.34, 0.5, 0.06], lh: [0.34, 0.5, 0.06], on: 'yoke' },
    goods: { rh: [-0.16, 0.56, -0.14], lh: [0.16, 0.56, -0.14], lean: 0.24, on: 'back' },
  },
  /* a villager: walk, idle, work, carry. 'held' is what stays in his hand as he walks */
  folk(L, clip, i, work) {
    if (clip === 'work') return this.work(work, i);
    const w = L.weapon, load = this.CARRY[w];
    const ready = this.merge(this.BASE, L.weapon === 'drum' ? { rh: [-0.36, 0.14, 0.2], lh: [0.36, 0.14, 0.2] } : w === 'torch' ? this.ARTS.torch.ready
      : w === 'hoe' || w === 'axe' ? { rh: [-0.24, 0.3, 0.1], w: [0.05, 0.55, -0.83] } : w === 'fan' ? { rh: [-0.2, 0.2, 0.2], w: [0, 1, 0] }
        : w === 'net' ? { rh: [-0.2, 0.4, 0.0] } : w === 'ola' ? { lh: [0.14, 0.2, 0.24] } : null);
    if (clip === 'carry') {
      const C = load || this.CARRY.goods, P = this.merge(this.merge(this.BASE, C), {});
      const G = this.gait(P, i / this.CLIPS.carry, { swing: C === this.CARRY.pot || C === this.CARRY.basket ? 0.6 : 0.1, stride: 0.55 });
      return G;
    }
    if (clip === 'walk') return this.gait(ready, i / this.CLIPS.walk, { swing: w === 'hoe' || w === 'axe' || w === 'torch' || w === 'drum' ? 0.4 : 1 });
    return this.idle(ready, i);
  },

  /* ---------------- on horseback ---------------- */
  /* astride: the feet are measured from the hips, down the flanks of the horse */
  rider(art, clip, i) {
    const A = this.ARTS[art] || this.ARTS.blade, seat = { seat: 1, rf: [-0.34, -0.55, 0.22], lf: [0.34, -0.55, 0.22], lh: [0.1, 0.12, 0.36], lean: 0.1 };
    const ready = this.merge(this.merge(this.BASE, A.ready), seat);
    if (clip === 'walk') { const t = i / this.CLIPS.walk; return this.merge(ready, { y: 0.02 * Math.abs(Math.sin(t * Math.PI * 4)), lean: 0.16 + 0.03 * Math.cos(t * Math.PI * 4), rh: [ready.rh[0], ready.rh[1] + 0.02 * Math.sin(t * Math.PI * 4), ready.rh[2]] }); }
    if (clip === 'attack') {
      const P = this.merge(this.merge(ready, A.guard), A.attack[i]);
      return this.merge(P, { seat: 1, rf: seat.rf, lf: seat.lf, y: 0, lh: [0.12, 0.14, 0.36] });
    }
    if (clip === 'die') {
      const D = this.DIE[i];
      return this.merge(ready, { rh: D.rh, lh: D.lh, head: D.head, lean: D.lean, drop: D.drop, seat: 1 });
    }
    return this.merge(this.idle(ready, i), seat);
  },
  /* the legs of a four-footed beast, in the order near fore, off fore, near hind, off hind: each gives how far
     forward the hoof is, how high, and how much the knee is bent. t runs through one stride */
  quad(kind, t, stride, lift) {
    const at = kind === 'gallop' ? [0, 0.14, 0.55, 0.68] : kind === 'trot' ? [0, 0.5, 0.5, 0] : [0.25, 0.75, 0, 0.5];
    const duty = kind === 'gallop' ? 0.36 : kind === 'trot' ? 0.45 : 0.66;
    return at.map((ph) => {
      const p = (((t + ph) % 1) + 1) % 1;
      if (p < duty) return { z: stride * (0.5 - p / duty), y: 0, bend: 0 };
      const q = (p - duty) / (1 - duty);
      return { z: stride * (-0.5 + this.smooth(q)), y: lift * Math.sin(q * Math.PI), bend: Math.sin(q * Math.PI) };
    });
  },
  still: [{ z: 0, y: 0, bend: 0 }, { z: 0, y: 0, bend: 0 }, { z: 0, y: 0, bend: 0 }, { z: 0, y: 0, bend: 0 }],
  /* a horse: legs, how the body bobs and pitches, the neck (0 level, up is +), the tail */
  horse(clip, i) {
    if (clip === 'walk') {
      const t = i / this.CLIPS.walk;
      return { legs: this.quad('trot', t, 0.72, 0.24), bob: 0.035 * Math.abs(Math.sin(t * Math.PI * 2)), pitch: 0.03 * Math.sin(t * Math.PI * 4), neck: -0.08 + 0.07 * Math.sin(t * Math.PI * 4), tail: 0.55 + 0.1 * Math.sin(t * Math.PI * 2), side: 0 };
    }
    if (clip === 'attack') {
      const rear = [0, 0.04, 0.12, 0.18, 0.07, 0.02, 0, 0][i], legs = this.still.map((l, k) => (k < 2 && rear > 0.05 ? { z: 0.1 + rear * 0.6, y: rear * (k ? 1.2 : 2.2), bend: rear * 4.5 } : l));
      return { legs, bob: 0, pitch: -rear, neck: rear * 1.2, tail: 0.3, side: 0 };
    }
    if (clip === 'die') {
      const side = [0.05, 0.16, 0.36, 0.72, 1.2, 1.5, 1.55][i];
      return { legs: this.still.map((l, k) => ({ z: k < 2 ? 0.14 : -0.1, y: i < 3 && k < 2 ? 0 : 0.05, bend: i > 0 ? 0.5 : 0 })), bob: -0.06 * Math.min(i, 3), pitch: i < 4 ? 0.08 : 0, neck: [0.2, 0.1, -0.2, -0.4, -0.55, -0.6, -0.62][i], tail: 0.3, side };
    }
    const k = [0, 0.04, 0.02, -0.05][i % 4];
    return { legs: this.still, bob: 0, pitch: 0, neck: k, tail: 0.25 + k * 2, side: 0 };
  },

  /* ---------------- the elephant ---------------- */
  /* trunk: how the four joints of it curl (+ forward and up). ears: how far they stand out */
  elephant(clip, i) {
    if (clip === 'walk') {
      const t = i / this.CLIPS.walk, s = Math.sin(t * Math.PI * 2);
      return { legs: this.quad('walk', t, 0.85, 0.22), bob: 0.045 * Math.abs(Math.cos(t * Math.PI * 2)), pitch: 0, nod: 0.05 * Math.sin(t * Math.PI * 4), trunk: [0.05 * s, 0.1 * s, 0.14 * s, 0.2 * s], ears: 0.2 + 0.18 * Math.sin(t * Math.PI * 4), tail: 0.2 * s, side: 0, kneel: 0 };
    }
    if (clip === 'attack') {
      /* the head is flung up with the trunk, then the tusks are driven down */
      const nod = [0, -0.14, -0.34, -0.26, 0.36, 0.3, 0.14, 0.03][i], curl = [0, 0.5, 1, 0.9, 0.2, 0.15, 0.08, 0][i], lunge = [0, -0.06, -0.14, 0.05, 0.3, 0.26, 0.12, 0.02][i];
      return { legs: this.still.map((l, k) => (k < 2 ? { z: lunge * 0.8, y: k === 0 && i === 2 ? 0.34 : 0, bend: k === 0 && i === 2 ? 1 : 0 } : l)), bob: 0, pitch: nod * 0.16, nod, trunk: [curl * 0.5, curl * 0.6, curl * 0.7, curl * 0.7], ears: 0.2 + curl * 0.6, tail: curl * 0.5, side: 0, kneel: 0, lunge };
    }
    if (clip === 'die') {
      return { legs: this.still, bob: 0, pitch: [0, -0.05, 0.12, 0.14, 0.05, 0, 0][i], nod: [-0.2, -0.3, 0.1, 0.25, 0.2, 0.15, 0.15][i], trunk: [0.3, 0.3, 0.1, -0.1, -0.1, -0.1, -0.1], ears: [0.8, 0.7, 0.4, 0.2, 0.1, 0.05, 0.05][i], tail: 0, kneel: [0, 0.1, 0.45, 0.75, 0.85, 0.9, 0.9][i], side: [0, 0, 0.05, 0.22, 0.75, 1.25, 1.35][i] };
    }
    const k = [0, 1, 0, -1][i % 4];
    return { legs: this.still, bob: 0, pitch: 0, nod: 0.02 * k, trunk: [0.03 * k, 0.1 * k, 0.16 * k, 0.24 * k], ears: [0.15, 0.55, 0.2, 0.1][i % 4], tail: 0.25 * k, side: 0, kneel: 0 };
  },

  /* ---------------- which frame to show ---------------- */
  /* a fighting man in the game. Reads him only. walk: how far through a pair of steps (0 to 1) or null */
  unit(S, u, U, walk, ranged) {
    const since = u.swing === undefined ? 1e9 : S.t - u.swing;
    if (!ranged) {
      if (since < 0.13) return ['attack', 4];
      if (since < 0.27) return ['attack', 5];
      if (walk !== null) return ['walk', (walk * this.CLIPS.walk) | 0];
      if (since < 0.42) return ['attack', 6];
      if (since < 0.55) return ['attack', 7];
      if (since < U.cd + 0.7) return ['attack', u.cd > 0 && u.cd < 0.4 ? (u.cd > 0.27 ? 1 : u.cd > 0.13 ? 2 : 3) : 0];
      return null;
    }
    if (since < 0.16) return ['attack', 4];
    if (walk !== null) return ['walk', (walk * this.CLIPS.walk) | 0];
    if (since < 0.42) return ['attack', 5];
    if (since < U.cd + 0.7) {
      const draw = U.powder ? 0.95 : 0.6;
      if (u.cd > 0 && u.cd < draw) return ['attack', u.cd > draw * 0.66 ? 1 : u.cd > draw * 0.33 ? 2 : 3];
      /* loading again: the rod goes up and down, or a new arrow comes from the quiver */
      if (since < U.cd - draw) return ['attack', U.powder ? 6 + (((S.t * 4 + u.id) | 0) & 1) : since < (U.cd - draw + 0.42) / 2 ? 6 : 7];
      return ['attack', 0];
    }
    return null;
  },
};
if (typeof module !== 'undefined') module.exports = Motion;
