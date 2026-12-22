/** Four distinct mechanics benches: Newton (ticker-tape track), Friction (contact close-up),
 * Work-Energy (aligned F-s area and paired energy columns), and Collision (air track + momentum ledger). */
import { createNewtonMotion } from '../../core/newton.js';
import { createFrictionMotion } from '../../core/friction.js';
import { createWorkEnergyMotion } from '../../core/work-energy.js';
import { createCollision } from '../../core/momentum.js';
import { collisionCartCentres } from '../../core/lab-workbench-model.js';
import { drawSprite } from '../apparatus-sprites.js';
import { W, H, vi, clamp, line, label, box, dot, arrow, ruler, cart, graph } from './bench-kit.js';
import { motionCues } from './motion-cues.js';

const isDark = P => parseInt(P.bg.slice(1, 3), 16) < 128;

/** Clean rounded upper bound for graph axes (1, 2, 2.5, 5, 10 × 10^k). */
function niceCeiling(value, floor = 1) {
  const raw = Math.max(floor, Number(value) || floor);
  const decade = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 1.5, 2, 2.5, 4, 5, 8, 10].find(k => k * decade >= raw * (1 - 1e-9)) || 10;
  return Number((step * decade).toPrecision(6));
}

/** Formats joules cleanly so big energies stay compact inside narrow margins. */
const fmtJ = v => vi(v, Math.abs(v) >= 100 ? 0 : 1);

/** Spring dynamometer scale bar (3 px/N for 0..80 N) positioned cleanly above the force arrow at y=330. */
function drawDynamometer(c, P, originX, force, yTop = 268) {
  const dark = isDark(P);
  const w = 240, h = 30;
  const barFill = dark ? '#1f3640' : '#f8fafb';
  const barStroke = dark ? '#587582' : '#7b8f97';
  const tickColor = dark ? '#bfd2d8' : '#253d47';
  const clampedX = Math.min(originX, W - w - 18);

  box(c, clampedX - 4, yTop, w + 8, h, 6, barFill, barStroke, 1.5);
  // Subtle spring tension band inside the scale showing the live pull reading.
  if (force > 0.2) {
    c.save();
    c.globalAlpha = dark ? 0.26 : 0.2;
    box(c, clampedX, yTop + 2, clamp(force * 3, 0, w), h - 4, 4, P.force, null);
    c.restore();
  }
  for (let n = 0; n <= 80; n += 5) {
    const tx = clampedX + n * 3;
    const major = n % 20 === 0;
    const mid = n % 10 === 0;
    line(c, tx, yTop + h, tx, yTop + h - (major ? 9 : mid ? 6 : 4), tickColor, major ? 1.6 : 1);
    if (major) label(c, tx, yTop + 17, String(n), tickColor, 14, 'center', 650);
  }
  const tipX = clampedX + clamp(force, 0, 80) * 3;
  // Pointer triangle along the bottom rim pointing down to the arrow tip.
  c.beginPath();
  c.moveTo(tipX, yTop + h + 1);
  c.lineTo(tipX - 5, yTop + h - 7);
  c.lineTo(tipX + 5, yTop + h - 7);
  c.closePath();
  c.fillStyle = P.force;
  c.fill();

  return { barLeft: clampedX, pointerX: tipX };
}

/** 3D-extruded aluminium dynamics track seen slightly from above (top surface + front channel). */
function drawAluminiumTrack(c, P, x1, x2, topY) {
  const dark = isDark(P);
  const backY = topY - 14;
  const frontY = topY + 6;
  const faceH = 22;

  // Support feet resting on the bench surface.
  for (const fx of [x1 + 36, x2 - 64]) {
    box(c, fx, frontY + faceH, 28, 10, 3, dark ? '#2a3d47' : '#7b8c94', P.metalDark, 1);
  }

  // Top surface trapezoid (slightly narrower at the back for shallow perspective).
  c.beginPath();
  c.moveTo(x1 + 12, backY);
  c.lineTo(x2 - 12, backY);
  c.lineTo(x2, frontY);
  c.lineTo(x1, frontY);
  c.closePath();
  const topGrad = c.createLinearGradient(0, backY, 0, frontY);
  topGrad.addColorStop(0, dark ? '#4b616c' : '#ced9dd');
  topGrad.addColorStop(1, dark ? '#67808c' : '#e4ecee');
  c.fillStyle = topGrad;
  c.fill();
  c.strokeStyle = P.metalDark;
  c.lineWidth = 1.5;
  c.stroke();

  // Wheel guide grooves on the top surface.
  line(c, x1 + 14, topY - 6, x2 - 14, topY - 6, dark ? '#364a54' : '#9eb0b7', 1.5);
  line(c, x1 + 6, topY + 1, x2 - 6, topY + 1, dark ? '#364a54' : '#9eb0b7', 1.5);

  // Front extruded aluminium face with T-slot groove.
  const faceGrad = c.createLinearGradient(0, frontY, 0, frontY + faceH);
  faceGrad.addColorStop(0, dark ? '#58707c' : '#bccad0');
  faceGrad.addColorStop(0.5, dark ? '#3c505a' : '#9fb0b8');
  faceGrad.addColorStop(1, dark ? '#2c3d46' : '#8598a1');
  c.fillStyle = faceGrad;
  c.fillRect(x1, frontY, x2 - x1, faceH);
  c.strokeStyle = P.metalDark;
  c.lineWidth = 1.5;
  c.strokeRect(x1, frontY, x2 - x1, faceH);

  // Horizontal T-slot channel along front face.
  c.fillStyle = dark ? '#203038' : '#6f828b';
  c.fillRect(x1 + 10, frontY + 8, x2 - x1 - 20, 6);

  // End-stop bumpers.
  box(c, x1 - 4, backY + 2, 12, frontY + faceH - backY - 2, 3, dark ? '#324852' : '#586c75', P.metalDark, 1.5);
  box(c, x2 - 8, backY + 2, 12, frontY + faceH - backY - 2, 3, dark ? '#324852' : '#586c75', P.metalDark, 1.5);
}

/** Dynamics cart with slotted mass plates stacked on its deck; front hook sits at x + 56. */
function drawNewtonCart(c, P, x, wheelY, mass) {
  const dark = isDark(P);
  // Total apparatus spans [x - 74, x + 56] (130 px wide) so the towing hook aligns with x0 + 56 = 321.
  const bodyLeft = x - 64;
  const bodyW = 120;
  const bodyH = 48;
  const bodyTop = wheelY - 12 - bodyH;

  // Rear ticker-tape clamp bracket on the left tail.
  box(c, bodyLeft - 10, bodyTop + 18, 12, 20, 3, dark ? '#516974' : '#738790', P.metalDark, 1.5);
  dot(c, bodyLeft - 5, bodyTop + 28, 3, P.ink);

  // Front towing hook ring at (x + 56, 330).
  c.beginPath();
  c.arc(x + 56, 330, 5.5, -Math.PI * 0.6, Math.PI * 0.6);
  c.strokeStyle = P.metalDark;
  c.lineWidth = 2.5;
  c.stroke();

  // Slotted brass/steel mass plates stacked neatly in 1 or 2 columns so 1..20 kg stays compact.
  const totalPlates = clamp(Math.round(mass / 2), 1, 10);
  const leftCount = Math.min(totalPlates, 5);
  const rightCount = Math.max(0, totalPlates - 5);
  const plateW = 42, plateH = 5.5;
  const plateFill = dark ? '#c49d56' : '#b88b3a';
  const plateEdge = dark ? '#7e612d' : '#7c5b20';
  const drawStack = (cx, count) => {
    if (!count) return;
    // Vertical alignment pin.
    line(c, cx, bodyTop, cx, bodyTop - count * (plateH + 1) - 4, P.metalDark, 2.5);
    for (let i = 0; i < count; i++) {
      const py = bodyTop - (i + 1) * (plateH + 1);
      box(c, cx - plateW / 2, py, plateW, plateH, 2, plateFill, plateEdge, 1);
    }
  };
  if (rightCount > 0) {
    drawStack(x - 28, leftCount);
    drawStack(x + 20, rightCount);
  } else {
    drawStack(x - 4, leftCount);
  }

  // Cart chassis (sprite with crisp custom vector fallback).
  const spriteOk = drawSprite(c, 'cart-teal', bodyLeft - 2, bodyTop - 8, bodyW + 4, bodyH + 22);
  if (!spriteOk) {
    box(c, bodyLeft, bodyTop, bodyW, bodyH, 10, dark ? '#1d7a6c' : '#187c6c', dark ? '#4cc3ae' : '#0f574b', 2);
    // Recessed side panel for crisp mass readout.
    box(c, bodyLeft + 10, bodyTop + 8, bodyW - 20, bodyH - 16, 6, dark ? '#134d45' : '#115d51', null);
    for (const wx of [x - 36, x + 28]) {
      dot(c, wx, wheelY - 8, 12, dark ? '#8ba2ad' : '#9fb3bc', dark ? '#102129' : '#2c414b', 2.5);
      dot(c, wx, wheelY - 8, 4, dark ? '#20333c' : '#4a6069');
    }
  } else {
    // High-contrast nameplate over sprite so mass is always >= 7:1 contrast.
    box(c, x - 38, bodyTop + 12, 68, 24, 6, 'rgba(13, 39, 44, 0.82)', null);
  }
  label(c, x - 4, bodyTop + 30, `${vi(mass, 1)} kg`, '#ffffff', 15, 'center', 700);
}

