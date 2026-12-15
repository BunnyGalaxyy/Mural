import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { Card } from '../../types';
import { cardLabel } from '../../data/cardFactory';
import { CARD_FONTS } from '../../data/cardFonts';
import { normalizeRotation } from '../../utils/rotation';
import { Icon } from '../icons';
import { Menu } from '../ui/Menu';
import type { RichTextFormatState, RichTextHandle } from './RichText';
import { NoteCard } from './cards/NoteCard';
import { ListCard } from './cards/ListCard';
import { HeadingCard } from './cards/HeadingCard';
import { LinkCard } from './cards/LinkCard';
import { ImageCard } from './cards/ImageCard';
import { BoardCard } from './cards/BoardCard';
import { ColorCard } from './cards/ColorCard';

interface CanvasCardProps {
  card: Card;
  boardId: string;
  selected: boolean;
  dragging: boolean;
  resizing: boolean;
  rotating: boolean;
  onSelect: (additive?: boolean) => void;
  onFocusSelect: () => void;
  onStartMove: (event: ReactPointerEvent<HTMLElement>) => void;
  onStartResize: (event: ReactPointerEvent<HTMLElement>) => void;
  onStartRotate: (event: ReactPointerEvent<HTMLElement>) => void;
  onSetRotation: (rotation: number) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onUploadImage: (cardId: string) => void;
  onToggleRounded: () => void;
  onDropImage: (file: File, cardId: string) => void;
  onOpenBoard: (boardId: string) => void;
  onUploadBoardCover: (boardId: string) => void;
  onMeasure: (cardId: string, height: number) => void;
}

const INTERACTIVE_SELECTOR = 'input, textarea, button, a, select, [contenteditable="true"], .card-resize';

