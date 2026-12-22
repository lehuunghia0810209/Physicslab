/** Electromagnetic benches: Lorentz electron-beam tube with Helmholtz coils, and hand generator with meter & trace. */
import { still, wallLight, worktop } from './bench-kit.js';
import { createElectromagneticModel } from '../../core/electromagnetism.js';
import { lorentzView, benchHandlePoint } from '../../core/lab-workbench-model.js';
import { placeApparatus, contactShadow, whenApparatusReady } from '../../engines/apparatus.js';
import { W, H, vi, clamp, line, curve, box, dot, grip } from './bench-kit.js';

const FONT_UI = "'Archivo', 'Segoe UI', sans-serif";
const FONT_SCI = "'STIX Two Text', Cambria, serif";
const LORENTZ_SPRITES = ['helmholtz', 'electron-tube'];
const INDUCTION_SPRITES = ['bench-beech', 'induction-coil', 'magnet', 'crank-wheel', 'meter'];

const isDark = P => parseInt(P.bg.slice(1, 3), 16) < 128;

const readyMap = new WeakMap();
function repaintOnReady(c, names, repaint) {
  const canvas = c?.canvas;
  if (!canvas || typeof Image === 'undefined') return;
  let entry = readyMap.get(canvas);
  if (!entry) {
    entry = { scheduled: false, settled: false, repaint };
    readyMap.set(canvas, entry);
  }
  entry.repaint = repaint;
  if (entry.scheduled || entry.settled) return;
  entry.scheduled = true;
  whenApparatusReady(names, () => {
    entry.scheduled = false;
    entry.settled = true;
    if (canvas.isConnected && entry.repaint) entry.repaint();
  });
}

function uiText(c, x, y, text, color, size = 13, align = 'left', weight = 500) {
  c.font = `${weight} ${size}px ${FONT_UI}`;
  c.fillStyle = color;
  c.textAlign = align;
  c.fillText(String(text), x, y);
  c.textAlign = 'left';
}

function sciText(c, x, y, text, color, size = 15, align = 'left', weight = 500) {
  c.font = `italic ${weight} ${size}px ${FONT_SCI}`;
  c.fillStyle = color;
  c.textAlign = align;
  c.fillText(String(text), x, y);
  c.textAlign = 'left';
}

/** Draws inline mixed runs: each run is [text, color, kind ('ui'|'sci'), weight?]. */
function drawRuns(c, x, y, runs, { align = 'left', size = 13 } = {}) {
  const fontFor = (kind, weight = 500) => kind === 'sci'
    ? `italic ${weight} ${Math.round(size * 1.08)}px ${FONT_SCI}`
    : `${weight} ${size}px ${FONT_UI}`;
  let total = 0;
  if (align !== 'left') {
    for (const [text, , kind = 'ui', weight = 500] of runs) {
      c.font = fontFor(kind, weight);
      total += c.measureText(text).width;
    }
  }
  let cx = align === 'right' ? x - total : align === 'center' ? x - total / 2 : x;
  c.textAlign = 'left';
  for (const [text, color, kind = 'ui', weight = 500] of runs) {
    c.font = fontFor(kind, weight);
    c.fillStyle = color;
    c.fillText(text, cx, y);
    cx += c.measureText(text).width;
  }
}

/** Crisp thin vector arrow with a small precision arrowhead; tip is exactly (x2, y2). */
function thinArrow(c, x1, y1, x2, y2, color, width = 1.8, head = 7.5) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 3) return;
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = Math.min(head, len * 0.55);
  line(c, x1, y1, x2 - h * 0.78 * Math.cos(a), y2 - h * 0.78 * Math.sin(a), color, width);
  c.beginPath();
  c.moveTo(x2, y2);
  c.lineTo(x2 - h * Math.cos(a - 0.42), y2 - h * Math.sin(a - 0.42));
  c.lineTo(x2 - h * Math.cos(a + 0.42), y2 - h * Math.sin(a + 0.42));
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

function niceScale(peak) {
  const safe = Math.max(1e-6, Math.abs(peak));
  const dec = 10 ** Math.floor(Math.log10(safe));
  return dec * ([1, 2, 2.5, 5, 10].find(k => k * dec >= safe * 1.05) || 10);
}

function formatFlux(wb) {
  const abs = Math.abs(wb);
  if (abs >= 0.1) return `${vi(wb, 2)} Wb`;
  if (abs === 0 || abs >= 1e-5) return `${vi(wb * 1000, abs > 0 && abs < 5e-5 ? 3 : 2)} mWb`;
  return `${vi(wb * 1e6, 1)} µWb`;
}

function formatScaleV(range) {
  const digits = range < 0.001 ? 5 : range < 0.01 ? 4 : range < 0.1 ? 3 : range < 1 ? 2 : 1;
  return `± ${vi(range, digits)} V`;
}

