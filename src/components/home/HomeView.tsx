import { useMemo } from 'react';
import type { AppData, Board, BoardSort } from '../../types';
import { useApp } from '../../state/store';
import { formatRelativeTime } from '../../utils/date';
import { useBoardCoverUpload } from '../../hooks/useBoardCoverUpload';
import { Icon } from '../icons';
import { Button } from '../ui/Button';
import { IconButton } from '../ui/IconButton';
import { EmptyState } from '../ui/EmptyState';
import { TopBar } from '../layout/TopBar';
import { BoardTile } from './BoardTile';

interface HomeViewProps {
  data: AppData;
  workspaceId: string;
  favoriteOnly: boolean;
  onShowAll: () => void;
  onShowFavorites: () => void;
  onNewBoard: (folderId: string | null) => void;
  onOpenBoard: (boardId: string) => void;
  onRenameBoard: (board: Board) => void;
  onDuplicateBoard: (board: Board) => void;
  onDeleteBoard: (board: Board) => void;
  onExportBoard: (board: Board) => void;
  onToggleSidebar: () => void;
  onSearch: () => void;
  onOpenShortcuts: () => void;
}

const sortLabels: Record<BoardSort, string> = {
  updated: 'Atualizados recentemente',
  name: 'Nome (A–Z)',
  created: 'Criados recentemente',
};

