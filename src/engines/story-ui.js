import { mountStory } from './story.js';
export function storyUI(root, U, META, STOPS, opt) {
  const doc = root.ownerDocument,
    INK = '#183b8b',
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
    el = (t, p, c, h) => {
      const e = doc.createElement(t);
      if (c) e.style.cssText = c;
      if (h != null) e.textContent = h;
      if (p) p.appendChild(e);
      return e;
    };
  root.textContent = '';
  const narrow = () => root.clientWidth < 760;
  const stage = el(
    'div',
    root,
    'position:relative;overflow:hidden;touch-action:pan-y;cursor:pointer;outline-offset:-4px;outline-color:#183b8b;user-select:none;-webkit-user-select:none',
  );
  stage.tabIndex = 0;
  stage.setAttribute('role', 'button');
  const pic = el(
    'img',
    stage,
    'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:opacity .5s',
  );
  pic.alt = '';
  const cv = el(
    'canvas',
    stage,
    'position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .5s',
  );
  const text = el(
      'div',
      root,
      'display:grid;gap:8px 48px;align-items:start;box-sizing:border-box',
    ),
    L = el('div', text),
    yr = el(
      'h1',
      L,
      'margin:0;font-weight:400;line-height:1.05;letter-spacing:-.02em;text-wrap:balance',
    ),
    pl = el('p', L, 'margin:6px 0 0;font-size:21px;line-height:1.35');
  const R = el('div', text, 'display:flex;flex-direction:column;gap:12px'),
    say = el(
      'p',
      R,
      'margin:0;font-size:25px;line-height:1.36;max-width:46ch;min-height:2.72em;transition:opacity .35s;text-wrap:pretty',
    );
  say.setAttribute('aria-live', 'polite');
  const row = el(
      'div',
      R,
      'display:flex;flex-wrap:wrap;gap:8px 24px;align-items:center',
    ),
    BT = 'min-height:44px;font:inherit;color:' + INK + ';cursor:pointer;',
    LK =
      'padding:0;background:none;border:0;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px',
    on = el(
      'button',
      row,
      BT +
        'min-width:104px;padding:0 22px;background:' +
        INK +
        ';color:#fbf0e2;border:1px solid ' +
        INK,
    ),
    link = el(
      'a',
      row,
      'display:inline-flex;align-items:center;min-height:44px',
      'Find the book',
    ),
    back = el('button', row, BT + LK, 'Go back'),
    away = el('button', row, BT + LK, 'Take me somewhere else'),
    all = el('button', row, BT + LK, opt.all || '');
  all.addEventListener('click', () => opt.toList());
  on.type = away.type = back.type = all.type = 'button';
  const line = el(
    'div',
    root,
    'position:relative;height:74px;touch-action:none;box-sizing:border-box',
  );
  line.setAttribute('role', 'group');
  line.setAttribute('aria-label', 'Travel in time');
  el(
    'div',
    line,
    'position:absolute;left:0;right:0;top:21px;height:1px;background:' +
      INK +
      ';opacity:.55',
  );
  const dot = el(
    'div',
    line,
    'position:absolute;top:13px;width:17px;height:17px;margin-left:-8.5px;border-radius:50%;background:' +
      INK +
      ';pointer-events:none',
  );
  const at = STOPS.map((s, i) => ((i + 0.5) / STOPS.length) * 100),
    btn = STOPS.map((s, i) => {
      const b = el(
        'button',
        line,
        'position:absolute;top:0;transform:translateX(-50%);min-width:44px;min-height:66px;padding:36px 12px 0;background:none;border:0;font:inherit;font-size:19px;line-height:1.3;white-space:nowrap;color:' +
          INK +
          ';cursor:pointer;font-variant-numeric:tabular-nums;left:' +
          at[i] +
          '%',
      );
      b.type = 'button';
      b.setAttribute('aria-label', s.year + '. ' + s.place);
      b._l = el('span', b, '', s.short);
      el(
        'span',
        b,
        'position:absolute;left:50%;top:17px;width:9px;height:9px;margin-left:-4.5px;border-radius:50%;background:#f8e6d3;box-shadow:0 0 0 1.5px ' +
          INK +
          ' inset',
      );
      b.addEventListener('click', () => go(i));
      return b;
    });
  let eo,
    G = null,
    i = opt.first,
    step = 0,
    busy = false,
    dead = false,
    flat = false;
  const S = () => STOPS[i],
    timers = [],
    later = (f, t) => timers.push(setTimeout(() => dead || f(), t)),
    last = () => step === S().lines.length;
  const place = (n) => {
    dot.style.left = at[n] + '%';
    btn.forEach((b, j) => {
      b.setAttribute('aria-pressed', j === n ? 'true' : 'false');
      b.style.textDecoration = j === n ? 'underline' : 'none';
      b.style.textUnderlineOffset = '5px';
    });
    labels();
  };
  // on a phone there is room for one date at a time: the one you are in
  const labels = () =>
    btn.forEach((b, j) => {
      b._l.style.visibility =
        narrow() &&
        STOPS.length > 4 &&
        b.getAttribute('aria-pressed') !== 'true'
          ? 'hidden'
          : 'visible';
      b.style.paddingLeft = b.style.paddingRight = narrow() ? '0' : '12px';
      b.style.width = narrow() ? '44px' : 'auto';
      b._l.style.cssText += narrow()
        ? ';position:absolute;left:50%;transform:translateX(-50%)'
        : ';position:static;transform:none';
    });
  const still = () =>
      step ? U[S().k + '-' + S().pics[step]] : U[S().k + '-still'],
    verb = () => (last() ? 'Start again' : step ? 'Go on' : 'Go in');
  // the title comes only at the end, once you have been there
  function words() {
    const s = S(),
      end = last();
    yr.textContent = s.year;
    pl.textContent = s.place;
    say.textContent = '';
    if (end) {
      el('span', say, 'display:block;font-style:italic', s.title);
      el('span', say, 'display:block', s.author + '. The rest is in the book.');
    } else say.textContent = s.lines[step];
    say.style.opacity = 1;
    on.textContent = verb();
    link.style.display = end ? 'inline-flex' : 'none';
    link.href = s.link;
    link.target = '_blank';
    link.rel = 'noopener';
    back.style.display = step && !end ? '' : 'none';
    away.style.display = !step || end ? '' : 'none';
    all.style.display = opt.all && !narrow() && (!step || end) ? '' : 'none';
    stage.setAttribute('aria-label', s.alts[step] + ' ' + verb() + '.');
  }
  async function swap() {
    pic.style.opacity = 0;
    await new Promise((r) => later(r, calm ? 0 : 350));
    pic.style.objectFit = step ? 'cover' : 'contain';
    pic.src = still();
    pic.style.opacity = 1;
  }
  async function move(n) {
    if (busy || dead) return;
    busy = true;
    const s = S(),
      was = step,
      held = doc.activeElement;
    step = n > s.lines.length ? 0 : n;
    say.style.opacity = 0;
    on.style.opacity = 0.55;
    stage.style.cursor = 'default';
    const slow = setTimeout(() => {
      if (!dead && G && !G.busy) on.textContent = 'One moment';
    }, 500);
    try {
      if (flat || !G) throw 0;
      const p = G.fly(step);
      await p;
    } catch (e) {
      if (!dead) await swap();
    }
    clearTimeout(slow);
    if (dead) return;
    busy = false;
    on.style.opacity = 1;
    stage.style.cursor = 'pointer';
    words();
    if (held === back && back.style.display === 'none')
      on.focus({ preventScroll: true });
    if (was === 0 && opt.moved) opt.moved(s);
  }
  on.addEventListener('click', () => move(step + 1));
  back.addEventListener('click', () => move(step - 1));
  async function go(n) {
    if (busy || n === i) return;
    busy = true;
    const dir = n > i ? 1 : -1;
    dot.style.transition = calm ? 'none' : 'left 3s cubic-bezier(.6,0,.3,1)';
    say.style.opacity = 0;
    R.style.visibility = 'hidden';
    place(n);
    try {
      if (flat || !G) throw 0;
      if (step && !last()) {
        cv.style.opacity = 0;
        await new Promise((r) => later(r, calm ? 0 : 450));
        await G.show(S().k, 0);
        cv.style.opacity = 1;
        await new Promise((r) => later(r, calm ? 0 : 350));
      }
      i = n;
      step = 0;
      been.add(n);
      await G.load(S().k);
      later(
        () => {
          yr.textContent = S().year;
          pl.textContent = S().place;
        },
        calm ? 0 : 1700,
      );
      await G.go(S().k, dir);
    } catch (e) {
      i = n;
      step = 0;
      been.add(n);
      await swap();
    }
    if (dead) return;
    busy = false;
    R.style.visibility = 'visible';
    words();
  }
  away.addEventListener('click', () => {
    let pool = STOPS.map((_, j) => j).filter((j) => j !== i && !been.has(j));
    if (!pool.length) {
      been.clear();
      pool = STOPS.map((_, j) => j).filter((j) => j !== i);
    }
    go(pool[Math.floor(Math.random() * pool.length)]);
  });
  line.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const n = Math.min(STOPS.length - 1, Math.max(0, i + d));
    if (n !== i && !busy) {
      btn[n].focus();
      go(n);
    }
  });
  const been = new Set([i]);
  let drag = null,
    grab = null;
  line.addEventListener('pointerdown', (e) => {
    if (!busy) drag = { x: e.clientX, m: 0 };
  });
  const toLine = (e) => {
    const r = line.getBoundingClientRect();
    return Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
  };
  const mv = (e) => {
    if (drag) {
      if (!drag.m && Math.abs(e.clientX - drag.x) < 6) return;
      drag.m = 1;
      dot.style.transition = 'none';
      dot.style.left = toLine(e) + '%';
    } else if (grab) {
      const w = stage.clientWidth;
      if (Math.hypot(e.clientX - grab.x0, e.clientY - grab.y0) > 6) grab.m = 1;
      if (grab.m) {
        stage.style.cursor = 'grabbing';
        if (G)
          G.nudge(
            (-(e.clientX - grab.x) / w) * 2.2,
            ((e.clientY - grab.y) / w) * 1.6,
          );
      }
      grab.x = e.clientX;
      grab.y = e.clientY;
    }
  };
  const up = (e) => {
    if (drag && drag.m && e.type === 'pointerup') {
      const x = toLine(e),
        n = at.reduce(
          (b, v, j) => (Math.abs(v - x) < Math.abs(at[b] - x) ? j : b),
          0,
        );
      if (n === i) {
        dot.style.transition = calm ? 'none' : 'left .3s';
        place(i);
      } else go(n);
    } else if (drag && drag.m) place(i);
    drag = null;
    if (grab) {
      stage.style.cursor = 'pointer';
      if (!grab.m && e.type === 'pointerup') move(step + 1);
    }
    grab = null;
  };
  stage.addEventListener('pointerdown', (e) => {
    if (e.button || busy) return;
    grab = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, m: 0 };
  });
  doc.addEventListener('pointermove', mv);
  doc.addEventListener('pointerup', up);
  doc.addEventListener('pointercancel', up);
  stage.addEventListener('dragstart', (e) => e.preventDefault());
  if (!calm) {
    stage.addEventListener('pointermove', (e) => {
      if (grab || e.pointerType !== 'mouse' || !G) return;
      const r = stage.getBoundingClientRect();
      G.hover(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -(((e.clientY - r.top) / r.height) * 2 - 1),
      );
    });
    stage.addEventListener('pointerleave', () => G && G.hover(0, 0));
  }
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      move(step + 1);
      return;
    }
    const d = {
      ArrowLeft: [-0.2, 0],
      ArrowRight: [0.2, 0],
      ArrowUp: [0, 0.12],
      ArrowDown: [0, -0.12],
    }[e.key];
    if (d && G) {
      e.preventDefault();
      G.nudge(...d);
    }
  });
  const viewH = () => {
    let n = root.parentElement;
    while (n && n !== doc.body) {
      const o = getComputedStyle(n).overflowY;
      if ((o === 'auto' || o === 'scroll') && n.clientHeight > 300)
        return n.clientHeight;
      n = n.parentElement;
    }
    return innerHeight;
  };
  function size() {
    const w = root.clientWidth,
      m = narrow(),
      h = m
        ? Math.round(Math.min(460, w * 1.08))
        : Math.round(
            Math.min(
              720,
              w * 0.5,
              Math.max(290, w * 0.352, viewH() - 88 - 196),
            ),
          );
    stage.style.height = h + 'px';
    const pad = m ? 24 : Math.max(48, (w - 1240) / 2);
    text.style.padding = (m ? 16 : 18) + 'px ' + pad + 'px 0';
    text.style.gridTemplateColumns = m
      ? 'minmax(0,1fr)'
      : 'minmax(0,.8fr) minmax(0,1.2fr)';
    yr.style.fontSize = (m ? 40 : 56) + 'px';
    line.style.margin = (m ? 18 : 10) + 'px ' + pad + 'px 0';
    btn.forEach((b) => {
      b.style.fontSize = m ? '17px' : '19px';
    });
    labels();
    if (all.style.display !== 'none' || !step)
      all.style.display =
        opt.all && !m && !busy && (!step || last()) ? '' : 'none';
  }
  const ro = new ResizeObserver(size);
  ro.observe(root);
  addEventListener('resize', size);
  size();
  pic.style.objectFit = step ? 'cover' : 'contain';
  pic.src = still();
  place(i);
  words();
  try {
    G = mountStory(
      cv,
      U,
      META,
      (eo = {
        calm,
        dpr: opt.dpr,
        onLost: () => {
          flat = true;
          cv.style.opacity = 0;
          pic.style.objectFit = step ? 'cover' : 'contain';
          pic.src = still();
          pic.style.opacity = 1;
        },
      }),
    );
  } catch (e) {
    G = null;
  }
  if (G)
    (doc.fonts
      ? doc.fonts.load('40px "EB Garamond"').catch(() => 0)
      : Promise.resolve()
    )
      .then(() => G.ready)
      .then(() => G.show(S().k))
      .then(() => {
        if (dead) return;
        root.dataset.mode = 'moving';
        later(() => {
          cv.style.opacity = 1;
          later(() => {
            if (!flat) pic.style.opacity = 0;
          }, 450);
        }, 80);
      })
      .catch((e) => {
        flat = true;
        root.dataset.mode = 'still';
        root._err = e;
        console.warn('The story will use still pictures.', e);
      });
  else root.dataset.mode = 'still';
  const visit = (n) => {
    stage.scrollIntoView({
      behavior: calm ? 'auto' : 'smooth',
      block: 'center',
    });
    stage.focus({ preventScroll: true });
    const t = () => {
      if (dead || n < 0) return;
      if (busy) later(t, 200);
      else go(n);
    };
    later(t, calm ? 0 : 700);
  };
  root._ui = {
    visit,
    go,
    move,
    get eo() {
      return eo;
    },
    get err() {
      return root._err;
    },
    get G() {
      return G;
    },
    get step() {
      return step;
    },
    get busy() {
      return busy;
    },
    get k() {
      return S().k;
    },
  };
  return {
    visit,
    destroy() {
      dead = true;
      removeEventListener('resize', size);
      timers.forEach(clearTimeout);
      doc.removeEventListener('pointermove', mv);
      doc.removeEventListener('pointerup', up);
      doc.removeEventListener('pointercancel', up);
      ro.disconnect();
      if (G) G.destroy();
    },
  };
}
