export interface CardOrigin {
  x: number;
  y: number;
}

/**
 * Computes the next card selection. A plain click replaces the selection;
 * Shift+click toggles the clicked card without disturbing the others.
 */
export function nextSelection(
  current: readonly string[],
  cardId: string,
  additive = false,
): string[] {
  if (!additive) {
    if (current.length === 1 && current[0] === cardId) return current as string[];
    return [cardId];
  }
  if (current.includes(cardId)) return current.filter((id) => id !== cardId);
  return [...current, cardId];
}

/**
 * Snaps a group drag delta to the canvas grid and keeps every card inside the
 * non-negative area, preserving the spacing between the selected cards.
 */
export function clampGroupDelta(
  origins: readonly CardOrigin[],
  dx: number,
  dy: number,
  grid = 4,
): { dx: number; dy: number } {
  if (origins.length === 0) return { dx: 0, dy: 0 };
  const minX = Math.min(...origins.map((origin) => origin.x));
  const minY = Math.min(...origins.map((origin) => origin.y));
  const snap = (value: number) => (grid > 0 ? Math.round(value / grid) * grid : value);
  return {
    dx: Math.max(-minX, snap(dx)),
    dy: Math.max(-minY, snap(dy)),
  };
}
