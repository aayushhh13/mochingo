/* Where everything in a town stands: the road, the ten stops and the buildings. Only numbers
   here, no drawing, so the tests can check every city. Used by town.js.

   r: the road · c: how round its corners are · x: side paths
   h: [kind, x, street z] with s station, m landmark, t stall, w tower, 0 to 4 houses
   keep: [x, z, radius] of things that only this city has (drawn in plans.js) */
import { CITIES } from '../data/cities.js';
import { QUEST_AT, REVIEW, STOPS } from '../data/path.js';

/* three street plans, each also used as a mirror image */
const SHARED = [
  {
    r: [[-12.4, -15], [12.6, -15], [12.6, -0.6], [-12.4, -0.6], [-12.4, 14], [8.6, 14]],
    c: 4,
    h: [['s', -12.4, -15], [0, -5.4, -15], [1, 3.6, -15], ['w', 11.4, -15.6], [2, 5.6, -0.6], ['t', -1.2, -0.6], [3, -6.9, -0.6], [4, -5.6, 14], ['t', 1, 14], ['m', 8.6, 14]],
  },
  {
    r: [[-13, -15], [-1, -15], [-1, -3], [13, -3], [13, 14], [-7.6, 14]],
    c: 4,
    h: [['s', -13, -15], [1, -6.4, -15], ['w', 5, -13.4], [3, 8, -3], [0, -8.2, -0.3], ['t', -13.8, 1.2], [2, 6.4, 14], ['t', 0.4, 14], ['m', -7.6, 14], [4, 15.8, -14.5]],
    x: [[[-8.2, -0.2], [-3.5, -0.2], [-1, -3]], [[15.8, -14.5], [13, -3]]],
  },
  {
    r: [[-12.6, -15], [4, -15], [13.4, -14.6], [13.6, -8.5], [3, -5.5], [-5, -1], [-13, -0.4], [-13, 14], [8.6, 14]],
    c: 4.5,
    h: [['s', -12.6, -15], [0, -5.2, -15], [1, 3.4, -15], [3, 11.2, -15], [2, -7.6, -0.9], ['t', 2.6, 4.2], ['t', 10, 4.2], [4, -4.4, 14], ['m', 8.6, 14]],
    x: [[[11, 4.6], [2.6, 4.6], [-4, -1.4]]],
  },
];

/* cities with streets of their own */
const OWN = {
  // a loop around the cape, ending at the monument in the middle
  Wakkanai: {
    r: [[-12, -14.5], [9, -15], [13.4, -9], [12.6, 7], [6, 13.8], [-6, 14], [-12.6, 8], [-10.5, 0.5], [-0.5, -1.6]],
    c: 5,
    h: [['s', -11.5, -14.8], [0, -3.6, -15], ['t', 3.4, -15], ['m', 0.4, -1.4], [3, 7, 13.4], ['t', -0.6, 14], [1, -6.8, 14]],
    keep: [[-15, 1.5, 1.2], [15.8, -3, 1.2], [16.4, 1.2, 1], [6.6, 3.2, 1]],
  },
  // square blocks: the road closes in on the tower
  Tokyo: {
    r: [[-12.6, -15], [12.8, -15], [12.8, 13.6], [-11.8, 13.6], [-11.8, -2.6], [4.4, -2.6]],
    c: 2,
    dry: true,
    pond: false,
    h: [['s', -12, -15], ['w', -4.8, -15], ['w', 1.4, -15.4], [4, 7.6, -15], ['m', 4.6, -2.8], [3, -6.4, -2.6], ['t', 9.4, 13.6], [0, 4.8, 13.6], ['t', -5, 13.6]],
    keep: [[-17.6, -14, 2.6], [18, -12.5, 2.6], [-17.8, -4.6, 2.6], [18.2, -1.5, 2.6], [-17.4, 6, 2.6], [18, 9.5, 2.6], [-1.2, 6.4, 2.6]],
  },
  // a mountain road with hot springs in the bends
  Nagano: {
    r: [[-12.4, -15], [9.4, -14.4], [12.6, -9.6], [4, -5.6], [-8.6, -3.4], [-12.4, 1.2], [-6, 5], [6, 4], [12.4, 8], [9.6, 14], [-3, 14.2]],
    c: 6,
    pond: false,
    h: [['s', -12, -15], [1, -4.6, -14.9], ['t', 2.6, -14.7], [3, 8.8, 13.9], ['t', -3.4, -4.2], [2, 4.6, 4], [0, 4.2, 14.2], ['m', -4.6, 14.2]],
    keep: [[8.2, -2.4, 2.9], [-13.2, 7.4, 2.4], [15.8, 1.8, 2.3]],
  },
  // the road runs down between rows of tea
  Shizuoka: {
    r: [[-13, -15], [-3, -15], [2.8, -10], [12.6, -8], [12.8, -0.6], [3.6, 2.6], [-7, 1], [-13, 5.6], [-10, 14], [7, 14]],
    c: 5,
    pond: false,
    h: [['s', -12.4, -15], [1, -5, -15], [3, 8.4, -8.2], ['t', 1.6, -9.4], [0, -5.4, 1.2], ['m', 7.2, 14], ['t', -3.8, 14]],
  },
  // night food stalls along the river road
  Fukuoka: {
    r: [[-12.6, -15], [12.4, -14.6], [13, -4], [-4, -3], [-12.8, 0], [-12.8, 7], [-2, 8], [12.6, 10], [11, 15], [0, 15]],
    c: 4,
    pond: false,
    h: [['s', -12.6, -15], ['w', -4, -15], ['t', 2.4, -15], [2, 8.4, -14.8], ['t', 9, -3.4], ['t', 3.6, -3.2], [4, -3, -2.8], ['t', -8, 7.4], ['m', 3.6, 8.6]],
  },
};

