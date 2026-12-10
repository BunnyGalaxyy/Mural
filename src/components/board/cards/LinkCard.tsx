import { useEffect, useState } from 'react';
import { useApp } from '../../../state/store';
import type { LinkCard as LinkCardType } from '../../../types';
import { hostnameOf, isValidHttpUrl, normalizeUrl } from '../../../utils/text';
import { Icon } from '../../icons';
import { AutoTextarea } from '../AutoTextarea';

export function LinkCard({ card, boardId }: { card: LinkCardType; boardId: string }) {
  const { dispatch } = useApp();
  const [urlDraft, setUrlDraft] = useState(card.url);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setUrlDraft(card.url);
  }, [card.url]);

  const update = (patch: { url?: string; title?: string; description?: string }) =>
    dispatch({ type: 'card/update', boardId, cardId: card.id, patch });

  const commitUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      setError(null);
      update({ url: '' });
      return;
    }
    const normalized = normalizeUrl(trimmed);
    if (!isValidHttpUrl(normalized)) {
      setError('Endereço inválido. Use algo como exemplo.com.');
      return;
    }
    setError(null);
    setUrlDraft(normalized);
    update({ url: normalized });
  };

  const validUrl = isValidHttpUrl(card.url);

  return (
    <div className="link-card">
      <div className="link-card__head">
        <span className="link-card__icon" aria-hidden="true">
          <Icon name="link" size={16} />
        </span>
        <input
          className="link-card__title"
          value={card.title}
          onChange={(event) => update({ title: event.target.value })}
          placeholder="Título do link"
          aria-label="Título do link"
          maxLength={80}
        />
      </div>

      <label className={`link-card__url ${error ? 'has-error' : ''}`.trim()}>
        <Icon name="external-link" size={13} />
        <input
          value={urlDraft}
          onChange={(event) => {
            setUrlDraft(event.target.value);
            if (error) setError(null);
          }}
          onBlur={commitUrl}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              commitUrl();
              (event.target as HTMLInputElement).blur();
            }
          }}
          placeholder="cole um endereço ou domínio"
          aria-label="Endereço do link"
          aria-invalid={Boolean(error)}
          spellCheck={false}
        />
      </label>
      {error && (
        <p className="field-error" role="alert">
          <Icon name="alert" size={12} /> {error}
        </p>
      )}

      <AutoTextarea
        className="link-card__description"
        value={card.description}
        onChange={(description) => update({ description })}
        placeholder="Uma descrição curta (opcional)"
        aria-label="Descrição do link"
        maxLength={280}
      />

      <div className="link-card__foot">
        {validUrl ? (
          <a
            href={card.url}
            target="_blank"
            rel="noreferrer noopener"
            className="link-card__host"
            aria-label={`Abrir ${hostnameOf(card.url)} em uma nova aba`}
          >
            <Icon name="external-link" size={12} />
            {hostnameOf(card.url)}
          </a>
        ) : (
          <span className="link-card__hint">
            <Icon name="info" size={12} />
            {card.url ? 'Endereço incompleto' : 'Adicione um endereço para abrir'}
          </span>
        )}
      </div>
    </div>
  );
}
