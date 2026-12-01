const scene = document.querySelector<HTMLElement>(
  '[data-writing-illustration]',
);
if (scene) {
  const replay = scene.querySelector<HTMLButtonElement>('[data-draft-replay]')!;
  const image = scene.querySelector<HTMLImageElement>('img')!;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let loaded = false;
  function finish() {
    scene!.classList.remove('is-writing');
    scene!.dataset.animation = 'finished';
    replay.disabled = false;
  }
  function play() {
    if (motion.matches || !loaded) return;
    scene!.classList.add('is-writing');
    scene!.dataset.animation = 'playing';
    replay.disabled = true;
  }
  replay.addEventListener('click', play);
  scene
    .querySelector('[data-last-line]')!
    .addEventListener('animationend', finish);
  const respectMotion = () => {
    replay.hidden = motion.matches || !loaded;
    if (motion.matches) finish();
  };
  motion.addEventListener('change', respectMotion);
  // Animate once, only when the artwork is loaded and actually in view.
  image
    .decode()
    .then(() => {
      loaded = true;
      respectMotion();
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            play();
            observer.disconnect();
          }
        },
        { threshold: 0.4 },
      );
      observer.observe(scene);
    })
    .catch(() => {
      replay.hidden = true;
    });
}