export const RW = 1.95; // half the width of the road
export const RAIL = -24.6; // the railway behind the town
export const STONE = 1.64; // the stepping stone of a stop
export const STAR = 1.95; // the one of the city review
export const BIG = ['Tokyo', 'Osaka', 'Fukuoka', 'Nagoya', 'Sapporo'];

/* The ground a building covers, measured on the models: [left, right, back, front] from its middle */
const SIZE = {
  s: [-2.9, 2.9, -1.7, 2.1], l: [-4.1, 2.3, -2.3, 2.3], t: [-1.9, 1.9, -0.8, 1.3], w: [-1.8, 2.1, -1.5, 2],
  0: [-3.2, 3.2, -2.3, 3.2], 1: [-3.5, 4.4, -2.3, 3], 2: [-3.2, 4.7, -2.3, 4.5], 3: [-2.5, 3.3, -1.9, 2.9], 4: [-3.1, 3.7, -2.3, 3.1],
  cape: [-2.8, 2.8, -2.8, 2.8], penguin: [-3.5, 3.5, -3.5, 3.5], crane: [-3.7, 4.1, -2.7, 2.6], clock: [-2.9, 2.9, -2, 2],
  brick: [-3.9, 3.9, -2.7, 3.5], apple: [-3.3, 3.3, -2.2, 2.2], kanto: [-2.9, 2.9, -1.2, 1.2], kettle: [-2.8, 3.9, -2.9, 2.9],
  tanabata: [-3.2, 3.2, -1.4, 1.3], rice: [-3.5, 3.3, -2.4, 2.9], bridge: [-3.6, 3.7, -3.4, 2.3], tower: [-2, 2, -2, 2],
  onsen: [-3.5, 3.7, -2.8, 2.7], fuji: [-3.7, 3.7, -4.9, 3.6], castle: [-3.6, 3.6, -3.6, 3.6], lantern: [-3.1, 3.4, -2.2, 2.3],
  pagoda: [-1.6, 1.6, -1.6, 2], osaka: [-2.2, 2.2, -2.2, 2.2], udon: [-3.4, 3.3, -3.3, 3.3], dogo: [-3.4, 3.4, -2.3, 2.3],
  torii: [-3.7, 3.7, -2.7, 2.7], gate: [-2.8, 2.8, -1.4, 2.1], volcano: [-4.3, 4.2, -4.6, 3.5], shuri: [-4.1, 4.1, -1.8, 1.8],
};
const TALL = { s: 4.5, l: 8, t: 3, w: 9, m: 6 };

