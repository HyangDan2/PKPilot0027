import type { CSSProperties } from 'react';

export type IconName =
  | 'plus'
  | 'text'
  | 'square'
  | 'circle'
  | 'triangle'
  | 'image'
  | 'download'
  | 'sparkles'
  | 'resize'
  | 'folder'
  | 'fileplus'
  | 'undo'
  | 'redo'
  | 'layers'
  | 'sliders'
  | 'palette'
  | 'lock'
  | 'unlock'
  | 'eye'
  | 'eyeoff'
  | 'trash'
  | 'copy'
  | 'group'
  | 'ungroup'
  | 'align-left'
  | 'align-center-x'
  | 'align-right'
  | 'align-top'
  | 'align-middle'
  | 'align-bottom'
  | 'front'
  | 'back'
  | 'up'
  | 'down'
  | 'x'
  | 'check'
  | 'zoom-in'
  | 'zoom-out'
  | 'fit'
  | 'panel-left'
  | 'panel-right'
  | 'key'
  | 'save'
  | 'chevron-down'
  | 'alert'
  | 'info'
  | 'upload'
  | 'stop'
  | 'home'
  | 'message'
  | 'settings'
  | 'arrow-up'
  | 'arrow-right'
  | 'star'
  | 'search'
  | 'swap'
  | 'more';

