// Everything drawn on a flat surface: record sleeves, book spines, covers, wood, rug.
export const rng = (s) => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const hash = (s) =>
  [...s].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 7);
export const cv = (w, h = w) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
export function wrap(g, text, max) {
  const out = [];
  let l = '';
  for (const w of text.split(' ')) {
    if (g.measureText(l + ' ' + w).width > max && l) {
      out.push(l);
      l = w;
    } else l = l ? l + ' ' + w : w;
  }
  out.push(l);
  return out;
}
function grain(g, w, h, a = 0.05, r = rng(4)) {
  for (let i = 0; i < (w * h) / 90; i++) {
    g.fillStyle =
      r() > 0.5 ? `rgba(0,0,0,${a * r()})` : `rgba(255,255,255,${a * r()})`;
    g.fillRect(r() * w, r() * h, 2, 2);
  }
}
function wear(g, w, r) {
  g.strokeStyle = 'rgba(255,246,225,.16)';
  g.lineWidth = 2;
  for (let k = 0; k < 2; k++) {
    g.beginPath();
    g.arc(w / 2, w / 2, w * 0.455 + k * 3, r() * 6, r() * 6 + 3.4);
    g.stroke();
  }
  g.strokeStyle = 'rgba(255,250,235,.35)';
  g.lineWidth = 5;
  g.strokeRect(1, 1, w - 2, w - 2);
}
let FACE = '"Gloock"',
  WT = 400;
export const setFace = (f, w) => {
  FACE = `"${f}"`;
  WT = w;
};
export const face = (f) =>
  f
    .replace(/^(\d+(?:\.\d+)?)px Caprasimo/, (m, z) => `${WT} ${z}px ${FACE}`)
    .replace('{} Caprasimo', `${WT} {} ${FACE}`);
