import type { AppData, Board, Card } from '../types';
import { dataUrlToBlob } from '../utils/image';
import { makeId } from '../utils/id';

/**
 * Images are stored as Blobs in IndexedDB and referenced from the workspace
 * data with a short `mural-image:<id>` string. This keeps localStorage small
 * and leaves room for photos and covers that would otherwise blow the quota.
 */
export const IMAGE_REF_PREFIX = 'mural-image:';

const DB_NAME = 'mural.images.v1';
const DB_VERSION = 1;
const BLOB_STORE = 'blobs';
const META_STORE = 'meta';
/** Orphaned images are only deleted after this window, so undo still works. */
const ORPHAN_GRACE_MS = 5 * 60 * 1000;

interface ImageBlobRecord {
  id: string;
  blob: Blob;
}

interface ImageMetaRecord {
  id: string;
  createdAt: string;
  size: number;
  type: string;
}

let databasePromise: Promise<IDBDatabase | null> | null = null;
const imageUrls = new Map<string, string>();

export function isImageRef(value: string): boolean {
  return typeof value === 'string' && value.startsWith(IMAGE_REF_PREFIX);
}

export function imageIdFromRef(value: string): string | null {
  if (!isImageRef(value)) return null;
  const id = value.slice(IMAGE_REF_PREFIX.length);
  return id || null;
}

export function makeImageRef(id: string): string {
  return `${IMAGE_REF_PREFIX}${id}`;
}

export function isInlineImage(value: string): boolean {
  return typeof value === 'string' && /^data:image\//i.test(value);
}

/**
 * Returns a displayable URL for a stored value. Plain URLs and data URLs are
 * returned untouched; image references are resolved from the in-memory cache
 * (filled during bootstrap). `undefined` means the Blob is missing.
 */
export function resolveImageSrc(value: string): string | undefined {
  if (!value) return '';
  const id = imageIdFromRef(value);
  if (!id) return value;
  return imageUrls.get(id);
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (databasePromise) return databasePromise;

  databasePromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }

    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch {
      resolve(null);
      return;
    }

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(BLOB_STORE)) {
        database.createObjectStore(BLOB_STORE, { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains(META_STORE)) {
        database.createObjectStore(META_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });

  return databasePromise;
}

function runTransaction(
  database: IDBDatabase,
  stores: string[],
  mode: IDBTransactionMode,
  run: (transaction: IDBTransaction) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(stores, mode);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('Falha no IndexedDB.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('Transação cancelada.'));
    try {
      run(transaction);
    } catch (error) {
      reject(error);
    }
  });
}

function readAll<T>(database: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readonly');
    const request = transaction.objectStore(storeName).getAll();
    request.onsuccess = () => resolve(request.result as T[]);
    request.onerror = () => reject(request.error ?? new Error('Falha ao ler o IndexedDB.'));
  });
}

function rememberImageUrl(id: string, blob: Blob): void {
  if (imageUrls.has(id)) return;
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return;
  imageUrls.set(id, URL.createObjectURL(blob));
}

function forgetImageUrl(id: string): void {
  const url = imageUrls.get(id);
  if (!url) return;
  if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
    URL.revokeObjectURL(url);
  }
  imageUrls.delete(id);
}

/** Content-addressed ids keep the migration idempotent and dedupe equal files. */
async function contentId(blob: Blob): Promise<string> {
  try {
    const subtle = globalThis.crypto?.subtle;
    if (subtle) {
      const digest = await subtle.digest('SHA-256', await blob.arrayBuffer());
      const hex = Array.from(new Uint8Array(digest))
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('');
      return `img_${hex.slice(0, 24)}`;
    }
  } catch {
    // Fall back to a random id when hashing is unavailable.
  }
  return makeId('img');
}

/** Writes a Blob to IndexedDB and returns its id, or `null` when unavailable. */
export async function storeImageBlob(blob: Blob): Promise<string | null> {
  const database = await openDatabase();
  if (!database) return null;

  const id = await contentId(blob);
  const meta: ImageMetaRecord = {
    id,
    createdAt: new Date().toISOString(),
    size: blob.size,
    type: blob.type,
  };

  try {
    await runTransaction(database, [BLOB_STORE, META_STORE], 'readwrite', (transaction) => {
      transaction.objectStore(BLOB_STORE).put({ id, blob } satisfies ImageBlobRecord);
      transaction.objectStore(META_STORE).put(meta);
    });
    rememberImageUrl(id, blob);
    return id;
  } catch {
    return null;
  }
}

/**
 * Persists an uploaded image and returns the value to store in the workspace.
 * If IndexedDB is unavailable, the data URL is used as a safe fallback.
 */
export async function saveImage(image: { blob: Blob; preview: string }): Promise<string> {
  const id = await storeImageBlob(image.blob);
  return id ? makeImageRef(id) : image.preview;
}

export async function getImageBlob(id: string): Promise<Blob | null> {
  const database = await openDatabase();
  if (!database) return null;

  try {
    return await new Promise<Blob | null>((resolve, reject) => {
      const transaction = database.transaction(BLOB_STORE, 'readonly');
      const request = transaction.objectStore(BLOB_STORE).get(id);
      request.onsuccess = () => {
        const record = request.result as ImageBlobRecord | undefined;
        resolve(record?.blob ?? null);
      };
      request.onerror = () => reject(request.error ?? new Error('Falha ao ler a imagem.'));
    });
  } catch {
    return null;
  }
}

