export interface SpringState {
  position: number;
  velocity: number;
}

/** Exact critically damped solution; retargeting preserves current velocity. */
export function advanceSpring(
  state: SpringState,
  target: number,
  seconds: number,
  frequency = 26,
): SpringState {
  const offset = state.position - target;
  const impulse = state.velocity + frequency * offset;
  const decay = Math.exp(-frequency * seconds);
  const position = target + (offset + impulse * seconds) * decay;
  const velocity = (state.velocity - frequency * impulse * seconds) * decay;
  if (position < 0 || position > 1)
    return { position: Math.max(0, Math.min(1, position)), velocity: 0 };
  if (Math.abs(position - target) < 0.001 && Math.abs(velocity) < 0.02)
    return { position: target, velocity: 0 };
  return { position, velocity };
}
