/* Runs the 3D picture behind the roadmap: one canvas that shows either the map of
   Japan or one town. React tells it what to show, and it moves the camera, Mochi,
   the train and the round buttons (pins) that lie on top of the picture. */
import * as T from 'three';
import { CITIES } from '../data/cities.js';
import { cityLength, stopAt } from '../data/path.js';
import { M, PI, SHD, U, blob, clamp, mix, mochi, small, train } from './art.js';
import { LEGS, PT, japan } from './japan.js';
import { town } from './town.js';

const FERRY_LEG = CITIES.length - 2;
const REACH = [40, 47]; // how far the map can be dragged // the last leg crosses the sea
const isPhone = () => window.innerWidth < 1000;

/* Signs are painted on the models, so the letters must be ready before the first town. */
const SIGN_TEXT =
  '新宿渋谷上野銀座池袋品川市場学校音楽道美茶書駅ホテル本屋薬局カフェラーメン守礼之邦〒｜' + CITIES.map((c) => c.kanji + c.quests.map((q) => q[3]).join('')).join('');

export function loadSignFonts() {
  const late = new Promise((done) => setTimeout(done, 2500)); // a slow font must not stop the trip
  const fonts = Promise.all([
    document.fonts.load('900 40px "Zen Maru Gothic"', SIGN_TEXT),
    document.fonts.load('900 40px Nunito', '0123456789'),
  ]).catch(() => {});
  return Promise.race([fonts, late]);
}

/* Free the memory of a town we have left. Shared materials and plants are kept. */
function dispose(root) {
  root.traverse((o) => {
    if (o.isInstancedMesh) {
      o.dispose();
      return;
    }
    o.geometry?.dispose();
    const m = o.material;
    if (!m || m === SHD || Object.values(M).includes(m)) return;
    for (const u of Object.values(m.uniforms || {})) {
      if (u.value?.isDataTexture) u.value.dispose();
    }
    if (m.map?.isCanvasTexture) m.map.dispose();
    m.userData.t?.dispose();
    m.dispose();
  });
}

