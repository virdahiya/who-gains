/* The two lower objects, in the same grey studio as the crowd and the coins.
   slabs(): each group's pay as stacked stone, with red flooding down as far as today's AI reaches.
   glasses(): what a choice adds or takes away, as liquid in three glasses.
   Both read their positions from the words on the page, so words and objects always line up, and both draw only when something changes. */
const getAir = el => getComputedStyle(el).getPropertyValue('--air').trim().match(/\w\w/g).map(v => parseInt(v, 16) / 255);
/* Preparing a drawing can take a slow computer seconds, so it happens in the background, and only once the crowd is on screen.
   Until then fit() and draw() do nothing; when it is ready, everything on the page is measured and drawn afresh. */
const crowdIsIn = new Promise(go => { addEventListener('crowd', go, { once: true }); setTimeout(go, 5000); });
function studioPane(canvas, fragment) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false }); if (!gl) throw new Error('no WebGL2'); canvas.style.visibility = 'hidden';
  const pane = { gl, ready: false, at: null, size() { const b = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(2.4e6 / Math.max(1, b.width * b.height)))); canvas.width = Math.round(b.width * d); canvas.height = Math.round(b.height * d); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(pane.at('uSize'), b.width, b.height); gl.uniform1f(pane.at('uDot'), 1 / d); gl.uniform3f(pane.at('uAir'), ...getAir(canvas)); return b; }, draw() { gl.drawArrays(gl.TRIANGLES, 0, 3); canvas.style.visibility = ''; } };
  crowdIsIn.then(() => {
    const p = gl.createProgram(), parts = [[gl.VERTEX_SHADER, 'out vec2 vAt; void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0; vAt = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }'], [gl.FRAGMENT_SHADER, fragment]].map(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, '#version 300 es\nprecision highp float; precision highp int;\n' + s); gl.compileShader(x); gl.attachShader(p, x); return x; });
    gl.linkProgram(p); const quiet = gl.getExtension('KHR_parallel_shader_compile');
    (function check() {
      if (quiet && !gl.getProgramParameter(p, quiet.COMPLETION_STATUS_KHR)) return setTimeout(check, 40);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return console.warn(parts.map(x => gl.getShaderInfoLog(x)).join(' ') + gl.getProgramInfoLog(p));
      gl.useProgram(p); gl.bindVertexArray(gl.createVertexArray()); const names = {}; pane.at = n => names[n] ??= gl.getUniformLocation(p, n); pane.ready = true; dispatchEvent(new Event('theme'));
    })(); });
  return pane;
}
const GRAIN = `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float cloud(vec2 p) { float s = 0.0, a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }`;

