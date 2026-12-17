import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { useApp } from '../../state/store';
import type { AppAction } from '../../state/reducer';
import { useToast } from '../../state/toast';
import { makeId } from '../../utils/id';
import { initials, truncate } from '../../utils/text';
import {
  boardsInFolder,
  moveSidebarItem,
  nextFolderOrder,
  orderOf,
  sortBoardsByOrder,
  sortRootItems,
  type SidebarDropPosition,
  type SidebarDropTarget,
  type SidebarItemRef,
} from '../../utils/sidebarTree';
import type { AppData, Board, Folder } from '../../types';
import { Icon } from '../icons';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { IconButton } from '../ui/IconButton';
import { Menu } from '../ui/Menu';
import { RenameFolderDialog } from './RenameFolderDialog';

interface SidebarProps {
  data: AppData;
  open: boolean;
  onClose: () => void;
  activeBoardId?: string;
  favoriteOnly: boolean;
  onShowAll: () => void;
  onOpenFavorites: () => void;
  onOpenBoard: (boardId: string) => void;
  onRenameBoard: (board: Board) => void;
  onDuplicateBoard: (board: Board) => void;
  onDeleteBoard: (board: Board) => void;
  onExportBoard: (board: Board) => void;
  onSearch: () => void;
  onNewBoard: (input: { workspaceId: string; folderId: string | null }) => void;
  onNewWorkspace: () => void;
  onResetData: () => void;
  onShortcuts: () => void;
}

