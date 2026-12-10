import type { Board } from '../../types';
import { formatRelativeTime } from '../../utils/date';
import { CARD_ICON, Icon } from '../icons';
import { Menu } from '../ui/Menu';
import { BoardThumbnail } from './BoardThumbnail';

interface BoardTileProps {
  board: Board;
  folderName?: string;
  view: 'grid' | 'list';
  onOpen: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onExport: () => void;
  onToggleFavorite: () => void;
  onChangeCover: () => void;
  onRemoveCover: () => void;
}

export function BoardTile({
  board,
  folderName,
  view,
  onOpen,
  onRename,
  onDuplicate,
  onDelete,
  onExport,
  onToggleFavorite,
  onChangeCover,
  onRemoveCover,
}: BoardTileProps) {
  const cardCount = board.cards.length;

  return (
    <article className={`board-tile board-tile--${view}`} style={{ ['--board-accent' as string]: board.accent }}>
      <a
        href={`#/board/${board.id}`}
        className="board-tile__link"
        aria-label={`Abrir quadro ${board.title}`}
        onClick={(event) => {
          event.preventDefault();
          onOpen();
        }}
      >
        <BoardThumbnail board={board} />
        <div className="board-tile__body">
          <div className="board-tile__title-row">
            <h3 className="board-tile__title">{board.title}</h3>
            {board.favorite && <Icon name="star-filled" size={12} className="board-tile__fav" />}
          </div>
          {board.description && <p className="board-tile__description">{board.description}</p>}
          <p className="board-tile__meta">
            <span className="board-tile__meta-item">
              <Icon name={CARD_ICON.note} size={12} />
              {cardCount === 0 ? 'Vazio' : `${cardCount} ${cardCount === 1 ? 'cartão' : 'cartões'}`}
            </span>
            {folderName && (
              <span className="board-tile__meta-item">
                <Icon name="folder" size={12} />
                {folderName}
              </span>
            )}
            <span className="board-tile__meta-item">
              <Icon name="clock" size={12} />
              {formatRelativeTime(board.updatedAt)}
            </span>
          </p>
        </div>
      </a>

      <div className="board-tile__actions">
        <button
          type="button"
          className={`icon-btn icon-btn--ghost board-tile__star ${board.favorite ? 'is-active' : ''}`.trim()}
          aria-label={board.favorite ? `Remover ${board.title} dos favoritos` : `Adicionar ${board.title} aos favoritos`}
          aria-pressed={board.favorite}
          title={board.favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
          onClick={(event) => {
            event.stopPropagation();
            onToggleFavorite();
          }}
        >
          <Icon name={board.favorite ? 'star-filled' : 'star'} size={15} />
        </button>
        <Menu
          triggerLabel={`Ações do quadro ${board.title}`}
          items={[
            { label: 'Abrir quadro', icon: 'board', onSelect: onOpen },
            { label: board.cover ? 'Trocar capa' : 'Adicionar capa', icon: 'image', onSelect: onChangeCover },
            ...(board.cover
              ? [{ label: 'Remover capa', icon: 'trash' as const, onSelect: onRemoveCover }]
              : []),
            { label: 'Renomear', icon: 'pencil', onSelect: onRename },
            { label: 'Duplicar', icon: 'copy', onSelect: onDuplicate },
            { label: 'Exportar JSON', icon: 'download', onSelect: onExport },
            { label: 'Excluir', icon: 'trash', danger: true, onSelect: onDelete },
          ]}
        />
      </div>
    </article>
  );
}