export function drawLorentz(c, P, opts = {}) {
  const { setup, time = 0, playing = false } = opts;
  const model = createElectromagneticModel({ ...setup, mode: 'lorentz' });
  const state = model.at(time);
  const view = lorentzView(setup, time);
  const theta = Number(setup.pitchAngle) * Math.PI / 180;
  const sense = Math.sign(setup.charge) || 1;
  const straight = Number(setup.pitchAngle) <= 0 || Number(setup.speed) <= 0;
  const hasCircle = Number(setup.pitchAngle) > 0 && Number(setup.speed) > 0 && state.radius > 1e-9;

  // Dark room tokens (dark room in both light and dark page themes).
  const C_INK = '#edf1ef';
  const C_MUTED = '#a8b3af';
  const C_LINE = '#38413e';
  const C_VEL = '#8fbcff';
  const C_FORCE = '#ffb45c';
  const C_FIELD = '#cba6ff';
  const C_BEAM = '#74cdbb';

  // 1) Calm neutral dark room + dark laboratory bench surface.
  still(c, 'breadboard 468', c => {
    const room = c.createLinearGradient(0, 0, 0, 468);
    room.addColorStop(0, '#14181a');
    room.addColorStop(1, '#0d1011');
    c.fillStyle = room;
    c.fillRect(0, 0, W, 468);

    const bench = c.createLinearGradient(0, 468, 0, H);
    bench.addColorStop(0, '#1a1f21');
    bench.addColorStop(1, '#121618');
    c.fillStyle = bench;
    c.fillRect(0, 468, W, H - 468);
    const lit = wallLight(c, true, 468);
    return worktop(c, 'breadboard', 468, .3) && lit;
  });
  line(c, 0, 468, W, 468, '#2b3235', 1);

  // 2) Apparatus geometry: two mirrored Helmholtz coils framing the spherical electron tube.
  // Source origin stays strictly at (310, 305) to match the host's pitchAngle drag handle.
  const srcX = 310, srcY = 305;
  const tubeCX = 382, tubeCY = 290, tubeScale = 1.15;
  const tubeR = 109 * tubeScale; // 125.35 px inner sphere radius
  const leftCoilX = 186, rightCoilX = 578, coilScale = 1.24;
  const footY = 504;

  // Ground contact shadows under all three feet before placing instruments.
  contactShadow(c, leftCoilX, footY, 56, 0.6);
  contactShadow(c, tubeCX, footY, 84, 0.6);
  contactShadow(c, rightCoilX, footY, 56, 0.6);

  // Place left Helmholtz coil (mirrored so its open face turns toward the bulb), tube, and right coil.
  const okL = placeApparatus(c, 'helmholtz', leftCoilX, tubeCY, { scaleX: -coilScale, scaleY: coilScale });
  const okT = placeApparatus(c, 'electron-tube', tubeCX, tubeCY, { scale: tubeScale });
  const okR = placeApparatus(c, 'helmholtz', rightCoilX, tubeCY, { scaleX: coilScale, scaleY: coilScale });

  if (!okL || !okR) {
    for (const cx of [leftCoilX, rightCoilX]) {
      c.beginPath();
      c.ellipse(cx, tubeCY, 38, 152, 0, 0, Math.PI * 2);
      c.strokeStyle = '#9c5c30';
      c.lineWidth = 10;
      c.stroke();
    }
  }
  if (!okT) {
    dot(c, tubeCX, tubeCY, tubeR, 'rgba(30, 40, 44, 0.45)', '#5a6a70', 1.5);
  }
  if ((!okL || !okT || !okR) && !playing) {
    repaintOnReady(c, LORENTZ_SPRITES, () => {
      c.clearRect(0, 0, W, H);
      drawLorentz(c, P, opts);
      grip(c, P, benchHandlePoint('lorentz-force', setup));
    });
  } else if (playing && readyMap.has(c?.canvas)) {
    readyMap.get(c.canvas).repaint = null;
  }

  // Thin uniform magnetic field arrows (B pointing right between the Helmholtz coils).
  line(c, 224, srcY, 540, srcY, 'rgba(203, 166, 255, 0.16)', 1, [5, 5]);
  for (const fx of [246, 356, 466]) {
    thinArrow(c, fx, 136, fx + 44, 136, 'rgba(203, 166, 255, 0.72)', 1.5, 6.5);
  }
  for (const fx of [246, 466]) {
    thinArrow(c, fx, 442, fx + 44, 442, 'rgba(203, 166, 255, 0.72)', 1.5, 6.5);
  }
  sciText(c, 522, 141, 'B', C_FIELD, 16, 'left', 500);

  // 3) Live blue-green electron beam clipped inside the spherical glass envelope.
  c.save();
  c.beginPath();
  c.arc(tubeCX, tubeCY, tubeR - 4, 0, Math.PI * 2);
  c.clip();

  // Gentle vacuum-chamber darkener so the softbox glass rim reads while the phosphor beam shines cleanly.
  const cavity = c.createRadialGradient(tubeCX, tubeCY, 12, tubeCX, tubeCY, tubeR - 4);
  cavity.addColorStop(0, 'rgba(9, 15, 18, 0.44)');
  cavity.addColorStop(0.75, 'rgba(9, 15, 18, 0.24)');
  cavity.addColorStop(1, 'rgba(9, 15, 18, 0.04)');
  c.fillStyle = cavity;
  c.fillRect(tubeCX - tubeR, tubeCY - tubeR, tubeR * 2, tubeR * 2);

  // Compact electron gun pointing along launch angle theta from (310, 305).
  c.save();
  c.translate(srcX, srcY);
  c.rotate(-theta);
  box(c, -48, -8, 38, 16, 2, '#232a2e', '#6c7a80', 1);
  box(c, -10, -5, 10, 10, 1.5, '#3b454a', '#8e9ea6', 1);
  dot(c, -38, 0, 2.5, '#ffd073', null);
  c.restore();

  // Quiet dashed trajectory preview at t = 0 so the paused first frame is immediately informative.
  if (time <= 1e-6 && Number(setup.speed) > 0) {
    const previewDur = Math.min(2.2, Math.max(0.6, model.period));
    const pts = [];
    for (let i = 0; i <= 90; i++) {
      const p = lorentzView(setup, (previewDur * i) / 90);
      pts.push([srcX + p.x, srcY + p.y]);
    }
    curve(c, pts, 'rgba(116, 205, 187, 0.36)', 1.6, [4, 4]);
  }

  // Live glowing blue-green electron beam with additive glow restrained strictly to the beam.
  if (time > 1e-6) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    const segs = 14;
    const perSeg = 10;
    const total = segs * perSeg;
    for (let s = 0; s < segs; s++) {
      const pts = [];
      for (let j = 0; j <= perSeg; j++) {
        const idx = s * perSeg + j;
        const p = lorentzView(setup, (time * idx) / total);
        pts.push([srcX + p.x, srcY + p.y]);
      }
      const fade = (s + 1) / segs;
      curve(c, pts, `rgba(38, 194, 174, ${(0.05 + 0.16 * fade).toFixed(3)})`, 6.5);
      curve(c, pts, `rgba(112, 240, 220, ${(0.14 + 0.72 * fade).toFixed(3)})`, 2.2);
      curve(c, pts, `rgba(222, 255, 248, ${(0.18 + 0.65 * fade).toFixed(3)})`, 0.9);
    }
    const px = srcX + view.x;
    const py = srcY + view.y;
    dot(c, px, py, 7.5, 'rgba(92, 232, 206, 0.32)', null);
    dot(c, px, py, 3.2, '#ebfffb', null);
    c.restore();
  } else {
    dot(c, srcX, srcY, 4.5, 'rgba(116, 205, 187, 0.35)', C_BEAM, 1.2);
  }
  c.restore();

  // 4) Thin exact velocity vector v from (310, 305) to the live drag handle tip.
  const vx = srcX + 105 * Math.cos(theta);
  const vy = srcY - 105 * Math.sin(theta);
  if (Number(setup.pitchAngle) > 2) {
    c.beginPath();
    c.arc(srcX, srcY, 34, -theta, 0);
    c.strokeStyle = 'rgba(143, 188, 255, 0.65)';
    c.lineWidth = 1.2;
    c.stroke();
  }
  if (Number(setup.speed) > 0) {
    thinArrow(c, srcX, srcY, vx, vy, C_VEL, 2, 8);
  } else {
    line(c, srcX, srcY, vx, vy, C_VEL, 1.4, [4, 4]);
  }
  // Keep v label clear of the 25 px grip circle around (vx, vy).
  const vLblX = srcX + 52 * Math.cos(theta) - 16 * Math.sin(theta);
  const vLblY = srcY - 52 * Math.sin(theta) - 14 * Math.cos(theta);
  sciText(c, vLblX, vLblY, 'v', C_VEL, 16, 'center', 500);
  if (Number(setup.pitchAngle) >= 18) {
    drawRuns(c, srcX + 44 * Math.cos(theta / 2), srcY - 44 * Math.sin(theta / 2) + 5, [
      ['α', C_VEL, 'sci'], [` = ${vi(setup.pitchAngle, 0)}°`, C_MUTED, 'ui']
    ], { align: 'left', size: 12.5 });
  } else {
    drawRuns(c, srcX + 12, srcY + 24, [
      ['α', C_VEL, 'sci'], [` = ${vi(setup.pitchAngle, 0)}°`, C_MUTED, 'ui']
    ], { align: 'left', size: 12.5 });
  }

  // 5) End-on view along B: plain inset circle with a hairline ring, no card.
  const cx = 812, cy = 236, ringR = 104;
  drawRuns(c, cx, cy - ringR - 14, [
    ['Nhìn dọc theo ', C_INK, 'ui', 500],
    ['B', C_FIELD, 'sci', 500]
  ], { align: 'center', size: 13.5 });

  dot(c, cx, cy, ringR, '#0e1315', C_LINE, 1);
  line(c, cx - ringR + 10, cy, cx + ringR - 10, cy, 'rgba(168, 179, 175, 0.12)', 1);
  line(c, cx, cy - ringR + 10, cx, cy + ringR - 10, 'rgba(168, 179, 175, 0.12)', 1);

  // Centre B-into-page mark (⊗).
  dot(c, cx, cy, 8.5, '#13191c', C_FIELD, 1.2);
  line(c, cx - 4, cy - 4, cx + 4, cy + 4, C_FIELD, 1.2);
  line(c, cx - 4, cy + 4, cx + 4, cy - 4, C_FIELD, 1.2);

  if (straight) {
    dot(c, cx, cy, 4.5, C_BEAM, '#0e1315', 1.2);
    const msg = Number(setup.speed) <= 0 ? 'v = 0: F = 0, hạt đứng yên' : 'v song song B: F = 0, đi thẳng';
    uiText(c, cx, cy + ringR + 24, msg, C_FORCE, 13, 'center', 500);
  } else {
    const R = view.radius;
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.setLineDash([4, 4]);
    c.strokeStyle = 'rgba(116, 205, 187, 0.5)';
    c.lineWidth = 1.3;
    c.stroke();
    c.setLineDash([]);

    const fx = cx + view.face.x;
    const fy = cy + view.face.y;
    const ux = -view.face.x / R;
    const uy = -view.face.y / R;
    const fMax = Math.max(8, Math.min(46, R - 4));
    const fLen = clamp(Math.abs(state.force) * 4, Math.min(28, fMax), fMax);
    const fTipX = fx + ux * fLen;
    const fTipY = fy + uy * fLen;
    thinArrow(c, fx, fy, fTipX, fTipY, C_FORCE, 1.8, 7);

    const tx = (sense * view.face.y) / R;
    const ty = (-sense * view.face.x) / R;
    const vLen = clamp(state.perpendicularSpeed * 2, 34, 48);
    // Keep tangent arrow inside the circle ring cleanly.
    const rawVx = fx + tx * vLen;
    const rawVy = fy + ty * vLen;
    const dOut = Math.hypot(rawVx - cx, rawVy - cy);
    const pull = dOut > ringR - 8 ? (ringR - 8) / dOut : 1;
    const vTipX = cx + (rawVx - cx) * pull;
    const vTipY = cy + (rawVy - cy) * pull;
    thinArrow(c, fx, fy, vTipX, vTipY, C_VEL, 1.8, 7);

    dot(c, fx, fy, 5, C_BEAM, '#0e1315', 1.4);

    // Non-overlapping vector labels inside the circle.
    const fLblX = fx + ux * (fLen * 0.54) + tx * 13;
    const fLblY = fy + uy * (fLen * 0.54) + ty * 13 + 5;
    sciText(c, fLblX, fLblY, 'F', C_FORCE, 14, 'center', 500);

    const vMidX = (fx + vTipX) / 2 - ux * 13;
    const vMidY = (fy + vTipY) / 2 - uy * 13 + 4;
    const dLbl = Math.hypot(vMidX - cx, vMidY - cy);
    const lblPull = dLbl > ringR - 14 ? (ringR - 14) / dLbl : 1;
    drawRuns(c, cx + (vMidX - cx) * lblPull, cy + (vMidY - cy) * lblPull, [
      ['v', C_VEL, 'sci'], ['⊥', C_VEL, 'ui']
    ], { align: 'center', size: 13 });

    // Quiet inline key directly on the dark wall below the inset circle (no card).
    const keyX = 720;
    drawRuns(c, keyX, cy + ringR + 28, [['⊗ ', C_FIELD, 'ui'], ['B', C_FIELD, 'sci'], [' vào mặt phẳng', C_MUTED, 'ui']], { size: 12.5 });
    drawRuns(c, keyX, cy + ringR + 48, [['→ ', C_VEL, 'ui'], ['v', C_VEL, 'sci'], ['⊥ tiếp tuyến quỹ đạo', C_MUTED, 'ui']], { size: 12.5 });
    drawRuns(c, keyX, cy + ringR + 68, [['→ ', C_FORCE, 'ui'], ['F', C_FORCE, 'sci'], [' luôn hướng vào tâm', C_MUTED, 'ui']], { size: 12.5 });
    uiText(c, cx, cy + ringR + 92, 'Mũi tên và bán kính minh họa', '#7c8783', 12, 'center', 400);
  }

  // 6) Quiet single status line along the lower bench edge.
  const benchNote = straight
    ? (Number(setup.speed) <= 0 ? 'v = 0: F = 0, hạt đứng yên tại nguồn' : 'v song song B: F = 0, hạt chuyển động thẳng đều')
    : (Number(setup.pitchAngle) >= 89.5 ? 'v vuông góc B: hạt chuyển động tròn đều' : 'v hợp góc α với B: quỹ đạo xoắn ốc dọc theo B');
  uiText(c, 26, 526, benchNote, straight ? C_FORCE : C_INK, 13, 'left', 500);
  drawRuns(c, W - 26, 526, [
    ['q', C_MUTED, 'sci'], [` = ${vi(setup.charge, 1)} C · `, C_MUTED, 'ui'],
    ['v', C_MUTED, 'sci'], [` = ${vi(setup.speed, 1)} m/s · `, C_MUTED, 'ui'],
    ['B', C_MUTED, 'sci'], [` = ${vi(state.magneticField, 2)} T`, C_MUTED, 'ui']
  ], { align: 'right', size: 13 });

  const fAbs = Math.abs(state.force);
  const fText = `${vi(fAbs, fAbs > 0 && fAbs < 0.05 ? 3 : 2)} N`;
  const rText = hasCircle ? `${vi(state.radius, state.radius < 0.05 ? 3 : 2)} m` : '—';

  return {
    readouts: [
      ['Lực từ F', fText],
      ['Cảm ứng từ B', `${vi(state.magneticField, 2)} T`],
      ['Bán kính R', rText]
    ]
  };
}

