import { describe, expect, it } from 'vitest';
import type { Card } from '../types';
import { createBoardRecord, duplicateBoardRecord } from '../data/boardFactory';
import { cloneCard, makeCard } from '../data/cardFactory';
import { COLOR_PRESETS } from '../data/palette';
import { findOpenPosition } from '../utils/layout';
import { parseHash, routeToHash } from '../utils/routing';

describe('board factory', () => {
  it('creates a board with sane defaults', () => {
    const board = createBoardRecord({
      workspaceId: 'ws_test',
      title: '  Meu quadro  ',
      description: 'Descrição',
    });
    expect(board.title).toBe('Meu quadro');
    expect(board.workspaceId).toBe('ws_test');
    expect(board.folderId).toBeNull();
    expect(board.cards).toEqual([]);
    expect(board.favorite).toBe(false);
    expect(board.cover).toBe('');
  });

  it('duplicates cards with fresh ids and preserves nested references', () => {
    const source = createBoardRecord({ workspaceId: 'ws_test', title: 'Original' });
    source.cards = [
      { ...makeCard('note', { x: 20, y: 30 }), title: 'Nota', text: 'Texto' } as Card,
      { ...makeCard('list', { x: 100, y: 30 }), items: [{ id: 'item_1', text: 'A', done: false }] } as Card,
      { ...makeCard('board', { x: 200, y: 30 }), boardId: 'board_nested' } as Card,
    ];

    const copy = duplicateBoardRecord(source);
    expect(copy.id).not.toBe(source.id);
    expect(copy.title).toBe('Original (cópia)');
    expect(copy.cards).toHaveLength(3);
    expect(copy.cards.map((card) => card.id)).not.toEqual(source.cards.map((card) => card.id));

    const copiedList = copy.cards.find((card) => card.type === 'list');
    if (copiedList?.type !== 'list') throw new Error('Lista duplicada não encontrada');
    expect(copiedList.items[0].id).not.toBe('item_1');

    const copiedBoard = copy.cards.find((card) => card.type === 'board');
    if (copiedBoard?.type !== 'board') throw new Error('Quadro aninhado não encontrado');
    expect(copiedBoard.boardId).toBe('board_nested');
    expect(copy.cards[1].x).toBeGreaterThan(source.cards[1].x);
  });

  it('preserves the cover when duplicating a board', () => {
    const source = createBoardRecord({ workspaceId: 'ws_test', title: 'Com capa' });
    source.cover = 'data:image/png;base64,abc';
    const copy = duplicateBoardRecord(source);
    expect(copy.cover).toBe(source.cover);
  });

  it('places the duplicate at the requested position in the sidebar', () => {
    const source = createBoardRecord({ workspaceId: 'ws_test', title: 'Original', order: 4 });
    expect(duplicateBoardRecord(source, 9).order).toBe(9);
    expect(duplicateBoardRecord(source).order).toBe(4);
  });

  it('cloneCard protects the original list item ids', () => {
    const card = makeCard('list', { x: 0, y: 0 });
    if (card.type !== 'list') throw new Error('Cartão inválido');
    const clone = cloneCard(card, { x: 40 });
    if (clone.type !== 'list') throw new Error('Clone inválido');
    expect(clone.id).not.toBe(card.id);
    expect(clone.x).toBe(40);
    expect(clone.items[0].id).not.toBe(card.items[0].id);
  });

  it('creates color blocks with a preset color and empty label', () => {
    const card = makeCard('color', { x: 0, y: 0 });
    if (card.type !== 'color') throw new Error('Bloco de cor inválido');
    expect(card.color).toBe(COLOR_PRESETS[0]);
    expect(card.label).toBe('');
    expect(card.width).toBeGreaterThan(0);
    expect(card.height).toBeGreaterThan(0);
  });

  it('creates image cards with rounded corners by default and preserves the choice when cloned', () => {
    const card = makeCard('image', { x: 0, y: 0 });
    if (card.type !== 'image') throw new Error('Cartão de imagem inválido');
    expect(card.rounded).toBe(true);
    expect(card.transparent).toBe(false);
    expect(card.rotation).toBe(0);

    const square = cloneCard({ ...card, rounded: false, src: 'mural-image:img_test', rotation: 45 });
    if (square.type !== 'image') throw new Error('Clone de imagem inválido');
    expect(square.rounded).toBe(false);
    expect(square.rotation).toBe(45);
  });

  it('starts notes and headings on the default font and preserves a chosen font when cloned', () => {
    const note = makeCard('note', { x: 0, y: 0 });
    if (note.type !== 'note') throw new Error('Cartão de nota inválido');
    expect(note.font).toBe('default');

    const heading = makeCard('heading', { x: 0, y: 0 });
    if (heading.type !== 'heading') throw new Error('Cartão de título inválido');
    expect(heading.font).toBe('default');

    const cloned = cloneCard({ ...heading, font: 'latent' });
    if (cloned.type !== 'heading') throw new Error('Clone de título inválido');
    expect(cloned.font).toBe('latent');
  });
});

describe('layout helper', () => {
  it('returns a slot that does not overlap existing cards', () => {
    const existing = [
      { ...makeCard('note', { x: 60, y: 60 }), height: 210 as number | null },
      { ...makeCard('note', { x: 380, y: 60 }), height: 210 as number | null },
      { ...makeCard('note', { x: 60, y: 340 }), height: 210 as number | null },
    ];
    const position = findOpenPosition(existing, 'note');
    const collides = existing.some(
      (card) =>
        position.x < card.x + card.width + 24 &&
        position.x + 300 + 24 > card.x &&
        position.y < card.y + 210 + 24 &&
        position.y + 210 + 24 > card.y,
    );
    expect(collides).toBe(false);
    expect(position.x).toBeGreaterThanOrEqual(0);
    expect(position.y).toBeGreaterThanOrEqual(0);
  });
});

describe('hash routing', () => {
  it('round-trips board and card ids', () => {
    const hash = routeToHash({ name: 'board', boardId: 'board 1', cardId: 'card/2' });
    expect(parseHash(hash)).toEqual({ name: 'board', boardId: 'board 1', cardId: 'card/2' });
  });

  it('falls back to home for unknown hashes', () => {
    expect(parseHash('#/board')).toEqual({ name: 'home' });
    expect(parseHash('#/qualquer')).toEqual({ name: 'home' });
    expect(parseHash('')).toEqual({ name: 'home' });
  });
});
