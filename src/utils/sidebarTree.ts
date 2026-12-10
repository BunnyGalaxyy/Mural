import type { AppData, Board, Folder } from '../types';

export type SidebarItemKind = 'board' | 'folder';

export interface SidebarItemRef {
  kind: SidebarItemKind;
  id: string;
}

export interface SidebarRootItem extends SidebarItemRef {
  order: number;
  label: string;
}

export type SidebarDropPosition = 'before' | 'after' | 'inside';
export type SidebarDropTarget = SidebarItemRef | { kind: 'root' };

function finiteOrder(value: number | undefined): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

export function orderOf(item: { order?: number }): number {
  return finiteOrder(item.order) ?? 0;
}

function compareLabels(a: string, b: string): number {
  return a.localeCompare(b, 'pt-BR');
}

export function sortBoardsByOrder(boards: Board[]): Board[] {
  return [...boards].sort((a, b) => orderOf(a) - orderOf(b) || compareLabels(a.title, b.title));
}

/** Boards and folders share one order space at the root of the sidebar. */
export function sortRootItems(boards: Board[], folders: Folder[]): SidebarRootItem[] {
  return [
    ...boards.map((board) => ({
      kind: 'board' as const,
      id: board.id,
      order: orderOf(board),
      label: board.title,
    })),
    ...folders.map((folder) => ({
      kind: 'folder' as const,
      id: folder.id,
      order: orderOf(folder),
      label: folder.name,
    })),
  ].sort((a, b) => a.order - b.order || compareLabels(a.label, b.label));
}

export function folderIdsOf(folders: Folder[]): Set<string> {
  return new Set(folders.map((folder) => folder.id));
}

export function isRootBoard(board: Board, folders: Folder[]): boolean {
  return !board.folderId || !folders.some((folder) => folder.id === board.folderId);
}

export function rootBoardsOf(boards: Board[], folders: Folder[]): Board[] {
  return sortBoardsByOrder(boards.filter((board) => isRootBoard(board, folders)));
}

export function boardsInFolder(boards: Board[], folderId: string): Board[] {
  return sortBoardsByOrder(boards.filter((board) => board.folderId === folderId));
}

/** Places a new board at the top of its container (root or folder). */
export function nextBoardOrder(data: AppData, workspaceId: string, folderId: string | null): number {
  const siblings = data.boards.filter(
    (board) => board.workspaceId === workspaceId && (board.folderId ?? null) === folderId,
  );
  const orders = siblings.map((board) => orderOf(board));

  if (folderId === null) {
    orders.push(
      ...data.folders
        .filter((folder) => folder.workspaceId === workspaceId)
        .map((folder) => orderOf(folder)),
    );
  }

  return orders.length === 0 ? 0 : Math.min(...orders) - 1;
}

/** Places a new folder at the end of the root list. */
export function nextFolderOrder(data: AppData, workspaceId: string): number {
  const folders = data.folders.filter((folder) => folder.workspaceId === workspaceId);
  const folderIds = folderIdsOf(folders);
  const rootBoards = data.boards.filter(
    (board) =>
      board.workspaceId === workspaceId && (!board.folderId || !folderIds.has(board.folderId)),
  );
  const orders = [...rootBoards.map((board) => orderOf(board)), ...folders.map((folder) => orderOf(folder))];
  return orders.length === 0 ? 0 : Math.max(...orders) + 1;
}

function findRootIndex(entries: SidebarItemRef[], ref: SidebarItemRef): number {
  const index = entries.findIndex((entry) => entry.kind === ref.kind && entry.id === ref.id);
  return index >= 0 ? index : entries.length;
}

/**
 * Moves a board or folder in the sidebar tree. Boards can be reordered inside
 * their current container or moved into/out of folders. Folders only live at
 * the workspace root. Returns `null` when the move is not possible.
 */
