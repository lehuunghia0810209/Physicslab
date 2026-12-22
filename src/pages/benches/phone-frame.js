import { W } from './bench-kit.js';

/** On phones the 960-px bench is wider than its frame: follow the moving object, or fit the whole bench on request. */
export function phoneFrame(frame, canvas, button) {
  let following = true;
  const center = x => { frame.scrollLeft = x * canvas.clientWidth / W - frame.clientWidth / 2; };
  frame.addEventListener('pointerdown', () => { following = false; });
  button.addEventListener('click', () => {
    const whole = frame.classList.toggle('bench-fit');
    button.setAttribute('aria-pressed', String(whole));
  });
  return { center, start() { following = true; }, follow(x) { if (following && Number.isFinite(x)) center(x); } };
}
