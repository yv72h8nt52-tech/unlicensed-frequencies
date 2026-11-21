// Small shared helpers: DOM lookup, toast, placeholder app buttons.

export const $ = (id) => document.getElementById(id);
export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let toastTimer;
export function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}


/** "Get the app" buttons are placeholders that just show a toast. */
export function initAppButtons() {
  document.querySelectorAll('.app-btn').forEach((b) =>
    b.addEventListener('click', () => toast(`The ${b.textContent} app goes on air at launch.`)));
}
