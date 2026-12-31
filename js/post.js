'use strict';
/* The finishing of the picture. The land is drawn into a buffer of its own and then laid on the screen as a
   painter would finish it: warm light and cool shade, soft air lying over the far country, a little bloom on
   the sunlit places, fine detail brought back, and the corners let fall away. */
const Post = {
  w: 0, h: 0,

  init(gl) {
    this.gl = gl; this.w = this.h = 0; /* a fresh context has none of the old buffers */
    this.samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    this.vao = gl.createVertexArray();
    const make = (fs) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, 'out vec2 vUV; void main(){ vec2 q = vec2((gl_VertexID<<1)&2, gl_VertexID&2); vUV = q; gl_Position = vec4(q*2.0 - 1.0, 0.0, 1.0); }'], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, '#version 300 es\nprecision highp float; precision highp sampler2D;\n' + src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
      return { p, u };
    };
    /* a soft copy: four readings on the way down, nine across and nine up */
    this.blur = make(`in vec2 vUV; uniform sampler2D uTex; uniform vec2 uStep; uniform float uWide; out vec4 o;
      void main(){
        if (uWide < 0.5) { o = 0.25*(texture(uTex, vUV + uStep*vec2(-1.0, -1.0)) + texture(uTex, vUV + uStep*vec2(1.0, -1.0)) + texture(uTex, vUV + uStep*vec2(-1.0, 1.0)) + texture(uTex, vUV + uStep)); return; }
        o = texture(uTex, vUV)*0.227 + (texture(uTex, vUV + uStep*1.385) + texture(uTex, vUV - uStep*1.385))*0.316 + (texture(uTex, vUV + uStep*3.231) + texture(uTex, vUV - uStep*3.231))*0.070; }`);
    this.final = make(`in vec2 vUV; uniform sampler2D uScene, uSoft, uNoise; uniform vec2 uPx, uOff, uSpan; uniform vec3 uAir, uSky, uSun; uniform vec4 uMood; out vec4 o;
      float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
      void main(){
        vec4 s = texture(uScene, vUV), soft = texture(uSoft, vUV);
        /* beyond the edge of the country the forest goes on, lost in the air: clumps of crowns that stay with the land */
        vec2 g = vUV*uSpan + uOff;
        float crowns = texture(uNoise, g*1.6).a*0.7 + texture(uNoise, g*4.1).a*0.3;
        float under = texture(uNoise, g*1.6 + vec2(-0.008, 0.012)).a*0.7 + texture(uNoise, g*4.1 + vec2(-0.008, 0.012)).a*0.3;
        vec3 wood = mix(vec3(0.075, 0.145, 0.085), vec3(0.29, 0.39, 0.16), smoothstep(0.40, 0.66, crowns));
        wood *= 1.0 + clamp((crowns - under)*3.2, -0.35, 0.45);
        vec3 sky = mix(wood, uAir, 0.16 + 0.34*smoothstep(0.3, 1.0, vUV.y))*(1.0 - 0.72*uMood.y);
        vec3 c = s.rgb + sky*(1.0 - s.a), wide = soft.rgb + sky*(1.0 - soft.a);
        /* fine detail brought back, and a little more bite between a thing and what is about it */
        vec3 near = 0.25*(texture(uScene, vUV + vec2(uPx.x, 0.0)).rgb + texture(uScene, vUV - vec2(uPx.x, 0.0)).rgb + texture(uScene, vUV + vec2(0.0, uPx.y)).rgb + texture(uScene, vUV - vec2(0.0, uPx.y)).rgb);
        c += clamp(s.rgb - near, -0.06, 0.06)*0.34*s.a;
        c += (lum(c) - lum(wide))*0.06;
        /* sunlit places glow */
        c += max(wide - 0.62, 0.0)*0.30;
        /* the grade: a gentle curve, blue-green in the shade, honey in the light, colour quietened where it is loud */
        c = clamp(c, 0.0, 1.0);
        c = mix(c, c*c*(3.0 - 2.0*c), 0.20);
        /* leaf and grass lean to olive, as a painter mixes them */
        float lush = max(0.0, c.g - max(c.r, c.b)), lime = max(0.0, min(c.r, c.g) - c.b);
        c.g -= lush*0.20 + lime*0.045;
        float l = lum(c);
        c += vec3(-0.004, 0.012, 0.028)*(1.0 - smoothstep(0.0, 0.46, l));
        c *= mix(vec3(1.0), vec3(1.035, 0.99, 0.945), smoothstep(0.28, 0.85, l)*(1.0 - uMood.y));
        float rich = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
        c = mix(vec3(lum(c)), c, (0.91 + 0.16*(1.0 - rich))*(1.0 - 0.14*uMood.z));
        /* the air over the far country: it thickens up the picture, in slow wisps that stay with the land */
        vec2 w = vUV*uSpan + uOff;
        float wisp = texture(uNoise, w*0.53 + vec2(uMood.w*0.0021, 0.0)).r*0.65 + texture(uNoise, w*1.37 - vec2(uMood.w*0.0037, 0.0)).r*0.35;
        float far = smoothstep(0.36, 1.08, vUV.y + (wisp - 0.5)*0.26);
        float air = clamp(pow(far, 1.5)*uMood.x*(0.55 + 0.9*wisp), 0.0, 0.84);
        c = mix(c, uAir, air*(1.0 - 0.28*lum(c)));
        /* the sun's side of the sky is warm */
        float sunny = max(0.0, 1.0 - length((vUV - vec2(0.92, 1.08))*vec2(1.15, 1.0)));
        c += uSun*sunny*sunny;
        /* the corners fall away */
        c *= 1.0 - 0.36*smoothstep(0.40, 0.80, length((vUV - 0.5)*vec2(1.04, 0.96)));
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)))*43758.5453) - 0.5)/255.0;
        o = vec4(clamp(c, 0.0, 1.0), 1.0); }`);
  },

  target(w, h) {
    const gl = this.gl, tex = gl.createTexture(), fbo = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, w, h };
  },

  /* the buffers, made again when the window changes size */
  size(w, h) {
    if (w === this.w && h === this.h) return;
    const gl = this.gl;
    if (this.scene) {
      gl.deleteFramebuffer(this.scene.fbo); gl.deleteRenderbuffer(this.scene.col); gl.deleteRenderbuffer(this.scene.dep);
      for (const t of [this.flat, this.a, this.b]) { gl.deleteFramebuffer(t.fbo); gl.deleteTexture(t.tex); }
    }
    this.w = w; this.h = h;
    const fbo = gl.createFramebuffer(), col = gl.createRenderbuffer(), dep = gl.createRenderbuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.bindRenderbuffer(gl.RENDERBUFFER, col); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, col);
    gl.bindRenderbuffer(gl.RENDERBUFFER, dep); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dep);
    this.scene = { fbo, col, dep, w, h };
    gl.activeTexture(gl.TEXTURE9);
    this.flat = this.target(w, h);
    this.a = this.target(Math.max(1, w >> 2), Math.max(1, h >> 2));
    this.b = this.target(this.a.w, this.a.h);
    gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
  },

  /* where the land is to be drawn */
  begin(w, h) { this.size(w, h); return this.scene.fbo; },

  /* lay what was drawn on the screen. look: { air, sky, sun: colours; haze, night, rain: 0 to 1; off, span: where
     the picture lies over the land, so that the wisps stay put } */
  finish(look, noise, time) {
    const gl = this.gl, S = this.scene;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.flat.fbo);
    gl.blitFramebuffer(0, 0, S.w, S.h, 0, 0, S.w, S.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE9);
    const B = this.blur; gl.useProgram(B.p); gl.uniform1i(B.u.uTex, 9);
    const pass = (from, to, x, y, wide) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.fbo); gl.viewport(0, 0, to.w, to.h);
      gl.bindTexture(gl.TEXTURE_2D, from.tex); gl.uniform2f(B.u.uStep, x, y); gl.uniform1f(B.u.uWide, wide);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    pass(this.flat, this.a, 1 / S.w, 1 / S.h, 0);
    pass(this.a, this.b, 1 / this.a.w, 0, 1);
    pass(this.b, this.a, 0, 1 / this.a.h, 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, S.w, S.h);
    const F = this.final; gl.useProgram(F.p);
    gl.bindTexture(gl.TEXTURE_2D, this.flat.tex); gl.uniform1i(F.u.uScene, 9);
    gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, this.a.tex); gl.uniform1i(F.u.uSoft, 10);
    gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D, noise); gl.uniform1i(F.u.uNoise, 11);
    gl.uniform2f(F.u.uPx, 1 / S.w, 1 / S.h); gl.uniform2fv(F.u.uOff, look.off); gl.uniform2fv(F.u.uSpan, look.span);
    gl.uniform3fv(F.u.uAir, look.air); gl.uniform3fv(F.u.uSky, look.sky); gl.uniform3fv(F.u.uSun, look.sun);
    gl.uniform4f(F.u.uMood, look.haze, look.night, look.rain, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST);
  },
};
