// The pages, the words and the way around. The room itself is in room.js.
// Every address is a normal page; here a click moves the camera instead of reloading.
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)],
  root = document.documentElement,
  body = document.body,
  calm = matchMedia('(prefers-reduced-motion: reduce)'),
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  mem = {
    get: (k) => {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    set: (k, v) => {
      try {
        localStorage.setItem(k, v);
      } catch {}
    },
  };
const SOFT = 'cubic-bezier(.16,1,.3,1)',
  GONE = 'cubic-bezier(.6,0,.9,.5)';
let room, data, W0;
const view = () => body.dataset.view,
  main = () => $('#main');

// ---------------- how words and panels move ----------------
const move = (el, frames, ms, o = {}) =>
  calm.matches || !el
    ? null
    : el.animate(frames, {
        duration: ms,
        easing: SOFT,
        fill: 'backwards',
        ...o,
      });
/** Words come up from behind an edge, one after another. Nothing fades. */
function rise(el, delay = 0, gap = 34) {
  if (calm.matches || !el || el.dataset.rising) return;
  const text = el.textContent.trim();
  if (!text) return;
  el.dataset.rising = '1';
  const html = el.innerHTML,
    words = text.split(/\s+/);
  el.textContent = '';
  let last;
  words.forEach((w, i) => {
    const o = document.createElement('span'),
      n = document.createElement('span');
    o.className = 'word';
    n.textContent = w;
    o.append(n);
    el.append(o, i < words.length - 1 ? ' ' : '');
    last = move(
      n,
      [{ transform: 'translateY(118%) rotate(5deg)' }, { transform: 'none' }],
      760,
      { delay: delay + i * gap },
    );
  });
  const text0 = el.textContent;
  last?.finished
    .catch(() => {})
    .then(() => {
      delete el.dataset.rising;
      if (el.textContent === text0) el.innerHTML = html;
    });
}
const rows = (list, delay = 0, gap = 32) =>
  list.slice(0, 24).forEach((el, i) =>
    move(
      el,
      [
        { transform: 'translateY(26px)', clipPath: 'inset(0 0 100% 0)' },
        { transform: 'none', clipPath: 'inset(0 0 0 0)' },
      ],
      560,
      { delay: delay + i * gap },
    ),
  );
/** A panel opens out of the label that was clicked, so the label becomes the page. */
function openFrom(el, from, delay = 0, head = false) {
  if (calm.matches || !el) return;
  const b = el.getBoundingClientRect(),
    r = getComputedStyle(el).borderRadius,
    f = from ?? {
      left: b.left + b.width / 2 - 70,
      top: b.top + b.height / 2,
      width: 140,
      height: 44,
    },
    top = head ? 8 : clamp(f.top - b.top, 0, Math.max(0, b.height - f.height)),
    left = head ? 0 : clamp(f.left - b.left, 0, Math.max(0, b.width - f.width)),
    dx = f.left - b.left - left,
    dy = f.top - b.top - top;
  move(
    el,
    [
      {
        transform: `translate(${dx}px,${dy}px)`,
        clipPath: `inset(${top}px ${b.width - left - f.width}px ${b.height - top - f.height}px ${left}px round ${r})`,
      },
      { transform: 'none', clipPath: `inset(0 0 0 0 round ${r})` },
    ],
    900,
    { delay },
  );
}
/** Leaving is quick: panels shut towards the edge they sit on. */
function leave(v, kept) {
  if (calm.matches) return Promise.resolve();
  const out = (el, frame, ms = 240) =>
    move(el, [{}, frame], ms, { easing: GONE, fill: 'forwards' })?.finished;
  const p = root.classList.contains('tall');
  const all = {
    room: () => [
      ...$$('#signs a')
        .filter((a) => a != kept)
        .map(
          (a, i) =>
            move(
              a.firstElementChild,
              [{}, { transform: 'scale(.4)', opacity: 0 }],
              170,
              {
                easing: GONE,
                fill: 'forwards',
                delay: i * 20,
              },
            )?.finished,
        ),
      out($('#hello'), { clipPath: 'inset(0 100% 0 0)' }, 200),
    ],
    records: () => [
      out($('#records'), {
        transform: p ? 'translateY(105%)' : 'translateX(-112%)',
      }),
    ],
    window: () => [
      out($('#about'), {
        transform: p ? 'translateY(105%)' : 'translateX(112%)',
      }),
      out($('#stops'), { transform: 'translateY(240%)' }),
    ],
    books: () => [
      out($('#line'), { transform: 'translateY(240%)' }),
      out($('#book'), { clipPath: 'inset(0 100% 0 0)' }),
      out($('#finder'), {
        transform: p ? 'translateY(105%)' : 'translateX(105%)',
      }),
    ],
    play: () => [sheetIn()],
    lost: () => [out($('#lost'), { transform: 'translateY(60vh)' })],
  }[v];
  return Promise.race([
    Promise.all((all?.() ?? []).filter(Boolean)).catch(() => {}),
    new Promise((r) => setTimeout(r, 480)),
  ]);
}

// ---------------- the essay is the sheet inside the sleeve ----------------
/** Where the playing sleeve is on screen. */
function sleeveBox() {
  const s = room.sleeves[room.S.playing];
  if (!s) return null;
  const [x, y] = room.spot(s.position.x, s.position.y, s.position.z),
    [, y2] = room.spot(s.position.x, s.position.y + 0.15, s.position.z);
  return { x, y, size: Math.max(60, (y - y2) * 2) };
}
function sheetFrames() {
  const el = $('#sheet'),
    b = sleeveBox();
  if (!el || !b) return null;
  const r = el.getBoundingClientRect(),
    k = (b.size * 0.92) / Math.max(r.width, r.height),
    // out of the side of the sleeve, or out of its foot when the page is below
    low = root.classList.contains('tall'),
    dx = b.x - (r.left + r.width / 2),
    dy = b.y - (r.top + r.height / 2),
    at = (x, y, s, turn, tilt) =>
      `perspective(1800px) translate(${x}px,${y}px) rotateY(${turn}deg) rotateZ(${tilt}deg) scale(${s})`;
  return [
    {
      transform: at(dx, dy, k, 0, -2),
      clipPath: low ? 'inset(100% 0 0 0)' : 'inset(0 0 0 100%)',
      easing: 'cubic-bezier(.45,0,.85,.6)',
    },
    {
      offset: 0.3,
      transform: low
        ? at(dx + 6, dy + b.size * 0.92, k * 1.06, 6, 3)
        : at(dx + b.size * 0.92, dy - 8, k * 1.06, -14, 3),
      clipPath: 'inset(0 0 0 0)',
      easing: 'cubic-bezier(.2,.55,.12,1)',
    },
    { transform: at(0, 0, 1, 0, 0), clipPath: 'inset(0 0 0 0)' },
  ];
}
function sheetOut() {
  const f = sheetFrames();
  if (f) move($('#sheet'), f, 1150, { easing: 'linear' });
}
function sheetIn() {
  const f = sheetFrames();
  if (!f) return null;
  const [a, b, c] = f;
  return move(
    $('#sheet'),
    [
      { ...c, easing: 'cubic-bezier(.5,0,.6,1)' },
      { ...b, offset: 0.72, easing: 'cubic-bezier(.3,0,.8,.8)' },
      { ...a, easing: undefined },
    ],
    470,
    { easing: 'linear', fill: 'forwards' },
  )?.finished;
}

// ---------------- sound: one quiet crackle, only after a touch ----------------
let ac,
  gain,
  level = 0;
function crackle(v) {
  level = v;
  if (v > 0 && !ac)
    try {
      ac = new AudioContext();
      const n = ac.sampleRate * 6,
        b = ac.createBuffer(1, n, ac.sampleRate),
        d = b.getChannelData(0);
      let l = 0;
      for (let i = 0; i < n; i++) {
        l = l * 0.985 + (Math.random() - 0.5) * 0.02;
        d[i] += l * 0.35;
        if (Math.random() < 0.00022) {
          const a = 0.15 + Math.random() * 0.5;
          for (let k = 0; k < 60 && i + k < n; k++)
            d[i + k] += (Math.random() - 0.5) * a * Math.exp(-k / 9);
        }
      }
      const s = ac.createBufferSource();
      s.buffer = b;
      s.loop = true;
      gain = ac.createGain();
      gain.gain.value = 0;
      s.connect(gain).connect(ac.destination);
      s.start();
    } catch {}
  ac?.resume?.().catch(() => {});
  gain?.gain.setTargetAtTime(v * 0.55, ac.currentTime, 0.2);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) ac?.suspend?.();
  else if (level > 0) ac?.resume?.();
});

