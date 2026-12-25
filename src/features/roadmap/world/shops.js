/* The figures on the roofs of the side quest shops, so you can see from outside what is inside.
   Each one is about 1.6 wide and stands on y = 0, facing the street. */
import * as T from 'three';
import { PI, gable, lantern } from './art.js';

const INK = '#2b1710';
const eyes = (k, y, z, gap = 0.2, r = 0.07) => {
  for (const s of [-1, 1]) k.ball('gloss', INK, s * gap, y, z, r, r * 1.2, r * 0.7);
};
const cone = (k, col, x, y, z, r, h, rot = [0, 0, 0], n = 16) => k.geo('gloss', col, new T.ConeGeometry(r, h, n), x, y, z, rot);
const disc = (k, col, x, y, z, r, d = 0.12) => k.geo('gloss', col, new T.CylinderGeometry(r, r, d, 26), x, y, z, [PI / 2, 0, 0]);
const ring = (k, col, x, y, z, r, t, rot) => k.geo('gloss', col, new T.TorusGeometry(r, t, 8, 26), x, y, z, rot);
const flat = (k, col, points, z = 0, d = 0.24) => {
  const s = new T.Shape(points.map((p) => new T.Vector2(...p)));
  k.geo('gloss', col, new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), 0, 0, z - d / 2);
};
const starry = (R, r, cy, n = 5) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = PI / 2 + (i * PI) / n;
    return [Math.cos(a) * (i % 2 ? r : R), cy + Math.sin(a) * (i % 2 ? r : R)];
  });
const steam = (k, y) => {
  for (const x of [-0.3, 0.05, 0.4]) k.ball('cloud', '#ffffff', x, y + Math.abs(x) * 0.5, 0, 0.17, 0.27, 0.15);
};
/* an animal's head */
const head = (k, col, snout, ear) => {
  k.ball('gloss', col, 0, 0.75, 0, 0.75, 0.66, 0.6);
  k.ball('gloss', snout, 0, 0.55, 0.42, 0.36, 0.27, 0.26);
  k.ball('gloss', INK, 0, 0.64, 0.67, 0.09, 0.07, 0.06);
  eyes(k, 0.88, 0.53, 0.29, 0.08);
  for (const s of [-1, 1]) ear(s);
};
const bowl = (k, col, fill) => {
  k.lathe('gloss', col, [[0, 0], [0.42, 0], [0.42, 0.12], [0.75, 0.4], [0.92, 0.85], [0.84, 0.85], [0, 0.72]], 0, 0, 0);
  k.geo('gloss', fill, new T.CircleGeometry(0.85, 26).rotateX(-PI / 2), 0, 0.8, 0);
};
const roll = (k, x, y, z, top) => {
  k.ball('plaster', '#ffffff', x, y, z, 0.42, 0.24, 0.3);
  k.ball('gloss', top, x, y + 0.2, z, 0.47, 0.14, 0.31);
};
const bird = (k, col) => {
  flat(k, col, [[-0.95, 0.95], [-0.15, 0.5], [0, 0.15], [0.15, 0.5], [0.95, 0.95], [0.3, 0.72], [0, 0.95], [-0.3, 0.72]], 0, 0.16);
  k.beam('gloss', col, [0.1, 0.4, 0.05], [0.72, 1.4, 0.1], 0.13);
  cone(k, '#e2452f', 0.85, 1.36, 0.1, 0.1, 0.36, [0, 0, -1.9], 6);
  k.beam('gloss', col, [-0.1, 0.4, 0], [-0.62, 1.32, 0], 0.13);
};