export function createWorld() {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'rm-canvas';
  canvas.setAttribute('role', 'img');

  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  // Shadows are drawn once per place. Everything that moves carries its own soft shadow.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.LinearToneMapping;
  let sharpness = Math.min(window.devicePixelRatio || 1, small ? 2 : 1.5);
  U.pr.value = sharpness;

  const camera = new T.PerspectiveCamera(24, 1, 5, 400);
  const sun = new T.DirectionalLight('#fff', 3);
  const sky = new T.HemisphereLight('#fff', '#888', 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 2048 : 3072, small ? 2048 : 3072);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.06;
  sun.shadow.radius = 3;

  const mapScene = new T.Scene();
  const townScene = new T.Scene();
  const lights = new T.Group();
  lights.add(sun, sun.target, sky);
  const lamps = [
    [-8, -13],
    [6, -13],
    [-5, 1],
    [7, 1],
    [-5, 15],
    [6, 15],
  ].map(([x, z]) => {
    const lamp = new T.PointLight('#ffa648', 0, 17, 1.4);
    lamp.position.set(x, 3.4, z);
    lights.add(lamp);
    return lamp;
  });

  /* ---------- things that move between places ---------- */
  function makeMochi(scene, size, tilt) {
    const m = mochi();
    m.body.rotation.x = tilt;
    m.k = size;
    m.sh = blob(3);
    scene.add(m, m.sh);
    return m;
  }
  const mapMochi = makeMochi(mapScene, 0.72, -0.38);
  const townMochi = makeMochi(townScene, 1, -0.26);
  const cars = [0, 1, 2].map((i) => {
    const g = new T.Group();
    const car = train(1);
    car.scale.setScalar(0.2);
    car.rotation.y = i === 2 ? PI / 2 : -PI / 2;
    g.add(car);
    return g;
  });
  const ferry = new T.Group();
  const hull = train(0, true);
  hull.scale.setScalar(0.34);
  hull.rotation.y = -PI / 2;
  ferry.add(hull);
  for (const g of [...cars, ferry]) {
    g.visible = false;
    g.traverse((o) => {
      o.castShadow = false;
    });
    mapScene.add(g);
  }

  /* ---------- state ---------- */
  let place = null; // 'map' or 'town'
  let map = null; // built the first time it is shown
  let here = null; // the town that is built now
  let hereCity = -1;
  let circle = 0;
  let focus = 0; // the city the map looks at
  let lit = null; // where the shadows were drawn last
  let walk = null;
  let ride = null;
  let dark = false;
  let zoom = 1;
  let pan = [0, 0];
  let width = 1;
  let height = 1;
  let box = [0, 0, 1, 1]; // the part of the picture that no panel covers
  let view = null; // the same, but it glides there when a panel comes or goes
  let host = null;
  let stage = null;
  let pins = null;
  let pinAt = [];
  let running = false;
  let raf = 0;
  let last = 0;
  let slow = 0;
  let frames = 0;
  const cam = { x: 0, z: 0, span: 34, el: 53 };
  const camTo = { ...cam };
  const speed = { x: 0, z: 0, span: 0, el: 0 };
  let pace = 0.38; // roughly how many seconds the camera needs
  const point = new T.Vector3();

  const scene = () => (place === 'town' ? townScene : mapScene);

  /* ---------- light and colour ---------- */
  function paintLight() {
    if (!place) return;
    const inTown = place === 'town';
    const theme = inTown ? CITIES[hereCity].theme : 'map';
    const snow = theme === 'snow';
    U.night.value = dark ? 1 : 0;
    sun.color.set(dark ? '#aab4ff' : theme === 'fall' ? '#ffe6bf' : '#fff6e2');
    sun.intensity = dark ? 1.15 : snow ? 2.05 : 2.5;
    sky.color.set(dark ? '#8c9be6' : '#eaf4ff');
    sky.groundColor.set(dark ? '#5a4a70' : snow ? '#cfd9ea' : '#d8cfae');
    sky.intensity = dark ? 1.5 : snow ? 1.35 : 1.5;
    for (const lamp of lamps) lamp.intensity = dark && inTown ? 15 : 0;
    M.glow.emissiveIntensity = dark ? 0.95 : 0.25;
    M.glass.emissiveIntensity = dark ? 0.75 : 0.05;
    M.cloud.emissiveIntensity = dark ? 0.02 : 0.2;
    const back = dark ? (inTown ? '#1c2a50' : '#133a5c') : snow ? '#e4f1fa' : inTown ? '#bfe6f2' : '#36a5d3';
    scene().background = new T.Color(back);
    scene().fog = inTown ? new T.Fog(back, 70, 150) : null;
    lit = null;
    const reach = inTown ? 31 : 30;
    Object.assign(sun.shadow.camera, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
      near: 10,
      far: 150,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.position.set(-30, 50, 22);
    sun.target.position.set(inTown ? 1 : 0, 0, -2);
    renderer.shadowMap.needsUpdate = true;
  }

  /* ---------- camera ---------- */
  function layout() {
    if (!host || !stage) return;
    const h = host.getBoundingClientRect();
    if (!h.width || !h.height) return;
    const s = stage.getBoundingClientRect();
    const w2 = Math.round(h.width);
    const h2 = Math.round(h.height);
    if (w2 !== width || h2 !== height) {
      width = w2;
      height = h2;
      renderer.setPixelRatio(sharpness);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      view = null;
    }
    box = [s.left - h.left, s.top - h.top, s.width, Math.max(230, s.height)];
    if (!view || calm || !running) view = [...box];
    look();
    if (place && !running) draw();
  }

  function aim() {
    const onMap = place === 'map';
    const [left, top, wide, tall] = view || box;
    camera.setViewOffset(width, height, width / 2 - left - wide / 2, height / 2 - top - tall / 2, width, height);
    const slim = onMap && box[2] < 560 && !ride ? 1.1 : 1;
    const w = Math.min(wide, tall * (onMap ? 1 : 1.05));
    const d = (height * cam.span * slim) / (w * 2 * Math.tan((camera.fov * PI) / 360));
    const e = (cam.el * PI) / 180;
    camera.position.set(cam.x, Math.sin(e) * d, cam.z + Math.cos(e) * d);
    camera.lookAt(cam.x, 0, cam.z);
    camera.near = d * 0.3;
    camera.far = d + 160;
    camera.updateProjectionMatrix();
    const fog = scene().fog;
    if (fog) {
      fog.near = d + 24;
      fog.far = d + 80;
    }
  }

  /* Where the camera should rest */
  function look() {
    if (place === 'map') {
      if (ride) return;
      const span = (isPhone() ? 16 : 21) * zoom;
      const whole = clamp((span - 30) / 34); // far away: look at all of Japan
      const [x, z] = PT[focus];
      Object.assign(camTo, {
        x: clamp(mix(x, 0, whole) + pan[0], -REACH[0], REACH[0]),
        z: clamp(mix(z, 0, whole) + pan[1], -REACH[1], REACH[1]),
        span,
        el: mix(47, 56, clamp((span - 20) / 40)),
      });
    } else if (place === 'town') {
      const at = walk ? here.on(walk.s) : [here.stops[circle].x, here.stops[circle].z];
      const span = (isPhone() ? 20 : 31) * zoom;
      const near = clamp((36 - span) / 14);
      Object.assign(camTo, {
        x: at[0] * mix(0.1, 0.85, near) + pan[0],
        z: mix(-0.6, at[1] - 0.8, near) + pan[1],
        span,
        el: mix(34, 45, clamp((span - 12) / 14)),
      });
    }
  }

  function placePins() {
    if (pins) pins.dataset.far = place === 'map' && cam.span > 36;
    if (!pins || pins.children.length !== pinAt.length) return;
    for (let i = 0; i < pinAt.length; i++) {
      point.set(...pinAt[i]).project(camera);
      const x = (((point.x + 1) / 2) * width).toFixed(1);
      const y = (((1 - point.y) / 2) * height).toFixed(1);
      pins.children[i].style.transform = `translate(${x}px,${y}px)`;
    }
  }

  /* ---------- movement ---------- */
  function hop(m, t, fast, y) {
    const p = (t * (fast ? 2.6 : 0.55)) % 1;
    const j = fast ? Math.sin(p * PI) : Math.max(0, Math.sin(p * PI * 4)) * (p < 0.25 ? 1 : 0);
    const squash = fast ? (1 - j) * 0.16 : Math.sin(t * 2.2) * 0.02;
    m.position.y = y + j * (fast ? 0.85 : 0.3) * m.k;
    m.scale.set((1 + squash) * m.k, (1 - squash * 1.1 + j * 0.06) * m.k, (1 + squash) * m.k);
    m.sh.position.set(m.position.x, y + 0.05, m.position.z);
    m.sh.scale.setScalar(m.k * (1 - j * 0.22));
  }

  function turn(m, angle, dt, speed = 9) {
    const d = ((((angle - m.rotation.y + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI;
    m.rotation.y += d * Math.min(1, dt * speed);
  }

  /* Position and direction at t (0 to 1) along a leg of the railway */
  function onLeg(i, t) {
    const leg = LEGS[i];
    const u = clamp(t) * 60;
    const k = Math.min(59, Math.floor(u));
    const f = u - k;
    const a = leg[k];
    const b = leg[k + 1];
    return [
      mix(a[0], b[0], f),
      mix(a[2] ?? 0.05, b[2] ?? 0.05, f),
      mix(a[1], b[1], f),
      Math.atan2(b[0] - a[0], b[1] - a[1]),
      Math.atan2((b[2] || 0) - (a[2] || 0), Math.hypot(b[0] - a[0], b[1] - a[1])),
    ];
  }

  function floorAt(s) {
    for (const stop of here.stops) if (Math.abs(stop.t - s) < stop.R) return 0.3 * stop.g.scale.y;
    return 0.02;
  }

  function stepRide(t, dt) {
    ride.t += dt / ride.seconds;
    const k = ride.t;
    const e = k < 1 ? (k < 0.5 ? 2 * k ** 2 : 1 - (2 - 2 * k) ** 2 / 2) : 1;
    const p = onLeg(ride.leg, e);
    if (ride.leg === FERRY_LEG) {
      ferry.position.set(p[0], 0.1 + Math.sin(t * 3) * 0.02, p[2]);
      ferry.rotation.set(Math.sin(t * 2) * 0.04, p[3], 0);
    } else {
      cars.forEach((car, n) => {
        const q = onLeg(ride.leg, Math.max(0, e - (n * 0.93) / ride.length));
        car.position.set(q[0], q[1] + 0.04, q[2]);
        car.rotation.set(-q[4], q[3], 0, 'YXZ');
        car.visible = n === 0 || e * ride.length > n * 0.9;
      });
    }
    mapMochi.position.set(p[0], p[1] + 0.44 + Math.abs(Math.sin(t * 9)) * 0.05, p[2]);
    mapMochi.scale.setScalar(0.36);
    mapMochi.sh.visible = false;
    turn(mapMochi, p[3] * 0.5, dt);
    Object.assign(camTo, { x: p[0], z: p[2], span: k < 0.86 ? 19 : 15, el: 48 });
    if (k >= 1) {
      const { onArrive } = ride;
      ride = null;
      onArrive?.();
    }
  }

  function stepWalk(t, dt) {
    const left = walk.to - walk.s;
    const step = dt * walk.speed;
    if (Math.abs(left) <= step) {
      const { onArrive } = walk;
      walk = null;
      look();
      onArrive?.();
      return;
    }
    walk.s += Math.sign(left) * step;
    const p = here.on(walk.s);
    townMochi.position.x = p[0];
    townMochi.position.z = p[1];
    turn(townMochi, p[2] + (left < 0 ? PI : 0), dt);
    hop(townMochi, t, true, floorAt(walk.s));
    look();
  }

  /* The map is bigger than one shadow picture, so the light follows the camera. Drawing the
     shadows costs time: once before zooming out, once after zooming in, never on the way. */
  function moveSun() {
    if (place !== 'map') return;
    if (lit && camTo.span < cam.span * 0.97) return;
    const at = camTo.span > cam.span * 1.03 ? camTo : cam;
    const reach = clamp(at.span * 0.72 + 6, 18, 60);
    if (lit && Math.hypot(lit[0] - at.x, lit[1] - at.z) < reach * 0.16 && Math.abs(lit[2] - reach) < reach * 0.25) return;
    lit = [at.x, at.z, reach];
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 5, far: 190 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.position.set(at.x - 42, 70, at.z + 31);
    sun.target.position.set(at.x, 0, at.z);
    renderer.shadowMap.needsUpdate = true;
  }

  function draw() {
    aim();
    moveSun();
    renderer.render(scene(), camera);
    placePins();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const raw = (now - last) / 1000;
    last = now;
    if (!place) return;
    const dt = clamp(raw, 0, 0.05); // the first frame after a long load can start in the past
    if (!calm) U.t.value += dt;
    const t = U.t.value;

    // Draw fewer pixels on devices that cannot keep up
    if (++frames > 40 && !calm && raw < 0.5) {
      slow = slow * 0.95 + raw * 0.05;
      if (frames % 80 === 0 && slow > 0.03 && sharpness > 0.8) {
        sharpness = Math.max(0.75, sharpness * 0.82);
        U.pr.value = sharpness;
        width = 0; // forces a new size
        layout();
      }
    }

    (place === 'map' ? map : here).step(t, calm ? 0 : dt, walk && townMochi.position);
    if (place === 'map') {
      if (ride) stepRide(t, dt);
      else {
        hop(mapMochi, t, false, mapMochi.floor);
        turn(mapMochi, 0.1, dt);
      }
    } else {
      if (walk) stepWalk(t, dt);
      if (!walk) {
        const stop = here.stops[circle];
        townMochi.position.x = stop.x;
        townMochi.position.z = stop.z;
        hop(townMochi, t, false, 0.3 * stop.g.scale.y);
        turn(townMochi, 0.12, dt, 5);
      }
    }
    glide(dt);
    draw();
  }

  /* The camera starts softly and stops softly, like a spring that never swings past its goal.
     The span is measured in powers, so zooming feels equally fast near and far. */
  function glide(dt) {
    if (calm) {
      Object.assign(cam, camTo);
      return;
    }
    const w = 2 / pace;
    const k = Math.exp(-w * dt);
    for (const key in cam) {
      const power = key === 'span';
      const now = power ? Math.log(cam.span) : cam[key];
      const goal = power ? Math.log(camTo.span) : camTo[key];
      const gap = now - goal;
      const push = (speed[key] + w * gap) * dt;
      speed[key] = (speed[key] - w * push) * k;
      const next = goal + (gap + push) * k;
      cam[key] = power ? Math.exp(next) : next;
    }
    const step = 1 - Math.exp(-dt * 6);
    view = view.map((v, i) => v + (box[i] - v) * step);
  }

  /* ---------- touch and mouse: drag to look around, pinch or scroll to zoom ---------- */
  function zoomTo(value) {
    pace = 0.32;
    zoom = place === 'map' ? clamp(value, 0.6, 4.4) : clamp(value, 0.55, 1.4);
    look();
  }
  {
    const fingers = new Map();
    let gap = 0;
    canvas.addEventListener('pointerdown', (e) => {
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      canvas.setPointerCapture(e.pointerId);
      gap = 0;
    });
    const lift = (e) => {
      fingers.delete(e.pointerId);
      gap = 0;
    };
    canvas.addEventListener('pointerup', lift);
    canvas.addEventListener('pointercancel', lift);
    canvas.addEventListener('pointermove', (e) => {
      const from = fingers.get(e.pointerId);
      if (!from || ride || walk) return;
      const to = [e.clientX, e.clientY];
      if (fingers.size === 1) {
        const unit = cam.span / Math.min(box[2], box[3]);
        pan = [
          clamp(pan[0] - (to[0] - from[0]) * unit, ...(place === 'map' ? [-80, 80] : [-24, 24])),
          clamp(pan[1] - (to[1] - from[1]) * unit * 1.4, ...(place === 'map' ? [-95, 95] : [-24, 24])),
        ];
        look();
        cam.x = camTo.x;
        cam.z = camTo.z;
        speed.x = speed.z = 0;
      }
      fingers.set(e.pointerId, to);
      if (fingers.size === 2) {
        const [a, b] = [...fingers.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (gap) zoomTo((zoom * gap) / d);
        gap = d;
      }
    });
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const turn = clamp(e.deltaY * (e.deltaMode ? 33 : 1), -120, 120);
        zoomTo(zoom * Math.exp(turn * 0.0014));
      },
      { passive: false }
    );
    // The system may take the graphics memory back; draw the shadows again afterwards
    canvas.addEventListener('webglcontextrestored', () => {
      renderer.shadowMap.needsUpdate = true;
    });
  }

  const watcher = new ResizeObserver(layout);

  function arrive(startSpan) {
    zoom = 1;
    pan = [0, 0];
    pace = 0.5;
    Object.assign(speed, { x: 0, z: 0, span: 0, el: 0 });
    scene().add(lights);
    paintLight();
    layout();
    look();
    Object.assign(cam, camTo, calm ? {} : { span: startSpan ?? camTo.span * 1.25 });
    if (!running) draw();
  }

  return {
    canvas,
    calm,

    /* host: the box the picture fills. stage: the free area inside it. pins: the buttons. */
    attach(hostEl, stageEl, pinsEl) {
      watcher.disconnect();
      host = hostEl;
      stage = stageEl;
      pins = pinsEl;
      host.prepend(canvas);
      watcher.observe(host);
      watcher.observe(stage);
      layout();
    },

    detach() {
      watcher.disconnect();
      canvas.remove();
      host = stage = pins = null;
    },

    setRunning(on) {
      if (on === running) return;
      running = on;
      cancelAnimationFrame(raf);
      if (on) {
        last = performance.now();
        frames = 0;
        slow = 0;
        raf = requestAnimationFrame(frame);
      }
    },

    setDark(on) {
      if (dark === on) return;
      dark = on;
      paintLight();
      if (place && !running) draw();
    },

    /* `at` is the city Mochi stands in; the track up to there is orange */
    showMap(at) {
      if (!map) {
        map = japan();
        mapScene.add(map);
      }
      place = 'map';
      walk = ride = null;
      focus = at;
      const [x, z] = PT[at];
      mapMochi.floor = map.HH(x, z) + 0.12;
      mapMochi.position.set(x, mapMochi.floor, z);
      mapMochi.sh.visible = true;
      for (const g of [...cars, ferry]) g.visible = false;
      map.legs.forEach((g, i) => g.bed?.color.set(i < at ? '#ff8a34' : '#fbeedb'));
      pinAt = PT.map(([px, pz]) => [px, map.HH(px, pz) + 0.12, pz]);
      canvas.setAttribute('aria-label', 'Map of Japan with 24 cities');
      arrive(40);
    },

    showTown(city, done) {
      if (hereCity !== city) {
        if (here) {
          townScene.remove(here.o);
          dispose(here.o);
        }
        here = town(city);
        townScene.add(here.o);
        hereCity = city;
      }
      place = 'town';
      walk = ride = null;
      circle = stopAt(city, done);
      here.paint(done);
      pinAt = [...here.stops.map((stop) => [stop.x, 0.3, stop.z]), ...here.spots];
      canvas.setAttribute('aria-label', `Town of ${CITIES[city].name} with ten stops`);
      arrive();
    },

    /* New progress in the town on screen */
    paintTown(done) {
      if (place === 'town') here.paint(done);
      if (!running) draw();
    },

    walkTo(next, onArrive) {
      if (place !== 'town') return;
      pace = 0.38;
      const from = walk ? walk.s : here.at[circle];
      const to = here.at[next];
      circle = next;
      pan = [0, 0];
      walk = calm ? null : { s: from, to, speed: Math.max(6.5, Math.abs(to - from) / 2.6), onArrive };
      look();
      if (calm) onArrive?.();
    },

    /* The train (or the ferry) from city `leg` to the next one */
    ride(leg, onArrive) {
      if (calm) {
        onArrive?.();
        return;
      }
      pace = 0.38;
      const line = LEGS[leg];
      let length = 0;
      for (let k = 1; k < line.length; k++) {
        length += Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]);
      }
      const bySea = leg === FERRY_LEG;
      ride = { leg, t: 0, seconds: bySea ? 7 : 5.5, length, onArrive };
      if (bySea) ferry.visible = true;
      else cars[0].visible = true;
    },

    /* Look at one city, or at all of Japan */
    focus(i) {
      focus = i;
      pace = cam.span > 34 ? 0.7 : 0.48;
      pan = [0, 0];
      zoom = Math.min(zoom, 1);
      look();
    },
    showAll(on) {
      pace = 0.7;
      pan = [0, 0];
      zoom = on ? 66 / (isPhone() ? 16 : 21) : 1;
      look();
    },

    zoomBy(factor) {
      zoomTo(zoom * factor);
    },

    /* Numbers for speed checks while developing */
    info: () => ({
      place,
      sharpness,
      span: cam.span,
      slow,
      triangles: renderer.info.render.triangles,
      calls: renderer.info.render.calls,
    }),

    /* Draws one town as a still picture: every stop finished, and Mochi on the last one. The
       pictures in src/assets/roadmap were made with this. Make them again when a town changes. */
    async picture(city, w, h, from = {}) {
      this.setRunning(false);
      this.showTown(city, cityLength(city));
      here.step(4 + city, 0);
      const end = here.stops[circle];
      townMochi.position.x = end.x;
      townMochi.position.z = end.z;
      townMochi.rotation.y = 0.12;
      hop(townMochi, 0.5, false, 0.3 * end.g.scale.y);
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      width = w;
      height = h;
      box = [0, 0, w, h];
      view = null;
      camera.aspect = w / h;
      Object.assign(cam, { x: end.x * 0.72, z: end.z - 4.4, span: 20, el: 46 }, from);
      paintLight();
      draw();
      const blobOut = await new Promise((done) => canvas.toBlob(done, 'image/webp', 0.8));
      width = 0;
      return blobOut;
    },
  };
}
