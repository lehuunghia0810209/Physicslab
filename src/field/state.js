// One state for all three modes of PhysicsLab Field. The stage and the panels only read it; numbers come from src/core/field.
import { electricField, electricPotential, magneticField, helmholtzAmpereTurns, E_CHARGE, U_MASS, E_MASS } from '../core/field/sources.js';
import { createFlight, forces, kineticEnergy, uniformPrediction, measureOrbit, length } from '../core/field/particle.js';
import { PRESETS } from './presets.js';

export const SPECIES = {
  proton: { label: 'H⁺', name: 'Proton', q: 1, m: 1.00728 * U_MASS },
  hydride: { label: 'H⁻', name: 'Ion H⁻', q: -1, m: 1.00837 * U_MASS },
  deuteron: { label: 'D⁺', name: 'Đơteri', q: 1, m: 2.01355 * U_MASS },
  alpha: { label: 'He²⁺', name: 'Hạt α', q: 2, m: 4.00151 * U_MASS },
  neutron: { label: 'n', name: 'Nơtron', q: 0, m: 1.00866 * U_MASS },
  electron: { label: 'e⁻', name: 'Electron', q: -1, m: E_MASS, light: true },
  positron: { label: 'e⁺', name: 'Pozitron', q: 1, m: E_MASS, light: true },
  custom: { label: 'Tự đặt', name: 'Hạt tự đặt', q: 1, m: 3 * U_MASS }
};
/** Slider ranges. Light particles need about a fiftieth of the field at thirty times the speed. */
export const RANGES = {
  ion: { speed: 6e5, speedStep: 1e4, B: 0.15, Bstep: 0.001, E: 20000, Estep: 100, slow: 0.25e-6 },
  light: { speed: 1.2e7, speedStep: 1e5, B: 0.003, Bstep: 0.00002, E: 5000, Estep: 50, slow: 7e-9 }
};
export const rangeOf = beam => RANGES[SPECIES[beam.species].light ? 'light' : 'ion'];
export const BULB = 0.12;
export const PLATE_HALF = 0.08;
export const COIL_RADIUS = 0.16;
export const LIMITS = { electric: [0.2, 0.2, 0.15], magnetic: [0.2, 0.2, 0.15] };
export const inChamber = p => Math.abs(p[0]) <= 0.2 && Math.abs(p[1]) <= 0.2 && Math.abs(p[2]) <= 0.15;
export const MAX_CHARGES = 6;
export const TEST_CHARGE = 1e-9;

