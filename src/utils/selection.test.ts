import { describe, expect, it } from 'vitest';
import { clampGroupDelta, nextSelection } from './selection';

describe('nextSelection', () => {
  it('replaces the selection on a plain click', () => {
    expect(nextSelection([], 'a')).toEqual(['a']);
    expect(nextSelection(['a', 'b'], 'c')).toEqual(['c']);
    const current = ['a'];
    expect(nextSelection(current, 'a')).toBe(current);
  });

  it('toggles cards without clearing the others on Shift+click', () => {
    const first = nextSelection([], 'a', true);
    const second = nextSelection(first, 'b', true);
    expect(second).toEqual(['a', 'b']);
    expect(nextSelection(second, 'a', true)).toEqual(['b']);
    expect(nextSelection(['b'], 'b', true)).toEqual([]);
  });
});

describe('clampGroupDelta', () => {
  it('snaps the group delta to the canvas grid', () => {
    expect(clampGroupDelta([{ x: 100, y: 80 }], 9, -5, 4)).toEqual({ dx: 8, dy: -4 });
  });

  it('stops the whole group at the canvas edge without changing spacing', () => {
    const origins = [
      { x: 10, y: 40 },
      { x: 120, y: 4 },
    ];
    expect(clampGroupDelta(origins, -80, -80, 4)).toEqual({ dx: -10, dy: -4 });
  });

  it('supports finer keyboard steps', () => {
    expect(clampGroupDelta([{ x: 5, y: 5 }], -8, 8, 1)).toEqual({ dx: -5, dy: 8 });
  });

  it('returns zero delta for an empty selection', () => {
    expect(clampGroupDelta([], 40, 40)).toEqual({ dx: 0, dy: 0 });
  });
});