/** Chooses a ticker-tape dot interval so consecutive dots never merge (first step >= 7.5 px). */
function chooseTickerInterval(model, ppm) {
  const candidates = [0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.8, 1, 1.5, 2];
  const a = Math.abs(model.acceleration);
  if (a <= 1e-9) return 0.1;
  for (const dt of candidates) {
    const firstStepPx = 0.5 * a * dt * dt * ppm;
    const count = model.duration / dt;
    if (firstStepPx >= 7.5 && count <= 11) return dt;
  }
  return 2;
}

export function drawNewton(c, P, { setup, time }) {
  const dark = isDark(P);
  const model = createNewtonMotion(setup);
  const span = 380;
  const x0 = 265;
  const cue = motionCues(model, time, { x0, span, maxVelocityPx: 110 });
  const { state, x, ppm } = cue;

  // Laboratory wall & bench top background.
  c.fillStyle = dark ? '#10212a' : '#eef3f4';
  c.fillRect(0, 0, W, 404);
  c.fillStyle = dark ? '#182c36' : '#dde6e8';
  c.fillRect(0, 404, W, H - 404);
  line(c, 0, 404, W, 404, dark ? '#2c4754' : '#becdd1', 2);

  // Clean bench heading (stays left of the x>690, y<48 badge zone).
  label(c, 28, 36, 'Máng nhôm & băng giấy chấm giờ', P.ink, 16, 'left', 700);
  label(c, 28, 60, `m = ${vi(setup.mass, 1)} kg · F kéo = ${vi(setup.force, 0)} N · μ = ${vi(setup.friction, 2)} · g = ${vi(setup.gravity, 2)} m/s²`, P.muted, 14, 'left', 550);

  // Subtle photogate arches at start (x0) and track end (x0 + span) behind the track.
  const trackTopY = 366;
  for (const gx of [x0, x0 + span]) {
    box(c, gx - 5, 316, 10, 40, 3, dark ? '#273c46' : '#a7b7be', P.metalDark, 1);
    dot(c, gx, 323, 2.5, gx === x0 ? P.accent : P.muted);
  }

  // Live v-t graph in top-right (strictly below y=48 HTML badge).
  const endState = model.at(model.duration);
  const vMax = niceCeiling(Math.max(2, Math.abs(endState.velocity) * 1.18), 2);
  const vSeries = state.t > 1e-4
    ? [{ points: [[0, 0], [state.t, Math.max(0, state.velocity)]], color: P.velocity, width: 3.5 }]
    : [];
  if (model.moving) {
    // Faint dashed slope projection for the full run so slope = a is immediately legible.
    vSeries.unshift({ points: [[0, 0], [model.duration, Math.max(0, endState.velocity)]], color: P.edge, width: 1.5, dash: [4, 4] });
  }
  const gPlot = graph(c, P, {
    x: 610, y: 54, w: 326, h: 150,
    title: 'Đồ thị v – t',
    xMax: Math.max(0.5, model.duration),
    yMin: 0,
    yMax: vMax,
    xLabel: 't (s)',
    yLabel: 'v (m/s)',
    series: vSeries,
    now: [state.t, Math.max(0, state.velocity)]
  });
  // Peak y-axis scale label & live slope note inside graph panel.
  label(c, 650, 106, vi(vMax, 1), P.muted, 14, 'right', 600);
  label(c, 922, 77, `độ dốc a = ${vi(state.acceleration, 2)} m/s²`, P.accel, 14, 'right', 700);
  if (model.moving && state.t > model.duration * 0.15) {
    // Draw tiny rise/run slope triangle at the midpoint of the drawn segment.
    const tMid = state.t * 0.55;
    const vMid = Math.max(0, model.at(tMid).velocity);
    const xA = gPlot.px(tMid * 0.45), yA = gPlot.py(vMid * 0.45);
    const xB = gPlot.px(tMid), yB = gPlot.py(vMid);
    if (xB - xA > 14 && yA - yB > 10) {
      line(c, xA, yA, xB, yA, P.accel, 1.5, [3, 3]);
      line(c, xB, yA, xB, yB, P.accel, 1.5, [3, 3]);
    }
  }

  // Aluminium track & cart.
  drawAluminiumTrack(c, P, 40, 922, trackTopY);
  drawNewtonCart(c, P, x, trackTopY, setup.mass);

  // Velocity vector above cart when moving.
  if (Math.abs(cue.velocityPx) >= 3) {
    const vx = clamp(x + cue.velocityPx, 40, 920);
    line(c, x, 232, x, 268, P.velocity, 1.5, [3, 4]);
    arrow(c, x, 232, vx, 232, P.velocity, 4);
    const vLabelX = clamp((x + vx) / 2, 100, 860);
    label(c, vLabelX, 220, `v = ${vi(state.velocity, 2)} m/s`, P.velocity, 14, 'center', 700);
  }

  // Dynamometer & applied pull force arrow at exact 3 px/N (origin x+56 -> 321 at t=0, tip at 321+3F).
  const forceOrigin = x + 56;
  const forceLen = setup.force * 3;
  const forceTip = forceOrigin + forceLen;
  const { pointerX } = drawDynamometer(c, P, forceOrigin, setup.force, 268);
  if (forceLen >= 2) {
    line(c, pointerX, 298, forceTip, 330, P.force, 1.5, [3, 4]);
    arrow(c, forceOrigin, 330, forceTip, 330, P.force, 5);
  }
  const fLabelX = clamp(forceLen > 24 ? (forceOrigin + forceTip) / 2 : forceOrigin + 36, 120, 890);
  label(c, fLabelX, 258, `F = ${vi(setup.force, 0)} N`, P.force, 15, 'center', 700);

  // Opposite friction vector along the track contact line, same exact 3 px/N scale.
  if (setup.friction > 0 && state.frictionForce > 1e-4) {
    const fricTip = x - state.frictionForce * 3;
    arrow(c, x, 368, fricTip, 368, P.friction, 4.5);
    const fricLabelX = clamp((x + fricTip) / 2, 96, 780);
    label(c, fricLabelX, 420, `Fms = ${vi(state.frictionForce, 1)} N`, P.friction, 14, 'center', 700);
  }

  // Ticker-tape strip fixed on the bench directly beneath the cart's travel [x0..x0+span].
  const tapeL = 240, tapeR = 700, tapeY = 432, tapeH = 42, tapeMidY = tapeY + tapeH / 2;
  const paperBg = dark ? '#e7e1d2' : '#fbf8ef';
  const paperEdge = dark ? '#9a9382' : '#c7bfa9';
  const inkDot = '#16252d';

  box(c, tapeL, tapeY, tapeR - tapeL, tapeH, 3, paperBg, paperEdge, 1.5);
  // Masking-tape tabs holding the paper strip flat on the bench.
  c.save();
  c.globalAlpha = 0.72;
  box(c, tapeL - 8, tapeY + 9, 16, 24, 2, dark ? '#b8a87e' : '#e6d8ad', paperEdge, 1);
  box(c, tapeR - 8, tapeY + 9, 16, 24, 2, dark ? '#b8a87e' : '#e6d8ad', paperEdge, 1);
  c.restore();

  // Start reference mark on the paper tape.
  line(c, x0, tapeY + 4, x0, tapeY + tapeH - 4, '#94a2a8', 1, [2, 3]);

  const dt = chooseTickerInterval(model, ppm);
  label(c, 28, 449, 'Băng giấy chấm giờ', P.ink, 14, 'left', 700);
  label(c, 28, 469, `Δt = ${vi(dt, 2)} s / chấm`, P.muted, 14, 'left', 600);

  if (!model.moving) {
    dot(c, x0, tapeMidY, 4.2, inkDot);
    label(c, x0 + 18, tapeMidY + 5, 'ΣF = 0: xe đứng yên (chỉ có 1 chấm)', inkDot, 14, 'left', 650);
    label(c, 718, 449, 'Cân bằng lực', P.muted, 14, 'left', 700);
    label(c, 718, 469, 'Không đổi vận tốc', P.muted, 14, 'left', 600);
  } else {
    const dotXs = [];
    for (let k = 0; k * dt <= state.t + 1e-9; k++) {
      const ds = model.at(k * dt);
      const dx = x0 + ds.position * ppm;
      if (dx <= tapeR - 8) dotXs.push(dx);
    }
    for (const dx of dotXs) {
      dot(c, dx, tapeMidY, 3.4, inkDot);
    }
    // Highlight the latest printed interval so growing spacing pops immediately.
    if (dotXs.length >= 2) {
      const prev = dotXs[dotXs.length - 2], last = dotXs[dotXs.length - 1];
      line(c, prev, tapeMidY + 12, last, tapeMidY + 12, P.accel, 2);
      line(c, prev, tapeMidY + 9, prev, tapeMidY + 15, P.accel, 1.5);
      line(c, last, tapeMidY + 9, last, tapeMidY + 15, P.accel, 1.5);
    }
    // Dashed drop-line from the live cart to the paper tape.
    line(c, x, trackTopY + 28, x, tapeY, P.accent, 1.5, [3, 4]);

    if (dotXs.length >= 3) {
      label(c, 718, 449, 'Khoảng chấm tăng dần', P.accent, 14, 'left', 700);
      label(c, 718, 469, '⇒ chuyển động nhanh dần', P.muted, 14, 'left', 600);
    } else {
      label(c, 718, 449, 'Sẵn sàng in chấm', P.muted, 14, 'left', 700);
      label(c, 718, 469, 'Bấm Thả xe để quan sát', P.muted, 14, 'left', 600);
    }
  }

  // Metre scale aligned 1:1 with the track and ticker tape.
  ruler(c, P, x0, 492, x0 + span, cue.range, 'm', 4);

  return {
    focus: x,
    readouts: [
      ['Hợp lực ΣF', `${vi(state.netForce, 2)} N`],
      ['Gia tốc a', `${vi(state.acceleration, 2)} m/s²`],
      ['Vận tốc v', `${vi(state.velocity, 2)} m/s`]
    ]
  };
}

