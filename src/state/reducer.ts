import type {
  AppData,
  AppSettings,
  Board,
  Card,
  CardPatch,
  Folder,
  ListCard,
  Workspace,
} from '../types';
import {
  moveSidebarItem,
  type SidebarDropPosition,
  type SidebarDropTarget,
  type SidebarItemRef,
} from '../utils/sidebarTree';

export type AppAction =
  | { type: 'data/replace'; data: AppData }
  | { type: 'history/undo' }
  | { type: 'history/redo' }
  | { type: 'batch'; actions: AppAction[] }
  | { type: 'board/create'; board: Board }
  | { type: 'board/update'; boardId: string; patch: Partial<Board> }
  | { type: 'board/delete'; boardId: string }
  | { type: 'board/duplicate'; board: Board }
  | { type: 'card/add'; boardId: string; card: Card }
  | { type: 'card/update'; boardId: string; cardId: string; patch: CardPatch }
  | {
      type: 'card/move-many';
      boardId: string;
      positions: Array<{ cardId: string; x: number; y: number }>;
    }
  | { type: 'card/delete'; boardId: string; cardId: string }
  | { type: 'card/duplicate'; boardId: string; card: Card }
  | { type: 'list/add-item'; boardId: string; cardId: string; itemId: string; text?: string }
  | { type: 'list/update-item'; boardId: string; cardId: string; itemId: string; text: string }
  | { type: 'list/toggle-item'; boardId: string; cardId: string; itemId: string }
  | { type: 'list/remove-item'; boardId: string; cardId: string; itemId: string }
  | { type: 'list/move-item'; boardId: string; cardId: string; fromIndex: number; toIndex: number }
  | { type: 'folder/create'; folder: Folder }
  | { type: 'folder/rename'; folderId: string; name: string }
  | { type: 'folder/delete'; folderId: string }
  | {
      type: 'sidebar/move';
      workspaceId: string;
      item: SidebarItemRef;
      target: SidebarDropTarget;
      position: SidebarDropPosition;
    }
  | { type: 'workspace/create'; workspace: Workspace }
  | { type: 'workspace/rename'; workspaceId: string; name: string }
  | { type: 'settings/update'; patch: Partial<AppSettings> };

const nowIso = () => new Date().toISOString();

function mapBoard(data: AppData, boardId: string, updater: (board: Board, now: string) => Board): AppData {
  const now = nowIso();
  return {
    ...data,
    boards: data.boards.map((board) => (board.id === boardId ? updater(board, now) : board)),
  };
}

function updateList(
  data: AppData,
  boardId: string,
  cardId: string,
  updater: (card: ListCard) => ListCard,
): AppData {
  return mapBoard(data, boardId, (board, now) => ({
    ...board,
    updatedAt: now,
    cards: board.cards.map((card) => {
      if (card.id !== cardId || card.type !== 'list') return card;
      return { ...updater(card), updatedAt: now };
    }),
  }));
}

