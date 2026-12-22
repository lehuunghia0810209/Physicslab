/** Four Laboratory mechanics benches ("digital science atelier"):
 * 1. newton-second-law — dynamics track, cart with brass weights, dynamometer, paper ticker tape, wall v–t graph
 * 2. friction — walnut block on beech bench-top, dynamometer, round contact loupe, wall Fms–F graph
 * 3. work-energy — aligned F–s work area directly over dynamics track, cart and start/finish photogates
 * 4. momentum-collision — air track, teal/orange gliders, velocity vectors, head-to-tail momentum bars under track */
import { placeCart } from '../../engines/apparatus.js';
import { createNewtonMotion } from '../../core/newton.js';
import { createFrictionMotion } from '../../core/friction.js';
import { createWorkEnergyMotion } from '../../core/work-energy.js';
import { createCollision } from '../../core/momentum.js';
import { collisionCartCentres, benchHandlePoint } from '../../core/lab-workbench-model.js';
import { placeApparatus, contactShadow } from '../../engines/apparatus.js';
import {
  W, H, vi, clamp, backdrop, line, label, richText, box, dot, arrow, ruler, grip,
  scheduleApparatusRepaint
} from './bench-kit.js';
import { motionCues } from './motion-cues.js';

const NEWTON_KIT = ['dynamics-track', 'cart-teal', 'weight-1', 'weight-2', 'dynamometer'];
const FRICTION_KIT = ['bench-top', 'wood-block', 'dynamometer'];
const WORK_KIT = ['dynamics-track', 'cart-orange', 'photogate'];
const COLLISION_KIT = ['air-track', 'glider-teal', 'glider-orange'];

const isDark = P => Boolean(P.dark ?? parseInt(P.bg.slice(1, 3), 16) < 128);
const fmtJ = v => vi(v, Math.abs(v) >= 100 ? 0 : 1);

/** Clean rounded upper bound for engraved axes (1, 1.5, 2, 2.5, 4, 5, 8, 10 × 10^k). */
function niceCeiling(value, floor = 1) {
  const raw = Math.max(floor, Number(value) || floor);
  const decade = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 1.5, 2, 2.5, 4, 5, 8, 10].find(k => k * decade >= raw * (1 - 1e-9)) || 10;
  return Number((step * decade).toPrecision(6));
}

/** Repaints a paused bench once its Blender sprites finish decoding. */
function maybeRepaint(c, P, opts, id, names, drawFn, showGrip) {
  if (opts.playing) return;
  scheduleApparatusRepaint(c, names, () => {
    c.clearRect(0, 0, W, H);
    drawFn(c, P, opts);
    if (showGrip) grip(c, P, benchHandlePoint(id, opts.setup));
  });
}

/** Places the Blender dynamometer (uniform scale 1.5, left hook at (hookX, hookY)) and draws the live
 * engraved 0..80 N scale + red needle inside its cream window. At hookX = 252, 0..80 N maps 321..561 (3 px/N). */
function drawDynamometer(c, hookX, hookY, force) {
  const ok = placeApparatus(c, 'dynamometer', hookX, hookY, { scale: 1.5 });
  const scale0 = hookX + 69;
  const scaleW = 240;
  const ptrX = scale0 + clamp(force, 0, 80) * 3;
  if (!ok) {
    box(c, hookX + 42, hookY - 22, 294, 44, 4, '#5a6462', '#23282a', 1);
    box(c, hookX + 63, hookY - 11, 252, 29, 2, '#f4f2ea', '#9aa4a0', 1);
  }
  // Engraved scale inside the cream window (always dark ink on light cream in both themes).
  const winTop = hookY - 10;
  const tickBase = hookY + 14;
  line(c, scale0, tickBase, scale0 + scaleW, tickBase, '#4a5250', 0.8);
  for (let n = 0; n <= 80; n += 5) {
    const tx = scale0 + n * 3;
    const major = n % 20 === 0;
    const mid = n % 10 === 0;
    line(c, tx, tickBase, tx, tickBase - (major ? 9 : mid ? 6 : 3.5), major ? '#18201e' : '#525c59', major ? 1.2 : 0.8);
    if (major) label(c, tx, hookY + 1, String(n), '#1c2422', 12, 'center', 500);
  }
  // Signature red pointer (--needle).
  line(c, ptrX, winTop + 1, ptrX, tickBase + 3, '#d5381a', 2.2);
  c.beginPath();
  c.moveTo(ptrX, tickBase - 1);
  c.lineTo(ptrX - 4, tickBase + 5);
  c.lineTo(ptrX + 4, tickBase + 5);
  c.closePath();
  c.fillStyle = '#d5381a';
  c.fill();
  return { ok, scale0, ptrX };
}

/** Places brass weights ('weight-2', 'weight-1') stacked on the dynamics cart deck according to mass. */
function drawCartWeights(c, x, deckY, mass) {
  const s = 0.72;
  const step2 = 13.2;
  const n2 = Math.min(8, Math.floor(mass / 2.5));
  const has1 = n2 === 0 || (mass - n2 * 2.5) >= 0.75;
  const cols = n2 >= 4 ? [x - 25, x + 25] : [x];
  const leftN2 = cols.length === 2 ? Math.ceil(n2 / 2) : n2;
  const rightN2 = cols.length === 2 ? n2 - leftN2 : 0;
  let allOk = true;

  const drawStack = (cx, count2, top1) => {
    if (!count2 && !top1) return;
    contactShadow(c, cx, deckY + 1, count2 ? 22 : 17, 0.22);
    let y = deckY;
    for (let i = 0; i < count2; i++) {
      if (!placeApparatus(c, 'weight-2', cx, y, { scale: s })) {
        allOk = false;
        box(c, cx - 22, y - 13, 44, 13, 2, '#c89e48', '#7d5f21', 1);
      }
      y -= step2;
    }
    if (top1) {
      if (!placeApparatus(c, 'weight-1', cx, y, { scale: s })) {
        allOk = false;
        box(c, cx - 17, y - 10, 34, 10, 2, '#c89e48', '#7d5f21', 1);
      }
    }
  };
  drawStack(cols[0], leftN2, has1);
  if (cols.length === 2) drawStack(cols[1], rightN2, false);
  return allOk;
}

/** Chooses a ticker-tape dot interval so consecutive dots stay distinct (first step >= 7 px). */
function chooseTickerInterval(model, ppm) {
  const candidates = [0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.8, 1, 1.5, 2];
  const a = Math.abs(model.acceleration);
  if (a <= 1e-9) return 0.1;
  for (const dt of candidates) {
    if (0.5 * a * dt * dt * ppm >= 7 && model.duration / dt <= 11) return dt;
  }
  return 2;
}

/* ============================================================================
 * 1. NEWTON'S SECOND LAW
 * ============================================================================ */
