import { useApp } from '../../../state/store';
import type { BoardCard as BoardCardType } from '../../../types';
import { Icon } from '../../icons';
import { BoardThumbnail } from '../../home/BoardThumbnail';

export function BoardCard({
  card,
  onOpenBoard,
  onUploadCover,
}: {
  card: BoardCardType;
  onOpenBoard: (boardId: string) => void;
  onUploadCover: (boardId: string) => void;
}) {
  const { data } = useApp();
  const board = data.boards.find((item) => item.id === card.boardId);

  if (!board) {
    return (
      <div className="nested-board nested-board--missing">
        <Icon name="alert" size={18} />
        <p>Este quadro foi excluído.</p>
      </div>
    );
  }

  return (
    <div className="nested-board">
      <a
        className="nested-board__open"
        href={`#/board/${board.id}`}
        onClick={(event) => {
          event.preventDefault();
          onOpenBoard(board.id);
        }}
        aria-label={`Abrir quadro ${board.title}`}
      >
        <span className="nested-board__preview">
          <BoardThumbnail board={board} />
        </span>
        <span className="nested-board__body">
          <span className="nested-board__title-row">
            <Icon name="board" size={13} />
            <span className="nested-board__title">{board.title}</span>
            <Icon name="arrow-right" size={13} className="nested-board__arrow" />
          </span>
          <span className="nested-board__meta">
            {board.cards.length === 0
              ? 'Quadro vazio'
              : `${board.cards.length} ${board.cards.length === 1 ? 'cartão' : 'cartões'}`}
          </span>
        </span>
      </a>

      <button
        type="button"
        className={`nested-board__cover ${board.cover ? 'has-cover' : ''}`.trim()}
        onClick={() => onUploadCover(board.id)}
        title={board.cover ? 'Trocar a capa deste quadro' : 'Adicionar uma foto ou GIF como capa'}
        aria-label={board.cover ? `Trocar a capa do quadro ${board.title}` : `Adicionar capa ao quadro ${board.title}`}
      >
        <Icon name="image" size={13} />
        <span>{board.cover ? 'Trocar capa' : 'Adicionar capa'}</span>
      </button>
    </div>
  );
}
