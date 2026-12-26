import { mountTypewriter } from './typewriter.js';
// The paper is the page: the machine types the opening, scrolling lifts the sheet, and the sheet is the essay.
export function mountPaper(root, U, M, ESS, opt) {
  const doc = root.ownerDocument,
    INK = '#183b8b',
    LN = '#183b8b40',
    SHEET = '#fbf0dd',
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
    el = (t, p, c, h) => {
      const e = doc.createElement(t);
      if (c) e.style.cssText = c;
      if (h != null) e.textContent = h;
      if (p) p.appendChild(e);
      return e;
    },
    clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
    smooth = (t) => t * t * (3 - 2 * t);
  const EDGE = '0 8px 26px rgba(24,40,100,.22),0 0 0 1px rgba(44,62,120,.34)',
    TYPE = '"Special Elite","Courier New",monospace',
    THEME = opt.themes,
    when = (e) => e.when;
  root.textContent = '';
  root.style.position = 'relative';
  el(
    'style',
    root,
    '',
    `.tw-b>*{margin:0 0 1.05em}.tw-b h2{font-weight:400;font-size:1.45em;line-height:1.2;margin:1.5em 0 .5em;text-wrap:balance}.tw-b h3{font-weight:500;font-size:1.15em;line-height:1.3;margin:1.3em 0 .4em}.tw-b blockquote{margin:0 0 1.05em;padding-left:1.1em;border-left:2px solid ${INK}66;font-style:italic}.tw-b blockquote p{margin:0}.tw-b li{margin:.25em 0}.tw-b ul,.tw-b ol{padding-left:1.2em}.tw-b img{display:block;max-width:100%;max-height:420px;width:auto;margin:0 auto 14px}.tw-b hr{border:0;border-top:1px solid ${LN};margin:2em 0}.tw-t{overflow-x:auto}.tw-t table{border-collapse:collapse;width:100%;font-size:.84em;line-height:1.4;font-variant-numeric:tabular-nums}.tw-t th,.tw-t td{text-align:left;vertical-align:top;padding:10px 18px 10px 0;border-bottom:1px solid ${LN};font-weight:400}.tw-t th{font-style:italic;border-bottom-color:${INK}}.tw-b a{overflow-wrap:anywhere}.tw-s{transition:transform .25s}.tw-s:hover,.tw-s:focus-visible{transform:translateX(10px) rotate(0deg)!important}@media (prefers-reduced-motion:reduce){.tw-s{transition:none}}`,
  );
  const wrap = el('div', root, 'position:relative;overflow:clip'),
    pinB = el(
      'div',
      wrap,
      'position:sticky;top:0;z-index:1;pointer-events:none',
    ),
    pinF = el(
      'div',
      wrap,
      'position:sticky;top:0;z-index:3;pointer-events:none',
    ),
    CSSC = 'position:absolute;display:block;max-width:none';
  const cvB = el('canvas', pinB, CSSC),
    cvF = el('canvas', pinF, CSSC);
  cvB.setAttribute('aria-hidden', 'true');
  cvF.setAttribute('aria-hidden', 'true');
  const layer = el('div', wrap, 'position:relative;z-index:2'),
    stack = el('nav', layer, 'position:absolute;top:0;left:0');
  stack.setAttribute('aria-label', 'Other essays');
  const sheet = el('article', layer, 'position:relative;will-change:transform'),
    bg = el(
      'div',
      sheet,
      'position:absolute;top:0;bottom:0;background:' +
        SHEET +
        ';box-shadow:' +
        EDGE,
    ),
    inner = el('div', sheet, 'position:relative'),
    meta = el(
      'p',
      inner,
      'position:absolute;margin:0;left:0;right:0;font-size:18px;line-height:1.4;display:flex;flex-wrap:wrap;gap:0 18px;font-variant-numeric:tabular-nums;opacity:0',
    ),
    head = el('div', inner, 'position:relative;color:#1c3a86'),
    body = el('div', inner);
  body.className = 'tw-b';
  const foot = el('p', inner, 'margin:0;font-size:19px'),
    more = el(
      'a',
      foot,
      'display:inline-flex;align-items:center;min-height:44px',
      'Open this essay on its own page',
    );
  const hdr = el(
      'div',
      wrap,
      'position:absolute;left:0;right:0;top:0;z-index:4;display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 32px;align-items:center;box-sizing:border-box;pointer-events:none',
    ),
    h1 = el(
      'p',
      hdr,
      'margin:0;font-weight:400;line-height:1.08;letter-spacing:-.02em',
      'Writing',
    ),
    acts = el(
      'div',
      hdr,
      'display:flex;flex-wrap:wrap;gap:0 26px;pointer-events:auto',
    ),
    A = (t, f) => {
      const b = el(
        'button',
        acts,
        'min-height:44px;padding:0;background:none;border:0;font:inherit;color:' +
          INK +
          ';cursor:pointer;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px',
        t,
      );
      b.type = 'button';
      b.addEventListener('click', f);
      return b;
    };
  h1.setAttribute('aria-hidden', 'true');
  const read = A('Read on', () => {
      if (own) blank(false);
      mark.scrollIntoView({
        behavior: calm ? 'auto' : 'smooth',
        block: 'start',
      });
    }),
    try_ = A('Try a blank sheet', () => blank(!own)),
    all = A(opt.all, () =>
      list.scrollIntoView({
        behavior: calm ? 'auto' : 'smooth',
        block: 'start',
      }),
    );
  const mark = el('div', wrap, 'position:absolute;height:1px;width:1px;left:0'),
    ta = el(
      'textarea',
      wrap,
      'position:absolute;left:0;top:90px;width:100%;opacity:0;border:0;padding:0;resize:none;font-size:16px;z-index:5;cursor:text;display:none',
    );
  ta.maxLength = 420;
  ta.spellcheck = false;
  ta.setAttribute('aria-label', 'Type on the typewriter');
  // the list below is real HTML from the server: every title there is a link to its own page
  const list = opt.list;
  let u = 1.195,
    H = 760,
    w = 0,
    wide = true,
    cur = ESS[0],
    own = false,
    dead = false,
    fx = 0,
    ff = 0,
    T = null,
    spans = new Map(),
    rowsN = 6,
    top0 = 0,
    p = 0,
    ready = false,
    offY = 0,
    textW = 610,
    timers = [];
  const later = (f, t) => timers.push(setTimeout(() => dead || f(), t));
  function heads(e) {
    // real words for readers and search engines, over the letters the machine strikes
    [...head.children].forEach((c) => c.remove());
    spans.clear();
    const hide =
      'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);margin:0';
    if (e) {
      el('h2', head, hide, e.title);
      el('p', head, hide, e.typed);
    }
  }
  function fill(e) {
    cur = e;
    heads(e);
    body.replaceChildren(e.body());
    more.href = e.href;
    meta.textContent = '';
    el('span', meta, 'font-style:italic;color:' + THEME[e.k][1], THEME[e.k][0]);
    el('span', meta, '', when(e));
    el('span', meta, '', e.mins + ' min');
    stackUp();
  }
  function stackUp() {
    stack.textContent = '';
    ESS.filter((e) => e !== cur).forEach((e, i) => {
      const a = [-0.5, 0.7, -0.3, 0.5, -0.7, 0.3, -0.4, 0.6][i % 8],
        b = el(
          'button',
          stack,
          `position:absolute;top:${i * 112}px;left:${[0, 14, 4, 18, 8, 0, 12, 6][i % 8]}px;width:440px;height:${i === 7 ? 150 : 300}px;padding:20px 24px 0 ${stackPad}px;box-sizing:border-box;display:flex;align-items:flex-start;text-align:left;background:${SHEET};border:0;box-shadow:${EDGE};transform:rotate(${a}deg);font:18px/1.35 ${TYPE};color:${INK};cursor:pointer`,
          e.title,
        );
      b.type = 'button';
      b.className = 'tw-s';
      b.addEventListener('click', () => pick(e));
    });
  }
  let stackPad = 120;
  const count = (e) => {
    let n = 0;
    for (const t of [e.title, e.typed]) {
      let c = 0;
      n++;
      for (const x of t.split(' ')) {
        if (c && c + 1 + x.length > 34) {
          n++;
          c = 0;
        }
        c += x.length + (c ? 1 : 0);
      }
    }
    return n + 1;
  };
  function frame(x, feed, page) {
    fx = x;
    ff = feed;
    const live = new Set();
    page.rows.forEach(
      (R, r) =>
        R &&
        R.forEach((l) => {
          live.add(l.ref);
          if (!spans.has(l.ref)) {
            const s = el(
              'span',
              head,
              `position:absolute;left:${(l.col * 15 + 3.75) * u}px;top:${r * 32 * u}px;width:${15 * u}px;text-align:center;font:${24 * u}px/${32 * u}px ${TYPE};transform:translate(${(((l.n * 7919) % 13) - 6) / 11}px,${(((l.n * 104729) % 17) - 8) / 8}px) rotate(${(((l.n * 31) % 9) - 4) / 5}deg);opacity:${0.86 + ((l.n * 37) % 14) / 100}`,
              l.c,
            );
            s.setAttribute('aria-hidden', 'true');
            s._at = [l.col, r];
            spans.set(l.ref, s);
          }
        }),
    );
    for (const [k, s] of spans)
      if (!live.has(k)) {
        s.remove();
        spans.delete(k);
      }
    if (own)
      head.style.height = Math.max(3, page.rows.length + 2) * 32 * u + 'px';
    place();
  }
  function place() {
    // everything that depends on scroll
    if (!w) return;
    const s = -wrap.getBoundingClientRect().top + scroller(),
      e = own ? 0 : clamp(s / (H * 0.8), 0, 1),
      k = smooth(e);
    p = e;
    const sink = k * H * 1.02,
      x0 = offX + (526 + fx) * u + 34 * u,
      x1 = wide
        ? Math.max(48 + 125, (w - textW - 250 - 330) / 2 + 125)
        : (w - textW) / 2,
      x = x0 + (x1 - x0) * k,
      pad = 34 * u + ((wide ? 125 : x1) - 34 * u) * k,
      grow = wide ? 62 * k : 34 * k;
    cvB.style.transform = cvF.style.transform = `translateY(${sink}px)`;
    const strike = offY + 556 * u,
      y0 = strike - ff * u - 24 * u,
      y1 = H * 0.8 + (wide ? 118 : 92),
      y = y0 + (y1 - y0) * k;
    body.style.opacity = clamp(k * 9, 0, 1);
    sheet.style.transform = `translate(${x}px,${y}px)`;
    bg.style.left = bg.style.right = -pad + 'px';
    bg.style.top = -((38 + 62 * (1 - k)) * u + grow) + 'px';
    meta.style.top = -(wide ? 44 : 38) + 'px';
    meta.style.opacity = clamp(k * 3 - 2, 0, 1);
    const cut = Math.max(0, s) + offY + 624 * u + sink - y;
    sheet.style.clipPath =
      e >= 1 ? 'none' : `inset(-240px -160px calc(100% - ${cut}px) -160px)`;
    hdr.style.opacity = clamp(1 - k * 2.4, 0, 1);
    hdr.style.visibility = k > 0.45 ? 'hidden' : 'visible';
    if (wide) {
      stack.style.visibility = k > 0.02 ? 'visible' : 'hidden';
      stack.style.transform = `translate(${x + textW + pad + 42 - stackPad - (1 - k) * 300}px,${y + 40}px)`;
    }
    pinF.style.visibility = pinB.style.visibility =
      e >= 1 ? 'hidden' : 'visible';
    if (e > 0.06 && T && ready && T.typing) T.finish();
  }
  let offX = 0;
  const sc = () => {
      let n = root.parentElement;
      while (n && n !== doc.body) {
        const o = getComputedStyle(n).overflowY;
        if (
          (o === 'auto' || o === 'scroll') &&
          n.scrollHeight > n.clientHeight + 2
        )
          return n;
        n = n.parentElement;
      }
      return null;
    },
    scroller = () => {
      const n = sc();
      return n ? n.getBoundingClientRect().top : 0;
    };
  function size() {
    w = root.clientWidth;
    if (!w) return;
    wide = w >= 1060;
    const n = sc(),
      vh = n ? n.clientHeight : innerHeight,
      nu = wide ? 1.195 : Math.min(1.195, (w - 20) / 578);
    H = clamp(vh, 520, 940);
    const cw = 1590 * nu,
      ch = 1170 * nu;
    offX = w / 2 - 815 * nu;
    const seenH = Math.min(H, opt.first || H);
    offY = Math.round(
      Math.max(
        wide ? (H < 780 ? -138 - Math.min(96, 780 - H) : -138) : -60,
        seenH - (seenH > 700 ? 870 : 790) * nu,
      ),
    );
    // On a phone, sit under the buttons with just enough room for the typed opening.
    if (!wide)
      offY = Math.min(
        offY,
        Math.round(
          Math.max(
            -60,
            130 + (Math.max(...ESS.map(count)) * 32 + 90 - 556) * nu,
          ),
        ),
      );
    for (const c of [cvB, cvF]) {
      c.style.width = cw + 'px';
      c.style.height = ch + 'px';
      c.style.left = offX + 'px';
      c.style.top = offY + 'px';
    }
    pinB.style.height = H + 'px';
    pinF.style.height = H + 'px';
    pinF.style.marginTop = -H + 'px';
    layer.style.marginTop = -H + 'px';
    mark.style.top = H * 0.8 + 'px';
    ta.style.height = H - 100 + 'px';
    if (nu !== u || !textW) {
      u = nu;
      for (const s of spans.values()) {
        const [c, r] = s._at;
        s.style.left = (c * 15 + 3.75) * u + 'px';
        s.style.top = r * 32 * u + 'px';
        s.style.width = 15 * u + 'px';
        s.style.font = `${24 * u}px/${32 * u}px ${TYPE}`;
      }
    }
    u = nu;
    textW = Math.round(510 * u);
    if (!wide) textW = Math.min(w - 48, 610);
    sheet.style.width = textW + 'px';
    body.style.fontSize = textW > 560 ? '22px' : '20px';
    body.style.lineHeight = 1.52;
    hdr.style.padding = wide ? '22px 48px 0' : '14px 24px 0';
    h1.style.fontSize = wide ? '64px' : '46px';
    stack.style.display = wide ? 'block' : 'none';
    lay();
    if (T) T.kick && T.kick();
    place();
  }
  function lay() {
    head.style.height = own ? '' : count(cur) * 32 * u + 14 + 'px';
    body.style.display = own ? 'none' : '';
    meta.style.display = own ? 'none' : 'flex';
    more.style.visibility = own ? 'hidden' : 'visible';
    foot.style.paddingBottom = wide ? '64px' : '36px';
    const bottom = offY + 556 * u;
    layer.style.paddingBottom = own
      ? '0'
      : Math.max(120, Math.round(H * 0.8 + (wide ? 118 : 92)) + 40) + 'px';
    layer.style.minHeight = (own ? H : Math.max(H * 1.9, 1100)) + 'px';
  }
  const parts = (e) => [
    { text: e.title, tone: 0 },
    { text: '' },
    { text: e.typed, tone: 0 },
  ];
  function pick(e) {
    if (own) blank(false, true);
    const up = p > 0.02 || list.getBoundingClientRect().top < H;
    if (up)
      wrap.scrollIntoView({
        behavior: calm ? 'auto' : 'smooth',
        block: 'start',
      });
    later(
      () => {
        if (!calm) {
          const g = sheet.cloneNode(true);
          g.setAttribute('aria-hidden', 'true');
          g.style.position = 'absolute';
          g.style.top = 0;
          g.style.zIndex = 1;
          g.style.height = '700px';
          layer.appendChild(g);
          const t = g.style.transform;
          g.animate(
            [
              { transform: t, opacity: 1 },
              {
                transform: t + ' translateY(-520px) rotate(-5deg)',
                opacity: 0,
              },
            ],
            { duration: 620, easing: 'cubic-bezier(.5,0,.8,.5)' },
          ).onfinish = () => g.remove();
        }
        fill(e);
        T.load(parts(e));
        lay();
        place();
        if (opt.moved) opt.moved(e);
      },
      up && !calm ? 650 : 0,
    );
  }
  function blank(v, quiet) {
    own = v;
    try_.textContent = v ? 'Back to the essay' : 'Try a blank sheet';
    ta.style.display = v ? 'block' : 'none';
    heads(v ? null : cur);
    lay();
    if (v) {
      ta.value = '';
      T.text('');
      T.focus(true);
      ta.focus({ preventScroll: true });
    } else {
      T.focus(false);
      if (!quiet) T.load(parts(cur));
    }
    place();
  }
  ta.addEventListener('input', () => T.text(ta.value));
  ta.addEventListener('focus', () => own && T.focus(true));
  ta.addEventListener('blur', () => T.focus(false));
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      blank(false);
      try_.focus();
    }
  });
  let raf = 0;
  const on = () => {
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!dead) place();
      });
  };
  doc.addEventListener('scroll', on, true);
  addEventListener('resize', on);
  const ro = new ResizeObserver(() => {
    size();
  });
  ro.observe(root);
  fill(cur);
  size();
  T = mountTypewriter(cvF, cvB, U, M, { dpr: opt.dpr, frame });
  T.still(calm);
  T.ready.then(() => {
    if (dead) return;
    ready = true;
    T.load(parts(cur));
    size();
  });
  root._ui = {
    get T() {
      return T;
    },
    pick,
    blank,
    get p() {
      return p;
    },
    get H() {
      return H;
    },
    ESS,
  };
  return {
    destroy() {
      dead = true;
      timers.forEach(clearTimeout);
      doc.removeEventListener('scroll', on, true);
      removeEventListener('resize', on);
      ro.disconnect();
      if (T) T.destroy();
    },
  };
}