export function round(p, r) {
  const o = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]];
    const u = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const v = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const e = Math.min(r, u * 0.48, v * 0.48);
    const s = [b[0] + ((a[0] - b[0]) / u) * e, b[1] + ((a[1] - b[1]) / u) * e];
    const t = [b[0] + ((c[0] - b[0]) / v) * e, b[1] + ((c[1] - b[1]) / v) * e];
    for (let j = 0; j <= 8; j++) {
      const k = j / 8;
      o.push([0, 1].map((q) => (1 - k) ** 2 * s[q] + 2 * k * (1 - k) * b[q] + k * k * t[q]));
    }
  }
  o.push(p.at(-1));
  return o;
}

/* Distance from a point to a line */
export const segd = (x, z, a, b) => {
  const u = b[0] - a[0];
  const v = b[1] - a[1];
  const t = Math.min(1, Math.max(0, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1)));
  return Math.hypot(x - a[0] - u * t, z - a[1] - v * t);
};
const toLine = (x, z, line) => {
  let d = 1e9;
  for (let i = 1; i < line.length; i++) d = Math.min(d, segd(x, z, line[i - 1], line[i]));
  return d;
};
/* Distance from a point to a box [left, right, back, front], 0 inside it */
export const toBox = (x, z, [l, r, b, f]) => Math.hypot(Math.max(l - x, 0, x - r), Math.max(b - z, 0, z - f));
export const boxToLine = ([l, r, b, f], line) => {
  let d = 1e9;
  const n = 6;
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= n; j++) d = Math.min(d, toLine(l + ((r - l) * i) / n, b + ((f - b) * j) / n, line));
  return d;
};
const apart = (a, b) => Math.max(a[0] - b[1], b[0] - a[1], a[2] - b[3], b[2] - a[3]);

/* Each side quest gets a building that fits it, spread along the road in the order they open:
   [kind, x, z, { sign, art }] */