export function CanvasCard({
  card,
  boardId,
  selected,
  dragging,
  resizing,
  rotating,
  onSelect,
  onFocusSelect,
  onStartMove,
  onStartResize,
  onStartRotate,
  onSetRotation,
  onDuplicate,
  onDelete,
  onUploadImage,
  onToggleRounded,
  onDropImage,
  onOpenBoard,
  onUploadBoardCover,
  onMeasure,
}: CanvasCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const formatRef = useRef<RichTextHandle>(null);
  const [format, setFormat] = useState<RichTextFormatState>({
    bold: false,
    italic: false,
    font: 'default',
  });
  const canFormat = card.type === 'note' || card.type === 'heading';
  const rounded = card.type === 'image' ? card.rounded !== false : true;
  const rotation = card.type === 'image' ? normalizeRotation(card.rotation ?? 0) : 0;
  // Legacy per-card font, kept as the base for data created by the previous build.
  const legacyFont =
    card.type === 'note' || card.type === 'heading' ? card.font : undefined;
  const fontLabel = CARD_FONTS.find((option) => option.id === format.font)?.label ?? 'Padrão';

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    let frame = 0;
    const report = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => onMeasure(card.id, element.offsetHeight));
    };

    const observer = new ResizeObserver(report);
    observer.observe(element);
    report();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [card.id, onMeasure]);

  // Keeps the toolbar anchored to the card's unrotated top-left corner: the
  // counter-rotation pivots around the card center, so it cancels the card's
  // own rotation and the toolbar never orbits off screen.
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const update = () => {
      element.style.setProperty(
        '--card-rotation-origin',
        `${element.offsetWidth / 2}px ${element.offsetHeight / 2 + 33}px`,
      );
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const style: CSSProperties = {
    left: card.x,
    top: card.y,
    width: card.width,
    ...(card.height ? { height: card.height } : {}),
    ...(rotation
      ? {
          transform: `rotate(${rotation}deg)`,
          ['--card-counter-rotation' as string]: `${-rotation}deg`,
        }
      : {}),
  };

  const label = `${cardLabel(card.type)}${
    'title' in card && card.title
      ? `: ${card.title}`
      : card.type === 'color' && card.label
        ? `: ${card.label}`
        : ''
  }`;

  return (
    <div
      ref={ref}
      className={`canvas-card canvas-card--${card.type} ${selected ? 'is-selected' : ''} ${
        dragging ? 'is-dragging' : ''
      } ${resizing ? 'is-resizing' : ''} ${rotating ? 'is-rotating' : ''} ${
        card.height ? 'has-fixed-height' : 'has-auto-height'
      } ${
        card.type === 'image' && card.transparent ? 'is-transparent-image' : ''
      } ${card.type === 'image' && card.rounded === false ? 'has-square-corners' : ''}`.trim()}
      style={style}
      role="group"
      aria-label={label}
      tabIndex={0}
      data-card-id={card.id}
      data-card-font={legacyFont}
      onFocus={onFocusSelect}
      onPointerDown={(event) => {
        const target = event.target as HTMLElement;
        const actionControl = target.closest('button, a, select, .card-resize');
        if (event.shiftKey && !actionControl) {
          event.preventDefault();
          onSelect(true);
          return;
        }
        if (target.closest(INTERACTIVE_SELECTOR)) {
          onSelect(false);
          return;
        }
        if (event.button !== 0) {
          onSelect(false);
          return;
        }
        onStartMove(event);
      }}
    >
      <div className="card-toolbar" role="toolbar" aria-label={`Ações do cartão ${label}`}>
        <span className="card-toolbar__type">{cardLabel(card.type)}</span>
        <button
          type="button"
          className="card-toolbar__btn"
          aria-label="Mover cartão"
          title="Arraste para mover"
          onPointerDown={onStartMove}
        >
          <Icon name="grip" size={14} />
        </button>
        {canFormat && (
          <>
            <button
              type="button"
              className={`card-toolbar__btn card-toolbar__btn--format ${
                format.bold ? 'is-active' : ''
              }`.trim()}
              aria-label="Negrito"
              aria-pressed={format.bold}
              title="Negrito (Ctrl+B)"
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => formatRef.current?.toggleBold()}
            >
              <span className="card-toolbar__glyph card-toolbar__glyph--bold" aria-hidden="true">
                B
              </span>
            </button>
            <button
              type="button"
              className={`card-toolbar__btn card-toolbar__btn--format ${
                format.italic ? 'is-active' : ''
              }`.trim()}
              aria-label="Itálico"
              aria-pressed={format.italic}
              title="Itálico (Ctrl+I)"
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => formatRef.current?.toggleItalic()}
            >
              <span className="card-toolbar__glyph card-toolbar__glyph--italic" aria-hidden="true">
                I
              </span>
            </button>
            <Menu
              items={CARD_FONTS.map((option) => ({
                label: option.label,
                previewFont: option.previewFamily,
                checked: option.id === format.font,
                onSelect: () => formatRef.current?.setFont(option.id),
              }))}
              triggerLabel={`Fonte do texto: ${fontLabel}`}
              icon="font"
              align="start"
              className="card-toolbar__menu"
              panelClassName="card-font-menu"
              portal
            />
          </>
        )}
        {card.type === 'image' && (
          <>
            <button
              type="button"
              className={`card-toolbar__btn ${rounded ? 'is-active' : ''}`.trim()}
              aria-label="Bordas arredondadas"
              aria-pressed={rounded}
              title={rounded ? 'Bordas arredondadas ligadas' : 'Bordas arredondadas desligadas'}
              onClick={onToggleRounded}
            >
              <Icon name={rounded ? 'corners-rounded' : 'corners-square'} size={14} />
            </button>
            <Menu
              items={[0, 90, 180, 270].map((angle) => ({
                label: `${angle}°`,
                checked: rotation === angle,
                onSelect: () => onSetRotation(angle),
              }))}
              triggerLabel={`Rotação: ${Math.round(rotation)}°`}
              icon="rotate"
              align="start"
              className="card-toolbar__menu"
              panelClassName="card-rotation-menu"
              portal
            />
            <button
              type="button"
              className="card-toolbar__btn"
              aria-label="Substituir imagem"
              title="Substituir imagem"
              onClick={() => onUploadImage(card.id)}
            >
              <Icon name="upload" size={14} />
            </button>
          </>
        )}
        <button
          type="button"
          className="card-toolbar__btn"
          aria-label="Duplicar cartão"
          title="Duplicar cartão"
          onClick={onDuplicate}
        >
          <Icon name="copy" size={14} />
        </button>
        <button
          type="button"
          className="card-toolbar__btn card-toolbar__btn--danger"
          aria-label="Excluir cartão"
          title="Excluir cartão"
          onClick={onDelete}
        >
          <Icon name="trash" size={14} />
        </button>
      </div>

      <div className="canvas-card__content">
        {card.type === 'note' && (
          <NoteCard
            card={card}
            boardId={boardId}
            formatRef={formatRef}
            onFormatChange={setFormat}
          />
        )}
        {card.type === 'list' && <ListCard card={card} boardId={boardId} />}
        {card.type === 'heading' && (
          <HeadingCard
            card={card}
            boardId={boardId}
            formatRef={formatRef}
            onFormatChange={setFormat}
          />
        )}
        {card.type === 'link' && <LinkCard card={card} boardId={boardId} />}
        {card.type === 'image' && (
          <ImageCard card={card} onUpload={onUploadImage} onDropFile={onDropImage} />
        )}
        {card.type === 'board' && (
          <BoardCard
            card={card}
            onOpenBoard={onOpenBoard}
            onUploadCover={onUploadBoardCover}
          />
        )}
        {card.type === 'color' && <ColorCard card={card} boardId={boardId} />}
      </div>

      {card.type === 'image' && (
        <button
          type="button"
          className="card-rotate"
          aria-label={`Girar imagem (${Math.round(rotation)}°)`}
          title={`Arraste para girar · ${Math.round(rotation)}° · Shift trava em 15°`}
          onPointerDown={onStartRotate}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            event.stopPropagation();
            const step = event.shiftKey ? 15 : 1;
            onSetRotation(normalizeRotation(rotation + (event.key === 'ArrowRight' ? step : -step)));
          }}
        >
          <Icon name="rotate" size={12} />
        </button>
      )}

      <button
        type="button"
        className="card-resize"
        aria-label="Redimensionar cartão"
        title="Arraste para redimensionar"
        onPointerDown={onStartResize}
      >
        <span aria-hidden="true" />
      </button>
    </div>
  );
}
