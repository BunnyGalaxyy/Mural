import type { Board } from '../types';
import { ACCENTS } from './palette';
import { cloneCard } from './cardFactory';
import { makeId } from '../utils/id';

interface CreateBoardInput {
  workspaceId: string;
  folderId?: string | null;
  title: string;
  description?: string;
  accent?: string;
  order?: number;
}

export function createBoardRecord(input: CreateBoardInput): Board {
  const now = new Date().toISOString();
  return {
    id: makeId('board'),
    workspaceId: input.workspaceId,
    folderId: input.folderId ?? null,
    title: input.title.trim() || 'Quadro sem título',
    description: input.description ?? '',
    accent: input.accent ?? ACCENTS[1].value,
    cover: '',
    favorite: false,
    cards: [],
    order: input.order,
    createdAt: now,
    updatedAt: now,
  };
}

/** Deep-copies a board and every card, giving all entities new ids. */
export function duplicateBoardRecord(board: Board, order?: number): Board {
  const now = new Date().toISOString();
  return {
    ...board,
    id: makeId('board'),
    title: `${board.title} (cópia)`,
    favorite: false,
    order: order ?? board.order,
    cards: board.cards.map((card, index) =>
      cloneCard(card, {
        x: card.x + 32,
        y: card.y + 32 + index * 0.001,
      }),
    ),
    createdAt: now,
    updatedAt: now,
  };
}
