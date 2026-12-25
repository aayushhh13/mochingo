/* The landmark of each city. The first twelve were drawn in art.js. */
import * as T from 'three';
import { MARK, PI, barrel, crate, gable, hip, lantern, noise, win } from './art.js';

const steam = (k, x, y, z, s = 1) => {
  for (const [a, b, c, r] of [[0, 0, 0, 0.5], [0.35, 0.8, 0.1, 0.62], [-0.15, 1.7, 0, 0.5], [0.25, 2.4, 0.1, 0.34]])
    k.ball('cloud', '#ffffff', x + a * s, y + b * s, z + c * s, r * s, r * 0.8 * s, r * s);
};
const pool = (k, x, z, a, b, water = '#6cc9d8') => {
  k.cyl('paint', water, x, 0.22, z, 1, 1, 0.05, 28);
  for (let i = 0; i < 18; i++) {
    const t = (i / 18) * PI * 2;
    k.ball('stone', ['#a9a49a', '#bdb7ab', '#958f86'][i % 3], x + Math.cos(t) * a, 0.2, z + Math.sin(t) * b, 0.5 + noise(i, 3) * 0.2, 0.42, 0.45);
  }
  k.geo('gloss', water, new T.CircleGeometry(1, 30).rotateX(-PI / 2), x, 0.3, z, [0, 0, 0], [a, 1, b]);
};

