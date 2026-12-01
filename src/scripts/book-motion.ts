import {
  bookPose,
  POSE_KEYS,
  PREVIEW_POSE,
  shadowProperties,
} from '../lib/book-pose';
import {
  sceneSizes,
  type Placement,
  type SceneSize,
} from '../lib/library-scene';

type Scene = Record<SceneSize, Placement>;

/** A single progress value drives every surface; interrupted motion resumes
 * from its current pose rather than restarting independent CSS transitions. */
export function createBookMotion(
  slots: HTMLElement[],
  placements: Map<string, Scene>,
  getSize: () => SceneSize,
) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const states = slots.map((slot) => ({
    slot,
    id: slot.dataset.slot!,
    value: 0,
    from: 0,
    target: 0,
    started: 0,
    duration: 300,
  }));
  let frame = 0,
    initialized = false,
    previousSize = getSize();
  const moving = new Set<(typeof states)[number]>();
  function paint(state: (typeof states)[number]) {
    const size = getSize(),
      p = placements.get(state.id)![size];
    const pose = bookPose(p, sceneSizes[size].width, state.value);
    for (const key of POSE_KEYS)
      state.slot.style.setProperty(`--pose-${key}`, pose[key].toFixed(6));
    for (const [key, value] of Object.entries(
      shadowProperties(pose, state.value),
    ))
      state.slot.style.setProperty(`--shadow-${key}`, value);
    state.slot.dataset.pose = state.value.toFixed(4);
  }
  function tick(now: number) {
    frame = 0;
    for (const state of moving) {
      const t = Math.min(1, (now - state.started) / state.duration);
      state.value =
        state.from + (state.target - state.from) * (1 - (1 - t) ** 3);
      paint(state);
      if (t === 1) {
        state.slot.classList.remove('is-moving');
        moving.delete(state);
      }
    }
    if (moving.size) frame = requestAnimationFrame(tick);
  }
  function settle() {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const state of moving) {
      state.value = state.target;
      paint(state);
      state.slot.classList.remove('is-moving');
    }
    moving.clear();
  }
  reduced.addEventListener('change', () => {
    if (reduced.matches) settle();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) settle();
  });
  return {
    update(
      active: string | null,
      preview: string | null,
      filtered: boolean,
      matching: Set<string>,
      animate: boolean,
    ) {
      const size = getSize();
      const immediate =
        !initialized || size !== previousSize || reduced.matches || !animate;
      initialized = true;
      previousSize = size;
      if (immediate) settle();
      for (const state of states) {
        const target = state.slot.hidden
          ? 0
          : state.id === active
            ? state.id === preview
              ? PREVIEW_POSE
              : 1
            : filtered && matching.has(state.id)
              ? 0.08
              : 0;
        if (immediate || state.slot.hidden) {
          state.target = state.value = target;
          state.slot.classList.remove('is-moving');
          moving.delete(state);
          paint(state);
        } else if (target !== state.target) {
          state.from = state.value;
          state.target = target;
          state.started = performance.now();
          state.duration = preview ? 180 : 300;
          state.slot.classList.add('is-moving');
          moving.add(state);
        }
      }
      if (moving.size && !frame) frame = requestAnimationFrame(tick);
    },
  };
}
