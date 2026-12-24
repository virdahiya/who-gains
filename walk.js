/* How a person walks. Joint angles through one full stride, in degrees, from the moment the heel lands (typical adult values),
   turned into one position per bone for each of 128 moments. The graphics card then bends every figure with these. */
const FRAMES = 128, BONE = 23, POLE = .58, JOINT = ['pelvis', 'waist', 'chest', 'neck', 'head', ...['L', 'R'].flatMap(s => ['clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'shin', 'foot', 'toe'].map(b => b + s)), 'fingersL', 'tipL', 'fingersR', 'tipR'];
const GAIT = {                                                              // share of the stride: degrees
  hip: [[0, 25], [.1, 20], [.2, 11], [.3, 2], [.4, -6], [.5, -11], [.6, -4], [.7, 11], [.8, 23], [.9, 28]],
  knee: [[0, 5], [.07, 13], [.15, 18], [.25, 12], [.35, 7], [.42, 7], [.5, 14], [.6, 38], [.72, 62], [.82, 46], [.91, 16], [.97, 4]],
  ankle: [[0, 0], [.07, -7], [.15, 0], [.3, 6], [.45, 11], [.52, 5], [.61, -17], [.66, -17], [.75, -4], [.85, 2]],
  toe: [[0, 14], [.08, 0], [.4, 0], [.5, 16], [.58, 32], [.64, 8], [.75, 4], [.9, 12]],
};
const CLIMB = {                                                             // stepping up a slope fast: knees high, back leg driving
  hip: [[0, 54], [.1, 46], [.25, 26], [.4, 2], [.5, -14], [.58, -12], [.7, 20], [.82, 54], [.92, 62]],
  knee: [[0, 64], [.1, 60], [.25, 40], [.4, 14], [.5, 8], [.58, 30], [.7, 88], [.82, 100], [.92, 80]],
  ankle: [[0, 8], [.1, 12], [.25, 14], [.4, 12], [.5, 2], [.6, -18], [.7, -10], [.85, 4]], toe: GAIT.toe,
};
const gripsOf = joints => ['L', 'R'].map(s => [0, 1, 2].map(i => { const at = b => joints[JOINT.indexOf(b) * 3 + i]; return at('hand' + s) * .45 + at('fingers' + s) * .55; }));      // where a hand closes round a pole
const curve = (pts, t) => {                                                 // smooth and seamless from one stride to the next
  t -= Math.floor(t); const n = pts.length, at = i => { const k = Math.floor(i / n), p = pts[i - k * n]; return [p[0] + k, p[1]]; }; let i = 0; while (at(i + 1)[0] <= t) i++;
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], h = c[0] - b[0], u = (t - b[0]) / h, m = (c[1] - a[1]) / (c[0] - a[0]) * h, q = (d[1] - b[1]) / (d[0] - b[0]) * h;
  return b[1] * (1 + 2 * u) * (1 - u) ** 2 + m * u * (1 - u) ** 2 + c[1] * u * u * (3 - 2 * u) + q * u * u * (u - 1);
};
const DEG = Math.PI / 180, mul = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return r; }, on = (m, v) => [0, 3, 6].map(i => m[i] * v[0] + m[i + 1] * v[1] + m[i + 2] * v[2]);
const sub = (a, b) => a.map((x, i) => x - b[i]), add = (a, b) => a.map((x, i) => x + b[i]), unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const aboutX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, aboutY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, aboutZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const bring = (a, b) => { a = unit(a); b = unit(b); const v = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], k = 1 / (1 + c), [x, y, z] = v; return [c + x * x * k, x * y * k - z, x * z * k + y, x * y * k + z, c + y * y * k, y * z * k - x, x * z * k - y, y * z * k + x, c + z * z * k]; };

