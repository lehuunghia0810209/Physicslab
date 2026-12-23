import { orbitForceDirection } from '../../core/lorentz-vectors.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/**
 * Pure visual geometry for Lorentz force mode, strictly driven by the electromagnetic model.
 * Guarantees unmistakable B, v, and F directions for both positive and negative charges.
 */
export function computeLorentzVisuals(model, state, params) {
  const charge = Number(params.charge);
  const forceDir = orbitForceDirection(state, charge);
  const dt = model.duration / 4000;
  const before = model.at(Math.max(0, state.time - dt));
  const after = model.at(Math.min(model.duration, state.time + dt));
  const vdx = after.x - before.x;
  const vdy = after.y - before.y;
  const vlen = Math.hypot(vdx, vdy);
  const velocityDir = vlen > 1e-10 ? { x: vdx / vlen, y: vdy / vlen } : null;

  const isParallel = !(state.perpendicularSpeed > 1e-9) && state.speed > 1e-9;
  const sense = isParallel ? 'parallel' : charge >= 0 ? 'ccw' : 'cw';

  // Four orbit chevrons along the circular trajectory (physics coordinates) showing rotation direction.
  const chevrons = [];
  if (state.radius > 1e-9 && Number.isFinite(state.radius) && !isParallel) {
    const sign = Math.sign(charge || 1);
    for (const phi of [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75]) {
      // x = r sin(phi), y = sign * r * (1 - cos(phi)) => tangent (cos(phi), sign * sin(phi))
      chevrons.push({
        x: state.radius * Math.sin(phi),
        y: sign * state.radius * (1 - Math.cos(phi)),
        tx: Math.cos(phi),
        ty: sign * Math.sin(phi)
      });
    }
  }

  return {
    chargeSign: charge >= 0 ? 1 : -1,
    isParallel,
    sense,
    forceDir,
    velocityDir,
    chevrons
  };
}

/**
 * Pure visual state for Faraday–Lenz induction mode, strictly driven by state.flux,
 * state.emf, and state.current from the electromagnetic model.
 */
export function computeInductionVisuals(state, params) {
  const fluxMax = params.magneticField * params.area;
  const fluxRatio = fluxMax > 1e-12 ? clamp(state.flux / fluxMax, -1, 1) : 0;
  const bIntoPage = state.flux >= 0;

  // Faraday's law: emf = -N * dPhi/dt => dPhi/dt = -emf / N
  const dFluxDt = -state.emf / params.turns;
  const dFluxMax = fluxMax * state.angularFrequency;
  const dFluxRatio = dFluxMax > 1e-12 ? clamp(dFluxDt / dFluxMax, -1, 1) : 0;
  const fluxTrend = Math.abs(dFluxRatio) < 0.03 ? 'stationary' : dFluxDt > 0 ? 'increasing' : 'decreasing';

  const iMax = params.turns * fluxMax * state.angularFrequency / params.resistance;
  const currentRatio = iMax > 1e-12 ? clamp(state.current / iMax, -1, 1) : 0;
  const flowDirection = Math.abs(currentRatio) < 0.02 ? 0 : Math.sign(state.current);
  // With normal into the page (⊗), I > 0 is clockwise ⇒ induced B is into the page (⊗).
  const inducedB = flowDirection > 0 ? 'in' : flowDirection < 0 ? 'out' : 'none';

  return {
    fluxMax,
    fluxRatio,
    bIntoPage,
    dFluxDt,
    dFluxRatio,
    fluxTrend,
    iMax,
    currentRatio,
    flowDirection,
    inducedB
  };
}


/**
 * The Lorentz path seen from the side, B pointing down the screen.
 * x is the model's x at pxPerM; depth is parallelSpeed · t on a scale that does not depend on the angle
 * (box.span px = the way travelled if v were fully along B), so α = 90° is flat and α = 0° a straight line.
 */
export function helixSideView(model, { cx, cy, span, pxPerM }) {
  const { speed, parallelSpeed, period } = model.at(0);
  const depth = speed > 0 ? span * parallelSpeed / speed : 0;
  const place = state => [cx + state.x * pxPerM, cy - depth / 2 + depth * state.time / model.duration];
  return {
    pitch: parallelSpeed * period,
    place,
    points: Array.from({ length: 121 }, (_, i) => place(model.at(model.duration * i / 120)))
  };
}