function slabs(canvas) {
  const pane = studioPane(canvas, `
    const int B = 24, T = 3; uniform vec2 uSize; uniform float uDot; uniform vec3 uAir; in vec2 vAt; out vec4 o;
    uniform vec4 uBlock[B]; uniform float uMaybe[B]; uniform int uCount; uniform vec4 uTower[T];     // left, right, bottom, top of each block and tower, in page dots, y upwards from the floor
    uniform float uRed[T], uDeep, uFloor, uEye, uMove; uniform int uT, uSteps;            // loop lengths given from outside: far quicker to prepare
    ${GRAIN}
    const vec3 SUN = normalize(vec3(-.58, .78, .80));
    float edge(vec2 p, vec4 r, float c) { vec2 h = vec2(r.y - r.x, r.w - r.z) * .5, q = abs(p - vec2(r.x + h.x, r.z + h.y)) - h + c; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - c; }
    float shade(vec3 p, int own) {                   // sunlight past the towers, softer with distance
      float s = 1.0, top = 0.0; for (int i = 0; i < uT; i++) top = max(top, uTower[i].w);
      for (int k = 0; k < uSteps; k++) { float t = (float(k) + .5) / 40.0; t = t * top * 1.3 + 1.0; vec3 q = p + SUN * t; for (int i = 0; i < uT; i++) { if (i == own || q.y > uTower[i].w) continue; vec2 c = vec2((uTower[i].x + uTower[i].y) * .5, -uDeep * .5), h = vec2((uTower[i].y - uTower[i].x) * .5, uDeep * .5), d = abs(q.xz - c) - h; float g = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); s = min(s, smoothstep(-1.0, 1.0, g / (t * .13 + 9.0))); } }
      return s; }
    vec3 stone(vec2 p, vec3 n, float red, float lit, float high) {
      float g = cloud(p * .018) * .6 + cloud(p * .11) * .4, speck = hash(floor(p * 1.1)); float sun = max(dot(n, SUN), 0.0);
      float vein = smoothstep(.055, .0, abs(cloud(p * vec2(.006, .011) + g * .5) - .5));                     // pale stone with a faint vein
      vec3 grey = vec3(.945, .95, .96) * (.955 + .075 * g) * (1.0 - .035 * vein) * (1.0 - .02 * step(.95, speck));
      vec3 c = grey * (.44 + .14 * n.y + .64 * sun * lit);
      vec3 r = reflect(-normalize(vec3(0.0, .22, 1.0)), n); float box = smoothstep(.55, .0, abs(r.x + .28 + r.y * .25)) * smoothstep(-.5, .5, r.y);                      // red is lacquered: it takes the light of the window
      vec3 k = vec3(.141, .225, .784) * (.40 + .14 * n.y + .82 * sun * lit) * (.985 + .03 * g) + vec3(.742, .781, 1.0) * (.055 * box + .34 * pow(max(dot(r, SUN), 0.0), 18.0)) * mix(.35, 1.0, lit);
      return mix(c, k, red); }
    void main() {
      vec2 P = vec2(vAt.x * uSize.x, vAt.y * uSize.y - uFloor); float cx = uSize.x * .5, D = uSize.x * 1.25; vec3 c = uAir; vec2 dir = (P - vec2(cx, uEye)) / D;      // how far a line of sight moves for every dot of depth
      float done = 0.0;
      // the floor, in front of the towers and behind them
      { float s = -P.y / dir.y; if (dir.y < 0.0 && s > -900.0) { vec3 q = vec3(P.x + dir.x * s, 0.0, -s); float l = shade(q, -1), a = 0.0; for (int i = 0; i < uT; i++) { vec2 m = vec2((uTower[i].x + uTower[i].y) * .5, -uDeep * .5), h = vec2((uTower[i].y - uTower[i].x) * .5, uDeep * .5), d = abs(q.xz - m) - h; float g = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); a += .30 * exp(-max(g, 0.0) / 34.0); }
          float far = 1.0 - smoothstep(uDeep * .6, uDeep * 3.2, s); c = uAir * (1.0 + .05 * far * smoothstep(-160.0, 0.0, -abs(q.z * .4))) + step(uAir.r, .4) * vec3(.075, .076, .082) * far * smoothstep(-420.0, 60.0, q.z); c *= 1.0 - ((1.0 - l) * .33 + min(a, .42)) * mix(far, 1.0, step(s, 0.0)) * vec3(1.0, .985, .96); } }
      for (int i = 0; i < uT; i++) { vec4 w = uTower[i]; float mid = (w.x + w.y) * .5;
        // the top, seen because the eye is higher
        if (P.y > w.w - 1.0 && dir.y < 0.0) { float s = (w.w - P.y) / dir.y; vec2 q = vec2(P.x + dir.x * s, s); float e = edge(q, vec4(w.x, w.y, 0.0, uDeep), 4.0), in_ = smoothstep(.8, -.8, e / 1.2); if (s >= -2.0 && s < uDeep + 2.0 && in_ > 0.0) { float red = 0.0; vec3 t = stone(q * vec2(1.0, 2.2), vec3(0, 1, 0), red, 1.0, 1.0); t *= .90 + .16 * smoothstep(w.y, w.x, q.x + q.y * .6);  t += vec3(.07) * (1.0 - red) * smoothstep(8.0, 0.0, -e); c = mix(c, t, in_); } }
        // the side that faces the middle of the room
        float x = P.x < cx ? w.y : w.x; if ((P.x < cx) == (P.x > w.y) && abs(dir.x) > 1e-4) { float s = (x - P.x) / dir.x; vec2 q = vec2(s, P.y + dir.y * s); if (s > 0.0 && s < uDeep && q.y > w.z && q.y < w.w) { float right = P.x < cx ? 1.0 : -1.0, gap = 1.0, red = 0.0; for (int k = 0; k < uCount; k++) { vec4 b = uBlock[k]; if (abs(b.x - w.x) > 2.0) continue; if (q.y >= b.z && q.y <= b.w) gap = smoothstep(0.0, 4.0, min(q.y - b.z, b.w - q.y)); }
            red = smoothstep(-3.0, 3.0, uRed[i] - (w.w - q.y)); float l = right > 0.0 ? 0.0 : shade(vec3(x - 2.0, q.y, -s), i); vec3 t = stone(q, vec3(right, 0, 0), red, l, 0.0) * mix(.45, 1.0, gap) * (.80 + .20 * smoothstep(0.0, 120.0, q.y)); c = mix(c, t, smoothstep(0.0, 1.5, s) * smoothstep(uDeep, uDeep - 1.5, s)); } }
      }
      for (int i = 0; i < uT; i++) { vec4 w = uTower[i]; float e = edge(P, vec4(w.x + 1.0, w.y - 1.0, w.z, w.w - 2.0), 3.0); c = mix(c, mix(vec3(.34, .345, .36), vec3(.035, .060, .224), smoothstep(-3.0, 3.0, uRed[i] - (w.w - P.y))), smoothstep(.7, -.7, e)); }      // the dark between two stones
      for (int k = 0; k < uCount; k++) { vec4 b = uBlock[k]; float e = edge(P, b, 3.5); if (e > 1.0) continue; int i = 0; for (int j = 0; j < uT; j++) if (abs(uTower[j].x - b.x) < 2.0) i = j;
        vec2 g = vec2(edge(P + vec2(.5, 0), b, 3.5) - edge(P - vec2(.5, 0), b, 3.5), edge(P + vec2(0, .5), b, 3.5) - edge(P - vec2(0, .5), b, 3.5)); float r = smoothstep(-5.0, 0.0, e); vec3 n = normalize(vec3(g * r * .38, 1.0));
        float down = uTower[i].w - P.y, wave = 3.0 * sin(P.x * .035 + uRed[i] * .05) * uMove, red = smoothstep(-2.0, 2.0, uRed[i] - down + wave), glow = exp(-abs(uRed[i] - down + wave) / 16.0) * step(0.0, down);
        float l = 1.0; vec3 t = stone(P + vec2(float(k) * 311.0, float(k) * 97.0), n, red, l, 0.0); t *= .90 + .10 * smoothstep(0.0, 160.0, P.y); { float sweep = (P.x - b.x) / (b.y - b.x) + (P.y - uTower[i].w) / uTower[i].w * .35; t += red * vec3(.074, .087, .179) * smoothstep(.34, .02, abs(sweep - .16)) + (1.0 - red) * .02 * smoothstep(.5, .0, abs(sweep - .2)); t *= 1.0 - .07 * smoothstep(.55, 1.15, sweep); } if (uMaybe[k] > .5) { float w = (P.x + P.y) / 11.0, line = smoothstep(.30, .36, abs(fract(w) - .5)); t = mix(t, vec3(.236, .306, .784) * (t / .82), line * .42); } /* faint red stripes: reached, perhaps */ c = mix(c, t, smoothstep(.7, -.7, e)); }
      c = mix(uAir, c, smoothstep(0.0, 40.0, vAt.y * uSize.y)); o = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255.0, 1.0); }`);
  const { gl } = pane, at = n => pane.at(n);
  const me = { fit(towers, maybe) { if (!pane.ready) return; gl.uniform1i(at('uT'), 3); gl.uniform1i(at('uSteps'), 40); gl.uniform1fv(at('uMaybe'), maybe);                              // towers: for each group, its blocks as page rectangles, top one first
      const b = pane.size(), base = Math.max(...towers.flat().map(r => r.bottom)), flat = r => [r.left - b.left, r.right - b.left, base - r.bottom, base - r.top], blocks = towers.flat().map(flat), tops = towers.map(t => [t[0].left - b.left, t[0].right - b.left, 0, base - t[0].top]);
      gl.uniform4fv(at('uBlock'), blocks.flat()); gl.uniform1i(at('uCount'), blocks.length); gl.uniform4fv(at('uTower'), tops.flat()); gl.uniform1f(at('uDeep'), (tops[0][1] - tops[0][0]) * .46); gl.uniform1f(at('uFloor'), b.bottom - base); gl.uniform1f(at('uEye'), tops[0][3] * 1.95); },
    draw(red, move) { if (!pane.ready) return; gl.uniform1f(at('uMove'), move); gl.uniform1fv(at('uRed'), red); pane.draw(); } }; return me;
}

