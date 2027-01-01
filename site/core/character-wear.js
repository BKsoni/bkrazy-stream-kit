/* BKRazy · the outfit of a character — used by scenes/character.html.
   It does not hang a picture in front of the streamer: it paints the coat where their clothes are (core/clothes.js finds them), so arms, hands, face and mic
   move in front of it like in real life. The middle of the coat is a 3D render that hangs at the neck, the sleeves are covered with fur of the same coat.
   draw(o) paints everything into its canvas: coat, then the head props (o.props, a canvas), with the hands in front of both. */
window.BKWear = function (canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  const VS = `#version 300 es
  in vec2 p; out vec2 v; void main() { v = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0, 1); }`;
  const FS = `#version 300 es
  precision highp float; in vec2 v; out vec4 c;
  uniform sampler2D A, B, coat, fur, props; uniform float f, on; uniform vec2 size, unit, hang, coatSize; uniform vec4 map, neck; uniform vec2 tilt;
  vec2 place(vec2 q) { return (q - map.xy) / (map.zw - map.xy); }
  vec4 see(vec2 q) { q = place(q); return mix(texture(A, q), texture(B, q), f); }
  vec4 far(vec2 q, float l) { q = place(q); return mix(textureLod(A, q, l), textureLod(B, q, l), f); }
  void main() {
    vec2 px = v * size; vec4 m = see(px); vec2 r = (px - neck.xy) / neck.z; r = vec2(r.x * tilt.x + r.y * tilt.y, r.y * tilt.x - r.x * tilt.y);   // r: from the neck, 1 = eye distance
    vec3 hair = texture(fur, r / 3.).rgb; float hairy = dot(hair, vec3(.4, .4, .2)) * 3.2;
    // clothes, and a little further: the coat is thicker than what is under it. Its edge is made of hairs
    float wide = m.r; for (int i = 0; i < 12; i++) { float a = float(i) * .5236; wide = max(wide, see(px + vec2(cos(a), sin(a)) * neck.z * (i % 2 == 0 ? .17 : .09)).r * .98); }
    float edge = clamp(.62 - .5 * hairy, .2, .62), is = smoothstep(edge - .07, edge + .07, wide);
    vec2 k = (r * unit + hang) / coatSize; vec4 t = all(greaterThan(k, vec2(0))) && all(lessThan(k, vec2(1))) ? texture(coat, k) : vec4(0);
    // the neck belongs to the collar, unless it is a hand that reaches there
    float collar = smoothstep(1.15, .95, abs(r.x)) * smoothstep(-.75, -.45, r.y) * smoothstep(1.4, 1.1, r.y), hand = smoothstep(.44, .64, m.g), head = smoothstep(.4, .6, m.b), mic = smoothstep(.35, .55, m.a);
    hand *= 1. - collar * (1. - smoothstep(.5, .75, far(px, 4.).g));
    is = max(is, t.a * collar * (1. - m.b));
    float round_ = smoothstep(.15, .95, far(px, 3.5).r); vec3 sleeve = hair * (.42 + .75 * round_);
    vec3 body = mix(sleeve, t.a > 0. ? t.rgb / t.a * (.7 + .3 * round_) : sleeve, smoothstep(.3, .95, t.a));
    vec4 o = vec4(body, 1) * is * (1. - head) * (1. - hand) * (1. - mic);
    vec4 h = texture(props, v) * (1. - smoothstep(.55, .75, m.g) * (1. - collar)); o = h + o * (1. - h.a);
    c = o * on;
  }`;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const P = gl.createProgram(); gl.attachShader(P, make(gl.VERTEX_SHADER, VS)); gl.attachShader(P, make(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); const at = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(P, n), bind = (slot, tex) => { gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, tex); };
  ['A', 'B', 'coat', 'fur', 'props'].forEach((n, i) => gl.uniform1i(U(n), i));
  function texture(wrap, mip) {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); return t;
  }
  function picture(src, wrap, mip) { const t = texture(wrap, mip); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t; }
  const propsTex = texture(gl.CLAMP_TO_EDGE), spare = []; let looks = [], worn = null, drawn = false;

  return {
    wear(o) { if (!o.tex) o.tex = [picture(o.coatImg, gl.CLAMP_TO_EDGE, true), picture(o.furImg, gl.MIRRORED_REPEAT, true)]; worn = o; },
    add(m) {                                                        // { t, w, h, px, map }
      const last = looks[looks.length - 1]; if (last && m.t <= last.t) return;
      const tex = spare.pop() || texture(gl.CLAMP_TO_EDGE, true); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, m.w, m.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, m.px); gl.generateMipmap(gl.TEXTURE_2D);
      looks.push({ t: m.t, map: m.map, tex }); while (looks.length > 2 && looks[1].t < m.t - 1200) spare.push(looks.shift().tex);
    },
    clear() { spare.push(...looks.map(l => l.tex)); looks = []; },
    fresh(t) { const l = looks[looks.length - 1]; return !!l && l.t > t - 2500 && looks[0].t < t + 900; },
    /* t = the moment of the picture on air, neck = { x, y, d, roll } */
    draw({ t, neck, props, alpha }) {
      let i = looks.length - 1; while (i > 0 && looks[i].t > t) i--; const a = looks[i], b = looks[Math.min(looks.length - 1, i + 1)], f = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0;
      if (canvas.width !== props.width || canvas.height !== props.height) { canvas.width = props.width; canvas.height = props.height; } gl.viewport(0, 0, canvas.width, canvas.height);
      bind(4, propsTex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, props);
      bind(0, a.tex); bind(1, b.tex); bind(2, worn.tex[0]); bind(3, worn.tex[1]);
      const r = neck.roll * Math.PI / 180;
      gl.uniform1f(U('f'), f); gl.uniform1f(U('on'), alpha); gl.uniform2f(U('size'), canvas.width, canvas.height); gl.uniform4f(U('map'), ...a.map); gl.uniform4f(U('neck'), neck.x, neck.y, neck.d, 0); gl.uniform2f(U('tilt'), Math.cos(r), Math.sin(r));
      gl.uniform2f(U('unit'), worn.unit, worn.unit); gl.uniform2f(U('hang'), ...worn.at); gl.uniform2f(U('coatSize'), worn.coatImg.naturalWidth, worn.coatImg.naturalHeight);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); drawn = true;
    },
    hide() { if (drawn) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); drawn = false; } },
  };
};