// ---------------- light: one evening on one slider ----------------
const hourName = (t) =>
  t < 0.12
    ? 'Afternoon'
    : t < 0.38
      ? 'Golden hour'
      : t < 0.52
        ? 'Sunset'
        : t < 0.72
          ? 'Dusk'
          : 'Lamplight';
let T = clamp(Number(mem.get('room-light') ?? 0.24) || 0);
function setLight(t) {
  T = clamp(t);
  room?.setT(T);
  root.classList.toggle('night', T > 0.5);
  $('meta[name=theme-color]').content = T > 0.5 ? '#171a2b' : '#e9e5dd';
  ticks();
}
function lightSlider() {
  const i = $('#hour'),
    o = $('#light output'),
    say = (v) => {
      o.textContent = v > 0.84 ? 'Lamplight, crackle' : hourName(T);
      i.setAttribute('aria-valuetext', o.textContent);
    };
  i.value = Math.min(800, T * 800);
  i.addEventListener('input', () => {
    const v = i.value / 1000,
      c = clamp((v - 0.8) / 0.2);
    setLight(v / 0.8);
    mem.set('room-light', T.toFixed(3));
    crackle(c * c * (3 - 2 * c));
    say(v);
  });
  say(i.value / 1000);
}

// ---------------- where the room looks, and how much of it stays free ----------------
let finding = false,
  cur = 0;
function inset() {
  if (!room) return;
  const w = innerWidth,
    h = root.clientHeight,
    p = w / h < 0.95,
    v = view(),
    slim = w <= 1000,
    I = { l: 0, r: 0, t: 0, b: 0 };
  root.classList.toggle('tall', p);
  if (v == 'room' || v == 'lost') I.b = p ? 60 : 0;
  if (v == 'records')
    p
      ? Object.assign(I, { t: 62, b: h * 0.54 })
      : Object.assign(I, { l: slim ? 300 : 360, t: 50, b: 60 });
  if (v == 'play')
    p
      ? Object.assign(I, { b: h * 0.64, t: 50 })
      : Object.assign(I, { r: w * 0.54, t: 60, b: 50 });
  if (v == 'books') {
    I.b = p ? 210 : 130;
    I.t = p ? 50 : 20;
    if (finding) p ? (I.b = h * 0.66) : (I.r = 380);
  }
  if (v == 'window')
    p
      ? Object.assign(I, { t: 62, b: h * 0.46 + 80 })
      : Object.assign(I, { r: slim ? 320 : 392, t: 20, b: 140 });
  Object.assign(room.S.inset, I);
  room.wake(900);
}
function fit() {
  const w = innerWidth,
    h = root.clientHeight;
  if (!w || !h) return;
  room.size(w, h);
  wall?.size(w, h);
  inset();
  ticks();
}

// ---------------- books ----------------
const finder = () => $('#finder'),
  tk = () => $('#ticks'),
  match = () => room?.S.match,
  PAD = 8,
  tickX = (i) =>
    PAD + (i / (data.books.length - 1)) * (tk().clientWidth - PAD * 2),
  tickI = (x) =>
    Math.round(
      clamp((x - PAD) / (tk().clientWidth - PAD * 2)) * (data.books.length - 1),
    );
let over = -1,
  drag = false,
  held = 0,
  urlT = 0;
const month = (d) =>
  new Date(d + 'T12:00').toLocaleDateString('en', {
    month: 'long',
    year: 'numeric',
  });
