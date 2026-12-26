// A typewriter whose parts do the writing: key, typebar, ribbon, ink, carriage, bell, return.
export function mountTypewriter(canvas, under, urls, M, opt) {
  const front = canvas.getContext('2d'),
    rear = under.getContext('2d');
  let g = front;
  const W = 1590,
    H = 1170,
    OX = 188,
    OY = 78; // drawing space, offset from the original art
  const CW = 15,
    COLS = 34,
    LH = 32,
    PX = 625,
    PY = 634,
    LEFT = 338,
    PW = 578; // strike point never moves; the paper does
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
    mix = (a, b, t) => a + (b - a) * t,
    ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const chars = 'qwertyuiopasdfghjkl;zxcvbnm.',
    alias = {
      ',': 'm',
      ':': ';',
      "'": ';',
      '?': '.',
      '!': '.',
      '-': 'p',
      '&': 'p',
      '"': ';',
    };
  const keyOf = (c) => {
    if (c === ' ') return 'space';
    const l = c.normalize('NFD')[0].toLowerCase();
    const i = chars.indexOf(alias[l] || l);
    return i < 0 ? 5 : i;
  };
  // where each bar rests in the basket (left to right), and the segment it is hinged on
  const slots = Array.from({ length: 28 }, (_, i) => {
    const a = mix(-1, 1, i / 27);
    return {
      rx: 627 + a * 186,
      ry: 846 - Math.pow(Math.abs(a), 1.9) * 78,
      hx: 627 + a * 88,
      hy: 768 - Math.pow(Math.abs(a), 2) * 52,
    };
  });
  const slotOf = Array.from({ length: 28 }, (_, k) => {
    const x = k < 28 ? M.keys[k][0] : 625;
    return x;
  }).map((x, k, all) =>
    all
      .map((v, i) => [v, i])
      .sort((p, q) => p[0] - q[0])
      .findIndex((p) => p[1] === k),
  );
  let I = {},
    now = 0,
    q = [],
    bars = [],
    keys = {},
    page = null,
    old = null,
    row = 0,
    col = 0,
    feed = 0,
    feedTo = 0,
    carX = 0,
    carFrom = 0,
    carTo = 0,
    carT = -9,
    carD = 0.04,
    lever = -9,
    spool = 0,
    jolt = 0,
    knob = 0,
    ribbon = -9,
    nextAt = 0,
    raf = 0,
    last = 0,
    dead = false,
    ready = false,
    still = !!opt.still,
    seen = true,
    done = false,
    bellAt = -9,
    sound = null,
    blinkAt = 0;
  const carriageFor = (c) => (COLS / 2 - c - 0.5) * CW;
  const newPage = () => ({
    rows: [],
    y: 0,
    id: Math.random(),
    tilt: 0,
    out: 0,
  });
  // letters are struck, not set: each gets its own weight, lean and baseline
  const rnd = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  let serial = 1;
  const moveCar = (to, d) => {
    carFrom = carX;
    carTo = to;
    carT = now;
    carD = d;
  };

  // ---- sound, only if asked for
  function audio() {
    if (sound) return sound;
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    const x = new A(),
      n = x.createBuffer(1, x.sampleRate * 0.12, x.sampleRate),
      d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++)
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (x.sampleRate * 0.012));
    sound = { x, n, on: false };
    return sound;
  }
  function noise(f, v, r, at) {
    if (!sound || !sound.on) return;
    const { x, n } = sound,
      s = x.createBufferSource(),
      b = x.createBiquadFilter(),
      a = x.createGain();
    s.buffer = n;
    s.playbackRate.value = r * (0.94 + Math.random() * 0.12);
    b.type = 'bandpass';
    b.frequency.value = f;
    b.Q.value = 0.9;
    a.gain.value = v;
    s.connect(b).connect(a).connect(x.destination);
    s.start(x.currentTime + (at || 0));
  }
  function ding() {
    if (!sound || !sound.on) return;
    const { x } = sound;
    [
      [2093, 0.09, 1.3],
      [4410, 0.03, 0.7],
      [5588, 0.015, 0.4],
    ].forEach(([f, v, d]) => {
      const o = x.createOscillator(),
        a = x.createGain();
      o.frequency.value = f;
      a.gain.setValueAtTime(v, x.currentTime);
      a.gain.exponentialRampToValueAtTime(0.0001, x.currentTime + d);
      o.connect(a).connect(x.destination);
      o.start();
      o.stop(x.currentTime + d);
    });
  }
  // ---- what should be on the page (goal) against what has been struck (sent). Typing, deleting and wrapping all come from the difference.
  let goal = [],
    sent = [],
    end = { row: 0, col: 0 },
    timers = [],
    focus = false,
    armed = false;
  const setTimeout0 = (d, f) => timers.push({ at: now + d, f });
  function press(n) {
    const k = keyOf(n.c),
      at = carriageFor(n.col);
    keys[k] = now;
    if (Math.abs(carTo - at) > 1) moveCar(at, 0.045);
    if (n.c === ' ') {
      noise(420, 0.35, 0.6);
      col = n.col + 1;
      setTimeout0(0.04, () => moveCar(carriageFor(n.col + 1), 0.04));
      return;
    }
    if (/[A-Z:?!"&]/.test(n.c)) keys[28] = now;
    bars.push({
      s: slotOf[k],
      t: now,
      c: n.c,
      tone: n.tone,
      row: n.row,
      col: n.col,
      ref: n,
      hit: false,
    });
    col = n.col + 1;
  }
  function wrapReturn(to, auto) {
    lever = now;
    if (auto) ding();
    const quick = page.own ? 0.6 : 1,
      dist = Math.abs(carriageFor(0) - carX),
      run = (0.14 + dist / 1700) * quick;
    col = 0;
    setTimeout0(0.1 * quick, () => {
      row = to;
      feedTo = row * LH;
      knob = now;
      noise(900, 0.4, 0.8);
      moveCar(carriageFor(0), run);
      for (let i = 0; i < 4; i++) noise(1500, 0.12, 1.4, i * 0.03);
    });
    setTimeout0(0.1 * quick + run, () => {
      noise(240, 0.5, 0.5);
      jolt = now;
    });
    return 0.12 * quick + run;
  }
  const same = (a, b) =>
    a.c === b.c && a.row === b.row && a.col === b.col && a.tone === b.tone;
  function pump() {
    for (let guard = 0; guard < 8 && now >= nextAt; guard++) {
      let p = 0;
      while (p < sent.length && p < goal.length && same(sent[p], goal[p])) p++;
      let d;
      if (sent.length > p) {
        if (bars.length) return;
        const x = sent.pop(),
          R = page.rows[x.row];
        if (R) {
          const i = R.findIndex((l) => l.ref === x);
          if (i >= 0) R.splice(i, 1);
        }
        if (row !== x.row) {
          row = x.row;
          feedTo = row * LH;
          knob = now;
        }
        col = x.col;
        moveCar(carriageFor(col), 0.03);
        back = now;
        noise(700, 0.22, 1.2);
        d = sent.length - p > 12 ? 0.004 : 0.026;
      } else if (p < goal.length) {
        const n = goal[p];
        if (n.row !== row) {
          if (bars.length || timers.length) return;
          if (n.row > row)
            d = wrapReturn(n.row, p > 0 && goal[p - 1].c !== '\n');
          else {
            row = n.row;
            feedTo = row * LH;
            d = 0.05;
          }
        } else {
          const left = goal.length - p,
            e = { ...n };
          sent.push(e);
          press(e);
          const q = rnd(serial * 3.7 + p);
          d = page.own
            ? left > 24
              ? 0.014
              : left > 8
                ? 0.026
                : left > 3
                  ? 0.042
                  : 0.052
            : (0.062 +
                q * 0.05 +
                (q > 0.86 ? 0.09 : 0) +
                (/[.,:?]/.test(n.c) ? 0.24 : 0)) /
              (opt.speed || 1);
        }
      } else if (row !== end.row) {
        if (bars.length || timers.length) return;
        if (end.row > row) d = wrapReturn(end.row);
        else {
          row = end.row;
          feedTo = row * LH;
          col = end.col;
          moveCar(carriageFor(col), 0.12);
          d = 0.05;
        }
      } else {
        if (armed && !bars.length) {
          armed = false;
          done = true;
          setTimeout0(0.45, () => {
            if (page.own) return;
            lever = now;
            knob = now;
            feedTo = (row + 1.6) * LH;
            noise(900, 0.4, 0.8);
            moveCar(0, 0.5);
          });
        }
        return;
      }
      nextAt = Math.max(nextAt, now - 0.02) + d;
    }
  }
  // whole words move to the next line; only a word longer than the line is split
  function wrap(text, tone) {
    const G = [];
    let r = 0,
      c = 0;
    const paras = text.split('\n');
    paras.forEach((p, i) => {
      for (const t of p.match(/ +|[^ ]+/g) || []) {
        if (t[0] !== ' ' && c && c + t.length > COLS) {
          r++;
          c = 0;
        }
        for (const x of t) {
          if (x === ' ' && c >= COLS) continue;
          if (c >= COLS) {
            r++;
            c = 0;
          }
          G.push({ c: x, row: r, col: c++, tone });
        }
      }
      if (i < paras.length - 1) {
        r++;
        c = 0;
      }
    });
    return [G, { row: r, col: Math.min(c, COLS - 1) }];
  }
  let back = -9;
  const busyNow = () =>
    sent.length !== goal.length ||
    bars.length ||
    timers.length ||
    row !== end.row;
  function sheetIn(own) {
    timers = [];
    bars = [];
    if (page && page.rows.some((x) => x && x.length) && !still) {
      old = { p: page, feed, x: carX, t: now };
      noise(700, 0.5, 0.35);
    }
    page = newPage();
    page.own = own;
    sent = [];
    row = 0;
    col = 0;
    feed = old ? -60 : 0;
    feedTo = 0;
    knob = now;
    done = false;
  }
  function printAll() {
    bars = [];
    timers = [];
    page.rows = [];
    sent = goal.map((n) => ({ ...n }));
    for (const n of sent)
      if (n.c !== ' ') {
        row = n.row;
        put1(n);
      }
    page.rows.forEach((x) => x && x.forEach((l) => (l.t = -9)));
    row = end.row;
    col = end.col;
    feed = feedTo = (row + (page.own ? 0 : 1.6)) * LH;
    carX = carTo = page.own ? carriageFor(col) : 0;
  }
  const put1 = (n) =>
    (page.rows[n.row] = page.rows[n.row] || []).push({
      c: n.c,
      col: n.col,
      tone: n.tone,
      t: now,
      n: serial++,
      ref: n,
    });
  function load(parts) {
    sheetIn(false);
    goal = [];
    let r = 0;
    for (const p of parts) {
      if (p.text) {
        const [g] = wrap(p.text, p.tone);
        let m = 0;
        g.forEach((n) => {
          m = Math.max(m, n.row);
          goal.push({ ...n, row: n.row + r });
        });
        r += m;
      }
      r++;
    }
    end = { row: r - 1, col: 0 };
    armed = true;
    if (still) printAll();
    else {
      moveCar(carriageFor(0), 0.35);
      nextAt = now + (old ? 0.75 : 0.5);
    }
    kick();
  }
  function text(t) {
    if (!page.own) {
      sheetIn(true);
      moveCar(carriageFor(0), 0.2);
      nextAt = now + (old ? 0.3 : 0.02);
    }
    [goal, end] = wrap(t, 0);
    if (still) printAll();
    else nextAt = Math.max(nextAt, now);
    kick();
  }
  const trail = (b) => {
    // position of a bar's slug, s=0 at rest, 1 on the paper
    const s = slots[b.s];
    return (k) => {
      const cx = mix(s.rx, PX, 0.42),
        cy = mix(s.ry, PY, 0.5) - 26,
        u = 1 - k;
      return [
        u * u * s.rx + 2 * u * k * cx + k * k * PX,
        u * u * s.ry + 2 * u * k * cy + k * k * (PY + 6),
      ];
    };
  };
  const UP = 0.052,
    DOWN = 0.075;
  function barPhase(b) {
    const a = now - b.t;
    if (a < UP) return (a / UP) ** 2.2;
    return Math.max(0, 1 - (a - UP) / DOWN) ** 0.8;
  }
  const INK = opt.inks || ['#1c3a86', '#8b3d4b', '#286861', '#76571c'];
  function drawBar(b, k, alpha) {
    const s = slots[b.s],
      [x, y] = trail(b)(k),
      dx = x - s.hx,
      dy = y - s.hy,
      L = Math.hypot(dx, dy),
      a = Math.atan2(dy, dx);
    g.save();
    g.globalAlpha = alpha;
    g.translate(s.hx, s.hy);
    g.rotate(a);
    const m = g.createLinearGradient(0, -5, 0, 5);
    m.addColorStop(0, '#2b3f78');
    m.addColorStop(0.3, '#f4e6c6');
    m.addColorStop(0.55, '#b7a98f');
    m.addColorStop(1, '#22356b');
    g.fillStyle = '#1b2c66';
    g.beginPath();
    g.moveTo(0, -4.6);
    g.lineTo(L - 10, -3.4);
    g.lineTo(L - 10, 3.4);
    g.lineTo(0, 4.6);
    g.fill();
    g.fillStyle = m;
    g.beginPath();
    g.moveTo(0, -3.2);
    g.lineTo(L - 10, -2.2);
    g.lineTo(L - 10, 2.2);
    g.lineTo(0, 3.2);
    g.fill();
    g.translate(L - 6, 0);
    g.fillStyle = '#1b2c66';
    g.beginPath();
    g.roundRect(-10, -10.5, 22, 21, 3);
    g.fill();
    const n = g.createLinearGradient(0, -9, 0, 9);
    n.addColorStop(0, '#fff3d6');
    n.addColorStop(0.5, '#c5b594');
    n.addColorStop(1, '#6b7396');
    g.fillStyle = n;
    g.beginPath();
    g.roundRect(-8, -8.5, 18, 17, 2);
    g.fill();
    g.fillStyle = '#26396f';
    g.font = '15px "Special Elite", "Courier New", monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.rotate(Math.PI / 2);
    g.scale(-1, 1);
    g.fillText(b.c, 0, 0);
    g.restore();
  }
  let grain;
  function sheet(p, fd, x, top) {
    // one sheet of paper, in carriage space
    const y1 = 700,
      y0 = top;
    g.save();
    g.translate(x, 0);
    g.save();
    g.shadowColor = 'rgba(24,40,100,.28)';
    g.shadowBlur = 22 * K;
    g.shadowOffsetY = 6 * K;
    g.fillStyle = '#fbf0dd';
    g.beginPath();
    g.moveTo(LEFT, y1);
    g.lineTo(LEFT, y0 + 5);
    g.quadraticCurveTo(LEFT + PW / 2, y0 - 5, LEFT + PW, y0 + 5);
    g.lineTo(LEFT + PW, y1);
    g.fill();
    g.restore();
    g.save();
    g.beginPath();
    g.moveTo(LEFT, y1);
    g.lineTo(LEFT, y0 + 5);
    g.quadraticCurveTo(LEFT + PW / 2, y0 - 5, LEFT + PW, y0 + 5);
    g.lineTo(LEFT + PW, y1);
    g.clip();
    if (grain) {
      g.globalAlpha = 0.5;
      const o = ((y0 % 256) + 256) % 256;
      g.translate(0, o);
      g.fillStyle = grain;
      g.fillRect(LEFT, -256, PW, 1200);
      g.translate(0, -o);
      g.globalAlpha = 1;
    }
    const e = g.createLinearGradient(LEFT, 0, LEFT + PW, 0);
    e.addColorStop(0, 'rgba(120,90,50,.13)');
    e.addColorStop(0.06, 'rgba(120,90,50,0)');
    e.addColorStop(0.92, 'rgba(120,90,50,0)');
    e.addColorStop(1, 'rgba(120,90,50,.16)');
    g.fillStyle = e;
    g.fillRect(LEFT, y0 - 10, PW, y1 - y0 + 10);
    const c = g.createLinearGradient(0, y0 - 4, 0, y0 + 46);
    c.addColorStop(0, 'rgba(110,80,50,.2)');
    c.addColorStop(0.3, 'rgba(255,250,235,.55)');
    c.addColorStop(1, 'rgba(255,250,235,0)');
    g.fillStyle = c;
    g.fillRect(LEFT, y0 - 6, PW, 56);
    const r = g.createLinearGradient(0, 560, 0, 700);
    r.addColorStop(0, 'rgba(40,40,90,0)');
    r.addColorStop(0.28, 'rgba(40,40,90,.16)');
    r.addColorStop(0.42, 'rgba(40,40,90,.02)');
    r.addColorStop(0.7, 'rgba(40,40,90,.06)');
    r.addColorStop(1, 'rgba(30,30,80,.5)');
    g.fillStyle = r;
    g.fillRect(LEFT, 560, PW, 140);
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.font = '24px "Special Elite", "Courier New", monospace';
    p.rows.forEach((R, i) => {
      if (!R) return;
      const y = PY - fd + i * LH;
      if (y < y0 - 10 || y > 720) return;
      for (const l of R) {
        const n = l.n,
          wet = clamp(1 - (now - l.t) / 0.5, 0, 1);
        g.save();
        g.translate(
          PX - carriageFor(l.col) + (rnd(n) - 0.5) * 1.5,
          y + (rnd(n + 9) - 0.5) * 2.4,
        );
        g.rotate((rnd(n + 5) - 0.5) * 0.035);
        g.fillStyle = INK[l.tone || 0];
        g.globalAlpha = 0.78 + rnd(n + 3) * 0.2 + wet * 0.1;
        g.fillText(l.c, 0, 0);
        if (wet > 0.01 || rnd(n + 7) > 0.8) {
          g.globalAlpha = 0.25 + wet * 0.35;
          g.fillText(l.c, 0.7, 0.5);
        }
        g.restore();
      }
    });
    g.restore();
    g.strokeStyle = 'rgba(44,62,120,.55)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(LEFT, 690);
    g.lineTo(LEFT, y0 + 5);
    g.quadraticCurveTo(LEFT + PW / 2, y0 - 5, LEFT + PW, y0 + 5);
    g.lineTo(LEFT + PW, 690);
    g.stroke();
    g.restore();
  }
  const img = (n, dx, dy) => {
    const b = M.boxes[n];
    g.drawImage(
      I[n],
      b[0] + (dx || 0),
      b[1] + (dy || 0),
      b[2] - b[0],
      b[3] - b[1],
    );
  };
  let K = 1;
  function draw() {
    g = rear;
    const w = Math.min(
      W * 1.6,
      Math.round(
        canvas.clientWidth * Math.min(2, opt.dpr || devicePixelRatio || 1),
      ),
    );
    if (!w) return;
    if (canvas.width !== w) {
      canvas.width = under.width = w;
      canvas.height = under.height = Math.round((w * H) / W);
    }
    K = canvas.width / W;
    g.setTransform(K, 0, 0, K, 0, 0);
    g.clearRect(0, 0, W, H);
    const j =
      now - jolt < 0.09
        ? Math.sin((now - jolt) * 90) * 1.6 * (1 - (now - jolt) / 0.09)
        : 0;
    g.translate(OX, -OY + j * 0.4);
    // desk shadow
    const sh = g.createRadialGradient(627, 0, 40, 627, 0, 520);
    sh.addColorStop(0, 'rgba(24,45,110,.34)');
    sh.addColorStop(0.75, 'rgba(24,45,110,.13)');
    sh.addColorStop(1, 'rgba(24,45,110,0)');
    g.save();
    g.translate(0, 1226);
    g.scale(1, 0.055);
    g.fillStyle = sh;
    g.fillRect(100, -520, 1060, 1040);
    g.restore();
    // carriage, then the sheet, then the rod that holds it down
    const x = carX;
    img('carriage', x);
    const kn = now - knob < 0.3 ? (1 - (now - knob) / 0.3) * 22 : 0;
    if (kn)
      for (const [kx, kw, ky, kh] of [
        [171, 40, 596, 88],
        [1062, 36, 582, 104],
      ]) {
        g.save();
        g.beginPath();
        g.rect(kx + x, ky, kw, kh);
        g.clip();
        const b = M.boxes.carriage,
          s = 2;
        g.drawImage(
          I.carriage,
          (kx - b[0]) * s,
          (ky - b[1]) * s,
          kw * s,
          kh * s,
          kx + x,
          ky - (kn % 9.7),
          kw,
          kh,
        );
        g.restore();
      }
    g = front;
    g.setTransform(K, 0, 0, K, 0, 0);
    g.clearRect(0, 0, W, H);
    g.translate(OX, -OY + j * 0.4);
    old = null;
    if (opt.frame) opt.frame(x, feed, page);
    img('rod', x, 60);
    const lv = now - lever,
      la =
        lv < 0.12
          ? ease(lv / 0.12)
          : lv < 0.42
            ? 1
            : lv < 0.62
              ? 1 - ease((lv - 0.42) / 0.2)
              : 0;
    g.save();
    g.translate(262 + x, 562);
    g.rotate(-la * 0.34);
    g.translate(-262 - x, -562);
    img('lever', x);
    g.restore();
    img('body');
    // spools turn as ribbon is used
    for (const [cx, dir] of [
      [343, 1],
      [911, 1],
    ]) {
      const b = M.boxes.disc;
      g.save();
      g.beginPath();
      g.ellipse(cx, 701.5, 70, 25, 0, 0, 7);
      g.clip();
      g.translate(cx, 701.5);
      g.scale(1, 0.357);
      g.rotate(spool * dir);
      g.scale(1, 1 / 0.357);
      g.drawImage(
        I.disc,
        (cx - 74 - b[0]) * 2,
        (674 - b[1]) * 2,
        296,
        110,
        -74,
        674 - 701.5,
        148,
        55,
      );
      g.restore();
      g.save();
      g.beginPath();
      g.ellipse(cx, 693, 25, 13, 0, 0, 7);
      g.clip();
      img('disc');
      g.restore();
    }
    // ribbon lifts to meet the type
    const rb = now - ribbon,
      ru = rb < 0.13 ? Math.sin(clamp(rb / 0.13, 0, 1) * Math.PI) : 0;
    if (ru > 0) {
      g.save();
      g.globalAlpha = 0.94;
      const y = 652 - ru * 46;
      g.fillStyle = '#1f2f7d';
      g.beginPath();
      g.moveTo(560, 660);
      g.quadraticCurveTo(592, y + 6, 606, y);
      g.lineTo(644, y);
      g.quadraticCurveTo(660, y + 6, 692, 660);
      g.lineTo(692, 690);
      g.lineTo(644, y + 34);
      g.lineTo(606, y + 34);
      g.lineTo(560, 690);
      g.fill();
      g.strokeStyle = '#5a6db4';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(606, y);
      g.lineTo(644, y);
      g.stroke();
      g.restore();
    }
    for (const b of bars) {
      const k = barPhase(b);
      if (k <= 0) continue;
      const up = now - b.t < UP;
      drawBar(b, clamp(k - (up ? 0.3 : -0.25), 0, 1), 0.16);
      drawBar(b, clamp(k - (up ? 0.14 : -0.12), 0, 1), 0.3);
      drawBar(b, k, 1);
    }
    // keys
    const dip = (k) => {
      const a = now - (keys[k] ?? -9);
      return a < 0.045 ? a / 0.045 : a < 0.15 ? 1 - (a - 0.045) / 0.105 : 0;
    };
    M.keys.forEach(([kx, ky, rx, ry], i) => {
      const d = dip(i) * 13,
        y = ky + d;
      const m = g.createLinearGradient(kx - 6, 0, kx + 6, 0);
      m.addColorStop(0, '#1a2a62');
      m.addColorStop(0.35, '#d9c69c');
      m.addColorStop(0.6, '#8e8b93');
      m.addColorStop(1, '#17265c');
      g.fillStyle = 'rgba(8,16,60,.5)';
      g.beginPath();
      g.ellipse(kx + 3, ky + 36 + d * 0.4, rx, ry * 0.8, 0, 0, 7);
      g.fill();
      g.fillStyle = m;
      g.fillRect(kx - 5, y + 18, 10, 46 - d);
    });
    M.keys.forEach(([kx, ky, rx, ry], i) => {
      const d = dip(i) * 13,
        y = ky + d;
      g.drawImage(
        I.keys,
        (i % 16) * 180,
        Math.floor(i / 16) * 180,
        180,
        180,
        kx - 45,
        y - 40,
        90,
        90,
      );
      g.fillStyle = '#1b3478';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.save();
      g.translate(kx, y + 1);
      g.scale(1, 0.72);
      if (i < 28) {
        g.font = '600 27px "EB Garamond", Georgia, serif';
        g.fillText(chars[i].toUpperCase(), 0, 0);
      } else {
        g.font = 'italic 19px "EB Garamond", Georgia, serif';
        g.fillText('shift', 0, 0);
      }
      g.restore();
      if (d > 0) {
        g.fillStyle = `rgba(20,30,90,${d / 60})`;
        g.beginPath();
        g.ellipse(kx, y, rx - 3, ry - 2, 0, 0, 7);
        g.fill();
      }
    });
    if (focus && page.own && (still || (now - blinkAt) % 1.06 < 0.62)) {
      g.fillStyle = '#d0412a';
      g.fillRect(PX - 12, PY + 5, 24, 8);
    }
    img('space', 0, dip('space') * 9);
    if (false) {
      g.setTransform(K, 0, 0, K, 0, 0);
      g.globalCompositeOperation = 'destination-out';
      const v = g.createLinearGradient(0, 0, 0, 80);
      v.addColorStop(0, 'rgba(0,0,0,1)');
      v.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = v;
      g.fillRect(0, 0, W, 80);
      g.globalCompositeOperation = 'source-over';
    }
  }
  const topOf = (f) => clamp(PY - f - 62, OY - 60, 560);
  function tick(t) {
    raf = 0;
    const dt = Math.min(0.034, (t - last) / 1000);
    last = t;
    const n = Math.max(1, Math.round(dt / 0.006));
    for (let i = 0; i < n; i++) {
      now += dt / n;
      timers = timers.filter((e) => (now >= e.at ? (e.f(), false) : true));
      pump();
      for (const b of bars)
        if (!b.hit && now - b.t >= UP) {
          b.hit = true;
          jolt = now;
          spool += 0.045;
          put1(b.ref);
          noise(1900, 0.55, 1.1);
          noise(260, 0.5, 0.6);
          moveCar(carriageFor(b.col + 1), 0.042);
        } else if (now - b.t > UP - 0.045 && !b.rib) {
          b.rib = 1;
          ribbon = now;
        }
      bars = bars.filter((b) => now - b.t < UP + DOWN);
      const a = clamp((now - carT) / carD, 0, 1);
      carX =
        a < 1
          ? mix(
              carFrom,
              carTo,
              carD < 0.1 ? 1 - (1 - a) ** 2 : a * a * (3 - 2 * a),
            )
          : carTo;
      feed += (feedTo - feed) * (1 - Math.exp((-dt / n) * 22));
    }
    draw();
    const busy =
      busyNow() ||
      focus ||
      now - back < 0.2 ||
      bars.length ||
      timers.length ||
      old ||
      now - carT < carD + 0.1 ||
      Math.abs(feed - feedTo) > 0.2 ||
      now - lever < 0.7 ||
      now - jolt < 0.6 ||
      Object.values(keys).some((k) => now - k < 0.2);
    if (busy && seen && !dead) raf = requestAnimationFrame(tick);
  }
  const kick = () => {
    if (!raf && ready && !dead) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };
  const io = new IntersectionObserver((e) => {
    seen = e[e.length - 1].isIntersecting;
    if (seen) kick();
  });
  io.observe(canvas);
  const ro = new ResizeObserver(() => {
    if (ready) {
      if (raf) return;
      draw();
    }
  });
  ro.observe(canvas);
  return {
    ready: (async () => {
      await Promise.all(
        ['body', 'carriage', 'rod', 'lever', 'space', 'keys', 'disc'].map(
          async (n) => {
            I[n] = await createImageBitmap(await (await fetch(urls[n])).blob());
          },
        ),
      );
      await Promise.all(
        [
          '39px "Special Elite"',
          '600 27px "EB Garamond"',
          'italic 19px "EB Garamond"',
        ]
          .map((f) => document.fonts.load(f, 'Aa'))
          .map((p) => p.catch(() => 0)),
      );
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const x = c.getContext('2d'),
        d = x.createImageData(256, 256);
      for (let i = 0; i < 65536; i++) {
        const v = rnd(i * 1.37),
          f = rnd(Math.floor(i / 256) * 91 + Math.floor((i % 256) / 7));
        d.data[i * 4] = 150;
        d.data[i * 4 + 1] = 115;
        d.data[i * 4 + 2] = 70;
        d.data[i * 4 + 3] = v * 16 + f * 12;
      }
      x.putImageData(d, 0, 0);
      grain = g.createPattern(c, 'repeat');
      page = page || newPage();
      ready = true;
      draw();
    })(),
    load,
    text,
    finish() {
      if (busyNow() && !page.own) {
        printAll();
        feed = feedTo;
        draw();
      }
    },
    get typing() {
      return busyNow();
    },
    still(v) {
      still = v;
    },
    focus(v) {
      focus = v;
      blinkAt = now;
      kick();
    },
    get own() {
      return !!(page && page.own);
    },
    get lines() {
      return page.rows.map((x) =>
        (x || [])
          .slice()
          .sort((a, b) => a.col - b.col)
          .map((l) => l.c + '@' + l.col)
          .join(' '),
      );
    },
    keyAt(px, py) {
      const r = canvas.getBoundingClientRect(),
        x = ((px - r.left) / r.width) * W - OX,
        y = ((py - r.top) / r.height) * H + OY;
      for (let i = 0; i < 28; i++) {
        const [kx, ky, rx, ry] = M.keys[i];
        if (((x - kx) / (rx + 5)) ** 2 + ((y - ky - 4) / (ry + 9)) ** 2 < 1)
          return chars[i];
      }
      return x > 330 && x < 906 && y > 1086 && y < 1146
        ? ' '
        : y < 600 && x > 300 && x < 950
          ? 'paper'
          : null;
    },
    sound(v) {
      const s = audio();
      if (!s) return false;
      s.on = v;
      if (v) s.x.resume();
      return v;
    },
    run(s) {
      for (let t = 0; t < s; t += 0.016) {
        last = 0;
        seen = false;
        tick(16);
      }
      seen = true;
    },
    get done() {
      return done;
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      if (sound) sound.x.close();
    },
  };
}