const T = (g, s, x, y, f, c, al = 'left') => {
  if (f.includes('Caprasimo')) {
    const z = parseFloat(f);
    g.font = f = face(f);
    const lim = REF[s] ?? 1e9,
      w = g.measureText(s).width;
    if (w > lim) g.font = face(`${(z * lim) / w}px Caprasimo`);
  } else g.font = f;
  g.fillStyle = c;
  g.textAlign = al;
  g.textBaseline = 'alphabetic';
  g.fillText(s, x, y);
};
const S = 1024;
// widest each line may run on its sleeve
const REF = {
  'Does the right': 640,
  'tail require a': 640,
  'different lens?': 640,
  'Holding two ideas': 900,
  'in tension': 560,
  Drawing: 560,
  Everyone: 480,
  'needs a': 420,
  Johnny: 450,
  '?': 640,
  Questions: 820,
  'Costco and framing': 900,
  Ramp: 560,
  Paris: 560,
};
const covers = {
  'legibility-at-scale'(g) {
    g.fillStyle = '#f3ead6';
    g.fillRect(0, 0, S, S);
    const rows = [
      ['LEG', 330],
      ['IBILITY', 206],
      ['AT SCALE', 148],
      ['WHY HIRING', 84],
      ['IS BROKEN', 50],
      ['candidates and companies', 26],
    ];
    let y = 70;
    rows.forEach(([t, s], i) => {
      y += s * 0.86;
      g.filter = i > 2 ? `blur(${(i - 2) * 1.6}px)` : 'none';
      g.font = `500 ${s}px Oswald`;
      const w = g.measureText(t).width,
        k = Math.min(1.35, 880 / w);
      g.save();
      g.translate(S / 2, y);
      g.scale(i < 3 ? k : 1, 1);
      T(
        g,
        t,
        0,
        0,
        `500 ${s}px Oswald`,
        i == 1 ? '#c8391f' : '#1c1512',
        'center',
      );
      g.restore();
      y += 20;
    });
    g.filter = 'none';
  },
  'does-the-right-tail-require-a-different-lens'(g) {
    const b = g.createLinearGradient(0, 0, 0, S);
    b.addColorStop(0, '#2a1449');
    b.addColorStop(1, '#5b1f5f');
    g.fillStyle = b;
    g.fillRect(0, 0, S, S);
    for (let k = 0; k < 19; k++) {
      const y0 = 470 + k * 28;
      g.beginPath();
      g.moveTo(-20, y0);
      for (let x = 0; x <= S + 20; x += 8) {
        const u = x / S;
        const p =
          Math.exp(-((u - 0.24) ** 2) / (u < 0.24 ? 0.006 : 0.012 + u * 0.05)) *
            (330 - k * 9) +
          Math.exp(-((u - 0.86) ** 2) / 0.0016) * (k * 7);
        g.lineTo(x, y0 - p);
      }
      g.lineTo(S + 20, S + 40);
      g.lineTo(-20, S + 40);
      g.fillStyle = `hsl(${330 + k * 4},${62 + k}%,${17 + k * 2.6}%)`;
      g.fill();
      g.strokeStyle = k == 9 ? '#ffe9a8' : '#ff9d5c';
      g.lineWidth = k == 9 ? 6 : 2.5;
      g.stroke();
    }
    ['Does the right', 'tail require a', 'different lens?'].forEach((t, i) =>
      T(g, t, 962, 118 + i * 78, '76px Caprasimo', '#ffe9c9', 'right'),
    );
  },
  'holding-two-ideas-in-tension'(g) {
    g.fillStyle = '#f4d9c4';
    g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = '#f0614f';
    g.beginPath();
    g.arc(372, 560, 300, 0, 7);
    g.fill();
    g.fillStyle = '#2f9c95';
    g.beginPath();
    g.arc(652, 560, 300, 0, 7);
    g.fill();
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = '#241812';
    g.lineWidth = 5;
    g.beginPath();
    for (let i = 0; i <= 44; i++) {
      const x = 372 + (i * 280) / 44;
      g.lineTo(x, 560 + (i % 2 ? 26 : -26) * (i > 3 && i < 41));
    }
    g.stroke();
    T(
      g,
      'Holding two ideas',
      S / 2,
      132,
      '94px Caprasimo',
      '#241812',
      'center',
    );
    T(g, 'in tension', S / 2, 962, '94px Caprasimo', '#241812', 'center');
  },
  'drawing-and-the-art-of-letting-go'(g) {
    const r = rng(8);
    g.fillStyle = '#efe7d5';
    g.fillRect(0, 0, S, S);
    g.lineCap = 'round';
    for (let k = 0; k < 30; k++) {
      g.strokeStyle = `rgba(38,36,48,${0.12 + k / 80})`;
      g.lineWidth = 1.5 + r() * 3;
      const ox = (r() - 0.5) * (90 - k * 2.6),
        oy = (r() - 0.5) * (90 - k * 2.6),
        R = 300 + (r() - 0.5) * (70 - k * 2),
        e = 0.93 + r() * 0.14,
        a = r() * 6;
      g.beginPath();
      g.ellipse(512 + ox, 570 + oy, R, R * e, a, 0, 5.6 + r());
      g.stroke();
    }
    T(g, 'Drawing', 70, 140, '118px Caprasimo', '#262430');
    T(
      g,
      'and the art of letting go',
      72,
      204,
      'italic 48px "Libre Caslon Text"',
      '#262430',
    );
  },
  'everyone-needs-a-johnny'(g) {
    for (let i = 0; i < 16; i++) {
      const x = i * 64,
        b = g.createLinearGradient(x, 0, x + 64, 0);
      b.addColorStop(0, '#6b0f14');
      b.addColorStop(0.45, '#d2342a');
      b.addColorStop(1, '#7a1216');
      g.fillStyle = b;
      g.fillRect(x, 0, 65, S);
    }
    const l = g.createRadialGradient(512, 520, 40, 512, 520, 400);
    l.addColorStop(0, '#fff3c4');
    l.addColorStop(0.86, '#ffd873');
    l.addColorStop(0.9, '#ffd87322');
    l.addColorStop(1, '#ffd87300');
    g.fillStyle = l;
    g.fillRect(0, 0, S, S);
    ['Everyone', 'needs a', 'Johnny'].forEach((t, i) =>
      T(
        g,
        t,
        512,
        440 + i * (i == 2 ? 132 : 108),
        `${i == 2 ? 138 : 96}px Caprasimo`,
        '#3a0b0c',
        'center',
      ),
    );
    T(
      g,
      'in their life',
      512,
      800,
      'italic 44px "Libre Caslon Text"',
      '#ffe9c0',
      'center',
    );
  },
  questions(g) {
    g.fillStyle = '#f5b82e';
    g.fillRect(0, 0, S, S);
    g.save();
    g.translate(600, 985);
    g.rotate(-0.09);
    T(g, '?', 0, 0, '1010px Caprasimo', '#1d1712', 'center');
    g.restore();
    T(g, 'Questions', 60, 150, '112px Caprasimo', '#1d1712');
  },
  'costco-and-framing'(g) {
    g.fillStyle = '#d9e4e6';
    g.fillRect(0, 0, S, S);
    const q = (x, y, a, p) => {
      const w = 92,
        h = 53;
      const f = (c, pts) => {
        g.fillStyle = c;
        g.beginPath();
        pts.forEach(([u, v]) => g.lineTo(x + u, y + v));
        g.fill();
      };
      f(p[0], [
        [0, -h],
        [w, 0],
        [0, h],
        [-w, 0],
      ]);
      f(p[1], [
        [-w, 0],
        [0, h],
        [0, h + 104],
        [-w, 104],
      ]);
      f(p[2], [
        [w, 0],
        [0, h],
        [0, h + 104],
        [w, 104],
      ]);
    };
    const P = [
      ['#f0564a', '#b82a25', '#d63b33'],
      ['#2f6fb4', '#184a80', '#225b9b'],
      ['#e8c08c', '#b88a54', '#d1a56d'],
    ];
    for (let z = 0; z < 4; z++)
      for (let i = 0; i < 4 - z; i++)
        for (let j = 0; j < 4 - z; j++) {
          q(
            512 + (i - j) * 94,
            520 + (i + j) * 54 - z * 106 + z * 54,
            0,
            P[(i * 2 + j + z) % 3],
          );
        }
    T(g, 'Costco and framing', 512, 128, '88px Caprasimo', '#132b45', 'center');
  },
  'ramp-developing-the-ess-business-model'(g) {
    g.fillStyle = '#14392f';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 11; i++) {
      g.beginPath();
      g.arc(90, 934, 120 + i * 82, -Math.PI / 2, 0);
      g.lineWidth = 52;
      g.strokeStyle = ['#e9ff70', '#f7f3df', '#7ccf9b'][i % 3];
      g.globalAlpha = 1 - i * 0.045;
      g.stroke();
    }
    g.globalAlpha = 1;
    g.fillStyle = '#14392f';
    g.fillRect(0, 0, S, 236);
    T(g, 'Ramp', 64, 150, '150px Caprasimo', '#f7f3df');
    T(
      g,
      'developing the ESS business model',
      68,
      206,
      '500 40px Figtree',
      '#e9ff70',
    );
  },
  paris(g) {
    const b = g.createLinearGradient(0, 0, 0, S);
    b.addColorStop(0, '#1f2f5c');
    b.addColorStop(0.62, '#b9718a');
    b.addColorStop(1, '#f3b27a');
    g.fillStyle = b;
    g.fillRect(0, 0, S, S);
    g.fillStyle = '#ffe7bd';
    g.beginPath();
    g.arc(720, 300, 92, 0, 7);
    g.fill();
    g.fillStyle = '#1b1730';
    const X = (y) => 8 + 250 * Math.pow((y - 180) / 760, 2.5);
    g.beginPath();
    for (let y = 180; y <= 940; y += 10) g.lineTo(400 - X(y), y);
    for (let y = 940; y >= 180; y -= 10) g.lineTo(400 + X(y), y);
    g.fill();
    g.globalCompositeOperation = 'source-atop';
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = b;
    g.beginPath();
    g.arc(400, 960, 150, Math.PI, 0);
    g.lineTo(550, 1024);
    g.lineTo(250, 1024);
    g.fill();
    g.strokeStyle = '#e79a83';
    g.lineWidth = 3;
    for (let i = 0; i < 26; i++) {
      const y = 230 + i * 27,
        x = X(y) - 6,
        y2 = y + 27,
        x2 = X(y2) - 6;
      if (y2 > 800) break;
      g.beginPath();
      g.moveTo(400 - x, y);
      g.lineTo(400 + x2, y2);
      g.moveTo(400 + x, y);
      g.lineTo(400 - x2, y2);
      g.stroke();
    }
    g.fillStyle = '#1b1730';
    for (const y of [560, 772])
      g.fillRect(400 - X(y) - 22, y, X(y) * 2 + 44, 22);
    T(g, 'Paris', 960, 950, '190px Caprasimo', '#fff1da', 'right');
  },
};
// an essay without its own drawing gets a plain sleeve in the colours of its theme
const THEMES = {
  markets: ['#8b2f3c', '#ffd3a1'],
  people: ['#1f5a55', '#f6e2c0'],
  making: ['#c98a2b', '#2a1a10'],
};
const plain = (e) => (g) => {
  const [bg, fg] = THEMES[e.theme] ?? ['#30435f', '#f7d48a'],
    r = rng(hash(e.id));
  g.fillStyle = bg;
  g.fillRect(0, 0, S, S);
  g.strokeStyle = fg;
  g.lineWidth = 7;
  const x = 300 + r() * 424,
    y = 690 + r() * 120;
  for (let i = 0; i < 9; i++) {
    g.globalAlpha = 0.95 - i * 0.08;
    g.beginPath();
    g.arc(x, y, 50 + i * 44, 0, 7);
    g.stroke();
  }
  g.globalAlpha = 1;
  g.fillStyle = bg;
  g.fillRect(0, 0, S, 360);
  let z = 112,
    l;
  for (; z > 48; z -= 4) {
    g.font = face(`${z}px Caprasimo`);
    l = wrap(g, e.title, 900);
    if (
      l.length <= 3 &&
      Math.max(...l.map((t) => g.measureText(t).width)) <= 900
    )
      break;
  }
  l.slice(0, 3).forEach((t, i) =>
    T(g, t, 62, 62 + z * (i + 0.8) * 1.05, `${z}px Caprasimo`, fg),
  );
};
export const labelOf = (e) =>
  labelColor[e.id] ?? THEMES[e.theme]?.[0] ?? '#30435f';