function book(i, { quiet, first } = {}) {
  const B = data.books,
    was = cur;
  cur = clamp(i, 0, B.length - 1);
  room.S.cur = cur;
  if (view() != 'books') return;
  const b = B[cur],
    h = $('#book h2'),
    who = $('#book .who');
  delete h.dataset.rising;
  h.textContent = b.t;
  who.textContent =
    b.a +
    (b.now
      ? ', reading now'
      : b.d && b.d.length > 7
        ? `, finished ${month(b.d)}`
        : '');
  $('#book .about').textContent = b.b || '';
  const a = $('#book a');
  a.href = b.g;
  a.textContent = b.link;
  if (!quiet && (cur != was || first)) {
    rise(h, first ? 480 : 60);
    move(
      who,
      [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
      700,
      { delay: first ? 640 : 180 },
    );
    if (!first) rows([$('#book .about'), a], 200, 70);
  }
  const t = tk();
  t.setAttribute('aria-valuenow', cur + 1);
  t.setAttribute('aria-valuetext', `${b.t}, ${b.a}, ${b.group}`);
  $$('#shelf [data-book]').forEach((x) =>
    x.toggleAttribute('data-on', +x.dataset.book == cur),
  );
  ticks();
  clearTimeout(held);
  room.S.held = calm.matches;
  held = setTimeout(() => {
    room.S.held = true;
    room.wake(1500);
  }, 420);
  clearTimeout(urlT);
  if (!first)
    urlT = setTimeout(() => {
      if (view() == 'books')
        history.replaceState(history.state, '', `/books/#${b.id}`);
    }, 350);
  room.wake(1500);
}
function step(n) {
  let i = cur;
  const m = match();
  do i += n;
  while (m && i >= 0 && i < data.books.length && !m.has(i));
  if (i >= 0 && i < data.books.length) book(i);
  else if (Math.abs(n) > 1) book(i);
}
/** The timeline: one line per book, taller around the current one. */
function ticks() {
  const t = tk();
  if (!t || view() != 'books' || !data) return;
  const c = $('canvas', t),
    w = t.clientWidth,
    h = t.clientHeight,
    d = Math.min(devicePixelRatio || 1, 2);
  if (!w) return;
  c.width = w * d;
  c.height = h * d;
  const g = c.getContext('2d'),
    cs = getComputedStyle(body),
    ink = cs.getPropertyValue('--ink'),
    acc = cs.getPropertyValue('--acc'),
    m = match(),
    base = h - 12;
  g.scale(d, d);
  let last = '',
    lx = -99;
  data.books.forEach((b, i) => {
    const x = tickX(i),
      near = Math.abs(i - cur),
      on = !m || m.has(i),
      first = b.group != last,
      up = Math.max(0, 1 - (over < 0 ? 9 : Math.abs(i - over)) / 5),
      hh =
        i == cur
          ? 34
          : (first ? 20 : 12) + Math.max(0, 7 - near) * 1.4 + up * up * 12;
    g.globalAlpha = on ? 1 : 0.22;
    g.fillStyle = i == cur || (m && on) ? acc : ink;
    const tw = i == cur ? 4 : w < 500 ? 1.2 : 1.8;
    g.fillRect(x - tw / 2, base - hh, tw, hh);
    if (first) {
      g.globalAlpha = 1;
      g.fillStyle = ink;
      g.font = '600 14px Figtree, sans-serif';
      const s = b.group == 'Reading now' ? 'Now' : b.group,
        sw = g.measureText(s).width;
      if (x > lx + 8 && x + sw < w) {
        g.fillText(s, Math.max(1, x - 1), 15);
        lx = x + sw;
      }
      last = b.group;
    }
  });
}
function tickTip(i) {
  const e = $('#tick-tip');
  if (!e) return;
  e.hidden = i < 0;
  if (i < 0) return;
  e.textContent = `${data.books[i].t}, ${data.books[i].a}`;
  const w = e.offsetWidth,
    max = tk().clientWidth;
  e.style.left = clamp(tickX(i) - w / 2, -40, Math.max(0, max - w + 60)) + 'px';
}
let subject = '';
function results() {
  const q = $('#query').value.trim().toLowerCase(),
    names = Object.fromEntries(
      $$('#subjects button').map((b) => [b.dataset.subject, b.textContent]),
    ),
    hit = new Set();
  data.books.forEach((b, i) => {
    if (subject && b.s != subject) return;
    const text = [b.t, b.a, names[b.s], ...b.k, b.group]
      .join(' ')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    if (!q || text.includes(q.normalize('NFD').replace(/[\u0300-\u036f]/g, '')))
      hit.add(i);
  });
  const some = finding && (q || subject);
  room.S.match = some ? hit : null;
  if (some && hit.size) room.stepOut(hit);
  $('#finder-title').textContent = some
    ? `${hit.size} of ${data.books.length} books`
    : `${data.books.length} books`;
  $$('#shelf [data-book]').forEach(
    (a) => (a.parentElement.hidden = !hit.has(+a.dataset.book)),
  );
  $$('#shelf section').forEach((s) => (s.hidden = !$('li:not([hidden])', s)));
  $('#none').hidden = hit.size > 0;
  ticks();
  room.wake(1200);
}
function find(open, focus = true) {
  const f = finder();
  if (!f || open === finding) return;
  finding = open;
  $('#find').setAttribute('aria-expanded', open);
  const p = root.classList.contains('tall'),
    away = { transform: p ? 'translateY(105%)' : 'translateX(105%)' };
  const line = $('#line'),
    was = getComputedStyle(line).right;
  line.getAnimations().forEach((a) => a.cancel());
  root.classList.toggle('finding', open);
  // the timeline gives way as the list comes in, and its marks close up with it
  if (view() == 'books' && !p) {
    move(line, [{ right: was }, { right: getComputedStyle(line).right }], 760);
    const end = performance.now() + 800,
      redraw = () => {
        ticks();
        if (performance.now() < end) requestAnimationFrame(redraw);
      };
    if (!calm.matches) requestAnimationFrame(redraw);
  }
  if (open) {
    f.getAnimations().forEach((a) => a.cancel());
    move(f, [away, { transform: 'none' }], 760);
    const shelf = $('#shelf'),
      on = $('#shelf [data-on]');
    if (on)
      shelf.scrollTop +=
        on.getBoundingClientRect().top -
        shelf.getBoundingClientRect().top -
        shelf.clientHeight * 0.4;
    const seen = $$('#shelf li').filter((l) => {
      const r = l.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight;
    });
    rows(seen, 140, 22);
    if (focus && !p) $('#query').focus({ preventScroll: true });
    if (focus && p) $('#close-finder').focus({ preventScroll: true });
  } else {
    move(
      f,
      [
        { visibility: 'visible', transform: 'none' },
        { visibility: 'visible', ...away },
      ],
      360,
      { easing: GONE, fill: 'none' },
    );
    $('#query').value = '';
    subject = '';
    $$('#subjects button').forEach((b) =>
      b.setAttribute('aria-pressed', !b.dataset.subject),
    );
    if (focus && view() == 'books') $('#find').focus({ preventScroll: true });
  }
  results();
  inset();
  ticks();
}
const fromHash = () => {
  const h = decodeURIComponent(location.hash.slice(1));
  if (!h) return -1;
  const g = document.getElementById(h);
  if (g?.dataset.first) return +g.dataset.first;
  return data.books.findIndex((b) => b.id == h);
};

// ---------------- reading ----------------
function progress() {
  const s = $('#sheet');
  if (!s) return;
  room?.progress(
    clamp(s.scrollTop / Math.max(1, s.scrollHeight - s.clientHeight)),
  );
}
const essayAt = () =>
  data.essays.findIndex((e) => e.id == main().dataset.essay);
const PLACES = ['rio', 'saopaulo', 'singapore', 'newyork', 'paris'];

// ---------------- arriving on a page ----------------
/** first: the page was opened directly. from: the label that was clicked. */
function arrive({ first, from, late = 0 } = {}) {
  const v = view(),
    m = main();
  inset();
  tip(null);
  wallAway(v != 'room');
  marks();
  over = -1;
  if (v == 'books') {
    const i = fromHash();
    book(i >= 0 ? i : cur, { first: true, quiet: first });
    if (!first) {
      openFrom($('#line'), from, 60);
      rows([$('#book .about'), $('#book a')], 720, 90);
    }
  } else {
    room.S.match = null;
  }
  if (v == 'play') {
    const i = essayAt(),
      e = data.essays[i],
      s = $('#sheet');
    if (e) {
      if (e.place) room.view.to(PLACES.indexOf(e.place));
      room.play(i);
    } else room.go('play');
    s.addEventListener('scroll', progress, { passive: true });
    if (!first) {
      const wait = calm.matches ? 0 : Math.max(40, 520 - late);
      s.style.visibility = wait ? 'hidden' : '';
      const mine = visit.n;
      setTimeout(() => {
        if (mine != visit.n) return;
        s.style.visibility = '';
        s.scrollTop = history.state?.scroll ?? 0;
        if (e) sheetOut();
        // a blank sheet first, then the words print from the top down
        rise($('h1', s), 330, 40);
        rows([$('.lead', s), $('.facts', s), ...$$('.prose > *', s)], 480, 45);
        s.focus({ preventScroll: true });
        progress();
      }, wait);
    } else progress();
  }
  if (first) return;
  if (v == 'room') {
    signs(420);
    move(
      $('#hello'),
      [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
      900,
      { delay: 560 },
    );
  }
  if (v == 'records') {
    openFrom($('#records'), from, from ? 0 : 160, !!from);
    rows($$('#records li'), from ? 130 : 260);
  }
  if (v == 'window') {
    openFrom($('#about'), from, 0, !!from);
    rows($$('#about > *'), 140, 40);
    move(
      $('#stops'),
      [
        { clipPath: 'inset(0 100% 0 0 round 14px)' },
        { clipPath: 'inset(0 0 0 0 round 14px)' },
      ],
      1100,
      { delay: 320 },
    );
  }
  if (v == 'lost') openFrom($('#lost'), null);
  if (v != 'play') m.focus({ preventScroll: true });
}
function signs(delay) {
  $$('#signs a').forEach((a, i) =>
    move(
      a.firstElementChild,
      [
        {
          transform: 'translateY(18px)',
          clipPath: 'inset(0 50% 0 50% round 14px)',
        },
        { transform: 'none', clipPath: 'inset(0 0 0 0 round 14px)' },
      ],
      720,
      { delay: delay + i * 90 },
    ),
  );
}
function marks() {
  const v = view(),
    b = $('#back'),
    up = v == 'play' ? '/writings/' : '/',
    text = v == 'play' ? 'Back to the records' : 'Whole room',
    was = b.hidden;
  b.hidden = v == 'room' && !wall?.lean;
  b.href = up;
  b.textContent = text;
  if (was && !b.hidden && room)
    move(b, [{ transform: 'translateX(-130%)' }, { transform: 'none' }], 700, {
      delay: 260,
    });
  $$('[data-stop]').forEach((s) =>
    s.setAttribute('aria-pressed', +s.dataset.stop == room?.view.place),
  );
  $$('[data-row]').forEach((s) =>
    s.toggleAttribute('data-on', +s.dataset.row == room?.view.place),
  );
}

// ---------------- moving between pages ----------------
const pages = new Map(),
  guess = (path) =>
    path == '/'
      ? 'room'
      : /^\/writings\/?$/.test(path)
        ? 'records'
        : /^\/writings\/./.test(path)
          ? 'play'
          : /^\/books\/?$/.test(path)
            ? 'books'
            : /^\/about\/?$/.test(path)
              ? 'window'
              : null;
function load(path, fresh) {
  if (!pages.has(path) || fresh)
    pages.set(
      path,
      fetch(path, fresh ? { cache: 'reload' } : {}).then(async (r) => {
        const doc = new DOMParser().parseFromString(
            await r.text(),
            'text/html',
          ),
          m = $('#main', doc);
        if (!m || (guess(path) && m.dataset.view != guess(path))) {
          if (!fresh) return load(path, true);
          throw new Error('Not a page of this site');
        }
        return doc;
      }),
    );
  const p = pages.get(path);
  p.catch(() => pages.delete(path));
  return p;
}
async function visit(url, { push = true, label } = {}) {
  const to = new URL(url, location.href),
    mine = ++visit.n,
    was = view(),
    want = guess(to.pathname);
  if (push && was == 'play')
    history.replaceState(
      { ...history.state, scroll: $('#sheet')?.scrollTop },
      '',
    );
  if (finding) find(false, false);
  asked = null;
  putBack();
  if (want != 'room') wallAway(true);
  // the camera leaves at once; the page catches up while it travels
  const gone = leave(was, label);
  if (want && want != 'play' && want != was) {
    aimAt(want);
    if (want == 'books' && data) {
      const h = to.hash.slice(1),
        i = data.books.findIndex((b) => b.id == h);
      if (i >= 0) room.S.cur = cur = i;
    }
    room.go(want);
  }
  // the record leaves its ledge the moment it is chosen
  if (want == 'play') {
    const id = to.pathname.split('/')[2],
      i = data.essays.findIndex((e) => e.id == id);
    aimAt('play');
    if (i >= 0) room.play(i);
  }
  const left = performance.now();
  let doc;
  try {
    [doc] = await Promise.all([load(to.pathname), gone]);
  } catch {
    location.href = to.href;
    return;
  }
  if (mine != visit.n) return;
  // the label that was clicked opens up into the page
  const from = label?.isConnected
    ? label.firstElementChild.getBoundingClientRect()
    : null;
  const next = $('#main', doc),
    m = main(),
    clone = document.importNode(next, true);
  m.replaceChildren(...clone.childNodes);
  m.dataset.view = body.dataset.view = next.dataset.view;
  if (next.dataset.essay) m.dataset.essay = next.dataset.essay;
  else delete m.dataset.essay;
  document.title = doc.title;
  for (const s of ['meta[name=description]', 'link[rel=canonical]']) {
    const a = $(s),
      b = $(s, doc);
    if (a && b)
      for (const k of ['content', 'href'])
        if (b.hasAttribute(k)) a.setAttribute(k, b.getAttribute(k));
  }
  if (push) history.pushState({}, '', to.href);
  shown = to.pathname;
  $('#said').textContent = doc.title;
  if (view() != 'play' && room.S.view != view())
    room.go(view() == 'lost' ? 'room' : view());
  arrive({ from, late: performance.now() - left });
}
visit.n = 0;
/** Give the room its new free area before it starts to move. */
function aimAt(v) {
  const was = view();
  body.dataset.view = v;
  inset();
  body.dataset.view = was;
}
addEventListener('popstate', () => {
  if (!room) return location.reload();
  if (location.pathname == shown && view() == 'books') {
    const i = fromHash();
    if (i >= 0) book(i);
    return;
  }
  visit(location.href, { push: false });
});
let shown = location.pathname;
const inside = (a) =>
  a &&
  a.origin == location.origin &&
  !a.target &&
  !a.hasAttribute('download') &&
  (guess(a.pathname) || a.id == 'back');

document.addEventListener('click', (e) => {
  if (!room || e.defaultPrevented) return;
  const el = e.target.closest('a,button'),
    row = e.target.closest('[data-row]');
  // anywhere on a city's row takes the train there; its own link still opens the essay
  if (row && room && !el) {
    room.view.to(+row.dataset.row);
    return marks();
  }
  if (!el) return;
  if (el.id == 'closer') return closer(true);
  if (el.id == 'sleep') return sleep(!asleep);
  if (el.id == 'back' && wall?.lean) {
    e.preventDefault();
    return closer(false);
  }
  const d = el.dataset;
  if (d.book && !(e.metaKey || e.ctrlKey || e.shiftKey)) {
    e.preventDefault();
    const was = cur;
    book(+d.book);
    room.sweep(was, cur);
    if (root.classList.contains('tall')) find(false);
    return;
  }
  if (d.stop) {
    room.view.to(+d.stop);
    return marks();
  }
  if (d.subject != null) {
    subject = d.subject;
    $$('#subjects button').forEach((b) =>
      b.setAttribute('aria-pressed', b == el),
    );
    return results();
  }
  if (d.keep) return pickUp(d.keep, el);
  if (el.id == 'putback') return void putBack();
  if (el.id == 'nearer') return step(-1);
  if (el.id == 'further') return step(1);
  if (el.id == 'find') return find(!finding);
  if (el.id == 'close-finder') return find(false);
  if (
    el.tagName == 'A' &&
    inside(el) &&
    !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) &&
    e.button == 0
  ) {
    e.preventDefault();
    if (el.pathname == location.pathname && !el.hash) return;
    visit(el.href, { label: el.closest('#signs') && el });
  }
});
document.addEventListener('input', (e) => {
  if (room && e.target.id == 'query') results();
});
const warm = (e) => {
  const a = e.target.closest?.('a');
  if (!room) return;
  if (inside(a)) load(a.pathname);
  // the list and the wall point at each other
  const r = e.target.closest?.('[data-record]');
  if (r) {
    room.S.hover = { kind: 'sleeve', i: +r.dataset.record };
    room.wake(600);
  } else if (view() == 'records' && e.target != canvas) room.S.hover = null;
  room.view.wind = e.target.closest?.('#stops')
    ? 1
    : e.target == canvas
      ? room.view.wind
      : 0;
};
document.addEventListener('pointerover', warm);
document.addEventListener('focusin', warm);

// ---------------- things that can be picked up ----------------
let asked = null; // the button that asked for it, when it was not the pointer
const factOf = (id) =>
  $(`[data-keep="${id}"]`)?.closest('li').querySelector('.fact');
function pickUp(id, by) {
  const fact = factOf(id);
  if (!fact || view() != 'room' || room.flying || wall?.lean) return;
  asked = by ?? null;
  const box = $('#card > div');
  box.innerHTML = fact.innerHTML;
  box.querySelector('h3').id = 'card-name';
  room.S.hover = null;
  tip(null);
  room.par.x = room.par.y = 0;
  canvas.classList.remove('hit');
  $('#card').hidden = false;
  $('#card').offsetWidth; // so that it comes in, rather than being there
  root.classList.add('holding');
  room.keep.hold(id);
  $('#putback').focus({ preventScroll: true });
}
function putBack() {
  if (!room?.keep.held) return false;
  room.keep.drop();
  root.classList.remove('holding', 'landed');
  asked?.focus({ preventScroll: true });
  asked = null;
  return true;
}
/** The air moves with the pointer: where it is on the wall, and how fast it crosses it. */
let last = null;
function stir(x, y, t) {
  const dt = t - (last?.t ?? 0),
    [x0, y0] = room.spot(0, 0),
    [x1, y1] = room.spot(1, 1),
    m = x1 - x0, // pixels in a metre
    dx = last ? x - last.x : 0,
    dy = last ? y - last.y : 0;
  last = { x, y, t };
  if (dt > 0 && dt < 200)
    room.keep.brush(
      (x - x0) / m,
      (y0 - y) / (y0 - y1),
      dx / m,
      Math.hypot(dx, dy) / m / (Math.max(8, dt) / 1000),
    );
}

// ---------------- pointing at the room itself ----------------
const canvas = $('#room');
let seen = 0,
  down = null,
  wh = 0,
  wt = 0;
function tip(u, x, y) {
  const t = $('#tip');
  if (!u || u.kind == 'window') return void (t.textContent = '');
  const s =
      u.kind == 'wall'
        ? { t: 'The wall is awake', a: 'Look closer' }
        : u.kind == 'keep'
          ? {
              t: factOf(u.id)?.querySelector('h3').textContent,
              a: 'Pick it up',
            }
          : u.kind == 'sleeve'
            ? data.essays[u.i]
            : data.books[u.i],
    b = document.createElement('b');
  if (u.id == 'shirt')
    Object.assign(s, { t: 'Brazil, 2002', a: 'Take a shot' });
  b.textContent = s.title ?? s.t;
  t.replaceChildren(
    b,
    u.kind == 'sleeve' ? `${s.themeName ?? 'Essay'}, ${s.min} min` : s.a,
  );
  t.style.transform = `translate(${clamp(x + 18, 8, room.W - t.offsetWidth - 8)}px,${clamp(y - t.offsetHeight - 14, 8, room.H - t.offsetHeight - 8)}px)`;
}
const at = (x, y) =>
  view() == 'books'
    ? room.deep.pick(x, y)
    : view() == 'play' || view() == 'lost' || wall?.lean
      ? null
      : (room.pick(x, y) ?? painted(x, y));
canvas.addEventListener('pointermove', (e) => {
  if (!room) return;
  const x = e.clientX,
    y = e.clientY,
    v = view();
  if (e.pointerType == 'mouse' && !wall?.lean) {
    room.par.x = (x / room.W) * 2 - 1;
    room.par.y = 1 - (y / room.H) * 2;
    room.wake(500);
  }
  if (room.keep.held) {
    if (down) {
      room.keep.turn(x - down.at.x, y - down.at.y, e.timeStamp);
      down.at = { x, y };
      if (Math.hypot(x - down.x, y - down.y) > 8) down.m = true;
    }
    return;
  }
  if (v == 'room' && !room.flying) stir(x, y, e.timeStamp);
  if (down) {
    if (v == 'books') {
      const s = Math.trunc((down.x - x) / 26);
      if (s != down.s) {
        book(down.c + s);
        down.s = s;
        down.m = true;
      }
    } else if (Math.hypot(x - down.x, y - down.y) > 8) down.m = true;
    return;
  }
  if (e.pointerType != 'mouse' || e.timeStamp - seen < 40) return;
  seen = e.timeStamp;
  const u = room.flying ? null : at(x, y),
    live =
      u &&
      v != 'window' &&
      !(v == 'records' && u.kind != 'sleeve') &&
      !(v != 'room' && u.kind == 'keep');
  room.S.hover = live || u?.kind != 'keep' ? u : null;
  canvas.classList.toggle('hit', !!live);
  tip(live && !(v == 'books' && u.i == cur) ? u : null, x, y);
  room.view.wind = u?.kind == 'window' ? 1 : 0;
  if (v == 'records')
    $$('[data-record]').forEach((b) =>
      b.classList.toggle('on', u?.kind == 'sleeve' && +b.dataset.record == u.i),
    );
});
canvas.addEventListener('pointerleave', () => {
  if (!room) return;
  room.S.hover = null;
  room.view.wind = 0;
  tip(null);
  room.par.x = room.par.y = 0;
});
canvas.addEventListener('pointerdown', (e) => {
  if (!room) return;
  down = { x: e.clientX, y: e.clientY, s: 0, m: false, c: cur };
  down.at = { x: down.x, y: down.y };
  if (room.keep.held) room.keep.grip(true, e.timeStamp);
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointercancel', () => {
  down = null;
  room?.keep.grip(false);
});
canvas.addEventListener('pointerup', (e) => {
  const d = down,
    v = view();
  down = null;
  room?.keep.grip(false, e.timeStamp);
  if (!room || !d || d.m) return;
  if (putBack()) return;
  const u = at(e.clientX, e.clientY);
  tip(null);
  if (u?.kind == 'wall') return closer(true);
  if (u?.kind == 'book') {
    if (v == 'books') return book(u.i);
    return visit(`/books/#${data.books[u.i].id}`);
  }
  if (u?.kind == 'sleeve')
    return visit(
      v == 'records' ? `/writings/${data.essays[u.i].id}/` : '/writings/',
    );
  if (u?.kind == 'keep') {
    if (v != 'room') return;
    if (u.id != 'shirt') return pickUp(u.id);
    // while the cub is out it has the shirt, and one ball is enough for it
    return wall?.loose ? undefined : void room.keep.goal();
  }
  if (u?.kind == 'window' && v != 'window') return visit('/about/');
  if (!u && (v == 'records' || v == 'window')) visit('/');
});
canvas.addEventListener(
  'wheel',
  (e) => {
    if (!room) return;
    if (view() == 'play') return $('#sheet').scrollBy(0, e.deltaY);
    if (view() != 'books') return;
    e.preventDefault();
    if (e.timeStamp - wt > 250) wh = 0;
    wt = e.timeStamp;
    wh += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const n = Math.trunc(wh / 50);
    if (n) {
      wh -= n * 50;
      for (let i = 0; i < Math.min(3, Math.abs(n)); i++) step(Math.sign(n));
    }
  },
  { passive: false },
);
document.addEventListener('pointerdown', (e) => {
  const t = e.target.closest?.('#ticks');
  if (!t || !room) return;
  drag = true;
  t.setPointerCapture(e.pointerId);
  const i = tickI(e.clientX - t.getBoundingClientRect().left),
    was = cur;
  if (i != cur) {
    book(i);
    room.sweep(was, i);
  }
});
document.addEventListener('pointermove', (e) => {
  const t = drag ? tk() : e.target.closest?.('#ticks');
  if (!room || !t) {
    if (over >= 0) {
      over = -1;
      tickTip(-1);
      ticks();
    }
    return;
  }
  const i = tickI(e.clientX - t.getBoundingClientRect().left);
  if (i == over && !drag) return;
  over = i;
  tickTip(i);
  if (drag && i != cur) book(i);
  else ticks();
});
const release = () => {
  if (!drag) return;
  drag = false;
  over = -1;
  tickTip(-1);
  ticks();
};
document.addEventListener('pointerup', release);
document.addEventListener('pointercancel', release);
addEventListener('keydown', (e) => {
  if (!room || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key == 'Escape') {
    if (putBack()) return;
    if (wall?.lean) return closer(false);
    if (finding) return find(false);
    if (view() != 'room') visit($('#back').href);
    return;
  }
  if (view() != 'books' || e.target.matches('input')) return;
  const line = e.target.id == 'ticks',
    k = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ...(line && { ArrowDown: -1, ArrowUp: 1, PageUp: -10, PageDown: 10 }),
    }[e.key];
  if (k) {
    e.preventDefault();
    Math.abs(k) > 1 ? book(cur + k) : step(k);
  } else if (line && e.key == 'Home') book(0);
  else if (line && e.key == 'End') book(data.books.length - 1);
});

