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

export interface RichTextHandle {
  toggleBold: () => void;
  toggleItalic: () => void;
  focus: () => void;
}

export interface RichTextFormatState {
  bold: boolean;
  italic: boolean;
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

  const reportFormat = useCallback(() => {
    const field = fieldRef.current;
    if (!field || !onFormatChange) return;
    const focused = document.activeElement === field;
    onFormatChange({
      bold: focused && document.queryCommandState('bold'),
      italic: focused && document.queryCommandState('italic'),
    });
  }, [onFormatChange]);

  useEffect(() => {
    const onSelectionChange = () => {
      const field = fieldRef.current;
      const selection = window.getSelection();
      if (!field || !selection?.anchorNode || !field.contains(selection.anchorNode)) return;
      reportFormat();
    };
    document.addEventListener('selectionchange', onSelectionChange);
    return () => document.removeEventListener('selectionchange', onSelectionChange);
  }, [reportFormat]);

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

  useImperativeHandle(
    ref,
    () => ({
      toggleBold: () => apply('bold'),
      toggleItalic: () => apply('italic'),
      focus: () => fieldRef.current?.focus(),
    }),
    [apply],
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
    onFormatChange?.({ bold: false, italic: false });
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
        }}
        onBlur={handleBlur}
        onMouseUp={reportFormat}
      />
    </div>
  );
});
