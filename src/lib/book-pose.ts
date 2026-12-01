import type { Placement } from './library-scene.ts';

export const PREVIEW_POSE = 25 / 55;
export const POSE_KEYS = [
  'cos',
  'sin',
  'rise',
  'fall',
  'roll',
  'x',
  'y',
] as const;
export interface Point {
  x: number;
  y: number;
}
export interface BookPose {
  cos: number;
  sin: number;
  rise: number;
  fall: number;
  roll: number;
  x: number;
  y: number;
  corners: Point[];
}

/** Orthographic projection of one CLOSED cuboid. Every face shares its vertices.
 * x is binding thickness, y is height, z is cover depth. Paper is visible on
 * the top, not on a contradictory second spine at the far edge of the cover.
 */
export function bookPose(
  p: Placement,
  roomWidth: number,
  amount: number,
): BookPose {
  const progress = Math.max(0, Math.min(1, amount));
  const yaw = ((p.horizontal ? 0 : 55 * progress) * Math.PI) / 180;
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw);
  // A slight backward tilt during the pull reveals the top page block.
  // Shelved books stay front-on, avoiding a row of artificial paper caps.
  const elevation = p.horizontal ? 0 : 0.07 * progress;
  const rise = elevation * sin,
    fall = -elevation * cos;
  const roll = p.horizontal ? 0 : p.lean * (1 - progress) - 2 * progress;
  const r = (roll * Math.PI) / 180,
    cr = Math.cos(r),
    sr = Math.sin(r);
  const project = (x: number, y: number, z: number): Point => {
    const px = x * cos + z * sin,
      py = y + x * rise + z * fall;
    return {
      x: px * cr - (py - p.height) * sr,
      y: p.height + px * sr + (py - p.height) * cr,
    };
  };
  const depth = p.horizontal ? 0 : p.cover;
  const corners = [0, depth].flatMap((z) =>
    [0, p.height].flatMap((y) => [0, p.width].map((x) => project(x, y, z))),
  );
  const minX = Math.min(...corners.map((v) => v.x));
  const maxX = Math.max(...corners.map((v) => v.x));
  const x = Math.max(
    8 - p.x - minX,
    Math.min(-12 * progress, roomWidth - 8 - p.x - maxX),
  );
  const y = p.height - Math.max(...corners.map((v) => v.y));
  return {
    cos,
    sin,
    rise,
    fall,
    roll,
    x,
    y,
    corners: corners.map((v) => ({ x: v.x + x, y: v.y + y })),
  };
}

export function poseStyle(pose: BookPose, prefix = '') {
  return POSE_KEYS.map(
    (key) => `--${prefix}pose-${key}:${pose[key].toFixed(6)}`,
  ).join(';');
}