const rad = Math.PI / 180;
export const direction = (az, el) => [Math.cos(el * rad) * Math.cos(az * rad), Math.cos(el * rad) * Math.sin(az * rad), Math.sin(el * rad)];
export function angles([x, y, z], az = 0) {
  const flat = Math.hypot(x, y);
  return { az: flat < 1e-6 ? az : Math.round(Math.atan2(y, x) / rad * 10) / 10, el: Math.round(Math.atan2(z, flat) / rad * 10) / 10 };
}
/** v₀ turned to make the angle `degrees` with B, staying in the plane that holds both. */
export function pitched(beam, degrees) {
  const b = direction(beam.baz, beam.bel), v = direction(beam.az, beam.el), k = b.reduce((s, x, i) => s + x * v[i], 0);
  let side = v.map((x, i) => x - k * b[i]), n = length(side);
  if (n < 1e-3) { const other = Math.abs(b[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], j = b.reduce((s, x, i) => s + x * other[i], 0); side = other.map((x, i) => x - j * b[i]); n = length(side); }
  return angles(b.map((x, i) => x * Math.cos(degrees * rad) + side[i] / n * Math.sin(degrees * rad)), beam.az);
}
const scaled = (d, k) => d.map(x => x * k);
const copy = value => structuredClone(value);

/** Coil field at p for the pair turned so that its axis is `axis`: turn p into the coil frame, and the result back. */
export function pairField(axis, centre) {
  const source = { type: 'helmholtz', I: 1, N: helmholtzAmpereTurns(centre, COIL_RADIUS), R: COIL_RADIUS };
  const helper = Math.abs(axis[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const u = [helper[1] * axis[2] - helper[2] * axis[1], helper[2] * axis[0] - helper[0] * axis[2], helper[0] * axis[1] - helper[1] * axis[0]], n = length(u), a = u.map(x => x / n);
  const b = [axis[1] * a[2] - axis[2] * a[1], axis[2] * a[0] - axis[0] * a[2], axis[0] * a[1] - axis[1] * a[0]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  return p => { const f = magneticField(source, [dot(p, a), dot(p, b), dot(p, axis)]); return f && a.map((x, i) => x * f[0] + b[i] * f[1] + axis[i] * f[2]); };
}

export function particleOf(beam) {
  const kind = SPECIES[beam.species];
  return { q: (beam.species === 'custom' ? beam.q ?? kind.q : kind.q) * E_CHARGE, m: beam.species === 'custom' ? beam.m ?? kind.m : kind.m };
}
export function flightSetup(beam) {
  const e = direction(beam.eaz, beam.eel), b = direction(beam.baz, beam.bel);
  return {
    ...particleOf(beam), r0: beam.r0, v0: scaled(direction(beam.az, beam.el), beam.speed),
    E: scaled(e, beam.E), B: beam.real && beam.B ? pairField(b, beam.B) : scaled(b, beam.B),
    radius: BULB, plates: beam.E ? { normal: e, half: PLATE_HALF } : null
  };
}

export function createLab(first = 'circle') {
  const listeners = new Set();
  const state = {
    mode: 'discover', chamber: 'particle', preset: null, charges: [], source: null, beam: null, selected: null,
    probes: { electric: [0.09, 0, 0.04], magnetic: [0.1, 0, 0.05] }, testSign: 1, slices: { electric: { plane: 'xz', offset: 0 }, magnetic: { plane: 'xz', offset: 0 } },
    layers: { lines: true, arrows: false, vectors: true, slice: false, parts: false, labels: true, track: true, forces: true, measure: null }, density: 1,
    playing: false, rate: 1, kept: null, pinned: false, view: null, marked: { electric: null, magnetic: null, particle: null }
  };
  const last = { electric: 'dipole', magnetic: 'magnet', particle: 'circle' };
  let ids = 0;
  const lab = { state, flight: null, open, chamber, change, tick, launch, pause, step, rewind, keep, forget, mark, recall, measuring, readings, subscribe };
  function emit(what) { for (const fn of listeners) fn(what); }
  function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }

  function open(id, view) {
    const preset = PRESETS[id];
    if (!preset) return false;
    state.preset = last[preset.chamber] = id; state.chamber = preset.chamber; state.selected = null; state.playing = false; state.view = view || preset.view || 'home'; state.marked[preset.chamber] = null;
    if (preset.charges) state.charges = preset.charges.map(c => ({ ...copy(c), id: `q${++ids}` }));
    if (preset.source) state.source = copy(preset.source);
    if (preset.probe) { state.probes[preset.chamber] = [...preset.probe]; state.slices[preset.chamber] = { ...preset.slice }; }
    if (preset.beam) {
      state.beam = copy(preset.beam); state.kept = null; state.pinned = false;
      lab.flight = createFlight(flightSetup(state.beam));
      if (preset.compare) {
        const beam = { ...state.beam, ...preset.compare }, run = createFlight(flightSetup(beam));
        run.advance(uniformPrediction(run.setup)?.period ?? 2e-6);
        state.kept = { samples: run.samples, setup: run.setup, beam }; state.pinned = true;
      }
    }
    emit('open');
    return true;
  }
  /** Going back to a chamber finds it as it was left. */
  function chamber(id) {
    if (id === state.chamber) return;
    if (id === 'particle' ? state.beam : id === 'electric' ? state.charges.length : state.source) {
      state.playing = false; state.chamber = id; state.preset = last[id]; state.selected = null; state.view = PRESETS[last[id]].view || 'home'; emit('open');
    } else open(last[id]);
  }
  /** change('beam', { B: 0.05 }) merges into that part of the state; a changed launch starts again from the launcher. */
  function change(part, patch) {
    const target = state[part];
    if (target && typeof target === 'object' && !Array.isArray(target)) Object.assign(target, patch); else state[part] = patch;
    if (part === 'beam') {
      const flown = lab.flight;
      if (!state.pinned && flown.samples.length > 60) state.kept = { samples: flown.samples, setup: flown.setup, beam: lab.flown };
      lab.flight = createFlight(flightSetup(state.beam));
    }
    emit(part);
  }
  function launch() { if (lab.flight.ended) lab.flight.reset(); state.playing = true; lab.flown = copy(state.beam); emit('run'); }
  function pause() { state.playing = false; emit('run'); }
  function rewind() { state.playing = false; lab.flight.reset(); emit('run'); }
  function step() { state.playing = false; lab.flown = copy(state.beam); if (lab.flight.ended) lab.flight.reset(); lab.flight.advance(rangeOf(state.beam).slow / 5); emit('run'); }
  function keep() { if (lab.flight.samples.length < 2) return; state.kept = { samples: lab.flight.samples.slice(), setup: lab.flight.setup, beam: copy(state.beam) }; state.pinned = true; emit('run'); }
  function forget() { state.kept = null; state.pinned = false; emit('run'); }
  /** Hold `run` as run A of this chamber, with what the scene and the graph need to draw it again. null lets it go. */
  function mark(run) {
    const where = state.chamber;
    state.marked[where] = run && { run, source: copy(state.source), charges: copy(state.charges), probe: [...(state.probes[where] || [])], testSign: state.testSign, beam: copy(state.beam) };
    if (where === 'particle') { if (!run) return forget(); state.kept = { samples: lab.flight.samples.slice(), setup: lab.flight.setup, beam: copy(state.beam) }; state.pinned = true; }
    emit('marked');
  }
  /** Put every setting back to run A, so that one of them can be changed alone. */
  function recall() {
    const where = state.chamber, a = state.marked[where]; if (!a) return;
    state.playing = false;
    if (where === 'particle') { state.beam = copy(a.beam); lab.flight = createFlight(flightSetup(state.beam)); return emit('beam'); }
    state.probes[where] = [...a.probe]; if (where === 'electric') { state.charges = copy(a.charges); state.testSign = a.testSign; } else state.source = copy(a.source);
    emit(where === 'electric' ? 'charges' : 'source');
  }
  function measuring() { return state.layers.measure ?? state.mode === 'investigate'; }
  function tick(seconds) {
    if (!state.playing || state.chamber !== 'particle') return false;
    lab.flight.advance(seconds * rangeOf(state.beam).slow * state.rate);
    if (lab.flight.ended) { state.playing = false; emit('run'); }
    return true;
  }
  function readings() {
    const { chamber: where } = state;
    if (where === 'electric') {
      const p = state.probes.electric, E = electricField(state.charges, p), q0 = state.testSign * TEST_CHARGE;
      return { p, E, size: E && length(E), V: electricPotential(state.charges, p), q0, F: E && scaled(E, q0), parts: state.charges.map(c => electricField([c], p)) };
    }
    if (where === 'magnetic') { const p = state.probes.magnetic, B = magneticField(state.source, p); return { p, B, size: B && length(B) }; }
    const { flight } = lab, { setup } = flight, s = flight.state, central = scaled(direction(state.beam.baz, state.beam.bel), state.beam.B);
    const K = kineticEnergy(setup.m, s.v), K0 = kineticEnergy(setup.m, setup.v0), work = setup.q * setup.E.reduce((sum, x, i) => sum + x * (s.r[i] - setup.r0[i]), 0);
    return {
      ...s, speed: length(s.v), K, K0, work, forces: forces(setup, s), ended: flight.ended, prediction: uniformPrediction(setup),
      angle0: uniformPrediction({ ...setup, E: null, B: scaled(direction(state.beam.baz, state.beam.bel), 1), v0: direction(state.beam.az, state.beam.el) }).angle * 180 / Math.PI, orbit: state.beam.E ? null : measureOrbit(flight.samples, central), voltage: state.beam.E * 2 * PLATE_HALF
    };
  }
  lab.flown = null;
  open(first);
  return lab;
}
