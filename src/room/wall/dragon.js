// The dragon: cobalt line and wash, as on porcelain. He is not a model but a drawing that knows it is round:
// every stroke lives on a tube (how far along him, how far round him), and the tube follows a path through the wall.
// He is glazed straight onto the tiles, so whatever stands in front of the wall hides him.
import * as T from 'three';
import { PAINT } from './actor.js';
const { sin, cos, PI, min, max, floor, hypot, atan2, abs, sqrt } = Math,
  clamp = (v, a = 0, b = 1) => max(a, min(b, v)),
  ss = (a, b, t) => {
    t = clamp((t - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, k) => a + (b - a) * k;
export const LEN = 2.62,
  RAD = 0.06,
  HEAD = 0.345,
  NS = 84;
const rng = (s) => () => {
  s = (s * 1664525 + 1013904223) >>> 0;
  return s / 4294967296;
};
/** how thick he is, s from 0 (neck) to 1 (tail) */
export const girth = (s) =>
  RAD * (0.74 + 0.3 * ss(0, 0.28, s)) * (1 - 0.9 * ss(0.5, 1.0, s) ** 1.15);
const GIRTH = `float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}float girth(float s){return ${RAD}*(.74+.30*ss(0.,.28,s))*(1.-.90*pow(ss(.50,1.,s),1.15));}`;
const NOISE =
  'float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';
// the brush: x along the stroke, y across, sd its own seed; line strokes taper at both ends, washes end dry
const BRUSH = `${NOISE}float brush(float x,float y,float sd,float line,float grow){float br=vn(vec2(x*1.4+sd*7.,y*6.+sd*31.)),fi=vn(vec2(x*3.+sd*11.,y*17.+sd*5.)),b=br*.62+fi*.38;float wd=line>.5?smoothstep(-.02,.22,x)*(1.-pow(x,2.6)*.90)*(.86+.28*vn(vec2(x*5.+sd*9.,sd*3.))):.94*smoothstep(-.05,.10,x)*(1.-.22*x*x);float a=1.-smoothstep(wd-.20,wd+.03,abs(y)+(b-.5)*(line>.5?.22:.30));if(line<.5)a*=1.-smoothstep(0.,.16,x-(.66+.40*b));a*=1.-smoothstep(grow-.10,grow+.02,x);return clamp(a,0.,1.);}`;
const GLAZE = `${PAINT}uniform vec4 clipBox;uniform float inkAll,fade,night,wallX;vec4 glazed(vec3 c,float a,vec2 w){a*=inkAll*smoothstep(wallX-.004,wallX+.004,w.x);if(clipBox.z>0.){vec2 q=abs(w-clipBox.xy)-clipBox.zw+.10;float d=length(max(q,0.))-.10;a*=1.-smoothstep(-.002,.002,d);}else{vec2 f=fract(w/.15),e=min(f,1.-f)*.15;a*=1.-.76*(1.-smoothstep(.0010,.0026,min(e.x,e.y)));}vec3 p=mix(vec3(1.),paintOf(c),a);{float lo=min(p.r,min(p.g,p.b)),am=1.-dot(p,vec3(.34,.33,.33));p=mix(p,1.+am*(.36+.95*(p-lo)),night);}p=mix(vec3(1.),p,fade);return vec4(p,1.);}`;
const MUL = {
  transparent: true,
  depthWrite: false,
  side: 2,
  blending: T.CustomBlending,
  blendSrc: T.DstColorFactor,
  blendDst: T.ZeroFactor,
  blendSrcAlpha: T.ZeroFactor,
  blendDstAlpha: T.OneFactor,
};

// ---------------------------------------------------------------- the strokes that make him
/** ribbons: a list of soft strokes through given points, for the head, the feet, the tail and the pearl */
class Ink {
  constructor(seed) {
    this.r = rng(seed);
    this.v = [];
    this.i = [];
    this.fill = [];
    this.fi = [];
  }
  /** points [x,y], half-width, pigment [cobalt, ochre, manganese], options */
  stroke(P, w, c, { part = 0, line = 1, n = 12, z = 0, sd = this.r() } = {}) {
    const at = (u) => {
      const k = u * (P.length - 1),
        i = min(P.length - 2, floor(k)),
        f = k - i,
        p = (j) => P[clamp(j, 0, P.length - 1)],
        a = p(i - 1),
        b = p(i),
        d = p(i + 1),
        e = p(i + 2),
        h = (j) =>
          0.5 *
          (2 * b[j] +
            (d[j] - a[j]) * f +
            (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * f * f +
            (3 * b[j] - a[j] - 3 * d[j] + e[j]) * f * f * f);
      return [h(0), h(1)];
    };
    const o = this.v.length / 13;
    for (let k = 0; k <= n; k++) {
      const u = k / n,
        a = at(max(0, u - 0.02)),
        b = at(min(1, u + 0.02)),
        p = at(u),
        L = hypot(b[0] - a[0], b[1] - a[1]) || 1,
        nx = -(b[1] - a[1]) / L,
        ny = (b[0] - a[0]) / L;
      for (const s of [1, -1])
        this.v.push(
          p[0],
          p[1],
          nx * w * s,
          ny * w * s,
          u,
          s,
          part,
          sd,
          c[0],
          c[1] || 0,
          c[2] || 0,
          line,
          z,
        );
      if (k) {
        const q = o + k * 2;
        this.i.push(q - 2, q - 1, q, q, q - 1, q + 1);
      }
    }
    return this;
  }
  /** a patch that hides what is painted behind it */
  mask(P, part, z) {
    const shape = new T.Shape(
        new T.CatmullRomCurve3(
          P.map((p) => new T.Vector3(p[0], p[1], 0)),
          true,
        )
          .getPoints(P.length * 5)
          .map((p) => new T.Vector2(p.x, p.y)),
      ),
      g = new T.ShapeGeometry(shape),
      o = this.fill.length / 4,
      p = g.attributes.position;
    for (let k = 0; k < p.count; k++)
      this.fill.push(p.getX(k), p.getY(k), part, z);
    for (const k of g.index.array) this.fi.push(o + k);
    return this;
  }
}
const D = [1.15, 0, 0.55],
  M_ = [0.72, 0, 0.14],
  P_ = [0.34, 0, 0.02],
  W_ = [0.15, 0.01, 0],
  GOLD = [0, 0.62, 0.03];
export const PART = {
  head: 0,
  jaw: 1,
  mane: 2,
  antler: 3,
  far: 4,
  legs: 5,
  tail: 17,
  pearl: 18,
  n: 19,
}; // legs: four of them, three pieces each
const LAYER = { body: 0.0034, head: 0.0046, near: 0.0056, far: 0.0016 };
function drawHead(I) {
  const H = PART.head,
    J = PART.jaw,
    z = LAYER.head,
    S = (P, w, c, o) => I.stroke(P, w, c, { part: H, z, ...o }),
    r = I.r;
  // mane first, so the face lies over it: long flames that stream back
  const MN = PART.mane;
  I.mask(
    [
      [0.16, 0.22],
      [-0.1, 0.27],
      [-0.34, 0.2],
      [-0.42, 0.02],
      [-0.34, -0.17],
      [-0.08, -0.26],
      [0.16, -0.2],
    ],
    MN,
    z - 0.0004,
  );
  for (const [y, c] of [
    [0.16, P_],
    [0.05, M_],
    [-0.06, P_],
    [-0.15, W_],
  ])
    S(
      [
        [0.18, y * 0.8],
        [-0.1, y],
        [-0.4, y * 0.9 + 0.02],
      ],
      0.075,
      c,
      { part: MN, z: z - 0.0003, line: 0 },
    );
  for (let k = 0; k < 34; k++) {
    const u = k / 33,
      y0 = mix(0.23, -0.22, u),
      L = 0.42 + 0.26 * r() - 0.2 * abs(u - 0.45),
      b = (r() - 0.5) * 0.1,
      x0 = 0.13 - 0.1 * abs(u - 0.5) + 0.05 * r(),
      up = mix(0.15, -0.13, u);
    S(
      [
        [x0, y0],
        [x0 - L * 0.34, y0 + up * 0.5 + b],
        [x0 - L * 0.7, y0 + up * 0.7 - b],
        [x0 - L, y0 + up * 1.25 + 0.03],
      ],
      0.018 + 0.014 * r(),
      k % 3 ? (k % 2 ? M_ : [0.95, 0, 0.32]) : P_,
      { part: MN, z: z - 0.0002, line: k % 4 ? 1 : 0, n: 14 },
    );
  }
  // antlers: the far one pale, the near one dark
  for (const [dx, dy, A, B, pt, w] of [
    [0.11, 0.015, P_, W_, PART.far, 0.017],
    [0, 0, [1.0, 0, 0.35], M_, PART.antler, 0.023],
  ]) {
    const q = (P) => P.map(([x, y]) => [x + dx, y + dy]),
      o = { part: pt, z: z + (dx ? -0.0003 : 0.0002) };
    I.stroke(
      q([
        [0.2, 0.17],
        [0.13, 0.33],
        [-0.02, 0.46],
        [-0.2, 0.52],
        [-0.42, 0.56],
      ]),
      w * 1.35,
      A,
      { ...o, n: 18 },
    )
      .stroke(
        q([
          [0.16, 0.22],
          [0.09, 0.35],
          [-0.05, 0.45],
        ]),
        w * 0.7,
        B,
        { ...o, line: 0 },
      )
      .stroke(
        q([
          [0.055, 0.41],
          [0.1, 0.53],
          [0.05, 0.67],
        ]),
        w * 0.75,
        A,
        o,
      )
      .stroke(
        q([
          [-0.12, 0.51],
          [-0.12, 0.62],
          [-0.22, 0.73],
        ]),
        w * 0.68,
        A,
        o,
      )
      .stroke(
        q([
          [-0.26, 0.54],
          [-0.33, 0.62],
          [-0.43, 0.65],
        ]),
        w * 0.5,
        A,
        o,
      );
  }
  // the jaw
  I.mask(
    [
      [0.1, -0.1],
      [0.36, -0.145],
      [0.6, -0.15],
      [0.84, -0.09],
      [0.88, -0.13],
      [0.78, -0.25],
      [0.54, -0.29],
      [0.26, -0.27],
      [0.06, -0.2],
    ],
    J,
    z,
  );
  const jw = { part: J, z: z + 0.0001 };
  I.stroke(
    [
      [0.16, -0.17],
      [0.4, -0.21],
      [0.66, -0.21],
      [0.82, -0.15],
    ],
    0.045,
    W_,
    { ...jw, line: 0 },
  ).stroke(
    [
      [0.12, -0.21],
      [0.36, -0.255],
      [0.6, -0.255],
      [0.78, -0.2],
    ],
    0.026,
    P_,
    { ...jw, line: 0 },
  );
  I.stroke(
    [
      [0.2, -0.115],
      [0.4, -0.155],
      [0.58, -0.145],
      [0.74, -0.155],
      [0.86, -0.095],
    ],
    0.013,
    D,
    { ...jw, n: 18 },
  ).stroke(
    [
      [0.87, -0.1],
      [0.85, -0.2],
      [0.68, -0.27],
      [0.46, -0.29],
      [0.24, -0.265],
      [0.06, -0.2],
    ],
    0.017,
    D,
    { ...jw, n: 20 },
  );
  I.stroke(
    [
      [0.3, -0.13],
      [0.48, -0.105],
      [0.64, -0.115],
      [0.76, -0.075],
    ],
    0.02,
    [0.3, 0.1, 0.42],
    { ...jw, line: 1 },
  ); // tongue
  for (const [x, h_, w] of [
    [0.8, 0.105, 0.013],
    [0.7, 0.045, 0.009],
    [0.61, 0.04, 0.008],
    [0.52, 0.035, 0.008],
  ])
    I.stroke(
      [
        [x - 0.015, -0.145],
        [x, -0.145 + h_ * 0.6],
        [x + 0.012, -0.145 + h_],
      ],
      w * 0.42,
      D,
      { ...jw, n: 6 },
    ).stroke(
      [
        [x + 0.022, -0.14],
        [x + 0.017, -0.14 + h_ * 0.6],
        [x + 0.012, -0.145 + h_],
      ],
      w * 0.42,
      D,
      { ...jw, n: 6 },
    );
  for (let k = 0; k < 13; k++) {
    const x = 0.24 + k * 0.04,
      L = 0.15 + 0.12 * r() * (k < 9 ? 1.3 : 0.7);
    I.stroke(
      [
        [x, -0.27],
        [x - 0.05, -0.27 - L * 0.5],
        [x - 0.12 - 0.06 * r(), -0.27 - L * 0.8],
        [x - 0.24, -0.26 - L * 0.9 + 0.05 * r()],
      ],
      0.012 + 0.008 * r(),
      k % 3 ? M_ : D,
      { ...jw, n: 10 },
    );
  } // beard
  // the face
  I.mask(
    [
      [0.02, 0.1],
      [0.14, 0.21],
      [0.3, 0.26],
      [0.44, 0.2],
      [0.56, 0.145],
      [0.7, 0.2],
      [0.84, 0.23],
      [0.95, 0.15],
      [0.965, 0.04],
      [0.9, -0.05],
      [0.78, -0.02],
      [0.66, -0.07],
      [0.54, -0.035],
      [0.42, -0.085],
      [0.28, -0.07],
      [0.12, -0.13],
      [0.02, -0.08],
    ],
    H,
    z + 0.0004,
  );
  const f = { z: z + 0.0006 };
  S(
    [
      [0.1, 0.1],
      [0.3, 0.02],
      [0.54, 0.05],
      [0.76, 0.07],
    ],
    0.065,
    W_,
    { ...f, line: 0 },
  );
  S(
    [
      [0.44, 0.15],
      [0.58, 0.1],
      [0.72, 0.13],
      [0.88, 0.15],
    ],
    0.04,
    P_,
    { ...f, line: 0 },
  );
  S(
    [
      [0.08, -0.07],
      [0.26, -0.03],
      [0.46, -0.04],
      [0.66, -0.02],
    ],
    0.032,
    P_,
    { ...f, line: 0 },
  );
  S(
    [
      [0.04, 0.05],
      [0.1, -0.05],
      [0.24, -0.09],
    ],
    0.05,
    W_,
    { ...f, line: 0 },
  );
  S(
    [
      [0.05, -0.1],
      [0.03, 0.02],
      [0.08, 0.15],
    ],
    0.022,
    M_,
    { ...f, line: 0 },
  );
  S(
    [
      [0.05, 0.1],
      [0.14, 0.17],
      [0.26, 0.2],
    ],
    0.045,
    [0.42, 0, 0.05],
    { ...f, line: 0 },
  );
  S(
    [
      [0.7, 0.17],
      [0.82, 0.19],
      [0.92, 0.12],
    ],
    0.03,
    [0.4, 0, 0.05],
    { ...f, line: 0 },
  );
  S(
    [
      [0.42, 0.21],
      [0.52, 0.145],
      [0.62, 0.155],
      [0.72, 0.215],
      [0.84, 0.235],
      [0.945, 0.17],
      [0.965, 0.06],
      [0.91, -0.04],
    ],
    0.019,
    D,
    { ...f, n: 26 },
  ); // bridge and nose
  S(
    [
      [0.93, -0.045],
      [0.84, -0.055],
      [0.77, -0.015],
      [0.66, -0.075],
      [0.55, -0.035],
      [0.43, -0.09],
      [0.3, -0.075],
      [0.17, -0.135],
    ],
    0.016,
    D,
    { ...f, n: 28 },
  ); // the lip, which is a wave
  S(
    [
      [0.9, 0.13],
      [0.85, 0.165],
      [0.8, 0.125],
      [0.83, 0.085],
      [0.865, 0.11],
    ],
    0.014,
    D,
    { ...f, n: 16 },
  );
  S(
    [
      [0.76, 0.145],
      [0.71, 0.115],
      [0.72, 0.065],
    ],
    0.011,
    M_,
    f,
  ); // nostril
  for (let k = 0; k < 5; k++)
    S(
      [
        [0.52 + k * 0.045, 0.125 + 0.008 * k],
        [0.51 + k * 0.045, 0.085],
        [0.53 + k * 0.045, 0.045],
      ],
      0.0075,
      M_,
      { ...f, n: 6 },
    ); // the wrinkles of a snarl
  S(
    [
      [0.26, 0.02],
      [0.17, 0.045],
      [0.1, 0.0],
      [0.13, -0.06],
      [0.2, -0.055],
      [0.2, -0.01],
    ],
    0.014,
    D,
    { ...f, n: 18 },
  ); // cheek curl
  for (const [x, h_] of [
    [0.85, 0.125],
    [0.74, 0.065],
    [0.65, 0.05],
    [0.56, 0.055],
    [0.47, 0.045],
    [0.39, 0.04],
  ])
    (S(
      [
        [x - 0.018, -0.045],
        [x - 0.008, -0.045 - h_ * 0.6],
        [x + 0.004, -0.045 - h_],
      ],
      0.0075,
      D,
      { ...f, n: 6 },
    ),
      S(
        [
          [x + 0.02, -0.04],
          [x + 0.014, -0.04 - h_ * 0.6],
          [x + 0.004, -0.045 - h_],
        ],
        0.0075,
        D,
        { ...f, n: 6 },
      )); // teeth
  // brow: heavy, with sparks
  S(
    [
      [0.17, 0.155],
      [0.25, 0.225],
      [0.37, 0.215],
      [0.5, 0.105],
    ],
    0.034,
    [1.35, 0, 0.85],
    { ...f, n: 18 },
  );
  S(
    [
      [0.49, 0.125],
      [0.545, 0.105],
      [0.56, 0.065],
    ],
    0.013,
    D,
    { ...f, n: 8 },
  );
  for (const [x, y, L] of [
    [0.4, 0.195, 0.15],
    [0.33, 0.215, 0.2],
    [0.26, 0.215, 0.22],
    [0.2, 0.185, 0.18],
  ])
    S(
      [
        [x, y],
        [x - L * 0.25, y + L * 0.42],
        [x - L * 0.75, y + L * 0.5],
        [x - L * 1.15, y + L * 0.8],
      ],
      0.019,
      D,
      { ...f, n: 12 },
    );
  S(
    [
      [0.225, 0.085],
      [0.3, 0.048],
      [0.4, 0.052],
      [0.47, 0.095],
    ],
    0.014,
    D,
    { ...f, n: 10 },
  );
  S(
    [
      [0.25, 0.035],
      [0.33, 0.015],
      [0.42, 0.03],
    ],
    0.009,
    M_,
    { ...f, n: 8 },
  ); // the lower lid
  S(
    [
      [0.12, 0.13],
      [0.02, 0.24],
      [-0.12, 0.27],
      [-0.05, 0.17],
      [0.06, 0.08],
    ],
    0.017,
    D,
    { ...f, n: 16 },
  );
  S(
    [
      [0.09, 0.14],
      [0.0, 0.2],
      [-0.07, 0.225],
    ],
    0.022,
    P_,
    { ...f, line: 0 },
  ); // ear
}
/** a leg, drawn pointing along +x; each piece turns at its root */
function drawLeg(I, n, far) {
  const z = far ? LAYER.far : LAYER.near,
    r = I.r,
    a = PART.legs + n * 3,
    dim = far ? 0.62 : 1,
    k = (c) => [c[0] * dim, c[1], (c[2] || 0) * dim],
    S = (p, P, w, c, o) => I.stroke(P, w, k(c), { part: a + p, z, ...o });
  I.mask(
    [
      [0.004, 0.02],
      [0.04, 0.034],
      [0.105, 0.017],
      [0.11, -0.014],
      [0.05, -0.029],
      [0.006, -0.02],
      [-0.006, 0],
    ],
    a,
    z - 0.0003,
  );
  I.mask(
    [
      [-0.008, 0.015],
      [0.05, 0.013],
      [0.095, 0.01],
      [0.095, -0.01],
      [0.05, -0.012],
      [-0.008, -0.015],
    ],
    a + 1,
    z - 0.0003,
  );
  S(
    0,
    [
      [-0.02, 0.014],
      [0.05, 0.016],
      [0.112, 0.004],
    ],
    0.019,
    M_,
    { line: 0 },
  );
  S(
    0,
    [
      [-0.02, -0.006],
      [0.05, -0.006],
      [0.112, -0.002],
    ],
    0.019,
    P_,
    { line: 0 },
  );
  S(
    0,
    [
      [0.03, -0.014],
      [0.004, -0.026],
      [-0.022, -0.006],
      [-0.012, 0.022],
      [0.014, 0.018],
      [0.012, 0.002],
    ],
    0.0044,
    D,
    { n: 18 },
  );
  S(
    0,
    [
      [0.0, -0.016],
      [0.05, -0.018],
      [0.1, -0.008],
    ],
    0.01,
    M_,
    { line: 0 },
  );
  S(
    0,
    [
      [-0.004, 0.026],
      [0.04, 0.035],
      [0.085, 0.024],
      [0.112, 0.013],
    ],
    0.0048,
    D,
  );
  S(
    0,
    [
      [0.018, -0.024],
      [0.055, -0.029],
      [0.11, -0.012],
    ],
    0.0048,
    D,
  );
  for (let j = 0; j < 9; j++) {
    const x = 0.012 + (j % 5) * 0.019 + (j > 4 ? 0.009 : 0),
      y = j > 4 ? -0.008 : 0.012;
    S(
      0,
      [
        [x - 0.004, y + 0.009],
        [x + 0.008, y],
        [x - 0.004, y - 0.009],
      ],
      0.0022,
      M_,
      { n: 6 },
    );
  }
  for (let j = 0; j < 5; j++)
    S(
      0,
      [
        [0.095, 0.012 - j * 0.004],
        [0.125 + 0.01 * j, 0.032 - j * 0.004],
        [0.15 + 0.02 * r(), 0.06 - j * 0.012],
      ],
      0.0042,
      j % 2 ? M_ : D,
      { n: 8 },
    ); // the flame at the elbow
  S(
    1,
    [
      [-0.01, 0.002],
      [0.05, 0.001],
      [0.105, 0],
    ],
    0.0145,
    P_,
    { line: 0 },
  );
  S(
    1,
    [
      [0, 0.015],
      [0.05, 0.013],
      [0.1, 0.01],
    ],
    0.0042,
    D,
  );
  S(
    1,
    [
      [0, -0.014],
      [0.05, -0.013],
      [0.1, -0.01],
    ],
    0.0042,
    D,
  );
  for (let j = 0; j < 5; j++)
    S(
      1,
      [
        [0.012 + j * 0.017, 0.01],
        [0.018 + j * 0.017, 0],
        [0.012 + j * 0.017, -0.01],
      ],
      0.002,
      M_,
      { n: 5 },
    );
  S(
    2,
    [
      [-0.01, 0],
      [0.012, 0.004],
      [0.028, 0.002],
    ],
    0.017,
    P_,
    { line: 0 },
  );
  for (const [q, L] of [
    [0.72, 0.058],
    [0.22, 0.07],
    [-0.26, 0.068],
    [-0.85, 0.052],
    [2.5, 0.036],
  ]) {
    const cx = cos(q),
      sy = sin(q),
      t = (u, v) => [0.01 + cx * u - sy * v, sy * u + cx * v];
    S(2, [t(0.004, 0), t(L * 0.4, 0.007), t(L * 0.72, 0.004)], 0.0072, M_, {
      n: 8,
    });
    S(
      2,
      [t(L * 0.62, 0.007), t(L * 0.92, 0.003), t(L * 1.18, -0.014)],
      0.0058,
      D,
      { n: 8 },
    );
  }
}
function drawTail(I) {
  const r = I.r;
  for (let k = 0; k < 17; k++) {
    const u = k / 16 - 0.5,
      L = 0.17 + 0.1 * r() - 0.16 * abs(u),
      a = u * 1.5;
    I.stroke(
      [
        [0.03, u * 0.012],
        [-L * 0.35, u * 0.1 + 0.012 * sin(k)],
        [-L * 0.72, a * L * 0.42],
        [-L, a * L * 0.55 + 0.03 * (r() - 0.3)],
      ],
      0.0062 + 0.004 * r(),
      k % 3 ? M_ : D,
      { part: PART.tail, z: LAYER.body + 0.0004, n: 12 },
    );
  }
}
function drawPearl(I) {
  const r = I.r,
    p = PART.pearl,
    z = 0.006,
    R = 0.04,
    ring = (q, a, b, n = 16) =>
      Array.from({ length: n }, (_, i) => {
        const t = mix(a, b, i / (n - 1));
        return [cos(t) * q, sin(t) * q];
      });
  I.mask(ring(R, 0, 5.9, 12), p, z - 0.0003);
  for (let k = 0; k < 7; k++)
    I.stroke(
      ring(R * (0.86 - k * 0.12), k * 1.1, k * 1.1 + 5.6),
      0.0085,
      k < 3 ? [0.01, 0.42, 0.02] : [0, 0.26, 0.01],
      { part: p, z, line: 0, n: 22 },
    );
  I.stroke(ring(R, 0.4, 6.4), 0.0028, [0.42, 0.3, 0.1], { part: p, z, n: 30 });
  I.stroke(ring(R * 0.55, 1.6, 2.9), 0.003, [0.1, 0.9, 0.4], {
    part: p,
    z,
    n: 12,
  });
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * 2 * PI + 0.25 * r(),
      L = 0.03 + 0.03 * r(),
      pts = Array.from({ length: 7 }, (_, i) => {
        const u = i / 6,
          q = R * 1.08 + L * u ** 1.3,
          o = a + 1.15 * u + 0.1 * sin(u * 6);
        return [cos(o) * q, sin(o) * q];
      });
    I.stroke(pts, 0.0062, k % 3 == 1 ? [0.5, 0, 0.08] : [0.03, 0.55, 0.05], {
      part: p,
      z: z - 0.0004,
      n: 16,
    });
  }
}
/** what covers his length: [s, round, length, width | direction, bend, lift, kind | pigment, seed] */
function hide(r) {
  const o = [],
    add = (...v) => {
      o.push(...v);
      if (v[7] == 0 && v[3])
        o.push(v[0], PI - v[1], v[2], v[3], -v[4], -v[5], ...v.slice(6));
    },
    deg = PI / 180;
  for (let k = 0; k < 330; k++) {
    const f = mix(-60, 100, r()),
      t = ss(28, 98, f) * 0.3 + ss(-15, -60, f) * 0.07 + 0.045;
    add(
      r(),
      f * deg,
      0.12 + 0.12 * r(),
      0.017 + 0.012 * r(),
      0,
      0,
      0,
      0,
      t,
      0,
      t * 0.1,
      r(),
    );
  } // washes: dark along the back, almost bare on the flank
  const rows = 8;
  for (let j = 0; j < rows; j++) {
    const f = mix(-26, 78, j / (rows - 1));
    for (let s = (j % 2) * 0.0065; s < 0.985; s += 0.013) {
      const g = girth(s) / RAD,
        w = 0.0172 * g + 0.001,
        d = 0.5 + 0.5 * ss(0, 80, f);
      if (g < 0.16) continue;
      add(
        s,
        f * deg,
        w * 1.28,
        0.0021 * (0.5 + 0.5 * g),
        PI / 2,
        0.0098 * g,
        0,
        0,
        d + 0.15 * r(),
        0,
        0.14,
        r(),
      );
      if (r() < 0.55)
        add(
          s - 0.0006,
          f * deg,
          w * 0.72,
          0.0036 * g,
          0,
          0,
          0,
          0,
          d * 0.4,
          0,
          0.04,
          r(),
        );
    }
  } // scales: a rim and a dab at the root of each
  for (let s = 0.0; s < 0.97; s += 0.0118) {
    const g = girth(s) / RAD;
    if (g < 0.14) continue;
    add(
      s,
      -72 * deg,
      0.074 * g,
      0.0021,
      PI / 2,
      -0.006 * g,
      0,
      0,
      0.62,
      0,
      0.08,
      r(),
    );
    add(
      s + 0.004,
      -60 * deg,
      0.03 * g,
      0.004 * g,
      PI / 2,
      0,
      0,
      0,
      0.2,
      0.02,
      0,
      r(),
    );
  } // belly plates
  add(0.5, -36 * deg, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
  for (let k = 0; k < 96; k++)
    for (const e of [1, -1])
      add(
        (k + 0.5) / 96,
        e,
        (LEN / 96) * (1.35 + 0.3 * r()),
        e > 0 ? 0.0044 : 0.0036,
        0,
        0,
        0,
        1,
        e > 0 ? 1.15 : 0.95,
        0,
        0.5,
        r(),
      ); // his two outlines
  for (let k = 0; k < 104; k++) {
    const s = 0.015 + 0.955 * (k / 104),
      g = girth(s) / RAD,
      h = (0.04 + 0.016 * sin(k * 2.4)) * (0.35 + 0.65 * g);
    for (const [c, w, dx] of [
      [M_, 0.0085, 0],
      [D, 0.0036, -0.004],
    ])
      add(
        s + dx * 0.4,
        88 * deg,
        h,
        w * (0.5 + 0.5 * g),
        0,
        0.72,
        h,
        2,
        c[0],
        0,
        c[2],
        r(),
      );
  } // the crest
  return new Float32Array(o);
}

// ---------------------------------------------------------------- the meshes
export function createDragon() {
  const group = new T.Group(),
    sp = Array.from({ length: NS }, () => new T.Vector4()),
    pm = Array.from({ length: PART.n * 2 }, () => new T.Vector4(1, 0, 0, 1)),
    uni = {
      lift: { value: 0.85 },
      sp: { value: sp },
      pm: { value: pm },
      front: { value: 9 },
      big: { value: 1 },
      moon: { value: 0 },
      deep: { value: 0 },
      hint: { value: 0 },
      night: { value: 0 },
      wallX: { value: -99 },
      inkAll: { value: 1 },
      fade: { value: 1 },
      clipBox: { value: new T.Vector4(0, 0, 0, 0) },
    };
  const SP = `uniform vec4 sp[${NS}];uniform float big,deep;${GIRTH}void spine(float s,out vec2 p,out vec2 n,out float roll){float k=clamp(s,0.,.9999)*${(NS - 1).toFixed(1)};int i=int(k);float f=k-float(i);vec4 a=sp[i],b=sp[i+1];p=mix(a.xy,b.xy,f);roll=mix(a.z,b.z,f);vec2 t0=i>0?sp[i-1].xy:2.*a.xy-b.xy,t1=i<${NS - 2}?sp[i+2].xy:2.*b.xy-a.xy;vec2 d=mix(t0-b.xy,a.xy-t1,f);d=normalize(d+1e-6);n=vec2(-d.y,d.x);}`;
  // his length
  const Q = hide(rng(7)),
    SEG = 7,
    pos = [],
    idx = [];
  for (let i = 0; i <= SEG; i++) {
    pos.push(i / SEG, 1, 0, i / SEG, -1, 0);
    if (i) {
      const o = i * 2 - 2;
      idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
    }
  }
  const g = new T.InstancedBufferGeometry(),
    ib = new T.InstancedInterleavedBuffer(Q, 12);
  g.setIndex(idx);
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('A', new T.InterleavedBufferAttribute(ib, 4, 0));
  g.setAttribute('B', new T.InterleavedBufferAttribute(ib, 4, 4));
  g.setAttribute('C', new T.InterleavedBufferAttribute(ib, 4, 8));
  g.instanceCount = Q.length / 12;
  const hideM = new T.Mesh(
    g,
    new T.ShaderMaterial({
      ...MUL,
      uniforms: uni,
      vertexShader: `attribute vec4 A,B,C;varying vec4 vC;varying vec2 u;varying vec3 W;varying float G,ln,vis,I;uniform float front,hint;${SP}
vec2 centre(float x){float al=A.z*(x-.5),ac=B.y*(1.-4.*(x-.5)*(x-.5)),r=girth(A.x)*big;vec2 p,n;float roll;if(B.w>1.5){spine(A.x+A.z*B.y*x*x/${LEN.toFixed(2)},p,n,roll);float q=A.y+roll;vis=cos(q)*.5+.7;return p+n*sin(q)*(r*.93+B.z*big*x);}
 float ds=al*cos(B.x)-ac*sin(B.x),da=al*sin(B.x)+ac*cos(B.x);if(B.w>.5){spine(A.x+ds/${LEN.toFixed(2)},p,n,roll);vis=1.;return p+n*A.y*r;}
 spine(A.x+ds/${LEN.toFixed(2)},p,n,roll);float q=A.y+roll+da*big/max(r,.004);vis=min(vis,cos(q));return p+n*sin(q)*r;}
void main(){float x=position.x;vis=1.;vec2 a=centre(max(0.,x-.06)),b=centre(min(1.,x+.06)),p=centre(x),t=normalize(b-a+1e-7),n=vec2(-t.y,t.x);float w=A.w*big*(B.w>.5?1.:mix(.45,1.,clamp(vis*1.6,0.,1.)));p+=n*w*position.y;G=clamp((front-A.x*${LEN.toFixed(2)})/.16-C.w*.5,0.,1.08);I=1.;if(G<1.&&hint>0.&&B.w<.5&&B.x!=0.){float hh=sin(A.x*23.+1.7)*.5+.5,w=hint*smoothstep(.62,.95,hh)*smoothstep(.15,.6,sin(A.y))*smoothstep(-.1,.3,vis);if(w>G){I=w*.30;G=1.08;}}ln=A.w<.0062?1.:0.;vC=C;vC.x*=1.+.35*(1.-clamp(vis*1.4,0.,1.));u=vec2(x,position.y);W=vec3(p,${LAYER.body}+deep);gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);if(G<=0.||A.w==0.)gl_Position=vec4(3.);}`,
      fragmentShader: `varying vec4 vC;varying vec2 u;varying vec3 W;varying float G,ln,vis,I;${BRUSH}${GLAZE}void main(){if(vis<.02)discard;float a=brush(u.x,u.y,vC.w,ln,G)*smoothstep(.02,.22,vis);if(a<.02)discard;gl_FragColor=glazed(vC.xyz,a*I*(ln>.5?.95:.80),W.xy);}`,
    }),
  );
  // a silhouette that hides whatever is painted behind him
  const strip = [],
    si = [];
  for (let k = 0; k <= 160; k++) {
    strip.push(k / 160, 1, 0, k / 160, -1, 0);
    if (k) {
      const o = k * 2 - 2;
      si.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
    }
  }
  const bg = new T.BufferGeometry();
  bg.setAttribute('position', new T.Float32BufferAttribute(strip, 3));
  bg.setIndex(si);
  const HIDE = {
      colorWrite: false,
      depthWrite: true,
      side: 2,
      transparent: true,
    },
    bodyMask = new T.Mesh(
      bg,
      new T.ShaderMaterial({
        ...HIDE,
        uniforms: uni,
        vertexShader: `uniform float front;${SP}void main(){vec2 p,n;float r,x=min(position.x,max(0.,(front-.10)/${LEN.toFixed(2)}));spine(x,p,n,r);gl_Position=projectionMatrix*viewMatrix*vec4(p+n*position.y*(front<.1?0.:1.)*girth(x)*big*.96,${(LAYER.body - 0.0004).toFixed(4)}+deep,1.);}`,
        fragmentShader: 'void main(){gl_FragColor=vec4(1.);}',
      }),
    );
  // the pieces: head, feet, tail, pearl
  const I = new Ink(11);
  for (const n of [1, 3]) drawLeg(I, n, true);
  drawTail(I);
  drawHead(I);
  for (const n of [0, 2]) drawLeg(I, n, false);
  drawPearl(I);
  const pg = new T.BufferGeometry(),
    pb = new T.InterleavedBuffer(new Float32Array(I.v), 13),
    pa = (c, o) => new T.InterleavedBufferAttribute(pb, c, o);
  pg.setAttribute('position', pa(2, 0));
  pg.setAttribute('n', pa(2, 2));
  pg.setAttribute('U', pa(4, 4));
  pg.setAttribute('C', pa(4, 8));
  pg.setAttribute('z', pa(1, 12));
  pg.setIndex(I.i);
  const PM = `uniform vec4 pm[${PART.n * 2}];uniform float deep,moon;`,
    pieces = new T.Mesh(
      pg,
      new T.ShaderMaterial({
        ...MUL,
        uniforms: uni,
        vertexShader: `attribute vec2 n;attribute vec4 U,C;attribute float z;varying vec4 vU,vC;varying vec3 W;varying float G;${PM}void main(){int i=int(U.z+.5)*2;vec4 a=pm[i],b=pm[i+1];mat2 m=mat2(a.xy,a.zw);G=clamp(b.w*1.6-U.w*.5,0.,1.08);vU=U;vC=C;vec2 P=position.xy;if(moon>0.&&i==${PART.pearl * 2}){float l=length(P);if(l>.0425)P*=mix(1.,.035/l,moon);vC.xyz*=mix(vec3(1.),vec3(1.1,.34,.6),moon);}W=vec3(m*(P+n)+b.xy,z+deep);gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);if(G<=0.)gl_Position=vec4(3.);}`,
        fragmentShader: `varying vec4 vU,vC;varying vec3 W;varying float G;${BRUSH}${GLAZE}void main(){float a=brush(vU.x,vU.y,vU.w,vC.w,G);if(a<.02)discard;gl_FragColor=glazed(vC.xyz,a*(vC.w>.5?.95:.82),W.xy);}`,
      }),
    );
  const mg = new T.BufferGeometry();
  mg.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      I.fill.flatMap((_, i) => (i % 4 ? [] : [I.fill[i], I.fill[i + 1], 0])),
      3,
    ),
  );
  mg.setAttribute(
    'q',
    new T.Float32BufferAttribute(
      I.fill.flatMap((_, i) => (i % 4 ? [] : [I.fill[i + 2], I.fill[i + 3]])),
      2,
    ),
  );
  mg.setIndex(I.fi);
  const pieceMask = new T.Mesh(
    mg,
    new T.ShaderMaterial({
      ...HIDE,
      uniforms: uni,
      vertexShader: `attribute vec2 q;${PM}void main(){int i=int(q.x+.5)*2;vec4 a=pm[i],b=pm[i+1];gl_Position=projectionMatrix*viewMatrix*vec4(mat2(a.xy,a.zw)*position.xy+b.xy,q.y+deep,1.);if(b.w<.5)gl_Position=vec4(3.);}`,
      fragmentShader: 'void main(){gl_FragColor=vec4(1.);}',
    }),
  );
  // two long whiskers: points worked out each drawing
  const NW = 15,
    wu = {
      ...uni,
      wh: { value: Array.from({ length: NW * 2 }, () => new T.Vector2()) },
      whOn: { value: 1 },
    },
    wp = [],
    wi = [];
  for (const k of [0, 1])
    for (let i = 0; i < 43; i++) {
      const o = wp.length / 3;
      wp.push(i / 42, 1, k, i / 42, -1, k);
      if (i) wi.push(o - 2, o - 1, o, o, o - 1, o + 1);
    }
  const wg = new T.BufferGeometry();
  wg.setAttribute('position', new T.Float32BufferAttribute(wp, 3));
  wg.setIndex(wi);
  const whiskers = new T.Mesh(
    wg,
    new T.ShaderMaterial({
      ...MUL,
      uniforms: wu,
      vertexShader: `uniform vec2 wh[${NW * 2}];uniform float whOn,big,deep;varying vec3 u;varying vec3 W;vec2 at(float x,int o){float k=clamp(x,0.,.9999)*${(NW - 1).toFixed(1)};int i=int(k);float f=k-float(i);vec2 b=wh[o+i],c=wh[o+i+1],a=i>0?wh[o+i-1]:b,d=i<${NW - 2}?wh[o+i+2]:c;return .5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);}void main(){int o=int(position.z+.5)*${NW};float x=position.x;vec2 p=at(x,o),t=normalize(at(min(1.,x+.02),o)-at(max(0.,x-.02),o)+1e-7);u=vec3(x,position.y,position.z);W=vec3(p+vec2(-t.y,t.x)*position.y*.0066*big*(1.-.75*x),${LAYER.near + 0.0006}+deep);gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,
      fragmentShader: `varying vec3 u,W;uniform float whOn;${BRUSH}${GLAZE}void main(){float a=brush(u.x,u.y,.3+u.z*.4,1.,whOn*1.08);if(a<.02)discard;gl_FragColor=glazed(u.z<.5?vec3(1.1,0.,.45):vec3(.5,0.,.08),a*.95,W.xy);}`,
    }),
  );
  // the eye: bare tile until somebody dots it
  const eu = {
      ...uni,
      dot_: { value: 0 },
      alive: { value: 0 },
      open: { value: 1 },
      gaze: { value: new T.Vector2() },
      em: { value: new T.Vector4(1, 0, 0, 1) },
      ep: { value: new T.Vector2() },
    },
    eye = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        ...MUL,
        uniforms: eu,
        vertexShader: `uniform vec4 em;uniform vec2 ep;uniform float deep;varying vec2 u;varying vec3 W;void main(){u=position.xy;W=vec3(mat2(em.xy,em.zw)*(position.xy*vec2(.108,.092))+ep,${LAYER.head + 0.0012}+deep);gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,
        fragmentShader: `varying vec2 u;varying vec3 W;uniform float dot_,alive,open;uniform vec2 gaze;${NOISE}${GLAZE}void main(){vec2 p=u*1.25;float w=vn(p*5.)*.05,up=(.40-.20*p.x)*open*(1.-pow(abs(p.x+.05),2.4))+.02,lo=-.30*mix(.25,1.,open)*(1.-pow(abs(p.x-.05),2.4));float in_=smoothstep(-.02,.03,min(up-p.y,p.y-lo));float r=length(p-gaze*.26);float ir=(1.-smoothstep(.34,.38,r))*alive;float k=dot_*(.27+w)*(1.+.25*alive);float pu=1.-smoothstep(k-.03,k+.015,r);if(dot_<=0.)pu=0.;float rim=smoothstep(.05,.0,abs(p.y-up)-.02)*step(abs(p.x),.98);vec3 c=vec3(.02,.75,.05)*ir*(.75+.5*smoothstep(.1,.36,r))*in_;c=mix(c,vec3(1.9,.1,1.5),pu*in_);float gl=1.-smoothstep(.05,.08,length(p-gaze*.26-vec2(-.07,.08)));c=mix(c,vec3(0.),gl*alive*pu);c+=vec3(1.2,0.,.7)*rim*step(abs(p.y),.6);c+=vec3(.16,0.,0.)*in_*smoothstep(.0,.35,p.y-.02)*alive;float a=max(in_,rim);if(a<.02)discard;gl_FragColor=glazed(c,a,W.xy);}`,
      }),
    );
  const order = [
    [bodyMask, 20],
    [pieceMask, 21],
    [hideM, 22],
    [pieces, 23],
    [eye, 24],
    [whiskers, 25],
  ];
  for (const [m, n] of order) {
    m.frustumCulled = false;
    m.renderOrder = n;
    group.add(m);
  }

  // ------------------------------------------------------------ how he hangs together
  const rot = (i, a, k, x, y, flip, on) => {
      const c = cos(a) * k,
        s = sin(a) * k;
      pm[i * 2].set(c, s, -s * flip, c * flip);
      pm[i * 2 + 1].set(x, y, 0, on);
    },
    at = (i, x, y) => {
      const m = pm[i * 2],
        b = pm[i * 2 + 1];
      return [m.x * x + m.z * y + b.x, m.y * x + m.w * y + b.y];
    };
  const LEGS = [
    [0.155, 0],
    [0.205, 1],
    [0.545, 0],
    [0.59, 1],
  ];
  return {
    group,
    uni,
    eu,
    wu,
    strokes: Q.length / 12,
    tris: (Q.length / 12) * SEG * 2 + I.i.length / 3,
    at,
    /**
     * `along(s)` gives [x, y, roll] for s metres behind the neck. The rest is manner:
     * t time, big size, turn of the head, gape, swim 0..1, front how much of him is painted, pearl [x, y, size, on], look [x, y], dot, alive, open
     */
    pose({
      along,
      t,
      big = 1,
      turn = 0,
      gape = 0,
      swim = 1,
      front = 9,
      pearl,
      look = [0, 0],
      dot = 1,
      alive = 1,
      open = 1,
      wind = 0,
      face = 1,
      eye: eyeOn = 1,
    }) {
      uni.big.value = big;
      uni.front.value = front;
      for (let i = 0; i < NS; i++) {
        const p = along((i / (NS - 1)) * LEN * big);
        sp[i].set(p[0], p[1], p[2], 0);
      }
      const a = along(-0.02 * big),
        b = along(0.1 * big),
        ang = atan2(a[1] - b[1], a[0] - b[0]),
        roll = sp[0].z,
        f = cos(roll) >= 0 ? max(0.12, cos(roll)) : min(-0.12, cos(roll)),
        fs = Math.sign(f),
        H = HEAD * big,
        on = face;
      const ha = ang + turn * fs;
      rot(PART.head, ha, H, sp[0].x, sp[0].y, f, on);
      const root = (x, y) => at(PART.head, x, y);
      rot(PART.jaw, ha - gape * fs, H, 0, 0, f, on);
      {
        const j = root(0.14, -0.1),
          m = pm[2];
        pm[3].x = j[0] - (m.x * 0.14 + m.z * -0.1);
        pm[3].y = j[1] - (m.y * 0.14 + m.w * -0.1);
      }
      rot(
        PART.mane,
        ha - (0.1 * sin(t * 3.1) + turn * 0.5 + wind * 0.12) * fs,
        H * (1 + 0.04 * sin(t * 4.3)),
        ...root(0, 0),
        f,
        on,
      );
      rot(PART.antler, ha, H, ...root(0, 0), f, on);
      rot(PART.far, ha, H, ...root(0, 0), f, on);
      {
        const m = pm[0];
        eu.em.value.set(m.x, m.y, m.z, m.w);
        const e = root(0.348, 0.118);
        eu.ep.value.set(e[0], e[1]);
        eu.dot_.value = dot;
        eu.alive.value = alive;
        eu.open.value = open;
        const c = cos(-ha),
          s = sin(-ha),
          lx = look[0] * c - look[1] * s,
          ly = (look[0] * s + look[1] * c) * fs;
        eu.gaze.value.set(clamp(lx, -1, 1), clamp(ly, -1, 1));
        eye.visible = eyeOn > 0;
      }
      LEGS.forEach(([s, far], n) => {
        const p = along(s * LEN * big),
          q = along((s * LEN - 0.05) * big),
          w = along((s * LEN + 0.05) * big),
          A = atan2(q[1] - w[1], q[0] - w[0]),
          fl = cos(p[2]),
          F = fl >= 0 ? max(0.15, fl) : min(-0.15, fl),
          S = Math.sign(F),
          ph = t * 5.2 - n * 1.55,
          hind = n > 1,
          done = clamp((front - s * LEN) / 0.16),
          up =
            A +
            S *
              (mix(-2.35, hind ? -2.05 : -1.05, swim) + swim * 0.55 * sin(ph)),
          k = 1.18 * big,
          i = PART.legs + n * 3;
        const N = [-sin(A), cos(A)],
          y = -girth(s) * big * 0.45 * S;
        rot(i, up, k, p[0] + N[0] * y, p[1] + N[1] * y, F, done);
        const e = at(i, 0.108, 0),
          lo =
            up +
            S *
              (mix(2.0, hind ? 1.15 : 0.85, swim) + swim * 0.5 * sin(ph - 1.1));
        rot(i + 1, lo, k, e[0], e[1], F, done);
        const h = at(i + 1, 0.098, 0);
        rot(
          i + 2,
          lo + S * (-0.5 + swim * 0.6 * sin(ph - 2.0)),
          k,
          h[0],
          h[1],
          F,
          done,
        );
      });
      {
        const p = along(LEN * big),
          q = along((LEN - 0.08) * big);
        rot(
          PART.tail,
          atan2(q[1] - p[1], q[0] - p[0]) + 0.25 * sin(t * 4 - 2),
          big,
          p[0],
          p[1],
          cos(p[2]) >= 0 ? 1 : -1,
          clamp((front - LEN) / 0.16),
        );
      }
      if (pearl)
        rot(PART.pearl, t * 0.5, pearl[2], pearl[0], pearl[1], 1, pearl[3]);
      else pm[PART.pearl * 2 + 1].w = 0;
      wu.whOn.value = on;
      for (const k of [0, 1]) {
        const o = root(0.9, k ? 0.1 : 0.04),
          L = (k ? 0.3 : 0.38) * big,
          dir = ha + fs * (k ? 1.25 : 0.35);
        let x = o[0],
          y = o[1];
        for (let i = 0; i < NW; i++) {
          wu.wh.value[k * NW + i].set(x, y);
          const u = i / (NW - 1),
            a =
              dir +
              fs *
                ((k ? 1.6 : 2.6) * ss(0, 0.62, u) +
                  0.55 * sin(u * 5.2 - t * 4.2 + k * 2) * u -
                  0.9 * ss(0.7, 1, u));
          x += (cos(a) * L) / (NW - 1);
          y += (sin(a) * L) / (NW - 1);
        }
      }
    },
  };
}