export function drawInduction(c, P, opts = {}) {
  const { setup, time = 0, playing = false } = opts;
  const dark = isDark(P);
  const model = createElectromagneticModel({ ...setup, mode: 'induction' });
  const period = model.period;
  const sampleAt = t => {
    const wrapped = ((t % period) + period) % period;
    return model.at(wrapped);
  };
  const state = sampleAt(time);
  const peakEmf = Math.max(1e-6, Math.abs(model.at(period / 4).emf));
  const peakFlux = Math.max(1e-9, Math.abs(model.at(0).flux));
  const emfRange = niceScale(peakEmf);

  const C_INK = dark ? '#edf1ef' : '#151c1b';
  const C_MUTED = dark ? '#a8b3af' : '#505b58';
  const C_LINE = dark ? '#38413e' : '#b7c0bd';
  const C_APRON = '#f6efe3', C_APRON_MUTED = '#d9cdbb'; // on the dark wooden front, both themes
  const C_NEEDLE = '#d5381a';
  const C_EMF = '#74cdbb';
  const C_FLUX = '#8fbcff';

  // 1) Calm neutral room wall + bench surface.
  still(c, `induction ${dark}`, c => {
  const wall = c.createLinearGradient(0, 0, 0, 444);
  wall.addColorStop(0, dark ? '#14181a' : '#e6e9e7');
  wall.addColorStop(1, dark ? '#0d1011' : '#d8dcda');
  c.fillStyle = wall;
  c.fillRect(0, 0, W, 444);
  const lit = wallLight(c, dark, 444);

  c.fillStyle = dark ? '#191e20' : '#2f2318'; // the cabinet under the beech top
  c.fillRect(0, 444, W, H - 444);
  line(c, 0, 444, W, 444, dark ? '#2c3336' : '#aeb6b3', 1);

  const placed = placeApparatus(c, 'bench-beech', W / 2, 458);
  if (placed) {
    if (dark) { c.fillStyle = 'rgba(14,15,14,.5)'; c.fillRect(0, 427, W, H - 427); }
  } else {
    c.fillStyle = '#cbb08a';
    c.fillRect(0, 438, W, 36);
    line(c, 0, 474, W, 474, '#9b8260', 1);
  }
  return lit && placed;
  });

  // 2) Wide dark oscilloscope screen strip with hairline graticule (top-left, clear of badge x > 690).
  const sx = 24, sy = 18, sw = 644, sh = 132;
  box(c, sx, sy, sw, sh, 4, '#111719', dark ? '#38413e' : '#7f8a87', 1);

  const midY = sy + sh / 2;
  const traceLeft = sx + 12;
  const traceRight = sx + sw - 96;
  const traceW = traceRight - traceLeft;
  for (let i = 1; i < 8; i++) {
    const gx = sx + (sw * i) / 8;
    line(c, gx, sy + 1, gx, sy + sh - 1, 'rgba(175, 200, 204, 0.10)', 1);
  }
  for (let j = 1; j < 4; j++) {
    const gy = sy + (sh * j) / 4;
    line(c, sx + 1, gy, sx + sw - 1, gy, j === 2 ? 'rgba(175, 200, 204, 0.28)' : 'rgba(175, 200, 204, 0.10)', 1);
  }

  const windowSec = 2 * period;
  const halfAmpPx = sh * 0.40;
  const emfPts = [];
  const fluxPts = [];
  const steps = 136;
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const st = sampleAt(time - windowSec * (1 - frac));
    const px = traceLeft + frac * traceW;
    emfPts.push([px, midY - clamp(st.emf / emfRange, -1, 1) * halfAmpPx]);
    fluxPts.push([px, midY - clamp(st.flux / peakFlux, -1, 1) * (halfAmpPx * 0.78)]);
  }
  curve(c, fluxPts, C_FLUX, 1.7, [5, 4]);
  curve(c, emfPts, C_EMF, 2.3);

  const curEmfY = midY - clamp(state.emf / emfRange, -1, 1) * halfAmpPx;
  const curFluxY = midY - clamp(state.flux / peakFlux, -1, 1) * (halfAmpPx * 0.78);
  line(c, traceRight, sy + 6, traceRight, sy + sh - 6, 'rgba(235, 245, 246, 0.24)', 1, [3, 3]);
  dot(c, traceRight, curFluxY, 3.8, C_FLUX, '#111719', 1.2);
  dot(c, traceRight, curEmfY, 4.5, C_EMF, '#111719', 1.4);

  // Direct labels at the right ends of the two traces, guaranteed non-overlapping at every phase.
  let eLblY = clamp(curEmfY + 4, sy + 20, sy + sh - 12);
  let fLblY = clamp(curFluxY + 4, sy + 20, sy + sh - 12);
  if (Math.abs(eLblY - fLblY) < 22) {
    const mid = clamp((eLblY + fLblY) / 2, sy + 28, sy + sh - 20);
    if (curEmfY <= curFluxY) { eLblY = mid - 11; fLblY = mid + 11; }
    else { eLblY = mid + 11; fLblY = mid - 11; }
  }
  drawRuns(c, traceRight + 10, eLblY, [['e', C_EMF, 'sci', 500], ['(t)', C_EMF, 'ui', 500]], { size: 13 });
  drawRuns(c, traceRight + 10, fLblY, [['Φ', C_FLUX, 'ui', 500], ['(t)', C_FLUX, 'ui', 500]], { size: 13 });
  uiText(c, traceLeft, sy + 18, formatScaleV(emfRange), '#94a8ac', 12, 'left', 400);
  drawRuns(c, traceLeft, sy + sh - 8, [['2', '#94a8ac', 'ui', 400], ['T', '#94a8ac', 'sci', 400]], { size: 12 });

  // 3) Apparatus positions standing on the bench plane y = 450.
  const benchY = 450;
  const meterCX = 136, meterScale = 1.04;
  const coilCX = 382, coilCY = 311, coilScale = 1.25;
  const magX = 592, magY = 306, magScale = 0.78;
  const dialX = 735, dialY = 395, wheelScale = 0.87;
  const theta = 2 * Math.PI * Number(setup.frequency) * time;

  // Contact shadows under every standing instrument.
  contactShadow(c, meterCX, benchY, 102, dark ? 0.5 : 0.28);
  contactShadow(c, coilCX, benchY, 122, dark ? 0.5 : 0.28);
  contactShadow(c, magX, benchY, 34, dark ? 0.45 : 0.26);
  contactShadow(c, dialX, benchY, 38, dark ? 0.45 : 0.26);

  // Subtle oscilloscope lead tap from coil up to bottom of screen.
  c.beginPath();
  c.moveTo(300, 406);
  c.bezierCurveTo(268, 392, 266, 210, 290, sy + sh);
  c.strokeStyle = dark ? 'rgba(145, 162, 166, 0.45)' : 'rgba(80, 91, 88, 0.42)';
  c.lineWidth = 1.4;
  c.setLineDash([4, 3]);
  c.stroke();
  c.setLineDash([]);

  // Magnet shaft stand + crank wheel pedestal (behind rotating elements).
  box(c, magX - 18, benchY - 7, 36, 8, 2, dark ? '#343c3f' : '#586260', dark ? '#4d585c' : '#3a4240', 1);
  line(c, magX, benchY - 7, magX, magY, dark ? '#7e888b' : '#636d6b', 6);
  line(c, magX - 1.5, benchY - 7, magX - 1.5, magY, dark ? '#a6b0b3' : '#96a09e', 1.5);

  box(c, dialX - 20, benchY - 7, 40, 8, 2, dark ? '#343c3f' : '#586260', dark ? '#4d585c' : '#3a4240', 1);
  line(c, dialX, benchY - 7, dialX, dialY, dark ? '#6e787b' : '#5e6866', 7);

  // Exact tangent drive belt connecting crank wheel (r2 = 42) to magnet shaft pulley (r1 = 15).
  const r1 = 15, r2 = 42;
  const bdx = dialX - magX, bdy = dialY - magY;
  const dist = Math.hypot(bdx, bdy);
  const baseA = Math.atan2(bdy, bdx);
  const phi = Math.acos(clamp((r1 - r2) / dist, -1, 1));
  for (const sgn of [1, -1]) {
    const a = baseA + sgn * phi;
    const x1 = magX + r1 * Math.cos(a), y1 = magY + r1 * Math.sin(a);
    const x2 = dialX + r2 * Math.cos(a), y2 = dialY + r2 * Math.sin(a);
    line(c, x1, y1, x2, y2, '#222628', 4);
    line(c, x1, y1, x2, y2, '#4a5255', 1);
  }
  dot(c, magX, magY, r1, '#3a4245', '#1d2224', 1.5);

  // Subtle magnetic flux coupling lines between coil open end and magnet.
  const fluxCoupling = Math.abs(Math.cos(theta));
  if (fluxCoupling > 0.08) {
    c.save();
    c.globalAlpha = 0.14 + 0.34 * fluxCoupling;
    const fluxCol = dark ? '#cba6ff' : '#6d3aa3';
    for (const dy of [-26, 0, 26]) {
      line(c, coilCX + 58, coilCY + dy, magX - 16, magY + dy * 0.45, fluxCol, 1.4, [5, 4]);
    }
    c.restore();
  }

  // 4) Induction coil (scale 1.25, open end facing the rotating magnet).
  const okCoil = placeApparatus(c, 'induction-coil', coilCX, coilCY, { scale: coilScale });
  if (!okCoil) {
    box(c, coilCX - 82, coilCY - 68, 164, 136, 8, '#b86832', '#6b3715', 1.5);
  }
  uiText(c, coilCX, 198, `Cuộn dây · ${vi(setup.turns, 0)} vòng`, C_INK, 13, 'center', 500);

  // 5) Rotating bar magnet on shaft with live N and S letters rotating with it.
  let okMag = false;
  c.save();
  c.translate(magX, magY);
  c.rotate(theta);
  okMag = placeApparatus(c, 'magnet', 0, 0, { scale: magScale });
  if (!okMag) {
    box(c, -68, -17, 68, 34, 3, '#22559c', '#183b6e', 1);
    box(c, 0, -17, 68, 34, 3, '#c2321f', '#822014', 1);
  }
  uiText(c, -34, 5.5, 'S', '#f4f7f6', 15, 'center', 600);
  uiText(c, 34, 5.5, 'N', '#f4f7f6', 15, 'center', 600);
  dot(c, 0, 0, 6, '#d9b566', '#5e4a1f', 1.2);
  c.restore();
  uiText(c, magX, 224, 'Nam châm quay', C_INK, 13, 'center', 500);

  // 6) Crank wheel at (735, 395): rim radius 47 px matches the exact drag handle radius.
  const freqFrac = clamp((Number(setup.frequency) - 0.1) / 4.9, 0, 1);
  const dialAngle = -2.4 + freqFrac * 4.8;
  // Quiet engraved frequency scale arc outside the wheel rim.
  c.beginPath();
  c.arc(dialX, dialY, 60, -2.4, 2.4);
  c.strokeStyle = C_LINE;
  c.lineWidth = 1;
  c.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = -2.4 + (4.8 * i) / 10;
    const major = i % 5 === 0;
    const rIn = major ? 54 : 57;
    line(c, dialX + rIn * Math.cos(a), dialY - rIn * Math.sin(a), dialX + 62 * Math.cos(a), dialY - 62 * Math.sin(a),
      i / 10 <= freqFrac + 0.01 ? (dark ? '#74cdbb' : '#0b5c50') : C_MUTED, major ? 1.6 : 1);
  }
  const okWheel = placeApparatus(c, 'crank-wheel', dialX, dialY, { scale: wheelScale, rotate: theta });
  if (!okWheel) {
    dot(c, dialX, dialY, 47, null, '#5b6664', 7);
    dot(c, dialX, dialY, 10, '#d6b05c', '#5e4a1f', 1.2);
  }
  // Live crank handle dot sitting strictly at benchHandlePoint('electromagnetic-induction', setup).
  const handleX = dialX + 47 * Math.cos(dialAngle);
  const handleY = dialY - 47 * Math.sin(dialAngle);
  dot(c, handleX, handleY, 7, C_NEEDLE, '#f8f9f8', 1.6);

  drawRuns(c, dialX, 492, [
    ['Tay quay · ', C_APRON, 'ui', 500],
    ['f', C_APRON, 'sci', 500],
    [` = ${vi(setup.frequency, 1)} Hz`, C_APRON, 'ui', 500]
  ], { align: 'center', size: 13 });

  // 7) Moving-coil meter (blank cream window: draw scale, unit and red needle live).
  const okMeter = placeApparatus(c, 'meter', meterCX, benchY, { scale: meterScale });
  if (!okMeter) {
    box(c, meterCX - 98, benchY - 178, 196, 178, 6, '#23282a', '#485255', 1.5);
    box(c, meterCX - 84, benchY - 164, 168, 104, 3, '#f4f2ea', '#9aa3a0', 1);
  }

  // Live graduated dial inside the blank meter window (always cream face -> dark ink & red needle).
  const pivotX = meterCX;
  const pivotY = benchY - 68 * meterScale;
  const arcR = 71 * meterScale;
  const swing = u => -Math.PI / 2 + u * 0.90;

  c.beginPath();
  c.arc(pivotX, pivotY, arcR, swing(-1), swing(1));
  c.strokeStyle = '#505b58';
  c.lineWidth = 1.2;
  c.stroke();
  for (let n = -4; n <= 4; n++) {
    const a = swing(n / 4);
    const major = n % 2 === 0;
    const r0 = arcR - (major ? 9.5 : 5.5);
    line(c, pivotX + r0 * Math.cos(a), pivotY + r0 * Math.sin(a), pivotX + arcR * Math.cos(a), pivotY + arcR * Math.sin(a), '#151c1b', n === 0 ? 1.8 : 1.1);
  }
  uiText(c, pivotX - 55, pivotY - 50, '−', '#151c1b', 13, 'center', 600);
  uiText(c, pivotX, pivotY - 76, '0', '#151c1b', 12.5, 'center', 600);
  uiText(c, pivotX + 55, pivotY - 50, '+', '#151c1b', 13, 'center', 600);
  uiText(c, pivotX, pivotY - 38, 'V', '#505b58', 14, 'center', 500);
  uiText(c, pivotX, pivotY - 19, formatScaleV(emfRange), '#505b58', 12, 'center', 400);

  const needleA = swing(clamp(state.emf / emfRange, -1, 1));
  line(c, pivotX, pivotY, pivotX + (arcR - 4) * Math.cos(needleA), pivotY + (arcR - 4) * Math.sin(needleA), C_NEEDLE, 2.1);
  dot(c, pivotX, pivotY, 4.5, '#23282a', '#f4f2ea', 1.2);

  drawRuns(c, meterCX, 492, [
    ['e', C_APRON, 'sci', 500],
    [` = ${vi(state.emf, peakEmf < 0.05 ? 3 : 2)} V`, C_APRON, 'ui', 500]
  ], { align: 'center', size: 13.5 });

  // 8) Smooth curved leads from the induction coil brass terminals to the meter binding posts.
  const mNegX = meterCX - 62 * meterScale, mPosX = meterCX + 62 * meterScale, mPostY = benchY - 29 * meterScale;
  const cLeftX = 300, cLeftY = 406;
  const cRightX = 419, cRightY = 417;

  // Dark negative lead (coil left post -> meter black post).
  c.beginPath();
  c.moveTo(cLeftX, cLeftY);
  c.bezierCurveTo(254, 466, 128, 468, mNegX, mPostY);
  c.strokeStyle = dark ? '#6e8296' : '#2d3a46';
  c.lineWidth = 2.4;
  c.stroke();

  // Warm copper-red positive lead (coil right post -> meter red post).
  c.beginPath();
  c.moveTo(cRightX, cRightY);
  c.bezierCurveTo(372, 462, 248, 460, mPosX, mPostY);
  c.strokeStyle = dark ? '#d98a5f' : '#a8442a';
  c.lineWidth = 2.4;
  c.stroke();

  if ((!okCoil || !okMag || !okWheel || !okMeter) && !playing) {
    repaintOnReady(c, INDUCTION_SPRITES, () => {
      c.clearRect(0, 0, W, H);
      drawInduction(c, P, opts);
      grip(c, P, benchHandlePoint('electromagnetic-induction', setup));
    });
  } else if (playing && readyMap.has(c?.canvas)) {
    readyMap.get(c.canvas).repaint = null;
  }

  // 9) No info card: the few constants go in one quiet line along the bottom bench apron.
  const curAbs = Math.abs(state.current);
  drawRuns(c, 24, 524, [
    ['B', C_APRON_MUTED, 'sci'], [` = ${vi(setup.magneticField, 2)} T · `, C_APRON_MUTED, 'ui'],
    ['S', C_APRON_MUTED, 'sci'], [` = ${vi(setup.area * 1e4, 1)} cm² · `, C_APRON_MUTED, 'ui'],
    ['R', C_APRON_MUTED, 'sci'], [` = ${vi(setup.resistance, 0)} Ω · `, C_APRON_MUTED, 'ui'],
    ['I', C_APRON, 'sci'], [` = ${vi(state.current, curAbs > 0 && curAbs < 0.05 ? 3 : 2)} A`, C_APRON, 'ui']
  ], { align: 'left', size: 13 });

  drawRuns(c, W - 24, 524, [
    ['e', C_APRON_MUTED, 'sci'], [' cực đại khi ', C_APRON_MUTED, 'ui'], ['Φ', C_APRON_MUTED, 'ui'], [' = 0', C_APRON_MUTED, 'ui']
  ], { align: 'right', size: 13 });

  return {
    readouts: [
      ['Suất điện động e', `${vi(state.emf, peakEmf < 0.05 ? 3 : 2)} V`],
      ['Từ thông Φ', formatFlux(state.flux)],
      ['Tần số f', `${vi(setup.frequency, 1)} Hz`]
    ]
  };
}
