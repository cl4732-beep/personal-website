// What is printed, cast and woven on the keepsakes. Everything is drawn here; only the
// trophy's outlines come from a photo of the real one (trophy.json).
import trophy from './trophy.json';
import { cv, rng } from './art.js';
const TAU = Math.PI * 2;
const ctx = cv;
const poly = (g, p, sx, sy, ox = 0, oy = 0) => {
  p.forEach(([x, y], i) =>
    g[i ? 'lineTo' : 'moveTo'](ox + x * sx, oy + y * sy),
  );
  g.closePath();
};
/** Text on a circle: `a` is where its middle sits, `dir` 1 reads along the top, -1 the bottom. */
function around(g, text, x, y, r, a, dir = 1, gap = 0) {
  const w = [...text].map((t) => g.measureText(t).width + gap),
    all = w.reduce((s, v) => s + v, 0);
  let at = a - (dir * all) / r / 2;
  [...text].forEach((t, i) => {
    const k = at + (dir * w[i]) / r / 2;
    g.save();
    g.translate(x + Math.cos(k) * r, y + Math.sin(k) * r);
    g.rotate(k + (dir * Math.PI) / 2);
    g.textAlign = 'center';
    g.fillText(t, 0, 0);
    g.restore();
    at += (dir * w[i]) / r;
  });
}
/** Heights drawn in grey become a normal map, so light really runs over the relief. */
export function normals(h, k = 2.4) {
  const w = h.width,
    H = h.height,
    s = h.getContext('2d').getImageData(0, 0, w, H).data,
    [c, g] = ctx(w, H),
    o = g.createImageData(w, H),
    at = (x, y) => s[(((y + H) % H) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < w; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * k,
        dy = (at(x, y + 1) - at(x, y - 1)) * k,
        l = Math.hypot(dx, dy, 1),
        i = (y * w + x) * 4;
      o.data[i] = (dx / l) * 127 + 128;
      o.data[i + 1] = (dy / l) * 127 + 128;
      o.data[i + 2] = (1 / l) * 127 + 128;
      o.data[i + 3] = 255;
    }
  g.putImageData(o, 0, 0);
  return c;
}

// ---- the shirt, laid flat: x from -.42 to .42, collar at 0, hem at -.74
export const SHIRT = { x: 0.42, top: 0.06, h: 0.8 };
export function shirtPrint(front) {
  const W = 1344,
    H = 1280,
    [c, g] = ctx(W, H),
    k = W / 0.84;
  g.fillStyle = '#ffc107';
  g.fillRect(0, 0, W, H);
  // knit
  const r = rng(5);
  for (let y = 0; y < H; y += 3) {
    g.fillStyle = `rgba(150,90,0,${0.03 + r() * 0.035})`;
    g.fillRect(0, y, W, 1);
  }
  for (let x = 0; x < W; x += 4) {
    g.fillStyle = `rgba(255,255,220,${r() * 0.05})`;
    g.fillRect(x, 0, 1, H);
  }
  g.translate(W / 2, SHIRT.top * k);
  g.scale(k, k);
  const green = '#0b7a43';
  g.lineJoin = g.lineCap = 'round';
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    // the green line over the shoulder and down the sleeve
    g.strokeStyle = green;
    g.lineWidth = 0.02;
    g.beginPath();
    g.moveTo(0.085, 0.022);
    g.quadraticCurveTo(0.2, 0.058, 0.235, 0.095);
    g.quadraticCurveTo(0.3, 0.17, 0.362, 0.285);
    g.stroke();
    // cuffs and the seam where the sleeve meets the body
    g.lineWidth = 0.013;
    g.beginPath();
    g.moveTo(0.4, 0.232);
    g.lineTo(0.314, 0.313);
    g.stroke();
    g.strokeStyle = 'rgba(140,85,0,.5)';
    g.lineWidth = 0.0022;
    g.beginPath();
    g.moveTo(0.215, 0.045);
    g.quadraticCurveTo(0.225, 0.16, 0.262, 0.262);
    g.stroke();
    g.restore();
  }
  // the curved seam low on the back
  g.strokeStyle = green;
  g.lineWidth = 0.009;
  g.beginPath();
  g.moveTo(-0.28, 0.545);
  g.quadraticCurveTo(0, 0.635, 0.28, 0.545);
  g.stroke();
  // collar
  g.lineWidth = 0.026;
  g.beginPath();
  g.moveTo(-0.082, -0.004);
  g.quadraticCurveTo(0, 0.046, 0.082, -0.004);
  g.stroke();
  g.strokeStyle = 'rgba(140,85,0,.45)';
  g.lineWidth = 0.002;
  g.beginPath();
  g.moveTo(-0.28, 0.704);
  g.lineTo(0.28, 0.704);
  g.stroke();
  if (!front) {
    // name and number
    g.fillStyle = green;
    g.save();
    g.scale(0.001, 0.001);
    g.font = '600 74px "Archivo Narrow"';
    g.textAlign = 'center';
    g.letterSpacing = '7px';
    g.save();
    g.scale(1.14, 1);
    g.fillText('RONALDO', 3, 166);
    g.restore();
    const nine = new Path2D();
    nine.moveTo(66, 332);
    nine.lineTo(-28, 332);
    nine.quadraticCurveTo(-66, 332, -66, 296);
    nine.lineTo(-66, 256);
    nine.quadraticCurveTo(-66, 218, -28, 218);
    nine.lineTo(28, 218);
    nine.quadraticCurveTo(66, 218, 66, 256);
    nine.lineTo(66, 426);
    nine.quadraticCurveTo(66, 464, 28, 464);
    nine.lineTo(-68, 464);
    g.lineCap = 'butt';
    g.lineJoin = 'round';
    g.strokeStyle = green;
    g.lineWidth = 50;
    g.stroke(nine);
    g.strokeStyle = 'rgba(255,208,18,.9)';
    g.lineWidth = 3;
    g.stroke(nine);
    g.restore();
  }
  return c;
}

