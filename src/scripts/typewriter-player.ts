import { typingFrame, typingDuration } from '../lib/typewriter-timeline';
export function createTypewriter(
  svg: SVGSVGElement,
  replay: HTMLButtonElement,
) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const keys = Array.from(svg.querySelectorAll<SVGGElement>('[data-key]'));
  const glyphs = Array.from(
    svg.querySelectorAll<SVGTextElement>('[data-glyph]'),
  );
  let elapsed = typingDuration,
    running = false,
    suspended = false,
    last = 0,
    frame = 0;
  function render(time: number) {
    const state = typingFrame(time);
    svg.dataset.time = String(Math.round(time));
    svg.dataset.key = state.key;
    svg.dataset.visibleGlyphs = String(state.visible);
    svg
      .querySelector('[data-carriage]')!
      .setAttribute('transform', `translate(${state.carriage} 0)`);
    svg
      .querySelector('[data-paper]')!
      .setAttribute('transform', `translate(0 ${-state.feed})`);
    svg
      .querySelector('[data-return-lever]')!
      .setAttribute('transform', `rotate(${-12 * state.lever} 255 565)`);
    const bar = svg.querySelector('[data-typebar]')!;
    bar.setAttribute('opacity', String(state.strike > 0.05 ? 1 : 0));
    bar.setAttribute(
      'transform',
      `rotate(${-65 * (1 - state.strike)} 625 813)`,
    );
    glyphs.forEach((glyph, i) =>
      glyph.setAttribute('opacity', i < state.visible ? '1' : '0'),
    );
    keys.forEach((key) => {
      const pressed = key.dataset.key === state.key ? state.press : 0;
      key.dataset.pressed = pressed > 0.2 ? 'true' : 'false';
      key
        .querySelector('[data-key-cap]')!
        .setAttribute('transform', `translate(0 ${pressed * 14})`);
    });
  }
  function tick(now: number) {
    if (!running) return;
    elapsed = Math.min(typingDuration, elapsed + now - last);
    last = now;
    render(elapsed);
    if (elapsed >= typingDuration) {
      running = false;
      replay.disabled = false;
      svg.dataset.animation = 'finished';
    } else frame = requestAnimationFrame(tick);
  }
  function stopFrames() {
    cancelAnimationFrame(frame);
    running = false;
  }
  function pause() {
    suspended = true;
    stopFrames();
  }
  function resume() {
    suspended = false;
    if (
      running ||
      document.hidden ||
      elapsed >= typingDuration ||
      motion.matches
    )
      return;
    running = true;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function play() {
    if (motion.matches) return;
    stopFrames();
    elapsed = 0;
    render(0);
    replay.disabled = true;
    svg.dataset.animation = 'playing';
    resume();
  }
  function finish() {
    stopFrames();
    elapsed = typingDuration;
    render(elapsed);
    replay.disabled = false;
    svg.dataset.animation = 'finished';
  }
  const respectMotion = () => {
    replay.hidden = motion.matches;
    if (motion.matches) finish();
  };
  replay.addEventListener('click', play);
  motion.addEventListener('change', respectMotion);
  const visibility = () => {
    if (document.hidden) stopFrames();
    else if (!suspended) resume();
  };
  document.addEventListener('visibilitychange', visibility);
  respectMotion();
  finish();
  return {
    play,
    pause,
    resume,
    finish,
    render,
    destroy() {
      pause();
      replay.removeEventListener('click', play);
      motion.removeEventListener('change', respectMotion);
      document.removeEventListener('visibilitychange', visibility);
    },
  };
}