/* joints: where each bone starts when the figure stands still. how: {stride, lean, arms, elbow}. Returns 3 rows per bone per moment. */
function walkCycle(joints, how) {
  const J = Object.fromEntries(JOINT.map((n, i) => [n, [...joints.subarray(i * 3, i * 3 + 3)]])), out = new Float32Array(FRAMES * BONE * 12), stride = how.stride ?? 1, lean = (how.lean ?? 2) * DEG, arms = how.arms ?? 1, G = how.gait ?? GAIT, crouch = how.crouch ?? 0, grips = gripsOf(joints), bones = [...JOINT.slice(0, 21), 'poleL', 'poleR'];
  grips.forEach((g, i) => { J['pole' + 'LR'[i]] = g; });
  for (let f = 0; f < FRAMES; f++) {
    const t = f / FRAMES, R = {}, P = {}, wave = (a, shift = 0) => a * Math.cos((t + shift) * 2 * Math.PI);
    const yaw = wave(-4.5 * stride) * DEG, tip = wave(3, -.12) * DEG;          // left heel lands at 0: that hip is forward
    R.pelvis = mul(aboutY(-yaw), mul(aboutX(tip * .8), aboutZ(-lean * .4))); P.pelvis = [0, J.pelvis[1], 0];
    R.waist = mul(aboutY(-yaw * .2), mul(aboutX(-tip * .1), aboutZ(-lean * .7))); R.chest = mul(aboutY(yaw * 1.15), mul(aboutX(-tip * .35), aboutZ(-lean))); R.neck = mul(aboutY(yaw * .3), aboutZ(-lean * 1.2)); R.head = mul(aboutY((how.look ?? 0) * DEG), aboutZ(((how.nod ?? -2) + 1.2 * Math.cos(t * 4 * Math.PI)) * DEG));
    const hang = (b, p) => { P[b] = add(P[p], on(R[p], sub(J[b], J[p]))); };
    hang('waist', 'pelvis'); hang('chest', 'waist'); hang('neck', 'chest'); hang('head', 'neck'); let floor = 9;
    for (const [s, side, shift] of [['L', -1, 0], ['R', 1, .5]]) {             // the left side is at -z
      const u = t + shift, hip = ((curve(G.hip, u) - 2) * stride + crouch * .55) * DEG, knee = (4 + crouch + (curve(G.knee, u) - 4) * (.35 + .65 * stride)) * DEG, ankle = (curve(G.ankle, u) * stride + crouch * .45) * DEG, toe = curve(G.toe, u) * stride * DEG;
      const thigh = 'thigh' + s, shin = 'shin' + s, foot = 'foot' + s, toes = 'toe' + s, leg = unit(sub(J[foot], J[thigh])), A = bring(leg, unit([leg[0], leg[1], side * -.012]));      // the feet land close to one line
      R[thigh] = mul(aboutZ(hip), A); R[shin] = mul(aboutZ(hip - knee), A); R[foot] = mul(aboutZ(hip - knee + ankle), aboutY(-side * 2 * DEG)); R[toes] = mul(aboutZ(hip - knee + ankle + toe), aboutY(-side * 2 * DEG));
      hang(thigh, 'pelvis'); hang(shin, thigh); hang(foot, shin); hang(toes, foot);
      const heel = add(P[foot], on(R[foot], [-.028, -J[foot][1], 0])), ball = add(P[toes], on(R[toes], [0, -J[toes][1], 0])), end = add(P[toes], on(R[toes], [J['tip' + s][0] - J[toes][0] + .008, -J[toes][1], 0])); floor = Math.min(floor, heel[1], ball[1], end[1]);
      const c = 'clavicle' + s, up = 'upperarm' + s, low = 'lowerarm' + s, hand = 'hand' + s, swing = (how['arm' + s] ?? (-9 - 17 * Math.cos(2 * Math.PI * (u - .03)) * arms * stride)) * DEG, bend = (how['elbow' + s] ?? (how.elbow ?? 13) + 9 * arms * (1 - Math.cos(2 * Math.PI * (u - .06)))) * DEG;
      R[c] = R.chest; hang(c, 'chest'); hang(up, c); const down = (a, out) => on(aboutY(yaw * .8), [Math.sin(a), -Math.cos(a), side * out]);
      const rest = sub(J[low], J[up]), fore = sub(J[hand], J[low]), U = bring(rest, down(swing, .13)), lowTo = down(swing + bend, .03); R[up] = U; R[low] = mul(bring(on(U, fore), lowTo), U); R[hand] = R[low];
      hang(low, up); hang(hand, low);
      const pole = 'pole' + s; R[pole] = R[hand]; P[pole] = add(P[hand], on(R[hand], sub(J[pole], J[hand])));
      if (how.poles) {                                                         // planted while the other foot drives, then lifted forward
        const h = P[pole], w = 2 * Math.PI * (u + .5), tip = [h[0] * .80 - .10 + .13 * Math.cos(w), .055 * Math.max(0, -Math.sin(w)) + (how.rise ?? 0) * (h[0] * .8 - .10), h[2] * 1.12], d = sub(tip, h), l = Math.hypot(...d); const m = bring([0, -1, 0], d); for (const k of [1, 4, 7]) m[k] *= l / POLE; R[pole] = m; }
    }
    bones.forEach((b, i) => { const m = R[b], q = sub(P[b], on(m, J[b])); q[1] -= floor; for (let r = 0; r < 3; r++) out.set([m[r * 3], m[r * 3 + 1], m[r * 3 + 2], q[r]], (f * BONE * 3 + i * 3 + r) * 4); });
  }
  return out;
}