export function drawNewton(c, P, opts) {
  const { setup, time } = opts;
  const dark = isDark(P);
  const model = createNewtonMotion(setup);
  const x0 = 162;
  const span = 310;
  const cue = motionCues(model, time, { x0, span, maxVelocityPx: 105 });
  const { state, x, ppm } = cue;
  const railY = 369;
  const benchY = 413;
  let allReady = true;

  backdrop(c, P, benchY);

  // Quiet wall parameter strip (top-left, clear of HTML badge at x > 690, y < 48).
  richText(
    c, 28, 34,
    [{ q: 'm' }, ` = ${vi(setup.mass, 1)} kg · `, { q: 'μ' }, ` = ${vi(setup.friction, 2)} · `, { q: 'g' }, ` = ${vi(setup.gravity, 2)} m/s²`],
    P.muted, 13, 'left', 500
  );

  // Engraved v–t graph directly on the upper-right wall (no card, no shadow).
  const gx0 = 642, gx1 = 926, gy0 = 178, gy1 = 62;
  const endState = model.at(model.duration);
  const tMax = Math.max(0.5, model.duration);
  const vMax = niceCeiling(Math.max(2, Math.abs(endState.velocity) * 1.18), 2);
  const gpx = t => gx0 + (gx1 - gx0) * clamp(t / tMax, 0, 1);
  const gpy = v => gy0 - (gy0 - gy1) * clamp(v / vMax, 0, 1);

  line(c, gx0, gy0, gx0, gy1 - 8, P.hairline, 1);
  line(c, gx0, gy0, gx1 + 8, gy0, P.hairline, 1);
  line(c, gx0 - 4, gy1, gx0, gy1, P.hairline, 1);
  line(c, gx1, gy0, gx1, gy0 + 4, P.hairline, 1);
  label(c, gx0 - 8, gy1 + 4, vi(vMax, 1), P.muted, 12.5, 'right', 500);
  label(c, gx0 - 8, gy0 + 4, '0', P.muted, 12.5, 'right', 500);
  label(c, gx1, gy0 + 18, vi(tMax, 1), P.muted, 12.5, 'right', 500);
  richText(c, gx0 + 8, gy1 - 6, [{ q: 'v' }, ' (m/s)'], P.muted, 13, 'left', 500);
  richText(c, (gx0 + gx1) / 2, gy0 + 18, [{ q: 't' }, ' (s)'], P.muted, 13, 'center', 500);
  richText(c, gx1, gy1 + 10, ['độ dốc ', { q: 'a' }, ` = ${vi(state.acceleration, 2)} m/s²`], P.accel, 13, 'right', 600);

  if (model.moving) {
    line(c, gx0, gy0, gpx(tMax), gpy(Math.max(0, endState.velocity)), P.edge, 1.2, [4, 4]);
  }
  if (state.t > 1e-4) {
    const cx = gpx(state.t), cy = gpy(Math.max(0, state.velocity));
    line(c, gx0, gy0, cx, cy, P.velocity, 2.4);
    if (model.moving && state.t > tMax * 0.16) {
      const tMid = state.t * 0.55;
      const vMid = Math.max(0, model.at(tMid).velocity);
      const xA = gpx(tMid * 0.45), yA = gpy(vMid * 0.45), xB = gpx(tMid), yB = gpy(vMid);
      if (xB - xA > 14 && yA - yB > 10) {
        line(c, xA, yA, xB, yA, P.accel, 1.1, [3, 3]);
        line(c, xB, yA, xB, yB, P.accel, 1.1, [3, 3]);
      }
    }
    line(c, cx, gy0, cx, cy, P.hairline, 1, [3, 3]);
    dot(c, cx, cy, 4.5, P.needle, P.panel, 1.5);
  } else {
    dot(c, gx0, gy0, 4.5, P.needle, P.panel, 1.5);
  }

  // Dynamics track spanning full width, grounded with contact shadows under its feet.
  contactShadow(c, 480 - 368, benchY, 48, 0.32);
  contactShadow(c, 480 + 368, benchY, 48, 0.32);
  if (!placeApparatus(c, 'dynamics-track', 480, railY, { scale: 1.0 })) {
    allReady = false;
    box(c, 16, railY - 6, 928, 22, 2, '#9ea7a4', P.metalDark, 1);
  }

  // Cart (scale 1.45) + stacked brass weights on deck.
  const cartScale = 1.45;
  const deckY = railY - 49.5 * cartScale;
  if (!drawCartWeights(c, x, deckY, setup.mass)) allReady = false;
  contactShadow(c, x, railY, 78, 0.28);
  if (!placeCart(c, 'cart-teal', x, railY, { scale: cartScale, travel: x - x0 })) {
    allReady = false;
    box(c, x - 86, railY - 66, 172, 50, 6, '#1c8a79', '#0f574b', 1.5);
  }
  label(c, x, railY - 25.5 * cartScale + 5, `${vi(setup.mass, 1)} kg`, '#f4f2ea', 14.5, 'center', 500);

  // Dynamometer hooked to the cart's right bumper (x + 90 = 252 at t = 0; 0..80 N maps 321..561).
  const hookX = x + 90;
  const dyn = drawDynamometer(c, hookX, 327, setup.force);
  if (!dyn.ok) allReady = false;

  // Quiet force vector & label cleanly above the dynamometer (clear of the grip halo y = 309..351).
  if (setup.force >= 1) {
    arrow(c, dyn.scale0, 286, dyn.ptrX, 286, P.force, 2.4);
  }
  const fLblX = clamp(setup.force > 10 ? (dyn.scale0 + dyn.ptrX) / 2 : dyn.scale0 + 36, 260, 896);
  richText(c, fLblX, 274, [{ q: 'F' }, ` = ${vi(setup.force, 0)} N`], P.force, 14, 'center', 600);

  // Velocity vector above cart when moving.
  if (Math.abs(cue.velocityPx) >= 3) {
    const vx = clamp(x + cue.velocityPx, 40, 610);
    line(c, x, 222, x, 240, P.velocity, 1, [3, 3]);
    arrow(c, x, 222, vx, 222, P.velocity, 2.6);
    richText(c, clamp((x + vx) / 2, 92, 570), 210, [{ q: 'v' }, ` = ${vi(state.velocity, 2)} m/s`], P.velocity, 14, 'center', 600);
  }

  // Opposite friction vector along the rail contact line (3 px/N, capped cleanly at stage edge).
  if (setup.friction > 0 && state.frictionForce > 1e-4) {
    const fStart = x - 12;
    const fricTip = clamp(fStart - state.frictionForce * 3, 24, fStart);
    arrow(c, fStart, railY + 5, fricTip, railY + 5, P.friction, 2.8);
    richText(
      c, clamp((fStart + fricTip) / 2, 186, 490), railY + 33, // right of the track foot
      [{ q: 'F', sub: 'ms' }, ` = ${vi(state.frictionForce, 1)} N`],
      P.friction, 13.5, 'center', 600
    );
  }

  // Real paper ticker-tape strip lying flat on the bench directly beneath the track travel [x0..x0+span].
  const tapeL = 138, tapeR = 502, tapeY = 434, tapeH = 34, tapeMidY = tapeY + tapeH / 2;
  const paperFill = dark ? '#ded8c8' : '#f7f3e8';
  const paperStroke = dark ? '#8c8676' : '#c6beaa';
  contactShadow(c, (tapeL + tapeR) / 2, tapeY + tapeH + 1, (tapeR - tapeL) / 2, 0.16);
  box(c, tapeL, tapeY, tapeR - tapeL, tapeH, 1, paperFill, paperStroke, 1);
  // Translucent masking-tape tabs pinning the strip ends.
  c.save();
  c.globalAlpha = 0.65;
  box(c, tapeL - 6, tapeY + 7, 13, 20, 1, dark ? '#b8a87e' : '#e4d6ad', paperStroke, 0.8);
  box(c, tapeR - 7, tapeY + 7, 13, 20, 1, dark ? '#b8a87e' : '#e4d6ad', paperStroke, 0.8);
  c.restore();
  line(c, x0, tapeY + 3, x0, tapeY + tapeH - 3, '#8f9a96', 0.9, [2, 2]);

  const dt = chooseTickerInterval(model, ppm);
  label(c, 28, 444, 'Băng chấm giờ', P.ink, 13.5, 'left', 600);
  richText(c, 28, 466, ['Δ', { q: 't' }, ` = ${vi(dt, 2)} s / chấm`], P.muted, 13, 'left', 500);

  if (!model.moving) {
    dot(c, x0, tapeMidY, 3.2, '#18201e');
    label(c, x0 + 14, tapeMidY + 5, 'Xe đứng yên (1 chấm)', '#222b29', 13, 'left', 500);
    label(c, 524, 448, 'Cân bằng lực', P.muted, 13.5, 'left', 600);
    label(c, 524, 466, 'Hợp lực bằng 0, xe không chuyển động', P.muted, 13, 'left', 400);
  } else {
    const dotXs = [];
    for (let k = 0; k * dt <= state.t + 1e-9; k++) {
      const dx = x0 + model.at(k * dt).position * ppm;
      if (dx <= tapeR - 8) dotXs.push(dx);
    }
    for (const dx of dotXs) dot(c, dx, tapeMidY, 2.7, '#18201e');
    if (dotXs.length >= 2) {
      const prev = dotXs[dotXs.length - 2], last = dotXs[dotXs.length - 1];
      line(c, prev, tapeMidY + 10, last, tapeMidY + 10, P.accel, 1.5);
      line(c, prev, tapeMidY + 7, prev, tapeMidY + 13, P.accel, 1.2);
      line(c, last, tapeMidY + 7, last, tapeMidY + 13, P.accel, 1.2);
    }
    line(c, x, benchY, x, tapeY, P.accent, 1, [3, 3]);
    if (dotXs.length >= 3) {
      label(c, 524, 448, 'Khoảng cách chấm tăng dần', P.accent, 13.5, 'left', 600);
      label(c, 524, 466, 'Vật chuyển động nhanh dần đều', P.muted, 13, 'left', 400);
    } else {
      label(c, 524, 448, time > 0 ? 'Đang in chấm' : 'Sẵn sàng in chấm', P.ink, 13.5, 'left', 500);
      label(c, 524, 466, time > 0 ? 'Quan sát khoảng cách giữa các chấm' : 'Bấm Thả xe để quan sát khoảng chấm', P.muted, 13, 'left', 400);
    }
  }

  // Engraved metre scale aligned 1:1 with the cart travel and paper strip.
  ruler(c, P, x0, 490, x0 + span, cue.range, 'm', 4);

  if (!allReady) maybeRepaint(c, P, opts, 'newton-second-law', NEWTON_KIT, drawNewton, time === 0);
  return {
    focus: x,
    readouts: [
      ['Hợp lực ΣF', `${vi(state.netForce, 2)} N`],
      ['Gia tốc a', `${vi(state.acceleration, 2)} m/s²`],
      ['Vận tốc v', `${vi(state.velocity, 2)} m/s`]
    ]
  };
}

