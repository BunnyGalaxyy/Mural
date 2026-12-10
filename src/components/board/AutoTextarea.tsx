import { useLayoutEffect, useRef, type ChangeEvent, type TextareaHTMLAttributes } from 'react';

interface AutoTextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'> {
  value: string;
  onChange: (value: string) => void;
}

/** Textarea that grows with its content, used inside canvas cards. */
export function AutoTextarea({ value, onChange, className = '', ...props }: AutoTextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${element.scrollHeight}px`;
  }, [value, props.rows]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      className={`auto-textarea ${className}`.trim()}
      onChange={(event: ChangeEvent<HTMLTextAreaElement>) => onChange(event.target.value)}
      {...props}
    />
  );
}