/* sets every moment of the stride down on the real soles of the shoes, so nobody floats. rise: how steep the ground is that this stride was made for */
function settle(cycle, points, rise = 0) {
  const view = new DataView(points.buffer, points.byteOffset, points.byteLength), low = []; for (let o = 0; o < points.byteLength; o += 24) if (view.getInt16(o + 2, true) < 380) low.push(o);      // the soles
  for (let f = 0; f < FRAMES; f++) { let floor = 9;
    for (const o of low) { const x = view.getInt16(o, true) / 24000, y = view.getInt16(o + 2, true) / 24000, z = view.getInt16(o + 4, true) / 24000; let up = 0;
      for (let i = 0; i < 4; i++) { const w = points[o + 16 + i]; if (w) { const r = (f * BONE * 3 + points[o + 12 + i] * 3 + 1) * 4, q = r - 4; up += w / 255 * (cycle[r] * x + cycle[r + 1] * y + cycle[r + 2] * z + cycle[r + 3] - rise * (cycle[q] * x + cycle[q + 1] * y + cycle[q + 2] * z + cycle[q + 3])); } } if (up < floor) floor = up; }
    if (floor < 9) for (let b = 0; b < BONE; b++) cycle[(f * BONE * 3 + b * 3 + 1) * 4 + 3] -= floor; }
  return cycle;
}

/* Going up. On a gentle slope people lean in and plant two poles; where it is steep they put the poles away, face the rock and pull on a fixed rope.
   Each stride is worked out for one steepness, with every foot, hand and pole placed on that slope, and the graphics card blends the two nearest. */
