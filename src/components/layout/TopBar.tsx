import { Icon } from '../icons';
import { IconButton } from '../ui/IconButton';
import { Kbd } from '../ui/Kbd';
import { ProfileMenu } from './ProfileMenu';

export interface Crumb {
  label: string;
  onClick?: () => void;
}

interface TopBarProps {
  crumbs: Crumb[];
  onToggleSidebar: () => void;
  onSearch: () => void;
  onShortcuts: () => void;
}

export function TopBar({ crumbs, onToggleSidebar, onSearch, onShortcuts }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar__left">
        <IconButton label="Alternar barra lateral" icon="menu" onClick={onToggleSidebar} className="topbar__menu" />
        <a
          className="topbar__home"
          href="#/"
          aria-label="Ir para o início"
          onClick={(event) => {
            event.preventDefault();
            window.location.hash = '#/';
          }}
        >
          <span className="topbar__mark" aria-hidden="true">
            <span />
            <span />
          </span>
        </a>
        <nav className="breadcrumbs" aria-label="Trilha de navegação">
          {crumbs.map((crumb, index) => {
            const isLast = index === crumbs.length - 1;
            return (
              <span key={`${crumb.label}-${index}`} className="breadcrumbs__item">
                {index > 0 && (
                  <Icon name="chevron-right" size={12} className="breadcrumbs__separator" />
                )}
                {crumb.onClick && !isLast ? (
                  <button type="button" className="breadcrumbs__link" onClick={crumb.onClick}>
                    {crumb.label}
                  </button>
                ) : (
                  <span className={`breadcrumbs__current ${isLast ? '' : 'breadcrumbs__muted'}`.trim()} aria-current={isLast ? 'page' : undefined}>
                    {crumb.label}
                  </span>
                )}
              </span>
            );
          })}
        </nav>
      </div>

      <div className="topbar__right">
        <button type="button" className="search-trigger" onClick={onSearch} aria-label="Buscar quadros e conteúdo">
          <Icon name="search" size={16} />
          <span className="search-trigger__label">Buscar quadros e conteúdo</span>
          <Kbd>⌘K</Kbd>
        </button>
        <IconButton label="Atalhos do teclado" icon="keyboard" onClick={onShortcuts} className="topbar__icon" />
        <ProfileMenu />
      </div>
    </header>
  );
}
