import { useImperativeHandle, useRef, type RefObject } from 'react';
import { useApp } from '../../../state/store';
import type { CardFont, NoteCard as NoteCardType } from '../../../types';
import { RichText, type RichTextFormatState, type RichTextHandle } from '../RichText';

interface NoteCardProps {
  card: NoteCardType;
  boardId: string;
  formatRef?: RefObject<RichTextHandle | null>;
  onFormatChange?: (state: RichTextFormatState) => void;
}

export function NoteCard({ card, boardId, formatRef, onFormatChange }: NoteCardProps) {
  const { dispatch } = useApp();
  const titleRef = useRef<RichTextHandle>(null);
  const bodyRef = useRef<RichTextHandle>(null);
  const activeField = useRef<'title' | 'body'>('body');

  const update = (patch: { title?: string; titleHtml?: string; text?: string; html?: string }) =>
    dispatch({ type: 'card/update', boardId, cardId: card.id, patch });

  // The toolbar is shared, so it formats whichever field was focused last.
  useImperativeHandle(
    formatRef,
    () => ({
      toggleBold: () => (activeField.current === 'title' ? titleRef : bodyRef).current?.toggleBold(),
      toggleItalic: () =>
        (activeField.current === 'title' ? titleRef : bodyRef).current?.toggleItalic(),
      setFont: (font: CardFont) =>
        (activeField.current === 'title' ? titleRef : bodyRef).current?.setFont(font),
      focus: () => bodyRef.current?.focus(),
    }),
    [],
  );

  return (
    <div className="card-note">
      <RichText
        ref={titleRef}
        className="card-note__title"
        html={card.titleHtml ?? ''}
        fallbackText={card.title}
        onChange={(html, text) => update({ titleHtml: html, title: text })}
        placeholder="Título da nota"
        ariaLabel="Título da nota"
        singleLine
        onFocus={() => {
          activeField.current = 'title';
        }}
        onFormatChange={onFormatChange}
      />
      <RichText
        ref={bodyRef}
        className="card-note__text"
        html={card.html ?? ''}
        fallbackText={card.text}
        onChange={(html, text) => update({ html, text })}
        placeholder="Comece a digitar…"
        ariaLabel="Conteúdo da nota"
        onFocus={() => {
          activeField.current = 'body';
        }}
        onFormatChange={onFormatChange}
      />
    </div>
  );
}