/** Deterministic rough-surface height profile for the friction contact magnifier. */
function roughToothY(u) {
  return 6.5 * Math.sin(u * 0.28) + 3.2 * Math.sin(u * 0.67 + 1.1) + 1.6 * Math.cos(u * 1.15);
}

/** Round magnifier inset showing interlocking vs skating microscopic wood profiles. */
function drawContactMagnifier(c, P, cx, cy, r, { moving, staticRatio, slideOffset }) {
  const dark = isDark(P);
  const blockWood = dark ? '#8e673e' : '#c89b63';
  const blockStroke = dark ? '#c29968' : '#7b552a';
  const tableWood = dark ? '#563d25' : '#966d42';
  const tableStroke = dark ? '#876340' : '#5e4021';

  c.save();
  c.beginPath();
  c.arc(cx, cy, r - 2, 0, Math.PI * 2);
  c.clip();

  // Air gap background inside the lens.
  c.fillStyle = dark ? '#20262b' : '#f4efe6';
  c.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Upper block profile leans when static (proportional to F/Fmax) and lifts/skates when sliding.
  const leanX = moving ? 0 : staticRatio * 6;
  const liftY = moving ? -6 : 0;
  const topPhase = moving ? -slideOffset : -leanX;

  // Draw lower rough table profile (stationary in magnifier frame).
  c.beginPath();
  c.moveTo(cx - r - 4, cy + r + 4);
  for (let dx = -r - 4; dx <= r + 4; dx += 3) {
    const py = cy + 3 + roughToothY(dx);
    c.lineTo(cx + dx, py);
  }
  c.lineTo(cx + r + 4, cy + r + 4);
  c.closePath();
  c.fillStyle = tableWood;
  c.fill();
  c.strokeStyle = tableStroke;
  c.lineWidth = 2;
  c.stroke();

  // Draw upper rough block profile.
  c.beginPath();
  c.moveTo(cx - r - 4, cy - r - 4);
  for (let dx = -r - 4; dx <= r + 4; dx += 3) {
    const py = cy - 3 + liftY + roughToothY(dx + topPhase);
    c.lineTo(cx + dx, py);
  }
  c.lineTo(cx + r + 4, cy - r - 4);
  c.closePath();
  c.fillStyle = blockWood;
  c.fill();
  c.strokeStyle = blockStroke;
  c.lineWidth = 2;
  c.stroke();

  // Subtle shear stress ticks at interlocking crests when static under pull, or motion streaks when sliding.
  if (!moving && staticRatio > 0.05) {
    for (let dx = -44; dx <= 44; dx += 22) {
      const py = cy + roughToothY(dx);
      arrow(c, cx + dx + 8, py, cx + dx - 4 - staticRatio * 8, py, P.friction, 2.5);
    }
  } else if (moving) {
    for (let dx = -42; dx <= 38; dx += 28) {
      line(c, cx + dx, cy - 16, cx + dx + 14, cy - 16, P.force, 2);
    }
  }

  // Subtle glass reflection arc at top-left of lens.
  c.beginPath();
  c.arc(cx, cy, r - 8, -Math.PI * 0.82, -Math.PI * 0.45);
  c.strokeStyle = dark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.55)';
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.stroke();
  c.restore();

  // Brushed metal lens bezel.
  dot(c, cx, cy, r, null, P.metalDark, 4);
  dot(c, cx, cy, r - 3, null, P.metal, 1.5);
}

