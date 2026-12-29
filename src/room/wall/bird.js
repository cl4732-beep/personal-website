// The macaw's body. Each bone has a place when the wing is open and a place when it is folded; everything between is the wing closing.
import * as T from 'three';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  D = Math.PI / 180,
  X = V(1),
  Y = V(0, 1),
  Z = V(0, 0, 1),
  one = V(1, 1, 1),
  m1 = new T.Matrix4(),
  I = new T.Quaternion();
const ang = (a, d) => new T.Quaternion().setFromAxisAngle(a, d * D),
  turn = (yaw, pitch, roll) =>
    ang(Y, yaw).multiply(ang(Z, pitch)).multiply(ang(X, roll));
const basis = (u, n) => {
  const x = u.clone().normalize(),
    z = x.clone().cross(n).normalize(),
    y = z.clone().cross(x);
  return new T.Matrix4().makeBasis(x, y, z);
};
const map = (u0, n0, u1, n1) =>
  new T.Quaternion().setFromRotationMatrix(
    basis(u1, n1).multiply(basis(u0, n0).transpose()),
  );
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  mix = (a, b, k) => a + (b - a) * k;
export const PERCH = {
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  pitch: 62,
  roll: 0, // the body
  chest: -8,
  neck: -16,
  long: 0, // bend forward, and how far the neck is stretched
  hy: 0,
  hp: 0,
  hr: 0,
  jaw: 0, // the head keeps its own angles: it does not care what the body does
  oL: 0,
  oR: 0,
  lL: 0,
  lR: 0, // wings: open 0..1, lifted away from the body while closed
  flap: 0,
  arm: 0,
  hand: 0,
  twist: 0,
  sweep: 0,
  spread: 1, // open wings: up and down, the elbow, the hand that follows late, the blade's angle
  tail: -14,
  tailY: 0,
  fan: 0,
  puff: 0,
  open: 1,
  pin: 0,
  wide: 0,
  feet: 1,
  fL: 0,
  fR: 0,
  tuck: 0, // feet: 1 holds the limb; fL, fR lift one of them
};
export function createBird(A, meta) {
  const { ix, J, bones } = A,
    B = (n) => bones[ix[n]],
    par = A.parent;
  const set = (n, q, pos, s = 1) => {
    const b = B(n),
      i = ix[n],
      p = par[i];
    b.R = q;
    b.pos = pos || J[i].clone().applyMatrix4(bones[p].m);
    b.m
      .compose(b.pos, q, one.clone().multiplyScalar(s))
      .multiply(m1.makeTranslation(-J[i].x, -J[i].y, -J[i].z));
    return b;
  };
  const FE = meta.feather.map(([n, p, d, L, kind, i]) => ({
    n,
    s: n.at(-1),
    d: V(...d),
    kind,
    i,
    L,
  }));
  const side = ['L', 'R'].map((s, i) => {
    const z = i ? 1 : -1,
      W = V(0, 0.34, 0.94 * z).normalize();
    return {
      s,
      z,
      W, // W: which way the closed wing faces
      arm: map(
        J[ix['fore' + s]].clone().sub(J[ix['arm' + s]]),
        Y,
        V(-0.93, 0.08, 0.25 * z),
        W,
      ),
      fore: map(
        J[ix['hand' + s]].clone().sub(J[ix['fore' + s]]),
        Y,
        V(0.87, -0.5, 0.02 * z),
        W,
      ),
      hand: map(V(-0.016, 0, 0.095 * z), Y, V(-0.97, 0.1, -0.03 * z), W),
    };
  });
  const fold = (f, z) => {
    const k = f.i;
    let d, n;
    if (f.kind == 'sec') {
      d = V(-1, -0.17 + 0.023 * k, (-0.13 + 0.004 * k) * z);
      n = V(0.06, 0.72 - 0.055 * k, 0.75 * z);
    } else {
      d = V(-1, 0.015 + 0.004 * k, (-0.15 + 0.004 * k) * z);
      n = V(0.1, 0.2, 0.97 * z);
    }
    return map(f.d, Y, d, n);
  };
  for (const f of FE) if (f.kind != 'tail') f.q = fold(f, f.s == 'R' ? 1 : -1);
  const hipRest = ['L', 'R'].map((s) => J[ix['thigh' + s]]);
  return function pose(P) {
    P = { ...PERCH, ...P };
    const root = turn(P.yaw, P.pitch, P.roll),
      at = V(P.x, P.y, P.z)
        .applyQuaternion(ang(Y, P.yaw))
        .add(V(P.wx || 0, P.wy || 0, P.wz || 0)),
      bodyQ = root;
    set('body', bodyQ, at);
    const chQ = bodyQ.clone().multiply(ang(Z, P.chest));
    set('chest', chQ, null, 1 + 0.03 * P.puff);
    const hq = turn(P.hy, P.hp, P.hr),
      nq = chQ.clone().multiply(ang(Z, P.neck)).slerp(hq, 0.42);
    set('neck', nq, null, 1 + 0.05 * P.puff);
    const hpos = J[ix.head]
      .clone()
      .sub(J[ix.neck])
      .multiplyScalar(1 + P.long)
      .applyQuaternion(nq)
      .add(B('neck').pos);
    set('head', hq, hpos, 1 + 0.04 * P.puff);
    set('jaw', hq.clone().multiply(ang(Z, -P.jaw)));
    const tq = bodyQ
      .clone()
      .multiply(ang(Y, P.tailY))
      .multiply(ang(Z, -P.tail));
    set('rump', tq);
    for (const w of side) {
      const { s, z } = w,
        o = clamp(P['o' + s]),
        lift = P['l' + s],
        fl = P.flap,
        spreadArm = ang(Y, -P.sweep * z)
          .multiply(ang(X, -fl * z))
          .multiply(ang(Z, P.twist)),
        spreadFore = ang(Y, -P.sweep * 0.6 * z)
          .multiply(ang(X, -(fl + P.arm) * z))
          .multiply(ang(Z, P.twist)),
        spreadHand = ang(Y, -P.sweep * 0.2 * z)
          .multiply(ang(X, -(fl + P.arm + P.hand) * z))
          .multiply(ang(Z, P.twist * 0.8));
      const out = ang(X, -lift * z),
        q = (c, sp, k = o) =>
          chQ.clone().multiply(out.clone().multiply(c).slerp(sp, k));
      const off = V(0, 0.002, 0.005 * z * (1 - o)).applyQuaternion(chQ),
        oa = clamp(o * 1.35),
        of = clamp(o * 1.1),
        oh = o; // it opens from the shoulder outwards
      set(
        'arm' + s,
        q(w.arm, spreadArm, oa),
        J[ix['arm' + s]].clone().applyMatrix4(B('chest').m).add(off),
      );
      set('fore' + s, q(w.fore, spreadFore, of));
      set('hand' + s, q(w.hand, spreadHand, oh));
      for (const f of FE)
        if (f.s == s && f.kind != 'tail') {
          const pr = f.kind == 'pri',
            base = pr ? spreadHand : f.i < 2 ? spreadArm : spreadFore,
            sp = base
              .clone()
              .multiply(ang(Y, (pr ? -(1 - P.spread) * f.i * 7.5 : 0) * -z));
          set(f.n, q(f.q, sp, pr ? oh : f.i < 2 ? oa : of));
        }
    }
    for (const f of FE)
      if (f.kind == 'tail') {
        const z = f.s == 'R' ? 1 : -1;
        set(
          f.n,
          tq
            .clone()
            .multiply(
              ang(Y, z * (-[1.5, 6, 11, 16][f.i] + [0.7, 1.9, 2.8, 3.4][f.i])),
            )
            .multiply(ang(Y, z * P.fan * (4 + 9 * f.i))),
        );
      }
    // legs: two bones from the hip to the limb
    side.forEach(({ s, z }, i) => {
      const hip = hipRest[i].clone().applyMatrix4(B('body').m),
        up = P['f' + s],
        ja = J[ix['thigh' + s]],
        jb = J[ix['shank' + s]],
        jc = J[ix['foot' + s]],
        la = jb.distanceTo(ja),
        lb = jc.distanceTo(jb);
      const grip = V(0.018 * Math.cos(0), 0, 0).set(
        P.gx ?? 0,
        (P.gy ?? 0) + up * 0.035,
        (P.gz ?? 0) + 0.034 * z + (P['s' + s] || 0),
      );
      grip.x += up * 0.012;
      grip.applyQuaternion(ang(Y, P.fy || 0)).add(V(P.step?.[i] || 0, 0, 0));
      if (P.reach) grip.add(P.reach);
      const tuck = jc
        .clone()
        .add(V(-0.04, 0.045, 0))
        .applyMatrix4(B('body').m);
      const H = grip.lerp(tuck, P.tuck);
      const d = H.clone().sub(hip);
      let L = clamp(d.length(), Math.abs(la - lb) + 0.004, (la + lb) * 0.999);
      d.normalize();
      const pole = V(1, 0.1, 0.1 * z).applyQuaternion(
        P.tuck > 0.5 ? bodyQ : turn(P.yaw, 0, 0),
      );
      pole.addScaledVector(d, -pole.dot(d)).normalize();
      const c = (la * la + L * L - lb * lb) / (2 * la * L),
        si = Math.sqrt(Math.max(0, 1 - c * c)),
        E = hip
          .clone()
          .addScaledVector(d, la * c)
          .addScaledVector(pole, la * si),
        F = hip.clone().addScaledVector(d, L);
      set(
        'thigh' + s,
        map(jb.clone().sub(ja), X, E.clone().sub(hip), pole),
        hip,
      );
      set('shank' + s, map(jc.clone().sub(jb), X, F.clone().sub(E), pole), E);
      set(
        'foot' + s,
        ang(Y, P.fy || 0)
          .slerp(bodyQ.clone().multiply(ang(Z, -70)), P.tuck)
          .multiply(ang(Z, -up * 40)),
        F,
      );
    });
    A.upload();
    A.eyes.forEach((e) => {
      e.u.open.value = P.open;
      e.u.pin.value = P.pin;
    });
  };
}
