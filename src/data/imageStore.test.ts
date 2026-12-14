import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import type { AppData, Board, ImageCard } from '../types';
import { createEmptyData } from './empty';
import { dataUrlToBlob } from '../utils/image';
import {
  clearImages,
  collectImageIds,
  getImageBlob,
  imageIdFromRef,
  isImageRef,
  makeImageRef,
  migrateInlineImages,
  pruneImages,
  resolveImageSrc,
  saveImage,
} from './imageStore';

const PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const SVG_DATA_URL =
  'data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E';

function withImageBoard(): AppData {
  const data = createEmptyData();
  const now = new Date().toISOString();
  const board: Board = {
    id: 'board_img',
    workspaceId: data.workspaces[0].id,
    folderId: null,
    title: 'Imagens',
    description: '',
    accent: '#8b93a7',
    cover: PNG_DATA_URL,
    favorite: false,
    cards: [
      {
        id: 'card_img',
        type: 'image',
        x: 0,
        y: 0,
        width: 200,
        height: 200,
        createdAt: now,
        updatedAt: now,
        src: PNG_DATA_URL,
        alt: 'foto',
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
  data.boards.push(board);
  return data;
}

describe('imageStore', () => {
  beforeEach(async () => {
    await clearImages();
  });

  it('decodes base64 and URL-encoded data URLs into Blobs', async () => {
    const png = dataUrlToBlob(PNG_DATA_URL);
    expect(png?.type).toBe('image/png');
    expect(png?.size).toBeGreaterThan(0);

    const svg = dataUrlToBlob(SVG_DATA_URL);
    expect(svg?.type).toBe('image/svg+xml');
    expect(await svg?.text()).toBe('<svg xmlns="http://www.w3.org/2000/svg"/>');

    expect(dataUrlToBlob('not-a-data-url')).toBeNull();
  });

  it('builds and parses image references', () => {
    const ref = makeImageRef('img_abc');
    expect(ref).toBe('mural-image:img_abc');
    expect(isImageRef(ref)).toBe(true);
    expect(isImageRef('data:image/png;base64,abc')).toBe(false);
    expect(imageIdFromRef(ref)).toBe('img_abc');
    expect(imageIdFromRef('https://example.com/a.png')).toBeNull();
    expect(resolveImageSrc('')).toBe('');
    expect(resolveImageSrc('https://example.com/a.png')).toBe('https://example.com/a.png');
  });

  it('migrates inline covers, cards and profile photo to IndexedDB', async () => {
    const data = withImageBoard();
    data.settings.profileImage = PNG_DATA_URL;

    const result = await migrateInlineImages(data);
    expect(result.changed).toBe(true);

    const board = result.data.boards[0];
    const card = board.cards[0] as ImageCard;
    expect(isImageRef(board.cover)).toBe(true);
    expect(isImageRef(card.src)).toBe(true);
    expect(isImageRef(result.data.settings.profileImage)).toBe(true);

    // Identical images share the same content-addressed record.
    const coverId = imageIdFromRef(board.cover);
    expect(coverId).not.toBeNull();
    expect(imageIdFromRef(card.src)).toBe(coverId);
    expect(result.data.settings.profileImage).toBe(board.cover);

    // The original object is left untouched.
    expect(data.boards[0].cover).toBe(PNG_DATA_URL);

    const blob = await getImageBlob(coverId!);
    expect(blob).not.toBeNull();
    expect(blob?.type).toBe('image/png');

    const again = await migrateInlineImages(result.data);
    expect(again.changed).toBe(false);
    expect(again.data).toBe(result.data);
  });

  it('collects referenced image ids and ignores inline or remote URLs', async () => {
    const migrated = (await migrateInlineImages(withImageBoard())).data;
    expect(collectImageIds(migrated).size).toBe(1);

    const plain = createEmptyData();
    const board = withImageBoard().boards[0];
    plain.boards.push({ ...board, cover: 'https://example.com/a.png', cards: [] });
    expect(collectImageIds(plain).size).toBe(0);
  });

  it('prunes unreferenced images and keeps referenced ones', async () => {
    const migrated = (await migrateInlineImages(withImageBoard())).data;
    const id = imageIdFromRef(migrated.boards[0].cover)!;

    await pruneImages(createEmptyData(), 0);
    expect(await getImageBlob(id)).toBeNull();

    const kept = (await migrateInlineImages(withImageBoard())).data;
    const keptId = imageIdFromRef(kept.boards[0].cover)!;
    await pruneImages(kept, 0);
    expect(await getImageBlob(keptId)).not.toBeNull();
  });

  it('saves uploaded blobs and returns an image reference', async () => {
    const blob = dataUrlToBlob(PNG_DATA_URL);
    if (!blob) throw new Error('Blob de teste inválido');

    const stored = await saveImage({ blob, preview: PNG_DATA_URL });
    expect(isImageRef(stored)).toBe(true);

    const id = imageIdFromRef(stored)!;
    expect(await getImageBlob(id)).not.toBeNull();
  });
});
