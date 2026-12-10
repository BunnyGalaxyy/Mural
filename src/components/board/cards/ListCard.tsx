import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../../state/store';
import type { ListCard as ListCardType } from '../../../types';
import { makeId } from '../../../utils/id';
import { Icon } from '../../icons';

export function ListCard({ card, boardId }: { card: ListCardType; boardId: string }) {
  const { dispatch } = useApp();
  const [focusItemId, setFocusItemId] = useState<string | null>(null);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!focusItemId) return;
    const input = listRef.current?.querySelector<HTMLInputElement>(`[data-item-id="${focusItemId}"]`);
    input?.focus();
    input?.setSelectionRange(input.value.length, input.value.length);
    setFocusItemId(null);
  }, [focusItemId, card.items.length]);

  const doneCount = card.items.filter((item) => item.done).length;

  const addItem = () => {
    const id = makeId('it');
    dispatch({ type: 'list/add-item', boardId, cardId: card.id, itemId: id });
    setFocusItemId(id);
  };

  return (
    <div className="list-card">
      <input
        className="list-card__title"
        value={card.title}
        onChange={(event) =>
          dispatch({ type: 'card/update', boardId, cardId: card.id, patch: { title: event.target.value } })
        }
        placeholder="Título da lista"
        aria-label="Título da lista"
        maxLength={80}
      />

      {card.items.length > 0 && (
        <p className="list-card__progress" aria-live="polite">
          {doneCount} de {card.items.length} concluídas
        </p>
      )}

      <ul className="list-card__items" ref={listRef} aria-label={`Itens de ${card.title}`}>
        {card.items.map((item, index) => (
          <li
            key={item.id}
            className={`list-item ${item.done ? 'is-done' : ''} ${draggingIndex === index ? 'is-dragging' : ''} ${
              dragOverIndex === index ? 'is-drag-over' : ''
            }`.trim()}
            onDragOver={(event) => {
              if (draggingIndex === null) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
              setDragOverIndex(index);
            }}
            onDragLeave={() => setDragOverIndex((current) => (current === index ? null : current))}
            onDrop={(event) => {
              event.preventDefault();
              const raw = event.dataTransfer.getData('text/plain');
              const from = Number.parseInt(raw, 10);
              if (Number.isInteger(from) && from !== index) {
                dispatch({
                  type: 'list/move-item',
                  boardId,
                  cardId: card.id,
                  fromIndex: from,
                  toIndex: index,
                });
              }
              setDraggingIndex(null);
              setDragOverIndex(null);
            }}
          >
            <span
              className="list-item__grip"
              draggable
              aria-hidden="true"
              title="Arraste para reordenar"
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', String(index));
                setDraggingIndex(index);
              }}
              onDragEnd={() => {
                setDraggingIndex(null);
                setDragOverIndex(null);
              }}
            >
              <Icon name="grip" size={13} />
            </span>

            <button
              type="button"
              role="checkbox"
              aria-checked={item.done}
              aria-label={item.done ? `Marcar “${item.text || 'item'}” como pendente` : `Concluir “${item.text || 'item'}”`}
              className="list-item__check"
              onClick={() =>
                dispatch({ type: 'list/toggle-item', boardId, cardId: card.id, itemId: item.id })
              }
            >
              {item.done && <Icon name="check" size={12} />}
            </button>

            <input
              className="list-item__input"
              value={item.text}
              data-item-id={item.id}
              aria-label={`Texto do item ${index + 1}`}
              placeholder="Adicionar uma tarefa…"
              maxLength={200}
              onChange={(event) =>
                dispatch({
                  type: 'list/update-item',
                  boardId,
                  cardId: card.id,
                  itemId: item.id,
                  text: event.target.value,
                })
              }
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addItem();
                }
              }}
            />

            <span className="list-item__actions">
              <button
                type="button"
                className="list-item__action"
                aria-label={`Mover “${item.text || 'item'}” para cima`}
                title="Mover para cima"
                disabled={index === 0}
                onClick={() =>
                  dispatch({
                    type: 'list/move-item',
                    boardId,
                    cardId: card.id,
                    fromIndex: index,
                    toIndex: index - 1,
                  })
                }
              >
                <Icon name="arrow-up" size={12} />
              </button>
              <button
                type="button"
                className="list-item__action"
                aria-label={`Mover “${item.text || 'item'}” para baixo`}
                title="Mover para baixo"
                disabled={index === card.items.length - 1}
                onClick={() =>
                  dispatch({
                    type: 'list/move-item',
                    boardId,
                    cardId: card.id,
                    fromIndex: index,
                    toIndex: index + 1,
                  })
                }
              >
                <Icon name="arrow-down" size={12} />
              </button>
              <button
                type="button"
                className="list-item__action list-item__action--danger"
                aria-label={`Excluir “${item.text || 'item'}”`}
                title="Excluir item"
                onClick={() => dispatch({ type: 'list/remove-item', boardId, cardId: card.id, itemId: item.id })}
              >
                <Icon name="x" size={12} />
              </button>
            </span>
          </li>
        ))}
      </ul>

      <button type="button" className="list-card__add" onClick={addItem}>
        <Icon name="plus" size={14} />
        Adicionar item
      </button>
    </div>
  );
}
