/* Builds the town of one city: streets, houses, ten circles and the dots between them. */
import * as T from 'three';
import { CITIES, CITY_DONE, CITY_LESSONS, LESSONS, QUEST_AT, REVIEW } from '../data/cities.js';
import { LANDMARK, TOWN_SIZE } from './marks.js';
import { PLAN } from './plans.js';
import { emblem, lighthouse } from './shops.js';
import {
  Bag,
  PI,
  PLANT,
  barrel,
  bench,
  bike,
  blob,
  clamp,
  crate,
  fbm,
  folk,
  grove,
  hash,
  house,
  kit,
  lamp,
  mix,
  mk,
  noise,
  one,
  pole,
  post,
  pot,
  seed,
  sm,
  small,
  stall,
  station,
  toro,
  tower,
  train,
  vending,
} from './art.js';
import { cl, fall, groundMat, mx, sheet, water } from './ground.js';

/* ---------- roads ---------- */
/* three street plans, each also used as a mirror image. r: road, h: [kind, x, street z] with s station, m landmark, t stall, w tower */
const LAY = [
  {
    r: [
      [-12.4, -15],
      [12.6, -15],
      [12.6, -0.6],
      [-12.4, -0.6],
      [-12.4, 14],
      [8.6, 14],
    ],
    c: 4,
    h: [
      ['s', -12.4, -15],
      [0, -5.4, -15],
      [1, 3.6, -15],
      ['w', 11.4, -15.6],
      [2, 5.6, -0.6],
      ['t', -1.2, -0.6],
      [3, -6.9, -0.6],
      [4, -5.6, 14],
      ['t', 1, 14],
      ['m', 8.6, 14],
    ],
  },
  {
    r: [
      [-13, -15],
      [-1, -15],
      [-1, -3],
      [13, -3],
      [13, 14],
      [-7.6, 14],
    ],
    c: 4,
    h: [
      ['s', -13, -15],
      [1, -6.4, -15],
      ['w', 5, -13.4],
      [3, 8, -3],
      [0, -8.2, -0.3],
      ['t', -13.8, 1.2],
      [2, 6.4, 14],
      ['t', 0.4, 14],
      ['m', -7.6, 14],
      [4, 15.8, -14.5],
    ],
    x: [
      [
        [-8.2, -0.2],
        [-3.5, -0.2],
        [-1, -3],
      ],
      [
        [15.8, -14.5],
        [13, -3],
      ],
    ],
  },
  {
    r: [
      [-12.6, -15],
      [4, -15],
      [13.4, -14.6],
      [13.6, -8.5],
      [3, -5.5],
      [-5, -1],
      [-13, -0.4],
      [-13, 14],
      [8.6, 14],
    ],
    c: 4.5,
    h: [
      ['s', -12.6, -15],
      [0, -5.2, -15],
      [1, 3.4, -15],
      [2, 11.2, -15],
      [3, -7.6, -0.9],
      ['t', 2.6, 4.2],
      ['t', 10, 4.2],
      [4, -4.4, 14],
      ['m', 8.6, 14],
    ],
    x: [
      [
        [11, 4.6],
        [2.6, 4.6],
        [-4, -1.4],
      ],
    ],
  },
];
function round(p, r) {
  const o = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]],
      u = Math.hypot(a[0] - b[0], a[1] - b[1]),
      v = Math.hypot(c[0] - b[0], c[1] - b[1]),
      e = Math.min(r, u * 0.48, v * 0.48),
      s = [b[0] + ((a[0] - b[0]) / u) * e, b[1] + ((a[1] - b[1]) / u) * e],
      t = [b[0] + ((c[0] - b[0]) / v) * e, b[1] + ((c[1] - b[1]) / v) * e];
    for (let j = 0; j <= 8; j++) {
      const k = j / 8;
      o.push([0, 1].map((q) => (1 - k) ** 2 * s[q] + 2 * k * (1 - k) * b[q] + k * k * t[q]));
    }
  }
  o.push(p.at(-1));
  return o;
}
const segd = (x, z, a, b) => {
  const u = b[0] - a[0],
    v = b[1] - a[1],
    t = clamp(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1));
  return Math.hypot(x - a[0] - u * t, z - a[1] - v * t);
};
const ZR = -24.6;
const TINT = {
  snow: ['#f4f9ff', '#dfeaf6', '#e8ebf2', '#dcd9e2'],
  fall: ['#c9c04f', '#a3a83f', '#ecd7a0', '#ecd9bb'],
  green: ['#8fd055', '#6cb844', '#f3e0aa', '#ecdcc0'],
  pink: ['#a4d765', '#7fc14f', '#f6e2b6', '#f1ddc9'],
  palm: ['#93d857', '#62bd48', '#fdeebb', '#f6e0ae'],
};
const ROOFS = [
  ['#d9775a', '#5f93b8', '#8288a0', '#58a591', '#9a83b5'],
  ['#5f93b8', '#58a591', '#d9775a', '#9a83b5', '#8288a0'],
  ['#58a591', '#d9775a', '#5f93b8', '#8288a0', '#c98a4b'],
];
const COLR = { on: '#ff8a34', off: '#e9d9c3', ink: '#4a2312' };
/* The outline of a stepping stone, seen from above: distance from the middle for each angle */
const block = (n, w, h) => (a) => 1 / (Math.abs(Math.cos(a) / w) ** n + Math.abs(Math.sin(a) / h) ** n) ** (1 / n);
const SHAPE = {
  circle: () => 1,
  square: block(9, 0.94, 0.94),
  wide: block(9, 1.16, 0.84),
  koban: block(2, 1.18, 0.88),
  lantern: block(3.2, 0.96, 1.02),
  hex: (a) => Math.cos(PI / 6) / Math.cos((((a % (PI / 3)) + PI / 3) % (PI / 3)) - PI / 6) / 0.93,
  star: (a) => 0.92 + 0.17 * Math.cos(5 * (a - PI / 2)),
  flower: (a) => 0.84 + 0.22 * Math.abs(Math.cos(2.5 * (a - PI / 2))),
  maple: (a) => 0.78 + 0.32 * Math.abs(Math.cos(2.5 * (a - PI / 2))) ** 1.6,
  snow: (a) => 0.95 + 0.13 * Math.cos(6 * (a - PI / 2)),
  apple: (a) => 1.02 - 0.22 * Math.exp(-(((a - PI / 2) / 0.3) ** 2)) - 0.06 * Math.exp(-(((a + PI / 2) / 0.3) ** 2)),
  leaf: (a) => block(1.55, 1.28, 0.92)(a - 0.45),
  paw: () => 0.92,
  stone: (a) => 0.98 + 0.06 * Math.sin(3 * a + 1) + 0.05 * Math.sin(5 * a),
};
const outline = (shape, R) =>
  Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * PI * 2 - PI,
      r = SHAPE[shape](a) * R;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
