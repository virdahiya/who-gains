/* What people carry, built here point by point and fixed to the bones in people.bin.
   The poorest 40% bend under a heavy sack. The top 20% have a fitted pack, a helmet and two poles. */
const GEAR = (() => {
  // a mesh from a grid of points; normals come from its own faces
  const grid = (cols, rows, at, tone, bone, wrap = true) => {
    const p = [], f = []; for (let j = 0; j <= rows; j++) for (let i = 0; i < cols; i++) p.push(at(i / (wrap ? cols : cols - 1), j / rows));
    for (let j = 0; j < rows; j++) for (let i = 0; i < (wrap ? cols : cols - 1); i++) { const a = j * cols + i, b = j * cols + (i + 1) % cols; f.push(a, b, a + cols, b, b + cols, a + cols); }
    const n = p.map(() => [0, 0, 0]); for (let k = 0; k < f.length; k += 3) { const [a, b, c] = [p[f[k]], p[f[k + 1]], p[f[k + 2]]], u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const q of [f[k], f[k + 1], f[k + 2]]) for (const i of [0, 1, 2]) n[q][i] += x[i]; }
    // point them outwards, whichever way the grid was wound
    const mid = p.reduce((s, q) => s.map((v, i) => v + q[i] / p.length), [0, 0, 0]); let out = 0; p.forEach((q, k) => { out += q.reduce((s, v, i) => s + (v - mid[i]) * n[k][i], 0); }); const sign = out < 0 ? -1 : 1;
    return { p, f, n: n.map(v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l * sign); }), tone: typeof tone === 'function' ? tone : () => tone, bone };
  };
  const ball = (cx, cy, cz, rx, ry, rz, square = 1) => (u, v) => { const a = u * 2 * Math.PI, b = (v - .5) * Math.PI, s = x => Math.sign(x) * Math.abs(x) ** square; return [cx + rx * s(Math.cos(a)) * s(Math.cos(b)), cy + ry * s(Math.sin(b)), cz + rz * s(Math.sin(a)) * s(Math.cos(b))]; };
  const tube = (path, r) => (u, v) => { const a = u * 2 * Math.PI, c = path(v); return [c[0] + r * Math.cos(a) * (c[3] ?? 1), c[1] + r * Math.cos(a) * (c[4] ?? 0), c[2] + r * Math.sin(a)]; };
  const CHEST = 2, HEAD = 4, POLES = [21, 22];

  function sack(back, big) {                                                   // full at the bottom, creased, and drawn together in a fist over the right shoulder
    const R = .158 * big, low = [back - R * .74, .60, -.010], top = [.020, .850, .072], mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
    const at = (u, v) => { const a = u * 2 * Math.PI, t = v, over = Math.max(0, (t - .86) / .14);
      const fat = t < .42 ? Math.sin((.10 + .90 * t / .42) * Math.PI / 2) ** .75 : t < .86 ? mix(.15, 1, ease(1 - (t - .42) / .44) ** 1.15) : .15 + .16 * over, crease = Math.max(0, t - .30) * .30 * Math.abs(Math.sin(a * 4 + 1.2 * t)) + .07 * Math.sin(a * 2 + 5 * t + 1) + .04 * Math.sin(a * 5 - 9 * t), r = R * fat * (1 - crease);
      const along = Math.max(0, t * 1.08 - .08), x = mix(low[0], top[0], along ** 1.35), y = mix(low[1] - R * .55, top[1], along ** .92) , z = mix(low[2], top[2], along ** 1.6);
      return [x + r * Math.cos(a) * .92 - r * Math.sin(a) * 0, y - r * Math.cos(a) * .42 * along, z + r * Math.sin(a) * 1.08]; };
    return [grid(20, 16, at, (q, n) => .47 + .07 * n[1] + .05 * Math.sin(q[1] * 90 + q[2] * 60), CHEST)];
  }
  function kit(back, head) {
    const strap = side => tube(v => { const a = (v * 1.25 - .12) * Math.PI; return [.016 + (.090) * Math.cos(a), .735 + .092 * Math.sin(a), side * .062, Math.cos(a), Math.sin(a)]; }, .012);
    const [lo, hi] = head, cx = .026, top = hi[1] + .012, wide = Math.max(.058, hi[2] + .007), long = Math.max(.070, (cx - lo[0]) + .009), dome = (u, v) => { const a = u * 2 * Math.PI, b = v * Math.PI / 2, brim = v < .08 ? 1.10 : 1; return [cx + long * Math.cos(a) * Math.cos(b) * brim, top - .078 + .078 * Math.sin(b), wide * Math.sin(a) * Math.cos(b) * brim]; };
    return [grid(14, 9, ball(back - .052, .725, 0, .062, .118, .078, .55), (q, n) => .30 + (q[1] > .79 ? .18 : 0), CHEST), grid(8, 1, tube(v => [back - .045, .868, (v - .5) * .19, 1, 1], .034), .78, CHEST), grid(10, 6, ball(back - .112, .690, 0, .022, .055, .052, .6), .46, CHEST),
      grid(6, 9, strap(1), .16, CHEST), grid(6, 9, strap(-1), .16, CHEST), grid(14, 6, dome, (q, n) => 1.0, HEAD)];
  }
  const poles = grips => grips.map((g, i) => grid(5, 1, tube(v => [g[0], g[1] - v * POLE + .035 * (1 - v), g[2]], .0075), .92, POLES[i]));

  /* joins the pieces to a body, in the same 24 bytes a point */
  function join(kind, pieces) {
    const was = kind.points.byteLength / 24, more = pieces.reduce((s, m) => s + m.p.length, 0), points = new Uint8Array((was + more) * 24), view = new DataView(points.buffer), faces = new Uint16Array(kind.n + pieces.reduce((s, m) => s + m.f.length, 0)); points.set(kind.points); faces.set(kind.faces); let v = was, n = kind.n;
    for (const m of pieces) { m.f.forEach((x, i) => { faces[n + i] = x + v; }); n += m.f.length;
      m.p.forEach((q, k) => { const o = v++ * 24; q.forEach((x, i) => view.setInt16(o + i * 2, Math.round(x * 24000), true)); view.setInt16(o + 6, Math.round(Math.min(1, m.tone(q, m.n[k])) * 32767), true); m.n[k].forEach((x, i) => view.setInt8(o + 8 + i, Math.round(x * 127))); points[o + 12] = m.bone; points[o + 16] = 255; }); }
    return { ...kind, points, faces, n };
  }
  const shape = kind => {                                                      // how far back the clothes reach, and the size of the head with its hair
    const view = new DataView(kind.points.buffer, kind.points.byteOffset, kind.points.byteLength), lo = [9, 9, 9], hi = [-9, -9, -9]; let back = 0;
    for (let o = 0; o < kind.points.byteLength; o += 24) { const q = [0, 2, 4].map(i => view.getInt16(o + i, true) / 24000); if (q[1] > .62 && q[1] < .8 && Math.abs(q[2]) < .08) back = Math.min(back, q[0]); if (q[1] > .92) q.forEach((x, i) => { lo[i] = Math.min(lo[i], x); hi[i] = Math.max(hi[i], x); }); }
    return { back, head: [lo, hi] };
  };
  return { loaded: (kind, big) => join(kind, sack(shape(kind).back, big)), equipped: kind => { const s = shape(kind); return join(kind, [...kit(s.back, s.head), ...poles(gripsOf(kind.joints))]); } };
})();
