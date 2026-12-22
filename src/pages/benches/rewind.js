/** Reset plays the experiment backwards for a moment, so the apparatus returns the way it came. The state is
 * already 0 when it starts: only the picture lags, and every frame shown is a true state of the model. */
const DURATION = 380;
export function createRewind() {
  let raf = 0;
  const rewind = {
    shown: null,
    stop() { cancelAnimationFrame(raf); rewind.shown = null; },
    run(from, draw) {
      rewind.stop();
      if (!(from > 0) || matchMedia('(prefers-reduced-motion: reduce)').matches) { draw(); return; }
      const began = performance.now();
      const step = now => {
        const left = 1 - Math.min(1, Math.max(0, now - began) / DURATION);
        rewind.shown = left > 0 ? from * left * left : null;
        draw();
        if (left > 0) raf = requestAnimationFrame(step);
      };
      step(began);
    }
  };
  return rewind;
}
