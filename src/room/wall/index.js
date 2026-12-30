// The wall is awake: one painting on the tiles, and everything in it that lives.
// Everything is a function of one clock, `now`, in seconds; it is drawn twelve times a
// second, like film. Things that leave the wall become real things in the room.
import * as T from 'three';
import { unpack } from './unpack.js';
import { createActor } from './actor.js';
import { createRig, track } from './rig.js';
import { cub, CUES as C } from './acts.js';
import {
  createShade,
  createFly,
  createFlecks,
  createBreath,
  createPane,
  createTracks,
  PINE,
} from './bits.js';
import { createMarks, markBall, spin, traced } from './marks.js';
import {
  V,
  howl,
  HEM,
  BR,
  CUB,
  SCRUFF,
  TEETH,
  MOUTH,
  PANE,
  ball as ballAt,
  hem as hemAfter,
  lens as follow_,
  depth,
} from './visit.js';
import { createPack, omen as packOmen, bed } from './pack.js';
import {
  N,
  ACTS as Q_LEN,
  plan as quietPlan,
  now as quietNow,
  dusk,
} from './night.js';
import { createOmen, O } from './omen.js';
import { createScale } from './scale.js';
import { createLoft, M } from './loft.js';
import { createBloom, blow, F, L } from './bloom.js';
import { firstFlight, stayer } from './flutter.js';
import { createTuc, meddler, TUC, Q } from './tuc.js';
import { createFruit } from './fruit.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  ss = (a, b, t) => {
    t = clamp((t - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/**
 * `tiles`: the bare wall, from tiles.js, which is there from the start.
 * `ui`: the page's own parts that belong to the wall: `stage`, and the buttons `eye` and
 * `cub`, and `hand`, the brush that paints the eye when nobody else does.
 */
export function createWall({ room, tiles, calm, ui }) {
  const cam = room.cam,
    scene = room.sleeves[0].parent;
  const DR = TUC + Q.end,
    DOT = DR + 5.6; // left alone, the eye is painted then; you can do it whenever you like
  let again = 0,
    cubT = -11.2; // pressed, the cub comes out once more on a clock of its own; the tree and the sky go on
  const cubOf = (t) => t - again;
  const clock = (t = now) => (dragon ? t - dragon.at : -99);
  const PRE = 11.2,
    STILL = 3.95; // seconds of painting before the eyes open; the drawing shown when nothing may move
  let A,
    pose,
    W = 1,
    H = 1,
    X0 = 2.84,
    now = -PRE,
    play = false,
    near = false,
    lean = false,
    away = false,
    drawn = null,
    ghostAt = null,
    pack = null,
    loft = null,
    breath = [],
    shades = [],
    snow = null,
    seen = 0;
  const tall = () => W / H < 0.95;

  // ---------------- the lens ----------------
  const view = { x: 0.5, y: 0.5, z: 0, vx: 0, vy: 0, vz: 0 };
  let settled = false;
  const flat = (x, y, z = 0) => {
    const [a, b] = room.spot(x, y, z),
      k = 2 ** -view.z;
    return [view.x + (a / W - 0.5) * k, view.y + (b / H - 0.5) * k];
  };
  function target() {
    if (away) return [0.5, 0.5, 0]; // another page has the camera
    if (low) {
      const [cx, foot, w] = low,
        z = depth(cubT - C.visit + 0.35),
        m = tall() ? 0.95 : 1,
        [x0, yb] = flat(X0 - 2.84 + cx - (w * m) / 2, foot, z),
        [x1] = flat(X0 - 2.84 + cx + (w * m) / 2, foot, z),
        top = flat(X0, foot + w * 0.56 * m, z)[1],
        f = Math.min(1, Math.max(x1 - x0, yb - top));
      return [(x0 + x1) / 2, yb - f / 2, -Math.log2(f)];
    }
    if (!near && !drg) {
      // the whole room: a step back and to the right when the window is too narrow to hold the clearing
      // while something is loose on your floor, the picture dips a little so that its feet stay in it
      const dip =
        0.036 *
          ss(C.pop - 0.6, C.pop + 0.6, cubT) *
          (1 - ss(C.visit + 42, C.visit + 44, cubT)) +
        0.056 *
          ss(C.visit + 21, C.visit + 22.8, cubT) *
          (1 - ss(C.visit + 27.6, C.visit + 29.4, cubT));
      return [0.5, 0.5 + dip, 0];
    }
    if (drg) {
      // the cloud, then the eye; then a long step back, because he needs the whole wall; then the window; then the clearing, very quiet
      const u = clock(),
        T_ = tall(),
        way = [
          [-9, T_ ? [0.62, 3.12, 1.5, 2.36] : [-0.42, 3.16, 1.62, 2.36]],
          [-1.9, T_ ? [0.98, 2.92, 1.36, 2.46] : [0.72, 2.89, 1.52, 2.55], 1.3],
          [1.8, T_ ? [0.3, 3.16, 1.5, 2.36] : [-0.42, 3.16, 1.62, 2.36], 1.3],
          [4.3, null, 1.0],
          [
            10.7,
            T_ ? [-2.1, 2.62, -0.62, 1.4] : [-2.36, 2.64, -0.48, 1.62],
            1.4,
          ],
          [19.1, [X0 - 0.62, 1.86, X0 + 0.74, 0.02], 1.4],
        ],
        one = (b) => (b ? box_(...b) : wide_());
      let i = way.findLastIndex((k) => u >= k[0]);
      if (i < 0) i = 0;
      const B = one(way[i][1]);
      if (!i) return B;
      const k = ss(0, way[i][2], u - way[i][0]);
      if (k >= 1) return B;
      const A_ = one(way[i - 1][1]);
      return A_.map((v, j) => v + (B[j] - v) * k);
    }
    if (tall() && !him) return upright();
    if (now > END) return beside();
    if (tree) {
      const c =
          (tall() ? 0.3 : 1) *
          ss(4.4, 4.9, now - F) *
          (1 - ss(7.9, 8.3, now - F)),
        m = (a, b) => a + (b - a) * c,
        [x0, y0] = flat(X0 + m(0.03, 0.36), m(3.28, 3.19)),
        [x1, y1] = flat(X0 + m(1.09, 1.04), m(2.4, 2.42)),
        k = Math.min(1 / (x1 - x0), 1 / (y1 - y0)),
        A_ = [(x0 + x1) / 2, (y0 + y1) / 2, Math.log2(k)],
        down = ss(8.7, 10.8, now - F);
      if (!down) return A_;
      const [a0, b0] = flat(X0 - 0.74, 1.86),
        [a1, b1] = flat(X0 + 0.74, -0.33),
        B_ = [
          (a0 + a1) / 2,
          (b0 + b1) / 2,
          Math.log2(Math.min(1 / (a1 - a0), 1 / (b1 - b0))),
        ];
      return A_.map((v, i) => v + (B_[i] - v) * down);
    } // down with the petals, at the speed they fall
    {
      const c = ss(F + 11.9, F + 12.5, now) * (1 - ss(F + 16.2, F + 16.9, now));
      if (c > 0) {
        const m = (a, b) => a + (b - a) * c,
          [x0, y0] = flat(X0 + m(-0.74, -0.34), m(1.86, 1.02)),
          [x1, y1] = flat(X0 + m(0.74, 0.3), m(-0.33, 0.24)),
          k = Math.min(1 / (x1 - x0), 1 / (y1 - y0));
        return [(x0 + x1) / 2, (y0 + y1) / 2, Math.log2(k)];
      }
    } // a joke this small needs a closer look
    if (him) {
      // his branch; then down with the berry; then a while at the turntable; then back up to him, who is still watching it
      const u = now - TUC,
        box_ = (x0, y0, x1, y1) => {
          const [a0, b0] = flat(x0, y0),
            [a1, b1] = flat(x1, y1),
            k = Math.min(1 / (a1 - a0), 1 / (b1 - b0));
          return [(a0 + a1) / 2, (b0 + b1) / 2, Math.log2(k)];
        },
        A_ = box_(1.34, 3.07, 2.8, 2.29);
      if (u < Q.bonk || u > 25.2) return A_;
      const c = ss(23.9, 25.0, u),
        b = tuc.fruit(Math.min(u + 0.24, Q.disc + 0.1)),
        q = Q.disc,
        w = 1.02 - 0.68 * ss(Q.amp, q + 0.9, u),
        k = ss(
          Q.bonk + 0.04,
          Q.bonk + 0.34,
          u,
        ) /* it aims ahead by its own delay */,
        x = b ? b[0] : 1.9,
        y = b ? Math.max(b[1] - 0.1, 1.06) : 2.7,
        D = ss(q - 0.45, q + 0.5, u),
        cx = x - 0.1 + (0.57 - x) * D,
        cy = y + (1.03 - y) * D,
        B_ = box_(cx - w, cy + w * 0.52, cx + w, cy - w * 0.52);
      return A_.map((v, i) => v + (B_[i] - v) * k * (1 - c));
    }
    const [x0, y0] = high
        ? flat(X0 - (tall() ? 0.16 : 0.42), 3.42)
        : flat(X0 - 0.74, 1.86),
      [x1, y1] = high
        ? flat(X0 + (tall() ? 1.1 : 0.8), 1.96)
        : flat(X0 + 0.74, -0.33),
      k = Math.min(1 / (x1 - x0), 1 / (y1 - y0));
    return [(x0 + x1) / 2, (y0 + y1) / 2, Math.log2(k)];
  }
  /** A phone held upright is the shape of this wall: the tree, the moon, the pack and the floor in one picture, nothing cut. When something small happens elsewhere on your furniture, the picture slides along to it */
  const LEFT = { walk: -0.62, speaker: 0.3, toss: 1.02, rod: -3.02 };
  function upright() {
    const x0 = X0 - 0.94,
      one = (x) => box_(x, 3.6, x + 1.96, -0.44),
      A_ = one(x0),
      q = quiet,
      x = q && LEFT[q.kind];
    if (x == null) return A_;
    const L =
        q.kind == 'walk'
          ? mixx(X0 - 1.5, x, ss(0.8, 5.6, q.u) * (1 - ss(15.0, 20.0, q.u)))
          : x,
      k = ss(-0.1, 1.5, q.u) * (1 - ss(-1.6, 0, q.u - (Q_LEN[q.kind] - 0.2))),
      B_ = one(L);
    return A_.map((v, i) => v + (B_[i] - v) * k);
  }
  /** On a wide screen, once everybody has settled: the clearing, or whoever is doing something elsewhere */
  const SPOT = {
    walk: [-0.92, 1.86, 1.72, 0.72],
    speaker: [0.8, 1.72, 2.36, 0.8],
    toss: [1.34, 3.07, 2.8, 2.29],
    peek: [1.9, 3.24, 3.4, 2.3],
    rod: [-3.0, 3.42, -0.9, 2.1],
    eye: [2.42, 3.42, 3.64, 1.96],
    moon: [2.6, 2.62, 3.9, 1.5],
  };
  function beside() {
    const A_ = box_(X0 - 0.74, 1.86, X0 + 0.74, -0.33),
      q = quiet,
      to = q && SPOT[q.kind];
    if (!to) return A_;
    const k =
        ss(-0.1, 1.5, q.u) * (1 - ss(-1.6, 0, q.u - (Q_LEN[q.kind] - 0.2))),
      B_ = box_(...to);
    return A_.map((v, i) => v + (B_[i] - v) * k);
  }
  const mixx = (a, b, k) => a + (b - a) * k;
  /** a rectangle of the wall, as a place for the lens */
  const box_ = (x0, y0, x1, y1) => {
    const [a0, b0] = flat(x0, y0),
      [a1, b1] = flat(x1, y1),
      k = Math.min(1 / (a1 - a0), 1 / (b1 - b0));
    return [(a0 + a1) / 2, (b0 + b1) / 2, Math.log2(k)];
  };
  const wide_ = () => [0.5, 0.5, 0];
  function lens(dt) {
    focus();
    const G = target(),
      v = view;
    if (!settled || calm.matches) {
      [v.x, v.y, v.z] = G;
      v.vx = v.vy = v.vz = 0;
      settled = true;
    } else {
      const u = now - TUC,
        run = him
          ? 5.8 *
            ss(Q.bonk, Q.bonk + 0.15, u) *
            (1 - ss(Q.disc + 0.1, Q.disc + 1.2, u))
          : 0,
        n = Math.max(1, Math.ceil(dt / 0.008)),
        h = dt / n;
      for (let i = 0; i < n; i++)
        for (const [p, q, g, w] of [
          ['x', 'vx', G[0], 2.6 + run],
          ['y', 'vy', G[1], 2.6 + run],
          ['z', 'vz', G[2], 2.3 + run * 0.6],
        ]) {
          v[q] += ((g - v[p]) * w * w - 2 * w * v[q]) * h;
          v[p] += v[q] * h;
        }
    }
    const k = 2 ** -v.z,
      w = W * k,
      h = H * k;
    if (
      Math.abs(v.z) < 1e-4 &&
      Math.abs(v.y - 0.5) < 1e-4 &&
      Math.abs(v.x - 0.5) < 1e-4
    ) {
      if (cam.view?.enabled) cam.clearViewOffset();
    } else cam.setViewOffset(W, H, v.x * W - w / 2, v.y * H - h / 2, w, h);
  }

  // ---------------- the living layer ----------------
  const none = new T.Scene();
  let hallSeen = false,
    sheet,
    ghost,
    eye,
    SR,
    high = false,
    tree = false,
    him = false,
    drg = false,
    omen_ = false,
    dragon = null,
    chip = null,
    his,
    hisCam,
    HB,
    tuc = null,
    fruit = null,
    eye3,
    PR,
    low = null,
    hall,
    eye2,
    HR,
    shade,
    fly,
    flecks,
    spot,
    under,
    back, // where the next drawing of the clearing is made, a part at a time
    eyesAt = [0, 0];
  // How finely the paint is drawn: as finely as this screen can show it. Close to the
  // wall that is a great deal finer than from across the room, where he is mostly seen.
  let fine = false;
  const everyone = () => [
    A,
    ...pack.all.map((m) => m.A),
    loft.A,
    loft.B,
    tuc.A,
    tuc.B,
  ];
  function sheets() {
    sheet?.dispose();
    back?.dispose();
    ghost?.dispose();
    todo.length = 0;
    for (const a of everyone()) a.fine(fine);
    SR = { x: X0 - 0.92, y: 0.06, w: 1.72, h: 1.86 };
    const most = room.R.capabilities.maxTextureSize,
      ppm = Math.min(
        fine
          ? clamp((H * room.R.getPixelRatio()) / 1.7, 420, 1050)
          : clamp(
              (H * room.R.getPixelRatio()) / (tall() ? 4.2 : 2.8),
              300,
              760,
            ),
        (most - 2) / SR.w,
      ),
      o = {
        type: T.HalfFloatType,
        samples: 4,
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
      };
    [sheet, back] = [0, 1].map(
      () =>
        new T.WebGLRenderTarget(
          Math.round(SR.w * ppm),
          Math.round(SR.h * ppm),
          o,
        ),
    );
    ghost = new T.WebGLRenderTarget(
      Math.round(SR.w * 320),
      Math.round(SR.h * 320),
      { ...o, samples: 0 },
    );
    // the painter stands in front of the clearing and does not move, so the picture never slides about
    const E = new T.Vector3(X0 - 0.6, 1.15, 5.2),
      n = 0.5,
      f = 14,
      s = n / E.z;
    eye = new T.PerspectiveCamera();
    eye.position.copy(E);
    eye.updateMatrixWorld();
    eye.projectionMatrix.makePerspective(
      (SR.x - E.x) * s,
      (SR.x + SR.w - E.x) * s,
      (SR.y + SR.h - E.y) * s,
      (SR.y - E.y) * s,
      n,
      f,
    );
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    hall?.dispose();
    hallSeen = false;
    HR = { x: X0 - 0.34, y: 1.86, w: 1.52, h: 1.76 };
    const pp = Math.min(
      fine
        ? clamp((H * room.R.getPixelRatio()) / 1.4, 420, tall() ? 760 : 900)
        : clamp((H * room.R.getPixelRatio()) / (tall() ? 4.2 : 2.8), 300, 760),
      (most - 2) / HR.w,
    );
    PR = { x: 1.22, y: 2.34, w: tall() ? 1.62 : 1.52, h: 0.76, gap: 0.04 };
    if (PR.w > HR.w) {
      HR.w = PR.w;
    }
    if (tuc) tuc.door = tall() ? 0.115 : 0;
    const all = HR.h + PR.gap + PR.h;
    hall = new T.WebGLRenderTarget(
      Math.round(HR.w * pp),
      Math.round(all * pp),
      o,
    );
    {
      const n = 1.5,
        f = 140,
        s = n / E.z,
        from = (r) => {
          const c = new T.PerspectiveCamera();
          c.position.copy(E);
          c.updateMatrixWorld();
          c.projectionMatrix.makePerspective(
            (r.x - E.x) * s,
            (r.x + r.w - E.x) * s,
            (r.y + r.h - E.y) * s,
            (r.y - E.y) * s,
            n,
            f,
          );
          c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
          return c;
        };
      eye2 = from(HR);
      eye3 = from(PR);
      tiles.U.loft.value = hall.texture;
      tiles.U.lrect.value.set(HR.x, HR.y, HR.w, HR.h);
      tiles.U.prect.value.set(PR.x, PR.y, PR.w, PR.h);
      tiles.U.atlas.value.set(
        HR.h / all,
        (HR.h + PR.gap) / all,
        PR.w / HR.w,
        tall() ? 2.8 : 2.72,
      );
      HR.px = [hall.width, Math.round((hall.height * HR.h) / all)];
      PR.px = [
        Math.round((hall.width * PR.w) / HR.w),
        Math.round((hall.height * (HR.h + PR.gap)) / all),
      ];
    }
    const U = tiles.U;
    U.actor.value = sheet.texture;
    U.ghost.value = ghost.texture;
    U.arect.value.set(SR.x, SR.y, SR.w, SR.h);
    drawn = null;
    ghostAt = null;
  }
  function wipe(rt) {
    const R = room.R,
      c = R.getClearColor(new T.Color()),
      a = R.getClearAlpha();
    R.setRenderTarget(rt);
    R.setClearColor(0, 0);
    R.clear();
    R.setClearColor(c, a);
  }
  const pointer = { on: false, x: 0, y: 0, sx: 0, sy: 0 };
  /** Where it has to turn its head to look at you, in degrees. */
  function you(t) {
    const p = pointer;
    if (t < C.floor) return [22 + p.sx, 3 + p.sy];
    const a =
      (-Math.atan2(X0 - 0.1 - cam.position.x, cam.position.z - 0.46) * 180) /
      Math.PI;
    return [27 + a + p.sx, 3 + p.sy];
  }
  const lift = (t) =>
    0.07 *
    (1 -
      ss(C.pop, C.floor - 0.1, t) +
      ss(C.visit + V.home, C.visit + V.down, t));
  /** Where the visitor is, from the middle of the clearing. */
  const seeing = () => ({
    eye: [cam.position.x - X0, cam.position.y, cam.position.z],
    sx: pointer.sx,
    sy: pointer.sy,
    music: room.S.playing != null,
  });
  const point = (M, g, [bone, p], v) =>
      v
        .set(...p)
        .applyMatrix4(M.bones[M.ix[bone]].m)
        .applyMatrix4(g.matrixWorld),
    v1 = new T.Vector3(),
    v2 = new T.Vector3(),
    qx = new T.Quaternion(),
    XX = new T.Vector3(1, 0, 0),
    YY = new T.Vector3(0, 1, 0);
  const isOut = (t) => t > C.paw && t < C.visit + V.home + 0.4,
    inWall = (t) => t < C.floor + 0.3 || t > C.visit + V.pull;
  /** the lowest point of a posed body, from one vertex in seven */
  const lowest = (M, g) => {
    const G_ = M.geometry.attributes,
      p = G_.position,
      K = G_.k,
      W_ = G_.w;
    let m = 9;
    for (let i = 0; i < p.count; i += 7) {
      let x = 0,
        y = 0,
        z = 0;
      const a = p.getX(i),
        b = p.getY(i),
        c = p.getZ(i);
      for (let k = 0; k < 4; k++) {
        const w = W_.getComponent(i, k);
        if (!w) continue;
        const e = M.bones[K.getComponent(i, k)].m.elements;
        x += w * (e[0] * a + e[4] * b + e[8] * c + e[12]);
        y += w * (e[1] * a + e[5] * b + e[9] * c + e[13]);
        z += w * (e[2] * a + e[6] * b + e[10] * c + e[14]);
      }
      const e = g.matrixWorld.elements;
      m = Math.min(m, e[1] * x + e[5] * y + e[9] * z + e[13]);
    }
    return m;
  };
  function stand(t) {
    // t < 0: still being painted
    const a = cub(Math.max(t, 0), you(t), seeing()),
      made = t < 0 ? clamp((t + PRE - 4.9) / 3.6) * 1.3 : 9,
      up = lift(t);
    if (t < 0) {
      a.P.open = 1;
      a.P.gx = a.P.gy = 0;
    }
    pose(a.P);
    for (const g of [A.group, A.body]) {
      g.position.set(X0 + a.x, a.y + up, a.z);
      g.quaternion.setFromAxisAngle(YY, (a.yaw * Math.PI) / 180);
      if (a.tum) {
        g.quaternion.multiply(qx.setFromAxisAngle(XX, (a.tum * Math.PI) / 180));
        v1.set(0, 0.3, 0).applyQuaternion(g.quaternion);
        g.position.x -= v1.x;
        g.position.z -= v1.z;
      }
      g.scale.setScalar(CUB);
      g.updateMatrixWorld(true);
    }
    {
      const s0 = [a.x, a.z, a.yaw, 0],
        B =
          t > END - 0.5 || calm.matches
            ? bed('cub', s0, CUB, t, quiet, a.P)
            : null;
      if (B) {
        a.P = B;
        a.x = B.at[0];
        a.z = B.at[1];
        a.yaw = B.at[2];
        a.y = a.g = B.at[3];
        pose(B);
        for (const g of [A.group, A.body]) {
          g.position.set(X0 + a.x, a.y + up, a.z);
          g.quaternion.setFromAxisAngle(YY, (a.yaw * Math.PI) / 180);
          g.updateMatrixWorld(true);
        }
      }
    }
    {
      const o = clock(t),
        k =
          t > C.visit + V.leave + 6 || t < C.shake - 1
            ? ss(0.45, 0.62, o) * (1 - ss(18.6, 19.0, o))
            : 0;
      if (k > 0 && dragon) {
        const u = Math.floor((o + 1e-6) * 2.4) / 2.4,
          p =
            o > 11.4
              ? [X0 - 5, 1.6, -2]
              : [dragon.head[0], dragon.head[1], 0.02],
          d = [p[0] - X0 - a.x, p[1] - (a.y + up + 0.42), p[2] - a.z];
        let y = (-Math.atan2(d[2], d[0]) * 180) / Math.PI - a.yaw;
        y = clamp(((y + 540) % 360) - 180, -62, 62);
        a.P.hy += (y - a.P.hy) * k;
        a.P.hp +=
          (clamp(
            (Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180) / Math.PI,
            -30,
            30,
          ) -
            a.P.hp) *
          k;
        a.P.open = o > 1.0 && o < 1.12 ? 0 : 1;
        a.P.eL += (-8 - a.P.eL) * k;
        pose(a.P);
        for (const g of [A.group, A.body]) g.updateMatrixWorld(true);
      }
      if (o > 19.5 && o < 26 && inWall(t)) {
        howl(a.P, o, 20.6, 0.62, 0.85);
        howl(a.P, o, 23.55, 1.1, 1);
        pose(a.P);
      }
    }
    if (a.tum || a.settle) {
      const y = lowest(A, A.body);
      for (const g of [A.group, A.body]) {
        g.position.y += a.tum ? a.y + 0.006 - y : (a.y - y) * a.settle;
        g.updateMatrixWorld(true);
      }
    } // on its side or its back it rests on whatever touches
    if (a.grip) {
      const m = pack.by.mother.A;
      point(A, A.group, SCRUFF, v1);
      point(m, m.group, TEETH, v2).sub(v1).multiplyScalar(a.grip);
      for (const g of [A.group, A.body]) {
        g.position.add(v2);
        g.updateMatrixWorld(true);
      }
      a.x += v2.x;
      a.y += v2.y;
      a.z += v2.z;
    }
    A.uni.glass.value.set(
      X0 + a.hole[0],
      a.hole[1] + up,
      a.hole[2],
      t > C.bow && t < C.visit ? a.glass : 0,
    );
    A.uni.made.value = made;
    for (const g of [A.group, A.body])
      g.children.slice(-2).forEach((m) => (m.visible = made > 1));
    A.eyes[0].u.alive.value = clamp((t + 1.75) / 0.25);
    A.eyes[1].u.alive.value = clamp((t + 1.05) / 0.25);
    return a;
  }
  function skinOfWall(t, a) {
    const U = tiles.U,
      h = U.hole.value,
      up = lift(t);
    let r = 0;
    if (t > C.paw && t < C.pop)
      h.set(X0 + a.hole[0], a.hole[1] + up, (r = a.hole[2]), 0);
    else if (t >= C.pop && t < C.floor + 0.7) {
      const k = t - C.floor;
      r =
        k < -0.1
          ? 0.235 + 0.06 * ss(C.pop, C.pop + 0.3, t)
          : 0.295 * Math.max(0, 1 - ss(-0.1, 0.34, k));
      h.set(X0 - 0.1, 0.62 - 0.12 * ss(C.pop, C.floor, t), r, 0);
    } else h.set(0, 0, 0, 0);
    const mo = pack.by.mother,
      w = mo.out?.out || 0;
    if (w > 0) {
      const u = t - C.visit;
      h.set(X0 - 0.1, 0.74 - 0.08 * ss(V.take, V.pull, u), 0.4 * w, 0);
    }
    mo.A.uni.glass.value.set(
      h.x,
      h.y,
      h.z,
      mo.out && t > C.visit + V.near - 0.5 && t < C.visit + V.leave ? 1 : 0,
    );
    // his voice goes through the tiles around him
    const f = by_();
    const K = [
      [C.bonk, X0 - 0.1, 0.56, 0.55],
      [C.floor + 0.2, X0 - 0.1, 0.5, 0.5],
      [C.paw, X0 - 0.01, 0.62, 0.16],
      ...[0, 0.36, 0.72, 1.08, 1.44].map((d) => [
        C.visit + V.father + 0.62 + d,
        f[0],
        f[1],
        0.17,
      ]),
      [C.visit + V.face + 0.1, X0 - 0.1, 0.74, 0.3],
      [C.visit + V.home + 0.5, X0 - 0.05, 0.66, 0.34],
      ...(dragon
        ? [
            [dragon.at + 0.04, ...dragon.eye, 0.62],
            [dragon.at + O.snort + 0.05, dragon.head[0], dragon.head[1], 0.4],
            [dragon.at + 20.7, X0 - 0.05, 0.56, 0.12],
            [dragon.at + 23.7, X0 + 0.05, 0.66, 0.16],
          ]
        : []),
    ].findLast(([b]) => t >= b && t < b + 1.1);
    U.knock.value.set(
      ...(K
        ? [
            K[1],
            K[2],
            1.5 * (t - K[0]),
            K[3] * Math.exp(-3.4 * (t - K[0])) * (1 - ss(0.8, 1.1, t - K[0])),
          ]
        : [0, 0, 0, 0]),
    );
    const b = t - C.bonk,
      puff =
        b > 0 && b < 2.6 ? 0.62 * ss(0, 0.3, b) * (1 - ss(0.7, 2.6, b)) : 0,
      br =
        t > C.up + 0.4 && t < C.head
          ? 0.3 *
            Math.max(0, Math.sin(((t - C.up - 0.4) * 2 * Math.PI) / 1.5)) **
              1.5 *
            (1 - ss(C.head - 0.2, C.head, t))
          : 0;
    if (puff) U.fog.value.set(X0 - 0.1, 0.5, 0.1 + 0.05 * ss(0, 0.5, b), puff);
    else U.fog.value.set(X0 - 0.09, 0.715, 0.075, br);
    U.gone.value =
      ss(C.floor - 0.35, C.floor + 0.1, t) *
      0.96 *
      (1 - ss(C.visit + V.home - 0.2, C.visit + V.down + 0.4, t));
    U.edge.value = 1 - ss(0, 0.35, w) * (t < C.visit + V.pull + 1 ? 1 : 0);
    U.veil.value = 1 - ss(C.floor + 0.2, C.floor + 0.6, t);
  }
  const nose = new T.Vector3();
  /** a wolf's muzzle, as a place on the wall */
  const by_ = () => {
    const p = pack.nose('father', v1),
      k = 5.2 / (5.2 - p.z),
      ex = X0 - 0.6;
    return [ex + (p.x - ex) * k, 1.15 + (p.y - 1.15) * k];
  };
  /** Paint on the glass has to sit exactly in front of the foot that left it, seen from where you are. */
  function touch() {
    const keep = [pointer.sx, pointer.sy];
    pointer.sx = pointer.sy = 0;
    const e = cam.position,
      on = (b, p, t) => {
        stand(C.visit + t);
        point(A, A.group, [b, p], v1);
        const k = (e.z - PANE) / (e.z - v1.z);
        return [e.x + (v1.x - e.x) * k - X0, e.y + (v1.y - e.y) * k];
      };
    const P = [
      on('handL', [0.092, 0.03, -0.052], V.glass + 1.0),
      on('handR', [0.092, 0.03, 0.052], V.glass + 1.0),
      on('head', [0.327, 0.392, 0], V.nose + 0.9),
    ];
    [pointer.sx, pointer.sy] = keep;
    stand(cubOf(drawing));
    return P;
  }
  let life = {},
    quiet = null,
    dusky = 0,
    grt = null,
    geye = null,
    gwas = '';
  /** where on the wall the visitors to your furniture are painted: behind the turntable, behind the speaker, behind the curtain rod */
  const GUEST = {
    walk: { x: -1.1, y: 0.84, w: 3.06, h: 0.6 },
    speaker: { x: 0.95, y: 0.86, w: 0.79, h: 0.52 },
    rod: { x: -2.98, y: 2.28, w: 1.1, h: 1.1 },
  };
  const lookFrom = (r, n = 0.5, f = 14) => {
    const E = [X0 - 0.6, 1.15, 5.2],
      s = n / E[2],
      c = new T.PerspectiveCamera();
    c.position.set(...E);
    c.updateMatrixWorld();
    c.projectionMatrix.makePerspective(
      (r.x - E[0]) * s,
      (r.x + r.w - E[0]) * s,
      (r.y + r.h - E[1]) * s,
      (r.y - E[1]) * s,
      n,
      f,
    );
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    return c;
  };
  /** nothing small begins while the dragon is awake */
  const clear_ = (t, d) =>
    !dragon || t + d < dragon.at - 0.5 || t > dragon.at + O.calm + 1;
  /** the evening: who is asleep, and which small thing is going on */
  function evening(t, dt) {
    const day = 1 - 0.68 * ss(0.3, 0.72, hourNow);
    N.k = ss(0.3, 0.62, 1 - day);
    const goal = t > END - 0.5 || calm.matches ? N.k : 0;
    dusk(dt, again ? 0 : goal, quiet?.who);
    quiet =
      t > END && !again && !calm.matches ? quietNow(life, t, clear_) : null;
    if (quiet?.kind == 'peek' && tall()) quiet = null;
    /* no poster to peek from on a phone: that turn stays still */ pack.quiet =
      loft.quiet =
      tuc.quiet =
        quiet;
  }
  // Everything that belongs on one sheet is drawn in one go: each time a sheet is put down
  // the graphics card smooths all of it and makes its smaller copies, which costs more
  // than the animals do. `list` is the order they lie in, from the back to the front.
  const easel = new T.Scene(),
    order = (a, b) =>
      a.object.turn - b.object.turn ||
      a.material.userData.over - b.material.userData.over ||
      a.renderOrder - b.renderOrder ||
      a.z - b.z ||
      a.id - b.id;
  function layOut(rt, list, from, last = true) {
    const R = room.R,
      turn = (c) => (c.turn = easel.turn);
    list.forEach((o, i) => {
      easel.turn = i;
      o.traverse(turn);
    });
    easel.children = list;
    rt.texture.generateMipmaps = last;
    R.setTransparentSort(order);
    R.setRenderTarget(rt);
    R.render(easel, from);
    R.setTransparentSort(null);
    easel.children = [];
  }
  /** Paint that is told its order keeps to it, also where it is opaque. */
  const ordered = (o) =>
    o.traverse((c) => {
      const m = c.material;
      if (!m || m.userData.over != null) return;
      m.userData.over = m.transparent ? 1 : 0;
      if (!m.transparent && m.blending != T.CustomBlending)
        m.blending = T.NoBlending;
      m.transparent = true;
    });
  // A drawing is the work of several pictures. The poses are worked out at once, then the
  // sheets are painted one after another, so that no single picture has to wait for all.
  const todo = [];
  let beats = 5,
    each = 1;
  function paint(list) {
    // whoever is on the way through the wall is on both sides of it: no delay then
    if (!play || snapped || beats < 2) for (const f of list) f();
    else {
      todo.push(...list);
      each = Math.ceil(todo.length / Math.max(1, Math.floor(beats + 0.2)));
    }
    snapped = false;
  }
  let snapped = true;
  function some() {
    for (let i = 0; i < each; i++) todo.shift()?.();
  }
  function paintGuest() {
    const k = quiet?.kind,
      r = GUEST[k],
      U = tiles.U;
    U.gpart.value.z = 0;
    if (!r) return;
    const R = room.R,
      most = Math.min(2048, R.capabilities.maxTextureSize),
      pp = Math.min(tall() ? 560 : 900, most / r.w);
    grt ??= new T.WebGLRenderTarget(2048, 1024, {
      type: T.HalfFloatType,
      samples: 4,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    });
    const w = Math.round(r.w * pp),
      h = Math.min(1024, Math.round(r.h * pp));
    if (gwas != k) {
      geye = lookFrom(r);
      gwas = k;
    }
    const auto = R.autoClear;
    R.autoClear = false;
    grt.scissorTest = false;
    grt.viewport.set(0, 0, 2048, 1024);
    wipe(grt);
    grt.viewport.set(0, 0, w, h);
    R.setRenderTarget(grt);
    const M =
      k == 'walk'
        ? pack.by.black.A.group
        : k == 'rod'
          ? loft.away && loft.A.group
          : tuc.A.group.visible && tuc.A.group;
    if (M) {
      const i = k == 'walk' && pack.all.findIndex((m) => m.id == 'black');
      M.parent?.updateMatrixWorld();
      layOut(grt, k == 'walk' ? [shades[i].m, M] : [M], geye);
    }
    grt.viewport.set(0, 0, 2048, 1024);
    R.setRenderTarget(null);
    R.autoClear = auto;
    U.guest.value = grt.texture;
    U.grect.value.set(r.x, r.y, r.w, r.h);
    U.gpart.value.set(w / 2048, h / 1024, M ? 1 : 0);
  }
  let nowAt = [2.84, 0.5, 0],
    drawing = 0,
    hourNow = 0.14,
    bloom,
    stay = [];
  // ---- hold still, and one of them comes to sit on your cursor
  const G = {
    on: false,
    k: 0,
    p: null,
    v: [0, 0, 0],
    since: 0,
    x: 0,
    y: 0,
    was: 0,
    sat: 0,
  };
  const deepen = (x, y, z) => {
    const ex = X0 - 0.6,
      d = 5.2 - z;
    return [ex + ((x - ex) * d) / 5.2, 1.15 + ((y - 1.15) * d) / 5.2, z];
  };
  /** where on the wall the pointer is */
  function aim() {
    const [a, b] = room.spot(X0, 2.5),
      [c] = room.spot(X0 + 1, 2.5),
      [, d] = room.spot(X0, 3.5);
    return [X0 + (pointer.x - a) / (c - a), 2.5 + (pointer.y - b) / (d - b)];
  }
  function guest(t, b) {
    const n = performance.now(),
      dt = Math.min(0.12, (n - G.was) / 1000);
    G.was = n;
    if (Math.hypot(pointer.x - G.x, pointer.y - G.y) > 5 || !pointer.on) {
      G.x = pointer.x;
      G.y = pointer.y;
      G.since = n;
    }
    if (!b || calm.matches) {
      G.k = 0;
      return b;
    }
    const [x, y] = aim(),
      here =
        pointer.on &&
        pointer.mouse &&
        x > X0 - 0.12 &&
        x < X0 + 1.05 &&
        y > 2.02 &&
        y < 3.42,
      quiet = here && n - G.since > 900 && t > F + 11;
    if (!G.k && !quiet) return b;
    if (!G.k) {
      G.k = 1;
      G.p = [...b.p];
      G.v = [0, 0.25, 0.2];
      G.sat = 0;
    }
    const to = quiet ? deepen(x, y, -0.06) : b.p,
      away = Math.hypot(...to.map((q, i) => q - G.p[i]));
    G.sat = away < 0.02 && quiet ? Math.min(1, G.sat + dt * 4) : 0;
    const w = quiet ? 2.6 : 3.4,
      e = dt / 4;
    for (let s = 0; s < 4; s++)
      for (let i = 0; i < 3; i++) {
        G.v[i] +=
          ((to[i] + (i == 1 ? 0.1 * Math.min(1, away * 2) : 0) - G.p[i]) *
            w *
            w -
            2 * w * 0.86 * G.v[i]) *
          e;
        G.p[i] += G.v[i] * e;
      }
    if (!quiet && away < 0.03) {
      G.k = 0;
      return b;
    }
    return {
      p: [...G.p],
      flap:
        G.sat > 0.6 ? 0.3 + 1.05 * Math.max(0, Math.sin(t * 1.5)) ** 2 : null,
      turn: G.sat > 0.6 ? 0.25 : 0.7 * Math.sin(t * 3.3),
      still: G.sat,
      big: 0.86,
      lean: 0.4,
    };
  }
  /** what the macaw makes of it: a bud beside her, then the one that got away */
  function watch(t) {
    const f = t - F,
      u = t - TUC,
      o = clock(t);
    if (o > 0.3 && o < 13 && dragon)
      return {
        p: o > 11.2 ? [-1.4, 1.9, 0.3] : [dragon.head[0], dragon.head[1], 0.3],
        k: ss(0.3, 0.45, o) * (1 - ss(12.4, 12.8, o)),
        hr: o > 2.4 && o < 4.2 ? -20 : 0,
        shut: (o > 1.3 && o < 1.45) || (o > 6.55 && o < 6.95),
        jaw: o > 4.35 && o < 4.6 ? 18 : 0,
      };
    if (u > Q.bill && u < 35) {
      const k = Math.max(
        ss(Q.clack + 0.1, Q.clack + 0.25, u) * (1 - ss(4.6, 4.9, u)),
        ss(Q.bonk + 0.18, Q.bonk + 0.32, u) * (1 - ss(26.6, 26.9, u)),
        ss(Q.land - 0.4, Q.land - 0.2, u) * (1 - ss(34.4, 34.7, u)),
      );
      return k > 0
        ? {
            p: [2.2, u > Q.bonk ? 2.62 : 2.72, 0.35],
            k,
            hr: u > Q.bonk + 1.3 && u < 24 ? 22 : 0,
            shut:
              (u > Q.bonk + 1.1 && u < Q.bonk + 1.3) ||
              (u > 24.0 && u < 24.13) ||
              (u > 2.9 && u < 3.05),
          }
        : null;
    }
    if (f < 0.7 || f > 12) return null;
    const w = fly.before(t),
      hero = bloom.SITES[bloom.hero],
      near_ = bloom.SITES[13],
      on = ss(0.8, 0.95, f) * (1 - ss(3.2, 3.5, f)),
      two = ss(5.45, 5.6, f) * (1 - ss(11.2, 11.6, f));
    if (on > 0)
      return {
        p: near_.pos.toArray(),
        k: on,
        hr: f > 1.9 ? -26 * ss(1.9, 2.1, f) : 0,
        shut: f > 1.85 && f < 2.0,
      };
    if (two > 0)
      return {
        p: w ? w.p : hero.pos.toArray(),
        k: two,
        hr: f < 7.7 && f > 6.8 ? 20 : 0,
        shut: (f > 5.45 && f < 5.6) || (f > 8.9 && f < 9.05),
        jaw: f > 8.72 && f < 8.9 ? 16 : 0,
      };
    return null;
  }
  /** at night one of the butterflies wakes, goes three times round the moon because it is a moon, and comes back to bed */
  function moth(t, b) {
    if (!b || quiet?.kind != 'moon' || !dragon) return b;
    const u = quiet.u,
      k = ss(0.2, 1.7, u) * (1 - ss(6.2, 7.8, u)),
      a = 0.6 - u * 2.9,
      m = dragon.pearl,
      r = 0.125 + 0.03 * Math.sin(u * 3.1),
      p = [
        m[0] + Math.cos(a) * r * 1.25,
        m[1] + Math.sin(a) * r * 0.8 + 0.012 * Math.sin(u * 13),
        0.01,
      ];
    if (u < 0.2 || u > 7.8) return b;
    return {
      ...b,
      p: b.p.map(
        (q, i) =>
          q + (p[i] - q) * k + (i == 1 ? 0.05 * Math.sin(k * Math.PI) : 0),
      ),
      flap: null,
      turn: 0.7 * Math.sin(u * 3.3),
      still: 0,
    };
  }
  let marks, inked, tracks, pane, football, under2;
  /** The things it plays with: the ball, the shirt, the wet marks. */
  function things(t, a) {
    const u = t - C.visit,
      b = u < 80 ? ballAt(u) : ballAt(80);
    football.visible = under2.visible = !!b;
    if (b) {
      football.position.set(X0 + b[0], b[1], b[2]);
      football.quaternion.copy(spin(u));
      inked.uni.pk.value =
        u > V.hit
          ? 0.9 *
            (1 - 0.35 * ss(3, 12, u - V.hit)) *
            (1 - ss(V.lie - 1.5, V.lie, u))
          : 0;
      under2.position.set(X0 + b[0], 0.003, b[2]);
      under2.material.opacity = 0.5 * (1 - clamp((b[1] - BR) * 3));
    }
    const k = room.keep;
    if (k.hemPull) {
      const p = k.hemPull.value,
        H = [X0 + HEM[0], HEM[1], HEM[2]];
      k.hemAt.value.set(H[0], H[1]);
      if (a.bite) {
        point(A, A.body, MOUTH, v1);
        p.set(v1.x - H[0], v1.y - H[1], v1.z - H[2]);
      } else if (u >= V.snap && u < V.snap + 3.2) {
        p.set(...hemAfter(u, [-0.16, -0.02, 0.05]));
      } else {
        const e = ss(5.9, 6.4, u) * (1 - ss(7.8, 8.5, u));
        p.set(
          0.018 * Math.sin(u * 5.2) * e,
          0,
          0.045 * e * (0.5 + 0.5 * Math.sin(u * 6.1)),
        );
      }
    }
    marks.set(t);
    tracks.set(t, X0);
    pane.uni.day.value = 1 - 0.68 * ss(0.3, 0.72, hourNow);
    pane.set(u, X0);
  }
  /** What is in the clearing, from the back to the front. */
  function inClearing(a, t, only, home = true) {
    A.uni.clip.value = t > C.bonk && !only ? -1 : 0;
    pack.by.mother.A.uni.clip.value = -1;
    const list = [];
    if (!only) {
      list.push(bloom.air);
      list.push(tracks.m);
      shade.uni.at.value.set(X0 + a.x, 0.07 + (a.g || 0), a.z, 0);
      shade.uni.k.value =
        home && (t < C.visit || t > C.visit + V.free - 0.3)
          ? (t < 0 ? ss(-PRE + 7.2, -PRE + 8.8, t) : 1) *
            (1 - clamp((a.y - (a.g || 0)) * 5)) *
            (t > C.visit
              ? ss(C.visit + V.free - 0.3, C.visit + V.free + 0.4, t)
              : t > C.up
                ? 1 - ss(C.up, C.up + 0.5, t)
                : 1)
          : 0;
      if (home) list.push(shade.m);
      pack.all.forEach((m, i) => {
        const u = shades[i].uni;
        u.at.value.set(X0 + m.now[0], 0.07 + m.now[2], m.now[1], 0);
        u.size.value.set(m.adult ? 1.9 : 0.95, m.adult ? 1.5 : 0.9);
        u.k.value = m.shade * (m.id == 'father' ? 1.1 : 0.9);
        list.push(shades[i].m);
      });
      for (const m of pack.all) list.push(m.A.group);
      if (t > -4)
        breath.forEach((b, i) => {
          const m = pack.by[['father', 'mother'][i]];
          b.set(
            t + 4 - i * 1.3 + 40,
            pack.nose(m.id, nose),
            Math.cos(((m.yaw + 0) * Math.PI) / 180) > 0 ? 1 : -1,
            m.beat,
            i ? 0.85 : 1.25,
          );
          if (!(m.out?.out > 0)) list.push(b.m);
        });
    }
    if (home) list.push(A.group);
    if (!only) list.push(bloom.mesh, bloom.cold, fly.wall, flecks.wall);
    return list;
  }
  function put(rt, list, { first = true, last = true } = {}) {
    const R = room.R,
      auto = R.autoClear;
    R.autoClear = false;
    if (first) wipe(rt);
    layOut(rt, list, eye, last);
    R.setRenderTarget(null);
    R.autoClear = auto;
  }
  function half_(x, y, w, h) {
    hall.viewport.set(x, y, w, h);
    hall.scissor.set(x, y, w, h);
    room.R.setRenderTarget(hall);
  }
  function paintHall() {
    if (hallSeen && room.spot(X0 + 0.5, HR.y + 0.1)[1] < 0) return;
    hallSeen = true;
    const R = room.R,
      auto = R.autoClear;
    R.autoClear = false;
    hall.scissorTest = false;
    hall.viewport.set(0, 0, hall.width, hall.height);
    wipe(hall);
    hall.scissorTest = true;
    half_(0, 0, ...HR.px);
    if (loft.B.group.visible) {
      loft.group.updateMatrixWorld();
      layOut(
        hall,
        [
          loft.B.group,
          bloom.mesh,
          loft.A.group,
          bloom.cold,
          fly.wall,
          ...stay.map((f) => f.wall),
        ],
        eye2,
        false,
      );
      half_(0, PR.px[1], PR.px[0], hall.height - PR.px[1]);
      layOut(
        hall,
        [
          loft.B.group,
          ...(tuc.B.group.visible ? [tuc.group] : []),
          stay[1].wall,
        ],
        eye3,
      );
    } else layOut(hall, [], eye2);
    R.setRenderTarget(null);
    R.autoClear = auto;
  }
  /** the hair, or the nose, that a flake has landed on */
  const seatOf = (id, i, t) => {
    const cub_ = id == 'cub' || id == 'nose',
      M = cub_ ? A : pack.by[id].A,
      g = M.group;
    if (id == 'nose') {
      point(A, g, ['head', [0.338, 0.382, 0]], v1);
      return [v1.x, v1.y + 0.002, v1.z + 0.02];
    }
    const G_ = M.geometry.attributes;
    v2.set(0, 0, 0);
    for (let k = 0; k < 4; k++) {
      const w = G_.w.getComponent(i, k);
      if (w)
        v2.addScaledVector(
          v1
            .fromBufferAttribute(G_.position, i)
            .applyMatrix4(M.bones[G_.k.getComponent(i, k)].m),
          w,
        );
    }
    v2.applyMatrix4(g.matrixWorld);
    return [v2.x, v2.y + 0.004, v2.z + 0.006];
  };
  /** the places on each wolf that face the sky and you, where snow would stay */
  function snowSeats() {
    const t = F + 12,
      s = seeing(),
      rn = rng(11);
    pack.set(t, X0, (q) => cub(Math.max(q, 0), [27, 3], s), [0, 0], s);
    stand(t);
    const out = {};
    for (const id of ['father', 'mother', 'black', 'grey', 'cub']) {
      const M = id == 'cub' ? A : pack.by[id].A,
        N_ = M.geometry.attributes.normal,
        K_ = M.geometry.attributes.k,
        L_ = [];
      for (let n = 0; n < 9000 && L_.length < 40; n++) {
        const i = Math.floor(rn() * N_.count);
        v1.fromBufferAttribute(N_, i)
          .transformDirection(M.bones[K_.getX(i)].m)
          .transformDirection(M.group.matrixWorld);
        if (v1.y > 0.62 && v1.z > -0.25) L_.push(i);
      }
      out[id] = L_;
    }
    bloom.choose(out, seatOf);
  }
  /** the dragon, and what he leaves behind */
  function sky(t, a) {
    const still = calm.matches,
      u = clock(t),
      dark = 1 - pane.uni.day.value;
    dragon.set(t, {
      you: [clamp(pointer.sx / 36, -1, 1), clamp(pointer.sy / 16, -1, 1)],
      made: t < 0 ? clamp((t + PRE - 2.4) / 4.2) * 1.3 : 9,
      still,
      dark: ss(0.3, 0.62, dark),
    });
    const U = tiles.U,
      on = !dragon.none && !still && u > O.gather && u < O.sky ? 1 : 0;
    U.hisk.value = on;
    if (!on) return;
    const R = room.R,
      seen = dragon.group.children.map((m) => m.visible),
      auto = R.autoClear;
    dragon.group.children.forEach((m) => {
      m.visible = m.renderOrder == 20 || m.renderOrder == 21;
      if (m.visible) m.material.colorWrite = true;
    });
    wipe(his);
    const up = dragon.group.parent;
    none.add(dragon.group);
    R.autoClear = false;
    R.setRenderTarget(his);
    R.render(none, hisCam);
    R.autoClear = auto;
    R.setRenderTarget(null);
    up.add(dragon.group);
    dragon.group.children.forEach((m, i) => {
      m.visible = seen[i];
      if (m.renderOrder == 20 || m.renderOrder == 21)
        m.material.colorWrite = false;
    });
  }
  const FALL = [
    [1.5, 1.115, 0.02],
    [1.487, 0.8635, 0.292],
  ];
  let fell = 1e9;
  /** real things that move with the frame, not with the drawing */
  function real(t, was) {
    const u = clock(t);
    if (
      chip.set(
        calm.matches ? -1 : u - fell,
        ...FALL,
        ss(O.cloud, O.cloud + 1.5, u),
      )
    )
      room.R.shadowMap.needsUpdate = true;
    if (calm.matches || !play || t - was > 0.3) return;
    const w = u - (t - was),
      hit = (e) => w < e && u >= e;
    if (hit(O.sky - 1.9)) room.blow?.(2.0);
    if (hit(O.sky - 0.9)) room.blow?.(2.6);
    if (hit(O.sky + 0.4)) room.blow?.(1.2);
    {
      const Q_ = quiet,
        v = Q_?.u,
        d = t - was,
        at_ = (e) => v >= e && v - d < e;
      if (Q_?.kind == 'toss' && Q_.drop && at_(4.3 + 17.42 - 14.6)) {
        const s = room.sleeves[4].userData;
        s.w0 = performance.now();
        s.wh = 0.42;
      }
      if (Q_?.kind == 'rod') {
        if (at_(5.9)) room.blow?.(0.35);
        if (at_(7.7)) room.blow?.(0.5);
        if (at_(16.1)) room.blow?.(0.6);
      }
      if (Q_?.kind == 'walk' && at_(13.0)) room.blow?.(0.45);
    }
    knocks.forEach(([i, e, k]) => {
      if (hit(e)) {
        const s = room.sleeves[i].userData;
        s.w0 = performance.now();
        s.wh = k;
      }
    });
  }
  let knocks = [];
  /** One drawing. */
  function draw(t) {
    drawing = t;
    evening(t, dusky);
    dusky = 0;
    const c = cubOf(t),
      s = seeing(),
      eyes = [clamp(pointer.sx / 36, -1, 1), clamp(pointer.sy / 16, -1, 1)],
      still = calm.matches;
    if (c >= C.pop && ghostAt == null) {
      put(ghost, inClearing(stand(C.sit + 1.02), C.sit + 1.02, true));
      ghostAt = 1;
    } else if (c < C.pop) ghostAt = null;
    // the clearing, on the cub's clock
    pack.set(c, X0, (q) => cub(Math.max(q, 0), [27, 3], s), eyes, s);
    const a = stand(c);
    flecks.uni.t.value = c;
    flecks.set(c, X0, (q) => {
      const p = cub(q);
      return [p.x, p.y + lift(q), p.z];
    });
    skinOfWall(c, a);
    // the tree and the sky, on the wall's
    const made = (from) => (t < 0 ? clamp((t + PRE - from) / 3.4) * 1.3 : 9),
      open = clamp((t + 0.75) / 0.25);
    loft.set(t, t - HER, X0, eyes, made(0.7), open);
    const bt = still ? F + 7.5 : t; // a still picture shows the tree in flower
    bloom.set(bt, bt < 0 ? made(0.7) : 9, X0);
    fly.set(still ? bt : c, X0);
    for (const f of stay) f.set(bt, X0);
    tuc.set(
      still ? TUC + 7.25 : t,
      X0,
      eyes,
      made(1.2),
      open,
      stay[1].wall.visible ? stay[1].uni.p.value.toArray() : null,
    );
    if (fruit.set(still ? -9 : t)) room.R.shadowMap.needsUpdate = true;
    sky(t, a);
    things(c, a);
    // whoever has left the wall stands in the room, and takes a little light from the floor
    const out = isOut(c),
      mb = pack.by.mother,
      was = spot.visible;
    A.body.visible = out;
    mb.A.body.visible = (mb.out?.out || 0) > 0;
    spot.visible = c > C.pop && c < C.visit + V.pull + 0.6;
    if (out) {
      spot.position.set(X0 + a.x + 0.02, 0.004, a.z - 0.02);
      spot.material.opacity =
        0.62 *
        ss(C.pop + 0.2, C.floor + 0.05, c) *
        (1 - clamp(a.y * 3)) *
        (1 - ss(C.visit + V.pull, C.visit + V.pull + 0.5, c));
      spot.rotation.z = ((a.yaw + 90) * Math.PI) / 180;
    }
    const list = inClearing(a, c, false, inWall(c)),
      through =
        (c > C.bonk - 0.5 && c < C.floor + 1) ||
        (c > C.visit + V.father && c < C.visit + V.free + 0.5);
    if (through) {
      put(sheet, list);
      paint([paintHall, paintGuest]);
    } else {
      // two wolves, then two more, then the rest; only then is the sheet turned over
      const [i, j] = [1, 3].map((k) => list.indexOf(pack.all[k].A.group) + 1);
      paint([
        () => put(back, list.slice(0, i), { last: false }),
        () => put(back, list.slice(i, j), { first: false, last: false }),
        () => {
          put(back, list.slice(j), { first: false });
          [sheet, back] = [back, sheet];
          tiles.U.actor.value = sheet.texture;
        },
        paintHall,
        paintGuest,
      ]);
    }
    nowAt = [X0 + a.x, a.y + lift(c) + 0.3, a.z];
    if (out || was || fly.room.visible) room.R.shadowMap.needsUpdate = true;
  }

  // ---------------- the page ----------------
  const slow = (q) => 0.5 - Math.sin(Math.asin(1 - 2 * q) / 3);
  function when(S, len, t, u) {
    const n = S.n,
      r = rng(5),
      sc = new Float32Array(n),
      id = [...Array(n).keys()];
    for (let i = 0; i < n; i++) {
      const x = S.p(i, 0),
        y = S.p(i, 1);
      sc[i] =
        Math.hypot(x - 1.3, (y - 0.95) * 1.2) / 1.7 +
        [0, 0.14, 0.3, 0.44, 0.7][S.l(i)] +
        (r() - 0.5) * 0.12;
      u[i] = clamp(len[i] / (0.6 + S.r(i) * 34), 0.08, 0.5);
    }
    id.sort((a, b) => sc[a] - sc[b]).forEach(
      (i, j) => (t[i] = 5.0 * slow(j / n)),
    );
  }
  function hang(done) {
    const s = 0.8;
    snow = tiles.painting('snow', X0 - 1.0, 2.3, s, when);
    snow.wait0 = 0.35;
    tiles.hang([snow]);
    tiles.U.load.value = 1.0;
    tiles.start(done);
  }
  const HER = C.her,
    END = DOT + O.calm;
  life = quietPlan(END + 9.5);
  let snapDusk = true;
  /** the eye is painted at time t, and everybody finds out */
  function dot(t) {
    dragon.at = t;
    packOmen(t);
    blow([
      [t + 5.7, 0.9],
      [t + 6.7, 1],
    ]);
  }
  function jump(t, go = play, at = DOT) {
    now = t;
    snapDusk = true;
    [...(life.day || []), ...(life.night || [])].forEach((e) => {
      e.on = undefined;
    });
    if (tuc) tuc.eaten = null;
    if (dragon && dragon.at != at) dot(at);
    drawn = null;
    snapped = true;
    play = go;
    again = 0;
    cubT = t;
    if (t <= -PRE + 0.01) {
      tiles.hang([]);
      hang(false);
    } else if (!snow || snow.on || !snow.now) {
      if (!snow) hang(true);
      else tiles.finish();
    }
    room.wake(2000);
  }
  /** Somebody came closer: what is there to follow? */
  function focus() {
    low =
      lean &&
      cubT > C.visit - 0.4 &&
      cubT < C.visit + 47.6 &&
      follow_(cubT - C.visit + 0.35);
    tree = now > F - 0.5 && now < F + 10.85;
    high = now > HER - 1.6 && now <= TUC - 0.3;
    him = now > TUC - 0.3 && now < TUC + Q.end;
    {
      const u = clock();
      omen_ =
        !low && (dragon?.at == DOT ? now > DR - 0.3 : u > 0) && u < O.calm;
      drg = lean && omen_;
      if (drg) tree = high = him = false;
    }
    near = lean;
  }
  function follow(dt) {
    let gx = 0,
      gy = 0;
    if (pointer.on) {
      const [a, b] = room.spot(X0 - 0.1, 0.55),
        [c] = room.spot(X0 + 0.9, 0.55),
        m = c - a;
      gx = clamp(((pointer.x - a) / m) * 34, -36, 30);
      gy = clamp(((b - pointer.y) / m) * 24, -15, 17);
    }
    const k = 1 - Math.exp(-dt * 7);
    pointer.sx += (gx - pointer.sx) * k;
    pointer.sy += (gy - pointer.sy) * k;
  }
  /** the eye can be painted by anybody: a click, a tap or a key. Near it your cursor is a brush */
  const cubOut = () => cubT > C.pop - 1 && cubT < C.visit + V.leave + 1;
  const canCall = () =>
    !calm.matches &&
    !again &&
    !quiet &&
    now > END + 1 &&
    N.k < 0.5 &&
    N.who.all < 0.01 &&
    clock() > O.calm;
  function place(b, p, free) {
    b.hidden = !free;
    if (!free) return null;
    const [x, y] = room.spot(...p),
      on = x > 8 && y > 8 && x < W - 8 && y < H - 8;
    b.style.transform = `translate(${x - b.offsetWidth / 2}px,${y - b.offsetHeight / 2}px)`;
    b.style.visibility = on ? '' : 'hidden';
    return on ? [x, y] : null;
  }
  function reach(run) {
    const u = clock(),
      here = run && !away && now > 0.5,
      at = place(
        ui.eye,
        [dragon.eye[0], dragon.eye[1]],
        here &&
          !again &&
          (u < -0.05 || u > O.calm) &&
          !cubOut() &&
          !['walk', 'rod', 'song'].includes(quiet?.kind),
      ),
      close =
        at &&
        pointer.on &&
        pointer.mouse &&
        Math.hypot(pointer.x - at[0], pointer.y - at[1]) < 90;
    ui.stage.classList.toggle('brush', !!close);
    place(ui.cub, nowAt, here && canCall());
    const k =
      here && u > -1.5 && u < 1.1 && omen_ && !close && dragon.at == DOT;
    ui.hand.toggleAttribute('hidden', !k);
    if (k) {
      const [x, y] = room.spot(...dragon.eye),
        e = u < 0 ? 1 - ss(-1.35, -0.02, u) : ss(0.16, 1.0, u);
      ui.hand.style.transform = `translate(${x + e * W * 0.16}px,${y - e * H * 0.42}px) scale(${0.9 + 0.35 * view.z}) rotate(${-14 + 16 * e}deg)`;
      ui.hand.style.opacity = 1 - ss(0.75, 1, e);
    }
  }
  ui.eye.addEventListener('click', () => {
    if (ui.eye.hidden) return;
    dot(Math.ceil(now * 12 + 0.5) / 12);
  });
  ui.cub.addEventListener('click', () => call());
  /** He was pressed: out he comes again. */
  function call() {
    if (!canCall()) return false;
    again = Math.floor(now * 12) / 12 - (C.shake - 0.15);
    cubT = cubOf(now);
    ghostAt = null;
    return true;
  }

  /** A size worth redrawing for: phones change height by a little each time the address bar moves. */
  let sized = [0, 0, 0];
  function size(w, h) {
    W = w;
    H = h;
    settled = false;
    if (!dragon || !w || !h) return;
    const sharp = room.R.getPixelRatio();
    if (
      w != sized[0] ||
      Math.abs(h - sized[1]) > 0.15 * h ||
      sharp != sized[2]
    ) {
      sized = [w, h, sharp];
      sheets();
      snapped = true; // new sheets are blank: everything on them at once
    }
  }

  // The painting itself takes its time: until just before the first eye opens, its clock
  // runs slower. It is still drawn twelve times a second, a little further each time.
  const CALM = 0.6,
    pace = (t) => CALM + (1 - CALM) * ss(-2.6, -1.6, t);
  let beat12 = 0;
  let last = 0,
    before = 0,
    wasHour = -1,
    ready = false;
  /** Called once for every picture of the room. `run`: may time pass? */
  function frame(run) {
    const n = performance.now(),
      dt = Math.min(0.1, (n - last) / 1000);
    last = n;
    if (!ready) return;
    play = run && !calm.matches;
    hourNow = room.T;
    if (calm.matches && now != STILL) jump(STILL, false);
    let turn = false; // time for the next drawing, while the wall is being painted
    if (play) {
      const d = dt * pace(now);
      now += d;
      turn = Math.floor(beat12 + dt * 12) > Math.floor(beat12);
      beat12 += dt * 12;
      if (again && cubOf(now) > C.visit + 47.7) again = 0;
      tiles.frame(d);
    }
    cubT = cubOf(now);
    lens(dt);
    follow(dt);
    // paint is redrawn twelve times a second, but a real berry and a real cover move like real things
    const q =
        now >= 0
          ? Math.floor(now * 12 + 1e-6) / 12
          : turn || drawn == null || !play
            ? now
            : drawn,
      turned = !play && Math.abs(hourNow - wasHour) > 0.01,
      close = lean || view.z > 0.2,
      sharp = room.R.getPixelRatio();
    if (dt > 0) beats += (clamp(1 / 12 / dt, 1, 10) - beats) * 0.1;
    if (close != fine || sharp != sized[2]) {
      fine = close;
      sized[2] = sharp;
      sheets();
      snapped = true;
    }
    if ((q !== drawn && (play || drawn == null)) || turned) {
      dusky =
        snapDusk || !play ? 1e3 : Math.min(1, Math.max(0, q - (drawn ?? q)));
      snapDusk = false;
      drawn = q;
      wasHour = hourNow;
      while (todo.length) todo.shift()();
      draw(q);
    }
    some();
    if (play && him) fruit.set(now);
    real(now, before);
    before = now;
    reach(play);
  }

  const nap = () => new Promise((r) => setTimeout(r)); // let the page breathe between two heavy steps
  async function load(answer) {
    const cast = await unpack(await answer);
    await nap();
    tiles.load(cast.snow[1], cast.snow[0]);
    A = createActor(...cast.cub, {
      lids: [0.2, 0.02, 0.07, 1],
      mouth: [0.2915, 0.351, 0.03, 0.021, 0.024],
    });
    pose = createRig(A);
    A.uni.ink.value = 1.42;
    shade = createShade();
    fly = createFly();
    flecks = createFlecks();
    under = new T.Scene();
    under.add(shade.m);
    await nap();
    pack = createPack({ cub: cast.cub, wolf: cast.wolf });
    await nap();
    loft = createLoft({ macaw: cast.macaw, limb: cast.limb });
    pack.bird = () => loft.seen;
    loft.sway(0, -HER, X0);
    await nap();
    bloom = createBloom({
      limb: loft.B,
      group: loft.B.group,
      meta: cast.limb[1],
      X0,
    });
    loft.leaf = bloom.leaf;
    fly.before = firstFlight(bloom, X0, PINE);
    await nap();
    stay = [0, 1].map((j) => {
      const f = createFly(),
        go = j
          ? meddler(stayer(bloom, j), () => tuc?.door || 0)
          : stayer(bloom, j);
      f.set = (t) => {
        const b = j ? go(t) : moth(t, guest(t, go(t)));
        f.wall.visible = !!b;
        f.room.visible = false;
        if (b) {
          f.before = () => b;
          f.pose(t, b);
        }
      };
      if (j) f.wall.material.uniforms.side0.value = 0;
      return f;
    });
    loft.watch = watch;
    tuc = createTuc({ toucan: cast.toucan, bough: cast.bough });
    await nap();
    tuc.plan(X0, (t) => {
      stay[1].set(t, X0);
      return stay[1].wall.visible ? stay[1].uni.p.value.toArray() : null;
    });
    await nap();
    breath = [createBreath(), createBreath()];
    shades = pack.all.map(() => {
      const s = createShade(),
        sc = new T.Scene();
      sc.add(s.m);
      return { ...s, scene: sc };
    });
    // a body in the room also takes the light away from the floor just under it
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const x = cv.getContext('2d'),
      g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.45, '#999');
    g.addColorStop(1, '#000');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    spot = new T.Mesh(
      new T.PlaneGeometry(0.46, 0.62),
      new T.MeshBasicMaterial({
        color: 0,
        alphaMap: new T.CanvasTexture(cv),
        transparent: true,
        depthWrite: false,
        blending: T.CustomBlending,
        blendSrc: T.SrcAlphaFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        blendSrcAlpha: T.ZeroFactor,
        blendDstAlpha: T.OneFactor,
      }),
    );
    spot.rotation.x = -Math.PI / 2;
    spot.visible = false;
    football = new T.Mesh(
      room.keep.ball.geometry,
      (inked = markBall(room.keep.ball.material)).m,
    );
    football.castShadow = football.receiveShadow = true;
    football.visible = false;
    under2 = new T.Mesh(new T.PlaneGeometry(0.3, 0.26), spot.material.clone());
    under2.rotation.x = -Math.PI / 2;
    under2.visible = false;
    tracks = createTracks();
    pane = createPane();
    pane.touch = touch;
    const mother = pack.by.mother.A.body;
    mother.visible = false;
    // They enter the room together, once every shader is ready: anything that walks in
    // before that would hold up the next picture.
    const guests = [football, under2, pane.m, mother],
      door = { add: (...o) => guests.push(...o) };
    await room.keep.ready;
    await nap();
    fruit = createFruit({
      room,
      scene,
      door,
      tuc,
      straight: () => (dragon ? dragon.at + O.go + 0.35 : 1e9),
    });
    const D = createOmen();
    await nap();
    dragon = D;
    door.add(dragon.group);
    dot(DOT);
    pack.dragon = () => dragon.head;
    pack.moon = () => dragon.pearl;
    tiles.U.keys.value = dragon.tex;
    tiles.U.kat.value.copy(dragon.keys.at);
    HB = { x: -0.95, y: 0.86, w: 4.6, h: 2.5 };
    his = new T.WebGLRenderTarget(1656, 900, { depthBuffer: false });
    hisCam = new T.OrthographicCamera(
      HB.x,
      HB.x + HB.w,
      HB.y + HB.h,
      HB.y,
      0.1,
      10,
    );
    hisCam.position.z = 5;
    hisCam.updateMatrixWorld();
    tiles.U.him.value = his.texture;
    tiles.U.hrect.value.set(HB.x, HB.y, HB.w, HB.h);
    chip = createScale();
    door.add(chip.m);
    fell = dragon.pass(FALL[0][0], 1.2).in + 0.55;
    knocks = [0, 1, 2, 3, 4]
      .map((i) => [i, O.go - 0.1 + 0.16 * i + (i > 2 ? 0.2 : 0), 0.55])
      .concat(
        [5, 6, 7, 8, 9].map((i) => [
          i,
          dragon.pass(2.24 - 0.49 * (i - 5), 1.2).in,
          0.35,
        ]),
      )
      .filter(([i]) => room.sleeves[i]);
    marks = await createMarks({
      scene,
      X0,
      skip: [
        ...fruit.skip,
        chip.m,
        ...dragon.group.children,
        A.body,
        mother,
        football,
        under2,
        pane.m,
        fly.room,
        flecks.room,
        spot,
      ],
      shirt: room.keep.soak,
    });
    door.add(marks.mesh);
    A.body.visible = false;
    fly.room.visible = flecks.room.visible = false;
    door.add(A.body, fly.room, flecks.room, spot);
    await nap();
    // every shader first, for the room and for the sheets, and only then the first drawing
    const of = (list) => ({
      traverse: (f) => list.forEach((o) => o.traverse(f)),
      traverseVisible: () => {},
    });
    await room.build(of(guests), undefined, undefined, scene);
    scene.add(...guests);
    const painted = [
      shade.m,
      ...shades.map((s) => s.m),
      bloom.air,
      tracks.m,
      A.group,
      ...pack.all.map((m) => m.A.group),
      ...breath.map((b) => b.m),
      loft.group,
      tuc.group,
      bloom.mesh,
      bloom.cold,
      fly.wall,
      flecks.wall,
      ...stay.map((f) => f.wall),
    ];
    painted.forEach(ordered);
    await room.build(of(painted), undefined, undefined, none);
    await nap();
    hourNow = room.T;
    snowSeats();
    await nap();
    size(room.W, room.H);
    // each of them once, out of sight, with time for the room in between: the graphics
    // card has to be handed every coat of paint before it can draw it. On the sheet that
    // is not on the wall: on the other one everybody would be seen for a moment
    for (const [i, o] of painted.entries()) {
      const R = room.R,
        auto = R.autoClear;
      R.autoClear = false;
      R.setRenderTarget(back);
      R.render(o, eye);
      R.setRenderTarget(null);
      R.autoClear = auto;
      if (i % 5 < 4) continue;
      await room.finished();
      await nap();
    }
  }
  /** Everything it needs is here. `seen`: the first minutes have been watched already, so start with everybody at home. */
  function begin(seen) {
    if (calm.matches) jump(STILL, false);
    else if (seen) jump(END + 1, true);
    else jump(-PRE, true);
    ready = true;
    last = performance.now();
    before = now;
  }

  return {
    tiles,
    load,
    begin,
    frame,
    size,
    call,
    get ready() {
      return ready;
    },
    /** has the whole story been told? */
    get told() {
      return now > END;
    },
    get now() {
      return now;
    },
    get loose() {
      return cubT > C.paw && cubT < C.visit + V.leave;
    },
    get lean() {
      return lean;
    },
    set lean(v) {
      lean = v && ready;
      focus();
    },
    /** another page has the camera */
    set away(v) {
      away = v;
      if (v) lean = false;
      focus();
    },
    point(x, y, mouse) {
      pointer.on = x != null;
      if (pointer.on) Object.assign(pointer, { x, y, mouse });
    },
    /** stop where everybody is at home and nothing is half painted */
    rest() {
      if (now < END) jump(END + 1, false);
    },
    /** for tests and pictures: go to a moment */
    jump,
    get quiet() {
      return quiet;
    },
    get marks_() {
      return {
        END,
        C,
        DR,
        DOT,
        TUC,
        HER,
        life,
        clock: clock(),
        again,
        cubT,
        view: { ...view },
        N,
      };
    },
  };
}
