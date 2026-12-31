'use strict';
/* A small WebGL2 renderer: lit, coloured meshes with sun shadows, lamps and haze. No libraries. */
const M4 = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); },
  box(w, h, n, f) { return new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]); },
  ortho(s, n, f) { return new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]); },
  look(eye, at) {
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const z = norm(sub(eye, at)), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
    return { m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]), right: x, up: y, fwd: [-z[0], -z[1], -z[2]] };
  },
  /* move, turn (ry), tip (rx), roll (rz), size */
  trs(x, y, z, ry, rx, rz, sx, sy, sz) {
    const cy = Math.cos(ry || 0), ny = Math.sin(ry || 0), cx = Math.cos(rx || 0), nx = Math.sin(rx || 0), cz = Math.cos(rz || 0), nz = Math.sin(rz || 0);
    const a = sx == null ? 1 : sx, b = sy == null ? a : sy, c = sz == null ? a : sz;
    return new Float32Array([
      (cy * cz + ny * nx * nz) * a, cx * nz * a, (-ny * cz + cy * nx * nz) * a, 0,
      (-cy * nz + ny * nx * cz) * b, cx * cz * b, (ny * nz + cy * nx * cz) * b, 0,
      ny * cx * c, -nx * c, cy * cx * c, 0, x, y, z, 1]);
  },
  apply(m, x, y, z) { return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], m[3] * x + m[7] * y + m[11] * z + m[15]]; },
};

/* Collects triangles. Every shape takes a '#rrggbb' colour and an optional flag:
   1 water, 2 glowing, 3 swaying leaves, 4 waving cloth. push/pop place parts. */
