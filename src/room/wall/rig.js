// The cub's body: where the feet are decides where the legs go. Angles are in degrees, facing +x.
import * as T from 'three';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  D = Math.PI / 180,
  X = V(1),
  Y = V(0, 1),
  Z = V(0, 0, 1);
const q1 = new T.Quaternion(),
  q2 = new T.Quaternion(),
  q3 = new T.Quaternion(),
  m1 = new T.Matrix4(),
  one = V(1, 1, 1);
const turn = (yaw, pitch, roll) =>
  new T.Quaternion()
    .setFromAxisAngle(Y, yaw * D)
    .multiply(q2.setFromAxisAngle(Z, pitch * D))
    .multiply(q3.setFromAxisAngle(X, roll * D));
export const REST = {
  rx: 0,
  ry: 0,
  rz: 0,
  pel: 0,
  spi: 0,
  che: 0,
  nec: 0,
  bend: 0,
  lean: 0,
  rollP: 0,
  rollC: 0,
  rollN: 0,
  breath: 0,
  hy: 0,
  hp: 0,
  hr: 0,
  jaw: 0,
  eL: 0,
  eR: 0,
  foldL: 0,
  foldR: 0,
  flL: 0,
  flR: 0,
  ta: 0,
  tc: 0,
  tw: 0,
  open: 1,
  openR: null,
  gx: 0,
  gy: 0,
  wide: 0.7,
  cross: 0,
  // feet: forward, height, outward, toe pitch
  FL: [0.074, 0.052, 0.052, 0],
  FR: [0.074, 0.052, 0.052, 0],
  HL: [-0.158, 0.04, 0.054, 0],
  HR: [-0.158, 0.04, 0.054, 0],
  hkL: 0,
  hkR: 0,
  plant: 1,
};
export const SIT = {
  ...REST,
  rx: 0.035,
  ry: -0.15,
  pel: 45,
  spi: 42,
  che: 32,
  nec: 24,
  hp: 2,
  FL: [0.108, 0.052, 0.042, 0],
  FR: [0.098, 0.052, 0.042, 0],
  HL: [0.002, 0.038, 0.088, 0, 14],
  HR: [-0.002, 0.038, 0.088, 0, 14],
  hkL: 64,
  hkR: 64,
  ta: 36,
  tc: -16,
  tw: 24,
};
// the grown wolves: the same skeleton, longer in the leg
export const STAND = {
  ...REST,
  FL: [0.132, 0.082, 0.066, 0],
  FR: [0.132, 0.082, 0.066, 0],
  HL: [-0.33, 0.056, 0.066, 0],
  HR: [-0.33, 0.056, 0.066, 0],
};
export const LIE = {
  ...STAND,
  plant: 0,
  ry: -0.355,
  pel: 4,
  spi: 3,
  che: 6,
  nec: 14,
  FL: [0.35, 0.04, 0.075, 0, -4],
  FR: [0.33, 0.04, 0.075, 0, 6],
  HL: [-0.13, 0.045, 0.135, 0, 12],
  HR: [-0.11, 0.045, 0.135, 0, 12],
  hkL: 84,
  hkR: 84,
  ta: 62,
  tc: 2,
  tw: 30,
};
export function createRig(A) {
  const { ix, J, bones } = A,
    B = (n) => bones[ix[n]],
    par = A.parent;
  const set = (n, q, pos) => {
    const b = B(n),
      i = ix[n],
      p = par[i];
    b.R = q;
    b.pos = pos || J[i].clone().applyMatrix4(bones[p].m);
    b.m
      .compose(b.pos, q, one)
      .multiply(m1.makeTranslation(-J[i].x, -J[i].y, -J[i].z));
    return b;
  };
  const basis = (u, pole) => {
    const x = u.clone().normalize(),
      z = x.clone().cross(pole).normalize(),
      y = z.clone().cross(x);
    return new T.Matrix4().makeBasis(x, y, z);
  };
  const map = (u0, p0, u1, p1) =>
    new T.Quaternion().setFromRotationMatrix(
      basis(u1, p1).multiply(basis(u0, p0).transpose()),
    );
  /** two bones from S to H, bending towards the pole */
  function limb(a, b, S, H, end0, pole, pole0) {
    const ja = J[ix[a]],
      jb = J[ix[b]],
      u = jb.clone().sub(ja),
      w = end0.clone().sub(jb),
      la = u.length(),
      lb = w.length(),
      d = H.clone().sub(S);
    let L = d.length();
    const max = (la + lb) * 0.9995;
    if (L > max) {
      d.multiplyScalar(max / L);
      L = max;
    }
    L = Math.max(L, Math.abs(la - lb) + 0.004);
    const dir = d.clone().normalize(),
      side = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(),
      c = (la * la + L * L - lb * lb) / (2 * la * L),
      s = Math.sqrt(Math.max(0, 1 - c * c)),
      E = S.clone()
        .addScaledVector(dir, la * c)
        .addScaledVector(side, la * s),
      T1 = S.clone().addScaledVector(dir, L);
    set(a, map(u, pole0, E.clone().sub(S), side), S);
    set(b, map(w, pole0, T1.clone().sub(E), side), E);
    return T1;
  }
  const ear = ['L', 'R'].map((s, i) => {
    const z = i ? 1 : -1,
      u = V(-0.006, 0.066, 0.024 * z).normalize(),
      n = V(0.8, 0.06, 0.6 * z);
    n.addScaledVector(u, -u.dot(n)).normalize();
    return { s, z, u, n, v: u.clone().cross(n) };
  });
  const REACH =
    (J[ix.foreL].distanceTo(J[ix.armL]) + J[ix.handL].distanceTo(J[ix.foreL])) *
    0.996;
  return function pose(P) {
    P = { ...REST, ...P };
    const k = P.bend;
    const trunk = () => {
      set(
        'pelvis',
        turn(-k * 0.25, P.pel, P.rollP),
        J[0].clone().add(V(P.rx, P.ry, P.rz)),
      );
      set(
        'spine',
        turn(k * 0.1, P.spi + P.breath * 0.6, (P.rollP + P.rollC) / 2),
      );
      set('chest', turn(k * 0.4, P.che + P.breath, P.rollC));
    };
    trunk();
    // paws that stand stay where they stand: if the body leans too far for a leg, the body gives way
    if (P.plant > 0)
      for (let i = 0; i < 4; i++) {
        let bx = 0,
          by = 0,
          bz = 0;
        for (const e of ear) {
          const f = P['F' + e.s],
            S = J[ix['arm' + e.s]].clone().applyMatrix4(B('chest').m),
            d = V(f[0], f[1], f[2] * e.z).sub(S),
            over = d.length() - REACH;
          if (over > 0) {
            d.setLength(over * 0.62 * P.plant);
            bx += d.x;
            by += d.y;
            bz += d.z;
          }
        }
        if (!bx && !by) break;
        P.rx += bx;
        P.ry += by;
        P.rz += bz;
        trunk();
      }
    const hq = turn(P.hy, P.hp, P.hr),
      ny = k * 0.4 + (P.hy - k * 0.4) * 0.45,
      np = P.nec + (P.hp - P.nec) * 0.12;
    set('neck', turn(ny, np, P.rollN + P.hr * 0.3));
    set('head', hq);
    set('jaw', hq.clone().multiply(q1.setFromAxisAngle(Z, -P.jaw * D)));
    A.gape.value = Math.max(0, Math.min(1, (P.jaw - 6) / 20));
    for (const e of ear) {
      const back = P['e' + e.s],
        fold = P['fold' + e.s],
        fl = P['fl' + e.s];
      const q = hq
        .clone()
        .multiply(q1.setFromAxisAngle(e.v, back * D * 1))
        .multiply(q2.setFromAxisAngle(X, fl * e.z * D));
      set('ear' + e.s, q);
      set('tip' + e.s, q.clone().multiply(q1.setFromAxisAngle(e.v, -fold * D)));
    }
    const t0 = P.ta - 0;
    for (const [n, i] of [
      ['tail1', 0],
      ['tail2', 1],
      ['tail3', 2],
    ])
      set(
        n,
        turn(
          180 * 0 + P.tw * (0.5 + i * 0.4) * -1,
          -(t0 + P.tc * i),
          P.rollP * 1.2,
        ),
      );
    const pc = V(-1, 0.05, 0).applyQuaternion(B('chest').R).setZ(0),
      back0 = V(-1, 0.05, 0),
      fwd0 = V(1, 0.1, 0);
    for (const e of ear) {
      const z = e.z,
        f = P['F' + e.s],
        h = P['H' + e.s],
        hk = P['hk' + e.s];
      const cm = B('chest').m,
        S = J[ix['arm' + e.s]].clone().applyMatrix4(cm),
        H = V(f[0], f[1], f[2] * z),
        T1 = limb(
          'arm' + e.s,
          'fore' + e.s,
          S,
          H,
          J[ix['hand' + e.s]],
          V(-1, -0.15, 0.12 * z).applyQuaternion(turn(0, P.che * 0.5, 0)),
          back0,
        );
      set('hand' + e.s, turn(-(f[4] || 0) * z, f[3], 0), T1);
      const hj = J[ix['hock' + e.s]],
        fj = J[ix['foot' + e.s]],
        r = fj
          .clone()
          .sub(hj)
          .applyAxisAngle(Z, hk * D),
        Hk = V(h[0], h[1], h[2] * z).sub(r),
        S2 = J[ix['thigh' + e.s]].clone().applyMatrix4(B('pelvis').m);
      const T2 = limb(
        'thigh' + e.s,
        'shin' + e.s,
        S2,
        Hk,
        hj,
        V(1, 0.25, 0.25 * z),
        fwd0,
      );
      set('hock' + e.s, turn(0, hk, 0), T2);
      set('foot' + e.s, turn(-(h[4] || 0) * z, h[3], 0));
    }
    A.upload();
    A.eyes.forEach((e, i) => {
      e.u.open.value = i ? (P.openR ?? P.open) : P.open;
      e.u.gaze.value.set(P.gx, P.gy);
      e.u.wide.value = P.wide;
      e.u.cross_.value = P.cross;
    });
  };
}
/** a value between keys [[time, value, how]]: 'snap' covers most of the way in one drawing and then settles */
const mix = (a, b, k) =>
  Array.isArray(a)
    ? a.map((v, i) => v + ((b[i] ?? 0) - v) * k)
    : a + (b - a) * k;
const EASE = {
  in: (t) => t * t * t,
  out: (t) => 1 - (1 - t) ** 3,
  soft: (t) => t * t * (3 - 2 * t),
  snap: (t) => 1 - Math.exp(-6.5 * t) * (1 - t),
  hold: (t) => (t < 1 ? 0 : 1),
  line: (t) => t,
};
export function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++)
    if (t < keys[i][0]) {
      const [a, v] = keys[i - 1],
        [b, w, how = 'soft'] = keys[i];
      return mix(v, w, EASE[how]((t - a) / (b - a)));
    }
  return keys.at(-1)[1];
}
export const blend = (A, B, k) => {
  const o = {};
  for (const n in REST)
    o[n] =
      A[n] == null || B[n] == null
        ? k < 0.5
          ? A[n]
          : B[n]
        : mix(A[n], B[n], k);
  return o;
};
