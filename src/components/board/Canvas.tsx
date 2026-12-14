import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { Board, Card, CardFont, CardType } from '../../types';
import { useApp } from '../../state/store';
import { Icon } from '../icons';
import { IconButton } from '../ui/IconButton';
import { Button } from '../ui/Button';
import { CanvasCard } from './CanvasCard';

export interface CanvasHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  fitToScreen: () => void;
  scrollToCard: (cardId: string) => void;
}

interface CanvasProps {
  board: Board;
  selectedCardId: string | null;
  onSelectCard: (cardId: string | null) => void;
  onDuplicateCard: (card: Card) => void;
  onDeleteCard: (card: Card) => void;
  onOpenBoard: (boardId: string) => void;
  onUploadImage: (cardId: string) => void;
  onUploadBoardCover: (boardId: string) => void;
  onDropImage: (file: File, position: { x: number; y: number }) => void;
  onDropFileOnCard: (file: File, cardId: string) => void;
  onAddCard: (type: CardType) => void;
  focusCardId?: string | null;
  onFocusHandled?: () => void;
}

interface Preview {
  cardId: string;
  x: number;
  y: number;
  width: number;
  height: number | null;
}

interface Interaction {
  kind: 'move' | 'resize';
  cardId: string;
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
  originWidth: number;
  originHeight: number;
  lastX: number;
  lastY: number;
  lastWidth: number;
  lastHeight: number;
  zoom: number;
}

