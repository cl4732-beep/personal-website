import { createTypewriter } from './typewriter-player';
const scene = document.querySelector<HTMLElement>(
  '[data-writing-illustration]',
);
if (scene) {
  const svg = scene.querySelector<SVGSVGElement>('[data-typewriter]')!;
  const replay = scene.querySelector<HTMLButtonElement>('[data-draft-replay]')!;
  const player = createTypewriter(svg, replay);
  let started = false,
    ready = false,
    inView = false;
  const observer = new IntersectionObserver(
    (entries) => {
      inView = entries.some((entry) => entry.isIntersecting);
      if (!inView) player.pause();
      else if (ready) {
        if (!started) {
          started = true;
          player.play();
        } else player.resume();
      }
    },
    { threshold: 0.4 },
  );
  observer.observe(scene);
  Promise.all(
    ['/artwork/typewriter-small.webp', '/artwork/typewriter-body.webp'].map(
      (src) => {
        const image = new Image();
        image.src = src;
        return image.decode();
      },
    ),
  )
    .then(() => {
      ready = true;
      if (inView && !started) {
        started = true;
        player.play();
      }
    })
    .catch(() => {
      player.finish();
      replay.hidden = true;
    });
  document.addEventListener('artwork-typewriter-open', () => player.pause());
  document.addEventListener('artwork-typewriter-close', () => {
    if (inView) player.resume();
  });
}
