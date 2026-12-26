import { createTypewriter } from './typewriter-player';
const dialog = document.querySelector<HTMLDialogElement>('#artwork-viewer');
if (dialog) {
  const el = <T extends HTMLElement>(id: string) =>
    document.getElementById(id) as T;
  const stage = el('artwork-stage');
  const image = el<HTMLImageElement>('artwork-image');
  const animation = el('artwork-animation');
  const replay = el<HTMLButtonElement>('artwork-replay');
  let animated = false,
    restored = true;
  let player: ReturnType<typeof createTypewriter> | null = null;
  const minus = el<HTMLButtonElement>('artwork-minus');
  const plus = el<HTMLButtonElement>('artwork-plus');
  const loading = el('artwork-loading');
  let scale = 1,
    x = 0,
    y = 0,
    fitWidth = 0,
    fitHeight = 0;
  let opener: HTMLAnchorElement | null = null;
  let previousOverflow = '',
    loadVersion = 0;
  const pointers = new Map<number, { x: number; y: number }>();
  let gesture: {
    distance: number;
    scale: number;
    x: number;
    y: number;
    cx: number;
    cy: number;
  } | null = null;
  const clamp = (n: number, min: number, max: number) =>
    Math.min(max, Math.max(min, n));

  function render() {
    const maxX = Math.max(0, (fitWidth * scale - stage.clientWidth) / 2);
    const maxY = Math.max(0, (fitHeight * scale - stage.clientHeight) / 2);
    x = clamp(x, -maxX, maxX);
    y = clamp(y, -maxY, maxY);
    const visual = animated ? animation : image;
    visual.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`;
    stage.classList.toggle('is-zoomed', scale > 1);
    el('artwork-zoom').textContent = `${Number(scale.toFixed(1))}×`;
    minus.disabled = scale <= 1;
    plus.disabled = !fitWidth || scale >= 6;
  }
  function fit() {
    if ((!animated && !image.naturalWidth) || !dialog!.open) return;
    const width = animated ? 1254 : image.naturalWidth;
    const height = animated ? 1254 : image.naturalHeight;
    const ratio = Math.min(
      (stage.clientWidth - 24) / width,
      (stage.clientHeight - 24) / height,
    );
    fitWidth = width * ratio;
    fitHeight = height * ratio;
    const visual = animated ? animation : image;
    visual.style.width = `${fitWidth}px`;
    visual.style.height = `${fitHeight}px`;
    scale = 1;
    x = 0;
    y = 0;
    render();
  }
  function zoom(next: number, clientX?: number, clientY?: number) {
    if (!fitWidth) return;
    next = clamp(next, 1, 6);
    const r = stage.getBoundingClientRect();
    const px = clientX === undefined ? 0 : clientX - r.left - r.width / 2;
    const py = clientY === undefined ? 0 : clientY - r.top - r.height / 2;
    x = px + ((x - px) * next) / scale;
    y = py + ((y - py) * next) / scale;
    scale = next;
    render();
  }
  async function open(link: HTMLAnchorElement) {
    opener = link;
    restored = false;
    animated = link.dataset.artworkType === 'typewriter';
    animation.hidden = !animated;
    replay.hidden = true;
    const version = ++loadVersion;
    el('artwork-title').textContent = link.dataset.artworkTitle || 'Drawing';
    el('artwork-description').textContent =
      link.dataset.artworkDescription || '';
    image.alt =
      link.dataset.artworkDescription || link.dataset.artworkTitle || 'Drawing';
    el<HTMLAnchorElement>('artwork-original').href = link.href;
    loading.textContent = 'Loading drawing…';
    loading.hidden = false;
    image.hidden = true;
    fitWidth = 0;
    scale = 1;
    x = 0;
    y = 0;
    pointers.clear();
    gesture = null;
    render();
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog!.showModal();
    document.dispatchEvent(new Event('artwork-open'));
    el('artwork-close').focus();
    if (animated) {
      const source = link.querySelector<SVGSVGElement>('[data-typewriter]')!;
      animation.innerHTML = source.outerHTML.replaceAll(
        'draft-',
        'viewer-draft-',
      );
      const svg = animation.querySelector<SVGSVGElement>('svg')!;
      const images = Array.from(svg.querySelectorAll('image'));
      for (const href of new Set(
        images.map((image) => image.getAttribute('href')!),
      )) {
        const full = href
          .replace('typewriter-small.webp', 'typewriter-full.webp')
          .replace('typewriter-body.webp', 'typewriter-body-full.webp');
        const decoded = new Image();
        decoded.src = full;
        decoded
          .decode()
          .then(() => {
            if (version !== loadVersion || !dialog!.open) return;
            images
              .filter((image) => image.getAttribute('href') === href)
              .forEach((image) => image.setAttribute('href', full));
          })
          .catch(() => {
            /* The cached display illustration remains available. */
          });
      }
      player = createTypewriter(svg, replay);
      player.render(Number(source.dataset.time || 0));
      loading.hidden = true;
      document.dispatchEvent(new Event('artwork-typewriter-open'));
      fit();
      return;
    }
    image.src = link.href;
    try {
      // Whichever comes first: a busy browser can hold back decode() long after the file is in.
      await Promise.any([
        image.decode(),
        new Promise((loaded, failed) => {
          image.addEventListener('load', loaded, { once: true });
          image.addEventListener('error', failed, { once: true });
        }),
      ]);
      if (version !== loadVersion || !dialog!.open) return;
      loading.hidden = true;
      image.hidden = false;
      fit();
    } catch {
      if (version === loadVersion && dialog!.open)
        loading.textContent =
          'The drawing could not load. You can try “Open image” below.';
    }
  }
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[data-artwork]');
    if (
      !link ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    void open(link);
  });
  function restorePage() {
    if (restored) return;
    restored = true;
    document.dispatchEvent(new Event('artwork-close'));
    player?.destroy();
    player = null;
    animation.replaceChildren();
    animation.hidden = true;
    replay.hidden = true;
    if (animated) document.dispatchEvent(new Event('artwork-typewriter-close'));
    loadVersion++;
    pointers.clear();
    gesture = null;
    stage.classList.remove('is-dragging');
    document.body.style.overflow = previousOverflow;
    opener?.focus({ preventScroll: true });
  }
  function closeViewer() {
    dialog!.close();
    restorePage();
  }
  el('artwork-close').addEventListener('click', closeViewer);
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeViewer();
  });
  dialog.addEventListener('close', () => {
    if (!dialog!.open) restorePage();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      closeViewer();
  });
  plus.addEventListener('click', () => zoom(scale * 1.4));
  minus.addEventListener('click', () => zoom(scale / 1.4));
  el('artwork-reset').addEventListener('click', fit);
  stage.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      zoom(
        scale * Math.exp(-event.deltaY * 0.002),
        event.clientX,
        event.clientY,
      );
    },
    { passive: false },
  );
  stage.addEventListener('dblclick', (event) =>
    zoom(scale > 1 ? 1 : 2, event.clientX, event.clientY),
  );
  dialog.addEventListener('keydown', (event) => {
    if (
      [
        '+',
        '=',
        '-',
        '0',
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
      ].includes(event.key)
    ) {
      event.preventDefault();
      if (event.key === '+' || event.key === '=') zoom(scale * 1.4);
      else if (event.key === '-') zoom(scale / 1.4);
      else if (event.key === '0') fit();
      else if (scale > 1) {
        x +=
          event.key === 'ArrowLeft' ? 45 : event.key === 'ArrowRight' ? -45 : 0;
        y += event.key === 'ArrowUp' ? 45 : event.key === 'ArrowDown' ? -45 : 0;
        render();
      }
    }
  });
  const point = (event: PointerEvent) => ({
    x: event.clientX,
    y: event.clientY,
  });
  function startGesture() {
    const [a, b] = Array.from(pointers.values());
    gesture =
      a && b
        ? {
            distance: Math.hypot(b.x - a.x, b.y - a.y),
            scale,
            x,
            y,
            cx: (a.x + b.x) / 2,
            cy: (a.y + b.y) / 2,
          }
        : null;
  }
  stage.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointers.set(event.pointerId, point(event));
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('is-dragging');
    startGesture();
  });
  stage.addEventListener('pointermove', (event) => {
    const old = pointers.get(event.pointerId);
    if (!old) return;
    pointers.set(event.pointerId, point(event));
    if (pointers.size === 1) {
      if (scale > 1) {
        x += event.clientX - old.x;
        y += event.clientY - old.y;
        render();
      }
      return;
    }
    const [a, b] = Array.from(pointers.values());
    if (!gesture || !gesture.distance) return;
    const next = clamp(
      (gesture.scale * Math.hypot(b.x - a.x, b.y - a.y)) / gesture.distance,
      1,
      6,
    );
    const r = stage.getBoundingClientRect();
    const px = gesture.cx - r.left - r.width / 2,
      py = gesture.cy - r.top - r.height / 2;
    x =
      px +
      ((gesture.x - px) * next) / gesture.scale +
      (a.x + b.x) / 2 -
      gesture.cx;
    y =
      py +
      ((gesture.y - py) * next) / gesture.scale +
      (a.y + b.y) / 2 -
      gesture.cy;
    scale = next;
    render();
  });
  const endPointer = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
    startGesture();
    if (!pointers.size) stage.classList.remove('is-dragging');
  };
  stage.addEventListener('pointerup', endPointer);
  stage.addEventListener('pointercancel', endPointer);
  stage.addEventListener('lostpointercapture', endPointer);
  window.addEventListener('resize', fit);
}