class Shape {
  constructor() { this.v = []; this.m = null; this.stack = []; }
  static rgb(col) {
    if (typeof col !== 'string') return col;
    let c = Shape.cache[col];
    if (!c) { const n = parseInt(col.slice(1), 16); c = Shape.cache[col] = col.length < 7 ? [(n >> 8) * 17 / 255, ((n >> 4) & 15) * 17 / 255, (n & 15) * 17 / 255] : [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; c.mat = Shape.matOf(col, c); }
    return c;
  }
  /* what a colour stands for: the surface painted over it */
  static matOf(col, c) {
    const named = Shape.MATS[col];
    if (named !== undefined) return named;
    const [r, g, b] = c, hi = Math.max(r, g, b), lo = Math.min(r, g, b), sat = hi ? (hi - lo) / hi : 0;
    if (sat < 0.14) return hi > 0.86 ? Textures.PLASTER : hi < 0.3 ? Textures.FLAT : Textures.STONE;
    if (g === hi && g > r * 1.08) return Textures.GRASS;
    if (r === hi && g >= b && sat < 0.8) return hi < 0.62 ? Textures.WOOD : Textures.PLASTER;
    return Textures.FLAT;
  }
  push(x, y, z, ry, rx, rz, s) { const t = M4.trs(x, y, z, ry, rx, rz, s); this.stack.push(this.m); this.m = this.m ? M4.mul(this.m, t) : t; return this; }
  pop() { this.m = this.stack.pop() || null; return this; }
  vert(p, n, c, f) {
    let x = p[0], y = p[1], z = p[2], a = n[0], b = n[1], d = n[2];
    const m = this.m;
    if (m) {
      const q = M4.apply(m, x, y, z); x = q[0]; y = q[1]; z = q[2];
      const i = m[0] * a + m[4] * b + m[8] * d, j = m[1] * a + m[5] * b + m[9] * d, k = m[2] * a + m[6] * b + m[10] * d, l = Math.hypot(i, j, k) || 1;
      a = i / l; b = j / l; d = k / l;
    }
    const mat = f === 1 ? Textures.WATER : f === 2 ? Textures.FLAT : this.mat != null ? this.mat : c.mat || 0;
    this.v.push(x, y, z, a, b, d, c[0], c[1], c[2], f || 0, mat);
  }
  tri(a, b, c, col, flag) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    const n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx], l = Math.hypot(n[0], n[1], n[2]) || 1;
    n[0] /= l; n[1] /= l; n[2] /= l;
    const k = Shape.rgb(col); this.vert(a, n, k, flag); this.vert(b, n, k, flag); this.vert(c, n, k, flag); return this;
  }
  quad(a, b, c, d, col, flag) { this.tri(a, b, c, col, flag); return this.tri(a, c, d, col, flag); }
  /* the royal flag: hoisted at (x, y, z), flying w along x toward dir, h high, in strips that can wave.
     Where the colour would be, each corner carries its place in the picture. */
  flag(x, y, z, w, h, dir) {
    const nx = 10, ny = 4, was = this.mat, n = [0, 0, 1];
    this.mat = Textures.FLAG;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const q = dir > 0 ? [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]] : [[i, j], [i + 1, j + 1], [i + 1, j], [i, j], [i, j + 1], [i + 1, j + 1]];
      for (const [a, b] of q) this.vert([x + dir * w * a / nx, y + h * b / ny, z], n, [a / nx, 1 - b / ny, 0], 4);
    }
    this.mat = was;
    return this;
  }
  /* centre x,z; y is the base */
  box(x, y, z, w, h, d, col, flag) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h;
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col, flag);
    this.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], col, flag);
    this.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], col, flag);
    this.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], col, flag);
    this.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], col, flag);
    return this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col, flag);
  }
  /* tube or cone from point p to point q */
  rod(p, q, r0, r1, col, seg, flag) {
    seg = seg || 6;
    const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dx, dy, dz) || 1, a = [dx / l, dy / l, dz / l];
    let u = Math.abs(a[1]) < 0.9 ? [a[2], 0, -a[0]] : [0, -a[2], a[1]]; const ul = Math.hypot(u[0], u[1], u[2]) || 1; u = [u[0] / ul, u[1] / ul, u[2] / ul];
    const w = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]], k = Shape.rgb(col);
    const at = (c, r, t) => { const co = Math.cos(t), si = Math.sin(t), n = [u[0] * co + w[0] * si, u[1] * co + w[1] * si, u[2] * co + w[2] * si]; return [[c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r], n]; };
    for (let i = 0; i < seg; i++) {
      const t0 = i / seg * 6.2832, t1 = (i + 1) / seg * 6.2832, A = at(p, r0, t0), B = at(p, r0, t1), C = at(q, r1, t1), D = at(q, r1, t0);
      for (const v of [A, B, C, A, C, D]) this.vert(v[0], v[1], k, flag);
      if (r1 > 0.3) this.tri(q, D[0], C[0], col, flag);
    }
    return this;
  }
  cyl(x, y, z, r0, r1, h, col, seg, flag) { return this.rod([x, y, z], [x, y + h, z], r0, r1, col, seg, flag); }
  ball(x, y, z, rx, ry, rz, col, seg, flag, half) {
    seg = seg || 8; const rows = Math.max(3, seg >> 1), k = Shape.rgb(col);
    const green = k[1] > k[0] * 1.08 && k[1] > k[2], leafy = !flag && this.mat == null && green && Math.max(rx, ry) >= 5.5, was = this.mat;
    if (leafy) this.mat = Textures.LEAF;
    const P = (i, j) => { const a = i / seg * 6.2832, b = half ? j / rows * 1.5708 : j / rows * 3.14159 - 1.5708; const n = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)]; const m = [n[0] / rx, n[1] / ry, n[2] / rz], l = Math.hypot(m[0], m[1], m[2]); let q = 1; if (leafy && j > 0 && j < rows) { const h = Math.sin((i % seg) * 91.7 + j * 47.3 + x * 3.1 + z * 1.7 + y) * 43758.5453; q = 0.7 + (h - Math.floor(h)) * 0.62; } return [[x + n[0] * rx * q, y + n[1] * ry * q, z + n[2] * rz * q], [m[0] / l, m[1] / l, m[2] / l]]; };
    for (let i = 0; i < seg; i++) for (let j = 0; j < rows; j++) { const A = P(i, j), B = P(i + 1, j), C = P(i + 1, j + 1), D = P(i, j + 1); for (const v of [A, C, B, A, D, C]) this.vert(v[0], v[1], k, flag); }
    /* a darker heart inside a leaf mass, so that the gaps look deep */
    if (leafy && rx >= 8) { const dim = [k[0] * 0.6, k[1] * 0.6, k[2] * 0.6]; const Q = (i, j) => { const A = P(i, j); return [[x + (A[0][0] - x) * 0.64, y + (A[0][1] - y) * 0.64, z + (A[0][2] - z) * 0.64], A[1]]; }; for (let i = 0; i < seg; i++) for (let j = 0; j < rows; j++) { const A = Q(i, j), B = Q(i + 1, j), C = Q(i + 1, j + 1), D = Q(i, j + 1); for (const v of [A, C, B, A, D, C]) this.vert(v[0], v[1], dim, flag); } }
    this.mat = was;
    if (leafy && rx >= 9 && seg >= 8) for (let i = 0; i < 3; i++) {
      const h = Math.sin(x * 12.9 + z * 78.2 + y * 3.7 + i * 41.3) * 43758.5453, a = i * 2.1 + (h - Math.floor(h)) * 3, up = ((h * 7) % 1) * 0.7;
      this.ball(x + Math.cos(a) * rx * 0.86, y + up * ry, z + Math.sin(a) * rz * 0.86, rx * 0.44, ry * 0.4, rz * 0.44, [Math.min(1, k[0] * 1.08), Math.min(1, k[1] * 1.08), k[2]], 6, 0);
    }
    return this;
  }
}
Shape.cache = {};
/* colours the models use for thatch, tile, stone, timber, plaster, earth and grass */
Shape.MATS = (() => {
  const out = {}, put = (mat, list) => { for (const c of list.split(' ')) out['#' + c] = mat; };
  put(2, 'a88a4a 88703a 6e4a1e 6b4418');
  put(7, '94734f 9a7853 8e6e4b 77593c');
  put(3, 'a64e30 853b24 b0532f 8e3f24 9c3a22 7c2c18 8c2f24 6e241c e0ac30 bd8c22 a4542f 8e4426 5f4a3a 4a382c');
  put(1, 'a8a294 9a958a b9b4a6 cfcabc d6d1c2 8a857a 77736a 5f5b54 a8a193 8f897b b4ada0 7f796d cfc6ac cfc7ae b9b2a0 c4bfae b5b0a0 e4dcc4 e9e2d0 d4ccb6 a69e8a bdb5a4 8f8778 8e897f b0aba0 aaa598 a8a498 938e83 8f8b80 c9c0a8 b8ac92 a89c82');
  put(4, '7a5128 8a6434 6b4a28 5a3a18 5a3a1c 6b4320 6b4020 7a5228 4a3018 4a2e18 4a2c14 5a3418 8a5a2a 8a5a28 9a6534 a8743a 7a4f22 7a4a22 b37a3c 96602c a86e34 b3854a c07c34 8a2f20 8e2f20 6e4424 5f4326');
  put(5, 'f1ead8 f3efe2 fbf8ee c99a6a a85e34 d9a070 e4ded0 f8f4e6');
  put(7, '8a6a48 a08a5c 9a8250 b0a894 8a6a4a 8a7a62 a3967a bda97c d2b77a 9a8262 9a7a50 6e472c 4e3420 575021 7a5f3a 5f4a26 a4603a a58a5e a5895c 968867 b5643a 7a7a46 6e5236 9a8260 9a8a62 8a6238 9a764a b9905c b49468 9c7a52 a8663f ae6c44 a2603b 83482c b4744b cdb786 b7a277');
  put(9, '8a877b a5a192 7b786d 959184 949083 aeaa9b');
  /* the bare red earth of a water's bank */
  put(7, 'a86a40 9a5c36 8a5030');
  put(6, '5d7a33 658136 607d35 5f9236 5c8c34 8b8a42 64893c');
  return out;
})();

