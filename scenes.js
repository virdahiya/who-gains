/* Four small rooms, each showing the thing the words are about.
   towers(): what people live on, as lit windows. scales(): where the extra pay came from. homes(): who ends up spending more. rack(): 99 predictions.
   All use the studio in objects.js: prepared in the background, drawn only while something moves. */
const ROOM = `
  uniform vec2 uSize; uniform float uDot, uUnit; uniform vec3 uAir; uniform vec2 uFoot; uniform int uRays, uFar, uSoft; in vec2 vAt; out vec4 o;
  float night, edge; vec3 here; int which;
  mat2 spin(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
  float box(vec3 p, vec3 h, float r) { vec3 q = abs(p) - h + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
  float can(vec3 p, float r, float h, float b) { vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h) + b; return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - b; }
  float rod(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, l = b - a; return length(q - l * clamp(dot(q, l) / dot(l, l), 0.0, 1.0)) - r; }
  vec2 nearer(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
  vec3 studio(vec3 r) { vec3 c = mix(vec3(.12), vec3(.62, .63, .65), smoothstep(-.2, .8, r.y)); c += vec3(1.5) * smoothstep(.34, .10, abs(r.x + .52)) * smoothstep(-.5, .0, r.y); c += vec3(.8) * smoothstep(.12, .04, abs(r.x - .72)) * smoothstep(-.5, .0, r.y); return c; }`;
const SEE = ray => `
  const vec3 SUN = normalize(vec3(-.58, .82, .62)), RAY = vec3(${ray.join(', ')});
  vec3 see(vec2 P) {
    vec3 d = normalize(RAY), q = vec3(P, 0.0) - RAY * 7.0; float t = 0.0, id = -1.0;
    for (int i = 0; i < uFar; i++) { vec3 p = q + d * t; if (p.y < -.02 || t > 24.0) break; vec2 m = map(p); if (m.x < .0016) { id = m.y; break; } t += m.x * .92; }
    float down = -q.y / d.y; bool ground = id < 0.0; vec3 p = q + d * (ground ? down : t), n = vec3(0.0, 1.0, 0.0);
    if (!ground) { map(p); vec3 keep = here; int one = which; n = vec3(0.0); for (int i = 0; i < 4 + min(uFar, 0); i++) { vec3 e = .5773 * (2.0 * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.0); n += e * map(p + e * .002).x; } n = normalize(n); here = keep; which = one; }
    vec3 at = here; int one = which; float s = 1.0, far = .03; for (int i = 0; i < uSoft; i++) { float h = map(p + n * .012 + SUN * far).x; s = min(s, h * 9.0 / far); far += clamp(h, .03, .35); if (s < .01 || far > 7.0) break; } s = clamp(s, 0.0, 1.0); s = s * s * (3.0 - 2.0 * s);
    float ao = 0.0, w = 1.0; for (int i = 1; i < 5 + min(uFar, 0); i++) { float h = .07 * float(i); ao += (h - map(p + n * h).x) * w; w *= .72; } ao = clamp(1.0 - 1.7 * ao, .25, 1.0);
    if (ground) { float back = max(0.0, -p.z); vec3 c = uAir + (night * vec3(.085, .086, .092) + (1.0 - night) * .045 * uAir) * exp(-pow((back - .4) / 2.6, 2.0)); float fade = 1.0 - smoothstep(1.5, 7.0, back); c *= (1.0 - ((1.0 - s) * mix(.32, .60, night) + (1.0 - ao) * .55) * fade * vec3(1.0, .985, .96)); return mix(uAir, c, edge); }
    here = at; which = one; vec3 base, glow; float gloss; skin(id, p, n, base, gloss, glow);
    vec3 r = reflect(d, n); float sun = max(dot(n, SUN), 0.0) * s, rim = pow(1.0 - max(dot(n, -d), 0.0), 3.0);
    return base * (.30 + .20 * n.y + .86 * sun) * mix(.45, 1.0, ao) * mix(1.0, .95, night) + studio(r) * gloss * mix(.35, 1.0, ao) * mix(vec3(1.0), base * 1.3, .5) + pow(max(dot(r, SUN), 0.0), 30.0) * gloss * s * .8 + rim * mix(.04, .12, night) + glow; }
  float grit(vec2 p) { return fract(52.98 * fract(dot(p, vec2(.0671, .00584)))); }
  void main() {
    night = step(uAir.r, .4); vec2 v = vAt * uSize, w = vec2(min(uSize.x * .24, 190.0), min(uSize.y * .26, 110.0)); v = smoothstep(vec2(0.0), w, v) * smoothstep(vec2(0.0), w, uSize - v); edge = v.x * v.y; vec2 P = vec2(vAt.x * uSize.x - uFoot.x, vAt.y * uSize.y - uFoot.y) / uUnit; float s = uDot / uUnit; vec3 c = vec3(0.0);
    for (int k = 0; k < uRays; k++) { float f = float(k); c += see(P + s * (uRays == 2 ? vec2(f * .5 - .25) : vec2(fract(f * .5 + .125 + floor(f * .5) * .25), (f + .5) / 4.0) - .5)); } c /= float(uRays);
    vec2 px = vAt * uSize; c = mix(uAir, c, smoothstep(0.0, 26.0, px.y) * smoothstep(0.0, 30.0, uSize.y - px.y) * smoothstep(0.0, 40.0, px.x) * smoothstep(0.0, 40.0, uSize.x - px.x)); o = vec4(c + (grit(gl_FragCoord.xy) - .5) / 255.0, 1.0); }`;