function glasses(canvas) {
  const pane = studioPane(canvas, `
    uniform vec2 uSize; uniform float uDot, uTime, uFloor; uniform vec3 uAir; uniform vec4 uGlass[3]; uniform vec4 uFill[3];     // left, right, bottom, top; then height of growth, height of all of it, the mark, how much it is moving
    in vec2 vAt; out vec4 o; ${GRAIN}
    float ring(vec2 p, float rx, float ry) { return (length(p / vec2(rx, ry)) - 1.0) * ry; }
    void main() {
      vec2 P = vec2(vAt.x * uSize.x, vAt.y * uSize.y - uFloor); float night = step(uAir.r, .4); vec3 c = uAir * (1.0 + .05 * smoothstep(150.0, 0.0, abs(P.y - 10.0))) + night * vec3(.070, .071, .077) * exp(-pow((P.y - 6.0) / 90.0, 2.0));
      for (int i = 0; i < 3; i++) { vec4 g = uGlass[i]; float R = (g.y - g.x) * .5, ry = R * .20, x0 = (g.x + g.y) * .5; vec2 p = P - vec2(x0, 0.0);
        // shadow and the light that the liquid throws through it
        { vec2 q = p - vec2(R * .10, 0.0); float along = q.x / R; float run = smoothstep(.3, 3.4, along), d = abs(q.y - along * R * .055) / (ry * (1.05 + run * .8)); float s = smoothstep(1.0 + .5 * run, .35, d) * smoothstep(3.3, .4, along) * smoothstep(-1.25, -.7, along); c *= 1.0 - .30 * s; float under = smoothstep(1.5, .6, length(p / vec2(R * 1.05, ry * 1.1))); c *= 1.0 - .24 * under;
          float light = smoothstep(.62, .0, d) * smoothstep(1.0, 1.35, along) * smoothstep(2.35, 1.5, along); float share = uFill[i].y > 0.0 ? clamp((uFill[i].y - uFill[i].x) / uFill[i].y, 0.0, 1.0) : 0.0; c += light * mix(1.0, .55, night) * mix(vec3(.10, .102, .108), vec3(.076, .128, .470), smoothstep(0.0, .35, share)) * .55; } }
      for (int i = 0; i < 3; i++) { vec4 g = uGlass[i]; float R = (g.y - g.x) * .5, ry = R * .20, x0 = (g.x + g.y) * .5, H = g.w, foot = R * .16; vec2 p = P - vec2(x0, 0.0); float u = p.x / R; if (abs(u) > 1.03 || p.y > H + ry * 1.2 || p.y < -ry * 1.2) continue;
        float bow = sqrt(max(0.0, 1.0 - u * u)), low = -bow * ry, high = H + bow * ry; if (abs(u) > 1.0) continue; float body = smoothstep(low - .6, low + .6, p.y) * smoothstep(high + .6, high - .6, p.y) * smoothstep(1.0, 1.0 - 1.6 / R, abs(u)); if (body <= 0.0) continue;
        vec3 back = c, t = back; float wall = smoothstep(.80, 1.0, abs(u)); t = mix(t, t * vec3(.90, .905, .915), .7); t *= 1.0 - .42 * pow(abs(u), 9.0);
        // liquid: graphite below for growth, red above for what the choice adds
        float in_ = R * .945, v = p.x / in_, bowl = sqrt(max(0.0, 1.0 - v * v)), rl = ry * .945, move = uFill[i].w, top = uFill[i].y, base = uFill[i].x; float wave = move * (sin(v * 3.1 + uTime * 7.0) * 5.0 + sin(v * 6.3 - uTime * 9.0) * 2.5), front = foot + top + wave - bowl * rl, rear = foot + top - wave * .7 + bowl * rl; float bottom = foot - bowl * rl;
        if (abs(v) < 1.0 && top > .5) { float inside = smoothstep(bottom - .7, bottom + .7, p.y) * smoothstep(front + .7, front - .7, p.y);
          float seam = foot + base - bowl * rl + move * sin(v * 4.0 + uTime * 5.0) * 3.0, red = base >= top - .5 ? 0.0 : smoothstep(seam - 2.2, seam + 2.2, p.y); float across = v * .5 + .5, lens = .30 + .95 * exp(-pow((v - .52) / .30, 2.0)) + .28 * exp(-pow((v + .30) / .5, 2.0)), up = clamp((p.y - bottom) / max(front - bottom, 1.0), 0.0, 1.0);
          vec3 smoke = mix(mix(vec3(.105, .110, .122), vec3(.36, .37, .395), lens * .62), mix(vec3(.47, .48, .50), vec3(.93, .935, .95), lens * .70), night), wine = mix(vec3(.045, .084, .336), vec3(.168, .272, .963), clamp(lens * .80, 0.0, 1.0)); vec3 l = mix(smoke, wine, red) * (.86 + .16 * up); l *= 1.0 - .55 * smoothstep(.80, 1.0, abs(v)); l += mix(vec3(.05), vec3(.045, .069, .224), red) * smoothstep(9.0, 0.0, abs(p.y - bottom - 5.0)) * (1.0 - abs(v));
          l += vec3(.10) * smoothstep(1.6, 0.0, abs(p.y - seam)) * step(base, top - .5);
          t = mix(t, l, inside * .97);
          float lid = ring(vec2(p.x, p.y - foot - top - wave * (.5 - .5 * (p.y > foot + top ? 1.0 : -1.0))), in_, rl), face = smoothstep(.8, -.8, lid); vec3 skin = mix(mix(vec3(.30, .305, .32), vec3(.76, .765, .78), night), vec3(.150, .233, .784), top - base > .5 ? 1.0 : 0.0) * (.85 + .45 * smoothstep(rl, -rl, p.y - foot - top) * .5 + .5 * smoothstep(.5, .0, abs(v + .35))); t = mix(t, skin, face * .96); t += vec3(.35) * smoothstep(1.3, .0, abs(lid)) * smoothstep(-.2, .8, -v) * .8; }
        // thick glass foot
        if (p.y < foot - bowl * rl) { float k = (p.y - low) / max(foot - bowl * rl - low, 1.0); vec3 f = back * (.70 + .5 * exp(-pow((u - .4) / .34, 2.0)) * k) ; f = mix(f, vec3(.40, .41, .43), .30 * (1.0 - k)); t = f * (1.0 - .35 * pow(abs(u), 6.0)); t += vec3(.35) * smoothstep(1.4, 0.0, abs(p.y - low - 2.0)); }
        // the mark: where growth alone would reach
        { float m = p.y - (foot + uFill[i].z - bow * ry); t = mix(t, vec3(night > .5 && t.r < .40 ? .92 : .06), smoothstep(1.1, .3, abs(m)) * .85); }
        // the glass itself: bright window, thin right edge, rim
        t += vec3(1.0) * (.30 * smoothstep(.055, .02, abs(u + .70)) + .10 * smoothstep(.03, .0, abs(u + .58)) + .16 * smoothstep(.02, .0, abs(u - .84))) * smoothstep(low + foot * .6, low + foot * 1.6, p.y) * smoothstep(high, H - bow * ry - 4.0, p.y + 3.0);
        t = mix(t, vec3(.33, .34, .36), .55 * smoothstep(1.0 - 3.2 / R, 1.0 - .6 / R, abs(u)));
        c = mix(back, t, body);
        float rim = ring(vec2(p.x, p.y - H), R - 1.5, ry - 1.0), thick = 2.1; vec3 lip = mix(vec3(.45, .46, .48), vec3(1.0), smoothstep(-.9, .6, -u + (p.y - H) / ry * .5)); c = mix(c, lip, smoothstep(thick, thick - 1.3, abs(rim)) * .9); }
      c = mix(uAir, c, smoothstep(0.0, 26.0, vAt.y * uSize.y) * smoothstep(0.0, 26.0, (1.0 - vAt.y) * uSize.y) * smoothstep(0.0, 40.0, vAt.x * uSize.x)); o = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255.0, 1.0); }`);
  const { gl } = pane, at = n => pane.at(n); let room = 1;
  const me = { fit(rects) { if (pane.ready) { const b = pane.size(), base = Math.max(...rects.map(r => r.bottom)); gl.uniform1f(at('uFloor'), b.bottom - base); gl.uniform4fv(at('uGlass'), rects.flatMap(r => [r.left - b.left, r.right - b.left, 0, r.height])); } room = rects[0]; const R = (room.right - room.left) / 2; return { foot: R * .16, bow: R * .19, full: room.height * .985 - R * .16 - R * .20 }; },
    draw(fill, time) { if (!pane.ready) return; gl.uniform4fv(at('uFill'), fill.flat()); gl.uniform1f(at('uTime'), time); pane.draw(); } }; return me;
}
