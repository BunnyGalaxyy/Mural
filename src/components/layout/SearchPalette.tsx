import { useEffect, useMemo, useRef, useState } from 'react';
import type { Board, Card, Folder } from '../../types';
import { normalize, truncate } from '../../utils/text';
import { Modal } from '../ui/Modal';
import { Icon, CARD_ICON } from '../icons';
import { Kbd } from '../ui/Kbd';

interface SearchPaletteProps {
  open: boolean;
  onClose: () => void;
  boards: Board[];
  folders: Folder[];
  onOpenBoard: (boardId: string, cardId?: string) => void;
}

interface SearchResult {
  key: string;
  boardId: string;
  cardId?: string;
  title: string;
  snippet: string;
  boardTitle: string;
  kind: 'board' | 'note' | 'list' | 'heading' | 'link' | 'image' | 'color';
}

function cardSearchText(card: Card, boards: Board[]): string {
  switch (card.type) {
    case 'note':
      return `${card.title} ${card.text}`;
    case 'list':
      return `${card.title} ${card.items.map((item) => item.text).join(' ')}`;
    case 'heading':
      return card.text;
    case 'link':
      return `${card.title} ${card.url} ${card.description}`;
    case 'image':
      return card.alt;
    case 'board':
      return boards.find((board) => board.id === card.boardId)?.title ?? '';
    case 'color':
      return `${card.label} ${card.color}`;
  }
}

function cardTitle(card: Card, boards: Board[]): string {
  switch (card.type) {
    case 'note':
      return card.title || truncate(card.text, 40) || 'Nota';
    case 'list':
      return card.title || 'Lista';
    case 'heading':
      return card.text || 'Título';
    case 'link':
      return card.title || card.url || 'Link';
    case 'image':
      return card.alt || 'Imagem';
    case 'board':
      return boards.find((board) => board.id === card.boardId)?.title ?? 'Quadro';
    case 'color':
      return card.label || 'Bloco de cor';
  }
}

function cardSnippet(card: Card): string {
  switch (card.type) {
    case 'note':
      return card.text;
    case 'list':
      return card.items.map((item) => item.text).filter(Boolean).join(' · ');
    case 'heading':
      return 'Título do quadro';
    case 'link':
      return `${card.url} ${card.description}`.trim();
    case 'image':
      return card.alt || 'Imagem';
    case 'board':
      return 'Quadro aninhado';
    case 'color':
      return card.color.toUpperCase();
  }
}

export function SearchPalette({ open, onClose, boards, folders, onOpenBoard }: SearchPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  const results = useMemo<SearchResult[]>(() => {
    const term = normalize(query);
    const foldersById = new Map(folders.map((folder) => [folder.id, folder]));
    const results: SearchResult[] = [];

    const orderedBoards = [...boards].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    for (const board of orderedBoards) {
      if (!term) {
        results.push({
          key: `board-${board.id}`,
          boardId: board.id,
          title: board.title,
          snippet: board.description || 'Quadro',
          boardTitle: board.description || 'Quadro',
          kind: 'board',
        });
        continue;
      }

      const boardHaystack = normalize(
        [board.title, board.description, foldersById.get(board.folderId ?? '')?.name ?? ''].join(' '),
      );

      if (boardHaystack.includes(term)) {
        results.push({
          key: `board-${board.id}`,
          boardId: board.id,
          title: board.title,
          snippet: board.description || 'Quadro',
          boardTitle: board.description || 'Quadro',
          kind: 'board',
        });
      }

      for (const card of board.cards) {
        const haystack = normalize(cardSearchText(card, boards));
        if (!haystack.includes(term)) continue;
        results.push({
          key: `card-${card.id}`,
          boardId: board.id,
          cardId: card.id,
          title: cardTitle(card, boards),
          snippet: truncate(cardSnippet(card), 90),
          boardTitle: board.title,
          kind: card.type === 'board' ? 'board' : card.type,
        });
      }
    }

    return results.slice(0, 30);
  }, [query, boards, folders]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const option = optionRefs.current[activeIndex];
    option?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  const select = (result: SearchResult) => {
    onOpenBoard(result.boardId, result.cardId);
    onClose();
  };

  return (
    <Modal
      open={open}
      title="Buscar"
      description="Encontre quadros, notas, listas, links, imagens e cores."
      onClose={onClose}
      size="lg"
      initialFocus={inputRef}
    >
      <div className="search-palette">
        <div className="search-palette__field">
          <Icon name="search" size={18} />
          <input
            ref={inputRef}
            className="search-palette__input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Digite para buscar em todo o espaço…"
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-autocomplete="list"
            aria-activedescendant={results[activeIndex] ? `result-${results[activeIndex].key}` : undefined}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setActiveIndex((current) => Math.min(current + 1, results.length - 1));
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                setActiveIndex((current) => Math.max(current - 1, 0));
              } else if (event.key === 'Enter') {
                event.preventDefault();
                const result = results[activeIndex];
                if (result) select(result);
              }
            }}
          />
          {query && (
            <button
              type="button"
              className="icon-btn icon-btn--ghost search-palette__clear"
              aria-label="Limpar busca"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
            >
              <Icon name="x" size={15} />
            </button>
          )}
        </div>

        <p className="search-palette__caption">
          {query
            ? `${results.length} ${results.length === 1 ? 'resultado' : 'resultados'}`
            : 'Quadros recentes'}
        </p>

        <div
          id="search-results"
          role="listbox"
          aria-label="Resultados da busca"
          className="search-palette__results"
        >
          {results.length === 0 && (
            <div className="search-palette__empty">
              <Icon name="search" size={22} />
              <p>Nada encontrado para “{query}”.</p>
              <span>Tente outro termo ou verifique a grafia.</span>
            </div>
          )}

          {results.map((result, index) => (
            <div
              key={result.key}
              id={`result-${result.key}`}
              ref={(element) => {
                optionRefs.current[index] = element;
              }}
              role="option"
              aria-selected={index === activeIndex}
              tabIndex={-1}
              className={`search-result ${index === activeIndex ? 'is-active' : ''}`.trim()}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => select(result)}
            >
              <span className={`search-result__icon search-result__icon--${result.kind}`}>
                <Icon name={result.kind === 'board' ? 'board' : CARD_ICON[result.kind]} size={16} />
              </span>
              <span className="search-result__body">
                <span className="search-result__title">{result.title}</span>
                <span className="search-result__snippet">{result.snippet}</span>
              </span>
              <span className="search-result__meta">
                {result.kind !== 'board' && <span className="search-result__board">{result.boardTitle}</span>}
                {result.cardId ? <Icon name="arrow-right" size={14} /> : <span className="search-result__open">Abrir</span>}
              </span>
            </div>
          ))}
        </div>

        <div className="search-palette__footer">
          <span>
            <Kbd>↑</Kbd> <Kbd>↓</Kbd> navegar
          </span>
          <span>
            <Kbd>Enter</Kbd> abrir
          </span>
          <span>
            <Kbd>Esc</Kbd> fechar
          </span>
        </div>
      </div>
    </Modal>
  );
}
