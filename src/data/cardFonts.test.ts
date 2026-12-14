import { describe, expect, it } from 'vitest';
import { CARD_FONTS } from './cardFonts';

describe('card font catalog', () => {
  it('offers unique font ids with the default first', () => {
    expect(CARD_FONTS[0]?.id).toBe('default');
    expect(new Set(CARD_FONTS.map((option) => option.id)).size).toBe(CARD_FONTS.length);
    expect(CARD_FONTS.every((option) => option.label.length > 0)).toBe(true);
    expect(CARD_FONTS.every((option) => option.previewFamily.length > 0)).toBe(true);
  });
});
