import type { AppData } from '../types';
import { normalizeSidebarOrder } from '../utils/sidebarTree';
import { createEmptyData } from './empty';

export const STORAGE_KEY = 'mural.workspace.v1';

/**
 * Data access boundary. Today it persists to localStorage; a remote API can be
 * plugged in later by implementing this interface (see README).
 */
export interface BoardRepository {
  load(): Promise<AppData | null>;
  save(data: AppData): Promise<void>;
  reset(): Promise<void>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Lightweight shape validation so a corrupted payload never crashes the app. */
export function isAppData(value: unknown): value is AppData {
  if (!isRecord(value)) return false;
  if (value.version !== 1) return false;

  const requiredArrays = ['workspaces', 'folders', 'boards'] as const;
  if (!requiredArrays.every((key) => Array.isArray(value[key]))) return false;
  if (!isRecord(value.settings)) return false;

  const boards = value.boards as unknown[];
  return boards.every(
    (board) =>
      isRecord(board) &&
      typeof board.id === 'string' &&
      typeof board.title === 'string' &&
      typeof board.workspaceId === 'string' &&
      Array.isArray(board.cards),
  );
}

/** Fills newer fields for data saved by earlier builds. */
export function normalizeAppData(data: AppData): AppData {
  const fallbackWorkspace = data.workspaces[0]?.id ?? '';
  const boards = data.boards.map((board) => ({
    ...board,
    description: board.description ?? '',
    accent: board.accent ?? '#8b93a7',
    cover: board.cover ?? '',
    favorite: Boolean(board.favorite),
    cards: Array.isArray(board.cards) ? board.cards : [],
  }));
  const ordered = normalizeSidebarOrder(boards, data.folders ?? []);

  return {
    ...data,
    version: 1,
    settings: {
      boardSort: data.settings?.boardSort ?? 'updated',
      view: data.settings?.view ?? 'grid',
      lastWorkspaceId: data.settings?.lastWorkspaceId ?? fallbackWorkspace,
      profileName: data.settings?.profileName ?? '',
      profileImage: data.settings?.profileImage ?? '',
    },
    boards: ordered.boards,
    folders: ordered.folders,
  };
}

export class LocalStorageRepository implements BoardRepository {
  constructor(private readonly storage: Storage | null = safeStorage()) {}

  async load(): Promise<AppData | null> {
    if (!this.storage) return null;
    const raw = this.storage.getItem(STORAGE_KEY);
    if (!raw) return null;

    try {
      const parsed: unknown = JSON.parse(raw);
      if (!isAppData(parsed)) {
        throw new Error('Os dados salvos estão em um formato inesperado.');
      }
      return normalizeAppData(parsed);
    } catch (error) {
      throw new Error(
        error instanceof Error
          ? `Não foi possível ler os dados salvos: ${error.message}`
          : 'Não foi possível ler os dados salvos.',
        { cause: error },
      );
    }
  }

  async save(data: AppData): Promise<void> {
    if (!this.storage) {
      throw new Error('O armazenamento local não está disponível neste navegador.');
    }
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      const quotaExceeded =
        error instanceof DOMException &&
        (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED');
      throw new Error(
        quotaExceeded
          ? 'O navegador ficou sem espaço. Remova imagens grandes ou reinicie os dados locais.'
          : 'Não foi possível salvar as alterações no navegador.',
        { cause: error },
      );
    }
  }

  async reset(): Promise<void> {
    this.storage?.removeItem(STORAGE_KEY);
  }
}

function safeStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    const probeKey = '__mural_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return window.localStorage;
  } catch {
    return null;
  }
}

/** In-memory repository used by tests and as a graceful fallback. */
export class MemoryRepository implements BoardRepository {
  private data: AppData | null;

  constructor(initial: AppData | null = createEmptyData()) {
    this.data = initial;
  }

  async load(): Promise<AppData | null> {
    return this.data;
  }

  async save(data: AppData): Promise<void> {
    this.data = data;
  }

  async reset(): Promise<void> {
    this.data = null;
  }
}

export const repository: BoardRepository =
  typeof window !== 'undefined' && safeStorage() ? new LocalStorageRepository() : new MemoryRepository();
