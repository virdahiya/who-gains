/* A hundred dollars and ten people. First everyone gets ten coins; then each coin goes where growth really sends it.
   Drawn only while a coin is moving, so it costs nothing at rest. Needs WebGL2; without it the numbers below still tell the story. */
function coins(canvas, counts, groups) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false }); if (!gl) throw new Error('no WebGL2');
  const N = counts.length, PEOPLE = `const int N = ${N};`;
  const LOOK = `uniform vec4 uCam; uniform vec2 uTilt;            // centre x, centre y, half width, half height; the tilt of the camera
    vec4 look(vec3 p) { float y = p.y * uTilt.x - p.z * uTilt.y, z = p.z * uTilt.x + p.y * uTilt.y, k = 240.0 / (240.0 - z); return vec4((p.x * k - uCam.x) / uCam.z, (y * k - uCam.y) / uCam.w, -z / 60.0, 1.0); }`;
  const LIGHT = `const vec3 SUN = normalize(vec3(-.62, .78, .34)); uniform vec2 uStack[N];     // where each pile stands and how high it is
    float lit(vec3 p, float own) {                  // sunlight that gets past the other piles, softer the further it travels
      float s = 1.0; vec2 d = SUN.xz / SUN.y;
      for (int i = 0; i < N; i++) { float top = uStack[i].y - p.y; if (top <= 0.0 || abs(uStack[i].x - own) < .1) continue; vec2 c = vec2(uStack[i].x, 0.0) - p.xz; float t = clamp(dot(c, d) / dot(d, d), 0.0, top), b = .05 + t * .085;
        s *= smoothstep(1.0 - b, 1.0 + b, length(d * t - c)); }
      return s; }`;
  const make = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, '#version 300 es\nprecision highp float; precision highp int;\n' + PEOPLE + s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
    gl.linkProgram(p); const at = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; at[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return { p, at }; };
  const coin = make(`layout(location=0) in vec4 aPos; layout(location=1) in vec2 aNor; layout(location=2) in vec4 aAt; layout(location=3) in vec3 aHow; uniform float uThick;
    ${LOOK} out vec3 vP, vN; out vec2 vL; out float vRed, vAng, vSide, vOwn;
    void main() { float c = aPos.x, s = aPos.y, spin = aHow.x; vec3 p = vec3(aPos.z * c, (aPos.w - .5) * uThick, aPos.z * s), n = vec3(aNor.x * c, aNor.y, aNor.x * s); vL = p.xz; vAng = atan(s, c); vSide = aPos.w;
      float a = aHow.y, ca = cos(a), sa = sin(a); p.xy = vec2(ca * p.x - sa * p.y, sa * p.x + ca * p.y); n.xy = vec2(ca * n.x - sa * n.y, sa * n.x + ca * n.y);
      float cs = cos(spin), ss = sin(spin); vL = vec2(cs * vL.x + ss * vL.y, cs * vL.y - ss * vL.x);
      vP = p + aAt.xyz; vN = n; vRed = aHow.z; vOwn = aAt.w; gl_Position = look(vP); }`,
  `${LIGHT} uniform sampler2D uFace; in vec3 vP, vN; in vec2 vL; in float vRed, vAng, vSide, vOwn; out vec4 o;
    vec3 room(vec3 r) {                             // a photographer's studio: pale ceiling, dark floor line, one tall window left, a narrow one right
      vec3 c = mix(vec3(.10, .103, .11), vec3(.62, .63, .65), smoothstep(-.10, .75, r.y));
      c += vec3(1.5) * smoothstep(.30, .10, abs(r.x + .60)) * smoothstep(-.55, -.1, r.y); c += vec3(.85) * smoothstep(.13, .05, abs(r.x - .74)) * smoothstep(-.55, -.1, r.y);
      return c * mix(1.0, .42, smoothstep(.28, .02, abs(r.x - .22)) * smoothstep(.6, .1, r.y)); }
    void main() {
      vec3 n = normalize(vN); float flat_ = step(.9, abs(n.y)), ridge = vAng * 120.0 / 6.2832, w = fwidth(ridge), k = 1.0 - smoothstep(.25, .7, w), wave = sin(ridge * 6.2832);
      if (flat_ < .5) n = normalize(n + vec3(-sin(vAng), 0.0, cos(vAng)) * cos(ridge * 6.2832) * .27 * k);
      vec3 view = normalize(vec3(0.0, .30, 1.0)), r = reflect(-view, n); float sun = max(dot(n, SUN), 0.0) * lit(vP, vOwn);
      vec3 env = room(r); float shine = pow(max(dot(r, SUN), 0.0), 26.0) * sun;
      vec3 silver = vec3(.74, .75, .77), red = vec3(.120, .210, .806), base = mix(silver, red, vRed);
      float shade = lit(vP, vOwn); vec3 c = base * (env * mix(.62, 1.0, shade) * .86 + sun * .26 + .03) + mix(vec3(.9), vec3(.759, .796, 1.0), vRed) * shine * .55;
      if (flat_ < .5) c *= mix(1.0, .90 + .10 * wave, k) * (.40 + .60 * smoothstep(.0, .16, vSide) * smoothstep(1.0, .86, vSide));
      else { vec2 uv = vL * .5 + .5, e = vec2(.011, -.011); float h = texture(uFace, uv + e).r - texture(uFace, uv - e).r; c *= 1.0 + h * .75; }
      c *= .62 + .38 * smoothstep(-.1, 2.4, vP.y);
      o = vec4(pow(c, vec3(.4545)) * 1.0, 1.0); }`);
  const floor_ = make(`out vec2 vAt; void main() { vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0; gl_Position = vec4(vAt, .9999, 1.0); }`,
  `uniform vec4 uCam; uniform vec2 uTilt; uniform vec3 uAir; ${LIGHT} in vec2 vAt; out vec4 o;
    void main() { float sx = uCam.x + vAt.x * uCam.z, sy = uCam.y + vAt.y * uCam.w; vec3 c = uAir;
      float z = -sy / uTilt.y; for (int i = 0; i < 4; i++) { float k = 240.0 / (240.0 - z * uTilt.x); z = -sy / (k * uTilt.y); }      // where this dot of the picture meets the floor
      if (z > -60.0) { float k = 240.0 / (240.0 - z * uTilt.x); vec3 p = vec3(sx / k, 0.0, z); float s = lit(p, 1e6), a = 0.0;
        for (int i = 0; i < N; i++) { float d = max(length(p.xz - vec2(uStack[i].x, 0.0)) - 1.0, 0.0); a += .34 * exp(-d * 1.5) * min(1.0, uStack[i].y / 1.6); }
        float near = smoothstep(-34.0, -4.0, z); c *= 1.0 + .045 * smoothstep(-30.0, -4.0, z) * smoothstep(7.0, 1.0, z); c += step(uAir.r, .4) * vec3(.080, .081, .087) * smoothstep(-40.0, -2.0, z) * smoothstep(9.0, 0.0, z); c *= 1.0 - ((1.0 - s) * mix(.30, .52, step(uAir.r, .4)) + min(a, .5)) * near * vec3(1.0, .985, .96); }
      c = mix(uAir, c, smoothstep(-1.0, -.72, vAt.y) * smoothstep(1.0, .6, vAt.y));      // melts into the page at top and bottom
      o = vec4(c + (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5) / 255.0, 1.0); }`);

  // one coin, turned on a lathe
  const line = [[0, .955, 0, 1], [.80, .955, 0, 1], [.80, .955, -.7, .7], [.84, 1, -.4, .9], [.84, 1, 0, 1], [.955, 1, 0, 1], [.955, 1, .7, .7], [1, .93, .7, .7], [1, .93, 1, 0], [1, .07, 1, 0], [1, .07, .7, -.7], [.955, 0, .7, -.7], [.955, 0, 0, -1], [0, 0, 0, -1]], R = 72, V = [], F = [];
  line.forEach(([r, y, a, b]) => { for (let i = 0; i <= R; i++) V.push(Math.cos(i / R * 6.28319), Math.sin(i / R * 6.28319), r, y, a, b); });
  for (let j = 0; j < line.length - 1; j++) for (let i = 0; i < R; i++) { const a = j * (R + 1) + i, b = a + R + 1; F.push(a, a + 1, b, b, a + 1, b + 1); }
  const vao = gl.createVertexArray(), many = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(F), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, many); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 28, 16); for (const i of [0, 1, 2, 3]) gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(2, 1); gl.vertexAttribDivisor(3, 1);
  const face = document.createElement('canvas'); face.width = face.height = 256; const x = face.getContext('2d'); x.fillRect(0, 0, 256, 256); x.fillStyle = '#fff'; x.font = '500 150px "Schibsted Grotesk", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.filter = 'blur(1.5px)'; x.fillText('1', 126, 138);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, face); gl.generateMipmap(gl.TEXTURE_2D);

  // who holds which coin, before and after
  const slot = []; counts.forEach((_, s) => { for (let l = 0; l < 10; l++) slot.push({ s, l }); });
  const spare = slot.filter(c => c.l >= counts[c.s]).sort((a, b) => b.l - a.l || a.s - b.s), want = []; for (let l = 10; l < 40; l++) counts.forEach((n, s) => { if (l < n) want.push({ s, l }); });
  slot.forEach(c => { c.to = c; }); spare.forEach((c, i) => { c.to = want[i]; c.turn = i; }); slot.forEach((c, i) => { c.spin = Math.sin(i * 91.7) * 9; c.off = [Math.sin(i * 12.9) * .035, Math.sin(i * 78.2) * .035]; });
  const LAST = spare.length * .055 + .85, data = new Float32Array(slot.length * 7), piles = new Float32Array(N * 2);
  const group = s => groups.findIndex(([a, b]) => s >= a && s < b); let where, cam, thick = .4, air;
  const smooth = t => t * t * (3 - 2 * t);

  function fit(edge) {
    const b = canvas.getBoundingClientRect(); if (!b.width) return false; const dpr = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(2.6e6 / (b.width * b.height)))); canvas.width = Math.round(b.width * dpr); canvas.height = Math.round(b.height * dpr);
    const step = b.width < 800 ? 2.16 : 2.5, gap = b.width < 800 ? 1.5 : 2.1; let at = 1; where = counts.map((_, s) => { if (s && group(s) !== group(s - 1)) at += gap; const v = at; at += step; return v; });
    const wide = where[N - 1] + 1, half = wide / 2 * b.width / (b.width - 2 * edge), tall = half * b.height / b.width; where = where.map(v => v - wide / 2);
    thick = Math.min(.72, tall * 2 * .74 / Math.max(...counts)); cam = [0, tall * .72, half, tall]; air = getComputedStyle(canvas).getPropertyValue('--air').trim().match(/\w\w/g).map(v => parseInt(v, 16) / 255);
    return groups.map(([a, c]) => [(where[a] - 1 + half) / (2 * half), (where[c - 1] + 1 + half) / (2 * half)]);        // where each group's label goes, as shares of the width
  }
  function draw(time) {                             // 0: shared equally. LAST: where it really goes.
    const high = new Float32Array(N); let k = 0;
    for (const c of slot) {
      const t = c.to === c ? 0 : Math.min(1, Math.max(0, (time - c.turn * .055) / .85)), e = smooth(t), from = where[c.s], to = where[c.to.s], y0 = (c.l + .5) * thick, y1 = (c.to.l + .5) * thick;
      if (t < .5) high[c.s] = Math.max(high[c.s], t > 0 ? 0 : (c.l + 1) * thick); if (t >= 1) high[c.to.s] = Math.max(high[c.to.s], (c.to.l + 1) * thick);
      const lift = Math.sin(Math.PI * e) * (2.2 + Math.abs(to - from) * .10);
      data.set([from + (to - from) * e + c.off[0], y0 + (y1 - y0) * e + lift, c.off[1], t > 0 && t < 1 ? 1e6 : (t < 1 ? from : to), c.spin, -Math.sign(to - from) * e * 6.28319, (group(c.s) === 0 ? 1 - e : 0) + (group(c.to.s) === 0 ? e : 0)], k); k += 7;
    }
    where.forEach((v, i) => { piles[i * 2] = v; piles[i * 2 + 1] = high[i]; });
    gl.viewport(0, 0, canvas.width, canvas.height); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, many); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    for (const p of [coin, floor_]) { gl.useProgram(p.p); gl.uniform4f(p.at.uCam, ...cam); gl.uniform2f(p.at.uTilt, Math.cos(.24), Math.sin(.24)); gl.uniform2fv(p.at.uStack, piles); }
    gl.uniform3f(floor_.at.uAir, ...air); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.useProgram(coin.p); gl.uniform1f(coin.at.uThick, thick); gl.drawElementsInstanced(gl.TRIANGLES, F.length, gl.UNSIGNED_SHORT, 0, slot.length);
  }
  return { fit, draw, LAST };
}
