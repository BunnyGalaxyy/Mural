import type { CardFont } from '../types';

export interface CardFontOption {
  id: CardFont;
  label: string;
  /** CSS family stack used for the menu preview swatch. */
  previewFamily: string;
}

/**
 * Curated typefaces offered by note and heading cards. The actual card styles
 * live in canvas.css (keyed by `data-card-font`) and reuse the tokens in
 * tokens.css. Retro Pixel faces only cover basic Latin, so accented characters
 * fall back to the system monospace stack.
 */
export const CARD_FONTS: CardFontOption[] = [
  { id: 'default', label: 'Padrão', previewFamily: 'var(--font-ui)' },
  { id: 'agrave', label: 'Agrave Pro', previewFamily: 'var(--font-agrave)' },
  { id: 'latent', label: 'Latent Sans', previewFamily: 'var(--font-latent)' },
  { id: 'pixel-arcade', label: 'Retro Pixel Arcade', previewFamily: 'var(--font-pixel-arcade)' },
  {
    id: 'pixel-cute-mono',
    label: 'Retro Pixel Cute Mono',
    previewFamily: 'var(--font-pixel-cute-mono)',
  },
  {
    id: 'pixel-cute-prop',
    label: 'Retro Pixel Cute Prop',
    previewFamily: 'var(--font-pixel-cute-prop)',
  },
  {
    id: 'pixel-petty-5h',
    label: 'Retro Pixel Petty 5H',
    previewFamily: 'var(--font-pixel-petty-5h)',
  },
  {
    id: 'pixel-petty-5x5',
    label: 'Retro Pixel Petty 5x5',
    previewFamily: 'var(--font-pixel-petty-5x5)',
  },
  { id: 'pixel-thick', label: 'Retro Pixel Thick', previewFamily: 'var(--font-pixel-thick)' },
];