function settle(quests, lots, big, where, at) {
  const num = (l) => typeof l[0] === 'number';
  const fits = ([k]) => (l) =>
    k === 'stall' ? l[0] === 't' || (l[0] === 'w' && !big)
    : k === 'station' ? l[0] === 's'
    : k === 'mark' ? l[0] === 'm'
    : k === 'tower' ? l[0] === 'w' || (num(l) && !lots.some((o) => o[0] === 'w'))
    : num(l);
  const goal = QUEST_AT.map((i) => at[i]);
  const lists = quests.map((q) => lots.filter(fits(q)));
  let best = 1e9;
  let pick = null;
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

const cache = new Map();

/* The whole plan of one city. Every building is moved, as little as possible, until it is clear
   of the road, the stops, the railway, the water and its neighbours. */
export function streets(c) {
  if (!cache.has(c)) {
    let plan = layout(c, []);
    for (let i = 0; plan.homes.includes(undefined) && i < 6; i++) plan = layout(c, plan.full);
    cache.set(c, plan);
  }
  return cache.get(c);
}

function layout(c, full) {
  const city = CITIES[c];
  const own = OWN[city.name];
  const plan = own || SHARED[c % 3];
  const mir = !own && c % 6 > 2 ? -1 : 1;
  const wet = plan.pond !== false;
  const big = BIG.includes(city.name);
  const flip = (p) => [p[0] * mir, p[1]];
  const road = round(plan.r, plan.c).map(flip);
  const side = (plan.x || []).map((p) => round(p, 1.5).map(flip));
  const along = [0];
  for (let i = 1; i < road.length; i++) along.push(along[i - 1] + Math.hypot(road[i][0] - road[i - 1][0], road[i][1] - road[i - 1][1]));
  const length = along.at(-1);
  /* the place and the direction after walking t along the road */
  const on = (t) => {
    let i = 1;
    while (i < road.length - 1 && along[i] < t) i++;
    const k = Math.min(1, Math.max(0, (t - along[i - 1]) / (along[i] - along[i - 1])));
    const [a, b] = [road[i - 1], road[i]];
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[0] - a[0], b[1] - a[1])];
  };
  const at = Array.from({ length: STOPS }, (_, i) => 1.8 + ((length - 1.8) * i) / REVIEW);
  const stops = at.map((t, i) => [...on(t).slice(0, 2), i === REVIEW ? STAR : STONE]);
  const lots = plan.h.filter((l) => !full.includes(l)).map((l) => [l[0], l[1] * mir, l[2], undefined, l]);
  const homes = settle(city.quests, lots, big, (l) => {
    let best = 1e9;
    let t = 0;
    road.forEach((p, i) => {
      const d = Math.hypot(p[0] - l[1], p[1] - l[2]);
      if (d < best) [best, t] = [d, along[i]];
    });
    return t;
  }, at);
  const keep = (plan.keep || []).map(([x, z, r]) => [x * mir, z, r]);
  const pond = [-6.4 * mir, 20.6];

  const clear = (box, others) =>
    box[2] >= -23 && box[3] < 18 &&
    (plan.dry ? box[0] > -21 && box[1] < 21 : (mir > 0 ? box[0] : -box[1]) > -15.9 && (mir > 0 ? box[1] : -box[0]) < 21) &&
    (!wet || toBox(...pond, box) > 3.4) &&
    others.every((o) => apart(o, box) > 0.35) &&
    keep.every(([x, z, r]) => toBox(x, z, box) > r) &&
    stops.every(([x, z, r]) => toBox(x, z, box) > r * 1.18 + 0.15) &&
    boxToLine(box, road) > RW + 0.2;
  /* a building must not stand between the camera and a stop */
  const hidden = (box, h) => stops.filter(([x, z]) => x > box[0] - 0.8 && x < box[1] + 0.8 && z < box[2] && box[2] - z < h * 1.15).length;

  const placed = [];
  const order = { s: 0, m: 1, l: 2, w: 4, t: 5 };
  for (const lot of [...lots].sort((a, b) => (order[a[0]] ?? 3) - (order[b[0]] ?? 3))) {
    const [kind, x, z, shop] = lot;
    const booth = kind === 't' || (kind === 'w' && !big && !(shop && shop.text === 'ホテル'));
    const size = SIZE[kind === 'm' ? city.mark : booth ? 't' : kind];
    const back = RW + 0.25 + size[3]; // the front of the building is at the edge of the road
    let best = null;
    for (let dx = -8; dx <= 8; dx += 0.4)
      for (let dz = -6; dz <= 8; dz += 0.4) {
        const [px, pz] = [x + dx, z - back + dz];
        const box = [px + size[0], px + size[1], pz + size[2], pz + size[3]];
        const cost = Math.abs(dx) + Math.abs(dz) * 1.1;
        if ((best && cost >= best.cost) || !clear(box, placed.map((b) => b.box))) continue;
        const full = cost + hidden(box, TALL[booth ? 't' : kind] || 5.5) * 3;
        if (!best || full < best.cost) best = { cost: full, x: px, z: pz, box };
      }
    if (best) placed.push({ lot, kind: booth ? 't' : kind, x: best.x, z: best.z, box: best.box, shop });
  }
  const homeOf = homes.map((l) => placed.find((b) => b.lot === l));
  /* a short path from each door to the road */
  const doors = placed.filter((b) => b.kind !== 't').map(({ x, box }) => {
    const door = [x, box[3] - 0.6];
    let [best, near] = [1e9, door];
    for (let t = 0; t <= length; t += 0.4) {
      const p = on(t);
      const d = Math.hypot(p[0] - door[0], (p[1] - door[1]) * (p[1] > door[1] ? 1 : 3)); // doors look south
      if (d < best) [best, near] = [d, [p[0], p[1]]];
    }
    return best < 7 ? [door, near] : null;
  }).filter(Boolean);
  const missing = homes.filter((_, i) => !homeOf[i]).map((l) => l[4]);
  return { full: [...full, ...missing], dry: Boolean(plan.dry), mir, wet, big, road, side, doors, along, length, on, at, stops, placed, homes: homeOf, keep };
}
