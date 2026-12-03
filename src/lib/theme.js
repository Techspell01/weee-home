// Light, dark (chalkboard) or auto (follow the phone). Saved per device.
// index.html applies the saved choice before the first paint, so there's no flash.

const KEY = 'weee-theme';
const COLORS = { light: '#FBF8F1', dark: '#1A1D21' };
const media = () => window.matchMedia?.('(prefers-color-scheme: dark)');

export function getTheme() {
  try { return ['light', 'dark', 'auto'].includes(localStorage.getItem(KEY)) ? localStorage.getItem(KEY) : 'light'; } catch { return 'light'; }
}
export const resolveTheme = (choice, prefersDark) => (choice === 'auto' ? (prefersDark ? 'dark' : 'light') : choice);

export function applyTheme(choice = getTheme(), { fade = false } = {}) {
  const root = document.documentElement;
  const mode = resolveTheme(choice, Boolean(media()?.matches));
  if (fade) {
    root.classList.add('theme-fade');
    setTimeout(() => root.classList.remove('theme-fade'), 400);
  }
  root.dataset.theme = mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLORS[mode]);
  return mode;
}

export function setTheme(choice) {
  try { localStorage.setItem(KEY, choice); } catch { /* private mode */ }
  return applyTheme(choice, { fade: true });
}

// On Auto, follow the phone when it switches between light and dark.
export function watchSystemTheme() {
  const m = media();
  if (!m) return () => {};
  const onChange = () => { if (getTheme() === 'auto') applyTheme('auto', { fade: true }); };
  m.addEventListener?.('change', onChange);
  return () => m.removeEventListener?.('change', onChange);
}
