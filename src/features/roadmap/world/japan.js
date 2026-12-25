/* The map of Japan: coast, mountains, woods, landmarks and the railway between the cities. */
import * as T from 'three';
import { CITIES } from '../data/cities.js';
import {
  Bag,
  M,
  PI,
  clamp,
  fbm,
  grove,
  kit,
  mix,
  mk,
  noise,
  seed,
  sm,
  small,
  surf,
  tex,
  train,
} from './art.js';
import { LANDMARK } from './marks.js';
import { cl, groundMat, mx, sheet, water } from './ground.js';

const X = (l) => (l - 128.1) * 38.4,
  Y = (l) => (45.95 - l) * 47;
const COAST = {
  Hokkaido:
    '141.94,45.52 142.6,44.95 143.35,44.35 144.3,43.95 144.85,43.98 145.33,44.34 145.1,43.75 145.3,43.3 145.82,43.38 145,43.02 144.4,42.96 143.7,42.6 143.25,41.93 142.4,42.3 141.6,42.6 141,42.32 140.5,42.5 140.45,42.2 141,42.02 141.18,41.8 140.73,41.75 140.2,41.4 140,41.7 139.8,42.3 139.85,42.65 140.4,42.95 140.35,43.33 141,43.2 141.35,43.35 141.35,43.75 141.65,44 141.75,44.7 141.6,45.42',
  Honshu:
    '140.9,41.53 141.45,41.4 141.28,41 141.55,40.5 141.95,40 142.05,39.5 141.85,38.9 141.55,38.3 141.15,38.4 140.95,38.05 141.02,37.4 140.9,36.9 140.6,36.35 140.85,35.73 140.4,35.4 140.3,35.12 139.85,34.92 139.85,35.35 140.05,35.6 139.75,35.55 139.68,35.17 139.2,35.28 139.1,34.85 138.82,34.62 138.75,35.05 138.45,34.88 138.22,34.6 137.5,34.67 137.02,34.6 136.95,35.05 136.6,34.75 136.9,34.3 136.3,34.05 135.95,33.6 135.77,33.45 135.35,33.7 135.1,34.2 135.4,34.62 134.9,34.65 134.2,34.58 133.4,34.4 132.8,34.2 132.45,34.3 132.15,33.9 131.7,34 130.93,33.95 130.88,34.32 131.4,34.45 132,34.9 132.63,35.45 133.3,35.58 134.2,35.55 135.2,35.72 135.95,35.65 136,36.1 136.6,36.75 136.7,37.3 137.33,37.52 137.05,37.1 137.05,36.8 137.5,36.8 138.2,37.17 138.85,37.85 139.4,38.2 139.8,38.9 140.05,39.6 139.72,39.95 140,40.2 139.9,40.6 140.35,41.25 140.62,40.98 140.75,40.85 141.12,40.9 141.22,41.15 140.88,41.25',
  Shikoku:
    '134.6,34.22 134.1,34.38 133.6,34.22 133,34.08 132.7,33.8 132.03,33.35 132.5,33.2 132.6,32.85 132.97,32.73 133.2,33.15 133.6,33.5 134.17,33.25 134.7,33.8',
  Kyushu:
    '130.95,33.92 131.1,33.65 131.7,33.68 131.65,33.25 131.95,33 131.7,32.5 131.45,31.8 131.3,31.35 130.75,31 130.75,31.55 130.55,31.6 130.6,31.2 130.2,31.25 130.2,32.1 130.6,32.5 130.5,33.05 130.2,33.1 130.3,32.65 129.8,32.6 129.55,33.3 129.95,33.5 130.35,33.65',
  Sado: '138.25,37.85 138.55,38.1 138.5,38.35 138.2,38.05',
  Awaji: '135,34.58 134.95,34.3 134.7,34.22',
  Okinawa:
    '129.3,30.15 129.05,30.05 128.95,29.8 128.65,29.7 128.6,29.35 128.8,29.2 128.95,29.45 129.1,29.75 129.4,29.95',
};
const smooth = (s) => {
  const p = s.split(' ').map((a) => {
      const [l, t] = a.split(',').map(Number);
      return [X(l), Y(t)];
    }),
    f = (a) => a.map((n) => n.toFixed(1)).join(' ');
  const n = p.length,
    t = (a, b) => [a[0] + (b[0] - a[0]) * 0.3, a[1] + (b[1] - a[1]) * 0.3];
  return (
    p
      .map(
        (q, i) => (i ? 'L' : 'M') + f(t(q, p[(i + n - 1) % n])) + 'Q' + f(q) + ' ' + f(t(q, p[(i + 1) % n])),
      )
      .join('') + 'Z'
  );
};
/* The map is this much bigger than the first one; houses, trees and landmarks keep their size */
const S = 1.8,
  F = S * 0.82,
  LAST_LEG = CITIES.length - 2;
