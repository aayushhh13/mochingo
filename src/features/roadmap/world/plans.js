/* Things that only one city has. Their places are kept free in streets.js (keep). */
import { barrel, crate, lantern, tower } from './art.js';
import { pool, steam } from './marks.js';

export const PLAN = {
  // a loop around the cape, ending at the monument in the middle
  Wakkanai: {
    extra(K, H, claim) {
      for (const [x, z, h] of [[-15, 1.5, 1.5], [15.8, -3, 1.8], [16.4, 1.2, 1.2], [6.6, 3.2, 0.9]]) {
        claim(x, z, 1.2);
        K.ball('plaster', '#ffffff', x, H(x, z) + h * 0.25, z, h * 0.95, h * 0.8, h * 0.8);
        K.ball('plaster', '#ffffff', x, H(x, z) + h * 1.05, z, h * 0.58);
        K.ball('gloss', '#f39a34', x, H(x, z) + h * 1.05, z + h * 0.58, h * 0.13, h * 0.1, h * 0.26);
        for (const s of [-1, 1]) K.ball('gloss', '#2b1c16', x + s * h * 0.2, H(x, z) + h * 1.2, z + h * 0.52, h * 0.07);
      }
    },
  },
  // square blocks: the road closes in on the tower
  Tokyo: {
    extra(K, H, claim) {
      for (const [x, z, h, t] of [[-17.6, -14, 11, '新宿'], [18, -12.5, 9, '渋谷'], [-17.8, -4.6, 8, '上野'], [18.2, -1.5, 12, '銀座'], [-17.4, 6, 10, '池袋'], [18, 9.5, 8.5, '品川'], [-1.2, 6.4, 6.5, '本屋']]) {
        claim(x, z, 2.6);
        tower(K.at(x, H(x, z), z, 0, 0.92), h, ['#dfe6ee', '#cfdce8', '#efe3d2'][(h | 0) % 3], t);
      }
      for (const [x, z, a] of [[12.8, -9.5, 0], [-11.8, 8, 0], [1.6, 13.6, 1], [-2.2, -15, 1], [6.8, -15, 1]])
        for (let i = 0; i < 5; i++) K.box('paint', '#ffffff', x + (a ? 0 : -1.4 + i * 0.7), 0.03, z + (a ? -1.4 + i * 0.7 : 0), a ? 1.7 : 0.36, 0.03, a ? 0.36 : 1.7, [0, 0, 0], 0.01);
    },
  },
  // a mountain road with hot springs in the bends
  Nagano: {
    extra(K, H, claim) {
      for (const [x, z, a, b] of [[8.2, -2.4, 2.4, 1.6], [-13.2, 7.4, 1.9, 1.3], [15.8, 1.8, 1.8, 1.3]]) {
        claim(x, z, a + 0.5);
        const k = K.at(x, H(x, z), z);
        pool(k, 0, 0, a, b);
        steam(k, 0.3, 0.7, 0, 0.6);
        steam(k, -a * 0.5, 0.6, 0.2, 0.45);
      }
    },
  },
  // the road runs down between rows of tea
  Shizuoka: {
    extra(K, H, claim, clear) {
      const rows = (x0, z0, n, len) => {
        for (let r = 0; r < n; r++) for (let i = 0; i < len; i++) {
          const x = x0 + i * 0.78, z = z0 + r * 1.05 + Math.sin(i * 0.5) * 0.2;
          if (!clear(x, z, 0.5)) continue; // no tea inside a house or on the road
          if (i % 2 === 0) claim(x, z, 0.6);
          K.ball('leaf', ['#4f9f3c', '#62b548', '#57a942'][(i + r) % 3], x, H(x, z) + 0.3, z, 0.52, 0.46, 0.4);
        }
      };
      rows(5.2, -15.8, 5, 13);
      rows(14.8, 4.4, 6, 8);
      rows(-8.8, 6.2, 4, 6);
    },
  },
  // night food stalls along the river road
  Fukuoka: {
    extra(K, H, claim, clear) {
      for (let i = 0; i < 7; i++) {
        const x = -10 + i * 3.4;
        if (!clear(x, 11.6, 0.3)) continue;
        claim(x, 11.6, 0.4);
        K.beam('wood', '#6b4128', [x, 0, 11.6], [x, 2.7, 11.6], 0.1);
        lantern(K, x, 2, 11.75, 1.1);
      }
      barrel(K, -1.2, 11.4);
      crate(K, 5, 11.6, '#f0a93c', 0.2);
    },
  },
};
