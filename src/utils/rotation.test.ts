import { describe, expect, it } from 'vitest';
import { normalizeRotation, projectToCardAxes, snapRotation } from './rotation';

describe('normalizeRotation', () => {
  it('keeps valid angles and wraps full turns', () => {
    expect(normalizeRotation(0)).toBe(0);
    expect(normalizeRotation(45)).toBe(45);
    expect(normalizeRotation(360)).toBe(0);
    expect(normalizeRotation(450)).toBe(90);
    expect(normalizeRotation(-90)).toBe(270);
  });

  it('rounds fractional angles and normalizes invalid values', () => {
    expect(normalizeRotation(12.4)).toBe(12);
    expect(normalizeRotation(12.6)).toBe(13);
    expect(normalizeRotation(Number.NaN)).toBe(0);
    expect(normalizeRotation(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('snapRotation', () => {
  it('snaps to 15° steps used while holding Shift', () => {
    expect(snapRotation(7)).toBe(0);
    expect(snapRotation(8)).toBe(15);
    expect(snapRotation(44)).toBe(45);
    expect(snapRotation(352)).toBe(345);
  });

  it('wraps snapped angles into the 0–359 range', () => {
    expect(snapRotation(358)).toBe(0);
    expect(snapRotation(-8)).toBe(345);
    expect(snapRotation(450)).toBe(90);
  });
});

describe('projectToCardAxes', () => {
  it('keeps deltas untouched for unrotated cards', () => {
    expect(projectToCardAxes(40, -12, 0)).toEqual({ dx: 40, dy: -12 });
  });

  it('projects a screen delta onto the rotated card axes', () => {
    const quarterTurn = projectToCardAxes(0, 100, 90);
    expect(Math.round(quarterTurn.dx)).toBe(100);
    expect(Math.round(quarterTurn.dy)).toBe(0);

    const horizontal = projectToCardAxes(100, 0, 90);
    expect(Math.round(horizontal.dx)).toBe(0);
    expect(Math.round(horizontal.dy)).toBe(-100);
  });
});
