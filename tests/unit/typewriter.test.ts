import test from 'node:test';
import assert from 'node:assert/strict';
import {
  typingEvents,
  typingFrame,
  typingDuration,
  glyphCount,
  draftLines,
  IMPACT_TIME,
} from '../../src/lib/typewriter-timeline.ts';

test('each glyph appears only at its own mechanical impact, with the corresponding key depressed', () => {
  const keys = typingEvents.filter((event) => event.kind === 'key');
  assert.equal(keys.map((event) => event.key).join(''), draftLines.join(''));
  for (const event of keys) {
    const before = typingFrame(event.at + IMPACT_TIME - 1),
      impact = typingFrame(event.at + IMPACT_TIME);
    assert.equal(before.visible, event.glyph);
    assert.equal(impact.visible, event.glyph + 1);
    assert.equal(impact.key, event.key);
    assert.equal(impact.press, 1);
    assert.equal(impact.strike, event.key === ' ' ? 0 : 1);
    assert.equal(typingFrame(event.at + 115).press, 0);
  }
  assert.equal(typingFrame(typingDuration).visible, glyphCount);
});
test('line returns move the carriage and feed paper without adding glyphs or pressing a letter key', () => {
  for (const event of typingEvents.filter((event) => event.kind === 'return')) {
    const before = typingFrame(event.at),
      during = typingFrame(event.at + 210),
      after = typingFrame(event.at + 420);
    assert(during.carriage > before.carriage);
    assert(during.feed > before.feed);
    assert.equal(after.feed, (event.row + 1) * 55);
    assert.equal(after.carriage, 225);
    assert.equal(during.key, '');
    assert.equal(before.visible, during.visible);
    assert(during.lever > 0);
  }
});