// ---------------- the painted wall, where everything is alive ----------------
let wall = null,
  tiles = null,
  asleep = mem.get('wall-sleeps') == '1',
  waking = false,
  told = false;
// how long a picture takes, on average; `off` once it has been judged, or overruled
const pace = {
  n: 0,
  ms: 16,
  last: 0,
  off: new URLSearchParams(location.search).has('scale'),
};
/** It comes after everything else: the room is up and nothing is moving. */
async function wakeWall() {
  if (waking || !tiles || navigator.connection?.saveData) return;
  // not a byte of it before the page has opened: the opening needs the whole computer
  if (!root.classList.contains('ready')) return;
  waking = true;
  const still = async () => {
    while (!room.still) await new Promise((r) => setTimeout(r, 200));
  };
  try {
    await still();
    const answer = fetch('/room/wall.pack', { priority: 'low' });
    answer.catch(() => {});
    await room.hands(); // first what a visitor may want to pick up
    const { createWall } = await import('./wall/index.js');
    const w = createWall({
      room,
      tiles,
      calm,
      ui: { stage: root, eye: $('#eye'), cub: $('#cub'), hand: $('#hand') },
    });
    await w.load(answer);
    await still();
    wall = w;
    try {
      told = !!sessionStorage.getItem('wall');
    } catch {}
    wall.begin(told);
    wallAway(view() != 'room');
    window.__room.wall = wall;
    room.wake(900);
  } catch (e) {
    console.warn('The wall stays blank.', e);
  }
}
function wallAway(away) {
  if (!away) wakeWall();
  if (away) root.classList.remove('closer');
  if (wall) wall.away = away;
  $('#wall').hidden = away || !wall;
  $('#sleep').hidden = away || !wall || calm.matches;
  $('#sleep').textContent = asleep ? 'Wake the wall' : 'Rest the wall';
}
/** Once for every picture. Time passes on the wall only while somebody can look at it. */
function wallFrame() {
  if (!wall) return;
  // A computer that cannot keep up gets a painting that rests, and a room that moves.
  // It has had time to lower its sharpness first; waking the wall by hand overrules this.
  const n = performance.now(),
    ms = n - (pace.last || n);
  pace.last = n;
  if (view() == 'room' && !asleep && !pace.off && ms > 0 && ms < 2000) {
    pace.n++;
    pace.ms += (ms - pace.ms) * 0.04;
    if (pace.n > 250 && pace.ms > 50) {
      asleep = pace.off = true;
      wall.rest();
      wallAway(false);
    }
  }
  wall.frame(view() == 'room' && !asleep && !room.keep.held && !room.flying);
  if (told || !wall.told) return;
  told = true;
  try {
    sessionStorage.setItem('wall', 'told');
  } catch {}
}
function closer(on) {
  if (!wall || view() != 'room' || on == wall.lean || room.keep.held) return;
  wall.lean = on;
  room.par.x = room.par.y = 0;
  room.S.hover = null;
  tip(null);
  canvas.classList.remove('hit');
  root.classList.toggle('closer', on);
  marks();
  if (!on) signs(260);
  $(on ? '#back' : '#closer').focus({ preventScroll: true });
  room.wake(2000);
}
function sleep(on) {
  asleep = on;
  pace.off = true;
  mem.set('wall-sleeps', on ? '1' : '0');
  wallAway(view() != 'room');
}
/** Is this the painted part of the wall, with nothing in front of it? */
function painted(x, y) {
  if (!wall || view() != 'room') return null;
  const [x0, y0] = room.spot(room.portrait ? 2.05 : 2.5, 3.4),
    [, y1] = room.spot(0, 0);
  return x > x0 && y > y0 && y < y1 ? { kind: 'wall' } : null;
}
document.addEventListener('pointermove', (e) =>
  wall?.point(e.clientX, e.clientY, e.pointerType != 'touch'),
);
document.addEventListener('pointerleave', () => wall?.point(null));

