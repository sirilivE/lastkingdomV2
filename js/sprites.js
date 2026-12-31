'use strict';
/* The pictures of men, beasts, buildings and trees, baked beforehand by tools/sprites and held in sprites/*.js
   (scripts, so that they load from a plain folder as well as from a server). A pack is fetched the first time one
   of its things is wanted; until it comes the old shapes are drawn in its place.
   In the WebGL picture each is a flat board that stands on its own spot: what is above the foot stands upright,
   what is below lies along the ground, so that walls, water and hills hide the right parts of it. */
const Sprites = {
  packs: {},
  gen: 0, /* goes up whenever a pack arrives or is let go */
  bytes: 0, BUDGET: 300e6,
  /* how many faces each sort of ground cover has in n_flora (and the bushes among the trees) */
  KINDS: { fern: 3, tuft: 3, boulder: 4, crag: 4, banyan: 2, canoe: 2, shrub: 3 },
  groups: new Map(), batches: [], clock: 0,
  N: 19, /* numbers to a board */

  usable() { return typeof SPRITE_LIST !== 'undefined' && !!SPRITE_LIST.items; },

  /* ---------------- fetching ---------------- */
  load(name) {
    if (this.packs[name] || !this.usable() || !SPRITE_LIST.packs[name]) return;
    this.packs[name] = { state: 'loading', used: this.clock };
    const s = document.createElement('script');
    s.src = 'sprites/' + name + '.js?v=' + SPRITE_LIST.packs[name];
    s.onload = () => s.remove();
    s.onerror = () => { this.packs[name] = { state: 'failed' }; s.remove(); };
    document.head.appendChild(s);
  },
  /* called by the pack's own file */
  pack(name, data) {
    const P = this.packs[name] || (this.packs[name] = { used: this.clock });
    const read = (url) => new Promise((done, fail) => { const im = new Image(); im.onload = () => done(im); im.onerror = fail; im.src = url; });
    Promise.all([Promise.all(data.img.map(read)), data.high ? Promise.all(data.high.map(read)) : null]).then(([img, high]) => {
      P.S = data.S; P.grow = data.grow || 1; P.items = data.items; P.frames = data.frames; P.size = data.pages; P.img = img; P.high = high;
      P.state = 'ready'; P.tex = P.htex = null; this.gen++;
    }, () => { P.state = 'failed'; });
  },
  /* the pack and the thing, if it has come */
  get(item) {
    if (!this.usable()) return null;
    const name = SPRITE_LIST.items[item];
    if (!name) return null;
    const P = this.packs[name];
    if (!P) { this.load(name); return null; }
    if (P.state !== 'ready') return null;
    P.used = this.clock;
    return { P, it: P.items[item] };
  },
  has(item) { return !!this.get(item); },
  want(items) { let all = true; for (const k of items) if (!this.get(k)) all = false; return all; },
  /* when the sheets on the card grow too many, those longest unseen are let go (the fighting and dying sheets
     of a company standing idle first of all), and packs unseen altogether are forgotten */
  trim() {
    const most = this.BUDGET;
    if (this.bytes < most) return;
    const old = [];
    for (const [name, P] of Object.entries(this.packs)) if (P.tex) P.tex.forEach((t, i) => { if (t && this.clock - P.seen[i] > 600) old.push([P.seen[i], name, P, i]); });
    for (const [, name, P, i] of old.sort((a, b) => a[0] - b[0])) {
      if (this.bytes < most * 0.85) break;
      this.drop(P, i);
      if (P.tex.every((t) => !t) && this.clock - P.used > 600) { delete this.packs[name]; this.gen++; }
    }
  },
  /* take one sheet off the card */
  drop(P, i) {
    const gl = this.gl, b = this.weigh(P, i);
    gl.deleteTexture(P.tex[i]); if (P.htex && P.htex[i]) gl.deleteTexture(P.htex[i]);
    P.tex[i] = null; if (P.htex) P.htex[i] = null;
    this.bytes -= b;
  },
  /* four bytes a dot, and a third more for the smaller copies */
  weigh(P, i) { const [w, h] = P.size[i]; return w * h * 5.25 + (P.high ? w * h : 0); },

  /* ---------------- which picture ---------------- */
  /* heading (0 along +z, π/4 toward the eye) to one of five drawn ways, and whether to turn it over */
  way(h) { const k = ((Math.round((h - Math.PI / 4) / (Math.PI / 4)) % 8) + 8) % 8; return k <= 4 ? [k, 0] : [8 - k, 1]; },
  /* the frame of a clip. t: a frame number; it goes round, unless the clip is one that stops at its end */
  frame(F, clip, t, h) {
    const c = F.it.c[clip] || F.it.c.idle || F.it.c[Object.keys(F.it.c)[0]];
    const [start, n, nd] = c, i = clip === 'die' ? Math.max(0, Math.min(n - 1, t | 0)) : (((t | 0) % n) + n) % n;
    let [d, flip] = nd > 1 ? this.way(h) : [0, 0];
    if (nd === 2) d = d <= 2 ? 0 : 1; /* drawn only from before and from behind */
    return { f: F.P.frames[start + d * n + i], flip };
  },

  /* ---------------- the WebGL boards ---------------- */
  init(gl) {
    this.gl = gl;
    /* a fresh context has none of the old pictures */
    for (const P of Object.values(this.packs)) { P.tex = P.htex = null; }
    this.bytes = 0;
    const make = (vs, fs, high) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, '#version 300 es\n' + (high ? '#define HIGH\n' : '') + 'precision highp float; precision highp sampler2D;\n' + src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      ['iPos', 'iRect', 'iAnchor', 'iTint', 'iRim'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
      return { p, u };
    };
    const vs = `in vec3 iPos; in vec4 iRect, iAnchor, iTint, iRim; uniform mat4 uVP; uniform vec3 uRight, uToward, uFwd; uniform vec2 uTex; uniform float uTime, uPass;
      out vec2 vUV; out vec3 vW; out vec4 vTint, vRim;
      void main(){
        int q = gl_VertexID/6, c = gl_VertexID - q*6;
        vec2 k = c == 0 ? vec2(0,0) : c == 1 ? vec2(1,0) : c == 2 ? vec2(1,1) : c == 3 ? vec2(0,0) : c == 4 ? vec2(1,1) : vec2(0,1);
        /* iRect: the picture's place on the sheet. iAnchor: the foot in it, world units to a dot, and how to lay it */
        float split = clamp(iAnchor.y, 0.0, iRect.w), py = q == 0 ? mix(0.0, split, k.y) : mix(split, iRect.w, k.y), px = k.x*iRect.z;
        float mark = floor(iAnchor.w/1024.0), flags = mod(iAnchor.w, 1024.0), flip = mod(flags, 2.0) > 0.5 ? -1.0 : 1.0, sway = mod(floor(flags/2.0), 2.0), grow = floor(flags/4.0)/100.0;
        float dx = (px - iAnchor.x)*iAnchor.z*flip, dy = (iAnchor.y - py)*iAnchor.z;
        if (grow > 0.0) { if (dy > 0.0) dy *= grow; }
        if (sway > 0.5) dx += sin(uTime*1.25 + iPos.x*0.021 + iPos.z*0.033)*max(0.0, dy - 14.0)*0.022;
        vec3 P = iPos + uRight*dx;
        /* two along for one down: the eye is thirty degrees up */
        if (dy >= 0.0) P.y += dy/0.8660254; else P += uToward*(-dy/0.5);
        P -= uFwd*3.0;
        /* the last pass shows a man through whatever stands well in front of him: trees and roofs, not grass */
        if (uPass > 1.5) P -= uFwd*16.0;
        vUV = (iRect.xy + vec2(px, py))/uTex; vW = P; vTint = iTint; vRim = iRim;
        gl_Position = uPass > 1.5 && mark < 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : uVP*vec4(P, 1.0);
      }`;
    const fs = `in vec2 vUV; in vec3 vW; in vec4 vTint, vRim; uniform sampler2D uSheet, uHigh; uniform mat4 uVP; uniform vec3 uFwd, uLight, uFog, uEye; uniform vec2 uHaze, uTex, uMute; uniform vec4 uLamps[8]; uniform float uPass, uWet; out vec4 o;
      void main(){
        vec4 t = texture(uSheet, vUV, -0.55);
        float a = t.a;
        if (uPass > 1.5) {
          /* his shape in the colour of his side, brighter at the edge */
          if (a < 0.6 || vTint.a < 0.999) discard;
          vec2 d = vec2(1.6)/uTex;
          float near = min(min(texture(uSheet, vUV + vec2(d.x, 0.0)).a, texture(uSheet, vUV - vec2(d.x, 0.0)).a), min(texture(uSheet, vUV + vec2(0.0, d.y)).a, texture(uSheet, vUV - vec2(0.0, d.y)).a));
          float k = 0.11 + 0.52*clamp((0.75 - near)*2.0, 0.0, 1.0);
          o = vec4(vRim.rgb*k, k);
          return;
        }
        if (uPass < 0.5) { if (a < 0.6 || vTint.a < 0.999) discard; }
        else if (a < 0.012 || (a >= 0.6 && vTint.a >= 0.999)) discard;
        vec3 W = vW;
#ifdef HIGH
        /* each dot of a building knows how high it stands, and so how near the eye it is */
        float high = texture(uHigh, vUV).r*200.0;
        if (high > 0.5) W += uFwd*((high - vW.y)/uFwd.y) - uFwd*1.5;
        vec4 clip = uVP*vec4(W, 1.0);
        gl_FragDepth = clip.z/clip.w*0.5 + 0.5;
#endif
        vec3 c = t.rgb/a, base = c*vTint.rgb;
        vec3 lit = base*uLight*(1.0 - 0.14*uWet);
        for (int i = 0; i < 8; i++) { if (uLamps[i].w > 1.0) { float k = max(0.0, 1.0 - distance(W, uLamps[i].xyz)/uLamps[i].w); lit += base*vec3(1.0, 0.7, 0.34)*k*k*1.1; } }
        float grey = dot(lit, vec3(0.299, 0.587, 0.114));
        lit = mix(vec3(grey), lit, uMute.x)*uMute.y;
        lit = mix(lit, uFog, clamp((distance(W, uEye) - uHaze.x)/(uHaze.y - uHaze.x), 0.0, 1.0));
        if (vRim.a > 0.0 && a > 0.3) {
          /* a bright line just inside the outline of the one picked out */
          vec2 d = vec2(1.7)/uTex;
          float near = min(min(texture(uSheet, vUV + vec2(d.x, 0.0)).a, texture(uSheet, vUV - vec2(d.x, 0.0)).a), min(texture(uSheet, vUV + vec2(0.0, d.y)).a, texture(uSheet, vUV - vec2(0.0, d.y)).a));
          lit = mix(lit, vRim.rgb, clamp((0.75 - near)*2.0, 0.0, 1.0)*min(1.0, vRim.a*1.8));
          lit += vRim.rgb*vRim.a*0.1;
        }
        o = uPass < 0.5 ? vec4(lit, 1.0) : vec4(lit*a*vTint.a, a*vTint.a);
      }`;
    this.plain = make(vs, fs, false);
    this.deep = make(vs, fs, true);
    this.buf = gl.createBuffer();
    this.vao = this.layout(this.buf);
    this.scratch = new Float32Array(this.N * 256);
  },
  layout(buf) {
    const gl = this.gl, vao = gl.createVertexArray();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    [[0, 3, 0], [1, 4, 3], [2, 4, 7], [3, 4, 11], [4, 4, 15]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, this.N * 4, off * 4); gl.vertexAttribDivisor(i, 1); });
    gl.bindVertexArray(null);
    return vao;
  },
  /* put one of a pack's sheets on the card */
  upload(P, i) {
    const gl = this.gl;
    const send = (im, filter, mips) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, mips);
      gl.texImage2D(gl.TEXTURE_2D, 0, mips ? gl.RGBA8 : gl.R8, mips ? gl.RGBA : gl.RED, gl.UNSIGNED_BYTE, im);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      if (mips) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 2); gl.generateMipmap(gl.TEXTURE_2D); }
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, mips ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    if (!P.tex) { P.tex = P.img.map(() => null); P.htex = P.high ? P.img.map(() => null) : null; P.seen = P.img.map(() => 0); }
    /* on a unit of the pictures' own: the ground's shadow map lives on the first, and must not be pushed off it */
    gl.activeTexture(gl.TEXTURE8);
    P.tex[i] = send(P.img[i], gl.LINEAR_MIPMAP_LINEAR, true);
    if (P.high) P.htex[i] = send(P.high[i], gl.NEAREST, false);
    gl.activeTexture(gl.TEXTURE0);
    this.bytes += this.weigh(P, i);
  },

  /* a new frame */
  clear() { this.clock++; for (const g of this.groups.values()) g.n = 0; this.batches.length = 0; if (this.clock % 120 === 0) this.trim(); },
  group(P, page) {
    const key = P.items; let list = this.groups.get(key);
    if (!list) this.groups.set(key, (list = { n: 0, pages: [] }));
    let g = list.pages[page];
    if (!g) g = list.pages[page] = { P, page, n: 0, data: new Float32Array(this.N * 16), at: -1 };
    if (g.at !== this.clock) { g.at = this.clock; g.n = 0; g.P = P; }
    return g;
  },
  /* one board into a list of numbers */
  write(d, at, P, f, flip, x, y, z, size, tint, rim, sway, grow, ghost) {
    d[at] = x; d[at + 1] = y; d[at + 2] = z;
    d[at + 3] = f[1]; d[at + 4] = f[2]; d[at + 5] = f[3]; d[at + 6] = f[4];
    d[at + 7] = f[5]; d[at + 8] = f[6]; d[at + 9] = size / P.S; d[at + 10] = (flip ? 1 : 0) + (sway ? 2 : 0) + (grow !== undefined && grow < 1 ? Math.max(1, Math.round(grow * 100)) * 4 : 0) + (ghost ? 1024 : 0);
    d[at + 11] = tint ? tint[0] : 1; d[at + 12] = tint ? tint[1] : 1; d[at + 13] = tint ? tint[2] : 1; d[at + 14] = tint && tint[3] !== undefined ? tint[3] : 1;
    d[at + 15] = rim ? rim[0] : 0; d[at + 16] = rim ? rim[1] : 0; d[at + 17] = rim ? rim[2] : 0; d[at + 18] = rim ? rim[3] : 0;
  },
  add(P, fr, flip, x, y, z, size, tint, rim, grow, ghost) {
    const g = this.group(P, fr[0]);
    if ((g.n + 1) * this.N > g.data.length) { const more = new Float32Array(g.data.length * 2); more.set(g.data); g.data = more; }
    this.write(g.data, g.n * this.N, P, fr, flip, x, y, z, size || 1, tint, rim, false, grow, ghost);
    if (ghost) g.marked = this.clock;
    g.n++;
    if (tint && tint[3] < 0.999) g.faded = this.clock;
  },
  /* a man or beast. o: { size, tint, rim, ghost: seen through what hides him, in rim's colour }. false if its pictures have not come */
  unit(item, clip, t, heading, x, y, z, o) {
    const F = this.get(item);
    if (!F || !F.it) return false;
    const { f, flip } = this.frame(F, clip, t, heading);
    this.add(F.P, f, flip, x, y, z, ((o && o.size) || 1) * F.P.grow, o && o.tint, o && o.rim, undefined, o && o.ghost);
    return true;
  },
  /* a thing that has one picture */
  still(item, x, y, z, o) {
    const F = this.get(item);
    if (!F || !F.it) return false;
    this.add(F.P, F.P.frames[F.it.s], o && o.flip, x, y, z, o && o.size, o && o.tint, o && o.rim, o && o.grow);
    return true;
  },

  /* things that never move, such as the trees of a piece of land, sent to the card once.
     list: [{ item, x, y, z, size, flip, sway }] — null if some picture is still on its way */
  batch(list) {
    const by = new Map();
    let all = true;
    for (const q of list) {
      const F = this.get(q.item);
      if (!F) { all = false; continue; } /* asked for, so that every pack wanted starts on its way at once */
      const f = F.P.frames[F.it.s], name = SPRITE_LIST.items[q.item], key = name + ':' + f[0];
      let g = by.get(key);
      if (!g) by.set(key, (g = { name, page: f[0], q: [] }));
      g.q.push([F.P, f, q]);
    }
    if (!all) return null;
    const gl = this.gl, out = [];
    for (const g of by.values()) {
      /* the far ones first, so that their soft edges lie under the near */
      g.q.sort((a, b) => (a[2].x + a[2].z) - (b[2].x + b[2].z));
      const data = new Float32Array(g.q.length * this.N);
      g.q.forEach(([P, f, q], i) => this.write(data, i * this.N, P, f, q.flip, q.x, q.y, q.z, q.size, q.tint, null, q.sway));
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      out.push({ name: g.name, page: g.page, buf, vao: this.layout(buf), n: g.q.length });
    }
    return out;
  },
  unbatch(b) { if (b && this.gl) for (const g of b) { this.gl.deleteVertexArray(g.vao); this.gl.deleteBuffer(g.buf); } },
  addBatch(b, mute) { for (const g of b) { const P = this.packs[g.name]; if (P && P.state === 'ready') { P.used = this.clock; this.batches.push([g, P, mute]); } else this.load(g.name); } },

  /* pass 0: the solid parts, which hide what is behind them. pass 1: soft edges, shade and the half seen.
     e: { vp, right, toward, fwd, light, fog, eye, haze, lamps, wet, time } */
  draw(pass, e) {
    const gl = this.gl;
    if (!gl) return;
    let bound = null;
    const use = (P) => {
      const prog = P.htex ? this.deep : this.plain;
      if (bound !== prog) {
        bound = prog; const u = prog.u;
        gl.useProgram(prog.p);
        gl.uniformMatrix4fv(u.uVP, false, e.vp); gl.uniform3fv(u.uRight, e.right); gl.uniform3fv(u.uToward, e.toward); gl.uniform3fv(u.uFwd, e.fwd);
        gl.uniform3fv(u.uLight, e.light); gl.uniform3fv(u.uFog, e.fog); gl.uniform3fv(u.uEye, e.eye); gl.uniform2fv(u.uHaze, e.haze);
        gl.uniform4fv(u.uLamps, e.lamps); gl.uniform1f(u.uWet, e.wet); gl.uniform1f(u.uTime, e.time); gl.uniform1f(u.uPass, pass);
        gl.uniform1i(u.uSheet, 8); if (u.uHigh) gl.uniform1i(u.uHigh, 9);
      }
      return prog;
    };
    const sheet = (P, page) => {
      if (!P.tex || !P.tex[page]) this.upload(P, page);
      P.seen[page] = this.clock;
      const prog = use(P);
      gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, P.tex[page]);
      if (P.htex) { gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, P.htex[page]); }
      gl.uniform2f(prog.u.uTex, P.size[page][0], P.size[page][1]);
      return prog;
    };
    const bold = [1, 1];
    if (pass === 1) {
      /* men hidden behind trees and houses still show, so that none is lost in the thick of the land */
      gl.depthFunc(gl.GREATER);
      for (const list of this.groups.values()) for (const g of list.pages) {
        if (!g || g.at !== this.clock || g.marked !== this.clock || g.P.state !== 'ready') continue;
        const prog = sheet(g.P, g.page);
        gl.uniform1f(prog.u.uPass, 2);
        gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
        gl.bufferData(gl.ARRAY_BUFFER, g.data.subarray(0, g.n * this.N), gl.DYNAMIC_DRAW);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 12, g.n);
        gl.uniform1f(prog.u.uPass, pass);
      }
      gl.depthFunc(gl.LESS);
    }
    for (const [g, P, mute] of this.batches) {
      const prog = sheet(P, g.page);
      gl.uniform2fv(prog.u.uMute, mute || bold);
      gl.bindVertexArray(g.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 12, g.n);
    }
    for (const list of this.groups.values()) for (const g of list.pages) {
      if (!g || g.at !== this.clock || !g.n || g.P.state !== 'ready') continue;
      const prog = sheet(g.P, g.page);
      gl.uniform2fv(prog.u.uMute, bold);
      gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
      gl.bufferData(gl.ARRAY_BUFFER, g.data.subarray(0, g.n * this.N), gl.DYNAMIC_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 12, g.n);
    }
    gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0);
  },

};