// ---- El Cruce: the trophy's face and its foot
export const EDGE = trophy.edge;
const peaks = (g, w, ox, oy, colour) => {
  g.fillStyle = colour;
  g.beginPath();
  trophy.peaks.forEach((p) => poly(g, p, w, -w, ox, oy));
  g.fill('evenodd');
};
const words = (g, w, ox, oy, colour) => {
  g.fillStyle = colour;
  g.beginPath();
  trophy.words.forEach((p) => poly(g, p, w, -w, ox, oy));
  g.fill('evenodd');
};
export const FACE = 0.74; // height of the plate for a width of 1
export function trophyFace() {
  const W = 1536,
    H = Math.round(W * FACE),
    [c, g] = ctx(W, H);
  peaks(g, W, 0, H, '#f4f3ef');
  words(g, W, 0, H, '#f4f3ef');
  g.fillStyle = '#e9e7e0';
  g.font = '700 48px Figtree';
  g.textAlign = 'center';
  g.fillText('BARILOCHE  |  ARGENTINA', W * 0.49, H - W * 0.045);
  return c;
}
export function trophyFoot() {
  const [c, g] = ctx(1536, 300);
  g.fillStyle = '#b9b9b6';
  g.textAlign = 'center';
  g.font = '700 104px Figtree';
  g.fillText('PRIMER PUESTO', 768, 140);
  g.font = '700 58px Figtree';
  g.fillText('DE 30 A 34 AÑOS INCLUSIVE HOMBRES', 768, 232);
  return c;
}

