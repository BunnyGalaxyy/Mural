import type { RefObject } from 'react';
import { useApp } from '../../../state/store';
import type { NoteCard as NoteCardType } from '../../../types';
import { RichText, type RichTextFormatState, type RichTextHandle } from '../RichText';

interface NoteCardProps {
  card: NoteCardType;
  boardId: string;
  formatRef?: RefObject<RichTextHandle | null>;
  onFormatChange?: (state: RichTextFormatState) => void;
}

export function NoteCard({ card, boardId, formatRef, onFormatChange }: NoteCardProps) {
  const { dispatch } = useApp();
  const update = (patch: { title?: string; text?: string; html?: string }) =>
    dispatch({ type: 'card/update', boardId, cardId: card.id, patch });

  return (
    <div className="card-note">
      <input
        className="card-note__title"
        value={card.title}
        onChange={(event) => update({ title: event.target.value })}
        placeholder="Título da nota"
        aria-label="Título da nota"
        maxLength={80}
      />
      <RichText
        ref={formatRef}
        className="card-note__text"
        html={card.html ?? ''}
        fallbackText={card.text}
        onChange={(html, text) => update({ html, text })}
        placeholder="Comece a digitar…"
        ariaLabel="Conteúdo da nota"
        onFormatChange={onFormatChange}
      />
    </div>
  );
}