export function HomeView({
  data,
  workspaceId,
  favoriteOnly,
  onShowAll,
  onShowFavorites,
  onNewBoard,
  onOpenBoard,
  onRenameBoard,
  onDuplicateBoard,
  onDeleteBoard,
  onExportBoard,
  onToggleSidebar,
  onSearch,
  onOpenShortcuts,
}: HomeViewProps) {
  const { dispatch } = useApp();
  const coverUpload = useBoardCoverUpload();
  const workspace = data.workspaces.find((item) => item.id === workspaceId) ?? data.workspaces[0];
  const workspaceBoards = data.boards.filter((board) => board.workspaceId === workspace?.id);
  const foldersById = useMemo(() => new Map(data.folders.map((folder) => [folder.id, folder])), [data.folders]);

  const filteredBoards = useMemo(() => {
    let boards = workspaceBoards;
    if (favoriteOnly) boards = boards.filter((board) => board.favorite);

    const sorted = [...boards];
    if (data.settings.boardSort === 'name') {
      sorted.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
    } else if (data.settings.boardSort === 'created') {
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } else {
      sorted.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
    return sorted;
  }, [workspaceBoards, favoriteOnly, data.settings.boardSort]);

  const totalCards = workspaceBoards.reduce((total, board) => total + board.cards.length, 0);
  const lastActivity = workspaceBoards.reduce(
    (latest, board) => (board.updatedAt > latest ? board.updatedAt : latest),
    workspaceBoards[0]?.updatedAt ?? '',
  );
  const filtersActive = favoriteOnly;
  const isEmptyWorkspace = workspaceBoards.length === 0;

  const tileHandlers = (board: Board) => ({
    onOpen: () => onOpenBoard(board.id),
    onRename: () => onRenameBoard(board),
    onDuplicate: () => onDuplicateBoard(board),
    onDelete: () => onDeleteBoard(board),
    onExport: () => onExportBoard(board),
    onToggleFavorite: () => dispatch({ type: 'board/update', boardId: board.id, patch: { favorite: !board.favorite } }),
    onChangeCover: () => coverUpload.requestUpload(board.id),
    onRemoveCover: () => coverUpload.removeCover(board.id),
  });

  return (
    <div className="home-view">
      <TopBar
        crumbs={[{ label: 'Início' }, { label: workspace?.name ?? 'Meu espaço' }]}
        onToggleSidebar={onToggleSidebar}
        onSearch={onSearch}
        onShortcuts={onOpenShortcuts}
      />

      <div className="home">
        <header className="home__hero">
          <div className="home__hero-text">
            <p className="eyebrow">
              <span className="eyebrow__dot" style={{ background: workspace?.color }} aria-hidden="true" />
              Espaço de trabalho
            </p>
            <h1>{workspace?.name ?? 'Meu espaço'}</h1>
            <p className="home__lead">
              Reúna notas, listas, imagens e links em quadros visuais. Tudo fica salvo automaticamente neste
              navegador.
            </p>
            <div className="home__stats" aria-label="Resumo do espaço">
              <span className="home__stat">
                <strong>{workspaceBoards.length}</strong>
                {workspaceBoards.length === 1 ? 'quadro' : 'quadros'}
              </span>
              <span className="home__stat">
                <strong>{totalCards}</strong>
                {totalCards === 1 ? 'cartão' : 'cartões'}
              </span>
              <span className="home__stat">
                <strong>{data.folders.filter((folder) => folder.workspaceId === workspace?.id).length}</strong>
                {data.folders.filter((folder) => folder.workspaceId === workspace?.id).length === 1
                  ? 'pasta'
                  : 'pastas'}
              </span>
              {lastActivity && (
                <span className="home__stat home__stat--muted">
                  <Icon name="clock" size={13} />
                  Atividade {formatRelativeTime(lastActivity)}
                </span>
              )}
            </div>
          </div>
          <div className="home__hero-actions">
            <Button
              variant="primary"
              icon="plus"
              onClick={() => onNewBoard(null)}
              aria-keyshortcuts="n"
            >
              Novo quadro
            </Button>
          </div>
          <div className="home__hero-ornament" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </header>

        <section className="home__content" aria-labelledby="boards-title">
          <div className="home__toolbar">
            <div className="filter-tabs" role="tablist" aria-label="Filtrar quadros">
              <button
                type="button"
                role="tab"
                aria-selected={!favoriteOnly}
                className={`filter-tab ${!favoriteOnly ? 'is-active' : ''}`.trim()}
                onClick={onShowAll}
              >
                Todos
                <span className="filter-tab__count">{workspaceBoards.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={favoriteOnly}
                className={`filter-tab ${favoriteOnly ? 'is-active' : ''}`.trim()}
                onClick={onShowFavorites}
              >
                <Icon name="star" size={14} />
                Favoritos
                <span className="filter-tab__count">{workspaceBoards.filter((board) => board.favorite).length}</span>
              </button>
            </div>

            <div className="home__toolbar-right">
              <label className="sort-control">
                <span className="sr-only">Ordenar quadros</span>
                <Icon name="arrow-down" size={13} />
                <select
                  className="sort-control__select"
                  value={data.settings.boardSort}
                  onChange={(event) =>
                    dispatch({ type: 'settings/update', patch: { boardSort: event.target.value as BoardSort } })
                  }
                  aria-label="Ordenar quadros"
                >
                  {Object.entries(sortLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="view-toggle" role="group" aria-label="Modo de visualização">
                <IconButton
                  label="Visualizar em grade"
                  icon="grid"
                  iconSize={16}
                  active={data.settings.view === 'grid'}
                  onClick={() => dispatch({ type: 'settings/update', patch: { view: 'grid' } })}
                />
                <IconButton
                  label="Visualizar em lista"
                  icon="rows"
                  iconSize={16}
                  active={data.settings.view === 'list'}
                  onClick={() => dispatch({ type: 'settings/update', patch: { view: 'list' } })}
                />
              </div>
            </div>
          </div>

          <div className="home__section-head">
            <h2 id="boards-title">
              {favoriteOnly ? 'Quadros favoritos' : 'Todos os quadros'}
            </h2>
            <p>
              {filteredBoards.length}{' '}
              {filteredBoards.length === 1 ? 'quadro encontrado' : 'quadros encontrados'}
            </p>
          </div>

          {filteredBoards.length === 0 ? (
            <div className="home__empty">
              {isEmptyWorkspace && !filtersActive ? (
                <EmptyState
                  icon="layers"
                  title="Seu espaço está pronto"
                  description="Crie o primeiro quadro e comece a reunir ideias, referências e tarefas em um só lugar."
                  action={
                    <Button variant="primary" icon="plus" onClick={() => onNewBoard(null)}>
                      Criar primeiro quadro
                    </Button>
                  }
                />
              ) : favoriteOnly ? (
                <EmptyState
                  icon="star"
                  title="Nenhum favorito por aqui"
                  description="Marque um quadro com a estrela para encontrá-lo rapidamente nesta lista."
                  action={
                    <Button variant="secondary" onClick={onShowAll}>
                      Ver todos os quadros
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon="search"
                  title="Nenhum quadro encontrado"
                  description="Ajuste os filtros ou crie um novo quadro para continuar."
                  action={
                    <Button variant="primary" icon="plus" onClick={() => onNewBoard(null)}>
                      Novo quadro
                    </Button>
                  }
                />
              )}
            </div>
          ) : (
            <div className={`board-collection board-collection--${data.settings.view}`}>
              {filteredBoards.map((board) => (
                <BoardTile
                  key={board.id}
                  board={board}
                  folderName={board.folderId ? foldersById.get(board.folderId)?.name : undefined}
                  view={data.settings.view}
                  {...tileHandlers(board)}
                />
              ))}
              {!filtersActive && (
                <button type="button" className="board-tile board-tile--new" onClick={() => onNewBoard(null)}>
                  <span className="board-tile--new__icon">
                    <Icon name="plus" size={20} />
                  </span>
                  <span>Novo quadro</span>
                  <small>Crie um mural do zero</small>
                </button>
              )}
            </div>
          )}
        </section>

        <footer className="home__footer">
          <p>
            <Icon name="info" size={14} />
            Dica: use <kbd>N</kbd> dentro de um quadro para adicionar uma nota rapidamente.
          </p>
          <button type="button" className="text-button" onClick={() => onNewBoard(null)}>
            <Icon name="plus" size={13} /> Novo quadro
          </button>
        </footer>
      </div>

      <input
        ref={coverUpload.inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={coverUpload.onChange}
      />
    </div>
  );
}
