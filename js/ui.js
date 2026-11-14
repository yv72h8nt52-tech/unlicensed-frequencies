// Small shared helpers: DOM lookup, toast, theme toggle, time format, icons.

export const $ = (id) => document.getElementById(id);
export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export const ICON_PLAY = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>';
export const ICON_PAUSE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';

let toastTimer;
export function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

const THEME_KEY = 'tempo-theme';

/** Theme: OS preference by default; the toggle writes an explicit data-theme and remembers it. */
export function initTheme() {
  const root = document.documentElement;
  try { const t = localStorage.getItem(THEME_KEY); if (t) root.dataset.theme = t; } catch (e) {}
  $('themeToggle').addEventListener('click', () => {
    const isDark = root.dataset.theme
      ? root.dataset.theme === 'dark'
      : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = isDark ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, root.dataset.theme); } catch (e) {}
  });
}

/** "Get the app" buttons are placeholders that just show a toast. */
export function initAppButtons() {
  document.querySelectorAll('.app-btn').forEach((b) =>
    b.addEventListener('click', () => toast(`The ${b.textContent} app opens to everyone at launch.`)));
}