export function sleeve(e) {
  const [c, g] = cv(S);
  (covers[e.id] ?? plain(e))(g);
  grain(g, S, S, 0.05);
  wear(g, S, rng(hash(e.id)));
  return c;
}
export const labelColor = {
  'legibility-at-scale': '#c8391f',
  'does-the-right-tail-require-a-different-lens': '#ff9d5c',
  'holding-two-ideas-in-tension': '#2f9c95',
  'drawing-and-the-art-of-letting-go': '#efe7d5',
  'everyone-needs-a-johnny': '#d2342a',
  questions: '#f5b82e',
  'costco-and-framing': '#2f6fb4',
  'ramp-developing-the-ess-business-model': '#7ccf9b',
  paris: '#b9718a',
};
// Spines -------------------------------------------------------------------
const PAL = [
  ['#f2e8d5', '#2a1d15'],
  ['#efe3cb', '#8e2f1f'],
  ['#1f1a18', '#e9d9b4'],
  ['#241f26', '#f1e7d2'],
  ['#7c1f1c', '#f3dcae'],
  ['#a23a22', '#fbeed4'],
  ['#1f3b4d', '#f0e3c4'],
  ['#2c5a63', '#f5ead0'],
  ['#d9963a', '#2a1a10'],
  ['#e4c07a', '#33210f'],
  ['#3d4a2c', '#efe4c2'],
  ['#5c6b3f', '#f8efd6'],
  ['#c9b9a0', '#2b2019'],
  ['#8a5a3b', '#faeccd'],
  ['#d9d2c5', '#1d3a52'],
  ['#b5472f', '#ffeccb'],
  ['#30435f', '#f7d48a'],
  ['#54283b', '#f2d9c4'],
  ['#e9ddd0', '#5a2636'],
  ['#88a5a2', '#1c2726'],
];
const FONTS = [
  '500 {} Oswald',
  '600 {} "Archivo Narrow"',
  '{} "Libre Caslon Text"',
  '700 {} Figtree',
  '{} Caprasimo',
];
export const CELL = [96, 768];
export function spineAtlas(books) {
  const cols = 42,
    rows = Math.ceil((books.length + 1) / cols),
    [W, H] = CELL,
    [c, g] = cv(4096, rows * H);
  const uv = [];
  books.forEach((b, i) => {
    const r = rng(hash(b.t + b.a)),
      x = (i % cols) * W,
      y = ((i / cols) | 0) * H,
      [bg, fg] = PAL[(r() * PAL.length) | 0];
    b.col = bg;
    b.ink = fg;
    g.save();
    g.beginPath();
    g.rect(x, y, W, H);
    g.clip();
    g.fillStyle = bg;
    g.fillRect(x, y, W, H);
    const st = (r() * 5) | 0;
    g.fillStyle = fg;
    if (st == 0) {
      g.fillRect(x, y + 34, W, 4);
      g.fillRect(x, y + 46, W, 2);
      g.fillRect(x, y + H - 90, W, 4);
    }
    if (st == 1) {
      g.globalAlpha = 0.9;
      g.fillRect(x, y, W, 96);
      g.globalAlpha = 1;
    }
    if (st == 2) {
      g.beginPath();
      g.arc(x + W / 2, y + H - 62, 20, 0, 7);
      g.fill();
    }
    if (st == 3) {
      g.fillRect(x + 12, y + 30, W - 24, 3);
      g.fillRect(x + 12, y + H - 60, W - 24, 3);
    }
    if (st == 4) {
      g.save();
      g.translate(x + W / 2, y + 56);
      g.rotate(0.785);
      g.fillRect(-15, -15, 30, 30);
      g.restore();
    }
    const top = st == 1 ? 116 : 86,
      room = H - top - (st == 0 || st == 2 ? 112 : 78),
      f = face(FONTS[(r() * FONTS.length) | 0]);
    let s = 60,
      lines;
    const auth = b.a.split(',')[0].split(' ').pop();
    for (; s > 20; s -= 2) {
      g.font = f.replace('{}', s + 'px');
      const tw = g.measureText(b.t).width;
      const aw =
        ((g.font = `500 ${Math.min(26, s * 0.7)}px Figtree`),
        g.measureText(auth).width) + 28;
      g.font = f.replace('{}', s + 'px');
      if (tw + aw <= room) {
        lines = [b.t];
        break;
      }
      if (s <= 38) {
        lines = wrap(g, b.t, room - aw);
        if (
          lines.length <= 2 &&
          Math.max(...lines.map((l) => g.measureText(l).width)) + aw <= room
        )
          break;
      }
    }
    lines ??= [b.t];
    g.translate(x + W / 2, y + top);
    g.rotate(Math.PI / 2);
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = fg;
    lines
      .slice(0, 2)
      .forEach((l, k) =>
        g.fillText(l, 0, lines.length > 1 ? (k - 0.5) * s * 1.02 : 0),
      );
    g.font = `500 ${Math.min(26, s * 0.7)}px Figtree`;
    g.textAlign = 'right';
    g.fillText(auth, room + (st == 0 ? 0 : 14), 0);
    g.restore();
    const sh = g.createLinearGradient(x, 0, x + W, 0);
    sh.addColorStop(0, 'rgba(0,0,0,.34)');
    sh.addColorStop(0.16, 'rgba(255,255,255,.12)');
    sh.addColorStop(0.6, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(0,0,0,.38)');
    g.fillStyle = sh;
    g.fillRect(x, y, W, H);
    uv.push([x / 4096, 1 - (y + H) / (rows * H), W / 4096, H / (rows * H)]);
  });
  const n = books.length,
    x = (n % cols) * W,
    y = ((n / cols) | 0) * H;
  g.fillStyle = '#e9dcc0';
  g.fillRect(x, y, W, H);
  for (let k = 0; k < W; k += 2) {
    g.fillStyle = k % 4 ? '#d8c8a6' : '#efe5cd';
    g.fillRect(x + k, y, 1.4, H);
  }
  return {
    canvas: c,
    uv,
    page: [
      (x + 4) / 4096,
      1 - (y + H - 4) / (rows * H),
      (W - 8) / 4096,
      (H - 8) / (rows * H),
    ],
  };
}
export function cover(b) {
  const [c, g] = cv(640, 960),
    r = rng(hash(b.t + b.a)),
    bg = b.col,
    fg = b.ink;
  g.fillStyle = bg;
  g.fillRect(0, 0, 640, 960);
  g.fillStyle = fg;
  g.strokeStyle = fg;
  const k = [
    'fiction',
    'history',
    'business',
    'life',
    'craft',
    'science',
  ].indexOf(b.s);
  g.save();
  g.translate(320, 610);
  g.globalAlpha = 0.94;
  if (k == 0) {
    g.beginPath();
    g.arc(0, -20, 150, 0, 7);
    g.fill();
    g.fillStyle = bg;
    g.beginPath();
    g.arc(60 + r() * 50, -60, 128, 0, 7);
    g.fill();
  }
  if (k == 1) {
    for (let i = 0; i < 5; i++) g.fillRect(-190 + i * 84, -160, 46, 300);
    g.fillRect(-220, -190, 440, 22);
    g.fillRect(-220, 148, 440, 22);
  }
  if (k == 2) {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const h = 60 + i * 42 * (0.8 + r() * 0.4);
      g.fillRect(-200 + i * 70, 150 - h, 50, h);
    }
  }
  if (k == 3) {
    g.lineWidth = 9;
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.arc(0, 130, 34 + i * 36, Math.PI, 0);
      g.stroke();
    }
  }
  if (k == 4) {
    g.rotate(0.6);
    g.fillRect(-26, -190, 52, 280);
    g.beginPath();
    g.moveTo(-26, 100);
    g.lineTo(26, 100);
    g.lineTo(0, 170);
    g.fill();
  }
  if (k == 5) {
    g.lineWidth = 8;
    for (let i = 0; i < 3; i++) {
      g.save();
      g.rotate((i * Math.PI) / 3);
      g.beginPath();
      g.ellipse(0, 0, 190, 66, 0, 0, 7);
      g.stroke();
      g.restore();
    }
    g.beginPath();
    g.arc(0, 0, 24, 0, 7);
    g.fill();
  }
  g.restore();
  g.fillStyle = fg;
  g.textBaseline = 'alphabetic';
  let s = 86;
  for (; s > 34; s -= 4) {
    g.font = face(`${s}px Caprasimo`);
    const l = wrap(g, b.t, 540);
    if (
      l.length * s * 1.02 < 300 &&
      Math.max(...l.map((t) => g.measureText(t).width)) <= 544
    )
      break;
  }
  wrap(g, b.t, 540).forEach((t, i) =>
    g.fillText(t, 50, 56 + s * (i + 0.8) * 1.02),
  );
  g.font = '500 34px Figtree';
  wrap(g, b.a, 540)
    .slice(0, 2)
    .forEach((t, i, a) => g.fillText(t, 50, 908 - (a.length - 1 - i) * 40));
  grain(g, 640, 960, 0.05);
  return c;
}
// Materials ----------------------------------------------------------------
export function wood(w, h, base, dark, seed, lines = 240) {
  const [c, g] = cv(w, h),
    r = rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < lines; i++) {
    const y = r() * h,
      a = r() * 0.24,
      amp = 4 + r() * 12,
      f = 0.002 + r() * 0.004,
      p = r() * 9;
    g.strokeStyle = r() > 0.35 ? dark : '#ffe2ad';
    g.globalAlpha = a * (r() > 0.35 ? 1 : 0.5);
    g.lineWidth = 0.6 + r() * 3.4;
    g.beginPath();
    for (let x = 0; x <= w; x += 24)
      g.lineTo(
        x,
        y + Math.sin(x * f + p) * amp + Math.sin(x * f * 3.1 + p) * amp * 0.25,
      );
    g.stroke();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < (w * h) / 70; i++) {
    g.fillStyle = `rgba(40,18,6,${r() * 0.12})`;
    g.fillRect(r() * w, r() * h, 4 + r() * 14, 1);
  }
  return c;
}
export function plaster() {
  const [c, g] = cv(1024),
    r = rng(3);
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2600; i++) {
    const v = r() > 0.5 ? 255 : 0;
    g.fillStyle = `rgba(${v},${v},${v},${r() * 0.05})`;
    g.beginPath();
    g.ellipse(
      r() * 1024,
      r() * 1024,
      8 + r() * 70,
      3 + r() * 22,
      r() * 3,
      0,
      7,
    );
    g.fill();
  }
  for (let i = 0; i < 26000; i++) {
    const v = (r() * 255) | 0;
    g.fillStyle = `rgba(${v},${v},${v},.09)`;
    g.fillRect(r() * 1024, r() * 1024, 2, 2);
  }
  return c;
}
export function vinyl(col, title) {
  const [c, g] = cv(1024);
  g.fillStyle = '#0c0b0c';
  g.beginPath();
  g.arc(512, 512, 512, 0, 7);
  g.fill();
  for (let R = 186; R < 500; R += 1.7) {
    g.strokeStyle = `rgba(255,255,255,${0.018 + 0.045 * Math.abs(Math.sin(R * R * 0.013))})`;
    g.lineWidth = 1;
    g.beginPath();
    g.arc(512, 512, R, 0, 7);
    g.stroke();
  }
  for (const R of [252, 331, 405]) {
    g.strokeStyle = '#000';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(512, 512, R, 0, 7);
    g.stroke();
  }
  const a = g.createConicGradient(0.6, 512, 512);
  [0, 0.08, 0.16, 0.5, 0.58, 0.66, 1].forEach((s, i) =>
    a.addColorStop(
      s,
      i == 1 || i == 4 ? 'rgba(255,240,215,.26)' : 'rgba(255,240,215,0)',
    ),
  );
  g.fillStyle = a;
  g.beginPath();
  g.arc(512, 512, 500, 0, 7);
  g.fill();
  g.fillStyle = col;
  g.beginPath();
  g.arc(512, 512, 172, 0, 7);
  g.fill();
  g.fillStyle = '#1d1410';
  g.font = face('36px Caprasimo');
  g.textAlign = 'center';
  wrap(g, title, 250)
    .slice(0, 3)
    .forEach((t, i) => g.fillText(t, 512, 420 + i * 38));
  g.font = '500 22px Figtree';
  g.fillText('Clemente Lacerda', 512, 628);
  g.fillStyle = '#d9d0c0';
  g.beginPath();
  g.arc(512, 512, 12, 0, 7);
  g.fill();
  return c;
}

export function lettering(lines, color) {
  const [c, g] = cv(2048, lines.length > 1 ? 640 : 320);
  g.fillStyle = color;
  g.textBaseline = 'alphabetic';
  let z = 300;
  for (; z > 60; z -= 4) {
    g.font = face(`${z}px Caprasimo`);
    if (Math.max(...lines.map((l) => g.measureText(l).width)) < 2020) break;
  }
  lines.forEach((l, i) => g.fillText(l, 8, z * 0.86 + i * z * 0.98));
  return {
    c,
    h: Math.min(c.height, z * (1.12 + (lines.length - 1) * 0.98)),
    // how the letters stand, for whoever writes them by hand
    set: {
      g,
      z,
      lines: lines.map((text, i) => ({
        text,
        x: 8,
        y: z * 0.86 + i * z * 0.98,
      })),
    },
  };
}
