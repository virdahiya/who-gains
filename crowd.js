/* Who gains?
   A country's people walk past, lined up from poorest to richest. Each of the 100 figures is 1% of them,
   and the higher the ground they stand on, the more they live on. Then the average person becomes about 30% better off, and the visitor
   guesses who it went to: the ground rises, and the new ground is red. Everyone is drawn small, because the figures look best that way. Every country is real: see tools/countries.py for the rule and the source.
   Figures: people.bin, made by tools/people.py from MakeHuman's free bodies and clothes; they walk with walk.js. Needs WebGL2; without it the page still asks and answers in words. */

const LENS = `
uniform vec4 uCam;                       // centre x, bottom y, half width, half height, in people
uniform highp sampler2D uHill;           // how high the ground stands across the picture: now, and before the growth
const float D = 26.0, EYE = 3.6;
vec2 hill(float x) { float t = clamp((x / uCam.z * .5 + .5) * 255.0, 0.0, 254.999); int i = int(t); return mix(texelFetch(uHill, ivec2(i, 0), 0).rg, texelFetch(uHill, ivec2(i + 1, 0), 0).rg, t - float(i)); }
vec4 look(vec3 p, float up) {            // a long lens held level; the climb is added after, so every part of it is seen from the same height
  float k = D / (D - p.z);
  return vec4((p.x * k - uCam.x) / uCam.z, ((p.y - EYE) * k + EYE + up - uCam.y) / uCam.w - 1.0, -p.z / 40.0, 1.0);
}`;
const WALK = `
layout(location=0) in vec4 aPos;         // standing position, and how light the cloth, skin or hair is
layout(location=1) in vec4 aNor;
layout(location=2) in uvec4 aBone;       // up to four bones move each point
layout(location=3) in vec4 aPull;        // and how strongly
layout(location=4) in vec4 aWho;         // x, z, height, stride
layout(location=5) in vec2 aHow;         // red, shade
uniform highp sampler2D uWalk; uniform float uKind; uniform float uWay;      // every bone at every moment of a stride: walk.js. uKind: the first row for these people. uWay: their group
layout(location=6) in vec2 aLand;        // how high the ground is under this person, and how steep (for the top 20%, which of the climbing strides)
vec3 walk(out vec3 nor) {
  float t = fract(aWho.w / 6.2831853); bool up = uWay > 1.5; if (uWay < .5) t = fract(t + .72 * sin(12.5663706 * (t - .25)) / 12.5663706);      // under a load every step is a heave, then a rest
  float bin = up ? min(floor(aLand.y), ${STEEP.length - 2}.0) : 0.0, mixed = up ? aLand.y - bin : 0.0; int row = int(uKind) + (up ? int(bin) * ${HALF} + int(t * ${HALF}.0) : int(t * ${FRAMES}.0));
  vec4 a = vec4(0.0), b = a, c = a;
  for (int i = 0; i < 4; i++) { float w = aPull[i]; if (w == 0.0) continue; int k = int(aBone[i]) * 3; float m = k > 62 ? step(.5, mixed) : mixed;      // poles are in the hand or on the pack, never between
    if (m < 1.0) { float v = w * (1.0 - m); a += v * texelFetch(uWalk, ivec2(k, row), 0); b += v * texelFetch(uWalk, ivec2(k + 1, row), 0); c += v * texelFetch(uWalk, ivec2(k + 2, row), 0); }
    if (m > 0.0) { float v = w * m; int next = row + ${HALF}; a += v * texelFetch(uWalk, ivec2(k, next), 0); b += v * texelFetch(uWalk, ivec2(k + 1, next), 0); c += v * texelFetch(uWalk, ivec2(k + 2, next), 0); } }
  vec4 p = vec4(aPos.xyz * (32767.0 / 24000.0), 1.0); nor = vec3(dot(a.xyz, aNor.xyz), dot(b.xyz, aNor.xyz), dot(c.xyz, aNor.xyz));
  return vec3(dot(a, p), dot(b, p), dot(c, p)) * aWho.z + vec3(aWho.x, 0.0, aWho.y);
}
float stand(inout vec3 p) {              // feet follow the slope, and the body leans a little into it
  float here = aLand.x; if (uWay > 1.5) return here;      // the climbers' strides already fit the slope
  float slope = clamp(aLand.y, -1.1, 1.1), y = max(p.y, 0.0) / aWho.z;
  p.y += slope * (p.x - aWho.x) * (1.0 - smoothstep(.05, .55, y)); p.x += slope * .05 * y * aWho.z; return here;
}`;
const PERSON_V = `#version 300 es
precision highp float;` + LENS + WALK + `
out vec3 vNor, vHow; out float vFar, vUp;
void main() { vec3 p = walk(vNor); float up = stand(p); vHow = vec3(aHow, aPos.w); vFar = -aWho.y; vUp = aPos.y * (32767.0 / 24000.0); gl_Position = look(p, up); }`;
const PERSON_F = `#version 300 es
precision highp float;
uniform vec3 uAir; in vec3 vNor, vHow; in float vFar, vUp; out vec4 o;
void main() {
  vec3 n = normalize(vNor);
  float edge = pow(clamp(1.0 - abs(n.z), 0.0, 1.0), 2.6) * smoothstep(-.1, .9, n.x * .5 + n.y * .8);   // light from behind and above
  float sky = .5 + .5 * n.y, face = smoothstep(-.9, 1.0, dot(n, normalize(vec3(.55, .45, .70))));
  float low = mix(.70, 1.0, smoothstep(0.0, .35, vUp));                                                // darker near the ground
  float tone = vHow.z * mix(.70, 1.15, vHow.y);                                                          // skin, hair and cloth each keep their own depth
  float night = step(uAir.r, .4); vec3 ink = mix(mix(vec3(.014, .015, .017), vec3(.330, .338, .352), pow(tone, 1.45)), mix(vec3(.165, .168, .178), vec3(.700, .708, .725), pow(tone, 1.05)), night);      // at night they are pale stone against the dark
  float lit = .20 + .34 * sky + 1.55 * face * face, back = pow(clamp(1.0 - abs(n.z), 0.0, 1.0), 3.2) * smoothstep(.1, .8, -n.x) * .5;                                  // one key light from the front, a thin one from behind
  vec3 c = ink * lit * low + vec3(.46, .48, .51) * (edge * .55 + back * .45);
  vec3 r = mix(vec3(.051, .088, .336), vec3(.181, .283, .963), min(1.0, tone * 1.35)) * (.12 + .20 * sky + 1.05 * face * face) * low + vec3(.470, .535, 1.0) * edge * .40;
  c = mix(c, r, vHow.x);
  float mist = 1.0 - exp(-max(vFar, 0.0) * .165);
  mist = min(mist + .22 * (1.0 - smoothstep(0.0, .55, vUp)) * smoothstep(1.0, 5.0, vFar), .86);         // thicker near the ground, far away
  mist *= mix(1.0, .74, night);
  o = vec4(mix(c, mix(uAir * 1.03, uAir * vec3(.828, .854, 1.0), vHow.x * .35), mist), 1.0);
}`;
/* Shadows. Each caster is drawn flat on the ground in three layers by how high up the body it is: feet, middle, head.
   Each layer is then blurred by its own amount, because a real shadow is sharp at the feet and soft far from them. */