/* one room: what is in it (map), what it is made of (skin), and where the eye stands */
function room(canvas, code, ray, place) {
  const pane = studioPane(canvas, ROOM + code + SEE(ray)), hold = {}, { gl } = pane;
  const me = {
    fit() { if (!pane.ready) return; const b = pane.size(), at = place(b.width, b.height), big = (devicePixelRatio || 1) > 1.3; gl.uniform1f(pane.at('uUnit'), at.unit); gl.uniform2f(pane.at('uFoot'), at.x, at.y); gl.uniform1i(pane.at('uRays'), big ? 2 : 4); gl.uniform1i(pane.at('uFar'), 84); gl.uniform1i(pane.at('uSoft'), 26); me.draw(); },
    draw(now) { Object.assign(hold, now); if (!pane.ready) return; for (const n in hold) { const v = hold[n]; if (Array.isArray(v)) gl.uniform1fv(pane.at(n), v); else gl.uniform1f(pane.at(n), v); } pane.draw(); } };
  return me;
}

/* every window is the same amount of money; the red ones are paid for by what people own */
const TOWERS = { cols: [4, 10, 16], rows: [8, 10, 18], extra: [0, 1, 4], own: [1, 5, 35], cell: [.30, .235], gap: 1.05 };
function towers(canvas) {
  const { cols, rows, extra, own, cell, gap } = TOWERS, wide = cols.map(c => c * cell[0] + .14), whole = wide[0] + wide[1] + wide[2] + 2 * gap, mid = [wide[0] / 2, wide[0] + gap + wide[1] / 2, whole - wide[2] / 2];
  const r = room(canvas, `
    const float X[3] = float[3](${mid.map(v => v.toFixed(3))}), C[3] = float[3](${cols.map(v => v + '.0')}), R[3] = float[3](${rows.map(v => v + '.0')}), E[3] = float[3](${extra.map(v => v + '.0')}), O[3] = float[3](${own.map(v => v + '.0')}); const vec2 CELL = vec2(${cell}); uniform float uPay;
    float dice(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec2 map(vec3 p) { vec2 d = vec2(1e3, 0.0); for (int i = 0; i < 3 + min(uFar, 0); i++) { vec3 h = vec3(C[i] * CELL.x * .5 + .07, R[i] * CELL.y * .5 + .06, .42), q = p - vec3(X[i], h.y, -.42); float b = box(q, h, .012); if (b < d.x) { d = vec2(b, 1.0); here = p - vec3(X[i] - C[i] * CELL.x * .5, .06, 0.0); which = i; }
        if (E[i] > .5) { vec3 k = vec3(E[i] * CELL.x * .5 + .05, CELL.y * .5 + .03, .30); float e = box(p - vec3(X[i], h.y * 2.0 + k.y - .02, -.42), k, .012); if (e < d.x) { d = vec2(e, 2.0); here = p - vec3(X[i] - E[i] * CELL.x * .5, h.y * 2.0 + .01, 0.0); which = i; } } } return d; }
    void skin(float id, vec3 p, vec3 n, out vec3 base, out float gloss, out vec3 glow) {
      base = mix(vec3(.17, .175, .19), vec3(.135, .138, .150), night); gloss = .05; glow = vec3(0.0); if (n.z < .7) { base *= n.y > .5 ? 1.7 : .8; return; }
      vec2 c = floor(here.xy / CELL), f = fract(here.xy / CELL); float cols = id > 1.5 ? E[which] : C[which], rows = id > 1.5 ? 1.0 : R[which]; if (c.x < 0.0 || c.y < 0.0 || c.x >= cols || c.y >= rows) return;
      float k = id > 1.5 ? c.x : E[which] + (rows - 1.0 - c.y) * cols + c.x, mine = step(k, O[which] - .5), a = dice(vec2(k + 3.0, float(which) * 17.0 + 5.0)), on = max(mine, smoothstep(a - .02, a + .02, uPay * 1.06 - .02));
      vec2 e = abs(f - .5) - vec2(.33, .30); float pane = smoothstep(.03, -.03, max(e.x, e.y)), lamp = .82 + .18 * dice(vec2(k, 9.0)); vec3 light = mix(vec3(.97, .975, 1.0) * lamp, vec3(.190, .302, 1.0), mine), dark = mix(vec3(.27, .275, .295), vec3(.060, .062, .070), night);
      base *= 1.0 - pane; gloss *= 1.0 - pane * .6; glow = pane * mix(dark, light * (.90 + .14 * (1.0 - f.y)), on) + on * (1.0 - pane) * light * .10 * night; }`,
    [.34, -.30, -1], (w, h) => ({ unit: (w - 2 * r.edge) / (whole + .28), x: r.edge + (w - 2 * r.edge) / (whole + .28) * .28, y: 34 }));
  r.edge = 0; r.size = (w, edge) => { r.edge = edge; const unit = (w - 2 * edge) / (whole + .28); canvas.style.height = Math.round((rows[2] + 1) * cell[1] * unit + unit * .5 + 60) + 'px'; r.fit(); return mid.map((m, i) => [(m - wide[i] / 2 + .28) * unit, wide[i] * unit]); };
  return r;
}