export function moveSidebarItem(
  data: AppData,
  workspaceId: string,
  item: SidebarItemRef,
  target: SidebarDropTarget,
  position: SidebarDropPosition,
): AppData | null {
  const workspaceBoards = data.boards.filter((board) => board.workspaceId === workspaceId);
  const workspaceFolders = data.folders.filter((folder) => folder.workspaceId === workspaceId);
  const folderIds = folderIdsOf(workspaceFolders);
  const folderIdOf = (board: Board): string | null =>
    board.folderId && folderIds.has(board.folderId) ? board.folderId : null;

  const draggedBoard =
    item.kind === 'board' ? workspaceBoards.find((board) => board.id === item.id) : undefined;
  const draggedFolder =
    item.kind === 'folder' ? workspaceFolders.find((folder) => folder.id === item.id) : undefined;
  if (!draggedBoard && !draggedFolder) return null;

  // Dropping an item onto itself is a no-op.
  if (target.kind !== 'root' && target.kind === item.kind && target.id === item.id) return null;

  const targetBoard =
    target.kind === 'board' ? workspaceBoards.find((board) => board.id === target.id) : undefined;
  const targetFolder =
    target.kind === 'folder' ? workspaceFolders.find((folder) => folder.id === target.id) : undefined;
  if (target.kind === 'board' && !targetBoard) return null;
  if (target.kind === 'folder' && !targetFolder) return null;
  if (draggedFolder && targetBoard && folderIdOf(targetBoard) === draggedFolder.id) return null;

  const rootEntries: SidebarItemRef[] = sortRootItems(
    workspaceBoards.filter((board) => folderIdOf(board) === null),
    workspaceFolders,
  ).map((entry) => ({ kind: entry.kind, id: entry.id }));

  const children = new Map<string, string[]>();
  workspaceFolders.forEach((folder) => {
    children.set(
      folder.id,
      sortBoardsByOrder(workspaceBoards.filter((board) => folderIdOf(board) === folder.id)).map(
        (board) => board.id,
      ),
    );
  });

  // Detach the dragged item before looking up the destination index.
  const rootIndex = rootEntries.findIndex((entry) => entry.kind === item.kind && entry.id === item.id);
  if (rootIndex >= 0) {
    rootEntries.splice(rootIndex, 1);
  } else if (draggedBoard) {
    for (const ids of children.values()) {
      const index = ids.indexOf(draggedBoard.id);
      if (index >= 0) {
        ids.splice(index, 1);
        break;
      }
    }
  }

  let destinationFolderId: string | null = null;
  let destinationIndex = 0;

  if (item.kind === 'board') {
    if (target.kind === 'root') {
      destinationIndex = rootEntries.length;
    } else if (target.kind === 'folder') {
      if (position === 'inside') {
        destinationFolderId = target.id;
        destinationIndex = children.get(target.id)?.length ?? 0;
      } else {
        destinationIndex = findRootIndex(rootEntries, target) + (position === 'after' ? 1 : 0);
      }
    } else if (targetBoard) {
      const containerId = folderIdOf(targetBoard);
      if (containerId) {
        destinationFolderId = containerId;
        const ids = children.get(containerId) ?? [];
        const index = ids.indexOf(targetBoard.id);
        destinationIndex = (index >= 0 ? index : ids.length) + (position === 'after' ? 1 : 0);
      } else {
        destinationIndex = findRootIndex(rootEntries, target) + (position === 'after' ? 1 : 0);
      }
    }
  } else if (target.kind === 'root') {
    destinationIndex = rootEntries.length;
  } else if (target.kind === 'folder') {
    destinationIndex = findRootIndex(rootEntries, target) + (position === 'before' ? 0 : 1);
  } else if (targetBoard) {
    // A folder dropped over a nested board lands next to that board's folder.
    const containerId = folderIdOf(targetBoard);
    const anchor: SidebarItemRef = containerId
      ? { kind: 'folder', id: containerId }
      : { kind: 'board', id: targetBoard.id };
    destinationIndex = findRootIndex(rootEntries, anchor) + (position === 'before' ? 0 : 1);
  }

  if (item.kind === 'board' && destinationFolderId) {
    const ids = children.get(destinationFolderId) ?? [];
    ids.splice(Math.max(0, Math.min(destinationIndex, ids.length)), 0, item.id);
    children.set(destinationFolderId, ids);
  } else {
    rootEntries.splice(Math.max(0, Math.min(destinationIndex, rootEntries.length)), 0, item);
  }

  const rootOrder = new Map<string, number>();
  rootEntries.forEach((entry, index) => rootOrder.set(`${entry.kind}:${entry.id}`, index));

  const childOrder = new Map<string, { folderId: string; order: number }>();
  children.forEach((ids, folderId) => {
    ids.forEach((id, index) => childOrder.set(id, { folderId, order: index }));
  });

  return {
    ...data,
    boards: data.boards.map((board) => {
      if (board.workspaceId !== workspaceId) return board;
      const rootOrderValue = rootOrder.get(`board:${board.id}`);
      if (rootOrderValue !== undefined) {
        return { ...board, folderId: null, order: rootOrderValue };
      }
      const child = childOrder.get(board.id);
      return child ? { ...board, folderId: child.folderId, order: child.order } : board;
    }),
    folders: data.folders.map((folder) => {
      if (folder.workspaceId !== workspaceId) return folder;
      const order = rootOrder.get(`folder:${folder.id}`);
      return order === undefined ? folder : { ...folder, order };
    }),
  };
}