const BEND = [
  [8, 0], [14, -8], [0, 16], [-22, 4], [12, 0], [-14, 0], [0, 10], [12, 4], [0, 14], [10, -8], [12, 4], [0, -14],
  [-6, 2], [0, 8], [-8, 0], [6, 0], [6, 0], [0, 10], [0, -8], [-4, 0], [0, 12], [-10, 0], [-34, 0],
];

/* ---------- Japan ---------- */
const mp = (x, y) => [(x - 350) * 0.05 * S, (y - 425) * 0.05 * S],
  PT = CITIES.map((s) => mp(X(s.lon), Y(s.lat)));
const LEGS = CITIES.slice(1).map((_, i) => {
  const a = PT[i],
    b = PT[i + 1],
    m = [(a[0] + b[0]) / 2 + BEND[i][0] * 0.05 * S, (a[1] + b[1]) / 2 + BEND[i][1] * 0.05 * S],
    r = [];
  for (let k = 0; k <= 60; k++) {
    const t = k / 60;
    r.push([0, 1].map((q) => (1 - t) ** 2 * a[q] + 2 * t * (1 - t) * m[q] + t * t * b[q]));
  }
  return r;
});
function japan() {
  const o = new T.Group(),
    W = 610,
    D = 710,
    q = 7,
    x0 = -W / 2 / q,
    z0 = -D / 2 / q,
    [, x] = mk(W, D);
  x.setTransform(q * 0.05 * S, 0, 0, q * 0.05 * S, W / 2 - 350 * 0.05 * S * q, D / 2 - 425 * 0.05 * S * q);
  const path = new Path2D(Object.values(COAST).map(smooth).join(''));
  x.lineWidth = 6;
  x.lineJoin = 'round';
  x.fill(path);
  x.stroke(path);
  const im = x.getImageData(0, 0, W, D).data;
  const edt = (inv) => {
    const d = new Float32Array(W * D);
    for (let i = 0; i < d.length; i++) d[i] = im[i * 4 + 3] > 127 !== inv ? 1e3 : 0;
    const f = (i, j, l) => {
      const p = j * W + i;
      for (const [a, b, c] of l) {
        const u = i + a,
          v = j + b;
        if (u >= 0 && v >= 0 && u < W && v < D) d[p] = Math.min(d[p], d[v * W + u] + c);
      }
    };
    for (let j = 0; j < D; j++)
      for (let i = 0; i < W; i++)
        f(i, j, [
          [-1, 0, 1],
          [0, -1, 1],
          [-1, -1, 1.41],
          [1, -1, 1.41],
        ]);
    for (let j = D - 1; j >= 0; j--)
      for (let i = W - 1; i >= 0; i--)
        f(i, j, [
          [1, 0, 1],
          [0, 1, 1],
          [1, 1, 1.41],
          [-1, 1, 1.41],
        ]);
    return d;
  };
  const A = edt(false),
    Bq = edt(true),
    sd = new Float32Array(W * D);
  for (let i = 0; i < sd.length; i++) sd[i] = (A[i] > 0 ? A[i] - 0.5 : 0.5 - Bq[i]) / q;
  for (let n = 0; n < 2; n++) {
    const c = sd.slice();
    for (let j = 1; j < D - 1; j++)
      for (let i = 1; i < W - 1; i++) {
        const p = j * W + i;
        sd[p] =
          (c[p] * 4 +
            (c[p - 1] + c[p + 1] + c[p - W] + c[p + W]) * 2 +
            c[p - W - 1] +
            c[p - W + 1] +
            c[p + W - 1] +
            c[p + W + 1]) /
          16;
      }
  }
  const bil = (a) => (X, Z) => {
    const u = clamp((X - x0) * q - 0.5, 0, W - 1.01),
      v = clamp((Z - z0) * q - 0.5, 0, D - 1.01),
      i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      p = j * W + i;
    return mix(mix(a[p], a[p + 1], f), mix(a[p + W], a[p + W + 1], f), g);
  };
  const land = bil(sd);
  const rl = new Float32Array(W * D).fill(9);
  for (const l of LEGS)
    for (const [X, Z] of l) {
      const u = ((X - x0) * q) | 0,
        v = ((Z - z0) * q) | 0;
      for (let j = -14; j <= 14; j++)
        for (let i = -14; i <= 14; i++) {
          const p = (v + j) * W + u + i;
          if (p >= 0 && p < rl.length) rl[p] = Math.min(rl[p], Math.hypot(i, j) / q);
        }
    }
  const pk = [
    [138.73, 35.42, 3.5, 1.55, 1],
    [143.15, 44.0, 2, 1.3],
    [142.75, 43.35, 1.6, 0.9],
    [144.5, 43.75, 1.3, 0.9],
    [137.75, 36.1, 2.4, 1.5],
    [138.75, 37.05, 1.7, 1],
    [137.45, 35.85, 1.4, 0.9],
    [139.5, 37.6, 1.9, 1.4],
    [139.9, 38.7, 1.6, 1.1],
    [139.9, 39.7, 1.5, 1],
    [141.2, 40.1, 1.5, 1.1],
    [141.3, 39.2, 1.4, 1.1],
    [134.2, 35.25, 1.1, 1],
    [132.4, 34.95, 1, 0.8],
    [133.2, 33.65, 1.7, 1.2],
    [134, 33.9, 1.5, 1],
    [131.35, 32.6, 1.6, 1],
    [130.85, 31.9, 1.2, 0.9],
    [135.9, 34, 1.3, 0.9],
  ].map(([a, b, h, r, f]) => [...mp(X(a), Y(b)), h * 1.25, r * F, f]);
  const hh = new Float32Array(W * D);
  for (let j = 0; j < D; j++)
    for (let i = 0; i < W; i++) {
      const p = j * W + i,
        l = sd[p],
        X = x0 + (i + 0.5) / q,
        Z = z0 + (j + 0.5) / q;
      if (l < -1) {
        hh[p] = -1;
        continue;
      }
      let h = l < 0 ? l * 1 : 0.3 * sm(0, 0.28, l);
      if (l > 0.15) {
        const e = sm(0.25, 1.1, rl[p]) * sm(0.2, 1, l);
        let m = Math.pow(fbm(X * 0.95 + 5, Z * 0.95), 2) * 1.5 * sm(0.35, 1.5, l);
        const rg = 1 - Math.abs(noise(X * 2.1, Z * 2.1) * 2 - 1);
        for (const [a, b, H, r, f] of pk) {
          const d = Math.hypot(X - a, Z - b) / r;
          if (d < 1)
            m = Math.max(
              m,
              f
                ? H * Math.pow(1 - d, 1.55) * (1 - 0.04 * Math.sin(Math.atan2(Z - b, X - a) * 9))
                : H * Math.pow(1 - d, 1.25) * (0.62 + 0.5 * rg) + m * 0.3,
            );
        }
        h += m * e;
      }
      hh[p] = h;
    }
  const H = bil(hh),
    zone = (X0, Z0) => {
      const X = X0 / S,
        Z = Z0 / S;
      const z = Z + (noise(X * 0.8, Z * 0.8) - 0.5) * 1.6;
      return z < -10.4
        ? 'snow'
        : z < -1.6
          ? 'fall'
          : z < 3.4 && X > -1
            ? 'green'
            : z < 6.4 && X > -7 && X < 3.4
              ? 'pink'
              : Z > 14
                ? 'palm'
                : 'green';
    };
  o.H = H;
  const w = small ? 760 : 1100,
    h = Math.round((w * D) / W),
    a = new Uint8Array(w * h * 4),
    sand = cl('#f8e6b4'),
    rock = cl('#b39c84'),
    rock2 = cl('#8f8486'),
    white = [250, 252, 255];
  const TN = {
    snow: ['#f6faff', '#dbe8f3'],
    fall: ['#d3c04c', '#b0a83c'],
    green: ['#90d055', '#69b545'],
    pink: ['#a9da66', '#7fc250'],
    palm: ['#96d859', '#5fbb48'],
  };
  for (const k in TN) TN[k] = TN[k].map(cl);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const X = x0 + (((i + 0.5) / w) * W) / q,
        Z = z0 + (((j + 0.5) / h) * D) / q,
        l = land(X, Z),
        p = (j * w + i) * 4;
      let k = [95, 150, 150];
      if (l > -0.7) {
        const n = noise(X * 2.6, Z * 2.6),
          n3 = fbm(X * 0.7, Z * 0.7, 2),
          z = TN[zone(X, Z)],
          y = H(X, Z);
        k = mx(z[0], z[1], sm(0.42, 0.52, n3));
        const sl = Math.abs(H(X + 0.09, Z) - H(X - 0.09, Z)) + Math.abs(H(X, Z + 0.09) - H(X, Z - 0.09));
        if (Z > -10.6 * S) k = mx(k, mx(rock, rock2, 0.35), sm(0.2, 0.3, sl) * sm(0.45, 0.8, y));
        const f = Math.hypot(X - pk[0][0], Z - pk[0][1]);
        if (f < 1.45 * F && y > 1.1) k = mx(k, cl('#7488b5'), 0.8);
        k = mx(
          k,
          white,
          sm(f < 1.4 * F ? 2.6 : 1.8, f < 1.4 * F ? 2.9 : 2.25, y + (n - 0.5) * 0.2) * (Z > 4 * S && f > 1.4 * F ? 0 : 1),
        );
        k = mx(sand, k, sm(0.12, 0.32, l + (n - 0.5) * 0.06));
        if (l < 0) k = mx([120, 170, 160], sand, sm(-0.5, 0, l));
        const O = 0.86 + 0.14 * sm(-0.1, 0.12, H(X - 0.12, Z) - H(X + 0.12, Z));
        k = k.map((v) => Math.min(255, v * O * 1.06));
      }
      a.set([k[0], k[1], k[2], 255], p);
    }
  o.add(
    sheet(
      x0,
      z0,
      W / q,
      D / q,
      small ? 240 : 380,
      small ? 280 : 440,
      (X, Z) => H(X, Z) * 1.1 - 0.08,
      groundMat(a, w, h, [W / q, D / q]),
    ),
  );
  const HH = (X, Z) => H(X, Z) * 1.1 - 0.08;
  o.HH = HH;
  o.add(
    water(0, x0, z0, W / q, D / q, W, D, land, {
      near: '#8be4df',
      far: '#36a5d3',
      s: 0.8,
      reach: 2.1,
      foam: 0.55,
    }),
  );
  /* woods */
  const r = seed(77),
    G = {},
    used = [];
  for (let t = 0, n = 0; t < 60000 && n < (small ? 1000 : 2100); t++) {
    const X = x0 + (r() * W) / q,
      Z = z0 + (r() * D) / q;
    if (land(X, Z) < 0.34) continue;
    const y = HH(X, Z),
      z = zone(X, Z);
    if (y > 1.55 || fbm(X * 0.7, Z * 0.7, 2) < 0.27 + r() * 0.12) continue;
    if (
      rl[(((Z - z0) * q) | 0) * W + (((X - x0) * q) | 0)] < 0.5 ||
      used.some((p) => Math.hypot(p[0] - X, p[1] - Z) < 0.27) ||
      Math.hypot(X - pk[0][0], Z - pk[0][1]) < 1.5 * F ||
      PT.some((p) => Math.hypot(p[0] - X, p[1] - Z) < 1.05)
    )
      continue;
    if (MK.some((m) => Math.hypot(m[1] - X, m[2] - Z) < m[3] * 4.6)) continue;
    (G['mini-' + z] = G['mini-' + z] || []).push([X, y - 0.03, Z, 0.5 + r() * 0.28, r() * 6]);
    used.push([X, Z]);
    n++;
  }
  for (const id in G) grove(o, id, G[id]);
  /* landmarks and little houses */
  const B = new Bag(6),
    K = kit(B);
  for (const [i, X, Z, s2, snow] of MK) {
    const wet = i === 'torii',
      y = Math.max(wet ? -0.02 : 0.06, HH(X, Z) - 0.02);
    if (!wet && HH(X, Z) < 0.1) {
      K.lathe(
        'stone',
        '#b3a78f',
        [
          [0, 0.07],
          [0.9, 0.07],
          [1.05, 0],
          [1.2, -0.3],
        ],
        X,
        0,
        Z,
        s2 * 4.1,
        24,
      );
    }
    LANDMARK[i](K.at(X, y + 0.02, Z, 0, s2), snow);
  }
  PT.forEach(([a, b], i) => {
    const big = ['Tokyo', 'Osaka', 'Fukuoka', 'Nagoya', 'Sapporo'].includes(CITIES[i].name);
    let n = 0;
    for (let t = 0; t < 260 && n < (big ? 26 : 15); t++) {
      const an = r() * 6.3,
        d = 0.5 + r() * (big ? 1.5 : 1.15),
        X = a + Math.cos(an) * d,
        Z = b + Math.sin(an) * d;
      if (
        land(X, Z) < 0.25 ||
        HH(X, Z) > 0.75 ||
        rl[(((Z - z0) * q) | 0) * W + (((X - x0) * q) | 0)] < 0.42 ||
        used.some((u) => Math.hypot(u[0] - X, u[1] - Z) < 0.42) ||
        MK.some((m) => Math.hypot(m[1] - X, m[2] - Z) < m[3] * 3.2)
      )
        continue;
      used.push([X, Z]);
      n++;
      const k = K.at(X, HH(X, Z) - 0.02, Z, r() * 0.8 - 0.4, 0.15);
      const tall = big && r() < 0.42;
      if (tall) k.box('glass', '#d6dbe0', 0, 0, 0, 1.7, 3 + r() * 3, 1.7);
      else {
        k.box('plaster', '#f3e6cf', 0, 0, 0, 2.3, 1.3, 1.8, [0, 0, 0], 0.05);
        const rf = ['#e2654a', '#4f8fc0', '#7a7f95', '#f08a4a'][(r() * 4) | 0];
        for (const e of [-1, 1])
          k.box('tile', rf, 0, 1.55, e * 0.55, 2.7, 0.14, 1.45, [e * 0.72, 0, 0], 0.03);
        if (CITIES[i].theme === 'snow')
          for (const e of [-1, 1])
            k.box('plaster', '#fff', 0, 1.72, e * 0.5, 2.6, 0.12, 1.1, [e * 0.72, 0, 0], 0.03);
      }
    }
  });
  B.build(o);
  /* railway, one piece for each leg */
  o.legs = LEGS.map((l, i) => {
    const b = new Bag(i + 1),
      k = kit(b),
      y = l.map((p) => Math.max(HH(...p), 0.14) + 0.05);
    for (let n = 0; n < 3; n++)
      for (let j = 1; j < y.length - 1; j++) y[j] = Math.max(y[j], (y[j - 1] + y[j + 1]) / 2);
    l.forEach((p, j) => (p[2] = y[j]));
    if (i === LAST_LEG) {
      for (let j = 2; j < 58; j += 3) {
        const p = l[j];
        k.box(
          'paint',
          '#ffffff',
          p[0],
          0.03,
          p[1],
          0.1,
          0.02,
          0.24,
          [0, Math.atan2(l[j + 1][0] - p[0], l[j + 1][1] - p[1]), 0],
          0.005,
        );
      }
      const g = b.build();
      o.add(g);
      return g;
    }
    for (const [wd, up2, key, col] of [
      [0.5, 0, 'bed', '#ffffff'],
      [0.035, 0.035, 'paint', '#4b4540'],
    ])
      for (const e of key === 'bed' ? [0] : [-0.075, 0.075])
        k.geo(
          key,
          col,
          surf(1, 60, (u, v) => {
            const j = Math.round(v * 60),
              p = l[j],
              n = l[Math.min(60, j + 1)],
              m = l[Math.max(0, j - 1)],
              a = Math.atan2(n[0] - m[0], n[1] - m[1]),
              s = (u - 0.5) * wd + e;
            return [p[0] + Math.cos(a) * s, p[2] + up2, p[1] - Math.sin(a) * s];
          }),
        );
    for (let j = 0; j < 60; j += 1) {
      const p = l[j],
        n = l[j + 1],
        a = Math.atan2(n[0] - p[0], n[1] - p[1]);
      if (j % 2 === 0)
        k.box('wood', '#6d5140', p[0], p[2] + 0.005, p[1], 0.25, 0.025, 0.06, [0, a, 0], 0.004);
      if (HH(p[0], p[1]) < 0.02 && j % 4 === 0)
        k.box('stone', '#b8b2a6', p[0], -0.3, p[1], 0.2, p[2] + 0.28, 0.12, [0, a, 0], 0.01);
    }
    const bed = new T.MeshLambertMaterial({ color: '#e2d2ba', side: T.DoubleSide });
    M.bed = bed;
    const g = b.build();
    o.add(g);
    g.bed = bed;
    return g;
  });
  /* clouds, gulls and boats */
  const puff = tex(
    256,
    256,
    (x, r) => {
      for (let i = 0; i < 26; i++) {
        const a = r() * 7,
          q = r() * 62,
          X = 128 + Math.cos(a) * q * 1.25,
          Y = 140 + Math.sin(a) * q * 0.55,
          R = 26 + r() * 30,
          g = x.createRadialGradient(X, Y - 6, 2, X, Y, R);
        g.addColorStop(0, 'rgba(255,255,255,.5)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g;
        x.fillRect(0, 0, 256, 256);
      }
    },
    false,
  );
  const cs = [
    [-14, -14, 5.5],
    [-19, -5, 4.5],
    [13, 12, 6],
    [6, 17.5, 4.5],
    [-24, -17, 5],
    [24, 6, 5.5],
    [2, -18, 4],
    [30, -13, 6],
    [-30, 4, 6],
    [20, 24, 6],
    [-8, -8, 5],
  ].map(([X, Z0, s2], i) => {
    const Z = Z0 * S,
      cb = new Bag(i + 1),
      ck = kit(cb),
      cr = seed(i * 31 + 7);
    for (let j = 0; j < 14; j++) {
      const u = ((j + 0.5) / 14) * 2 - 1,
        h = 1 - u * u;
      ck.ball(
        'cloud',
        '#ffffff',
        u * s2 * 0.42,
        h * 0.75 * cr(),
        (cr() - 0.5) * s2 * 0.22 * h,
        0.25 + h * (0.5 + cr() * 0.35),
        0.22 + h * (0.42 + cr() * 0.3),
        0.25 + h * (0.45 + cr() * 0.3),
      );
    }
    const c = cb.build();
    c.children[0].castShadow = c.children[0].receiveShadow = false;
    c.position.set(X, 4.4, Z);
    o.add(c);
    const sh = new T.Mesh(
      new T.PlaneGeometry(s2 * 0.95, s2 * 0.5).rotateX(-PI / 2),
      new T.MeshBasicMaterial({
        map: puff,
        color: '#0d2a38',
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
    );
    sh.position.set(X + 1.6, 0.06, Z + 1.4);
    o.add(sh);
    return [c, sh, X];
  });
  const gb = new Bag(2);
  {
    const k = kit(gb);
    for (const s of [-1, 1])
      k.geo(
        'paint',
        '#ffffff',
        surf(6, 1, (u, v) => [
          s * u * 0.6,
          Math.sin(u * 2.6) * 0.16,
          (v - 0.5) * 0.17 * (1 - u * 0.7) + u * 0.1,
        ]),
      );
  }
  gb.b.blade = gb.b.paint;
  delete gb.b.paint;
  const gu = [0, 1, 2, 3, 4].map(() => {
    const g = gb.build();
    g.scale.setScalar(0.55);
    o.add(g);
    return g;
  });
  const bt = [
    [-8.5, -3, 0.5],
    [8.6, 2.6, 2.2],
    [-15.6, 11, 1.2],
    [7, 9.5, 4],
    [13, -10, 1],
    [2, -14, 3],
    [-6, 12, 2],
  ].map(([X0, Z0, a]) => {
    const X = X0 * S,
      Z = Z0 * S;
    const b = train(0, true);
    b.scale.setScalar(0.2);
    o.add(b);
    return [b, X, Z, a];
  });
  o.step = (t) => {
    for (const [c, s2, X] of cs) {
      const x = ((((X + t * 0.16 + 48) % 96) + 96) % 96) - 48;
      c.position.x = x;
      s2.position.x = x + 1.6;
      const f = clamp((48 - Math.abs(x)) / 6);
      c.scale.setScalar(Math.max(0.001, sm(0, 1, f)));
      s2.material.opacity = 0.16 * f;
    }
    gu.forEach((g, i) => {
      const a = t * (0.16 + i * 0.02) + i * 1.3;
      g.position.set(
        -7 + Math.cos(a) * (5 + i),
        2.8 + Math.sin(t + i) * 0.3,
        -1 + Math.sin(a) * (4 + i * 0.6),
      );
      g.rotation.set(0, -a - PI / 2, Math.sin(t * 2 + i) * 0.2);
    });
    for (const [b, X, Z, a] of bt) {
      const u = t * 0.05 + a;
      b.position.set(X + Math.cos(u) * 1.6, 0.07 + Math.sin(t * 1.5 + a) * 0.015, Z + Math.sin(u) * 0.9);
      b.rotation.set(0, -u - PI / 2, 0);
    }
  };
  return o;
}
/* landmark, x, z, size on the map */
const MK = CITIES.map((c, i) => [c.mark, PT[i][0] + c.mo[0], PT[i][1] + c.mo[1], c.mo[2] * 1.35, c.theme === 'snow']);

export { LEGS, PT, japan };