/* a balance: one weight against three */
function scales(canvas) {
  const r = room(canvas, `
    uniform float uTilt, uDrop[4], uLean;                    // the lean of the beam; how high each weight still is; which side is being considered
    vec2 map(vec3 p) {
      vec2 d = vec2(min(can(p - vec3(0, .07, 0), .92, .07, .03), can(p - vec3(0, .19, 0), .55, .06, .03)), 1.0); d.x = min(d.x, rod(p, vec3(0, .2, 0), vec3(0, 3.02, 0), .062 + .03 * smoothstep(1.2, .2, p.y))); d.x = min(d.x, length(p - vec3(0, 3.16, 0)) - .13);
      float s = sin(uTilt), c = cos(uTilt); vec3 q = p - vec3(0, 2.96, 0); vec3 b = vec3(c * q.x - s * q.y, s * q.x + c * q.y, q.z); d.x = min(d.x, box(b, vec3(2.12, .055 - .018 * abs(b.x) / 2.12, .045), .02)); d.x = min(d.x, can(q.xzy, .15, .09, .02));
      for (int i = 0; i < 2 + min(uFar, 0); i++) { float side = i == 0 ? -1.0 : 1.0; vec3 e = vec3(side * 2.08 * c, 2.96 - side * 2.08 * s, 0.0), f = e - vec3(0, 1.62, 0), u = p - f; if (length(u - vec3(0, .8, 0)) - 1.9 > d.x) continue;
        for (int k = 0; k < 3 + min(uFar, 0); k++) { float a = float(k) * 2.094 + .5; d.x = min(d.x, rod(p, e, f + vec3(cos(a) * .80, .02, sin(a) * .80), .011)); }
        d.x = min(d.x, can(u, .88, .032, .02)); d.x = min(d.x, length(p - e) - .06);
        for (int k = 0; k < (i == 0 ? 1 : 3) + min(uFar, 0); k++) { int j = i == 0 ? 0 : k + 1; if (uDrop[j] > 7.0) continue; vec3 v = u - vec3(0, .035 + .165 + float(k) * .335 + uDrop[j], 0); float m = max(can(v, .50, .16, .035), -box(v - vec3(.5, 0, 0), vec3(.5, .4, .035), .0)); d = nearer(d, vec2(m, i == 0 ? 2.0 : 3.0)); } }
      return d; }
    void skin(float id, vec3 p, vec3 n, out vec3 base, out float gloss, out vec3 glow) { glow = vec3(0.0); if (id < 1.5) { base = mix(vec3(.20, .205, .22), vec3(.46, .465, .48), night); gloss = .34; } else if (id < 2.5) { base = mix(vec3(.84, .845, .86), vec3(.88, .885, .90), night); gloss = .16; } else { base = vec3(.140, .227, .806); gloss = .22; } }`,
    [0, -.30, -1], (w, h) => { const unit = Math.min(w / 6.7, (h - 60) / 3.75); return { unit, x: w / 2, y: 40 + unit * .25 }; });
  return r;
}