// ---- El Cruce: the finisher's medal. Clear sky, so the wall shows through.
const FLAGS = [
  '#fff #d52b1e #0039a6',
  '#75aadb #fff #75aadb',
  '#fcd116 #003893 #ce1126',
  '#009b3a #fedf00 #009b3a',
  '#0b4ea2 #fff #ce1126',
  '#fff #0038a8 #fff',
  '#d52b1e #fff #d52b1e',
  '#c60b1e #ffc400 #c60b1e',
  '#006847 #fff #ce1126',
  '#75aadb #fff #75aadb',
  '#b22234 #fff #3c3b6e',
  '#002395 #fff #ed2939',
  '#009246 #fff #ce2b37',
  '#000 #dd0000 #ffce00',
  '#006600 #ff0000 #ff0000',
  '#fff #bc002d #fff',
  '#012169 #fff #c8102e',
];
export function cruceMedal() {
  const S = 1024,
    o = S / 2,
    [c, g] = ctx(S);
  const ring = (r1, r2, a, b, f) => {
    g.fillStyle = f;
    g.beginPath();
    g.arc(o, o, r1, a, b);
    g.arc(o, o, r2, b, a, true);
    g.fill();
  };
  // inner plate: everything under the ridge is black, the sky is cut away
  g.save();
  g.beginPath();
  g.arc(o, o, 492, 0, TAU);
  g.clip();
  const w = 900,
    x = o - w / 2 + 4,
    y = o + 338;
  g.fillStyle = '#14161a';
  g.beginPath();
  poly(
    g,
    [[-0.2, 0.4], ...EDGE, [1.2, 0.4], [1.2, -0.5], [-0.2, -0.5]],
    w,
    -w,
    x,
    y,
  );
  g.fill();
  g.strokeStyle = '#c9ccd0';
  g.lineWidth = 9;
  g.beginPath();
  EDGE.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * w, y - b * w));
  g.stroke();
  peaks(g, w, x, y, '#dfe2e5');
  g.translate(o - w * 0.44, y + w * 0.03);
  g.scale(0.89, 0.89);
  words(g, w, 0, 0, '#dfe2e5');
  g.restore();
  g.fillStyle = '#b9bcc0';
  g.fillRect(o - 190, o + 336, 380, 20);
  // the band of flags over the top
  const A = Math.PI * 0.93,
    B = Math.PI * 2.07;
  ring(496, 392, A, B, '#17191d');
  FLAGS.forEach((f, i) => {
    const a = A + ((B - A) * (i + 0.08)) / FLAGS.length,
      b = A + ((B - A) * (i + 0.92)) / FLAGS.length;
    if (i == 8) return;
    f.split(' ').forEach((k, j) => {
      const d = (b - a) / 3;
      ring(488, 438, a + d * j, a + d * (j + 1) + 0.002, k);
    });
  });
  g.fillStyle = '#e8eaec';
  g.font = '600 42px Figtree';
  around(g, 'saucony', o, o, 440, -Math.PI / 2, 1);
  g.font = '500 20px Figtree';
  g.fillStyle = '#a9adb2';
  around(g, 'EDICIÓN 24 BARILOCHE', o, o, 405, Math.PI * 1.22, 1, 3);
  around(g, 'PATAGONIA ARGENTINA', o, o, 405, Math.PI * 1.78, 1, 3);
  ring(512, 490, 0, TAU, '#c4c7cb');
  return c;
}
export function crucePill() {
  const [c, g] = ctx(512, 220);
  g.fillStyle = '#b8bbc0';
  g.fillRect(0, 0, 512, 220);
  g.save();
  g.translate(58, 128);
  g.scale(0.98, 0.98);
  words(g, 440, -14, 82, '#1b1d21');
  g.restore();
  g.fillStyle = '#1b1d21';
  g.font = '700 42px Figtree';
  g.textAlign = 'center';
  g.fillText('EDICIÓN 24', 256, 186);
  return c;
}
export function cruceRibbon() {
  const [c, g] = ctx(128, 1024),
    f = g.createLinearGradient(0, 0, 0, 1024);
  f.addColorStop(0, '#1b63b8');
  f.addColorStop(0.55, '#154a96');
  f.addColorStop(1, '#0f2d66');
  g.fillStyle = f;
  g.fillRect(0, 0, 128, 1024);
  weave(g, 128, 1024);
  g.save();
  g.translate(64, 560);
  g.rotate(-Math.PI / 2);
  words(g, 330, -162, 94, '#eef3fa');
  g.restore();
  return c;
}
const weave = (g, w, h) => {
  g.fillStyle = 'rgba(255,255,255,.05)';
  for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.4);
  g.fillStyle = 'rgba(0,0,0,.22)';
  g.fillRect(0, 0, 4, h);
  g.fillRect(w - 4, 0, 4, h);
};

