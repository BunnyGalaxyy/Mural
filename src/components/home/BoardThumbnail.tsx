import type { Board } from '../../types';
import { resolveImageSrc } from '../../data/imageStore';
import { normalizeRotation } from '../../utils/rotation';

function previewHeight(card: Board['cards'][number]): number {
  if (card.height) return card.height;
  switch (card.type) {
    case 'heading':
      return 46;
    case 'note':
      return 170;
    case 'list':
      return 170;
    case 'link':
      return 130;
    case 'image':
      return 180;
    case 'board':
      return 150;
    case 'color':
      return 150;
  }
}

export function BoardThumbnail({ board }: { board: Board }) {
  const cards = [...board.cards].slice(0, 14);
  const cover = resolveImageSrc(board.cover);
  const extentX = Math.max(800, ...cards.map((card) => card.x + card.width));
  const extentY = Math.max(600, ...cards.map((card) => card.y + previewHeight(card)));

  return (
    <div className="board-thumb" aria-hidden="true" style={{ ['--thumb-accent' as string]: board.accent }}>
      <div className="board-thumb__glow" />
      {cover ? (
        <img className="board-thumb__cover" src={cover} alt="" loading="lazy" />
      ) : cards.length === 0 ? (
        <div className="board-thumb__empty">
          <span />
          <span />
          <span />
        </div>
      ) : (
        <div className="board-thumb__canvas">
          {cards.map((card) => {
            const height = previewHeight(card);
            const rotation = card.type === 'image' ? normalizeRotation(card.rotation ?? 0) : 0;
            const style = {
              left: `${(card.x / extentX) * 100}%`,
              top: `${(card.y / extentY) * 100}%`,
              width: `${(card.width / extentX) * 100}%`,
              height: `${(height / extentY) * 100}%`,
              ...(rotation ? { transform: `rotate(${rotation}deg)` } : {}),
            };
            if (card.type === 'image' && card.src) {
              const src = resolveImageSrc(card.src);
              if (src) {
                return (
                  <span
                    key={card.id}
                    className="board-thumb__card board-thumb__card--image"
                    style={{ ...style, backgroundImage: `url(${src})` }}
                  />
                );
              }
            }
            if (card.type === 'color') {
              return (
                <span
                  key={card.id}
                  className="board-thumb__card board-thumb__card--color"
                  style={{ ...style, background: card.color }}
                />
              );
            }
            if (card.type === 'heading') {
              return <span key={card.id} className="board-thumb__card board-thumb__card--heading" style={style} />;
            }
            if (card.type === 'board') {
              return <span key={card.id} className="board-thumb__card board-thumb__card--board" style={style} />;
            }
            return (
              <span
                key={card.id}
                className={`board-thumb__card board-thumb__card--${card.type}`}
                style={style}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