// ---------------- the labels and the introduction hang in the room ----------------
function hang() {
  if (view() != 'room') return;
  const p = room.portrait,
    { W, H } = room;
  if (wall && !wall.lean) {
    const c = $('#closer'),
      [x, y] = room.spot(3.42, p ? -0.3 : 0.02, 0.01);
    c.style.transform = `translate(${clamp(x - c.offsetWidth / 2, 12, W - c.offsetWidth - 12)}px,${clamp(y - c.offsetHeight / 2, 60, H - c.offsetHeight - 66)}px)`;
  }
  $$('#signs a').forEach((a, i) => {
    const [x, y, z] = [
        // on the ledge between the covers; the sky above them belongs to the dragon
        [1.02, p ? 2.7 : 1.93, 0.08],
        [0, 0.62, 0.38],
        [W0.x, W0.y - 0.5, 0.08],
      ][i],
      [px, py] = room.spot(x, y, z),
      w = a.offsetWidth,
      h = a.offsetHeight;
    a.style.transform = `translate(${clamp(px - w / 2, 12, W - w - 8)}px,${clamp(py - h / 2, 60, H - h - 66)}px)`;
  });
  const hello = $('#hello'),
    left = p ? -2.08 : 0.98,
    // as far as the poster on a large screen, over the top of it where room is scarce
    right = p ? 2.02 : (W / 6.5) * 1.42 < 300 ? 2.8 : 2.4,
    [x, y] = room.spot(left, p ? 3.98 : 3.3, 0.01),
    [x2] = room.spot(right, 3.3, 0.01),
    // The lines are set once, for the camera at rest; until then they grow with the wall.
    wide =
      room.S.view != 'room' && hang.w
        ? hang.w
        : Math.round(
            Math.max(
              190,
              room.rest(right, 3.3, 0.01) - room.rest(left, 3.3, 0.01),
            ),
          ),
    grow = p || x2 - x < 190 ? 1 : (x2 - x) / wide,
    size = Math.abs(grow - 1) < 0.004 ? 1 : grow;
  hang.w = wide;
  if (hello.style.width != wide + 'px') hello.style.width = wide + 'px';
  // the last line ends above the painted sky, which begins 2.95 m up
  const tall = hello.offsetHeight * size,
    top = p ? y : Math.min(y, room.spot(0, 2.95)[1] - tall - 8);
  hello.style.transform = `translate(${x}px,${top}px) scale(${size})`;
  hello.style.visibility = !p && x2 - x < 200 ? 'hidden' : '';
}

