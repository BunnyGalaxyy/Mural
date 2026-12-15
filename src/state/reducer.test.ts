import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { createEmptyData } from '../data/empty';
import { appReducer } from './reducer';

describe('appReducer', () => {
  it('reorders list items without losing data', () => {
    const data = createSeedData();
    const board = data.boards.find((item) => item.id === 'board_aurora');
    const list = board?.cards.find((card) => card.type === 'list');
    expect(list?.type).toBe('list');
    if (!board || list?.type !== 'list') throw new Error('Seed de teste inválido');

    const next = appReducer(data, {
      type: 'list/move-item',
      boardId: board.id,
      cardId: list.id,
      fromIndex: 0,
      toIndex: 2,
    });

    const nextBoard = next.boards.find((item) => item.id === board.id);
    const nextList = nextBoard?.cards.find((card) => card.id === list.id);
    expect(nextList?.type).toBe('list');
    if (nextList?.type !== 'list') throw new Error('Lista não encontrada');

    expect(nextList.items.map((item) => item.text)).toEqual([
      'Revisar a tipografia',
      'Fechar a apresentação',
      'Definir a paleta principal',
      'Enviar para revisão',
    ]);
    expect(nextList.items[2].done).toBe(true);
    expect(nextBoard?.updatedAt).not.toBe(board.updatedAt);
  });

  it('toggles and removes list items', () => {
    const data = createSeedData();
    const board = data.boards.find((item) => item.id === 'board_aurora');
    const list = board?.cards.find((card) => card.type === 'list');
    if (!board || list?.type !== 'list') throw new Error('Seed de teste inválido');

    const toggled = appReducer(data, {
      type: 'list/toggle-item',
      boardId: board.id,
      cardId: list.id,
      itemId: list.items[2].id,
    });
    const toggledList = toggled.boards
      .find((item) => item.id === board.id)
      ?.cards.find((card) => card.id === list.id);
    if (toggledList?.type !== 'list') throw new Error('Lista não encontrada');
    expect(toggledList.items[2].done).toBe(true);

    const removed = appReducer(toggled, {
      type: 'list/remove-item',
      boardId: board.id,
      cardId: list.id,
      itemId: list.items[0].id,
    });
    const removedList = removed.boards
      .find((item) => item.id === board.id)
      ?.cards.find((card) => card.id === list.id);
    if (removedList?.type !== 'list') throw new Error('Lista não encontrada');
    expect(removedList.items).toHaveLength(list.items.length - 1);
    expect(removedList.items.some((item) => item.id === list.items[0].id)).toBe(false);
  });

  it('removes links to a deleted nested board', () => {
    const data = createSeedData();
    expect(
      data.boards.some((board) =>
        board.cards.some((card) => card.type === 'board' && card.boardId === 'board_moodboard'),
      ),
    ).toBe(true);

    const next = appReducer(data, { type: 'board/delete', boardId: 'board_moodboard' });
    expect(next.boards.some((board) => board.id === 'board_moodboard')).toBe(false);
    expect(
      next.boards.some((board) =>
        board.cards.some((card) => card.type === 'board' && card.boardId === 'board_moodboard'),
      ),
    ).toBe(false);
  });

  it('keeps board identity when patching a board', () => {
    const data = createSeedData();
    const board = data.boards[0];
    const next = appReducer(data, {
      type: 'board/update',
      boardId: board.id,
      patch: { id: 'hacked', title: 'Atualizado' },
    });
    const updated = next.boards.find((item) => item.id === board.id);
    expect(updated?.id).toBe(board.id);
    expect(updated?.title).toBe('Atualizado');
    expect(next.boards.some((item) => item.id === 'hacked')).toBe(false);
  });

  it('moves several cards in a single reducer step', () => {
    const data = createSeedData();
    const board = data.boards.find((item) => item.id === 'board_aurora');
    if (!board) throw new Error('Quadro de teste inválido');
    const [first, second] = board.cards;
    const untouched = board.cards[2];
    if (!first || !second || !untouched) throw new Error('Cartões insuficientes no seed');

    const next = appReducer(data, {
      type: 'card/move-many',
      boardId: board.id,
      positions: [
        { cardId: first.id, x: first.x + 40, y: first.y + 24 },
        { cardId: second.id, x: second.x + 40, y: second.y + 24 },
      ],
    });

    const nextBoard = next.boards.find((item) => item.id === board.id);
    const movedFirst = nextBoard?.cards.find((card) => card.id === first.id);
    const movedSecond = nextBoard?.cards.find((card) => card.id === second.id);
    const kept = nextBoard?.cards.find((card) => card.id === untouched.id);
    expect(movedFirst?.x).toBe(first.x + 40);
    expect(movedFirst?.y).toBe(first.y + 24);
    expect(movedSecond?.x).toBe(second.x + 40);
    expect(movedSecond?.y).toBe(second.y + 24);
    expect(kept?.x).toBe(untouched.x);
    expect(kept?.y).toBe(untouched.y);
    expect(nextBoard?.updatedAt).not.toBe(board.updatedAt);
  });

  it('ignores an empty multi-card move', () => {
    const data = createSeedData();
    const board = data.boards[0];
    const next = appReducer(data, {
      type: 'card/move-many',
      boardId: board.id,
      positions: [],
    });
    expect(next).toBe(data);
  });

  it('persists an image rotation through card/update', () => {
    const data = createSeedData();
    const board = data.boards.find((item) => item.id === 'board_aurora');
    if (!board) throw new Error('Quadro de teste inválido');
    const image = board.cards.find((card) => card.type === 'image');
    if (!image) throw new Error('Cartão de imagem ausente no seed');

    const next = appReducer(data, {
      type: 'card/update',
      boardId: board.id,
      cardId: image.id,
      patch: { rotation: 135 },
    });

    const updated = next.boards
      .find((item) => item.id === board.id)
      ?.cards.find((card) => card.id === image.id);
    expect(updated?.type === 'image' ? updated.rotation : undefined).toBe(135);
  });

  it('moves a board to the root through the sidebar action', () => {
    const data = createSeedData();
    const next = appReducer(data, {
      type: 'sidebar/move',
      workspaceId: 'ws_studio',
      item: { kind: 'board', id: 'board_aurora' },
      target: { kind: 'root' },
      position: 'inside',
    });

    const moved = next.boards.find((board) => board.id === 'board_aurora');
    expect(moved?.folderId).toBeNull();
    expect(moved?.order).toBeGreaterThan(0);
  });
});

