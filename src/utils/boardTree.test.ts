import { describe, expect, it } from 'vitest';
import type { AppData, Board, Card } from '../types';
import { createBoardRecord } from '../data/boardFactory';
import { makeCard } from '../data/cardFactory';
import { createEmptyData } from '../data/empty';
import { planNestedBoardRemoval } from './boardTree';

function addBoard(data: AppData, title: string): Board {
  const board = createBoardRecord({ workspaceId: data.workspaces[0].id, title });
  data.boards.push(board);
  return board;
}

function boardCard(boardId: string, x = 0): Card {
  return { ...makeCard('board', { x, y: 0 }), boardId } as Card;
}

describe('planNestedBoardRemoval', () => {
  it('removes the board card target and its unreferenced descendants', () => {
    const data = createEmptyData();
    const parent = addBoard(data, 'Pai');
    const root = addBoard(data, 'Filho');
    const grandchild = addBoard(data, 'Neto');
    const unrelated = addBoard(data, 'Outro');

    const rootCard = boardCard(root.id);
    parent.cards.push(rootCard);
    root.cards.push(boardCard(grandchild.id));

    const removed = planNestedBoardRemoval(data, root.id, {
      boardId: parent.id,
      cardId: rootCard.id,
    });

    expect(removed.map((board) => board.id)).toEqual([root.id, grandchild.id]);
    expect(removed.map((board) => board.id)).not.toContain(unrelated.id);
  });

  it('keeps a board that is still referenced by another card', () => {
    const data = createEmptyData();
    const parent = addBoard(data, 'Pai');
    const shared = addBoard(data, 'Compartilhado');
    const cardA = boardCard(shared.id, 0);
    const cardB = boardCard(shared.id, 300);
    parent.cards.push(cardA, cardB);

    const removed = planNestedBoardRemoval(data, shared.id, {
      boardId: parent.id,
      cardId: cardA.id,
    });

    expect(removed).toEqual([]);
  });

  it('keeps a descendant that another board still references', () => {
    const data = createEmptyData();
    const parent = addBoard(data, 'Pai');
    const root = addBoard(data, 'Filho');
    const sharedChild = addBoard(data, 'Neto compartilhado');
    const other = addBoard(data, 'Outro');

    const rootCard = boardCard(root.id);
    parent.cards.push(rootCard);
    root.cards.push(boardCard(sharedChild.id));
    other.cards.push(boardCard(sharedChild.id));

    const removed = planNestedBoardRemoval(data, root.id, {
      boardId: parent.id,
      cardId: rootCard.id,
    });

    expect(removed.map((board) => board.id)).toEqual([root.id]);
  });
});