export function Sidebar({
  data,
  open,
  onClose,
  activeBoardId,
  favoriteOnly,
  onShowAll,
  onOpenFavorites,
  onOpenBoard,
  onRenameBoard,
  onDuplicateBoard,
  onDeleteBoard,
  onExportBoard,
  onSearch,
  onNewBoard,
  onNewWorkspace,
  onResetData,
  onShortcuts,
}: SidebarProps) {
  const { dispatch } = useApp();
  const toast = useToast();
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [collapsedFolders, setCollapsedFolders] = useState<string[]>([]);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [renamingFolder, setRenamingFolder] = useState<Folder | null>(null);
  const [deletingFolder, setDeletingFolder] = useState<Folder | null>(null);
  const [dragItem, setDragItem] = useState<SidebarItemRef | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    target: SidebarDropTarget;
    position: SidebarDropPosition;
  } | null>(null);
  const workspaceMenuRef = useRef<HTMLDivElement>(null);

  const workspaceId =
    data.settings.lastWorkspaceId && data.workspaces.some((workspace) => workspace.id === data.settings.lastWorkspaceId)
      ? data.settings.lastWorkspaceId
      : data.workspaces[0]?.id ?? '';
  const workspace = data.workspaces.find((item) => item.id === workspaceId) ?? data.workspaces[0];

  const workspaceBoards = useMemo(
    () => data.boards.filter((board) => board.workspaceId === workspaceId),
    [data.boards, workspaceId],
  );
  const folders = useMemo(
    () =>
      data.folders
        .filter((folder) => folder.workspaceId === workspaceId)
        .sort((a, b) => orderOf(a) - orderOf(b) || a.name.localeCompare(b.name, 'pt-BR')),
    [data.folders, workspaceId],
  );
  const rootBoards = useMemo(
    () => {
      const folderIds = new Set(folders.map((folder) => folder.id));
      return sortBoardsByOrder(
        workspaceBoards.filter((board) => !board.folderId || !folderIds.has(board.folderId)),
      );
    },
    [workspaceBoards, folders],
  );
  const rootItems = useMemo(() => sortRootItems(rootBoards, folders), [rootBoards, folders]);
  const favoriteCount = workspaceBoards.filter((board) => board.favorite).length;

  useEffect(() => {
    if (!workspaceMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!workspaceMenuRef.current?.contains(event.target as Node)) setWorkspaceMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setWorkspaceMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [workspaceMenuOpen]);

  const toggleFolder = (folderId: string) => {
    setCollapsedFolders((current) =>
      current.includes(folderId) ? current.filter((id) => id !== folderId) : [...current, folderId],
    );
  };

  const submitFolder = () => {
    const name = folderName.trim();
    if (!name) {
      setCreatingFolder(false);
      setFolderName('');
      return;
    }
    dispatch({
      type: 'folder/create',
      folder: { id: makeId('folder'), workspaceId, name, order: nextFolderOrder(data, workspaceId) },
    });
    toast.notify(`Pasta “${name}” criada.`, { tone: 'success' });
    setCreatingFolder(false);
    setFolderName('');
  };

  const renameFolder = (folder: Folder, name: string) => {
    const trimmed = name.trim();
    if (!trimmed || trimmed === folder.name) return;
    dispatch({ type: 'folder/rename', folderId: folder.id, name: trimmed });
    toast.notify(`Pasta renomeada para “${trimmed}”.`, { tone: 'success' });
  };

  const deleteFolder = (folder: Folder) => {
    const children = boardsInFolder(workspaceBoards, folder.id);
    dispatch({ type: 'folder/delete', folderId: folder.id });
    toast.notify(
      children.length > 0
        ? `Pasta “${truncate(folder.name, 30)}” excluída. ${
            children.length === 1 ? 'O quadro foi movido' : `Os ${children.length} quadros foram movidos`
          } para a raiz.`
        : `Pasta “${truncate(folder.name, 30)}” excluída.`,
      {
        tone: 'info',
        action: {
          label: 'Desfazer',
          onClick: () => {
            const restoreActions: AppAction[] = [{ type: 'folder/create', folder }];
            children.forEach((board) =>
              restoreActions.push({
                type: 'board/update',
                boardId: board.id,
                patch: { folderId: folder.id },
              }),
            );
            dispatch({ type: 'batch', actions: restoreActions });
          },
        },
      },
    );
  };

  const sameTarget = (a: SidebarDropTarget, b: SidebarDropTarget): boolean => {
    if (a.kind !== b.kind) return false;
    if (a.kind === 'root') return true;
    return a.id === (b as SidebarItemRef).id;
  };

  const dropClass = (kind: 'board' | 'folder', id: string): string => {
    if (!dragItem || !dropTarget) return '';
    if (dropTarget.target.kind !== kind || dropTarget.target.id !== id) return '';
    return `is-drop-${dropTarget.position}`;
  };

  const verticalPosition = (event: DragEvent<HTMLElement>): SidebarDropPosition => {
    const rect = event.currentTarget.getBoundingClientRect();
    return event.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
  };

  const folderPosition = (event: DragEvent<HTMLElement>): SidebarDropPosition => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientY - rect.top) / Math.max(1, rect.height);
    if (dragItem?.kind === 'folder') return ratio < 0.5 ? 'before' : 'after';
    if (ratio < 0.3) return 'before';
    if (ratio > 0.7) return 'after';
    return 'inside';
  };

  const folderInsidePosition = (): SidebarDropPosition =>
    dragItem?.kind === 'folder' ? 'after' : 'inside';

  const startDrag = (item: SidebarItemRef) => (event: DragEvent<HTMLElement>) => {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', `${item.kind}:${item.id}`);
    setDragItem(item);
  };

  const finishDrag = () => {
    setDragItem(null);
    setDropTarget(null);
  };

  const applyMove = (
    item: SidebarItemRef,
    target: SidebarDropTarget,
    position: SidebarDropPosition,
  ) => {
    const board = item.kind === 'board' ? data.boards.find((entry) => entry.id === item.id) : undefined;
    const moved = moveSidebarItem(data, workspaceId, item, target, position);
    if (!moved) {
      finishDrag();
      return;
    }

    dispatch({ type: 'sidebar/move', workspaceId, item, target, position });

    if (item.kind === 'board' && board) {
      const targetBoard =
        target.kind === 'board' ? data.boards.find((entry) => entry.id === target.id) : undefined;
      const destinationFolderId =
        target.kind === 'folder' && position === 'inside'
          ? target.id
          : target.kind === 'board'
            ? targetBoard?.folderId ?? null
            : null;

      if (destinationFolderId) {
        setCollapsedFolders((current) => current.filter((id) => id !== destinationFolderId));
        if (destinationFolderId !== board.folderId) {
          const folder = data.folders.find((entry) => entry.id === destinationFolderId);
          if (folder) {
            toast.notify(`“${truncate(board.title, 32)}” movido para “${folder.name}”.`, {
              tone: 'success',
            });
          }
        }
      } else if (board.folderId) {
        toast.notify(`“${truncate(board.title, 32)}” movido para a raiz.`, { tone: 'success' });
      }
    }

    finishDrag();
  };

  const dropHandlers = (
    target: SidebarDropTarget,
    positionOf: (event: DragEvent<HTMLElement>) => SidebarDropPosition,
  ) => ({
    onDragOver: (event: DragEvent<HTMLElement>) => {
      if (!dragItem) return;
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = 'move';
      const position = positionOf(event);
      setDropTarget((current) =>
        current && sameTarget(current.target, target) && current.position === position
          ? current
          : { target, position },
      );
    },
    onDragLeave: (event: DragEvent<HTMLElement>) => {
      if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
      setDropTarget((current) =>
        current && sameTarget(current.target, target) ? null : current,
      );
    },
    onDrop: (event: DragEvent<HTMLElement>) => {
      event.preventDefault();
      event.stopPropagation();
      if (dragItem) applyMove(dragItem, target, positionOf(event));
    },
  });

  const renderBoardLink = (board: Board) => {
    const isDragging = dragItem?.kind === 'board' && dragItem.id === board.id;
    return (
      <div
        key={board.id}
        className="sidebar__board-row"
        {...dropHandlers({ kind: 'board', id: board.id }, verticalPosition)}
      >
        <button
          type="button"
          draggable
          className={`sidebar__board ${activeBoardId === board.id ? 'is-active' : ''} ${
            isDragging ? 'is-dragging' : ''
          } ${dropClass('board', board.id)}`.trim()}
          onClick={() => {
            onOpenBoard(board.id);
            onClose();
          }}
          onDragStart={startDrag({ kind: 'board', id: board.id })}
          onDragEnd={finishDrag}
          aria-current={activeBoardId === board.id ? 'page' : undefined}
          title={`${board.title} — arraste para reorganizar`}
        >
          <span className="sidebar__board-dot" style={{ background: board.accent }} aria-hidden="true" />
          <span className="sidebar__board-title">{board.title}</span>
          {board.favorite && <Icon name="star-filled" size={11} className="sidebar__favorite" />}
        </button>
        <Menu
          triggerLabel={`Ações do quadro ${board.title}`}
          className="sidebar__board-menu"
          panelClassName="sidebar__board-menu-panel"
          portal
          items={[
            {
              label: 'Abrir quadro',
              icon: 'board',
              onSelect: () => {
                onOpenBoard(board.id);
                onClose();
              },
            },
            {
              label: board.favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos',
              icon: board.favorite ? 'star-filled' : 'star',
              onSelect: () =>
                dispatch({
                  type: 'board/update',
                  boardId: board.id,
                  patch: { favorite: !board.favorite },
                }),
            },
            { label: 'Renomear quadro', icon: 'pencil', onSelect: () => onRenameBoard(board) },
            { label: 'Duplicar quadro', icon: 'copy', onSelect: () => onDuplicateBoard(board) },
            { label: 'Exportar JSON', icon: 'download', onSelect: () => onExportBoard(board) },
            {
              label: 'Excluir quadro',
              icon: 'trash',
              danger: true,
              onSelect: () => onDeleteBoard(board),
            },
          ]}
        />
      </div>
    );
  };

  const renderFolder = (folder: Folder) => {
    const collapsed = collapsedFolders.includes(folder.id);
    const children = boardsInFolder(workspaceBoards, folder.id);
    const isDragging = dragItem?.kind === 'folder' && dragItem.id === folder.id;
    return (
      <div key={folder.id} className="sidebar__folder">
        <div
          className={`sidebar__folder-row ${isDragging ? 'is-dragging' : ''} ${dropClass(
            'folder',
            folder.id,
          )}`.trim()}
          {...dropHandlers({ kind: 'folder', id: folder.id }, folderPosition)}
        >
          <button
            type="button"
            className="sidebar__folder-toggle"
            draggable
            onClick={() => toggleFolder(folder.id)}
            onDragStart={startDrag({ kind: 'folder', id: folder.id })}
            onDragEnd={finishDrag}
            aria-expanded={!collapsed}
            aria-controls={`folder-${folder.id}`}
            title={`${folder.name} — arraste para reorganizar`}
          >
            <Icon name={collapsed ? 'chevron-right' : 'chevron-down'} size={13} />
            <Icon name={collapsed ? 'folder' : 'folder-open'} size={15} />
            <span className="sidebar__folder-name">{folder.name}</span>
            <span className="sidebar__count">{children.length}</span>
          </button>
          <button
            type="button"
            className="sidebar__folder-add"
            aria-label={`Novo quadro em ${folder.name}`}
            title={`Novo quadro em ${folder.name}`}
            onClick={() => {
              onNewBoard({ workspaceId, folderId: folder.id });
              onClose();
            }}
          >
            <Icon name="plus" size={13} />
          </button>
          <Menu
            triggerLabel={`Ações da pasta ${folder.name}`}
            className="sidebar__folder-menu"
            panelClassName="sidebar__folder-menu-panel"
            portal
            items={[
              { label: 'Renomear pasta', icon: 'pencil', onSelect: () => setRenamingFolder(folder) },
              {
                label: 'Excluir pasta',
                icon: 'trash',
                danger: true,
                onSelect: () => setDeletingFolder(folder),
              },
            ]}
          />
        </div>
        {!collapsed && (
          <div
            className="sidebar__folder-boards"
            id={`folder-${folder.id}`}
            {...dropHandlers({ kind: 'folder', id: folder.id }, folderInsidePosition)}
          >
            {children.length === 0 ? (
              <p className="sidebar__hint sidebar__hint--nested">Pasta vazia — arraste um quadro para cá</p>
            ) : (
              children.map(renderBoardLink)
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside className={`sidebar ${open ? 'is-open' : ''}`.trim()} aria-label="Navegação principal">
      <div className="sidebar__head">
        <button
          type="button"
          className="brand"
          onClick={() => {
            onShowAll();
            onClose();
          }}
          aria-label="Mural — ir para o início"
        >
          <span className="brand__mark" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="brand__name">Mural</span>
        </button>
        <IconButton label="Fechar menu" icon="x" className="sidebar__close" onClick={onClose} />
      </div>

      <div className="workspace-switcher" ref={workspaceMenuRef}>
        <button
          type="button"
          className="workspace-switcher__trigger"
          aria-haspopup="menu"
          aria-expanded={workspaceMenuOpen}
          onClick={() => setWorkspaceMenuOpen((value) => !value)}
        >
          <span className="workspace-avatar" style={{ background: workspace?.color ?? '#6f9bf5' }}>
            {initials(workspace?.name ?? 'M')}
          </span>
          <span className="workspace-switcher__text">
            <span className="workspace-switcher__label">Espaço de trabalho</span>
            <span className="workspace-switcher__name">{workspace?.name ?? 'Meu espaço'}</span>
          </span>
          <Icon name="chevron-down" size={15} />
        </button>

        {workspaceMenuOpen && (
          <div className="workspace-menu" role="menu">
            <p className="workspace-menu__caption">Seus espaços</p>
            {data.workspaces.map((item) => {
              const count = data.boards.filter((board) => board.workspaceId === item.id).length;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  className={`workspace-menu__item ${item.id === workspaceId ? 'is-active' : ''}`.trim()}
                  onClick={() => {
                    dispatch({ type: 'settings/update', patch: { lastWorkspaceId: item.id } });
                    onShowAll();
                    setWorkspaceMenuOpen(false);
                    onClose();
                  }}
                >
                  <span className="workspace-avatar workspace-avatar--sm" style={{ background: item.color }}>
                    {initials(item.name)}
                  </span>
                  <span className="workspace-menu__name">{item.name}</span>
                  <span className="workspace-menu__count">{count}</span>
                  {item.id === workspaceId && <Icon name="check" size={14} />}
                </button>
              );
            })}
            <div className="workspace-menu__separator" />
            <button
              type="button"
              role="menuitem"
              className="workspace-menu__item"
              onClick={() => {
                setWorkspaceMenuOpen(false);
                onNewWorkspace();
                onClose();
              }}
            >
              <span className="workspace-menu__icon">
                <Icon name="plus" size={15} />
              </span>
              <span className="workspace-menu__name">Novo espaço de trabalho</span>
            </button>
          </div>
        )}
      </div>

      <nav className="sidebar__section sidebar__section--nav" aria-label="Atalhos">
        <button
          type="button"
          className={`sidebar__link ${!activeBoardId && !favoriteOnly ? 'is-active' : ''}`.trim()}
          onClick={() => {
            onShowAll();
            onClose();
          }}
        >
          <Icon name="home" size={17} />
          <span>Início</span>
        </button>
        <button
          type="button"
          className="sidebar__link"
          onClick={() => {
            onSearch();
            onClose();
          }}
        >
          <Icon name="search" size={17} />
          <span>Buscar</span>
          <kbd className="sidebar__kbd">⌘K</kbd>
        </button>
        <button
          type="button"
          className={`sidebar__link ${favoriteOnly ? 'is-active' : ''}`.trim()}
          onClick={() => {
            onOpenFavorites();
            onClose();
          }}
        >
          <Icon name="star" size={17} />
          <span>Favoritos</span>
          {favoriteCount > 0 && <span className="sidebar__count">{favoriteCount}</span>}
        </button>
      </nav>

      <div className="sidebar__scroll">
        <section className="sidebar__section" aria-labelledby="sidebar-boards-title">
          <div className="sidebar__section-head">
            <h2 id="sidebar-boards-title">Quadros</h2>
            <IconButton
              label="Novo quadro neste espaço"
              icon="plus"
              iconSize={15}
              onClick={() => {
                onNewBoard({ workspaceId, folderId: null });
                onClose();
              }}
            />
          </div>

          {workspaceBoards.length > 1 && (
            <p className="sidebar__drag-tip">Arraste quadros e pastas para reorganizar</p>
          )}

          <div className="sidebar__tree">
            {rootItems.map((entry) =>
              entry.kind === 'board'
                ? renderBoardLink(workspaceBoards.find((board) => board.id === entry.id) as Board)
                : renderFolder(folders.find((folder) => folder.id === entry.id) as Folder),
            )}

            {rootItems.length === 0 && (
              <p className="sidebar__hint">Nenhum quadro ainda. Crie o primeiro para começar.</p>
            )}

            {dragItem && (
              <div
                className={`sidebar__drop-root ${
                  dropTarget?.target.kind === 'root' ? 'is-active' : ''
                }`.trim()}
                {...dropHandlers({ kind: 'root' }, () => 'inside')}
              >
                <Icon name="arrow-down" size={14} />
                <span>Mover para a raiz</span>
              </div>
            )}

            {creatingFolder ? (
              <form
                className="sidebar__folder-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  submitFolder();
                }}
              >
                <Icon name="folder" size={14} />
                <input
                  autoFocus
                  value={folderName}
                  onChange={(event) => setFolderName(event.target.value)}
                  placeholder="Nome da pasta"
                  aria-label="Nome da nova pasta"
                  maxLength={40}
                  onBlur={submitFolder}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      setCreatingFolder(false);
                      setFolderName('');
                    }
                  }}
                />
              </form>
            ) : (
              <button type="button" className="sidebar__add-folder" onClick={() => setCreatingFolder(true)}>
                <Icon name="plus" size={14} />
                <span>Nova pasta</span>
              </button>
            )}
          </div>
        </section>
      </div>

      <div className="sidebar__foot">
        <button
          type="button"
          className="sidebar__foot-link"
          onClick={() => {
            onShortcuts();
            onClose();
          }}
        >
          <Icon name="keyboard" size={16} />
          <span>Atalhos do teclado</span>
          <kbd className="sidebar__kbd">?</kbd>
        </button>
        <button
          type="button"
          className="sidebar__foot-link"
          onClick={() => {
            onResetData();
            onClose();
          }}
        >
          <Icon name="refresh" size={16} />
          <span>Reiniciar dados locais</span>
        </button>
        <p className="sidebar__storage">
          <Icon name="layers" size={13} />
          Salvo neste navegador
        </p>
      </div>

      <RenameFolderDialog
        open={Boolean(renamingFolder)}
        currentName={renamingFolder?.name ?? ''}
        onClose={() => setRenamingFolder(null)}
        onRename={(name) => {
          if (renamingFolder) renameFolder(renamingFolder, name);
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingFolder)}
        title="Excluir esta pasta?"
        description={
          deletingFolder
            ? (() => {
                const count = boardsInFolder(workspaceBoards, deletingFolder.id).length;
                if (count === 0) return `A pasta “${deletingFolder.name}” será removida.`;
                return `A pasta “${deletingFolder.name}” será removida. ${
                  count === 1
                    ? 'O quadro dentro dela será movido'
                    : `Os ${count} quadros dentro dela serão movidos`
                } para a raiz.`;
              })()
            : ''
        }
        confirmLabel="Excluir pasta"
        onConfirm={() => {
          if (deletingFolder) deleteFolder(deletingFolder);
        }}
        onClose={() => setDeletingFolder(null)}
      />
    </aside>
  );
}