const NEW = {
  penguin(k) {
    k.cyl('plaster', '#f3f9fd', 0, 0, 0, 4, 4.2, 0.5, 30);
    k.geo('gloss', '#62c3e0', new T.CircleGeometry(2.1, 28).rotateX(-PI / 2), 1.2, 0.52, 0.9);
    for (const [x, y, z, h] of [[-1.8, 0.5, -1.7, 2.1], [0.2, 0.5, -2.3, 2.9], [2, 0.5, -1.9, 1.7]])
      k.ball('plaster', '#dcecf6', x, y, z, 1.4, h, 1.1);
    for (const [x, z, s, r] of [[-2.4, 0.7, 1, 0.3], [-1.3, 1.9, 0.85, -0.2], [-0.2, -0.6, 1.15, 0], [2.9, -0.4, 0.9, -0.5], [-3, 2, 0.65, 0.5]]) {
      const p = k.at(x, 0.5, z, r, s);
      p.ball('gloss', '#2d3a4a', 0, 0.85, 0, 0.55, 0.85, 0.5);
      p.ball('gloss', '#ffffff', 0, 0.75, 0.16, 0.42, 0.68, 0.4);
      p.ball('gloss', '#2d3a4a', 0, 1.75, 0, 0.4);
      p.ball('gloss', '#ffffff', 0, 1.7, 0.14, 0.29, 0.25, 0.28);
      for (const s2 of [-1, 1]) {
        p.ball('gloss', '#2d3a4a', s2 * 0.13, 1.8, 0.4, 0.055);
        p.ball('gloss', '#2d3a4a', s2 * 0.55, 0.85, 0, 0.13, 0.5, 0.25, [0, 0, s2 * 0.35]);
        p.ball('gloss', '#f39a34', s2 * 0.22, 0.06, 0.2, 0.2, 0.08, 0.28);
      }
      p.geo('gloss', '#f39a34', new T.ConeGeometry(0.1, 0.32, 8).rotateX(PI / 2), 0, 1.68, 0.5);
    }
  },
  crane(k) {
    k.geo('gloss', '#7cc7d6', new T.CircleGeometry(3.6, 30).rotateX(-PI / 2), 0, 0.12, 0, [0, 0, 0], [1.15, 1, 0.8]);
    for (let i = 0; i < 26; i++) {
      const a = i * 0.9, r = 2.7 + (i % 4) * 0.35;
      k.beam('leaf', ['#c9b25a', '#a8a24a', '#d8c675'][i % 3], [Math.cos(a) * r * 1.2, 0, Math.sin(a) * r * 0.85], [Math.cos(a) * r * 1.28, 1.2 + (i % 3) * 0.4, Math.sin(a) * r * 0.85], 0.09);
    }
    for (const [x, z, f, s] of [[-1.1, 0.2, 1, 1.25], [1.5, 0.6, -1, 1.05]]) {
      const c = k.at(x, 0.1, z, 0, s);
      for (const q of [-0.16, 0.16]) c.beam('paint', '#3a3a3a', [q, 0, 0], [q * 0.8, 1.7, 0], 0.09);
      c.ball('plaster', '#ffffff', 0, 2.2, 0, 1.05, 0.62, 0.55);
      c.ball('plaster', '#2b2b30', -f * 0.95, 2.05, 0, 0.55, 0.4, 0.42);
      const p = [[f * 0.7, 2.4], [f * 1.25, 3], [f * 1.2, 3.7], [f * 1.45, 4.25]];
      for (let i = 1; i < p.length; i++) c.beam('plaster', i > 1 ? '#2b2b30' : '#ffffff', [...p[i - 1], 0], [...p[i], 0], 0.24);
      c.ball('plaster', '#ffffff', f * 1.5, 4.35, 0, 0.27);
      c.ball('gloss', '#e2452f', f * 1.45, 4.58, 0, 0.2, 0.12, 0.2);
      c.beam('paint', '#8a7a55', [f * 1.7, 4.33, 0], [f * 2.4, 4.2, 0], 0.09);
    }
  },
  kanto(k) {
    k.box('stone', '#d5cdbf', 0, 0, 0, 7, 0.4, 2.8);
    for (const [x, h, r] of [[-1.7, 8.4, 0.05], [1.9, 7.4, -0.06]]) {
      const p = k.at(x, 0.4, 0);
      p.beam('wood', '#a98a52', [0, 0, 0], [h * r, h, 0], 0.16);
      for (let i = 0; i < 6; i++) {
        const y = h - 1 - i * 0.98, w = [1, 1.5, 1.5, 1.5, 1.5, 1][i];
        p.beam('wood', '#a98a52', [y * r - w, y, 0], [y * r + w, y, 0], 0.09);
        for (let j = 0; j < Math.round(w * 2.7); j++) {
          const q = -w + 0.2 + (j * (2 * w - 0.4)) / (Math.round(w * 2.7) - 1);
          p.ball('glow', '#ffd98a', y * r + q, y - 0.42, 0, 0.27, 0.36, 0.27);
          p.cyl('paint', '#c8392b', y * r + q, y - 0.5, 0, 0.275, 0.275, 0.1, 10);
        }
      }
    }
    for (const x of [-3, 3]) lantern(k, x, 1.4, 1, 1);
  },
  kettle(k) {
    k.cyl('stone', '#b9b0a3', 0, 0, 0, 3.1, 3.4, 0.6, 26);
    k.cyl('glow', '#ff8a34', 0, 0.55, 0, 2, 2.2, 0.25, 20);
    k.lathe('gloss', '#3a3f49', [[0, 0], [1.5, 0.05], [2.5, 0.7], [2.75, 1.5], [2.4, 2.5], [1.4, 3.05], [0, 3.1]], 0, 0.85, 0, 1, 36);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 22; i++) {
      const a = (i / 22) * PI * 2 + j * 0.14, y = 1.75 + j * 0.42, r = [2.7, 2.76, 2.68, 2.42][j];
      k.ball('gloss', '#565d6b', Math.cos(a) * r, y, Math.sin(a) * r, 0.11);
    }
    k.lathe('gloss', '#2d3139', [[1.35, 0], [1.2, 0.12], [0.35, 0.2], [0.3, 0.45], [0, 0.5]], 0, 3.9, 0);
    k.geo('gloss', '#2d3139', new T.TorusGeometry(2.1, 0.15, 10, 30, PI), 0, 3.5, 0);
    k.beam('gloss', '#3a3f49', [2.3, 2.3, 0], [3.7, 3.5, 0], 0.5);
    steam(k, 3.9, 4.1, 0, 0.8);
  },
  rice(k) {
    for (let i = 0; i < 4; i++) {
      const w = 7.4 - i * 1.3, z = 1.7 - i * 1.25;
      k.box('stone', '#b39a72', 0, 0, z, w, 0.55 + i * 0.7, 1.5);
      k.box('gloss', i % 2 ? '#8fd3d8' : '#a4dbd2', 0, 0.55 + i * 0.7, z, w - 0.3, 0.06, 1.25);
      for (let j = 0; j < w * 2.4; j++) for (const q of [-0.32, 0.05, 0.42])
        k.geo('leaf', ['#7fbf3f', '#98cf52'][j % 2], new T.ConeGeometry(0.11, 0.55, 4), -w / 2 + 0.4 + j * 0.4, 0.85 + i * 0.7, z + q);
    }
    for (const [x, y] of [[-3.7, 0], [-2.9, 0], [-3.3, 0.95]]) barrel(k.at(x, y, 3), 0, 0, 1);
    barrel(k, 3.4, 3, 1.1);
  },
  bridge(k) {
    k.box('gloss', '#5fbcd2', 0, 0.02, 0.4, 8, 0.08, 3.4);
    for (let i = 0; i < 12; i++) k.ball('stone', ['#a8a297', '#bfb9ac'][i % 2], -3.8 + i * 0.7, 0.1, i % 2 ? 2.3 : -1.5, 0.5, 0.4, 0.45);
    const y = (t) => 0.7 + Math.sin(t * PI) * 1.5, N = 14;
    for (let i = 0; i < N; i++) {
      const a = i / N, b = (i + 1) / N, x = (t) => -3.7 + t * 7.4;
      k.box('wood', '#c98a55', x((a + b) / 2), (y(a) + y(b)) / 2, 0.4, 0.6, 0.12, 2, [0, 0, Math.atan2(y(b) - y(a), x(b) - x(a))]);
      for (const z of [-0.6, 1.4]) {
        k.beam('gloss', '#d63a27', [x(a), y(a), z], [x(b), y(b), z], 0.26);
        k.beam('gloss', '#d63a27', [x(a), y(a) + 1, z], [x(b), y(b) + 1, z], 0.17);
        if (i % 2 === 0) { k.beam('gloss', '#d63a27', [x(a), y(a), z], [x(a), y(a) + 1.15, z], 0.17); k.ball('gloss', '#e8b04a', x(a), y(a) + 1.25, z, 0.14); }
      }
    }
    k.box('stone', '#8f8a80', 0, 0, -3.2, 3.6, 5.2, 1.6);
    k.box('gloss', '#dff4fa', 0, 0.1, -2.35, 1.5, 5.1, 0.2);
    for (let i = 0; i < 7; i++) k.ball('stone', '#9a958a', -2.4 + i * 0.8, 1 + (i % 3) * 1.6, -2.7, 0.9, 0.8, 0.6);
    for (let i = 0; i < 6; i++) k.ball('cloud', '#ffffff', -0.8 + i * 0.32, 0.25, -2.1, 0.35, 0.28, 0.3);
  },
  onsen(k) {
    pool(k, 0, 0.6, 3.5, 2.2);
    for (const [x, z, h] of [[-2.5, -1.9, 2.4], [-0.6, -2.3, 3.2], [1.6, -2, 2.5], [3, -1.2, 1.5]]) {
      k.ball('stone', '#8f8b84', x, h * 0.4, z, 1.4, h * 0.75, 1);
      k.ball('plaster', '#ffffff', x, h * 0.95, z, 1.15, h * 0.24, 0.85);
    }
    for (const [x, z, s, r] of [[-1.7, 0.5, 1, 0.2], [0.1, 1, 1.1, 0], [1.6, 0.2, 0.85, -0.3], [2.4, 1.2, 0.6, -0.2]]) {
      const m = k.at(x, 0.2, z, r, s);
      m.ball('plaster', '#b99a78', 0, 0.35, 0, 0.62, 0.6, 0.55);
      m.ball('plaster', '#c9ab88', 0, 1.15, 0, 0.55, 0.52, 0.5);
      m.ball('plaster', '#e8806f', 0, 1.1, 0.24, 0.37, 0.36, 0.32);
      for (const q of [-1, 1]) { m.ball('gloss', '#33211a', q * 0.14, 1.2, 0.55, 0.06); m.ball('plaster', '#e8806f', q * 0.54, 1.15, 0, 0.14); }
      m.box('cloth', '#ffffff', 0, 1.6, 0.05, 0.55, 0.12, 0.42);
    }
    steam(k, -2.9, 1.4, 1, 0.75);
    steam(k, 2.9, 1.3, -0.1, 0.85);
  },
  fuji(k) {
    k.lathe('plaster', '#6f86b8', [[4.2, 0], [2.8, 1.8], [1.7, 3.5], [0.95, 5], [0.5, 5.4]], 0, 0, -1.6, 1, 40);
    k.lathe('plaster', '#ffffff', [[1.84, 3.4], [1.62, 3.85], [1.02, 5.05], [0.5, 5.5], [0, 5.35]], 0, 0, -1.6, 1, 40);
    for (let i = 0; i < 9; i++) k.ball('plaster', '#ffffff', Math.cos(i * 0.7) * 1.68, 3.4 - (i % 2) * 0.35, -1.6 + Math.sin(i * 0.7) * 1.68, 0.34, 0.55, 0.34);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 11; i++)
      k.ball('leaf', ['#4f9f3c', '#62b548'][(i + r) % 2], -3.9 + i * 0.78, 0.32, 1 + r * 0.95 - Math.sin((i / 10) * PI) * 0.35, 0.5, 0.44, 0.38);
  },
  castle(k) {
    k.lathe('stone', '#b7b0a2', [[4.3, 0], [3.8, 0.7], [3.5, 1.5], [0, 1.5]], 0, 0, 0, 1, 4);
    for (const [y, w, h, r] of [[1.5, 5.2, 1.5, 1], [3.7, 4, 1.3, 0.95], [5.6, 2.9, 1.2, 1.2]]) {
      k.box('plaster', '#fbf7ee', 0, y, 0, w, h, w * 0.8);
      for (const q of [-1, 0, 1]) win(k, q * w * 0.28, y + 0.35, w * 0.4, 0.5, 0.6, 3);
      hip(k, { y: y + h, w, d: w * 0.8, h: r, o: 0.5, col: '#4f9c86', lift: 0.3 });
    }
    k.box('tile', '#4f9c86', 0, 7.7, 0, 2.2, 0.2, 0.4);
    for (const s of [-1, 1]) {
      k.ball('gloss', '#f2c02e', s * 1.05, 8.05, 0, 0.26, 0.42, 0.2);
      k.beam('gloss', '#f2c02e', [s * 1.05, 8.2, 0], [s * 0.7, 8.9, 0], 0.24);
    }
  },
  udon(k) {
    k.cyl('wood', '#a9713f', 0, 0, 0, 3.7, 3.9, 0.35, 30);
    k.lathe('gloss', '#3d5f8f', [[1.3, 0], [1.5, 0.3], [2.7, 1.3], [3.3, 2.6], [3.15, 2.65], [2.5, 1.5]], 0, 0.35, 0, 1, 40);
    k.geo('gloss', '#ffffff', new T.TorusGeometry(3.24, 0.12, 8, 40).rotateX(PI / 2), 0, 2.98, 0);
    k.cyl('gloss', '#d99a4a', 0, 2.5, 0, 3, 2.9, 0.2, 36);
    for (let i = 0; i < 16; i++)
      k.geo('plaster', ['#fff8e6', '#f8ecd2'][i % 2], new T.TorusGeometry(0.6 + (i % 4) * 0.33, 0.14, 8, 22, 4).rotateX(PI / 2), Math.cos(i * 1.7) * 0.9 - 0.3, 2.78 + (i % 3) * 0.12, Math.sin(i * 1.7) * 0.9);
    for (const x of [0.9, 1.7]) { k.cyl('paint', '#f9d3d8', x, 2.9, 1.1, 0.5, 0.5, 0.16, 18); k.cyl('paint', '#ffffff', x, 2.95, 1.1, 0.33, 0.33, 0.16, 18); }
    for (let i = 0; i < 12; i++) k.cyl('paint', '#68b04a', 1.2 + Math.cos(i) * 0.7, 2.9, -0.7 + Math.sin(i * 2.3) * 0.6, 0.13, 0.13, 0.16, 8);
    for (const z of [0, 0.35]) k.beam('wood', '#c8452f', [-4, 3.3, z - 0.6], [2.6, 4.3, z + 0.9], 0.2);
    steam(k, -1.2, 3.8, -0.6, 0.9);
  },
  dogo(k) {
    k.box('stone', '#cfc6b6', 0, 0, 0, 7.8, 0.35, 5);
    for (const [y, w, d, h, r] of [[0.35, 6.8, 4, 1.9, 1.1], [2.9, 5, 3, 1.4, 1.1], [4.9, 2.2, 2, 1, 0.9]]) {
      k.box('wood', '#8a5a3a', 0, y, 0, w, h, d);
      for (let i = 0; i < Math.round(w / 1.25); i++) win(k, -w / 2 + 0.7 + i * ((w - 1.4) / Math.max(1, Math.round(w / 1.25) - 1)), y + 0.4, d / 2, 0.8, h * 0.55, 4);
      hip(k, { y: y + h, w, d, h: r, o: 0.6, col: '#5d6d78', lift: 0.35, tw: 0.4 });
    }
    k.box('glow', '#e2452f', 0, 6.65, 0, 1, 0.9, 1);
    hip(k, { y: 7.5, w: 1, d: 1, h: 0.6, o: 0.3, col: '#5d6d78', lift: 0.1 });
    k.flag('ゆ', 0, 2.1, 2.12, 1.9, 1.3, '#2d5f9a', '#ffffff');
    for (const x of [-2.4, 2.4]) lantern(k, x, 1.75, 2.4, 1);
  },
  volcano(k) {
    k.lathe('stone', '#8b7466', [[4.6, 0], [3.1, 2.1], [2, 4], [1.3, 5.25], [0.9, 5]], 0, 0, -0.6, 1, 36);
    k.cyl('glow', '#ff6a2b', 0, 4.75, -0.6, 1, 0.9, 0.1, 20);
    for (let i = 0; i < 7; i++) { const a = i * 0.9; k.beam('stone', '#6f5b50', [Math.cos(a) * 1.4, 4.9, -0.6 + Math.sin(a) * 1.4], [Math.cos(a) * 3.6, 1.2, -0.6 + Math.sin(a) * 3.6], 0.36); }
    for (let i = 0; i < 22; i++) { const a = i * 0.62, r = 3.9 + (i % 3) * 0.3; k.ball('leaf', ['#4fa043', '#66b84f'][i % 2], Math.cos(a) * r, 0.35, -0.6 + Math.sin(a) * r, 0.6, 0.5, 0.55); }
    for (const [x, y, z, r] of [[0, 5.7, 0, 0.8], [0.6, 6.7, 0, 1.05], [1.5, 7.6, 0.1, 1.2], [2.7, 8.2, 0, 1], [0.7, 7.9, -0.3, 0.9]]) k.ball('cloud', '#f1ece8', x, y, z - 0.6, r, r * 0.8, r);
    crate(k, -3.2, 3, '#9b5fb0', 0.2);
  },
};
export { pool, steam };
void gable;

export const LANDMARK = {
  cape: MARK[0], clock: MARK[1], brick: MARK[2], apple: MARK[3], tanabata: MARK[4], tower: MARK[5],
  lantern: MARK[6], pagoda: MARK[7], osaka: MARK[8], torii: MARK[9], gate: MARK[10], shuri: MARK[11], ...NEW,
};
/* How big each landmark stands in its own town */
export const TOWN_SIZE = { cape: 0.86, clock: 0.8, brick: 0.92, apple: 0.95, tanabata: 0.8, tower: 0.66, lantern: 0.98, pagoda: 0.66, osaka: 0.76, torii: 0.94, gate: 0.86, shuri: 0.92 };
