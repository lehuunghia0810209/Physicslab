/** Where a 3D scene gets its state from. A source only reads the running experiment and turns its own controls:
 * the physics, the clock and the saved data stay with the simulation or the bench.
 *   read()          { p: parameters, t: time, m: measurements|null, playing, rate, extra }
 *   set(key, value) change one quantity the way the page's own control does
 *   play(), rewind(), seek(t, duration), control(key) → the page's input element, or null
 */
const PREFIXES = ['', 'param-', 'wave-', 'optics-', 'gas-', 'em-param-', 'em-'];
const ALIAS = { v0: 'v0', speedOfWave: 'medium-speed' };

/** Write a value into a page control and announce it, as the situation buttons do. */
export function turn(input, value) {
  const low = input.min === '' ? -Infinity : Number(input.min), high = input.max === '' ? Infinity : Number(input.max), step = Number(input.step) || 0;
  let x = Math.max(low, Math.min(high, value));
  if (step) x = Math.min(high, Number(((Number.isFinite(low) ? low : 0) + Math.round((x - (Number.isFinite(low) ? low : 0)) / step) * step).toFixed(6)));
  if (typeof value === 'string') x = value;   // a select with named options (pulse, free end) has no number to round
  if (input.value === String(x) || Number(input.value) === x) return false;
  input.value = String(x);
  input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

export function simulationSource(main, context) {
  const find = key => { for (const prefix of PREFIXES) { const node = main.querySelector(`#${CSS.escape(prefix + (ALIAS[key] || key))}`); if (node?.matches('input,select')) return node; } return null; };
  const active = () => context.activeSimulation?.() || null, play = () => main.querySelector('#play');
  return {
    read() { const a = active(); return a && { p: a.parameters, t: a.state.time, playing: !!a.state.playing, rate: a.state.rate || 1, m: a.measurements, extra: a.scene || {} }; },
    set(key, value) { const direct = active()?.scene?.set?.[key]; if (direct) direct(value); else { const input = find(key); if (input) turn(input, value); } },
    control: find,
    slow: () => main.querySelector('#speed, #playback-rate, #rate'),
    get timed() { return !!play(); },
    play() { play()?.click(); },
    rewind() { this.seek(0, 1); },
    seek(t, duration) { const s = main.querySelector('#scrubber'); if (s) { s.value = String(Math.round(t / duration * 1000)); s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); } }
  };
}

/** A Laboratory bench hands over { read, set, play, rewind, seek }; the sliders are the page's own. */
export function benchSource(bench, main) {
  return { timed: true, ...bench, slow: () => main.querySelector('[data-lab16-slow]'), control: key => main.querySelector(`[data-generic-parameter="${CSS.escape(key)}"]`) };
}
