export type BoardSort = 'updated' | 'name' | 'created';
export type BoardViewMode = 'grid' | 'list';

/** Optional typefaces available inside note/heading rich text. */
export const CARD_FONT_IDS = [
  'default',
  'agrave',
  'latent',
  'liaison',
  'yuyu',
  'chomage',
  'pixel-arcade',
  'pixel-cute-mono',
  'pixel-cute-prop',
  'pixel-petty-5h',
  'pixel-petty-5x5',
  'pixel-thick',
] as const;

export type CardFont = (typeof CARD_FONT_IDS)[number];

export interface Workspace {
  id: string;
  name: string;
  /** Accent color used for the workspace avatar. */
  color: string;
  createdAt: string;
}

export interface Folder {
  id: string;
  workspaceId: string;
  name: string;
  /** Position among the workspace root items (shared with root boards). */
  order?: number;
}

interface CardBase {
  id: string;
  x: number;
  y: number;
  width: number;
  /** `null` means the card height is driven by its content. */
  height: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface NoteCard extends CardBase {
  type: 'note';
  title: string;
  text: string;
  /** Sanitized rich text markup (bold/italic) for the note title. */
  titleHtml?: string;
  /** Sanitized rich text markup (bold/italic) for the note body. */
  html?: string;
  /** Typeface override; missing means the default UI font. */
  font?: CardFont;
}

export interface ListItem {
  id: string;
  text: string;
  done: boolean;
}

export interface ListCard extends CardBase {
  type: 'list';
  title: string;
  items: ListItem[];
}

export interface HeadingCard extends CardBase {
  type: 'heading';
  text: string;
  /** Sanitized rich text markup (bold/italic) for the heading. */
  html?: string;
  /** Typeface override; missing means the default display font. */
  font?: CardFont;
}

export interface LinkCard extends CardBase {
  type: 'link';
  url: string;
  title: string;
  description: string;
}

export interface ImageCard extends CardBase {
  type: 'image';
  /** Data URL (or regular URL) of the image. */
  src: string;
  alt: string;
  /** When true, the card has no background so PNG/GIF transparency shows through. */
  transparent?: boolean;
  /** Rounded corners are on by default; set to false for a square image. */
  rounded?: boolean;
  /** Rotation in degrees (0–359), applied around the card center. */
  rotation?: number;
}

export interface BoardCard extends CardBase {
  type: 'board';
  boardId: string;
}

export interface ColorCard extends CardBase {
  type: 'color';
  /** Hex color shown as a full-bleed swatch. */
  color: string;
  /** Optional name shown below the swatch. */
  label: string;
}

export type Card = NoteCard | ListCard | HeadingCard | LinkCard | ImageCard | BoardCard | ColorCard;
export type CardType = Card['type'];

export interface Board {
  id: string;
  workspaceId: string;
  folderId: string | null;
  title: string;
  description: string;
  /** Accent color used in thumbnails and folder accents. */
  accent: string;
  /** Optional data URL (photo or GIF) used as the board cover. */
  cover: string;
  favorite: boolean;
  cards: Card[];
  /** Position inside its container: the workspace root or its folder. */
  order?: number;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  boardSort: BoardSort;
  view: BoardViewMode;
  lastWorkspaceId: string | null;
  /** Local display name used by the profile menu. */
  profileName: string;
  /** Local profile picture stored as a data URL. */
  profileImage: string;
}

export interface AppData {
  version: 1;
  workspaces: Workspace[];
  folders: Folder[];
  boards: Board[];
  settings: AppSettings;
}

export interface BoardCardPatch {
  [key: string]: unknown;
}

export type BoardPatch = Partial<
  Pick<
    Board,
    'title' | 'description' | 'accent' | 'cover' | 'folderId' | 'favorite' | 'workspaceId' | 'updatedAt'
  >
>;

export interface CardPatch {
  x?: number;
  y?: number;
  width?: number;
  height?: number | null;
  title?: string;
  text?: string;
  /** Rich text markup used by note titles. */
  titleHtml?: string;
  /** Rich text markup used by note and heading cards. */
  html?: string;
  /** Typeface override used by note and heading cards. */
  font?: CardFont;
  url?: string;
  description?: string;
  src?: string;
  alt?: string;
  transparent?: boolean;
  rounded?: boolean;
  /** Rotation in degrees for image cards. */
  rotation?: number;
  items?: ListItem[];
  boardId?: string;
  color?: string;
  label?: string;
}