const STEEP = [10, 30, 48, 63, 76], HALF = 64;                                 // degrees; and how many moments of a stride are kept
const steepness = slope => { const a = Math.atan(slope) * 180 / Math.PI; if (a <= STEEP[0]) return 0; let i = 0; while (i < STEEP.length - 2 && a > STEEP[i + 1]) i++; return Math.min(STEEP.length - 1.001, i + (a - STEEP[i]) / (STEEP[i + 1] - STEEP[i])); };
function reach(from, to, l1, l2, bend) {                                       // a hip, knee and ankle, or a shoulder, elbow and hand: where the middle joint goes
  let v = sub(to, from), d = Math.hypot(...v); const far = (l1 + l2) * .995; if (d > far) { v = v.map(x => x * far / d); d = far; to = add(from, v); }
  const u = v.map(x => x / d), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), k = bend.reduce((s, x, i) => s + x * u[i], 0), side = unit(bend.map((x, i) => x - u[i] * k));
  return [from.map((x, i) => x + u[i] * a + side[i] * h), to];
}
function climbCycle(joints, bin, lively = 1) {
  const J = Object.fromEntries(JOINT.map((n, i) => [n, [...joints.subarray(i * 3, i * 3 + 3)]])), bones = [...JOINT.slice(0, 21), 'poleL', 'poleR'], out = new Float32Array(HALF * BONE * 12), grips = gripsOf(joints); grips.forEach((g, i) => { J['pole' + 'LR'[i]] = g; });
  const deg = STEEP[bin], rad = deg * DEG, d = [Math.cos(rad), Math.sin(rad), 0], n = [-d[1], d[0], 0], at = (s, up, z = 0) => [d[0] * s + n[0] * up, d[1] * s + n[1] * up, z], len = (a, b) => Math.hypot(...sub(J[b], J[a]));
  const rope = bin > 1, wall = [0, .1, .6, 1, 1][bin], lean = [13, 24, 27, 21, 11][bin], pitch = Math.min(deg, [10, 26, 34, 34, 30][bin]) * DEG, A = [.185, .180, .165, .155, .145][bin] * lively, lift = [.060, .078, .078, .072, .065][bin];
  for (let f = 0; f < HALF; f++) {
    const t = f / HALF, R = {}, P = {}, yaw = 6 * Math.cos(2 * Math.PI * t) * DEG, bob = .010 * Math.cos(4 * Math.PI * (t - .12)), H = .475 + bob, hang = (b, p) => { P[b] = add(P[p], on(R[p], sub(J[b], J[p]))); };
    P.pelvis = at(H * d[1] * .94, Math.max(H * d[0], .175 + bob)); R.pelvis = mul(aboutY(-yaw), aboutZ(-lean * .55 * DEG)); R.waist = mul(aboutY(-yaw * .3), aboutZ(-lean * .8 * DEG)); R.chest = mul(aboutY(yaw), aboutZ(-lean * DEG)); R.neck = aboutZ(-lean * .5 * DEG); R.head = aboutZ([-3, 1, 8, 14, 16][bin] * DEG);
    hang('waist', 'pelvis'); hang('chest', 'waist'); hang('neck', 'chest'); hang('head', 'neck');
    const step = {}; for (const [s, shift] of [['L', 0], ['R', .5]]) { let u = t + shift; u -= Math.floor(u); const hold = .60, k = u < hold ? u / hold : (u - hold) / (1 - hold), e = k * k * (3 - 2 * k); step[s] = u < hold ? { s: A * (1 - 2 * k), up: 0 } : { s: A * (2 * e - 1), up: Math.sin(Math.PI * k) }; }
    for (const [s, side] of [['L', -1], ['R', 1]]) {
      const me = step[s], other = step[s === 'L' ? 'R' : 'L'], thigh = 'thigh' + s, shin = 'shin' + s, foot = 'foot' + s, toes = 'toe' + s, tilt = pitch - me.up * .22 * (1 - wall), turn = aboutZ(tilt);
      R[thigh] = R.pelvis; hang(thigh, 'pelvis'); const spot = at(me.s, me.up * lift, side * .040), ankle = add(spot, on(turn, [-.030 - .075 * wall, J[foot][1] - .004 * wall, 0]));
      const [knee, end] = reach(P[thigh], ankle, len(thigh, shin), len(shin, foot), [1, .45, side * (.10 + .22 * wall)]);
      R[thigh] = bring(sub(J[shin], J[thigh]), sub(knee, P[thigh])); P[shin] = knee; R[shin] = bring(sub(J[foot], J[shin]), sub(end, knee)); P[foot] = end; R[foot] = turn; R[toes] = turn; hang(toes, foot);
      const c = 'clavicle' + s, arm = 'upperarm' + s, low = 'lowerarm' + s, hand = 'hand' + s, pole = 'pole' + s; R[c] = R.chest; hang(c, 'chest'); hang(arm, c); const go = other.s / A, from = P[arm], l1 = len(arm, low), l2 = len(low, hand);
      let to, bend; if (rope) { const along = from[0] * d[0] + from[1] * d[1]; to = at(along + .105 + .105 * go, .030 + .035 * other.up, side * .030); bend = [-.7, -1, side * .9]; } else { to = [from[0] + .135 + .10 * go, from[1] - .165 + .025 * go + .05 * bin, from[2] + side * .015]; bend = [-1, -.7, side * .35]; }
      const [elbow, grip] = reach(from, to, l1, l2, bend); R[arm] = bring(sub(J[low], J[arm]), sub(elbow, from)); P[low] = elbow; R[low] = bring(on(R[arm], sub(J[hand], J[low])), sub(grip, elbow)); R[low] = mul(R[low], R[arm]); P[hand] = grip; R[hand] = R[low];
      if (rope) { R[pole] = R.chest.map(x => x * .72); P[pole] = add(P.chest, on(R.chest, [-.125, .215, side * .046])); }                      // strapped to the pack
      else { P[pole] = add(P[hand], on(R[hand], sub(J[pole], J[hand]))); const tip = at(other.s * 1.02 + .055, other.up * lift * .9, P[pole][2] + side * .02), v = sub(tip, P[pole]), m = bring([0, -1, 0], v), l = Math.hypot(...v); for (const k of [1, 4, 7]) m[k] *= l / POLE; R[pole] = m; }
    }
    bones.forEach((b, i) => { const m = R[b], q = sub(P[b], on(m, J[b])); for (let r = 0; r < 3; r++) out.set([m[r * 3], m[r * 3 + 1], m[r * 3 + 2], q[r]], (f * BONE * 3 + i * 3 + r) * 4); });
  }
  return out;
}