/* ============================================================================
 * 2. FRICTION
 * ============================================================================ */
function roughToothY(u) {
  return 6.2 * Math.sin(u * 0.28) + 3.0 * Math.sin(u * 0.67 + 1.1) + 1.5 * Math.cos(u * 1.15);
}

/** Round optical loupe magnifying the microscopic walnut-on-beech contact interface. */
function drawContactLoupe(c, P, cx, cy, r, { moving, staticRatio, slideOffset }) {
  const dark = isDark(P);
  const blockWood = dark ? '#8a603a' : '#9c6e44';
  const blockStroke = dark ? '#ba8f64' : '#634121';
  const tableWood = dark ? '#7d5f3e' : '#c99c66';
  const tableStroke = dark ? '#a6835c' : '#856035';

  c.save();
  c.beginPath();
  c.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
  c.clip();

  c.fillStyle = dark ? '#1d2221' : '#f1eee7';
  c.fillRect(cx - r, cy - r, r * 2, r * 2);

  const leanX = moving ? 0 : staticRatio * 6;
  const liftY = moving ? -5.5 : 0;
  const topPhase = moving ? -slideOffset : -leanX;

  // Lower beech table micro-profile.
  c.beginPath();
  c.moveTo(cx - r - 4, cy + r + 4);
  for (let dx = -r - 4; dx <= r + 4; dx += 3) c.lineTo(cx + dx, cy + 3 + roughToothY(dx));
  c.lineTo(cx + r + 4, cy + r + 4);
  c.closePath();
  c.fillStyle = tableWood; c.fill();
  c.strokeStyle = tableStroke; c.lineWidth = 1.5; c.stroke();

  // Upper walnut block micro-profile.
  c.beginPath();
  c.moveTo(cx - r - 4, cy - r - 4);
  for (let dx = -r - 4; dx <= r + 4; dx += 3) c.lineTo(cx + dx, cy - 3 + liftY + roughToothY(dx + topPhase));
  c.lineTo(cx + r + 4, cy - r - 4);
  c.closePath();
  c.fillStyle = blockWood; c.fill();
  c.strokeStyle = blockStroke; c.lineWidth = 1.5; c.stroke();

  if (!moving && staticRatio > 0.05) {
    for (let dx = -40; dx <= 40; dx += 20) {
      const py = cy + roughToothY(dx);
      arrow(c, cx + dx + 7, py, cx + dx - 3 - staticRatio * 7, py, P.friction, 1.8);
    }
  } else if (moving) {
    for (let dx = -38; dx <= 34; dx += 24) line(c, cx + dx, cy - 15, cx + dx + 13, cy - 15, P.force, 1.6);
  }

  // Quiet glass arc sheen.
  c.beginPath();
  c.arc(cx, cy, r - 7, -Math.PI * 0.82, -Math.PI * 0.46);
  c.strokeStyle = dark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.45)';
  c.lineWidth = 2.5;
  c.lineCap = 'round';
  c.stroke();
  c.restore();

  dot(c, cx, cy, r, null, P.metalDark, 2);
  dot(c, cx, cy, r - 3, null, P.hairline, 0.8);
}