// ---- Maratona do Rio 2025: a bronze with the harbour's rock in relief
export function rioRelief() {
  const S = 1024,
    o = S / 2,
    [c, g] = ctx(S);
  g.fillStyle = '#b4b4b4';
  g.fillRect(0, 0, S, S);
  g.fillStyle = '#5a5a5a';
  g.beginPath();
  g.arc(o, o, 440, 0, TAU);
  g.fill();
  g.save();
  g.beginPath();
  g.arc(o, o, 432, 0, TAU);
  g.clip();
  // blades that open like a shutter
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.8 + i * 0.125);
    g.save();
    g.translate(o, o - 30);
    g.rotate(a);
    const f = g.createLinearGradient(0, -90, 0, 90);
    f.addColorStop(0, '#6a6a6a');
    f.addColorStop(1, '#d8d8d8');
    g.fillStyle = f;
    g.beginPath();
    g.moveTo(160, -40);
    g.quadraticCurveTo(320, -120, 470, -40);
    g.lineTo(470, 118);
    g.quadraticCurveTo(300, 10, 176, 62);
    g.fill();
    g.restore();
  }
  // crescents on the right
  [
    [430, '#c9c9c9'],
    [352, '#777'],
    [334, '#c0c0c0'],
    [268, '#6b6b6b'],
    [252, '#b6b6b6'],
  ].forEach(([r, f]) => {
    g.fillStyle = f;
    g.beginPath();
    g.arc(
      o + (430 - r) * 0.12,
      o - (430 - r) * 0.1,
      r,
      -Math.PI * 0.5,
      Math.PI * 0.22,
    );
    g.lineTo(o, o);
    g.fill();
  });
  // the hole the ribbon passes through, with the rock standing in it
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = '#000';
  g.beginPath();
  g.arc(o - 6, 268, 158, 0, TAU);
  g.fill();
  g.globalCompositeOperation = 'source-over';
  g.lineWidth = 10;
  g.strokeStyle = '#d8d8d8';
  g.stroke();
  // the rock
  const rock = (p, f, w = 9) => {
    g.beginPath();
    poly(g, p, 1, 1);
    g.fillStyle = f;
    g.fill();
    g.lineWidth = w;
    g.strokeStyle = '#3c3c3c';
    g.stroke();
  };
  rock(
    [
      [60, 720],
      [250, 628],
      [420, 470],
      [560, 700],
      [560, 980],
      [60, 980],
    ],
    '#a2a2a2',
  );
  rock(
    [
      [980, 640],
      [820, 560],
      [640, 540],
      [560, 700],
      [560, 980],
      [980, 980],
    ],
    '#969696',
  );
  rock(
    [
      [330, 560],
      [462, 420],
      [484, 352],
      [530, 334],
      [562, 366],
      [610, 346],
      [668, 356],
      [708, 520],
      [760, 640],
      [330, 700],
    ],
    '#bdbdbd',
  );
  g.restore();
  // RIO 42k
  g.textAlign = 'center';
  g.lineJoin = 'round';
  const cut = (t, x, y, s, f = '#f4f4f4') => {
    g.font = s;
    g.strokeStyle = '#3a3a3a';
    g.lineWidth = 16;
    g.strokeText(t, x, y);
    g.fillStyle = f;
    g.fillText(t, x, y);
  };
  g.save();
  g.scale(1.25, 1);
  cut('R', 298, 766, '800 262px Figtree');
  g.restore();
  g.fillStyle = '#efefef';
  g.beginPath();
  g.arc(684, 672, 106, 0, TAU);
  g.fill();
  g.fillStyle = '#4a4a4a';
  g.font = '800 108px Figtree';
  g.fillText('42k', 694, 710);
  // the runner through the tape
  g.strokeStyle = '#3a3a3a';
  const man = () => {
    g.beginPath();
    g.moveTo(446, 588);
    g.quadraticCurveTo(520, 612, 545, 604);
    g.quadraticCurveTo(580, 612, 650, 580);
    g.moveTo(545, 604);
    g.lineTo(543, 690);
    g.lineTo(560, 756);
    g.moveTo(543, 690);
    g.quadraticCurveTo(516, 720, 536, 752);
    g.stroke();
    g.beginPath();
    g.arc(547, 566, 15, 0, TAU);
    g.stroke();
  };
  g.lineCap = 'round';
  g.lineWidth = 34;
  man();
  g.strokeStyle = '#fff';
  g.lineWidth = 19;
  man();
  g.fillStyle = '#4a4a4a';
  g.font = '700 38px Figtree';
  around(
    g,
    'MARATONA DO RIO 42K  |  CORONA CERO 2025',
    o,
    o,
    474,
    Math.PI / 2,
    -1,
    3,
  );
  g.lineWidth = 12;
  g.strokeStyle = '#dcdcdc';
  g.beginPath();
  g.arc(o, o, 505, 0, TAU);
  g.stroke();
  // cast metal is never quite flat
  const r = rng(8);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},.05)`;
    g.fillRect(r() * S, r() * S, 3, 3);
  }
  return c;
}
/** Bronze over a relief: bright where it is rubbed, dark in the cuts. */
export function bronze(h, lo = [52, 30, 10], hi = [214, 158, 84]) {
  const w = h.width,
    s = h.getContext('2d').getImageData(0, 0, w, w),
    [c, g] = ctx(w);
  for (let i = 0; i < s.data.length; i += 4) {
    const k = Math.pow(s.data[i] / 255, 1.15);
    for (let j = 0; j < 3; j++) s.data[i + j] = lo[j] + (hi[j] - lo[j]) * k;
  }
  g.putImageData(s, 0, 0);
  return c;
}
export function rioRibbon() {
  const [c, g] = ctx(160, 1024);
  g.fillStyle = '#e8291c';
  g.fillRect(0, 0, 160, 1024);
  const band = (y, h, f) => {
    g.fillStyle = f;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(160, y - 150);
    g.lineTo(160, y - 150 + h);
    g.lineTo(0, y + h);
    g.fill();
  };
  for (let y = 300; y < 1200; y += 430) {
    band(y, 70, '#1747a6');
    band(y + 70, 34, '#d5e53a');
    band(y + 104, 96, '#f58a1f');
    band(y + 200, 30, '#d5e53a');
    band(y + 230, 60, '#1747a6');
    band(y + 290, 40, '#d5e53a');
  }
  g.strokeStyle = '#fff';
  g.lineWidth = 7;
  for (const y of [60, 170]) {
    g.beginPath();
    g.moveTo(26, y);
    g.lineTo(134, y);
    g.lineTo(80, y + 78);
    g.closePath();
    g.stroke();
  }
  weave(g, 160, 1024);
  return c;
}

// ---- Strava, 2023 to 2026
export const YEARS = {
  // hours and active days, month by month. 2024 and 2026 are printed on Strava's Year in Sport; 2025 is measured from
  // its line (only May is labelled, the twelve add up to its 672); 2023 is added up from the
  // activities themselves, because there was no Year in Sport to copy.
  2023: {
    hours: 561,
    days: 332,
    active: [27, 22, 28, 26, 28, 29, 31, 28, 28, 30, 29, 26],
    months: [44, 33, 53, 52, 49, 55, 58, 46, 48, 44, 46, 33],
  },
  2024: {
    hours: 507,
    days: 337,
    active: [29, 28, 30, 30, 30, 28, 29, 30, 28, 29, 29, 17],
    months: [43, 41, 42, 41, 40, 35, 41, 44, 42, 51, 55, 32],
  },
  2025: {
    hours: 672,
    days: 347,
    active: [30, 28, 28, 30, 30, 30, 30, 30, 29, 28, 28, 26],
    months: [58, 53, 56, 62, 66, 46, 62, 60, 58, 49, 51, 51],
  },
  2026: {
    hours: 684,
    days: 333,
    active: [30, 26, 28, 28, 30, 29, 28, 28, 29, 27, 26, 24],
    months: [62, 53, 52, 51, 57, 59, 69, 57, 59, 54, 55, 50],
  },
};
/** A gold record: one track a month, as wide as its hours. */
export function goldDisc(year) {
  const S = 768,
    o = S / 2,
    [h, g] = ctx(S),
    { hours, days, active, months: m } = YEARS[year],
    // every record has the same scale, so a bigger year fills more of its disc
    all = Math.max(
      ...Object.values(YEARS).map((y) => y.months.reduce((a, b) => a + b, 0)),
    ),
    R0 = 350,
    R1 = 176;
  g.fillStyle = '#909090';
  g.fillRect(0, 0, S, S);
  let r = R0;
  for (const v of m) {
    const w = ((R0 - R1) * v) / all;
    for (let q = r - 5; q > r - w + 4; q -= 4.2) {
      g.strokeStyle = '#dcdcdc';
      g.lineWidth = 1.9;
      g.beginPath();
      g.arc(o, o, q, 0, TAU);
      g.stroke();
    }
    g.strokeStyle = '#444';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(o, o, r - w, 0, TAU);
    g.stroke();
    r -= w;
  }
  // the rim is the year itself: a mark for every active day, a gap for every day off
  const len = active.map((_, i) => new Date(year, i + 1, 0).getDate()),
    whole = len.reduce((a, b) => a + b, 0);
  g.fillStyle = '#4a4a4a';
  g.beginPath();
  g.arc(o, o, 384, 0, TAU);
  g.arc(o, o, 355, 0, TAU, true);
  g.fill();
  g.strokeStyle = '#fff';
  g.lineWidth = 4;
  let day = 0;
  active.forEach((n, i) => {
    for (let d = 0; d < n; d++) {
      const a = ((day + d + 0.5) / whole) * TAU - TAU / 4;
      g.beginPath();
      g.moveTo(o + Math.cos(a) * 360, o + Math.sin(a) * 360);
      g.lineTo(o + Math.cos(a) * 378, o + Math.sin(a) * 378);
      g.stroke();
    }
    day += len[i];
  });
  const [c, p] = ctx(S),
    f = p.createConicGradient(0.6, o, o);
  for (let i = 0; i <= 8; i++)
    f.addColorStop(i / 8, i % 2 ? '#fff0b4' : '#c98f2c');
  p.fillStyle = f;
  p.fillRect(0, 0, S, S);
  p.globalAlpha = 0.5;
  p.globalCompositeOperation = 'multiply';
  p.drawImage(h, 0, 0);
  p.globalAlpha = 1;
  p.globalCompositeOperation = 'source-over';
  p.fillStyle = '#17494b';
  p.beginPath();
  p.arc(o, o, 154, 0, TAU);
  p.fill();
  p.fillStyle = '#f9dccb';
  p.textAlign = 'center';
  p.font = '84px Gloock';
  p.fillText(String(year), o, o - 36);
  p.font = '700 44px Figtree';
  p.fillText(`${hours} hours`, o, o + 60);
  p.fillText(`${days} days`, o, o + 112);
  p.fillStyle = '#0d2b2d';
  p.beginPath();
  p.arc(o, o + 4, 11, 0, TAU);
  p.fill();
  return [c, h];
}
export function goldPlate() {
  const [c, g] = ctx(1280, 230);
  g.fillStyle = '#d9b266';
  g.fillRect(0, 0, 1280, 230);
  g.fillStyle = '#2a1c08';
  g.textAlign = 'center';
  [
    ['Top 1% in hours logged', 'Intensity'],
    ['Top 1% in days active', 'Consistency'],
  ].forEach(([claim, word], i) => {
    const x = 325 + i * 630;
    g.font = '66px Gloock';
    g.fillText(word, x, 88);
    g.font = '600 44px Figtree';
    g.fillText(claim, x, 146);
  });
  g.fillRect(639, 40, 2, 112);
  g.font = '500 32px Figtree';
  g.fillText('Strava, 2023 to 2026', 640, 202);
  return c;
}
/** The poster: twelve ridges, one a month, each as high as its hours. */
export function hoursPoster() {
  const W = 1000,
    H = 1400,
    [c, g] = ctx(W, H),
    m = YEARS[2026].months;
  g.fillStyle = '#f6d9b8';
  g.fillRect(0, 0, W, H);
  // four suns, one a year; this year's is up
  g.fillStyle = '#e4572e';
  g.beginPath();
  g.arc(640, 560, 215, 0, TAU);
  g.fill();
  g.fillStyle = '#f2a65a';
  [2023, 2024, 2025].forEach((y, i) => {
    g.beginPath();
    g.arc(118 + i * 92, 346, 40 * Math.sqrt(YEARS[y].hours / 684), 0, TAU);
    g.fill();
  });
  const inks = [
      '#f0a35e',
      '#e5803f',
      '#c95a3a',
      '#93414a',
      '#5b3557',
      '#2f3556',
      '#1d4a55',
      '#17494b',
      '#123c3f',
      '#0f3134',
      '#0b2629',
      '#081c1f',
    ],
    r = rng(12);
  m.forEach((v, i) => {
    const base = 640 + i * 52,
      top = 40 + (v - 48) * 13,
      px = 120 + ((i * 367) % 780);
    g.fillStyle = inks[i];
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 10) {
      const d = Math.abs(x - px) / 330,
        y =
          top * Math.max(0, 1 - d) ** 1.15 +
          (Math.sin(x * 0.011 + i * 2.1) + 1) * 13 +
          r() * 7;
      g.lineTo(x, base - y);
    }
    g.lineTo(W, H);
    g.fill();
  });
  g.fillStyle = '#1b2b2d';
  g.textAlign = 'left';
  g.font = '150px Gloock';
  g.fillText('684 hours', 72, 196);
  g.font = '600 42px Figtree';
  g.fillText('Intensity: top 1% in hours logged', 76, 262);
  g.fillStyle = '#f9dccb';
  g.font = '110px Gloock';
  g.fillText('333 days', 72, 1240);
  g.font = '600 42px Figtree';
  g.fillText('Consistency: top 1% in days active', 76, 1300);
  g.font = '500 30px Figtree';
  g.fillText('Strava 2026, and the three years before it', 76, 1350);
  // screen-print grain
  for (let i = 0; i < 16000; i++) {
    g.fillStyle = `rgba(255,240,220,${r() * 0.09})`;
    g.fillRect(r() * W, r() * H, 2, 2);
  }
  return c;
}
/** A football: twelve pentagons, twenty hexagons, stitched where they meet. */
export function football() {
  const W = 1024,
    H = 512,
    [c, g] = ctx(W, H),
    o = g.createImageData(W, H),
    f = (1 + Math.sqrt(5)) / 2,
    P = [],
    n = (v) => {
      const l = Math.hypot(...v);
      return v.map((x) => x / l);
    };
  for (const a of [-1, 1])
    for (const b of [-f, f]) P.push(n([0, a, b]), n([a, b, 0]), n([b, 0, a]));
  const X = [];
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      for (const d of [-1, 1]) X.push(n([a, b, d]));
      X.push(n([a / f, 0, b * f]), n([0, a * f, b / f]), n([a * f, b / f, 0]));
    }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const t = ((y + 0.5) / H) * Math.PI,
        p = (x / W) * TAU,
        v = [
          -Math.cos(p) * Math.sin(t),
          Math.cos(t),
          Math.sin(p) * Math.sin(t),
        ];
      let a = -1,
        b = -1,
        five = false;
      const test = (q, w, is) => {
        const d = q[0] * v[0] + q[1] * v[1] + q[2] * v[2] + w;
        if (d > a) {
          b = a;
          a = d;
          five = is;
        } else if (d > b) b = d;
      };
      P.forEach((q) => test(q, 0, true));
      X.forEach((q) => test(q, 0.035, false));
      const s = a - b < 0.012 ? 0.62 : 1,
        i = (y * W + x) * 4,
        k = five ? [22, 78, 58] : [246, 241, 230];
      for (let j = 0; j < 3; j++) o.data[i + j] = k[j] * s;
      o.data[i + 3] = 255;
    }
  g.putImageData(o, 0, 0);
  return c;
}
