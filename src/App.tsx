import { useCallback, useEffect, useMemo, useState } from 'react';
import { ToastProvider, useToast } from './state/toast';
import { AppProvider, useApp } from './state/store';
import { useHashRoute } from './hooks/useHashRoute';
import { useMediaQuery } from './hooks/useMediaQuery';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { SearchPalette } from './components/layout/SearchPalette';
import { ShortcutsDialog } from './components/layout/ShortcutsDialog';
import { HomeView } from './components/home/HomeView';
import { WelcomeDialog } from './components/home/WelcomeDialog';
import { NewBoardDialog, type NewBoardInput } from './components/home/NewBoardDialog';
import { NewWorkspaceDialog } from './components/home/NewWorkspaceDialog';
import { RenameBoardDialog } from './components/home/RenameBoardDialog';
import { ResetDataDialog } from './components/home/ResetDataDialog';
import { BoardView } from './components/board/BoardView';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { EmptyState } from './components/ui/EmptyState';
import { Button } from './components/ui/Button';
import { createBoardRecord, duplicateBoardRecord } from './data/boardFactory';
import { inlineBoardImages } from './data/imageStore';
import { downloadJson, safeFilename } from './utils/clipboard';
import { makeId } from './utils/id';
import { nextBoardOrder } from './utils/sidebarTree';
import type { Board } from './types';