/** Engraved Fms–F graph drawn directly on the neutral wall (hairlines, live red --needle point). */
function drawFrictionWallGraph(c, P, { gx0, gx1, gy0, gy1, fMax, fKinetic, force, frictionMag }) {
  const xMax = 80;
  const yMax = niceCeiling(Math.min(80, Math.max(15, fMax * 1.28, frictionMag * 1.25)), 15);
  const px = v => gx0 + (gx1 - gx0) * clamp(v / xMax, 0, 1);
  const py = v => gy0 - (gy0 - gy1) * clamp(v / yMax, 0, 1);

  line(c, gx0, gy0, gx0, gy1 - 8, P.hairline, 1);
  line(c, gx0, gy0, gx1 + 8, gy0, P.hairline, 1);
  line(c, gx0 - 4, gy1, gx0, gy1, P.hairline, 1);
  line(c, gx1, gy0, gx1, gy0 + 4, P.hairline, 1);
  label(c, gx0 - 8, gy1 + 4, vi(yMax, 0), P.muted, 12.5, 'right', 500);
  label(c, gx0 - 8, gy0 + 4, '0', P.muted, 12.5, 'right', 500);
  label(c, gx1, gy0 + 18, '80', P.muted, 12.5, 'right', 500);
  richText(c, gx0 + 8, gy1 - 6, [{ q: 'F', sub: 'ms' }, ' (N)'], P.muted, 13, 'left', 500);
  richText(c, (gx0 + gx1) / 2, gy0 + 18, [{ q: 'F' }, ' kéo (N)'], P.muted, 13, 'center', 500);

  if (fMax <= xMax) {
    const tx = px(fMax), tyPeak = py(fMax), tyKin = py(fKinetic);
    line(c, gx0, gy0, tx, tyPeak, P.accent, 2.2);
    line(c, tx, tyPeak, tx, tyKin, P.hairline, 1.2, [4, 3]);
    line(c, tx, tyKin, gx1, tyKin, P.friction, 2.2);
    line(c, tx, gy0, tx, tyPeak, P.hairline, 0.9, [3, 3]);
    dot(c, tx, tyPeak, 3.2, P.accent, P.panel, 1.2);
    const onLeft = tx > gx1 - 125;
    richText(
      c, tx + (onLeft ? -8 : 8), Math.max(gy1 + 14, tyPeak - 8),
      [{ q: 'F', sub: 'max' }, ` = ${vi(fMax, 1)} N`],
      P.ink, 13, onLeft ? 'right' : 'left', 500
    );
    if (gx1 - tx > 130) {
      const kinY = tyKin < gy0 - 24 ? tyKin + 17 : tyKin - 8;
      richText(c, gx1, kinY, [{ q: 'F', sub: 'trượt' }, ` = ${vi(fKinetic, 1)} N`], P.friction, 13, 'right', 500);
    }
  } else {
    line(c, gx0, gy0, px(xMax), py(Math.min(xMax, yMax)), P.accent, 2.2);
    label(c, gx1, gy1 + 16, `Ngưỡng ${vi(fMax, 0)} N > 80 N`, P.muted, 12.5, 'right', 500);
  }

  const lx = px(force), ly = py(frictionMag);
  line(c, lx, gy0, lx, ly, P.hairline, 1, [3, 3]);
  line(c, gx0, ly, lx, ly, P.hairline, 1, [3, 3]);
  dot(c, lx, ly, 5.2, P.needle, P.panel, 1.8);
}

export function drawFriction(c, P, opts) {
  const { setup, time } = opts;
  const dark = isDark(P);
  const model = createFrictionMotion(setup);
  const state = model.at(Math.min(time, model.duration));
  const fMax = model.staticFrictionLimit;
  const fKinetic = setup.kineticCoefficient * model.normalForce;
  const frictionMag = Math.abs(model.frictionForce);
  const staticRatio = fMax > 1e-6 ? clamp(setup.force / fMax, 0, 1) : 0;
  let allReady = true;

  // Calm neutral wall above the beech worktop.
  backdrop(c, P, null);

  // Wide beech laboratory bench-top filling the lower edge.
  const tableTopY = 379;
  const benchLipY = 398;
  const benchBottomY = 442;
  c.fillStyle = dark ? '#181c1b' : '#cfd4d2';
  c.fillRect(0, benchBottomY, W, H - benchBottomY);
  // Subtle underside shadow directly beneath the thick beech slab.
  const underShadow = c.createLinearGradient(0, benchBottomY, 0, benchBottomY + 12);
  underShadow.addColorStop(0, dark ? 'rgba(0,0,0,0.45)' : 'rgba(18,22,20,0.18)');
  underShadow.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = underShadow;
  c.fillRect(0, benchBottomY, W, 12);

  if (!placeApparatus(c, 'bench-top', 480, benchLipY, { scaleX: 1.0, scaleY: 1.9 })) {
    allReady = false;
    c.fillStyle = dark ? '#6e5236' : '#cfa370';
    c.fillRect(0, 369, W, 29);
    c.fillStyle = dark ? '#563e28' : '#b88b58';
    c.fillRect(0, benchLipY, W, benchBottomY - benchLipY);
  } else if (dark) {
    c.fillStyle = 'rgba(14,15,14,.45)';
    c.fillRect(0, 367, W, benchBottomY - 367);
  }
  // Subtle scrolling distance ticks on the table underside when the block slides.
  const tickScroll = model.moving ? (state.position * 48) % 60 : 0;
  for (let gx = -60; gx < W + 60; gx += 60) {
    const sx = gx - tickScroll;
    if (sx >= 24 && sx <= W - 24) line(c, sx, benchBottomY, sx, benchBottomY + 6, P.hairline, 1);
  }

  // Round loupe magnifier on the upper-left wall + quiet annotations beside it.
  const blockShift = model.moving ? clamp(state.position * 18, 0, 175) : 0;
  const blockX = 137 + blockShift;
  const loupeX = 124, loupeY = 144, loupeR = 72;

  const patchX = blockX - 42;
  dot(c, patchX, tableTopY + 1, 4.5, null, P.accent, 1.5);
  c.beginPath();
  c.setLineDash([4, 3]);
  c.moveTo(patchX - 2, tableTopY - 3);
  c.quadraticCurveTo(Math.max(22, blockX - 115), 308, loupeX - 28, loupeY + loupeR - 5);
  c.strokeStyle = P.hairline;
  c.lineWidth = 1.2;
  c.stroke();
  c.setLineDash([]);

  drawContactLoupe(c, P, loupeX, loupeY, loupeR, {
    moving: model.moving,
    staticRatio,
    slideOffset: state.position * 92
  });

  const statusText = model.moving
    ? (time > 0 ? 'Đang trượt: ma sát trượt' : 'Vượt ngưỡng trượt: kéo là trượt')
    : 'Đứng yên: ma sát nghỉ cân bằng kéo';
  label(c, 214, 102, statusText, model.moving ? P.friction : P.accent, 14, 'left', 600);
  label(c, 214, 126, model.moving ? 'Các gờ nhám trượt qua nhau' : 'Các gờ nhám móc vào nhau', P.muted, 13, 'left', 400);
  richText(
    c, 214, 152,
    [{ q: 'μ', sub: 'nghỉ' }, ` = ${vi(setup.staticCoefficient, 2)} · `, { q: 'μ', sub: 'trượt' }, ` = ${vi(setup.kineticCoefficient, 2)}`],
    P.muted, 13, 'left', 500
  );
  richText(c, 214, 178, ['Ngưỡng trượt ', { q: 'F', sub: 'max' }, ` = ${vi(fMax, 1)} N`], P.ink, 13.5, 'left', 600);

  // Engraved Fms–F graph directly on the upper-right wall (strictly below y = 48 HTML badge).
  drawFrictionWallGraph(c, P, {
    gx0: 568, gx1: 924, gy0: 212, gy1: 62,
    fMax, fKinetic, force: setup.force, frictionMag
  });

  // Walnut wood block (scale 1.7) seated on the beech table with soft contact shadow.
  const blockScale = 1.7;
  contactShadow(c, blockX, tableTopY + 2, 108, 0.36);
  if (!placeApparatus(c, 'wood-block', blockX, tableTopY, { scale: blockScale })) {
    allReady = false;
    box(c, blockX - 105, tableTopY - 112, 210, 112, 4, '#8c603a', '#4d321a', 1.5);
    box(c, blockX - 52, tableTopY - 68, 104, 40, 2, '#f4f2ea', '#9c8c74', 1);
  }
  // Mass written cleanly on the block's built-in cream label (dark ink on cream in both themes).
  label(c, blockX, tableTopY - 28.1 * blockScale + 5, `${vi(setup.mass, 1)} kg`, '#1a201e', 15, 'center', 600);

  // Dynamometer hooked to the block's brass ring at (blockX + 115, 327).
  const hookX = blockX + 115;
  const dyn = drawDynamometer(c, hookX, 327, setup.force);
  if (!dyn.ok) allReady = false;

  if (setup.force >= 1) arrow(c, dyn.scale0, 286, dyn.ptrX, 286, P.force, 2.4);
  const fLblX = clamp(setup.force > 10 ? (dyn.scale0 + dyn.ptrX) / 2 : dyn.scale0 + 36, 260, 896);
  richText(c, fLblX, 274, [{ q: 'F' }, ` = ${vi(setup.force, 0)} N`], P.force, 14, 'center', 600);

  // Friction vector at the contact edge pointing left, readout cleanly below the beech edge.
  if (frictionMag > 1e-4) {
    const fStart = blockX + 66;
    const fTip = clamp(fStart - frictionMag * 3, 24, fStart);
    arrow(c, fStart, tableTopY + 12, fTip, tableTopY + 12, P.friction, 3);
    const fMid = clamp((fStart + fTip) / 2, 82, 850);
    line(c, fMid, tableTopY + 15, fMid, 452, P.friction, 0.9, [2, 2]);
    richText(c, fMid, 469, [{ q: 'F', sub: 'ms' }, ` = ${vi(frictionMag, 1)} N`], P.friction, 13.5, 'center', 600);
  }

  // Quiet bottom readout strip separated by a single hairline (no card).
  line(c, 28, 488, W - 28, 488, P.edge, 1);
  if (model.moving) {
    richText(c, 28, 514, ['Quãng đường ', { q: 's' }, ` = ${vi(state.position, 2)} m`], P.ink, 13.5, 'left', 500);
    richText(c, 480, 514, ['Vận tốc ', { q: 'v' }, ` = ${vi(state.velocity, 2)} m/s`], P.velocity, 13.5, 'center', 600);
    richText(c, W - 28, 514, ['Gia tốc ', { q: 'a' }, ` = ${vi(state.acceleration, 2)} m/s²`], P.accel, 13.5, 'right', 600);
  } else {
    richText(c, 28, 514, ['Phản lực ', { q: 'N' }, ` = ${vi(model.normalForce, 1)} N`], P.muted, 13.5, 'left', 500);
    richText(
      c, W - 28, 514,
      ['Kéo vượt ', { q: 'F', sub: 'max' }, ` = ${vi(fMax, 1)} N để vật bắt đầu trượt`],
      P.ink, 13.5, 'right', 500
    );
  }

  if (!allReady) maybeRepaint(c, P, opts, 'friction', FRICTION_KIT, drawFriction, time === 0);
  return {
    readouts: [
      ['Lực kéo F', `${vi(setup.force, 1)} N`],
      ['Lực ma sát', `${vi(frictionMag, 2)} N`],
      ['Trạng thái', !model.moving ? 'Đứng yên' : time > 0 ? 'Đang trượt' : 'Sắp trượt']
    ]
  };
}

