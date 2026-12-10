import type { RefObject } from 'react';
import { useApp } from '../../../state/store';
import type { HeadingCard as HeadingCardType } from '../../../types';
import { RichText, type RichTextFormatState, type RichTextHandle } from '../RichText';

interface HeadingCardProps {
  card: HeadingCardType;
  boardId: string;
  formatRef?: RefObject<RichTextHandle | null>;
  onFormatChange?: (state: RichTextFormatState) => void;
}

export function HeadingCard({ card, boardId, formatRef, onFormatChange }: HeadingCardProps) {
  const { dispatch } = useApp();

  return (
    <RichText
      ref={formatRef}
      className="heading-card__text"
      html={card.html ?? ''}
      fallbackText={card.text}
      onChange={(html, text) =>
        dispatch({ type: 'card/update', boardId, cardId: card.id, patch: { html, text } })
      }
      placeholder="Digite um título"
      ariaLabel="Título do quadro"
      onFormatChange={onFormatChange}
    />
  );
}