/** Custom Fms-vs-F graph with 14px+ typography showing static 45° ramp, threshold drop, kinetic plateau, and live point. */
function drawFrictionGraph(c, P, { x, y, w, h, fMax, fKinetic, force, frictionMag, moving }) {
  box(c, x, y, w, h, 12, P.panel, P.edge, 1.5);
  label(c, x + 14, y + 23, 'Đồ thị lực ma sát theo lực kéo (Fms – F)', P.ink, 14, 'left', 700);

  const x0 = x + 56, x1 = x + w - 20;
  const y0 = y + h - 32, y1 = y + 48;
  const xMax = 80;
  const yMax = niceCeiling(Math.min(80, Math.max(15, fMax * 1.28, frictionMag * 1.25)), 15);
  const px = v => x0 + (x1 - x0) * clamp(v / xMax, 0, 1);
  const py = v => y0 - (y0 - y1) * clamp(v / yMax, 0, 1);

  // Subtle horizontal guide lines.
  line(c, x0, y1, x1, y1, P.edge, 1, [3, 4]);
  line(c, x0, (y0 + y1) / 2, x1, (y0 + y1) / 2, P.edge, 1, [3, 4]);

  // Axes.
  line(c, x0, y0, x0, y1 - 8, P.metalDark, 1.8);
  line(c, x0, y0, x1 + 6, y0, P.metalDark, 1.8);
  label(c, x0 - 8, y1 + 5, vi(yMax, 0), P.muted, 14, 'right', 600);
  label(c, x0 - 8, y0 + 5, '0', P.muted, 14, 'right', 600);
  label(c, x1, y0 + 22, 'F kéo (N)', P.muted, 14, 'right', 600);
  label(c, x0 + 6, y1 - 6, 'Fms (N)', P.muted, 14, 'left', 600);

  // Theoretical Coulomb friction curve: linear static ramp up to Fmax, drop to Fk, flat kinetic plateau.
  if (fMax <= xMax) {
    const tx = px(fMax), tyPeak = py(fMax), tyKin = py(fKinetic);
    // Static segment (45° in N-space).
    line(c, x0, y0, tx, tyPeak, P.accent, 3.5);
    // Vertical drop at threshold.
    line(c, tx, tyPeak, tx, tyKin, P.muted, 2, [4, 3]);
    // Kinetic plateau.
    line(c, tx, tyKin, x1, tyKin, P.friction, 3.5);
    // Threshold marker.
    line(c, tx, y0, tx, tyPeak, P.muted, 1, [3, 4]);
    dot(c, tx, tyPeak, 4.5, P.accent, P.panel, 1.5);
    const labelSide = tx > x1 - 135 ? 'right' : 'left';
    const labelOffset = labelSide === 'right' ? -8 : 8;
    label(c, tx + labelOffset, Math.max(y1 + 14, tyPeak - 8), `Fmax = ${vi(fMax, 1)} N`, P.ink, 14, labelSide, 650);
    if (x1 - tx > 115) {
      const kinY = tyKin < y0 - 26 ? tyKin + 18 : tyKin - 8;
      label(c, x1 - 4, kinY, `F trượt = ${vi(fKinetic, 1)} N`, P.friction, 14, 'right', 650);
    }
  } else {
    // Threshold exceeds the 80 N slider range: show the static ramp across 0..80 N.
    line(c, x0, y0, px(xMax), py(Math.min(xMax, yMax)), P.accent, 3.5);
    label(c, x1 - 4, y1 + 18, `Ngưỡng ${vi(fMax, 0)} N > 80 N`, P.muted, 14, 'right', 600);
  }

  // Live operating point.
  const lx = px(force), ly = py(frictionMag);
  line(c, lx, y0, lx, ly, P.force, 1.5, [3, 3]);
  line(c, x0, ly, lx, ly, moving ? P.friction : P.accent, 1.5, [3, 3]);
  dot(c, lx, ly, 6.5, moving ? P.friction : P.accent, P.panel, 2);
}

export function drawFriction(c, P, { setup, time }) {
  const dark = isDark(P);
  const model = createFrictionMotion(setup);
  const state = model.at(Math.min(time, model.duration));
  const fMax = model.staticFrictionLimit;
  const fKinetic = setup.kineticCoefficient * model.normalForce;
  const frictionMag = Math.abs(model.frictionForce);
  const staticRatio = fMax > 1e-6 ? clamp(setup.force / fMax, 0, 1) : 0;

  // Warm studio backdrop (clearly distinct from Newton's cool aluminium bench).
  c.fillStyle = dark ? '#1c1a17' : '#f6f2ea';
  c.fillRect(0, 0, W, 386);

  // Rough wooden table top and solid wood apron with scrolling grain when sliding.
  const tableTopY = 386;
  const grainScroll = model.moving ? (state.position * 58) % 120 : 0;
  c.fillStyle = dark ? '#5b432c' : '#cba77b';
  c.fillRect(0, tableTopY - 4, W, 16);
  c.fillStyle = dark ? '#453120' : '#b48c5f';
  c.fillRect(0, tableTopY + 12, W, H - tableTopY - 12);
  line(c, 0, tableTopY + 12, W, tableTopY + 12, dark ? '#2d1f14' : '#8d683f', 2);

  // Moving wood grain planks & micro-roughness marks on the table surface to convey speed.
  for (let gx = -120; gx < W + 120; gx += 120) {
    const sx = gx - grainScroll;
    line(c, sx, tableTopY + 26, sx + 74, tableTopY + 26, dark ? '#362618' : '#9c7549', 2);
    line(c, sx + 38, tableTopY + 48, sx + 112, tableTopY + 48, dark ? '#3a281a' : '#a17a4d', 1.5);
    line(c, sx + 12, tableTopY + 72, sx + 96, tableTopY + 72, dark ? '#362618' : '#9c7549', 2);
    // Tiny rough surface bumps along the contact edge.
    for (let k = 0; k < 6; k++) {
      const bx = sx + k * 20;
      if (bx >= 0 && bx <= W) {
        line(c, bx, tableTopY - 2, bx + 5, tableTopY - 4, dark ? '#76583b' : '#9f794d', 1.5);
      }
    }
  }

  // Title and horizontal status banner (top-left, clear of x>690, y<48).
  label(c, 28, 36, 'Khảo sát lực ma sát trên mặt gỗ', P.ink, 16, 'left', 700);
  const statusBg = model.moving
    ? (dark ? '#3d241b' : '#fdeee8')
    : (dark ? '#17352f' : '#e6f5f1');
  const statusBorder = model.moving ? P.friction : P.accent;
  box(c, 28, 48, 480, 34, 8, statusBg, statusBorder, 1.5);
  label(
    c, 42, 70,
    model.moving ? (time > 0 ? 'Đang trượt: ma sát trượt' : 'F vượt ngưỡng trượt: kéo là vật trượt') : 'Đứng yên: lực ma sát nghỉ cân bằng lực kéo',
    model.moving ? P.friction : P.accent,
    14.5, 'left', 700
  );

  // Block slides smoothly rightward while camera-following grain carries long travel.
  const blockW = 200, blockH = 100;
  const blockShift = model.moving ? clamp(state.position * 22, 0, 140) : 0;
  const blockRight = 321 + blockShift;
  const blockLeft = blockRight - blockW;
  const blockTop = tableTopY - blockH;

  // Contact magnifier inset + caption.
  const magCx = 160, magCy = 178, magR = 74;
  // Curved leader line from the left contact zone up to the magnifier rim (never crosses text).
  const focusX = blockLeft + 26;
  dot(c, focusX, tableTopY, 6, null, P.accent, 2);
  c.beginPath();
  c.setLineDash([4, 4]);
  c.moveTo(focusX - 4, tableTopY - 5);
  c.quadraticCurveTo(blockLeft - 26, 330, magCx - 34, magCy + magR - 6);
  c.strokeStyle = P.accent;
  c.lineWidth = 2;
  c.stroke();
  c.setLineDash([]);

  drawContactMagnifier(c, P, magCx, magCy, magR, {
    moving: model.moving,
    staticRatio,
    slideOffset: state.position * 92
  });
  label(c, 248, 144, 'Phóng đại bề mặt tiếp xúc', P.ink, 14, 'left', 700);
  label(c, 248, 168, model.moving ? 'Các gờ trượt qua nhau' : 'Các gờ nhám móc vào nhau', P.muted, 14, 'left', 600);
  label(c, 248, 192, `μ nghỉ = ${vi(setup.staticCoefficient, 2)} · μ trượt = ${vi(setup.kineticCoefficient, 2)}`, P.muted, 14, 'left', 600);
  label(c, 248, 216, `Ngưỡng trượt Fmax = ${vi(fMax, 1)} N`, P.friction, 14, 'left', 700);

  // Main Fms-vs-F graph (top-right, larger than Newton's graph, strictly below y=48).
  drawFrictionGraph(c, P, {
    x: 524, y: 54, w: 414, h: 200,
    fMax, fKinetic,
    force: setup.force,
    frictionMag,
    moving: model.moving
  });

  // Big wooden block (200 px wide) with sprite + rich warm-wood vector fallback.
  if (!drawSprite(c, 'wood-block', blockLeft, blockTop, blockW, blockH)) {
    const wGrad = c.createLinearGradient(blockLeft, blockTop, blockLeft, blockTop + blockH);
    wGrad.addColorStop(0, dark ? '#9a7043' : '#d8ac73');
    wGrad.addColorStop(1, dark ? '#75522d' : '#b8894f');
    box(c, blockLeft, blockTop, blockW, blockH, 8, wGrad, dark ? '#4d351c' : '#7d592d', 2);
    // Subtle wood grain lines on the block face.
    for (let i = 1; i <= 4; i++) {
      const gy = blockTop + i * 20;
      line(c, blockLeft + 10, gy, blockRight - 10, gy + (i % 2 ? 3 : -2), dark ? 'rgba(42,27,12,0.35)' : 'rgba(116,78,34,0.25)', 1.5);
    }
  }
  // Brass/dark nameplate on block face for high-contrast mass label.
  box(c, blockLeft + 52, blockTop + 34, 96, 30, 6, 'rgba(26, 20, 14, 0.78)', dark ? '#c29968' : '#7b552a', 1);
  label(c, blockLeft + blockW / 2, blockTop + 54, `${vi(setup.mass, 1)} kg`, '#fff6e8', 15, 'center', 700);

  // Eye-hook mounted at right face (blockRight, 330).
  c.beginPath();
  c.arc(blockRight + 1, 330, 6, -Math.PI * 0.55, Math.PI * 0.55);
  c.strokeStyle = P.metalDark;
  c.lineWidth = 3;
  c.stroke();

  // Pull force arrow and dynamometer at y=330, 3 px/N (tip sits on grip at 321 + 3*force when t=0).
  const pullLen = setup.force * 3;
  const pullTip = blockRight + pullLen;
  const { pointerX } = drawDynamometer(c, P, blockRight, setup.force, 268);
  if (pullLen >= 2) {
    line(c, pointerX, 298, pullTip, 330, P.force, 1.5, [3, 4]);
    arrow(c, blockRight, 330, pullTip, 330, P.force, 5);
  }
  // Place F label below the grip circle (bottom 356) and above the table top (386).
  const fTextX = clamp(pullLen > 40 ? (blockRight + pullTip) / 2 : blockRight + 54, blockRight + 48, 890);
  label(c, fTextX, 376, `F = ${vi(setup.force, 0)} N`, P.force, 15, 'center', 700);

  // Friction force arrow at the contact plane pointing left, same exact 3 px/N scale.
  if (frictionMag > 1e-4) {
    const fricOrigin = blockRight - 36;
    const fricTip = fricOrigin - frictionMag * 3;
    arrow(c, fricOrigin, 392, fricTip, 392, P.friction, 5);
    const pillCx = clamp((fricOrigin + fricTip) / 2, 108, 760);
    box(c, pillCx - 74, 412, 148, 30, 8, P.panel, P.edge, 1.5);
    label(c, pillCx, 432, `Fms = ${vi(frictionMag, 1)} N`, P.friction, 14, 'center', 700);
  }

  // Bottom bench strip showing live motion quantities or threshold cue on a high-contrast panel.
  box(c, 28, 482, 904, 40, 10, P.panel, P.edge, 1.5);
  if (model.moving) {
    label(c, 46, 507, `Quãng đường trượt: s = ${vi(state.position, 2)} m`, P.ink, 14, 'left', 650);
    label(c, 390, 507, `Vận tốc: v = ${vi(state.velocity, 2)} m/s`, P.velocity, 14, 'left', 650);
    label(c, 914, 507, `Gia tốc: a = ${vi(state.acceleration, 2)} m/s²`, P.accel, 14, 'right', 700);
  } else {
    label(c, 46, 507, `Phản lực N = ${vi(model.normalForce, 1)} N`, P.muted, 14, 'left', 600);
    label(c, 914, 507, `Tăng lực kéo vượt quá ${vi(fMax, 1)} N để vật bắt đầu trượt`, P.ink, 14, 'right', 650);
  }

  return {
    readouts: [
      ['Lực kéo F', `${vi(setup.force, 1)} N`],
      ['Lực ma sát', `${vi(frictionMag, 2)} N`],
      ['Trạng thái', !model.moving ? 'Đứng yên' : time > 0 ? 'Đang trượt' : 'Sắp trượt']
    ]
  };
}