const SPAN = 1.32; // the picture covers this many times the radius
function face(x, k, st, n, shape) {
  const rv = k === REVIEW,
    path = (R) => {
      x.beginPath();
      outline(shape, (128 / SPAN) * R).forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](128 + a, 128 - b));
      x.closePath();
    };
  x.clearRect(0, 0, 256, 256);
  x.fillStyle = st === 'done' ? COLR.on : rv ? '#f2c14e' : COLR.off;
  x.fillRect(0, 0, 256, 256);
  path(0.86);
  x.fillStyle = st === 'done' ? '#ff9a52' : st === 'now' ? '#ffd257' : rv ? '#fbe3a4' : '#f7ecdc';
  x.fill();
  x.lineWidth = 5;
  x.strokeStyle = st === 'far' && !rv ? '#fffaf0' : '#fff';
  x.stroke();
  x.fillStyle = x.strokeStyle = st === 'far' && !rv ? '#8d735f' : COLR.ink;
  if (st === 'done') {
    x.lineWidth = 19;
    x.lineCap = x.lineJoin = 'round';
    x.beginPath();
    x.moveTo(96, 130);
    x.lineTo(120, 153);
    x.lineTo(162, 104);
    x.stroke();
  } else {
    x.font = '900 82px Nunito,sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(rv ? '★' : k + 1, 128, rv ? 132 : 120);
    if (!rv)
      for (let i = 0; i < LESSONS; i++) {
        x.beginPath();
        x.arc(128 + (i - (LESSONS - 1) / 2) * 24, 172, 8.5, 0, 7);
        x.fillStyle = i < n ? COLR.on : '#fffaf0';
        x.fill();
        x.lineWidth = 4;
        x.strokeStyle = st === 'far' ? '#c9b39d' : COLR.ink;
        x.stroke();
      }
  }
}
function stone(shape, R, gold) {
  const flat = new T.Shape(outline(shape, R).map(([a, b]) => new T.Vector2(a, b))),
    rim = new T.Shape(outline(shape, R + 0.14).map(([a, b]) => new T.Vector2(a, b))),
    top = new T.ShapeGeometry(flat).rotateX(-PI / 2),
    p = top.attributes.position,
    uv = top.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * SPAN * R), 0.5 - p.getZ(i) / (2 * SPAN * R));
  const side = new T.Group(),
    slab = (s, h, y, c) => {
      const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-PI / 2), new T.MeshLambertMaterial({ color: c }));
      m.position.y = y;
      m.receiveShadow = true;
      side.add(m);
    };
  slab(flat, 0.28, 0, gold ? '#e2a23a' : '#d9b98f');
  slab(rim, 0.09, -0.04, '#8a5f3c');
  if (shape === 'paw')
    [-0.95, -0.33, 0.33, 0.95].forEach((a, i) => {
      const m = new T.Mesh(new T.CylinderGeometry(R * 0.23, R * 0.25, 0.22, 18), new T.MeshLambertMaterial({ color: '#d9b98f' }));
      m.position.set(Math.sin(a) * R * 1.18, 0.1, -Math.cos(a) * R * (i % 3 ? 1.16 : 1.1));
      side.add(m);
    });
  if (shape === 'apple') {
    const m = new T.Mesh(new T.SphereGeometry(0.34, 12, 8), new T.MeshLambertMaterial({ color: '#6cb844' }));
    m.scale.set(1.3, 0.35, 0.6);
    m.position.set(0.3, 0.2, -R * 1.02);
    m.rotation.y = 0.5;
    side.add(m);
  }
  return [top, side];
}
/* ---------- where the side quests live ----------
   Each quest gets a building that fits it, spread along the road in the order they open. The
   building is marked with its sign and figure: [kind, x, z, { sign, art }] */