const SHADE_V = `#version 300 es
precision highp float;` + LENS + WALK + `
out float vY, vK;
void main() {
  vec3 n, p = walk(n); float y = max(p.y, 0.0);
  vY = y; vK = exp(-max(-aWho.y, 0.0) * .10) / (1.0 + y * .42);
  vec3 q = vec3(p.x - y * .34, 0.0, p.z + y * .9); gl_Position = look(q, hill(q.x * D / (D - q.z)).x);
}`;
const SHADE_F = `#version 300 es
precision highp float;
in float vY, vK; out vec4 o;
void main() { float a = 1.0 - smoothstep(.06, .42, vY), c = smoothstep(.55, 1.9, vY); o = vec4(vec3(a, (1.0 - a) * (1.0 - c), c) * vK, 1.0); }`;
const FLAT_V = `#version 300 es
out vec2 vAt; void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0; vAt = p * .5 + .5; gl_Position = vec4(p, .9999, 1.0); }`;
const BLUR_F = `#version 300 es
precision highp float;
uniform sampler2D uTex; uniform vec2 uDir; uniform vec3 uSize; in vec2 vAt; out vec4 o;
void main() {
  vec3 s = vec3(0.0); float w = 0.0;
  for (int i = -7; i <= 7; i++) {
    float t = float(i) / 7.0 * 2.3, g = exp(-.5 * t * t); w += g;
    s += g * vec3(texture(uTex, vAt + uDir * uSize.r * t).r, texture(uTex, vAt + uDir * uSize.g * t).g, texture(uTex, vAt + uDir * uSize.b * t).b);
  }
  o = vec4(s / w, 1.0);
}`;
const GROUND_F = `#version 300 es
precision highp float;
uniform sampler2D uTex; uniform vec3 uAir; in vec2 vAt; out vec4 o;` + LENS + `
float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() {
  float night = step(uAir.r, .4), x = (vAt.x * 2.0 - 1.0) * uCam.z + uCam.x, y = uCam.y + vAt.y * 2.0 * uCam.w, dot_ = uCam.w / float(textureSize(uTex, 0).y) * .8;
  vec2 g = hill(x); float slope = (hill(x + .4).x - hill(x - .4).x) / .8, over = y - g.x, tight = sqrt(1.0 + slope * slope);
  const float NEAR = -.13, FAR = .50, ROPE = EYE * (1.0 - D / (D + 1.05));                                       // the strip people walk on, from its front edge to its back edge
  vec3 sky = uAir * mix(1.0, 1.045, exp(-pow((over - .4) / 1.6, 2.0))) + night * vec3(.040, .041, .045) * exp(-pow((over - .2) / 1.3, 2.0));
  vec3 top = mix(mix(uAir * .97, uAir * 1.12, clamp(.62 - slope * .45, 0.0, 1.0)), mix(vec3(.255, .258, .272), vec3(.185, .187, .199), clamp(slope * .8, 0.0, 1.0)), night);
  vec3 s = texture(uTex, vAt).rgb; float k = 1.0 - (1.0 - .62 * s.r) * (1.0 - .50 * s.g) * (1.0 - .40 * s.b);
  top *= 1.0 - min(k * mix(1.0, 1.35, night), .92) * vec3(1.0, .985, .96);
  vec3 c = mix(top, sky, smoothstep(.10, 1.0, (over - NEAR) / (FAR - NEAR)));
  float line = (over - ROPE) / tight - .034, taut = smoothstep(.95, 1.45, slope) * step(slope, 90.0);                                    // a fixed rope, where it is too steep to walk
  c = mix(c, mix(uAir * .30, vec3(.80, .805, .82), night), smoothstep(.0055 + dot_, .0055 - dot_ * .4, abs(line)) * taut * .72);
  // the cut side of the ground: what it gained is a red layer under their feet, on top of where it stood before
  float edge = g.x + NEAR, old = min(g.y + NEAR, edge), fall = max(old - y, 0.0) / tight;
  vec3 side = mix(mix(uAir * .70, vec3(.232, .235, .248), night), uAir, 1.0 - exp(-fall * mix(.52, .72, night)));
  side = mix(uAir, side, smoothstep(-.75, 1.1, y));                         // gone by the time it reaches the answers, so they stay easy to read
  float up = clamp((y - old) / max(edge - old, .001), 0.0, 1.0);
  vec3 red = mix(vec3(.131, .202, .672), vec3(.211, .300, .896), up);
  float w = dot_ * tight;
  side = mix(side, red, smoothstep(-w, w, y - old) * smoothstep(0.0, 3.0 * w, edge - old));
  side = mix(side, mix(uAir * 1.17, vec3(.56, .565, .585), night), smoothstep(2.6 * w, w, abs(y - edge)) * .6);         // light catches the front edge
  c = mix(c, side, smoothstep(w, -w, y - edge));
  o = vec4(c + (noise(gl_FragCoord.xy) - .5) / 255.0, 1.0);                 // half a shade of dither, so nothing bands
}`;