/* three homes; each rises by what it now spends */
function homes(canvas) {
  const r = room(canvas, `
    uniform float uLift[3], uGift; const float X[3] = float[3](-2.35, .05, 2.65), S[3] = float[3](.92, 1.22, .92);
    vec2 map(vec3 p) { vec2 d = vec2(1e3, 0.0); const vec2 N = vec2(.573, .819);
      for (int i = 0; i < 3 + min(uFar, 0); i++) { float s = S[i], H = uLift[i]; vec3 q = p - vec3(X[i], 0, -.4); q.xz = spin(-.52) * q.xz; if (H > .004) d = nearer(d, vec2(box(q - vec3(0, H * .5, 0), vec3(.80 * s, H * .5, .64 * s), min(.02, H * .4)), 3.0)); q.y -= H; q /= s; float was = d.x;
        d = nearer(d, vec2(box(q - vec3(0, .42, 0), vec3(.60, .42, .46), .012) * s, 1.0)); vec3 e = q - vec3(0, .84, 0); float pitch = dot(vec2(abs(e.z), e.y), N) - .40 * N.y; d = nearer(d, vec2(max(max(pitch + .03, -e.y), abs(e.x) - .60) * s, 1.0)); d = nearer(d, vec2((max(max(abs(pitch - .02) - .032, abs(e.x) - .72), -e.y - .10) - .006) * s, 2.0));
        if (i == 1) d = nearer(d, vec2(box(e - vec3(.34, .34, -.14), vec3(.075, .20, .075), .01) * s, 1.0)); if (d.x < was) { here = q; which = i; } }
      if (uGift < 7.0) { vec3 g = p - vec3(X[0] + .62, .17 + uGift, .88); g.xz = spin(.35) * g.xz; float b = box(g, vec3(.24, .17, .17), .02); if (b < d.x) { d = vec2(b, 4.0); here = g; } } return d; }
    void skin(float id, vec3 p, vec3 n, out vec3 base, out float gloss, out vec3 glow) { glow = vec3(0.0); gloss = .03; base = vec3(.90, .905, .915);
      if (id < 1.5) { vec3 m = n; m.xz = spin(-.52) * m.xz; if (m.z > .7 && here.y < .84) { float door = max(abs(here.x) - .11, here.y - .52), left = max(abs(abs(here.x) - .36) - .095, abs(here.y - .50) - .11), hole = min(door, left); float in_ = smoothstep(.008, -.008, hole); base = mix(base, vec3(.10, .102, .11), in_); glow = smoothstep(.008, -.008, left) * mix(vec3(0.0), vec3(.80, .805, .83), night); } else if (m.x < -.7 && here.y < .84) { float side = max(abs(here.z) - .11, abs(here.y - .50) - .11), in_ = smoothstep(.008, -.008, side); base = mix(base, vec3(.10, .102, .11), in_); glow = in_ * mix(vec3(0.0), vec3(.62, .625, .65), night); } }
      else if (id < 2.5) { base = mix(vec3(.16, .165, .18), vec3(.34, .345, .365), night); gloss = .06; } else if (id < 3.5) { base = mix(vec3(.60, .605, .62), vec3(.52, .525, .545), night) * (1.0 - .16 * smoothstep(.46, .5, abs(fract(p.y / .19) - .5))); } else { float band = min(abs(here.x), abs(here.z)); base = mix(vec3(.95), vec3(.145, .238, .851), smoothstep(.028, .034, band)); gloss = .14; } }`,
    [0, -.40, -1], (w, h) => { const unit = Math.min(w / 7.1, (h - 40) / 4.1); return { unit, x: w / 2 - unit * .12, y: 40 + unit * .42 }; });
  return r;
}

