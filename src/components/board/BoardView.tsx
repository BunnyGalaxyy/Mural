import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import type { Board, Card, CardType, ImageCard as ImageCardType } from '../../types';
import { useApp } from '../../state/store';
import type { AppAction } from '../../state/reducer';
import { useToast } from '../../state/toast';
import { cloneCard, makeCard } from '../../data/cardFactory';
import { createBoardRecord, duplicateBoardRecord } from '../../data/boardFactory';
import { ACCENTS } from '../../data/palette';
import { findOpenPosition } from '../../utils/layout';
import { processImageFile } from '../../utils/image';
import { planNestedBoardRemoval } from '../../utils/boardTree';
import { useBoardCoverUpload } from '../../hooks/useBoardCoverUpload';
import { inlineBoardImages, saveImage } from '../../data/imageStore';
import { nextBoardOrder } from '../../utils/sidebarTree';
import {
  copyText,
  downloadJson,
  imageFilesFromClipboard,
  safeFilename,
} from '../../utils/clipboard';
import { truncate } from '../../utils/text';
import { clampGroupDelta, nextSelection } from '../../utils/selection';
import { TopBar } from '../layout/TopBar';
import { BoardHeader } from './BoardHeader';
import { Canvas, type CanvasHandle } from './Canvas';
import { BoardSettingsDialog, type BoardSettingsPatch } from './BoardSettingsDialog';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Icon, type IconName } from '../icons';

interface BoardViewProps {
  board: Board;
  initialCardId?: string;
  onNavigateHome: () => void;
  onOpenBoard: (boardId: string) => void;
  onToggleSidebar: () => void;
  onSearch: () => void;
  onOpenShortcuts: () => void;
}

interface UploadTarget {
  cardId?: string;
  position?: { x: number; y: number };
}

const TOOLS: Array<{ type: CardType; label: string; icon: IconName; shortcut: string }> = [
  { type: 'note', label: 'Nota', icon: 'note', shortcut: 'N' },
  { type: 'list', label: 'Lista', icon: 'list', shortcut: 'L' },
  { type: 'heading', label: 'Título', icon: 'heading', shortcut: 'T' },
  { type: 'link', label: 'Link', icon: 'link', shortcut: 'K' },
  { type: 'image', label: 'Imagem', icon: 'image', shortcut: 'I' },
  { type: 'board', label: 'Quadro', icon: 'board', shortcut: 'B' },
  { type: 'color', label: 'Cor', icon: 'palette', shortcut: 'C' },
];

