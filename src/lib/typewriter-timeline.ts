export const draftLines = ['a first draft.', 'an idea,', 'becoming a page.'];
export const KEY_TIME = 120,
  RETURN_TIME = 420,
  IMPACT_TIME = 35;
export interface TypingEvent {
  at: number;
  duration: number;
  kind: 'key' | 'return';
  key: string;
  row: number;
  column: number;
  glyph: number;
}
let at = 250,
  glyph = 0;
export const typingEvents: TypingEvent[] = [];
draftLines.forEach((line, row) => {
  [...line].forEach((key, column) => {
    typingEvents.push({
      at,
      duration: KEY_TIME,
      kind: 'key',
      key,
      row,
      column,
      glyph: glyph++,
    });
    at += KEY_TIME;
  });
  if (row < draftLines.length - 1) {
    typingEvents.push({
      at,
      duration: RETURN_TIME,
      kind: 'return',
      key: 'return',
      row,
      column: line.length,
      glyph: glyph - 1,
    });
    at += RETURN_TIME;
  }
});
export const typingDuration = at + 150;
export const glyphCount = glyph;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => 1 - Math.pow(1 - clamp(n), 3);
export function typingFrame(time: number) {
  let visible = 0,
    carriage = 225,
    feed = 0,
    key = '',
    press = 0,
    strike = 0,
    lever = 0;
  for (const e of typingEvents) {
    if (time < e.at) break;
    const t = time - e.at;
    if (e.kind === 'return') {
      const progress = ease(t / e.duration);
      carriage = 225 - e.column * 22 * (1 - progress);
      feed = (e.row + progress) * 55;
      if (t < e.duration) lever = Math.sin(Math.PI * clamp(t / e.duration));
    } else {
      feed = e.row * 55;
      carriage = 225 - e.column * 22 - 22 * ease((t - IMPACT_TIME) / 55);
      if (t >= IMPACT_TIME) visible = e.glyph + 1;
      if (t < 110) {
        key = e.key;
        press = t < 35 ? ease(t / 35) : 1 - ease((t - 70) / 40);
        strike = e.key === ' ' ? 0 : Math.max(0, 1 - Math.abs(t - 35) / 24);
      }
    }
  }
  return {
    visible,
    carriage,
    feed,
    key,
    press,
    strike,
    lever,
    finished: time >= typingDuration,
  };
}