const FIGURE = {
  crab(k) {
    k.ball('gloss', '#e8452e', 0, 0.55, 0, 0.72, 0.46, 0.45);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) k.beam('gloss', '#e8452e', [s * 0.55, 0.5 - i * 0.1, 0.1], [s * (1.12 - i * 0.12), 0.22 - i * 0.1, 0.2], 0.1);
      k.beam('gloss', '#e8452e', [s * 0.6, 0.7, 0], [s * 1, 1.08, 0.1], 0.14);
      k.ball('gloss', '#e8452e', s * 1.02, 1.3, 0.1, 0.27, 0.34, 0.2);
      k.ball('gloss', '#ffffff', s * 0.24, 1.08, 0.2, 0.14);
      k.ball('gloss', INK, s * 0.24, 1.08, 0.32, 0.07);
    }
  },
  fish(k) {
    k.ball('gloss', '#4f9bd0', -0.1, 0.65, 0, 0.8, 0.42, 0.28);
    flat(k, '#2f77b0', [[0.55, 0.65], [1.1, 1.1], [1.02, 0.65], [1.1, 0.2]]);
    flat(k, '#2f77b0', [[-0.3, 1], [0.25, 1.32], [0.3, 0.95]]);
    k.ball('gloss', '#ffffff', -0.55, 0.75, 0.2, 0.13);
    k.ball('gloss', INK, -0.57, 0.75, 0.31, 0.07);
  },
  squid(k) {
    cone(k, '#f3e3e4', 0, 1.2, 0, 0.5, 0.75);
    k.cyl('gloss', '#fbeff0', 0, 0.35, 0, 0.36, 0.33, 0.6, 18);
    for (let i = 0; i < 6; i++) k.beam('gloss', '#f0c9cd', [-0.3 + i * 0.12, 0.4, 0.1], [-0.6 + i * 0.24, 0, 0.2], 0.09);
    eyes(k, 0.62, 0.32, 0.17, 0.09);
  },
  octopus(k) {
    k.ball('gloss', '#e8503a', 0, 0.95, 0, 0.62, 0.58, 0.55);
    for (let i = 0; i < 7; i++) k.ball('gloss', '#e8503a', -0.72 + i * 0.24, 0.2, 0.15 + (i % 2) * 0.12, 0.17, 0.3, 0.17);
    k.geo('gloss', '#ffb199', new T.TorusGeometry(0.13, 0.06, 8, 16), 0, 0.72, 0.52);
    eyes(k, 1.02, 0.52, 0.23, 0.1);
    k.box('cloth', '#ffffff', 0, 1.3, 0, 1.08, 0.14, 0.98);
  },
  penguin(k) {
    k.ball('gloss', '#2d3a4a', 0, 0.7, 0, 0.56, 0.72, 0.48);
    k.ball('gloss', '#ffffff', 0, 0.6, 0.16, 0.42, 0.56, 0.38);
    k.ball('gloss', '#2d3a4a', 0, 1.4, 0, 0.42);
    k.ball('gloss', '#ffffff', 0, 1.34, 0.14, 0.31, 0.27, 0.3);
    eyes(k, 1.44, 0.42, 0.14, 0.06);
    cone(k, '#f39a34', 0, 1.3, 0.52, 0.11, 0.3, [PI / 2, 0, 0]);
    for (const s of [-1, 1]) k.ball('gloss', '#2d3a4a', s * 0.6, 0.85, 0, 0.12, 0.42, 0.22, [0, 0, s * 0.5]);
  },
  hat(k) {
    k.ball('gloss', '#d9482f', 0, 0.55, 0, 0.72, 0.8, 0.66);
    k.cyl('gloss', '#fff3e0', 0, 0.12, 0, 0.82, 0.82, 0.42, 22);
    k.ball('plaster', '#ffffff', 0, 1.42, 0, 0.26);
  },
  bowl(k) {
    bowl(k, '#d9482f', '#f2c873');
    k.ball('gloss', '#fff4d8', -0.3, 0.86, 0.2, 0.25, 0.1, 0.25);
    k.ball('gloss', '#ff9a34', -0.3, 0.93, 0.2, 0.12, 0.07, 0.12);
    k.box('gloss', '#35543a', 0.42, 0.75, -0.25, 0.42, 0.55, 0.06);
    for (const s of [0, 0.16]) k.beam('wood', '#8a4f28', [0.05 + s, 0.85, 0.2], [0.95 + s, 1.65, -0.1], 0.07);
    steam(k, 1.2);
  },
  rice(k) {
    bowl(k, '#3b7fb8', '#ffffff');
    k.ball('plaster', '#ffffff', 0, 0.86, 0, 0.74, 0.46, 0.7);
    k.ball('gloss', '#e2452f', 0, 1.27, 0.12, 0.16);
  },
  cup(k) {
    k.cyl('gloss', '#7a9d5b', 0, 0, 0, 0.6, 0.48, 1, 26);
    k.cyl('gloss', '#f4ecd8', 0, 0.42, 0, 0.58, 0.55, 0.16, 26);
    k.geo('gloss', '#b9d66b', new T.CircleGeometry(0.54, 26).rotateX(-PI / 2), 0, 1.02, 0);
    steam(k, 1.3);
  },
  cake(k) {
    k.cyl('gloss', '#fff4e2', 0, 0, 0, 0.8, 0.8, 0.62, 28);
    k.cyl('gloss', '#ff9db3', 0, 0.5, 0, 0.83, 0.83, 0.2, 28);
    for (let i = 0; i < 6; i++) k.ball('gloss', '#e2352f', Math.cos(i * 1.05) * 0.58, 0.8, Math.sin(i * 1.05) * 0.58, 0.14, 0.17, 0.14);
    k.cyl('gloss', '#7ec8e3', 0, 0.7, 0, 0.07, 0.07, 0.5, 8);
    k.ball('glow', '#ffd257', 0, 1.32, 0, 0.1, 0.17, 0.1);
  },
  crane: (k) => bird(k, '#fffaf4'),
  snowman(k) {
    k.ball('plaster', '#ffffff', 0, 0.45, 0, 0.62, 0.52, 0.56);
    k.ball('plaster', '#ffffff', 0, 1.2, 0, 0.43);
    cone(k, '#f39a34', 0, 1.18, 0.5, 0.08, 0.34, [PI / 2, 0, 0]);
    eyes(k, 1.32, 0.38, 0.15, 0.06);
    k.cyl('gloss', '#d9482f', 0, 0.82, 0, 0.43, 0.48, 0.16, 18);
    k.cyl('gloss', '#3b5f8a', 0, 1.52, 0, 0.27, 0.32, 0.36, 18);
  },
  star: (k) => flat(k, '#ffc93c', starry(0.95, 0.42, 0.85), 0, 0.3),
  badge(k) {
    disc(k, '#2f5a94', 0, 0.8, 0, 0.8, 0.16);
    flat(k, '#ffd257', starry(0.58, 0.26, 0.8), 0.14, 0.14);
  },
  apple(k) {
    for (const s of [-1, 1]) k.ball('gloss', '#e2352f', s * 0.24, 0.62, 0, 0.55, 0.62, 0.55);
    k.beam('wood', '#6b4128', [0, 1.1, 0], [0.12, 1.5, 0], 0.09);
    k.ball('leaf', '#6cb844', 0.4, 1.42, 0, 0.3, 0.08, 0.16, [0, 0, 0.4]);
  },
  orange(k) {
    k.ball('gloss', '#ff9a26', 0, 0.68, 0, 0.78, 0.66, 0.7);
    k.ball('leaf', '#5da53c', 0.24, 1.34, 0, 0.32, 0.08, 0.17, [0, 0, 0.3]);
    k.ball('leaf', '#6cb844', -0.2, 1.33, 0.05, 0.26, 0.08, 0.15, [0, 0, -0.3]);
  },
  lantern: (k) => lantern(k, 0, 0.85, 0, 2.5),
  post(k) {
    k.box('gloss', '#fffaf0', 0, 0.1, 0, 1.7, 1.15, 0.16);
    k.beam('gloss', '#e2452f', [-0.8, 1.2, 0.1], [0, 0.6, 0.12], 0.09);
    k.beam('gloss', '#e2452f', [0.8, 1.2, 0.1], [0, 0.6, 0.12], 0.09);
    disc(k, '#e2452f', 0, 0.62, 0.12, 0.2, 0.1);
  },
  dog(k) {
    head(k, '#e0a050', '#fff4e2', (s) => cone(k, '#c9843a', s * 0.48, 1.4, 0, 0.24, 0.46, [0, 0, -s * 0.25], 8));
  },
  cat(k) {
    head(k, '#f7efe6', '#ffffff', (s) => cone(k, s > 0 ? '#e79a4a' : '#5a4a44', s * 0.46, 1.4, 0, 0.27, 0.5, [0, 0, -s * 0.2], 4));
    for (const s of [-1, 1]) for (const y of [0.5, 0.62]) k.beam('gloss', '#8a6a55', [s * 0.35, y, 0.6], [s * 0.85, y + 0.04, 0.5], 0.035);
  },
  monkey(k) {
    head(k, '#8a5a3a', '#f3cfa8', (s) => k.ball('gloss', '#f3cfa8', s * 0.8, 0.82, 0, 0.2, 0.26, 0.12));
  },
  deer(k) {
    head(k, '#c98a4b', '#fff0d8', (s) => {
      k.ball('gloss', '#c98a4b', s * 0.82, 1, 0, 0.27, 0.13, 0.1, [0, 0, s * 0.4]);
      k.beam('wood', '#7a5236', [s * 0.25, 1.28, 0], [s * 0.55, 2, 0], 0.09);
      k.beam('wood', '#7a5236', [s * 0.38, 1.6, 0], [s * 0.18, 1.98, 0], 0.08);
    });
  },
  lion(k) {
    k.ball('gloss', '#c4502c', 0, 0.78, -0.12, 0.95, 0.88, 0.5);
    head(k, '#e8823f', '#ffd9a8', (s) => k.ball('gloss', '#c4502c', s * 0.62, 1.35, 0, 0.2));
  },
  skewer(k) {
    for (const x of [-0.45, 0, 0.45]) {
      k.beam('wood', '#c99a5e', [x, 0, 0], [x * 1.25, 1.75, 0], 0.07);
      k.cyl('gloss', '#e9c07c', x * 1.14, 0.45, 0, 0.19, 0.19, 1, 14, [0, 0, -x * 0.16]);
    }
  },
  dango(k) {
    k.beam('wood', '#c99a5e', [-0.75, 0.05, 0], [0.85, 1.65, 0], 0.08);
    ['#8fc06a', '#fff6e6', '#ff9db3'].forEach((c, i) => k.ball('gloss', c, -0.3 + i * 0.42, 0.5 + i * 0.42, 0, 0.32));
  },
  note(k) {
    for (const s of [-1, 1]) {
      k.ball('gloss', '#5d3f7a', s * 0.42 - 0.12, 0.25, 0, 0.28, 0.22, 0.18);
      k.beam('gloss', '#5d3f7a', [s * 0.42 + 0.1, 0.28, 0], [s * 0.42 + 0.1, 1.4 + s * 0.1, 0], 0.1);
    }
    k.beam('gloss', '#5d3f7a', [-0.36, 1.28, 0], [0.56, 1.48, 0], 0.22);
  },
  bell(k) {
    k.lathe('gloss', '#e8b23a', [[0, 1.3], [0.2, 1.26], [0.4, 1], [0.48, 0.5], [0.72, 0.2], [0.72, 0.1], [0, 0.1]].reverse(), 0, 0, 0);
    k.ball('gloss', '#8a5a2a', 0, 0.08, 0, 0.17);
    ring(k, '#8a5a2a', 0, 1.42, 0, 0.16, 0.05);
  },
  bottle(k) {
    k.lathe('gloss', '#3f7f5a', [[0, 0], [0.42, 0], [0.42, 0.9], [0.16, 1.3], [0.16, 1.7], [0, 1.7]], -0.2, 0, 0);
    k.cyl('gloss', '#fffaf0', -0.2, 0.28, 0, 0.435, 0.435, 0.5, 24);
    k.cyl('gloss', '#fffaf0', 0.55, 0, 0.1, 0.24, 0.17, 0.34, 18);
  },
  onigiri(k) {
    flat(k, '#ffffff', [[-0.82, 0.12], [-0.7, 0], [0.7, 0], [0.82, 0.12], [0.82, 0.3], [0.18, 1.38], [0, 1.45], [-0.18, 1.38], [-0.82, 0.3]], 0, 0.5);
    k.box('gloss', '#2c4030', 0, 0, 0, 0.62, 0.6, 0.56);
    eyes(k, 0.8, 0.27, 0.17, 0.06);
  },
  tofu(k) {
    k.box('gloss', '#3b7fb8', 0, 0, 0, 1.7, 0.16, 1);
    k.box('plaster', '#fffdf4', 0, 0.16, 0, 1.25, 0.72, 0.8);
    for (let i = 0; i < 5; i++) k.box('gloss', '#6cb844', -0.24 + i * 0.12, 0.88, (i % 2) * 0.14, 0.09, 0.08, 0.2);
  },
  umbrella(k) {
    k.geo('gloss', '#e2452f', new T.SphereGeometry(0.98, 16, 8, 0, PI * 2, 0, PI / 2), 0, 0.85, 0, [0, 0, 0], [1, 0.72, 1]);
    for (let i = 0; i < 8; i++) k.ball('gloss', '#e2452f', Math.cos((i * PI) / 4) * 0.84, 0.86, Math.sin((i * PI) / 4) * 0.84, 0.17, 0.06, 0.17);
    k.beam('wood', '#6b4128', [0, 0.1, 0], [0, 1.7, 0], 0.08);
    ring(k, '#6b4128', 0.14, 0.1, 0, 0.14, 0.04);
  },
  sushi(k) {
    k.box('wood', '#b9834f', 0, 0, 0, 2.1, 0.16, 0.85);
    roll(k, -0.5, 0.42, 0, '#ff7a4a');
    roll(k, 0.5, 0.42, 0, '#e2452f');
  },
  skis(k) {
    for (const s of [-1, 1]) {
      k.box('gloss', s > 0 ? '#e2452f' : '#3b7fb8', 0, 0, s * 0.05, 0.22, 1.95, 0.08, [0, 0, s * 0.38]);
      k.beam('paint', '#5a6470', [s * 0.75, 0, 0.12], [s * 0.62, 1.4, 0.12], 0.06);
    }
  },
  leaf(k) {
    for (const [x, a, c] of [[-0.35, 0.5, '#5da53c'], [0.35, -0.5, '#6cb844'], [0, 0, '#7cc752']]) k.ball('leaf', c, x, 1.02, x ? -0.05 : 0.08, 0.34, 0.55, 0.12, [0, 0, a]);
    k.ball('gloss', '#a9cf73', 0, 0.3, 0, 0.22, 0.42, 0.22);
  },
  train(k) {
    k.box('gloss', '#e2452f', -0.1, 0.25, 0, 1.6, 0.62, 0.62);
    k.box('gloss', '#fff4e2', -0.45, 0.85, 0, 0.72, 0.5, 0.62);
    k.cyl('gloss', '#3a2416', 0.45, 0.85, 0, 0.17, 0.12, 0.45, 14);
    k.geo('glow', '#ffe6a0', new T.PlaneGeometry(0.4, 0.26), -0.45, 1.12, 0.32);
    for (const x of [-0.6, 0, 0.55]) disc(k, '#3a2416', x, 0.24, 0.32, 0.24, 0.12);
    k.ball('cloud', '#ffffff', 0.6, 1.6, 0, 0.24);
  },
  wing(k) {
    k.ball('gloss', '#c9742c', -0.2, 0.95, 0, 0.62, 0.52, 0.42, [0, 0, 0.6]);
    k.beam('gloss', '#fff4e2', [0.1, 0.65, 0], [0.7, 0.18, 0], 0.18);
    for (const [x, y] of [[0.78, 0.22], [0.68, 0.08]]) k.ball('gloss', '#fff4e2', x, y, 0, 0.14);
  },
  gold(k) {
    for (const [x, y, r] of [[-0.35, 0.05, 0.12], [0.35, 0.1, -0.1], [0, 0.6, 0.05]]) k.box('gloss', '#f5c542', x, y, 0, 0.82, 0.62, 0.2, [0, 0, r]);
    flat(k, '#fff6c9', starry(0.3, 0.09, 1.5, 4), 0.1, 0.1);
  },
  helmet(k) {
    k.geo('gloss', '#3a4a66', new T.SphereGeometry(0.66, 20, 10, 0, PI * 2, 0, PI / 2), 0, 0.55, 0);
    k.cyl('gloss', '#c0392b', 0, 0.28, 0, 0.7, 0.92, 0.3, 22);
    flat(k, '#f5c542', [[-0.85, 1.75], [-0.62, 1.05], [0, 0.72], [0.62, 1.05], [0.85, 1.75], [0.36, 1.22], [0, 1.08], [-0.36, 1.22]], 0.62, 0.1);
  },
  kimono(k) {
    flat(k, '#d9527a', [[-0.45, 0], [0.45, 0], [0.42, 0.9], [1.02, 0.85], [1.02, 1.42], [0.3, 1.6], [-0.3, 1.6], [-1.02, 1.42], [-1.02, 0.85], [-0.42, 0.9]], 0, 0.22);
    k.box('gloss', '#f5c542', 0, 0.7, 0, 0.92, 0.3, 0.32);
    k.beam('gloss', '#ffffff', [-0.24, 1.58, 0.12], [0.08, 1, 0.14], 0.08);
    k.beam('gloss', '#ffffff', [0.24, 1.58, 0.12], [-0.04, 1.1, 0.12], 0.08);
  },
  book(k) {
    for (const s of [-1, 1]) {
      k.box('gloss', '#3b7fb8', s * 0.5, 0.12, -0.06, 0.98, 1.26, 0.09, [0, -s * 0.35, 0]);
      k.box('gloss', '#fffaf0', s * 0.47, 0.18, 0.03, 0.86, 1.14, 0.1, [0, -s * 0.35, 0]);
    }
  },
  fan(k) {
    const arc = (R, r) => [...Array(13)].map((_, i) => [Math.cos((i / 12) * 2.4 + 0.37) * R, 0.15 + Math.sin((i / 12) * 2.4 + 0.37) * R]).concat([...Array(13)].map((_, i) => [Math.cos(2.77 - (i / 12) * 2.4) * r, 0.15 + Math.sin(2.77 - (i / 12) * 2.4) * r]));
    flat(k, '#fff4e2', arc(1.3, 0.5), 0, 0.12);
    disc(k, '#e2452f', 0, 1.05, 0.08, 0.3, 0.06);
    for (const a of [0.45, 1, 1.57, 2.14, 2.69]) k.beam('wood', '#8a4f28', [0, 0.15, 0], [Math.cos(a) * 0.55, 0.15 + Math.sin(a) * 0.55, 0], 0.06);
  },
  boat(k) {
    flat(k, '#ffffff', [[-1, 0.62], [-0.72, 0.05], [0.72, 0.05], [1.05, 0.62]], 0, 0.6);
    k.box('gloss', '#3b7fb8', 0, 0.02, 0, 1.42, 0.14, 0.64);
    k.box('gloss', '#fff4e2', -0.08, 0.62, 0, 1.05, 0.38, 0.46);
    k.cyl('gloss', '#e2452f', 0.1, 0.98, 0, 0.17, 0.17, 0.5, 16);
  },
  pine(k) {
    k.beam('wood', '#7d5638', [-0.15, 0, 0], [0.12, 1, 0], 0.17);
    for (const [x, y, r] of [[-0.45, 0.8, 0.5], [0.5, 1.05, 0.46], [0.02, 1.45, 0.55]]) k.ball('leaf', '#3f8a4a', x, y, 0, r, r * 0.45, 0.4);
  },
  scroll(k) {
    k.box('gloss', '#fffaf0', 0, 0.12, 0, 0.82, 1.4, 0.08);
    for (const y of [0.05, 1.5]) k.beam('wood', '#8a4f28', [-0.6, y, 0], [0.6, y, 0], 0.16);
    for (let i = 0; i < 3; i++) k.box('gloss', INK, 0.22 - i * 0.22, 0.45 + i * 0.1, 0.05, 0.08, 0.75 - i * 0.12, 0.03);
  },
  pancake(k) {
    k.cyl('gloss', '#4a4038', 0, 0, 0, 1, 0.9, 0.16, 28);
    k.cyl('gloss', '#e0a050', 0, 0.16, 0, 0.8, 0.8, 0.3, 28);
    k.cyl('gloss', '#8a3f22', 0, 0.44, 0, 0.72, 0.74, 0.06, 28);
    for (let i = 0; i < 4; i++) k.box('gloss', '#fff6dc', 0, 0.5, -0.42 + i * 0.28, 1.1, 0.05, 0.07);
    k.ball('gloss', '#6cb844', 0.2, 0.56, 0.2, 0.16, 0.06, 0.16);
  },
  cross(k) {
    disc(k, '#ffffff', 0, 0.8, 0, 0.82, 0.16);
    k.box('gloss', '#2f9a5e', 0, 0.62, 0.12, 1.1, 0.36, 0.12);
    k.box('gloss', '#2f9a5e', 0, 0.25, 0.12, 0.36, 1.1, 0.12);
  },
  potato(k) {
    k.ball('gloss', '#8a3f7a', 0, 0.72, 0, 0.88, 0.42, 0.42, [0, 0, 0.6]);
    k.ball('gloss', '#f5c95a', 0.6, 1.12, 0.08, 0.27, 0.3, 0.34, [0, 0, 0.6]);
    steam(k, 1.5);
  },
  bath(k) {
    k.cyl('wood', '#d3a266', 0, 0, 0, 0.85, 0.78, 0.7, 26);
    for (const y of [0.12, 0.48]) k.cyl('gloss', '#8a5a34', 0, y, 0, 0.87, 0.85, 0.1, 26);
    k.geo('gloss', '#8fd6e3', new T.CircleGeometry(0.76, 26).rotateX(-PI / 2), 0, 0.72, 0);
    steam(k, 1.15);
  },
  sanshin(k) {
    k.box('gloss', '#8a5a34', 0, 0, 0, 0.72, 0.6, 0.26);
    k.box('gloss', '#e9dcc0', 0, 0.05, 0.03, 0.6, 0.5, 0.26);
    k.beam('wood', '#3a2013', [0, 0.5, 0], [0, 1.9, 0], 0.13);
    for (const s of [-1, 1]) k.beam('wood', '#3a2013', [0, 1.65 + s * 0.08, 0], [s * 0.32, 1.65 + s * 0.08, 0], 0.07);
  },
  vase(k) {
    k.lathe('gloss', '#4fc3d9', [[0, 0], [0.36, 0], [0.62, 0.5], [0.5, 0.95], [0.24, 1.2], [0.4, 1.5], [0.32, 1.5], [0, 1.2]], 0, 0, 0);
    k.ball('gloss', '#ffd257', 0.3, 0.5, 0.42, 0.12);
    k.ball('gloss', '#ff8fb0', -0.2, 0.75, 0.46, 0.11);
  },
};