export function drawWorkEnergy(c, P, { setup, time }) {
  const dark = isDark(P);
  const model = createWorkEnergyMotion(setup);
  const state = model.at(Math.min(time, model.duration));
  const endState = model.at(model.duration);

  // Shared horizontal metre scale (1..30 m maps 185..735 px; 0 m sits at x0 = 185 - 550/29).
  const ppm = 550 / 29;
  const x0 = 185 - ppm;
  const posX = s => x0 + clamp(s, 0, 30) * ppm;
  const cartX = posX(state.position);
  const finishX = posX(setup.distance);

  // Clean drafting-lab background + solid floor slab.
  const floorY = 446;
  c.fillStyle = dark ? '#0f1f26' : '#f4f6f4';
  c.fillRect(0, 0, W, floorY);
  c.fillStyle = dark ? '#182d36' : '#dfe6e4';
  c.fillRect(0, floorY, W, H - floorY);
  line(c, 0, floorY, W, floorY, P.metalDark, 2.5);

  // Heading (stays well left of x>690, y<48).
  label(c, 28, 36, 'Công của lực là diện tích trên đồ thị F – s', P.ink, 16, 'left', 700);

  // === TOP DIAGRAM: Force vs Distance aligned 1:1 with the floor metre scale ===
  const diagL = 28, diagT = 54, diagW = 728, diagH = 214;
  const axisY = 176, topY = 84, botY = 248;
  box(c, diagL, diagT, diagW, diagH, 12, P.panel, P.edge, 1.5);

  label(c, diagL + 14, diagT + 22, 'F (N)', P.muted, 14, 'left', 700);
  label(c, diagL + diagW - 14, diagT + 22, 'Diện tích hình chữ nhật = Công (J)', P.ink, 14, 'right', 650);

  // Common vertical N-to-px scale above and below the zero axis so areas compare truthfully.
  const maxUp = Math.max(20, state.forceAlong * 1.15);
  const maxDown = Math.max(15, state.frictionForce * 1.15);
  const pxPerN = Math.min((axisY - topY) / maxUp, (botY - axisY) / maxDown);
  const upH = state.forceAlong * pxPerN;
  const downH = state.frictionForce * pxPerN;

  // Planned work rectangles up to finish flag (subtle dashed preview).
  if (upH > 1) {
    c.save();
    c.setLineDash([5, 4]);
    c.strokeStyle = P.force;
    c.globalAlpha = 0.45;
    c.lineWidth = 1.5;
    c.strokeRect(x0, axisY - upH, Math.max(0, finishX - x0), upH);
    c.restore();
  }
  if (downH > 1) {
    c.save();
    c.setLineDash([5, 4]);
    c.strokeStyle = P.friction;
    c.globalAlpha = 0.45;
    c.lineWidth = 1.5;
    c.strokeRect(x0, axisY, Math.max(0, finishX - x0), downH);
    c.restore();
  }

  // Live filled work areas growing from x0 to cartX directly above the cart.
  const travelW = Math.max(0, cartX - x0);
  if (travelW > 0.5 && upH > 0.5) {
    c.save();
    c.globalAlpha = dark ? 0.3 : 0.22;
    c.fillStyle = P.force;
    c.fillRect(x0, axisY - upH, travelW, upH);
    c.restore();
    line(c, x0, axisY - upH, cartX, axisY - upH, P.force, 3);
    line(c, cartX, axisY - upH, cartX, axisY, P.force, 2);
  }
  if (travelW > 0.5 && downH > 0.5) {
    c.save();
    c.globalAlpha = dark ? 0.3 : 0.22;
    c.fillStyle = P.friction;
    c.fillRect(x0, axisY, travelW, downH);
    c.restore();
    line(c, x0, axisY + downH, cartX, axisY + downH, P.friction, 3);
    line(c, cartX, axisY, cartX, axisY + downH, P.friction, 2);
  }

  // Diagram axes aligned at x0 (s = 0) through posX(30).
  line(c, x0, topY - 6, x0, botY + 6, P.metalDark, 1.8);
  line(c, x0, axisY, posX(30) + 10, axisY, P.metalDark, 1.8);
  label(c, x0 - 10, axisY + 5, '0', P.muted, 14, 'right', 600);
  label(c, posX(30) + 12, axisY - 8, 's (m)', P.muted, 14, 'right', 600);

  // Left-margin force and work readouts (strictly inside x = 38..154, never touching rectangles).
  label(c, 40, 114, `F∥ = ${vi(state.forceAlong, 1)} N`, P.force, 14, 'left', 700);
  label(c, 40, 136, `A kéo: ${fmtJ(state.appliedWork)} J`, P.force, 14, 'left', 600);
  label(c, 40, 212, `Fms = ${vi(state.frictionForce, 1)} N`, P.friction, 14, 'left', 700);
  label(c, 40, 234, `A ms: ${fmtJ(state.frictionWork)} J`, P.friction, 14, 'left', 600);

  // Vertical dashed alignment guides linking diagram to cart and finish flag.
  line(c, cartX, axisY, cartX, 352, P.accent, 1.5, [4, 4]);
  line(c, finishX, axisY, finishX, 304, P.force, 1.5, [4, 4]);

  // === RIGHT PANEL: Paired vertical columns "A tổng" and "ΔWđ" on a common scale ===
  const colL = 774, colT = 54, colW = 172, colH = 264;
  box(c, colL, colT, colW, colH, 12, P.panel, P.edge, 1.5);
  label(c, colL + colW / 2, colT + 24, 'A tổng = ΔWđ', P.ink, 15, 'center', 700);

  const peakJ = niceCeiling(
    Math.max(10, Math.abs(endState.netWork), Math.abs(endState.energyChange), Math.abs(state.netWork)),
    10
  );
  const negativeMode = endState.netWork < -1e-6 || state.netWork < -1e-6;
  const zeroY = negativeMode ? 128 : 268;
  const maxBarH = 132;
  const barW = 42;
  const col1X = colL + 26;
  const col2X = colL + colW - 26 - barW;

  // Baseline for zero joules.
  line(c, colL + 14, zeroY, colL + colW - 14, zeroY, P.metalDark, 1.8);
  const drawColumn = (bx, val, color, name) => {
    const hPx = clamp(val / peakJ, -1, 1) * maxBarH;
    if (Math.abs(hPx) >= 1) {
      const top = hPx >= 0 ? zeroY - hPx : zeroY;
      box(c, bx, top, barW, Math.abs(hPx), 5, color, null);
    }
    const valY = hPx >= 0 ? zeroY - Math.max(0, hPx) - 8 : zeroY + Math.abs(hPx) + 18;
    label(c, bx + barW / 2, clamp(valY, colT + 46, colT + colH - 28), `${fmtJ(val)} J`, color, 14, 'center', 700);
    label(c, bx + barW / 2, colT + colH - 12, name, P.ink, 14, 'center', 700);
    return zeroY - hPx;
  };
  const yTopA = drawColumn(col1X, state.netWork, P.accent, 'A tổng');
  const yTopK = drawColumn(col2X, state.energyChange, P.velocity, 'ΔWđ');
  if (Math.abs(state.netWork) > 0.5) {
    // Dashed level line across both bar tops visually confirming equality.
    line(c, col1X, yTopA, col2X + barW, yTopK, P.muted, 1.5, [3, 3]);
  }

  // === FLOOR, FINISH FLAG, CART & ANGLED ROPE ===
  // Traversed distance stripe along the floor.
  if (cartX - x0 > 1) {
    line(c, x0, floorY, cartX, floorY, P.accent, 6);
  }

  // Finish flag at setup.distance (grip sits cleanly at (finishX, 350); flag pennant stays above y=324).
  line(c, finishX, 304, finishX, floorY, P.force, 2.5);
  c.beginPath();
  c.moveTo(finishX, 304);
  c.lineTo(finishX + 26, 313);
  c.lineTo(finishX, 322);
  c.closePath();
  c.fillStyle = P.force;
  c.fill();
  label(c, finishX, 296, 'ĐÍCH', P.force, 14, 'center', 700);

  // Cart (110 px wide) at cartX on floorY.
  cart(c, cartX, floorY, `${vi(setup.mass, 1)} kg`, 'teal', 110);

  // Angled pulling rope and force vector (1.2 px/N clears the F–s panel even at 90° and 100 N).
  const forceScale = 1.2;
  const rad = setup.angle * Math.PI / 180;
  const hookX = cartX + 44, hookY = 396;
  const ropeLen = setup.force * forceScale;
  if (ropeLen >= 2) {
    const tipX = hookX + ropeLen * Math.cos(rad);
    const tipY = hookY - ropeLen * Math.sin(rad);
    // Horizontal reference dashed line and angle arc when angle > 0.
    if (setup.angle > 0) {
      const refLen = Math.max(36, ropeLen * Math.cos(rad));
      line(c, hookX, hookY, Math.min(W - 20, hookX + refLen), hookY, P.muted, 1.5, [3, 3]);
      c.beginPath();
      c.arc(hookX, hookY, 24, -rad, 0);
      c.strokeStyle = P.force;
      c.lineWidth = 2;
      c.stroke();
      const midA = -rad / 2;
      label(c, hookX + 34 * Math.cos(midA), hookY + 34 * Math.sin(midA) + 5, `${vi(setup.angle, 0)}°`, P.force, 14, 'left', 650);
    }
    arrow(c, hookX, hookY, tipX, tipY, P.force, 4.5);
    const lblX = clamp(tipX + 10, 40, W - 78);
    const lblY = clamp(tipY + (setup.angle > 0 ? -8 : 4), 290, 430);
    label(c, lblX, lblY, `F = ${vi(setup.force, 0)} N`, P.force, 14, 'left', 700);
  }

  // Friction arrow at wheel contact pointing backward, same scale (capped cleanly if huge).
  if (state.frictionForce > 1e-4) {
    const rawFricPx = state.frictionForce * forceScale;
    const maxLeft = Math.max(20, cartX - 24);
    const capped = rawFricPx > maxLeft;
    const fricLen = Math.min(rawFricPx, maxLeft);
    arrow(c, cartX, floorY - 4, cartX - fricLen, floorY - 4, P.friction, 4);
    if (capped) {
      label(c, 28, floorY - 14, 'Fms (không theo tỉ lệ)', P.friction, 14, 'left', 650);
    }
  }

  // Metre ruler directly beneath the floor matching 0..30 m.
  ruler(c, P, x0, 472, posX(30), 30, 'm', 6);

  // Compact speed & initial kinetic energy card at bottom-right below the floor.
  box(c, colL, 466, colW, 58, 10, P.panel, P.edge, 1.5);
  label(c, colL + 12, 490, `v = ${vi(state.velocity, 2)} m/s`, P.velocity, 14, 'left', 700);
  const w0 = 0.5 * setup.mass * setup.initialSpeed ** 2;
  label(c, colL + 12, 512, `Wđ0 = ${fmtJ(w0)} J`, P.muted, 14, 'left', 600);

  return {
    focus: cartX,
    readouts: [
      ['Quãng đường s', `${vi(state.position, 2)} m`],
      ['Công tổng A', `${vi(state.netWork, 1)} J`],
      ['Động năng Wđ', `${vi(state.kineticEnergy, 1)} J`]
    ]
  };
}