// ---------------- ?speed : how smooth is it on this device? ----------------
const meter = new URLSearchParams(location.search).has('speed') && speed();
function speed() {
  const out = document.createElement('output'),
    t = [];
  out.style.cssText =
    'position:fixed;right:12px;top:12px;z-index:99;padding:8px 12px;border-radius:8px;background:#14285a;color:#fffaf2;font:600 14px/1.5 ui-monospace,monospace;white-space:pre;pointer-events:none';
  document.body.append(out);
  let opening = '';
  const sum = () => {
    const gaps = t.slice(1).map((n, i) => n - t[i]),
      mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    return `${Math.round(1000 / mean)} a second, longest wait ${Math.round(Math.max(...gaps))} ms`;
  };
  let shown = 0,
    ready = 0;
  return () => {
    const n = performance.now();
    ready ||= n;
    t.push(n);
    if (t.length < 3) return;
    if (!opening && !room.flying) {
      opening = `opening   ${sum()}\nstarted after ${(ready / 1000).toFixed(1)} s`;
      t.length = 0;
      return;
    }
    if (opening) while (n - t[0] > 3000) t.shift();
    if (n - shown < 500 || t.length < 3) return;
    shown = n;
    out.textContent = `${opening && opening + '\n'}now       ${sum()}\nsharpness ${room.R.getPixelRatio().toFixed(2)} of ${Math.min(devicePixelRatio, 2)}, wall ${wall ? (asleep ? 'resting' : 'awake') : 'not here yet'}`;
  };
}