export function BoardView({
  board,
  initialCardId,
  onNavigateHome,
  onOpenBoard,
  onToggleSidebar,
  onSearch,
  onOpenShortcuts,
}: BoardViewProps) {
  const { data, dispatch } = useApp();
  const toast = useToast();
  const canvasRef = useRef<CanvasHandle>(null);
  const boardViewRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadTarget = useRef<UploadTarget | null>(null);
  const coverUpload = useBoardCoverUpload();

  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [focusCardId, setFocusCardId] = useState<string | null>(initialCardId ?? null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const workspace = data.workspaces.find((item) => item.id === board.workspaceId);
  const selectedCards = useMemo(
    () => board.cards.filter((card) => selectedCardIds.includes(card.id)),
    [board.cards, selectedCardIds],
  );
  const selectedCard = useMemo(() => {
    const primaryId = selectedCardIds[selectedCardIds.length - 1];
    return primaryId ? board.cards.find((card) => card.id === primaryId) ?? null : null;
  }, [board.cards, selectedCardIds]);

  const selectCard = useCallback((cardId: string | null, additive = false) => {
    setSelectedCardIds((current) => {
      if (cardId === null) return current.length === 0 ? current : [];
      return nextSelection(current, cardId, additive);
    });
  }, []);

  useEffect(() => {
    setSelectedCardIds((current) => {
      const existing = new Set(board.cards.map((card) => card.id));
      const next = current.filter((id) => existing.has(id));
      return next.length === current.length ? current : next;
    });
  }, [board.cards]);

  useEffect(() => {
    if (initialCardId) setFocusCardId(initialCardId);
  }, [initialCardId]);

  useEffect(() => {
    document.title = `${board.title} — Mural`;
  }, [board.title]);

  const openSettings = useCallback(() => setSettingsOpen(true), []);

  const toggleFavorite = () => {
    dispatch({ type: 'board/update', boardId: board.id, patch: { favorite: !board.favorite } });
  };

  const deleteCards = useCallback(
    (cards: Card[]) => {
      if (cards.length === 0) return;
      const removedBoards = Array.from(
        new Map(
          cards
            .flatMap((card) =>
              card.type === 'board'
                ? planNestedBoardRemoval(data, card.boardId, { boardId: board.id, cardId: card.id })
                : [],
            )
            .map((item) => [item.id, item]),
        ).values(),
      );

      const removeActions: AppAction[] = cards.map((card) => ({
        type: 'card/delete',
        boardId: board.id,
        cardId: card.id,
      }));
      removedBoards.forEach((item) =>
        removeActions.push({ type: 'board/delete', boardId: item.id }),
      );
      dispatch({ type: 'batch', actions: removeActions });

      const removedIds = new Set(cards.map((card) => card.id));
      setSelectedCardIds((current) => current.filter((id) => !removedIds.has(id)));

      if (cards.length === 1) {
        const card = cards[0];
        const linkedBoard =
          card.type === 'board' ? data.boards.find((item) => item.id === card.boardId) : undefined;
        const name =
          linkedBoard?.title ??
          ('title' in card && card.title ? card.title : card.type === 'heading' ? card.text : 'Cartão');

        toast.notify(
          removedBoards.length > 0
            ? `Quadro “${truncate(name, 34)}” excluído da barra lateral.`
            : `“${truncate(name, 34)}” excluído.`,
          {
            tone: 'info',
            action: {
              label: 'Desfazer',
              onClick: () => {
                const restoreActions: AppAction[] = removedBoards.map((item) => ({
                  type: 'board/create',
                  board: item,
                }));
                restoreActions.push({ type: 'card/add', boardId: board.id, card });
                dispatch({ type: 'batch', actions: restoreActions });
                setSelectedCardIds([card.id]);
              },
            },
          },
        );
        return;
      }

      toast.notify(`${cards.length} cartões excluídos.`, {
        tone: 'info',
        action: {
          label: 'Desfazer',
          onClick: () => {
            const restoreActions: AppAction[] = removedBoards.map((item) => ({
              type: 'board/create',
              board: item,
            }));
            cards.forEach((card) =>
              restoreActions.push({ type: 'card/add', boardId: board.id, card }),
            );
            dispatch({ type: 'batch', actions: restoreActions });
            setSelectedCardIds(cards.map((card) => card.id));
          },
        },
      });
    },
    [board.id, data, dispatch, toast],
  );

  const deleteCard = useCallback((card: Card) => deleteCards([card]), [deleteCards]);

  const duplicateCard = useCallback(
    (card: Card) => {
      const copy = cloneCard(card, { x: card.x + 28, y: card.y + 28 });
      dispatch({ type: 'card/duplicate', boardId: board.id, card: copy });
      setSelectedCardIds([copy.id]);
      setFocusCardId(copy.id);
    },
    [board.id, dispatch],
  );

  const handleFile = useCallback(
    async (file: File, target: UploadTarget) => {
      setUploading(true);
      try {
        const processed = await processImageFile(file);
        const src = await saveImage(processed);
        if (target.cardId) {
          dispatch({
            type: 'card/update',
            boardId: board.id,
            cardId: target.cardId,
            patch: {
              src,
              alt: processed.alt,
              transparent: processed.transparent,
            },
          });
          toast.notify('Imagem substituída.', { tone: 'success' });
        } else {
          const position = target.position ?? findOpenPosition(board.cards, 'image');
          const base = makeCard('image', { ...position, width: 360, height: 280 }) as ImageCardType;
          const card: ImageCardType = {
            ...base,
            src,
            alt: processed.alt,
            transparent: processed.transparent,
          };
          dispatch({ type: 'card/add', boardId: board.id, card });
          setSelectedCardIds([card.id]);
          setFocusCardId(card.id);
          toast.notify('Imagem adicionada ao quadro.', { tone: 'success' });
        }
      } catch (error) {
        toast.notify(error instanceof Error ? error.message : 'Não foi possível processar a imagem.', {
          tone: 'error',
          duration: 7000,
        });
      } finally {
        setUploading(false);
      }
    },
    [board.cards, board.id, dispatch, toast],
  );

  const requestImageUpload = useCallback(
    (cardId?: string) => {
      uploadTarget.current = cardId
        ? { cardId }
        : { position: findOpenPosition(board.cards, 'image') };
      const input = fileInputRef.current;
      if (!input) return;
      input.value = '';
      input.click();
    },
    [board.cards],
  );

  const onFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    const target = uploadTarget.current;
    uploadTarget.current = null;
    if (file) void handleFile(file, target ?? {});
  };

  const addCard = useCallback(
    (type: CardType) => {
      if (type === 'image') {
        requestImageUpload();
        return;
      }

      const position = findOpenPosition(board.cards, type);

      if (type === 'board') {
        const nested = createBoardRecord({
          workspaceId: board.workspaceId,
          folderId: board.folderId,
          title: 'Novo quadro',
          accent: ACCENTS[(board.cards.length + 1) % ACCENTS.length].value,
        });
        dispatch({ type: 'board/create', board: nested });
        const card = {
          ...makeCard('board', { ...position, width: 260, height: 216 }),
          boardId: nested.id,
        } as Card;
        dispatch({ type: 'card/add', boardId: board.id, card });
        setSelectedCardIds([card.id]);
        setFocusCardId(card.id);
        toast.notify('Quadro aninhado criado.', {
          tone: 'success',
          action: { label: 'Abrir', onClick: () => onOpenBoard(nested.id) },
        });
        return;
      }

      const card = makeCard(type, position);
      dispatch({ type: 'card/add', boardId: board.id, card });
      setSelectedCardIds([card.id]);
      setFocusCardId(card.id);
    },
    [board.cards, board.folderId, board.id, board.workspaceId, dispatch, onOpenBoard, requestImageUpload, toast],
  );

  const handleDropImage = useCallback(
    (file: File, position: { x: number; y: number }) => {
      void handleFile(file, { position });
    },
    [handleFile],
  );

  const handleDropFileOnCard = useCallback(
    (file: File, cardId: string) => {
      void handleFile(file, { cardId });
    },
    [handleFile],
  );

  // Ctrl+V / ⌘+V: pastes an image copied from anywhere (screenshot, browser,
  // file manager) as a new image card, or fills a selected empty image card.
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (document.body.classList.contains('is-modal-open')) return;
      const target = event.target as HTMLElement | null;
      const typing =
        Boolean(target?.isContentEditable) ||
        (target ? ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) : false);
      if (typing) return;

      const images = imageFilesFromClipboard(event.clipboardData);
      const file = images[0];
      if (!file) return;
      event.preventDefault();

      const onlySelected = selectedCards.length === 1 ? selectedCards[0] : null;
      const emptyImage =
        onlySelected?.type === 'image' && !onlySelected.src ? onlySelected : null;
      if (emptyImage) {
        void handleFile(file, { cardId: emptyImage.id });
        return;
      }
      void handleFile(file, { position: findOpenPosition(board.cards, 'image') });
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [board.cards, handleFile, selectedCards]);

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}#/board/${board.id}`;
    const copied = await copyText(url);
    if (copied) {
      toast.notify('Link do quadro copiado para a área de transferência.', { tone: 'success' });
    } else {
      toast.notify(`Não foi possível copiar automaticamente. Link: ${url}`, {
        tone: 'error',
        duration: 12000,
      });
    }
  };

  const exportBoard = async () => {
    const exported = await inlineBoardImages(board);
    downloadJson(safeFilename(board.title), {
      app: 'Mural',
      exportedAt: new Date().toISOString(),
      workspace: workspace?.name ?? null,
      board: exported,
    });
    toast.notify('Quadro exportado em JSON.', { tone: 'success' });
  };

  const duplicateBoard = () => {
    const copy = duplicateBoardRecord(board, nextBoardOrder(data, board.workspaceId, board.folderId));
    dispatch({ type: 'board/duplicate', board: copy });
    toast.notify('Quadro duplicado.', {
      tone: 'success',
      action: { label: 'Abrir cópia', onClick: () => onOpenBoard(copy.id) },
    });
  };

  const deleteBoard = () => {
    dispatch({ type: 'board/delete', boardId: board.id });
    toast.notify(`Quadro “${board.title}” excluído.`, { tone: 'info' });
    onNavigateHome();
  };

  const saveSettings = (patch: BoardSettingsPatch) => {
    dispatch({
      type: 'board/update',
      boardId: board.id,
      patch: {
        title: patch.title,
        description: patch.description,
        workspaceId: patch.workspaceId,
        folderId: patch.folderId,
        accent: patch.accent,
      },
    });
    if (patch.workspaceId !== board.workspaceId) {
      dispatch({ type: 'settings/update', patch: { lastWorkspaceId: patch.workspaceId } });
    }
    toast.notify('Configurações do quadro salvas.', { tone: 'success' });
  };

  const exitPresenting = useCallback(async () => {
    setPresenting(false);
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore: the browser may already have exited fullscreen.
      }
    }
  }, []);

  const togglePresenting = async () => {
    if (presenting) {
      await exitPresenting();
      return;
    }
    setPresenting(true);
    try {
      await boardViewRef.current?.requestFullscreen();
    } catch {
      // Fullscreen can be blocked; keep the focused view as a fallback.
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) setPresenting(false);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (document.body.classList.contains('is-modal-open')) return;

      const target = event.target as HTMLElement | null;
      const typing =
        Boolean(target?.isContentEditable) ||
        (target ? ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) : false);

      if (event.key === 'Escape') {
        if (presenting) {
          void exitPresenting();
          return;
        }
        if (!typing) selectCard(null);
        return;
      }

      if (typing) return;

      const modifier = event.metaKey || event.ctrlKey;

      if (modifier) {
        if (event.key.toLowerCase() === 'd' && selectedCard) {
          event.preventDefault();
          duplicateCard(selectedCard);
        }
        return;
      }

      if (event.altKey && selectedCard && event.key.startsWith('Arrow')) {
        event.preventDefault();
        const step = event.shiftKey ? 32 : 8;
        const patch =
          event.key === 'ArrowLeft'
            ? { width: Math.max(200, selectedCard.width - step) }
            : event.key === 'ArrowRight'
              ? { width: Math.min(900, selectedCard.width + step) }
              : event.key === 'ArrowUp'
                ? { height: Math.max(120, (selectedCard.height ?? 220) - step) }
                : { height: Math.min(900, (selectedCard.height ?? 220) + step) };
        dispatch({ type: 'card/update', boardId: board.id, cardId: selectedCard.id, patch });
        return;
      }

      if (selectedCards.length > 0 && event.key.startsWith('Arrow')) {
        event.preventDefault();
        const step = event.shiftKey ? 32 : 8;
        const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
        const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
        const delta = clampGroupDelta(selectedCards, dx, dy, 1);
        if (delta.dx === 0 && delta.dy === 0) return;
        dispatch({
          type: 'card/move-many',
          boardId: board.id,
          positions: selectedCards.map((card) => ({
            cardId: card.id,
            x: card.x + delta.dx,
            y: card.y + delta.dy,
          })),
        });
        return;
      }

      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedCards.length > 0) {
        event.preventDefault();
        deleteCards(selectedCards);
        return;
      }

      if (event.key === 'Enter' && selectedCard) {
        if (selectedCard.type === 'board' && selectedCard.boardId) {
          event.preventDefault();
          onOpenBoard(selectedCard.boardId);
        } else if (selectedCard.type === 'link' && selectedCard.url) {
          event.preventDefault();
          window.open(selectedCard.url, '_blank', 'noopener,noreferrer');
        }
        return;
      }

      const shortcuts: Record<string, () => void> = {
        n: () => addCard('note'),
        l: () => addCard('list'),
        t: () => addCard('heading'),
        k: () => addCard('link'),
        i: () => addCard('image'),
        b: () => addCard('board'),
        c: () => addCard('color'),
        f: () => void togglePresenting(),
        '?': onOpenShortcuts,
        '+': () => canvasRef.current?.zoomIn(),
        '=': () => canvasRef.current?.zoomIn(),
        '-': () => canvasRef.current?.zoomOut(),
        '0': () => canvasRef.current?.fitToScreen(),
      };

      const action = shortcuts[event.key.toLowerCase()];
      if (action) {
        event.preventDefault();
        action();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    addCard,
    board.id,
    deleteCard,
    deleteCards,
    duplicateCard,
    exitPresenting,
    onOpenBoard,
    onOpenShortcuts,
    presenting,
    selectCard,
    selectedCard,
    selectedCards,
    dispatch,
  ]);

  return (
    <div className={`board-view ${presenting ? 'is-presenting' : ''}`.trim()} ref={boardViewRef}>
      <TopBar
        crumbs={[
          { label: 'Início', onClick: onNavigateHome },
          ...(workspace ? [{ label: workspace.name, onClick: onNavigateHome }] : []),
          { label: board.title },
        ]}
        onToggleSidebar={onToggleSidebar}
        onSearch={onSearch}
        onShortcuts={onOpenShortcuts}
      />

      <BoardHeader
        board={board}
        presenting={presenting}
        onOpenSettings={openSettings}
        onToggleFavorite={toggleFavorite}
        onShare={() => void share()}
        onDuplicate={duplicateBoard}
        onExport={exportBoard}
        onDelete={() => setConfirmDeleteOpen(true)}
        onTogglePresenting={() => void togglePresenting()}
      />

      <div className="board-workspace">
        <aside className="tool-rail" aria-label="Adicionar cartões ao quadro">
          <div className="tool-rail__group">
            {TOOLS.map((tool) => (
              <button
                key={tool.type}
                type="button"
                className="tool-rail__button"
                onClick={() => addCard(tool.type)}
                title={`${tool.label} (${tool.shortcut})`}
                aria-label={`Adicionar ${tool.label.toLowerCase()}`}
                aria-keyshortcuts={tool.shortcut}
                aria-busy={tool.type === 'image' && uploading ? true : undefined}
              >
                <span className={`tool-rail__icon ${tool.type === 'image' && uploading ? 'is-busy' : ''}`.trim()}>
                  <Icon name={tool.icon} size={18} />
                </span>
                <span className="tool-rail__label">{tool.type === 'image' && uploading ? 'Enviando' : tool.label}</span>
              </button>
            ))}
          </div>

          <div className="tool-rail__foot">
            <button
              type="button"
              className="tool-rail__button tool-rail__button--subtle"
              onClick={onOpenShortcuts}
              title="Atalhos do teclado (?)"
              aria-label="Ver atalhos do teclado"
            >
              <span className="tool-rail__icon">
                <Icon name="keyboard" size={17} />
              </span>
              <span className="tool-rail__label">Atalhos</span>
            </button>
            <p className="tool-rail__count">
              {board.cards.length} {board.cards.length === 1 ? 'cartão' : 'cartões'}
            </p>
          </div>
        </aside>

        <Canvas
          ref={canvasRef}
          board={board}
          selectedCardIds={selectedCardIds}
          onSelectCard={selectCard}
          onDuplicateCard={duplicateCard}
          onDeleteCard={deleteCard}
          onOpenBoard={onOpenBoard}
          onUploadImage={requestImageUpload}
          onUploadBoardCover={coverUpload.requestUpload}
          onDropImage={handleDropImage}
          onDropFileOnCard={handleDropFileOnCard}
          onAddCard={addCard}
          focusCardId={focusCardId}
          onFocusHandled={() => setFocusCardId(null)}
        />
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={onFileInputChange}
      />

      <input
        ref={coverUpload.inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={coverUpload.onChange}
      />

      <BoardSettingsDialog
        open={settingsOpen}
        board={board}
        workspaces={data.workspaces}
        folders={data.folders}
        onClose={() => setSettingsOpen(false)}
        onSave={saveSettings}
        onUploadCover={() => coverUpload.requestUpload(board.id)}
        onRemoveCover={() => coverUpload.removeCover(board.id)}
        onRequestDelete={() => {
          setSettingsOpen(false);
          setConfirmDeleteOpen(true);
        }}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Excluir este quadro?"
        description={`“${board.title}” e todos os seus cartões serão removidos permanentemente. Quadros aninhados que apontam para ele também serão afetados.`}
        confirmLabel="Excluir quadro"
        onConfirm={deleteBoard}
        onClose={() => setConfirmDeleteOpen(false)}
      />

      {presenting && (
        <button type="button" className="presentation-exit" onClick={() => void exitPresenting()}>
          <Icon name="x" size={16} />
          Sair da visualização
        </button>
      )}
    </div>
  );
}
