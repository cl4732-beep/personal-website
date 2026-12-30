// The room: one scene that every element lives in. app.js tells it where to look and what is picked up.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  rng,
  hash,
  sleeve,
  labelOf,
  spineAtlas,
  cover,
  wood,
  plaster,
  vinyl,
  cv,
  setFace,
  lettering,
} from './art.js';
import { createView, hour } from './view.js';
import { createKeepsakes } from './keepsakes.js';
import { clamp, smooth, spring, travel } from './motion.js';
import { thrift } from './thrift.js';
import { penmanship } from './hand.js';
export const lerp = (a, b, t) => a + (b - a) * t;
export { clamp, smooth };
const EXPOSURE = 1.08;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z),
  E3 = (x, y, z, o) =>
    new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o));
export const LOOKS = {
  teal: {
    face: 'Gloock',
    w: 400,
    wall: '#2b6f70',
    trim: '#efe3d6',
    letter: '#f9dccb',
    cloth: '#e9b79c',
  },
  // white tiles, and everything on them in cobalt
  azul: {
    face: 'Gloock',
    w: 400,
    wall: '#ffffff',
    trim: '#efe9dd',
    letter: '#1c4a9c',
    cloth: '#d5e0ef',
  },
};
export const WIN = { x: -1.42, y: 1.81, w: 1.62, h: 1.42 },
  TOP = 0.86,
  L1 = 1.38,
  L2 = 2,
  SL = 0.455;
// The opening starts this close: so much of the wall, in metres, fills the height of a wide
// screen or the width of a tall one. `#poster` in room.css draws the same tiles.
const TILE = 0.15,
  CLOSE = { wide: 0.5466, tall: 2.4 },
  // when the first stroke of the name begins, and how long all of it takes, in seconds
  WRITE = { from: 0.25, s: 3.4 };