/* ============================================================================
 * 3. WORK – ENERGY (Aligned F–s area directly above dynamics track & photogates)
 * ============================================================================ */
export function drawWorkEnergy(c, P, opts) {
  const { setup, time } = opts;
  const dark = isDark(P);
  const model = createWorkEnergyMotion(setup);
  const state = model.at(Math.min(time, model.duration));
  const endState = model.at(model.duration);
  let allReady = true;

  // Shared 1:1 horizontal metre mapping for F–s graph, photogates, cart, and ruler.
  const ppm = 550 / 29;
  const x0 = 185 - ppm;
  const posX = s => x0 + clamp(s, 0, 30) * ppm;
  const cartX = posX(state.position);
  const finishX = posX(setup.distance);
  const railY = 444;
  const benchY = 488;

  backdrop(c, P, benchY);

  // === THE STAR: Engraved F–s graph aligned 1:1 above the track (no card, no shadow) ===
  const axisY = 166, topY = 58, botY = 252;
  const maxUp = Math.max(20, state.forceAlong * 1.15);
  const maxDown = Math.max(15, state.frictionForce * 1.15);
  const pxPerN = Math.min((axisY - topY) / maxUp, (botY - axisY) / maxDown);
  const upH = state.forceAlong * pxPerN;
  const downH = state.frictionForce * pxPerN;

  // Dashed target work outline spanning [x0..finishX].
  if (upH > 1) {
    c.save();
    c.setLineDash([4, 4]);
    c.strokeStyle = P.force;
    c.globalAlpha = 0.5;
    c.lineWidth = 1.2;
    c.strokeRect(x0, axisY - upH, Math.max(0, finishX - x0), upH);
    c.restore();
  }
  if (downH > 1) {
    c.save();
    c.setLineDash([4, 4]);
    c.strokeStyle = P.friction;
    c.globalAlpha = 0.5;
    c.lineWidth = 1.2;
    c.strokeRect(x0, axisY, Math.max(0, finishX - x0), downH);
    c.restore();
  }

  // Shaded work area growing directly above the cart's covered distance [x0..cartX].
  const travelW = Math.max(0, cartX - x0);
  if (travelW > 0.5 && upH > 0.5) {
    c.save();
    c.globalAlpha = dark ? 0.28 : 0.2;
    c.fillStyle = P.force;
    c.fillRect(x0, axisY - upH, travelW, upH);
    c.restore();
    line(c, x0, axisY - upH, cartX, axisY - upH, P.force, 2.4);
    line(c, cartX, axisY - upH, cartX, axisY, P.force, 1.5);
  }
  if (travelW > 0.5 && downH > 0.5) {
    c.save();
    c.globalAlpha = dark ? 0.28 : 0.2;
    c.fillStyle = P.friction;
    c.fillRect(x0, axisY, travelW, downH);
    c.restore();
    line(c, x0, axisY + downH, cartX, axisY + downH, P.friction, 2.4);
    line(c, cartX, axisY, cartX, axisY + downH, P.friction, 1.5);
  }

  // Engraved axes & distance ticks on the F–s axis matching the track ruler below.
  line(c, x0, topY - 8, x0, botY + 6, P.hairline, 1.1);
  line(c, x0, axisY, posX(30) + 14, axisY, P.hairline, 1.1);
  for (let m = 5; m <= 30; m += 5) {
    const mx = posX(m);
    line(c, mx, axisY - 3, mx, axisY + 3, P.hairline, 0.9);
  }
  label(c, x0 - 8, axisY + 4, '0', P.muted, 12.5, 'right', 500);
  richText(c, x0 + 8, topY - 4, [{ q: 'F' }, ' (N)'], P.muted, 13, 'left', 500);
  richText(c, posX(30) + 14, axisY - 8, [{ q: 's' }, ' (m)'], P.muted, 13, 'right', 500);
  richText(c, x0 + 8, 34, ['Diện tích trên đồ thị ', { q: 'F' }, ' – ', { q: 's' }, ' bằng công thực hiện'], P.muted, 13, 'left', 500);

  // Left-margin force & work readouts (x = 24..152, clear of rectangles starting at x0 = 166).
  richText(c, 24, 96, [{ q: 'F' }, ` cos α = ${vi(state.forceAlong, 1)} N`], P.force, 13.5, 'left', 600);
  richText(c, 24, 118, [{ q: 'A', sub: 'kéo' }, ` = ${fmtJ(state.appliedWork)} J`], P.force, 13, 'left', 500);
  richText(c, 24, 206, [{ q: 'F', sub: 'ms' }, ` = ${vi(state.frictionForce, 1)} N`], P.friction, 13.5, 'left', 600);
  richText(c, 24, 228, [{ q: 'A', sub: 'ms' }, ` = ${fmtJ(state.frictionWork)} J`], P.friction, 13, 'left', 500);

  // Vertical dashed alignment guides tying F–s graph straight down to start, cart, and finish photogate.
  line(c, x0, botY + 6, x0, 270, P.hairline, 1, [3, 4]);
  line(c, finishX, axisY, finishX, 270, P.force, 1.2, [4, 4]);
  line(c, cartX, axisY, cartX, Math.min(cartX - x0, finishX - cartX) < 48 ? 270 : 360, P.accent, 1.2, [4, 4]);
  dot(c, cartX, axisY, 4.5, P.needle, P.panel, 1.5);

  // === RIGHT WALL: Engraved paired energy columns A_tổng = ΔW_đ (no card) ===
  const divX = 772;
  line(c, divX, 62, divX, 314, P.edge, 1);
  const colMid = 860;
  richText(c, colMid, 80, [{ q: 'A', sub: 'tổng' }, ' = Δ', { q: 'W', sub: 'đ' }], P.ink, 14, 'center', 600);

  const peakJ = niceCeiling(
    Math.max(10, Math.abs(endState.netWork), Math.abs(endState.energyChange), Math.abs(state.netWork)),
    10
  );
  const negativeMode = endState.netWork < -1e-6 || state.netWork < -1e-6;
  const zeroY = negativeMode ? 142 : 272;
  const maxBarH = 128;
  const barW = 36;
  const col1X = 804, col2X = 880;
  line(c, 788, zeroY, 932, zeroY, P.hairline, 1.1);

  const drawCol = (bx, val, color, symRuns) => {
    const hPx = clamp(val / peakJ, -1, 1) * maxBarH;
    if (Math.abs(hPx) >= 1) {
      box(c, bx, hPx >= 0 ? zeroY - hPx : zeroY, barW, Math.abs(hPx), 2, color, null);
    }
    const valY = hPx >= 0 ? zeroY - Math.max(0, hPx) - 8 : zeroY + Math.abs(hPx) + 17;
    label(c, bx + barW / 2, clamp(valY, 102, 286), `${fmtJ(val)} J`, color, 13, 'center', 600);
    richText(c, bx + barW / 2, 304, symRuns, P.ink, 13, 'center', 500);
    return zeroY - hPx;
  };
  const yTopA = drawCol(col1X, state.netWork, P.accent, [{ q: 'A', sub: 'tổng' }]);
  const yTopK = drawCol(col2X, state.energyChange, P.velocity, ['Δ', { q: 'W', sub: 'đ' }]);
  if (Math.abs(state.netWork) > 0.5) line(c, col1X, yTopA, col2X + barW, yTopK, P.hairline, 1, [3, 3]);

  // === TRACK, START & FINISH PHOTOGATES, CART & ANGLED PULL VECTOR ===
  contactShadow(c, 480 - 368, benchY, 48, 0.32);
  contactShadow(c, 480 + 368, benchY, 48, 0.32);
  if (!placeApparatus(c, 'dynamics-track', 480, railY, { scale: 1.0 })) {
    allReady = false;
    box(c, 16, railY - 6, 928, 22, 2, '#9ea7a4', P.metalDark, 1);
  }
  if (cartX - x0 > 1) line(c, x0, railY - 1, cartX, railY - 1, P.accent, 3);

  // Photogates on the rail (origin on the rail; finish sensor head sits right at grip y = 350).
  const drawGate = gx => {
    if (!placeApparatus(c, 'photogate', gx, railY, { scale: 1.05 })) {
      allReady = false;
      box(c, gx - 10, railY - 144, 20, 144, 2, '#3a4240', '#23282a', 1);
      dot(c, gx, 350, 4, '#ff5a36');
    }
  };
  drawGate(x0);
  drawGate(finishX);

  const gatesClose = finishX - x0 < 98;
  label(c, gatesClose ? x0 - 12 : x0, 286, '0 m', P.muted, 13, gatesClose ? 'right' : 'center', 500);
  label(
    c, gatesClose ? finishX + 12 : finishX, 286,
    `Đích · ${vi(setup.distance, 1)} m`, P.force, 13, gatesClose ? 'left' : 'center', 600
  );

  // Orange dynamics cart on the rail.
  const cartScale = 1.28;
  contactShadow(c, cartX, railY, 68, 0.28);
  if (!placeCart(c, 'cart-orange', cartX, railY, { scale: cartScale, travel: cartX - x0 })) {
    allReady = false;
    box(c, cartX - 74, railY - 58, 148, 44, 5, '#d8582b', '#8d3618', 1.5);
  }
  label(c, cartX, railY - 25.5 * cartScale + 5, `${vi(setup.mass, 1)} kg`, '#f4f2ea', 14, 'center', 500);

  // Angled pulling vector from the cart's right hook (1.05 px/N clears the F–s graph even at 90° and 100 N).
  const forceScale = 1.05;
  const rad = setup.angle * Math.PI / 180;
  const hookX = cartX + 78, hookY = 409;
  const ropeLen = setup.force * forceScale;
  if (ropeLen >= 2) {
    const tipX = hookX + ropeLen * Math.cos(rad);
    const tipY = hookY - ropeLen * Math.sin(rad);
    if (setup.angle > 0) {
      const refLen = Math.max(34, ropeLen * Math.cos(rad));
      line(c, hookX, hookY, Math.min(W - 20, hookX + refLen), hookY, P.hairline, 1, [3, 3]);
      c.beginPath();
      c.arc(hookX, hookY, 22, -rad, 0);
      c.strokeStyle = P.force;
      c.lineWidth = 1.5;
      c.stroke();
      const midA = -rad / 2;
      label(c, hookX + 32 * Math.cos(midA), hookY + 32 * Math.sin(midA) + 4, `${vi(setup.angle, 0)}°`, P.force, 13, 'left', 500);
    }
    arrow(c, hookX, hookY, tipX, tipY, P.force, 2.8);
    let fLblX = clamp(tipX + 10, 40, W - 78);
    if (fLblX > finishX - 100 && fLblX < finishX + 34) fLblX = finishX + 34 < W - 78 ? finishX + 34 : finishX - 104; // clear of the finish photogate
    const fLblY = clamp(tipY + (setup.angle > 0 ? -8 : 4), 296, 426);
    richText(c, fLblX, fLblY, [{ q: 'F' }, ` = ${vi(setup.force, 0)} N`], P.force, 13.5, 'left', 600);
  }

  // Friction arrow pointing left along rail contact.
  if (state.frictionForce > 1e-4) {
    const rawPx = state.frictionForce * forceScale;
    const maxLeft = Math.max(18, cartX - 24);
    const capped = rawPx > maxLeft;
    arrow(c, cartX, railY + 2, cartX - Math.min(rawPx, maxLeft), railY + 2, P.friction, 2.6);
    if (capped) richText(c, 24, railY - 12, [{ q: 'F', sub: 'ms' }, ' (không theo tỉ lệ)'], P.friction, 12.5, 'left', 500);
  }

  // Engraved metre ruler aligned 1:1 with track and F–s graph above, plus quiet v / Wđ0 on right bench.
  ruler(c, P, x0, 496, posX(30), 30, 'm', 6);
  const w0 = 0.5 * setup.mass * setup.initialSpeed ** 2;
  richText(c, 788, 509, [{ q: 'v' }, ` = ${vi(state.velocity, 2)} m/s`], P.velocity, 13.5, 'left', 600);
  richText(c, 788, 530, [{ q: 'W', sub: 'đ0' }, ` = ${fmtJ(w0)} J`], P.muted, 13, 'left', 500);

  if (!allReady) maybeRepaint(c, P, opts, 'work-energy', WORK_KIT, drawWorkEnergy, true);
  return {
    focus: cartX,
    readouts: [
      ['Quãng đường s', `${vi(state.position, 2)} m`],
      ['Công tổng A', `${vi(state.netWork, 1)} J`],
      ['Động năng Wđ', `${vi(state.kineticEnergy, 1)} J`]
    ]
  };
}

