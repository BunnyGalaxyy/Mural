import type { ColorCard as ColorCardType } from '../../../types';
import { COLOR_PRESETS } from '../../../data/palette';
import { useApp } from '../../../state/store';

export function ColorCard({ card, boardId }: { card: ColorCardType; boardId: string }) {
  const { dispatch } = useApp();

  const update = (patch: { color?: string; label?: string }) => {
    dispatch({ type: 'card/update', boardId, cardId: card.id, patch });
  };

  return (
    <div className="color-card" style={{ background: card.color }}>
      <label className="color-card__picker" title="Alterar a cor do bloco">
        <input
          type="color"
          value={card.color}
          onChange={(event) => update({ color: event.target.value })}
          aria-label="Escolher a cor do bloco"
        />
        <span className="color-card__hex">{card.color.toUpperCase()}</span>
      </label>

      <div className="color-card__foot">
        <input
          className="color-card__label"
          value={card.label}
          placeholder="Nome da cor"
          maxLength={48}
          aria-label="Nome da cor"
          onChange={(event) => update({ label: event.target.value })}
        />
        <div className="color-card__presets" role="group" aria-label="Cores sugeridas">
          {COLOR_PRESETS.map((color) => (
            <button
              key={color}
              type="button"
              className={`color-card__swatch ${card.color.toLowerCase() === color ? 'is-active' : ''}`.trim()}
              style={{ background: color }}
              aria-label={`Usar a cor ${color}`}
              aria-pressed={card.color.toLowerCase() === color}
              title={color}
              onClick={() => update({ color })}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
