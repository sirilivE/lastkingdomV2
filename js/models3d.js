'use strict';
/* Every solid thing in the game, built from code. One tile is 40 units, feet are at y = 0,
   the front of a model is +Z. Each function adds triangles to a Shape. */
const Models = {
  /* ---------------- roofs and walls ---------------- */
  /* eaves w x d at height y, ridge along x */
  hip(m, x, y, z, w, d, rise, col, col2) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, r = Math.max(1, (w - d) / 2), y1 = y + rise;
    const a = [x0, y, z0], b = [x1, y, z0], c = [x1, y, z1], e = [x0, y, z1], p = [x - r, y1, z], q = [x + r, y1, z], dark = col2 || col;
    m.quad(e, c, q, p, col).quad(b, a, p, q, dark).tri(c, b, q, dark).tri(a, e, p, col);
    m.quad(a, b, c, e, '#4a3018');
    m.rod(p, q, 1.6, 1.6, '#6b4418', 4);
    /* the ribs of the thatch or tiles, and the eave board */
    const lerp = (u, v, k) => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k + 0.5, u[2] + (v[2] - u[2]) * k];
    const n = Math.max(3, Math.round(w / 9));
    for (let i = 1; i < n; i++) { m.rod(lerp(e, c, i / n), lerp(p, q, i / n), 0.55, 0.55, '#6e4a1e', 3); m.rod(lerp(a, b, i / n), lerp(p, q, i / n), 0.55, 0.55, '#6e4a1e', 3); }
    for (const [u, v] of [[a, b], [b, c], [c, e], [e, a]]) m.rod(u, v, 1.1, 1.1, '#5a3a16', 4);
  },
  /* the two-pitched Kandyan roof */
  kandyan(m, x, y, z, w, d, rise, col, col2) {
    const inw = w * 0.66, ind = d * 0.6, h = rise * 0.36;
    const O = [[x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2]];
    const I = [[x - inw / 2, y + h, z - ind / 2], [x + inw / 2, y + h, z - ind / 2], [x + inw / 2, y + h, z + ind / 2], [x - inw / 2, y + h, z + ind / 2]];
    m.quad(O[3], O[2], I[2], I[3], col).quad(O[1], O[0], I[0], I[1], col2 || col).quad(O[2], O[1], I[1], I[2], col2 || col).quad(O[0], O[3], I[3], I[0], col);
    m.quad(O[0], O[1], O[2], O[3], '#4a3018');
    this.hip(m, x, y + h + 2, z, inw + 4, ind + 4, rise * 0.72, col, col2);
    m.box(x, y + h - 0.5, z, inw, 3, ind, '#7a5228');
  },
  pillars(m, x, y, z, w, d, h, col, nx, r) {
    for (let i = 0; i < nx; i++) { const px = x - w / 2 + w * i / (nx - 1); for (const pz of [z - d / 2, z + d / 2]) m.cyl(px, y, pz, r || 1.6, r || 1.6, h, col, 5); }
  },
  /* a white wall crested like clouds, round a square of half-size h */
  cloudWall(m, h, tall) {
    for (const side of [0, 1, 2, 3]) {
      m.push(0, 0, 0, side * Math.PI / 2);
      m.box(0, 0, h, h * 2 + 3, tall, 3, '#f3efe2');
      for (let x = -h + 4; x <= h - 4; x += 10) m.ball(x, tall, h, 4.8, 6, 1.7, '#f3efe2', 8, 0, true);
      m.pop();
    }
  },
  door(m, x, y, z, w, h) { m.box(x, y, z, w, h, 1.4, '#4a2a10').box(x, y + h, z, w + 3, 2, 2, '#caa04a'); },
  window_(m, x, y, z) { m.box(x, y, z, 6, 6, 1.2, '#2e1c0c').box(x, y - 1.5, z, 8, 1.4, 2, '#7a5228'); },

  /* ---------------- the furniture of a camp ---------------- */
  /* a fence of sharpened stakes from one point to another, bound by a rail */
  palisade(m, x0, z0, x1, z1, h) {
    const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 4.2));
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, tall = h * (0.88 + ((i * 7) % 5) * 0.05), col = ['#6e4c2a', '#7d5a32', '#5e3f22'][(i * 2) % 3];
      m.cyl(x, 0, z, 2, 1.8, tall, col, 5).rod([x, tall, z], [x, tall + 4, z], 1.8, 0.1, '#96744a', 5);
    }
    m.rod([x0, h * 0.62, z0], [x1, h * 0.62, z1], 0.9, 0.9, '#4a3018', 4);
  },
  /* a ridged tent of cloth, its mouth toward +x */
  tent(m, x, z, w, d, h, col, shade) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, a = [x0, 0.6, z0], b = [x1, 0.6, z0], c = [x1, 0.6, z1], e = [x0, 0.6, z1], p = [x0, h, z], q = [x1, h, z];
    m.quad(e, c, q, p, col).quad(b, a, p, q, shade).tri(c, b, q, shade).tri(a, e, p, col);
    m.tri([x1 + 0.3, 0.6, z + d * 0.24], [x1 + 0.3, 0.6, z - d * 0.24], [x1 + 0.3, h * 0.66, z], '#2e2014');
    m.rod([x0 - 2.4, h, z], [x1 + 2.4, h, z], 0.9, 0.9, '#5a3a1c', 5);
    for (const [u, way] of [[x0, -1], [x1, 1]]) m.rod([u, h - 1, z], [u + way * 8, 0, z], 0.25, 0.25, '#c8b890', 3);
  },
  barrel(m, x, z, k) { m.cyl(x, 0, z, 3.6 * k, 3.6 * k, 8.4 * k, '#7a5430', 9).cyl(x, 1.6 * k, z, 3.95 * k, 3.95 * k, 1, '#3a2a1a', 9).cyl(x, 5.8 * k, z, 3.95 * k, 3.95 * k, 1, '#3a2a1a', 9).cyl(x, 8.4 * k, z, 3.1 * k, 3.1 * k, 0.4, '#5a3a1c', 9); },
  crate(m, x, y, z, k) { m.box(x, y, z, 7.4 * k, 6 * k, 7.4 * k, '#8a6434').box(x, y + 6 * k, z, 7.8 * k, 0.8, 7.8 * k, '#6a4a24'); },
  sack(m, x, z, k) { m.ball(x, 3.4 * k, z, 4 * k, 3.6 * k, 3.6 * k, '#b89a66', 8, 2).ball(x, 7.4 * k, z, 1.3 * k, 1.4 * k, 1.3 * k, '#8a7044', 6); },

  /* one wee bissa at (x, z), k times the full size */
  bissa(m, x, z, k, steps) {
    const sides = 20, rows = 9, foot = 13, tall = 34, wide = (t) => 18 + 9.5 * Math.sin(3.14159 * (0.16 + 0.7 * t));
    const mud = ['#b9935e', '#ad8652'], band = '#6b4a28', cane = '#8a6434', ring = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
    m.push(x, 0, z, 0, 0, 0, k);
    for (let i = 0; i < 6; i++) { const a = i * 1.0472 + 0.3; m.cyl(Math.cos(a) * 17, 0, Math.sin(a) * 17, 5.2, 3.8, 9.6, '#8a877b', 7); }
    m.cyl(0, 9.4, 0, 21.5, 21.5, 2.2, '#6b4a28', 16).cyl(0, 11.6, 0, 23, 23, 1.8, '#7a5128', 16);
    /* the belly, coil on coil */
    for (let j = 0; j < rows; j++) m.cyl(0, foot + tall * j / rows, 0, wide(j / rows), wide((j + 1) / rows), tall / rows, mud[j % 2], sides);
    /* upright canes showing through the plaster, and the rope that binds them */
    for (let i = 0; i < 16; i++) { const a = i * 0.3927; for (let j = 0; j < rows; j += 1.5) { const t0 = j / rows, t1 = Math.min(1, (j + 1.5) / rows); m.rod(ring(a, wide(t0) + 0.15, foot + tall * t0), ring(a, wide(t1) + 0.15, foot + tall * t1), 0.42, 0.42, cane, 4); } }
    for (const t of [0.04, 0.36, 0.68, 0.96]) { const r = wide(t) + 0.55, y = foot + tall * t; for (let i = 0; i < sides; i++) m.rod(ring(i / sides * 6.2832, r, y), ring((i + 1) / sides * 6.2832, r, y), 0.85, 0.85, band, 5); }
    /* the little door high up, where a man reaches in */
    m.push(0, 0, 0, 0.55);
    const d = wide(0.62) + 0.5;
    m.box(0, foot + tall * 0.5, d - 0.6, 11, 11, 1.8, '#4a2e18').box(0, foot + tall * 0.5 + 1, d + 0.2, 8.6, 9, 1, '#8a5a2a').box(0, foot + tall * 0.5 + 10.6, d, 13, 1.6, 2.6, '#5a3a18');
    if (steps) {
      for (const sx of [-4.6, 4.6]) m.rod([sx, 0, d + 17], [sx, foot + tall * 0.52, d + 1.2], 1, 0.9, '#5a3a18', 5);
      for (let i = 1; i < 7; i++) { const t = i / 7; m.rod([-4.6, t * (foot + tall * 0.52), d + 17 - t * 15.8], [4.6, t * (foot + tall * 0.52), d + 17 - t * 15.8], 0.65, 0.65, '#6b4a28', 4); }
    }
    m.pop();
    /* the straw hat, wider than the belly, in two thatchings, tied at the top */
    const eave = foot + tall - 1.5;
    m.cyl(0, eave - 2.4, 0, 33.5, 26, 6.4, '#88703a', 22).cyl(0, eave + 3, 0, 29, 15, 13, '#a88a4a', 22).cyl(0, eave + 15, 0, 17, 2.4, 14, '#a88a4a', 18);
    m.cyl(0, eave + 28, 0, 3.6, 1, 8, '#88703a', 8).cyl(0, eave + 28.4, 0, 3.4, 3.4, 1.4, '#5a3a18', 8);
    for (let i = 0; i < 12; i++) { const a = i * 0.5236; m.rod(ring(a, 32.6, eave - 1.6), ring(a, 2.6, eave + 29), 0.45, 0.45, '#6e4a1e', 4); }
    m.pop();
  },

  /* ---------------- plants ---------------- */
  /* a colour made a little lighter, darker or yellower, so that no two trees of a kind match */
  shade(col, k, warm) {
    const c = Shape.rgb(col), out = [Math.min(1, c[0] * k * (1 + warm)), Math.min(1, c[1] * k), Math.min(1, c[2] * k * (1 - warm))];
    out.mat = c.mat;
    return out;
  },
  tree(m, kind, x, z, s, rand) {
    const k = 0.86 + rand() * 0.3, warm = (rand() - 0.4) * 0.16;
    const g = (col) => this.shade(col, k, warm);
    const at = (p) => [x + p[0] * s, p[1] * s, z + p[2] * s];
    const rod = (p, q, r0, r1, col, seg) => m.rod(at(p), at(q), r0 * s, r1 * s, col, seg || 5);
    const trunk = (r0, r1, h, col, bend) => rod([0, 0, 0], [bend || 0, h, 0], r0, r1, col);
    const ball = (dx, y, dz, rx, ry, col, seg) => m.ball(x + dx * s, y * s, z + dz * s, rx * s, ry * s, rx * s, col, seg || 8, 0);
    /* a crown: many small leaf masses set about a dome, none quite like the next */
    const crown = (cx, cy, cz, R, H, cols, n) => {
            for (let i = 0; i < n; i++) {
        const a = i * 2.39996 + rand() * 0.9, d = Math.sqrt((i + 0.3) / n) * R, up = (1 - (d / R) * (d / R)) * H;
        const size = R * (0.4 + rand() * 0.2);
        ball(cx + Math.cos(a) * d * 0.9, cy + up * 0.8 + (rand() - 0.5) * H * 0.35, cz + Math.sin(a) * d * 0.9, size, size * (0.68 + rand() * 0.14), g(cols[i % cols.length]), 6);
      }
    };
    const fronds = (cx, y, n, len, col, droop, wide) => {
      const leaf = g(col), dark = [leaf[0] * 0.76, leaf[1] * 0.76, leaf[2] * 0.8];
      dark.mat = Textures.GRASS;
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.283 + rand(), c = Math.cos(a), d = Math.sin(a), tip = [x + (cx + c * len) * s, (y - droop) * s, z + d * len * s], mid = [x + (cx + c * len * 0.5) * s, (y + 9) * s, z + d * len * 0.5 * s], top = [x + cx * s, y * s, z];
        const px = -d * wide * s, pz = c * wide * s;
        /* the rib arches up and over; leaflets hang from both sides of it */
        const rib = (u) => [0, 1, 2].map((q) => (1 - u) * (1 - u) * top[q] + 2 * u * (1 - u) * mid[q] + u * u * tip[q]);
        const N7 = 7;
        for (let j = 0; j < N7; j++) {
          const u = 0.1 + j / N7 * 0.86, p = rib(u), q = rib(u + 0.09), out = 1.35 * Math.sin(Math.PI * (0.18 + u * 0.8)), end = rib(Math.min(1.08, u + 0.2));
          for (const side of [-1, 1]) m.tri(p, q, [end[0] + px * side * out, end[1] - wide * 0.55 * s * out, end[2] + pz * side * out], side > 0 ? leaf : dark, 3);
          m.tri([p[0], p[1] + 0.8 * s, p[2]], [p[0], p[1] - 0.8 * s, p[2]], q, '#8a8a3a', 3);
        }
      }
    };
    const rings = (bend, h, r, col, n) => { for (let i = 1; i < n; i++) { const u = i / n; m.cyl(x + bend * u * u * s, h * u * s, z, (r - u * 0.9) * s, (r - u * 0.9) * s, 1.1 * s, col, 6); } };
    switch (kind) {
      case 'coconut': {
        const bend = 6 + rand() * 12, h = 70 + rand() * 18;
        rod([0, 0, 0], [bend * 0.25, h * 0.5, 0], 4, 3, '#8a6a44'); rod([bend * 0.25, h * 0.5, 0], [bend, h, 0], 3, 2.3, '#927250');
        rings(bend, h, 4.2, '#6e5236', 9);
        fronds(bend, h, 9, 36, '#4f9a3a', 14, 7); fronds(bend, h - 3, 3, 22, '#a89040', 24, 4);
        const nut = rand() < 0.4 ? '#e8a020' : '#6f8a2a';
        for (let i = 0; i < 3; i++) ball(bend + Math.cos(i * 2.1) * 4, h - 4 - i, Math.sin(i * 2.1) * 4, 2.8, 3.4, nut, 6);
        break;
      }
      case 'areca':
        trunk(2.1, 1.7, 68, '#a8a67e'); rings(0, 68, 2.6, '#8a8868', 8);
        rod([0, 66, 0], [0, 76, 0], 2.2, 1.4, '#6a9a44');
        fronds(0, 76, 6, 21, '#3f8a34', 6, 4); ball(0, 63, 3, 3.5, 5, '#e2782b', 6); break;
      case 'kithul':
        trunk(5, 4, 60, '#6b5238'); fronds(0, 62, 9, 31, '#2f7a3a', 16, 10); fronds(0, 52, 5, 22, '#296a34', 12, 9);
        for (let i = 0; i < 3; i++) rod([Math.cos(i * 2.3) * 5, 57 - i * 3, Math.sin(i * 2.3) * 5], [Math.cos(i * 2.3) * 8, 32 - i * 4, Math.sin(i * 2.3) * 8], 1.6, 0.4, '#b08a40', 4);
        break;
      case 'tala': {
        /* the talipot: a great fan of a tree, and now and then the one plume of flower it bears before it dies */
        trunk(6.2, 4.2, 66, '#8a7a62'); rings(0, 66, 6.4, '#6e604a', 7);
        const leaf = g('#5c8c3a'), dark = g('#45702c');
        for (let i = 0; i < 10; i++) {
          const a = i * 2.39996 + rand(), up = 68 + (i % 3) * 7, out = 17 - (i % 3) * 3, c = [Math.cos(a) * out, up, Math.sin(a) * out];
          rod([0, 66, 0], c, 1.1, 0.8, '#7a8a48', 4);
          for (let j = -4; j <= 4; j++) { const t = a + j * 0.27, q = a + (j + 0.8) * 0.27; m.tri(at(c), at([c[0] + Math.cos(t) * 17, up - 5 + Math.abs(j) * -1.2, c[2] + Math.sin(t) * 17]), at([c[0] + Math.cos(q) * 13, up - 2, c[2] + Math.sin(q) * 13]), j & 1 ? leaf : dark, 3); }
        }
        if (rand() < 0.3) for (let i = 0; i < 26; i++) { const u = i / 26, a = i * 2.4, r = (1 - u) * 15 + 2; rod([0, 74 + u * 30, 0], [Math.cos(a) * r, 82 + u * 28, Math.sin(a) * r], 0.7, 0.25, '#f0e6b4', 3); }
        break;
      }
      case 'bamboo':
        for (let i = 0; i < 9; i++) {
          const a = i * 2.39996, r = 2 + rand() * 6, lean = 9 + rand() * 17, h = 46 + rand() * 26, col = i % 3 ? '#a8a83e' : '#84982e';
          const p = [Math.cos(a) * r, 0, Math.sin(a) * r], mid = [Math.cos(a) * (r + lean * 0.3), h * 0.7, Math.sin(a) * (r + lean * 0.3)], tip = [Math.cos(a) * (r + lean), h, Math.sin(a) * (r + lean)];
          rod(p, mid, 1.3, 1, col, 4); rod(mid, tip, 1, 0.4, col, 4);
          const leaf = g('#7aa63a');
          for (let j = 0; j < 8; j++) { const t = a + j * 1.7, u = j / 8, q = [mid[0] + (tip[0] - mid[0]) * u, mid[1] + (tip[1] - mid[1]) * u, mid[2] + (tip[2] - mid[2]) * u]; m.tri(at(q), at([q[0] + Math.cos(t) * 11, q[1] - 2, q[2] + Math.sin(t) * 11]), at([q[0] + Math.cos(t + 0.5) * 6, q[1] + 2, q[2] + Math.sin(t + 0.5) * 6]), leaf, 3); }
        }
        break;
      case 'jak':
        trunk(6, 4.6, 30, '#5f4326'); rod([0, 22, 0], [-11, 38, 5], 3, 1.8, '#5f4326'); rod([0, 24, 0], [11, 40, -4], 2.8, 1.6, '#5f4326');
        crown(0, 36, 0, 22, 20, ['#2c6b30', '#377c38', '#245a28', '#43863a'], 11);
        ball(4, 20, 5, 3.4, 5, '#a9b83a', 5); ball(-5, 14, 3, 2.8, 4.2, '#96a832', 5); break;
      case 'mango':
        trunk(4.6, 3.4, 24, '#5f4326'); rod([0, 18, 0], [8, 32, 4], 2.4, 1.4, '#5f4326');
        crown(0, 30, 0, 19, 22, ['#2f7434', '#3a8240', '#27642c', '#5a8a34'], 10);
        for (let i = 0; i < 3; i++) ball(Math.cos(i * 2.2 + 1) * 15, 28 + i * 2, Math.sin(i * 2.2 + 1) * 15, 1.9, 2.6, i ? '#f2b134' : '#e07a2a', 5);
        break;
      case 'na': {
        /* ironwood: tiered, and the young leaves come out red */
        trunk(4.5, 3, 50, '#6e5136');
        const tiers = [[30, 15, 6], [42, 12, 5], [53, 9, 4], [63, 5, 2]];
        for (const [y, R, n] of tiers) crown(0, y - 4, 0, R, 6, ['#2f6a3a', '#27582f', '#3a7442'], n);
        for (let i = 0; i < 9; i++) { const a = i * 2.39996, y = 36 + (i % 4) * 8, r = 14 - (i % 4) * 2.6; ball(Math.cos(a) * r, y, Math.sin(a) * r, 4.2, 3.4, g(i % 2 ? '#a8503a' : '#b06a42'), 5); }
        break;
      }
      case 'bo': {
        trunk(9, 6, 28, '#7a6a52');
        for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4; rod([Math.cos(a) * 9, 0, Math.sin(a) * 9], [Math.cos(a) * 3, 16, Math.sin(a) * 3], 2, 1.2, '#6e5e48', 4); rod([0, 24, 0], [Math.cos(a) * 17, 42, Math.sin(a) * 17], 3, 1.4, '#7a6a52'); }
        crown(0, 40, 0, 31, 23, ['#4c8c3c', '#62a04a', '#3f7c34', '#74a84e'], 17);
        break;
      }
      case 'kumbuk':
        trunk(6.4, 4.5, 36, '#c9bfa8'); rod([0, 26, 0], [-12, 46, 4], 3, 1.6, '#c9bfa8'); rod([0, 28, 0], [13, 48, -6], 2.8, 1.5, '#bfb49c'); rod([0, 34, 0], [2, 54, 8], 2.2, 1.2, '#c9bfa8');
        crown(0, 46, 0, 24, 13, ['#5d9a4c', '#6faa58', '#4d8840', '#82b462'], 11); break;
      case 'ehela':
        trunk(3.6, 2.6, 34, '#6b5238'); rod([0, 26, 0], [-8, 40, 4], 1.8, 1, '#6b5238');
        crown(0, 36, 0, 16, 12, ['#5c9440', '#74a84a'], 7);
        for (let i = 0; i < 16; i++) { const a = i * 2.39996, r = 6 + (i % 4) * 3.6, y = 40 + (i % 3) * 3; rod([Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a) * r * 1.06, y - 13 - (i % 5) * 2.4, Math.sin(a) * r * 1.06], 2.6, 0.5, i % 3 ? '#ffd829' : '#f2b81c', 4); }
        break;
      case 'erabadu':
        /* the coral tree in flower, nearly bare of leaf */
        trunk(4.6, 3.2, 26, '#7a6650');
        for (let i = 0; i < 5; i++) {
          const a = i * 1.257 + rand(), r = 12 + rand() * 7, tip = [Math.cos(a) * r, 40 + rand() * 15, Math.sin(a) * r];
          rod([0, 22, 0], tip, 2.2, 0.8, '#7a6650', 4);
          for (let j = 0; j < 4; j++) ball(tip[0] + rand() * 7 - 3.5, tip[1] + rand() * 6 - 2, tip[2] + rand() * 7 - 3.5, 2.8, 2.2, j % 3 ? '#d8362a' : '#ef6a24', 5);
        }
        crown(0, 34, 0, 11, 8, ['#5a9040'], 3);
        break;
      case 'thorn': {
        /* the flat-headed thorn of the dry country */
        const lean = rand() * 14 - 7;
        rod([0, 0, 0], [lean * 0.5, 22, 0], 3.6, 2.4, '#5c4a34'); rod([lean * 0.5, 22, 0], [lean - 12, 39, 4], 2, 1, '#5c4a34'); rod([lean * 0.5, 20, 0], [lean + 13, 38, -5], 2, 1, '#5c4a34'); rod([lean * 0.5, 24, 0], [lean + 1, 43, 8], 1.6, 0.9, '#5c4a34');
        for (let i = 0; i < 9; i++) { const a = i * 2.39996 + rand(), r = Math.sqrt((i + 0.4) / 9) * 22; ball(lean + Math.cos(a) * r, 41 + rand() * 5, Math.sin(a) * r, 10 + rand() * 4, 3.4, g(['#6f7c34', '#8a8c3a', '#586a2c'][i % 3]), 6); }
        break;
      }
      case 'rathmal': {
        /* the hill rhododendron: a twisted trunk and heads of red flower */
        rod([0, 0, 0], [4, 17, 2], 4.4, 3, '#4e382a'); rod([4, 17, 2], [-4, 32, -2], 3, 2, '#4e382a'); rod([4, 17, 2], [12, 30, 5], 2.2, 1.2, '#4e382a');
        crown(0, 30, 0, 16, 15, ['#2c5232', '#386040', '#24462a'], 8);
        for (let i = 0; i < 14; i++) { const a = i * 2.39996 + rand(), r = 4 + Math.sqrt(rand()) * 14, y = 34 + (1 - (r / 19) * (r / 19)) * 17; ball(Math.cos(a) * r, y, Math.sin(a) * r, 3.4, 2.8, i % 4 ? '#e02038' : '#ff5a68', 5); }
        break;
      }
      case 'dead': {
        /* burnt to the bole */
        const h = 30 + rand() * 24;
        rod([0, 0, 0], [2, h, 0], 4.2, 1.8, '#1f1a16');
        for (let i = 0; i < 4; i++) { const a = i * 1.7 + rand() * 2, y = h * (0.42 + i * 0.15), r = 9 + rand() * 11; rod([1, y, 0], [Math.cos(a) * r, y + 9 + rand() * 9, Math.sin(a) * r], 1.6, 0.3, i % 2 ? '#2a2320' : '#3a302a', 4); }
        ball(2, h, 0, 2, 2.6, '#4a2818', 4);
        break;
      }
      case 'treefern':
        trunk(2.8, 2.2, 24, '#54382a'); fronds(0, 25, 9, 19, '#4c9038', 9, 5.5); break;
      case 'banana': {
        for (let i = 0; i < 3; i++) {
          const ox = i ? Math.cos(i * 2.6) * 8 : 0, oz = i ? Math.sin(i * 2.6) * 8 : 0, h = i ? 14 + i * 3 : 24;
          rod([ox, 0, oz], [ox, h, oz], 2.8, 2.2, '#8fae4a');
          const leaf = g('#62b040'), under = g('#4c9434');
          for (let j = 0; j < 5; j++) {
            const a = j * 1.257 + i + rand(), c = Math.cos(a), d = Math.sin(a), base = [ox, h, oz], mid = [ox + c * 10, h + 9, oz + d * 10], tip = [ox + c * 21, h + 1, oz + d * 21];
            m.tri(at(base), at([mid[0] - d * 5, mid[1], mid[2] + c * 5]), at(tip), leaf, 3); m.tri(at(base), at(tip), at([mid[0] + d * 5, mid[1] - 1, mid[2] - c * 5]), under, 3);
          }
        }
        ball(4, 17, 3, 3, 5.4, '#d9c23a', 6); ball(5.4, 11, 4, 1.7, 2.8, '#8a2a4a', 5);
        break;
      }
      default: trunk(3, 2.5, 18, '#5f4326'); crown(0, 22, 0, 14, 14, ['#3f7a34', '#4c8a3c'], 6);
    }
  },
  /* the small trees of far hillsides: heads of leaf, spires, and here and there a palm */
  farTree(m, x, y, z, s, col) {
    const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453, pick = h - Math.floor(h);
    if (pick < 0.62) {
      const rx = 13 * s * (0.8 + pick), c = this.shade(col, 0.9 + pick * 0.4, pick * 0.1);
      c.mat = Textures.LEAF;
      m.ball(x, y + 15 * s, z, rx, rx * 0.85, rx, c, 5);
    } else if (pick < 0.94) m.rod([x, y, z], [x, y + 36 * s, z], (pick < 0.62 ? 13 : 10) * s, 0.3, col, 5);
    else {
      m.rod([x, y, z], [x + 3 * s, y + 38 * s, z], 2 * s, 1.4 * s, '#8a7a5a', 4);
      for (let i = 0; i < 5; i++) { const a = i * 1.257 + pick * 6, c = Math.cos(a), d = Math.sin(a); m.tri([x + 3 * s, y + 39 * s, z], [x + (3 + c * 15) * s, y + 33 * s, z + d * 15 * s], [x + (3 + c * 8 - d * 4) * s, y + 42 * s, z + (d * 8 + c * 4) * s], '#5a9a3a', 3); }
    }
  },
  rock(m, x, y, z, s) {
    const stone = (cx, cz, r, h, turn, col, top) => {
      const ring = (k, up) => [0, 1, 2, 3, 4, 5].map((i) => { const a = i / 6 * 6.2832 + turn, q = r * k * (0.8 + ((i * 37 + turn * 91) % 5) * 0.09); return [cx + Math.cos(a) * q, y + up, cz + Math.sin(a) * q]; });
      const low = ring(1, -1), mid = ring(0.82, h * 0.62), peak = [cx + r * 0.12, y + h, cz - r * 0.1];
      for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; m.quad(low[j], low[i], mid[i], mid[j], col); m.tri(mid[j], mid[i], peak, top); }
    };
    stone(x, z, 17 * s, 20 * s, x * 0.07, '#6d6a60', '#827e71');
    stone(x + 12 * s, z + 9 * s, 9 * s, 10 * s, z * 0.05, '#615f56', '#76726a');
    stone(x - 11 * s, z + 7 * s, 7 * s, 8 * s, 1.3, '#747066', '#8a8679');
    m.ball(x - 2 * s, y + 15 * s, z - 2 * s, 7 * s, 2.6 * s, 6 * s, '#64893c', 5);
  },

  /* ---------------- buildings ---------------- */
  /* a clump of tall rushes: thin blades, bent at the tip */
  rushes(m, x, y, z, rand, n, tall) {
    for (let i = 0; i < n; i++) {
      const bx = x + rand() * 7 - 3.5, bz = z + rand() * 7 - 3.5, h = (tall || 13) * (0.55 + rand() * 0.6), lx = rand() * 8 - 4, lz = rand() * 8 - 4, col = ['#4f7a2a', '#6a9030', '#5c8a2c', '#86a238'][i % 4];
      m.rod([bx, y, bz], [bx + lx * 0.35, y + h * 0.7, bz + lz * 0.35], 0.55, 0.4, col, 3).rod([bx + lx * 0.35, y + h * 0.7, bz + lz * 0.35], [bx + lx, y + h, bz + lz], 0.4, 0.05, col, 3);
    }
  },
  /* round leaves lying flat on the water, each with its one slit */
  lilyPads(m, x, y, z, rand, n) {
    for (let i = 0; i < n; i++) {
      const px = x + rand() * 16 - 8, pz = z + rand() * 16 - 8, size = 2.6 + rand() * 2.2, turn = rand() * 6.28, col = ['#6cae3a', '#58983a', '#80b844'][i % 3], h = y + 0.25 + (i % 3) * 0.08;
      for (let k = 0; k < 8; k++) { const a = turn + 0.4 + k * 0.69, b = a + 0.69; m.tri([px, h, pz], [px + Math.cos(b) * size, h, pz + Math.sin(b) * size], [px + Math.cos(a) * size, h, pz + Math.sin(a) * size], col, 2); }
    }
  },
  /* weed in a green skin of small leaves */
  duckweed(m, x, y, z, rand, n) {
    for (let i = 0; i < n; i++) { const a = rand() * 6.28, q = rand() * rand() * 9; m.cyl(x + Math.cos(a) * q * 1.3, y, z + Math.sin(a) * q, 0.9, 0.9, 0.3, i % 2 ? '#5f8e2a' : '#77a232', 5, 1); }
  },
  /* a log floating, with little turtles sunning on its back */
  turtleLog(m, x, y, z, turn, len, rand) {
    m.push(x, y, z, turn);
    m.rod([-len / 2, 0.6, 0], [len / 2, 0.9, 0], 2.3, 2.1, '#7a5128', 9).ball(-len / 2, 0.6, 0, 0.7, 2.3, 2.3, '#a86a40', 6).ball(len / 2, 0.9, 0, 0.7, 2.1, 2.1, '#a86a40', 6);
    for (let i = 0; i < 3; i++) {
      const tx = -len * 0.3 + i * len * 0.27 + rand() * 2, side = rand() < 0.5 ? -1 : 1;
      m.ball(tx, 3.6, 0, 2.3, 1.3, 1.8, i % 2 ? '#5f7030' : '#4c5c2a', 7).ball(tx, 3.2, 0, 2.7, 0.5, 2.1, '#8a7a3a', 7).ball(tx + side * 2.8, 3.8, 0, 0.9, 0.75, 0.75, '#6a7a34', 5);
    }
    m.pop();
  },

  building(m, type, v, rand) {
    const tile = '#a64e30', tile2 = '#853b24', thatch = '#a88a4a', thatch2 = '#88703a', white = '#f1ead8', mud = '#c99a6a', wood = '#7a5128', stone = '#a8a294';
    const soil = (s, col) => m.box(0, 0, 0, s, 1.2, s, col);
    switch (type) {
      case 'palace': {
        if (v === 'walauwa') { this.walauwa(m); break; }
        this.maligawa(m, v === 'octagon');
        break;
      }
      case 'house': {
        m.box(0, 0, 0, 34, 4, 30, '#8a6a48');
        const wall = v === 'b' ? white : mud;
        m.box(0, 4, 0, 27, 17, 22, wall).box(0, 4, 0, 27.6, 5, 22.6, '#a85e34');
        this.door(m, -3, 4, 11.4, 7, 12); this.window_(m, 8, 11, 11.4); m.box(13.8, 11, 0, 1.2, 6, 6, '#2e1c0c');
        this.pillars(m, 0, 4, 2, 32, 24, 17, wood, 3, 1.2);
        if (v === 'b') this.hip(m, 0, 21, 0, 40, 34, 15, tile, tile2); else this.hip(m, 0, 21, 0, 40, 34, 18, thatch, thatch2);
        if (v === 'a') { m.push(17, 0, -12); this.tree(m, 'banana', 0, 0, 0.8, rand); m.pop(); }
        else if (v === 'b') for (const [x, q] of [[11, 3.4], [16, 2.6]]) m.ball(x, q, 17, q, q, q, '#a8572c', 6).cyl(x, q * 1.7, 17, q * 0.55, q * 0.7, 1.6, '#5a2a14', 6);
        else { m.push(-17, 0, -13); this.tree(m, 'areca', 0, 0, 0.62, rand); m.pop(); }
        break;
      }
      case 'paddy': {
        const dry = v === 'dry', ripe = v === 'ripe', young = v === 'young';
        /* the mud, and the water standing on it with the sky lying in it */
        m.box(0, 0, 0, 72, 0.6, 72, dry ? '#a8845c' : ripe ? '#7a6030' : '#584830');
        if (!dry && !ripe) m.box(0, 0.6, 0, 70, 0.5, 70, young ? '#5f98a8' : '#4c7a72', 1);
        if (dry) for (let i = 0; i < 16; i++) m.box(rand() * 60 - 30, 0.65, rand() * 60 - 30, rand() < 0.5 ? 14 : 0.8, 0.15, rand() < 0.5 ? 0.8 : 12, '#6e5030');
        /* the bunds, earth with grass along the top; one across the middle parts the field in two steps */
        for (const k of [-35, 35]) m.box(k, 0, 0, 5, 3.6, 75, '#8a6842').box(k, 3.6, 0, 5.6, 0.9, 75.6, '#6c8a32').box(0, 0, k, 75, 3.6, 5, '#8a6842').box(0, 3.6, k, 75.6, 0.9, 5.6, '#6c8a32');
        m.box(0, 0, 0, 66, 2.4, 2.8, '#80603c').box(0, 2.4, 0, 66, 0.7, 3.2, '#739236');
        for (let i = 0; i < 90; i++) { const u = rand() * 72 - 36, k = [-35, 35, 0][i % 3] + rand() * 3 - 1.5, q = i % 2, px = q ? u : k, pz = q ? k : u, py = Math.abs(k) < 8 ? 3 : 4.4; m.tri([px - 0.7, py, pz], [px + 0.7, py, pz], [px + rand() * 3 - 1.5, py + 2 + rand() * 3, pz + rand() * 3 - 1.5], i % 5 ? '#7ea238' : '#a9a44c', 3); }
        /* the plants, set out in rows */
        const col = ripe ? ['#e8c44c', '#d6a436', '#f0d266'] : young ? ['#a2dc5a', '#86c844', '#b4e470'] : dry ? ['#c9b260', '#b49a4c', '#d6c274'] : ['#72b832', '#90c83c', '#62a62c'], h = ripe ? 10 : young ? 7 : dry ? 5.5 : 9;
        for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
          const x = i * 5.1 + rand() * 0.8 - 0.4, z = j * 5.1 + (j < 0 ? -0.8 : j > 0 ? 0.8 : 0) + rand() * 1.4 - 0.7;
          if (j === 0) continue;
          for (let b = 0; b < (young ? 3 : 4); b++) { const a = b * 1.7 + rand() * 1.2, lean = ripe ? 3 : 2; m.tri([x - 1.05, 0.8, z], [x + 1.05, 0.8, z], [x + Math.cos(a) * lean, h * (0.75 + rand() * 0.45), z + Math.sin(a) * lean], col[(b + (i & 1)) % 3], 3); }
          if (ripe && (i + j) % 2 === 0) { const a = rand() * 6.3, hx = x + Math.cos(a) * 2.8, hz = z + Math.sin(a) * 2.8; m.tri([hx - 0.9, h * 0.95, hz], [hx + 0.9, h * 0.95, hz], [hx + Math.cos(a) * 1.4, h * 0.66, hz + Math.sin(a) * 1.4], '#f4da7a', 3); }
        }
        break;
      }
      case 'granary': {
        /* the old wee bissa: a great round bin of woven cane, plastered with mud, set on stones to keep out
           damp and rats, under a pointed hat of straw; a smaller one beside it, and the paddy going in */
        soil(74, '#a08a5c');
        this.bissa(m, -12, -7, 1, true);
        this.bissa(m, 28, 6, 0.5, false);
        for (const [x, z, k] of [[-33, 19, 1], [-28, 27, 0.86], [-36, 29, 0.8]]) { m.ball(x, 6 * k, z, 6.4 * k, 7.6 * k, 5.4 * k, '#b89a68', 10).cyl(x, 12 * k, z, 2.2 * k, 3 * k, 3.4 * k, '#a58a5e', 8).cyl(x, 12.2 * k, z, 2.5 * k, 2.5 * k, 0.9, '#5a3a18', 8); }
        /* a winnowing tray and an open basket heaped with grain */
        m.cyl(-17, 0, 35, 8.4, 9.8, 1.6, '#9a8262', 14).ball(-17, 1.6, 35, 6.4, 2, 5.4, '#c9a352', 10);
        m.cyl(-3, 0, 37, 4.4, 6, 6.6, '#8a6a4a', 12).ball(-3, 6.6, 37, 5.4, 2.6, 5.4, '#c9a352', 10);
        break;
      }
      case 'woodcutter': {
        soil(38, '#9a8250');
        this.pillars(m, -6, 0, -7, 20, 16, 17, wood, 2, 1.4); this.hip(m, -6, 17, -7, 30, 26, 12, thatch, thatch2);
        for (let i = 0; i < 4; i++) m.rod([-16, 3, 6 + i * 4], [6, 3, 6 + i * 4], 2.4, 2.4, i % 2 ? '#b37a3c' : '#96602c', 6);
        for (let i = 0; i < 3; i++) m.rod([-14, 7, 8 + i * 4], [4, 7, 8 + i * 4], 2.4, 2.4, '#a86e34', 6);
        m.cyl(13, 0, 8, 5, 4.4, 7, '#7a4a22', 7).cyl(13, 7, 8, 4.4, 4.4, 0.6, '#d9b47a', 7).rod([13, 7, 8], [18, 17, 8], 0.8, 0.8, '#5a3a18', 4).box(13.4, 7, 8, 5, 3, 1.6, '#c8ced6');
        break;
      }
      case 'quarry': {
        soil(38, '#8c8068');
        for (let i = 0; i < 3; i++) m.box(-4 - i * 3, i * 6, -12 + i * 1, 30 - i * 7, 6, 14 - i * 3, i % 2 ? '#6c675c' : '#837d70');
        for (const [x, z, s] of [[-10, 8, 6], [-2, 13, 5], [-9, 15, 4]]) m.box(x, 0, z, s, s * 0.7, s, '#918b7c');
        m.rod([6, 0, 4], [12, 30, 8], 1.3, 1.1, wood, 4).rod([18, 0, 4], [12, 30, 8], 1.3, 1.1, wood, 4).rod([12, 0, 16], [12, 30, 8], 1.3, 1.1, wood, 4);
        m.rod([12, 30, 8], [12, 13, 8], 0.35, 0.35, '#e8dcb0', 3).box(12, 7, 8, 8, 6, 8, '#97917f');
        break;
      }
      case 'furnace': {
        soil(38, '#8a6a4a');
        m.cyl(-2, 0, -4, 12, 9, 16, '#a4542f', 9).cyl(-2, 16, -4, 9, 5, 14, '#8e4426', 9).cyl(-2, 30, -4, 5.6, 5.6, 3, '#5a2a14', 9);
        m.box(-2, 2, 7.4, 8, 8, 2, '#ff9a2a', 2).box(-2, 30, -4, 6, 2.6, 6, '#ffb84a', 2);
        for (let i = 0; i < 8; i++) m.ball(10 + (i % 3) * 4, 2 + (i > 4 ? 3 : 0), 6 + (i % 4) * 3, 3.4, 2.8, 3.4, i % 2 ? '#8e3f2a' : '#a4542f', 5);
        m.box(-17, 0, 6, 8, 5, 6, '#6b4320').rod([-14, 4, 5], [-8, 4, 0], 1.6, 0.8, '#3a2a1c', 5);
        break;
      }
      case 'smithy': {
        soil(38, '#8a7a62');
        this.pillars(m, -3, 0, 0, 26, 22, 18, wood, 2, 1.5); this.hip(m, -3, 18, 0, 36, 32, 11, '#5f4a3a', '#4a382c');
        m.box(10, 0, -9, 11, 13, 11, '#8a857a').box(10, 13, -9, 7, 28, 7, '#77736a').box(10, 41, -9, 9, 3, 9, '#5f5b54').box(10, 6, -3, 7, 5, 1.4, '#ff8a1c', 2);
        m.box(-5, 0, 7, 4, 7, 4, '#5a3a1c').box(-5, 7, 7, 13, 3.4, 5.4, '#4a4e58').rod([-13, 9, 7], [-17, 9, 7], 1.4, 0.3, '#4a4e58', 5);
        for (let i = 0; i < 4; i++) m.rod([-16 + i * 4, 2, -12], [-16 + i * 4, 16, -12], 0.7, 0.7, i % 2 ? '#c8ced6' : '#8a9098', 4);
        break;
      }
      case 'store': {
        /* a paved yard, open to the sky, with posts, a rail at the back and the royal flag */
        soil(78, '#a3967a');
        for (let i = -2; i <= 1; i++) for (let j = -2; j <= 1; j++) if ((i + j) & 1) m.box(i * 19 + 9.5, 1.2, j * 19 + 9.5, 18, 0.4, 18, '#90846a');
        for (const [x, z] of [[-38, -38], [38, -38], [-38, 38], [38, 38]]) m.cyl(x, 0, z, 2.2, 1.9, 17, wood, 6).ball(x, 18, z, 2.4, 2, 2.4, '#d8a62e', 5);
        m.box(0, 10, -38, 76, 1.8, 1.6, wood).box(-38, 10, 0, 1.6, 1.8, 76, wood);
        m.cyl(-38, 17, -38, 0.9, 0.9, 34, '#e0d8c2', 5).box(-29, 40, -38, 17, 11, 0.8, '#8a1f1f').box(-29, 43.5, -37.4, 8, 4, 0.5, '#e8b83a');
        this.barrel(m, -30, 31, 1); this.barrel(m, -22, 34, 0.9); this.crate(m, 24, 0, 32, 1); this.crate(m, 32, 0, 30, 0.85); this.crate(m, 26, 6.8, 31, 0.7); this.sack(m, -13, 33, 1); this.sack(m, 14, 35, 0.9);
        break;
      }
      case 'canal': {
        /* the variant says whether it runs ('w') or is dry ('d'), then which sides it joins: 1 north, 2 east, 4 south, 8 west */
        const mask = v ? +v.slice(1) : 10, runs = v[0] !== 'd';
        const water = runs ? '#2f93bd' : '#9c7a52', flag = runs ? 1 : 0, grass = '#5f9236', soil = '#8a6238', lining = '#a8a193';
        /* an earth bank seen in section: lined at the water's edge, a grassed crest, then down to the ground */
        const bank = (ax, az, bx, bz, nx, nz) => {
          if (nx * (bz - az) - nz * (bx - ax) < 0) { [ax, bx] = [bx, ax]; [az, bz] = [bz, az]; }
          const at = (x, z, d, y) => [x + nx * d, y, z + nz * d];
          const cut = [[9, 0.6, lining], [11.5, 6, grass], [15.5, 6, soil], [20, 0.2]];
          for (let i = 0; i < 3; i++) {
            const [d0, y0, c] = cut[i], [d1, y1] = cut[i + 1];
            m.quad(at(ax, az, d1, y1), at(ax, az, d0, y0), at(bx, bz, d0, y0), at(bx, bz, d1, y1), c);
          }
        };
        const pool = (x, z, w, d) => m.quad([x - w / 2, 2.4, z + d / 2], [x + w / 2, 2.4, z + d / 2], [x + w / 2, 2.4, z - d / 2], [x - w / 2, 2.4, z - d / 2], water, flag);
        pool(0, 0, 18, 18);
        [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dz], i) => {
          const px = -dz, pz = dx;
          if (mask & (1 << i)) {
            pool(dx * 14.5, dz * 14.5, dx ? 11 : 18, dz ? 11 : 18);
            for (const k of [-1, 1]) bank(dx * 9, dz * 9, dx * 20, dz * 20, px * k, pz * k);
          } else bank(-px * 12, -pz * 12, px * 12, pz * 12, dx, dz);
        });
        for (const x of [-13.5, 13.5]) for (const z of [-13.5, 13.5]) m.box(x, 0, z, 4.5, 5.9, 4.5, grass);
        for (let i = 0; i < 5; i++) {
          const x = (rand() < 0.5 ? -1 : 1) * (14 + rand() * 4), z = rand() * 30 - 15;
          m.tri([x - 1.4, 4, z], [x + 1.4, 4, z], [x + rand() * 3 - 1.5, 10 + rand() * 3, z], '#7fae3e', 3);
        }
        if (!runs) for (let i = 0; i < 4; i++) m.box(rand() * 12 - 6, 2.45, rand() * 12 - 6, rand() < 0.5 ? 9 : 0.9, 0.2, rand() < 0.5 ? 0.9 : 8, '#6a4c2e');
        break;
      }
      case 'tank': {
        /* a village tank as water and earth make it: a bank of red earth, rushes and lily leaves at its edge, old
           logs afloat. No stone and no mortar, and the middle left open. The variant is how full it is */
        const lvl = v === '' ? 3 : +v, N2 = 36;
        const soft = (q) => Math.sign(q) * Math.pow(Math.abs(q), 0.6);
        const wob = Array.from({ length: N2 }, (_, i) => { const a = i / N2 * 6.2832; return 1 + 0.05 * Math.sin(a * 3 + 1.3) + 0.035 * Math.sin(a * 7 + 0.4) + (rand() - 0.5) * 0.05; });
        const at = (r, k, i) => { const a = i / N2 * 6.2832, q = r * (1 + (wob[(i + N2) % N2] - 1) * k); return [q * soft(Math.cos(a)), q * soft(Math.sin(a))]; };
        const ring = (r, y, k) => wob.map((w, i) => { const [x, z] = at(r, k === undefined ? 1 : k, i); return [x, y, z]; });
        const band = (out, inn, col, flag) => { for (let i = 0; i < N2; i++) { const j = (i + 1) % N2; m.quad(out[i], inn[i], inn[j], out[j], col, flag); } };
        const fill = (rim, col, flag) => { const c = [0, rim[0][1], 0]; for (let i = 0; i < N2; i++) m.tri(c, rim[(i + 1) % N2], rim[i], col, flag); };
        band(ring(61, 0.2, 0.4), ring(55, 7), '#57822f');
        band(ring(55, 7), ring(50.5, 8, 1.3), '#64903a');
        band(ring(50.5, 8, 1.3), ring(46, 5.4, 1.6), '#a86a40');
        band(ring(46, 5.4, 1.6), ring(39, 1, 1.6), '#8a5030');
        /* the earth of the bank is broken and lumpy */
        for (let i = 0; i < 90; i++) { const k = Math.floor(rand() * N2), t = rand(), [x, z] = at(49 - t * 8, 1.5, k); m.ball(x + rand() * 3 - 1.5, 6.8 - t * 5, z + rand() * 3 - 1.5, 1 + rand() * 1.8, 0.7 + rand(), 1 + rand() * 1.8, ['#a86a40', '#9a5c36', '#8a5030'][i % 3], 4); }
        fill(ring(39, 1, 1.6), lvl ? '#4f5c46' : '#a8895e');
        const h = lvl ? 1 + lvl * 1.5 : 1.2, r = 39 + (h - 1) * 7 / 4.4;
        if (lvl) {
          /* paler over the shallows, a deeper blue in the middle, one passing into the other */
          const blues = ['#457a8c', '#3d758f', '#357092', '#2f6a92', '#2a6490', '#265e8e', '#22588b'];
          blues.forEach((col, i) => { if (i < 6) band(ring(r * (1 - i * 0.09), h, 1.6 - i * 0.12), ring(r * (0.91 - i * 0.09), h, 1.48 - i * 0.12), col, 1); else fill(ring(r * 0.46, h, 0.88), col, 1); });
          for (const [k, n] of [[21, 5], [27, 4], [6, 3], [13, 3]]) { const [x, z] = at(r * 0.78, 1.3, k); this.lilyPads(m, x, h, z, rand, n); }
          for (const k of [23, 11]) { const [x, z] = at(r * 0.84, 1.3, k); this.duckweed(m, x, h, z, rand, 26); }
        } else for (let i = 0; i < 18; i++) m.box(rand() * 56 - 28, 1.15, rand() * 56 - 28, rand() < 0.5 ? 15 : 1.2, 0.2, rand() < 0.5 ? 1.2 : 13, '#6e5538');
        /* two logs lie off the far bank */
        this.turtleLog(m, -10, h, -23, 0.25, 26, rand);
        this.turtleLog(m, 17, h, -13, 1.75, 19, rand);
        /* rushes in clumps along the water's edge, thickest on the far side, and rank grass on the bank */
        for (const [k, n] of [[19, 12], [22, 16], [24, 9], [26, 11], [29, 14], [31, 8], [15, 10], [9, 7], [3, 9]]) { const [x, z] = at(r - 0.5, 1.6, k); this.rushes(m, x, h - 0.5, z, rand, n, k > 14 ? 15 : 9); }
        for (let i = 0; i < 26; i++) { const [x, z] = at(51 + rand() * 7, 1, Math.floor(rand() * N2)); this.rushes(m, x, 7, z, rand, 3, 5); }
        /* egrets on the bank, and shade trees at the corners out of the way of the water */
        for (const [x, z] of [[-55, 12], [30, -53]]) { m.ball(x, 13, z, 3.2, 2.8, 4.4, '#fbfaf4', 6).rod([x, 14, z + 3], [x, 20, z + 5], 0.9, 0.6, '#fbfaf4', 4).rod([x, 20, z + 5], [x, 19, z + 9], 0.5, 0.1, '#e8a22a', 4); for (const dx of [-1.2, 1.2]) m.rod([x + dx, 7, z], [x + dx, 12, z], 0.3, 0.3, '#3a3226', 3); }
        this.tree(m, 'kumbuk', -53, -53, 0.52, rand);
        this.tree(m, 'coconut', -55, 48, 0.5, rand);
        break;
      }
      case 'fletcher': {
        /* bows seasoning under the eaves, bundles of staves, a shaving horse */
        soil(36, '#8a7a62');
        for (const [x, z] of [[-14, -13], [14, -13], [-14, 2], [14, 2]]) m.cyl(x, 1, z, 1.3, 1.1, 19, wood, 5);
        this.hip(m, 0, 20, -5.5, 37, 25, 11, thatch, thatch2);
        m.rod([-13, 17, 3], [13, 17, 3], 0.7, 0.7, wood, 4);
        for (const x of [-10, -4, 2, 8]) { const pts = []; for (let i = 0; i <= 6; i++) { const a = -1.3 + i * 0.433; pts.push([x + Math.cos(a) * 3 - 1.4, 10.5 + Math.sin(a) * 6.6, 3.4]); } for (let i = 0; i < 6; i++) m.rod(pts[i], pts[i + 1], 0.6, 0.6, '#c08a48', 4); m.rod(pts[0], pts[6], 0.18, 0.18, '#f4f4ee', 3); }
        for (let i = 0; i < 7; i++) m.rod([9 + rand() * 4, 1, -9 + i], [13 + rand() * 2, 22, -12 + i * 0.6], 0.55, 0.45, '#d8b070', 4);
        m.box(-6, 1, 11, 14, 3, 4, '#6b4a28').box(-10, 4, 11, 3, 3, 4, '#6b4a28').rod([-12, 8, 11], [3, 5, 11], 0.6, 0.6, '#d8b070', 4);
        for (let i = 0; i < 6; i++) m.rod([8 + i * 1.2, 1, 12], [10 + i * 1.2, 1.6, 4], 0.3, 0.3, '#f4e2b0', 3);
        break;
      }
      case 'swordsmith': {
        /* a tiled forge with its fire, the anvil, a quenching trough and new blades in a rack */
        soil(38, '#7a6a56');
        for (const [x, z] of [[-15, -14], [13, -14], [-15, 3], [13, 3]]) m.box(x, 1, z, 3, 19, 3, '#8a857a');
        this.hip(m, -1, 20, -5.5, 38, 27, 12, tile, tile2);
        m.box(-8, 1, -9, 12, 9, 10, '#77736a').box(-8, 10, -9, 8, 1.6, 6, '#ff7a1a', 2).rod([-8, 11.6, -9], [-8, 17, -9], 2.6, 0.2, '#ffb02a', 5, 2);
        m.box(-8, 24, -12, 6, 20, 6, '#77736a').box(-8, 44, -12, 8, 2.6, 8, '#5f5b54');
        m.box(3, 1, 7, 4.5, 6.5, 4.5, '#5a3a1c').box(3, 7.5, 7, 12, 3, 5, '#4a4e58').rod([-3, 9.4, 7], [-7, 9.4, 7], 1.3, 0.3, '#4a4e58', 5);
        m.rod([0, 11.4, 5], [8, 11.4, 9], 0.7, 0.15, '#e8edf4', 4);
        m.box(-12, 1, 11, 9, 4, 6, '#5a3a1c').box(-12, 4.4, 11, 7.4, 0.8, 4.4, '#6ea0b4', 1);
        m.rod([9, 12, -10], [9, 12, 6], 0.8, 0.8, wood, 4);
        for (let i = 0; i < 6; i++) { const z = -8 + i * 2.6; m.rod([13, 1, z], [10, 15, z], 0.75, 0.2, '#dfe6ee', 4).box(12.4, 3, z, 1, 0.9, 3, '#e2b33a'); }
        break;
      }
      case 'gunsmith': {
        /* a long walled shed: barrels on trestles, muskets racked, a boring bench */
        soil(38, '#80705a');
        m.box(0, 1, -10, 32, 17, 9, '#b08a62').box(0, 1, -10, 32.6, 4, 9.6, '#8a5a34');
        this.door(m, -9, 1, -5.3, 7, 11); this.window_(m, 7, 8, -5.3);
        for (const x of [-15, 15]) m.cyl(x, 1, 5, 1.3, 1.1, 18, wood, 5);
        this.hip(m, 0, 18, -3.5, 40, 27, 12, '#5f4a3a', '#4a382c');
        for (const x of [-10, -2]) { m.rod([x, 1, 5], [x + 2, 7, 8], 0.8, 0.8, wood, 4).rod([x + 4, 1, 11], [x + 2, 7, 8], 0.8, 0.8, wood, 4); }
        for (let i = 0; i < 3; i++) m.rod([-13, 7.6 + i * 0.3, 6 + i * 2], [5, 7.6 + i * 0.3, 6 + i * 2], 0.75, 0.75, '#8a929c', 5);
        m.rod([7, 10, 0], [16, 10, 0], 0.7, 0.7, wood, 4);
        for (let i = 0; i < 4; i++) { const x = 8 + i * 2.6; m.rod([x, 1, 4], [x, 7, 1.6], 1.4, 1, '#6b4426', 5).rod([x, 7, 1.6], [x, 18, -2.6], 0.6, 0.55, '#8a929c', 4); }
        m.box(9, 1, 11, 9, 5, 6, '#6b4a28').box(9, 6, 11, 7, 2, 3, '#4a4e58');
        break;
      }
      case 'hunter': {
        /* a jungle lean-to: a hide pegged out to dry, meat on the smoking rack, antlers over the door */
        soil(36, '#8a7450');
        for (const [x, z, h] of [[-12, -13, 14], [10, -13, 14], [-12, 1, 20], [10, 1, 20]]) m.cyl(x, 1, z, 1.2, 1, h, wood, 5);
        m.quad([-16, 22, 5], [14, 22, 5], [14, 14, -17], [-16, 14, -17], thatch).quad([-16, 14, -17], [14, 14, -17], [14, 22, 5], [-16, 22, 5], thatch2);
        for (let x = -13; x <= 11; x += 6) m.rod([x, 22.5, 5], [x, 14.5, -17], 0.6, 0.6, '#6e4a1e', 3);
        m.box(-1, 1, -12, 20, 11, 1.4, mud);
        for (const k of [-1, 1]) m.rod([-1 + k, 20, 2.4], [-1 + k * 6, 26, 2.4], 0.6, 0.2, '#e8dcc0', 4).rod([-1 + k * 4, 24, 2.4], [-1 + k * 3, 28, 2.4], 0.4, 0.1, '#e8dcc0', 4);
        for (const [x, z] of [[-17, 6], [-17, 15]]) m.cyl(x, 1, z, 0.8, 0.8, 16, wood, 4);
        m.rod([-17, 16, 5], [-17, 16, 16], 0.6, 0.6, wood, 4);
        for (let i = 0; i < 5; i++) m.box(-17, 9 - (i % 2), 6.5 + i * 2.1, 0.8, 7 + (i % 2), 1.4, i % 2 ? '#8e2f20' : '#a8442c');
        for (const x of [3, 16]) m.cyl(x, 1, 13, 0.8, 0.8, 17, wood, 4);
        m.rod([3, 17, 13], [16, 17, 13], 0.6, 0.6, wood, 4);
        m.quad([4.4, 15.6, 13], [14.6, 15.6, 13], [13.4, 4.4, 13], [5.6, 4.4, 13], '#9a6a3a').quad([5.6, 4.4, 12.9], [13.4, 4.4, 12.9], [14.6, 15.6, 12.9], [4.4, 15.6, 12.9], '#b3854a');
        m.rod([13, 1, -2], [10, 27, -4], 0.6, 0.5, '#8a6434', 4).rod([10, 27, -4], [9.4, 32, -4.5], 1.3, 0.1, '#dfe4ea', 4);
        this.fire(m, -5, 11);
        break;
      }
      case 'cottonfield': {
        /* rows of cotton bushes bursting white */
        soil(76, '#8a623c');
        for (let i = -3; i <= 3; i++) {
          m.box(i * 10, 1.2, 0, 3.4, 0.6, 70, '#6e4a2c');
          for (let j = -3; j <= 3; j++) {
            const x = i * 10 + rand() * 3 - 1.5, z = j * 10 + rand() * 4 - 2, h = 5 + rand() * 4;
            m.rod([x, 1, z], [x, h, z], 0.5, 0.4, '#6b5238', 3).ball(x, h - 0.6, z, 3.4, 2.8, 3.4, '#4f7a34', 6);
            for (let q = 0; q < 4; q++) { const a = q * 1.7 + rand(); m.ball(x + Math.cos(a) * 2.8, h + rand() * 2.4, z + Math.sin(a) * 2.8, 1.35, 1.25, 1.35, '#fbf8f0', 5); }
          }
        }
        m.cyl(32, 1, -32, 0.9, 0.9, 20, wood, 4).rod([24, 17, -32], [40, 17, -32], 0.7, 0.7, wood, 4).ball(32, 23, -32, 3, 3.4, 3, '#c9ad76', 6).box(32, 11, -32, 7, 9, 3, '#8a3a2a');
        break;
      }
      case 'loom': {
        /* an open shed with the handloom in it and dyed lengths hung out to dry */
        soil(38, '#9a8262');
        for (const [x, z] of [[-15, -15], [11, -15], [-15, 3], [11, 3]]) m.cyl(x, 1, z, 1.3, 1.1, 20, wood, 5);
        this.hip(m, -2, 21, -6, 36, 27, 12, thatch, thatch2);
        for (const [x, z] of [[-10, -11], [6, -11], [-10, 0], [6, 0]]) m.box(x, 1, z, 1.6, 11, 1.6, '#6b4a28');
        for (const z of [-11, 0]) m.rod([-10, 12, z], [6, 12, z], 1, 1, '#8a6434', 4);
        for (let x = -9; x <= 5; x += 1.6) m.rod([x, 12.4, -11], [x, 9.4, 0], 0.22, 0.22, '#f4efe0', 3);
        m.rod([-10, 9, 0.4], [6, 9, 0.4], 1.7, 1.7, '#e8e0cc', 7).box(-2, 13, -5, 17, 1, 2, '#7a5228');
        m.cyl(-10, 1, 7, 3.6, 4.6, 4.4, '#a8864a', 8).ball(-10, 6, 7, 3.4, 2.4, 3.4, '#fbf8f0', 7);
        for (const x of [-2, 17]) m.cyl(x, 1, 13, 0.8, 0.8, 19, wood, 4);
        m.rod([-2, 19, 13], [17, 19, 13], 0.3, 0.3, '#d9cba0', 3);
        for (const [x, c] of [[1.4, '#a8302a'], [7.4, '#2f5d8c'], [13.4, '#e2a42c']]) m.box(x, 8, 13, 5, 11, 0.5, c, 4).box(x, 8, 13.1, 5, 1.6, 0.5, '#f4efe0', 4);
        break;
      }
      case 'fishery': {
        /* a hut on the bank, an outrigger canoe, nets drying and the catch */
        soil(36, '#bda97c');
        for (const [x, z] of [[-11, -14], [9, -14], [-11, 1], [9, 1]]) m.cyl(x, 1, z, 1.3, 1.1, 18, wood, 5);
        this.hip(m, -1, 19, -6.500, 29, 23, 12, thatch, thatch2);
        m.box(3, 2, 13, 24, 4.4, 5.500, '#6e4424').rod([-9, 4, 13], [-15, 7, 13], 2.4, 0.3, '#6e4424', 5).rod([15, 4, 13], [21, 7, 13], 2.4, 0.3, '#6e4424', 5);
        m.rod([-7, 3, 5], [13, 3, 5], 1.2, 1.2, '#8a5a30', 5);
        for (const x of [-3, 9]) m.rod([x, 6.500, 13], [x, 4, 5], 0.6, 0.6, '#5a3a20', 4);
        for (const z of [9, -5]) m.cyl(-16.500, 1, z, 0.7, 0.7, 18, wood, 4);
        m.rod([-16.500, 19, 9], [-16.500, 19, -5], 0.5, 0.5, wood, 3);
        for (let i = 0; i < 6; i++) m.rod([-16.500, 19, 9 - i * 2.6], [-16.500, 5, 10.500 - i * 2.6], 0.3, 0.3, '#ddd7c0', 3);
        m.cyl(12, 1, -4, 4, 5, 6, '#a8743a', 8);
        for (let i = 0; i < 4; i++) m.ball(9.500 + i * 1.7, 8, -5 + (i % 2) * 2.5, 1.3, 0.9, 3.2, '#b9d8ea', 5);
        break;
      }
      case 'polwatta': {
        /* pale sand, three tall palms heavy with gold king coconuts, and the day's pick in a heap */
        soil(76, '#d2b77a');
        for (const [x, z, k] of [[-24, -20, 0.92], [14, -22, 0.8], [-22, 18, 0.74]]) {
          this.tree(m, 'coconut', x, z, k, rand);
          for (let q = 0; q < 7; q++) { const a = q * 0.9; m.ball(x + (9 + Math.cos(a) * 6) * k, (73 - (q % 2) * 5) * k, z + Math.sin(a) * 6 * k, 4.2 * k, 4.8 * k, 4.2 * k, '#f5a814', 5); }
        }
        for (let row = 0; row < 3; row++) for (let i = 0; i < 3 - row; i++) for (let j = 0; j < 3 - row; j++) m.ball(10 + i * 9 + row * 4.500, 4 + row * 6.500, 10 + j * 9 + row * 4.500, 5, 4.600, 5, (i + j + row) % 3 ? '#8a5a30' : '#7ba33a', 6);
        break;
      }
      case 'mill': {
        /* the quern stones for kurakkan, and the mortar and pestle of every village yard */
        soil(36, '#9a8262');
        for (const [x, z] of [[-15, -15], [15, -15], [-15, 3], [15, 3]]) m.cyl(x, 0, z, 1.4, 1.2, 20, wood, 5);
        this.hip(m, 0, 20, -6, 38, 26, 12, thatch, thatch2);
        m.cyl(-6, 1, -6, 8, 8, 4, '#8f8b80', 9).cyl(-6, 5, -6, 7, 7, 3.4, '#aaa598', 9).cyl(-2, 8.4, -6, 0.9, 0.9, 5, wood, 4);
        m.cyl(9, 1, 8, 4.2, 5.4, 9, '#7a5128', 8).rod([9, 8, 8], [12, 30, 6], 1.3, 1.3, '#5a3a20', 5);
        for (const [x, z, c] of [[8, -8, '#a9503a'], [13, -3, '#d8b394'], [-13, 10, '#a9503a']]) m.ball(x, 4, z, 3.8, 4.2, 3.8, c, 6).ball(x, 8.4, z, 1.3, 1.5, 1.3, '#6b4a28', 4);
        break;
      }
      case 'sekkuwa': {
        /* the trodden ring and the great mortar; the beam and the bullock are drawn on top, as they walk round */
        soil(76, '#9a7a50');
        m.cyl(0, 1.2, 0, 31, 31, 0.5, '#7c5c38', 16).cyl(0, 1.7, 0, 18, 18, 0.5, '#9a7a50', 16);
        m.cyl(0, 1, 0, 11, 9, 16, '#6e4a26', 10).cyl(0, 16, 0, 9, 9, 1.4, '#3f2a16', 10).cyl(0, 15, 0, 3.4, 2.8, 22, '#8a6034', 7);
        for (const [x, z] of [[29, -30], [33, -23], [24, -34], [-30, 30]]) m.cyl(x, 1, z, 2.8, 2.8, 6, '#e8b92e', 7).cyl(x, 7, z, 1.1, 1.1, 2.6, '#f2d268', 6);
        for (const [x, z] of [[-30, -28], [-24, -31], [-31, -20]]) m.ball(x, 3.4, z, 3.6, 3.4, 3.6, '#8a5a30', 5);
        break;
      }
      /* the part of the oil press that turns */
      case 'sekkubeam': {
        m.rod([0, 30, 0], [30, 17, 0], 1.6, 1.6, '#8a6034', 6).rod([30, 17, 0], [30, 11, 6], 0.8, 0.8, '#5a3a20', 4);
        const hide = '#c9a27a', dark = '#8a6248';
        m.box(27, 9, 0, 9, 9, 19, hide).box(27, 13, 12, 6.5, 7, 7, hide).box(27, 18, 8, 5, 3.4, 5, dark);
        for (const x of [24, 30]) for (const z of [-7, 7]) m.box(x, 1, z, 2.2, 8.4, 2.4, dark);
        for (const x of [24.6, 29.4]) m.rod([x, 19, 13], [x + (x < 27 ? -2.4 : 2.4), 24, 13], 0.9, 0.2, '#f1ead8', 4);
        break;
      }
      case 'chena': {
        /* black burnt ground, rust-gold heads of kurakkan and a watch hut on stilts in one corner */
        soil(76, '#6e472c');
        for (let i = 0; i < 9; i++) m.box(rand() * 56 - 28, 1.2, rand() * 56 - 28, 9 + rand() * 9, 0.3, 7 + rand() * 9, '#2b1d14');
        for (let i = 0; i < 16; i++) { const x = rand() * 68 - 34, z = rand() * 68 - 34; if (i < 6) m.cyl(x, 0, z, 2.8, 2.4, 6 + rand() * 6, '#1c130d', 5); else m.ball(x, 1, z, 2.4, 1.6, 2.4, '#4a3828', 4); }
        for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
          if (i > 0 && j > 0) continue;
          const x = i * 9.6 + rand() * 4 - 2, z = j * 9.6 + rand() * 4 - 2, h = 10 + rand() * 5;
          m.tri([x - 0.9, 0, z], [x + 0.9, 0, z], [x + rand() * 2 - 1, h, z], '#a3a83c', 3);
          for (let q = 0; q < 4; q++) { const a = q * 1.6 + rand(); m.tri([x - 1.2, h, z], [x + 1.2, h, z], [x + Math.cos(a) * 5, h + 4, z + Math.sin(a) * 5], '#d06a22', 3); }
        }
        for (const [dx, dz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) m.cyl(20 + dx, 0, 20 + dz, 1.2, 1.2, 24, wood, 4);
        m.box(20, 17, 20, 22, 2, 22, wood);
        m.tri([8, 24, 8], [32, 24, 8], [20, 37, 20], '#c2a255').tri([32, 24, 8], [32, 24, 32], [20, 37, 20], '#b39446').tri([32, 24, 32], [8, 24, 32], [20, 37, 20], '#c2a255').tri([8, 24, 32], [8, 24, 8], [20, 37, 20], '#b39446');
        break;
      }
      case 'vegplot': {
        /* black raised beds of big bright vegetables, and a snake-gourd pandal at the back */
        soil(36, '#4e3420');
        for (const z of [1, 12]) m.box(0, 1, z, 32, 2.4, 7, '#33200f');
        for (let i = -2; i <= 2; i++) {
          const x = i * 6.6;
          m.ball(x, 5, 0, 3.2, 2.8, 3.2, i % 2 ? '#3f8c32' : '#5aa63c', 5).ball(x + 0.8, 5.4, 3.4, 1.9, 3.2, 1.9, i % 2 ? '#8a2ab0' : '#e02a1a', 5);
        }
        for (const x of [-11, 1, 12]) m.ball(x, 4.8, 12, 4.8, 3.6, 4.8, '#f58c10', 6).cyl(x, 8, 12, 0.7, 0.5, 2.4, '#3f6a1e', 4);
        for (const x of [-16, 16]) for (const z of [-16, -6]) m.cyl(x, 0, z, 1, 1, 18, '#c99a52', 4);
        for (const z of [-16, -11, -6]) m.box(0, 18, z, 33, 0.9, 0.9, '#c99a52');
        for (let i = 0; i < 11; i++) m.ball(rand() * 28 - 14, 19.8, -16 + rand() * 10, 4.2, 1.4, 3.6, rand() < 0.5 ? '#4f9a36' : '#72bc44', 5, 2);
        for (const x of [-11, -4, 3, 10]) m.rod([x, 18, -10], [x + 1.4, 6, -9], 1.5, 1.1, '#c8ea86', 5);
        for (const k of [-17, 17]) for (const t of [0, 17]) m.cyl(k, 0, t, 0.7, 0.7, 7, wood, 4);
        break;
      }
      case 'kos': {
        /* dark leaf litter, heavy round trees with great fruit on the trunks, and picked jak below */
        soil(76, '#575021');
        for (const [x, z, s] of [[-18, -18, 1.02], [20, -14, 0.84], [-17, 20, 0.78]]) {
          this.tree(m, 'jak', x, z, s, rand);
          for (const [dx, y, dz] of [[7, 12, 3], [-6, 19, 5], [2, 8, 8], [8, 21, -3]]) m.ball(x + dx * s, y * s, z + dz * s, 4.8 * s, 7 * s, 4.8 * s, '#ccd030', 6);
        }
        for (const [x, z] of [[12, 13], [26, 15], [15, 27]]) m.ball(x, 5.500, z, 6, 5.500, 8, '#bcc436', 6);
        /* one is cut open, showing the gold pods */
        m.ball(29, 2.600, 30, 8, 2.400, 8, '#e6e48a', 8);
        for (let q = 0; q < 7; q++) { const a = q * 0.9; m.ball(29 + Math.cos(a) * 4.200, 5.400, 30 + Math.sin(a) * 4.200, 2.200, 1.800, 2.200, '#f7ac12', 5); }
        break;
      }
      case 'garden': {
        soil(76, v === 'pepper' ? '#7a5f3a' : v === 'cardamom' ? '#5f4a26' : '#a4603a');
        for (const k of [-38, 38]) { for (let t = -38; t <= 38; t += 12.6) { m.cyl(k, 0, t, 0.9, 0.9, 8, wood, 4); m.cyl(t, 0, k, 0.9, 0.9, 8, wood, 4); } m.box(k, 5, 0, 1, 1, 77, wood).box(0, 5, k, 77, 1, 1, wood); }
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
          const x = i * 24 + rand() * 4 - 2, z = j * 24 + rand() * 4 - 2;
          if (v === 'pepper' || v === 'cardamom') { if (!i && !j) continue; }
          if (v === 'pepper') {
            /* vines up whitened posts, strung with red and green spikes */
            m.cyl(x, 0, z, 1.6, 1.4, 34, '#e2dac2', 5);
            for (let q = 0; q < 4; q++) m.ball(x + rand() * 3 - 1.500, 7 + q * 6.500, z + rand() * 3 - 1.500, 6 - q * 0.8, 4, 6 - q * 0.8, q % 2 ? '#2f6a24' : '#42822a', 6);
            for (let q = 0; q < 7; q++) { const a = q * 0.95, y = 9 + rand() * 18; m.rod([x + Math.cos(a) * 6, y, z + Math.sin(a) * 6], [x + Math.cos(a) * 6.500, y - 6, z + Math.sin(a) * 6.500], 1.2, 0.7, q % 2 ? '#d83018' : '#9ac83a', 4); }
          } else if (v === 'cardamom') {
            /* broad lime-green clumps with pale pods at the foot */
            for (let q = 0; q < 8; q++) { const a = q * 0.8 + rand(), h = 14 + rand() * 9; m.tri([x - 4, 0, z], [x + 4, 0, z], [x + Math.cos(a) * 11, h, z + Math.sin(a) * 11], q % 2 ? '#8fd04a' : '#b4e266', 3); }
            for (let q = 0; q < 4; q++) m.ball(x + Math.cos(q * 1.6) * 6, 2.600, z + Math.sin(q * 1.6) * 6, 2.200, 2, 2.200, '#e6f59a', 4);
          } else {
            /* pole-straight areca with great orange bunches */
            this.tree(m, 'areca', x, z, 0.68, rand);
            for (let q = 0; q < 5; q++) { const a = q * 1.25; m.ball(x + Math.cos(a) * 3.600, 44 - (q % 2) * 3, z + Math.sin(a) * 3.600, 2.800, 3.400, 2.800, '#ff8a14', 5); }
          }
        }
        /* the crop spread on a mat to dry, in the middle */
        if (v === 'pepper' || v === 'cardamom') {
          m.box(0, 1.2, 0, 23, 0.8, 23, v === 'pepper' ? '#e4cf94' : '#a8743a');
          for (let q = 0; q < 42; q++) m.ball(rand() * 19 - 9.500, 2.600, rand() * 19 - 9.500, 1.3, 1.1, 1.3, v === 'pepper' ? '#1e140c' : '#d4ee7a', 4);
        }
        break;
      }
      case 'madige': {
        soil(76, '#a58a5e');
        this.pillars(m, -12, 0, -14, 40, 28, 22, wood, 3, 1.8); this.kandyan(m, -12, 22, -14, 58, 46, 24, thatch, thatch2);
        for (const [x, z, yaw, col] of [[16, 14, 0.5, '#8a5a34'], [-10, 22, -0.3, '#e8e0d0']]) { m.push(x, 0, z, yaw); this.bullock(m, col, true); m.pop(); }
        for (const [x, z] of [[-30, 4], [-22, 8], [-28, 12]]) m.ball(x, 4, z, 5, 4.6, 5, '#c9ad76', 6).ball(x, 9, z, 1.6, 2, 1.6, '#8a7048', 4);
        break;
      }
      case 'ambalama': {
        m.box(0, 0, 0, 38, 3, 34, '#b9a27e').box(0, 3, 0, 32, 3, 28, '#cfc0a0');
        this.pillars(m, 0, 6, 0, 26, 22, 17, '#6b4320', 3, 1.8);
        for (const z of [-11, 11]) m.box(0, 21, z, 30, 2.4, 2, '#8a5a2a');
        this.kandyan(m, 0, 23, 0, 44, 40, 20, tile, tile2);
        m.cyl(17, 0, 17, 3, 3.6, 6, '#8a857a', 7);
        break;
      }
      case 'vihara': {
        m.box(0, 0, 0, 78, 3, 78, '#d6cdb2');
        m.push(-12, 0, -14); m.cyl(0, 3, 0, 24, 24, 4, '#e9e2d0', 14).cyl(0, 7, 0, 21, 21, 4, '#f4efe2', 14).ball(0, 11, 0, 18, 22, 18, '#fbf7ec', 14, 0, true).box(0, 32, 0, 11, 7, 11, '#efe6cf').box(0, 34, 0, 12, 1.4, 12, '#c9952f').cyl(0, 39, 0, 4.4, 0.6, 18, '#f2c33d', 8).ball(0, 58, 0, 2, 3, 2, '#fff0a8', 6, 2); m.pop();
        m.box(14, 3, 18, 34, 17, 24, white); this.door(m, 14, 3, 30.4, 8, 13); for (const x of [2, 26]) this.window_(m, x, 9, 30.4);
        this.kandyan(m, 14, 20, 18, 46, 36, 20, tile, tile2);
        m.push(24, 0, -20); this.tree(m, 'bo', 0, 0, 0.78, rand); for (let i = 0; i < 4; i++) { m.push(0, 0, 0, i * Math.PI / 2); m.box(0, 3, 13, 27, 8, 1.4, '#f3efe2'); m.pop(); } m.pop();
        break;
      }
      case 'devale': {
        m.box(0, 0, 0, 76, 4, 70, '#c9bfa4');
        this.cloudWall(m, 34, 7);
        m.box(0, 4, -4, 46, 22, 34, '#a8342a').box(0, 4, -4, 47, 4, 35, '#f1ead8');
        this.door(m, 0, 4, 13.6, 10, 16); for (const x of [-16, 16]) m.box(x, 10, 13.4, 3, 16, 2, '#f2c84a');
        this.kandyan(m, 0, 26, -4, 64, 52, 32, '#9c3a22', '#7c2c18');
        m.cyl(0, 56, -4, 1.6, 1, 9, '#f2c84a', 5).ball(0, 66, -4, 2.2, 3, 2.2, '#ffe9a0', 6, 2);
        ['#e2b33a', '#2a6fd6', '#f4f1e8', '#e0662a'].forEach((col, i) => { const x = -27 + i * 18; m.cyl(x, 4, 28, 0.9, 0.9, 30, wood, 4).box(x + 5, 26, 28, 9, 8, 0.6, col, 4); });
        break;
      }
      case 'barracks': {
        /* 1: a mud and thatch muster hall. 2: white walls, tiles and a yard wall. 3: two storeys, gate towers, a gun */
        const lvl = Number(v) || 1, base = lvl > 1 ? 8 : 4;
        const r1 = lvl > 1 ? tile : thatch, r2 = lvl > 1 ? tile2 : thatch2;
        soil(76, lvl > 1 ? '#b8ac92' : '#a5895c');
        m.box(0, 1, -12, 62, base - 1, 36, stone);
        if (lvl > 1) m.box(0, base, -12, 64, 1.2, 38, '#e4dcc4');
        m.box(0, base, -18, 56, 19, 22, lvl > 1 ? white : mud);
        this.pillars(m, 0, base, -10, 56, 30, 19, lvl > 1 ? '#8e2f20' : wood, 5, lvl > 1 ? 2.1 : 1.6); this.door(m, 0, base, -6.6, 10, 15);
        if (lvl < 3) this.kandyan(m, 0, base + 19, -12, 74, 50, 24, r1, r2);
        else {
          this.kandyan(m, 0, base + 19, -12, 76, 52, 18, r1, r2);
          m.box(0, base + 24, -14, 42, 18, 24, white);
          for (const x of [-15, -5, 5, 15]) this.window_(m, x, base + 31, -1.8);
          this.kandyan(m, 0, base + 42, -14, 56, 38, 20, r1, r2);
          m.cyl(0, base + 60, -14, 1.6, 0.3, 11, '#f2c84a', 6).ball(0, base + 66, -14, 2.6, 2.6, 2.6, '#f2c84a', 6);
        }
        for (let i = 0; i < 4 + lvl; i++) { const x = 8 + i * 4; m.rod([x, 0, 24], [x, 30, 20], 0.7, 0.7, wood, 4).rod([x, 30, 20], [x, 37, 19], 1.6, 0.1, '#dfe4ea', 4); }
        m.box(8 + (3 + lvl) * 2, 14, 23, (3 + lvl) * 4 + 6, 1.4, 1.4, wood);
        m.cyl(-24, 0, 22, 6, 7.6, 11, '#8a4a20', 8).cyl(-24, 11, 22, 7.6, 7.6, 1, '#e8d8b0', 8);
        m.cyl(-34, 0, 8, 1.1, 1.1, 46, wood, 5).flag(-33.4, 34, 8, 19, 11, 1);
        if (lvl < 3) { this.palisade(m, -38, -37, 38, -37, 13); this.palisade(m, -38, -33, -38, 30, 13); this.palisade(m, 38, -33, 38, -8, 13); this.barrel(m, -28, 32, 1); this.crate(m, -19, 0, 33, 0.9); this.sack(m, 32, 6, 1); }
        if (lvl > 1) {
          /* shields along the front and a stone wall round the yard */
          for (const x of [-21, -12, 12, 21]) m.ball(x, base + 10, -5.6, 3.8, 3.8, 1.4, '#c9a13b', 8).ball(x, base + 10, -4.4, 1.3, 1.3, 1, '#8a1f1f', 6);
          for (const x of [-25, 25]) m.box(x, 1, 37, 26, 8, 3.4, stone).box(x, 9, 37, 26.6, 1.8, 4.6, '#e4dcc4');
          for (const x of [-37.500, 37.500]) m.box(x, 1, 2, 3.4, 8, 70, stone).box(x, 9, 2, 4.6, 1.8, 70.600, '#e4dcc4');
        }
        if (lvl > 2) {
          for (const x of [-35, 35]) {
            m.box(x, 1, 34, 10, 30, 10, stone).box(x, 31, 34, 13, 2.4, 13, '#e4dcc4');
            this.hip(m, x, 33.400, 34, 18, 18, 11, tile, tile2);
            m.cyl(x, 43, 34, 0.7, 0.7, 20, wood, 4).flag(x - Math.sign(x) * 0.5, 53, 34, 15, 9, -Math.sign(x));
          }
          m.rod([-12, 7, 15], [-12, 9.500, 32], 3, 2.2, '#2e2e30', 8);
          for (const x of [-16.500, -7.500]) m.ball(x, 5, 19, 1.4, 5.500, 5.500, '#4a2c14', 8);
        }
        break;
      }
      case 'armory': {
        /* a thick-walled weapon store with racks before it; v is "level,how full" */
        const [l, f] = String(v || '').split(','), lvl = Number(l) || 1, fill = f === undefined ? 2 : Number(f);
        soil(76, lvl > 1 ? '#a89c82' : '#968867');
        m.box(0, 1, -12, 64, 5, 40, stone);
        m.box(0, 6, -16, 54, 24, 28, lvl > 1 ? white : mud).box(0, 6, -16, 56, 7, 30, '#8f897b');
        this.door(m, 0, 6, -0.8, 13, 18);
        for (const x of [-19, 19]) { this.window_(m, x, 18, -1.4); for (const k of [-1.6, 1.6]) m.box(x + k, 18, -0.6, 0.7, 6, 0.7, '#c9a13b'); }
        if (lvl < 3) this.hip(m, 0, 30, -16, 68, 42, 18, lvl > 1 ? tile : thatch, lvl > 1 ? tile2 : thatch2);
        else {
          this.kandyan(m, 0, 30, -16, 70, 44, 30, tile, tile2);
          m.cyl(0, 58, -16, 1.6, 0.3, 11, '#f2c84a', 6).ball(0, 64, -16, 2.6, 2.6, 2.6, '#f2c84a', 6);
        }
        for (const x of lvl > 1 ? [-11, 0, 11] : [0]) m.ball(x, 27, 0, 3.8, 3.8, 1.4, '#c9a13b', 8).ball(x, 27, 1.2, 1.3, 1.3, 1, '#8a1f1f', 6);
        /* spears on the left, bows and muskets on the right */
        for (const x of [-35, -10]) m.cyl(x, 0, 20, 1, 1, 16, wood, 5);
        m.box(-22.500, 14, 20, 27, 1.4, 1.4, wood);
        for (let i = 0; i < fill * 3; i++) { const x = -33 + i * 2.700; m.rod([x, 1, 24], [x, 30, 19], 0.6, 0.6, wood, 4).rod([x, 30, 19], [x, 36.500, 18], 1.5, 0.1, '#dfe4ea', 4); }
        for (const x of [10, 35]) m.cyl(x, 0, 20, 1, 1, 13, wood, 5);
        m.box(22.500, 11, 20, 27, 1.4, 1.4, wood);
        for (let i = 0; i < fill * 2; i++) {
          const x = 13 + i * 3.800;
          if (i % 2) m.rod([x, 1, 24], [x, 9, 22.500], 1.7, 1.1, '#8a5a2c', 5).rod([x, 9, 22.500], [x, 24, 19], 0.7, 0.5, '#2e2e30', 5);
          else m.rod([x, 2, 23], [x + 2.600, 12, 21.500], 0.7, 0.7, '#6b4020', 4).rod([x + 2.600, 12, 21.500], [x, 22, 20], 0.7, 0.7, '#6b4020', 4).rod([x, 2, 23], [x, 22, 20], 0.2, 0.2, '#ddd7c0', 3);
        }
        for (const [x, z] of [[-33, 4], [33, 4]]) m.cyl(x, 0, z, 4.4, 4.4, 11, '#7a5128', 8).cyl(x, 3, z, 4.7, 4.7, 1.2, '#3a3a3e', 8).cyl(x, 8, z, 4.7, 4.7, 1.2, '#3a3a3e', 8);
        if (lvl > 1) {
          for (const x of [-25, 25]) m.box(x, 1, 37, 26, 8, 3.4, stone).box(x, 9, 37, 26.600, 1.8, 4.6, '#e4dcc4');
          for (const x of [-37.500, 37.500]) m.box(x, 1, 2, 3.4, 8, 70, stone).box(x, 9, 2, 4.6, 1.8, 70.600, '#e4dcc4');
        }
        if (lvl > 2) {
          for (const x of [-35, 35]) {
            m.cyl(x, 1, 34, 7.5, 7, 30, stone, 10).cyl(x, 31, 34, 8.6, 8.6, 2.4, '#e4dcc4', 10).cyl(x, 33.400, 34, 10, 0.6, 13, tile, 10);
            m.cyl(x, 45, 34, 0.6, 0.6, 16, wood, 4).flag(x - Math.sign(x) * 0.4, 52, 34, 13, 8, -Math.sign(x));
          }
          m.rod([0, 7, 14], [0, 9.500, 32], 3, 2.2, '#2e2e30', 8);
          for (const x of [-4.500, 4.500]) m.ball(x, 5, 19, 1.4, 5.500, 5.500, '#4a2c14', 8);
        }
        break;
      }
      case 'angam': {
        /* 1: a thatched shed over a sand floor. 2: tiles, a ringed arena, lamps and swords. 3: a double roof, torches and banners */
        const lvl = Number(v) || 1, floor = lvl > 1 ? 5 : 0;
        soil(76, '#b5643a'); m.cyl(8, 1.2, 8, 28, 28, 0.8, '#d9a070', 18);
        if (lvl > 1) m.box(-14, 0, -20, 42, floor, 26, stone).box(-14, floor, -20, 44, 1.2, 28, '#e4dcc4');
        this.pillars(m, -14, floor, -20, 36, 20, 20, lvl > 1 ? '#8e2f20' : wood, 3, lvl > 1 ? 2.1 : 1.6);
        if (lvl === 1) this.hip(m, -14, 20, -20, 52, 36, 18, thatch, thatch2);
        else if (lvl === 2) this.hip(m, -14, floor + 20, -20, 52, 36, 20, tile, tile2);
        else {
          this.kandyan(m, -14, floor + 20, -20, 54, 38, 28, tile, tile2);
          m.cyl(-14, floor + 47, -20, 1.6, 0.3, 11, '#f2c84a', 6).ball(-14, floor + 53, -20, 2.6, 2.6, 2.6, '#f2c84a', 6);
        }
        for (const [x, z] of [[2, 4], [18, 10], [6, 22]]) m.cyl(x, 0, z, 2, 1.8, 22, wood, 6).box(x, 15, z, 14, 1.8, 1.8, wood).cyl(x, 22, z, 2.6, 2.6, 3, '#b23324', 6);
        for (const x of [24, 31]) m.cyl(x, 0, -14, 0.8, 0.8, 14, wood, 4).ball(x, 14, -13, 5, 5, 1.6, '#c9a13b', 8).ball(x, 14, -11.6, 1.6, 1.6, 1, '#7a5a1a', 6);
        if (lvl > 1) {
          for (let i = 0; i < 20; i++) {
            const a = i / 20 * 6.283, x = 8 + Math.cos(a) * 29, z = 8 + Math.sin(a) * 29;
            if (z > -8 || x > 8) m.box(x, 0, z, 6, 5, 6, stone).box(x, 5, z, 6.800, 1.4, 6.800, '#e4dcc4');
          }
          /* the rack of swords and round shields */
          for (const x of [-34, -18]) m.cyl(x, 0, 27, 1, 1, 18, wood, 5);
          m.box(-26, 16, 27, 19, 1.6, 1.6, wood);
          for (const x of [-31, -27, -23]) m.rod([x, 2, 29], [x, 21, 27.500], 0.9, 0.3, '#dfe4ea', 4).box(x, 17, 28.200, 4, 1.4, 1.6, '#c9a13b');
          m.ball(-34, 9, 28.500, 4.400, 4.400, 1.4, '#8a1f1f', 8).ball(-34, 9, 29.800, 1.5, 1.5, 1, '#f2c84a', 6);
          for (const [x, z] of [[-33, -2], [34, 33]]) m.cyl(x, 0, z, 2.6, 1, 4, '#c9a13b', 8).cyl(x, 4, z, 0.9, 0.9, 13, '#c9a13b', 6).cyl(x, 17, z, 1.6, 3.4, 2.400, '#c9a13b', 8).ball(x, 21.500, z, 1.5, 3, 1.5, '#ffb030', 6, 2);
        }
        if (lvl > 2) {
          for (const [x, z] of [[-18, 8], [8, -18], [34, 8], [8, 37]]) m.cyl(x, 0, z, 1, 1, 24, wood, 5).cyl(x, 24, z, 1.6, 2.8, 3, '#3a2a18', 6).ball(x, 30, z, 2.6, 4.600, 2.6, '#ff8a1c', 6, 2).ball(x, 31, z, 1.3, 2.6, 1.3, '#ffe27a', 5, 2);
          for (const x of [-36, 36]) m.cyl(x, 0, -32, 1.2, 1.2, 52, wood, 5).flag(x - Math.sign(x), 38, -32, 21, 12.5, -Math.sign(x));
        }
        break;
      }
      case 'wall': {
        this.ashlar(m, 0, 0, 0, 40, 26, 40, rand, true);
        m.box(0, 26, 0, 42, 3, 42, '#aba594');
        for (const x of [-13, 13]) for (const z of [-13, 13]) m.box(x, 29, z, 13, 7, 13, '#a39d8d');
        break;
      }
      case 'gate': {
        for (const x of [-15, 15]) m.box(x, 0, 0, 11, 34, 30, '#b9b2a0').box(x, 34, 0, 13, 3, 32, '#e4dcc4').ball(x, 41, 12, 3.4, 3.4, 3.4, '#f2c84a', 6);
        /* the arch */
        const R = 10;
        for (let i = 0; i < 6; i++) { const a = Math.PI * i / 6, b = Math.PI * (i + 1) / 6; const p = (t) => [Math.cos(t) * R, 22 + Math.sin(t) * R]; const [ax, ay] = p(a), [bx, by] = p(b); for (const z of [11, -11]) m.quad([ax, ay, z], [bx, by, z], [bx, 36, z], [ax, 36, z], '#e9e2d0'); m.quad([ax, ay, 11], [bx, by, 11], [bx, by, -11], [ax, ay, -11], '#8a857a'); }
        m.box(0, 35, 0, 22, 4, 24, '#e4dcc4');
        this.kandyan(m, 0, 39, 0, 34, 30, 16, tile, tile2);
        for (const k of [-1, 1]) m.box(k * 6.6, 0, 6, 5, 22, 2, '#5a3418').box(k * 6.6, 8, 7.2, 5, 1.4, 0.6, '#c9952f');
        break;
      }
      case 'tower': {
        const lvl = Number(v) || 1;
        soil(36, '#9a8a62');
        if (lvl > 1) m.box(0, 0, 0, 34, 16, 34, '#9a958a').box(0, 16, 0, 36, 2.4, 36, '#c4bfae');
        const base = lvl > 1 ? 18 : 0, top = lvl > 2 ? 60 : 52;
        for (const x of [-12, 12]) for (const z of [-12, 12]) m.rod([x * 1.15, base, z * 1.15], [x, top, z], 2, 1.6, wood, 5);
        for (const z of [-12.6, 12.6]) m.rod([-13, base + 6, z], [13, top - 14, z], 0.9, 0.9, '#5a3a18', 4).rod([13, base + 6, z], [-13, top - 14, z], 0.9, 0.9, '#5a3a18', 4);
        m.box(0, top - 8, 0, 34, 3, 34, '#b3854a');
        for (let i = 0; i < 4; i++) { m.push(0, 0, 0, i * Math.PI / 2); m.box(0, top + 1, 16, 33, 2, 1.6, wood); for (let x = -12; x <= 12; x += 8) m.cyl(x, top - 5, 16, 0.7, 0.7, 6, wood, 4); m.pop(); }
        this.pillars(m, 0, top - 5, 0, 26, 26, 19, wood, 2, 1.2);
        this.hip(m, 0, top + 14, 0, 40, 38, 16, lvl > 2 ? tile : thatch, lvl > 2 ? tile2 : thatch2);
        m.push(2, top - 5, 2); this.person(m, this.LOOKS.archer, 0, 0.8); m.pop();
        if (lvl > 1) { m.push(-8, top - 5, -6); this.person(m, this.LOOKS.archer, 0, 0.74); m.pop(); }
        if (lvl > 2) {
          for (let i = 0; i < 4; i++) { m.push(0, 0, 0, i * Math.PI / 2); for (let x = -13; x <= 13; x += 8.700) m.box(x, top - 5, 17.600, 5, 9, 2.400, '#c4bfae'); m.pop(); }
          m.ball(0, top + 31, 0, 3, 3, 3, '#f2c84a', 6);
        }
        if (lvl > 2) m.cyl(0, top + 28, 0, 0.8, 0.8, 20, wood, 4).flag(0.7, top + 38, 0, 16, 9.5, 1);
        break;
      }
      case 'thorn': {
        m.box(0, 0, 0, 40, 0.8, 30, '#8a6a42');
        for (let i = 0; i < 26; i++) {
          const x = -17 + (i % 9) * 4.2 + rand() * 3, z = -9 + Math.floor(i / 9) * 9 + rand() * 4, h = 11 + rand() * 8;
          m.rod([x, 0, z], [x + rand() * 10 - 5, h, z + rand() * 10 - 5], 1.3, 0.2, i % 3 ? '#4a2e18' : '#6b4320', 4);
          m.rod([x, h * 0.45, z], [x + rand() * 12 - 6, h * 0.8, z + rand() * 6 - 3], 0.8, 0.1, '#3a2412', 3);
        }
        break;
      }
      case 'rockfall': {
        for (const x of [-12, 12]) m.rod([x, 0, 12], [x, 20, -2], 2, 2, wood, 5).rod([x, 0, -12], [x, 20, -2], 2, 2, wood, 5);
        m.push(0, 20, -2, 0, -0.35); m.box(0, 0, 0, 32, 2.6, 24, '#8a5a2a'); for (const [x, z, s] of [[-9, -3, 8], [5, -4, 9], [-1, 6, 7], [10, 6, 6], [-12, 7, 5]]) m.ball(x, s * 0.8 + 2, z, s, s * 0.85, s, x % 2 ? '#8e897f' : '#a8a498', 6); m.pop();
        m.rod([-12, 20, 10], [-18, 0, 17], 0.5, 0.5, '#e8dcb0', 3);
        break;
      }
      case 'camp': {
        soil(76, '#8a7448');
        this.palisade(m, -37, -37, 37, -37, 14); this.palisade(m, -37, -33, -37, 34, 14);
        this.tent(m, -12, -18, 34, 30, 25, '#d9c9a2', '#b8a67e'); this.tent(m, 19, 0, 26, 22, 19, '#cdbb92', '#aa976e'); this.tent(m, -17, 19, 24, 22, 18, '#d2c29c', '#b09e76');
        this.fire(m, 9, 24); this.barrel(m, 28, -22, 1); this.barrel(m, 31, -13, 0.85); this.crate(m, 22, 0, -28, 1); this.crate(m, -30, 0, 34, 0.8); this.sack(m, 2, 6, 1); this.sack(m, 7, 2, 0.85);
        m.cyl(31, 0, 26, 1.1, 1.1, 44, wood, 5).flag(31.6, 31, 26, 20, 12, 1);
        break;
      }
      case 'rebelcamp': {
        soil(76, '#6e5236');
        this.palisade(m, -38, -36, 38, -36, 17); this.palisade(m, -38, -32, -38, 36, 17); this.palisade(m, 38, -32, 38, 18, 17); this.palisade(m, -34, 36, -10, 36, 12);
        this.tent(m, -13, -16, 30, 28, 24, '#8a7052', '#66503a'); this.tent(m, 17, -4, 26, 24, 20, '#7c6246', '#5a4432'); this.tent(m, -12, 17, 24, 22, 17, '#94795a', '#70593e');
        this.fire(m, 8, 22); this.barrel(m, 27, -24, 0.9); this.crate(m, 29, 0, 8, 0.9); this.sack(m, -28, 3, 1); this.sack(m, -27, 9, 0.8);
        m.cyl(28, 0, 30, 1.1, 1.1, 48, wood, 5).box(36, 36, 30, 15, 11, 0.8, '#16161a', 4).ball(36, 41, 30.8, 3, 3, 0.6, '#d8c870', 6);
        break;
      }
      /* ---- the ramparts of an enemy stronghold. v says which neighbours a piece joins: bits n e s w ---- */
      case 'ewall': case 'egate': case 'etower': {
        const mask = Number(v) || 0, arms = [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0]].filter(([bit]) => mask & bit);
        const cap = '#8c877a';
        const crenels = (x, z, w, d, y) => { for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.box(x + dx * (w / 2 - 2.6), y, z + dz * (d / 2 - 2.6), 5, 6, 5, cap); };
        if (type === 'ewall') {
          this.ashlar(m, 0, 0, 0, 22, 30, 22, rand, true); m.box(0, 30, 0, 23, 2.4, 23, cap);
          for (const [, ax, az] of arms) {
            const x = ax * 10.5, z = az * 10.5;
            this.ashlar(m, x, 0, z, ax ? 19 : 20, 27, az ? 19 : 20, rand, true); m.box(x, 27, z, ax ? 19.4 : 22, 2.4, az ? 19.4 : 22, cap);
            for (const k of [-1, 1]) m.box(x + (az ? k * 8 : 0), 29.4, z + (ax ? k * 8 : 0), 6, 5.4, 6, cap);
          }
          crenels(0, 0, 23, 23, 32.4);
        } else if (type === 'etower') {
          this.ashlar(m, 0, 0, 0, 34, 9, 34, rand, true); this.ashlar(m, 0, 9, 0, 30, 41, 30, rand); m.box(0, 50, 0, 35, 4, 35, cap);
          for (let i = -1; i <= 1; i++) for (const k of [-1, 1]) { m.box(i * 13, 54, k * 15, 6.4, 7, 5, cap).box(k * 15, 54, i * 13, 5, 7, 6.4, cap); }
          for (const k of [-1, 1]) m.box(0, 36, k * 15.3, 4, 8, 0.8, '#1c1a16').box(k * 15.3, 36, 0, 0.8, 8, 4, '#1c1a16');
          m.push(0, 54, 0); this.person(m, this.LOOKS.sepoy, 0, 0.7); m.pop();
          m.cyl(-11, 54, -11, 0.8, 0.8, 30, '#d9d2c0', 4).box(-3, 72, -11, 15, 10, 0.7, '#1f2f6e', 4).box(-3, 75.8, -10.6, 15, 2.4, 0.4, '#f4f1ea', 4).box(-3, 72, -10.6, 2.4, 10, 0.4, '#f4f1ea', 4).box(-3, 76.4, -10.3, 15, 1.2, 0.3, '#c22c24', 4).box(-3, 72, -10.3, 1.2, 10, 0.3, '#c22c24', 4);
        } else {
          /* the gate stands across the line of its wall, its leaves iron-bound */
          m.push(0, 0, 0, mask & 10 ? 0 : Math.PI / 2);
          for (const k of [-1, 1]) { this.ashlar(m, k * 16.5, 0, 0, 8, 40, 24, rand, true); m.box(k * 16.5, 40, 0, 10, 3, 26, cap); crenels(k * 16.5, 0, 9, 24, 43); }
          this.ashlar(m, 0, 30, 0, 26, 8, 20, rand); m.box(0, 38, 0, 27, 2.4, 22, cap);
          for (const x of [-8, 0, 8]) m.box(x, 40.4, 8, 5, 5, 5, cap).box(x, 40.4, -8, 5, 5, 5, cap);
          m.box(0, 0, 0, 25, 30, 4, '#5a3a1c');
          for (let x = -10; x <= 10; x += 5) m.box(x, 0, 0, 0.8, 30, 4.8, '#3a2410');
          for (const y of [6, 20]) m.box(0, y, 0, 25.4, 2, 5.2, '#2c2c30');
          m.pop();
        }
        break;
      }
      case 'stockade': case 'stockgate': {
        const mask = Number(v) || 0, arms = [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0]].filter(([bit]) => mask & bit);
        const log = (x, z, h) => m.rod([x, 0, z], [x, h, z], 2.7, 2.5, rand() < 0.5 ? '#6b4a2a' : '#5a3c20', 5).rod([x, h, z], [x, h + 7, z], 2.5, 0.2, '#b08a54', 5);
        if (type === 'stockade') {
          log(0, 0, 21);
          for (const [, ax, az] of arms) { for (let k = 5.4; k < 20; k += 5) log(ax * k, az * k, 18 + rand() * 4); m.box(ax * 10, 12, az * 10, ax ? 20 : 2, 2.2, az ? 20 : 2, '#3e2a16'); }
        } else {
          m.push(0, 0, 0, mask & 10 ? 0 : Math.PI / 2);
          for (const k of [-1, 1]) log(k * 17.5, 0, 30);
          m.box(0, 27, 0, 40, 3, 4, '#3e2a16');
          for (let x = -13; x <= 13; x += 5.2) m.rod([x, 1, 0], [x, 21, 0], 2.4, 2.4, '#7a5530', 5);
          for (const y of [5, 16]) m.box(0, y, 0, 30, 2, 5.6, '#2e1e10');
          m.pop();
        }
        break;
      }
      case 'fort': {
        if (v === 'keep') {
          /* inside stone ramparts: a keep, the barrack, the flag and a gun on the parade ground */
          soil(118, '#a08c6a');
          const rock = '#8d8a80', cap = '#b9b4a4';
          m.box(-18, 0, -20, 52, 48, 46, rock).box(-18, 48, -20, 56, 4, 50, cap);
          for (let x = -42; x <= 6; x += 12) for (const z of [-43, 3]) m.box(x, 52, z, 6.4, 7, 5, cap);
          for (let z = -31; z <= -7; z += 12) for (const x of [-44, 8]) m.box(x, 52, z, 5, 7, 6.4, cap);
          for (const x of [-34, -18, -2]) m.box(x, 22, 3.6, 5, 11, 1, '#1c1a16');
          m.box(-18, 0, 3.8, 11, 17, 1.2, '#4a2e18');
          m.box(30, 0, -12, 34, 22, 56, '#eee9dc').box(30, 0, -12, 34.6, 4, 56.6, '#8a847a');
          this.hip(m, 30, 22, -12, 44, 66, 17, '#8c2f24', '#6e241c');
          for (let z = -32; z <= 8; z += 13) m.box(47.4, 9, z, 0.8, 8, 6, '#24303a');
          m.cyl(-18, 52, -20, 1.4, 1, 62, '#d9d2c0', 6).ball(-18, 115, -20, 2.2, 2.2, 2.2, '#f2c84a', 6);
          m.box(-4, 96, -20, 27, 17, 0.8, '#1f2f6e', 4).box(-4, 102.5, -19.5, 27, 4, 0.5, '#f4f1ea', 4).box(-4, 96, -19.4, 4, 17, 0.5, '#f4f1ea', 4).box(-4, 103.5, -19.1, 27, 2, 0.4, '#c22c24', 4).box(-4, 96, -19, 2, 17, 0.4, '#c22c24', 4);
          for (const x of [-30, -8]) { for (const k of [-8, 8]) { m.push(x + k, 8, 34, 0, 0, Math.PI / 2); m.cyl(0, -1.4, 0, 8, 8, 2.8, '#5a3a20', 10); m.pop(); } m.rod([x, 13, 26], [x, 15, 52], 4.2, 2.8, '#24242a', 8).box(x, 6, 32, 13, 4, 16, '#6b4a28'); }
          for (const x of [18, 30, 42]) m.ball(x, 4, 36, 4.4, 4.4, 4.4, '#1c1c22', 7).cyl(x, 0, 48, 5, 5.4, 10, '#7a5530', 8);
          break;
        }
        /* an earth bank and a timber palisade, a white barrack block, two lookouts, a gun and a flag */
        soil(116, '#9a8260');
        for (let side = 0; side < 4; side++) {
          m.push(0, 0, 0, side * Math.PI / 2);
          m.box(0, 0, 52, 112, 7, 10, '#8a6e4a');
          for (let x = -52; x <= 52; x += 7) if (!(side === 0 && Math.abs(x) < 14)) m.rod([x, 5, 53], [x, 27, 53], 2.8, 2.8, '#6b4a2a', 5).rod([x, 27, 53], [x, 33, 53], 2.8, 0.2, '#8a6434', 5);
          if (side !== 0) m.box(0, 19, 50.5, 108, 2.4, 1.6, '#4a3018'); else for (const x of [-34, 34]) m.box(x, 19, 50.5, 40, 2.4, 1.6, '#4a3018');
          m.pop();
        }
        m.box(-6, 0, -16, 66, 26, 34, '#eee9dc').box(-6, 0, -16, 66.6, 5, 34.6, '#8a847a');
        for (let x = -30; x <= 18; x += 12) m.box(x, 11, 1.2, 6, 9, 1.2, '#24303a').box(x, 9.4, 1.6, 8, 1.6, 1.6, '#b0392a');
        this.hip(m, -6, 26, -16, 76, 44, 18, '#8c2f24', '#6e241c');
        for (const [x, z] of [[-44, 44], [44, -44]]) {
          for (const dx of [-7, 7]) for (const dz of [-7, 7]) m.cyl(x + dx, 0, z + dz, 1.6, 1.4, 46, '#6b4a2a', 5);
          m.box(x, 40, z, 22, 3, 22, '#8a6434'); this.hip(m, x, 56, z, 27, 27, 12, '#8c2f24', '#6e241c');
          this.pillars(m, x, 43, z, 16, 16, 13, '#6b4a2a', 2, 1);
          m.push(x, 43, z); this.person(m, this.LOOKS.sepoy, 0, 0.62); m.pop();
        }
        for (const x of [20, 36]) { m.push(x, 8, 26, 0, 0, Math.PI / 2); m.cyl(0, -1.4, 0, 8, 8, 2.8, '#5a3a20', 10); m.pop(); }
        m.rod([28, 13, 14], [28, 15, 44], 4.4, 2.8, '#24242a', 8).box(28, 6, 22, 15, 4, 18, '#6b4a28');
        m.cyl(-36, 0, 24, 1.4, 1, 92, '#d9d2c0', 6).ball(-36, 94, 24, 2.2, 2.2, 2.2, '#f2c84a', 6);
        m.box(-22, 74, 24, 26, 17, 0.8, '#1f2f6e', 4).box(-22, 80.5, 24.5, 26, 4, 0.5, '#f4f1ea', 4).box(-22, 74, 24.6, 4, 17, 0.5, '#f4f1ea', 4).box(-22, 81.5, 24.9, 26, 2, 0.4, '#c22c24', 4).box(-22, 74, 25, 2, 17, 0.4, '#c22c24', 4);
        break;
      }
      case 'path': {
        m.cyl(0, 0, 0, 38, 38, 8, '#cfc6ac', 8).cyl(0, 8, 0, 30, 30, 20, white, 8);
        for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39; m.cyl(Math.cos(a) * 28, 8, Math.sin(a) * 28, 1.8, 1.8, 20, '#8e2f20', 5); }
        m.cyl(0, 28, 0, 36, 36, 3, '#e4dcc4', 8);
        for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39; m.cyl(Math.cos(a) * 28, 31, Math.sin(a) * 28, 1.4, 1.4, 18, wood, 5); }
        m.cyl(0, 31, 0, 20, 20, 18, white, 8).cyl(0, 49, 0, 40, 16, 16, tile, 8).cyl(0, 65, 0, 18, 1, 18, tile2, 8).cyl(0, 82, 0, 1.6, 1, 8, '#f2c84a', 5).ball(0, 91, 0, 2.6, 3.6, 2.6, '#ffe9a0', 6, 2);
        break;
      }
      default: m.box(0, 0, 0, 30, 20, 30, mud);
    }
  },
  /* a chief's manor house: four wings round an open court */
  /* one measure of a kind of goods, as it lies in the treasury yard */
  ware(m, g) {
    const wood = '#7a5128';
    const sack = (col) => m.ball(0, 3.8, 0, 3.6, 4.2, 3.6, col, 6).ball(0, 8, 0, 1.3, 1.5, 1.3, '#6b4a28', 4);
    const tip = (x, y, z) => m.tri([x - 1.1, y, z], [x + 1.1, y, z], [x, y + 3.6, z], '#dbe2ec', 3);
    switch (g) {
      case 'rice': sack('#ecdfae'); break;
      case 'flour': sack('#d8b394'); break;
      case 'meat': m.box(-3.6, 0, 0, 0.9, 9, 0.9, wood).box(3.6, 0, 0, 0.9, 9, 0.9, wood).box(0, 8.6, 0, 8.6, 0.8, 0.9, wood); for (const x of [-2.2, 0, 2.2]) m.box(x, 2.8, 0, 1.5, 5.8, 1, x ? '#9a3a26' : '#b85038'); break;
      case 'cotton': m.cyl(0, 0, 0, 3, 4, 3.6, '#a8864a', 7); for (const [x, y, z] of [[-1.6, 4.6, 0], [1.6, 4.6, 1], [0, 4.6, -1.8], [0, 6.6, 0]]) m.ball(x, y, z, 2.2, 2, 2.2, '#fbf8f0', 5); break;
      case 'sword': m.box(0, 0, 0, 8, 1.4, 3, wood); for (const x of [-2.6, 0, 2.6]) { m.rod([x, 1, 0], [x, 11, 0], 0.7, 0.2, '#e8edf4', 4); m.box(x, 3, 0, 2.6, 0.8, 1.2, '#e2b33a'); } break;
      case 'fish': for (const [x, y, z] of [[-2, 1.6, -1.6], [1, 1.6, 1.8], [-1, 4.2, 0]]) m.ball(x, y, z, 4, 1.4, 1.8, '#9fc6dc', 5).tri([x + 3.4, y, z], [x + 6.4, y + 2, z], [x + 6.4, y - 1.4, z], '#5f93b6', 3); break;
      case 'coconut': for (const [x, y, z] of [[-2.2, 2.6, 0], [2.4, 2.6, 1], [0, 2.6, -3], [0, 6.2, -0.4]]) m.ball(x, y, z, 2.6, 2.6, 2.6, '#8a5a30', 5); break;
      case 'oil': for (const [x, z] of [[-2.6, -1.4], [1.8, -2], [-0.4, 2.4], [3.4, 1.8]]) m.cyl(x, 0, z, 1.8, 1.8, 5, '#e8b92e', 6).cyl(x, 5, z, 0.7, 0.7, 2.2, '#f2d268', 5); break;
      case 'kurakkan': sack('#a9503a'); break;
      case 'salt': sack('#f4f4f0'); break;
      case 'pepper': sack('#46602c'); break;
      case 'cardamom': sack('#a6cf62'); break;
      case 'areca': sack('#de8a2c'); break;
      case 'jak': m.ball(-1.4, 3.6, 0, 3, 3.8, 3, '#aebf38', 6).ball(2.4, 2.6, 1.6, 2.2, 2.8, 2.2, '#96a92c', 5); break;
      case 'veg': m.ball(-2, 2.2, 0, 2.4, 2.2, 2.4, '#7b2f8e', 5).ball(2, 2.2, 1, 2.6, 2.4, 2.6, '#e8912a', 5).ball(0, 2, -2.4, 2.2, 2, 2.2, '#4c9a3c', 5).ball(0.4, 4.4, 0, 1.6, 1.6, 1.6, '#cc3a24', 4); break;
      case 'wood': for (const [y, z] of [[1.8, -2], [1.8, 2], [4.8, 0]]) m.rod([-5, y, z], [5, y, z], 1.8, 1.8, '#9a6534', 6).rod([5, y, z], [5.3, y, z], 1.3, 1.3, '#e6bc80', 6); break;
      case 'stone': m.box(-1.2, 0, 0, 5.6, 4.4, 7, '#b0aba0').box(2.8, 0, 1.4, 3, 3, 3.4, '#938e83').box(0, 4.4, -0.4, 4.6, 3, 4.6, '#c6c1b6'); break;
      case 'iron': m.box(-2, 0, 0, 3.2, 2.2, 8, '#5d6a80').box(2, 0, 0, 3.2, 2.2, 8, '#505c70').box(0, 2.2, 0, 3.2, 2.2, 8, '#8494ac'); break;
      case 'cloth': m.rod([-4.4, 2.2, -1.8], [4.4, 2.2, -1.8], 2.1, 2.1, '#4c86cc', 8).rod([-4.4, 2.2, 2.2], [4.4, 2.2, 2.2], 2.1, 2.1, '#5b96da', 8).rod([-4.4, 5.6, 0.2], [4.4, 5.6, 0.2], 1.9, 1.9, '#9ccbf4', 8); break;
      case 'silver': m.box(0, 0, 0, 8, 4, 5.6, '#7a4a22').box(0, 4, 0, 8.4, 1.4, 6, '#d8a62e').cyl(-1.6, 5.4, 0, 2, 2, 1, '#e8edf6', 7).cyl(1.8, 5.4, 0.8, 1.8, 1.8, 0.7, '#cfd6e2', 7); break;
      case 'spear': m.box(0, 0, 0, 8, 1.4, 3, wood); for (const x of [-2.6, 0, 2.6]) { m.rod([x, 0, 0], [x, 15, 0], 0.5, 0.5, '#9a6534', 4); tip(x, 15, 0); } break;
      case 'bow': m.box(0, 0, 0, 8, 1.4, 3, wood); for (const x of [-2.4, 2.4]) m.rod([x, 1, 0], [x - 2.2, 7, 0], 0.7, 0.7, '#c07c34', 4).rod([x - 2.2, 7, 0], [x, 13, 0], 0.7, 0.7, '#c07c34', 4).rod([x, 1, 0], [x, 13, 0], 0.2, 0.2, '#f4eeda', 3); break;
      case 'gun': m.box(0, 0, 0, 8, 1.4, 3, wood); for (const x of [-2.4, 0.4, 3.2]) m.rod([x, 1, 0], [x - 0.8, 6, 0], 1.3, 0.9, '#8a5228', 4).rod([x - 0.8, 6, 0], [x - 2, 14, 0], 0.6, 0.5, '#6d7b90', 4); break;
    }
  },
  walauwa(m) {
    const white = '#f1ead8', tile = '#a64e30', tile2 = '#853b24', wood = '#7a5128';
    m.box(0, 0, 0, 114, 7, 114, '#a8a294').box(0, 7, 0, 104, 2, 104, '#c9c0a8');
    for (const [x, z, w, d] of [[0, -32, 92, 24], [-34, 2, 24, 44], [34, 2, 24, 44], [-27, 32, 38, 22], [27, 32, 38, 22]]) {
      m.box(x, 9, z, w, 22, d, white).box(x, 9, z, w + 0.6, 5, d + 0.6, '#a85e34');
      if (d > w) { m.push(x, 31, z, Math.PI / 2); this.hip(m, 0, 0, 0, d + 12, w + 12, 19, tile, tile2); m.pop(); }
      else this.hip(m, x, 31, z, w + 12, d + 12, 19, tile, tile2);
    }
    for (const x of [-27, 27]) for (const dx of [-9, 9]) this.window_(m, x + dx, 18, 43.4);
    this.door(m, 0, 9, -19.6, 15, 18);
    this.pillars(m, 0, 9, 2, 40, 40, 19, wood, 4, 1.6);
    this.pillars(m, 0, 9, 46, 100, 2, 20, wood, 9, 1.5);
    m.cyl(0, 9, 8, 6, 6, 3, '#a8a294', 8).ball(0, 16, 8, 6, 7, 6, '#3f8a34', 7);
  },
  /* the decorated frame a thovil or a gam-maduwa is danced before */
  thorana(m) {
    for (const x of [-20, 20]) m.rod([x, 0, 0], [x, 40, 0], 1.6, 1.4, '#c9ad5a', 6);
    for (const y of [26, 34, 40]) m.rod([-22, y, 0], [22, y, 0], 1.2, 1.2, '#c9ad5a', 5);
    for (let i = 0; i < 9; i++) { const x = -20 + i * 5; m.tri([x - 2.6, 40, 0.6], [x + 2.6, 40, 0.6], [x, 50 - Math.abs(i - 4) * 1.4, 0.6], '#e8e0a0').tri([x + 2.6, 40, -0.6], [x - 2.6, 40, -0.6], [x, 50 - Math.abs(i - 4) * 1.4, -0.6], '#d8cf8a'); }
    for (let i = 0; i < 11; i++) m.rod([-20 + i * 4, 26, 0.4], [-20 + i * 4, 19, 0.4], 0.7, 0.1, '#8fbf4a', 3);
    m.ball(0, 33, 1.4, 4.6, 5.4, 1.6, '#b0261c', 8).ball(-1.8, 34.4, 3, 1.1, 1.3, 0.7, '#ffe27a', 5).ball(1.8, 34.4, 3, 1.1, 1.3, 0.7, '#ffe27a', 5);
  },

  /* how tall each one stands, for clicking on it and for its health bar */
  /* an upgraded building stands taller */
  tall(b) { return (this.TALL[b.type] || 30) + (BUILDINGS[b.type].up ? ((b.lvl || 1) - 1) * 16 : 0); },
  TALL: { palace: 136, house: 34, paddy: 6, canal: 8, tank: 28, polwatta: 62, fishery: 30, fletcher: 34, swordsmith: 48, gunsmith: 34, hunter: 30, cottonfield: 14, loom: 36, mill: 34, sekkuwa: 40, store: 24, chena: 26, vegplot: 10, kos: 46, granary: 86, woodcutter: 26, quarry: 30, furnace: 34, smithy: 40, garden: 34, madige: 42, ambalama: 40, vihara: 56, devale: 60, barracks: 46, armory: 52, angam: 36, wall: 34, gate: 52, tower: 78, thorn: 16, rockfall: 36, camp: 36, rebelcamp: 44, path: 90, fort: 96, ewall: 40, egate: 46, etower: 84, stockade: 26, stockgate: 34 },

  /* the Temple of the Tooth as it stood then: white walls, two roofs of clay tile (the gilt canopy of
     our own day came in 1987), a moat, a wall of cloud-shaped crests, and stone elephants at the step.
     The eight-sided Paththirippuwa stands at its corner only once the king has had it built. */
  /* dressed stone laid in courses: a dark core, and every block standing a little proud of it, no two quite
     the same. x, z the middle, y the foot */
  ashlar(m, x, y, z, w, h, d, rand, moss) {
    const tones = ['#8b8372', '#7e7667', '#968d7a', '#736c5e', '#877e6e'], rows = Math.max(1, Math.round(h / 4.6)), ch = h / rows;
    const was = m.mat; m.mat = Textures.STONE; /* by their colour alone these greys would be painted as timber */
    m.box(x, y, z, w - 1.1, h, d - 1.1, '#45423a');
    for (let j = 0; j < rows; j++) for (const [along, len, off] of [['x', w, d / 2], ['x', w, -d / 2], ['z', d, w / 2], ['z', d, -w / 2]]) {
      let u = -len / 2;
      while (u < len / 2 - 0.5) {
        let bw = Math.min(len / 2 - u, 5 + rand() * 4.5 - (u === -len / 2 && j % 2 ? 2.6 : 0));
        if (len / 2 - u - bw < 2.5) bw = len / 2 - u;
        const out = off - Math.sign(off) * 0.55 + Math.sign(off) * rand() * 0.45, col = moss && j === 0 && rand() < 0.55 ? '#666a48' : tones[(rand() * tones.length) | 0];
        if (along === 'x') m.box(x + u + bw / 2, y + j * ch + 0.2, z + out, bw - 0.4, ch - 0.4, 1.2, col);
        else m.box(x + out, y + j * ch + 0.2, z + u + bw / 2, 1.2, ch - 0.4, bw - 0.4, col);
        u += bw;
      }
    }
    m.mat = was;
    return m;
  },

  maligawa(m, octagon) {
    const tile = '#a64e30', tile2 = '#853b24', white = '#f1ead8', lime = '#c9bfa6', timber = '#8e2f20', wood = '#5a3a1c', stone = '#a8a294', gold = '#f2c84a', dark = '#1c140c';
    let seed = 9173; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const as = (mat, draw) => { const was = m.mat; m.mat = mat; draw(); m.mat = was; };
    /* teeth along the outer edge of a wall walk */
    const merlons = (x0, z0, x1, z1, y) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 8.6)); for (let i = 0; i <= n; i++) { const t = i / n; as(Textures.STONE, () => m.box(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, 4.8, 5.2, 4.8, '#a49a86').box(x0 + (x1 - x0) * t, y + 5.2, z0 + (z1 - z0) * t, 5.8, 1.3, 5.8, lime)); } };
    /* a four-sided roof of tiles, side long at the eaves */
    const spire = (x, y, z, side, rise) => {
      as(Textures.TILE, () => {
        m.push(x, 0, z, Math.PI / 4);
        m.cyl(0, y, 0, side * 0.72, side * 0.44, rise * 0.34, tile, 4).cyl(0, y + rise * 0.34, 0, side * 0.5, 0.6, rise * 0.8, tile2, 4);
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; m.rod([Math.cos(a) * side * 0.72, y + 0.8, Math.sin(a) * side * 0.72], [Math.cos(a) * side * 0.45, y + rise * 0.34 + 0.6, Math.sin(a) * side * 0.45], 1, 1, '#6e2e1c', 4).rod([Math.cos(a) * side * 0.5, y + rise * 0.34 + 0.6, Math.sin(a) * side * 0.5], [0, y + rise * 1.14, 0], 0.9, 0.7, '#6e2e1c', 4); }
        m.pop();
      });
      m.cyl(x, y + rise * 1.1, z, 1.1, 0.7, 5, gold, 6).ball(x, y + rise * 1.1 + 6.5, z, 1.7, 2.3, 1.7, '#ffe9a0', 6, 2);
    };
    /* a corner tower: dressed stone, a parapet, a timber gallery and its roof */
    const tower = (x, z, h) => {
      this.ashlar(m, x, 2, z, 22, h, 22, rand, true);
      as(Textures.STONE, () => m.box(x, 2 + h * 0.62, z, 23.4, 1.8, 23.4, lime).box(x, 2 + h, z, 26, 3, 26, lime));
      for (const k of [-1, 1]) m.box(x + k * 11.3, 2 + h * 0.36, z, 0.8, 9, 3, dark).box(x, 2 + h * 0.36, z + k * 11.3, 3, 9, 0.8, dark);
      const top = h + 5;
      m.box(x, top, z, 15, 13, 15, white);
      for (const k of [-1, 1]) { m.box(x + k * 7.6, top + 2, z, 0.6, 8, 6, dark).box(x, top + 2, z + k * 7.6, 6, 8, 0.6, dark); }
      for (const a of [-10.5, 0, 10.5]) for (const b of [-10.5, 0, 10.5]) if (a || b) m.box(x + a, top, z + b, 1.8, 14, 1.8, timber);
      for (const k of [-1, 1]) m.box(x, top + 5.5, z + k * 10.5, 22, 1.4, 1.2, wood).box(x + k * 10.5, top + 5.5, z, 1.2, 1.4, 22, wood);
      m.box(x, top + 13.4, z, 24, 2, 24, wood);
      spire(x, top + 15, z, 32, 19);
    };
    /* a long chamber under a tiled roof */
    const wing = (x, z, w, d, h, turn) => {
      m.push(x, 0, z, turn ? Math.PI / 2 : 0);
      m.box(0, 2, 0, w, h, d, white);
      for (let i = -w / 2; i <= w / 2; i += w / 4) m.box(i, 2, d / 2 + 0.4, 2.2, h, 2.2, timber).box(i, 2, -d / 2 - 0.4, 2.2, h, 2.2, timber);
      for (let i = -w / 2 + w / 8; i < w / 2; i += w / 4) this.window_(m, i, 2 + h * 0.4, d / 2 + 0.5);
      as(Textures.TILE, () => this.hip(m, 0, 2 + h, 0, w + 10, d + 12, 17, tile, tile2));
      m.pop();
    };

    /* the court, laid with worn flags of stone */
    as(Textures.STONE, () => {
      m.box(0, 0, 0, 128, 1.4, 128, '#8a8070');
      for (let x = -54; x < 54; x += 12) for (let z = -54; z < 54; z += 10) m.box(x + 6 + ((z / 10) & 1) * 3, 1.4, z + 5, 11.3, 0.7 + rand() * 0.3, 9.4, ['#aca088', '#a2967e', '#b5a991', '#978b74'][(rand() * 4) | 0]);
    });

    /* the far walls stand high, the near ones low enough to see the house over them */
    const wall = (x, z, w, d, h) => { this.ashlar(m, x, 2, z, w, h, d, rand, true); as(Textures.STONE, () => m.box(x, 2 + h * 0.66, z, w + (w > d ? 0 : 1.2), 1.6, d + (w > d ? 1.2 : 0), lime).box(x, 2 + h, z, w + (w > d ? 0 : 2.6), 2.4, d + (w > d ? 2.6 : 0), lime)); };
    wall(0, -57, 94, 9, 33); merlons(-41, -60, 41, -60, 37.4);
    wall(-57, 0, 9, 94, 33); merlons(-60, -41, -60, 41, 37.4);
    wall(57, 0, 9, 94, 19); merlons(60, -41, 60, 41, 23.4);
    for (const k of [-1, 1]) { wall(k * 34, 57, 30, 9, 19); merlons(k * 22, 60, k * 45, 60, 23.4); }

    /* the chambers along the sides */
    wing(-41, 2, 62, 17, 19, true);
    wing(42, -16, 40, 15, 15, true);

    /* the house of the Relic, up its steps: white walls, red posts, the painted band, two roofs of tile */
    m.push(2, 0, -14, 0, 0, 0, 0.8);
    as(Textures.STONE, () => { m.box(0, 2, 0, 94, 9, 68, '#b7ad95').box(0, 11, 0, 86, 3, 60, lime); for (let i = 0; i < 4; i++) m.box(0, 2, 41 - i * 3, 30, 3 + i * 3, 3.4, '#bdb39b'); });
    m.box(0, 14, -2, 74, 26, 50, white);
    for (let x = -36; x <= 36; x += 12) m.box(x, 14, 24, 2.6, 26, 2.6, timber).box(x, 38, 24.2, 6, 2, 3, timber);
    for (let z = -22; z <= 20; z += 14) m.box(37.6, 14, z, 2.6, 26, 2.6, timber);
    m.box(0, 33, 23.2, 74.8, 4, 0.8, '#c8862a').box(0, 34.4, 23.4, 74.8, 1.2, 0.8, timber);
    for (const x of [-27, -15, 15, 27]) this.window_(m, x, 22, 23.2);
    this.door(m, 0, 14, 23.2, 15, 19);
    for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; m.ball(-Math.cos(a) * 11, 29 + Math.sin(a) * 9, 25, 2.1, 2.1, 1.8, i === 4 ? gold : '#d9a63a', 6); }
    for (const k of [-1, 1]) m.rod([k * 10, 14, 27], [k * 13, 25, 30], 1.7, 1.2, '#f4ead2', 5).rod([k * 13, 25, 30], [k * 7, 33, 28], 1.2, 0.3, '#f4ead2', 5);
    as(Textures.TILE, () => this.kandyan(m, 0, 39, -2, 100, 76, 32, tile, tile2));
    m.box(0, 64, -2, 40, 18, 28, white);
    for (let x = -16; x <= 16; x += 8) { this.window_(m, x, 68, 12.4); m.box(x + 4, 64, 12.4, 1.4, 18, 1.4, timber); }
    as(Textures.TILE, () => this.kandyan(m, 0, 81, -2, 60, 46, 25, tile, tile2));
    for (const x of [-12, 0, 12]) m.cyl(x, 105, -2, 1.6, 1, 5, gold, 6).ball(x, 112, -2, 2.2, 2.8, 2.2, '#ffe9a0', 6, 2);
    m.pop();

    /* the towers at the corners */
    tower(-55, -55, 46); tower(55, -55, 36); tower(-55, 55, 30);
    if (!octagon) tower(55, 55, 24);

    /* the gate: two piers, a stone arch, a little roof over it, the moonstone and the guardian elephants */
    for (const k of [-1, 1]) {
      this.ashlar(m, k * 14.5, 2, 58, 13, 34, 16, rand, true);
      as(Textures.STONE, () => m.box(k * 14.5, 36, 58, 15.5, 2.8, 18.5, lime));
      merlons(k * 10, 65, k * 19, 65, 38.8);
      m.cyl(k * 14.5, 38, 56, 0.8, 0.6, 26, wood, 5).flag(k * 14.5 + 0.6, 51, 56, 17, 11, 1);
    }
    this.ashlar(m, 0, 26, 58, 16, 10, 13, rand);
    as(Textures.STONE, () => { for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; m.ball(-Math.cos(a) * 8.6, 18 + Math.sin(a) * 9, 65.4, 2.4, 2.4, 1.8, i === 5 ? gold : '#bdb39b', 6); } });
    m.box(0, 2, 53, 15.6, 25, 1.4, dark).box(-4, 2, 63.6, 7, 17, 1, '#4a2a10').box(4, 2, 63.6, 7, 17, 1, '#4a2a10');
    spire(0, 36.4, 58, 22, 13);
    as(Textures.STONE, () => {
      m.cyl(0, 1.4, 68, 12, 12, 1.6, '#c4bca8', 14).box(0, 1.4, 66, 24, 2.4, 4, '#b9b19d');
      for (const k of [-1, 1]) {
        m.ball(k * 27, 13, 66, 5.4, 5.4, 7, stone, 8).ball(k * 27, 15.6, 73, 4.1, 4.1, 4.1, stone, 8).rod([k * 27, 15, 76], [k * 27, 7, 79], 1.6, 0.9, stone, 5);
        for (const q of [-2.8, 2.8]) m.cyl(k * 27 + q, 2, 64, 1.7, 1.7, 9, stone, 5).rod([k * 27 + q * 0.5, 13, 75.6], [k * 27 + q * 1.4, 9.6, 80], 0.6, 0.15, '#f4ead2', 4);
      }
    });
    /* pots of water by the door of the court */
    for (const [x, z, k] of [[-30, 34, 1], [-25, 38, 0.8], [30, 36, 1]]) m.ball(x, 2 + 4.4 * k, z, 4.2 * k, 4.4 * k, 4.2 * k, '#a4603a', 8, 2).cyl(x, 2 + 8 * k, z, 2 * k, 2.6 * k, 2 * k, '#8a4c2c', 8);
    if (octagon) { m.push(50, 0, 46, 0, 0, 0, 0.74); this.octagon(m, 0, 0); m.pop(); }
  },

  /* eight sides: a tall white base, an open gallery of posts and rail, two tiers of roof */
  octagon(m, x, z) {
    const tile = '#a64e30', tile2 = '#853b24', white = '#f1ead8', timber = '#8e2f20', gold = '#f2c84a';
    m.push(x, 0, z);
    m.cyl(0, 0, 0, 27, 25, 30, white, 8).cyl(0, 30, 0, 29, 29, 4, '#e4dcc4', 8);
    for (let i = 0; i < 8; i++) { const a = i * 0.785, cx = Math.cos(a) * 25, cz = Math.sin(a) * 25; m.box(cx * 0.98, 12, cz * 0.98, 3.4, 8, 3.4, '#4a2a10'); }
    m.cyl(0, 34, 0, 17, 17, 24, white, 8);
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785 + 0.39, b = a + 0.785;
      m.cyl(Math.cos(a) * 26, 34, Math.sin(a) * 26, 1.5, 1.5, 24, timber, 6);
      m.rod([Math.cos(a) * 26, 43, Math.sin(a) * 26], [Math.cos(b) * 26, 43, Math.sin(b) * 26], 1, 1, gold, 4).rod([Math.cos(a) * 26, 39, Math.sin(a) * 26], [Math.cos(b) * 26, 39, Math.sin(b) * 26], 0.7, 0.7, timber, 4);
    }
    m.cyl(0, 58, 0, 36, 19, 13, tile, 8).cyl(0, 71, 0, 14, 14, 7, white, 8).cyl(0, 78, 0, 24, 2, 20, tile2, 8);
    m.cyl(0, 97, 0, 1.6, 1, 8, gold, 6).ball(0, 107, 0, 2.6, 3.6, 2.6, '#ffe9a0', 6, 2);
    m.pop();
  },

  /* ---------------- the king ---------------- */
  /* crowned and bearded, white full sleeves, a dark jacket hung with gold, striped trousers, gilt shoes and
     a golden staff, as the painting of him shows. With 'seat' he stands before the lion throne and parasol. */
  king(m, pose, seat, scale, ride) {
    const gold = '#e8b83a', gold2 = '#ffd86a', white = '#f6f1e2', dark = '#2a2a1c', skin = '#a8682f', hair = '#150c06', red = '#8a1a18', blue = '#24366a';
    const s = scale || 1, step = pose >= 10 ? 0.3 * Math.cos((pose - 10) / 16 * Math.PI * 2) : pose === 1 ? 0.28 : pose === 2 ? -0.28 : 0;
    m.push(0, 0, 0, 0, 0, 0, s);
    if (seat) {
      m.box(0, 0, -9, 26, 3, 16, red).box(0, 3, -13, 20, 30, 3, gold).box(0, 8, -11.2, 13, 19, 1, red).ball(0, 35, -13, 6, 4.5, 2, gold, 9);
      for (const k of [-1, 1]) m.box(k * 11, 3, -9, 3.4, 11, 9, gold).ball(k * 11, 16.5, -5, 2.6, 2.8, 3.4, gold2, 7).ball(k * 11.5, 33, -13, 1.6, 2.2, 1.6, gold2, 6);
      m.cyl(-13, 3, -14, 0.8, 0.8, 52, gold, 6).cyl(-13, 52, -14, 14, 0.5, 6, white, 14).cyl(-13, 51, -14, 14.6, 14.6, 1.4, gold, 14).ball(-13, 59, -14, 1.4, 2, 1.4, gold2, 5);
    }
    /* legs in striped cloth, gilt shoes turned up at the toe */
    if (ride) for (const k of [-1, 1]) {
      m.rod([k * 4.6, 13.5, 0], [k * 7.4, 11, 9], 2.3, 1.9, '#f6f1e2', 7).rod([k * 7.4, 11, 9], [k * 7.8, 0.6, 8], 1.9, 1.3, '#f6f1e2', 7).ball(k * 7.8, 0, 9, 1.9, 1.3, 3, gold, 7);
    } else for (const k of [-1, 1]) {
      m.push(k * 2.6, 13.5, 0, 0, step * k);
      for (let i = 0; i < 8; i++) { const a = i * 0.785; m.rod([Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2], [Math.cos(a) * 1.9, -11.5, Math.sin(a) * 1.9], 1.35, 1.15, [white, red, white, blue][i % 4], 5); }
      m.ball(0, -12.6, 1.2, 2, 1.3, 3.2, gold, 7).rod([0, -12.6, 3.6], [0, -11, 5.2], 0.8, 0.2, gold2, 4);
      m.pop();
    }
    /* the white tunic below the jacket, the sash and belt of gold */
    m.cyl(0, 11.5, 0, 5.6, 4.6, 4, white, 10).cyl(0, 14.6, 0, 4.9, 5, 2.2, gold, 10).box(0, 9, 4.6, 2.6, 7, 0.8, gold).box(0, 9, 5.1, 1.2, 7, 0.4, red);
    m.cyl(0, 16.4, 0, 4.6, 5.6, 9.6, dark, 10);
    for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.225; m.ball(Math.sin(a) * 5.2, 20 - Math.cos(a * 1.6) * 1.6, Math.cos(a) * 4.9, 0.55, 0.55, 0.55, gold2, 4); }
    for (let i = 0; i < 11; i++) { const a = -1.25 + i * 0.25; m.ball(Math.sin(a) * 4.9, 23.6 - Math.cos(a) * 1.7, Math.cos(a) * 4.7, 0.62, 0.62, 0.62, gold, 4); }
    m.ball(0, 19, 5.4, 1.5, 1.7, 0.7, gold2, 6).ball(0, 19, 6, 0.6, 0.7, 0.4, '#c01f2a', 4);
    /* the broad collar */
    m.cyl(0, 25, 0, 6.6, 3, 2.4, white, 12).cyl(0, 25.6, 0, 6, 3.2, 1.9, gold, 12);
    /* full white sleeves, gold at the wrist; the right hand on the staff */
    for (const k of [-1, 1]) {
      const hand = k > 0 ? [8.6, 17, 4.6] : [-7.8, 14.6, 1.4 - step * 6];
      m.ball(k * 5.8, 24.4, 0, 2.9, 2.6, 2.8, white, 8);
      m.rod([k * 6.2, 24, 0], [k * 8.6, 19.6, k > 0 ? 1 : 0], 2.8, 2.2, white, 7).rod([k * 8.6, 19.6, k > 0 ? 1 : 0], hand, 2.2, 1.3, white, 7);
      m.ball(hand[0], hand[1] - 0.2, hand[2], 1.5, 1.5, 1.5, skin, 6).cyl(hand[0], hand[1] + 0.8, hand[2], 1.7, 1.7, 1.2, gold2, 8);
    }
    if (ride) m.box(8.6, 16.6, 4.6, 4.4, 1.2, 1.8, gold).rod([8.6, 17, 4.6], [9.4, pose === 3 || pose === 5 ? 20 : 33, pose === 3 || pose === 5 ? 21 : 9], 1.15, 1.2, '#eef2f8', 5);
    else m.rod([9, 1, 6.4], [8.6, 23, 4.4], 0.55, 0.75, gold, 6).ball(8.6, 24.4, 4.4, 1.5, 2, 1.5, gold2, 7).rod([8.6, 26, 4.4], [8.6, 29, 4.4], 0.6, 0.05, gold2, 5);
    /* the face, the full black beard and moustache */
    m.cyl(0, 26, 0, 2.1, 2.1, 2.4, skin, 7);
    this.face(m, { tache: false, hairCol: hair }, skin);
    m.ball(0, 27.4, 2.1, 3.5, 2.7, 2.6, hair, 9).ball(0, 25.6, 2.3, 2.3, 2, 1.8, hair, 7);
    for (const k of [-1, 1]) m.ball(k * 2.9, 29, 1.6, 1.5, 2.4, 2, hair, 6).rod([k * 0.3, 29.3, 4.5], [k * 3.2, 29.9, 3.5], 0.55, 0.12, hair, 5).ball(k * 4.5, 30, -0.2, 0.8, 1.2, 0.8, skin, 5).ball(k * 4.7, 28.8, 0, 0.6, 0.6, 0.6, gold2, 4);
    m.ball(0, 28.2, 4.35, 1.5, 0.45, 0.4, '#8a3a2a', 5);
    m.ball(0, 31.4, -1.6, 4.5, 4.6, 3.6, hair, 8);
    /* the tall gold crown with its points */
    m.cyl(0, 33.4, 0, 4.9, 4.6, 2.6, gold, 12).cyl(0, 36, 0, 4.4, 3.2, 3.4, gold, 12).cyl(0, 39.4, 0, 2.6, 1.2, 2.6, gold2, 10);
    m.rod([0, 41.6, 0], [0, 46.6, 0], 0.75, 0.05, gold2, 6).ball(0, 41.8, 0, 0.9, 0.9, 0.9, '#c01f2a', 5);
    for (const [x, z] of [[-4.6, 0], [4.6, 0], [0, 4.6]]) m.rod([x, 34.6, z], [x * 1.55, 40.4, z * 1.2], 1.3, 0.08, gold2, 5);
    m.ball(0, 34.8, 4.75, 0.85, 1.05, 0.5, '#c01f2a', 6);
    for (let i = 0; i < 12; i++) { const a = i * 0.524; m.ball(Math.cos(a) * 4.8, 33.8, Math.sin(a) * 4.8, 0.45, 0.45, 0.45, i % 2 ? '#eef6ff' : '#c01f2a', 4); }
    m.pop();
    return m;
  },

  /* ---------------- spirits ---------------- */
  /* no legs and no feet: a shroud that thins to rags, long hair, a bowed head, thin reaching arms.
     Drawn half seen through, with its eyes lit separately. */
  ghost(m, kind, pose) {
    const dark = kind === 'avathara';
    const cloth = dark ? '#2c1220' : '#dfeaf2', under = dark ? '#170810' : '#b7c8da', skin = dark ? '#5a2a30' : '#c4d2de', hair = dark ? '#0a0406' : '#1c2630', sway = pose ? 2.4 : -2.4;
    m.rod([sway * 1.6, 2, -9], [sway * 0.4, 16, -2], 0.3, 4.6, under, 9).rod([sway * 0.4, 16, -2], [0, 34, 1], 4.6, 6.4, cloth, 10).rod([0, 34, 1], [0, 43, 2.4], 6.4, 3.4, cloth, 10);
    for (let i = 0; i < 7; i++) { const a = i * 0.9, x = Math.cos(a) * 4.6, z = Math.sin(a) * 4.6 - 2; m.rod([x, 20, z], [x * 1.7 + sway * (i % 3 - 1), 1 + (i % 4) * 3, z * 1.5 - 5], 1.7, 0.08, i % 2 ? cloth : under, 4); }
    m.ball(0, 47.5, 4.2, 3.7, 4.6, 3.6, skin, 10).ball(0, 44.6, 5.6, 1.7, 2.2, 1.2, '#12060a', 6);
    for (const k of [-1, 1]) m.ball(k * 1.5, 48.6, 7.2, 1.15, 1.3, 0.8, '#0c0407', 6);
    m.ball(0, 50.4, 2, 4.8, 4, 4.8, hair, 9);
    for (let i = 0; i < 11; i++) { const a = 0.25 + i * 0.26, x = Math.cos(a + 1.57) * 4.6, z = 3.4 - Math.sin(a) * 4.8; m.rod([x * 0.8, 50.6, z], [x * 1.5 + sway * 0.5, 27 + (i * 7) % 13, z - 2.4], 1.15, 0.1, hair, 4); }
    for (const k of [-1, 1]) {
      const elbow = [k * 10, 35, 6], hand = [k * 7.6, 33 + (k > 0 ? sway * 0.8 : -sway * 0.8), 16];
      m.rod([k * 5, 40, 2], elbow, 2.6, 1.5, cloth, 6).rod(elbow, hand, 1.1, 0.6, skin, 5);
      for (let f = -1; f <= 1; f++) m.rod(hand, [hand[0] + f * 1.6, hand[1] - 3.2, hand[2] + 3.4], 0.34, 0.05, skin, 3);
    }
    return m;
  },

  fire(m, x, z) {
    for (let i = 0; i < 4; i++) { m.push(x, 0, z, i * 0.8); m.rod([-6, 1.5, 0], [6, 1.5, 0], 1.3, 1.3, '#4a2e18', 4); m.pop(); }
    m.rod([x, 1, z], [x, 13, z], 4, 0.2, '#ff8a1c', 5, 2).rod([x + 1, 1, z + 1], [x + 1, 9, z + 1], 2.4, 0.2, '#ffe27a', 4, 2);
  },

  /* ---------------- people ---------------- */
  LOOKS: {
    spear: { cloth: null, drape: '#2b5ea0', flap: '#2b5ea0', low: '#f2ead6', sash: '#a82a1e', hat: 'turban', hatCol: '#b8341f', weapon: 'spear', shield: '#8f96a0', metal: true, beard: '#1a1008' },
    archer: { cloth: '#5a7430', short: true, tunic: '#5a7430', low: '#c8a870', sash: '#6b4626', cross: '#5a3418', wraps: '#6a4420', hat: 'band', hatCol: '#3f5228', longhair: true, weapon: 'bow', beard: '#1a1008' },
    swordsman: { cloth: null, drape: '#74482a', low: '#7c5432', hem: 'short', border: '#c8a060', sash: '#2b5890', hat: 'turban', hatCol: '#2b5890', weapon: 'sword', shield: '#b8863c', metal: true, bracer: true, beard: '#1a1008' },
    hunter: { cloth: null, low: '#6b5030', sash: '#3a2a18', hat: 'knot', weapon: 'bow', beard: '#1a1008' },
    tracker: { cloth: null, low: '#5a4a2c', sash: '#7a3a1c', hat: 'band', hatCol: '#6a4a24', weapon: 'spear' },
    bearer: { cloth: null, low: '#6b5030', sash: '#3a2a18', hat: 'knot', weapon: 'carry' },
    gunner: { cloth: '#d6c49c', sleeve: '#d6c49c', longSleeve: true, tunic: '#d6c49c', border: '#8a7050', low: '#8a7252', breeches: '#8a7252', wraps: '#7a5a38', sash: '#5c3c26', hat: 'wrap', hatCol: '#f4eede', weapon: 'musket' },
    angam: { cloth: null, muscle: 1.13, low: '#b82a1c', hem: 'short', flap: '#8a1c12', sash: '#7a1810', hat: 'knot', weapon: 'sticks', shield: '#96622e', metal: true, beard: '#1a1008' },
    king: { cloth: '#5e0e1c', front: '#ead9a8', coat: '#5e0e1c', coatTrim: true, collar: true, belt: '#c9993c', low: '#f7f0dc', long: true, sash: '#d8a62e', hat: 'crown', weapon: 'sword', beard: '#1a1008', big: 1.2, royal: true, kingly: true, earring: true, sleeve: '#5e0e1c', shoes: '#c9993c' },
    leader: { cloth: '#5e1624', sleeve: '#5e1624', longSleeve: true, coat: '#5e1624', coatTrim: true, collar: true, belt: '#1c120c', front: '#c9993c', legs: '#4a121c', baggy: true, gaiters: '#e8dcbc', low: '#4a121c', hat: 'kandyan', hatCol: '#5e1624', weapon: 'banner', beard: '#2a1c10', big: 1.12, shoes: '#40200f' },
    crew: { cloth: null, drape: '#e0d4b4', low: '#e8dec2', hem: 'short', sash: '#8a2a22', hat: 'wrap', hatCol: '#f2ecdc' },
    sepoy: { cloth: '#8e261f', sleeve: '#8e261f', longSleeve: true, low: '#eee9dc', sash: '#f2efe6', hat: 'turban', hatCol: '#22222c', weapon: 'musket', legs: '#e2ddcc', pack: true, beard: '#1a1008' },
    redcoat: { cloth: '#9c241e', low: '#2a2e3a', sash: '#f6f3ea', hat: 'shako', weapon: 'bayonet', skin: '#e8b48e', legs: '#2a2e3a', tache: false, hairCol: '#6a4222', sleeve: '#9c241e', longSleeve: true, pack: true },
    malay: { cloth: '#2c3862', sleeve: '#2c3862', longSleeve: true, tunic: '#2c3862', low: '#29345c', legs: '#29345c', baggy: true, sash: '#a82a22', border: '#c8a860', hat: 'turban', hatCol: '#722848', weapon: 'sword', shoes: '#5a3418' },
    officer: { cloth: '#9c241e', low: '#efeadc', sash: '#e8c34a', hat: 'bicorn', weapon: 'sword', skin: '#eac0a0', legs: '#efeadc', epaulets: true, big: 1.08, tache: false, hairCol: '#7a5a34', sleeve: '#9c241e', longSleeve: true },
    porter: { fighter: true, cloth: null, low: '#b5a07a', hat: 'band', hatCol: '#d9cfae', weapon: 'pole' },
    /* the Sinhala rebels: undyed and earth-coloured cloth, and a rust-red band that marks them as one side */
    rebel: { cloth: null, drape: '#7e6244', low: '#6a5034', hem: 'short', sash: '#9a3a1a', hat: 'turban', hatCol: '#a8452c', weapon: 'club', beard: '#1a1008' },
    rebspear: { cloth: null, flap: '#8a6e48', low: '#b0986a', sash: '#9a3a1a', hat: 'band', hatCol: '#9a3a1a', weapon: 'spear', beard: '#1a1008' },
    rebsword: { cloth: null, drape: '#6e4e2c', low: '#d6caa6', hem: 'short', sash: '#9a3a1a', hat: 'turban', hatCol: '#b4642a', weapon: 'sword', beard: '#1a1008' },
    rebow: { cloth: null, cross: '#4a2c16', low: '#6b5a38', hem: 'short', sash: '#9a3a1a', hat: 'knot', weapon: 'bow', longhair: true },
    rebgun: { cloth: '#8a7a5a', sleeve: '#8a7a5a', low: '#4c4c40', breeches: '#4c4c40', sash: '#9a3a1a', hat: 'turban', hatCol: '#9a3a1a', weapon: 'musket', beard: '#1a1008' },
    rebtorch: { cloth: null, drape: '#5a4630', low: '#5a4630', hem: 'short', sash: '#9a3a1a', hat: 'band', hatCol: '#9a3a1a', weapon: 'torch' },
    rebchief: { cloth: '#5e361a', sleeve: '#5e361a', longSleeve: true, coat: '#5e361a', collar: true, belt: '#1c120c', low: '#efe8d6', sash: '#c0401c', hat: 'kandyan', hatCol: '#e8dcc0', weapon: 'banner', beard: '#2a1c10', earring: true, big: 1.1 },
    /* mounted men and the new foot of the king */
    horse: { cloth: '#2b5ea0', short: true, low: '#f2ead6', sash: '#e2b33a', hat: 'turban', hatCol: '#b8341f', weapon: 'spear', mount: '#6e4020', saddle: '#8a1f26', beard: '#1a1008' },
    guard: { cloth: '#7c161c', sleeve: '#7c161c', longSleeve: true, coat: '#7c161c', coatTrim: true, collar: true, belt: '#c9993c', front: '#e8c860', low: '#f4eedd', sash: '#e8b83a', hat: 'guardcap', weapon: 'sword', shield: '#c9a13b', metal: true, beard: '#1a1008' },
    mace: { cloth: null, muscle: 1.12, low: '#5a385c', hem: 'short', flap: '#c8922a', sash: '#c8922a', hat: 'band', hatCol: '#c8922a', weapon: 'mace', beard: '#1a1008' },
    vedda: { cloth: null, low: '#4c4a2a', hem: 'short', sash: '#5a3a1c', hat: 'hair', longhair: true, weapon: 'bow', beard: '#1a1008', skin: '#84502c' },
    /* the British, arm by arm */
    grenadier: { cloth: '#9a221c', low: '#262a34', legs: '#262a34', sash: '#f6f3ea', hat: 'bearskin', weapon: 'bayonet', skin: '#e8b48e', epaulets: true, big: 1.08, sleeve: '#9a221c', longSleeve: true, pack: true },
    rifle: { cloth: '#34502e', low: '#262c32', legs: '#262c32', sash: '#17171c', hat: 'shako', plume: '#3f7a34', weapon: 'musket', skin: '#e4b490', sleeve: '#34502e', longSleeve: true, pack: true },
    dragoon: { cloth: '#27407a', low: '#efeadc', legs: '#efeadc', sash: '#e8c34a', hat: 'helmet', weapon: 'sword', skin: '#e8b48e', epaulets: true, mount: '#2e2119', saddle: '#27407a', sleeve: '#27407a', longSleeve: true },
    pioneer: { cloth: '#9a221c', low: '#3a3a30', legs: '#3a3a30', sash: '#6b4a28', hat: 'shako', plume: '#e8e0cc', weapon: 'axe', apron: '#8a6a3a', skin: '#c08860', beard: '#2a1c10', sleeve: '#9a221c', longSleeve: true },
    man: { cloth: null, low: '#7c8258', hem: 'short', sash: '#8a5a34', hat: 'leaf' },
    load: { cloth: null, low: '#efe8d6', hat: 'band', hatCol: '#8a5a28', weapon: 'sack' },
    woman: { woman: true, tache: false, earring: true, cloth: '#d9ac48', short: true, low: '#b03a2c', border: '#e2b33a', sash: '#4a2a20', hat: 'bun', weapon: 'pot', long: true },
    monk: { tache: false, cloth: '#e0871a', drape: '#d0741a', low: '#d07a14', border: '#a85810', hat: 'shaven', weapon: 'fan', long: true, skin: '#a8682f' },
    drum: { cloth: null, cross: '#b0261c', low: '#f4efe0', border: '#b0261c', flap: '#b0261c', sash: '#b0261c', hat: 'turban', hatCol: '#f4efe0', weapon: 'drum' },
    dancer: { cloth: null, cross: '#d8d4c8', front: '#c92a20', low: '#f7f3ea', border: '#c92a20', sash: '#c92a20', hat: 'ves', weapon: 'none' },
    torch: { cloth: null, low: '#a8321f', hem: 'short', sash: '#7a1c10', hat: 'turban', hatCol: '#b0261c', weapon: 'torch' },
    kattadiya: { cloth: '#862019', sleeve: '#862019', low: '#8a2020', coat: '#8a2020', coatTrim: true, sash: '#e2b33a', hat: 'turban', hatCol: '#862019', weapon: 'torch', beard: '#2a1c10' },
    sanni: { cloth: null, low: '#a81e18', sash: '#f4efe0', hat: 'mask', weapon: 'none', big: 1.1 },
    holman: { ghost: true, cloth: '#eef4f8', low: '#e4ecf2', skin: '#cfdae2', long: true },
    avathara: { ghost: true, cloth: '#2a1420', low: '#160c12', skin: '#6a2c2c', long: true, big: 1.3 },
    mula: { cloth: null, low: '#efe8d6', sash: '#8a2a22', hat: 'knot', weapon: 'none', beard: '#c9c4b8', hairCol: '#c9c4b8' },
    trader: { cloth: '#4f6a3a', low: '#e3d8b8', sash: '#8a2a22', hat: 'turban', hatCol: '#d8d0bc' },
  },

  /* ---------------- each to his trade ---------------- */
  /* what a man, and where women do it a woman, wears and carries at each kind of work */
  TRADES: {
    paddy: { m: { cloth: null, low: '#d8c8a0', sash: '#8a3a22', hat: 'leaf', weapon: 'hoe' }, w: { woman: true, tache: false, earring: true, long: true, cloth: '#e8dcc0', low: '#8a3a2a', sash: '#5a7a3a', hat: 'bun', weapon: 'sickle' } },
    canal: { m: { cloth: null, low: '#8a7448', sash: '#3a2a18', hat: 'band', hatCol: '#a8572c', weapon: 'hoe' } },
    chena: { m: { cloth: null, low: '#4a5a3a', sash: '#c8922a', hat: 'turban', hatCol: '#c8922a', weapon: 'sickle' } },
    vegplot: { m: { cloth: null, low: '#3f6a3a', sash: '#d8c070', hat: 'turban', hatCol: '#e8e0cc', weapon: 'hoe' }, w: { woman: true, tache: false, long: true, cloth: '#e2a52c', low: '#2f6a3a', sash: '#c0443a', hat: 'bun', weapon: 'basket', load: '#4f9a3a' } },
    kos: { m: { cloth: null, low: '#7a5a2a', sash: '#4a7a2a', hat: 'knot', weapon: 'basket', load: '#b4a83a' } },
    garden: { m: { cloth: null, low: '#a85a2a', sash: '#2f4a2a', hat: 'turban', hatCol: '#a85a2a', weapon: 'basket', load: '#d8782a' } },
    polwatta: { m: { cloth: null, low: '#2f6a70', sash: '#d8c070', hat: 'band', hatCol: '#d8c070', weapon: 'basket', load: '#6a4a22' } },
    sekkuwa: { m: { cloth: null, low: '#c8922a', sash: '#4a2a18', apron: '#6a4a22', hat: 'knot', weapon: 'none' } },
    fishery: { m: { cloth: null, low: '#2a4a6c', sash: '#e8e0cc', hat: 'leaf', weapon: 'net' } },
    woodcutter: { m: { cloth: null, low: '#3f4a2a', sash: '#c0402c', hat: 'band', hatCol: '#c0402c', weapon: 'axe' } },
    quarry: { m: { cloth: null, low: '#8a8478', sash: '#4a4238', hat: 'turban', hatCol: '#a8a294', weapon: 'hammer', skin: '#9a6436' } },
    furnace: { m: { cloth: null, low: '#3a3028', sash: '#8a2a18', apron: '#4a2e1a', hat: 'turban', hatCol: '#8a2a18', weapon: 'hammer', skin: '#8a5630', beard: '#1a1008' } },
    smithy: { m: { cloth: null, low: '#5a3a2a', sash: '#2a2a2e', apron: '#3a2418', hat: 'band', hatCol: '#3a2418', weapon: 'hammer', beard: '#1a1008' } },
    swordsmith: { m: { cloth: null, low: '#7a1f1a', sash: '#e2b33a', apron: '#2e1c12', hat: 'turban', hatCol: '#2a2a2e', weapon: 'hammer', beard: '#2a1c10' } },
    gunsmith: { m: { cloth: '#8a8a78', low: '#44443a', sash: '#2a2a2e', apron: '#2e1c12', hat: 'turban', hatCol: '#d9cfae', weapon: 'hammer' } },
    fletcher: { m: { cloth: '#4d7a34', low: '#d9cfae', sash: '#6b4a28', hat: 'band', hatCol: '#6b4a28', weapon: 'bow' } },
    armory: { m: { cloth: '#2f4a6c', low: '#e8e0cc', sash: '#b0392a', hat: 'turban', hatCol: '#2f4a6c', weapon: 'none' } },
    cottonfield: { m: { cloth: null, low: '#b8a06a', sash: '#3a5a7a', hat: 'turban', hatCol: '#f0e8d4', weapon: 'basket', load: '#f6f3ea' }, w: { woman: true, tache: false, long: true, cloth: '#f0e8d4', low: '#3a5a8a', sash: '#c0443a', hat: 'bun', weapon: 'basket', load: '#f6f3ea' } },
    loom: { m: { cloth: '#f0e8d4', low: '#b0261c', sash: '#e2b33a', hat: 'turban', hatCol: '#f0e8d4', weapon: 'none' }, w: { woman: true, tache: false, earring: true, long: true, cloth: '#f6f1e2', low: '#b0261c', sash: '#e2b33a', hat: 'bun', weapon: 'none' } },
    mill: { m: { cloth: null, low: '#d9c7a0', sash: '#6b4a28', hat: 'turban', hatCol: '#e8dcc0', weapon: 'sack' }, w: { woman: true, tache: false, long: true, cloth: '#a8572c', low: '#6a4a2a', sash: '#d8c070', hat: 'bun', weapon: 'pot' } },
    granary: { m: { cloth: '#e3d8b8', low: '#8a6a2a', sash: '#8a2a22', hat: 'turban', hatCol: '#d9c27a', weapon: 'sack' } },
    store: { m: { cloth: '#f4f0e2', low: '#f4f0e2', sash: '#8a2a22', hat: 'turban', hatCol: '#f4f0e2', weapon: 'ola' } },
    madige: { m: { cloth: '#4f6a3a', low: '#e3d8b8', sash: '#8a2a22', hat: 'turban', hatCol: '#d8d0bc', weapon: 'pole' } },
    ambalama: { m: { cloth: '#8a5a7a', low: '#e8e0cc', sash: '#d8c070', hat: 'turban', hatCol: '#8a5a7a', weapon: 'pot' } },
    devale: { m: { cloth: null, low: '#f8f4e6', sash: '#c22c1e', hat: 'turban', hatCol: '#f8f4e6', weapon: 'torch', beard: '#c9c4b8' } },
    hunter: { m: { cloth: null, low: '#6b5030', sash: '#3a2a18', hat: 'knot', weapon: 'bow', beard: '#1a1008' } },
  },

  /* the name of the look for one of the people about: kind is 'man', 'woman' or 'load' */
  dress(kind, job) {
    const T = this.TRADES[job];
    if (!T) return kind;
    const woman = kind === 'woman' && T.w, key = 'job_' + job + (woman ? '_w' : kind === 'load' ? '_l' : '');
    if (!this.LOOKS[key]) this.LOOKS[key] = kind === 'load' ? Object.assign({}, T.m, { weapon: 'sack' }) : woman ? T.w : T.m;
    return key;
  },

  /* ---------------- how a body moves ---------------- */
  /* poses: 0 standing, 1 and 2 walking, 3 the blow lands, 4 drawing back, 5 following through, 6 on guard.
     Each arm is [swing, out, elbow]: a swing below zero brings the arm forward, -1.5 is straight ahead.
     Each leg is [thigh, knee], left then right. w is the tilt of the weapon: 0 upright, 1.5 level. */
  IDLE: { lean: 0, twist: 0, r: [0.02, 0.06, -0.15], l: [-0.02, 0.06, -0.15], legs: [[0, 0], [0, 0]] },
  WALK: [
    { lean: 0.07, twist: -0.06, r: [-0.42, 0.06, -0.4], l: [0.42, 0.06, -0.2], legs: [[-0.55, 0.12], [0.42, 0.62]] },
    { lean: 0.07, twist: 0.06, r: [0.42, 0.06, -0.2], l: [-0.42, 0.06, -0.4], legs: [[0.42, 0.62], [-0.55, 0.12]] },
  ],
  STANCE: {
    blade: {
      6: { lean: 0.12, twist: 0.15, r: [-0.55, 0.2, -1.0], l: [-0.9, 0.1, -0.9], legs: [[-0.4, 0.35], [0.3, 0.35]], w: 0.5 },
      4: { lean: -0.14, twist: 0.45, r: [-2.7, 0.35, -0.7], l: [-1.1, 0.2, -0.6], legs: [[-0.3, 0.3], [0.4, 0.4]], w: -1.0 },
      3: { lean: 0.38, twist: -0.45, r: [-1.25, 0, -0.15], l: [0.1, 0.35, -0.7], legs: [[-0.85, 0.7], [0.55, 0.15]], w: 1.8 },
      5: { lean: 0.3, twist: -0.6, r: [-0.35, -0.12, -0.35], l: [0.3, 0.4, -0.6], legs: [[-0.7, 0.6], [0.5, 0.25]], w: 2.55 },
    },
    spear: {
      6: { lean: 0.1, twist: 0.25, r: [-0.1, 0.12, -1.3], l: [-1.05, 0.1, -0.7], legs: [[-0.4, 0.35], [0.35, 0.3]], w: 1.4 },
      4: { lean: -0.12, twist: 0.55, r: [0.75, 0.25, -1.7], l: [-1.2, 0.1, -0.5], legs: [[-0.25, 0.25], [0.5, 0.5]], w: 1.5 },
      3: { lean: 0.42, twist: -0.4, r: [-1.5, 0, -0.05], l: [-0.4, 0.35, -0.8], legs: [[-0.95, 0.75], [0.7, 0.1]], w: 1.57 },
      5: { lean: 0.28, twist: -0.3, r: [-1.15, 0, -0.35], l: [-0.5, 0.3, -0.8], legs: [[-0.7, 0.55], [0.55, 0.15]], w: 1.72 },
    },
    sticks: {
      6: { lean: 0.22, twist: 0.1, r: [-1.0, 0.25, -1.5], l: [-1.15, 0.25, -1.3], legs: [[-0.6, 0.6], [0.35, 0.55]], w: 0.5 },
      4: { lean: 0.05, twist: 0.5, r: [-2.7, 0.3, -1.1], l: [-1.4, 0.2, -0.9], legs: [[-0.4, 0.6], [0.5, 0.7]], w: -0.6 },
      /* a high kick, arms thrown wide to hold the balance */
      3: { lean: -0.34, twist: -0.25, r: [0.5, 0.9, -0.5], l: [-1.3, 0.8, -0.9], legs: [[0.12, 0.2], [-1.65, 0.15]], w: 2.2 },
      5: { lean: 0.36, twist: -0.55, r: [-1.3, 0, -0.2], l: [0.4, 0.5, -1.0], legs: [[-0.8, 0.7], [0.55, 0.25]], w: 1.7 },
    },
    fist: {
      6: { lean: 0.12, twist: 0.1, r: [-0.7, 0.15, -1.6], l: [-0.9, 0.15, -1.4], legs: [[-0.4, 0.35], [0.3, 0.3]], w: 0.5 },
      4: { lean: -0.05, twist: 0.45, r: [0.2, 0.2, -1.9], l: [-1.0, 0.15, -1.3], legs: [[-0.3, 0.3], [0.4, 0.4]], w: 0 },
      3: { lean: 0.3, twist: -0.45, r: [-1.55, 0, -0.05], l: [-0.5, 0.2, -1.7], legs: [[-0.8, 0.65], [0.55, 0.15]], w: 1.6 },
      5: { lean: 0.2, twist: -0.3, r: [-1.0, 0.1, -0.7], l: [-0.6, 0.2, -1.5], legs: [[-0.6, 0.5], [0.4, 0.2]], w: 1.6 },
    },
    bow: {
      6: { lean: 0, twist: 0.5, r: [-0.35, 0.1, -0.9], l: [-0.8, 0.1, -0.5], legs: [[-0.35, 0.2], [0.3, 0.2]], w: 0.3 },
      4: { lean: -0.04, twist: 1.1, r: [-1.45, 0.2, -2.45], l: [-1.55, 0, -0.02], legs: [[-0.45, 0.2], [0.4, 0.2]], w: 0, drawn: true, level: true },
      3: { lean: -0.04, twist: 1.1, r: [-1.0, 0.55, -2.2], l: [-1.55, 0, -0.02], legs: [[-0.45, 0.2], [0.4, 0.2]], w: 0.14, level: true },
      5: { lean: 0.05, twist: 0.5, r: [-2.9, 0.25, -1.7], l: [-0.9, 0.1, -0.5], legs: [[-0.4, 0.25], [0.35, 0.25]], w: 0.4 },
    },
    gun: {
      6: { lean: 0.05, twist: 0.15, r: [-0.45, 0.1, -0.9], l: [-0.75, -0.25, -0.8], legs: [[-0.35, 0.25], [0.3, 0.25]], gun: [2.6, 19.5, 4.4, -0.5] },
      4: { lean: 0.08, twist: 0.35, r: [-1.0, 0.15, -1.5], l: [-1.5, -0.35, -0.1], legs: [[-0.55, 0.35], [0.45, 0.2]], gun: [2.4, 24.4, 6, 0.02], level: true },
      3: { lean: -0.2, twist: 0.35, r: [-1.15, 0.2, -1.6], l: [-1.65, -0.35, -0.1], legs: [[-0.5, 0.25], [0.55, 0.35]], gun: [2.4, 25.6, 4, -0.17], level: true },
      5: { lean: 0.1, twist: 0, r: [-1.5, -0.1, -1.2], l: [-0.7, -0.4, -0.9], legs: [[-0.2, 0.15], [0.2, 0.15]], gun: [1.6, 12, 8, -1.5] },
    },
    /* those who do not fight: the third pose is for drummers and dancers */
    none: { 3: { lean: -0.06, twist: -0.3, r: [-1.7, 0.45, -0.5], l: [-1.0, 0.7, -0.6], legs: [[-0.5, 0.7], [0.1, 0.1]], w: 0 } },
  },
  CLASS: { spear: 'spear', sword: 'blade', club: 'blade', mace: 'blade', axe: 'blade', banner: 'blade', sticks: 'sticks', bow: 'bow', musket: 'gun', bayonet: 'gun', pole: 'fist' },

  /* the walk at any point of a pair of steps (0 to 1): the foot on the ground stays nearly straight and the one going
     forward bends to clear it, arms swing against legs, shoulders turn and the weight moves over the standing foot */
  gait(f) {
    const a = f * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const leg = (c, s) => [-0.52 * c - 0.03, 0.08 + Math.max(0, -s) ** 1.4 * 1.05 + Math.max(0, s) * 0.14];
    return { lean: 0.09, twist: -0.11 * c, sway: -0.55 * s, swing: c, beat: Math.cos(2 * a),
      r: [-0.5 * c, 0.07, -0.22 - 0.38 * Math.max(0, c)], l: [0.5 * c, 0.07, -0.22 - 0.38 * Math.max(0, -c)],
      legs: [leg(c, s), leg(-c, -s)] };
  },

  stance(L, pose) {
    const cls = this.CLASS[L.weapon] || (L.fighter ? 'fist' : 'none'), t = this.STANCE[cls];
    const walk = pose >= 10 ? this.gait((pose - 10) / 16) : pose === 1 || pose === 2 ? this.WALK[pose - 1] : null;
    const at = walk || t[pose] || (cls === 'none' && pose > 3 ? t[3] : null) || this.IDLE;
    const out = Object.assign({}, at);
    if (at === this.IDLE || walk) {
      if (cls === 'gun') { out.r = [-0.45, 0.06, -0.7]; out.l = [-0.7, -0.25, -0.9]; out.gun = [2.6, 20, 4, -0.55]; }
      if (L.weapon === 'carry') { out.r = [-2.3, 0.1, -0.9]; }
      out.w = { spear: 0.1, sword: 0.6, club: 0.5, mace: 0.5, axe: 0.4, banner: 0.9, sticks: 0.9, bow: 0.3 }[L.weapon] || 0;
      if (pose >= 10) {
        /* what is carried rides with the step; the arm that holds it swings less */
        if (cls === 'gun') out.gun = [2.6, 20 + walk.beat * 0.45, 4 + walk.swing * 0.5, -0.55];
        else if (L.weapon && L.weapon !== 'carry') { out.r = [walk.r[0] * 0.45 - 0.22, 0.09, -0.55]; out.w += walk.swing * 0.08; }
      }
    }
    return out;
  },

  shade(col, k) { const c = Shape.rgb(col); return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)]; },

  /* a face that can be read: eyes with whites, brows, a nose, lips, ears, and hair on the lip */
  face(m, L, skin) {
    const hair = L.hairCol || '#160d07';
    m.ball(0, 30.4, 0, 4.4, 4.8, 4.4, skin, 9).ball(0, 27.7, 1.9, 2.5, 1.9, 2.2, skin, 7);
    if (L.hat === 'mask') return;
    for (const k of [-1, 1]) {
      if (L.ghost) { m.ball(k * 1.7, 31.2, 3.9, 1.1, 1.3, 0.7, '#14080a', 6); continue; }
      m.ball(k * 1.72, 31.25, 3.88, 1.08, 0.68, 0.55, '#f6efe2', 6).ball(k * 1.66, 31.22, 4.36, 0.52, 0.6, 0.3, '#24120a', 5);
      m.rod([k * 0.62, 31.85, 4.42], [k * 2.85, 31.72, 3.82], 0.24, 0.2, this.shade(skin, 0.55), 4);
      m.rod([k * 0.66, 32.66, 4.34], [k * 2.95, 32.5, 3.66], 0.36, 0.2, hair, 4);
      m.ball(k * 4.34, 30.6, 0.1, 0.8, 1.4, 0.95, this.shade(skin, 0.92), 6);
      if (L.earring) m.ball(k * 4.7, 29.1, 0.3, 0.55, 0.65, 0.55, '#f2c33d', 5);
    }
    if (L.ghost) { m.ball(0, 27.9, 3.7, 1.2, 1.5, 0.7, '#14080a', 6); return; }
    m.rod([0, 31.6, 4.2], [0, 29.75, 5.25], 0.36, 0.62, this.shade(skin, 1.08), 6);
    for (const k of [-1, 1]) m.ball(k * 0.56, 29.55, 4.62, 0.5, 0.44, 0.48, this.shade(skin, 0.9), 5);
    m.box(0, 27.98, 3.95, 2.2, 0.36, 0.55, '#5c1f1a').box(0, 27.45, 3.86, 1.7, 0.5, 0.55, L.woman ? '#b0433c' : '#8e4a3a');
    if (L.tache !== false) for (const k of [-1, 1]) m.rod([0, 28.82, 4.5], [k * 2.3, 28.05, 3.72], 0.52, 0.16, L.beard || hair, 4);
    if (L.beard) { m.ball(0, 26.6, 2.5, 2.9, 2.3, 2.2, L.beard, 7); for (const k of [-1, 1]) m.rod([k * 3.9, 30, 1.2], [k * 1.6, 26.6, 3.2], 0.7, 1.1, L.beard, 5); }
  },

  /* a wrapped cloth that goes where the legs go: each ring of it is drawn round wherever both legs are at that
     height, so that a step stretches the cloth and no leg comes through it. The top ring sways with the body. */
  wrap(m, legs, top, bottom, rTop, rBottom, col, sway) {
    const rows = 5, around = 14, c = Shape.rgb(col), ring = [];
    const bones = legs.map(([t, k]) => { const y = 13 - 6.2 * Math.cos(t), z = -6.2 * Math.sin(t); return [[13, 0], [y, z], [y - 5.6 * Math.cos(t + k), z - 5.6 * Math.sin(t + k)]]; });
    for (let j = 0; j <= rows; j++) {
      const v = j / rows, y = top + (bottom - top) * v, r = Math.max(rTop + (rBottom - rTop) * v, y > 14 ? 5 : 5.3);
      let front = r * 0.82, back = -r * 0.82;
      for (const leg of bones) for (let i = 0; i < 2; i++) {
        const [a, b] = [leg[i], leg[i + 1]];
        if ((y - a[0]) * (y - b[0]) > 0 || a[0] === b[0]) continue;
        const z = Math.max(-6.5, Math.min(6.5, a[1] + (b[1] - a[1]) * (a[0] - y) / (a[0] - b[0])));
        front = Math.max(front, z + 2.6); back = Math.min(back, z - 2.6);
      }
      const cz = (front + back) / 2, d = (front - back) / 2, lean = (sway || 0) * (1 - v);
      ring.push(Array.from({ length: around }, (_, i) => {
        const t = i / around * Math.PI * 2, co = Math.cos(t), si = Math.sin(t), fold = 1 + 0.045 * v * Math.sin(t * 7);
        return [lean + r * fold * Math.sign(co) * Math.abs(co) ** 0.65, y, cz + d * fold * Math.sign(si) * Math.abs(si) ** 0.65];
      }));
    }
    const at = (j, i) => ring[j][(i + around) % around];
    const normal = (j, i) => {
      const a = at(j, i + 1), b = at(j, i - 1), e = at(Math.max(0, j - 1), i), f = at(Math.min(rows, j + 1), i);
      const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], w = [f[0] - e[0], f[1] - e[1], f[2] - e[2]];
      let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const l = Math.hypot(n[0], n[1], n[2]) || 1, p = at(j, i), out = n[0] * p[0] + n[2] * p[2] < 0 ? -1 : 1;
      return n.map((x) => x / l * out);
    };
    for (let j = 0; j < rows; j++) for (let i = 0; i < around; i++) for (const [a, b] of [[j, i], [j + 1, i + 1], [j + 1, i], [j, i], [j, i + 1], [j + 1, i + 1]]) m.vert(at(a, b), normal(a, b), c, 0);
    return m;
  },

  /* a head and body in a pose */
  person(m, L, pose, scale) {
    const s = (scale || 1) * (L.big || 1), skin = L.skin || '#a96c3c', gold = '#f2c33d', chest = L.cloth || skin;
    const P = this.stance(L, pose), was = m.mat, w = L.weapon;
    /* a long cloth allows only a short step */
    const legs = L.ride ? [[-1.3, 1.35], [-1.3, 1.35]] : L.long ? P.legs.map(([t, k]) => [t * 0.6, k * 0.6]) : P.legs;
    m.push(0, 0, 0, 0, 0, 0, s);
    /* bent knees lower the whole body, so the feet stay on the ground */
    const drop = L.ride ? 0 : 13 - Math.max(...legs.map(([t, k]) => 6.2 * Math.cos(t) + 6.8 * Math.cos(t + k)));
    m.push(0, -Math.max(0, drop), 0);
    legs.forEach(([thigh, knee], i) => {
      const leg = L.ride ? L.low : L.legs || skin;
      /* astride: the legs go out over the barrel of the horse */
      m.push((i ? 1 : -1) * (L.ride ? 6 : 2.8), 13, 0, 0, thigh);
      m.rod([0, 0, 0], [0, -6.2, 0], 2.25, 1.8, leg, 6).ball(0, -6.2, 0, 1.75, 1.75, 1.75, leg, 5);
      m.push(0, -6.2, 0, 0, knee).rod([0, 0, 0], [0, -5.6, 0], 1.75, 1.35, L.legs || skin, 6).box(0, -6.8, 1.4, 3.8, 1.8, 6, '#4a2e1a').pop();
      m.pop();
    });
    if (L.ride) m.cyl(0, 12.4, 0, 5, 4.6, 4, L.low, 8); else if (L.long) this.wrap(m, legs, 16, 3, 4.6, 6, L.low, P.sway); else this.wrap(m, legs, 16, 8.4, 4.7, 5.6, L.low, P.sway);
    /* everything above the hips leans and turns with the blow */
    m.push(P.sway || 0, 15, 0, P.twist, P.lean).push(0, -15, 0);
    m.cyl(0, 15, 0, 4.4, 5.4, 9.6, chest, 8);
    if (L.sash) m.cyl(0, 14.4, 0, 5, 5, 2, L.sash, 8);
    if (L.cloth === '#e0871a') m.rod([-4.6, 24, 3], [4, 15, 4.6], 1.4, 1.4, '#b86012', 4);
    m.ball(0, 24.4, 0, 6, 2.4, 3.6, chest, 7).cyl(0, 24.6, 0, 1.8, 1.7, 2.4, skin, 6);
    /* the head keeps looking where the body is going */
    m.push(0, 26, 0, -P.twist * 0.85, -P.lean * 0.6).push(0, -26, 0);
    m.mat = Textures.FLAT;
    this.face(m, L, skin);
    const hairCol = L.hairCol || '#140c06';
    const flatly = (draw) => () => { const k = m.mat; m.mat = Textures.FLAT; draw(); m.mat = k; };
    const hair = flatly(() => m.ball(0, 31.9, -1.15, 4.75, 3.9, 4.5, hairCol, 9));
    const nape = flatly(() => m.ball(0, 30.9, -1.7, 4.3, 3.4, 3.5, hairCol, 8));
    m.mat = was;
    switch (L.hat) {
      case 'turban': nape(); m.ball(0, 35, 0, 5.3, 3, 5.3, L.hatCol, 9).ball(0.6, 37.1, 0, 2.8, 2.1, 2.8, L.hatCol, 7).rod([-4.6, 34.2, 2.4], [4, 36.6, 3], 0.8, 0.8, this.shade(L.hatCol, 0.82), 5); break;
      case 'band': hair(); m.cyl(0, 33.1, -0.2, 4.95, 4.7, 1.9, L.hatCol, 9); break;
      case 'knot': hair(); m.ball(0, 36.4, -2, 2.4, 2.4, 2.4, hairCol, 6).cyl(0, 33.2, -0.2, 4.9, 4.8, 1.2, '#c22c1e', 9); break;
      case 'bun': hair(); m.ball(0, 30.6, -4.8, 3, 3, 2.8, hairCol, 7); break;
      case 'shaven': m.ball(0, 32.9, -0.5, 4.3, 2.8, 4.25, '#8a5a30', 9); break;
      case 'crown':
        hair(); m.cyl(0, 33.4, 0, 5.2, 5.6, 2.6, gold, 10).cyl(0, 36, 0, 4.4, 3.4, 3.4, gold, 8).cyl(0, 39.4, 0, 2.8, 1.2, 4.2, gold, 8).ball(0, 44.8, 0, 1.5, 2, 1.5, '#ffe9a0', 6, 2);
        m.ball(0, 34.7, 5.4, 1, 1.1, 0.7, '#c0201c', 5); for (const k of [-1, 1]) m.ball(k * 5.2, 31, -0.4, 1.1, 2, 1.1, gold, 5);
        break;
      case 'kandyan': hair(); m.cyl(0, 33.6, 0, 4.6, 8, 4.4, '#f8f4e6', 4).cyl(0, 38, 0, 8.2, 8.2, 0.9, gold, 4).cyl(0, 38.8, 0, 1, 0.3, 5, gold, 5); break;
      case 'shako': nape(); m.cyl(0, 33.6, 0, 4.4, 4.8, 9, '#17171c', 8).box(0, 33.6, 4.4, 6, 0.8, 3, '#17171c').box(0, 36.2, 4.7, 2.4, 2.4, 0.6, gold).cyl(0, 42.6, 0, 1.6, 0.6, 5.4, L.plume || '#f6f3ea', 5); break;
      case 'bearskin': nape(); m.ball(0, 39.5, 0, 6, 8.6, 5.8, '#141212', 9).box(0, 35.4, 5.2, 3.2, 2.6, 0.6, gold).rod([-5, 37, 2], [-6.4, 46, 1], 0.9, 1.6, '#f6f3ea', 5); break;
      case 'helmet': nape(); m.ball(0, 34.4, 0, 4.9, 3.6, 4.9, '#c9a044', 10).box(0, 33.4, 4.4, 5.6, 0.7, 2.6, '#17171c').rod([0, 37.6, 3.6], [0, 40, -1], 1.2, 1.8, '#1a1412', 6).rod([0, 40, -1], [0, 33, -7.4], 1.8, 0.4, '#1a1412', 6); break;
      case 'bicorn': nape(); m.ball(0, 35.8, 0, 8.4, 3.8, 3, '#17171c', 8).box(0, 35.4, 2.8, 2, 2, 0.8, gold).cyl(0, 38.4, 0, 1.2, 0.3, 4.6, '#d22f22', 4); break;
      case 'leaf': nape(); m.cyl(0, 33.4, 0, 9.4, 1.2, 5.4, '#d4b766', 12).cyl(0, 33.2, 0, 9.6, 9.6, 0.6, '#a8894a', 12); break;
      case 'mask': {
        /* a sanni mask: staring eyes, fangs, a lolling tongue and a crown of leaves */
        hair();
        m.box(0, 25.6, 4.6, 11, 12.4, 2, '#b8241c');
        for (const k of [-1, 1]) m.ball(k * 2.7, 34, 5.8, 2.2, 2.4, 1.2, '#f8f4e6', 6).ball(k * 2.7, 34, 6.9, 0.9, 1, 0.5, '#100806', 4).tri([k * 3.2, 29.6, 6], [k * 1.6, 29.6, 6], [k * 2.4, 26.4, 6], '#f8f4e6').tri([k * 1.6, 29.6, 6], [k * 3.2, 29.6, 6], [k * 2.4, 26.4, 6], '#f8f4e6');
        m.box(0, 29.2, 5.7, 7, 2, 0.6, '#140806').box(0, 26.2, 6.1, 2, 3.4, 0.5, '#e8582a').box(0, 37.6, 4.8, 12, 2, 1.6, '#f2c33d');
        for (let i = -4; i <= 4; i++) m.rod([i * 1.3, 39, 4], [i * 3, 49 - Math.abs(i) * 1.2, 2], 1.3, 0.2, i % 2 ? '#3f8a34' : '#d8b030', 4);
        break;
      }
      case 'ves': hair(); for (let i = -4; i <= 4; i++) m.rod([0, 33.4, 1], [i * 2.4, 45 - Math.abs(i) * 1.4, 0], 1, 0.3, '#eceef4', 4); m.cyl(0, 33.2, 0, 5, 5, 2.2, gold, 8).ball(0, 35.6, 4.6, 2, 2.6, 1, gold, 5); break;
      default: if (!L.ghost) hair();
    }
    m.pop().pop();
    if (L.royal) { m.ball(0, 22.2, 4.6, 2.8, 1.8, 0.7, gold, 6).ball(0, 19.4, 5, 1.2, 1.4, 0.6, '#c0201c', 5); for (const k of [-1, 1]) m.ball(k * 6, 25, 0, 2.6, 1.6, 2.6, gold, 6); }
    if (L.epaulets) for (const k of [-1, 1]) m.ball(k * 6, 25, 0, 2.4, 1.4, 2.4, gold, 5);

    /* arms: shoulder, elbow and hand. What the hand holds is tilted by P.w whatever the arm does */
    const arm = (side, [rx, rz, el], hold) => {
      m.push(side * 6, 23.6, 0, P.level ? -P.twist : 0, rx, side * rz);
      m.ball(0, 0, 0, 2.15, 2.15, 2.15, chest, 6).rod([0, 0, 0], [0, -5, 0], 1.8, 1.4, L.sleeve || skin, 6);
      m.push(0, -5, 0, 0, el).ball(0, 0, 0, 1.38, 1.38, 1.38, skin, 5).rod([0, 0, 0], [0, -5, 0.4], 1.38, 1.05, skin, 6).ball(0, -5.5, 0.55, 1.45, 1.55, 1.45, skin, 6);
      if (hold) { m.push(0, -5.5, 0.55).push(0, 0, 0, 0, -(rx + el)); hold(); m.pop().pop(); }
      m.pop().pop();
    };
    const tilted = (a, draw) => () => { m.push(0, 0, 0, 0, a); draw(); m.pop(); };
    const stick = () => m.rod([0, -3, 0], [0, 15, 0], 1, 0.9, '#8a6434', 5);
    let right = null, left = null;
    if (w === 'spear') right = tilted(P.w, () => m.rod([0, -12, 0], [0, 28, 0], 0.75, 0.75, '#8a6434', 5).rod([0, 28, 0], [0, 30, 0], 1.1, 1.1, gold, 5).rod([0, 30, 0], [0, 37, 0], 2, 0.1, '#e8edf4', 4));
    else if (w === 'sword') right = tilted(P.w, () => m.box(0, -0.4, 0, 4.4, 1.2, 1.8, gold).ball(0, -2.8, 0, 1.3, 1.3, 1.3, gold, 5).rod([0, 0, 0], [0, 12, 0.5], 1.15, 1.3, '#e8edf4', 4).rod([0, 12, 0.5], [0, 18.5, -0.6], 1.3, 0.15, '#dfe6ee', 4));
    else if (w === 'club') right = tilted(P.w, () => m.rod([0, -3, 0], [0, 14, 0], 1, 2.2, '#5a3a1c', 6));
    else if (w === 'mace') right = tilted(P.w, () => { m.rod([0, -3, 0], [0, 13, 0], 0.9, 1.1, '#6b4a28', 6).ball(0, 15.6, 0, 3.4, 3.6, 3.4, '#5a5e68', 8); for (let i = 0; i < 6; i++) { const a = i * 1.047; m.rod([Math.cos(a) * 2.6, 15.6, Math.sin(a) * 2.6], [Math.cos(a) * 5.4, 15.6, Math.sin(a) * 5.4], 0.8, 0.1, '#c9ccd2', 4); } m.rod([0, 18, 0], [0, 21.6, 0], 0.9, 0.1, '#c9ccd2', 4); });
    else if (w === 'sticks') { right = tilted(P.w, stick); left = tilted(P.w * 0.55, stick); }
    else if (w === 'banner') right = tilted(P.w, () => m.box(0, -0.4, 0, 3.6, 1, 1.6, gold).rod([0, 0, 0], [0, 16, 0], 1.2, 0.2, '#e8edf4', 4));
    else if (w === 'torch') right = tilted(0, () => m.rod([0, -4, 0], [0, 20, 0], 0.9, 0.9, '#5a3a1c', 4).rod([0, 20, 0], [0, 29, 0], 3, 0.2, '#ff8a1c', 5, 2).rod([0, 20, 0], [0, 25, 0], 2, 0.2, '#ffe27a', 4, 2));
    else if (w === 'hoe') right = tilted(0.35, () => m.rod([0, -4, 0], [0, 20, 0], 0.8, 0.8, '#8a6434', 5).box(0, 19, 3, 6, 1.6, 7, '#6a6e78'));
    else if (w === 'axe') right = tilted(0.35, () => { m.rod([0, -4, 0], [0, 17, 0], 0.85, 0.85, '#8a6434', 5).box(0, 12.6, 3, 1.4, 6, 5, '#7a808a'); m.tri([0, 12.6, 5.4], [0, 18.6, 5.4], [0, 20.4, 7.6], '#dfe4ea'); });
    else if (w === 'hammer') right = tilted(0.45, () => m.rod([0, -4, 0], [0, 14, 0], 0.85, 0.85, '#8a6434', 5).box(0, 13, 0, 4.4, 4.4, 8, '#4a4e58'));
    else if (w === 'sickle') right = tilted(0.6, () => m.rod([0, -3, 0], [0, 4, 0], 0.9, 0.9, '#8a6434', 5).rod([0, 4, 0], [0, 10, 2], 0.6, 0.5, '#b9c0ca', 4).rod([0, 10, 2], [0, 11.4, 6.6], 0.5, 0.1, '#b9c0ca', 4));
    else if (w === 'net') right = tilted(0.25, () => { m.rod([0, -4, 0], [0, 16, 0], 0.7, 0.7, '#8a6434', 5); for (let i = -2; i <= 2; i++) m.rod([0, 16, 0], [i * 2.6, 27, 2 - Math.abs(i)], 0.25, 0.25, '#d9d2bc', 3).rod([-6 + Math.abs(i), 19 + (i + 2) * 1.9, 1], [6 - Math.abs(i), 19 + (i + 2) * 1.9, 1], 0.22, 0.22, '#d9d2bc', 3); });
    else if (w === 'ola') right = tilted(0, () => m.box(0, 1, 1.5, 9, 3.4, 1.4, '#d8bc72').box(0, 2.4, 1.5, 9.4, 0.6, 1.8, '#7a3320'));
    else if (w === 'fan') right = tilted(0, () => m.rod([0, -4, 0], [0, 14, 0], 0.6, 0.6, '#7a5a34', 3).ball(0, 17, 0, 3.4, 4.4, 0.8, '#d9c27a', 7));
    if (w === 'bow') {
      left = tilted(P.w, () => {
        const pts = [];
        for (let i = 0; i <= 8; i++) { const a = -1.25 + i * 0.3125; pts.push([0, Math.sin(a) * 14, Math.cos(a) * 6 - 2.4]); }
        for (let i = 0; i < 8; i++) m.rod(pts[i], pts[i + 1], 0.95, 0.95, '#c08a48', 4);
        /* the string comes back to the cheek, the arrow with it */
        if (P.drawn) { m.rod(pts[0], [0, 0, -11], 0.22, 0.22, '#f4f4ee', 3).rod([0, 0, -11], pts[8], 0.22, 0.22, '#f4f4ee', 3); m.rod([0, 0, -11], [0, 0, 8], 0.35, 0.35, '#f4e2b0', 4).rod([0, 0, 8], [0, 0, 12], 1.1, 0.1, '#dfe4ea', 4); }
        else m.rod(pts[0], pts[8], 0.22, 0.22, '#f4f4ee', 3);
      });
    }
    if (L.shield) left = () => { m.push(0, 1.4, 0.6, 0, 0); m.ball(-1.4, 0, 1.8, 5, 6.2, 1.3, L.shield, 10).ball(-1.4, 0, 3, 3.2, 4, 0.7, this.shade(L.shield, 1.25), 9).ball(-1.4, 0, 3.6, 1.5, 1.8, 0.9, '#e2b33a', 6); m.pop(); };
    arm(-1, P.l, left);
    arm(1, P.r, right);
    if (P.gun) {
      const [gx, gy, gz, tilt] = P.gun;
      m.push(gx, gy, gz, 0, tilt);
      m.rod([0, -1.4, -7], [0, -0.2, -1], 1.9, 1.3, '#5a3a20', 5).rod([0, -0.2, -1], [0, 0, 7], 1.3, 1.1, '#6b4426', 5).rod([0, 0.4, 4], [0, 0.8, 22], 0.75, 0.75, '#8a929c', 5).box(0, 0.8, 1, 1.4, 1.4, 2.4, '#4a4e56');
      if (w === 'bayonet') m.rod([0, 0.8, 22], [0, 0.8, 29], 0.6, 0.1, '#e8edf4', 3);
      m.pop();
    }
    if (w === 'bow') m.push(-1, 22, -5, 0, 0.3).cyl(0, -6, 0, 1.8, 2, 13, '#6b4320', 6).cyl(0, 7, 0, 1.6, 1.6, 2.4, '#f4e2b0', 5).pop();
    if (L.apron) m.box(0, 10, 5.4, 7.4, 13, 0.9, L.apron).box(0, 22, 4.9, 4.4, 2.6, 0.8, L.apron);
    if (w === 'basket') m.cyl(0, 38.4, -0.4, 3.4, 5.4, 3.6, '#a8864a', 9).ball(0, 42.4, -0.4, 4.6, 2.4, 4.6, L.load || '#5a9a3a', 8);
    if (w === 'sack') m.ball(0, 25, -7, 5.6, 6, 4.6, '#c9ad76', 7).ball(0, 31.6, -7, 1.6, 1.8, 1.6, '#8a7048', 4);
    if (w === 'pot') m.ball(0, 39, -0.5, 4, 3.6, 4, '#a8572c', 7).cyl(0, 42, -0.5, 1.6, 2.2, 1.6, '#6e3416', 6);
    if (w === 'drum') { m.rod([-8, 15, 6], [8, 16, 6], 3.8, 3.8, '#8a4a20', 8).ball(-8.2, 15, 6, 0.8, 3.8, 3.8, '#e8d8b0', 7).ball(8.2, 16, 6, 0.8, 3.8, 3.8, '#e8d8b0', 7); }
    if (w === 'pole') { m.rod([-15, 25.6, 0], [15, 25.6, 0], 0.9, 0.9, '#8a6434', 4); for (const k of [-14, 14]) m.rod([k, 25.6, 0], [k, 14, 0], 0.3, 0.3, '#d9cba0', 3).ball(k, 10, 0, 4.6, 5, 4.6, '#c9ad76', 6); }
    m.pop().pop();
    /* the standard is planted beside its bearer */
    if (w === 'banner') m.cyl(-9, 0, -2, 0.9, 0.9, 58, '#6b4a28', 4).flag(-9.6, 45, -2, 20, 12, -1);
    m.pop().pop();
    return m;
  },

  /* a horse, standing or at the canter (poses 10 to 25), head tossed as its rider strikes */
  horse(m, col, saddle, pose) {
    const run = pose >= 10 ? (pose - 10) / 16 * Math.PI * 2 : null, rear = pose === 3 || pose === 5;
    const dark = this.shade(col, 0.55), gold = '#e8b83a', was = m.mat;
    m.mat = Textures.FLAT;
    const lift = run === null ? 0 : Math.abs(Math.sin(run)) * 2;
    [[-3.8, 9.5, 0], [3.8, 9.5, 0.7], [-3.8, -9.5, Math.PI], [3.8, -9.5, Math.PI + 0.7]].forEach(([x, z, ph]) => {
      const front = z > 0;
      const hip = run === null ? (rear && front && x > 0 ? -0.6 : 0) : 0.55 * Math.sin(run + ph);
      const knee = run === null ? (rear && front && x > 0 ? 1.4 : 0) : Math.max(0, -Math.cos(run + ph)) * (front ? 1.2 : -0.7);
      m.push(x, 18 + lift, z, 0, hip).ball(0, -1, 0, 2.8, 4, 3.4, col, 6).rod([0, 0, 0], [0, -9, 0], 2.2, 1.25, col, 6);
      m.push(0, -9, 0, 0, knee).rod([0, 0, 0], [0, -7.6, 0], 1.2, 0.95, col, 5).rod([0, -7.6, 0], [0, -9.2, 0.6], 1.2, 1.6, '#241a12', 6).pop().pop();
    });
    m.push(0, lift, 0);
    m.ball(0, 21.4, 0, 6, 6.4, 13, col, 10).ball(0, 21.8, -8, 6.2, 6.6, 6.6, col, 9).ball(0, 21.6, 8.6, 5.6, 6.4, 6.2, col, 9);
    /* neck, head, ears and mane */
    m.push(0, 24, 11, 0, run === null ? (rear ? 0.35 : 0.6) : 0.85 + 0.08 * Math.sin(run * 2));
    m.rod([0, -2, 0], [0, 12.5, 0], 4.4, 2.5, col, 8).ball(0, 12.6, 0, 2.6, 2.6, 2.6, col, 7);
    m.push(0, 12.6, 0.4, 0, 1.15).rod([0, 0, 0], [0, 8.4, 0], 2.7, 1.5, col, 7).ball(0, 8.6, 0, 1.55, 1.6, 1.8, dark, 6);
    for (const k of [-1, 1]) m.ball(k * 2.2, 2.4, 1.6, 0.6, 0.7, 0.6, '#140a06', 4).rod([k * 1.4, 0.4, -1.6], [k * 2.2, -0.6, -4.6], 0.9, 0.1, col, 4);
    m.rod([0, 1, -2.6], [0, 6, 0.4], 0.35, 0.35, '#2a1c10', 3).pop();
    for (let i = 0; i < 7; i++) m.rod([0, i * 1.9, -3.4 + i * 0.22], [0, i * 1.9 - 2.4, -7 + i * 0.3], 1.3, 0.15, dark, 4);
    m.pop();
    /* the tail streams as it runs */
    m.rod([0, 24, -13.6], [0, run === null ? 14 : 20, run === null ? -18 : -22], 2.6, 1.4, dark, 6).rod([0, run === null ? 14 : 20, run === null ? -18 : -22], [0, run === null ? 7 : 16, run === null ? -18.6 : -28], 1.4, 0.2, dark, 5);
    /* saddle cloth with its gilt edge */
    m.box(0, 27.6, -0.5, 9.6, 1.6, 12.4, saddle);
    for (const k of [-1, 1]) m.box(k * 5.9, 23.4, -0.5, 0.7, 8.4, 12, saddle).box(k * 6.3, 19.4, -0.5, 0.5, 1.2, 12.4, gold);
    m.pop();
    m.mat = was;
    return lift;
  },

  /* a rider and his horse */
  rider(m, L, pose, scale) {
    const walking = pose >= 10;
    m.push(0, 0, 0, 0, 0, 0, scale || 1);
    const lift = this.horse(m, L.mount, L.saddle, pose);
    m.push(0, 15.4 + lift, -1);
    this.person(m, Object.assign({}, L, { ride: true }), walking ? 0 : pose, 1);
    m.pop().pop();
    return m;
  },

  /* ---------------- fighters ---------------- */
  unit(m, k, pose) {
    const walking = pose >= 10, a = walking ? (pose - 10) / 16 * Math.PI * 2 : 0;
    const step = walking ? 0.32 * Math.cos(a) : pose === 1 ? 0.3 : pose === 2 ? -0.3 : 0;
    if (k === 'elephant') {
      /* the head is flung up before the tusks come down */
      this.elephant(m, step, '#8a1f26', walking ? 0.07 * Math.sin(2 * a) : pose === 4 ? -0.32 : pose === 3 ? 0.42 : pose === 5 ? 0.2 : 0);
      m.box(0, 56, -6, 24, 2, 26, '#7a5128'); this.pillars(m, 0, 58, -6, 20, 22, 6, '#e6b43e', 2, 0.9);
      for (const [x, z, look] of [[0, 3, this.LOOKS.archer], [0, -13, this.LOOKS.spear]]) { m.push(x, 48, z); this.person(m, look, pose >= 3 && !walking ? pose : 0, 0.68); m.pop(); }
      return m;
    }
    if (this.LOOKS[k] && this.LOOKS[k].mount) return this.rider(m, this.LOOKS[k], pose, 1);
    if (k === 'mortar') {
      /* a short fat barrel on a heavy wooden bed, its mouth to the sky */
      const kick = pose === 3 ? -2.5 : 0;
      m.box(0, 0, 0, 13, 4.4, 17, '#6b4a28').box(-5.6, 4.4, 0, 2, 4, 12, '#4e3420').box(5.6, 4.4, 0, 2, 4, 12, '#4e3420');
      m.rod([0, 6, -3 + kick], [0, 17, 6 + kick], 4.2, 5, '#2a2a30', 9).ball(0, 6, -3 + kick, 4.2, 4.2, 4.2, '#2a2a30', 8).rod([0, 16.4, 5.5 + kick], [0, 18, 7 + kick], 5.6, 5.6, '#8a6a30', 9);
      for (const x of [-9, -12, -6]) m.ball(x, 2.2, -12 - (x === -9 ? 2.6 : 0), 2.4, 2.4, 2.4, '#1c1c22', 7);
      for (const x of [-13, 13]) { m.push(x, 0, 2); this.person(m, this.LOOKS.redcoat, pose < 3 || pose >= 10 ? pose : 0, 0.82); m.pop(); }
      return m;
    }
    if (k === 'cannon' || k === 'gingal') {
      const big = k === 'cannon', crew = big ? this.LOOKS.redcoat : this.LOOKS.crew;
      if (big) {
        for (const x of [-9, 9]) { m.push(x, 8, 2, 0, 0, Math.PI / 2); m.cyl(0, -1.4, 0, 8, 8, 2.8, '#6b4a28', 10).cyl(0, -1.8, 0, 2, 2, 3.6, '#2a2a2e', 6); m.pop(); }
        m.box(0, 7, -2, 13, 4, 20, '#6b4a28').rod([0, 6, -10], [0, 1, -20], 2, 1.6, '#6b4a28', 5);
        m.rod([0, 13, -8], [0, 15, 20], 4.4, 2.8, '#24242a', 8).ball(0, 13, -9, 4.4, 4.4, 3, '#24242a', 7);
      } else {
        for (const x of [-6, 6]) m.rod([x, 0, 4], [0, 14, 6], 1, 1, '#6b4a28', 4);
        m.rod([0, 0, -9], [0, 14, 4], 1.2, 1.2, '#6b4a28', 4).rod([0, 14, -8], [0, 17, 20], 2.8, 2, '#3a3e48', 7);
      }
      for (const x of [-15, 14]) { m.push(x, 0, -8); this.person(m, crew, walking || pose < 3 ? pose : 0, 0.8); m.pop(); }
      return m;
    }
    if (k === 'relic') {
      for (const x of [-10, 10]) { m.push(x, 0, 0); this.person(m, this.LOOKS.man, pose, 0.9); m.pop(); }
      m.box(0, 24, 0, 30, 2, 16, '#c9952f').cyl(0, 26, 0, 7, 6, 4, '#e6b43e', 8).ball(0, 34, 0, 6, 8, 6, '#ffd860', 10, 2).cyl(0, 41, 0, 2, 0.4, 7, '#f2c84a', 6);
      m.cyl(0, 26, -7, 0.7, 0.7, 30, '#d8a62e', 4).cyl(0, 56, -7, 15, 1, 6, '#f8f4e6', 10).cyl(0, 55, -7, 15.4, 15.4, 1, '#e6b43e', 10);
      return m;
    }
    if (k === 'king') {
      /* abroad he rides a white horse, and a bearer walks beside him with the white parasol, the mark of a king */
      m.push(0, 0, 0, 0, 0, 0, 1.22);
      const lift = this.horse(m, '#e4ddcc', '#8a1a18', pose);
      m.push(0, 14.6 + lift, -1); this.king(m, pose >= 10 ? 0 : pose, false, 1, true); m.pop();
      m.pop();
      m.push(-17, 0, -12); this.person(m, this.LOOKS.man, pose >= 10 ? pose : 0, 0.95);
      m.cyl(6, 22, 2, 0.8, 0.8, 54, '#d8a62e', 4).cyl(10, 76, 6, 16, 1.2, 6.4, '#fbf8ee', 12).cyl(10, 75, 6, 16.6, 16.6, 1.3, '#e6b43e', 12).ball(10, 83.4, 6, 1.6, 2.2, 1.6, '#f2c84a', 6);
      m.pop();
      return m;
    }
    return this.person(m, this.LOOKS[k] || this.LOOKS.man, pose, 1);
  },

  /* ---------------- animals ---------------- */
  elephant(m, stride, cloth, nod) {
    const col = '#87868d', dark = '#6e6d74', was = m.mat;
    m.mat = Textures.FLAT;
    m.ball(0, 33, -4, 17, 17, 27, col, 10);
    if (cloth) m.box(0, 44, -5, 27, 7, 26, cloth).box(0, 49, -5, 29, 2, 28, '#e6b43e').box(-15.4, 29, -5, 1.4, 17, 24, cloth).box(15.4, 29, -5, 1.4, 17, 24, cloth).box(-16, 29, -5, 1.4, 2.4, 25, '#e6b43e').box(16, 29, -5, 1.4, 2.4, 25, '#e6b43e');
    for (const [x, z, k] of [[-10, 12, 1], [10, 12, -1], [-10, -20, -1], [10, -20, 1]]) { m.push(x, 24, z, 0, stride * k); m.cyl(0, -24, 0, 6.2, 5.8, 26, col, 8).cyl(0, -24, 0, 6.6, 6.6, 2.4, dark, 8); m.pop(); }
    m.push(0, 40, 24, 0, nod || 0);
    m.ball(0, 0, 4, 11, 13, 11, col, 9).ball(-12, -1, 1, 2.6, 12, 9, dark, 7).ball(12, -1, 1, 2.6, 12, 9, dark, 7).ball(-6.4, 2.6, 13.4, 1.3, 1.3, 1.3, '#151010', 4).ball(6.4, 2.6, 13.4, 1.3, 1.3, 1.3, '#151010', 4);
    for (const k of [-1, 1]) m.rod([k * 5, -5, 12], [k * 8.4, -13, 22], 1.8, 1.2, '#f4ead2', 5).rod([k * 8.4, -13, 22], [k * 7.6, -10, 30], 1.2, 0.2, '#f4ead2', 5);
    m.rod([0, -3, 13], [0, -18, 19], 5, 3.6, col, 7).rod([0, -18, 19], [0, -30, 19], 3.6, 2.6, col, 7).rod([0, -30, 19], [0, -35, 24], 2.6, 1.8, col, 6);
    if (cloth) m.box(0, 6, 13, 9, 6, 1.6, '#e6b43e');
    m.pop();
    m.rod([0, 38, -30], [0, 18, -35], 1.6, 0.8, dark, 4);
    m.mat = was;
    return m;
  },
  /* the beasts of the jungle: spotted deer, sambar and wild boar. pose 0 head up, 1 grazing, 2 and 3 running */
  beast(m, kind, pose) {
    const run = pose === 2 ? 0.55 : pose === 3 ? -0.55 : 0, graze = pose === 1;
    const legs = (w, f, b, h, r, col) => {
      for (const [x, z, k] of [[-w, f, 1], [w, f, -1], [-w, b, -1], [w, b, 1]]) { m.push(x, h, z, 0, run * k); m.rod([0, 1, 0], [0, -h * 0.55, 0], r, r * 0.7, col, 5).rod([0, -h * 0.55, 0], [0, -h + 0.8, 0.3], r * 0.62, r * 0.5, col, 5).box(0, -h, 0.5, r * 1.6, 1.4, r * 2.2, '#2a1c12'); m.pop(); }
    };
    if (kind === 'boar') {
      const col = '#4a3a30', dark = '#2c221c';
      legs(3.6, 6, -7, 7.5, 1.7, dark);
      m.ball(0, 12.5, -1, 6.4, 6.6, 11.5, col, 10).ball(0, 13.6, 5, 5.8, 6.2, 6, col, 9);
      for (let i = 0; i < 9; i++) m.rod([0, 18.4 - Math.abs(i - 5) * 0.3, 8 - i * 2.1], [0, 21.4 - Math.abs(i - 5) * 0.4, 7 - i * 2.1], 0.9, 0.1, dark, 3);
      m.push(0, 13, 9, 0, graze ? 0.55 : 0.1);
      m.ball(0, 0, 3, 3.9, 4, 4.6, col, 8).rod([0, -0.8, 5], [0, -2.4, 11.5], 2.6, 1.7, col, 7).ball(0, -2.5, 11.8, 1.8, 1.7, 0.9, '#7a5a52', 6);
      for (const k of [-1, 1]) { m.rod([k * 1.4, -2.6, 9.4], [k * 2.8, -0.4, 11.4], 0.55, 0.1, '#f2ead6', 4); m.tri([k * 1.6, 3, 2], [k * 3.8, 3.2, 1.4], [k * 3, 6.4, 1.6], dark).tri([k * 3.8, 3.2, 1.4], [k * 1.6, 3, 2], [k * 3, 6.4, 1.6], dark); m.ball(k * 2.3, 1.2, 6, 0.6, 0.6, 0.6, '#0e0806', 4); }
      m.pop();
      m.rod([0, 14, -12], [0, 9, -15], 0.5, 0.2, dark, 4);
      return m;
    }
    const big = kind === 'sambar', col = big ? '#5e4434' : '#a8682e', belly = big ? '#7a6048' : '#e8d6b4';
    m.push(0, 0, 0, 0, 0, 0, big ? 1.22 : 1);
    legs(2.9, 7, -8, 13, 1.35, col);
    m.ball(0, 16, -0.5, 4.8, 5.4, 11, col, 10).ball(0, 14, -0.5, 3.8, 3.6, 9, belly, 8).ball(0, 16.8, 6, 4.4, 5, 5, col, 8);
    if (!big) for (let i = 0; i < 22; i++) { const a = i * 2.4, z = -8 + (i * 7 % 22) * 0.74, y = 15 + Math.sin(a) * 3.4; for (const k of [-1, 1]) m.ball(k * (4.75 - Math.abs(y - 16) * 0.32 - Math.abs(z) * 0.07), y, z, 0.5, 0.6, 0.65, '#f6ecd4', 4); }
    m.ball(0, 17, -11, 1.6, 2, 1.4, '#f6ecd4', 5);
    /* the neck reaches down to the grass or holds the head high */
    m.push(0, 18, 9, 0, graze ? 1.95 : 0.55);
    m.rod([0, 0, 0], [0, 10.5, 0], 3, 1.9, col, 8);
    m.push(0, 11.6, 0, 0, graze ? -0.7 : -0.5);
    m.ball(0, 0, 1, 2.6, 2.8, 3.4, col, 8).rod([0, -0.4, 3], [0, -1.6, 7.4], 1.9, 0.95, col, 7).ball(0, -1.7, 7.6, 1, 0.9, 0.8, '#1c100a', 5);
    for (const k of [-1, 1]) {
      m.ball(k * 2.1, 0.8, 2.2, 0.55, 0.65, 0.55, '#140a06', 4);
      m.tri([k * 1.4, 1.8, 0], [k * 3, 1.4, -0.4], [k * 4.4, 4.8, -0.6], col).tri([k * 3, 1.4, -0.4], [k * 1.4, 1.8, 0], [k * 4.4, 4.8, -0.6], '#c99a7a');
      const horn = '#d8c49a';
      m.rod([k * 1.2, 2.4, 0.4], [k * 3, 8, -1.6], 0.62, 0.5, horn, 4).rod([k * 3, 8, -1.6], [k * 4, 13.5, -0.6], 0.5, 0.15, horn, 4).rod([k * 1.8, 4.4, -0.2], [k * 2.6, 6.6, 2.6], 0.45, 0.1, horn, 4).rod([k * 3.2, 9, -1.5], [k * 2.4, 12.4, -3], 0.42, 0.1, horn, 4);
    }
    m.pop().pop().pop();
    return m;
  },
  /* two men coming home with the kill slung from a pole between their shoulders */
  homeward(m, kind, pose) {
    for (const [z, look] of [[15, this.LOOKS.bearer], [-15, this.LOOKS.bearer]]) { m.push(0, 0, z); this.person(m, look, pose, 0.9); m.pop(); }
    m.rod([4.6, 24.6, -20], [4.6, 24.6, 20], 0.9, 0.9, '#8a6434', 5);
    const big = kind === 'sambar';
    /* on its back beneath the pole, feet tied up to it */
    m.push(4.6, big ? 27 : 26, 0, 0, 0, Math.PI, big ? 0.86 : 0.8); this.beast(m, kind, 0); m.pop();
    for (const z of [-6, 6]) m.ball(4.6, 24.6, z, 1.5, 1.5, 1.2, '#c9ad76', 5);
    return m;
  },
  bullock(m, col, packed) {
    for (const [x, z] of [[-4.4, 8], [4.4, 8], [-4.4, -9], [4.4, -9]]) m.cyl(x, 0, z, 1.5, 1.8, 11, col, 5);
    m.ball(0, 15, 0, 7, 7.6, 13, col, 8).ball(0, 22, 6, 4, 4.6, 5, col, 6).ball(0, 18, 15, 4.4, 4.8, 5.4, col, 7).ball(0, 15.6, 20, 2.8, 2.4, 2.4, '#3a2a24', 5);
    for (const k of [-1, 1]) m.rod([k * 3, 21, 15], [k * 7, 26, 13], 1, 0.2, '#e8dfc8', 4);
    m.rod([0, 18, -12], [0, 6, -15], 0.8, 0.6, col, 4);
    if (packed) m.ball(-7.6, 18, -1, 3.6, 5.6, 6.6, '#c9ad76', 6).ball(7.6, 18, -1, 3.6, 5.6, 6.6, '#c9ad76', 6).box(0, 21.6, -1, 13, 2, 9, '#8a2a22');
    return m;
  },
  buffalo(m) {
    const col = '#45403d';
    m.mat = Textures.FLAT;
    for (const [x, z] of [[-4.6, 8], [4.6, 8], [-4.6, -9], [4.6, -9]]) m.cyl(x, 0, z, 1.7, 2, 10, col, 5);
    m.ball(0, 14, 0, 7.6, 7.4, 13, col, 8).ball(0, 16, 14, 4.6, 4.6, 6, col, 7);
    for (const k of [-1, 1]) m.rod([k * 3, 20, 13], [k * 11, 21, 11], 1.3, 0.9, '#d9d2c2', 4).rod([k * 11, 21, 11], [k * 9, 25, 7], 0.9, 0.2, '#d9d2c2', 4);
    m.mat = null;
    return m;
  },
};
