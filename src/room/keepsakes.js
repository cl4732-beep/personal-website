// Things from Clemente's life, kept in the room: a shirt, a trophy, two medals and four
// years of training. Each hangs, stands, swings and can be picked up and turned over.
import * as THREE from 'three';
import * as art from './keepsake-art.js';
import { cv, rng } from './art.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z),
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  smooth = (a, b, v) => {
    v = clamp((v - a) / (b - a));
    return v * v * (3 - 2 * v);
  },
  travel = (t) => t * t * t * (t * (6 * t - 15) + 10);

export function createKeepsakes(k) {
  const { scene, std, add, box, cyl, tex, walnut, dark, TOP, L1, L2, base } = k;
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
    const u = { id, g, c, size, hit, out: 0, lift: 0, ly: 0 };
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
  function medal(id, { ribbon, w, len, r, face, back, pill }) {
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
      const q = add(p, m, 0, 0, 0, g);
      q.rotation.z = -s * 0.0;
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
    back?.(g, y);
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

  // ---- four years in the top 1%: three ways to keep them
  const strava = {};
  const frameOf = (w, h, m, d = 0.026, t = 0.022) => {
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      add(box(t, h + t * 2, d, 0.003), m, s * (w / 2 + t / 2), 0, d / 2, g);
      add(box(w, t, d, 0.003), m, 0, s * (h / 2 + t / 2), d / 2, g);
    }
    return g;
  };
  {
    const w = 0.56,
      h = 0.66,
      g = frameOf(w, h, walnut);
    add(
      plane(w, h),
      std({ color: '#1b3d3c', roughness: 1 }),
      0,
      0,
      0.006,
      g,
      2,
    );
    [2023, 2024, 2025, 2026].forEach((y, i) => {
      const [c, rel] = art.goldDisc(y),
        m = std({
          map: tex(c),
          normalMap: tex(art.normals(rel, 1.4), 0),
          metalness: 0.45,
          roughness: 0.3,
        });
      add(
        new THREE.CircleGeometry(0.122, 80),
        m,
        (i % 2 ? 1 : -1) * 0.133,
        (i < 2 ? 0.176 : -0.092) + 0.012,
        0.011,
        g,
      );
    });
    add(
      plane(0.36, 0.0527),
      std({ map: tex(art.goldPlate()), metalness: 0.4, roughness: 0.4 }),
      0,
      -0.273,
      0.009,
      g,
      2,
    );
    keep('gold', g, V3(0, 0, 0.01), 0.76, w, h);
    strava.gold = g;
  }
  {
    const w = 0.5,
      h = 0.7,
      g = frameOf(
        w,
        h,
        std({ color: '#d9b98c', roughness: 0.6 }),
        0.022,
        0.014,
      );
    add(
      plane(w, h),
      std({ map: tex(art.hoursPoster()), roughness: 0.7 }),
      0,
      0,
      0.008,
      g,
      2,
    );
    keep('poster', g, V3(0, 0, 0.01), 0.78, w, h);
    strava.poster = g;
  }
  {
    // one in a hundred: a hundred pegs a year, and one of them is brass
    const g = new THREE.Group(),
      s = 0.132,
      at = [23, 57, 38, 76];
    const pegG = new THREE.CylinderGeometry(0.0034, 0.0034, 0.007, 14);
    pegG.rotateX(Math.PI / 2);
    const pegs = new THREE.InstancedMesh(
        pegG,
        std({ color: '#2a1a10', roughness: 0.7 }),
        396,
      ),
      o = new THREE.Object3D();
    let n = 0;
    [2023, 2024, 2025, 2026].forEach((y, i) => {
      const cx = (i % 2 ? 1 : -1) * (s / 2 + 0.002),
        cy = s / 2 + (i < 2 ? s + 0.003 : 0);
      add(box(s, s, 0.06, 0.004), walnut, cx, cy, 0, g);
      for (let j = 0; j < 100; j++) {
        const px = cx + ((j % 10) - 4.5) * 0.0112,
          py = cy + 0.01 + (4.5 - ((j / 10) | 0)) * 0.0104;
        if (j == at[i]) {
          const b = add(
            new THREE.SphereGeometry(0.0062, 20, 14),
            brass,
            px,
            py,
            0.034,
            g,
          );
          b.scale.z = 0.8;
        } else {
          o.position.set(px, py, 0.0315);
          o.updateMatrix();
          pegs.setMatrixAt(n++, o.matrix);
        }
      }
      const [c, q] = cv(256, 48);
      q.fillStyle = '#f0c670';
      q.font = '600 38px Figtree';
      q.textAlign = 'center';
      q.fillText(String(y), 128, 37);
      add(plane(0.06, 0.01125), print(c), cx, cy - 0.0555, 0.0304, g, 2);
    });
    pegs.castShadow = false;
    pegs.receiveShadow = true;
    g.add(pegs);
    keep('pegs', g, V3(0, s, 0), 0.34, 0.28, 0.28);
    strava.pegs = g;
  }

  // ---- a shelf, hooks and a hanger, for the versions that need them
  const shelf = new THREE.Group();
  add(box(0.56, 0.026, 0.15, 0.004), walnut, 0, 0, 0.075, shelf);
  for (const x of [-0.2, 0.2])
    add(box(0.018, 0.07, 0.1, 0.004), dark, x, -0.046, 0.05, shelf);
  const hooks = [0, 1].map(() => {
    const h = new THREE.Group(),
      p = add(cyl(0.0055, 0.0055, 0.05, 14), brass, 0, 0, 0.025, h);
    p.rotation.x = Math.PI / 2;
    add(new THREE.SphereGeometry(0.0095, 18, 12), brass, 0, 0, 0.052, h);
    return h;
  });
  const hanger = new THREE.Group();
  {
    const c = new THREE.QuadraticBezierCurve3(
      V3(-0.205, -0.05, 0),
      V3(0, 0.055, 0),
      V3(0.205, -0.05, 0),
    );
    add(new THREE.TubeGeometry(c, 30, 0.0095, 10), walnut, 0, 0, 0, hanger);
    const hk = new THREE.CatmullRomCurve3([
      V3(0, 0.0, 0),
      V3(0, 0.05, 0),
      V3(0.016, 0.068, 0),
      V3(0.006, 0.088, 0),
      V3(-0.014, 0.078, 0),
    ]);
    add(new THREE.TubeGeometry(hk, 26, 0.0026, 8), steel, 0, 0, 0, hanger);
    const nail = add(
      cyl(0.005, 0.005, 0.06, 12),
      brass,
      0,
      0.076,
      -0.02,
      hanger,
    );
    nail.rotation.x = Math.PI / 2;
  }

  // ---- the shirt: cloth that was dropped, came to rest, and still feels the air
  const shirtG = new THREE.Group(),
    shirts = {};
  const windy = (m) => {
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = time;
      s.uniforms.uAir = air;
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute float free;uniform float uTime,uAir;',
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float wv=sin(uTime*3.1-position.y*7.+position.x*5.)+.5*sin(uTime*5.3+position.x*13.);
          transformed.z+=free*free*uAir*(.05+.026*wv);
          transformed.x+=free*free*uAir*.03*sin(uTime*2.3+position.y*4.);
          objectNormal=normalize(objectNormal+vec3(0.,free*uAir*.25*cos(uTime*3.1-position.y*7.+position.x*5.),0.));`,
        );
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
  async function shirt(how) {
    if (shirts[how]) return shirts[how];
    const j = await fetch(`${base}shirt-${how}.json`).then((r) => r.json()),
      n = j.p.length / 3,
      P = new Float32Array(j.p.map((v) => v / 1e4)),
      U = new Float32Array(n * 2),
      F = new Float32Array(n),
      hang = how == 'peg' ? 1.17 : TOP - 0.01;
    for (let i = 0; i < n; i++) {
      U[i * 2] = (j.uv[i * 2] / 1e4 + 0.42) / 0.84;
      U[i * 2 + 1] = 1 - (0.06 - j.uv[i * 2 + 1] / 1e4) / 0.8;
      F[i] = smooth(0.02, 0.6, hang - P[i * 3 + 1]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    g.setAttribute('free', new THREE.BufferAttribute(F, 1));
    g.setIndex(j.t);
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
    const o = new THREE.Group();
    add(g, shirtM, 0, 0, 0, o);
    add(b, innerM, 0, 0, 0, o);
    b.computeBoundingBox();
    const bb = b.boundingBox,
      hit = new THREE.Mesh(
        plane(bb.max.x - bb.min.x, bb.max.y - bb.min.y),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
    bb.getCenter(hit.position);
    hit.position.z = bb.max.z + 0.01;
    hit.userData = { kind: 'keep', id: 'shirt' };
    o.add(hit);
    o.userData.hit = hit;
    shirtG.add(o);
    return (shirts[how] = o);
  }
  all.add(shirtG);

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
    ball = add(
      new THREE.SphereGeometry(BR, 48, 32),
      std({ map: tex(art.football()), roughness: 0.42 }),
      0,
      -9,
      0,
      scene,
    );
  ball.visible = false;
  let kick = null;

  // ---- where everything goes
  const o = {
    shirt: null,
    prizes: null,
    strava: null,
    pick: 1,
    air: 1,
    dust: 0,
    ball: 0,
  };
  let right = false,
    tall = false;
  const place = (g, x, y, z, ry = 0, rx = 0) => {
    g.position.set(x, y, z);
    g.rotation.set(rx, ry, 0);
    all.add(g);
  };
  async function set(next) {
    Object.assign(o, next);
    drop(true);
    for (const g of [
      trophy,
      cruce,
      rio,
      shelf,
      hanger,
      ...hooks,
      ...Object.values(strava),
    ])
      g.removeFromParent();
    for (const s of swings) s.a = s.v = s.tw = s.tv = 0;
    const p = o.prizes;
    if (p == 'top') {
      place(trophy, -0.735, TOP, 0.19, 0.12);
      // the medals are slung over the end of the curtain rod
      const e = k.WIN.x + k.WIN.w / 2;
      place(cruce, e + 0.3, k.WIN.y + 1.0, 0.135);
      place(rio, e + 0.2, k.WIN.y + 1.0, 0.15);
    } else if (p == 'ledge') {
      place(trophy, 2.0, L1 + 0.016, 0.075);
      hooks.forEach((h, i) => place(h, [1.88, 2.11][i], L2 - 0.045, 0.06));
      place(cruce, 1.88, L2 - 0.04, 0.1);
      place(rio, 2.11, L2 - 0.04, 0.1);
      trophy.scale.setScalar(0.86);
    } else if (p == 'shelf') {
      place(shelf, 2.86, 1.8, 0);
      place(trophy, 2.86, 1.813, 0.08);
      hooks.forEach((h, i) => place(h, [2.77, 2.95][i], 1.75, 0));
      place(cruce, 2.77, 1.755, 0.05);
      place(rio, 2.95, 1.755, 0.05);
    }
    if (p != 'ledge') trophy.scale.setScalar(1);
    for (const m of [cruce, rio]) m.scale.setScalar(p == 'ledge' ? 0.78 : 1);
    // a phone sees less of the wall, but more of it above
    for (const s of ['gold', 'poster'])
      if (o.strava == s)
        place(strava[s], tall ? 1.72 : 2.84, tall ? 3.66 : 2.61, 0.004);
    if (o.strava == 'pegs') place(strava.pegs, -1.72, TOP, 0.17, 0.1);
    for (const u of Object.values(items)) {
      u.home();
      u.out = 0;
    }
    for (const s in shirts) shirts[s].visible = false;
    if (o.shirt) {
      const how = o.shirt,
        s = await shirt(how);
      if (o.shirt == how) s.visible = true;
      if (how == 'peg') place(hanger, 2.75, 1.215, 0.045);
    }
    k.globe?.(p != 'ledge');
    right =
      p == 'shelf' ||
      o.shirt == 'peg' ||
      o.strava == 'gold' ||
      o.strava == 'poster';
    motes.visible = !!o.dust;
    layer(all, 0);
    k.changed();
  }
  const layer = (g, n) => g.traverse((x) => x.layers.set(n));

  // ---- in the hand
  let held = null,
    yaw = 0,
    pitch = 0,
    vy = 0,
    vp = 0,
    grip = false;
  function hold(id) {
    if (!items[id]?.g.parent) return;
    held = id;
    yaw = calm() ? 0 : -0.9;
    pitch = id == 'trophy' ? 0.46 : 0.05;
    vy = vp = 0;
    k.wake(2500);
  }
  function drop(now) {
    if (held && items[held].swing && !now) items[held].swing.v = 1.1;
    held = null;
    if (now) for (const u of Object.values(items)) u.out = 0;
    k.wake(2000);
  }
  /** The visitor turns the piece: pixels moved since the last event. */
  function turn(dx, dy) {
    vy = dx * 0.55;
    vp = dy * 0.4;
    yaw += dx * 0.009;
    pitch = clamp(pitch + dy * 0.007, -1.1, 1.1);
    k.wake(1500);
  }

  // ---- air: it moves with the pointer, and reaches things in turn
  let gust = 0,
    puff = 0,
    px = 0,
    pyy = 1.6,
    lastX = 0;
  function brush(x, y, speed) {
    px = x;
    pyy = y;
    if (!o.air || calm()) return;
    gust = Math.min(1, gust + Math.min(0.12, speed * 0.055));
    for (const s of swings) {
      const d = Math.hypot(s.g.position.x - x, s.g.position.y - s.L * 0.6 - y);
      const f =
        Math.exp(-((d / 0.32) ** 2)) * clamp((x - lastX) * 9, -1.2, 1.2);
      s.v += f;
      s.tv += f * 2.2;
    }
    lastX = x;
    k.wake(1500);
  }
  function goal() {
    if (kick || calm()) return;
    kick = { x: 3.9, y: 1.35, vx: -3.5, vy: 0.4, r: 0 };
    ball.visible = true;
    k.wake(4000);
  }

  const v = V3(0, 0, 0),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    q0 = new THREE.Quaternion();
  let any = 0;
  function draw(n, dt, c) {
    const cm = calm(),
      ks = (x) => (cm ? 1 : 1 - Math.exp(-dt * x));
    let moving = false;
    time.value = n / 1000;
    puff += (gust - puff) * ks(3.2);
    gust *= Math.exp(-dt * 0.9);
    air.value =
      cm || !o.air ? 0 : 0.1 + 0.07 * Math.sin(n * 0.0007) + puff * 0.95;
    if (puff > 0.02) moving = true;

    // pendulums: gravity pulls them back, the ribbon's twist unwinds more slowly
    for (const s of swings) {
      if (!s.g.parent || cm) continue;
      const w = 9.8 / s.L / 3.2;
      s.v += (-w * Math.sin(s.a) - s.v * 0.75) * dt;
      s.v += o.air
        ? Math.sin(n * 0.0011 + s.L * 40 + s.g.position.x * 3) *
          (0.02 + puff * 0.55) *
          dt
        : 0;
      s.a = clamp(s.a + s.v * dt, -0.9, 0.9);
      s.tv += (-14 * s.tw - s.tv * 1.1) * dt;
      s.tw = clamp(s.tw + s.tv * dt, -1.2, 1.2);
      if (Math.abs(s.v) > 0.01) moving = true;
    }

    any = 0;
    if (!grip) {
      yaw += vy * dt;
      pitch += vp * dt;
      vy *= Math.exp(-dt * 2.4);
      vp *= Math.exp(-dt * 3);
      if (held && !cm) {
        // it settles facing the visitor, and never stands quite still
        const face = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2;
        if (Math.abs(vy) < 0.6)
          yaw +=
            (face + 0.16 * Math.sin(n * 0.0008) + c.par.sx * 0.3 - yaw) *
            ks(1.6);
        const want = held == 'trophy' ? 0.44 : 0.03;
        if (Math.abs(vp) < 0.4) pitch += (want - pitch) * ks(1.2);
      }
    }
    for (const u of Object.values(items)) {
      if (!u.g.parent) continue;
      const on = held == u.id ? 1 : 0;
      u.out = cm ? on : clamp(u.out + (on ? dt / 0.85 : -dt / 0.6));
      u.lift += ((c.hover == u.id && !on ? 1 : 0) - u.lift) * ks(11);
      any = Math.max(any, u.out);
      const b = travel(u.out);
      u.g.position.copy(u.p);
      u.g.position.z += u.lift * 0.035;
      u.g.position.y += u.lift * (u.swing ? 0 : 0.008);
      u.g.quaternion.copy(u.q);
      if (u.swing && b < 1)
        u.g.quaternion.multiply(
          q0.setFromEuler(e.set(0.02, u.swing.tw, u.swing.a)),
        );
      if (b > 0) {
        const z = u.size / (2 * k.tan * c.fill),
          px2 = c.at[0],
          py2 = c.at[1];
        v.copy(c.cam.position).addScaledVector(c.fw, z);
        v.x += px2 * z * k.tan * c.A;
        v.y += py2 * z * k.tan;
        q.setFromEuler(e.set(pitch, yaw, 0, 'XYZ'));
        const m = u.c.clone().multiplyScalar(u.g.scale.x).applyQuaternion(q);
        v.sub(m);
        u.g.position.lerp(v, b);
        u.g.position.z += Math.sin(Math.PI * b) * 0.12;
        u.g.quaternion.slerp(q, b);
        moving = true;
      }
      const ly = u.out > 0 ? 1 : 0;
      if (ly != u.ly) {
        u.ly = ly;
        layer(u.g, ly);
      }
      if (u.lift > 0.01) moving = true;
    }

    if (o.dust) {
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
        }
        mo.position.copy(d.p);
        mo.scale.setScalar(d.s);
        mo.updateMatrix();
        motes.setMatrixAt(i, mo.matrix);
      });
      motes.instanceMatrix.needsUpdate = true;
    }

    if (kick) {
      moving = true;
      const b = kick;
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
      ball.position.set(b.x, b.y, 0.78);
      ball.rotation.set(0.5, 0.4, b.r);
      // everything it passes feels it go by
      gust = Math.max(gust, 0.5);
      for (const s of swings)
        if (Math.abs(s.g.position.x - b.x) < 0.12) s.v -= 7 * dt;
      if (b.x < -4.2) {
        kick = null;
        ball.visible = false;
      }
    }
    return moving;
  }

  return {
    set,
    hold,
    drop,
    turn,
    brush,
    goal,
    draw,
    options: o,
    get held() {
      return held;
    },
    wall(t) {
      if (t == tall) return;
      tall = t;
      set({});
    },
    /** 0 in its place, 1 in the hand. */
    get out() {
      return any;
    },
    get right() {
      return right;
    },
    grip: (on) => (grip = on),
    get targets() {
      const t = Object.values(items)
        .filter((u) => u.g.parent)
        .map((u) => u.hit);
      for (const s in shirts)
        if (shirts[s].visible) t.push(shirts[s].userData.hit);
      return t;
    },
    get air() {
      return air.value;
    },
    time,
    airU: air,
  };
}
