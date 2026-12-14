import { describe, expect, it } from 'vitest';
import { CARD_FONTS, cardFontFromFamily } from './cardFonts';

describe('card font catalog', () => {
  it('offers unique font ids with the default first', () => {
    expect(CARD_FONTS[0]?.id).toBe('default');
    expect(new Set(CARD_FONTS.map((option) => option.id)).size).toBe(CARD_FONTS.length);
    expect(CARD_FONTS.every((option) => option.label.length > 0)).toBe(true);
    expect(CARD_FONTS.every((option) => option.family.length > 0)).toBe(true);
    expect(CARD_FONTS.every((option) => option.previewFamily.length > 0)).toBe(true);
  });

  it('maps computed family stacks back to catalog ids', () => {
    expect(cardFontFromFamily('"Agrave Pro", Inter, system-ui, sans-serif')).toBe('agrave');
    expect(cardFontFromFamily('"Latent Sans CZ", "Segoe Print", cursive')).toBe('latent');
    expect(cardFontFromFamily('"Liaison Grotesk", Inter, system-ui, sans-serif')).toBe('liaison');
    expect(cardFontFromFamily('Yuyu, "Segoe Print", "Comic Sans MS", cursive')).toBe('yuyu');
    expect(cardFontFromFamily('Chomage, Inter, system-ui, sans-serif')).toBe('chomage');
    expect(cardFontFromFamily('"Retro Pixel Petty 5x5", monospace')).toBe('pixel-petty-5x5');
    expect(cardFontFromFamily('"Tiempos", Georgia, serif')).toBe('default');
    expect(cardFontFromFamily('Inter, system-ui, sans-serif')).toBe('default');
  });
});
