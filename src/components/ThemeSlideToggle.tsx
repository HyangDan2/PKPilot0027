import { useCallback, useEffect, useState } from 'react';

/**
 * HD2Lab 공용 sun/moon 슬라이드 스위치.
 * `assets/hd2lab/hd2-theme.css`의 `.hd2-theme-toggle--slide` 마크업과
 * `localStorage['hd2-theme']` 키, `hd2-theme-change` 이벤트 계약을 그대로 쓴다
 * (HyangDan2.github.io `assets/hd2-theme.js` 6762dc4 계약).
 */
const ICONS = {
  sun: (
    <>
      <circle cx="12" cy="12" r="4.1" />
      <path d="M12 2.7v2.3M12 19v2.3M2.7 12h2.3M19 12h2.3M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6" />
    </>
  ),
  moon: <path d="M20.4 14.4A8.6 8.6 0 0 1 9.6 3.6a8.6 8.6 0 1 0 10.8 10.8z" />,
};

function readTheme(): 'light' | 'dark' {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function applyTheme(theme: 'light' | 'dark', persist: boolean): void {
  document.documentElement.setAttribute('data-theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0d0f15' : '#f6f6f8');
  if (persist) {
    try {
      localStorage.setItem('hd2-theme', theme);
    } catch {
      /* private mode — theme still applies to this page */
    }
  }
  window.dispatchEvent(new CustomEvent('hd2-theme-change', { detail: { theme } }));
}

export function ThemeSlideToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    typeof document === 'undefined' ? 'light' : readTheme(),
  );

  useEffect(() => {
    const onChange = () => setTheme(readTheme());
    window.addEventListener('hd2-theme-change', onChange);
    window.addEventListener('storage', (event) => {
      if (event.key !== 'hd2-theme' || !event.newValue) return;
      applyTheme(event.newValue === 'dark' ? 'dark' : 'light', false);
      setTheme(readTheme());
    });
    return () => {
      window.removeEventListener('hd2-theme-change', onChange);
    };
  }, []);

  const toggle = useCallback(() => {
    const next = readTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
    setTheme(next);
  }, []);

  const dark = theme === 'dark';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="다크 모드"
      title={dark ? '라이트 모드로 전환' : '다크 모드로 전환 (네이비 & 라벤더)'}
      className="hd2-theme-toggle hd2-theme-toggle--slide"
      onClick={toggle}
    >
      <span className="hd2-theme-thumb" aria-hidden="true" />
      {(Object.keys(ICONS) as Array<keyof typeof ICONS>).map((name) => (
        <svg
          key={name}
          className="hd2-theme-ic"
          data-icon={name}
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          {ICONS[name]}
        </svg>
      ))}
    </button>
  );
}