/**
 * Fills missing `order` values saved by earlier builds. Root boards and folders
 * share one sequence; each folder has its own sequence for its boards.
 */
export function normalizeSidebarOrder(
  boards: Board[],
  folders: Folder[],
): { boards: Board[]; folders: Folder[] } {
  const nextBoards = boards.map((board) => ({ ...board }));
  const nextFolders = folders.map((folder) => ({ ...folder }));
  const allFolderIds = folderIdsOf(nextFolders);

  // A board pointing at a missing folder is treated as a root board.
  nextBoards.forEach((board) => {
    if (board.folderId && !allFolderIds.has(board.folderId)) board.folderId = null;
  });

  const workspaceIds = new Set([
    ...nextBoards.map((board) => board.workspaceId),
    ...nextFolders.map((folder) => folder.workspaceId),
  ]);

  for (const workspaceId of workspaceIds) {
    const workspaceFolders = nextFolders.filter((folder) => folder.workspaceId === workspaceId);
    const workspaceBoards = nextBoards.filter((board) => board.workspaceId === workspaceId);
    const folderIds = folderIdsOf(workspaceFolders);
    const rootBoards = workspaceBoards.filter(
      (board) => !board.folderId || !folderIds.has(board.folderId),
    );

    const rootEntries: Array<{ kind: SidebarItemKind; item: Board | Folder }> = [
      ...rootBoards.map((board) => ({ kind: 'board' as const, item: board })),
      ...workspaceFolders.map((folder) => ({ kind: 'folder' as const, item: folder })),
    ];
    const hasRootOrders = rootEntries.some((entry) => finiteOrder(entry.item.order) !== undefined);

    if (!hasRootOrders) {
      rootEntries.sort((a, b) => {
        if (a.kind === 'board' && b.kind === 'board') {
          return (b.item as Board).updatedAt.localeCompare((a.item as Board).updatedAt);
        }
        if (a.kind === 'folder' && b.kind === 'folder') {
          return compareLabels((a.item as Folder).name, (b.item as Folder).name);
        }
        return a.kind === 'board' ? -1 : 1;
      });
    }

    let nextRootOrder = hasRootOrders
      ? Math.max(-1, ...rootEntries.map((entry) => finiteOrder(entry.item.order) ?? -1)) + 1
      : 0;
    rootEntries.forEach((entry) => {
      if (finiteOrder(entry.item.order) === undefined) entry.item.order = nextRootOrder++;
    });

    workspaceFolders.forEach((folder) => {
      const children = workspaceBoards.filter((board) => board.folderId === folder.id);
      const hasOrders = children.some((board) => finiteOrder(board.order) !== undefined);

      if (!hasOrders) {
        children.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      }

      let nextOrder = hasOrders
        ? Math.max(-1, ...children.map((board) => finiteOrder(board.order) ?? -1)) + 1
        : 0;
      children.forEach((board) => {
        if (finiteOrder(board.order) === undefined) board.order = nextOrder++;
      });
    });
  }

  return { boards: nextBoards, folders: nextFolders };
}