/* The shop's sign with its figure on top. y, z: where the sign hangs. */
export function emblem(k, { text, art }, y, z) {
  const w = Math.min(3.3, 0.85 + [...text].length * 0.55);
  k.board(text, 0, y, z, w, 0.74, '#fff3d6', '#3a2013');
  if (!FIGURE[art]) return;
  k.box('wood', '#6b4128', 0, y + 0.84, z - 0.3, 2.3, 0.12, 0.9);
  FIGURE[art](k.at(0, y + 0.95, z - 0.3, 0, 1.36));
}

/* A red and white lighthouse with the keeper's cottage beside it */
export function lighthouse(k, snow) {
  k.cyl('stone', '#cdc6ba', 0, 0, 0, 2.1, 2.3, 0.45, 28);
  const r = (y) => 1.25 - y * 0.075;
  for (let i = 0; i < 5; i++) k.cyl('gloss', i % 2 ? '#e2452f' : '#fffaf2', 0, 0.45 + i * 1.12, 0, r(i * 1.12 + 1.12), r(i * 1.12), 1.12, 28);
  k.cyl('gloss', '#3a4a5a', 0, 6.05, 0, 1.18, 1.05, 0.18, 26);
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    k.beam('paint', '#3a4a5a', [Math.cos(a) * 1.1, 6.2, Math.sin(a) * 1.1], [Math.cos(a) * 1.1, 6.62, Math.sin(a) * 1.1], 0.06);
  }
  k.geo('paint', '#3a4a5a', new T.TorusGeometry(1.1, 0.045, 6, 28).rotateX(PI / 2), 0, 6.62, 0);
  k.cyl('glow', '#ffe08a', 0, 6.2, 0, 0.62, 0.62, 0.95, 18);
  k.geo('gloss', '#e2452f', new T.ConeGeometry(0.98, 0.85, 26), 0, 7.55, 0);
  k.ball('gloss', '#f5c542', 0, 8.05, 0, 0.14);
  for (const y of [2.3, 4.5]) k.geo('glow', '#ffe6a0', new T.CircleGeometry(0.24, 18), 0, y, r(y - 0.45) + 0.03);
  k.box('wood', '#6b4128', 0, 0.45, 1.2, 0.8, 1.35, 0.12);
  const hut = k.at(-2.5, 0, 0.35);
  hut.box('plaster', '#fffaf2', 0, 0, 0, 1.9, 1.4, 1.9);
  hut.geo('glow', '#ffe6a0', new T.PlaneGeometry(0.7, 0.6), 0, 0.85, 0.97);
  gable(hut, { y: 1.4, w: 1.9, d: 1.9, h: 0.95, col: '#4a7fa8', wall: '#fffaf2', snow });
  k.board('とうだい', 0.15, 1.95, 1.42, 2, 0.6, '#fff3d6', '#3a2013');
}
