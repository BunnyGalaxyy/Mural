import type { Card, CardType } from '../types';

const DEFAULT_WIDTH: Record<CardType, number> = {
  note: 300,
  list: 300,
  heading: 380,
  link: 320,
  image: 340,
  board: 260,
  color: 200,
};

const ESTIMATED_HEIGHT: Record<CardType, number> = {
  note: 210,
  list: 250,
  heading: 64,
  link: 190,
  image: 260,
  board: 216,
  color: 200,
};

function cardHeight(card: Card): number {
  return card.height ?? ESTIMATED_HEIGHT[card.type];
}

/** Finds a free slot so new cards never land on top of existing content. */
export function findOpenPosition(cards: Card[], type: CardType, gap = 24): { x: number; y: number } {
  const width = DEFAULT_WIDTH[type];
  const height = ESTIMATED_HEIGHT[type];
  const columnStep = 320;
  const rowStep = 280;

  for (let row = 0; row < 24; row += 1) {
    for (let column = 0; column < 12; column += 1) {
      const x = 60 + column * columnStep;
      const y = 60 + row * rowStep;
      const right = x + width + gap;
      const bottom = y + height + gap;
      const collides = cards.some((card) => {
        const cardRight = card.x + card.width + gap;
        const cardBottom = card.y + cardHeight(card) + gap;
        return x < cardRight && right > card.x && y < cardBottom && bottom > card.y;
      });
      if (!collides) return { x, y };
    }
  }

  return { x: 60, y: 60 + cards.length * 32 };
}
