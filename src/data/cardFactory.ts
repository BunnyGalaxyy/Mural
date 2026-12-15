import type { Card, CardType, ListItem } from '../types';
import { makeId } from '../utils/id';
import { COLOR_PRESETS } from './palette';

export interface CardGeometry {
  x: number;
  y: number;
  width?: number;
  height?: number | null;
}

export function makeListItem(text = '', done = false): ListItem {
  return { id: makeId('it'), text, done };
}

export function makeCard(type: CardType, position: CardGeometry, now = new Date().toISOString()): Card {
  const base = {
    id: makeId('card'),
    x: Math.round(position.x),
    y: Math.round(position.y),
    width: position.width ?? 280,
    height: position.height ?? null,
    createdAt: now,
    updatedAt: now,
  };

  switch (type) {
    case 'note':
      return { ...base, type, title: 'Nova nota', text: '', font: 'default' };
    case 'list':
      return {
        ...base,
        type,
        title: 'Lista de tarefas',
        items: [makeListItem(), makeListItem(), makeListItem()],
      };
    case 'heading':
      return { ...base, type, width: position.width ?? 360, text: 'Novo título', font: 'default' };
    case 'link':
      return { ...base, type, width: position.width ?? 300, url: '', title: 'Novo link', description: '' };
    case 'image':
      return {
        ...base,
        type,
        width: position.width ?? 320,
        src: '',
        alt: '',
        transparent: false,
        rounded: true,
        rotation: 0,
      };
    case 'board':
      return { ...base, type, width: position.width ?? 240, height: position.height ?? 132, boardId: '' };
    case 'color':
      return {
        ...base,
        type,
        width: position.width ?? 200,
        height: position.height ?? 200,
        color: COLOR_PRESETS[0],
        label: '',
      };
  }
}

/** Creates a shifted copy of a card with new identifiers. */
export function cloneCard(card: Card, overrides: Partial<Card> = {}): Card {
  const now = new Date().toISOString();
  const copy: Card = {
    ...card,
    id: makeId('card'),
    createdAt: now,
    updatedAt: now,
    ...overrides,
  } as Card;

  if (copy.type === 'list') {
    copy.items = copy.items.map((item) => ({ ...item, id: makeId('it') }));
  }

  return copy;
}

export function cardLabel(type: CardType): string {
  const labels: Record<CardType, string> = {
    note: 'Nota',
    list: 'Lista',
    heading: 'Título',
    link: 'Link',
    image: 'Imagem',
    board: 'Quadro',
    color: 'Cor',
  };
  return labels[type];
}
