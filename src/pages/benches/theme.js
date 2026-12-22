/** Canvas benches cannot inherit CSS variables, so they repaint when the page theme changes. */
export const darkTheme = () => document.body.dataset.theme === 'dark';
export function onThemeChange(repaint) {
  const observer = new MutationObserver(repaint);
  observer.observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}
