// One of his scales comes off as he goes by under the shelf, and it is real: glazed clay, the size of a fingernail.
import * as T from 'three';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function createScale() {
  const g = new T.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, 0.85),
    p = g.attributes.position;
  g.rotateX(0);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / 0.751,
      z = p.getZ(i) / 0.751,
      y = p.getY(i) - 0.66;
    p.setXYZ(
      i,
      x * (1 - 0.3 * Math.max(0, z) ** 2),
      y * 0.75,
      z * 1.18 + 0.1 * (1 - x * x),
    );
  }
  g.computeVertexNormals();
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const r = Math.min(1, Math.hypot(p.getX(i), p.getZ(i) / 1.15)),
      k = clamp((r - 0.72) / 0.2),
      a = [0.012 + 0.03 * (1 - r), 0.055 + 0.08 * (1 - r), 0.42],
      b = [0.004, 0.012, 0.12];
    for (let j = 0; j < 3; j++) col[i * 3 + j] = a[j] + (b[j] - a[j]) * k;
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  const m = new T.Mesh(
    g,
    new T.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.34,
      envMapIntensity: 0.5,
      clearcoat: 0.6,
      clearcoatRoughness: 0.08,
      side: 2,
    }),
  );
  m.scale.setScalar(0.0155);
  m.castShadow = m.receiveShadow = true;
  m.visible = false;
  /** u: seconds since it came loose. It slides from side to side the way a leaf does, touches, rocks, and lies still. */
  return {
    m,
    set(u, from, to, gone = 0) {
      m.visible = u >= 0 && gone < 1;
      if (!m.visible) return false;
      const D = 1.05,
        k = clamp(u / D),
        s = Math.sin(k * 9.2),
        e = u - D,
        y = from[1] + (to[1] - from[1]) * k ** 1.45;
      m.position.set(
        from[0] +
          (to[0] - from[0]) * k +
          0.04 * s * (1 - k) ** 0.6 * Math.min(1, k * 5),
        Math.max(to[1], y + 0.01 * Math.cos(k * 18.4) * (1 - k)),
        from[2] + (to[2] - from[2]) * Math.sqrt(k),
      );
      const rock =
        e > 0
          ? 0.42 * Math.exp(-e * 5.2) * Math.cos(e * 30)
          : -0.75 * Math.cos(k * 9.2) * (1 - 0.4 * k);
      m.rotation.set(
        e > 0 ? 0.1 * Math.exp(-e * 5) * Math.sin(e * 23) : 1.1 * (1 - k),
        0.7 + 1.9 * k,
        rock,
      );
      m.scale.setScalar(0.0155 * (1 - gone));
      return u < D + 1.2;
    },
  };
}
