import { CARD_FONT_IDS } from '../types';

const ALLOWED_TAGS = new Set(['B', 'STRONG', 'I', 'EM', 'BR', 'DIV', 'P']);
const BLOCK_TAGS = new Set(['DIV', 'P']);
const DROP_TAGS = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'NOSCRIPT']);
const CARD_FONT_SET = new Set<string>(CARD_FONT_IDS);

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Converts legacy plain text (with line breaks) into the rich text markup. */
export function plainTextToHtml(text: string): string {
  return escapeHtml(text).replace(/\r\n?/g, '\n').replace(/\n/g, '<br>');
}

function serializeNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return escapeHtml(node.nodeValue ?? '');
  if (node.nodeType !== Node.ELEMENT_NODE) return '';

  const element = node as HTMLElement;
  if (DROP_TAGS.has(element.tagName)) return '';
  const children = Array.from(element.childNodes).map(serializeNode).join('');

  if (element.tagName === 'BR') return '<br>';
  if (element.tagName === 'SPAN') {
    const font = element.getAttribute('data-font');
    return font && CARD_FONT_SET.has(font) ? `<span data-font="${font}">${children}</span>` : children;
  }
  if (!ALLOWED_TAGS.has(element.tagName)) return children;

  const tag = element.tagName.toLowerCase();
  return `<${tag}>${children}</${tag}>`;
}

/**
 * Keeps only the inline formatting the app supports (bold, italic and a known
 * card font) plus line breaks. Everything else is unwrapped so pasted content
 * cannot inject scripts, styles or event handlers into a card.
 */
export function sanitizeRichText(html: string): string {
  if (!html) return '';
  const document = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = document.body.firstElementChild;
  if (!root) return '';
  return Array.from(root.childNodes).map(serializeNode).join('');
}

function nodeToPlainText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.nodeValue ?? '';
  if (node.nodeType !== Node.ELEMENT_NODE) return '';

  const element = node as HTMLElement;
  if (element.tagName === 'BR') return '\n';

  const text = Array.from(element.childNodes).map(nodeToPlainText).join('');
  return BLOCK_TAGS.has(element.tagName) ? `\n${text}` : text;
}

/** Plain text version stored alongside the markup for search and previews. */
export function richTextToPlainText(html: string): string {
  if (!html) return '';
  const document = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = document.body.firstElementChild;
  if (!root) return '';
  return Array.from(root.childNodes)
    .map(nodeToPlainText)
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+/, '')
    .replace(/\n+$/, '');
}
