import { mountRio } from './rio.js';
export function rioUI(root, U, M, opt) {
  const doc = root.ownerDocument,
    el = (t, p, css, h) => {
      const e = doc.createElement(t);
      if (css) e.style.cssText = css;
      if (h != null) e.textContent = h;
      if (p) p.appendChild(e);
      return e;
    },
    m = opt.phone,
    INK = '#183b8b',
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const P = {
      boats: [
        'The boats',
        'Guanabara Bay',
        'Sailing boats at anchor on the bay, with the city behind them.',
      ],
      shore: [
        'The shore',
        'The foot of the hill',
        'Houses, rocks and trees at the edge of the water.',
      ],
      urca: [
        'Morro da Urca',
        'Morro da Urca',
        'The lower hill, where the cable car stops halfway up.',
      ],
      cable: [
        'The cable car',
        'The cable car',
        'Running since 1912, in two stages from the shore to the top.',
      ],
      sugarloaf: [
        'Sugarloaf',
        'Sugarloaf Mountain',
        'A single piece of granite, 396 metres above the bay.',
      ],
    },
    keys = Object.keys(P);
  root.replaceChildren();
  const btn =
    'min-height:44px;padding:0 16px;border:1px solid ' +
    INK +
    ';border-radius:999px;background:transparent;font:inherit;font-size:18px;color:' +
    INK +
    ';cursor:pointer';
  const stage = el(
    'div',
    root,
    `position:relative;width:100%;aspect-ratio:${m ? '5 / 4' : '2 / 1'};touch-action:pan-y;cursor:grab;user-select:none;-webkit-user-select:none;overflow:hidden`,
  );
  stage.tabIndex = 0;
  stage.setAttribute('role', 'group');
  stage.setAttribute(
    'aria-label',
    'Rio de Janeiro, a drawing you can move through. Arrow keys look around, plus and minus move closer or away, Escape goes back to the whole bay.',
  );
  const pic = el(
    'img',
    stage,
    'position:absolute;left:0;top:50%;transform:translateY(-50%);width:100%;height:auto;transition:opacity .8s',
  );
  pic.src = opt.still;
  pic.alt =
    'Ink drawing of Sugarloaf Mountain and sailing boats in Guanabara Bay, Rio de Janeiro';
  pic.draggable = false;
  const cv = el(
    'canvas',
    stage,
    'position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .8s',
  );
  cv.setAttribute('aria-hidden', 'true');
  const pins = {};
  let at = {},
    stop = 'bay',
    moving = !calm;
  if (!m)
    for (const k of keys) {
      const b = (pins[k] = el(
        'button',
        stage,
        'position:absolute;left:0;top:0;min-height:44px;padding:0 4px;border:0;background:transparent;font:inherit;font-size:18px;color:' +
          INK +
          ';cursor:pointer;opacity:0;transition:opacity .35s;white-space:nowrap',
      ));
      el(
        'span',
        b,
        'display:block;background:#fdf3e4;border-radius:999px;padding:2px 14px 3px;box-shadow:0 1px 5px rgba(24,40,100,.28);line-height:1.35',
        P[k][0],
      );
      b.onclick = (e) => {
        e.stopPropagation();
        go(k);
      };
      b.tabIndex = -1;
    }
  const bar = el(
      'div',
      root,
      `display:flex;flex-wrap:wrap;gap:14px 32px;justify-content:space-between;align-items:flex-start;padding:${m ? '10px 24px 0' : '12px 0 0'}`,
    ),
    cap = el(
      'div',
      bar,
      `flex:1 1 ${m ? '100%' : '340px'};min-height:${m ? 86 : 62}px`,
    ),
    ct = el('p', cap, 'margin:0;font-size:24px;line-height:1.25'),
    cd = el(
      'p',
      cap,
      'margin:2px 0 0;font-size:18px;line-height:1.4;max-width:62ch',
    );
  cap.setAttribute('role', 'status');
  const ctl = el(
      'div',
      bar,
      'display:flex;flex-wrap:wrap;gap:10px;align-items:center',
    ),
    B = (t, f) => {
      const b = el('button', ctl, btn, t);
      b.type = 'button';
      b.onclick = f;
      return b;
    };
  const home = B('Back to the whole bay', () => go('bay')),
    chips = {};
  for (const k of keys) {
    if (m) chips[k] = B(P[k][0], () => go(k));
  }
  const next = m
      ? null
      : B('Take me somewhere', () =>
          go(keys[(keys.indexOf(stop) + 1) % keys.length]),
        ),
    near = B('Closer', () => R && R.zoom(0.8)),
    away = B('Further', () => R && R.zoom(1.25)),
    pause = B('', () => {
      moving = !moving;
      R && R.still(!moving);
      label();
    });
  const label = () => {
    pause.textContent = moving ? 'Pause the water' : 'Move the water';
  };
  function show() {
    const b = stop === 'bay';
    ct.textContent = b ? 'Rio de Janeiro' : P[stop][1];
    cd.textContent = b ? opt.line : P[stop][2];
    home.style.display = b ? 'none' : '';
    if (next)
      next.textContent = b
        ? 'Take me somewhere'
        : 'Next: ' + P[keys[(keys.indexOf(stop) + 1) % keys.length]][0];
    for (const k in chips) {
      chips[k].setAttribute('aria-pressed', String(k === stop));
      chips[k].style.background = k === stop ? INK : 'transparent';
      chips[k].style.color = k === stop ? '#fdf3e4' : INK;
    }
  }
  function go(k) {
    stop = k;
    R && R.go(k);
    show();
  }
  const R = mountRio(cv, U, M, {
    still: calm,
    instant: calm,
    onFrame(p, s) {
      if (m) {
        at = p;
        return;
      }
      at = p;
      const w = stage.clientWidth,
        h = stage.clientHeight;
      for (const k in pins) {
        const q = p[k],
          on =
            q &&
            s === 'bay' &&
            q.x > 0.03 &&
            q.x < 0.97 &&
            q.y > 0.02 &&
            q.y < 0.98,
          b = pins[k];
        b.style.opacity = on ? 1 : 0;
        b.style.pointerEvents = on ? 'auto' : 'none';
        b.tabIndex = on ? 0 : -1;
        if (on)
          b.style.transform = `translate(${(q.x * w).toFixed(1)}px,${(q.y * h).toFixed(1)}px) translate(-50%,-50%)`;
      }
    },
  });
  // without WebGL, or a layer of the drawing, the picture stays and the controls go
  function fixed() {
    ctl.style.display = 'none';
    for (const k in pins) pins[k].style.display = 'none';
    stage.style.cursor = 'default';
    opt.line = opt.plain;
    show();
    root.dataset.mode = 'still';
  }
  if (R)
    R.ready
      .then(() => {
        cv.style.opacity = 1;
        pic.style.opacity = 0;
        root.dataset.mode = 'moving';
      })
      .catch(fixed);
  else fixed();
  const pt = new Map();
  let gap = 0,
    moved = 0;
  stage.onpointerdown = (e) => {
    pt.set(e.pointerId, [e.clientX, e.clientY]);
    moved = 0;
    if (pt.size === 1 && !e.target.closest('button')) {
      try {
        stage.setPointerCapture(e.pointerId);
      } catch (x) {}
      stage.style.cursor = 'grabbing';
    }
    gap = 0;
  };
  stage.onpointermove = (e) => {
    const a = pt.get(e.pointerId);
    if (!a || !R) return;
    const r = stage.getBoundingClientRect(),
      dx = e.clientX - a[0],
      dy = e.clientY - a[1];
    pt.set(e.pointerId, [e.clientX, e.clientY]);
    moved += Math.abs(dx) + Math.abs(dy);
    if (pt.size === 2) {
      const [p, q] = [...pt.values()],
        g = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (gap) R.zoom(gap / g);
      gap = g;
      return;
    }
    R.look(
      (dx / r.width) * 0.9,
      e.pointerType === 'touch' ? 0 : (dy / r.height) * 0.5,
    );
  };
  const up = (e) => {
    const had = pt.delete(e.pointerId);
    stage.style.cursor = 'grab';
    if (
      !had ||
      moved > 8 ||
      e.type === 'pointercancel' ||
      e.target.closest('button')
    )
      return;
    const r = stage.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height;
    let best = null,
      bd = 0.2;
    for (const k in at)
      if (at[k] && k !== stop) {
        const d = Math.hypot(at[k].x - x, (at[k].y - y) * (r.height / r.width));
        if (d < bd) {
          bd = d;
          best = k;
        }
      }
    if (best) go(best);
  };
  stage.onpointerup = up;
  stage.onpointercancel = up;
  stage.onkeydown = (e) => {
    if (!R || e.target !== stage) return;
    const k = {
      ArrowLeft: () => R.look(0.06, 0),
      ArrowRight: () => R.look(-0.06, 0),
      ArrowUp: () => R.look(0, 0.05),
      ArrowDown: () => R.look(0, -0.05),
      '+': () => R.zoom(0.85),
      '=': () => R.zoom(0.85),
      '-': () => R.zoom(1.18),
      Escape: () => go('bay'),
    }[e.key];
    if (k) {
      e.preventDefault();
      k();
    }
  };
  label();
  show();
  return {
    go,
    R,
    destroy() {
      R && R.destroy();
      root.textContent = '';
    },
  };
}