const GL3 = {
  ok: false, queue: [], lights: [], cache: {}, white: [1, 1, 1, 1], shadows: true,

  /* true if this browser can draw it. With quick set, only if a graphics chip does the work:
     drawing by the processor alone is far too slow to play. */
  supported(quick) { try { const c = document.createElement('canvas'), gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: !!quick }); if (!gl) return false; const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); return true; } catch (e) { return false; } },

  init(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'default' });
    if (!gl) return false;
    this.gl = gl; this.canvas = canvas;
    const make = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, '#version 300 es\n' + 'precision highp float;\nprecision highp sampler2DShadow;\n' + src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      ['aPos', 'aNor', 'aCol', 'aFlag', 'aMat'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
      return { p, u };
    };
    const move = 'if (aFlag == 1.0) w.y += sin(uTime*1.7 + w.x*0.06 + w.z*0.05)*1.1; if (aFlag == 3.0) { float k = clamp((w.y-14.0)/60.0, 0.0, 1.2); w.x += sin(uTime*1.3 + w.z*0.03 + w.x*0.02)*2.0*k; } if (aFlag == 4.0) w.z += sin(uTime*5.0 - w.x*0.16)*2.4*(aMat > 10.5 ? aCol.x*1.25 : 1.0);';
    this.main = make(`in vec3 aPos, aNor, aCol; in float aFlag, aMat; uniform mat4 uModel, uVP, uLight; uniform float uTime; out vec3 vN, vC, vW, vP, vQ; out vec4 vS; out float vF; flat out float vM;
      void main(){ vec4 w = uModel*vec4(aPos,1.0); ${move} vW = w.xyz; vP = aPos; vQ = aNor; vN = mat3(uModel)*aNor; vC = aCol; vF = aFlag; vM = aMat; vS = uLight*w; gl_Position = uVP*w; }`,
      `precision highp sampler2DArray;
      in vec3 vN, vC, vW, vP, vQ; in vec4 vS; in float vF; flat in float vM; uniform vec4 uTint; uniform vec3 uSun, uSunCol, uAmb, uFog, uEye; uniform vec2 uHaze; uniform float uAdd, uTime, uShadowOn, uCloud, uWet, uPx; uniform vec4 uLamps[8], uRim; uniform vec2 uMute; uniform float uSpan[11]; uniform sampler2DShadow uShadow; uniform sampler2DArray uSkin, uLandTex; uniform sampler2D uNoise, uFlag, uGround, uGround2; uniform vec4 uRect; uniform vec3 uAvg[6], uRoad, uSoil, uForest; uniform float uLand, uDry; out vec4 o;
      float lum(vec3 c){ return dot(c, vec3(0.3, 0.6, 0.1)); }
      /* one kind of ground over what is there: at the edge the taller of the two shows through */
      vec3 lay(vec3 under, vec3 over, float m, float soft){ float k = smoothstep(-soft, soft, m - 0.5 + (lum(over) - lum(under))*0.6); return mix(under, over, k*smoothstep(0.02, 0.2, m)); }
      void main(){
        /* the surface is laid on from above or from the side, whichever the face turns to */
        vec3 q = abs(normalize(vQ)); int mat = int(vM + 0.5);
        vec2 uv = q.y > 0.93 ? vP.xz : vec2(q.x > q.z ? vP.z : vP.x, -vP.y/max(0.35, sqrt(1.0 - q.y*q.y)));
        if (mat == 8) uv = q.y > q.x && q.y > q.z ? vP.xz : (q.x > q.z ? vP.zy : vP.xy);
        uv /= uSpan[min(mat, 10)];
        /* the flag and the open ground have pictures of their own: no need to read this one for them */
        vec4 t = mat < 11 ? texture(uSkin, vec3(uv, vM)) : vec4(0.5, 0.5, 0.5, 1.0);
        if (mat == 8 && t.a < 0.42) discard;
        vec3 skin = t.rgb*2.0;
        /* leaves lean to olive, not to poster green */
        vec3 base = vC*uTint.rgb;
        if (mat == 12) {
          vec2 p = vW.xz;
          if (uLand < 0.5) { skin = texture(uSkin, vec3(p/92.0, 6.0)).rgb*2.0; }
          else {
            vec4 n2 = texture(uNoise, p/110.0 + 0.31);
            vec2 at = (p + vec2(n2.r - 0.5, n2.a - 0.5)*24.0 - uRect.xy)*uRect.zw;
            vec4 A = texture(uGround, at), B = texture(uGround2, at);
            vec3 g1 = texture(uLandTex, vec3(p/230.0, 0.0)).rgb, soil = texture(uLandTex, vec3(p/260.0, 2.0)).rgb/uAvg[2];
            /* the land's own colour, with the light and dark of the grass laid into it */
            vec3 grass = mix(g1, vC*(lum(g1)/lum(uAvg[0])), 0.66);
            /* dry grass breaks into the green, more of it in the dry months */
            vec3 g2 = texture(uLandTex, vec3(p/317.0 + 0.37, 1.0)).rgb;
            float patchy = texture(uNoise, p/520.0).r*0.65 + n2.r*0.35;
            grass = mix(grass, mix(g2, vC*(lum(g2)/lum(uAvg[1])), 0.55), smoothstep(-0.07, 0.09, patchy - (0.64 - uDry*0.26) + (lum(g2) - lum(g1))*0.3));
            grass *= 0.84 + 0.32*texture(uNoise, p/1130.0 + 0.13).r;
            /* broad drifts of yellower and of deeper green, as a painter would vary them */
            grass *= mix(vec3(0.86, 0.96, 0.88), vec3(1.13, 1.07, 0.84), smoothstep(0.34, 0.66, texture(uNoise, p/640.0 + 0.53).g));
            vec3 col = grass;
            /* bare, trampled patches break the green */
            float bare = smoothstep(0.60, 0.76, texture(uNoise, p/410.0 + 0.71).r*0.72 + n2.g*0.28);
            col = lay(col, soil*uRoad*1.02, bare*0.72, 0.2);
            vec3 stony = texture(uLandTex, vec3(p/240.0, 4.0)).rgb*mix(vec3(1.0), vC/uAvg[4], 0.3);
            col = lay(col, texture(uLandTex, vec3(p/190.0, 3.0)).rgb*mix(vec3(1.0), vC/uForest, 0.45)*1.12, A.g*0.96, 0.14);
            col = lay(col, stony*0.92, A.b, 0.12);
            col = lay(col, texture(uLandTex, vec3(p/215.0, 5.0)).rgb*0.86, A.a, 0.12);
            /* trodden earth round the houses and along the water */
            float wob = (texture(uNoise, p/57.0).r - 0.5)*0.34 + (n2.g - 0.5)*0.22;
            col = lay(col, soil*uRoad*(0.92 + 0.16*n2.r), clamp(B.r*1.3 + wob*step(0.02, B.r), 0.0, 1.0)*0.94, 0.16);
            col = lay(col, soil*mix(uRoad, vC, 0.6)*1.04, B.g*0.9, 0.14);
            /* the cart road: pale trodden earth with a ragged, dusty verge, two wheel ruts and loose stones */
            float way = A.r + wob*0.55*step(0.02, A.r);
            col = lay(col, soil*uRoad*0.96, smoothstep(0.04, 0.44, way)*0.62, 0.2);
            col = lay(col, soil*uRoad*(1.08 + 0.1*(n2.r - 0.5)), smoothstep(0.26, 0.52, way), 0.08);
            float rut = (1.0 - smoothstep(0.0, 0.09, abs(way - 0.76)))*smoothstep(0.32, 0.55, texture(uNoise, p/140.0 + 0.3).r);
            col *= 1.0 - 0.17*rut;
            col = mix(col, stony*1.05, smoothstep(0.66, 0.78, texture(uNoise, p/23.0).r)*smoothstep(0.2, 0.4, way)*(1.0 - smoothstep(0.55, 0.75, way))*0.75);
            col = mix(col, grass, smoothstep(0.90, 0.99, way)*smoothstep(0.45, 0.62, n2.a)*0.55);
            /* steep faces show their stones */
            float steep = 1.0 - normalize(vN).y;
            col = lay(col, stony*0.9, smoothstep(0.14, 0.46, steep)*0.8, 0.16);
            /* the cut bank above the water is bare red earth, broken and pitted */
            col = mix(col, vec3(0.60, 0.35, 0.20)*(0.72 + 0.56*texture(uNoise, vW.xz/23.0).r), 1.0 - smoothstep(-2.6, -0.3, vW.y));
            /* the bed of the water */
            col = mix(col, soil*vC*1.05, 1.0 - smoothstep(-6.0, -2.0, vW.y));
            /* a river gone dry: pale sand, damper and stonier in its hollows */
            vec3 sand = soil*mix(vec3(0.74, 0.64, 0.45), vec3(0.54, 0.47, 0.33), smoothstep(0.42, 0.68, texture(uNoise, p/150.0 + 0.57).r));
            sand = mix(sand, texture(uLandTex, vec3(p/170.0, 4.0)).rgb*0.9, smoothstep(0.55, 0.7, texture(uNoise, p/260.0 + 0.21).r));
            col = lay(col, sand, B.b, 0.14);
            base = col*uTint.rgb; skin = vec3(1.0);
          }
        }
        if (mat == 11) { vec4 cloth = texture(uFlag, vC.xy); if (cloth.a < 0.5) discard; base = cloth.rgb*uTint.rgb; skin = vec3(1.0); }
        if (mat == 8) base = mix(base, vec3(dot(base, vec3(0.3, 0.55, 0.15)))*vec3(1.16, 1.16, 0.74), 0.38)*1.06;
        if (mat == 6) {
          skin = mix(skin, texture(uSkin, vec3(vP.xz/233.0 + 0.37, 6.0)).rgb*2.0, 0.42);
          float bare = smoothstep(0.515, 0.6, texture(uSkin, vec3(vW.xz/610.0 + 0.13, 5.0)).r);
          skin = mix(skin, texture(uSkin, vec3(vP.xz/70.0, 7.0)).rgb*2.0*vec3(1.32, 1.04, 0.86), bare*0.8);
        }
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
        /* still water in tanks and channels: not a painted pattern but a slow ripple that takes the sky */
        if (mat == 10) {
          vec2 g = texture(uNoise, vW.xz/120.0 + vec2(uTime*0.012, uTime*0.007)).gb - 0.5;
          g += (texture(uNoise, vW.xz/47.0 - vec2(uTime*0.019, -uTime*0.013)).gb - 0.5)*0.7;
          skin = vec3(0.93 + 0.14*texture(uNoise, vW.xz/210.0).r);
          if (n.y > 0.9) n = normalize(vec3(-g.x*0.5, 1.0, -g.y*0.5));
        }
        float d = dot(n, uSun); float diff = max(d, 0.0)*0.85 + max(d*0.5+0.5, 0.0)*0.15;
        float sh = 1.0; vec3 s = vS.xyz/vS.w*0.5+0.5;
        if (uShadowOn > 0.5 && s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0 && s.z < 1.0) {
          float z = s.z - (0.0006 + 0.0022*(1.0 - max(d, 0.0)));
          vec2 px = vec2(uPx);
          sh = 0.25*(texture(uShadow, vec3(s.xy + vec2(-0.8,-0.4)*px, z)) + texture(uShadow, vec3(s.xy + vec2(0.4,-0.8)*px, z)) + texture(uShadow, vec3(s.xy + vec2(0.8,0.4)*px, z)) + texture(uShadow, vec3(s.xy + vec2(-0.4,0.8)*px, z)));
        }
        float cl = 1.0 - uCloud*smoothstep(0.3, 0.95, sin(vW.x*0.0061 + uTime*0.09)*sin(vW.z*0.0083 - uTime*0.06) + 0.35*sin((vW.x+vW.z)*0.0117 + uTime*0.07));
        vec3 c = base*skin; float sky = 0.78 + 0.3*(0.5+0.5*n.y);
        /* rain soaks everything a shade darker, and level ground gives back a little of the sky */
        float soak = 0.0;
        if (uWet > 0.001 && mat != 10) {
          c *= 1.0 - 0.17*uWet;
          soak = uWet*0.07*smoothstep(0.85, 1.0, n.y);
          if ((mat == 6 || mat == 7 || mat == 12) && n.y > 0.985) soak += uWet*0.42*smoothstep(0.555, 0.6, texture(uSkin, vec3(vW.xz/520.0 + 0.61, 5.0)).r);
        }
        float relief = 1.0;
        if ((mat >= 1 && mat <= 4) || mat == 7 || mat == 9) {
          /* which way the sun lies along this face, in the texture's own measure */
          vec2 toward = q.y > 0.93 ? uSun.xz : vec2(q.x > q.z ? uSun.z : uSun.x, -uSun.y);
          relief = clamp(1.0 + (t.r - texture(uSkin, vec3(uv + toward*0.012, vM)).r)*1.5*sh, 0.72, 1.3);
        }
        vec3 lit = c*(uAmb*sky*(0.86 + 0.14*sh) + uSunCol*diff*sh*cl*relief);
        if (soak > 0.0) lit = mix(lit, uFog*(0.92 + 0.08*sh), soak);
        if (mat == 10) {
          vec3 V = normalize(uEye - vW);
          float fres = 0.05 + 0.7*pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 3.0);
          lit = mix(lit, mix(uFog, vec3(0.38, 0.58, 0.82), 0.6)*(0.6 + 0.4*sh), fres);
          lit += uSunCol*pow(max(dot(n, normalize(uSun + V)), 0.0), 220.0)*0.8*sh*cl;
          /* the clouds lie in it as soft pale patches */
          lit += vec3(0.09, 0.13, 0.17)*smoothstep(0.6, 0.82, texture(uNoise, vW.xz/52.0 + uTime*0.004).r)*sh;
        }
        /* walls darken where they meet the ground */
        if (mat > 0 && mat != 6 && mat != 7 && mat != 10 && mat != 12 && q.y < 0.7) lit *= 0.68 + 0.32*smoothstep(-2.0, 17.0, vW.y);
        if (abs(vF - 1.0) < 0.5 && mat != 10) { float a = sin(vW.x*0.11 + vW.z*0.045 + uTime*1.6 + sin(vW.z*0.031)*3.0), b = sin(vW.z*0.19 - vW.x*0.063 - uTime*1.3 + sin(vW.x*0.047)*2.6); lit *= 1.0 + 0.07*a*b; float g = pow(max(0.0, a*b), 14.0)*max(0.0, sin(vW.x*0.017 - vW.z*0.023 + uTime*0.5)); lit += vec3(g*0.45)*cl*uSunCol; }
        if (abs(vF - 2.0) < 0.5) lit = c*1.15;
        for (int i = 0; i < 8; i++) { if (uLamps[i].w > 1.0) { float k = max(0.0, 1.0 - distance(vW, uLamps[i].xyz)/uLamps[i].w); lit += c*vec3(1.0,0.7,0.34)*k*k*1.15; } }
        float fog = clamp((distance(vW, uEye) - uHaze.x)/(uHaze.y - uHaze.x), 0.0, 1.0);
        /* a little less colour and a little more bite, like an old painting */
        /* (the land stands back a little: uMute takes some colour and light from it at no extra work) */
        if (vF != 2.0) { float grey = dot(lit, vec3(0.299, 0.587, 0.114)); lit = max(vec3(0.0), (mix(vec3(grey), lit, uMute.x) - 0.42)*1.04 + 0.42)*uMute.y; }
        /* and a man can be picked out by the light round his edges */
        if (uRim.a > 0.0 && vF != 2.0) { float f = 1.0 - abs(dot(n, normalize(uEye - vW))); lit += uRim.rgb*uRim.a*(0.06 + 0.94*f*f); }
        o = uAdd > 0.5 ? vec4(lit*(1.0 - fog)*uTint.a, 0.0) : vec4(mix(lit, uFog, fog)*uTint.a, uTint.a); }`);
    /* the river, the ford and the lake: how far a spot is from the bank is read from a map of the water, and from
       that come the depth, the clear shallows, the foam along the edge; ripples take the sky and the sun */
    this.river = make(`in vec3 aPos; uniform mat4 uVP, uLight; out vec3 vW; out vec4 vS; void main(){ vW = aPos; vS = uLight*vec4(aPos, 1.0); gl_Position = uVP*vec4(aPos, 1.0); }`,
      `in vec3 vW; in vec4 vS; uniform sampler2D uMask, uNoise; uniform sampler2DShadow uShadow; uniform vec4 uRect, uTint, uLamps[8]; uniform vec3 uSun, uSunCol, uAmb, uFog, uEye, uDeep, uShallow; uniform vec2 uHaze, uMute; uniform float uTime, uShadowOn, uCloud, uRain; out vec4 o;
      void main(){
        vec2 p = vW.xz; vec4 m = texture(uMask, (p - uRect.xy)*uRect.zw);
        float ford = m.g, lake = m.b;
        /* d: squares of the map in from the bank; the bank is left ragged, except where it is built */
        float d = (m.r - 0.5)*4.0 + (texture(uNoise, p/170.0).r - 0.5)*0.46*(1.0 - lake);
        float edge = smoothstep(-0.05, 0.09, d);
        if (edge <= 0.0) discard;
        vec2 g = texture(uNoise, p/150.0 + vec2(uTime*0.011, uTime*0.006)).gb - 0.5;
        g += (texture(uNoise, p/61.0 + vec2(-uTime*0.017, uTime*0.012)).gb - 0.5)*0.8;
        g *= 1.0 + uRain*0.35;
        vec3 n = normalize(vec3(-g.x*0.6, 1.0, -g.y*0.6)), V = normalize(uEye - vW);
        float deep = smoothstep(0.04, 1.0, d + (texture(uNoise, p/290.0 + 0.37).r - 0.5)*0.7)*(1.0 - 0.75*ford);
        float sh = 1.0; vec3 s = vS.xyz/vS.w*0.5+0.5;
        if (uShadowOn > 0.5 && s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0 && s.z < 1.0) sh = texture(uShadow, vec3(s.xy, s.z - 0.002));
        float cl = 1.0 - uCloud*smoothstep(0.3, 0.95, sin(vW.x*0.0061 + uTime*0.09)*sin(vW.z*0.0083 - uTime*0.06) + 0.35*sin((vW.x+vW.z)*0.0117 + uTime*0.07));
        vec3 c = mix(uShallow, uDeep, deep)*(uAmb*0.92 + uSunCol*max(dot(n, uSun), 0.0)*0.55*sh*cl);
        /* the sky lies on the face of it, more the flatter it is looked along */
        vec3 R = reflect(-V, n), sky = mix(uFog, vec3(0.26, 0.50, 0.88), clamp(R.y*1.7, 0.0, 1.0));
        float fres = 0.04 + 0.6*pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 3.0);
        c = mix(c, sky*(0.55 + 0.45*sh), fres*smoothstep(0.0, 0.35, d));
        /* each ripple has a bright side and a dark side */
        float run = g.x*0.8 - g.y;
        c *= 1.0 + run*0.26*smoothstep(0.1, 0.5, d);
        c += sky*smoothstep(0.2, 0.46, run)*0.2*smoothstep(0.15, 0.5, d)*sh;
        c += uSunCol*pow(max(dot(n, normalize(uSun + V)), 0.0), 110.0)*0.8*sh*cl;
        c += sky*smoothstep(0.58, 0.8, texture(uNoise, p/120.0 + g*0.05 + uTime*0.003).r)*0.17*smoothstep(0.15, 0.6, d)*sh;
        /* the bank throws its shade on the water under it */
        c *= 1.0 - 0.14*(1.0 - smoothstep(0.2, 0.5, d))*smoothstep(0.04, 0.2, d);
        float foam = 0.0;
        float f = texture(uNoise, p/44.0 + vec2(uTime*0.004, sin(uTime*0.6 + p.x*0.021)*0.012)).a;
        float lap = d - 0.11 - 0.05*sin(uTime*1.1 + p.x*0.031 + p.y*0.023);
        foam = clamp((1.0 - smoothstep(0.0, 0.12, d))*smoothstep(0.46, 0.74, f) + (1.0 - smoothstep(0.0, 0.026, abs(lap)))*smoothstep(0.52, 0.76, f)*0.7, 0.0, 0.7)*(1.0 - lake*0.8);
        c = mix(c, vec3(0.88, 0.92, 0.9)*(uAmb*0.6 + uSunCol*0.45*sh), foam);
        /* clear at the edge, so the sand shows through */
        float a = max(mix(0.5, 0.97, smoothstep(0.0, 0.75, deep)), max(fres*0.8, foam))*edge;
        /* a ford: a clear sheet hurrying over sand and stones, broken white here and there */
        if (ford > 0.01) { float race = smoothstep(0.58, 0.8, texture(uNoise, vec2(p.x/70.0 - uTime*0.05, p.y/26.0)).a)*ford*smoothstep(0.05, 0.3, d); c = mix(c, vec3(0.86, 0.92, 0.9)*(uAmb*0.6 + uSunCol*0.45*sh), race*0.6); a = max(mix(a, 0.56, ford), race*0.8*edge); }
        for (int i = 0; i < 8; i++) { if (uLamps[i].w > 1.0) { float k = max(0.0, 1.0 - distance(vW, uLamps[i].xyz)/uLamps[i].w); c += vec3(1.0,0.7,0.34)*k*k*0.45; } }
        float grey = dot(c, vec3(0.299, 0.587, 0.114)); c = max(vec3(0.0), (mix(vec3(grey), c, 0.9*uMute.x) - 0.42)*1.08 + 0.42)*uMute.y*uTint.rgb;
        float fog = clamp((distance(vW, uEye) - uHaze.x)/(uHaze.y - uHaze.x), 0.0, 1.0);
        o = vec4(mix(c, uFog, fog)*a, a); }`);
    this.noise = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.noise);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.noiseMap(256));
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.mask = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.mask);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.rect = [0, 0, 1, 1];
    this.ground = [0, 1].map(() => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    });
    this.pieces();
    /* the royal flag: plain maroon until the picture is read */
    this.cloth = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.cloth);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([137, 19, 25, 255]));
    const picture = new Image();
    picture.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, this.cloth); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, picture); gl.generateMipmap(gl.TEXTURE_2D);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    };
    picture.src = FLAG_ART;
    /* the painted surfaces, one layer each */
    this.skins = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.skins);
    const layers = Textures.layers(), S = Textures.SIZE;
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, S, S, layers.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    layers.forEach((d, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, S, S, 1, gl.RGBA, gl.UNSIGNED_BYTE, d));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    /* the ground and roofs are seen at a slant: sample them along it, or they blur */
    const slant = gl.getExtension('EXT_texture_filter_anisotropic');
    if (slant) gl.texParameterf(gl.TEXTURE_2D_ARRAY, slant.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(slant.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    this.shadow = make(`in vec3 aPos, aCol; in float aFlag, aMat; uniform mat4 uModel, uVP; uniform float uTime; void main(){ vec4 w = uModel*vec4(aPos,1.0); ${move} gl_Position = uVP*w; }`, 'out vec4 o; void main(){ o = vec4(1.0); }');
    this.size = 2048; 
    this.depth = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.depth);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, this.size, this.size, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    /* round soft marks, all drawn in one go: the shade under feet and walls, smoke and dust, and points of light */
    this.dot = make(`layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUV; layout(location=2) in vec4 aCol; layout(location=3) in float aHard; uniform mat4 uVP; out vec2 vUV; out vec4 vC; out float vH;
      void main(){ vUV = aUV; vC = aCol; vH = aHard; gl_Position = uVP*vec4(aPos, 1.0); }`,
      `in vec2 vUV; in vec4 vC; in float vH; out vec4 o; void main(){ float a = vC.a*(1.0 - smoothstep(vH, 1.0, length(vUV))); if (a < 0.004) discard; o = vec4(vC.rgb*a, a); }`);
    this.spots = { shade: [], puff: [], glow: [] };
    this.stain = this.dotBuffer();
    if (typeof Sprites !== 'undefined') Sprites.init(gl);
    Post.init(gl);
    this.ok = true; return true;
  },

  /* soft noise that joins at its edges: R broad lumps, G and B the slopes of other lumps (for ripples), A fine grain */
  noiseMap(S) {
    let seed = 90001;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const lattice = (n) => {
      const g = new Float32Array(n * n);
      for (let i = 0; i < g.length; i++) g[i] = rnd();
      return (u, v) => {
        const x = ((u % 1) + 1) % 1 * n, y = ((v % 1) + 1) % 1 * n, i = x | 0, j = y | 0, a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), at = (k, l) => g[(l % n) * n + (k % n)];
        return (at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q;
      };
    };
    const sum = (list) => (u, v) => list[0](u, v) * 0.55 + list[1](u, v) * 0.3 + list[2](u, v) * 0.15;
    const broad = sum([lattice(5), lattice(11), lattice(23)]), slope = sum([lattice(8), lattice(17), lattice(37)]), fine = sum([lattice(24), lattice(53), lattice(101)]);
    const d = new Uint8Array(S * S * 4), e = 1 / S;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S, i = (y * S + x) * 4;
      d[i] = broad(u, v) * 255;
      d[i + 1] = Math.max(0, Math.min(255, 128 + (slope(u + e, v) - slope(u - e, v)) * S * 0.5 * 9));
      d[i + 2] = Math.max(0, Math.min(255, 128 + (slope(u, v + e) - slope(u, v - e)) * S * 0.5 * 9));
      d[i + 3] = fine(u, v) * 255;
    }
    return d;
  },
  /* the pieces the open ground is painted from: held at half the size on a light machine */
  pieces() {
    const gl = this.gl, side = 768, t = (this.land = gl.createTexture());
    this.landReady = false;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(side)) + 1, gl.RGBA8, side, side, GROUND_PIECES.length);
    let left = GROUND_PIECES.length;
    GROUND_PIECES.forEach((p, i) => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = c.height = side;
        c.getContext('2d').drawImage(im, 0, 0, side, side);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, side, side, 1, gl.RGBA, gl.UNSIGNED_BYTE, c);
        if (--left) return;
        gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
        const slant = gl.getExtension('EXT_texture_filter_anisotropic');
        if (slant) gl.texParameterf(gl.TEXTURE_2D_ARRAY, slant.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(slant.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
        this.landReady = true;
      };
      im.src = p.url;
    });
  },
  /* the two pictures that say which kind of ground lies where */
  setGroundMap(which, data, w, h) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.ground[which]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  },
  /* the map of the water for this land: w by h texels laid over the world from (x0, z0), wide by deep */
  setWaterMap(data, w, h, x0, z0, wide, deep) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.mask); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    this.rect = [x0, z0, 1 / wide, 1 / deep];
  },
  addWater(mesh, tint, look) { if (mesh && mesh.n) this.waters.push({ mesh, tint: tint || this.white, look }); },

  dotBuffer() {
    const gl = this.gl, vao = gl.createVertexArray(), buf = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    [[0, 3, 0], [1, 2, 12], [2, 4, 20], [3, 1, 36]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, off); });
    gl.bindVertexArray(null);
    return { vao, buf, n: 0 };
  },
  /* the six corners of one mark, facing the eye, or lying flat if no eye directions are given */
  corners(out, at, p, right, up) {
    const [x, y, z, r, col, a, hard] = p, ux = right ? up[0] : 0, uy = right ? up[1] : 0, uz = right ? up[2] : -1, rx = right ? right[0] : 1, ry = right ? right[1] : 0, rz = right ? right[2] : 0;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      out[at++] = x + (rx * u + ux * v) * r; out[at++] = y + (ry * u + uy * v) * r; out[at++] = z + (rz * u + uz * v) * r;
      out[at++] = u; out[at++] = v; out[at++] = col[0]; out[at++] = col[1]; out[at++] = col[2]; out[at++] = a; out[at++] = hard;
    }
    return at;
  },
  /* kind: 'shade' darkens, 'puff' covers, 'glow' adds light. flat lies on the ground; hard is how far out it stays solid */
  spot(kind, x, y, z, r, col, a, flat, hard) { if (a > 0.004) this.spots[kind].push([x, y, z, r, col, a, hard || 0, !!flat]); },
  /* marks that never move (the shade of the woods), sent to the card once */
  stains(list) {
    const gl = this.gl, m = this.dotBuffer(), data = new Float32Array(list.length * 60);
    let at = 0;
    for (const p of list) at = this.corners(data, at, p);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); m.n = list.length * 6;
    return m;
  },
  marks(kind, vp, right, up) {
    const gl = this.gl, list = this.spots[kind], P = this.dot;
    gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, vp);
    if (kind === 'shade') for (const m of this.woods) if (m.n) { gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); }
    if (!list.length) return;
    if (!this.scratch || this.scratch.length < list.length * 60) this.scratch = new Float32Array(Math.max(600, list.length * 2) * 60);
    let at = 0;
    for (const p of list) at = this.corners(this.scratch, at, p, p[7] ? null : right, up);
    gl.bindVertexArray(this.stain.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.stain.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.scratch.subarray(0, at), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, list.length * 6);
  },
  /* a new frame: nothing to draw yet */
  clear() { this.queue = []; this.waters = []; this.lights = []; this.woods = []; for (const k in this.spots) this.spots[k].length = 0; if (typeof Sprites !== 'undefined' && Sprites.gl) Sprites.clear(); },

  upload(shape) {
    const gl = this.gl, vao = gl.createVertexArray(), buf = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shape.v), gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36], [4, 1, 40]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, off); });
    gl.bindVertexArray(null);
    return { vao, buf, n: shape.v.length / 11 };
  },
  free(mesh) { if (mesh) { this.gl.deleteVertexArray(mesh.vao); this.gl.deleteBuffer(mesh.buf); } },
  /* build a mesh once and keep it */
  mesh(key, make) { let m = this.cache[key]; if (!m) { const s = new Shape(); make(s); m = this.cache[key] = this.upload(s); } return m; },

  /* look: { rim: [r, g, b, strength], mute: [colour kept, brightness kept] } */
  add(mesh, model, tint, noShadow, still, look) { if (mesh && mesh.n) this.queue.push({ mesh, model, tint: tint || this.white, noShadow, still, look }); },
  dress(P, q) { const L = q.look, gl = this.gl; gl.uniform4fv(P.u.uTint, q.tint); gl.uniform4fv(P.u.uRim, (L && L.rim) || this.bare); gl.uniform2fv(P.u.uMute, (L && L.mute) || this.bold); },
  bare: [0, 0, 0, 0], bold: [1, 1],
  /* flame and glow: their colour is added to whatever is behind them, so black adds nothing */
  glow(mesh, model, tint) { if (mesh && mesh.n) this.lights.push({ mesh, model, tint: tint || this.white }); },

  draw(P, q) { const gl = this.gl; gl.uniformMatrix4fv(P.u.uModel, false, q.model); gl.bindVertexArray(q.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, q.mesh.n); },

  /* env: {sun, sunCol, amb, fog, haze:[near,far], lamps: Float32Array(32), cloud, focus, span} */
  render(vp, eye, env, time, target) {
    const gl = this.gl, l = Math.hypot(env.sun[0], env.sun[1], env.sun[2]), s = [env.sun[0] / l, env.sun[1] / l, env.sun[2] / l], c = env.focus, span = env.span || 700;
    let light = M4.mul(M4.ortho(span, 100, 4200), M4.look([c[0] + s[0] * 1900, c[1] + s[1] * 1900, c[2] + s[2] * 1900], c).m);
    const shadows = this.shadows && (!target || env.cast);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    let fresh = shadows;
    if (fresh) {
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.size, this.size); gl.clear(gl.DEPTH_BUFFER_BIT);
      const P = this.shadow; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, light); gl.uniform1f(P.u.uTime, time);
      for (const q of this.queue) if (!q.noShadow && q.tint[3] >= 1) this.draw(P, q);
    }
    /* the screen's picture is drawn into a buffer first, to be finished by Post */
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : Post.begin(this.canvas.width, this.canvas.height));
    gl.viewport(0, 0, target ? target.w : this.canvas.width, target ? target.h : this.canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const P = this.main; gl.useProgram(P.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.depth); gl.uniform1i(P.u.uShadow, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.skins); gl.uniform1i(P.u.uSkin, 1); gl.uniform1fv(P.u.uSpan, Textures.SPAN);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.noise); gl.uniform1i(P.u.uNoise, 2);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.mask);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.cloth); gl.uniform1i(P.u.uFlag, 4);
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.land); gl.uniform1i(P.u.uLandTex, 5);
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, this.ground[0]); gl.uniform1i(P.u.uGround, 6);
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, this.ground[1]); gl.uniform1i(P.u.uGround2, 7); gl.activeTexture(gl.TEXTURE0);
    gl.uniform4fv(P.u.uRect, this.rect); gl.uniform1f(P.u.uLand, this.landReady && env.road ? 1 : 0); gl.uniform1f(P.u.uDry, env.dry || 0);
    if (env.road) { gl.uniform3fv(P.u.uRoad, env.road); gl.uniform3fv(P.u.uSoil, env.soil); gl.uniform3fv(P.u.uForest, env.forest); gl.uniform3fv(P.u.uAvg, this.averages || (this.averages = new Float32Array([].concat(...GROUND_PIECES.map((p) => p.avg))))); }
    gl.uniformMatrix4fv(P.u.uVP, false, vp); gl.uniformMatrix4fv(P.u.uLight, false, light); gl.uniform1f(P.u.uTime, time);
    gl.uniform3fv(P.u.uSun, s); gl.uniform3fv(P.u.uSunCol, env.sunCol); gl.uniform3fv(P.u.uAmb, env.amb);
    gl.uniform3fv(P.u.uFog, Shape.rgb(env.fog)); gl.uniform3fv(P.u.uEye, eye); gl.uniform2fv(P.u.uHaze, env.haze);
    gl.uniform4fv(P.u.uLamps, env.lamps); gl.uniform1f(P.u.uShadowOn, shadows ? 1 : 0); gl.uniform1f(P.u.uCloud, env.cloud || 0);
    gl.uniform1f(P.u.uAdd, 0); gl.uniform1f(P.u.uWet, env.wet || 0); gl.uniform1f(P.u.uPx, 1 / this.size);
    for (const q of this.queue) if (q.tint[3] >= 1) { this.dress(P, q); this.draw(P, q); }
    /* the solid parts of the pictures, among the meshes */
    const boards = !target && env.boards;
    if (boards) { Sprites.draw(0, boards); gl.useProgram(P.p); }
    gl.enable(gl.BLEND); gl.depthMask(false);
    if (!target && this.waters && this.waters.length) {
      /* the water goes over the bed and the legs of whoever wades in it */
      const R = this.river; gl.useProgram(R.p); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1i(R.u.uShadow, 0); gl.uniform1i(R.u.uNoise, 2); gl.uniform1i(R.u.uMask, 3); gl.uniform4fv(R.u.uRect, this.rect);
      gl.uniformMatrix4fv(R.u.uVP, false, vp); gl.uniformMatrix4fv(R.u.uLight, false, light); gl.uniform1f(R.u.uTime, time);
      gl.uniform3fv(R.u.uSun, s); gl.uniform3fv(R.u.uSunCol, env.sunCol); gl.uniform3fv(R.u.uAmb, env.amb);
      gl.uniform3fv(R.u.uFog, Shape.rgb(env.fog)); gl.uniform3fv(R.u.uEye, eye); gl.uniform2fv(R.u.uHaze, env.haze);
      gl.uniform4fv(R.u.uLamps, env.lamps); gl.uniform1f(R.u.uShadowOn, shadows ? 1 : 0); gl.uniform1f(R.u.uCloud, env.cloud || 0); gl.uniform1f(R.u.uRain, env.rain || 0);
      gl.uniform3fv(R.u.uDeep, env.deep); gl.uniform3fv(R.u.uShallow, env.shallow);
      for (const q of this.waters) { gl.uniform4fv(R.u.uTint, q.tint); gl.uniform2fv(R.u.uMute, (q.look && q.look.mute) || this.bold); gl.bindVertexArray(q.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, q.mesh.n); }
      gl.useProgram(P.p);
    }
    /* shade first, on the ground just drawn; the picture's own see-through-ness is left alone */
    if (!target) { gl.blendFuncSeparate(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); this.marks('shade', vp, env.right, env.up); gl.useProgram(P.p); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (boards) { Sprites.draw(1, boards); gl.useProgram(P.p); }
    for (const q of this.queue) if (q.tint[3] < 1) { this.dress(P, q); this.draw(P, q); }
    if (this.lights.length) {
      gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1f(P.u.uAdd, 1);
      for (const q of this.lights) { this.dress(P, q); this.draw(P, q); }
      gl.uniform1f(P.u.uAdd, 0);
    }
    if (!target) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.marks('puff', vp, env.right, env.up);
      gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); this.marks('glow', vp, env.right, env.up);
    }
    gl.depthMask(true); gl.bindVertexArray(null);
    if (!target) Post.finish(env.look, this.noise, time);
  },

  /* a staged picture, seen from where we please, with its own light and shade: the story pictures */
  shot(mesh, w, h, cam, env) {
    const gl = this.gl;
    if (!this.big || this.big.w !== w || this.big.h !== h) {
      const fbo = gl.createFramebuffer(), col = gl.createRenderbuffer(), dep = gl.createRenderbuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.bindRenderbuffer(gl.RENDERBUFFER, col); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, col);
      gl.bindRenderbuffer(gl.RENDERBUFFER, dep); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dep);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.big = { fbo, w, h };
    }
    const vp = M4.mul(M4.persp(cam.fov, w / h, 10, 6000), M4.look(cam.eye, cam.aim).m);
    const keep = this.queue, shine = this.lights; this.lights = []; this.queue = [{ mesh, model: M4.trs(0, 0, 0, 0, 0, 0, 1), tint: this.white, still: true }];
    this.render(vp, cam.eye, Object.assign({ cast: true, focus: cam.aim, span: 1100 }, env), 0, this.big);
    const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.queue = keep; this.lights = shine; 
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) img.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    g.putImageData(img, 0, 0);
    return c;
  },

  /* a picture of one mesh, for the buttons */
  picture(mesh, w, h, height, radius) {
    const gl = this.gl, W = w * 2, H = h * 2;
    if (!this.pic || this.pic.w !== W || this.pic.h !== H) {
      const fbo = gl.createFramebuffer(), col = gl.createRenderbuffer(), dep = gl.createRenderbuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.bindRenderbuffer(gl.RENDERBUFFER, col); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, col);
      gl.bindRenderbuffer(gl.RENDERBUFFER, dep); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dep);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.pic = { fbo, w: W, h: H };
    }
    const fov = 0.42, aim = [0, height / 2, 0], d = Math.max(radius / (Math.tan(fov / 2) * (w / h)), (height * 0.62 + radius * 0.35) / Math.tan(fov / 2)) * 1.02;
    const eye = [aim[0] + d * 0.6, aim[1] + d * 0.52, aim[2] + d * 0.6];
    const vp = M4.mul(M4.persp(fov, w / h, 4, d * 4), M4.look(eye, aim).m);
    const keep = this.queue, shine = this.lights; this.lights = []; this.queue = [{ mesh, model: M4.trs(0, 0, 0, 0, 0, 0, 1), tint: this.white }];
    this.render(vp, eye, { sun: [0.2, 0.8, 0.55], sunCol: [0.75, 0.7, 0.6], amb: [0.55, 0.57, 0.62], fog: '#ffffff', haze: [1e6, 2e6], lamps: new Float32Array(32), focus: aim }, 0, this.pic);
    const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.queue = keep; this.lights = shine;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), img = g.createImageData(W, H);
    for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    g.putImageData(img, 0, 0);
    return c;
  },
};