export function appReducer(data: AppData, action: AppAction): AppData {
  switch (action.type) {
    case 'data/replace':
      return action.data;

    case 'history/undo':
    case 'history/redo':
      return data;

    case 'batch':
      return action.actions.reduce<AppData>((current, next) => appReducer(current, next), data);

    case 'board/create':
      return {
        ...data,
        boards: [action.board, ...data.boards],
        settings: { ...data.settings, lastWorkspaceId: action.board.workspaceId },
      };

    case 'board/update':
      return mapBoard(data, action.boardId, (board, now) => ({
        ...board,
        ...action.patch,
        id: board.id,
        updatedAt: action.patch.updatedAt ?? now,
      }));

    case 'board/delete': {
      const boards = data.boards
        .filter((board) => board.id !== action.boardId)
        .map((board) => {
          const nextCards = board.cards.filter(
            (card) => !(card.type === 'board' && card.boardId === action.boardId),
          );
          return nextCards.length === board.cards.length ? board : { ...board, cards: nextCards };
        });

      return { ...data, boards };
    }

    case 'board/duplicate':
      return {
        ...data,
        boards: [action.board, ...data.boards],
        settings: { ...data.settings, lastWorkspaceId: action.board.workspaceId },
      };

    case 'card/add':
      return mapBoard(data, action.boardId, (board, now) => ({
        ...board,
        updatedAt: now,
        cards: [...board.cards, action.card],
      }));

    case 'card/update':
      return mapBoard(data, action.boardId, (board, now) => ({
        ...board,
        updatedAt: now,
        cards: board.cards.map((card) =>
          card.id === action.cardId ? ({ ...card, ...action.patch, updatedAt: now } as Card) : card,
        ),
      }));

    case 'card/move-many': {
      const moves = new Map(action.positions.map((position) => [position.cardId, position]));
      if (moves.size === 0) return data;
      return mapBoard(data, action.boardId, (board, now) => ({
        ...board,
        updatedAt: now,
        cards: board.cards.map((card) => {
          const move = moves.get(card.id);
          if (!move) return card;
          return { ...card, x: move.x, y: move.y, updatedAt: now } as Card;
        }),
      }));
    }

    case 'card/delete':
      return mapBoard(data, action.boardId, (board, now) => ({
        ...board,
        updatedAt: now,
        cards: board.cards.filter((card) => card.id !== action.cardId),
      }));

    case 'card/duplicate':
      return mapBoard(data, action.boardId, (board, now) => ({
        ...board,
        updatedAt: now,
        cards: [...board.cards, action.card],
      }));

    case 'list/add-item': {
      return updateList(data, action.boardId, action.cardId, (card) => ({
        ...card,
        items: [...card.items, { id: action.itemId, text: action.text ?? '', done: false }],
      }));
    }

    case 'list/update-item':
      return updateList(data, action.boardId, action.cardId, (card) => ({
        ...card,
        items: card.items.map((item) => (item.id === action.itemId ? { ...item, text: action.text } : item)),
      }));

    case 'list/toggle-item':
      return updateList(data, action.boardId, action.cardId, (card) => ({
        ...card,
        items: card.items.map((item) => (item.id === action.itemId ? { ...item, done: !item.done } : item)),
      }));

    case 'list/remove-item':
      return updateList(data, action.boardId, action.cardId, (card) => ({
        ...card,
        items: card.items.filter((item) => item.id !== action.itemId),
      }));

    case 'list/move-item':
      return updateList(data, action.boardId, action.cardId, (card) => {
        const from = Math.max(0, Math.min(action.fromIndex, card.items.length - 1));
        const to = Math.max(0, Math.min(action.toIndex, card.items.length - 1));
        if (from === to) return card;
        const items = [...card.items];
        const [moved] = items.splice(from, 1);
        if (!moved) return card;
        items.splice(to, 0, moved);
        return { ...card, items };
      });

    case 'folder/create':
      return { ...data, folders: [...data.folders, action.folder] };

    case 'folder/rename':
      return {
        ...data,
        folders: data.folders.map((folder) =>
          folder.id === action.folderId ? { ...folder, name: action.name.trim() || 'Nova pasta' } : folder,
        ),
      };

    case 'folder/delete':
      return {
        ...data,
        folders: data.folders.filter((folder) => folder.id !== action.folderId),
        boards: data.boards.map((board) =>
          board.folderId === action.folderId ? { ...board, folderId: null } : board,
        ),
      };

    case 'sidebar/move':
      return (
        moveSidebarItem(data, action.workspaceId, action.item, action.target, action.position) ?? data
      );

    case 'workspace/create':
      return {
        ...data,
        workspaces: [...data.workspaces, action.workspace],
        settings: { ...data.settings, lastWorkspaceId: action.workspace.id },
      };

    case 'workspace/rename':
      return {
        ...data,
        workspaces: data.workspaces.map((workspace) =>
          workspace.id === action.workspaceId
            ? { ...workspace, name: action.name.trim() || workspace.name }
            : workspace,
        ),
      };

    case 'settings/update':
      return { ...data, settings: { ...data.settings, ...action.patch } };

    default:
      return data;
  }
}