/** Triangular-section aluminium air track with machined air holes and end bumpers. */
function drawAirTrack(c, P, x1, x2, ridgeY, gliderXs) {
  const dark = isDark(P);
  const trackH = 24;

  // Support pedestals.
  for (const px of [x1 + 42, x2 - 74]) {
    box(c, px, ridgeY + trackH, 32, 10, 3, dark ? '#2a3d47' : '#7b8c94', P.metalDark, 1);
  }

  // Front sloping face of the triangular air rail.
  const railGrad = c.createLinearGradient(0, ridgeY, 0, ridgeY + trackH);
  railGrad.addColorStop(0, dark ? '#7e98a6' : '#dce5e9');
  railGrad.addColorStop(0.28, dark ? '#5a7380' : '#bac8cf');
  railGrad.addColorStop(1, dark ? '#344954' : '#8fa2ab');
  c.beginPath();
  c.moveTo(x1 + 8, ridgeY);
  c.lineTo(x2 - 8, ridgeY);
  c.lineTo(x2, ridgeY + trackH);
  c.lineTo(x1, ridgeY + trackH);
  c.closePath();
  c.fillStyle = railGrad;
  c.fill();
  c.strokeStyle = P.metalDark;
  c.lineWidth = 1.5;
  c.stroke();

  // Sharp top ridge highlight.
  line(c, x1 + 8, ridgeY + 1, x2 - 8, ridgeY + 1, dark ? '#b8cfd9' : '#ffffff', 2);

  // Machined air holes along the sloping face + faint air cushion ticks directly under gliders.
  const holeColor = dark ? '#182830' : '#4a5f68';
  for (let hx = x1 + 24; hx <= x2 - 24; hx += 22) {
    dot(c, hx, ridgeY + 11, 1.8, holeColor);
    const underGlider = gliderXs.some(gx => Math.abs(hx - gx) < 46);
    if (underGlider) {
      line(c, hx, ridgeY + 6, hx, ridgeY - 1, dark ? 'rgba(134,186,255,0.45)' : 'rgba(29,95,192,0.3)', 1.5);
    }
  }

  // Rubber end-stops.
  box(c, x1 - 4, ridgeY - 2, 10, trackH + 4, 3, dark ? '#364d58' : '#586d76', P.metalDark, 1.5);
  box(c, x2 - 6, ridgeY - 2, 10, trackH + 4, 3, dark ? '#364d58' : '#586d76', P.metalDark, 1.5);
}