// the ten people in people.bin, in order, and how each of them walks
const GAITS = [{}, { stride: 1.02, elbow: 14 }, { stride: .96, elbow: 24, lean: 3 }, { elbow: 20 }, { stride: .72, lean: 6, arms: .6, nod: -6 }, { stride: 1.02 }, { stride: .74, arms: .8 }, { stride: .66, arms: .8 }, { stride: .56, lean: 4, arms: .35, elbow: 48, nod: -5 }, { stride: .98 }], KINDS = GAITS.length;

/* Who is in the picture: which bodies, how they move and what they carry, for the poorest 40%, the middle 40% and the top 20%. */
const CAST = [[0, 2, 4, 5, 7, 8, 3, 9], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [3, 5, 9, 0, 2]].flatMap((list, group) => list.map(body => ({ group, body }))), PACE = [1.5, 3.3, 6.6];
async function dress(kinds) {                                                  // a few milliseconds at a time, so the page never freezes
  let rest = performance.now();
  for (const c of CAST) {
    const k = kinds[c.body], v = chance(c.body * 7 + 3), how = [{ stride: .50 + .12 * v, lean: 25 + 9 * v, nod: -20, crouch: 16, armL: 26, elbowL: 34, armR: 24, elbowR: 158 }, GAITS[c.body]][c.group];
    c.cycles = c.group === 2 ? STEEP.map((_, i) => climbCycle(k.joints, i, .94 + .12 * v)) : [settle(walkCycle(k.joints, how), k.points)]; c.shape = [k => GEAR.loaded(k, .86 + .3 * v), k => k, GEAR.equipped][c.group](k);
    if (performance.now() - rest > 10) { await new Promise(r => setTimeout(r)); rest = performance.now(); }
  }
  return CAST;
}

