// The berry, once it has fallen out of the painting: a real one, that marks what it hits and rides the turntable.
import * as T from 'three';
import { Q, TUC, DOTS, COVER, crook, turn } from './tuc.js';
const h = (n) => {
  const q = Math.sin(n * 91.7 + 1.3) * 43758.5453;
  return q - Math.floor(q);
};
function splat(seed) {
  // one wet drop and the little ones it throws
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.translate(64, 64);
  x.fillStyle = '#fff';
  const blob = (px, py, r, n) => {
    x.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2,
        w =
          r *
          (1 +
            0.1 * Math.sin(a * 3 + seed + n) +
            0.07 * Math.sin(a * 5 - seed * 2 + n));
      x.lineTo(px + Math.cos(a) * w, py + Math.sin(a) * w);
    }
    x.fill();
  };
  blob(0, 0, 21, 0);
  for (let i = 0; i < 11; i++) {
    const a = h(seed * 9 + i) * 6.3,
      d = 27 + 30 * h(seed * 5 + i * 3),
      r = 1.6 + 3.6 * h(seed + i * 7) ** 2;
    blob(Math.cos(a) * d, Math.sin(a) * d, r, i);
  }
  const t = new T.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}
export function createFruit({
  room,
  scene,
  door = scene,
  tuc,
  straight = () => 1e9,
}) {
  const skin = new T.MeshPhysicalMaterial({
      color: '#55208a',
      roughness: 0.26,
      clearcoat: 0.8,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.1,
    }),
    berry = new T.Mesh(new T.SphereGeometry(0.0117, 22, 16), skin);
  berry.castShadow = true;
  berry.visible = false;
  const bit = new T.Mesh(
    new T.CylinderGeometry(0.0026, 0.0042, 0.0034, 8),
    skin,
  );
  bit.position.y = 0.0113;
  berry.add(bit);
  door.add(berry);
  const deck = scene.children.find(
      (g) =>
        g.type == 'Group' &&
        Math.abs(g.position.x - 0.5) < 1e-3 &&
        Math.abs(g.position.z - 0.2) < 1e-3 &&
        g.children.some(
          (c) => c.type == 'Group' && Math.abs(c.position.y - 0.09) < 1e-3,
        ),
    ),
    platter = deck?.children.find(
      (c) => c.type == 'Group' && Math.abs(c.position.y - 0.09) < 1e-3,
    );
  const dots = DOTS.map((d, i) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshStandardMaterial({
        color: '#6a2c9c',
        alphaMap: splat(i * 1.7 + 0.6),
        transparent: true,
        depthWrite: false,
        roughness: 0.22,
        envMapIntensity: 0.6,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = i * 2.1;
    m.renderOrder = 3;
    m.receiveShadow = true;
    m.visible = false;
    m.userData.s = 0.105 * (0.62 + 0.38 * d.k);
    if (d.disc && platter) {
      platter.updateWorldMatrix(true, false);
      const p = platter.worldToLocal(new T.Vector3(d.x, d.y + 0.0012, d.z));
      m.position.copy(p);
      m.userData.s /= 1.18;
      platter.add(m);
    } else {
      m.position.set(d.x, d.y + 0.0012, d.z);
      door.add(m);
    }
    return m;
  });
  const cover = room.sleeves[COVER.i],
    base = { p: cover.userData.p.clone(), q: cover.userData.q.clone() },
    ez = new T.Quaternion(),
    Z = new T.Vector3(0, 0, 1),
    half = 0.228;
  let was = 0,
    wasTurn = 0,
    on = false;
  const v = new T.Vector3();
  return {
    berry,
    dots,
    platter,
    skip: [berry, ...dots],
    set(t) {
      const u = t - TUC,
        fix = t - straight(),
        a =
          (crook(u) *
            (fix > 0 ? Math.exp(-fix * 5) * Math.cos(fix * 24) : 1) *
            Math.PI) /
          180;
      if (Math.abs(a - was) > 1e-6) {
        // it turns on its lower corner, and comes to rest against its neighbour
        const c = Math.cos(a),
          s = Math.sin(a),
          U = cover.userData;
        v.set(
          -half + half * c - half * s,
          -half + half * s + half * c,
          0.004 * Math.abs(a) * 10,
        ).applyQuaternion(base.q);
        if (a < 0)
          ((v.x = half - half * c - half * s),
            (v.y = -half - half * s + half * c));
        U.p.copy(base.p).add(v);
        U.q.copy(base.q).multiply(ez.setFromAxisAngle(Z, a));
        if (!U.out && room.S.playing !== COVER.i) {
          U.tp.copy(U.p);
          U.tq.copy(U.q);
          cover.position.copy(U.p);
          cover.quaternion.copy(U.q);
          U.mp?.copy(U.p);
          U.mq?.copy(U.q);
          U.v?.set(0, 0, 0);
        }
        was = a;
      }
      if (platter && !room.spinning) {
        const k = turn(u);
        platter.rotation.y += k - wasTurn;
        wasTurn = k;
        platter.updateWorldMatrix(true, true);
      }
      const p = tuc.fruit(u),
        now = !!p;
      berry.visible = now;
      if (p) {
        berry.position.set(...p);
        berry.rotation.set(
          u < Q.disc ? u * 9 : 1.2,
          u < Q.disc ? u * 5 : -turn(u),
          u < Q.disc ? -u * 13 : 1.0,
        );
      }
      dots.forEach((m, i) => {
        const e = u - DOTS[i].t;
        m.visible = e >= 0;
        if (e >= 0)
          m.scale.setScalar(
            m.userData.s * (0.45 + 0.55 * Math.min(1, e * 7 + 0.3)),
          );
      });
      const busy = now && u < Q.disc + 7;
      const r =
        busy ||
        on ||
        (Math.abs(a) > 0 && u < Q.yank + 0.6) ||
        (fix > 0 && fix < 1.5);
      on = busy;
      return r;
    },
  };
}