const MIN_ZOOM = 0.35;
const MAX_ZOOM = 1.6;
const MIN_WIDTH = 200;
const MAX_WIDTH = 900;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const Canvas = forwardRef<CanvasHandle, CanvasProps>(function Canvas(
  {
    board,
    selectedCardId,
    onSelectCard,
    onDuplicateCard,
    onDeleteCard,
    onOpenBoard,
    onUploadImage,
    onUploadBoardCover,
    onDropImage,
    onDropFileOnCard,
    onAddCard,
    focusCardId,
    onFocusHandled,
  },
  ref,
) {
  const { dispatch } = useApp();
  const viewportRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [preview, setPreview] = useState<Preview | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [resizingId, setResizingId] = useState<string | null>(null);
  const [panning, setPanning] = useState(false);
  const [hoverFile, setHoverFile] = useState(false);
  const interactionRef = useRef<Interaction | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const dragDepth = useRef(0);

  useEffect(() => () => cleanupRef.current?.(), []);

  const onMeasure = useCallback((cardId: string, height: number) => {
    setHeights((current) => {
      if (Math.abs((current[cardId] ?? 0) - height) < 0.5) return current;
      return { ...current, [cardId]: height };
    });
  }, []);

  const toggleRoundedCorners = useCallback(
    (card: Card) => {
      if (card.type !== 'image') return;
      dispatch({
        type: 'card/update',
        boardId: board.id,
        cardId: card.id,
        patch: { rounded: card.rounded === false },
      });
    },
    [board.id, dispatch],
  );

  const setCardFont = useCallback(
    (card: Card, font: CardFont) => {
      if (card.type !== 'note' && card.type !== 'heading') return;
      dispatch({
        type: 'card/update',
        boardId: board.id,
        cardId: card.id,
        patch: { font },
      });
    },
    [board.id, dispatch],
  );

  const cardBottom = useCallback(
    (card: Card) => card.y + (card.height ?? heights[card.id] ?? 240),
    [heights],
  );

  const maxRight = Math.max(1400, ...board.cards.map((card) => card.x + card.width));
  const maxBottom = Math.max(900, ...board.cards.map(cardBottom));
  const surfaceWidth = Math.round(maxRight + 200);
  const surfaceHeight = Math.round(maxBottom + 220);

  const setZoomAnchored = useCallback((next: number) => {
    const viewport = viewportRef.current;
    const previous = zoomRef.current;
    const clamped = clamp(next, MIN_ZOOM, MAX_ZOOM);
    if (Math.abs(clamped - previous) < 0.001) return;

    if (!viewport) {
      zoomRef.current = clamped;
      setZoom(clamped);
      return;
    }

    const centerX = (viewport.scrollLeft + viewport.clientWidth / 2) / previous;
    const centerY = (viewport.scrollTop + viewport.clientHeight / 2) / previous;
    zoomRef.current = clamped;
    setZoom(clamped);

    window.requestAnimationFrame(() => {
      viewport.scrollLeft = centerX * clamped - viewport.clientWidth / 2;
      viewport.scrollTop = centerY * clamped - viewport.clientHeight / 2;
    });
  }, []);

  const fitToScreen = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const next = clamp(
      Math.min((viewport.clientWidth - 72) / surfaceWidth, (viewport.clientHeight - 96) / surfaceHeight, 1),
      MIN_ZOOM,
      MAX_ZOOM,
    );
    zoomRef.current = next;
    setZoom(next);
    window.requestAnimationFrame(() => {
      viewport.scrollLeft = Math.max(0, (surfaceWidth * next - viewport.clientWidth) / 2);
      viewport.scrollTop = Math.max(0, (surfaceHeight * next - viewport.clientHeight) / 2);
    });
  }, [surfaceWidth, surfaceHeight]);

  const scrollToCard = useCallback((cardId: string) => {
    const viewport = viewportRef.current;
    const element = surfaceRef.current?.querySelector<HTMLElement>(`[data-card-id="${cardId}"]`);
    if (!viewport || !element) return;
    const scale = zoomRef.current;
    viewport.scrollTo({
      left: Math.max(0, element.offsetLeft * scale + (element.offsetWidth * scale) / 2 - viewport.clientWidth / 2),
      top: Math.max(0, element.offsetTop * scale + (element.offsetHeight * scale) / 2 - viewport.clientHeight / 2),
      behavior: 'smooth',
    });
  }, []);

  useEffect(() => {
    if (!focusCardId) return;
    const timer = window.setTimeout(() => {
      onSelectCard(focusCardId);
      scrollToCard(focusCardId);
      onFocusHandled?.();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [focusCardId, onSelectCard, scrollToCard, onFocusHandled]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      setZoomAnchored(zoomRef.current + (event.deltaY > 0 ? -0.08 : 0.08));
    };

    viewport.addEventListener('wheel', onWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', onWheel);
  }, [setZoomAnchored]);

  const startInteraction = useCallback(
    (event: ReactPointerEvent<HTMLElement>, card: Card, kind: 'move' | 'resize') => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      cleanupRef.current?.();
      onSelectCard(card.id);

      const originWidth = card.width;
      const originHeight = card.height ?? heights[card.id] ?? 220;
      const interaction: Interaction = {
        kind,
        cardId: card.id,
        startClientX: event.clientX,
        startClientY: event.clientY,
        originX: card.x,
        originY: card.y,
        originWidth,
        originHeight,
        lastX: card.x,
        lastY: card.y,
        lastWidth: originWidth,
        lastHeight: originHeight,
        zoom: zoomRef.current,
      };
      interactionRef.current = interaction;

      if (kind === 'move') setDraggingId(card.id);
      else setResizingId(card.id);

      setPreview({
        cardId: card.id,
        x: card.x,
        y: card.y,
        width: originWidth,
        height: card.height,
      });

      const onPointerMove = (moveEvent: PointerEvent) => {
        const active = interactionRef.current;
        if (!active) return;
        const dx = (moveEvent.clientX - active.startClientX) / active.zoom;
        const dy = (moveEvent.clientY - active.startClientY) / active.zoom;

        if (active.kind === 'move') {
          const nextX = Math.max(0, Math.round((active.originX + dx) / 4) * 4);
          const nextY = Math.max(0, Math.round((active.originY + dy) / 4) * 4);
          active.lastX = nextX;
          active.lastY = nextY;
          setPreview((current) =>
            current ? { ...current, x: nextX, y: nextY } : current,
          );
        } else {
          const nextWidth = clamp(Math.round((active.originWidth + dx) / 4) * 4, MIN_WIDTH, MAX_WIDTH);
          const nextHeight = clamp(Math.round((active.originHeight + dy) / 4) * 4, 120, 900);
          active.lastWidth = nextWidth;
          active.lastHeight = nextHeight;
          setPreview((current) =>
            current ? { ...current, width: nextWidth, height: nextHeight } : current,
          );
        }
      };

      const finish = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
        cleanupRef.current = null;

        const active = interactionRef.current;
        interactionRef.current = null;
        setPreview(null);
        setDraggingId(null);
        setResizingId(null);

        if (!active) return;
        if (active.kind === 'move') {
          dispatch({
            type: 'card/update',
            boardId: board.id,
            cardId: active.cardId,
            patch: { x: active.lastX, y: active.lastY },
          });
        } else {
          dispatch({
            type: 'card/update',
            boardId: board.id,
            cardId: active.cardId,
            patch: { width: active.lastWidth, height: active.lastHeight },
          });
        }
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', finish);
      window.addEventListener('pointercancel', finish);
      cleanupRef.current = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
      };
    },
    [board.id, dispatch, heights, onSelectCard],
  );

  const startPan = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;
      const target = event.target as HTMLElement;
      if (target.closest('.canvas-card, .zoom-controls, .canvas-empty, .canvas-hint')) return;

      const viewport = viewportRef.current;
      if (!viewport) return;

      cleanupRef.current?.();
      const startLeft = viewport.scrollLeft;
      const startTop = viewport.scrollTop;
      const startX = event.clientX;
      const startY = event.clientY;
      let moved = false;

      setPanning(true);

      const onPointerMove = (moveEvent: PointerEvent) => {
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
        viewport.scrollLeft = startLeft - dx;
        viewport.scrollTop = startTop - dy;
      };

      const finish = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
        cleanupRef.current = null;
        setPanning(false);
        if (!moved) onSelectCard(null);
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', finish);
      window.addEventListener('pointercancel', finish);
      cleanupRef.current = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
      };
    },
    [onSelectCard],
  );

  useImperativeHandle(
    ref,
    () => ({
      zoomIn: () => setZoomAnchored(zoomRef.current + 0.1),
      zoomOut: () => setZoomAnchored(zoomRef.current - 0.1),
      resetZoom: () => setZoomAnchored(1),
      fitToScreen,
      scrollToCard,
    }),
    [fitToScreen, scrollToCard, setZoomAnchored],
  );

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    const files = Array.from(event.dataTransfer.files ?? []);
    dragDepth.current = 0;
    setHoverFile(false);
    if (files.length === 0) return;
    event.preventDefault();
    const rect = surfaceRef.current?.getBoundingClientRect();
    const position = rect
      ? {
          x: Math.max(0, Math.round((event.clientX - rect.left) / zoom - 160)),
          y: Math.max(0, Math.round((event.clientY - rect.top) / zoom - 100)),
        }
      : { x: 80, y: 80 };
    for (const file of files.slice(0, 4)) onDropImage(file, position);
  };

  return (
    <div className="canvas-area">
      <div
        ref={viewportRef}
        className={`canvas-viewport ${panning ? 'is-panning' : ''} ${hoverFile ? 'is-dropping' : ''}`.trim()}
        onPointerDown={startPan}
        onDragEnter={(event) => {
          if (!event.dataTransfer.types.includes('Files')) return;
          dragDepth.current += 1;
          setHoverFile(true);
        }}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes('Files')) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = 'copy';
        }}
        onDragLeave={() => {
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setHoverFile(false);
        }}
        onDrop={handleDrop}
      >
        <div
          className="canvas-scroll-space"
          style={{ width: surfaceWidth * zoom, height: surfaceHeight * zoom }}
        >
          <div
            ref={surfaceRef}
            className="canvas-surface"
            style={{
              width: surfaceWidth,
              height: surfaceHeight,
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
            }}
          >
            <div className="canvas-surface__grid" aria-hidden="true" />

            {board.cards.map((card) => {
              const currentPreview = preview?.cardId === card.id ? preview : null;
              const displayCard = currentPreview
                ? ({
                    ...card,
                    x: currentPreview.x,
                    y: currentPreview.y,
                    width: currentPreview.width,
                    height: currentPreview.height,
                  } as Card)
                : card;
              return (
                <CanvasCard
                  key={card.id}
                  card={displayCard}
                  boardId={board.id}
                  selected={selectedCardId === card.id}
                  dragging={draggingId === card.id}
                  resizing={resizingId === card.id}
                  onSelect={() => onSelectCard(card.id)}
                  onStartMove={(event) => startInteraction(event, displayCard, 'move')}
                  onStartResize={(event) => startInteraction(event, displayCard, 'resize')}
                  onDuplicate={() => onDuplicateCard(card)}
                  onDelete={() => onDeleteCard(card)}
                  onUploadImage={onUploadImage}
                  onToggleRounded={() => toggleRoundedCorners(card)}
                  onSetFont={(font) => setCardFont(card, font)}
                  onDropImage={onDropFileOnCard}
                  onOpenBoard={onOpenBoard}
                  onUploadBoardCover={onUploadBoardCover}
                  onMeasure={onMeasure}
                />
              );
            })}
          </div>
        </div>

        {board.cards.length === 0 && (
          <div className="canvas-empty">
            <span className="canvas-empty__icon" aria-hidden="true">
              <Icon name="layers" size={30} />
            </span>
            <h2>Comece por qualquer ideia</h2>
            <p>Este quadro está em branco. Adicione cartões e arraste-os livremente pelo espaço.</p>
            <div className="canvas-empty__actions">
              <Button variant="primary" size="sm" icon="note" onClick={() => onAddCard('note')}>
                Nota
              </Button>
              <Button variant="secondary" size="sm" icon="list" onClick={() => onAddCard('list')}>
                Lista
              </Button>
              <Button variant="secondary" size="sm" icon="image" onClick={() => onAddCard('image')}>
                Imagem
              </Button>
              <Button variant="secondary" size="sm" icon="heading" onClick={() => onAddCard('heading')}>
                Título
              </Button>
              <Button variant="secondary" size="sm" icon="palette" onClick={() => onAddCard('color')}>
                Cor
              </Button>
            </div>
            <p className="canvas-empty__hint">
              <kbd>N</kbd> nota · <kbd>L</kbd> lista · <kbd>I</kbd> imagem · <kbd>C</kbd> cor
            </p>
          </div>
        )}

        {hoverFile && (
          <div className="canvas-drop-overlay" aria-hidden="true">
            <span>
              <Icon name="upload" size={26} />
            </span>
            <p>Solte a imagem para adicionar ao quadro</p>
          </div>
        )}
      </div>

      <div className="canvas-hint">
        <Icon name="move" size={13} />
        Arraste o fundo para navegar · <kbd>Ctrl</kbd> + scroll para zoom
      </div>

      <div className="zoom-controls" role="group" aria-label="Zoom do quadro">
        <IconButton label="Diminuir zoom" icon="minus" iconSize={15} onClick={() => setZoomAnchored(zoom - 0.1)} />
        <button
          type="button"
          className="zoom-controls__value"
          onClick={() => setZoomAnchored(1)}
          title="Restaurar zoom para 100%"
          aria-label={`Zoom em ${Math.round(zoom * 100)} por cento. Clique para restaurar.`}
        >
          {Math.round(zoom * 100)}%
        </button>
        <IconButton label="Aumentar zoom" icon="plus" iconSize={15} onClick={() => setZoomAnchored(zoom + 0.1)} />
        <span className="zoom-controls__divider" aria-hidden="true" />
        <IconButton label="Ajustar quadro à tela" icon="maximize" iconSize={15} onClick={fitToScreen} />
      </div>
    </div>
  );
});
