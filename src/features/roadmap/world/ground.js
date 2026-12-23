/* The ground, the water and whatever falls from the sky (snow, leaves, petals). */
import * as T from 'three';
import { PI, U, clamp, hash, mix, tex } from './art.js';

/* ---------- ground: soft colours, and paving drawn from the distance to the road ---------- */
function groundMat(data, w, h, size) {
  const t = new T.DataTexture(data, w, h);
  t.colorSpace = T.NoColorSpace;
  t.magFilter = t.minFilter = T.LinearFilter;
  t.needsUpdate = true;
  const m = new T.MeshLambertMaterial({ map: t });
  m.onBeforeCompile = (s) => {
    s.uniforms.uZ = { value: new T.Vector2(...size) };
    s.uniforms.uR = { value: new T.Color(m.userData.road || '#eadcc2') };
    s.fragmentShader =
      'uniform vec2 uZ;uniform vec3 uR;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `vec4 q=texture2D(map,vMapUv);vec3 col=pow(q.rgb,vec3(2.2));float d=(q.a-.5)*4.;float aa=max(fwidth(d),.02);
vec2 w=vMapUv*uZ;w.y/=.72;float row=floor(w.y);w.x=w.x/1.25+.5*mod(row,2.);vec2 id=vec2(floor(w.x),row),f=fract(w);float tone=fract(sin(dot(id,vec2(12.9,78.2)))*43758.5);
vec2 fw=max(fwidth(w),vec2(.01));float gx=smoothstep(.0,.035+fw.x,min(f.x,1.-f.x)),gy=smoothstep(.0,.05+fw.y,min(f.y,1.-f.y));
vec3 pave=uR*(.93+.12*tone)*mix(.84,1.,gx*gy);float curb=smoothstep(-.34-aa,-.34+aa,d);pave=mix(pave,uR*1.1,curb);pave*=mix(1.,.8,smoothstep(.07,.0,abs(d+.36)));
col=mix(pave,col,smoothstep(-aa,aa,d));diffuseColor.rgb*=col;`,
      );
  };
  m.userData.t = t;
  return m;
}
function sheet(x0, z0, w, d, nx, nz, H, mat) {
  const g = new T.PlaneGeometry(w, d, nx, nz);
  g.rotateX(-PI / 2);
  g.translate(x0 + w / 2, 0, z0 + d / 2);
  const p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    p.setY(i, H(p.getX(i), p.getZ(i)));
    uv.setY(i, 1 - uv.getY(i));
  }
  g.computeVertexNormals();
  const m = new T.Mesh(g, mat);
  m.receiveShadow = true;
  return m;
}
/* ---------- water: flat bands of colour, foam lines, a few soft glints ---------- */
const WAT = { uT: U.t, uN: U.night };
function water(y, x0, z0, w, d, nx, nz, land, o) {
  const a = new Uint8Array(nx * nz * 4);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const v = clamp(-land(x0 + ((i + 0.5) * w) / nx, z0 + ((j + 0.5) * d) / nz) / o.reach) * 255;
      a.set([v, v, v, 255], (j * nx + i) * 4);
    }
  const t = new T.DataTexture(a, nx, nz);
  t.magFilter = t.minFilter = T.LinearFilter;
  t.needsUpdate = true;
  const m = new T.ShaderMaterial({
    uniforms: {
      ...WAT,
      uD: { value: t },
      uR: { value: new T.Vector4(x0, z0, w, d) },
      uA: { value: new T.Color(o.near) },
      uB: { value: new T.Color(o.far) },
      uS: { value: o.s },
      uE: { value: o.reach },
      uF: { value: o.foam || 1 },
    },
    vertexShader:
      'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,uN,uS,uE,uF;uniform sampler2D uD;uniform vec4 uR;uniform vec3 uA,uB;varying vec3 p;
float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}float n(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=p.xz*uS;vec2 u=(p.xz-uR.xy)/uR.zw;float d=texture2D(uD,clamp(u,.002,.998)).r;float a=n(q*.9+vec2(uT*.22,uT*.14)),b=n(q*2.2-vec2(uT*.26,-uT*.17));
float D=d*uE+(a-.5)*.34*uF;vec3 mid=mix(uA,uB,.5);vec3 c=mix(uA,mid,smoothstep(.75*uF,.95*uF,D));c=mix(c,uB,smoothstep(uE*.52,uE*.6,D));
vec2 k2=q*vec2(.62,1.25)+vec2(uT*.05,0.),ci=floor(k2),cf=fract(k2)-.5;float rn=h(ci),ph=fract(uT*.11+rn*7.),L=.34*sin(ph*3.14);cf+=(vec2(h(ci+3.),h(ci+5.))-.5)*vec2(.25,.6);float g=(1.-smoothstep(.035,.06,abs(cf.y+.07*cos(cf.x*9.))))*(1.-smoothstep(L-.05,L,abs(cf.x)))*step(.5,rn);c=mix(c,vec3(1.),g*.34*(1.-uN*.6)*smoothstep(.4,.7,d));
float f=1.-smoothstep(.13*uF,.19*uF,D);float R=fract(uT*.08),k=(1.-R)*1.1*uF;f=max(f,(1.-smoothstep(.035*uF,.075*uF,abs(D-k-.1*uF)))*sin(R*3.14)*.85);c=mix(c,vec3(1.),clamp(f,0.,1.)*.92);
c*=mix(vec3(1.),vec3(.23,.3,.5),uN);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
  });
  const g2 = new T.PlaneGeometry(400, 400);
  g2.rotateX(-PI / 2);
  const M2 = new T.Mesh(g2, m);
  M2.position.y = y;
  return M2;
}
const cl = (c) => {
    const n = parseInt(c.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  },
  mx = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/* ---------- falling petals, leaves, snow ---------- */
const DOT = tex(
  32,
  32,
  (x) => {
    x.fillStyle = '#fff';
    x.beginPath();
    x.arc(16, 16, 12, 0, 7);
    x.fill();
  },
  false,
);
const PETAL = tex(
  64,
  64,
  (x) => {
    x.fillStyle = '#fff';
    x.beginPath();
    x.ellipse(32, 32, 25, 13, 0.6, 0, 7);
    x.fill();
  },
  false,
);
function fall(kind) {
  const n = kind === 'snow' ? 300 : kind === 'palm' || kind === 'green' ? 50 : 140,
    p = new Float32Array(n * 3),
    s = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    p.set([(hash(i, 1) - 0.5) * 70, hash(i, 2) * 18, (hash(i, 3) - 0.5) * 60], i * 3);
    s[i] = hash(i, 4);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('k', new T.BufferAttribute(s, 1));
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uT: U.t,
      uP: U.pr,
      uM: { value: kind === 'snow' ? DOT : PETAL },
      uC: {
        value: new T.Color(
          { snow: '#ffffff', fall: '#ef7a2a', pink: '#ffb9d2', green: '#fff2a8', palm: '#fff2a8' }[kind],
        ),
      },
      uV: { value: kind === 'snow' ? 1.1 : kind === 'green' || kind === 'palm' ? 0.15 : 0.8 },
    },
    vertexShader:
      'attribute float k;uniform float uT,uV,uP;varying float a;void main(){vec3 q=position;q.y=mod(q.y-uT*uV*(.6+k*.7),18.);q.x+=sin(uT*(.5+k)+k*40.)*1.4;q.z+=cos(uT*(.4+k*.6)+k*20.)*.9;a=k*6.+uT*(k-.5)*2.;vec4 v=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;gl_PointSize=uP*(460.+k*400.)/-v.z*.62;}',
    fragmentShader:
      'uniform sampler2D uM;uniform vec3 uC;varying float a;void main(){vec2 c=gl_PointCoord-.5;c=mat2(cos(a),-sin(a),sin(a),cos(a))*c+.5;vec4 t=texture2D(uM,c);if(t.a<.05)discard;gl_FragColor=vec4(uC,t.a*.92);\n#include <colorspace_fragment>\n}',
  });
  const o = new T.Points(g, m);
  o.frustumCulled = false;
  return o;
}

export { groundMat, sheet, water, cl, mx, fall };
