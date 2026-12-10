import type { Board } from '../../types';
import { formatRelativeTime } from '../../utils/date';
import { Icon } from '../icons';
import { Button } from '../ui/Button';
import { IconButton } from '../ui/IconButton';
import { Menu } from '../ui/Menu';
import { SaveIndicator } from '../layout/SaveIndicator';

interface BoardHeaderProps {
  board: Board;
  presenting: boolean;
  onOpenSettings: () => void;
  onToggleFavorite: () => void;
  onShare: () => void;
  onDuplicate: () => void;
  onExport: () => void;
  onDelete: () => void;
  onTogglePresenting: () => void;
}

export function BoardHeader({
  board,
  presenting,
  onOpenSettings,
  onToggleFavorite,
  onShare,
  onDuplicate,
  onExport,
  onDelete,
  onTogglePresenting,
}: BoardHeaderProps) {
  return (
    <header className="board-header">
      <div className="board-header__side board-header__side--left">
        <SaveIndicator />
        <span className="board-header__updated">Editado {formatRelativeTime(board.updatedAt)}</span>
      </div>

      <div className="board-header__center">
        <button
          type="button"
          className="board-header__title"
          onClick={onOpenSettings}
          title="Renomear ou ajustar o quadro"
        >
          {board.title}
        </button>
        <IconButton
          label={board.favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
          icon={board.favorite ? 'star-filled' : 'star'}
          iconSize={16}
          active={board.favorite}
          className={`board-header__star ${board.favorite ? 'is-favorite' : ''}`.trim()}
          onClick={onToggleFavorite}
        />
      </div>

      <div className="board-header__side board-header__side--right">
        <Button variant="secondary" size="sm" icon="share" onClick={onShare} className="board-header__share">
          Compartilhar
        </Button>
        <Menu
          triggerLabel="Mais ações do quadro"
          items={[
            { label: 'Configurações do quadro', icon: 'settings', onSelect: onOpenSettings },
            { label: 'Duplicar quadro', icon: 'copy', onSelect: onDuplicate },
            { label: 'Exportar quadro (JSON)', icon: 'download', onSelect: onExport },
            { label: 'Excluir quadro', icon: 'trash', danger: true, onSelect: onDelete },
          ]}
        />
        <button
          type="button"
          className={`board-header__view ${presenting ? 'is-active' : ''}`.trim()}
          onClick={onTogglePresenting}
          aria-pressed={presenting}
          title="Modo de visualização (F)"
        >
          <Icon name="eye" size={15} />
          <span>Visualizar</span>
        </button>
      </div>
    </header>
  );
}
