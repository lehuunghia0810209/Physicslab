/**
 * Phones and tablets: scenes drawn on a fixed landscape viewBox shrink their labels to a few pixels.
 * Such a scene is laid out wide enough to read inside a sideways-scrolling box, with a button for the whole view.
 * The renderers are untouched: they see a larger element.
 */
import { unitsPerPixel } from './presentation-fit.js';

const PHONE = '(max-width: 899px)';
const SCENES = '#scene-container,#inclined-scene,#pendulum-scene,#wave-scene,#field-stage,#em-scene,#optics-scene,#gas-scene';

export function installPhoneStage(main, signal) {
  const stage = main.querySelector(SCENES);
  const svg = stage?.matches('svg') ? stage : stage?.querySelector('svg');
  if (!svg?.viewBox?.baseVal?.width || typeof window.matchMedia !== 'function') return;
  const phone = window.matchMedia(PHONE);
  const box = document.createElement('div');
  box.className = 'phone-stage';
  stage.before(box);
  box.append(stage);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'phone-stage-toggle';
  box.before(button);

  let whole = false;
  const size = () => {
    const box2 = svg.viewBox.baseVal, { width, height } = svg.getBoundingClientRect();
    if (width && height) svg.style.setProperty('--u', `${unitsPerPixel(box2.width, box2.height, width, height).toFixed(3)}px`);
  };
  // The toggle shows only when there is something to toggle; a scrolling box is also reachable by keyboard.
  const sync = () => {
    const scrolls = box.scrollWidth > box.clientWidth + 1;
    button.hidden = !phone.matches || (!whole && !scrolls);
    for (const [name, value] of [['tabindex', '0'], ['role', 'region'], ['aria-label', 'Cảnh mô phỏng, cuộn ngang để xem thêm']]) scrolls ? box.setAttribute(name, value) : box.removeAttribute(name);
  };
  const apply = () => {
    const zoomed = phone.matches && !whole;
    box.classList.toggle('is-zoomed', zoomed);
    button.textContent = zoomed ? 'Vuốt ngang để xem thêm · Xem toàn cảnh' : 'Phóng to để đọc nhãn';
    if (!zoomed) { svg.style.removeProperty('--u'); return sync(); }
    const view = svg.viewBox.baseVal;
    box.style.setProperty('--ratio', `${view.width} / ${view.height}`);
    size();
    sync();
    // Start where the thing to drag is: launcher, wave source and velocity grip on the left, piston and angle grip on the right.
    const start = stage.matches('#scene-container,#wave-scene,#em-scene') ? 0 : stage.matches('#gas-scene') ? .4 : stage.matches('#inclined-scene') ? .6 : .5;
    box.scrollLeft = start * (box.scrollWidth - box.clientWidth);
  };
  button.addEventListener('click', () => { whole = !whole; apply(); }, { signal });
  phone.addEventListener('change', apply, { signal });
  window.addEventListener('resize', () => { if (box.classList.contains('is-zoomed')) size(); sync(); }, { signal });
  signal.addEventListener('abort', () => { button.remove(); box.replaceWith(stage); });
  apply();
}

const TRANSPORT = '.playback-row,.mechanics-playback,.wave-playback,.em-playback,.gas-playback';
const STAGES = `${SCENES},.mechanics-scene,#newton-stage`;

/** Phones: Run/Pause sit directly under the scene, so pressing Run never leaves the phenomenon off screen. */
export function installPhoneTransport(main, signal) {
  const stage = main.querySelector(STAGES), row = main.querySelector(TRANSPORT);
  if (!stage || !row || typeof window.matchMedia !== 'function') return;
  const phone = window.matchMedia('(max-width: 599px)');
  const home = document.createComment('transport');
  row.before(home);
  // The scene may since have been wrapped in the sideways-scrolling box.
  const apply = () => { if (phone.matches) (stage.closest('.phone-stage') || stage).after(row); else home.after(row); };
  // On a short screen the first line of buttons (Run) stays pinned just above the bottom navigation.
  const pin = () => {
    const run = row.querySelector('button'), nav = document.querySelector('.mainnav');
    if (!phone.matches || !run || !nav) return;
    const line = run.getBoundingClientRect().bottom - row.getBoundingClientRect().top + 8;
    row.style.setProperty('--pin', `${Math.round(nav.offsetHeight - Math.max(0, row.offsetHeight - line))}px`);
  };
  const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(pin) : null;
  watch?.observe(row);
  phone.addEventListener('change', () => { apply(); pin(); }, { signal });
  signal.addEventListener('abort', () => { watch?.disconnect(); home.after(row); home.remove(); });
  apply();
  pin();
}
