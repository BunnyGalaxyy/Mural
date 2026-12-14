import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react';
import {
  escapeHtml,
  plainTextToHtml,
  richTextToPlainText,
  sanitizeRichText,
} from '../../utils/richText';
import type { CardFont } from '../../types';
import { cardFontFromFamily } from '../../data/cardFonts';

export interface RichTextHandle {
  toggleBold: () => void;
  toggleItalic: () => void;
  /** Applies a typeface to the current selection, or to the whole field. */
  setFont: (font: CardFont) => void;
  focus: () => void;
}

export interface RichTextFormatState {
  bold: boolean;
  italic: boolean;
  font: CardFont;
}

function selectionRangeWithin(field: HTMLElement): Range | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  return field.contains(range.commonAncestorContainer) ? range : null;
}

/** Finds the element that actually styles the first character in a range. */
function fontElementAtRangeStart(range: Range): HTMLElement | null {
  let node: Node | null = range.startContainer;
  if (node.nodeType === Node.ELEMENT_NODE) {
    const container = node as HTMLElement;
    const child = container.childNodes[Math.min(range.startOffset, container.childNodes.length - 1)];
    if (child && range.startOffset < container.childNodes.length) node = child;
    while (node && node.nodeType === Node.ELEMENT_NODE && node.firstChild) {
      node = node.firstChild;
    }
  }
  if (!node) return null;
  return node.nodeType === Node.TEXT_NODE ? node.parentElement : (node as HTMLElement);
}

interface RichTextProps {
  /** Sanitized HTML stored on the card. */
  html: string;
  /** Plain text used for cards created before rich text existed. */
  fallbackText: string;
  onChange: (html: string, text: string) => void;
  className?: string;
  placeholder?: string;
  ariaLabel: string;
  /** Prevents line breaks; used for single-line fields such as note titles. */
  singleLine?: boolean;
  /** Called when the field receives focus, so parents can route the toolbar. */
  onFocus?: () => void;
  onFormatChange?: (state: RichTextFormatState) => void;
}

