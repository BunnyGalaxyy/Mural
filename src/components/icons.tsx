import type { ReactNode } from 'react';
import type { CardType } from '../types';

export type IconName =
  | 'home'
  | 'search'
  | 'plus'
  | 'folder'
  | 'folder-open'
  | 'chevron-down'
  | 'chevron-right'
  | 'chevron-left'
  | 'chevron-up'
  | 'board'
  | 'note'
  | 'list'
  | 'heading'
  | 'link'
  | 'image'
  | 'trash'
  | 'copy'
  | 'pencil'
  | 'more'
  | 'star'
  | 'star-filled'
  | 'settings'
  | 'menu'
  | 'x'
  | 'check'
  | 'check-circle'
  | 'circle'
  | 'grip'
  | 'minus'
  | 'share'
  | 'download'
  | 'eye'
  | 'keyboard'
  | 'info'
  | 'alert'
  | 'upload'
  | 'external-link'
  | 'grid'
  | 'rows'
  | 'arrow-up'
  | 'arrow-down'
  | 'arrow-left'
  | 'arrow-right'
  | 'move'
  | 'refresh'
  | 'sparkles'
  | 'clock'
  | 'layers'
  | 'palette'
  | 'maximize'
  | 'user'
  | 'corners-rounded'
  | 'corners-square'
  | 'rotate'
  | 'font';