/** Air-track glider: total footprint 110 px (±55 from x) so bumper springs meet at collision. */
function drawGlider(c, P, x, ridgeY, { name, mass, tone, bumperSide, compressed }) {
  const dark = isDark(P);
  const bodyW = 92;
  const bodyH = 38 + clamp((mass - 0.5) / 19.5, 0, 1) * 20;
  const bodyL = x - bodyW / 2;
  const bodyT = ridgeY - 3 - bodyH;
  const fill = tone === 'orange'
    ? (dark ? '#b65031' : '#c2512c')
    : (dark ? '#177a6a' : '#127a68');
  const stroke = tone === 'orange'
    ? (dark ? '#ff9d76' : '#853116')
    : (dark ? '#5ce1c5' : '#0a4d41');

  // Beveled triangular-saddle glider body.
  c.beginPath();
  c.moveTo(bodyL + 8, bodyT);
  c.lineTo(bodyL + bodyW - 8, bodyT);
  c.lineTo(bodyL + bodyW, bodyT + 10);
  c.lineTo(bodyL + bodyW, ridgeY - 2);
  c.lineTo(bodyL, ridgeY - 2);
  c.lineTo(bodyL, bodyT + 10);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = stroke;
  c.lineWidth = 2;
  c.stroke();

  // Coloured bumper spring coil extending 9 px from body edge to ±55 px contact face.
  const springY = ridgeY - 18;
  const startX = bumperSide > 0 ? x + bodyW / 2 : x - bodyW / 2;
  const tipX = bumperSide > 0 ? x + 55 - (compressed ? 2 : 0) : x - 55 + (compressed ? 2 : 0);
  const dir = bumperSide > 0 ? 1 : -1;
  c.beginPath();
  c.moveTo(startX, springY);
  const span = Math.abs(tipX - startX);
  for (let i = 1; i <= 3; i++) {
    c.lineTo(startX + dir * span * (i - 0.5) / 3.2, springY + (i % 2 ? -6 : 6));
  }
  c.lineTo(tipX, springY);
  c.strokeStyle = stroke;
  c.lineWidth = 2.5;
  c.stroke();
  // Bumper pad plate.
  line(c, tipX, springY - 8, tipX, springY + 8, stroke, 3.5);

  label(c, x, bodyT + bodyH * 0.58, `${name} · ${vi(mass, 1)} kg`, '#ffffff', 14, 'center', 750);
}