function stage(canvas, cast) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'default' });
  if (!gl) return null;
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); p.log = (p.log || '') + (gl.getShaderInfoLog(x) || ''); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(p.log);
    const at = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const { name } = gl.getActiveUniform(p, i); at[name] = gl.getUniformLocation(p, name); }
    return { p, at };
  };
  const person = program(PERSON_V, PERSON_F), shade = program(SHADE_V, SHADE_F), blur = program(FLAT_V, BLUR_F), ground = program(FLAT_V, GROUND_F);
  const crowd = gl.createBuffer(), empty = gl.createVertexArray();
  const body = k => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, k.points, gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 4, gl.SHORT, true, 24, 0); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 24, 8); gl.vertexAttribIPointer(2, 4, gl.UNSIGNED_BYTE, 24, 12); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 24, 16);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, k.faces, gl.STATIC_DRAW);
    for (const i of [0, 1, 2, 3, 4, 5, 6]) gl.enableVertexAttribArray(i);
    gl.vertexAttribDivisor(4, 1); gl.vertexAttribDivisor(5, 1); gl.vertexAttribDivisor(6, 1);
    return { vao, n: k.n };
  }, bodies = cast.map(c => body(c.shape)), steps = gl.createTexture(), land = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, steps); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  { let rows = 0; for (const c of cast) { c.row = rows; rows += c.cycles.length * (c.group === 2 ? HALF : FRAMES); } const all = new Float32Array(rows * BONE * 12); for (const c of cast) { let at = c.row * BONE * 12; for (const one of c.cycles) { all.set(one, at); at += one.length; } c.cycles = null; } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, BONE * 3, rows, 0, gl.RGBA, gl.FLOAT, all); }
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, land); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.activeTexture(gl.TEXTURE0);
  const sheet = () => { const tex = gl.createTexture(), fbo = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return { tex, fbo }; };
  const A = sheet(), B = sheet(), raw = gl.createRenderbuffer(), rawF = gl.createFramebuffer(); let tw = 0, th = 0;

  const draw = ({ people, data, cam, air, hill }) => {
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, land); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 256, 1, 0, gl.RGBA, gl.FLOAT, hill); gl.activeTexture(gl.TEXTURE0);
    const W = canvas.width, H = canvas.height, w = Math.ceil(W / 2), h = Math.ceil(H / 2);
    if (w !== tw || h !== th) {
      tw = w; th = h;
      for (const s of [A, B]) { gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, s.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.tex, 0); }
      gl.bindRenderbuffer(gl.RENDERBUFFER, raw); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.RGBA8, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, rawF); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, raw);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, crowd); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    const everyone = prog => {
      gl.useProgram(prog.p); gl.uniform4f(prog.at.uCam, ...cam); gl.uniform1i(prog.at.uHill, 2); gl.bindTexture(gl.TEXTURE_2D, steps); let from = 0;
      bodies.forEach((b, k) => {
        const count = people.counts[k]; if (!count) return;
        gl.uniform1f(prog.at.uKind, cast[k].row); gl.uniform1f(prog.at.uWay, cast[k].group); gl.bindVertexArray(b.vao); gl.bindBuffer(gl.ARRAY_BUFFER, crowd);
        gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 32, from * 32); gl.vertexAttribPointer(5, 2, gl.FLOAT, false, 32, from * 32 + 16); gl.vertexAttribPointer(6, 2, gl.FLOAT, false, 32, from * 32 + 24);
        gl.drawElementsInstanced(gl.TRIANGLES, b.n, gl.UNSIGNED_SHORT, 0, count); from += count;
      });
    };
    gl.bindFramebuffer(gl.FRAMEBUFFER, rawF); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); everyone(shade); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rawF); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, A.fbo); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);

    gl.useProgram(blur.p); gl.bindVertexArray(empty);
    const px = h / (2 * cam[3]);                                             // one average person's height, in shadow pixels
    for (const pass of [.82, .57]) for (const [from, to, x, y] of [[A, B, 1 / w, 0], [B, A, 0, .62 / h]]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.fbo); gl.bindTexture(gl.TEXTURE_2D, from.tex);
      gl.uniform2f(blur.at.uDir, x * pass, y * pass); gl.uniform3f(blur.at.uSize, Math.max(.8, px * .016), px * .058, px * .17); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(person.p); gl.uniform3f(person.at.uAir, ...air); everyone(person);
    gl.useProgram(ground.p); gl.bindVertexArray(empty); gl.bindTexture(gl.TEXTURE_2D, A.tex);
    gl.uniform4f(ground.at.uCam, ...cam); gl.uniform1i(ground.at.uHill, 2); gl.uniform3f(ground.at.uAir, ...air);
    gl.depthFunc(gl.LEQUAL); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS);
  };
  return draw;
}