describe('seed data', () => {
  it('contains valid demo boards and unique identifiers', () => {
    const data = createSeedData();
    expect(data.version).toBe(1);
    expect(data.workspaces.length).toBeGreaterThan(0);
    expect(data.boards.length).toBeGreaterThanOrEqual(5);

    const boardIds = data.boards.map((board) => board.id);
    expect(new Set(boardIds).size).toBe(boardIds.length);

    const cardIds = data.boards.flatMap((board) => board.cards.map((card) => card.id));
    expect(new Set(cardIds).size).toBe(cardIds.length);

    for (const board of data.boards) {
      expect(data.workspaces.some((workspace) => workspace.id === board.workspaceId)).toBe(true);
      for (const card of board.cards) {
        expect(card.x).toBeGreaterThanOrEqual(0);
        expect(card.y).toBeGreaterThanOrEqual(0);
        expect(card.width).toBeGreaterThan(0);
        if (card.type === 'board') {
          expect(data.boards.some((item) => item.id === card.boardId)).toBe(true);
        }
      }
    }
  });

  it('builds a usable empty workspace', () => {
    const data = createEmptyData();
    expect(data.boards).toHaveLength(0);
    expect(data.workspaces).toHaveLength(1);
    expect(data.settings.lastWorkspaceId).toBe(data.workspaces[0].id);
  });
});