export function createRoom(canvas, D, calm) {
  thrift();
  const lamps = []; // those that throw shadows
  const R = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  R.autoClear = false;
  const Q = new URLSearchParams(location.search);
  let dpr = Math.min(devicePixelRatio || 1, 2) * (+Q.get('scale') || 1);
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.shadowMap.autoUpdate = false;
  // What is in the hand is drawn on its own layer. Its shadow stays with the room's.
  const cast = R.shadowMap.render;
  R.shadowMap.render = (lights, what, from) => {
    // a lamp that is off throws no shadow
    for (const l of lamps)
      l.shadow.autoUpdate = l.intensity > 0 || !l.shadow.map;
    const was = from.layers.mask;
    from.layers.enableAll();
    cast.call(R.shadowMap, lights, what, from);
    from.layers.mask = was;
  };
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.toneMappingExposure = EXPOSURE;
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(30, 1, 0.05, 30),
    tan = Math.tan((15 * Math.PI) / 180);
  scene.environment = new THREE.PMREMGenerator(R).fromScene(
    new RoomEnvironment(),
    0.04,
  ).texture;
  const tex = (c, srgb = 1, rx = 0, ry = 0) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (rx) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
    }
    return t;
  };
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.7, ...o });
  const add = (geo, mat, x, y, z, p = scene, sh = 3) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = !!(sh & 1);
    m.receiveShadow = !!(sh & 2);
    p.add(m);
    return m;
  };
  const box = (w, h, d, r = 0.004) =>
    new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
  const cyl = (a, b, h, n = 30) => new THREE.CylinderGeometry(a, b, h, n);

  // ---- wall, floor, cabinet, ledges
  const walnut = std({
      map: tex(wood(1024, 512, '#b07c4e', '#53301a', 2)),
      roughness: 0.5,
    }),
    dark = std({ map: walnut.map, color: '#a08068' }),
    ledgeM = std({ roughness: 0.6 }),
    trimM = std({ roughness: 0.55 }),
    wallM = std({ roughness: 0.95 }),
    clothM = std({ side: 2, roughness: 1 });
  const plasterT = tex(plaster(), 0, 4, 3.9);
  add(new THREE.PlaneGeometry(13, 9), wallM, 0, 3.9, 0, scene, 2);
  const fl = wood(1024, 1024, '#7a4e30', '#301809', 11, 300),
    fg = fl.getContext('2d');
  fg.fillStyle = '#1c0d05';
  for (let y = 0; y < 1024; y += 128) fg.fillRect(0, y, 1024, 3);
  add(
    new THREE.PlaneGeometry(13, 10),
    std({ map: tex(fl, 1, 4, 3.33), roughness: 0.42 }),
    0,
    0,
    5,
    scene,
    2,
  ).rotation.x = -Math.PI / 2;
  add(box(13, 0.12, 0.022), trimM, 0, 0.06, 0.011);
  const CW = 4.7,
    CD = 0.36,
    ROW = [0.095, 0.475],
    BAY = (CW - 0.026) / 3;
  add(box(CW, 0.028, CD + 0.02), walnut, 0, TOP - 0.014, CD / 2 + 0.01);
  add(box(CW, 0.022, CD), walnut, 0, 0.465, CD / 2);
  add(box(CW, 0.022, CD), walnut, 0, 0.085, CD / 2);
  add(box(CW - 0.08, 0.075, CD - 0.05), dark, 0, 0.0375, CD / 2 - 0.02);
  for (let i = 0; i < 4; i++)
    add(
      box(0.026, TOP - 0.09, CD),
      walnut,
      -CW / 2 + 0.013 + i * BAY,
      0.08 + (TOP - 0.1) / 2,
      CD / 2,
    );
  add(new THREE.PlaneGeometry(CW, TOP), dark, 0, TOP / 2, 0.012, scene, 2);
  for (const y of [L1, L2]) {
    add(box(2.74, 0.03, 0.13), ledgeM, 1.1, y, 0.065);
    add(box(2.74, 0.03, 0.012), ledgeM, 1.1, y + 0.012, 0.128);
  }

  // ---- the window, with the painted view behind the glass
  const view = createView(
    R,
    WIN.w / WIN.h,
    () => calm.matches,
    // an idle room draws again when a painting arrives
    () => wake(900),
  );
  const rr = (w, h, r) => {
    const s = new THREE.Shape(),
      x = -w / 2,
      y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  };
  const pane = new THREE.Mesh(
    new THREE.PlaneGeometry(WIN.w, WIN.h),
    new THREE.ShaderMaterial({
      toneMapped: false,
      blending: THREE.NoBlending,
      uniforms: { m: { value: view.rt.texture } },
      vertexShader:
        'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 u;uniform sampler2D m;void main(){vec2 e=min(u,1.-u);float s=smoothstep(0.,.05,e.x)*smoothstep(0.,.05,e.y);gl_FragColor=vec4(texture2D(m,u).rgb*(.72+.28*s),0.);}',
    }),
  );
  pane.position.set(WIN.x, WIN.y, 0.006);
  pane.userData = { kind: 'window' };
  scene.add(pane);
  {
    const f = rr(WIN.w + 0.15, WIN.h + 0.15, 0.2);
    f.holes.push(rr(WIN.w - 0.02, WIN.h - 0.02, 0.14));
    const m = new THREE.Mesh(
      new THREE.ExtrudeGeometry(f, {
        depth: 0.05,
        bevelEnabled: true,
        bevelSize: 0.008,
        bevelThickness: 0.008,
        bevelSegments: 3,
        curveSegments: 18,
      }),
      trimM,
    );
    m.position.set(WIN.x, WIN.y, 0.004);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    add(
      box(WIN.w + 0.26, 0.03, 0.13, 0.008),
      trimM,
      WIN.x,
      WIN.y - WIN.h / 2 - 0.09,
      0.065,
    );
  }
  const curtains = [-1, 1].map((s) => {
    const g = new THREE.PlaneGeometry(0.3, 1.86, 40, 24),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        k = 1 - Math.exp(-((y + 0.25) ** 2) / 0.05) * 0.36;
      p.setX(i, x * k - s * (1 - k) * -0.09);
      p.setZ(i, Math.sin((x / 0.3 + 0.5) * Math.PI * 9) * 0.022 * k + 0.05);
    }
    g.computeVertexNormals();
    return add(g, clothM, WIN.x + s * (WIN.w / 2 + 0.16), WIN.y + 0.06, 0.07);
  });
  const rodM = std({ color: '#a98a57', metalness: 0.8, roughness: 0.35 }),
    rod = add(
      cyl(0.011, 0.011, WIN.w + 0.72, 16),
      rodM,
      WIN.x,
      WIN.y + 1,
      0.12,
    );
  rod.rotation.z = Math.PI / 2;
  for (const s of [-1, 1])
    add(
      new THREE.SphereGeometry(0.024, 20, 14),
      rodM,
      WIN.x + s * (WIN.w / 2 + 0.37),
      WIN.y + 1,
      0.12,
    );

  // ---- name, painted on the wall
  // `pen.map` knows when each point is painted and `pen.now` how far the brush has come.
  // Both are always there, so the shader never has to be rebuilt; 99 is long dry.
  const pen = {
    map: { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) },
    now: { value: 99 },
    hand: null,
  };
  pen.map.value.needsUpdate = true;
  const nameM = std({
      transparent: true,
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    nameP = add(new THREE.PlaneGeometry(1, 1), nameM, 0, 3, 0.005, scene, 2);
  nameM.onBeforeCompile = (s) => {
    s.uniforms.penMap = pen.map;
    s.uniforms.penNow = pen.now;
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform sampler2D penMap;uniform float penNow;
float grit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+vec2(1,1),vec2(127.1,311.7))))*43758.5453);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
  // The hairs of the brush do not all arrive together: each leaves a streak of its own,
  // along the stroke. Fresh paint is dark and wet.
  vec2 when=texture2D(penMap,vMapUv).rg;
  float since=penNow-when.x-(grit(vec2(when.y*9.+40.,when.x*70.))*.6+grit(vec2(when.y*24.+90.,when.x*110.))*.4)*.0105;
  float wet=since>0.?exp(-since*6.):0.;
  diffuseColor.a*=smoothstep(0.,.005,since);
  diffuseColor.rgb*=1.-.42*wet;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\n  roughnessFactor=mix(roughnessFactor,.14,wet);',
      );
  };

  // ---- books on the shelf
  const bookMat = std({ roughness: 0.6 }),
    B = D.books,
    books = [],
    per = [[], [], [], [], [], []],
    now = B.find((b) => b.now),
    nowI = B.indexOf(now);
  let at0 = null;
  B.forEach((b, i) => {
    let k;
    if (b.now) return;
    if (b.y == 2026) k = 0;
    else if (b.y == 2025) k = per[1].length < 23 ? 1 : 2;
    else if (b.y == 2024) k = 3;
    else if (b.y == 2023) k = per[4].length < 18 ? 4 : 5;
    else k = 5;
    per[k].push(i);
  });
  const spec = (i) => {
    const b = B[i],
      r = rng(hash(b.t) * 3);
    return {
      w: clamp(0.028 + b.t.length * 0.00036 + r() * 0.022, 0.03, 0.058),
      h: 0.215 + r() * 0.07,
      d: 0.165 + r() * 0.05,
    };
  };
  function bookGeo(i, { w, h, d }) {
    const g = new THREE.BoxGeometry(w, h, d),
      uv = g.attributes.uv,
      put = (f, [x, y, W, H]) => {
        for (let k = 0; k < 4; k++) {
          const n = f * 4 + k;
          uv.setXY(n, x + uv.getX(n) * W, y + uv.getY(n) * H);
        }
      };
    const [s, t, W, H] = at0.uv[i],
      solid = [s + W * 0.4, t + H * 0.965, W * 0.06, H * 0.004];
    put(0, solid);
    put(1, solid);
    put(2, at0.page);
    put(3, at0.page);
    put(4, at0.uv[i]);
    put(5, at0.page);
    return g;
  }
  at0 = spineAtlas(B);
  const place = (i) => {
    const s = spec(i),
      m = add(bookGeo(i, s), bookMat, 0, 0, 0);
    m.userData = { kind: 'book', i, ...s, out: 0, h1: 0, dim: 0, nudge: 0 };
    books[i] = m;
    return m;
  };
  per.forEach((ids, k) => {
    const x0 = -CW / 2 + 0.04 + (k % 3) * BAY,
      y = ROW[k < 3 ? 1 : 0];
    let x = x0;
    const st = k != 3 ? ids.splice(-3) : [];
    ids.forEach((i, n) => {
      const m = place(i),
        { w, h, d } = m.userData,
        r = rng(i + 5),
        lean =
          n == ids.length - 1
            ? -0.13
            : n > ids.length - 4 && r() > 0.6
              ? -0.03
              : 0;
      if (lean < -0.1) x += 0.028;
      m.position.set(x + w / 2, y + h / 2, CD - 0.03 - r() * 0.02 - d / 2);
      m.rotation.z = -lean;
      x += w + 0.0012;
    });
    let sy = y;
    x = Math.min(x, x0 + BAY - 0.4);
    st.forEach((i) => {
      const m = place(i),
        { w, h, d } = m.userData,
        r = rng(i);
      m.rotation.z = Math.PI / 2;
      m.position.set(
        x + 0.06 + h / 2 + r() * 0.02,
        sy + w / 2,
        CD - 0.04 - d / 2,
      );
      sy += w + 0.001;
    });
  });
  {
    const m = place(nowI),
      { w } = m.userData;
    m.rotation.set(0, 0.22, Math.PI / 2, 'YXZ');
    m.position.set(-1.42, TOP + w / 2, 0.24);
  }
  books.forEach((m) => {
    m.userData.p = m.position.clone();
    m.userData.q = m.quaternion.clone();
  });

  // ---- sleeves
  const SHOWN = 9, // the last place on the lower ledge is taken (keepsakes.js)
    sleeves = [],
    slG = box(SL, SL, 0.006, 0.001),
    edge = std({ color: '#e3dccf' });
  D.essays.forEach((e, i) => {
    const row = i < 5,
      x = (row ? i : Math.min(i - 5, 3)) * 0.49 + 0.02,
      y = (row ? L2 : L1) + 0.017,
      g = new THREE.Group(),
      m = new THREE.Mesh(slG, edge),
      f = new THREE.Mesh(
        new THREE.PlaneGeometry(SL, SL),
        std({ roughness: 0.55 }),
      );
    m.castShadow = m.receiveShadow = f.receiveShadow = true;
    f.position.z = 0.0034;
    g.add(m, f);
    g.position.set(x, y + (SL / 2) * 0.985, 0.062);
    g.rotation.x = -0.17;
    scene.add(g);
    m.userData = f.userData = { kind: 'sleeve', i };
    g.userData = {
      i,
      face: f,
      p: g.position.clone(),
      q: g.quaternion.clone(),
      tp: g.position.clone(),
      tq: g.quaternion.clone(),
      k: 7,
      lift: 0,
    };
    g.visible = i < SHOWN;
    sleeves.push(g);
  });

  // ---- turntable, amplifier, speakers
  const TX = 0.5,
    TT = new THREE.Group();
  TT.position.set(TX, TOP, 0.2);
  TT.scale.setScalar(1.18);
  scene.add(TT);
  add(box(0.47, 0.065, 0.33, 0.008), walnut, 0, 0.045, 0, TT);
  add(
    box(0.455, 0.012, 0.315),
    std({ color: '#1b1816', roughness: 0.35, metalness: 0.3 }),
    0,
    0.082,
    0,
    TT,
  );
  for (const x of [-0.19, 0.19])
    for (const z of [-0.12, 0.12])
      add(
        cyl(0.022, 0.026, 0.018, 20),
        std({ color: '#111' }),
        x,
        0.008,
        z,
        TT,
      );
  const alu = std({ color: '#c9c6bf', metalness: 0.95, roughness: 0.28 }),
    platter = new THREE.Group();
  platter.position.set(-0.055, 0.09, 0);
  TT.add(platter);
  add(cyl(0.148, 0.15, 0.018, 72), alu, 0, 0.008, 0, platter);
  add(
    cyl(0.144, 0.144, 0.003, 64),
    std({ color: '#121110' }),
    0,
    0.0185,
    0,
    platter,
  );
  add(cyl(0.003, 0.003, 0.02, 10), alu, 0, 0.026, 0, platter);
  const disc = new THREE.Group(),
    dm = std({ roughness: 0.24, metalness: 0.12 });
  add(
    cyl(0.146, 0.146, 0.0022, 96),
    std({ color: '#0b0a0b', roughness: 0.3 }),
    0,
    0,
    0,
    disc,
  );
  {
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.146, 96), dm);
    f.rotation.x = -Math.PI / 2;
    f.position.y = 0.0013;
    f.receiveShadow = true;
    const b = f.clone();
    b.rotation.x = Math.PI / 2;
    b.position.y = -0.0013;
    disc.add(f, b);
  }
  disc.visible = false;
  disc.scale.setScalar(1.18);
  scene.add(disc);
  const arm = new THREE.Group();
  arm.position.set(0.155, 0.115, -0.095);
  TT.add(arm);
  add(cyl(0.021, 0.024, 0.04, 28), alu, 0.155, 0.105, -0.095, TT);
  add(cyl(0.0042, 0.0042, 0.23, 12), alu, 0, 0.012, 0.095, arm).rotation.x =
    Math.PI / 2;
  add(
    box(0.014, 0.009, 0.032),
    std({ color: '#1a1a1a' }),
    -0.003,
    0.007,
    0.215,
    arm,
  );
  add(
    cyl(0.015, 0.015, 0.034, 20),
    std({ color: '#222', roughness: 0.4 }),
    0,
    0.012,
    -0.045,
    arm,
  ).rotation.x = Math.PI / 2;
  arm.rotation.y = 0.06;
  const lid = new THREE.Group();
  lid.position.set(0, 0.09, -0.155);
  TT.add(lid);
  const acr = new THREE.MeshPhysicalMaterial({
    color: '#dccfb8',
    transparent: true,
    opacity: 0.14,
    roughness: 0.06,
    side: 2,
    depthWrite: false,
  });
  for (const [w, h, d, x, y, z] of [
    [0.45, 0.004, 0.31, 0, 0.055, 0.155],
    [0.004, 0.055, 0.31, -0.224, 0.028, 0.155],
    [0.004, 0.055, 0.31, 0.224, 0.028, 0.155],
    [0.45, 0.055, 0.004, 0, 0.028, 0.31],
  ])
    add(new THREE.BoxGeometry(w, h, d), acr, x, y, z, lid, 0);
  lid.rotation.x = -1.18;
  const amp = new THREE.Group();
  amp.position.set(1.2, TOP, 0.19);
  scene.add(amp);
  add(box(0.42, 0.13, 0.29, 0.006), walnut, 0, 0.072, 0, amp);
  add(
    box(0.405, 0.112, 0.01),
    std({ color: '#d6cfc0', metalness: 0.7, roughness: 0.35 }),
    0,
    0.072,
    0.147,
    amp,
  );
  const dial = std({
    color: '#111',
    emissive: '#ffb257',
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });
  add(box(0.2, 0.034, 0.004), dial, -0.07, 0.1, 0.153, amp);
  const knobs = [];
  for (let i = 0; i < 5; i++) {
    const k = add(
      cyl(i == 4 ? 0.026 : 0.013, i == 4 ? 0.027 : 0.014, 0.022),
      alu,
      -0.155 + i * 0.066 + (i == 4 ? 0.055 : 0),
      i == 4 ? 0.076 : 0.045,
      0.162,
      amp,
    );
    k.rotation.x = Math.PI / 2;
    const t = add(
      box(0.003, 0.004, i == 4 ? 0.02 : 0.01),
      dial,
      0,
      0.012,
      i == 4 ? -0.013 : -0.006,
      k,
      0,
    );
    knobs.push(k);
  }
  const cone = std({ color: '#17130f', roughness: 0.55 }),
    ring = std({ color: '#070605', roughness: 0.35 });
  const speaker = (x, ry) => {
    const s = new THREE.Group();
    s.position.set(x, TOP, 0.19);
    s.rotation.y = ry;
    scene.add(s);
    add(box(0.215, 0.37, 0.25, 0.006), walnut, 0, 0.187, 0, s);
    add(box(0.197, 0.35, 0.006), dark, 0, 0.187, 0.126, s);
    for (const [r, y] of [
      [0.077, 0.125],
      [0.038, 0.275],
    ]) {
      add(new THREE.TorusGeometry(r, 0.0085, 14, 54), ring, 0, y, 0.131, s);
      const c = add(
        new THREE.ConeGeometry(r * 0.94, r * 0.42, 54, 1, true),
        cone,
        0,
        y,
        0.128 - r * 0.12,
        s,
      );
      c.material.side = 2;
      c.rotation.x = -Math.PI / 2;
      add(new THREE.SphereGeometry(r * 0.32, 24, 16), ring, 0, y, 0.112, s);
    }
  };
  speaker(-0.43, 0.1);
  speaker(1.68, -0.1);

  // ---- lamps, candle, plants
  const LAMP = 2.1;
  {
    const l = new THREE.Group();
    l.position.set(LAMP, TOP, 0.2);
    scene.add(l);
    add(
      new THREE.LatheGeometry(
        [
          [0.001, 0],
          [0.06, 0],
          [0.062, 0.012],
          [0.03, 0.03],
          [0.045, 0.09],
          [0.05, 0.12],
          [0.03, 0.17],
          [0.012, 0.19],
          [0.012, 0.27],
        ].map((p) => new THREE.Vector2(...p)),
        40,
      ),
      std({ color: '#dfcfb4', roughness: 0.35 }),
      0,
      0,
      0,
      l,
    );
  }
  const shade = std({
    color: '#f3e3c4',
    emissive: '#ffb866',
    emissiveIntensity: 0,
    side: 2,
    roughness: 0.9,
  });
  {
    const g = new THREE.CylinderGeometry(0.085, 0.16, 0.17, 176, 1, true),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 1 + (i % 2 ? 0.035 : -0.035);
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    add(g, shade, LAMP, TOP + 0.33, 0.2, scene, 2);
  }
  const lampL = new THREE.PointLight('#ffb060', 0, 6, 1.7);
  lampL.position.set(LAMP, TOP + 0.34, 0.26);
  const lampUp = new THREE.SpotLight('#ffb468', 0, 5, 1.05, 0.9, 1.6);
  lampUp.position.set(LAMP, TOP + 0.3, 0.32);
  lampUp.target.position.set(LAMP - 0.1, 3, -0.05);
  lampUp.castShadow = true;
  lampUp.shadow.mapSize.set(1024, 1024);
  lampUp.shadow.bias = -0.002;
  lampUp.shadow.radius = 6;
  scene.add(lampL, lampUp, lampUp.target);
  const CX = -1.02;
  add(
    cyl(0.038, 0.036, 0.085, 36),
    new THREE.MeshPhysicalMaterial({
      color: '#8a3d16',
      transparent: true,
      opacity: 0.5,
      roughness: 0.1,
    }),
    CX,
    TOP + 0.043,
    0.27,
    scene,
    0,
  );
  add(
    cyl(0.031, 0.031, 0.045),
    std({ color: '#f4dcb8', emissive: '#ff8a3a', emissiveIntensity: 0.15 }),
    CX,
    TOP + 0.025,
    0.27,
    scene,
    0,
  );
  const flame = add(
    new THREE.SphereGeometry(0.0075, 14, 12),
    new THREE.MeshBasicMaterial({ color: '#ffe3a0' }),
    CX,
    TOP + 0.062,
    0.27,
    scene,
    0,
  );
  const candle = new THREE.PointLight('#ff9a4a', 0, 2.8, 1.5);
  candle.position.set(CX, TOP + 0.12, 0.33);
  scene.add(candle);
  const leafG = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(-0.55, 0.12, -0.62, 0.62, 0, 1.15);
    s.bezierCurveTo(0.62, 0.62, 0.55, 0.12, 0, 0);
    const g = new THREE.ShapeGeometry(s, 9),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++)
      p.setZ(i, Math.abs(p.getX(i)) * 0.32 - p.getY(i) ** 2 * 0.22);
    g.computeVertexNormals();
    return g;
  })();
  const leafT = { value: 0 },
    leafA = { value: 0 },
    leafy = (m) => {
      m.onBeforeCompile = (s) => {
        s.uniforms.uTime = leafT;
        s.uniforms.uAir = leafA;
        s.vertexShader = s.vertexShader
          .replace(
            '#include <common>',
            '#include <common>\nuniform float uTime,uAir;',
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            float ph=instanceMatrix[3][0]*9.+instanceMatrix[3][1]*6.;
            transformed.z+=position.y*uAir*(.55*sin(uTime*4.1+ph)+.3*sin(uTime*7.3+ph*2.));
            transformed.x+=position.y*uAir*.35*sin(uTime*3.3+ph);`,
          );
      };
      return m;
    };
  function plant(list, ghost) {
    const im = new THREE.InstancedMesh(
        leafG,
        ghost
          ? new THREE.MeshBasicMaterial({
              colorWrite: false,
              depthWrite: false,
              side: 2,
            })
          : leafy(std({ side: 2, roughness: 0.5 })),
        list.length,
      ),
      o = new THREE.Object3D(),
      c = new THREE.Color();
    list.forEach((l, i) => {
      o.position.set(...l.p);
      o.rotation.set(...l.r);
      o.scale.setScalar(l.s);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      if (!ghost)
        im.setColorAt(
          i,
          c.setHSL(0.26 + l.k * 0.06, 0.5 + l.k * 0.12, 0.1 + l.k * 0.1),
        );
    });
    im.castShadow = true;
    im.receiveShadow = !ghost;
    return im;
  }
  function vine(ax, ay, az, len, r, drift = 0) {
    const o = [];
    let x = ax,
      y = ay,
      z = az,
      dx = (r() - 0.5) * 0.012 + drift;
    for (let s = 0; s < len; s += 0.034) {
      y -= 0.034 * (s < 0.06 ? 0.2 : 1);
      x += dx + Math.sin(s * 9 + ax * 7) * 0.006;
      z += s < 0.08 ? 0.02 : 0;
      const e = o.length % 2 ? 1 : -1;
      o.push({
        p: [x + e * 0.006, y, z],
        r: [
          -0.25 - r() * 0.5,
          (r() - 0.5) * 1.1,
          Math.PI + e * (0.7 + r() * 0.6),
        ],
        s: 0.048 + r() * 0.034,
        k: r(),
      });
    }
    return o;
  }
  {
    const r = rng(21),
      l = [],
      vx = 2.4;
    for (let i = 0; i < 7; i++)
      l.push(
        ...vine(
          vx - 0.13 + i * 0.045,
          L2 + 0.17 + r() * 0.06,
          0.06 + r() * 0.05,
          0.35 + r() * 0.75,
          r,
          0.002,
        ),
      );
    for (let i = 0; i < 26; i++) {
      const a = r() * 6.28,
        h = r();
      l.push({
        p: [
          vx + Math.cos(a) * 0.05,
          L2 + 0.13 + h * 0.1,
          0.08 + Math.sin(a) * 0.03,
        ],
        r: [-0.4 + r() * 0.5, a, (r() - 0.5) * 1.6],
        s: 0.06 + r() * 0.035,
        k: r(),
      });
    }
    for (let i = 0; i < 44; i++) {
      const a = r() * 6.28,
        q = 0.02 + r() * 0.05;
      l.push({
        p: [
          -2.16 + Math.cos(a) * q,
          TOP + 0.12 + r() * 0.11,
          0.2 + Math.sin(a) * q,
        ],
        r: [(r() - 0.5) * 0.8, a, -Math.cos(a) * (0.5 + r() * 0.7)],
        s: 0.07 + r() * 0.05,
        k: r() * 0.8,
      });
    }
    scene.add(plant(l));
    add(
      cyl(0.065, 0.05, 0.12, 40),
      std({ color: '#b9654a', roughness: 0.85 }),
      vx,
      L2 + 0.076,
      0.075,
    );
    add(
      cyl(0.068, 0.055, 0.12, 40),
      std({ color: '#e6ddcf', roughness: 0.5 }),
      -2.16,
      TOP + 0.06,
      0.2,
    );
    // a tall plant on the floor, for wide screens
    const t = [];
    for (let i = 0; i < 34; i++) {
      const a = r() * 6.28,
        h = 0.55 + r() * 1.15,
        q = 0.05 + r() * 0.3;
      t.push({
        p: [-2.95 + Math.cos(a) * q, h, 0.42 + Math.sin(a) * q * 0.7],
        r: [-0.5 + r() * 0.6, a, -Math.cos(a) * (0.7 + r() * 0.6)],
        s: 0.2 + r() * 0.14,
        k: r() * 0.7,
      });
    }
    scene.add(plant(t));
    add(
      cyl(0.17, 0.13, 0.34, 40),
      std({ color: '#cfc3b2', roughness: 0.8 }),
      -2.95,
      0.17,
      0.42,
    );
    for (let i = 0; i < 5; i++) {
      const m = add(
        cyl(0.009, 0.013, 1.2, 8),
        std({ color: '#4b3a22' }),
        -2.95 + (i - 2) * 0.035,
        0.85,
        0.42,
      );
      m.rotation.z = (i - 2) * -0.09;
    }
  }
  // a side window out of sight: only its light and shadow reach the room
  const sun = new THREE.DirectionalLight('#ffd49a', 0);
  sun.castShadow = true;
  lamps.push(sun, lampUp);
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -3.8,
    right: 3.8,
    top: 2.7,
    bottom: -2.7,
    near: 0.5,
    far: 14,
  });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 3.4;
  scene.add(sun, sun.target);
  const win = new THREE.Group();
  scene.add(win);
  {
    const gm = new THREE.MeshBasicMaterial({
        colorWrite: false,
        depthWrite: false,
        side: 2,
      }),
      bar = (w, h, x, y) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), gm);
        m.position.set(x, y, 0);
        m.castShadow = true;
        win.add(m);
      };
    bar(10, 3, 0, 2.8);
    bar(10, 3, 0, -2.75);
    bar(3, 3, -3.5, 0);
    bar(3, 3, 3.7, 0);
    for (const x of [-0.7, 0.75]) bar(0.055, 2.6, x, 0);
    bar(5, 0.05, 0, 0.12);
    const r = rng(5),
      l = [];
    for (let i = 0; i < 24; i++)
      l.push(
        ...vine(
          -2.1 + r() * 3.4,
          1.6 - r() * 0.5,
          0.2 + r() * 0.5,
          0.4 + r() * 1.4,
          r,
          (r() - 0.5) * 0.01,
        ).map((o) => ({ ...o, s: o.s * 2.1 })),
      );
    win.add(plant(l, 1));
  }
  const ghost = win.children.at(-1),
    hemi = new THREE.HemisphereLight('#fff', '#6b4526', 1),
    fill = new THREE.DirectionalLight('#ffe7c8', 0.3),
    sky = new THREE.PointLight('#fff', 0, 4.5, 1.4);
  fill.position.set(1, 3, 6);
  sky.position.set(WIN.x, WIN.y, 0.75);
  scene.add(hemi, fill, sky);
  scene.traverse((o) => {
    if (o.isLight) o.layers.enable(1);
  });

  // ---- things from a life (keepsakes.js)
  const LAMPLIT = new THREE.Color('#ffe2bd');
  const keep = createKeepsakes({
    scene,
    std,
    add,
    box,
    cyl,
    tex,
    TOP,
    L1,
    L2,
    tan,
    calm,
    wake: (ms) => wake(ms),
  });

  // ---- hour of the day: 0 afternoon, .3 golden, .55 dusk, .85 and on lamplight
  let T = 0.2;
  const hourNow = { t: T, to: T }; // the hour on show, and the one asked for
  const c1 = new THREE.Color(),
    mix = (o, s, t) => {
      let i = 0;
      while (i < s.length - 2 && t > s[i + 1][0]) i++;
      const [a, x] = s[i],
        [b, y] = s[i + 1];
      o.set(x).lerp(c1.set(y), clamp((t - a) / (b - a)));
    };
  function light() {
    const t = T,
      open = 1 - view.dark * 0.94,
      day = 1 - smooth(0.38, 0.6, t),
      on = smooth(0.42, 0.66, t);
    mix(
      sun.color,
      [
        [0, '#ffe2b4'],
        [0.25, '#ffb765'],
        [0.5, '#ff6f30'],
        [1, '#ff5a2a'],
      ],
      t,
    );
    sun.intensity = 4.4 * day * open;
    const el = lerp(0.62, 0.05, smooth(0, 0.62, t)),
      az = lerp(-0.72, -0.5, t),
      dir = V3(
        Math.sin(az) * Math.cos(el),
        Math.sin(el),
        Math.cos(az) * Math.cos(el),
      ),
      aim = V3(0.3, 1.45, 0);
    sun.position.copy(aim).addScaledVector(dir, 7);
    sun.target.position.copy(aim);
    win.position.copy(aim).addScaledVector(dir, 3.6);
    win.lookAt(sun.position);
    mix(
      hemi.color,
      [
        [0, '#ffe6c4'],
        [0.4, '#ffb880'],
        [0.58, '#8f8cc0'],
        [0.8, '#5a5688'],
        [1, '#4c4260'],
      ],
      t,
    );
    mix(
      hemi.groundColor,
      [
        [0, '#8a6242'],
        [0.6, '#4b3350'],
        [1, '#3a2015'],
      ],
      t,
    );
    hemi.intensity =
      lerp(1, 0.8, smooth(0.2, 0.8, t)) * lerp(1, 0.5, view.dark);
    fill.intensity = (0.36 * day + 0.06) * open;
    scene.environmentIntensity =
      lerp(0.3, 0.08, smooth(0.3, 0.8, t)) * lerp(1, 0.45, view.dark);
    const s = hour(t)[2];
    sky.color.setRGB(...s, THREE.SRGBColorSpace);
    sky.intensity = lerp(0.9, 0.8, smooth(0.3, 0.8, t)) * open;
    lampL.intensity = 1.5 * on;
    lampUp.intensity = 7 * on;
    shade.emissiveIntensity = 1.25 * on;
    candle.userData.b = 0.95 * on;
    nameM.emissiveIntensity = 0.3 * on;
    flame.visible = on > 0.05;
    dial.emissiveIntensity = 0.15 + 1.4 * on;
    knobs[4].rotation.y = -2.3 + T * 4.6;
    R.shadowMap.needsUpdate = true;
  }

  // ---- look: typeface, wall, trims; redraws everything that carries lettering
  let look = null,
    portrait = false;
  const vt = {};
  function letters() {
    const L = LOOKS[look],
      two = portrait,
      { c, h, set } = lettering(
        two ? ['Clemente', 'Lacerda'] : ['Clemente Lacerda'],
        L.letter,
      );
    const w = two ? 6.3 : 3.05,
      asp = h / 2048;
    nameM.map?.dispose();
    const t = tex(c);
    t.repeat.set(1, h / c.height);
    t.offset.y = 1 - h / c.height;
    nameM.map = nameM.emissiveMap = t;
    nameM.emissive.set('#fff');
    nameM.needsUpdate = true;
    nameP.scale.set(w, w * asp, 1);
    nameP.position.set(
      (two ? -2.1 : -2.24) + w / 2,
      (two ? 4.02 : 2.98) + (w * asp) / 2 - 0.02,
      0.005,
    );
    pen.set = { set, w: c.width, h: c.height, tall: h };
    if (pen.hand) learn();
  }
  /** Work out how the name is written. Only an opening needs it. */
  function learn() {
    const { set, w, h, tall } = pen.set,
      hand = penmanship(set, w, h),
      left = nameP.position.x - nameP.scale.x / 2,
      top = nameP.position.y + nameP.scale.y / 2,
      k = nameP.scale.x / w;
    pen.map.value.dispose();
    pen.map.value = hand.map;
    pen.hand = {
      two: set.lines.length > 1,
      // the eye does not follow every stroke: it goes along with the word
      eye(t, wide) {
        const [x, y] = hand.flow(t, wide);
        return [left + x * k, top - (y / tall) * nameP.scale.y];
      },
      mid: nameP.position.y,
      left,
    };
  }
  function setLook(k) {
    if (look === k) return;
    look = k;
    const L = LOOKS[k];
    setFace(L.face, L.w);
    wallM.color.set(L.wall);
    wallM.bumpMap = plasterT;
    wallM.bumpScale = 1.5;
    wallM.needsUpdate = true;
    trimM.color.set(L.trim);
    ledgeM.color.set(L.trim);
    clothM.color.set(L.cloth);
    const a = spineAtlas(B);
    bookMat.map?.dispose();
    bookMat.map = tex(a.canvas);
    bookMat.needsUpdate = true;
    sleeves.forEach((s, i) => {
      const m = s.userData.face.material;
      m.map?.dispose();
      m.map = tex(sleeve(D.essays[i]));
      m.needsUpdate = true;
    });
    for (const i in vt) {
      vt[i].dispose();
      delete vt[i];
    }
    if (S.playing != null) dress(S.playing);
    letters();
    api.deep?.redress();
    if (coverOf != null) wear(coverOf, true);
    wake(800);
  }

  // ---- the crate, only there while you flick through it
  const crate = new THREE.Group();
  {
    const m = std({
        map: tex(wood(512, 256, '#c69a63', '#6b4522', 44, 110)),
        roughness: 0.75,
      }),
      w = 0.56,
      d = 0.86,
      h = 0.2,
      y = -0.29;
    for (const k of [0, 1]) {
      add(box(w, h * 0.46, 0.016), m, 0, y - 0.052 + k * 0.104, 0.3, crate);
      for (const s of [-1, 1])
        add(
          box(0.016, h * 0.46, d),
          m,
          s * (w / 2 - 0.008),
          y - 0.052 + k * 0.104,
          0.3 - d / 2,
          crate,
        );
    }
    for (const s of [-1, 1])
      add(box(0.03, h + 0.03, 0.02), m, s * (w / 2 - 0.03), y, 0.284, crate);
    add(box(w, 0.012, d), dark, 0, y - 0.11, 0.3 - d / 2, crate);
    crate.traverse((o) => o.layers.set(1));
    crate.visible = false;
    crate.userData.k = 0;
    scene.add(crate);
  }
  // ---- state and camera
  const S = {
    view: 'room',
    cur: nowI,
    rec: 0,
    playing: null,
    crate: false,
    shelf: false,
    deep: false,
    top: false,
    blur: 0.15,
    match: null,
    hover: null,
    inset: { l: 0, r: 0, t: 0, b: 0 },
  };
  let W = 1,
    H = 1,
    A = 1;
  const goal = { p: V3(0, 1.5, 6), t: V3(0, 1.5, 0) },
    pose = {
      p: V3(0, 1.5, 6),
      t: V3(0, 1.5, 0),
      vp: V3(0, 0, 0),
      vt: V3(0, 0, 0),
    },
    par = { x: 0, y: 0, sx: 0, sy: 0 },
    mouse = new THREE.Vector2(9, 9);
  // put a w by h piece of the room inside the free part of the stage
  function frame(cx, cy, w, h, z = 0, lift = 0) {
    const { l, r, t, b } = S.inset,
      aw = Math.max(80, W - l - r),
      ah = Math.max(80, H - t - b),
      s = Math.min(aw / w, ah / h),
      d = H / s / 2 / tan,
      ox = (l + aw / 2 - W / 2) / s,
      oy = (t + ah / 2 - H / 2) / s;
    goal.t.set(cx - ox, cy + oy, z);
    goal.p.set(cx - ox, cy + oy + lift, z + d);
  }
  function aim() {
    const p = portrait;
    let s = S.view;
    if (s == 'play') {
      if (S.top) {
        const { l, r, t, b } = S.inset,
          aw = W - l - r,
          ah = H - t - b,
          w = 0.62,
          sc = Math.min(aw / w, ah / w),
          d = H / sc / 2 / tan,
          ox = (l + aw / 2 - W / 2) / sc,
          oy = (t + ah / 2 - H / 2) / sc,
          x = TX - 0.045;
        goal.t.set(x - ox, TOP + 0.13, 0.2 - oy);
        goal.p.set(x - ox, TOP + 0.13 + d, 0.2 - oy + d * 0.002);
      } else frame(0.26, 1.12, 1.1, 0.78, 0.15, 0.1);
    } else if (s == 'records')
      S.crate
        ? frame(CR.x, CR.y, p ? 0.62 : 1.02, p ? 0.8 : 0.78, CR.z, 0.16)
        : frame(1, 1.9, p ? 2.5 : 2.46, p ? 1.1 : 1.3);
    else if (s == 'books') {
      const u = books[S.cur].userData.p,
        x = clamp(u.x, -1.62, 1.62);
      if (S.deep) frame(0, 0.6, 2.4, 1.1);
      else
        frame(
          x + (p ? 0 : 0.3),
          u.y > 0.7 ? 0.62 : 0.5,
          p ? 0.8 : 1.7,
          p ? 0.9 : 0.95,
        );
    } else if (s == 'window')
      frame(WIN.x, WIN.y + 0.02, WIN.w + 0.5, WIN.h + 0.36);
    else if (p) frame(0.12, 2.95, 4.5, 5.5);
    else {
      // wide enough for the painted wall at the right; the floor stays where it is
      const h = Math.max(3.62, 6.53 / A),
        w = h * A;
      frame(Math.max(0.31, 3.81 - w / 2), h / 2 - 0.14, w, h);
    }
  }
  const CR = V3(0.9, 1.72, 1.5); // where the crate stands, in front of the ledges
  function size(w, h) {
    W = w;
    H = h;
    A = w / h;
    const q = A < 0.95;
    if (q != portrait) {
      portrait = q;
      if (look) letters();
      keep.wall(portrait);
    }
    R.setPixelRatio(dpr);
    R.setSize(W, H, false);
    const pr = R.getPixelRatio();
    rt.setSize(Math.max(2, (W * pr) | 0), Math.max(2, (H * pr) | 0));
    copied = false;
    cam.aspect = A;
    cam.updateProjectionMatrix();
    blit.asp.value = A;
    api.deep?.size(A);
    aim();
    wake(700);
  }
  const rt = new THREE.WebGLRenderTarget(4, 4, {
    type: THREE.HalfFloatType,
    samples: 4,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType),
  });
  // the room is drawn first, then softened as much as the picked-up thing needs
  const blit = {
      m: { value: rt.texture },
      b: { value: 0 },
      dim: { value: 1 },
      asp: { value: 1 },
      px: { value: 900 },
      depth: { value: rt.depthTexture },
      // from this frame's screen back to where the camera was, half a film frame ago
      back: { value: new THREE.Matrix4() },
      shutter: { value: 0 },
    },
    wasAt = new THREE.Matrix4(),
    isAt = new THREE.Matrix4(),
    post = new THREE.Scene(),
    ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  post.add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: blit,
        depthFunc: THREE.AlwaysDepth,
        vertexShader:
          'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: `varying vec2 u;uniform sampler2D m,depth;uniform float b,dim,asp,px,shutter;uniform mat4 back;
float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
  vec2 mv=vec2(0.);
  if(shutter>0.){float z=texture2D(depth,u).r;vec4 q=back*vec4(vec3(u,z)*2.-1.,1.);mv=(u-(q.xy/q.w*.5+.5))*shutter;float l=length(mv*vec2(asp,1.));mv*=min(1.,.09/max(l,1e-5));if(l*px<1.5)mv=vec2(0.);}
  bool move=dot(mv,mv)>0.;
  vec3 lin=vec3(0.),raw=vec3(0.);float wl=0.,wr=0.;
  if(b<.002&&!move){vec4 c=texture2D(m,u);float a=clamp(c.a,0.,1.);lin=c.rgb;raw=c.rgb;wl=a;wr=1.-a;}
  else{
    float r=b*.05,lod=b<.002?0.:max(0.,log2(r*px*.32)),j=grain(gl_FragCoord.xy);int n=b<.002?14:30;
    for(int i=0;i<30;i++){if(i>=n)break;float f=(float(i)+.5)/30.,th=float(i)*2.39996;
      vec2 q=u+mv*((float(i)+j)/float(n)-.5);if(b>=.002)q+=vec2(cos(th)/asp,sin(th))*sqrt(f)*r;
      vec4 c=textureLod(m,q,lod);float a=clamp(c.a,0.,1.),w=1.+2.*b*dot(min(c.rgb,1.),vec3(.33));
      lin+=c.rgb*a*w;wl+=a*w;raw+=c.rgb*(1.-a)*w;wr+=(1.-a)*w;}
    lin/=max(wl,.001);raw/=max(wr,.001);float t=wl+wr;wl/=t;wr/=t;}
  vec4 o=linearToOutputTexel(vec4(toneMapping(lin),1.));vec3 c=mix(raw,o.rgb,wl);vec2 v=u-.5;c*=dim*(1.-.28*dot(v,v));gl_FragColor=vec4(c,1.);
  // what is drawn in front of the picture can still be hidden by what is in it
  gl_FragDepth=texture2D(depth,u).r;}`,
      }),
    ),
  );

  let closed = true,
    copied = false,
    cut = false,
    awake = 0,
    last = 0,
    busy = false,
    slow = 0;
  const wake = (ms = 1200) => {
    awake = Math.max(awake, performance.now() + ms);
    if (!closed && !busy && !document.hidden) {
      busy = true;
      last = performance.now();
      requestAnimationFrame(tick);
    }
  };
  document.addEventListener('visibilitychange', () => wake(500));

  // ---- playing a record
  const jobs = new Set(),
    run = (ms, fn, delay = 0) =>
      new Promise((res) => {
        if (calm.matches) {
          fn(1);
          return res();
        }
        jobs.add({ t0: performance.now() + delay, ms, fn, res });
        wake(ms + delay + 400);
      }),
    wait = (ms) => new Promise((r) => setTimeout(r, calm.matches ? 0 : ms));
  let token = 0,
    spin = 0,
    spinTo = 0,
    armTo = 0.06,
    onDeck = false;
  const dress = (i) => {
    vt[i] ??= tex(vinyl(labelOf(D.essays[i]), D.essays[i].title));
    dm.map = vt[i];
    dm.needsUpdate = true;
  };
  const REST = [V3(-0.04, TOP + (SL / 2) * 0.98, 0.1), E3(-0.24, 0.06, 0)];
  function off() {
    platter.remove(disc);
    if (disc.parent != scene) {
      scene.add(disc);
      disc.scale.setScalar(1.18);
    }
    disc.visible = false;
    spinTo = 0;
    armTo = 0.06;
    onDeck = false;
  }
  async function play(i) {
    if (S.playing === i) return;
    if (S.playing >= SHOWN) sleeves[S.playing].visible = false;
    const my = ++token;
    off();
    S.playing = i;
    S.view = 'play';
    arrange();
    const s = sleeves[i],
      u = s.userData;
    s.visible = true;
    dress(i);
    fly(1350);
    const crate = S.crate && u.out,
      from = crate ? s.position.clone() : u.p.clone().add(V3(0, 0.05, 0.36));
    u.tp.copy(from);
    u.tq.copy(E3(0, 0, 0));
    u.k = 9;
    setLayer(s, 0);
    wake(3000);
    await wait(crate ? 120 : 190);
    if (my != token) return;
    u.tp.set(0.16, TOP + SL / 2 + 0.3, 0.5);
    u.tq.copy(E3(-0.05, 0.1, -0.03));
    u.k = 4.6;
    await wait(470);
    if (my != token) return;
    from.copy(s.position);
    disc.visible = true;
    const plat = TT.localToWorld(V3(-0.055, 0.113, 0)),
      a = from.clone().add(V3(0, 0, -0.006)),
      b = a.clone().add(V3(0, 0.34, 0)),
      at = (p, rx) => {
        disc.position.copy(p);
        disc.rotation.set(rx, 0, 0);
      };
    run(420, (t) => at(a.clone().lerp(b, t), Math.PI / 2));
    await wait(280);
    if (my != token) return;
    u.tp.copy(REST[0]);
    u.tq.copy(REST[1]);
    u.k = 4.2;
    await wait(160);
    if (my != token) return;
    await run(950, (t) => {
      const p = b.clone().lerp(plat, t);
      p.y += Math.sin(t * Math.PI) * 0.16;
      p.z += Math.sin(t * Math.PI) * 0.3;
      at(p, (Math.PI / 2) * (1 - smooth(0.2, 0.95, t)));
    });
    if (my != token) return;
    scene.remove(disc);
    platter.add(disc);
    disc.scale.setScalar(1);
    disc.position.set(0, 0.0215, 0);
    disc.rotation.set(0, 0, 0);
    spinTo = 3.49;
    armTo = -0.36;
    onDeck = true;
    wake(1500);
    api.onneedle?.(i);
  }
  function stop() {
    token++;
    if (S.playing >= SHOWN) sleeves[S.playing].visible = false;
    S.playing = null;
    off();
    arrange();
  }
  const setLayer = (o, n) => o.traverse((x) => x.layers.set(n));
  // where every sleeve should be: on its ledge, in the crate, or by the turntable
  function arrange() {
    const cr = S.view == 'records' && S.crate;
    sleeves.forEach((s, i) => {
      const u = s.userData;
      if (S.playing === i) return;
      u.out = cr;
      if (cr) {
        const o = i - S.rec;
        if (o == 0) {
          u.tp.copy(CR);
          u.tq.copy(E3(-0.03, 0, 0));
        } else if (o > 0) {
          u.tp.set(CR.x, CR.y + 0.055 * o + 0.02, CR.z - 0.09 * o - 0.03);
          u.tq.copy(E3(-0.1, 0, ((i % 3) - 1) * 0.012));
        } else {
          const n = -o;
          u.tp.set(CR.x, CR.y - 0.27 + 0.012 * n, CR.z + 0.2 + 0.012 * n);
          u.tq.copy(E3(0.98 + 0.045 * n, 0, ((i % 3) - 1) * 0.014));
        }
        u.k = 8;
      } else {
        u.tp.copy(u.p);
        u.tq.copy(u.q);
        u.k = 6;
      }
    });
    wake(1600);
  }

  // ---- a book in the hand
  const coverM = std({ roughness: 0.55 }),
    coverP = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), coverM);
  let coverOf = null;
  function wear(i, force) {
    if (coverOf === i && !force) return;
    coverOf = i;
    const m = books[i],
      u = m.userData;
    coverM.map?.dispose();
    coverM.map = tex(cover(B[i]));
    coverM.needsUpdate = true;
    m.add(coverP);
    coverP.position.set(u.w / 2 + 0.0006, 0, 0);
    coverP.rotation.set(0, Math.PI / 2, 0);
    coverP.scale.set(u.d * 0.985, u.h * 0.99, 1);
    coverP.layers.mask = m.layers.mask;
  }

  // a book that is back on a shelf still out of focus: its sharp drawing fades away
  const ghostM = bookMat.clone(),
    ghostB = new THREE.Mesh(new THREE.BufferGeometry(), ghostM);
  Object.assign(ghostM, { transparent: true, depthWrite: false });
  Object.assign(ghostB, { visible: false, castShadow: false });
  ghostB.userData = { o: 0 };
  ghostB.layers.set(1);
  scene.add(ghostB);
  function dissolve(m) {
    ghostB.geometry = m.geometry;
    ghostB.position.copy(m.position);
    ghostB.quaternion.copy(m.quaternion);
    ghostB.userData.o = 1;
    ghostB.visible = true;
  }

  // ---- frame
  const v = V3(0, 0, 0),
    fw = V3(0, 0, 0),
    q1 = new THREE.Quaternion(),
    qo = new THREE.Quaternion(),
    E3b = new THREE.Euler();
  const armAt = { y: arm.rotation.y },
    look2 = { blur: 0, dim: 1, still: 1, breath: 1 };
  const sight = new THREE.Frustum(),
    sightM = new THREE.Matrix4(),
    seen = (o) =>
      sight
        .setFromProjectionMatrix(
          sightM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
        )
        .intersectsObject(o);
  let paintedAt = 0,
    shadowAt = 0,
    moving = true,
    clear = true, // nothing is blurred or dimmed
    held = 0;
  const damp = (o, vel, g, k, dt) => {
    for (const a of ['x', 'y', 'z']) {
      const w = k,
        x = o[a] - g[a],
        e = Math.exp(-w * dt),
        j = (vel[a] + w * x) * dt;
      vel[a] = (vel[a] - w * j) * e;
      o[a] = g[a] + (x + j) * e;
    }
  };
  // Speed peaks a third of the way in, then settles slowly. The look leads, the body follows.
  const swoop = (t) => 1 - Math.pow(1 - Math.pow(clamp(t), 1.6), 3.2),
    bump = (t) =>
      t <= 0 || t >= 1
        ? 0
        : t < 0.28
          ? smooth(0, 0.28, t)
          : 1 - smooth(0.28, 1, t);
  let flight = null,
    film = null, // the opening: a move with a path of its own
    tripped = false,
    landed = 0,
    bank = 0,
    sway = 0,
    swayV = 0,
    awoken = 1e9;
  function fly(ms) {
    if (calm.matches) return;
    aim();
    const d = pose.p.distanceTo(goal.p);
    film = null;
    pen.now.value = 99;
    flight = {
      t0: performance.now(),
      ms: ms ?? clamp(980 + d * 130, 1100, 1550),
      p: pose.p.clone(),
      t: pose.t.clone(),
      vp: pose.vp.clone(),
      vt: pose.vt.clone(),
      arc: V3(0, d * 0.035, Math.abs(goal.t.x - pose.t.x) * 0.16),
    };
    wake(flight.ms + 900);
  }
  const wave = (list, gap, delay = 0, h = 1) => {
    if (calm.matches) return;
    const n = performance.now() + delay;
    list.forEach((o, i) => {
      o.userData.w0 = n + i * gap;
      o.userData.wh = h;
    });
    wake(delay + list.length * gap + 1400);
  };
  let half = false,
    tuning = false;
  // A screen that shows 120 pictures a second is no use if we make 90: they come after one
  // turn, then two, then one, and every movement limps. Then every second turn it is, always.
  let every = 1,
    turn = 0,
    before = 0,
    slack = 0;
  function even(ms) {
    every = beat < 11 && ms > beat * 0.6 ? 2 : 1;
    slack = 0;
  }
  // The softest picture we are willing to show. On a fine screen anything under one dot
  // for each point of the page looks broken rather than soft.
  const LEAST = devicePixelRatio >= 1.5 ? 1 : 0.7,
    FULL = dpr;
  // Is every picture on time? Late ones are counted a hundred at a time.
  const late = {
    n: 0,
    k: 0,
    ms: 0,
    from: 0,
    quiet: 0,
    rest: 10,
    good: 0,
    wait: 6,
  };
  function watch(raw) {
    if (
      Q.has('scale') ||
      flight ||
      film ||
      jobs.size ||
      S.view == 'play' ||
      raw > 400
    )
      return;
    late.n++;
    late.ms += raw;
    if (raw > beat * every * 1.55) late.k++;
    if (late.n < 100) return;
    const share = late.k / late.n,
      mean = late.ms / late.n;
    slow = share > 0.12 ? 1 : 0;
    late.n = late.k = late.ms = 0;
    // a fast screen we cannot keep up with: evenness first, sharpness after that
    if (slow && every == 1 && beat < 11) {
      every = 2;
      slow = 0;
      return;
    }
    if (late.quiet > 0) {
      late.quiet--;
      return;
    }
    if (share < 0.12) {
      late.from = 0;
      // On time for a good while and not as sharp as this screen could show: measure once
      // more. Each time it waits three times as long before it asks again.
      late.good = share < 0.03 ? late.good + 1 : 0;
      if (late.good >= late.wait) {
        late.good = 0;
        late.wait *= 3;
        api.retune();
      }
      return;
    }
    late.from ||= { dpr, share };
    late.good = 0;
    if (dpr > LEAST) dpr = Math.max(LEAST, dpr * 0.8);
    else {
      // As soft as it goes. If that did not help, softness was not the answer: the
      // sharpness comes back, and it is a long while before this is tried again.
      const { dpr: was, share: then } = late.from;
      late.from = 0;
      late.quiet = late.rest *= 3;
      // it may be the screen itself that slowed down, to save its battery
      if (share > 0.8 && mean < 17.5) beat = mean;
      if (share < then - 0.1 || was == dpr) return;
      dpr = was;
    }
    size(W, H);
  }
  function tick(n) {
    if (every > 1) {
      // the screen itself has slowed down, to save its battery: then every turn counts
      slack = n - before > 12 && n - before < 40 ? slack + 1 : 0;
      before = n;
      if (slack > 10) {
        every = 1;
        beat = 16.7;
      } else if ((turn ^= 1)) {
        requestAnimationFrame(tick);
        return;
      }
    }
    if (S.view == 'play' && every == 1 && n > awake && !jobs.size) {
      half = !half;
      if (half) {
        requestAnimationFrame(tick);
        return;
      }
    } else half = false;
    const dt = Math.min(0.05, (n - last) / 1000),
      raw = n - last;
    last = n;
    // before anything is drawn: a new sharpness wipes the canvas
    watch(raw);
    // If the machine stumbles, the move waits for it rather than leaping ahead.
    // Only for a single hitch: a device that is always slow keeps to the clock.
    const hitch = raw > 90 && !tripped;
    tripped = raw > 90;
    if (hitch) {
      if (flight) flight.t0 += raw - 17;
      if (film) film.t0 += raw - 17;
      for (const j of jobs) j.t0 += raw - 17;
    }
    const cm = calm.matches,
      k = (x) => (cm ? 1 : 1 - Math.exp(-dt * x));
    for (const j of jobs) {
      const t = clamp((n - j.t0) / j.ms);
      if (n >= j.t0) {
        j.fn(travel(t));
        moving = true;
      }
      if (t >= 1) {
        jobs.delete(j);
        j.res();
      }
    }
    if (hourNow.t != hourNow.to) {
      T = spring(hourNow, 't', hourNow.to, 11, dt, 1e-3);
      view.hour(T);
      light();
      moving = true;
    }
    aim();
    if (film && !cm) {
      const s = Math.max(0, (n - film.t0) / 1000);
      v.copy(pose.p);
      fw.copy(pose.t);
      film.at(s);
      // whoever walks on halfway leaves at the speed the opening had
      if (dt) {
        pose.vp.subVectors(pose.p, v).divideScalar(dt);
        pose.vt.subVectors(pose.t, fw).divideScalar(dt);
      }
      if (s >= film.s) {
        film = null;
        pen.now.value = 99;
        landed = n;
      }
    } else if (cm) {
      pose.p.copy(goal.p);
      pose.t.copy(goal.t);
    } else {
      if (flight) {
        const F = flight,
          s = (n - F.t0) / 1000,
          u = clamp((n - F.t0) / F.ms),
          fade = s * Math.exp(-7 * s),
          go = swoop(u);
        v.copy(pose.p);
        pose.p
          .lerpVectors(F.p, goal.p, go)
          .addScaledVector(F.arc, Math.sin(Math.PI * go))
          .addScaledVector(F.vp, fade);
        if (dt) pose.vp.subVectors(pose.p, v).divideScalar(dt);
        v.copy(pose.t);
        pose.t
          .lerpVectors(F.t, goal.t, swoop(u * 1.12))
          .addScaledVector(F.vt, fade);
        if (dt) pose.vt.subVectors(pose.t, v).divideScalar(dt);
        if (u >= 1) {
          flight = null;
          landed = n;
        }
      } else {
        damp(pose.p, pose.vp, goal.p, 5.2, dt);
        damp(pose.t, pose.vt, goal.t, 5.2, dt);
      }
    }
    par.sx += ((cm ? 0 : par.x) - par.sx) * k(4);
    par.sy += ((cm ? 0 : par.y) - par.sy) * k(4);
    // how much the camera follows the pointer and how much it breathes change with the
    // view, but never from one frame to the next
    const reach = pose.p.distanceTo(pose.t),
      ease = cm ? 1e3 : 3.4,
      still = spring(
        look2,
        'still',
        S.view == 'play' && S.top ? 0.2 : 1,
        ease,
        dt,
      ),
      breath = spring(look2, 'breath', S.view == 'play' ? 0.4 : 1, ease, dt);
    cam.position.copy(pose.p);
    cam.position.x += par.sx * reach * 0.016 * still;
    cam.position.y += par.sy * reach * 0.01 * still;
    if (!cm) {
      const e = reach * 0.0055 * breath;
      cam.position.x +=
        e * (Math.sin(n * 0.00031) + 0.5 * Math.sin(n * 0.00053));
      cam.position.y += e * 0.7 * Math.sin(n * 0.00037 + 1.3);
      bank += (clamp(-pose.vp.x * 0.0085, -0.03, 0.03) - bank) * k(7);
    } else bank = 0;
    cam.lookAt(pose.t);
    cam.rotateZ(bank);
    cam.updateMatrixWorld();
    isAt.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    blit.back.value.copy(isAt).invert().premultiply(wasAt);
    wasAt.copy(isAt);
    blit.shutter.value =
      cm || cut || raw > 200
        ? 0
        : clamp(0.021 / Math.max(dt, 0.004), 0, 1.5) *
          // while the name is being written it should be read, not smeared
          (film ? smooth(2, 3.6, (n - film.t0) / 1000) : 1);
    cut = false;
    spin = lerp(spin, spinTo, k(2));
    platter.rotation.y -= cm ? 0 : spin * dt;
    arm.rotation.y = spring(armAt, 'y', armTo, cm ? 1e3 : 4.4, dt, 1e-4);
    // sleeves
    const crateOn = S.view == 'records' && S.crate;
    sleeves.forEach((s, i) => {
      const u = s.userData,
        h = S.hover?.kind == 'sleeve' && S.hover.i == i && !u.out ? 1 : 0;
      spring(u, 'lift', h, cm ? 1e3 : 22, dt);
      v.copy(u.tp);
      const e = bump((n - (u.w0 ?? 0)) / 640) * (u.wh ?? 1);
      v.y += u.lift * 0.018 + e * 0.045;
      v.z += u.lift * 0.05 + e * 0.1;
      if (u.wait) {
        s.visible = n >= u.wait;
        if (!s.visible) return;
        u.wait = 0;
      }
      const d = s.position.distanceTo(v);
      q1.copy(u.tq);
      if (e) q1.multiply(qo.setFromEuler(E3b.set(0, e * -0.2, e * 0.02)));
      if (d > 0.0004 || s.quaternion.angleTo(q1) > 0.002) {
        moving = true;
        const w = (u.k + e * 8) * 2;
        if (cm) {
          s.position.copy(v);
          s.quaternion.copy(q1);
        } else {
          // where it is going is eased as well, so that it starts as gently as it ends
          (u.mp ??= s.position.clone()).lerp(v, k(w * 1.5));
          damp(s.position, (u.v ??= V3(0, 0, 0)), u.mp, w * 1.25, dt);
          (u.mq ??= s.quaternion.clone()).slerp(q1, k(w));
          s.quaternion.slerp(u.mq, k(w));
        }
      }
      const ly = u.out ? 1 : s.position.z > 0.5 && S.playing !== i ? 1 : 0;
      if (u.ly !== ly) {
        u.ly = ly;
        setLayer(s, ly);
      }
    });
    {
      const c = crate.userData;
      spring(c, 'k', crateOn ? 1 : 0, cm ? 1e3 : 11, dt);
      crate.visible = c.k > 0.001;
      crate.position.set(CR.x, CR.y - (1 - c.k) * 1.1, CR.z);
    }
    // looking straight down: cut away the ledges and the lid
    {
      const dn = clamp((pose.p.y - pose.t.y) / Math.max(0.01, reach)),
        c = smooth(0.8, 0.97, dn);
      cam.near = lerp(0.05, Math.max(0.05, cam.position.y - TOP - 0.42), c);
      cam.updateProjectionMatrix();
      lid.visible = dn < 0.45;
    }
    // books
    const inBooks = S.view == 'books',
      shelf = inBooks && !S.deep;
    fw.subVectors(goal.t, goal.p).normalize();
    held = 0;
    books.forEach((m, i) => {
      const u = m.userData,
        cur = shelf && S.cur === i,
        o = cur && S.held ? 1 : 0,
        h =
          (S.hover?.kind == 'book' && S.hover.i == i) || (cur && !S.held)
            ? 1
            : 0,
        g = S.match && inBooks && !S.match.has(i) ? 1 : 0;
      spring(u, 'dim', g, cm ? 1e3 : 16, dt);
      spring(u, 'h1', h, cm ? 1e3 : 24, dt);
      const was = u.out;
      if (cm) u.out = o;
      else spring(u, 'out', o, o ? 5 : 7.5, dt);
      if (u.out > held) held = u.out;
      const e = bump((n - (u.w0 ?? 0)) / 560) * (u.wh ?? 1);
      if (
        u.out == was &&
        u.h1 < 0.001 &&
        u.dim < 0.001 &&
        !e &&
        !u.dirty &&
        !u.ly
      )
        return;
      u.dirty = u.out > 0 || u.h1 > 0.001 || u.dim > 0.001 || e > 0;
      const a = smooth(0, 0.42, u.out),
        b = travel(clamp((u.out - 0.25) / 0.75));
      m.position.copy(u.p);
      m.position.z += u.h1 * 0.05 + a * 0.24 - u.dim * 0.1 + e * 0.075;
      m.quaternion.copy(u.q);
      if (b > 0) {
        const px = portrait
            ? 0
            : ((S.inset.l + (W - S.inset.l - S.inset.r) * 0.3) / W) * 2 - 1,
          py = portrait ? 0.36 : 0.1,
          z = portrait ? 1.35 : 0.92;
        v.copy(cam.position).addScaledVector(fw, z);
        v.x += px * z * tan * A;
        v.y += py * z * tan;
        m.position.lerp(v, b);
        qo.setFromEuler(
          new THREE.Euler(
            0.04 - par.sy * 0.12,
            -Math.PI / 2 + 0.3 + par.sx * 0.22,
            0,
          ),
        );
        m.quaternion.slerp(qo, b);
      }
      moving = true;
      // it goes back into the picture when the picture is sharp, or fades into the blur
      const ly = u.out > 0 || (u.ly && !clear && !S.held && !S.deep) ? 1 : 0;
      if ((u.ly ?? 0) !== ly) {
        if (!ly && !clear) dissolve(m);
        u.ly = ly;
        m.layers.set(ly);
        if (coverP.parent == m) coverP.layers.set(ly);
      }
      if (o) wear(i);
      else if (u.out == 0 && coverP.parent == m && coverOf == i && !cur) {
        m.remove(coverP);
        coverOf = null;
      }
    });
    {
      const w = Math.max(1, W - S.inset.l - S.inset.r);
      if (
        keep.draw(n, dt, {
          par,
          cam,
          fw,
          A,
          hover: S.hover?.kind == 'keep' ? S.hover.id : null,
          at: [
            ((S.inset.l + w * (portrait ? 0.5 : 0.35)) / W) * 2 - 1,
            portrait ? (H < 650 ? 0.42 : 0.26) : 0.06,
          ],
          clear,
          fill: portrait
            ? Math.min(H < 650 ? 0.42 : 0.5, 0.86 * A)
            : Math.min(0.66, 0.4 * A),
        })
      )
        moving = true;
      leafT.value = n / 1000;
      leafA.value = cm ? 0 : keep.air * 0.55;
    }
    if (ghostB.visible) {
      ghostB.userData.o -= dt / 0.24;
      ghostM.opacity = smooth(0, 1, ghostB.userData.o);
      ghostB.visible = ghostB.userData.o > 0;
    }
    const kept = keep.out,
      deepOn = inBooks && S.deep,
      wb = deepOn ? 0.62 : crateOn ? 0.34 : shelf ? held * 0.4 : kept * 0.5,
      wd = deepOn
        ? 0.5
        : crateOn
          ? 0.72
          : shelf
            ? 1 - held * 0.34
            : 1 - kept * 0.42;
    {
      const w = cm ? 1e3 : kept > 0 || held > 0 ? 18 : 12;
      blit.b.value = spring(look2, 'blur', wb, w, dt, 2e-3);
      blit.dim.value = spring(look2, 'dim', wd, w, dt, 2e-3);
      clear = !look2.blur && look2.dim == 1;
    }
    blit.px.value = rt.height;
    const f = candle.userData.b ?? 0;
    candle.intensity = cm
      ? f
      : f * (1 + 0.16 * Math.sin(n * 0.011) + 0.1 * Math.sin(n * 0.027 + 2));
    flame.scale.y = 2 + (cm ? 0 : 0.3 * Math.sin(n * 0.017));
    if (!cm && sun.intensity > 0.05) {
      ghost.rotation.z = Math.sin(n * 0.0007) * 0.035;
      ghost.position.x = Math.sin(n * 0.00046) * 0.05;
    }
    swayV += (-sway * 26 - swayV * 3.4) * dt;
    sway += swayV * dt;
    curtains.forEach(
      (c, i) =>
        (c.rotation.y = cm
          ? 0
          : Math.sin(n * 0.0006 + i * 2) *
              0.05 *
              (1 + view.breeze + keep.air * 2.4) +
            keep.air * 0.16 * Math.sin(n * 0.0023 + i * 1.4) +
            sway * (i ? 1 : -1)),
    );
    // The view out of the window is a painting of its own. From across the room it is
    // painted thirty times a second, and not at all when it is out of sight.
    const calmly =
      S.view != 'window' && !flight && !film && !view.busy() && !cm;
    let paint = seen(pane);
    // By day the shadows of the leaves take turns with it: never both in one picture.
    const turns = sun.intensity > 0.05 && !slow;
    if (paint && calmly)
      paint = n - paintedAt > 26 && (!turns || paintedAt <= shadowAt);
    if (paint) paintedAt = n;
    view.draw(n / 1000, dt, cm ? 0 : par.sx, paint);
    if (view.dark !== light.d) {
      light.d = view.dark;
      light();
    }
    // shadows keep step with what casts them, unless this machine cannot keep up
    if (
      n - shadowAt >
      (moving
        ? slow
          ? 60
          : 14
        : sun.intensity > 0.05 && !cm && !(paint && calmly)
          ? slow
            ? 60
            : 26
          : 1e9)
    ) {
      R.shadowMap.needsUpdate = true;
      shadowAt = n;
    }
    moving = false;
    cam.layers.set(0);
    // The smaller copies of the picture are only for softening it. A new size needs them
    // once all the same: without them the graphics card shows nothing at all.
    rt.texture.generateMipmaps = blit.b.value > 0.001 || !copied;
    copied = true;
    R.setRenderTarget(rt);
    R.setClearColor('#120d0a', 1);
    R.clear();
    R.render(scene, cam);
    R.setRenderTarget(null);
    R.clear();
    R.render(post, ocam);
    if (
      keep.shown ||
      ghostB.visible ||
      books.some((m) => m.userData.ly) ||
      crate.visible ||
      sleeves.some((s) => s.userData.ly)
    ) {
      cam.layers.set(1);
      // what is held up is held to the light, also after dark
      const was = hemi.intensity,
        dusk = kept * smooth(0.35, 0.8, T),
        tone = hemi.color.clone();
      // the picture is a little darker towards its edges; it lets go of that on the way
      {
        const o = keep.near ?? books.find((m) => m.userData.ly);
        let shade = 1;
        if (o) {
          v.setFromMatrixPosition(o.matrixWorld).project(cam);
          shade = 1 - 0.07 * (v.x * v.x + v.y * v.y);
        }
        R.toneMappingExposure =
          EXPOSURE * lerp(shade ** 2.2, 1, Math.max(held, kept));
      }
      hemi.intensity += kept * 0.25 + dusk * 3.6;
      hemi.color.lerp(LAMPLIT, dusk);
      R.render(scene, cam);
      hemi.intensity = was;
      hemi.color.copy(tone);
      R.toneMappingExposure = EXPOSURE;
      cam.layers.set(0);
    }
    if (deepOn) R.clearDepth();
    if (api.deep) api.deep.draw(n, dt, deepOn, par, T);
    api.onframe?.();
    if ((!cm || n < awake || jobs.size) && !document.hidden)
      requestAnimationFrame(tick);
    else busy = false;
  }
  // ---- pointer
  const ray = new THREE.Raycaster(),
    targets = [pane, ...sleeves.flatMap((s) => s.children), ...books];
  ray.layers.enable(1);
  const pick = (x, y) => {
    mouse.set((x / W) * 2 - 1, 1 - (y / H) * 2);
    ray.setFromCamera(mouse, cam);
    const h = ray
      .intersectObjects([...targets, ...keep.targets], false)
      .filter((q) => q.object.parent.visible);
    const front = h.find((q) => q.object.layers.mask == 2) || h[0];
    return front ? front.object.userData : null;
  };
  // project a point in the room to stage pixels
  const spot = (x, y, z = 0) => {
    v.set(x, y, z).project(cam);
    return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H];
  };
  // the same, from where the camera will come to rest
  const calmCam = cam.clone();
  const rest = (x, y, z = 0) => {
    calmCam.projectionMatrix.copy(cam.projectionMatrix);
    calmCam.position.copy(goal.p);
    calmCam.lookAt(goal.t);
    calmCam.updateMatrixWorld();
    v.set(x, y, z).project(calmCam);
    return (v.x * 0.5 + 0.5) * W;
  };
  const wide = [...books].sort((a, b) => a.userData.p.x - b.userData.p.x);
  // the shelf answers: books lean out in turn, away from the one that was chosen
  function ripple(i, delay = 0) {
    const x = books[i].userData.p.x,
      y = books[i].userData.p.y;
    if (calm.matches) return;
    const n = performance.now() + delay;
    for (const m of wide) {
      const u = m.userData,
        d = Math.hypot(u.p.x - x, (u.p.y - y) * 0.8);
      u.w0 = n + d * 300;
      u.wh = 0.85 * Math.exp(-d * 0.45);
    }
    wake(delay + 2200);
  }
  // like a thumb along the spines: every book between the last one and this one
  function sweep(from, to) {
    const n = Math.abs(to - from);
    if (n < 2) return;
    const step = Math.sign(to - from),
      list = [];
    for (let i = from; i != to; i += step) list.push(books[i]);
    wave(list, Math.min(26, 420 / n), 0, 0.8);
  }
  // What can be held up is drawn a second time, straight to the screen, with shaders of its own.
  const inHand = () => {
    const list = [...sleeves, ...books, coverP, crate, ghostB];
    for (let o of keep.targets) {
      while (o.parent && o.parent != scene) o = o.parent;
      if (!list.includes(o)) list.push(o);
    }
    return list;
  };
  let handy = null;
  /** Build those shaders. Nobody can pick anything up during the opening, so they wait until it has landed. */
  const hands = () =>
    (handy ??= (async () => {
      const list = inHand(),
        all = (name) => (f) => list.forEach((o) => o[name](f));
      cam.layers.enable(1);
      R.setRenderTarget(null);
      const done = R.compileAsync(
        { traverse: all('traverse'), traverseVisible: all('traverseVisible') },
        cam,
        scene,
      );
      cam.layers.set(0);
      await Promise.race([done, new Promise((r) => setTimeout(r, 6000))]).catch(
        () => {},
      );
    })());
  /** Draw the room as it rests, unseen. `first`: with the ball. `blur`: as in the middle of a move. */
  function rehearse({ first, blur } = {}) {
    const was = S.view;
    S.view = 'room';
    aim();
    cam.position.copy(goal.p);
    cam.lookAt(goal.t);
    cam.updateMatrixWorld();
    S.view = was;
    aim();
    view.draw(performance.now() / 1000, 0.016, closed ? 0 : par.sx);
    // the ball waits out of sight; put it in view once so that it can start at full speed
    keep.ball.visible = !!first;
    keep.ball.position.set(0, 1, 0.8);
    R.shadowMap.needsUpdate = true;
    rt.texture.generateMipmaps = true;
    R.setRenderTarget(rt);
    R.clear();
    R.render(scene, cam);
    R.setRenderTarget(null);
    R.clear();
    if (first) {
      sleeves.forEach((s) => setLayer(s, 1));
      const was = cam.layers.mask;
      cam.layers.set(1);
      R.render(scene, cam);
      cam.layers.mask = was;
      sleeves.forEach((s) => setLayer(s, s.userData.ly ?? 0));
    }
    if (blur) {
      blit.back.value.makeTranslation(0.03, 0, 0);
      blit.shutter.value = 1;
    }
    R.render(post, ocam);
    blit.shutter.value = 0;
    keep.ball.visible = false;
  }
  /** Resolves when the graphics card has really done the work it was given. */
  async function finished(soon) {
    const gl = R.getContext(),
      f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0),
      t = performance.now();
    gl.flush();
    while (
      f &&
      performance.now() - t < 12000 &&
      gl.clientWaitSync(f, 0, 0) == gl.TIMEOUT_EXPIRED
    )
      // asking all the time is exact, but only bearable for a moment
      await (soon && performance.now() - t < 60
        ? next()
        : new Promise((r) => setTimeout(r, 2)));
    gl.deleteSync(f);
  }
  /** The next free moment. A timer rounds up to several milliseconds, too coarse to measure with. */
  const post_ = new MessageChannel(),
    next = () =>
      new Promise((r) => {
        post_.port1.onmessage = r;
        post_.port2.postMessage(0);
      });
  /** Browsers load pages ahead of time, and in tabs behind this one. */
  const watched = async () => {
    while (document.hidden)
      await new Promise((r) =>
        document.addEventListener('visibilitychange', r, { once: true }),
      );
  };
  /** How long this screen shows one picture: 16.7 ms on most, 8.3 on many laptops and phones. */
  let beat = 16.7;
  async function pulse() {
    const gaps = [];
    let was = 0;
    for (let i = 0; i < 9 && !document.hidden; i++) {
      const n = await Promise.race([
        new Promise((r) => requestAnimationFrame(r)),
        new Promise((r) => setTimeout(() => r(0), 120)),
      ]);
      if (n && was && n > was) gaps.push(n - was);
      was = n;
    }
    gaps.sort((a, b) => a - b);
    if (gaps.length > 3) beat = clamp(gaps[gaps.length >> 1], 6.9, 17);
  }
  /**
   * Find the sharpness this device can hold at full speed, before the first move. It is
   * tried on the hardest picture there is, one from the middle of a move, and it leaves
   * a third of the time for everything else that happens on the page.
   */
  /** Try something without anybody seeing it: what was on the screen is drawn again after it. */
  function aside(f) {
    if (closed) return f(); // the page still covers the room
    const c = cam.position.clone(),
      q = cam.quaternion.clone(),
      l = cam.layers.mask;
    f();
    cam.position.copy(c);
    cam.quaternion.copy(q);
    cam.updateMatrixWorld();
    cam.layers.set(0);
    R.setRenderTarget(rt);
    R.clear();
    R.render(scene, cam);
    R.setRenderTarget(null);
    R.clear();
    R.render(post, ocam);
    cam.layers.mask = l;
  }
  async function tune(again) {
    // Nothing can be measured on a page nobody sees: its timers and its share of the
    // graphics card are held back, and every device looks slow.
    await watched();
    await pulse();
    // past 90 pictures a second evenness costs more sharpness than it is worth
    const room_ = Math.max(beat, 11) * 0.66;
    const one = async (n = 3) => {
      const t = performance.now();
      aside(() => {
        for (let j = closed ? 0 : 1; j < n; j++) rehearse({ blur: true });
      });
      await finished(true);
      return (performance.now() - t) / n;
    };
    // Whatever else the computer is doing can only make a picture look slower than it is,
    // so a bad result is asked for again and the best one counts.
    const cost = async (enough) => {
      let ms = await one();
      for (let i = 0; i < 2 && ms > enough && ms < 90; i++)
        ms = Math.min(ms, await one());
      even(ms);
      return ms;
    };
    const to = async (d) => {
      dpr = clamp(d, LEAST, FULL);
      aside(() => {
        size(W, H);
        rehearse();
      });
      await finished(true);
    };
    if (again) {
      // two pictures are enough to see whether there is anything to gain
      const was = dpr,
        gain = (ms) => Math.sqrt(room_ / ms);
      if (gain(await one(2)) < 1.12) return;
      const better = dpr * gain(await cost(0));
      if (better < dpr * 1.12) return;
      await to(better);
      const ms = await cost(room_ * 1.1);
      if (ms > room_ * 1.2)
        await to(Math.max(was, dpr * Math.sqrt(room_ / ms)));
    } else
      for (let i = 0; i < 3; i++) {
        const ms = await cost(room_ * 1.1);
        if (ms < room_ * 1.1 || dpr <= LEAST) break;
        await to(dpr * clamp(Math.sqrt(room_ / ms), 0.5, 0.95));
      }
  }
  async function build(target, what, from, by) {
    R.setRenderTarget(target);
    const done = R.compileAsync(what, from, by);
    R.setRenderTarget(null);
    await Promise.race([done, new Promise((r) => setTimeout(r, 6000))]).catch(
      () => {},
    );
  }
  const api = {
    keep,
    R,
    sweep,
    ripple,
    stepOut: (set) =>
      wave(
        wide.filter((m) => set.has(m.userData.i)),
        Math.min(40, 500 / set.size),
      ),
    hands,
    finished,
    /** Shaders for something new that will stand in the room, or be painted on `target`. */
    build: (what, target = rt, from = cam, by = null) =>
      build(target, what, from, by),
    /**
     * Everything slow happens here, before anything moves: build every shader, then
     * draw the whole room once out of sight so each texture is already on the card.
     */
    async prepare() {
      // the shirt is on its way; the room does not wait long for it
      await Promise.race([keep.ready, new Promise((r) => setTimeout(r, 3000))]);
      R.debug.checkShaderErrors = false;
      cam.layers.enable(1);
      await Promise.all([
        api.build(scene),
        build(null, post, ocam),
        // the covers fly in close to the lens, in front of everything, as if held
        S.view == 'room'
          ? build(
              null,
              {
                traverse: (f) => sleeves.forEach((s) => s.traverse(f)),
                traverseVisible: () => {},
              },
              cam,
              scene,
            )
          : hands(),
      ]);
      cam.layers.enable(1);
      const t = performance.now();
      while (!view.ready() && performance.now() - t < 4000)
        await new Promise((r) => setTimeout(r, 40));
      if (view.ready()) view.show();
      rehearse({ first: true });
      await finished();
      if (!Q.has('scale')) await tune();
      cam.layers.set(0);
      closed = false;
      cut = true;
      wake(900);
    },
    /**
     * Once more, now that everything has arrived and nothing moves. While a page loads the
     * computer has much else to do, and the first answer may have been too modest.
     */
    async retune() {
      if (tuning || Q.has('scale') || dpr >= FULL * 0.99 || document.hidden)
        return;
      tuning = true;
      await tune(true);
      tuning = false;
      wake(400);
    },
    /** Get ready to write the name: called before the room is built, only if there is an opening. */
    learn,
    // The opening: bare tiles. The name is written on them, the eye follows the brush, and
    // we stand back to see what it was written on. The page has been showing the same tiles
    // from the same place (`#poster`), so the first picture must not be anywhere else.
    open() {
      S.view = 'room';
      aim();
      if (calm.matches) return api.snap();
      flight = null;
      cut = true;
      look2.dim = 1;
      look2.$dim = look2.breath = look2.$breath = 0;
      if (view.ready()) view.show();
      const n = performance.now(),
        P = pen.hand;
      sleeves
        .filter((s) => s.visible)
        .forEach((s, i) => {
          const u = s.userData;
          u.wait = n + (P.two ? 1100 : 2650) + i * 75; // as their shelf comes into sight
          s.position.set(u.p.x + 0.7, u.p.y + 0.35, 2.3);
          s.quaternion.setFromEuler(new THREE.Euler(-0.5, 0.9, -0.3));
          u.v?.set(0, 0, 0);
          u.mp?.copy(s.position);
          u.mq?.copy(s.quaternion);
        });
      sway = 0.16;
      swayV = 1.6;
      const near = V3(0, 0, 0),
        look = V3(0, 0, 0),
        // the middle of a tile, so that the page can put the same one in its middle
        tile = (x) => (Math.floor(x / TILE) + 0.5) * TILE,
        // Tall screens stand further back and leave at once, or the second line would
        // begin where nobody can see it. How long we stay close, and when we have arrived.
        [from, back, end, first] = P.two
          ? [CLOSE.tall / (2 * tan * A), 0, 4.2, 1.02]
          : [CLOSE.wide / (2 * tan), 1.6, 5.7, 0.3],
        x0 = tile(P.left + first),
        y0 = tile(P.two ? P.eye(0.1, 0.03)[1] : P.mid),
        // zero below zero, itself above, and no corner in between
        soft = (d, r) => (d + Math.hypot(d, r)) / 2,
        // On a wide screen the eye waits for the brush to come past, then goes along with
        // it, a little behind. On a tall one it only leans after it: the line is short.
        // Nothing in this path may have a corner or a step: the wall fills the whole
        // screen, and a hundredth of a metre too much in one picture is felt as a jolt.
        past = (k) => soft(P.eye(k, 0.14)[0] - 0.13 - x0, 0.9),
        past0 = past(0);
      film = {
        t0: n,
        s: end + 0.05,
        at(s) {
          const t = (s - WRITE.from) / WRITE.s,
            q = clamp(t),
            // the first letter and the last are written with more care
            k = lerp(q, q * q * (3 - 2 * q), 0.45),
            begun = travel(clamp(s / 1.4)),
            // the eye comes to rest a little after the brush does
            at = 1 - soft(1 - t, 0.2);
          pen.now.value = t < 0 ? -1 : k;
          const [ex, ey] = P.eye(at, P.two ? 0.08 : 0.14),
            x = x0 + begun * (P.two ? 0.5 * (ex + 0.1 - x0) : past(at) - past0),
            y = P.two ? y0 + 0.5 * begun * (ey - y0) : lerp(y0, P.mid, begun),
            z = from * (1 + (P.two ? 0 : 0.4) * travel(clamp(s / 3.6))),
            lean = P.two ? 0 : travel(clamp(s / 2.4));
          near.set(x - 0.16 * lean, y - 0.1 * lean, z);
          look.set(x, y, 0);
          // Pulling back from something close, equal steps feel fast at first and slow
          // later. Equal ratios feel even, so the distance is multiplied, not added to.
          const u = travel(
              clamp((s - back) / (end - back)) ** (P.two ? 0.66 : 0.86),
            ),
            go =
              (near.z * (goal.p.z / near.z) ** u - near.z) /
              (goal.p.z - near.z);
          pose.p.lerpVectors(near, goal.p, go);
          pose.t.lerpVectors(look, goal.t, go);
        },
      };
      film.at(0);
      wake(film.s * 1000 + 900);
      return film.s * 1000;
    },
    get flying() {
      return !!(flight || film);
    },
    S,
    B,
    view,
    sleeves,
    books,
    cam,
    setLook,
    setT(t) {
      hourNow.to = t;
      // a tap far along the slider lets the light travel there; the first setting,
      // and anyone who asked for less motion, gets it at once
      if (!closed && !calm.matches) return wake(1400);
      hourNow.t = T = t;
      hourNow.$t = 0;
      view.hour(t);
      light();
      wake(900);
    },
    get T() {
      return T;
    },
    size,
    wake,
    pick,
    spot,
    rest,
    play,
    stop,
    arrange,
    par,
    THREE,
    tex,
    nowI,
    go(w) {
      if (w != 'play' && S.playing != null) stop();
      const from = S.view;
      S.view = w;
      S.hover = null;
      arrange();
      if (from != w) {
        fly();
        if (w == 'records' && from == 'room')
          wave(
            sleeves.filter((s) => s.visible && !s.userData.wait),
            55,
            260,
          );
        if (w == 'books') ripple(S.cur, 380);
        if (w == 'window') swayV += 1.5;
      }
      wake(2000);
    },
    /** Something went past the curtains. */
    blow(v) {
      swayV += v;
    },
    /** Nothing has moved for a moment: a good time for small chores. */
    get still() {
      return !flight && !film && performance.now() - landed > 1200;
    },
    snap() {
      flight = null;
      film = null;
      pen.now.value = 99;
      cut = true;
      aim();
      pose.p.copy(goal.p);
      pose.t.copy(goal.t);
      pose.vp.set(0, 0, 0);
      pose.vt.set(0, 0, 0);
      sleeves.forEach((s) => {
        if (s.userData.wait) s.visible = !(s.userData.wait = 0);
        s.position.copy(s.userData.tp);
        s.quaternion.copy(s.userData.tq);
        s.userData.v?.set(0, 0, 0);
        s.userData.mp?.copy(s.userData.tp);
        s.userData.mq?.copy(s.userData.tq);
      });
      wake(400);
    },
    progress(p) {
      if (onDeck) {
        armTo = lerp(-0.36, -0.62, p);
        wake(700);
      }
    },
    get portrait() {
      return portrait;
    },
    get W() {
      return W;
    },
    get H() {
      return H;
    },
    get spinning() {
      return onDeck;
    },
  };
  view.hour(T);
  light();
  return api;
}