const PATH: Record<IconName, React.ReactNode> = {
  plus: <path d="M12 5v14M5 12h14" />,
  text: (
    <>
      <path d="M5 6h14M12 6v13M9 19h6" />
    </>
  ),
  square: <rect x="4" y="4" width="16" height="16" rx="2.5" />,
  circle: <circle cx="12" cy="12" r="8.2" />,
  triangle: <path d="M12 4.5 20.5 19.5H3.5L12 4.5Z" />,
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m20.5 15.5-4.6-4.4-7.7 8.4" />
    </>
  ),
  upload: <path d="M12 16V5m0 0-4 4m4-4 4 4M5 19h14" />,
  download: <path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14" />,
  sparkles: (
    <>
      <path d="M12 3.5 13.8 9l5.2 1.8-5.2 1.9L12 18l-1.8-5.3L5 10.8 10.2 9 12 3.5Z" />
      <path d="M18.5 15.5 19.2 17.6 21 18.3l-1.8.7-.7 2-.7-2-1.8-.7 1.8-.7.7-2.1Z" />
    </>
  ),
  resize: (
    <>
      <rect x="3.5" y="6.5" width="10.5" height="8.5" rx="1.6" />
      <rect x="9.5" y="9.5" width="11" height="8.5" rx="1.6" />
      <path d="M16.5 4.5h3v3M20 4l-3.2 3.2" />
    </>
  ),
  folder: <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7.5Z" />,
  fileplus: (
    <>
      <path d="M6 3.5h8l4 4v13H6v-17Z" />
      <path d="M14 3.5v4.2h4.2M12 11v5M9.5 13.5h5" />
    </>
  ),
  undo: <path d="M8.5 7 4.5 11l4 4M5 11h9a5 5 0 0 1 0 10h-3" />,
  redo: <path d="m15.5 7 4 4-4 4M19 11h-9a5 5 0 0 0 0 10h3" />,
  layers: <path d="m12 4 8 4.5-8 4.5-8-4.5L12 4ZM4 13.2l8 4.5 8-4.5M4 17.3l8 4.5 8-4.5" />,
  sliders: (
    <>
      <path d="M5 7h14M5 12h14M5 17h14" />
      <circle cx="9" cy="7" r="1.8" fill="currentColor" />
      <circle cx="15" cy="12" r="1.8" fill="currentColor" />
      <circle cx="8" cy="17" r="1.8" fill="currentColor" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3.8a8.2 8.2 0 1 0 0 16.4c1.4 0 2.1-.9 2.1-2 0-1.5-1-2.1-1-3.1 0-.9.8-1.6 1.8-1.6h1.7a4 4 0 0 0 3.6-2.1" />
      <circle cx="7.6" cy="11" r="1" fill="currentColor" />
      <circle cx="10" cy="7.4" r="1" fill="currentColor" />
      <circle cx="14.6" cy="7.6" r="1" fill="currentColor" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5" />
    </>
  ),
  unlock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.2-1.8" />
    </>
  ),
  eye: (
    <>
      <path d="M2.8 12S6 5.8 12 5.8 21.2 12 21.2 12 18 18.2 12 18.2 2.8 12 2.8 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  eyeoff: (
    <>
      <path d="M4 4.5 20 20M9.5 6.2A9 9 0 0 1 12 5.8c6 0 9.2 6.2 9.2 6.2a17 17 0 0 1-2.7 3.5M6.3 7.7A16.6 16.6 0 0 0 2.8 12S6 18.2 12 18.2c1.2 0 2.3-.2 3.3-.6" />
    </>
  ),
  trash: <path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.9 12.2h9.2L17.5 7M10 10.5v5.5M14 10.5v5.5" />,
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
    </>
  ),
  group: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" strokeDasharray="2.5 2.5" />
      <rect x="7" y="7" width="5" height="5" rx="1" />
      <rect x="12" y="12" width="5" height="5" rx="1" />
    </>
  ),
  ungroup: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
      <path d="M13.5 5.5h6v6M10.5 18.5h-6v-6" />
    </>
  ),
  'align-left': <path d="M4 4v16M8 7.5h11M8 16.5h7" />,
  'align-center-x': <path d="M12 3.5v17M6 7.5h12M8.5 16.5h7" />,
  'align-right': <path d="M20 4v16M5 7.5h11M9 16.5h7" />,
  'align-top': <path d="M4 4h16M7.5 8v11M16.5 8v7" />,
  'align-middle': <path d="M3.5 12h17M7.5 6v12M16.5 8.5v7" />,
  'align-bottom': <path d="M4 20h16M7.5 5v11M16.5 9v7" />,
  front: <path d="M12 20V5m0 0-4.5 4.5M12 5l4.5 4.5M5 3.5h14" />,
  back: <path d="M12 4v15m0 0-4.5-4.5M12 19l4.5-4.5M5 20.5h14" />,
  up: <path d="M12 19V6m0 0-5 5m5-5 5 5" />,
  down: <path d="M12 5v13m0 0-5-5m5 5 5-5" />,
  x: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  'zoom-in': (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5M8.5 11h5M11 8.5v5" />
    </>
  ),
  'zoom-out': (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5M8.5 11h5" />
    </>
  ),
  fit: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  'panel-left': (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M9.5 4.5v15" />
    </>
  ),
  'panel-right': (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M14.5 4.5v15" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15.5" r="3.8" />
      <path d="m10.8 12.8 8.2-8.2M16 7.5l2.5 2.5M13.5 10l2 2" />
    </>
  ),
  save: (
    <>
      <path d="M5 4h11l3.5 3.5V20H5V4Z" />
      <path d="M8.5 4v5h6V4M8.5 20v-6.5h7V20" />
    </>
  ),
  'chevron-down': <path d="m6 9.5 6 6 6-6" />,
  alert: (
    <>
      <path d="M12 4 21 19.5H3L12 4Z" />
      <path d="M12 10v4.5M12 17.2v.2" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5M12 7.7v.2" />
    </>
  ),
  stop: <rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" stroke="none" />,
  home: <path d="M4 10.8 12 4l8 6.8V20h-5.2v-5.6H9.2V20H4v-9.2Z" />,
  message: <path d="M4 5.5h16a1.5 1.5 0 0 1 1.5 1.5v8.6a1.5 1.5 0 0 1-1.5 1.5h-7.4L8 21v-3.9H4a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 4 5.5Z" />,
  settings: (
    <>
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  'arrow-up': <path d="M12 19V5m0 0-6 6m6-6 6 6" />,
  'arrow-right': <path d="M5 12h14m0 0-6-6m6 6-6 6" />,
  star: <path d="m12 3.8 2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8L12 3.8Z" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </>
  ),
  swap: <path d="M7 7h10m0 0-3-3m3 3-3 3M17 17H7m0 0 3 3m-3-3 3-3" />,
};

export function Icon({
  name,
  size = 18,
  className,
  style,
}: {
  name: IconName;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      className={className}
      style={style}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATH[name]}
    </svg>
  );
}