function AppContent() {
  const { data, dispatch, undo, redo, resetData, needsOnboarding, startWith } = useApp();
  const toast = useToast();
  const { route, navigate } = useHashRoute();
  const isMobile = useMediaQuery('(max-width: 900px)');

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [favoriteOnly, setFavoriteOnly] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [newWorkspaceOpen, setNewWorkspaceOpen] = useState(false);
  const [newBoardRequest, setNewBoardRequest] = useState<{ workspaceId: string; folderId: string | null } | null>(
    null,
  );
  const [renameTarget, setRenameTarget] = useState<Board | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Board | null>(null);

  const currentWorkspaceId =
    data.settings.lastWorkspaceId && data.workspaces.some((workspace) => workspace.id === data.settings.lastWorkspaceId)
      ? data.settings.lastWorkspaceId
      : data.workspaces[0]?.id ?? '';

  const activeBoard = useMemo(
    () => (route.name === 'board' ? data.boards.find((board) => board.id === route.boardId) : undefined),
    [route, data.boards],
  );

  const goHome = useCallback(() => {
    navigate({ name: 'home' });
    setMobileSidebarOpen(false);
  }, [navigate]);

  const showAll = useCallback(() => {
    setFavoriteOnly(false);
    goHome();
  }, [goHome]);

  const showFavorites = useCallback(() => {
    setFavoriteOnly(true);
    goHome();
  }, [goHome]);

  const openBoard = useCallback(
    (boardId: string, cardId?: string) => {
      navigate({ name: 'board', boardId, cardId });
      setMobileSidebarOpen(false);
    },
    [navigate],
  );

  const toggleSidebar = useCallback(() => {
    if (isMobile) setMobileSidebarOpen((value) => !value);
    else setSidebarCollapsed((value) => !value);
  }, [isMobile]);

  const sidebarOpen = isMobile ? mobileSidebarOpen : !sidebarCollapsed;

  useEffect(() => {
    if (route.name === 'home') {
      document.title = 'Mural — espaço visual de ideias';
    }
  }, [route.name]);

  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [route.name === 'board' ? route.boardId : 'home']);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        Boolean(target?.isContentEditable) ||
        (target ? ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) : false);
      const modifier = event.metaKey || event.ctrlKey;
      const modalOpen = document.body.classList.contains('is-modal-open');

      if (modifier && !event.altKey && !typing && !modalOpen) {
        const key = event.key.toLowerCase();
        if (key === 'z') {
          event.preventDefault();
          if (event.shiftKey) redo();
          else undo();
          return;
        }
        if (key === 'y' && !event.shiftKey) {
          event.preventDefault();
          redo();
          return;
        }
      }

      if (modifier && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (searchOpen) setSearchOpen(false);
        else if (!modalOpen) setSearchOpen(true);
        return;
      }

      if (modifier && event.key.toLowerCase() === 'b' && !typing && !modalOpen) {
        event.preventDefault();
        toggleSidebar();
        return;
      }

      if (event.key === '?' && !typing && !modalOpen) {
        event.preventDefault();
        setShortcutsOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, toggleSidebar, undo, redo]);

  const createBoard = (input: NewBoardInput) => {
    const board = createBoardRecord({
      workspaceId: input.workspaceId,
      folderId: input.folderId,
      title: input.title,
      description: input.description,
      accent: input.accent,
      order: nextBoardOrder(data, input.workspaceId, input.folderId),
    });
    dispatch({ type: 'board/create', board });
    toast.notify(`Quadro “${board.title}” criado.`, { tone: 'success' });
    openBoard(board.id);
  };

  const createWorkspace = (input: { name: string; color: string }) => {
    dispatch({
      type: 'workspace/create',
      workspace: { id: makeId('ws'), name: input.name, color: input.color, createdAt: new Date().toISOString() },
    });
    toast.notify(`Espaço “${input.name}” criado.`, { tone: 'success' });
    showAll();
  };

  const duplicateBoard = (board: Board) => {
    const copy = duplicateBoardRecord(board, nextBoardOrder(data, board.workspaceId, board.folderId));
    dispatch({ type: 'board/duplicate', board: copy });
    toast.notify('Quadro duplicado.', {
      tone: 'success',
      action: { label: 'Abrir cópia', onClick: () => openBoard(copy.id) },
    });
  };

  const exportBoard = async (board: Board) => {
    const workspace = data.workspaces.find((item) => item.id === board.workspaceId);
    const exported = await inlineBoardImages(board);
    downloadJson(safeFilename(board.title), {
      app: 'Mural',
      exportedAt: new Date().toISOString(),
      workspace: workspace?.name ?? null,
      board: exported,
    });
    toast.notify('Quadro exportado em JSON.', { tone: 'success' });
  };

  const confirmDeleteBoard = () => {
    if (!deleteTarget) return;
    dispatch({ type: 'board/delete', boardId: deleteTarget.id });
    toast.notify(`Quadro “${deleteTarget.title}” excluído.`, { tone: 'info' });
    if (route.name === 'board' && route.boardId === deleteTarget.id) goHome();
  };

  const boardToRename = renameTarget ? data.boards.find((board) => board.id === renameTarget.id) ?? renameTarget : null;

  return (
    <div className={`app-shell ${sidebarCollapsed && !isMobile ? 'is-sidebar-collapsed' : ''}`.trim()}>
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>

      <Sidebar
        data={data}
        open={sidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
        activeBoardId={route.name === 'board' ? route.boardId : undefined}
        favoriteOnly={favoriteOnly}
        onShowAll={showAll}
        onOpenFavorites={showFavorites}
        onOpenBoard={openBoard}
        onRenameBoard={setRenameTarget}
        onDuplicateBoard={duplicateBoard}
        onDeleteBoard={setDeleteTarget}
        onExportBoard={exportBoard}
        onSearch={() => setSearchOpen(true)}
        onNewBoard={({ workspaceId, folderId }) => setNewBoardRequest({ workspaceId, folderId })}
        onNewWorkspace={() => setNewWorkspaceOpen(true)}
        onResetData={() => setResetOpen(true)}
        onShortcuts={() => setShortcutsOpen(true)}
      />

      {isMobile && mobileSidebarOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Fechar menu de navegação"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      <div className="app-main" id="conteudo" tabIndex={-1}>
        {route.name === 'board' && activeBoard ? (
          <BoardView
            key={activeBoard.id}
            board={activeBoard}
            initialCardId={route.cardId}
            onNavigateHome={showAll}
            onOpenBoard={openBoard}
            onToggleSidebar={toggleSidebar}
            onSearch={() => setSearchOpen(true)}
            onOpenShortcuts={() => setShortcutsOpen(true)}
          />
        ) : route.name === 'board' ? (
          <div className="home-view">
            <TopBar
              crumbs={[{ label: 'Início', onClick: showAll }, { label: 'Quadro não encontrado' }]}
              onToggleSidebar={toggleSidebar}
              onSearch={() => setSearchOpen(true)}
              onShortcuts={() => setShortcutsOpen(true)}
            />
            <div className="page-not-found">
              <EmptyState
                icon="alert"
                title="Quadro não encontrado"
                description="Ele pode ter sido excluído ou o endereço está incorreto. Volte ao início para continuar."
                action={
                  <Button variant="primary" icon="home" onClick={showAll}>
                    Ir para o início
                  </Button>
                }
              />
            </div>
          </div>
        ) : (
          <HomeView
            data={data}
            workspaceId={currentWorkspaceId}
            favoriteOnly={favoriteOnly}
            onShowAll={showAll}
            onShowFavorites={showFavorites}
            onNewBoard={(folderId) => setNewBoardRequest({ workspaceId: currentWorkspaceId, folderId })}
            onOpenBoard={openBoard}
            onRenameBoard={setRenameTarget}
            onDuplicateBoard={duplicateBoard}
            onDeleteBoard={setDeleteTarget}
            onExportBoard={exportBoard}
            onToggleSidebar={toggleSidebar}
            onSearch={() => setSearchOpen(true)}
            onOpenShortcuts={() => setShortcutsOpen(true)}
          />
        )}
      </div>

      <SearchPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        boards={data.boards}
        folders={data.folders}
        onOpenBoard={openBoard}
      />

      <NewBoardDialog
        open={Boolean(newBoardRequest)}
        workspaces={data.workspaces}
        folders={data.folders}
        defaultWorkspaceId={newBoardRequest?.workspaceId ?? currentWorkspaceId}
        defaultFolderId={newBoardRequest?.folderId ?? null}
        onClose={() => setNewBoardRequest(null)}
        onCreate={createBoard}
      />

      <NewWorkspaceDialog
        open={newWorkspaceOpen}
        onClose={() => setNewWorkspaceOpen(false)}
        onCreate={createWorkspace}
      />

      <RenameBoardDialog
        open={Boolean(renameTarget)}
        currentTitle={boardToRename?.title ?? ''}
        onClose={() => setRenameTarget(null)}
        onRename={(title) => {
          if (!renameTarget) return;
          dispatch({ type: 'board/update', boardId: renameTarget.id, patch: { title } });
          toast.notify('Quadro renomeado.', { tone: 'success' });
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir este quadro?"
        description={
          deleteTarget
            ? `“${deleteTarget.title}” e todos os seus cartões serão removidos permanentemente.`
            : ''
        }
        confirmLabel="Excluir quadro"
        onConfirm={confirmDeleteBoard}
        onClose={() => setDeleteTarget(null)}
      />

      <ResetDataDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={(mode) => {
          void resetData(mode).then(() => {
            setFavoriteOnly(false);
            goHome();
          });
        }}
      />

      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      <WelcomeDialog open={needsOnboarding} onChoose={startWith} />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ToastProvider>
  );
}
