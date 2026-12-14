import { useEffect, useState } from 'react';
import type { ImageCard as ImageCardType } from '../../../types';
import { resolveImageSrc } from '../../../data/imageStore';
import { Icon } from '../../icons';

interface ImageCardProps {
  card: ImageCardType;
  onUpload: (cardId: string) => void;
  onDropFile: (file: File, cardId: string) => void;
}

export function ImageCard({ card, onUpload, onDropFile }: ImageCardProps) {
  const [failed, setFailed] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const src = resolveImageSrc(card.src);

  useEffect(() => {
    setFailed(false);
  }, [card.src]);

  if (!card.src) {
    return (
      <button
        type="button"
        className={`image-drop ${dragOver ? 'is-drag-over' : ''}`.trim()}
        onClick={() => onUpload(card.id)}
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setDragOver(false);
          const file = event.dataTransfer.files?.[0];
          if (file) onDropFile(file, card.id);
        }}
        aria-label="Enviar uma imagem para este cartão"
      >
        <span className="image-drop__icon">
          <Icon name="upload" size={26} />
        </span>
        <span className="image-drop__title">Adicionar imagem</span>
        <span className="image-drop__hint">Arraste um arquivo ou clique para enviar</span>
        <span className="image-drop__formats">PNG, JPG, WEBP ou GIF · até 10 MB</span>
      </button>
    );
  }

  return (
    <div className="image-card">
      <div
        className={`image-card__frame ${dragOver ? 'is-drag-over' : ''}`.trim()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setDragOver(false);
          const file = event.dataTransfer.files?.[0];
          if (file) onDropFile(file, card.id);
        }}
      >
        {failed || !src ? (
          <div className="image-card__error">
            <Icon name="alert" size={22} />
            <p>Não foi possível carregar esta imagem.</p>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => onUpload(card.id)}>
              Escolher outra
            </button>
          </div>
        ) : (
          <img
            src={src}
            alt={card.alt || 'Imagem adicionada ao quadro'}
            className="image-card__img"
            loading="lazy"
            onError={() => setFailed(true)}
          />
        )}
        <button
          type="button"
          className="image-card__replace"
          onClick={() => onUpload(card.id)}
          aria-label="Substituir imagem"
          title="Substituir imagem"
        >
          <Icon name="upload" size={14} />
        </button>
      </div>
    </div>
  );
}