const chance = n => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const SHARE = [0, .37, .73, 1];                                              // where the three groups stand across the screen
const groupOf = rank => rank < 40 ? 0 : rank < 80 ? 1 : 2;

// Lines up the figures. On a narrow screen each one stands for a few neighbouring hundredths, averaged.
const ROWS = [0, 2, 4, 1, 3], pick = (group, i) => { const from = CAST.findIndex(c => c.group === group), n = CAST.filter(c => c.group === group).length; return from + (i * 3 + Math.floor(chance(i + 1) * 2)) % n; };
function lineUp(width, count) {
  const all = Array.from({ length: count }, (_, i) => {
    const a = i / count * 100, b = (i + 1) / count * 100, rank = (a + b) / 2, back = count - 1 - i;
    return { a, b, rank, group: groupOf(rank), row: rank > 93 ? 1 : ROWS[back % 5], kind: pick(groupOf(rank), i),
      tone: chance(i + 50), beat: chance(i + 90) * 6.283, size: .95 + .1 * chance(i + 140), h: 1, hv: 0, red: 0, jog: rank > 93 ? .1 : chance(i + 20) * .35, haste: .88 + .24 * chance(i + 70) };
  });
  const from = across(80) * width, last = across(all.at(-1).rank) * width, room = Math.min(last, width - (width < 9 ? .72 : .5));      // nobody's arm leaves the picture: the top 20% close up a little instead
  for (const p of all) { const x = across(p.rank) * width; p.x = (p.group === 2 ? from + (x - from) * (room - from) / (last - from) : x) - width / 2; }
  all.sort((p, q) => p.kind - q.kind);
  all.counts = Array.from({ length: CAST.length }, (_, k) => all.filter(p => p.kind === k).length);
  all.data = new Float32Array(count * 8); all.width = width;
  all.write = hill => { const land = x => { const t = Math.max(0, Math.min(254.999, (x / width + .5) * 255)), i = Math.floor(t); return hill[i * 4] + (hill[i * 4 + 4] - hill[i * 4]) * (t - i); };
    all.forEach((p, i) => { const z = -p.row * .95 - p.jog; all.data.set([p.x * (26 - z) / 26, z, p.size, p.beat, p.red, p.tone, land(p.x), p.group === 2 ? steepness((land(p.x + .22) - land(p.x - .10)) / .32) : (land(p.x + .25) - land(p.x - .25)) * 2], i * 8); }); return all.data; };
  return all;
}
// Where each hundredth of the people stands across the picture. The richest stand further apart, because the ground climbs fastest there.
const EDGE = .965, across = rank => { const g = groupOf(rank), a = [0, 40, 80, 100], t = (rank - a[g]) / (a[g + 1] - a[g]); return (SHARE[g] + (g === 2 ? .667 * t + .333 * t ** 5 : t) * (SHARE[g + 1] - SHARE[g])) * EDGE; };
const PLACE = Array.from({ length: 100 }, (_, i) => across(i + .5));
const over = (v, p) => { let s = 0; for (let k = Math.floor(p.a); k < Math.ceil(p.b - 1e-9); k++) s += v[k] * (Math.min(p.b, k + 1) - Math.max(p.a, k)); return s / (p.b - p.a); };
// How much each hundredth gained, smoothed over its neighbours and set against the group that gained most.
function redness(c) {
  const best = Math.max(...c.gain, 1) / 100;
  return c.a.map((_, i) => { let x = 0, y = 0; for (let k = Math.max(0, i - 5); k <= Math.min(99, i + 5); k++) { x += c.a[k]; y += c.b[k]; } return Math.min(1, Math.max(0, (y / x - 1) / best)) ** 1.7; });
}

