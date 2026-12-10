import type { ButtonHTMLAttributes } from 'react';
import { Icon, type IconName } from '../icons';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  icon: IconName;
  iconSize?: number;
  variant?: 'ghost' | 'solid';
  active?: boolean;
  shortcut?: string;
}

export function IconButton({
  label,
  icon,
  iconSize = 18,
  variant = 'ghost',
  active = false,
  shortcut,
  className = '',
  ...props
}: IconButtonProps) {
  const title = shortcut ? `${label} (${shortcut})` : label;
  return (
    <button
      type="button"
      className={`icon-btn icon-btn--${variant} ${active ? 'is-active' : ''} ${className}`.trim()}
      aria-label={label}
      title={title}
      aria-pressed={active || undefined}
      {...props}
    >
      <Icon name={icon} size={iconSize} />
    </button>
  );
}