export const RichText = forwardRef<RichTextHandle, RichTextProps>(function RichText(
  {
    html,
    fallbackText,
    onChange,
    className = '',
    placeholder,
    ariaLabel,
    singleLine = false,
    onFocus,
    onFormatChange,
  },
  ref,
) {
  const fieldRef = useRef<HTMLDivElement>(null);
  // Keeps the last valid range so toolbar menus can apply formatting after
  // focus moves to their portal.
  const savedRangeRef = useRef<Range | null>(null);
  const lastFontRef = useRef<CardFont>('default');

  // Only touch the DOM when the field is not being edited, otherwise the caret
  // would jump to the start on every keystroke.
  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    if (document.activeElement === field) return;
    const next = html || plainTextToHtml(fallbackText);
    if (field.innerHTML !== next) field.innerHTML = next;
  }, [html, fallbackText]);

  const emit = useCallback(() => {
    const field = fieldRef.current;
    if (!field) return;
    const clean = sanitizeRichText(field.innerHTML);
    onChange(clean, richTextToPlainText(clean));
  }, [onChange]);

  const rememberSelection = useCallback(() => {
    const field = fieldRef.current;
    if (!field) return;
    const range = selectionRangeWithin(field);
    if (range) savedRangeRef.current = range.cloneRange();
  }, []);

  const reportFormat = useCallback(
    (fontOverride?: CardFont) => {
      const field = fieldRef.current;
      if (!field || !onFormatChange) return;
      const focused = document.activeElement === field;
      const range = focused ? selectionRangeWithin(field) : null;
      if (fontOverride) {
        lastFontRef.current = fontOverride;
      } else if (range) {
        const element = fontElementAtRangeStart(range);
        if (element) {
          lastFontRef.current = cardFontFromFamily(getComputedStyle(element).fontFamily);
        }
      }
      onFormatChange({
        bold: focused && document.queryCommandState('bold'),
        italic: focused && document.queryCommandState('italic'),
        font: lastFontRef.current,
      });
    },
    [onFormatChange],
  );

  useEffect(() => {
    const onSelectionChange = () => {
      const field = fieldRef.current;
      const selection = window.getSelection();
      if (!field || !selection?.anchorNode || !field.contains(selection.anchorNode)) return;
      reportFormat();
      rememberSelection();
    };
    document.addEventListener('selectionchange', onSelectionChange);
    return () => document.removeEventListener('selectionchange', onSelectionChange);
  }, [rememberSelection, reportFormat]);

  const apply = useCallback(
    (command: 'bold' | 'italic') => {
      const field = fieldRef.current;
      if (!field) return;
      field.focus();
      // Tag-based formatting keeps the stored markup simple to sanitize.
      document.execCommand('styleWithCSS', false, 'false');
      document.execCommand(command);
      emit();
      reportFormat();
    },
    [emit, reportFormat],
  );

  const applyFontSelection = useCallback(
    (font: CardFont) => {
      const field = fieldRef.current;
      if (!field) return;

      const live = selectionRangeWithin(field);
      let range: Range | null = live ? live.cloneRange() : null;
      if (!range) {
        const saved = savedRangeRef.current;
        if (saved && field.contains(saved.commonAncestorContainer)) range = saved.cloneRange();
      }
      if (!range) {
        range = document.createRange();
        range.selectNodeContents(field);
      } else if (range.collapsed) {
        // Clicking the field without selecting text formats the whole field.
        range.selectNodeContents(field);
      }

      field.focus({ preventScroll: true });
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);

      const fragment = range.extractContents();
      // Drop previous font wrappers inside the selected slice; partial wrappers
      // outside it stay untouched because extractContents splits them.
      fragment.querySelectorAll('span[data-font]').forEach((node) => {
        const span = node as HTMLElement;
        const parent = span.parentNode;
        if (!parent) return;
        while (span.firstChild) parent.insertBefore(span.firstChild, span);
        parent.removeChild(span);
      });

      const walker = document.createTreeWalker(fragment, NodeFilter.SHOW_TEXT);
      const textNodes: Text[] = [];
      while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        if (node.nodeValue) textNodes.push(node);
      }
      const createdSpans: HTMLElement[] = [];
      for (const node of textNodes) {
        const span = document.createElement('span');
        span.dataset.font = font;
        node.parentNode?.insertBefore(span, node);
        span.appendChild(node);
        createdSpans.push(span);
      }

      const first = fragment.firstChild;
      const last = fragment.lastChild;
      range.insertNode(fragment);
      // When the whole content of an older font wrapper was replaced, drop the
      // now-redundant wrapper so toggling fonts does not build nested spans.
      for (const span of createdSpans) {
        let parent = span.parentElement;
        while (
          parent &&
          parent !== field &&
          parent.tagName === 'SPAN' &&
          parent.hasAttribute('data-font')
        ) {
          const hasOtherContent = Array.from(parent.childNodes).some(
            (node) =>
              node !== span &&
              !(node.nodeType === Node.TEXT_NODE && !node.nodeValue) &&
              node.nodeType !== Node.COMMENT_NODE,
          );
          if (hasOtherContent) break;
          const grandparent = parent.parentNode;
          if (!grandparent) break;
          grandparent.replaceChild(span, parent);
          parent = span.parentElement;
        }
      }
      if (first && last) {
        const nextRange = document.createRange();
        nextRange.setStartBefore(first);
        nextRange.setEndAfter(last);
        selection?.removeAllRanges();
        selection?.addRange(nextRange);
        savedRangeRef.current = nextRange.cloneRange();
      }

      emit();
      reportFormat(font);
    },
    [emit, reportFormat],
  );

  useImperativeHandle(
    ref,
    () => ({
      toggleBold: () => apply('bold'),
      toggleItalic: () => apply('italic'),
      setFont: (font) => applyFontSelection(font),
      focus: () => fieldRef.current?.focus(),
    }),
    [apply, applyFontSelection],
  );

  const handleInput = () => {
    const field = fieldRef.current;
    if (field) {
      const clean = sanitizeRichText(field.innerHTML);
      // Remove leftover empty blocks so the placeholder shows again.
      if (!richTextToPlainText(clean) && field.innerHTML !== '') field.innerHTML = '';
    }
    emit();
    reportFormat();
    rememberSelection();
  };

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    event.preventDefault();
    const htmlData = event.clipboardData.getData('text/html');
    const textData = event.clipboardData.getData('text/plain');
    if (singleLine) {
      document.execCommand('insertText', false, textData.replace(/\s*\r?\n\s*/g, ' '));
      emit();
      return;
    }
    const clean = htmlData ? sanitizeRichText(htmlData) : '';
    const insertion = clean || plainTextToHtml(textData) || escapeHtml(textData);
    document.execCommand('insertHTML', false, insertion);
    emit();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (singleLine && event.key === 'Enter') {
      event.preventDefault();
      return;
    }
    if (!event.metaKey && !event.ctrlKey) return;
    const key = event.key.toLowerCase();
    if (key === 'b') {
      event.preventDefault();
      apply('bold');
    } else if (key === 'i') {
      event.preventDefault();
      apply('italic');
    }
  };

  const handleBlur = () => {
    const field = fieldRef.current;
    if (field) {
      const clean = sanitizeRichText(field.innerHTML);
      if (field.innerHTML !== clean) field.innerHTML = clean;
    }
    emit();
    onFormatChange?.({ bold: false, italic: false, font: lastFontRef.current });
  };

  return (
    <div className={`rich-text ${className}`.trim()}>
      <div
        ref={fieldRef}
        className="rich-text__field"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline={singleLine ? 'false' : 'true'}
        aria-label={ariaLabel}
        data-placeholder={placeholder}
        spellCheck
        onInput={handleInput}
        onPaste={handlePaste}
        onKeyDown={handleKeyDown}
        onFocus={() => {
          onFocus?.();
          reportFormat();
          rememberSelection();
        }}
        onBlur={handleBlur}
        onKeyUp={() => {
          rememberSelection();
          reportFormat();
        }}
        onMouseUp={() => {
          rememberSelection();
          reportFormat();
        }}
      />
    </div>
  );
});