/* two sets of right answers, out of 100: ours, and the same answer every time */
const BINS = [63, 65];
function rack(canvas) {
  const pane = studioPane(canvas, `
    uniform vec2 uSize; uniform float uDot, uTime, uBall, uPer, uGap; uniform int uRows; uniform vec3 uAir; in vec2 vAt; out vec4 o; const float N[2] = float[2](${BINS.map(v => v + '.0')});
    float dice(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float high(float k, int b) { float rest = floor(k / uPer) + .5, t = uTime - k * .030 - dice(vec2(k, float(b))) * .10 - float(b) * .22; if (t < 0.0) return 99.0; float top = uSize.y / uBall + 1.0, y = top - 34.0 * t * t; if (y > rest) return y; float u = t - sqrt((top - rest) / 34.0); return rest + max(0.0, sin(u * 13.0)) * .32 * exp(-u * 9.0); }
    void main() { float night = step(uAir.r, .4); vec2 p = vec2(vAt.x * uSize.x, vAt.y * uSize.y - 30.0) / uBall; float s = uDot / uBall, span = uPer + uGap; int b = int(clamp(floor(p.x / span), 0.0, 1.0)); float x = p.x - float(b) * span;
      vec3 c = uAir; float col = floor(x);
      if (x > -.4 && x < uPer + .6) for (int g = 0; g < 2; g++) for (int r = 0; r < uRows; r++) for (int side = -1; side < 2; side++) { float cc = col + float(side); if (cc < 0.0 || cc >= uPer) continue; float k = float(r) * uPer + cc; if (k >= N[b]) continue; float y = high(k, b); if (y > 90.0) continue; vec2 q = vec2(x - cc - .5, p.y - y);
          if (g == 0) { float d = length(q - vec2(.16, -.14)); c *= 1.0 - mix(.20, .34, night) * smoothstep(.62, .22, d); continue; }
          if (side != 0) continue; float d = length(q) / .47; if (d > 1.0 + 3.0 * s) continue; vec3 n = vec3(q / .47, sqrt(max(0.0, 1.0 - d * d))); float sun = max(dot(n, normalize(vec3(-.45, .62, .64))), 0.0), sky = .5 + .5 * n.y, rim = pow(1.0 - n.z, 3.0); vec3 m; float a = smoothstep(1.0 + 2.2 * s, 1.0 - 2.2 * s, d), hot = pow(max(dot(reflect(vec3(0, 0, -1), n), normalize(vec3(-.45, .62, .64))), 0.0), 38.0), win = smoothstep(.16, .05, abs(n.x + .42 - n.y * .1)) * smoothstep(.0, .4, n.y) * smoothstep(.9, .6, n.y);
          vec3 pale = mix(vec3(.90, .905, .92), vec3(.93, .935, .95), night);
          m = b == 0 ? mix(vec3(.12, .123, .135), pale, night) : mix(vec3(.56, .57, .59), vec3(.27, .275, .29), night); vec3 l = m * (.16 + .30 * sky + .80 * sun) + vec3(1.0) * (hot * .75 + win * .10) + rim * .10 * mix(vec3(.6), vec3(1.0), night);
          c = mix(c, l, a); }
      float line = smoothstep(1.4 * s, 0.0, abs(p.y + .02)) * step(0.0, x) * step(x, uPer); c = mix(c, mix(vec3(.05), vec3(.93), night), line * .8); o = vec4(c + (dice(gl_FragCoord.xy) - .5) / 255.0, 1.0); }`), { gl } = pane;
  let time = 0, last = null; const me = { END: 3.6,
    fit(w) { const per = w < 700 ? 8 : 15, gap = w < 700 ? 1.2 : 2.6, ball = w / (2 * per + gap), rows = Math.ceil(65 / per); canvas.style.height = Math.round(rows * ball + ball * 1.1 + 30) + 'px'; last = [per, gap, ball, rows]; if (pane.ready) { pane.size(); gl.uniform1f(pane.at('uPer'), per); gl.uniform1f(pane.at('uGap'), gap); gl.uniform1f(pane.at('uBall'), ball); gl.uniform1i(pane.at('uRows'), rows); me.draw(time); } return [ball * per, ball * gap]; },
    draw(t) { time = t; if (!pane.ready) return; gl.uniform1f(pane.at('uTime'), t); pane.draw(); } };
  return me;
}