/** Loads every stored image into the object URL cache before the app renders. */
export async function hydrateImageUrls(): Promise<void> {
  const database = await openDatabase();
  if (!database) return;

  try {
    const records = await readAll<ImageBlobRecord>(database, BLOB_STORE);
    for (const record of records) {
      if (record?.id && record.blob) rememberImageUrl(record.id, record.blob);
    }
  } catch {
    // A leitura das imagens não deve impedir o app de abrir.
  }
}

/** Deletes every stored image. Used when the workspace is reset. */
export async function clearImages(): Promise<void> {
  for (const id of [...imageUrls.keys()]) forgetImageUrl(id);

  const database = await openDatabase();
  if (!database) return;

  try {
    await runTransaction(database, [BLOB_STORE, META_STORE], 'readwrite', (transaction) => {
      transaction.objectStore(BLOB_STORE).clear();
      transaction.objectStore(META_STORE).clear();
    });
  } catch {
    // Best effort: the workspace itself is reset regardless.
  }
}

export function collectImageIds(data: AppData): Set<string> {
  const ids = new Set<string>();
  const add = (value: string | undefined) => {
    if (!value) return;
    const id = imageIdFromRef(value);
    if (id) ids.add(id);
  };

  add(data.settings.profileImage);
  for (const board of data.boards) {
    add(board.cover);
    for (const card of board.cards) {
      if (card.type === 'image') add(card.src);
    }
  }
  return ids;
}

/**
 * Removes images that are no longer referenced by the workspace. Only records
 * older than the grace window are removed so undo actions stay reliable.
 */
export async function pruneImages(data: AppData, graceMs = ORPHAN_GRACE_MS): Promise<void> {
  const database = await openDatabase();
  if (!database) return;

  const referenced = collectImageIds(data);

  try {
    const metas = await readAll<ImageMetaRecord>(database, META_STORE);
    const cutoff = Date.now() - graceMs;
    const orphanIds = metas
      .filter((meta) => meta && !referenced.has(meta.id) && Date.parse(meta.createdAt) <= cutoff)
      .map((meta) => meta.id);
    if (orphanIds.length === 0) return;

    await runTransaction(database, [BLOB_STORE, META_STORE], 'readwrite', (transaction) => {
      const blobs = transaction.objectStore(BLOB_STORE);
      const metaStore = transaction.objectStore(META_STORE);
      for (const id of orphanIds) {
        blobs.delete(id);
        metaStore.delete(id);
      }
    });
    for (const id of orphanIds) forgetImageUrl(id);
  } catch {
    // Cleanup is best effort and must never block saving.
  }
}

function blobToDataUrl(blob: Blob): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof FileReader === 'undefined') {
      resolve(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

async function imageDataUrl(id: string): Promise<string | null> {
  const blob = await getImageBlob(id);
  if (!blob) return null;
  return blobToDataUrl(blob);
}

/**
 * Converts inline data URLs from older builds into IndexedDB references.
 * Runs on every load but only writes when something actually needs migrating.
 */
export async function migrateInlineImages(
  data: AppData,
): Promise<{ data: AppData; changed: boolean }> {
  const migrated = new Map<string, string>();

  const migrateValue = async (value: string): Promise<string> => {
    if (!isInlineImage(value)) return value;
    const cached = migrated.get(value);
    if (cached) return cached;

    const blob = dataUrlToBlob(value);
    if (!blob) return value;

    const id = await storeImageBlob(blob);
    if (!id) return value;

    const ref = makeImageRef(id);
    migrated.set(value, ref);
    return ref;
  };

  let changed = false;

  const profileImage = await migrateValue(data.settings.profileImage ?? '');
  if (profileImage !== data.settings.profileImage) changed = true;

  const boards: Board[] = [];
  for (const board of data.boards) {
    const cover = await migrateValue(board.cover ?? '');
    let cardsChanged = false;
    const cards: Card[] = [];

    for (const card of board.cards) {
      if (card.type === 'image') {
        const src = await migrateValue(card.src);
        if (src !== card.src) {
          cardsChanged = true;
          cards.push({ ...card, src });
          continue;
        }
      }
      cards.push(card);
    }

    if (cover !== board.cover || cardsChanged) {
      changed = true;
      boards.push({ ...board, cover, cards });
    } else {
      boards.push(board);
    }
  }

  if (!changed) return { data, changed: false };

  return {
    data: {
      ...data,
      boards,
      settings: { ...data.settings, profileImage },
    },
    changed: true,
  };
}

/** Replaces image references with data URLs so JSON exports stay self-contained. */
export async function inlineBoardImages(board: Board): Promise<Board> {
  let changed = false;

  let cover = board.cover;
  const coverId = imageIdFromRef(cover);
  if (coverId) {
    const dataUrl = await imageDataUrl(coverId);
    if (dataUrl) {
      cover = dataUrl;
      changed = true;
    }
  }

  const cards: Card[] = [];
  for (const card of board.cards) {
    if (card.type === 'image') {
      const id = imageIdFromRef(card.src);
      if (id) {
        const dataUrl = await imageDataUrl(id);
        if (dataUrl) {
          cards.push({ ...card, src: dataUrl });
          changed = true;
          continue;
        }
      }
    }
    cards.push(card);
  }

  return changed ? { ...board, cover, cards } : board;
}
