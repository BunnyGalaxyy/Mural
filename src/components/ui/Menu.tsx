import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, type IconName } from '../icons';

export interface MenuItem {
  label: string;
  icon?: IconName;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
  shortcut?: string;
  /** Shows a trailing check mark for the current choice. */
  checked?: boolean;
  /** Renders an "Aa" swatch in the given font before the label. */
  previewFont?: string;
}

interface MenuProps {
  items: MenuItem[];
  triggerLabel: string;
  icon?: IconName;
  align?: 'start' | 'end';
  className?: string;
  panelClassName?: string;
  /** Render the panel in a portal so scroll containers cannot clip it. */
  portal?: boolean;
}

export function Menu({
  items,
  triggerLabel,
  icon = 'more',
  align = 'end',
  className = '',
  panelClassName = '',
  portal = false,
}: MenuProps) {
  const [open, setOpen] = useState(false);
  const [portalStyle, setPortalStyle] = useState<{ top: number; left?: number; right?: number } | null>(
    null,
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useLayoutEffect(() => {
    if (!open || !portal) {
      setPortalStyle(null);
      return;
    }

    const trigger = rootRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    setPortalStyle(
      align === 'end'
        ? { top: rect.bottom + 6, right: Math.max(8, window.innerWidth - rect.right) }
        : { top: rect.bottom + 6, left: Math.max(8, rect.left) },
    );
  }, [open, portal, align]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !panelRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        rootRef.current?.querySelector<HTMLButtonElement>('.menu__trigger')?.focus();
      }
    };
    const onViewportChange = () => setOpen(false);

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    if (portal) {
      window.addEventListener('scroll', onViewportChange, true);
      window.addEventListener('resize', onViewportChange);
    }

    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      if (portal) {
        window.removeEventListener('scroll', onViewportChange, true);
        window.removeEventListener('resize', onViewportChange);
      }
    };
  }, [open, portal]);

  useEffect(() => {
    if (!open) return;
    if (portal && !portalStyle) return;
    const first = panelRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]');
    first?.focus();
  }, [open, portal, portalStyle]);

  const focusItem = (delta: number) => {
    const panel = panelRef.current;
    if (!panel) return;
    const buttons = Array.from(panel.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (buttons.length === 0) return;
    const next = (current + delta + buttons.length) % buttons.length;
    buttons[next].focus();
  };

  const panel = open ? (
    <div
      id={menuId}
      className={`menu__panel ${portal ? 'menu__panel--portal' : ''} ${panelClassName}`.trim()}
      role="menu"
      ref={panelRef}
      style={
        portal && portalStyle
          ? { position: 'fixed', top: portalStyle.top, left: portalStyle.left, right: portalStyle.right }
          : undefined
      }
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          focusItem(1);
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          focusItem(-1);
        } else if (event.key === 'Home') {
          event.preventDefault();
          panelRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
        } else if (event.key === 'End') {
          event.preventDefault();
          const itemsList = panelRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]');
          itemsList?.[itemsList.length - 1]?.focus();
        }
      }}
    >
      {items.map((item, index) => (
        <button
          key={`${item.label}-${index}`}
          type="button"
          role="menuitem"
          className={`menu__item ${item.danger ? 'menu__item--danger' : ''}`.trim()}
          disabled={item.disabled}
          onClick={() => {
            setOpen(false);
            item.onSelect();
          }}
        >
          {item.icon ? (
            <Icon name={item.icon} size={15} />
          ) : item.previewFont ? (
            <span className="menu__font-preview" style={{ fontFamily: item.previewFont }}>
              Aa
            </span>
          ) : (
            <span className="menu__icon-spacer" />
          )}
          <span className="menu__label">{item.label}</span>
          {item.shortcut && <span className="menu__shortcut">{item.shortcut}</span>}
          {item.checked && <Icon name="check" size={14} className="menu__check" />}
        </button>
      ))}
    </div>
  ) : null;

  return (
    <div className={`menu ${align === 'start' ? 'menu--start' : 'menu--end'} ${className}`.trim()} ref={rootRef}>
      <button
        type="button"
        className="icon-btn icon-btn--ghost menu__trigger"
        aria-label={triggerLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        title={triggerLabel}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((value) => !value);
        }}
      >
        <Icon name={icon} size={18} />
      </button>
      {portal ? (portalStyle ? createPortal(panel, document.body) : null) : panel}
    </div>
  );
}