function settle(quests, lots, big, where, at) {
  const num = (l) => typeof l[0] === 'number',
    fits = ([k]) => (l) =>
      k === 'stall' ? l[0] === 't' || (l[0] === 'w' && !big)
      : k === 'station' ? l[0] === 's'
      : k === 'mark' ? l[0] === 'm'
      : k === 'tower' ? l[0] === 'w' || (num(l) && !lots.some((o) => o[0] === 'w'))
      : num(l),
    goal = QUEST_AT.map((i) => (at[i] + at[i + 1]) / 2),
    lists = quests.map((q) => lots.filter(fits(q)));
  let best = 1e9,
    pick = null;
  for (const a of lists[0])
    for (const b of lists[1])
      for (const c of lists[2]) {
        if (a === b || b === c || a === c) continue;
        const cost = [a, b, c].reduce((n, l, i) => n + Math.abs(where(l) - goal[i]) ** 1.5, 0);
        if (cost < best) [best, pick] = [cost, [a, b, c]];
      }
  pick.forEach((l, i) => {
    const [k, , , text, art] = quests[i];
    if (typeof k === 'number' && l[0] !== k) {
      const twin = lots.find((o) => o[0] === k);
      if (twin) twin[0] = l[0]; // the two houses change places
      l[0] = k;
    }
    if (k === 'tower') l[0] = 'w';
    if (k === 'light') l[0] = 'l';
    if (k === 'stall') l[0] = 't';
    l[3] = { text, art };
  });
  return pick;
}
/* ---------- a town ---------- */
function town(c) {
  const s = CITIES[c],
    th = s.theme,
    own = PLAN[s.name],
    mir = !own && c % 6 > 2 ? -1 : 1,
    lay = own || LAY[c % 3],
    wet = lay.pond !== false,
    snow = th === 'snow',
    big = ['Tokyo', 'Osaka', 'Fukuoka', 'Nagoya', 'Sapporo'].includes(s.name),
    o = new T.Group(),
    B = new Bag(c + 3),
    K = kit(B),
    r = seed(c * 97 + 13),
    foot = [],
    f1 = (p) => [p[0] * mir, p[1]];
  const rp = round(lay.r, lay.c).map(f1),
    L2 = [0];
  for (let i = 1; i < rp.length; i++)
    L2.push(L2[i - 1] + Math.hypot(rp[i][0] - rp[i - 1][0], rp[i][1] - rp[i - 1][1]));
  const LEN = L2.at(-1);
  const on = (t) => {
    let i = 1;
    while (i < rp.length - 1 && L2[i] < t) i++;
    const k = clamp((t - L2[i - 1]) / (L2[i] - L2[i - 1])),
      a = rp[i - 1],
      b = rp[i];
    return [mix(a[0], b[0], k), mix(a[1], b[1], k), Math.atan2(b[0] - a[0], b[1] - a[1])];
  };
  const at = [...Array(REVIEW + 1)].map((_, i) => 1.8 + ((LEN - 1.8) * i) / REVIEW),
    RW = 1.95;
  const lots = lay.h.map(([k, x, z]) => [k, x * mir, z]),
    homes = settle(s.quests, lots, big, (l) => {
      let best = 1e9,
        t = 0;
      for (let i = 1; i < rp.length; i++) {
        const d = Math.hypot(rp[i][0] - l[1], rp[i][1] - l[2]);
        if (d < best) [best, t] = [d, L2[i]];
      }
      return t;
    }, at),
    paths = [
      ...(lay.x || []).map((p) => round(p, 1.5).map(f1)),
      ...lots
        .filter((l) => l[0] !== 't' && l[0] !== 'w')
        .map(([, x, z]) => [
          [x, z],
          [x, z - 3],
        ]),
      [
        [5.2 * mir, 14],
        [5.2 * mir, 27],
      ],
    ];
  /* distances are worked out once on a grid, then looked up */
  const gq = 3,
    GX = -52,
    GZ = -48,
    GW = 104 * gq,
    GD = 76 * gq,
    rg = new Float32Array(GW * GD);
  for (let j = 0; j < GD; j++)
    for (let i = 0; i < GW; i++) {
      const x = GX + (i + 0.5) / gq,
        z = GZ + (j + 0.5) / gq;
      let d = 9;
      if (Math.abs(x) < 26 && z > -24)
        for (let q = 1; q < rp.length; q++) d = Math.min(d, segd(x, z, rp[q - 1], rp[q]) - RW);
      if (d > -1 && Math.abs(x) < 26 && z > -24)
        for (const p of paths)
          for (let q = 1; q < p.length; q++) d = Math.min(d, segd(x, z, p[q - 1], p[q]) - 0.95);
      rg[j * GW + i] = d;
    }
  const roadD = (x, z) => {
    const u = clamp((x - GX) * gq - 0.5, 0, GW - 1.01),
      v = clamp((z - GZ) * gq - 0.5, 0, GD - 1.01),
      i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      p = j * GW + i;
    return mix(mix(rg[p], rg[p + 1], f), mix(rg[p + GW], rg[p + GW + 1], f), g);
  };
  const px0 = -6.4 * mir,
    pz0 = 20.6;
  const land = (x, z) => {
    const w = (noise(x * 0.28 + c, z * 0.28) - 0.5) * 2,
      m = x * mir,
      side = lay.dry ? 9 : m + 18.6 + w,
      bot = 25.4 - z + w,
      pond = !wet ? 9 : (Math.hypot((x - px0) / 4.3, (z - pz0) / 1.8) - 1) * 2 + w * 0.2;
    return Math.max(Math.min(side, bot, pond), 2 - Math.abs(z - ZR) * 0.9);
  };
  const hill = (x, z) =>
    sm(-28, -46, z) * (5 + fbm(x * 0.07 + c, z * 0.07, 2) * 9) +
    sm(22, 44, x * mir) * (1.5 + fbm(x * 0.09, z * 0.09 + c, 2) * 5) * sm(24, 10, z);
  const H = (x, z) => {
    const l = land(x, z);
    return mix(-1.7, 0, sm(-1.5, 0.7, l)) + (l > 0.3 ? hill(x, z) : 0) + sm(1.7, 1, Math.abs(z - ZR)) * 0.35;
  };
  const free = (x, z, q) =>
    roadD(x, z) > q * 0.5 && foot.every((f) => Math.hypot(f[0] - x, f[1] - z) > f[2] + q);
  const add = (x, z, q, s2, f) => {
      foot.push([x, z, q]);
      f(K.at(x, H(x, z) * (q > 1.7 ? 0 : 1), z, 0, s2 || 1));
    },
    prop = (x, z, q, f) => {
      if (land(x, z) > 0.6 && free(x, z, q)) add(x, z, q, 1, f);
    };
  /* buildings first, then the small things around them */
  for (const [k, x, z, shop] of lots) {
    if (k === 's') add(x, z - 4.6, 3, 0.88, (q) => station(q, s.kanji, s.name, snow));
    else if (k === 'm') add(x, z - 5.7, 4.2, TOWN_SIZE[s.mark] || 0.84, (q) => LANDMARK[s.mark](q, snow));
    else if (k === 'l') add(x, z - 5.2, 2.6, 1, (q) => lighthouse(q, snow));
    else if (k === 't')
      add(x, z - 3.9, 2.3, 0.9, (q) => {
        stall(q, ['#e2452f', '#2f8f86', '#3b7fb8'][c % 3], snow);
        if (shop) emblem(q, shop, 2.42, 0.95, snow);
      });
    else if (k === 'w') {
      if (big) add(x, z - 5.2, 2.4, 0.86, (q) => tower(q, 9.5, '#dfe6ee', 'ホテル'));
      else add(x, z - 4.6, 2.3, 0.9, (q) => stall(q, '#f0a93c', snow));
    } else
      add(x, z - 4.95, 3.7, k === 3 ? 0.8 : 0.88, (q) => {
        house(
          q,
          k,
          th === 'palm' ? ['#e08a62', '#d67c55', '#e6946b', '#db8259', '#d67c55'][k] : ROOFS[c % 3][k],
          snow,
          shop && shop.text,
        );
        if (shop) emblem(q, shop, 3.08, 2.75, snow);
      });
  }
  const bits = [
    (k) => post(k, 0, 0),
    (k) => bike(k, 0, 0, '#2f9a86', 0.1),
    (k) => {
      barrel(k, -0.45, 0);
      barrel(k, 0.45, 0.15, 0.9);
    },
    (k) => vending(k, 0, 0, big ? '#e2452f' : '#3b7fb8'),
    (k) => bike(k, 0, 0, '#e2452f', PI - 0.1),
    (k) => {
      crate(k, 0, 0, '#e2452f', 0.2);
      crate(k, 0.1, 0.05, '#f0a93c', -0.1, 0.44);
    },
    (k) => {
      pot(k, -0.4, 0);
      pot(k, 0.4, 0.1, '#f2c14e');
    },
  ];
  lots.forEach(([k, x, z], i) => {
    if (k === 't' || k === 'w') return;
    prop(x - 3.5, z - 2.55, 0.7, (q) => lamp(q, 0, 0));
    prop(x + 3.5, z - 2.7, 0.85, bits[(i + c) % 7]);
    prop(x + 4.6, z - 2.8, 0.75, bits[(i + c + 3) % 7]);
  });
  for (let i = 0; i < REVIEW; i++) {
    const [x, z, a] = on((at[i] + at[i + 1]) / 2);
    const sd2 = Math.sin(a) > 0 ? 1 : -1;
    prop(x + Math.cos(a) * 3 * sd2, z - Math.sin(a) * 3 * sd2, 0.7, (q) => lamp(q, 0, 0));
    if (Math.abs(Math.sin(a)) > 0.8)
      prop(
        x - Math.cos(a) * 3.1 * sd2,
        z + Math.sin(a) * 3.1 * sd2,
        0.9,
        i % 4 ? (q) => bench(q, 0, 0, '#e2452f') : (q) => toro(q, 0, 0),
      );
  }
  {
    const P = [
      [-17, -22.4],
      [-1, -22.4],
      [15, -22.4],
    ].filter((p) => land(...p) > 0.4);
    P.forEach(([x, z]) => add(x, z, 0.5, 1, (k) => pole(k, 0, 0)));
    for (let i = 1; i < P.length; i++)
      for (const q of [-0.6, 0.6]) {
        const a = P[i - 1],
          b = P[i];
        let l;
        for (let j = 0; j <= 8; j++) {
          const t = j / 8,
            p = [mix(a[0], b[0], t) + q * 0.2, 6.05 - Math.sin(t * PI) * 0.75, mix(a[1], b[1], t) + q * 0.4];
          if (l) K.beam('paint', '#5a4a44', l, p, 0.045);
          l = p;
        }
      }
  }
  for (let i = 0; i < 112; i++) K.box('wood', '#8f6f55', -56 + i, 0.3, ZR, 0.36, 0.12, 2.1);
  for (const q of [-0.62, 0.62]) K.box('paint', '#aab2ba', 0, 0.4, ZR + q, 112, 0.13, 0.12);
  lay.extra?.(K, H, (x, z, q) => foot.push([x, z, q]));
  if (wet) {
    const k = K.at(px0, 0, pz0),
      N = 10,
      y = (t) => -0.1 + 1.25 * Math.sin(t * PI);
    for (let i = 0; i < N; i++) {
      const a = i / N,
        b = (i + 1) / N,
        za = mix(-2.6, 2.6, a),
        zb = mix(-2.6, 2.6, b);
      k.box('wood', '#d39a5e', 0, (y(a) + y(b)) / 2, (za + zb) / 2, 1.7, 0.1, 0.56, [
        -Math.atan2(y(b) - y(a), zb - za),
        0,
        0,
      ]);
      for (const e of [-0.85, 0.85]) {
        k.beam('gloss', '#e2452f', [e, y(a), za], [e, y(b), zb], 0.17);
        k.beam('gloss', '#e2452f', [e, y(a) + 0.8, za], [e, y(b) + 0.8, zb], 0.13);
        if (i % 2 === 0) k.beam('gloss', '#e2452f', [e, y(a), za], [e, y(a) + 0.85, za], 0.13);
      }
    }
    foot.push([px0, pz0 - 2.9, 1.3]);
    for (let i = 0; i < 9; i++) K.box('wood', '#c08f5c', 5.2 * mir, -0.12, 24 + i * 0.52, 1.7, 0.1, 0.46);
    for (const z of [24.8, 26.4, 28])
      for (const e of [-0.8, 0.8]) K.cyl('wood', '#7d5638', 5.2 * mir + e, -1.6, z, 0.13, 0.13, 2.1, 7);
  }
  for (let i = 0; i < (lay.dry ? 0 : 26); i++) {
    const z = -18 + i * 1.4,
      x = -16.7 * mir + (noise(z * 0.35, c) - 0.5);
    if (roadD(x, z) < 0.5) continue;
    K.cyl('wood', '#c9a86a', x, -0.1, z, 0.1, 0.1, 1, 6);
    if (i)
      for (const y of [0.35, 0.72])
        K.beam(
          'wood',
          '#d8ba7c',
          [x, y, z],
          [-16.7 * mir + (noise((z - 1.4) * 0.35, c) - 0.5), y, z - 1.4],
          0.08,
        );
  }
  for (let i = 0; i < 90; i++) {
    const x = r() * 62 - 31,
      z = r() * 62 - 32,
      l = land(x, z);
    if (l > -0.9 && l < 0.35 && Math.abs(z - ZR) > 2 && Math.hypot(x - 5.2 * mir, z - 26) > 2.4) {
      const q = 0.28 + r() * 0.5;
      K.ball(
        'plaster',
        snow && l > 0 ? '#eaf1f8' : ['#a9a7a4', '#bab5ab'][i % 2],
        x,
        -0.45 + l * 0.3,
        z,
        q,
        q * 0.72,
        q * 0.88,
        [r(), r() * 6, r()],
      );
    }
  }
  /* plants */
  const G = {},
    put = (id, x, z, s2) => (G[id] = G[id] || []).push([x, H(x, z) - 0.05, z, s2, r() * 6.3]),
    kinds = {
      snow: ['pinesnow-0', 'pinesnow-0', 'snow-0'],
      fall: ['fall-0', 'red-1', 'gold-1', 'fall-1', 'pine-0', 'gold-0'],
      green: ['green-0', 'green-1', 'pine-0', 'green-1'],
      pink: ['pink-0', 'pink-1', 'pink-1', 'green-0'],
      palm: ['palm-0', 'palm-1', 'palm-0', 'green-1'],
    }[th];
  const ok = (x, z, q) =>
    land(x, z) > q + 0.2 &&
    roadD(x, z) > q &&
    Math.abs(z - ZR) > 2.6 &&
    foot.every((f) => Math.hypot(f[0] - x, (f[1] - z) * 1.05) > f[2] + q);
  const hides = (x, z) =>
    roadD(x, z - 1.6) < 0.4 ||
    roadD(x, z - 3) < 0.4 ||
    lots.some((l) => Math.abs(l[1] - x) < 3.8 && z > l[2] - 2 && z < l[2] + 6);
  let n = 0;
  for (let t = 0; t < 7000 && n < (small ? 90 : 150); t++) {
    const x = (r() - 0.5) * (small ? 56 : 100),
      z = mix(-46, 26, r()),
      near = Math.abs(x) < 18 && z > -20;
    if (!ok(x, z, near ? 1.4 : 1.3) || (near && hides(x, z))) continue;
    const s2 = (near ? 0.66 : 0.92) + r() * 0.34;
    foot.push([x, z, near ? 1.2 : 1]);
    put(kinds[(r() * kinds.length) | 0], x, z, s2);
    n++;
  }
  for (let t = 0, m = 0; t < 2500 && m < (small ? 40 : 64); t++) {
    const x = (r() - 0.5) * 46,
      z = mix(-21, 23, r());
    if (!ok(x, z, 0.5)) continue;
    foot.push([x, z, 0.6]);
    put('bush-' + (th === 'palm' ? 'green' : th === 'fall' ? 'olive' : th), x, z, 0.75 + r() * 0.55);
    m++;
  }
  for (let t = 0, m = 0; t < 4000 && m < (small ? 130 : 260); t++) {
    const x = (r() - 0.5) * 50,
      z = mix(-21, 23, r());
    if (!ok(x, z, 0.2)) continue;
    put(
      snow ? 'tuft-snow' : r() < 0.5 && th !== 'fall' ? 'flower-' + ((r() * 3) | 0) : 'tuft-' + th,
      x,
      z,
      1 + r() * 0.6,
    );
    m++;
  }
  for (const id in G) grove(o, id, G[id]);
  B.build(o);
  /* paint the ground */
  {
    const q = small ? 4 : 5,
      w = 104 * q,
      h = 76 * q,
      a = new Uint8Array(w * h * 4),
      [g1, g2, sd, rc] = TINT[th],
      c1 = cl(g1),
      c2 = cl(g2),
      c3 = cl(sd),
      st = cl('#b3a690');
    const [, ax] = mk(w, h);
    ax.fillStyle = '#fff';
    ax.fillRect(0, 0, w, h);
    for (const [x, z, R] of foot) {
      const X = (x - GX) * q,
        Y = (z - GZ + 0.1) * q,
        k = R * 1.25 * q,
        e = ax.createRadialGradient(X, Y, k * 0.4, X, Y, k);
      e.addColorStop(0, `rgba(0,0,0,${R > 2 ? 0.34 : 0.2})`);
      e.addColorStop(1, 'rgba(0,0,0,0)');
      ax.fillStyle = e;
      ax.fillRect(X - k, Y - k, k * 2, k * 2);
    }
    const ao = ax.getImageData(0, 0, w, h).data;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const x = GX + (i + 0.5) / q,
          z = GZ + (j + 0.5) / q,
          l = land(x, z),
          d = roadD(x, z),
          p = (j * w + i) * 4;
        let k = mx(c1, c2, sm(0.5, 0.62, noise(x * 0.2 + c * 5, z * 0.2)));
        if (l < 1.3) k = mx(c3, k, sm(0.7, 1.1, l));
        if (l < -0.1) k = mx([150, 205, 190], k, sm(-1, -0.1, l));
        const rail = Math.abs(z - ZR);
        if (rail < 1.9) k = mx(st, k, sm(1.5, 1.9, rail));
        const A = ao[p] / 255;
        a[p] = k[0] * A;
        a[p + 1] = k[1] * mix(1, A, 0.95);
        a[p + 2] = k[2] * mix(1, A, 0.85);
        a[p + 3] = clamp(0.5 + d / 4) * 255;
      }
    const m = groundMat(a, w, h, [104, 76]);
    m.userData.road = rc;
    o.add(sheet(GX, GZ, 104, 76, small ? 100 : 130, small ? 72 : 95, H, m));
  }
  o.add(
    water(-0.55, -34, -30, 68, 66, 128, 128, land, {
      near: th === 'palm' ? '#7fe6dc' : '#7bdce0',
      far: th === 'palm' ? '#1fa3cf' : '#2f9fd0',
      s: 0.42,
      reach: 5,
    }),
  );
  o.add(fall(th));
  /* the ten circles and the dotted line between them */
  const stops = at.map((t, i) => {
    const [x, z] = on(t),
      R = i === REVIEW ? 2.15 : 1.86,
      g2 = new T.Group(),
      [cv, cx] = mk(256, 256),
      tx = new T.CanvasTexture(cv);
    tx.colorSpace = T.SRGBColorSpace;
    tx.anisotropy = 8;
    const [tg, e] = stone(s.shape, R, i === REVIEW),
      top = new T.Mesh(tg, new T.MeshLambertMaterial({ map: tx }));
    top.position.y = 0.29;
    top.receiveShadow = true;
    g2.add(top, e);
    const bl = blob(R * 2.9);
    bl.position.y = 0.03;
    g2.add(bl);
    g2.position.set(x, 0.02, z);
    o.add(g2);
    return { x, z, t, g: g2, cx, tx, R };
  });
  const dg = new T.CylinderGeometry(0.24, 0.27, 0.12, 12),
    dl = [];
  for (let i = 0; i < REVIEW; i++) {
    const a = at[i] + stops[i].R + 0.5,
      b = at[i + 1] - stops[i + 1].R - 0.5,
      m = Math.max(2, Math.round((b - a) / 0.92));
    for (let j = 0; j <= m; j++) dl.push([i, ...on(a + ((b - a) * j) / m), j]);
  }
  const dots = new T.InstancedMesh(dg, new T.MeshLambertMaterial({ color: '#fff' }), dl.length),
    dm = new T.Matrix4();
  dl.forEach((d, i) => dots.setMatrixAt(i, dm.makeTranslation(d[1], 0.07, d[2])));
  dots.receiveShadow = true;
  dots.frustumCulled = false;
  o.add(dots);
  const beam = new T.Mesh(
    new T.RingGeometry(0.86, 1, 44).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ color: '#ff8a34', transparent: true, depthWrite: false }),
  );
  beam.position.y = 0.09;
  o.add(beam);
  let leg = 0;
  const paint = (done) => {
    leg = Math.min(REVIEW - 1, Math.floor(done / LESSONS));
    stops.forEach((q, i) => {
      const n2 = i === REVIEW ? (done > CITY_LESSONS ? 1 : 0) : clamp(done - i * LESSONS, 0, LESSONS),
        full = i === REVIEW ? n2 === 1 : n2 === LESSONS,
        st = full ? 'done' : done >= i * LESSONS ? 'now' : 'far';
      face(q.cx, i, st, n2, s.shape);
      q.tx.needsUpdate = true;
      q.g.scale.y = st === 'far' ? 0.55 : 1;
    });
    dl.forEach((d, i) =>
      dots.setColorAt(
        i,
        new T.Color(
          done >= (d[0] + 1) * LESSONS
            ? '#ff8a34'
            : d[0] === leg
              ? '#ffffff'
              : '#c4a88a',
        ),
      ),
    );
    dots.instanceColor.needsUpdate = true;
    const k = stops[clamp(Math.floor(done / LESSONS), 0, REVIEW)];
    beam.position.x = k.x;
    beam.position.z = k.z;
    beam.visible = done >= 0 && done < CITY_DONE;
    beam.userData.R = k.R;
  };
  /* things that move */
  const mv = (g2, w, d) => {
    g2.traverse((m) => {
      m.castShadow = false;
    });
    const s2 = blob(w, d || w);
    o.add(g2, s2);
    return s2;
  };
  const tr = train(small ? 3 : 4);
  tr.scale.setScalar(0.95);
  mv(tr, 0.1);
  const ts = blob((small ? 3 : 4) * 4.9, 3.4);
  o.add(ts);
  const bo = [0, 1].map((i) => {
    const b = train(0, true);
    b.position.set((i ? -4 : 9) * mir, -0.5, i ? 29.4 : 28);
    b.rotation.y = i ? 0.5 : -0.35;
    b.scale.setScalar(0.8);
    b.traverse((m) => {
      m.castShadow = false;
    });
    o.add(b);
    return b;
  });
  /* People stroll around the dots between two stops: up one side of the road, a short rest,
     and back down the other side. Two friends on one loop always stay half a loop apart. */
  const LANE = 1.02,
    clear = ([x, z]) => stops.every((q) => Math.hypot(q.x - x, q.z - z) > q.R + 0.6);
  const loops = (small ? [0, 2, 4] : [0, 1, 3, 4]).map((g2, n) => {
    const mid = (at[g2] + at[g2 + 1]) / 2,
      bend = (v) => Math.sign(v) * Math.sqrt(Math.abs(v)),
      path = (half) =>
        Array.from({ length: 121 }, (_, i) => {
          const a = (i / 120) * PI * 2,
            [x, z, b] = on(mid + half * bend(Math.cos(a))),
            e = LANE * bend(Math.sin(a));
          return [x + Math.cos(b) * e, z - Math.sin(b) * e];
        }),
      D = [0];
    let half = (at[1] - at[0]) / 2 - 2.5;
    while (half > 1.4 && !path(half).every(clear)) half -= 0.2; // never over a stepping stone
    const P = path(half);
    for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const len = D.at(-1),
      find = (d) => {
        d = ((d % len) + len) % len;
        let i = 1;
        while (i < 120 && D[i] < d) i++;
        const k = (d - D[i - 1]) / (D[i] - D[i - 1] || 1);
        return [mix(P[i - 1][0], P[i][0], k), mix(P[i - 1][1], P[i][1], k), i - 1 + k];
      },
      /* the same place, but right at the edge of the road */
      edge = (i) => {
        const a = (i / 120) * PI * 2,
          [x, z, b] = on(mid + half * bend(Math.cos(a))),
          e = Math.sin(a) >= 0 ? 1.8 : -1.8;
        return [x + Math.cos(b) * e, z - Math.sin(b) * e];
      };
    return { marks: [on(mid - half), on(mid), on(mid + half)], edge, find, len, time: n * 3.1, back: 0, who: n % 2 || small ? [0] : [0, 0.5], dir: n % 2 ? -1 : 1 };
  });
  const LOOKS = [
    ['#e2452f', '#2b1c16'],
    ['#3b7fb8', '#4a2f20'],
    ['#f0b43c', '#2b1c16'],
    ['#8a6bb0', '#9a9490'],
    ['#2f9a86', '#3a241a'],
    ['#f08fae', '#2b1c16'],
  ];
  const ppl = loops.flatMap((l) => l.who.map((part) => ({ l, part }))).map((q, i) => {
    const g2 = folk(...LOOKS[i % 6], i);
    g2.scale.setScalar(0.98 + hash(i, 2) * 0.12);
    return { ...q, g: g2, s: mv(g2, 1.15), new: true };
  });
  const T0 = c * 7;
  /* the side quests stand over their buildings */
  const TALL = { t: 4.5, w: 6, l: 7.9, s: 4.3, m: 5.2 },
    spots = homes.map((l) => [l[1], TALL[l[0]] ?? 5.4, l[2] - (l[0] === 'm' ? 5 : 3.4)]);
  return {
    o,
    on,
    at,
    stops,
    spots,
    people: ppl.map((q) => q.g.position),
    blocks: foot,
    mir,
    LEN,
    paint,
    step(t, dt, guest) {
      const X = (((t + T0) * 7.5) % 150) - 70;
      tr.position.set(X, 0.5, ZR);
      ts.position.set(X - (small ? 4.3 : 6.4), 0.6, ZR + 0.35);
      bo.forEach((b, i) => {
        b.position.y = -0.48 + Math.sin(t * 1.3 + i * 2) * 0.06;
        b.rotation.z = Math.sin(t * 1.1 + i) * 0.035;
      });
      const pu = (t * 0.55) % 1;
      beam.scale.setScalar(beam.userData.R * (1.05 + pu * 0.55));
      beam.material.opacity = 0.9 * (1 - pu);
      dl.forEach((d, i) => {
        if (d[0] !== leg) return;
        const w = Math.max(0, Math.sin(t * 4 - d[4] * 0.75));
        dots.setMatrixAt(
          i,
          dm.makeScale(1 + w * 0.28, 1 + w * 1.2, 1 + w * 0.28).setPosition(d[1], 0.07 + w * 0.12, d[2]),
        );
      });
      dots.instanceMatrix.needsUpdate = true;
      /* half a loop: a rest of 1.6 seconds, then a walk that starts and stops softly */
      for (const l of loops) {
        const near = guest && l.marks.some((m) => Math.hypot(guest.x - m[0], guest.z - m[1]) < 5.6);
        l.back += clamp((near ? 1 : 0) - l.back, -dt, dt * 1.8); // make room for Mochi
        if (l.back < 0.05) l.time += dt;
      }
      for (const q of ppl) {
        const { l } = q,
          walk = l.len / 2 / 1.05,
          turn = 1.6 + walk,
          n = Math.floor(l.time / turn),
          u = Math.max(0, l.time - n * turn - 1.6) / walk,
          soft = 0.12,
          e = u < soft ? (u * u) / (2 * soft) : u > 1 - soft ? 1 - soft - ((1 - u) * (1 - u)) / (2 * soft) : u - soft / 2,
          d = l.dir * l.len * (n / 2 + e / (1 - soft) / 2 + q.part),
          [x, z, place] = l.find(d),
          [x2, z2] = l.find(d + 0.35 * l.dir),
          on2 = u > 0 && u < 1 && l.back < 0.05 ? Math.min(1, u * 9, (1 - u) * 9) : 0;
        let X2 = x,
          Z2 = z;
        if (l.back > 0) {
          const [ex, ez] = l.edge(place),
            k = l.back * l.back * (3 - 2 * l.back);
          X2 = mix(x, ex, k);
          Z2 = mix(z, ez, k);
        }
        const foot2 = d * 3.4;
        q.g.position.set(X2, Math.abs(Math.sin(foot2)) * 0.06 * on2, Z2);
        q.s.position.set(X2, 0.06, Z2);
        const ta = Math.atan2(x2 - x, z2 - z),
          df = ((((ta - q.g.rotation.y + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI;
        q.g.rotation.y += q.new ? df : df * (1 - Math.exp(-dt * 6));
        q.new = false;
        q.g.rotation.z = Math.sin(foot2) * 0.035 * on2;
      }
    },
  };
}
/* grass and flowers */
const blade = (cols, n, f) =>
  one((k) => {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        l = 0.2 + hash(i, n) * 0.14,
        G = new T.BufferGeometry(),
        s = 0.055;
      G.setAttribute(
        'position',
        new T.Float32BufferAttribute([-s, 0, 0, s, 0, 0, Math.cos(a) * 0.13, l, Math.sin(a) * 0.13], 3),
      );
      G.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
      k.geo('blade', cols[i % cols.length], G, Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1);
    }
    if (f)
      for (let i = 0; i < 3; i++)
        k.geo(
          'blade',
          f,
          new T.CircleGeometry(0.09, 6).rotateX(-1.1),
          Math.cos(i * 2.1) * 0.15,
          0.24 + i * 0.03,
          Math.sin(i * 2.1) * 0.15,
        );
  });
for (const [k, c] of Object.entries({
  green: ['#4aa03c', '#5cb345'],
  pink: ['#5aae44', '#6dbd4c'],
  palm: ['#46a23c', '#5cb345'],
  fall: ['#a08f34', '#b8a33c'],
  snow: ['#b7cbd6', '#cfdfe9'],
}))
  PLANT['tuft-' + k] = blade(c, 5);
['#ffffff', '#ffcf3d', '#ff8fb0'].forEach(
  (c, i) => (PLANT['flower-' + i] = blade(['#4aa03c', '#5cb345'], 3, c)),
);

export { town };
