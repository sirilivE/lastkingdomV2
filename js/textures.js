'use strict';
/* The surfaces of things, painted when the game starts: stone courses, thatch, clay tiles, timber, plaster,
   turf, earth, leaves, rock and water. Each repeats without a seam. A texel of 128 leaves a colour as it is;
   darker texels darken it and lighter ones lift it. */
const Textures = {
  SIZE: 256,
  /* what each layer is, and how many units of the world one repeat of it covers */
  FLAT: 0, STONE: 1, THATCH: 2, TILE: 3, WOOD: 4, PLASTER: 5, GRASS: 6, EARTH: 7, LEAF: 8, ROCK: 9, WATER: 10,
  FLAG: 11, /* not a layer: the royal flag has a picture of its own, and its corners carry the place in it */
  LAND: 12, /* not a layer either: the open ground, painted from the pieces in ground_pieces.js as the map's pictures say */
  SPAN: [64, 40, 34, 36, 30, 72, 92, 70, 34, 52, 110],

  layers() {
    const S = this.SIZE;
    let seed = 12345;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    /* noise that comes round again at the edge: n cells across */
    const noise = (n) => {
      const g = new Float32Array(n * n);
      for (let i = 0; i < g.length; i++) g[i] = r();
      return (x, y) => {
        const fx = (x / S * n) % n, fy = (y / S * n) % n, i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
        const at = (p, q) => g[((q + n) % n) * n + ((p + n) % n)];
        return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
      };
    };
    const make = (fill) => { const d = new Uint8Array(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const [cr, cg, cb, ca] = fill(x, y), i = (y * S + x) * 4; d[i] = cr; d[i + 1] = cg; d[i + 2] = cb; d[i + 3] = ca === undefined ? 255 : ca; } return d; };
    const grey = (v) => [v, v, v];
    const clamp = (v) => Math.max(0, Math.min(255, v));
    /* brush a soft dot on a finished layer, wrapping round */
    const dot = (d, cx, cy, rx, ry, turn, col, alpha) => {
      const R = Math.ceil(Math.max(rx, ry)), c = Math.cos(turn), s = Math.sin(turn);
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const u = (x * c + y * s) / rx, v = (-x * s + y * c) / ry, q = u * u + v * v;
        if (q > 1) continue;
        const px = ((Math.round(cx) + x) % S + S) % S, py = ((Math.round(cy) + y) % S + S) % S, i = (py * S + px) * 4, k = Math.min(1, (1 - q) * 2.4) * (alpha === undefined ? 1 : alpha);
        for (let n = 0; n < 3; n++) d[i + n] = d[i + n] * (1 - k) + col[n] * k;
        if (d[i + 3] < 255 && k > 0.35) d[i + 3] = 255;
      }
    };

    const out = [];
    /* 0 flat */
    out.push(make(() => grey(128)));

    /* 1 dressed stone in courses, with mortar between and each block its own shade */
    {
      const rows = 8, H = S / rows, joints = [];
      for (let j = 0; j < rows; j++) { let x = r() * 20; const list = []; while (x < S - 26) { list.push([x, 0.78 + r() * 0.4, r()]); x += 30 + r() * 34; } joints.push(list); }
      const fine = noise(64), mid = noise(16);
      out.push(make((x, y) => {
        const j = (y / H) | 0, list = joints[j], wob = (mid(x, y) - 0.5) * 3.2;
        let k = list.length - 1;
        for (let i = 0; i < list.length; i++) if (x + wob >= list[i][0]) k = i;
        const from = list[k][0], to = k + 1 < list.length ? list[k + 1][0] : list[0][0] + S, px = x + wob < list[0][0] ? x + wob + S : x + wob;
        const inx = Math.min(px - from, to - px), iny = Math.min(y % H + wob * 0.6, H - (y % H) - wob * 0.6), n = fine(x, y) - 0.5;
        if (inx < 1.6 || iny < 1.7) return grey(clamp(66 + n * 40));
        let v = 138 * list[k][1] + n * 56 + (mid(x, y) - 0.5) * 34;
        if (y % H < 7) v += 22; else if (H - (y % H) < 7) v -= 24;
        if (inx < 4) v -= 12;
        const warm = (list[k][2] - 0.5) * 14;
        return [clamp(v + warm), clamp(v), clamp(v - warm)];
      }));
    }

    /* 2 thatch: straw lying down the slope, tied in courses */
    {
      const d = make(() => grey(104));
      for (let i = 0; i < 3400; i++) {
        const x = r() * S, y = r() * S, len = 10 + r() * 26, v = 70 + r() * 150, lean = (r() - 0.5) * 0.3;
        for (let t = 0; t < len; t += 1.4) dot(d, x + lean * t, y + t, 1.1, 1.6, 0, [clamp(v * 1.04), v, clamp(v * 0.9)], 0.85);
      }
      for (let y = 0; y < S; y++) { const course = y % 64, k = course > 55 ? 0.62 : course < 6 ? 1.16 : 1; if (k !== 1) for (let x = 0; x < S; x++) for (let n = 0; n < 3; n++) d[(y * S + x) * 4 + n] = clamp(d[(y * S + x) * 4 + n] * k); }
      out.push(d);
    }

    /* 3 half-round clay tiles in rows */
    {
      const H = 32, Wd = 24, shade = [];
      for (let i = 0; i < 160; i++) shade.push(0.8 + r() * 0.38);
      const n = noise(48);
      out.push(make((x, y) => {
        const row = (y / H) | 0, sx = (x + (row % 2) * Wd / 2) % S, col = (sx / Wd) | 0, u = (sx % Wd) / Wd, v = (y % H) / H;
        let k = 128 * shade[(row * 13 + col) % 160] * (0.72 + 0.46 * Math.sin(u * Math.PI)) + (n(x, y) - 0.5) * 40;
        if (v > 0.84) k *= 0.55; else if (v < 0.1) k *= 1.18;
        if (u < 0.07) k *= 0.62;
        return grey(clamp(k));
      }));
    }

    /* 4 planks with their grain */
    {
      const a = noise(8), b = noise(64), c = noise(4), plank = [];
      for (let i = 0; i < 8; i++) plank.push(0.82 + r() * 0.34);
      out.push(make((x, y) => {
        const p = (x / 32) | 0, grain = Math.sin((x + a(x, y * 0.25) * 26 + c(x, y) * 14) * 0.9) * 13;
        let v = 130 * plank[p] + grain + (b(x, y * 0.3) - 0.5) * 46;
        if (x % 32 < 2) v = 62; else if (x % 32 < 4) v += 22;
        if ((y + p * 97) % 256 < 2) v *= 0.6;
        return grey(clamp(v));
      }));
    }

    /* 5 lime plaster and daub: mottled, a little cracked */
    {
      const a = noise(6), b = noise(20), c = noise(90);
      const d = make((x, y) => { const v = 128 + (a(x, y) - 0.5) * 36 + (b(x, y) - 0.5) * 22 + (c(x, y) - 0.5) * 22; return [clamp(v + 2), clamp(v), clamp(v - 3)]; });
      for (let i = 0; i < 26; i++) { let x = r() * S, y = r() * S, t = r() * 6.28; for (let j = 0; j < 26; j++) { t += (r() - 0.5) * 0.9; x += Math.cos(t) * 1.6; y += Math.sin(t) * 1.6; dot(d, x, y, 0.9, 0.9, 0, [86, 84, 80], 0.5); } }
      out.push(d);
    }

    /* 6 turf: clumps of blades, yellowing patches, bare specks */
    {
      const a = noise(5), b = noise(17), c = noise(70);
      const d = make((x, y) => {
        const v = 122 + (b(x, y) - 0.5) * 44 + (c(x, y) - 0.5) * 34, warm = (a(x, y) - 0.5) * 40;
        return [clamp(v + warm), clamp(v + 2), clamp(v - warm * 0.6)];
      });
      for (let i = 0; i < 2600; i++) {
        const x = r() * S, y = r() * S, turn = -0.6 + r() * 1.2, lit = r() < 0.55, v = lit ? 150 + r() * 58 : 62 + r() * 40, warm = r() < 0.16 ? 26 : 0;
        dot(d, x, y, 0.9, 2.6 + r() * 2.4, turn, [clamp(v + warm), clamp(v + (lit ? 8 : 2)), clamp(v - 14 - warm)], 0.8);
      }
      for (let i = 0; i < 90; i++) { const x = r() * S, y = r() * S; dot(d, x, y + 1.4, 2.2, 1.6, 0, [70, 70, 62], 0.8); dot(d, x, y, 1.8, 1.4, 0, [176, 158, 156], 0.9); }
      out.push(d);
    }

    /* 7 trodden earth and pebbles */
    {
      const a = noise(7), b = noise(30), c = noise(100);
      const d = make((x, y) => { const v = 126 + (a(x, y) - 0.5) * 40 + (b(x, y) - 0.5) * 34 + (c(x, y) - 0.5) * 30; return [clamp(v + 3), clamp(v), clamp(v - 4)]; });
      for (let i = 0; i < 420; i++) { const x = r() * S, y = r() * S, s = 1 + r() * r() * 5, v = 112 + r() * 80; dot(d, x + 1, y + 1.4, s, s * 0.8, r() * 3, [68, 62, 54], 0.75); dot(d, x, y, s, s * 0.8, r() * 3, [v, v - 4, v - 10]); }
      out.push(d);
    }

    /* 8 leaves in clumps, with sky between them */
    {
      const d = new Uint8Array(S * S * 4);
      for (let i = 0; i < S * S; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 70; }
      for (let i = 0; i < 115; i++) {
        const cx = r() * S, cy = r() * S, R = 11 + r() * 17, tone = 0.82 + r() * 0.42;
        for (let j = 0; j < R * 1.7; j++) {
          const a = r() * 6.283, q = Math.sqrt(r()) * R, x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q, turn = r() * 3.14, v = (112 + r() * 108 + (cy - y) * 3) * tone;
          dot(d, x + 1, y + 2.2, 5.2, 2.6, turn, [62, 68, 52], 0.9);
          dot(d, x, y, 5, 2.4, turn, [clamp(v * 1.02), clamp(v * 1.08), clamp(v * 0.82)]);
        }
      }
      out.push(d);
    }

    /* 9 weathered rock: broad faces split by dark cracks */
    {
      const pts = [], a = noise(12), b = noise(48), c = noise(100);
      for (let i = 0; i < 34; i++) pts.push([r() * S, r() * S, 0.8 + r() * 0.36]);
      out.push(make((x, y) => {
        const wx = x + (a(x, y) - 0.5) * 30, wy = y + (a(y, x) - 0.5) * 30;
        let d1 = 1e9, d2 = 1e9, tone = 1;
        for (const [px, py, t] of pts) {
          let dx = Math.abs(wx - px) % S, dy = Math.abs(wy - py) % S;
          if (dx > S / 2) dx = S - dx; if (dy > S / 2) dy = S - dy;
          const q = dx * dx + dy * dy;
          if (q < d1) { d2 = d1; d1 = q; tone = t; } else if (q < d2) d2 = q;
        }
        const edge = Math.sqrt(d2) - Math.sqrt(d1), v = 134 * tone + (b(x, y) - 0.5) * 44 + (c(x, y) - 0.5) * 40;
        return grey(clamp(edge < 3 ? v * 0.55 : edge < 7 ? v * 1.14 : v));
      }));
    }

    /* 10 water: long soft ripples */
    {
      const a = noise(8), b = noise(24);
      out.push(make((x, y) => {
        const w = Math.sin((y / S) * 6.283 * 9 + a(x, y) * 9 + Math.sin((x / S) * 6.283 * 3) * 1.6), g = Math.pow(Math.max(0, w), 7);
        const v = 120 + w * 9 + (b(x, y) - 0.5) * 24 + g * 62 * b(x, y);
        return [clamp(v - 4), clamp(v), clamp(v + 5)];
      }));
    }
    return out;
  },
};