/* ============================================================================
 * 4. MOMENTUM & COLLISION (Air track + gliders + head-to-tail momentum bars)
 * ============================================================================ */
export function drawCollision(c, P, opts) {
  const { setup, time } = opts;
  const dark = isDark(P);
  const model = createCollision(setup);
  const state = model.at(Math.min(time, model.duration));
  const live = time > 1e-6;
  let allReady = true;

  // Mild mass scaling for the two gliders; exact bumper-ring contact separation keeps collision flush.
  const sA = 1.0 + 0.22 * clamp((setup.mass1 - 0.5) / 19.5, 0, 1);
  const sB = 1.0 + 0.22 * clamp((setup.mass2 - 0.5) / 19.5, 0, 1);
  const contactW = 70.8 * (sA + sB);
  const { a: ax, b: bx } = collisionCartCentres(state, { origin: 220 + contactW / 2, scale: 24, width: contactW });

  const trackY = 378;
  const gliderY = 382;
  const benchY = 448;

  backdrop(c, P, benchY);

  // === TOP-LEFT WALL: Plain engraved collision status & setup (no card) ===
  let statusText, statusColor;
  if (!model.approaching) {
    statusText = 'Hai xe không tiến lại gần nhau (không va chạm)';
    statusColor = P.muted;
  } else if (state.collided) {
    const kind = setup.restitution >= 0.99 ? 'Va chạm đàn hồi'
      : setup.restitution <= 0.01 ? 'Va chạm mềm (dính nhau)'
        : 'Va chạm không hoàn toàn đàn hồi';
    statusText = `Đã va chạm tại t = ${vi(model.collisionTime, 2)} s · ${kind}`;
    statusColor = P.accent;
  } else {
    statusText = `Đang tiến lại gần · va chạm sau ${vi(Math.max(0, model.collisionTime - state.t), 2)} s`;
    statusColor = P.force;
  }
  label(c, 28, 36, statusText, statusColor, 14, 'left', 600);
  richText(
    c, 28, 60,
    [{ q: 'm', sub: 'A' }, ` = ${vi(setup.mass1, 1)} kg · `, { q: 'm', sub: 'B' }, ` = ${vi(setup.mass2, 1)} kg · `, { q: 'e' }, ` = ${vi(setup.restitution, 2)}`],
    P.muted, 13, 'left', 500
  );
  richText(
    c, 28, 84,
    ['Hệ cô lập trên đệm khí: ', { q: 'p', sub: 'A' }, ' + ', { q: 'p', sub: 'B' }, ' không đổi'],
    P.muted, 13, 'left', 400
  );

  // === TOP-RIGHT WALL: Engraved kinetic energy Wđ comparison (below y = 48 badge, no card) ===
  line(c, 558, 56, 558, 138, P.edge, 1);
  const keX = 576, keR = 932;
  richText(c, keX, 72, ['Động năng hệ ', { q: 'W', sub: 'đ' }], P.ink, 13.5, 'left', 600);
  const kBefore = model.kineticBefore;
  const kNow = state.kineticEnergy;
  const kLost = Math.max(0, kBefore - kNow);
  if (state.collided && kBefore > 1e-6) {
    const pct = (kLost / kBefore) * 100;
    label(c, keR, 72, pct < 0.5 ? 'Bảo toàn động năng' : `Hao hụt ${vi(pct, 0)}%`, pct < 0.5 ? P.accent : P.friction, 13, 'right', 600);
  } else {
    richText(c, keR, 72, [{ q: 'e' }, ` = ${vi(setup.restitution, 2)}`], P.muted, 13, 'right', 500);
  }
  const kMax = Math.max(1, kBefore, kNow);
  const kBarX = keX + 68, kBarW = 196;
  const drawKRow = (ry, title, val, color, showLost) => {
    label(c, keX, ry + 8, title, P.muted, 13, 'left', 500);
    box(c, kBarX, ry, kBarW, 8, 1, dark ? '#252c2a' : '#cfd6d3', null);
    const wVal = clamp(val / kMax, 0, 1) * kBarW;
    if (wVal >= 1) box(c, kBarX, ry, wVal, 8, 1, color, null);
    if (showLost && kLost > 1e-4) {
      const wLost = clamp(kLost / kMax, 0, 1) * kBarW;
      c.save();
      c.globalAlpha = dark ? 0.45 : 0.35;
      box(c, kBarX + wVal, ry, Math.min(kBarW - wVal, wLost), 8, 1, P.friction, null);
      c.restore();
    }
    label(c, keR, ry + 8, `${fmtJ(val)} J`, P.ink, 13, 'right', 500);
  };
  drawKRow(92, 'Trước', kBefore, P.velocity, false);
  drawKRow(118, 'Hiện tại', kNow, P.accent, state.collided);

  // === VELOCITY VECTORS ABOVE GLIDERS ===
  // vA sits at y = 290 with exact 9 px/(m/s) from x = 220 at t = 0 to match benchHandlePoint.
  const vA = live ? state.v1 : setup.velocity1;
  const vB = live ? state.v2 : setup.velocity2;
  const origA = live ? ax : 220;
  const origB = bx;

  const drawVelVector = (ox, y, v, sub, dropToY, exactStart) => {
    const rawTip = ox + v * 9;
    const tip = exactStart ? rawTip : clamp(rawTip, 26, W - 26);
    const capped = !exactStart && Math.abs(tip - rawTip) > 1;
    line(c, ox, y, ox, dropToY, P.velocity, 1, [3, 3]);
    dot(c, ox, y, 3, P.velocity);
    if (Math.abs(tip - ox) >= 2) arrow(c, ox, y, tip, y, P.velocity, 2.8);
    const lblY = y === 290 ? 256 : y - 16;
    const pad = capped ? 155 : 96;
    const lblX = clamp((ox + tip) / 2, pad, W - pad);
    richText(
      c, lblX, lblY,
      [{ q: 'v', sub }, ` = ${vi(v, 2)} m/s${capped ? ' (không theo tỉ lệ)' : ''}`],
      P.velocity, 13.5, 'center', 600
    );
  };
  drawVelVector(origB, 214, vB, 'B', gliderY - 68.7 * sB, false);
  drawVelVector(origA, 290, vA, 'A', gliderY - 68.7 * sA, !live);

  // === AIR TRACK & TWO GLIDERS ===
  contactShadow(c, 480 - 360, benchY, 52, 0.34);
  contactShadow(c, 480 + 360, benchY, 52, 0.34);
  if (!placeApparatus(c, 'air-track', 480, trackY, { scale: 1.0 })) {
    allReady = false;
    box(c, 16, trackY - 16, 928, 36, 2, '#adb6b4', P.metalDark, 1);
  }

  const drawGliderPiece = (gx, sprite, scale, name, mass, fallbackColor) => {
    if (!placeApparatus(c, sprite, gx, gliderY, { scale })) {
      allReady = false;
      box(c, gx - 58 * scale, gliderY - 34 * scale, 116 * scale, 38 * scale, 3, fallbackColor, '#23282a', 1);
    }
    label(c, gx, gliderY - 11 * scale + 4, `${name} · ${vi(mass, 1)} kg`, '#ffffff', 13.5, 'center', 600);
  };
  drawGliderPiece(ax, 'glider-teal', sA, 'A', setup.mass1, '#1c8a79');
  drawGliderPiece(bx, 'glider-orange', sB, 'B', setup.mass2, '#d8582b');

  if (model.approaching && Math.abs(state.t - model.collisionTime) < 0.08) {
    const mid = (ax + bx) / 2;
    line(c, mid, gliderY - 34, mid, gliderY + 2, P.needle, 2);
  }

  // === MOMENTUM LEDGER: Two long head-to-tail bars directly under the track (no card) ===
  const pA0 = setup.mass1 * setup.velocity1;
  const pB0 = setup.mass2 * setup.velocity2;
  const pTot0 = model.momentumBefore;
  const pA = setup.mass1 * state.v1;
  const pB = setup.mass2 * state.v2;
  const pTot = state.momentum;

  const colA = dark ? '#38b59f' : '#1c8a79';
  const colB = dark ? '#f08256' : '#d8582b';

  // Legend on the left bench margin.
  box(c, 28, 456, 11, 8, 1, colA, null);
  richText(c, 44, 464, [{ q: 'p', sub: 'A' }], P.ink, 13, 'left', 500);
  box(c, 78, 456, 11, 8, 1, colB, null);
  richText(c, 94, 464, [{ q: 'p', sub: 'B' }], P.ink, 13, 'left', 500);

  const plotL = 176, plotR = 786;
  const minP = Math.min(0, pA0, pTot0, pA, pTot);
  const maxP = Math.max(0, pA0, pTot0, pA, pTot);
  const zeroAll = Math.abs(maxP - minP) < 1e-6;
  const spanP = zeroAll ? 20 : maxP - minP;
  const lo = zeroAll ? -10 : minP - spanP * 0.12;
  const hi = zeroAll ? 10 : maxP + spanP * 0.12;
  const px = p => plotL + ((p - lo) / (hi - lo)) * (plotR - plotL);

  const xZero = px(0);
  const xTotal = px(pTot0);

  // Common zero axis & dashed conservation vertical hairline spanning both bars.
  line(c, xZero, 472, xZero, 532, P.hairline, 1.2);
  line(c, xTotal, 472, xTotal, 532, P.accent, 1.4, [4, 3]);
  if (Math.abs(xTotal - xZero) < 64) {
    richText(c, clamp(xTotal, plotL + 36, plotR - 36), 465, ['0 · Tổng ', { q: 'p' }], P.accent, 13, 'center', 600);
  } else {
    label(c, xZero, 465, '0', P.muted, 12.5, 'center', 500);
    richText(c, clamp(xTotal, plotL + 32, plotR - 32), 465, ['Tổng ', { q: 'p' }], P.accent, 13, 'center', 600);
  }

  const drawBarRow = (ry, rowTitle, pa, pb, tot) => {
    label(c, 28, ry + 5, rowTitle, P.ink, 13, 'left', 500);
    line(c, plotL, ry, plotR, ry, P.edge, 0.9);
    const xA = px(pa);
    const xEnd = px(tot);
    const opposing = pa * pb < -1e-6;
    const drawSeg = (x1, x2, yMid, h, color) => {
      const w = Math.abs(x2 - x1);
      if (w < 1.5) return;
      box(c, Math.min(x1, x2), yMid - h / 2, w, h, 1, color, null);
    };
    if (opposing) {
      drawSeg(xZero, xA, ry - 4.5, 7, colA);
      line(c, xA, ry - 8, xA, ry + 8, P.hairline, 1);
      drawSeg(xA, xEnd, ry + 4.5, 7, colB);
    } else {
      drawSeg(xZero, xA, ry, 12, colA);
      drawSeg(xA, xEnd, ry, 12, colB);
      if (Math.abs(xA - xZero) >= 1.5 && Math.abs(xEnd - xA) >= 1.5) {
        line(c, xA, ry - 6, xA, ry + 6, P.panel, 1.2);
      }
    }
    dot(c, xEnd, ry, 4.2, P.needle, P.panel, 1.5);
    label(c, W - 28, ry + 5, `${vi(tot, 1)} kg·m/s`, P.ink, 13, 'right', 600);
  };

  drawBarRow(488, 'Trước va chạm', pA0, pB0, pTot0);
  drawBarRow(518, 'Hiện tại', pA, pB, pTot);

  if (!allReady) maybeRepaint(c, P, opts, 'momentum-collision', COLLISION_KIT, drawCollision, time === 0);
  return {
    focus: (ax + bx) / 2,
    readouts: [
      ['Tổng p', `${vi(state.momentum, 2)} kg·m/s`],
      ['Vận tốc xe A', `${vi(state.v1, 2)} m/s`],
      ['Vận tốc xe B', `${vi(state.v2, 2)} m/s`]
    ]
  };
}