// ---------------- start ----------------
/** The painting on the page is already drawing back: how large it is, and how fast it shrinks. */
function posterNow() {
  const a = $('#poster')?.getAnimations?.()[0],
    { duration } = a?.effect.getTiming() ?? {},
    [from, to] = a?.effect.getKeyframes().map((f) => +f.scale) ?? [];
  if (!a || !(from > to)) return {};
  const u = clamp(a.currentTime / duration);
  return {
    zoom: from + (to - from) * u,
    rate: u < 1 ? ((from - to) / duration) * 1000 : 0,
  };
}
async function start() {
  if (!root.classList.contains('three')) return;
  // Reading comes first: an essay opened directly shows its words before the room exists.
  try {
    const face = Promise.all(
      [
        '60px Gloock',
        '500 40px Oswald',
        '40px "Libre Caslon Text"',
        'italic 40px "Libre Caslon Text"',
        '600 40px "Archivo Narrow"',
        '500 40px Figtree',
        '700 40px Figtree',
        '800 40px Figtree',
      ].map((f) => document.fonts.load(f).catch(() => {})),
    );
    // A stalled connection gets the plain page rather than an endless wait.
    const [lib, deep, { createTiles }, json] = await Promise.race([
      Promise.all([
        import('./room.js'),
        import('./deep.js'),
        import('./wall/tiles.js'),
        fetch('/room.json').then((r) => r.json()),
        face,
      ]),
      new Promise((_, no) =>
        setTimeout(() => no(new Error('It took too long to load.')), 15000),
      ),
    ]);
    data = json;
    data.books.forEach((b) => {
      b.now = b.group == 'Reading now';
      b.y = +b.d.slice(0, 4) || 0;
    });
    W0 = lib.WIN;
    room = lib.createRoom(canvas, data, calm);
    room.calm = calm;
    room.deep = deep.createDeep(room, data);
    room.S.deep = true;
    room.S.shelf = false;
    room.setLook('azul');
    tiles = createTiles(room);
    tiles.start();
  } catch (e) {
    console.warn('The room could not be built, showing the plain page.', e);
    room = null;
    root.classList.remove('three');
    return;
  }
  cur = Math.max(0, room.nowI);
  room.S.cur = cur;
  setLight(T);
  lightSlider();
  const v = view();
  if (v != 'room' && v != 'lost' && v != 'play') room.go(v);
  fit();
  new ResizeObserver(fit).observe(root);
  addEventListener('resize', fit);
  await room.prepare();
  room.onframe = () => {
    wallFrame();
    hang();
    if (meter) meter();
    if (room.keep.held && room.keep.out > 0.9) root.classList.add('landed');
  };
  const opening =
    v == 'room' && !calm.matches && !sessionStorage.getItem('seen');
  try {
    sessionStorage.setItem('seen', '1');
  } catch {}
  if (v == 'play') {
    const e = data.essays[essayAt()];
    if (e?.place) room.view.jump(PLACES.indexOf(e.place));
  }
  arrive({ first: true });
  if (v != 'play') room.snap();
  $('#light').hidden = false;
  if (opening) {
    if (visit.n == 0) {
      room.open(posterNow());
      signs(2050);
      rise($('#hello p'), 1800, 36);
      move(
        $('#light'),
        [{ transform: 'translateY(200%)' }, { transform: 'none' }],
        900,
        { delay: 2300 },
      );
    }
  }
  // Not before the camera has drawn its own first frame: until then the canvas still
  // holds the rehearsal, and the finished room would flash before the opening.
  for (let i = 0; opening && i < 2; i++)
    await new Promise((r) => requestAnimationFrame(r));
  hang();
  root.classList.add('ready');
  window.__room = { room, visit, book, find, data, closer };
  if (view() == 'room') wakeWall();
}
start();