async function getFigures(file) {
  const r = await fetch(file); if (!r.ok) throw r; const buf = await r.arrayBuffer(), kinds = new Uint32Array(buf, 0, 1)[0], head = new Uint32Array(buf, 4, kinds * 2), out = [];
  let at = 4 + kinds * 8; const JN = JOINT.length, joints = out.map.call(Array(kinds).fill(0), (_, k) => new Float32Array(buf, at + k * JN * 12, JN * 3)); at += kinds * JN * 12;
  for (let k = 0; k < kinds; k++) { const v = head[k * 2], n = head[k * 2 + 1], points = new Uint8Array(buf, at, v * 24); at += v * 24; out.push({ n, points, joints: joints[k], faces: new Uint16Array(buf, at, n) }); at += n * 2 + (4 - n * 2 % 4) % 4; }
  return out;
}

/* The picture. It knows nothing about the question: it shows a country before or after, and tints a group when asked. */
async function crowd(canvas) {
  let air = getComputedStyle(canvas).getPropertyValue('--air').trim().match(/\w\w/g).map(v => parseInt(v, 16) / 255);
  const draw = stage(canvas, await dress(await getFigures('people.bin'))); if (!draw) throw new Error('no WebGL2');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let people, cam, country = null, red = [], after = false, since = 0, hint = -1, last = 0, raf = 0, seen = true, clock = 0;
  const N = 100, hill = new Float32Array(256 * 4), rise = Array.from({ length: N }, () => ({ h: 0, hv: 0, red: 0 })), words = ['.open h1', '#ask', '#note'].map(q => document.querySelector(q));
  const RED = .15;                                                             // how thick the red is for 100% growth, against the height of the richest
  const even = list => list.map((_, i) => { let x = 0, w = 0; for (let k = -4; k <= 4; k++) { const g = Math.exp(-k * k / 5); x += list[Math.min(99, Math.max(0, i + k))] * g; w += g; } return x / w; });
  const line = [new Float32Array(268), new Float32Array(268)], INTO = new Float32Array(540), SOFT = Array.from({ length: 13 }, (_, j) => Math.exp(-((j - 6) ** 2) / 14)); { const sum = SOFT.reduce((x, y) => x + y); SOFT.forEach((v, j) => SOFT[j] = v / sum); }
  let was = [], grown = [], paid = [], cash = false, lift = 1, goal = 1, flat = 1, base = 0, unit = 1, wide = 1;
  const target = i => (cash ? paid : after ? grown : was)[i];
  const at = (a, x) => {                                                       // the height at any point across the picture, a being one value for each hundredth of the people
    if (x <= PLACE[0]) return a(0); if (x >= PLACE[99]) return a(99) + (a(99) - a(97)) / (PLACE[99] - PLACE[97]) * (x - PLACE[99]) * .8;
    let lo = 0, hi = 99; while (hi - lo > 1) { const m = lo + hi >> 1; if (PLACE[m] <= x) lo = m; else hi = m; } return a(lo) + (a(hi) - a(lo)) * (x - PLACE[lo]) / (PLACE[hi] - PLACE[lo]); };
  // The climb is as steep as the words allow: nobody's head may reach a line of text.
  function room() {
    const b = canvas.getBoundingClientRect(); if (!country || !b.width) return; const high = i => Math.max(was[i], grown[i], cash ? paid[i] : 0); let most = Math.min(b.height * (b.width < 800 ? .43 : 1), b.height - base - 70 - unit * 1.35) / high(99);
    for (const e of words) { const all = document.createRange(); all.selectNodeContents(e);
      for (const line of all.getClientRects()) { const h = at(high, (line.right - b.left + unit * .45) / b.width); most = Math.min(most, (b.height - base - (line.bottom - b.top) - 6 - unit * 1.62) / Math.max(.05, h)); } }
    goal = Math.max(most, b.height * .16) / unit;
  }
  const wash = p => after ? over(red, p) : hint === 3 || hint === p.group ? .5 : 0;
  function fit() {
    const b = canvas.getBoundingClientRect(); if (!b.width) return;
    const dpr = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(3.4e6 / (b.width * b.height))));   // never more than 3.4 million dots
    canvas.width = Math.round(b.width * dpr); canvas.height = Math.round(b.height * dpr);
    const slim = b.width < 800; wide = b.width; unit = slim ? Math.min(b.height * .067, b.width * .15) : Math.min(b.height * .092, b.width * .062, 112); const w = b.width / unit, h = b.height / unit;
    base = Math.max(b.height * .215, b.bottom - document.querySelector('.choose').getBoundingClientRect().top + unit * .42); cam = [0, -base / unit, w / 2, h / 2]; room(); lift = goal;
    const n = slim ? 50 : 100;
    if (!people || people.length !== n || Math.abs(people.width - w) > .01) { people = lineUp(w, n); if (country) snap(); }
    paint();
  }
  const paint = () => { if (!country) return;
    for (let i = 0; i < 268; i++) { const x = (i - 6) / 255; line[0][i] = at(k => rise[k].h, x) * lift; line[1][i] = at(k => rise[k].h - rise[k].red, x) * lift; }
    if (flat > .001) {                                                         // while the red means growth, it is as thick on a cliff as on the flat: measured straight into the ground, not straight down
      const step = people.width / 255; let far = -1e9, n = 0; for (let i = 0; i < 268; i++) { const m = (line[0][Math.min(267, i + 1)] - line[0][Math.max(0, i - 1)]) / 2 / step, l = Math.hypot(1, m), t = line[0][i] - line[1][i], x = i * step + t * m / l; if (x > far) { INTO[n * 2] = far = x; INTO[n * 2 + 1] = line[0][i] - t / l; n++; } }
      for (let i = 0, k = 0; i < 268; i++) { const x = i * step; while (k < n - 2 && INTO[k * 2 + 2] < x) k++; const u = Math.max(0, (x - INTO[k * 2]) / (INTO[k * 2 + 2] - INTO[k * 2])), v = Math.min(line[0][i], INTO[k * 2 + 1] + (INTO[k * 2 + 3] - INTO[k * 2 + 1]) * u); line[1][i] += (v - line[1][i]) * flat; } }
    for (let i = 0; i < 256; i++) for (const k of [0, 1]) { let v = 0; for (let j = -6; j <= 6; j++) v += line[k][i + 6 + j] * SOFT[j + 6]; hill[i * 4 + k] = v; }                     // rounded, so the ground has no corners
    draw({ people, data: people.write(hill), cam, air, hill }); };
  const snap = () => { flat = cash ? 0 : 1; rise.forEach((p, i) => { p.h = target(i); p.hv = 0; p.red = after ? p.h - was[i] : 0; }); people.forEach(p => { p.red = wash(p); }); };
  function tick(now) {
    raf = 0; const dt = Math.min((now - last) / 1000, .033); last = now; clock += dt;
    lift += (goal - lift) * Math.min(1, dt * 4); flat += ((cash ? 0 : 1) - flat) * Math.min(1, dt * 4);
    const wait = r => after ? r / 100 * .9 : (100 - r) / 100 * .25;                    // the gain passes along the line from poorest to richest
    rise.forEach((p, i) => { if (clock - since > wait(i)) { p.hv += ((target(i) - p.h) * 26 - p.hv * 8.2) * dt; p.h += p.hv * dt; } p.red = after ? p.h - was[i] : p.red * Math.exp(-dt * 7); });
    for (const p of people) { if (clock - since > wait(p.rank)) p.red += (wash(p) - p.red) * Math.min(1, dt * (after ? 5 : 7)); p.beat += dt * PACE[p.group] * p.haste; }
    paint(); run();
  }
  function run() { if (!raf && country && seen && !still.matches && !document.hidden) raf = requestAnimationFrame(step); }
  // About 60 pictures a second at most. Fast screens ask for 200, which looks no better and keeps the graphics card busy.
  function step(t) { if (last && t - last < 15.2) { raf = requestAnimationFrame(step); return; } if (!last || t - last > 200) last = t - 16; tick(t); }
  const change = () => { since = clock; room(); if (still.matches) { lift = goal; snap(); paint(); } else run(); };
  let sizing = 0; new ResizeObserver(() => { if (!sizing) sizing = requestAnimationFrame(() => { sizing = 0; fit(); }); }).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(canvas);
  document.addEventListener('visibilitychange', run); still.addEventListener('change', run);
  new ResizeObserver(() => { room(); if (still.matches) { lift = goal; paint(); } }).observe(words[1].parentNode);
  fit(); addEventListener('theme', () => { air = getComputedStyle(canvas).getPropertyValue('--air').trim().match(/\w\w/g).map(v => parseInt(v, 16) / 255); paint(); });
  return {
    before(c) { const first = !country; country = c; red = redness(c); cash = false;
      // The ground is as high as the money: twice as high is twice as much. Each country is drawn to fit its own richest hundredth.
      const a = even(c.a), b = even(c.b), top = a[99]; was = a.map(v => v / top); paid = b.map(v => v / top);
      grown = was.map((v, i) => v + (b[i] / a[i] - 1) * RED); for (let i = 98; i >= 0; i--) grown[i] = Math.min(grown[i], grown[i + 1]);      // the red: first how fast each part grew, later the extra money, to the same scale as the ground
      after = false; hint = -1; if (first) { snap(); paint(); canvas.classList.add('ready'); } change(); },
    after() { after = true; hint = -1; change(); },
    money() { cash = true; const more = even(country.b.map((v, i) => Math.max(0, v - country.a[i]))), full = more[96]; red = more.map(v => Math.min(1, v / full) ** .75); change(); },                                       // the same growth again, with the red layer as thick as the extra money
    hint(g) { if (!after && g !== hint) { hint = g; if (still.matches) { snap(); paint(); } } },
    covers(x, y) { const b = canvas.getBoundingClientRect(); return y > b.bottom - base - (at(i => rise[i].h, (x - b.left) / b.width) * lift + 1.7) * unit; },      // is this point on the people or the ground under them
    groupAt(clientX) { const b = canvas.getBoundingClientRect(), t = (clientX - b.left) / b.width / .965; return t < SHARE[1] ? 0 : t < SHARE[2] ? 1 : 2; },
  };
}
