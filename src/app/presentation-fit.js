/**
 * Projector layout support. Publishes two CSS values that styles/presentation.css uses:
 * --fit-h on <main> (height left for the scene) and --u on each scene SVG
 * (viewBox units per CSS pixel, so labels can be sized in real screen pixels).
 */
export const unitsPerPixel = (viewWidth, viewHeight, width, height) =>
  viewWidth > 0 && viewHeight > 0 && width > 0 && height > 0 ? Math.max(viewWidth / width, viewHeight / height) : 1;

/** Bigger projectors get bigger labels: 1 at 1280×720, capped near 1080p. */
export const labelScale = (width, height) => Math.min(1.45, Math.max(1, Math.min(width / 1280, height / 720)));

const STAGES = '#scene-container,#inclined-scene,#pendulum-scene,#newton-stage,.mechanics-scene,#wave-scene,#cwb-stage,#field-stage,#em-scene,#optics-scene,#gas-scene';

export function installPresentationFit(main, signal) {
  let frame = 0;
  const apply = () => {
    frame = 0;
    const stage = main.querySelector(STAGES);
    if (!document.body.classList.contains('presentation-mode') || !stage) { main.style.removeProperty('--fit-h'); main.style.removeProperty('--zoom'); return; }
    const zoom = labelScale(window.innerWidth, window.innerHeight);
    main.style.setProperty('--zoom', zoom.toFixed(3));
    const top = stage.getBoundingClientRect().top + window.scrollY;
    main.style.setProperty('--fit-h', `${Math.round(Math.max(260, window.innerHeight - top - 12))}px`);
    // Measure after the new height has been laid out.
    for (const svg of main.querySelectorAll('svg[viewBox]')) {
      const { width, height } = svg.getBoundingClientRect();
      if (width < 300) continue;
      const box = svg.viewBox.baseVal;
      svg.style.setProperty('--u', `${(unitsPerPixel(box.width, box.height, width, height) * (svg.classList.contains('mech-apparatus') ? 1 : zoom)).toFixed(3)}px`);
    }
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(apply); };
  window.addEventListener('resize', schedule, { signal });
  window.addEventListener('physicslab:presentationchange', event => { if (event.detail.active) window.scrollTo(0, 0); schedule(); }, { signal });
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
  observer?.observe(main);
  signal.addEventListener('abort', () => { observer?.disconnect(); cancelAnimationFrame(frame); main.style.removeProperty('--fit-h'); main.style.removeProperty('--zoom'); });
  schedule();
}
