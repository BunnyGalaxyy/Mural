import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { appHistoryReducer, createHistory, HISTORY_LIMIT } from './history';

function seedBoard() {
  const data = createSeedData();
  const board = data.boards.find((item) => item.id === 'board_aurora');
  if (!board) throw new Error('Quadro de teste inválido');
  return { data, board };
}

describe('appHistoryReducer', () => {
  it('undoes and redoes a card deletion', () => {
    const { data, board } = seedBoard();
    const card = board.cards[0];
    if (!card) throw new Error('Cartão de teste inválido');

    let state = createHistory(data);
    state = appHistoryReducer(state, {
      type: 'card/delete',
      boardId: board.id,
      cardId: card.id,
    })!;
    expect(
      state.present.boards
        .find((item) => item.id === board.id)
        ?.cards.some((item) => item.id === card.id),
    ).toBe(false);

    state = appHistoryReducer(state, { type: 'history/undo' })!;
    expect(state.present).toBe(data);
    expect(
      state.present.boards
        .find((item) => item.id === board.id)
        ?.cards.some((item) => item.id === card.id),
    ).toBe(true);

    state = appHistoryReducer(state, { type: 'history/redo' })!;
    expect(
      state.present.boards
        .find((item) => item.id === board.id)
        ?.cards.some((item) => item.id === card.id),
    ).toBe(false);
  });

  it('records a batch of actions as a single undo step', () => {
    const { data, board } = seedBoard();
    const [first, second] = board.cards;
    if (!first || !second) throw new Error('Cartões insuficientes no seed');

    let state = appHistoryReducer(createHistory(data), {
      type: 'batch',
      actions: [
        { type: 'card/delete', boardId: board.id, cardId: first.id },
        { type: 'card/delete', boardId: board.id, cardId: second.id },
      ],
    })!;
    expect(state.past).toHaveLength(1);
    expect(
      state.present.boards.find((item) => item.id === board.id)?.cards,
    ).toHaveLength(board.cards.length - 2);

    state = appHistoryReducer(state, { type: 'history/undo' })!;
    expect(state.past).toHaveLength(0);
    expect(state.future).toHaveLength(1);
    expect(state.present).toBe(data);
    expect(
      state.present.boards.find((item) => item.id === board.id)?.cards,
    ).toHaveLength(board.cards.length);
  });

  it('clears the redo stack when a new action is applied', () => {
    const { data, board } = seedBoard();
    const card = board.cards[0];
    if (!card) throw new Error('Cartão de teste inválido');

    let state = appHistoryReducer(createHistory(data), {
      type: 'card/delete',
      boardId: board.id,
      cardId: card.id,
    })!;
    state = appHistoryReducer(state, { type: 'history/undo' })!;
    expect(state.future).toHaveLength(1);

    state = appHistoryReducer(state, {
      type: 'board/update',
      boardId: board.id,
      patch: { title: 'Novo título' },
    })!;
    expect(state.future).toHaveLength(0);
    expect(state.past).toHaveLength(1);
    expect(state.present.boards.find((item) => item.id === board.id)?.title).toBe('Novo título');
  });

  it('ignores undo and redo without available history', () => {
    const { data } = seedBoard();
    const state = createHistory(data);
    expect(appHistoryReducer(state, { type: 'history/undo' })).toBe(state);
    expect(appHistoryReducer(state, { type: 'history/redo' })).toBe(state);
  });

  it('does not record no-op actions', () => {
    const { data, board } = seedBoard();
    const state = createHistory(data);
    expect(
      appHistoryReducer(state, {
        type: 'card/move-many',
        boardId: board.id,
        positions: [],
      }),
    ).toBe(state);
  });

  it('clears history when the workspace data is replaced', () => {
    const { data, board } = seedBoard();
    const card = board.cards[0];
    if (!card) throw new Error('Cartão de teste inválido');

    let state = appHistoryReducer(createHistory(data), {
      type: 'card/delete',
      boardId: board.id,
      cardId: card.id,
    })!;
    const fresh = createSeedData();
    state = appHistoryReducer(state, { type: 'data/replace', data: fresh })!;
    expect(state.present).toBe(fresh);
    expect(state.past).toHaveLength(0);
    expect(state.future).toHaveLength(0);
  });

  it('caps the undo stack and keeps the most recent steps', () => {
    const { data, board } = seedBoard();
    let state = createHistory(data);
    for (let index = 0; index < HISTORY_LIMIT + 5; index += 1) {
      state = appHistoryReducer(state, {
        type: 'board/update',
        boardId: board.id,
        patch: { title: `Título ${index}` },
      })!;
    }
    expect(state.past).toHaveLength(HISTORY_LIMIT);
    expect(state.present.boards.find((item) => item.id === board.id)?.title).toBe(
      `Título ${HISTORY_LIMIT + 4}`,
    );

    state = appHistoryReducer(state, { type: 'history/undo' })!;
    expect(state.present.boards.find((item) => item.id === board.id)?.title).toBe(
      `Título ${HISTORY_LIMIT + 3}`,
    );
  });

  it('restores a deleted folder and its boards on undo', () => {
    const data = createSeedData();
    const folder = data.folders[0];
    if (!folder) throw new Error('Pasta de teste inválida');
    const childIds = data.boards
      .filter((board) => board.folderId === folder.id)
      .map((board) => board.id);
    expect(childIds.length).toBeGreaterThan(0);

    let state = appHistoryReducer(createHistory(data), {
      type: 'folder/delete',
      folderId: folder.id,
    })!;
    expect(state.present.folders.some((item) => item.id === folder.id)).toBe(false);
    expect(
      state.present.boards.filter((board) => board.folderId === folder.id),
    ).toHaveLength(0);

    state = appHistoryReducer(state, { type: 'history/undo' })!;
    expect(state.present.folders.some((item) => item.id === folder.id)).toBe(true);
    expect(
      state.present.boards
        .filter((board) => board.folderId === folder.id)
        .map((board) => board.id),
    ).toEqual(childIds);
  });
});