export function drawCollision(c, P, { setup, time }) {
  const dark = isDark(P);
  const model = createCollision(setup);
  const state = model.at(Math.min(time, model.duration));
  const { a: ax, b: bx } = collisionCartCentres(state);
  const live = time > 1e-6;

  // Clean physics-lab backdrop.
  c.fillStyle = dark ? '#0f1e26' : '#f1f5f6';
  c.fillRect(0, 0, W, H);

  // Heading (stays well left of x>690, y<48).
  label(c, 28, 36, 'Đệm khí không ma sát & bảo toàn động lượng', P.ink, 16, 'left', 700);

  // === TOP-LEFT: Collision info & status ===
  box(c, 28, 54, 520, 96, 12, P.panel, P.edge, 1.5);
  label(
    c, 44, 80,
    `mA = ${vi(setup.mass1, 1)} kg · mB = ${vi(setup.mass2, 1)} kg · Hệ số đàn hồi e = ${vi(setup.restitution, 2)}`,
    P.muted, 14, 'left', 600
  );
  let statusText, statusColor;
  if (!model.approaching) {
    statusText = 'Hai xe không tiến lại gần nhau (không xảy ra va chạm)';
    statusColor = P.muted;
  } else if (state.collided) {
    const kind = setup.restitution >= 0.99 ? 'Va chạm đàn hồi'
      : setup.restitution <= 0.01 ? 'Va chạm mềm (dính nhau)'
        : 'Va chạm không hoàn toàn đàn hồi';
    statusText = `Đã va chạm tại t = ${vi(model.collisionTime, 2)} s · ${kind}`;
    statusColor = P.accent;
  } else {
    statusText = `Hai xe đang tiến lại gần · va chạm sau ${vi(Math.max(0, model.collisionTime - state.t), 2)} s`;
    statusColor = P.force;
  }
  label(c, 44, 114, statusText, statusColor, 14, 'left', 700);
  label(c, 44, 136, 'Hệ cô lập trên đệm khí: tổng động lượng pA + pB không đổi', P.ink, 14, 'left', 550);

  // === TOP-RIGHT: Compact Kinetic Energy (Wđ) before/now comparison (strictly below y=48) ===
  const keX = 566, keY = 54, keW = 372, keH = 96;
  box(c, keX, keY, keW, keH, 12, P.panel, P.edge, 1.5);
  label(c, keX + 14, keY + 24, 'Động năng hệ (Wđ)', P.ink, 14, 'left', 700);
  const kBefore = model.kineticBefore;
  const kNow = state.kineticEnergy;
  const kLost = Math.max(0, kBefore - kNow);
  if (state.collided && kBefore > 1e-6) {
    const pct = (kLost / kBefore) * 100;
    label(
      c, keX + keW - 14, keY + 24,
      pct < 0.5 ? 'Bảo toàn Wđ' : `Hao hụt ${vi(pct, 0)}%`,
      pct < 0.5 ? P.accent : P.friction,
      14, 'right', 700
    );
  } else {
    label(c, keX + keW - 14, keY + 24, `e = ${vi(setup.restitution, 2)}`, P.muted, 14, 'right', 650);
  }
  const kMax = Math.max(1, kBefore, kNow);
  const barX = keX + 86, barMaxW = 166;
  const drawKRow = (ry, title, val, color, showLost) => {
    label(c, keX + 14, ry + 13, title, P.muted, 14, 'left', 600);
    box(c, barX, ry + 1, barMaxW, 14, 4, dark ? '#10222b' : '#e6edef', null);
    const wVal = clamp(val / kMax, 0, 1) * barMaxW;
    if (wVal >= 1) box(c, barX, ry + 1, wVal, 14, 4, color, null);
    if (showLost && kLost > 1e-4) {
      const wLost = clamp(kLost / kMax, 0, 1) * barMaxW;
      c.save();
      c.globalAlpha = dark ? 0.45 : 0.35;
      box(c, barX + wVal, ry + 1, Math.min(barMaxW - wVal, wLost), 14, 3, P.friction, null);
      c.restore();
    }
    label(c, keX + keW - 14, ry + 13, `${fmtJ(val)} J`, P.ink, 14, 'right', 650);
  };
  drawKRow(keY + 38, 'Trước', kBefore, P.velocity, false);
  drawKRow(keY + 66, 'Hiện tại', kNow, P.accent, state.collided);

  // === VELOCITY ARROWS (vA at y=290 with exact 9 px/(m/s) from x=220 at t=0; vB cleanly above at y=196) ===
  const vA = live ? state.v1 : setup.velocity1;
  const vB = live ? state.v2 : setup.velocity2;
  const origA = live ? ax : 220;
  const origB = bx;

  const drawVelVector = (ox, y, v, tag, dropToY, color, exactStart) => {
    const rawTip = ox + v * 9;
    const tip = exactStart ? rawTip : clamp(rawTip, 26, W - 26);
    const capped = !exactStart && Math.abs(tip - rawTip) > 1;
    line(c, ox, y, ox, dropToY, color, 1.5, [3, 4]);
    dot(c, ox, y, 3.5, color);
    if (Math.abs(tip - ox) >= 2) {
      arrow(c, ox, y, tip, y, color, 4.5);
    }
    const lblY = y === 290 ? 242 : y - 16;
    const pad = capped ? 165 : 110;
    const lblX = clamp((ox + tip) / 2, pad, W - pad);
    const suffix = capped ? ' (không theo tỉ lệ)' : '';
    label(c, lblX, lblY, `${tag} = ${vi(v, 2)} m/s${suffix}`, color, 15, 'center', 700);
  };

  drawVelVector(origB, 196, vB, 'vB', 324, P.velocity, false);
  drawVelVector(origA, 290, vA, 'vA', 324, P.velocity, !live);

  // === AIR TRACK & TWO GLIDERS ===
  const ridgeY = 382;
  const impactFlash = model.approaching && Math.abs(state.t - model.collisionTime) < 0.08;
  drawAirTrack(c, P, 40, 920, ridgeY, [ax, bx]);
  drawGlider(c, P, ax, ridgeY, { name: 'A', mass: setup.mass1, tone: 'teal', bumperSide: 1, compressed: impactFlash });
  drawGlider(c, P, bx, ridgeY, { name: 'B', mass: setup.mass2, tone: 'orange', bumperSide: -1, compressed: impactFlash });
  if (impactFlash) {
    // Crisp mechanical contact tick between bumpers at impact moment.
    const mid = (ax + bx) / 2;
    line(c, mid, ridgeY - 32, mid, ridgeY - 4, P.force, 2.5);
  }

  // === MOMENTUM LEDGER (tip-to-tail pA and pB on common zero line & common scale) ===
  const ledX = 28, ledY = 416, ledW = 910, ledH = 116;
  box(c, ledX, ledY, ledW, ledH, 12, P.panel, P.edge, 1.5);

  const pA0 = setup.mass1 * setup.velocity1;
  const pB0 = setup.mass2 * setup.velocity2;
  const pTot0 = model.momentumBefore;
  const pA = setup.mass1 * state.v1;
  const pB = setup.mass2 * state.v2;
  const pTot = state.momentum;

  // Legend in top-left of ledger.
  box(c, ledX + 14, ledY + 12, 14, 10, 3, P.accent, null);
  label(c, ledX + 34, ledY + 22, 'pA', P.accent, 14, 'left', 700);
  box(c, ledX + 74, ledY + 12, 14, 10, 3, P.second, null);
  label(c, ledX + 94, ledY + 22, 'pB', P.second, 14, 'left', 700);

  const plotL = 194, plotR = 796;
  const minP = Math.min(0, pA0, pTot0, pA, pTot);
  const maxP = Math.max(0, pA0, pTot0, pA, pTot);
  const zeroBoth = Math.abs(maxP - minP) < 1e-6;
  const spanP = zeroBoth ? 20 : maxP - minP;
  const lo = zeroBoth ? -10 : minP - spanP * 0.12;
  const hi = zeroBoth ? 10 : maxP + spanP * 0.12;
  const px = p => plotL + ((p - lo) / (hi - lo)) * (plotR - plotL);

  const xZero = px(0);
  const xTotal = px(pTot0);

  // Common zero vertical axis.
  line(c, xZero, ledY + 32, xZero, ledY + ledH - 10, P.metalDark, 1.8);
  // Common dashed total-momentum conservation line.
  line(c, xTotal, ledY + 32, xTotal, ledY + ledH - 10, P.accent, 2, [5, 4]);

  // Keep '0' and 'Tổng p' header labels separated even when pTot ≈ 0.
  if (Math.abs(xTotal - xZero) < 58) {
    label(c, xTotal, ledY + 22, '0 · Tổng p', P.accent, 14, 'center', 700);
  } else {
    label(c, xZero, ledY + 22, '0', P.muted, 14, 'center', 650);
    label(c, clamp(xTotal, plotL + 32, plotR - 32), ledY + 22, 'Tổng p', P.accent, 14, 'center', 700);
  }

  const drawLedgerRow = (ry, rowTitle, pa, pb, tot) => {
    label(c, ledX + 14, ry + 5, rowTitle, P.ink, 14, 'left', 700);
    line(c, plotL, ry, plotR, ry, P.edge, 1);

    const xA = px(pa);
    const xEnd = px(tot);
    // Offset vertically slightly when pA and pB oppose so the returning arrow stays 100% visible.
    const opposing = pa * pb < -1e-6;
    const yA = opposing ? ry - 5 : ry;
    const yB = opposing ? ry + 5 : ry;

    if (Math.abs(xA - xZero) >= 2) {
      arrow(c, xZero, yA, xA, yA, P.accent, 5);
    }
    if (opposing) {
      line(c, xA, yA, xA, yB, P.muted, 1.5, [2, 2]);
    }
    if (Math.abs(xEnd - xA) >= 2) {
      arrow(c, xA, yB, xEnd, yB, P.second, 5);
    }
    // Endpoint dot proving total momentum lands on the shared conservation line.
    dot(c, xEnd, ry, 5, P.ink, P.panel, 2);
    label(c, ledX + ledW - 14, ry + 5, `${vi(tot, 1)} kg·m/s`, P.ink, 14, 'right', 700);
  };

  drawLedgerRow(ledY + 54, 'Trước va chạm', pA0, pB0, pTot0);
  drawLedgerRow(ledY + 94, 'Hiện tại', pA, pB, pTot);

  return {
    focus: (ax + bx) / 2,
    readouts: [
      ['Tổng p', `${vi(state.momentum, 2)} kg·m/s`],
      ['Vận tốc xe A', `${vi(state.v1, 2)} m/s`],
      ['Vận tốc xe B', `${vi(state.v2, 2)} m/s`]
    ]
  };
}