const icons: Record<IconName, ReactNode> = {
  home: (
    <>
      <path d="M3.5 10.5 12 3.5l8.5 7" />
      <path d="M5.5 9.5V20h13V9.5" />
      <path d="M9.5 20v-5.5h5V20" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 4.5 4.5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  folder: <path d="M3.5 6.8A1.8 1.8 0 0 1 5.3 5h4l2 2.2h7.4a1.8 1.8 0 0 1 1.8 1.8v8.2a1.8 1.8 0 0 1-1.8 1.8H5.3a1.8 1.8 0 0 1-1.8-1.8Z" />,
  'folder-open': (
    <>
      <path d="M3.5 7.2A1.9 1.9 0 0 1 5.4 5.3h3.9l2 2.1h6.9a1.9 1.9 0 0 1 1.9 1.9v1.1" />
      <path d="M4.1 19.2 6.4 11a1.8 1.8 0 0 1 1.7-1.3h12.1a1.2 1.2 0 0 1 1.2 1.6l-2.2 6.6a1.8 1.8 0 0 1-1.7 1.3H4.1Z" />
    </>
  ),
  'chevron-down': <path d="m6 9.5 6 6 6-6" />,
  'chevron-right': <path d="m9.5 6 6 6-6 6" />,
  'chevron-left': <path d="m14.5 6-6 6 6 6" />,
  'chevron-up': <path d="m6 14.5 6-6 6 6" />,
  board: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M3.5 9.2h17" />
      <path d="M9.3 9.2v10.3" />
      <path d="M15 12.2h2.8M15 15.2h2.8" />
    </>
  ),
  note: (
    <>
      <path d="M5.5 3.8h8.2l4.8 4.8v11.6H5.5Z" />
      <path d="M13.5 3.8v5h5" />
      <path d="M8.5 13h7M8.5 16.3h4.8" />
    </>
  ),
  list: (
    <>
      <path d="M10 6.5h10M10 12h10M10 17.5h10" />
      <rect x="3.5" y="5" width="3" height="3" rx="0.8" />
      <rect x="3.5" y="10.5" width="3" height="3" rx="0.8" />
      <rect x="3.5" y="16" width="3" height="3" rx="0.8" />
    </>
  ),
  heading: (
    <>
      <path d="M5.5 5v14M18.5 5v14M5.5 12h13" />
    </>
  ),
  link: (
    <>
      <path d="M9.6 14.4 14.4 9.6" />
      <path d="M11.6 6.7 13 5.3a3.8 3.8 0 0 1 5.4 5.4L17 12.1" />
      <path d="M12.4 17.3 11 18.7a3.8 3.8 0 0 1-5.4-5.4L7 12" />
    </>
  ),
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.2" />
      <circle cx="9" cy="10" r="1.7" />
      <path d="m4.5 17.5 4.3-4.2a1.8 1.8 0 0 1 2.5 0l2.3 2.2 1.6-1.5a1.8 1.8 0 0 1 2.4 0l2.4 2.3" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 7h15M9.5 4.5h5M6.8 7l.8 12.3h8.8L17.2 7" />
      <path d="M10.2 10.5v5.5M13.8 10.5v5.5" />
    </>
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2" />
      <path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5" />
    </>
  ),
  pencil: (
    <>
      <path d="m4.5 19.5 4.2-1 10-10a2.1 2.1 0 0 0-3-3l-10 10Z" />
      <path d="m14.2 6.8 3 3" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  star: <path d="m12 3.8 2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8Z" />,
  'star-filled': (
    <path
      d="m12 3.8 2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8Z"
      fill="currentColor"
    />
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 13.7a7.9 7.9 0 0 0 0-3.4l1.7-1.2-1.8-3.1-2 .8a7.6 7.6 0 0 0-2.9-1.7L14.1 3h-4.2l-.3 2.1A7.6 7.6 0 0 0 6.7 6.8l-2-.8-1.8 3.1 1.7 1.2a7.9 7.9 0 0 0 0 3.4l-1.7 1.2 1.8 3.1 2-.8a7.6 7.6 0 0 0 2.9 1.7l.3 2.1h4.2l.3-2.1a7.6 7.6 0 0 0 2.9-1.7l2 .8 1.8-3.1Z" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  x: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  'check-circle': (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.3 12.2 2.5 2.5 4.9-5.2" />
    </>
  ),
  circle: <circle cx="12" cy="12" r="8.5" />,
  grip: (
    <>
      <circle cx="9" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="17.5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="17.5" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  minus: <path d="M5 12h14" />,
  share: (
    <>
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" />
      <path d="M4.5 16.5v2.2A1.3 1.3 0 0 0 5.8 20h12.4a1.3 1.3 0 0 0 1.3-1.3v-2.2" />
    </>
  ),
  eye: (
    <>
      <path d="M2.8 12S6.4 5.8 12 5.8 21.2 12 21.2 12 17.6 18.2 12 18.2 2.8 12 2.8 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  keyboard: (
    <>
      <rect x="2.8" y="6.5" width="18.4" height="11" rx="2" />
      <path d="M6 10h.01M9.3 10h.01M12.6 10h.01M15.9 10h.01M19 10h.01M6 13h.01M9.3 13h.01M12.6 13h.01M15.9 13h.01M19 13h.01M8 16h8" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.2" />
      <circle cx="12" cy="8" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4 21 19.5H3Z" />
      <path d="M12 9.5v4.5" />
      <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V5M7.5 9.5 12 5l4.5 4.5" />
      <path d="M4.5 15v3.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V15" />
    </>
  ),
  'external-link': (
    <>
      <path d="M13.5 4.5H19v5.5M19 4.5l-8 8" />
      <path d="M17 14.5v4A1.5 1.5 0 0 1 15.5 20h-10A1.5 1.5 0 0 1 4 18.5v-10A1.5 1.5 0 0 1 5.5 7h4" />
    </>
  ),
  grid: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.2" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" />
    </>
  ),
  rows: (
    <>
      <rect x="4" y="5" width="16" height="5.5" rx="1.4" />
      <rect x="4" y="13.5" width="16" height="5.5" rx="1.4" />
    </>
  ),
  'arrow-up': <path d="M12 19V5M6 11l6-6 6 6" />,
  'arrow-down': <path d="M12 5v14M6 13l6 6 6-6" />,
  'arrow-left': <path d="M19 12H5m6-6-6 6 6 6" />,
  'arrow-right': <path d="M5 12h14m-6-6 6 6-6 6" />,
  move: (
    <>
      <path d="M12 3.5v17M3.5 12h17" />
      <path d="m8.5 7 3.5-3.5L15.5 7M8.5 17l3.5 3.5 3.5-3.5M7 8.5 3.5 12 7 15.5M17 8.5l3.5 3.5-3.5 3.5" />
    </>
  ),
  refresh: (
    <>
      <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
      <path d="M19.5 4v5h-5" />
    </>
  ),
  sparkles: (
    <>
      <path d="m12 4 1.8 4.2L18 10l-4.2 1.8L12 16l-1.8-4.2L6 10l4.2-1.8Z" />
      <path d="m18.5 15 .8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8Z" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  layers: (
    <>
      <path d="m12 4 8 4.2-8 4.2-8-4.2Z" />
      <path d="m4 12 8 4.2 8-4.2M4 15.8l8 4.2 8-4.2" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.2 0 1.9-.8 1.9-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6h1.2a4.7 4.7 0 0 0 4.7-4.7c0-3.6-3.8-6.6-8.5-6.6Z" />
      <circle cx="7.7" cy="10.3" r="1" fill="currentColor" stroke="none" />
      <circle cx="10.5" cy="7.2" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.4" cy="7.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="16.8" cy="10.5" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  maximize: (
    <>
      <path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" />
    </>
  ),
  'corners-rounded': (
    <>
      <path d="M4.5 19.5v-9a6 6 0 0 1 6-6h9" />
      <path d="M4.5 15h3M9 19.5v-3" />
    </>
  ),
  'corners-square': (
    <>
      <path d="M4.5 19.5v-15h15" />
      <path d="M4.5 15h3M9 19.5v-3" />
    </>
  ),
  rotate: (
    <>
      <path d="M19 12a7 7 0 1 1-2-4.9" />
      <path d="M19 4.5V9h-4.5" />
      <circle cx="12" cy="12" r="2.1" />
    </>
  ),
  font: (
    <>
      <path d="M5 19 9.5 5h2L16 19" />
      <path d="M6.7 14.5h7.6" />
      <path d="M19 9v10" />
    </>
  ),
};

export const CARD_ICON: Record<CardType, IconName> = {
  note: 'note',
  list: 'list',
  heading: 'heading',
  link: 'link',
  image: 'image',
  board: 'board',
  color: 'palette',
};

interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
  strokeWidth?: number;
}

export function Icon({ name, size = 18, className, strokeWidth = 1.6 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {icons[name]}
    </svg>
  );
}
