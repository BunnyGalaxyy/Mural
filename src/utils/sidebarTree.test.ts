import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import {
  boardsInFolder,
  moveSidebarItem,
  normalizeSidebarOrder,
  orderOf,
  sortRootItems,
} from './sidebarTree';

const workspaceId = 'ws_studio';

function rootOrder(data: ReturnType<typeof createSeedData>) {
  return sortRootItems(
    data.boards.filter((board) => board.workspaceId === workspaceId && !board.folderId),
    data.folders.filter((folder) => folder.workspaceId === workspaceId),
  ).map((item) => `${item.kind}:${item.id}`);
}

describe('sidebar tree ordering', () => {
  it('fills missing orders while keeping the previous demo order', () => {
    const data = createSeedData();
    expect(rootOrder(data)).toEqual(['board:board_empty', 'folder:folder_projects', 'folder:folder_refs']);
    expect(boardsInFolder(data.boards, 'folder_projects').map((board) => board.id)).toEqual([
      'board_aurora',
    ]);
    expect(boardsInFolder(data.boards, 'folder_refs').map((board) => board.id)).toEqual([
      'board_moodboard',
      'board_research',
    ]);
  });

  it('moves a board out of a folder and places it after a root board', () => {
    const data = createSeedData();
    const next = moveSidebarItem(
      data,
      workspaceId,
      { kind: 'board', id: 'board_aurora' },
      { kind: 'board', id: 'board_empty' },
      'after',
    );
    expect(next).not.toBeNull();
    if (!next) throw new Error('Movimento não aplicado');

    const moved = next.boards.find((board) => board.id === 'board_aurora');
    expect(moved?.folderId).toBeNull();
    expect(rootOrder(next)).toEqual([
      'board:board_empty',
      'board:board_aurora',
      'folder:folder_projects',
      'folder:folder_refs',
    ]);
  });

  it('moves a board into a folder at the end', () => {
    const data = createSeedData();
    const next = moveSidebarItem(
      data,
      workspaceId,
      { kind: 'board', id: 'board_empty' },
      { kind: 'folder', id: 'folder_refs' },
      'inside',
    );
    expect(next).not.toBeNull();
    if (!next) throw new Error('Movimento não aplicado');

    const moved = next.boards.find((board) => board.id === 'board_empty');
    expect(moved?.folderId).toBe('folder_refs');
    expect(boardsInFolder(next.boards, 'folder_refs').map((board) => board.id)).toEqual([
      'board_moodboard',
      'board_research',
      'board_empty',
    ]);
  });

  it('reorders folders at the root', () => {
    const data = createSeedData();
    const next = moveSidebarItem(
      data,
      workspaceId,
      { kind: 'folder', id: 'folder_refs' },
      { kind: 'folder', id: 'folder_projects' },
      'before',
    );
    expect(next).not.toBeNull();
    if (!next) throw new Error('Movimento não aplicado');

    expect(rootOrder(next)).toEqual([
      'board:board_empty',
      'folder:folder_refs',
      'folder:folder_projects',
    ]);
  });

  it('reorders boards inside the same folder', () => {
    const data = createSeedData();
    const next = moveSidebarItem(
      data,
      workspaceId,
      { kind: 'board', id: 'board_research' },
      { kind: 'board', id: 'board_moodboard' },
      'before',
    );
    expect(next).not.toBeNull();
    if (!next) throw new Error('Movimento não aplicado');

    expect(boardsInFolder(next.boards, 'folder_refs').map((board) => board.id)).toEqual([
      'board_research',
      'board_moodboard',
    ]);
  });

  it('moves a board to the end of the root list', () => {
    const data = createSeedData();
    const next = moveSidebarItem(
      data,
      workspaceId,
      { kind: 'board', id: 'board_aurora' },
      { kind: 'root' },
      'inside',
    );
    expect(next).not.toBeNull();
    if (!next) throw new Error('Movimento não aplicado');

    expect(rootOrder(next).at(-1)).toBe('board:board_aurora');
    expect(next.boards.find((board) => board.id === 'board_aurora')?.folderId).toBeNull();
  });

  it('keeps the order stable after a full normalization pass', () => {
    const data = createSeedData();
    const next = moveSidebarItem(
      data,
      workspaceId,
      { kind: 'folder', id: 'folder_refs' },
      { kind: 'folder', id: 'folder_projects' },
      'before',
    );
    if (!next) throw new Error('Movimento não aplicado');

    const normalized = normalizeSidebarOrder(next.boards, next.folders);
    expect(normalized.boards.map((board) => [board.id, board.folderId, orderOf(board)])).toEqual(
      next.boards.map((board) => [board.id, board.folderId, orderOf(board)]),
    );
    expect(normalized.folders.map((folder) => [folder.id, orderOf(folder)])).toEqual(
      next.folders.map((folder) => [folder.id, orderOf(folder)]),
    );
  });
});
