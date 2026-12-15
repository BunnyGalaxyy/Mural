/** Wraps an angle in degrees to the 0–359 range used by image cards. */
export function normalizeRotation(angle: number): number {
  if (!Number.isFinite(angle)) return 0;
  const wrapped = ((angle % 360) + 360) % 360;
  return Math.round(wrapped) % 360;
}

/** Snaps an angle to the given step (15° for images) while staying in range. */
export function snapRotation(angle: number, step = 15): number {
  return normalizeRotation(Math.round(angle / step) * step);
}

/**
 * Projects a screen-space drag delta onto a rotated card's own axes so
 * resizing a tilted image follows its visible edges.
 */
export function projectToCardAxes(
  dx: number,
  dy: number,
  rotation: number,
): { dx: number; dy: number } {
  const theta = (normalizeRotation(rotation) * Math.PI) / 180;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  return { dx: dx * cos + dy * sin, dy: -dx * sin + dy * cos };
}
