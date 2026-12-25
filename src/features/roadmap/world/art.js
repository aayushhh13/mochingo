/* Everything in the 3D world is drawn here in code: textures, buildings, landmarks,
   plants, people, trains and Mochi. There are no model or image files. */
import * as T from 'three';

/* ---------- helpers ---------- */
const V = (x, y, z) => new T.Vector3(x, y, z),
  PI = Math.PI,
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  mix = (a, b, t) => a + (b - a) * t,
  sm = (a, b, x) => {
    x = clamp((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
const seed = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
};
const fbm = (x, y, n = 4) => {
  let s = 0,
    a = 0.5;
  for (let i = 0; i < n; i++) {
    s += a * noise(x, y);
    x = x * 2.03 + 7;
    y = y * 2.03 + 3;
    a *= 0.5;
  }
  return s;
};
const mk = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
};
const U = { t: { value: 0 }, night: { value: 0 }, pr: { value: 1 } };
const small = Math.min(innerWidth, innerHeight) < 600;

/* ---------- soft textures: few lines, no grain ---------- */
function tex(w, h, f, rep = true) {
  const [c, x] = mk(w, h);
  f(x, seed(w + h * 3 + String(f).length));
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  if (rep) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
const g = (v) => `rgb(${v | 0},${v | 0},${v | 0})`;
const TX = {
  tile: tex(128, 128, (x) => {
    for (let i = 0; i < 128; i++) {
      x.fillStyle = g(214 + 34 * Math.sin(((i % 32) / 32) * PI * 2 - 0.6));
      x.fillRect(i, 0, 1, 128);
    }
    for (let j = 0; j < 3; j++) {
      const a = x.createLinearGradient(0, j * 42.7, 0, j * 42.7 + 42.7);
      a.addColorStop(0, 'rgba(0,0,0,.26)');
      a.addColorStop(0.26, 'rgba(0,0,0,0)');
      a.addColorStop(1, 'rgba(255,255,255,.16)');
      x.fillStyle = a;
      x.fillRect(0, j * 42.7, 128, 43);
    }
  }),
  wood: tex(64, 64, (x) => {
    x.fillStyle = g(250);
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = g(205);
    x.fillRect(0, 0, 2.5, 64);
    x.fillStyle = g(238);
    x.fillRect(32, 0, 32, 64);
    x.fillStyle = g(205);
    x.fillRect(32, 0, 2.5, 64);
  }),
  stone: tex(128, 128, (x, r) => {
    x.fillStyle = g(196);
    x.fillRect(0, 0, 128, 128);
    for (let j = 0; j < 4; j++)
      for (let i = -1; i < 3; i++) {
        x.fillStyle = g(228 + r() * 24);
        x.beginPath();
        x.roundRect(i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28, 9);
        x.fill();
      }
  }),
  brick: tex(128, 128, (x, r) => {
    x.fillStyle = g(252);
    x.fillRect(0, 0, 128, 128);
    for (let j = 0; j < 8; j++)
      for (let i = -1; i < 4; i++) {
        x.fillStyle = g(214 + r() * 22);
        x.fillRect(i * 32 + (j % 2) * 16 + 1.5, j * 16 + 1.5, 29, 13);
      }
  }),
  glass: tex(128, 256, (x, r) => {
    x.fillStyle = g(222);
    x.fillRect(0, 0, 128, 256);
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 4; i++) {
        x.fillStyle = r() < 0.35 ? '#ffdf9c' : '#9bd0e2';
        x.beginPath();
        x.roundRect(i * 32 + 5, j * 32 + 6, 22, 20, 4);
        x.fill();
      }
  }),
};
/* words on signs and cloth share one sheet */
const [SC, SX] = mk(2048, 1024);
SX.fillStyle = '#fff';
SX.fillRect(0, 0, 2048, 1024);
const ST = new T.CanvasTexture(SC);
ST.colorSpace = T.SRGBColorSpace;
ST.anisotropy = 8;
let sx = 40,
  sy = 0,
  sh = 0;
const SIG = {};
function sign(text, w, h, bg, fg, up) {
  const id = [text, w, h, bg, fg].join();
  if (SIG[id]) return SIG[id];
  if (sx + w > 2048) {
    sx = 0;
    sy += sh + 2;
    sh = 0;
  }
  const x = SX;
  x.save();
  x.beginPath();
  x.rect(sx, sy, w, h);
  x.clip();
  x.fillStyle = bg;
  x.fillRect(sx, sy, w, h);
  x.fillStyle = fg;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const n = [...text].length,
    f = up ? Math.min(w * 0.78, (h / n) * 0.86) : Math.min(h * 0.74, (w / n) * 0.88);
  x.font = `900 ${f}px "Zen Maru Gothic",sans-serif`;
  if (up) [...text].forEach((c, i) => x.fillText(c, sx + w / 2, sy + (h * (i + 0.54)) / n));
  else x.fillText(text, sx + w / 2, sy + h * 0.54);
  x.restore();
  const r = [sx / 2048, 1 - (sy + h) / 1024, w / 2048, h / 1024];
  sx += w + 2;
  sh = Math.max(sh, h);
  ST.needsUpdate = true;
  return (SIG[id] = r);
}
const BLANK = [4 / 2048, 1 - 30 / 1024, 24 / 2048, 24 / 1024];

/* ---------- materials: soft light only, nothing glossy to compute ---------- */
const sway = (m, amp) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = U.t;
    s.vertexShader =
      'uniform float uT;attribute float sw;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vec3 wp=position;
#ifdef USE_INSTANCING
wp=(instanceMatrix*vec4(position,1.)).xyz;
#endif
float a=sin(uT*1.5+wp.x*.4+wp.z*.3)+.4*sin(uT*2.7+wp.x+wp.z);transformed.x+=a*sw*${amp};transformed.z+=cos(uT*1.3+wp.x*.5)*sw*${amp};`,
      );
  };
  return m;
};
const LM = (o) => new T.MeshLambertMaterial({ vertexColors: true, ...o });
const M = {
  paint: LM({}),
  plaster: LM({}),
  cloud: LM({ emissive: '#dfeaf2', emissiveIntensity: 0.3 }),
  wood: LM({ map: TX.wood }),
  stone: LM({ map: TX.stone }),
  brick: LM({ map: TX.brick }),
  tile: LM({ map: TX.tile, side: T.DoubleSide }),
  glass: LM({ map: TX.glass, emissiveMap: TX.glass, emissive: '#fff', emissiveIntensity: 0.05 }),
  glow: LM({ emissive: '#ff9d3c', emissiveIntensity: 0.3 }),
  sign: LM({ map: ST }),
  blade: LM({ side: T.DoubleSide }),
  gloss: new T.MeshPhongMaterial({ vertexColors: true, shininess: 38, specular: '#4a4038' }),
  cloth: sway(LM({ map: ST, side: T.DoubleSide }), 0.09),
  leaf: sway(LM({ side: T.DoubleSide }), 0.09),
};
/* ---------- shapes ---------- */
/* a box with softened edges; texture follows real size */
function chamfer(w, h, d, b) {
  if (Math.min(w, h, d) < 0.17 || Math.max(w, h, d) < 0.7) return new T.BoxGeometry(w, h, d).toNonIndexed();
  const e = [w / 2, h / 2, d / 2];
  b = Math.min(b, ...e.map((v) => v * 0.45));
  const P = [],
    p = (s, a) => e.map((v, i) => s[i] * (i === a ? v : v - b)),
    tri = (a, b2, c) => {
      const n = [0, 1, 2].map((i) => {
        const j = (i + 1) % 3,
          k = (i + 2) % 3;
        return (b2[j] - a[j]) * (c[k] - a[k]) - (b2[k] - a[k]) * (c[j] - a[j]);
      });
      const m = [0, 1, 2].map((i) => a[i] + b2[i] + c[i]);
      (n[0] * m[0]) / e[0] ** 2 + (n[1] * m[1]) / e[1] ** 2 + (n[2] * m[2]) / e[2] ** 2 < 0
        ? P.push(a, c, b2)
        : P.push(a, b2, c);
    },
    quad = (a, b2, c, f) => {
      tri(a, b2, c);
      tri(a, c, f);
    };
  for (let a = 0; a < 3; a++) {
    const i = (a + 1) % 3,
      j = (a + 2) % 3;
    for (const s of [-1, 1]) {
      const q = (u, v) => {
        const S = [0, 0, 0];
        S[a] = s;
        S[i] = u;
        S[j] = v;
        return p(S, a);
      };
      quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1));
    }
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const q = (ax, c) => {
          const S = [0, 0, 0];
          S[i] = s;
          S[j] = t;
          S[a] = c;
          return p(S, ax);
        };
        quad(q(i, -1), q(i, 1), q(j, 1), q(j, -1));
      }
  }
  for (const x of [-1, 1])
    for (const y of [-1, 1]) for (const z of [-1, 1]) tri(p([x, y, z], 0), p([x, y, z], 1), p([x, y, z], 2));
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P.flat(), 3));
  g.computeVertexNormals();
  const n = g.attributes.normal,
    uv = [];
  for (let i = 0; i < P.length; i++) {
    const X = Math.abs(n.getX(i)),
      Y = Math.abs(n.getY(i)),
      Z = Math.abs(n.getZ(i)),
      q = P[i];
    uv.push(...(Z >= X && Z >= Y ? [q[0], q[1]] : X >= Y ? [q[2], q[1]] : [q[0], q[2]]).map((v) => v / 2.4));
  }
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  return g;
}
function surf(nu, nv, f) {
  const p = [],
    uv = [],
    ix = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const q = f(i / nu, j / nv);
      p.push(q[0], q[1], q[2]);
      uv.push(q[3] ?? i / nu, q[4] ?? 1 - j / nv);
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i,
        b = a + nu + 1;
      ix.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
/* collects parts and joins them into one mesh per material */
class Bag {
  constructor(n = 1) {
    this.b = {};
    this.r = seed(n);
  }
  add(key, geo, m, col, sw = 0, uvr) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(),
      as = g.attributes.sw;
    g.applyMatrix4(m);
    const n = g.attributes.position.count,
      c = new Float32Array(n * 3),
      s = new Float32Array(n);
    if (col) {
      const q = new T.Color(col).multiplyScalar(0.94 + this.r() * 0.12);
      for (let i = 0; i < n; i++) {
        c[i * 3] = q.r;
        c[i * 3 + 1] = q.g;
        c[i * 3 + 2] = q.b;
      }
    } else c.set(g.attributes.color.array);
    const uv = g.attributes.uv ? g.attributes.uv.array : new Float32Array(n * 2);
    if (as) s.set(as.array);
    else if (sw) for (let i = 0; i < n; i++) s[i] = sw * (1 - uv[i * 2 + 1]);
    const R = uvr || (key === 'sign' || key === 'cloth' ? BLANK : null);
    const u2 = R ? uv.map((v, i) => (i % 2 ? R[1] + clamp(v) * R[3] : R[0] + clamp(v) * R[2])) : uv;
    (this.b[key] = this.b[key] || []).push([
      g.attributes.position.array,
      g.attributes.normal.array,
      u2,
      c,
      s,
    ]);
  }
  build(o = new T.Group()) {
    for (const k in this.b) {
      const l = this.b[k],
        G = new T.BufferGeometry();
      [
        ['position', 3],
        ['normal', 3],
        ['uv', 2],
        ['color', 3],
        ['sw', 1],
      ].forEach(([n, s], i) => {
        let t = 0;
        for (const a of l) t += a[i].length;
        const f = new Float32Array(t);
        t = 0;
        for (const a of l) {
          f.set(a[i], t);
          t += a[i].length;
        }
        G.setAttribute(n, new T.BufferAttribute(f, s));
      });
      const m = new T.Mesh(G, M[k]);
      m.castShadow = k !== 'ground';
      m.receiveShadow = k !== 'glow';
      o.add(m);
    }
    return o;
  }
}
const up = V(0, 1, 0);
function kit(bag, base = new T.Matrix4()) {
  const mat = (x, y, z, r = [0, 0, 0], s = 1) =>
    base
      .clone()
      .multiply(
        new T.Matrix4().compose(
          V(x, y, z),
          new T.Quaternion().setFromEuler(new T.Euler(...r)),
          typeof s === 'number' ? V(s, s, s) : V(...s),
        ),
      );
  const k = {
    geo: (key, col, g, x = 0, y = 0, z = 0, r, s, sw, uv) => bag.add(key, g, mat(x, y, z, r, s), col, sw, uv),
    box: (key, col, x, y, z, w, h, d, r, b = 0.045) =>
      k.geo(key, col, chamfer(w, h, d, b), x, y + h / 2, z, r),
    cyl: (key, col, x, y, z, a, b, h, n = 10, r) =>
      k.geo(key, col, new T.CylinderGeometry(a, b, h, n), x, y + h / 2, z, r),
    ball: (key, col, x, y, z, a, b = a, c = a, r) => k.geo(key, col, BALL, x, y, z, r, [a, b, c]),
    beam: (key, col, a, b, t) => {
      const A = V(...a),
        B = V(...b),
        d = B.clone().sub(A),
        L = d.length(),
        m = new T.Matrix4().compose(
          A.add(B).multiplyScalar(0.5),
          new T.Quaternion().setFromUnitVectors(up, d.normalize()),
          V(1, 1, 1),
        );
      bag.add(key, new T.BoxGeometry(t, L, t), base.clone().multiply(m), col);
    },
    lathe: (key, col, p, x, y, z, s = 1, n = 28) =>
      k.geo(
        key,
        col,
        new T.LatheGeometry(
          p.map((q) => new T.Vector2(...q)),
          n,
        ),
        x,
        y,
        z,
        [0, 0, 0],
        s,
      ),
    board: (text, x, y, z, w, h, bg, fg, up, r) => {
      k.box('wood', '#5b3a22', x, y - 0.06, z - 0.05, w + 0.14, h + 0.12, 0.1, r);
      k.geo(
        'sign',
        '#ffffff',
        new T.PlaneGeometry(w, h),
        x,
        y + h / 2,
        z + 0.02,
        r,
        1,
        0,
        sign(text, Math.round(w * 70), Math.round(h * 70), bg, fg, up),
      );
    },
    flag: (text, x, y, z, w, h, bg, fg, up, sw = 1, r) =>
      k.geo(
        'cloth',
        text ? '#ffffff' : bg,
        new T.PlaneGeometry(w, h, 5, 6),
        x,
        y - h / 2,
        z,
        r,
        1,
        sw,
        text ? sign(text, Math.round(w * 70), Math.round(h * 70), bg, fg, up) : null,
      ),
    at: (x, y, z, ry = 0, s = 1) => kit(bag, mat(x, y, z, [0, ry, 0], s)),
  };
  return k;
}
const BALL = new T.SphereGeometry(1, 12, 8);

/* ---------- roofs ---------- */
const prof = (v, h) => h * Math.pow(1 - v, 1.42);
function gable(
  k,
  { x = 0, y = 0, z = 0, w, d, h, o = 0.55, ox = 0.5, col, wall = '#f3e6cd', trim = '#5b3a22', snow },
) {
  const W = w / 2 + ox,
    Dp = d / 2 + o,
    lift = (u) => 0.2 * Math.pow(Math.abs(u * 2 - 1), 5);
  const t = k.at(x, y, z);
  for (const s of [-1, 1]) {
    t.geo(
      'tile',
      col,
      surf(8, 6, (u, v) => [
        (s > 0 ? u : 1 - u) * 2 * W - W,
        prof(v, h) + lift(u),
        s * v * Dp,
        u * W * 0.78,
        1 - v * Dp * 0.62,
      ]),
    );
    t.geo(
      'wood',
      '#7a5233',
      surf(8, 6, (u, v) => [
        (s > 0 ? 1 - u : u) * 2 * W - W,
        prof(v, h) + lift(u) - 0.17,
        s * v * (Dp - 0.03),
      ]),
    );
    t.geo(
      'tile',
      col,
      surf(12, 1, (u, v) => {
        const a = s > 0 ? u : 1 - u;
        return [a * 2 * W - W, lift(u) - v * 0.17, s * Dp, 0.05, 0.4];
      }),
    );

    for (const e of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const a = i / 7,
          b = (i + 1) / 7;
        t.beam(
          'wood',
          trim,
          [e * (W + 0.03), prof(a, h) + 0.1, s * a * Dp],
          [e * (W + 0.03), prof(b, h) + 0.1, s * b * Dp],
          0.15,
        );
      }
    if (snow)
      t.geo(
        'plaster',
        '#ffffff',
        surf(10, 5, (u, v) => {
          const e = 0.5 + 0.3 * noise(u * 7 + x * 3, z + s * 4) + 0.08 * noise(u * 25, s),
            q = v * e;
          return [
            (s > 0 ? u : 1 - u) * (2 * W - 0.1) - W + 0.05,
            prof(q, h) + lift(u) + 0.13 * (1 - Math.pow(v, 6)),
            s * q * Dp,
          ];
        }),
      );
  }
  const G = new T.Shape();
  G.moveTo(-d / 2, 0);
  for (let i = 0; i <= 16; i++) {
    const q = -1 + i / 8,
      a = (Math.abs(q) * d) / 2;
    G.lineTo((q * d) / 2, prof(a / Dp, h) - 0.13);
  }
  G.lineTo(d / 2, 0);
  for (const e of [-1, 1]) {
    t.geo(
      'plaster',
      wall,
      new T.ExtrudeGeometry(G, { depth: 0.06, bevelEnabled: false }),
      e * (w / 2 - 0.06) + (e > 0 ? 0 : 0.0),
      0,
      0,
      [0, PI / 2, 0],
    );
    t.box('wood', trim, e * (w / 2 + 0.02), 0, 0, 0.1, h * 0.8, 0.17);
    t.box('wood', trim, e * (w / 2 + 0.02), 0, 0, 0.1, 0.17, d * 0.8);
  }
  t.box('tile', col, 0, h - 0.02, 0, W * 2 - 0.1, 0.2, 0.42);
  t.box('tile', col, 0, h + 0.17, 0, W * 2 - 0.3, 0.15, 0.26);
  t.geo('tile', col, new T.CylinderGeometry(0.12, 0.12, W * 2 - 0.2, 10), 0, h + 0.35, 0, [0, 0, PI / 2]);
  for (const e of [-1, 1]) {
    t.box('tile', col, e * (W - 0.02), h - 0.05, 0, 0.18, 0.62, 0.5, [0, 0, -e * 0.12]);
    t.ball('tile', col, e * (W + 0.02), h + 0.6, 0, 0.12, 0.17, 0.12);
  }
  if (snow) t.box('plaster', '#ffffff', 0, h + 0.38, 0, W * 2 - 0.5, 0.13, 0.36, [0, 0, 0], 0.06);
}
const DISC = new T.CylinderGeometry(1, 1, 0.6, 8);
function hip(
  k,
  { x = 0, y = 0, z = 0, w, d, h, o = 0.6, col, rib = col, tw = 0.12, td = 0.12, snow, lift = 0.3 },
) {
  const t = k.at(x, y, z),
    A = w / 2 + o,
    B = d / 2 + o;
  for (let s = 0; s < 4; s++) {
    const L = s % 2 ? B : A,
      O = s % 2 ? A : B,
      l = s % 2 ? td : tw,
      o2 = s % 2 ? tw : td,
      ry = (s * PI) / 2,
      sf = (e, dy) =>
        surf(8, 4, (u, v) => {
          const a = u * 2 - 1,
            q = v * e,
            hl = mix(l, L, q);
          return [
            a * hl,
            h * Math.pow(1 - q, 1.6) +
              lift * Math.pow(Math.abs(a), 4) * q * q +
              dy * (1 - (dy > 0 ? Math.pow(v, 6) : 0)),
            mix(o2, O, q),
            a * hl * 0.42,
            1 - q * O * 0.6,
          ];
        });
    t.geo('tile', col, sf(1, 0), 0, 0, 0, [0, ry, 0]);
    if (snow) t.geo('plaster', '#ffffff', sf(0.8, 0.1), 0, 0, 0, [0, ry, 0]);
    const un = surf(8, 1, (u, v) => {
      const a = 1 - u * 2;
      return [
        a * mix(L, L * 0.5, v),
        lift * Math.pow(Math.abs(a), 4) * (1 - v) - 0.14 - v * 0.02,
        mix(O, O * 0.45, v),
      ];
    });
    t.geo('wood', '#8d5b36', un, 0, 0, 0, [0, ry, 0]);
    t.geo(
      'tile',
      col,
      surf(12, 1, (u, v) => {
        const a = u * 2 - 1;
        return [a * L, lift * Math.pow(Math.abs(a), 4) - v * 0.15, O, 0.05, 0.4];
      }),
      0,
      0,
      0,
      [0, ry, 0],
    );
    const c = (q) => {
      const X = mix(tw, A, q),
        Z = mix(td, B, q),
        yy = h * Math.pow(1 - q, 1.6) + lift * q * q + 0.05;
      return s === 0 ? [X, yy, Z] : s === 1 ? [X, yy, -Z] : s === 2 ? [-X, yy, -Z] : [-X, yy, Z];
    };
    for (let i = 0; i < 7; i++) t.beam('tile', rib, c(i / 7), c((i + 1) / 7), 0.16);
  }
}

/* ---------- buildings ---------- */
const DK = '#6b4128',
  MD = '#8f5f3a',
  LT = '#d39a5e';
function lantern(k, x, y, z, s = 1) {
  k.geo('glow', '#e2452f', BALL, x, y, z, [0, 0, 0], [0.24 * s, 0.31 * s, 0.24 * s]);
  k.cyl('paint', '#2c1a12', x, y + 0.27 * s, z, 0.13 * s, 0.13 * s, 0.07 * s, 10);
  k.cyl('paint', '#2c1a12', x, y - 0.34 * s, z, 0.13 * s, 0.13 * s, 0.07 * s, 10);
  k.beam('paint', '#2c1a12', [x, y + 0.3 * s, z], [x, y + 0.6 * s, z], 0.025);
}
function win(k, x, y, z, w, h, n = 4, ry = 0) {
  const t = k.at(x, y, z, ry);
  t.geo('glow', '#ffe6b0', new T.PlaneGeometry(w, h), 0, h / 2, 0.03);
  t.box('wood', DK, 0, -0.07, 0.03, w + 0.2, 0.1, 0.14);
  t.box('wood', DK, 0, h - 0.02, 0.03, w + 0.2, 0.1, 0.14);
  for (const s of [-1, 1]) t.box('wood', DK, (s * w) / 2, 0, 0.03, 0.09, h, 0.12);
  for (let i = 1; i < n; i++)
    t.box('wood', MD, -w / 2 + (w * i) / n, 0, 0.05, 0.04, h, 0.05, [0, 0, 0], 0.01);
  t.box('wood', MD, 0, h * 0.5, 0.05, w, 0.04, 0.05, [0, 0, 0], 0.01);
}
function timber(k, w, h, d, wall, y = 0, bays = 3) {
  k.box('plaster', wall, 0, y, 0, w, h, d);
  for (let i = 0; i <= bays; i++) {
    const x = -w / 2 + (w * i) / bays;
    for (const s of [-1, 1]) k.box('wood', DK, x, y, (s * d) / 2, 0.2, h, 0.17);
  }
  for (const s of [-1, 1]) {
    for (const z of [0]) k.box('wood', DK, (s * w) / 2, y, z, 0.17, h, 0.2);
    for (const yy of [y + h * 0.36, y + h - 0.16]) k.box('wood', DK, (s * w) / 2, yy, 0, 0.12, 0.14, d);
    k.box('wood', LT, s * (w / 2 + 0.02), y, 0, 0.06, h * 0.36, d - 0.1);
  }
  for (const yy of [y + h - 0.18]) k.box('wood', DK, 0, yy, d / 2 + 0.02, w, 0.18, 0.14);
}
const pot = (k, x, z, c = '#e88aa5') => {
  k.lathe(
    'paint',
    '#a5563a',
    [
      [0, 0],
      [0.2, 0],
      [0.27, 0.38],
      [0.31, 0.4],
      [0.25, 0.36],
      [0, 0.34],
    ],
    x,
    0,
    z,
    1,
    12,
  );
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9;
    k.ball(
      'paint',
      i % 3 ? '#4d8a47' : c,
      x + Math.cos(a) * 0.17,
      0.5 + (i % 3) * 0.1,
      z + Math.sin(a) * 0.17,
      0.13,
    );
  }
};
const crate = (k, x, z, c, ry = 0, y = 0) => {
  const t = k.at(x, y, z, ry);
  t.box('wood', LT, 0, 0, 0, 0.95, 0.1, 0.65);
  for (const s of [-1, 1]) {
    for (const yy of [0.05, 0.24]) {
      t.box('wood', LT, 0, yy, s * 0.32, 0.95, 0.15, 0.05);
      t.box('wood', LT, s * 0.46, yy, 0, 0.05, 0.15, 0.65);
    }
  }
  t.box('paint', '#6b4a2e', 0, 0.1, 0, 0.86, 0.18, 0.56);
  for (let i = 0; i < 12; i++)
    t.ball(
      'gloss',
      c,
      -0.33 + (i % 4) * 0.22,
      0.36 + (i % 3 === 1 ? 0.04 : 0),
      -0.19 + Math.floor(i / 4) * 0.19,
      0.12,
    );
};
const barrel = (k, x, z, s = 1) => {
  k.lathe(
    'wood',
    '#a06a3d',
    [
      [0, 0],
      [0.33, 0],
      [0.42, 0.28],
      [0.43, 0.45],
      [0.41, 0.66],
      [0.34, 0.9],
      [0.3, 0.9],
      [0.3, 0.84],
      [0, 0.84],
    ],
    x,
    0,
    z,
    s,
    16,
  );
  for (const y of [0.17, 0.68])
    k.geo('paint', '#4a4b52', new T.TorusGeometry(0.405, 0.025, 6, 20), x, y * s, z, [PI / 2, 0, 0], s);
};
const bench = (k, x, z, c) => {
  for (const s of [-1, 1]) k.box('wood', DK, x + s * 0.65, 0, z, 0.12, 0.4, 0.5);
  k.box('wood', LT, x, 0.4, z, 1.7, 0.1, 0.62);
  if (c) k.box('cloth', c, x, 0.49, z, 1.2, 0.04, 0.68);
};
function house(k, kind, roof, snow, shop) {
  const w = [6, 6.6, 6, 5.6, 5.8][kind],
    d = 4.1,
    h = 2.7,
    wall = ['#fff0cf', '#fff6e2', '#ffe6bd', '#fbe6cb', '#fffaf0'][kind];
  k.box('stone', '#cdc6ba', 0, 0, 0, w + 0.6, 0.32, d + 0.6);
  const b = k.at(0, 0.3, 0);
  timber(b, w, h, d, wall);
  const f = d / 2;
  b.box('wood', LT, 0, -0.02, f + 0.5, w - 0.4, 0.14, 0.95);
  b.box('stone', '#ddd6c9', 0, -0.28, f + 1.1, 1.9, 0.16, 0.5);
  /* small roof over the entrance */
  if (kind !== 0) {
    b.box('tile', roof, 0, h - 0.38, f + 0.55, w + 0.5, 0.13, 1.35, [0.33, 0, 0]);
    if (snow) b.box('plaster', '#ffffff', 0, h - 0.26, f + 0.5, w + 0.4, 0.12, 1.05, [0.33, 0, 0], 0.05);
    for (const x of [-w / 2, -w / 6, w / 6, w / 2])
      b.beam('wood', DK, [x, h - 0.95, f + 0.05], [x, h - 0.46, f + 0.85], 0.09);
  }
  if (kind === 0) {
    b.box('paint', '#3a2416', 0, 0.1, f + 0.03, w - 0.5, h - 0.5, 0.05);
    for (let i = 0; i < 3; i++) b.box('wood', LT, 0, 0.7 + i * 0.52, f + 0.09, w - 0.7, 0.07, 0.2);
    ['#d94b37', '#e9a53a', '#6b9b46', '#f0d46a', '#8a5a9b', '#d94b37', '#6b9b46', '#e9a53a'].forEach(
      (c, i) => {
        for (let j = 0; j < 3; j++)
          b.ball(j ? 'gloss' : 'gloss', c, -2.4 + i * 0.68, 0.9 + j * 0.52, f + 0.16, 0.14, 0.17, 0.14);
      },
    );
    for (let i = 0; i < 10; i++)
      b.geo(
        'cloth',
        i % 2 ? '#fbf4e6' : '#c8452f',
        new T.PlaneGeometry((w + 0.6) / 10, 1.75, 1, 5),
        -(w + 0.6) / 2 + ((i + 0.5) * (w + 0.6)) / 10,
        h - 0.5,
        f + 0.72,
        [-1.13, 0, 0],
        1,
        0.35,
      );
    for (let i = 0; i < 10; i++)
      b.geo(
        'cloth',
        i % 2 ? '#fbf4e6' : '#c8452f',
        new T.PlaneGeometry((w + 0.6) / 10, 0.32, 1, 2),
        -(w + 0.6) / 2 + ((i + 0.5) * (w + 0.6)) / 10,
        h - 1.02,
        f + 1.5,
        [0, 0, 0],
        1,
        1,
      );
    for (const s of [-1, 1])
      b.beam('wood', DK, [s * (w / 2 + 0.1), -0.3, f + 1.45], [s * (w / 2 + 0.1), h - 0.85, f + 1.45], 0.11);
    [
      ['#d94b37', -2.3],
      ['#e9a53a', -1.2],
      ['#7aa84c', 1.2],
      ['#8a5a9b', 2.3],
    ].forEach(([c, x]) => {
      crate(b, x, f + 1.05, c, 0, -0.02);
    });
    for (const x of [-2, -0.7, 0.7, 2]) lantern(b, x, h - 1.28, f + 1.35, 0.8);
    if (!shop) b.board('市場', 0, h + 0.05, f + 0.62, 2.3, 0.85, '#f6e7c5', '#3a2013');
  } else {
    const s = w / 3;
    if (kind !== 4) for (const x of [-s, s]) win(b, x, 0.95, f, s - 0.55, 1.15, 5);
    b.geo('glow', '#ffdf9f', new T.PlaneGeometry(s - 0.3, 1.9), 0, 0.98, f + 0.04);
    for (let i = 0; i <= 4; i++)
      b.box(
        'wood',
        DK,
        -(s - 0.3) / 2 + ((s - 0.3) * i) / 4,
        0.03,
        f + 0.07,
        i % 2 ? 0.05 : 0.1,
        1.9,
        0.06,
        [0, 0, 0],
        0.01,
      );
    for (const y of [0.55, 1, 1.45]) b.box('wood', MD, 0, y, f + 0.07, s - 0.3, 0.04, 0.05, [0, 0, 0], 0.01);
    const n = shop ? '' : ['', '学', '茶', '音', '書'][kind],
      c = ['', '#2f5a86', '#b83a2c', '#5d3f7a', '#2e3338'][kind];
    for (let i = 0; i < 3; i++)
      b.flag(i === 1 ? n : '', -0.55 + i * 0.55, 2.02, f + 0.98, 0.53, 0.72, c, '#fff', true, 1);
  }
  if (kind === 1) {
    if (!shop) b.board('学校', -w / 3, 2.62, f + 1.0, 1.6, 0.62, '#f6e7c5', '#3a2013');
    const t = b.at(0, h + 1.25, 0.2);
    t.box('plaster', wall, 0, 0, 0, 1.7, 1.9, 1.7);
    for (const a of [-1, 1])
      for (const c of [-1, 1]) t.box('wood', DK, a * 0.83, 0, c * 0.83, 0.14, 1.9, 0.14);
    for (const r of [0, PI / 2]) {
      const q = t.at(0, 1.05, 0, r);
      q.geo('paint', '#fffaf0', new T.CylinderGeometry(0.52, 0.52, 0.08, 28), 0, 0, 0.88, [PI / 2, 0, 0]);
      q.geo('wood', DK, new T.TorusGeometry(0.54, 0.05, 8, 28), 0, 0, 0.92);
      q.box('paint', '#33201a', 0, 0, 0.94, 0.05, 0.38, 0.03);
      q.box('paint', '#33201a', 0.12, -0.02, 0.94, 0.28, 0.05, 0.03);
    }
    hip(t, { y: 1.9, w: 1.7, d: 1.7, h: 1.15, o: 0.42, col: roof, snow });
    t.ball('gloss', '#d9a441', 0, 3.2, 0, 0.11, 0.2, 0.11);
    k.cyl('paint', '#dfe3e6', w / 2 + 0.9, 0, f + 1, 0.04, 0.05, 5.2, 8);
    k.flag('', w / 2 + 1.6, 5.1, f + 1, 1.35, 0.9, '#ffffff', '', false, 0.8);
    k.geo(
      'cloth',
      '#c8322b',
      new T.CircleGeometry(0.26, 20),
      w / 2 + 1.55,
      4.65,
      f + 1.03,
      [0, 0, 0],
      1,
      0.4,
    );
  }
  if (kind === 2) {
    const X = w / 2 + 0.7,
      Z = f + 1.45;
    k.cyl('wood', DK, X, 0, Z, 0.05, 0.05, 2.9, 8);
    const um = surf(16, 3, (u, v) => {
      const a = u * PI * 2;
      return [
        Math.cos(a) * v * 1.6,
        2.95 - v * v * 0.55 - 0.05 * Math.abs(Math.sin(a * 8)) * v,
        -Math.sin(a) * v * 1.6,
      ];
    });
    k.geo('cloth', '#c23a2b', um, X, 0, Z);
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8;
      k.beam('wood', '#f3dcb2', [X, 2.97, Z], [X + Math.cos(a) * 1.58, 2.42, Z + Math.sin(a) * 1.58], 0.03);
    }
    bench(k, X - 0.2, Z + 0.35, '#c23a2b');
    bench(k, -w / 3 - 0.2, f + 1.7, '#c23a2b');
    k.lathe(
      'gloss',
      '#5a7d5a',
      [
        [0, 0],
        [0.13, 0],
        [0.18, 0.12],
        [0.12, 0.24],
        [0, 0.25],
      ],
      X - 0.4,
      0.53,
      Z + 0.3,
    );
    pot(k, -w / 2 - 0.1, f + 1.2, '#f2c14e');
  }
  if (kind === 3) {
    const u = b.at(0, h - 0.1, -0.35);
    timber(u, w - 1, 2, d - 1.1, wall, 0.1);
    for (const x of [-1.45, 0, 1.45]) win(u, x, 0.62, (d - 1.1) / 2, 1.1, 0.95, 3);
    u.box('wood', MD, 0, 0.42, (d - 1.1) / 2 + 0.42, w - 0.8, 0.08, 0.12);
    for (let i = 0; i < 13; i++)
      u.box(
        'wood',
        MD,
        -(w - 0.8) / 2 + (i * (w - 0.8)) / 12,
        0.02,
        (d - 1.1) / 2 + 0.42,
        0.05,
        0.45,
        0.05,
        [0, 0, 0],
        0.01,
      );
    for (let i = 0; i < 6; i++) lantern(b, -w / 2 + 0.45 + (i * (w - 0.9)) / 5, h - 1.05, f + 1.12, 0.85);
    if (!shop) b.board('音楽', -w / 3, h + 0.2, f + 0.95, 1.6, 0.62, '#5d3f7a', '#fff4d6');
    const X = w / 2 + 0.75,
      Z = f + 1.2;
    for (const s of [-1, 1]) k.beam('wood', DK, [X + s * 0.42, 0, Z], [X + s * 0.42, 1.1, Z], 0.1);
    k.geo('gloss', '#8f3526', new T.CylinderGeometry(0.55, 0.55, 0.8, 24), X, 0.95, Z, [PI / 2, 0, 0]);
    k.geo('paint', '#f5ead2', new T.CylinderGeometry(0.5, 0.5, 0.84, 24), X, 0.95, Z, [PI / 2, 0, 0]);
  }
  if (kind === 4) {
    b.geo('glow', '#ffe6b0', new T.CircleGeometry(0.72, 32), -w / 3, 1.42, f + 0.05);
    b.geo('wood', DK, new T.TorusGeometry(0.74, 0.08, 8, 36), -w / 3, 1.42, f + 0.07);
    for (const a of [-0.35, 0, 0.35])
      b.box('wood', MD, -w / 3 + a, 0.75, f + 0.07, 0.04, 1.34, 0.04, [0, 0, 0], 0.01);
    [
      ['道', w / 3 - 0.42],
      ['美', w / 3 + 0.42],
    ].forEach(([c, x]) => {
      b.flag(c, x, 2.05, f + 0.14, 0.62, 1.55, '#fffdf6', '#231815', false, 0.25);
      b.beam('wood', DK, [x - 0.4, 2.06, f + 0.14], [x + 0.4, 2.06, f + 0.14], 0.07);
      b.beam('wood', DK, [x - 0.4, 0.5, f + 0.16], [x + 0.4, 0.5, f + 0.16], 0.07);
    });
    const X = w / 2 + 0.8,
      Z = f + 1;
    k.box('stone', '#ddd6c9', X, 0, Z, 0.95, 0.4, 0.95);
    k.beam('wood', '#b9834f', [X, 0.8, Z], [X + 0.35, 3.1, Z], 0.17);
    k.geo('paint', '#2b2422', new T.ConeGeometry(0.2, 0.62, 14), X - 0.05, 0.62, Z, [PI, 0, -0.15]);
  }
  if (kind === 3) gable(b, { y: h + 2, z: -0.35, w: w - 1, d: d - 1.1, h: 1.75, col: roof, wall, snow });
  else gable(b, { y: h, w, d, h: 2.25, col: roof, wall, snow });
}
function station(k, name, kana, snow) {
  const w = 5.4,
    d = 2.8;
  k.box('stone', '#ddd6c9', 0, 0, 0, w + 0.7, 0.3, d + 0.7);
  timber(k, w, 2.5, d, '#f7efe0', 0.3);
  win(k, -1.75, 1.15, d / 2, 1.2, 1.1, 4);
  win(k, 1.75, 1.15, d / 2, 1.2, 1.1, 4);
  k.box('paint', '#35505e', 0, 0.3, d / 2 + 0.02, 1.5, 2, 0.06);
  k.geo('glow', '#ffe6b0', new T.PlaneGeometry(1.25, 1.8), 0, 1.25, d / 2 + 0.07);
  k.box('wood', DK, 0, 0.3, d / 2 + 0.09, 0.07, 1.9, 0.05);
  k.board(name, 0, 2.95, d / 2 + 0.78, 2.5, 0.8, '#ffffff', '#23422f');
  k.board(kana, 0, 2.5, d / 2 + 0.8, 1.7, 0.36, '#2f7a55', '#ffffff');
  gable(k, { y: 2.8, w, d, h: 1.5, col: '#bd7a64', snow });
  pot(k, -w / 2 - 0.1, d / 2 + 0.7);
  pot(k, w / 2 + 0.1, d / 2 + 0.7, '#f2c14e');
}
function stall(k, c, snow) {
  for (const x of [-1.7, 1.7])
    for (const z of [-0.8, 0.95]) k.beam('wood', DK, [x, 0, z], [x, z < 0 ? 2.7 : 2.25, z], 0.12);
  k.box('wood', LT, 0, 0, 0.55, 3.5, 0.95, 0.8);
  k.box('wood', DK, 0, 0.92, 0.55, 3.7, 0.09, 0.95);
  for (let i = 0; i < 8; i++) {
    k.geo(
      'cloth',
      i % 2 ? '#fbf4e6' : c,
      new T.PlaneGeometry(0.5, 2.35, 1, 6),
      -1.75 + i * 0.5,
      2.48,
      0.2,
      [-1.31, 0, 0],
      1,
      0.25,
    );
    k.geo(
      'cloth',
      i % 2 ? '#fbf4e6' : c,
      new T.PlaneGeometry(0.5, 0.32, 1, 2),
      -1.75 + i * 0.5,
      2.03,
      1.34,
      [0, 0, 0],
      1,
      1,
    );
  }
  ['#d94b37', '#e9a53a', '#7aa84c'].forEach((q, i) => crate(k, -1.1 + i * 1.1, 0.55, q, 0, 1));
  lantern(k, -1.45, 1.72, 1.05, 0.65);
  lantern(k, 1.45, 1.72, 1.05, 0.65);
  if (snow) k.box('plaster', '#ffffff', 0, 2.5, -0.1, 3.8, 0.12, 1.6, [0.24, 0, 0], 0.05);
}
function tower(k, h, c, txt) {
  k.box('stone', '#9d9a94', 0, 0, 0, 4, 0.3, 3.6);
  k.geo(
    'glass',
    c,
    (() => {
      const g = chamfer(3.5, h, 3.2, 0.05),
        u = g.attributes.uv;
      for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) * 2.4) / 3.5, (u.getY(i) * 2.4) / 7);
      return g;
    })(),
    0,
    h / 2 + 0.3,
    0,
  );
  k.box('paint', '#d8d3c8', 0, h + 0.28, 0, 3.75, 0.28, 3.45);
  k.box('paint', '#a39d92', 0, h + 0.5, 0, 3.3, 0.05, 3);
  k.cyl('paint', '#e6e2d8', 0.8, h + 0.55, -0.5, 0.55, 0.55, 0.95, 16);
  k.box('paint', '#8d8a86', -0.8, h + 0.5, 0.3, 0.9, 0.55, 0.8);
  k.beam('paint', '#6a6a6a', [-1.2, h + 0.5, -0.9], [-1.2, h + 2.3, -0.9], 0.05);
  k.box('paint', '#3e5661', 0, 0.3, 1.62, 3, 1.9, 0.06);
  k.geo('glow', '#ffe6b0', new T.PlaneGeometry(2.7, 1.5), 0, 1.2, 1.67);
  for (let i = 0; i < 7; i++)
    k.geo(
      'cloth',
      i % 2 ? '#fff' : '#2f7a70',
      new T.PlaneGeometry(0.45, 0.9, 1, 3),
      -1.35 + i * 0.45,
      2.2,
      2,
      [-0.95, 0, 0],
      1,
      0.3,
    );
  k.board(txt, 2.05, h * 0.42, 1.35, 0.72, h * 0.42, '#c8452f', '#ffffff', true);
}
const vending = (k, x, z, c) => {
  const t = k.at(x, 0, z);
  t.box('gloss', c, 0, 0.08, 0, 1.05, 2, 0.75, [0, 0, 0], 0.07);
  t.box('glow', '#eaf6ff', 0, 0.98, 0.37, 0.85, 0.95, 0.04);
  [
    '#d94b37',
    '#3b7fb8',
    '#e9a53a',
    '#5d9a4c',
    '#d94b37',
    '#7a4a93',
    '#3b7fb8',
    '#e9a53a',
    '#5d9a4c',
    '#d94b37',
  ].forEach((q, i) =>
    t.cyl('gloss', q, -0.32 + (i % 5) * 0.16, 1.06 + (i > 4 ? 0.42 : 0), 0.42, 0.05, 0.05, 0.27, 8),
  );
  t.box('paint', '#2c2f36', 0, 0.3, 0.38, 0.7, 0.3, 0.03);
  t.box('paint', '#2c2f36', 0.32, 0.7, 0.38, 0.14, 0.2, 0.03);
};
const post = (k, x, z) => {
  k.cyl('stone', '#cdc6ba', x, 0, z, 0.42, 0.46, 0.14, 18);
  k.cyl('gloss', '#c8322b', x, 0.14, z, 0.34, 0.34, 1.35, 20);
  k.cyl('gloss', '#c8322b', x, 1.49, z, 0.4, 0.4, 0.1, 20);
  k.ball('gloss', '#c8322b', x, 1.57, z, 0.36, 0.2, 0.36);
  k.box('paint', '#2c1a12', x, 1.18, z + 0.33, 0.36, 0.07, 0.05);
  k.geo(
    'sign',
    '#fff',
    new T.PlaneGeometry(0.34, 0.34),
    x,
    0.8,
    z + 0.36,
    [0, 0, 0],
    1,
    0,
    sign('〒', 40, 40, '#c8322b', '#fff'),
  );
};
const lamp = (k, x, z) => {
  k.box('stone', '#cdc6ba', x, 0, z, 0.42, 0.16, 0.42);
  k.box('wood', DK, x, 0.14, z, 0.15, 2.35, 0.15);
  k.box('glow', '#ffd48a', x, 2.45, z, 0.44, 0.58, 0.44);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      k.box('wood', DK, x + a * 0.22, 2.42, z + b * 0.22, 0.05, 0.64, 0.05, [0, 0, 0], 0.01);
  hip(k, { x, y: 3.04, z, w: 0.5, d: 0.5, h: 0.36, o: 0.16, col: '#4c5560', lift: 0.05, tw: 0.03, td: 0.03 });
};
const toro = (k, x, z, s = 1) => {
  const t = k.at(x, 0, z, 0, s);
  t.cyl('stone', '#a8a59b', 0, 0, 0, 0.42, 0.5, 0.2, 6);
  t.cyl('stone', '#b5b1a6', 0, 0.2, 0, 0.16, 0.2, 0.9, 12);
  t.cyl('stone', '#a8a59b', 0, 1.1, 0, 0.42, 0.26, 0.2, 6);
  t.cyl('glow', '#ffd48a', 0, 1.3, 0, 0.2, 0.2, 0.36, 6);
  for (let i = 0; i < 6; i++)
    t.cyl(
      'stone',
      '#b5b1a6',
      Math.cos((i * PI) / 3) * 0.25,
      1.3,
      Math.sin((i * PI) / 3) * 0.25,
      0.04,
      0.04,
      0.36,
      6,
    );
  t.cyl('stone', '#9b978c', 0, 1.66, 0, 0.14, 0.55, 0.3, 6);
  t.ball('stone', '#b5b1a6', 0, 2.06, 0, 0.12, 0.17, 0.12);
};
const bike = (k, x, z, c, ry) => {
  const t = k.at(x, 0, z, ry);
  for (const s of [-0.55, 0.55]) {
    t.geo('paint', '#26262a', new T.TorusGeometry(0.36, 0.035, 8, 24), s, 0.4, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 6;
      t.beam(
        'paint',
        '#b9bdc2',
        [s + Math.cos(a) * 0.34, 0.4 + Math.sin(a) * 0.34, 0],
        [s - Math.cos(a) * 0.34, 0.4 - Math.sin(a) * 0.34, 0],
        0.012,
      );
    }
  }
  [
    [
      [-0.55, 0.4, 0],
      [-0.18, 0.95, 0],
    ],
    [
      [-0.55, 0.4, 0],
      [0.02, 0.4, 0],
    ],
    [
      [0.02, 0.4, 0],
      [-0.18, 1, 0],
    ],
    [
      [0.02, 0.4, 0],
      [0.42, 0.92, 0],
    ],
    [
      [-0.17, 0.9, 0],
      [0.42, 0.92, 0],
    ],
    [
      [0.55, 0.4, 0],
      [0.38, 1.15, 0],
    ],
  ].forEach(([a, b]) => t.beam('gloss', c, a, b, 0.05));
  t.beam('paint', '#444', [0.38, 1.15, -0.24], [0.38, 1.15, 0.24], 0.04);
  t.box('paint', '#3a2416', -0.19, 1, 0, 0.3, 0.07, 0.17);
  t.box('wood', LT, 0.62, 0.92, 0, 0.36, 0.26, 0.36);
};
const pole = (k, x, z) => {
  k.cyl('paint', '#8f8a80', x, 0, z, 0.09, 0.13, 6.4, 10);
  k.box('paint', '#6f6a62', x, 5.8, z, 1.5, 0.1, 0.1);
  for (const s of [-0.6, 0, 0.6]) k.cyl('paint', '#eee', x + s, 5.9, z, 0.05, 0.06, 0.18, 8);
  k.cyl('paint', '#a8a59b', x + 0.28, 4.6, z, 0.2, 0.2, 0.75, 12);
};

/* ---------- twelve landmarks ---------- */
const MARK = [
  (k) => {
    for (let i = 0; i < 3; i++)
      k.cyl('stone', '#cfcac0', 0, i * 0.22, 0, 3.1 - i * 0.45, 3.2 - i * 0.45, 0.22, 40);
    const a = [[0, 7.6, 0]],
      B = [
        [-2, 0.66, 1.1],
        [2, 0.66, 1.1],
        [0, 0.66, -1.9],
      ];
    for (const b of B) k.beam('plaster', '#f2f5f7', a[0], b, 0.42);
    for (const [p, q] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ]) {
      const f = (b, t) => b.map((v, i) => mix(v, a[0][i], t));
      k.beam('plaster', '#e3eaef', f(B[p], 0.18), f(B[q], 0.18), 0.26);
    }
    k.geo('gloss', '#d9a441', new T.TorusGeometry(0.55, 0.09, 10, 30), 0, 2.3, 0.55, [0.2, 0, 0]);
    k.cyl('stone', '#9db4c4', 0, 0.66, 0, 0.7, 0.8, 0.5, 24);
  },
  (k, s) => {
    k.box('stone', '#cdc6ba', 0, 0, 0, 6.6, 0.4, 4.4);
    k.box('wood', '#f4f1e8', 0, 0.4, 0, 6, 3, 3.8);
    for (let i = 0; i < 14; i++)
      k.box('paint', '#d8d3c5', 0, 0.5 + i * 0.2, 1.92, 6, 0.03, 0.03, [0, 0, 0], 0.005);
    for (const x of [-2.1, -1.1, 1.1, 2.1]) win(k, x, 1.3, 1.9, 0.62, 1.4, 2);
    k.box('wood', '#7b3b2a', 0, 0.4, 1.95, 1.05, 2.1, 0.1);
    gable(k, { y: 3.4, w: 6, d: 3.8, h: 1.9, col: '#b5432f', wall: '#f4f1e8', trim: '#f4f1e8', snow: s });
    const t = k.at(0, 3.6, 0.6);
    t.box('wood', '#f4f1e8', 0, 0, 0, 2.1, 3.6, 2.1);
    for (let r = 0; r < 4; r++) {
      const q = t.at(0, 2.6, 0, (r * PI) / 2);
      q.geo('paint', '#fffdf5', new T.CylinderGeometry(0.68, 0.68, 0.08, 32), 0, 0, 1.07, [PI / 2, 0, 0]);
      q.geo('paint', '#33302c', new T.TorusGeometry(0.7, 0.06, 8, 32), 0, 0, 1.1);
      q.box('paint', '#222', 0, 0, 1.13, 0.07, 0.52, 0.03);
      q.beam('paint', '#222', [0, 0, 1.13], [0.34, 0.16, 1.13], 0.06);
    }
    t.box('wood', '#e4dfd0', 0, 3.55, 0, 2.4, 0.2, 2.4);
    hip(t, { y: 3.75, w: 2.1, d: 2.1, h: 1.9, o: 0.35, col: '#b5432f', lift: 0.05, snow: s });
    t.beam('paint', '#555', [0, 5.5, 0], [0, 6.6, 0], 0.06);
  },
  (k, s) => {
    for (const [x, w, h, c] of [
      [-2, 3.9, 3.5, '#b5583f'],
      [2.1, 3.7, 3.1, '#a84e38'],
    ]) {
      const t = k.at(x, 0, x > 0 ? 0.35 : 0, PI / 2);
      t.box('stone', '#cdc6ba', 0, 0, 0, 5.2, 0.3, w + 0.3);
      t.box('brick', c, 0, 0.3, 0, 5, h, w);
      gable(t, {
        y: h + 0.3,
        w: 5,
        d: w,
        h: 1.6,
        o: 0.28,
        ox: 0.25,
        col: '#5b6068',
        wall: c,
        trim: '#e8dcc6',
        snow: s,
      });
      const f = k.at(x, 0, (x > 0 ? 0.35 : 0) + 2.5);
      f.box('wood', '#3f5a4b', 0, 0.3, 0.04, 1.4, 2, 0.1);
      f.geo('stone', '#e0d8c8', new T.TorusGeometry(0.78, 0.11, 8, 20, PI), 0, 2.3, 0.06);
      f.geo('paint', '#3f5a4b', new T.CircleGeometry(0.72, 20, 0, PI), 0, 2.3, 0.08);
      for (const q of [-1.2, 1.2]) win(f, q, 1.1, 0.02, 0.5, 1, 2);
      f.geo('glow', '#ffe6b0', new T.CircleGeometry(0.34, 20), 0, h + 0.75, 0.05);
      f.geo('stone', '#e0d8c8', new T.TorusGeometry(0.37, 0.07, 8, 22), 0, h + 0.75, 0.07);
    }
    barrel(k, -0.1, 3.3);
    barrel(k, 0.7, 3.4, 0.85);
  },
  (k) => {
    k.box('wood', LT, 0, 0, 0, 4, 0.75, 3.4);
    for (const s of [-1, 1])
      for (const x of [-1.5, -0.5, 0.5, 1.5]) k.box('wood', MD, x, 0, s * 1.72, 0.72, 0.75, 0.08);
    const p = [
        [0, 0.42],
        [0.5, 0.12],
        [1.05, 0],
        [1.75, 0.5],
        [2.2, 1.5],
        [2.28, 2.5],
        [1.9, 3.4],
        [1.2, 3.75],
        [0.55, 3.5],
        [0.12, 3.05],
        [0, 3],
      ],
      q = new T.SplineCurve(p.map((a) => new T.Vector2(...a))).getPoints(50),
      L = new T.LatheGeometry(q, 48),
      c = [],
      a = new T.Color('#c62f24'),
      b = new T.Color('#e8b04a');
    for (let i = 0; i < L.attributes.position.count; i++) {
      const X = L.attributes.position.getX(i),
        Y = L.attributes.position.getY(i),
        Z = L.attributes.position.getZ(i),
        n = clamp(sm(2.6, 3.7, Y) * 0.75 + noise(Math.atan2(Z, X) * 9, Y * 0.6) * 0.35 - 0.12),
        e = a.clone().lerp(b, n);
      c.push(e.r, e.g, e.b);
    }
    L.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    k.geo('gloss', null, L, 0, 0.7, 0);
    k.geo(
      'wood',
      DK,
      new T.TubeGeometry(new T.CatmullRomCurve3([V(0, 3.6, 0), V(0.1, 4.4, 0), V(0.5, 5, 0)]), 10, 0.1, 8),
    );
    k.geo(
      'gloss',
      '#5d9a3e',
      surf(8, 4, (u, v) => {
        const l = u * 2.1,
          w = Math.sin(u * PI) * 0.55;
        return [0.25 + l, 4.3 + Math.sin(u * 2.5) * 0.55 + Math.abs(v - 0.5) * 0.35, (v - 0.5) * 2 * w];
      }),
    );
    crate(k, -2.9, 1.4, '#c62f24', 0.3);
    crate(k, 2.9, 1.3, '#d7a93a', -0.25);
  },
  (k) => {
    const C = ['#e0567d', '#f0a93c', '#3f86b8', '#5f9f55', '#8a5a9b'];
    C.forEach((c, i) => {
      const x = -3 + i * 1.5,
        z = i % 2 ? 0.7 : -0.4,
        h = 6.6 + (i % 2) * 0.9;
      k.geo(
        'wood',
        '#8fa353',
        new T.TubeGeometry(
          new T.CatmullRomCurve3([V(x, 0, z - 0.9), V(x, h * 0.7, z - 0.8), V(x, h, z)]),
          12,
          0.07,
          8,
        ),
      );
      for (let j = 0; j < 46; j++) {
        const y = 1 - (2 * (j + 0.5)) / 46,
          a = j * 2.4,
          r = Math.sqrt(1 - y * y);
        k.ball(
          'paint',
          j % 4 ? c : '#fff4e6',
          x + Math.cos(a) * r * 0.68,
          h - 0.75 + y * 0.68,
          z + Math.sin(a) * r * 0.68,
          0.2,
        );
      }
      for (let j = 0; j < 9; j++) {
        const a = (j * PI * 2) / 9;
        k.geo(
          'cloth',
          j % 3 === 1 ? '#fff4e6' : j % 3 ? c : C[(i + 2) % 5],
          new T.PlaneGeometry(0.34, 3.6, 1, 8),
          x + Math.cos(a) * 0.5,
          h - 3.1,
          z + Math.sin(a) * 0.5,
          [0, PI / 2 - a, 0],
          1,
          2.2,
        );
      }
    });
    k.box('stone', '#ddd6c9', 0, 0, -0.5, 8, 0.18, 2.6);
  },
  (k) => {
    const H = 11.5,
      w = (t) => 2.45 * Math.pow(1 - t, 2.1) + 0.17 * (1 - t) + 0.07,
      n = 13,
      O = '#dd4f2e',
      W = '#fbf6ee';
    k.box('stone', '#cdc6ba', 0, 0, 0, 6, 0.25, 6);
    const P = (t, a, b) => [a * w(t), 0.25 + t * H * 0.88, b * w(t)],
      cs = [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1],
      ];
    for (let i = 0; i < n; i++) {
      const a = i / n,
        b = (i + 1) / n,
        c = (i > 5 && i < 8) || i > 10 ? W : O,
        h = mix(0.26, 0.1, a);
      cs.forEach((q, j) => {
        const r = cs[(j + 1) % 4];
        k.beam('gloss', c, P(a, ...q), P(b, ...q), h);
        if (i) k.beam('gloss', c, P(a, ...q), P(a, ...r), h * 0.6);
        if (i > 1) {
          k.beam('gloss', c, P(a, ...q), P(b, ...r), h * 0.42);
          k.beam('gloss', c, P(a, ...r), P(b, ...q), h * 0.42);
        }
      });
    }
    for (let j = 0; j < 4; j++) {
      const q = k.at(0, 0, 0, (j * PI) / 2),
        R = 2;
      q.geo('gloss', O, new T.TorusGeometry(1.35, 0.09, 8, 20, PI), 0, 0.9, 1.95);
    }
    k.box('gloss', W, 0, 4.55, 0, 2.3, 0.75, 2.3);
    k.box('glow', '#cfe9f5', 0, 4.8, 0, 2.34, 0.3, 2.34);
    k.box('gloss', O, 0, 5.28, 0, 2.1, 0.14, 2.1);
    k.box('gloss', W, 0, 8.25, 0, 0.95, 0.4, 0.95);
    k.beam('gloss', W, [0, 10.3, 0], [0, 12.6, 0], 0.12);
    k.beam('gloss', O, [0, 12.5, 0], [0, 13.6, 0], 0.07);
    k.box('plaster', '#e9e4d8', 0, 0.25, 0, 2.4, 1.3, 2.2);
  },
  (k) => {
    const c = '#aaa698';
    const leg = (a, b) =>
      k.geo(
        'stone',
        c,
        new T.TubeGeometry(
          new T.CatmullRomCurve3([V(a * 0.45, 3.2, 0), V(a * 1.05, 2.2, b), V(a * 1.75, 0, b * 1.6)]),
          14,
          0.24,
          10,
        ),
      );
    leg(-1, 0.2);
    leg(1, -0.1);
    k.cyl('stone', c, 0, 3.05, 0, 1.2, 0.72, 0.42, 6);
    k.cyl('glow', '#ffd48a', 0, 3.47, 0, 0.55, 0.55, 1.05, 6);
    for (let i = 0; i < 6; i++)
      k.cyl(
        'stone',
        c,
        Math.cos((i * PI) / 3) * 0.72,
        3.47,
        Math.sin((i * PI) / 3) * 0.72,
        0.11,
        0.11,
        1.05,
        8,
      );
    k.geo(
      'stone',
      c,
      new T.LatheGeometry(
        [
          [1.9, 0],
          [1.85, 0.14],
          [1.1, 0.42],
          [0.5, 0.95],
          [0.2, 1.15],
          [0, 1.18],
        ].map((a) => new T.Vector2(...a)),
        6,
      ),
      0,
      4.5,
      0,
    );
    k.ball('stone', c, 0, 5.95, 0, 0.27, 0.4, 0.27);
    for (let i = 0; i < 11; i++) {
      const a = i * 0.62,
        r = 2.4 + hash(i, 3) * 0.8;
      k.ball(
        'stone',
        '#8f8b80',
        Math.cos(a) * r,
        0.1,
        Math.sin(a) * r * 0.7,
        0.35 + hash(i, 1) * 0.35,
        0.28 + hash(i, 2) * 0.2,
        0.4,
      );
    }
    k.geo('gloss', '#5b9fb6', new T.CircleGeometry(2.3, 40), 0, 0.05, 0, [-PI / 2, 0, 0], [1, 0.72, 1]);
  },
  (k, s) => {
    k.box('stone', '#cdc6ba', 0, 0, 0, 5, 0.55, 5);
    k.box('stone', '#ddd6c9', 0, 0, 2.7, 1.7, 0.28, 0.7);
    let y = 0.55;
    for (let i = 0; i < 5; i++) {
      const w = 3.1 - i * 0.36,
        h = i ? 1.35 : 1.7;
      k.box('plaster', '#f3e6cd', 0, y, 0, w, h, w);
      for (let r = 0; r < 4; r++) {
        const q = k.at(0, y, 0, (r * PI) / 2);
        for (const x of [-w / 2, -w / 6, w / 6, w / 2]) q.box('wood', '#a43c2a', x, 0, w / 2, 0.14, h, 0.12);
        q.box('wood', '#a43c2a', 0, h - 0.16, w / 2 + 0.02, w, 0.15, 0.13);
        q.box('wood', '#6a2a1e', 0, 0.05, w / 2 + 0.02, w / 3 - 0.1, h * 0.72, 0.07);
        if (i)
          for (let j = 0; j < 9; j++)
            q.box(
              'wood',
              '#a43c2a',
              -w / 2 - 0.12 + (j * (w + 0.24)) / 8,
              0,
              w / 2 + 0.26,
              0.05,
              0.28,
              0.05,
              [0, 0, 0],
              0.01,
            );
        if (i) q.box('wood', '#a43c2a', 0, 0.27, w / 2 + 0.26, w + 0.5, 0.06, 0.07);
      }
      y += h;
      hip(k, {
        y,
        w,
        d: w,
        h: 0.62,
        o: 0.85 - i * 0.03,
        col: '#9aa09c',
        tw: w / 2 - 0.35,
        td: w / 2 - 0.35,
        lift: 0.32,
        snow: s,
      });
      y += 0.3;
    }
    k.cyl('gloss', '#b98a3c', 0, y + 0.25, 0, 0.07, 0.09, 2.6, 10);
    for (let i = 0; i < 8; i++)
      k.geo('gloss', '#c99a48', new T.TorusGeometry(0.32 - i * 0.02, 0.045, 8, 20), 0, y + 0.7 + i * 0.2, 0, [
        PI / 2,
        0,
        0,
      ]);
    k.ball('gloss', '#c99a48', 0, y + 2.9, 0, 0.13, 0.2, 0.13);
  },
  (k, s) => {
    const b = new T.CylinderGeometry(3.05, 4.1, 2.5, 4, 4);
    b.rotateY(PI / 4);
    const u = b.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 8, u.getY(i) * 1.05);
    k.geo('stone', '#a7a196', b.toNonIndexed(), 0, 1.25, 0);
    let y = 2.5;
    [
      [4.2, 1.35],
      [3.4, 1.2],
      [2.6, 1.1],
      [2, 1],
    ].forEach(([w, h], i) => {
      k.box('plaster', i === 3 ? '#2f3a38' : '#fbf7ee', 0, y, 0, w, h, w * 0.88);
      for (let r = 0; r < 4; r++) {
        const q = k.at(0, y, 0, (r * PI) / 2),
          z = (r % 2 ? w : w * 0.88) / 2;
        for (let j = 0; j < 4; j++)
          q.box(
            'paint',
            i === 3 ? '#d9a441' : '#2f3a38',
            (-1.5 + j) * w * 0.2,
            h * 0.35,
            z + 0.01,
            0.2,
            0.42,
            0.05,
          );
      }
      y += h;
      hip(k, {
        y,
        w,
        d: w * 0.88,
        h: 0.95,
        o: 0.62,
        col: '#4f8f7c',
        rib: '#d9a441',
        tw: i === 3 ? 0.8 : w / 2 - 0.45,
        td: i === 3 ? 0.1 : w * 0.44 - 0.45,
        lift: 0.28,
        snow: s,
      });
      if (i < 3)
        for (const z of [-1, 1]) {
          const q = k.at(0, y + 0.12, z * (w * 0.44 + 0.1), z < 0 ? PI : 0);
          q.geo(
            'plaster',
            '#fbf7ee',
            new T.CylinderGeometry(0.01, 0.95, 0.8, 3),
            0,
            0.32,
            0,
            [0, (PI / 6) * 0 + (PI / 2) * 0, 0],
            [1, 1, 0.3],
          );
          for (const e of [-1, 1]) q.beam('gloss', '#d9a441', [0, 0.86, 0.22], [e * 0.95, 0.02, 0.24], 0.11);
        }
      y += 0.42;
    });
    k.box('tile', '#4f8f7c', 0, y + 0.45, 0, 1.9, 0.22, 0.35);
    for (const e of [-1, 1])
      k.geo('gloss', '#e0ac45', new T.ConeGeometry(0.16, 0.75, 10), e * 0.85, y + 0.95, 0, [0, 0, -e * 0.35]);
  },
  (k) => {
    const c = '#d2492c';
    k.geo('gloss', '#4f9fc0', new T.CircleGeometry(3.7, 48), 0, 0.06, 0, [-PI / 2, 0, 0], [1, 0.75, 1]);
    k.geo('stone', '#ddd6c9', new T.TorusGeometry(3.7, 0.2, 8, 48), 0, 0.03, 0, [PI / 2, 0, 0], [1, 0.75, 1]);
    for (const s of [-1, 1]) {
      k.geo('gloss', c, new T.CylinderGeometry(0.34, 0.5, 5.9, 18), s * 2.05, 2.95, 0, [0, 0, s * 0.06]);
      for (const z of [-1.35, 1.35]) {
        k.cyl('gloss', c, s * 2.15, 0, z, 0.2, 0.26, 2.7, 14);
        k.cyl('tile', '#4c5560', s * 2.15, 2.7, z, 0.1, 0.36, 0.25, 14);
      }
      for (const y of [1.1, 2.1]) k.box('gloss', c, s * 2.12, y, 0, 0.2, 0.22, 3.2);
    }
    k.box('gloss', c, 0, 4.35, 0, 5.9, 0.36, 0.34);
    const N = 16;
    for (let i = 0; i < N; i++) {
      const f = (t) => {
        const x = -3.6 + 7.2 * t;
        return [x, 5.75 + 0.055 * x * x, 0];
      };
      k.beam('gloss', c, f(i / N), f((i + 1) / N), 0.42);
      const g2 = (t) => {
        const q = f(t);
        return [q[0] * 1.05, q[1] + 0.32, 0];
      };
      k.beam('tile', '#474d55', g2(i / N), g2((i + 1) / N), 0.3);
    }
    k.box('wood', DK, 0, 4.72, 0.05, 0.85, 1.05, 0.2);
    k.box('gloss', '#d9a441', 0, 4.8, 0.17, 0.6, 0.88, 0.05);
  },
  (k) => {
    const t = k.at(0, 0, 0.2);
    t.box('wood', MD, 0, 0.35, 0, 5.4, 0.85, 1.9);
    t.box('wood', LT, 0, 1.2, 0.25, 5.8, 0.12, 2.5);
    for (const x of [-2.6, 2.6]) for (const z of [-1, 1.2]) t.beam('wood', DK, [x, 0, z], [x, 3.4, z], 0.14);
    gable(t, { y: 3.3, w: 5.6, d: 2.6, h: 0.95, o: 0.35, ox: 0.3, col: '#a8402f' });
    for (let i = 0; i < 4; i++)
      t.flag(
        ['ラ', 'ー', 'メ', 'ン'][i] === 'ー' ? '｜' : ['ラ', 'ー', 'メ', 'ン'][i],
        -1.95 + i * 1.3,
        3.15,
        1.45,
        1.24,
        1.05,
        '#c23a2b',
        '#fff',
        false,
        0.8,
      );
    for (const x of [-2.75, 2.75]) lantern(t, x, 2.5, 1.5, 1.3);
    for (let i = 0; i < 4; i++) {
      t.cyl('gloss', '#c23a2b', -1.8 + i * 1.2, 0.78, 1.95, 0.27, 0.27, 0.12, 16);
      t.cyl('paint', '#444', -1.8 + i * 1.2, 0, 1.95, 0.05, 0.17, 0.8, 8);
    }
    for (const x of [-1.6, -0.3, 1.1]) {
      t.lathe(
        'gloss',
        '#fff6ea',
        [
          [0, 0],
          [0.12, 0],
          [0.28, 0.22],
          [0.3, 0.24],
          [0.24, 0.2],
          [0, 0.18],
        ],
        x,
        1.32,
        0.8,
      );
      t.cyl('paint', '#e8bf6a', x, 1.48, 0.8, 0.22, 0.2, 0.03, 14);
    }
    for (const s of [-1, 1]) t.geo('wood', DK, new T.TorusGeometry(0.45, 0.08, 8, 24), s * 1.8, 0.42, 1.02);
    const b = t.at(0, 4.35, -0.1);
    b.lathe(
      'gloss',
      '#b8322a',
      [
        [0, 0],
        [0.62, 0],
        [0.66, 0.2],
        [1.35, 0.85],
        [1.72, 1.55],
        [1.64, 1.58],
        [1.25, 0.95],
        [0, 0.7],
      ],
      0,
      0,
      0,
      1,
      40,
    );
    b.cyl('paint', '#d99a45', 0, 1.3, 0, 1.55, 1.5, 0.08, 40);
    for (let i = 0; i < 16; i++)
      b.geo(
        'paint',
        i % 2 ? '#f6dc98' : '#efcd7c',
        new T.TorusGeometry(0.35 + hash(i, 1) * 0.75, 0.05, 6, 26, 2 + hash(i, 2) * 3),
        (hash(i, 3) - 0.5) * 0.5,
        1.39 + hash(i, 5) * 0.08,
        (hash(i, 4) - 0.5) * 0.5,
        [PI / 2, 0, hash(i, 6) * 6],
      );
    b.ball('gloss', '#fffaf0', -0.6, 1.45, 0.55, 0.38, 0.17, 0.3);
    b.ball('gloss', '#f09a2d', -0.6, 1.55, 0.57, 0.19, 0.12, 0.17);
    b.box('paint', '#25382b', 0.75, 1.3, -0.8, 0.75, 1.1, 0.06, [-0.2, 0.2, 0]);
    for (let i = 0; i < 3; i++)
      b.cyl(
        'paint',
        '#f3c0a4',
        0.55 + i * 0.12,
        1.4 + i * 0.05,
        0.45 - i * 0.2,
        0.36,
        0.36,
        0.07,
        20,
        [0.15, 0, -0.1],
      );
    for (const z of [0, 0.2]) b.beam('wood', '#8a3b25', [0.2, 1.5, -0.3 + z], [2.6, 3.1, -1.3 + z], 0.08);
  },
  (k) => {
    const c = '#b83a28';
    k.box('stone', '#d8d0bd', 0, 0, 0, 8.4, 0.35, 3.6);
    for (const x of [-3.1, -1.25, 1.25, 3.1])
      for (const z of [-0.75, 0.75]) {
        k.cyl('stone', '#c4bca8', x, 0.35, z, 0.34, 0.38, 0.25, 16);
        k.cyl('gloss', c, x, 0.6, z, 0.24, 0.26, 3, 18);
      }
    k.box('gloss', c, 0, 3.45, 0, 7.2, 0.35, 2);
    k.box('gloss', '#2f6a62', 0, 3.78, 0, 6.8, 0.16, 1.8);
    hip(k, {
      y: 3.95,
      w: 7.2,
      d: 2.2,
      h: 0.85,
      o: 0.75,
      col: '#b9583a',
      rib: '#e6d3b3',
      tw: 2.4,
      td: 0.7,
      lift: 0.34,
    });
    k.box('gloss', c, 0, 4.5, 0, 4.6, 0.95, 1.4);
    for (const x of [-2, -1.35, 1.35, 2]) k.box('gloss', '#2f6a62', x, 4.62, 0.72, 0.36, 0.62, 0.06);
    k.board('守礼之邦', 0, 4.62, 0.78, 2.2, 0.66, '#20332f', '#e9bd58');
    hip(k, {
      y: 5.45,
      w: 4.7,
      d: 1.6,
      h: 1.15,
      o: 0.72,
      col: '#b9583a',
      rib: '#e6d3b3',
      tw: 2.1,
      td: 0.1,
      lift: 0.34,
    });
    for (const e of [-1, 1]) k.geo('stone', '#e6d3b3', new T.ConeGeometry(0.17, 0.5, 8), e * 2.05, 6.75, 0);
    for (const e of [-1, 1]) {
      k.box('stone', '#d8d0bd', e * 3.9, 0.35, 1.45, 0.8, 0.55, 0.7);
      k.ball('stone', '#c9925f', e * 3.9, 1.25, 1.45, 0.32, 0.38, 0.42);
      k.ball('stone', '#c9925f', e * 3.9, 1.68, 1.65, 0.27, 0.27, 0.27);
      for (const q of [-1, 1]) k.ball('stone', '#c9925f', e * 3.9 + q * 0.18, 1.92, 1.55, 0.09);
    }
  },
];

/* ---------- plants: round, painted clumps instead of single leaves ---------- */
const PAL = {
  green: ['#2f7d3a', '#5cb345', '#b6e067'],
  fall: ['#8f3a1c', '#e8742f', '#ffb84d'],
  red: ['#8c2a22', '#dd4b35', '#ff9455'],
  gold: ['#a86a1c', '#f0ae35', '#ffe07a'],
  olive: ['#5f8a34', '#94b844', '#d0dd72'],
  pink: ['#d9699a', '#ffa9c9', '#ffe3ee'],
  snow: ['#6f9fae', '#dcebf3', '#ffffff'],
  pine: ['#1f6448', '#3f9560', '#8fcb76'],
  pinesnow: ['#2c7263', '#8fc0b6', '#ffffff'],
  palm: ['#2f8f3f', '#62bd4a', '#bfe56c'],
};
const fib = (n) =>
  [...Array(n)].map((_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n,
      a = i * 2.39996 + hash(i, n) * 0.5,
      q = Math.sqrt(1 - y * y);
    return V(Math.cos(a) * q, y, Math.sin(a) * q);
  });
const ramp = (p, t) => {
  const [a, b, c] = PAL[p].map((h) => new T.Color(h));
  t = clamp(t);
  return t < 0.5 ? a.lerp(b, t * 2) : b.lerp(c, t * 2 - 1);
};
/* a ball covered in soft bumps, dark in the creases and light on top */
function puff(k, pal, x, y, z, rx, ry, rz, o = {}) {
  const n = o.n || 22,
    [su, sv] = o.s || (small ? [18, 12] : [26, 17]),
    C = fib(n),
    a0 = 2.35 / Math.sqrt(n),
    G = new T.SphereGeometry(1, su, sv),
    P = G.attributes.position,
    N = G.attributes.normal,
    c = new Float32Array(P.count * 3),
    s = new Float32Array(P.count),
    d = V(0, 0, 0),
    lo = o.lo ?? y - ry,
    hi = o.hi ?? y + ry;
  for (let i = 0; i < P.count; i++) {
    d.fromBufferAttribute(P, i);
    let b = 9,
      B;
    for (const q of C) {
      const e = d.angleTo(q);
      if (e < b) {
        b = e;
        B = q;
      }
    }
    const e = clamp(b / a0),
      r = 0.86 + 0.25 * Math.sqrt(1 - e * e * 0.96),
      nn = d.clone().multiplyScalar(1.05).addScaledVector(B, -0.5);
    N.setXYZ(i, nn.x / rx, nn.y / ry, nn.z / rz);
    P.setXYZ(i, d.x * r * rx, d.y * r * ry, d.z * r * rz);
    const yy = y + d.y * r * ry,
      h = (yy - lo) / (hi - lo),
      q = ramp(pal, h * 0.82 + B.y * 0.16 - 0.5 * Math.pow(e, 2.5) + 0.14);
    c.set([q.r, q.g, q.b], i * 3);
    s[i] = o.sw === 0 ? 0 : yy / 4;
  }
  N.needsUpdate = true;
  G.normalizeNormals();
  G.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  G.setAttribute('sw', new T.Float32BufferAttribute(s, 1));
  k.geo('leaf', null, G, x, y, z);
}
/* one skirt of a fir tree */
function skirt(k, pal, y, r, h, sg, f) {
  const G = surf(sg, 3, (u, v) => {
      const a = -u * PI * 2,
        w = 1 + 0.1 * v * Math.cos(a * 7);
      return [
        Math.cos(a) * r * v * w,
        y + h * (1 - Math.pow(v, 1.25)) - (1 - w) * -0.55 * v,
        Math.sin(a) * r * v * w,
      ];
    }),
    P = G.attributes.position,
    N = G.attributes.normal,
    c = [],
    s = [];
  for (let i = 0; i < P.count; i++) {
    const X = P.getX(i),
      Z = P.getZ(i),
      q = Math.hypot(X, Z) / r,
      b = ramp(pal, f * 0.3 + 0.75 - q * 0.75 + 0.1 * Math.cos(Math.atan2(Z, X) * 7) * q);
    c.push(b.r, b.g, b.b);
    s.push(P.getY(i) / 5);
    const n = V(X / r, 0.75, Z / r).normalize();
    N.setXYZ(i, n.x, n.y, n.z);
  }
  G.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  G.setAttribute('sw', new T.Float32BufferAttribute(s, 1));
  k.geo('leaf', null, G);
}
const one = (f) => {
  const b = new Bag(3);
  f(kit(b));
  return b.build().children.map((m) => [m.geometry, m.material]);
};
const PLANT = {};
function plant(id) {
  if (PLANT[id]) return PLANT[id];
  const [t, v] = id.split('-'),
    n = +v || 0,
    bark = t === 'pink' ? '#7d5148' : '#8a5f3c';
  return (PLANT[id] = one((k) => {
    if (t === 'palm') {
      const c = new T.CatmullRomCurve3([V(0, 0, 0), V(0.25 + n * 0.2, 2.2, 0), V(0.9 + n * 0.2, 4.6, 0.1)]);
      k.geo('leaf', '#a9835a', new T.TubeGeometry(c, 8, 0.19, 7));
      const e = c.getPoint(1);
      for (let i = 0; i < 9; i++) {
        const a = (i * PI * 2) / 9 + hash(i, n) * 0.35,
          l = 2.7 + hash(i, 4) * 0.5,
          u = 0.6 + hash(i, 2) * 0.6,
          G = surf(2, 6, (q, v) => {
            const x = v * l,
              y = Math.sin(v * 2.4) * u - v * v * 1.7,
              s = (q - 0.5) * 1.25 * Math.pow(Math.sin(PI * (v * 0.86 + 0.12)), 0.7);
            return [
              e.x + Math.cos(a) * x - Math.sin(a) * s,
              e.y + y - Math.abs(s) * 0.4,
              e.z + Math.sin(a) * x + Math.cos(a) * s,
            ];
          }),
          C = [],
          w = [];
        for (let j = 0; j <= 6; j++)
          for (let q = 0; q < 3; q++) {
            const b = ramp('palm', 0.2 + (j / 6) * 0.5 + (q === 1 ? 0.2 : 0));
            C.push(b.r, b.g, b.b);
            w.push(0.5 + (j / 6) * 1.6);
          }
        G.setAttribute('color', new T.Float32BufferAttribute(C, 3));
        G.setAttribute('sw', new T.Float32BufferAttribute(w, 1));
        k.geo('leaf', null, G);
      }
      for (let i = 0; i < 3; i++)
        k.ball(
          'leaf',
          '#8a5a33',
          e.x + Math.cos(i * 2.1) * 0.24,
          e.y - 0.2,
          e.z + Math.sin(i * 2.1) * 0.24,
          0.18,
        );
    } else if (t === 'pine' || t === 'pinesnow') {
      k.cyl('leaf', bark, 0, 0, 0, 0.17, 0.25, 1.1, 7);
      for (let i = 0; i < 4; i++)
        skirt(k, t, 0.75 + i * 1.02, 1.65 - i * 0.36, 1.75 - i * 0.1, small ? 14 : 21, i / 3);
    } else if (t === 'bush') {
      const p = v === 'pink' ? 'green' : v,
        o = { lo: -0.2, hi: 1, n: 9, s: small ? [11, 7] : [14, 9] };
      puff(k, p, 0, 0.36, 0, 0.78, 0.52, 0.66, o);
      if (!small) puff(k, p, 0.56, 0.26, 0.22, 0.46, 0.38, 0.42, { ...o, n: 6, s: [10, 7] });
    } else if (t === 'mini') {
      if (v === 'snow') {
        k.cyl('leaf', bark, 0, 0, 0, 0.05, 0.07, 0.3, 5);
        for (let i = 0; i < 2; i++) skirt(k, 'pinesnow', 0.22 + i * 0.34, 0.42 - i * 0.13, 0.62, 8, i);
      } else puff(k, v, 0, 0.5, 0, 0.46, 0.46, 0.44, { n: 6, s: small ? [7, 5] : [9, 6], sw: 0 });
    } else {
      k.cyl('leaf', bark, 0, 0, 0, 0.2, 0.32, 2.2, 8);
      const o = { lo: 1.4, hi: 4.9 };
      if (n) {
        puff(k, t, 0, 3.05, 0, 1.75, 1.35, 1.65, { ...o, n: 30 });
        puff(k, t, 0.15, 4.05, -0.05, 1.1, 0.85, 1.05, { ...o, n: 18 });
      } else {
        puff(k, t, -0.1, 3.1, 0, 1.55, 1.5, 1.5, { ...o, n: 28 });
      }
    }
  }));
}
/* many copies of one plant: [x,y,z,scale,turn] */
function grove(o, id, at) {
  if (!at.length) return;
  const m = new T.Matrix4(),
    q = new T.Quaternion();
  for (const [g, mt] of plant(id)) {
    const I = new T.InstancedMesh(g, mt, at.length);
    at.forEach(([x, y, z, s, a], i) => {
      I.setMatrixAt(
        i,
        m.compose(V(x, y, z), q.setFromAxisAngle(up, a), V(s, s * (0.94 + hash(i, 1) * 0.14), s)),
      );
      const v = 0.95 + hash(i, 7) * 0.1;
      I.setColorAt(i, new T.Color(v, v, v));
    });
    I.castShadow = !/tuft|flower/.test(id);
    I.receiveShadow = true;
    I.frustumCulled = false;
    o.add(I);
  }
}

/* ---------- Mochi, drawn like the app's Mochi: brown outline, brows, open smile ---------- */
const INK = '#4a2312';
function mochi() {
  const b = new Bag(5),
    k = kit(b),
    prof2 = [
      [0, 0],
      [0.62, 0.0],
      [0.98, 0.1],
      [1.08, 0.42],
      [0.96, 0.88],
      [0.6, 1.24],
      [0, 1.38],
    ],
    p = new T.SplineCurve(prof2.map((a) => new T.Vector2(...a))).getPoints(18).map((q) => [q.x, q.y]);
  k.lathe('paint', '#fff8ee', p, 0, 0, 0, 1, 30);
  const rad = (y) => {
      for (let i = 9; i < p.length; i++)
        if (p[i][1] >= y && p[i - 1][1] <= y)
          return mix(p[i - 1][0], p[i][0], (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1] || 1));
      return 0.5;
    },
    on = (a, y, o = 0.02) => [Math.sin(a) * (rad(y) + o), y, Math.cos(a) * (rad(y) + o)];
  k.geo(
    'paint',
    '#ffffff',
    surf(30, 1, (u, v) => {
      const a = u * PI * 2,
        y = 0.99 - v * 0.2,
        r = rad(y) + 0.035;
      return [Math.sin(a) * r, y, Math.cos(a) * r];
    }),
  );
  for (const y of [0.79, 0.99])
    k.geo('paint', INK, new T.TorusGeometry(rad(y) + 0.03, 0.02, 5, 30), 0, y, 0, [PI / 2, 0, 0]);
  k.ball('paint', '#e8432e', 0, 0.9, rad(0.9) + 0.03, 0.1, 0.09, 0.03);
  for (const s of [-1, 1]) {
    k.ball('paint', INK, ...on(s * 0.36, 0.6, -0.01), 0.1, 0.135, 0.05, [0, s * 0.36, 0]);
    k.ball('glow', '#ffffff', ...on(s * 0.36 + 0.045, 0.65, 0.03), 0.04, 0.045, 0.02);
    k.beam('paint', INK, on(s * 0.5, 0.79 - 0.0, 0.02), on(s * 0.24, 0.735, 0.03), 0.045);
    k.ball('paint', '#ff9d8f', ...on(s * 0.72, 0.4, -0.02), 0.14, 0.08, 0.04, [0, s * 0.72, 0]);
  }
  k.geo(
    'paint',
    INK,
    new T.CircleGeometry(0.17, 18, PI, PI),
    0,
    0.44,
    rad(0.4) + 0.018,
    [-0.06, 0, 0],
    [1, 1.15, 1],
  );
  k.geo(
    'paint',
    '#e8506e',
    new T.CircleGeometry(0.128, 18, PI, PI),
    0,
    0.42,
    rad(0.4) + 0.03,
    [-0.06, 0, 0],
    [1, 1.12, 1],
  );
  for (const s of [-1, 1])
    k.ball('paint', '#ffffff', 1.16, 0.9 + s * 0.12, -0.3, 0.27, 0.1, 0.07, [0, 0.4, s * 0.6]);
  const o = b.build();
  for (const m of o.children) {
    m.castShadow = m.receiveShadow = false;
    if (m.material === M.glow) m.material = new T.MeshBasicMaterial({ color: '#fff' });
  }
  const L = new T.LatheGeometry(
      p.map((q) => new T.Vector2(q[0] ? q[0] + 0.045 : 0, (q[1] - 0.66) * 1.055 + 0.65)),
      30,
    ),
    h = new T.Mesh(L, new T.MeshBasicMaterial({ color: INK, side: T.BackSide }));
  o.add(h);
  const G = new T.Group();
  G.add(o);
  G.body = o;
  return G;
}
/* soft round shadow for everything that moves */
const SHD = new T.MeshBasicMaterial({
  map: tex(
    64,
    64,
    (x) => {
      const a = x.createRadialGradient(32, 32, 4, 32, 32, 31);
      a.addColorStop(0, 'rgba(255,255,255,1)');
      a.addColorStop(0.6, 'rgba(255,255,255,.75)');
      a.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = a;
      x.fillRect(0, 0, 64, 64);
    },
    false,
  ),
  color: '#2c2038',
  transparent: true,
  opacity: 0.34,
  depthWrite: false,
});
const blob = (w, d = w) => new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-PI / 2), SHD);
function folk(c, h, i) {
  const b = new Bag(i + 2),
    k = kit(b);
  k.lathe(
    'gloss',
    c,
    [
      [0, 0],
      [0.3, 0],
      [0.33, 0.1],
      [0.27, 0.55],
      [0.17, 0.86],
      [0, 0.88],
    ],
    0,
    0,
    0,
    1,
    20,
  );
  k.geo('gloss', '#fff4e0', new T.CylinderGeometry(0.285, 0.3, 0.1, 20, 1, true), 0, 0.45, 0);
  k.ball('gloss', '#f3cfa8', 0, 1.12, 0, 0.29, 0.28, 0.28);
  k.ball('gloss', h, 0, 1.2, -0.05, 0.31, 0.27, 0.3);
  k.ball('gloss', h, 0, 1.48, -0.08, 0.1);
  for (const s of [-1, 1]) {
    k.ball('paint', '#2b1710', s * 0.1, 1.1, 0.275, 0.026, 0.035, 0.02);
    k.ball('paint', '#ee9a86', s * 0.17, 1.03, 0.235, 0.045, 0.025, 0.02);
  }
  for (let j = 0; j < 5; j++) {
    const a = -0.6 + j * 0.3;
    k.ball('paint', '#fff4e0', Math.sin(a) * 0.3, 0.22, Math.cos(a) * 0.3, 0.04);
  }
  return b.build();
}
function train(n = 3, boat) {
  const b = new Bag(8),
    k = kit(b);
  if (boat) {
    k.geo(
      'gloss',
      '#fbf7ee',
      surf(14, 6, (u, v) => {
        const a = (v - 0.5) * PI,
          x = (u - 0.5) * 5.2,
          w = 0.95 * Math.pow(1 - Math.pow(Math.abs(u * 2 - 1), 3.2), 0.6);
        return [x, 0.1 - Math.cos(a) * 0.62 * Math.sqrt(w) + Math.abs(u - 0.5) ** 3 * 2, Math.sin(a) * w];
      }).toNonIndexed(),
    );
    k.box('wood', LT, 0, 0.0, 0, 4, 0.12, 1.3);
    k.box('gloss', '#fff', -0.5, 0.1, 0, 1.7, 0.9, 1);
    k.box('glow', '#bfe3f2', -0.5, 0.45, 0, 1.75, 0.32, 1.04);
    k.box('gloss', '#c8452f', -0.5, 1, 0, 1.9, 0.1, 1.15);
    k.cyl('gloss', '#ff8a3d', -0.9, 1.1, 0, 0.16, 0.18, 0.6, 14);
    return b.build();
  }
  for (let i = 0; i < n; i++) {
    const X = -i * 4.5;
    k.box('gloss', '#fbfaf6', X, 0.38, 0, 4.3, 1.5, 1.55, [0, 0, 0], 0.28);
    k.box('gloss', '#2f7a6a', X, 0.55, 0, 4.34, 0.2, 1.6, [0, 0, 0], 0.04);
    k.box('gloss', '#ff8a3d', X, 0.78, 0, 4.34, 0.09, 1.6, [0, 0, 0], 0.02);
    for (let j = 0; j < 5; j++)
      k.box('glow', '#cfe8f2', X - 1.6 + j * 0.8, 1.08, 0, 0.56, 0.42, 1.6, [0, 0, 0], 0.05);
    k.box('paint', '#8d949b', X, 1.86, 0, 2.2, 0.14, 0.8);
    for (const s of [-1.3, 1.3])
      for (const z of [-0.6, 0.6])
        k.geo('paint', '#33363b', new T.CylinderGeometry(0.27, 0.27, 0.16, 16), X + s, 0.27, z, [
          PI / 2,
          0,
          0,
        ]);
    if (!i) {
      k.box('glow', '#cfe8f2', 2.13, 1, 0, 0.08, 0.55, 1.15);
      for (const z of [-0.5, 0.5]) k.ball('glow', '#fff4c8', 2.16, 0.62, z, 0.09);
    }
  }
  return b.build();
}

export {
  hip,
  gable,
  win,
  lantern,
  V,
  PI,
  clamp,
  mix,
  sm,
  seed,
  hash,
  noise,
  fbm,
  mk,
  U,
  small,
  tex,
  M,
  surf,
  Bag,
  kit,
  BALL,
  house,
  station,
  stall,
  tower,
  vending,
  post,
  lamp,
  toro,
  bike,
  pole,
  barrel,
  crate,
  pot,
  bench,
  MARK,
  PLANT,
  one,
  grove,
  mochi,
  blob,
  SHD,
  folk,
  train,
};
