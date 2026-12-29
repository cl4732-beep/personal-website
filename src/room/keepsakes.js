// Things from Clemente's life, kept in the room: a shirt, a trophy, two medals and four
// years of training. Each hangs, stands, swings and can be picked up and turned over.
import * as THREE from 'three';
import { clamp, smooth, spring } from './motion.js';
import * as art from './keepsake-art.js';
import { rng } from './art.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const POSTER = { wide: [2.84, 2.61, 0.004], tall: [1.87, 4.5, 0.004, 1.12] };

export function createKeepsakes(k) {
  const { scene, std, add, box, cyl, tex, TOP, L1, L2 } = k;
  const calm = () => k.calm.matches;
  const time = { value: 0 },
    air = { value: 0 }; // how strong the draught is, 0 to 1
  const items = {}, // what can be picked up
    swings = [], // what hangs and can swing
    all = new THREE.Group();
  scene.add(all);

  // ---- materials
  const acrylic = new THREE.MeshPhysicalMaterial({
      color: '#0c0d10',
      roughness: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    }),
    steel = std({ color: '#c9ccd1', metalness: 0.75, roughness: 0.3 }),
    brass = std({ color: '#e3b04b', metalness: 0.7, roughness: 0.28 }),
    print = (c, o = {}) =>
      std({ map: tex(c), transparent: true, roughness: 0.45, ...o });
  const plane = (w, h) => new THREE.PlaneGeometry(w, h);

  /** Something that can be taken in the hand. `c` is its middle, `size` how tall it looks. */
  function keep(id, g, c, size, w, h) {
    const hit = new THREE.Mesh(
      plane(w, h),
      new THREE.MeshBasicMaterial({ visible: false, side: 2 }),
    );
    hit.position.copy(c);
    hit.position.z += 0.02;
    hit.userData = { kind: 'keep', id };
    g.add(hit);
    const u = {
      id,
      g,
      c,
      size,
      hit,
      out: 0,
      aim: 0,
      lift: 0,
      ly: 0,
      yaw: 0,
      pitch: 0,
    };
    u.home = () => {
      u.p = g.position.clone();
      u.q = g.quaternion.clone();
    };
    u.home();
    items[id] = u;
    return u;
  }

  // ---- the trophy
  const trophy = new THREE.Group();
  {
    const w = 0.36,
      s = new THREE.Shape();
    s.moveTo(0, 0);
    art.EDGE.forEach(([x, y]) => s.lineTo(x * w, y * w));
    s.lineTo(w, 0);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.013,
      bevelEnabled: true,
      bevelSize: 0.0015,
      bevelThickness: 0.0015,
      bevelSegments: 2,
    });
    g.translate(-w / 2, 0.012, -0.0065);
    add(g, acrylic, 0, 0, -0.02, trophy);
    const f = add(
      plane(w, w * art.FACE),
      print(art.trophyFace(), { roughness: 0.6 }),
      0,
      0.012 + (w * art.FACE) / 2,
      -0.0105,
      trophy,
      2,
    );
    f.material.polygonOffset = true;
    f.material.polygonOffsetFactor = -2;
    add(
      box(w + 0.02, 0.012, 0.1, 0.002),
      std({ color: '#0e0f12', roughness: 0.62 }),
      0,
      0.006,
      0.012,
      trophy,
    );
    add(
      plane(w * 0.94, w * 0.94 * (300 / 1536)),
      new THREE.MeshBasicMaterial({
        map: tex(art.trophyFoot()),
        transparent: true,
        color: '#cfcac0',
      }),
      0,
      0.0128,
      0.03,
      trophy,
      2,
    ).rotation.x = -Math.PI / 2;
    keep('trophy', trophy, V3(0, 0.13, 0), 0.3, w, 0.28);
  }

  // ---- medals: a loop of ribbon over a hook, and the weight that swings from it
  function medal(id, { ribbon, w, len, r, face, pill }) {
    const g = new THREE.Group(),
      m = std({ map: tex(ribbon), side: 2, roughness: 0.8 });
    for (const s of [-1, 1]) {
      const p = plane(w, len, 1, 14),
        a = p.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const t = 0.5 - a.getY(i) / len; // 0 at the hook
        a.setX(
          i,
          a.getX(i) * (1 - 0.18 * t) + s * 0.026 * Math.max(0, 1 - t) ** 0.8,
        );
        a.setZ(i, s * 0.003 + 0.008 * Math.sin(Math.min(1, t * 6) * Math.PI));
        a.setY(i, -t * len);
      }
      p.computeVertexNormals();
      add(p, m, 0, 0, 0, g);
    }
    if (pill) {
      add(box(0.07, 0.03, 0.007, 0.0035), steel, 0, -len + 0.004, 0, g);
      add(
        plane(0.062, 0.0266),
        std({ map: tex(pill), roughness: 0.4, metalness: 0.3 }),
        0,
        -len + 0.004,
        0.0042,
        g,
        2,
      );
    }
    const y = -len - r + (pill ? -0.008 : 0.034);
    face(g, y);
    const u = keep(
      id,
      g,
      V3(0, y + r * 0.35, 0),
      r * 3.05,
      r * 2.2,
      len + r * 2,
    );
    u.hit.position.y = -(len + r * 2) / 2;
    const sw = { g, a: 0, v: 0, tw: 0, tv: 0, L: len + r, id };
    swings.push(sw);
    u.swing = sw;
    return g;
  }
  const cruce = medal('cruce', {
    ribbon: art.cruceRibbon(),
    w: 0.044,
    len: 0.2,
    r: 0.078,
    pill: art.crucePill(),
    face(g, y) {
      const m = std({
        map: tex(art.cruceMedal()),
        alphaTest: 0.5,
        side: 2,
        roughness: 0.32,
        metalness: 0.35,
      });
      for (const s of [-1, 1]) {
        const f = add(
          new THREE.CircleGeometry(0.078, 72),
          m,
          0,
          y,
          s * 0.0032,
          g,
        );
        if (s < 0) f.rotation.y = Math.PI;
      }
      add(new THREE.TorusGeometry(0.0775, 0.0042, 12, 90), steel, 0, y, 0, g);
    },
  });
  const rio = medal('rio', {
    ribbon: art.rioRibbon(),
    w: 0.046,
    len: 0.2,
    r: 0.08,
    face(g, y) {
      const h = art.rioRelief(),
        n = tex(art.normals(h, 5), 0),
        c = tex(art.bronze(h));
      const m = std({
        map: c,
        normalMap: n,
        alphaTest: 0.5,
        roughness: 0.36,
        metalness: 0.45,
        side: 2,
      });
      for (const s of [-1, 1]) {
        const f = add(
          new THREE.CircleGeometry(0.08, 72),
          m,
          0,
          y,
          s * 0.003,
          g,
        );
        if (s < 0) f.rotation.y = Math.PI;
      }
      add(
        new THREE.TorusGeometry(0.0795, 0.0044, 12, 90),
        std({ color: '#a8743a', metalness: 0.6, roughness: 0.35 }),
        0,
        y,
        0,
        g,
      );
    },
  });

  // ---- the year in training, printed and framed
  const poster = new THREE.Group();
  {
    const w = 0.5,
      h = 0.7,
      t = 0.014,
      d = 0.022,
      ash = std({ color: '#d9b98c', roughness: 0.6 });
    for (const s of [-1, 1]) {
      add(
        box(t, h + t * 2, d, 0.003),
        ash,
        s * (w / 2 + t / 2),
        0,
        d / 2,
        poster,
      );
      add(box(w, t, d, 0.003), ash, 0, s * (h / 2 + t / 2), d / 2, poster);
    }
    add(
      plane(w, h),
      std({ map: tex(art.hoursPoster()), roughness: 0.7 }),
      0,
      0,
      0.008,
      poster,
      2,
    );
    keep('poster', poster, V3(0, 0, 0.01), 0.78, w, h);
  }

  const hooks = [0, 1].map(() => {
    const h = new THREE.Group(),
      p = add(cyl(0.0055, 0.0055, 0.05, 14), brass, 0, 0, 0.025, h);
    p.rotation.x = Math.PI / 2;
    add(new THREE.SphereGeometry(0.0095, 18, 12), brass, 0, 0, 0.052, h);
    return h;
  });
  // ---- the shirt: cloth that was dropped, came to rest, and still feels the air
  const shirt = new THREE.Group();
  let shirtHit = null;
  // the wall's cub pulls it by the hem, and the paint on its mouth soaks into the cloth
  const hemAt = { value: new THREE.Vector2(2, 0.298) },
    hemPull = { value: V3(0, 0, 0) },
    soak = {
      value: Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, 1, 0)),
    };
  const windy = (m, flat) => {
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = time;
      s.uniforms.uAir = air;
      s.uniforms.uHem = hemAt;
      s.uniforms.uPull = hemPull;
      s.uniforms.uSoak = soak;
      if (!flat) {
        s.vertexShader = s.vertexShader
          .replace(
            '#include <common>',
            '#include <common>\nvarying vec2 vRest;',
          )
          .replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nvRest=position.xy;',
          );
        s.fragmentShader = s.fragmentShader
          .replace(
            '#include <common>',
            '#include <common>\nvarying vec2 vRest;uniform vec4 uSoak[16];',
          )
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
            {
              float so=0.,ed=0.;
              vec2 wv=vec2(sin(vRest.y*2600.),sin(vRest.x*2600.))*.0006
                +vec2(sin(vRest.y*310.+vRest.x*90.),sin(vRest.x*270.-vRest.y*130.))*.0011;
              for(int i=0;i<16;i++){
                float d=length(vRest+wv-uSoak[i].xy)/uSoak[i].z;
                float w=smoothstep(0.,.55,uSoak[i].w);
                so=max(so,smoothstep(1.08,.72,d)*w);
                ed=max(ed,smoothstep(.45,.95,d)*step(d,1.)*w);
              }
              diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.0,.085,.36),vec3(.0,.035,.20),ed),so*.97);
            }`,
          );
      }
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute float free;uniform float uTime,uAir;uniform vec2 uHem;uniform vec3 uPull;',
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float wv=sin(uTime*3.1-position.y*7.+position.x*5.)+.5*sin(uTime*5.3+position.x*13.);
          transformed.z+=free*free*uAir*(.05+.026*wv);
          transformed.x+=free*free*uAir*.03*sin(uTime*2.3+position.y*4.);
          {
            vec2 hd=position.xy-uHem;
            float hq=dot(hd,hd);
            transformed+=uPull*max(exp(-hq/.0050),free*(.62*exp(-hq/.055)+.20*exp(-hq/.30)));
          }
          ${flat ? '' : 'objectNormal=normalize(objectNormal+vec3(0.,free*uAir*.25*cos(uTime*3.1-position.y*7.+position.x*5.),0.));'}`,
        );
      if (flat) return;
      // the normal has to be bent before it is used
      s.vertexShader = s.vertexShader.replace(
        '#include <defaultnormal_vertex>',
        '',
      );
      s.vertexShader = s.vertexShader.replace(
        '#include <project_vertex>',
        '#include <defaultnormal_vertex>\nvNormal=normalize(transformedNormal);\n#include <project_vertex>',
      );
      s.vertexShader = s.vertexShader.replace('#include <normal_vertex>', '');
    };
    return m;
  };
  const shirtM = windy(
      new THREE.MeshPhysicalMaterial({
        map: tex(art.shirtPrint()),
        side: 2,
        roughness: 0.78,
        sheen: 0.25,
        sheenRoughness: 0.5,
        sheenColor: new THREE.Color('#ffe070'),
      }),
    ),
    innerM = windy(std({ color: '#d9a80c', side: 2, roughness: 0.95 }));
  // where it lies was worked out beforehand (scripts/keepsakes/cloth.mjs)
  const ready = fetch('/room/shirt.bin')
    .then((r) => {
      if (!r.ok) throw new Error(`The shirt answered ${r.status}`);
      return r.arrayBuffer();
    })
    .then(lay)
    .catch((e) => console.warn('The room opens without the shirt.', e));
  function lay(file) {
    const [n, faces] = new Uint16Array(file, 0, 2),
      at = new Int16Array(file, 4, n * 3),
      flat = new Int16Array(file, 4 + n * 6, n * 2),
      index = new Uint16Array(file, 4 + n * 10, faces),
      P = Float32Array.from(at, (v) => v / 1e4),
      U = new Float32Array(n * 2),
      F = new Float32Array(n); // how freely each point hangs
    for (let i = 0; i < n; i++) {
      U[i * 2] = (flat[i * 2] / 1e4 + 0.42) / 0.84;
      U[i * 2 + 1] = 1 - (0.06 - flat[i * 2 + 1] / 1e4) / 0.8;
      F[i] = smooth(0.02, 0.6, TOP - 0.01 - P[i * 3 + 1]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    g.setAttribute('free', new THREE.BufferAttribute(F, 1));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.computeVertexNormals();
    // the other half of the shirt lies just behind
    const b = g.clone(),
      q = b.attributes.position,
      N = g.attributes.normal;
    let s = 0;
    for (let i = 0; i < n; i++) s += N.getZ(i);
    const d = (s > 0 ? -1 : 1) * 0.0045;
    for (let i = 0; i < n; i++)
      q.setXYZ(
        i,
        q.getX(i) + N.getX(i) * d,
        q.getY(i) + N.getY(i) * d - 0.004 * F[i],
        Math.max(0.003, q.getZ(i) + N.getZ(i) * d),
      );
    add(g, shirtM, 0, 0, 0, shirt);
    add(b, innerM, 0, 0, 0, shirt);
    // its shadow blows with it
    const depth = windy(
      new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        side: 2,
      }),
      true,
    );
    for (const m of shirt.children) m.customDepthMaterial = depth;
    b.computeBoundingBox();
    const bb = b.boundingBox;
    shirtHit = new THREE.Mesh(
      plane(bb.max.x - bb.min.x, bb.max.y - bb.min.y),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    bb.getCenter(shirtHit.position);
    shirtHit.position.z = bb.max.z + 0.01;
    shirtHit.userData = { kind: 'keep', id: 'shirt' };
    shirt.add(shirtHit);
  }
  all.add(shirt);

  // ---- light through the window finds the dust in the air
  const moteM = new THREE.MeshLambertMaterial({
    color: '#ffdca8',
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  moteM.defines = { USE_UV: '' };
  moteM.onBeforeCompile = (s) => {
    // soft round specks, and only what the sun adds: in the shade there is nothing to see
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float far=length(vUv-.5)*2.;
      outgoingLight=max(vec3(0.),reflectedLight.directDiffuse-.1)*.5;
      diffuseColor.a=exp(-far*far*5.)*step(far,1.);
      #include <opaque_fragment>`,
    );
  };
  const N = 340,
    motes = new THREE.InstancedMesh(plane(0.013, 0.013), moteM, N),
    dust = [],
    mo = new THREE.Object3D();
  {
    const r = rng(77);
    for (let i = 0; i < N; i++)
      dust.push({
        p: V3(-2.6 + r() * 5.6, 0.5 + r() * 2.6, 0.25 + r() ** 1.4 * 1.3),
        v: V3(0, 0, 0),
        s: 0.45 + r() ** 3 * 1.3,
        f: r() * 9,
      });
  }
  motes.receiveShadow = true;
  motes.frustumCulled = false;
  scene.add(motes);

  // ---- the ball
  const BR = 0.115,
    BZ = 0.78,
    ballG = new THREE.SphereGeometry(BR, 48, 32),
    ballM = std({ map: tex(art.football()), roughness: 0.42 }),
    balls = [0, 1, 2].map(() => {
      const m = add(ballG, ballM, 0, -9, 0);
      m.visible = false;
      return m;
    });

  // ---- where everything goes
  const place = (u, x, y, z, ry = 0) => {
    u.position.set(x, y, z);
    u.rotation.set(0, ry, 0);
    all.add(u);
    for (const it of Object.values(items)) if (it.g == u) it.home();
  };
  // the end of the lower ledge, with both medals on hooks above
  place(trophy, 2.0, L1 + 0.016, 0.075);
  trophy.scale.setScalar(0.86);
  hooks.forEach((h, i) => place(h, [1.88, 2.11][i], L2 - 0.045, 0.06));
  place(cruce, 1.88, L2 - 0.04, 0.1);
  place(rio, 2.11, L2 - 0.04, 0.1);
  for (const m of [cruce, rio]) m.scale.setScalar(0.78);
  /** A phone sees less of the wall beside the shelves, but more of it above. */
  function hang(tall) {
    const [x, y, z, size = 1] = tall ? POSTER.tall : POSTER.wide;
    poster.scale.setScalar(size);
    place(poster, x, y, z);
  }
  hang(false);
  function wall(tall) {
    drop(true);
    hang(tall);
  }
  const layer = (g, n) => g.traverse((x) => x.layers.set(n));

  // ---- in the hand
  let held = null,
    vy = 0, // how fast it is being spun, in radians a second
    vp = 0,
    grip = false,
    turned = 0;
  function hold(id) {
    const u = items[id];
    if (!u) return;
    held = id;
    // caught on its way back it simply turns around; from its place it swings in from the side
    if (!u.out) {
      u.yaw = calm() ? 0 : -0.9;
      u.pitch = id == 'trophy' ? 0.46 : 0.05;
    }
    vy = vp = 0;
    k.wake(2500);
  }
  function drop(now) {
    if (held && items[held].swing && !now) items[held].swing.v = 1.1;
    held = null;
    grip = false;
    vy = vp = 0;
    if (now) for (const u of Object.values(items)) u.out = u.$out = u.aim = 0;
    k.wake(2500);
  }
  /** The visitor turns the piece: pixels moved since the last event, and when. */
  function turn(dx, dy, t) {
    const u = items[held];
    if (!u) return;
    const dt = Math.max(4, t - turned) / 1000;
    turned = t;
    u.yaw += dx * 0.009;
    u.pitch = clamp(u.pitch + dy * 0.007, -1.1, 1.1);
    // let go in mid-swing and it carries on at the speed of the hand
    const mix = clamp(dt * 25);
    vy += (clamp((dx * 0.009) / dt, -9, 9) - vy) * mix;
    vp += (clamp((dy * 0.007) / dt, -4, 4) - vp) * mix;
    k.wake(1500);
  }
  function take(on, t = 0) {
    grip = on;
    if (on) vy = vp = 0;
    // held still before letting go: it stays where it was put
    else if (t - turned > 90) vy = vp = 0;
    turned = t;
  }

  // ---- air: it moves with the pointer, and reaches things in turn
  let gust = 0,
    wind = { puff: 0 },
    px = 0,
    pyy = 1.6;
  /** The pointer passes a point on the wall, having moved `dx` metres at `speed`. */
  function brush(x, y, dx, speed) {
    px = x;
    pyy = y;
    if (calm()) return;
    gust = Math.min(1, gust + Math.min(0.12, speed * 0.055));
    for (const s of swings) {
      const d = Math.hypot(s.g.position.x - x, s.g.position.y - s.L * 0.6 - y);
      const f = Math.exp(-((d / 0.32) ** 2)) * clamp(dx * 9, -1.2, 1.2);
      s.v += f;
      s.tv += f * 2.2;
    }
    k.wake(1500);
  }
  /** One ball for every click, up to three in the room at once. */
  function goal() {
    const b = calm() ? null : balls.find((m) => !m.visible);
    if (!b) return false;
    b.userData = { x: null, y: 1.35, vx: -3.5, vy: 0.4, r: 0 };
    b.position.set(0, -9, 0);
    b.visible = true;
    k.wake(4000);
    return true;
  }

  const v = V3(0, 0, 0),
    m = V3(0, 0, 0),
    e = new THREE.Euler();
  let any = 0,
    shown = null;
  function draw(n, dt, c) {
    const cm = calm(),
      ks = (x) => (cm ? 1 : 1 - Math.exp(-dt * x));
    let moving = false;
    time.value = n / 1000;
    const puff = spring(wind, 'puff', gust, 6.5, dt);
    gust *= Math.exp(-dt * 0.9);
    air.value = cm ? 0 : 0.1 + 0.07 * Math.sin(n * 0.0007) + puff * 0.95;
    if (puff > 0.02) moving = true;

    // pendulums: gravity pulls them back, the ribbon's twist unwinds more slowly
    for (const s of swings) {
      if (cm) break;
      const w = 9.8 / s.L / 3.2;
      s.v += (-w * Math.sin(s.a) - s.v * 0.75) * dt;
      s.v +=
        Math.sin(n * 0.0011 + s.L * 40 + s.g.position.x * 3) *
        (0.02 + puff * 0.55) *
        dt;
      s.a += s.v * dt;
      if (Math.abs(s.a) > 0.9) s.v -= (s.a - Math.sign(s.a) * 0.9) * 90 * dt;
      s.tv += (-14 * s.tw - s.tv * 1.1) * dt;
      s.tw += s.tv * dt;
      if (Math.abs(s.tw) > 1.2)
        s.tv -= (s.tw - Math.sign(s.tw) * 1.2) * 90 * dt;
      if (Math.abs(s.v) > 0.05) moving = true;
    }

    any = 0;
    shown = null;
    const u0 = items[held];
    if (u0 && !grip) {
      u0.yaw += vy * dt;
      u0.pitch = clamp(u0.pitch + vp * dt, -1.1, 1.1);
      vy *= Math.exp(-dt * 2.4);
      vp *= Math.exp(-dt * 3);
      if (!cm) {
        // it settles facing the visitor, and never stands quite still
        const face = Math.round(u0.yaw / (Math.PI * 2)) * Math.PI * 2,
          want = held == 'trophy' ? 0.44 : 0.03;
        u0.yaw +=
          (face + 0.16 * Math.sin(n * 0.0008) + c.par.sx * 0.3 - u0.yaw) *
          ks(1.6 * (1 - smooth(0.2, 1.4, Math.abs(vy))));
        u0.pitch +=
          (want - u0.pitch) * ks(1.2 * (1 - smooth(0.1, 0.8, Math.abs(vp))));
      }
    }
    for (const u of Object.values(items)) {
      const on = held == u.id ? 1 : 0;
      if (cm) u.out = u.aim = on;
      else {
        // the wish is eased as well, so that it does not leave the shelf with a jerk
        u.aim += (on - u.aim) * ks(on ? 20 : 8);
        if (Math.abs(on - u.aim) < 1e-3) u.aim = on;
        spring(u, 'out', u.aim, on ? 7.4 : 8.6, dt, 3e-4);
      }
      spring(u, 'lift', c.hover == u.id && !on ? 1 : 0, cm ? 1e3 : 20, dt);
      const b = u.out,
        rest = 1 - b;
      // whole turns are forgotten while nobody can tell
      if (b == 1 && Math.abs(u.yaw) > Math.PI)
        u.yaw -= Math.round(u.yaw / (Math.PI * 2)) * Math.PI * 2;
      any = Math.max(any, b);
      u.g.position.copy(u.p);
      u.g.position.z += u.lift * 0.035;
      u.g.position.y += u.lift * (u.swing ? 0 : 0.008);
      e.set(u.pitch * b, u.yaw * b, 0);
      if (u.swing) {
        e.x += 0.02 * rest;
        e.y += u.swing.tw * rest;
        e.z = u.swing.a * rest;
      }
      u.g.quaternion.setFromEuler(e);
      if (b > 0) {
        const z = u.size / (2 * k.tan * c.fill);
        v.copy(c.cam.position).addScaledVector(c.fw, z);
        v.x += c.at[0] * z * k.tan * c.A;
        v.y += c.at[1] * z * k.tan;
        v.sub(
          m
            .copy(u.c)
            .multiplyScalar(u.g.scale.x)
            .applyQuaternion(u.g.quaternion),
        );
        u.g.position.lerp(v, b);
        u.g.position.z += Math.sin(Math.PI * b) * 0.12;
        moving = true;
      }
      // back in its place it stays in front until the room behind it is sharp again:
      // the two drawings may only change places when they look the same
      const ly = b > 0 || (u.ly && !c.clear) ? 1 : 0;
      if (ly != u.ly) {
        u.ly = ly;
        layer(u.g, ly);
      }
      if (ly) {
        shown = u.g;
        moving = true;
      }
      if (u.lift > 0.001) moving = true;
    }

    {
      dust.forEach((d, i) => {
        if (!cm) {
          const t = n * 0.00012 + d.f;
          d.v.x += (Math.sin(t * 3 + d.p.y * 2.1) * 0.02 - d.v.x) * ks(0.9);
          d.v.y +=
            (Math.cos(t * 2.3 + d.p.x * 1.7) * 0.014 - 0.004 - d.v.y) * ks(0.9);
          d.v.z += (Math.sin(t * 1.9 + d.p.x) * 0.012 - d.v.z) * ks(0.9);
          const dx = d.p.x - px,
            dy = d.p.y - pyy,
            r2 = dx * dx + dy * dy;
          if (r2 < 0.2 && gust > 0.02) {
            // it is pushed aside, and curls back in behind
            const f =
              (Math.exp(-r2 / 0.05) * gust * 2.6 * dt) / (Math.sqrt(r2) + 0.05);
            d.v.x += (dx - dy * 0.9) * f;
            d.v.y += (dy + dx * 0.9) * f;
          }
          d.p.addScaledVector(d.v, dt);
          if (d.p.y < 0.4) d.p.y = 3.1;
          if (d.p.y > 3.2) d.p.y = 0.5;
          if (d.p.x < -2.7) d.p.x = 3;
          if (d.p.x > 3.1) d.p.x = -2.6;
          // it is gone by the time it starts again on the other side
          d.k =
            smooth(0.4, 0.6, d.p.y) *
            (1 - smooth(2.9, 3.1, d.p.y)) *
            smooth(-2.7, -2.4, d.p.x) *
            (1 - smooth(2.8, 3, d.p.x));
        }
        mo.position.copy(d.p);
        mo.scale.setScalar(d.s * (d.k ?? 1));
        mo.updateMatrix();
        motes.setMatrixAt(i, mo.matrix);
      });
      motes.instanceMatrix.needsUpdate = true;
    }

    // it comes in just past the edge of the picture and leaves past the other one
    const half =
      (c.cam.position.z - BZ) * k.tan * c.A + BR * 1.6 + Math.abs(c.fw.x);
    for (const m of balls) {
      if (!m.visible) continue;
      moving = true;
      const b = m.userData;
      b.x ??= Math.min(6, c.cam.position.x + half);
      b.vy -= 6.4 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < BR) {
        b.y = BR;
        b.vy = -b.vy * 0.72;
        if (b.vy < 0.5) b.vy = 0;
        b.vx *= 0.96;
      }
      b.r -= (b.vx / BR) * dt;
      m.position.set(b.x, b.y, BZ);
      m.rotation.set(0.5, 0.4, b.r);
      // everything it passes feels it go by
      gust = Math.max(gust, 0.5);
      for (const s of swings)
        s.v -= 9 * dt * Math.exp(-(((s.g.position.x - b.x) / 0.12) ** 2));
      if (b.x < c.cam.position.x - half) m.visible = false;
    }
    return moving;
  }

  return {
    ready,
    hold,
    drop,
    turn,
    brush,
    goal,
    draw,
    wall,
    items,
    ball: balls[0],
    hemAt,
    hemPull,
    soak,
    get held() {
      return held;
    },
    /** Whether anything is drawn in front, on its own. */
    get shown() {
      return !!shown;
    },
    get near() {
      return shown || null;
    },
    /** 0 in its place, 1 in the hand. */
    get out() {
      return any;
    },
    grip: take,
    get targets() {
      const t = Object.values(items).map((u) => u.hit);
      if (shirtHit && !calm()) t.push(shirtHit);
      return t;
    },
    get air() {
      return air.value;
    },
  };
}
