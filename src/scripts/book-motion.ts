import { bookPose, PREVIEW_POSE, shadowProperties } from '../lib/book-pose';
import { advanceSpring } from '../lib/book-spring';
import {
  sceneSizes,
  type Placement,
  type SceneSize,
} from '../lib/library-scene';

type Scene = Record<SceneSize, Placement>;
type ShadowCache = {
  outlines: string[];
  x: number;
  y: number;
  width: number;
  height: number;
};
type State = {
  slot: HTMLElement;
  id: string;
  position: number;
  velocity: number;
  target: number;
  solid: HTMLElement;
  spine: HTMLElement;
  front: HTMLElement;
  top: HTMLElement;
  shadow: HTMLElement;
  silhouette: HTMLElement;
  contact: HTMLElement;
  cache?: ShadowCache;
  placement: Placement;
};
const length = (n: number) => `calc(${n.toFixed(5)} * var(--u))`;

/** Only mounted, moving books are painted; every surface shares one spring. */
export function createBookMotion(
  getSlots: () => HTMLElement[],
  placements: Map<string, Scene>,
  getSize: () => SceneSize,
) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const states = new Map<string, State>();
  const moving = new Set<State>();
  let frame = 0,
    last = 0,
    size = getSize(),
    initialized = false;

  function cacheShadow(state: State) {
    const poses = Array.from({ length: 65 }, (_, i) =>
      bookPose(state.placement, sceneSizes[size].width, i / 64),
    );
    const corners = poses.flatMap((pose) => pose.corners);
    const x = Math.min(...corners.map((p) => p.x));
    const y = Math.min(...corners.map((p) => p.y));
    const bounds = {
      x,
      y,
      width: Math.max(...corners.map((p) => p.x)) - x,
      height: Math.max(...corners.map((p) => p.y)) - y,
    };
    state.cache = {
      ...bounds,
      outlines: poses.map(
        (pose, i) => shadowProperties(pose, i / 64, bounds).outline,
      ),
    };
    Object.assign(state.shadow.style, {
      left: length(x),
      top: length(y),
      width: length(bounds.width),
      height: length(bounds.height),
    });
    Object.assign(state.contact.style, {
      left: '0',
      width: length(bounds.width),
      transformOrigin: '0 50%',
    });
  }
  function paint(state: State) {
    const p = state.placement;
    const pose = bookPose(p, sceneSizes[size].width, state.position);
    // Direct surface transforms avoid inherited custom-property recalculation.
    state.solid.style.transform = `translate(${length(pose.x)},${length(pose.y)}) rotate(${pose.roll}deg) scale(${pose.scale})`;
    state.spine.style.transform = `matrix(${pose.cos},${pose.rise},0,1,0,0)`;
    state.front.style.transform = `translate(${length(p.width * pose.cos)},${length(p.width * pose.rise)}) matrix(${pose.sin},${pose.fall},0,1,0,0)`;
    state.top.style.transform = `matrix(${pose.cos},${pose.rise},${pose.sin},${pose.fall},0,0)`;
    if (state.cache) {
      state.silhouette.style.clipPath =
        state.cache.outlines[Math.round(state.position * 64)];
      state.shadow.style.transform = `translate(${length(6 + 6 * state.position)},${length(4 + 4 * state.position)})`;
      const min = Math.min(...pose.corners.map((p) => p.x));
      const width = Math.max(...pose.corners.map((p) => p.x)) - min;
      state.contact.style.transform = `translate(${length(min)},${length((p.horizontal ? 3 : 8) * state.position)}) scaleX(${width / state.cache.width})`;
    } else {
      // Once on mount/resize; stationary books never need a motion cache.
      const shadow = shadowProperties(pose, state.position);
      for (const [key, value] of Object.entries(shadow))
        state.slot.style.setProperty(`--shadow-${key}`, value);
    }
    state.slot.dataset.pose = state.position.toFixed(4);
  }
  function finish(state: State) {
    state.position = state.target;
    state.velocity = 0;
    paint(state);
    state.slot.classList.remove('is-moving');
    moving.delete(state);
  }
  function tick(now: number) {
    frame = 0;
    const seconds = Math.min((now - last) / 1000, 0.05);
    last = now;
    for (const state of moving) {
      const next = advanceSpring(state, state.target, seconds);
      state.position = next.position;
      state.velocity = next.velocity;
      paint(state);
      if (state.position === state.target && state.velocity === 0) {
        state.slot.classList.remove('is-moving');
        moving.delete(state);
      }
    }
    if (moving.size) frame = requestAnimationFrame(tick);
  }
  function settle() {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const state of moving) finish(state);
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
      const nextSize = getSize();
      const resized = size !== nextSize;
      const immediate = !initialized || resized || reduced.matches || !animate;
      size = nextSize;
      initialized = true;
      const slots = getSlots();
      const mounted = new Set(slots.map((slot) => slot.dataset.slot!));
      for (const [id, state] of states)
        if (!mounted.has(id)) {
          moving.delete(state);
          states.delete(id);
        }
      if (immediate) {
        cancelAnimationFrame(frame);
        frame = 0;
        moving.clear();
      }
      for (const slot of slots) {
        const id = slot.dataset.slot!;
        let state = states.get(id);
        const fresh = !state;
        if (!state) {
          const node = (selector: string) =>
            slot.querySelector<HTMLElement>(selector)!;
          state = {
            slot,
            id,
            position: 0,
            velocity: 0,
            target: 0,
            placement: placements.get(id)![size],
            solid: node('.book-solid'),
            spine: node('.book-spine'),
            front: node('.book-front'),
            top: node('.book-top'),
            shadow: node('.book-cast-shadow'),
            silhouette: node('.book-shadow-shape'),
            contact: node('.book-contact-shadow'),
          };
          states.set(id, state);
        }
        if (resized || fresh) {
          state.placement = placements.get(id)![size];
          state.cache = undefined;
          state.shadow.removeAttribute('style');
          state.silhouette.removeAttribute('style');
          state.contact.removeAttribute('style');
        }
        const target =
          id === active
            ? id === preview
              ? PREVIEW_POSE
              : 1
            : filtered && matching.has(id)
              ? 0.06
              : 0;
        if (immediate || fresh) {
          state.target = target;
          finish(state);
        } else if (target !== state.target) {
          state.target = target;
          if (!state.cache) cacheShadow(state);
          state.slot.classList.add('is-moving');
          moving.add(state);
        }
      }
      if (moving.size && !frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    },
  };
}
