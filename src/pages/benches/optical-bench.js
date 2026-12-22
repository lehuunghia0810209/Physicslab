/** Dark optics room bench for a thin convex lens, with principal rays and defocused screen front view. */
import { still, wallLight, worktop } from './bench-kit.js';
import { opticalBench } from '../../core/lab-16-physics.js';
import { placeApparatus, contactShadow, whenApparatusReady } from '../../engines/apparatus.js';
import { W, H, vi, clamp, line, dot, grip } from './bench-kit.js';

const FONT_UI = "'Archivo', 'Segoe UI', sans-serif";
const FONT_SCI = "'STIX Two Text', Cambria, serif";
const OPTICS_SPRITES = ['optical-rail', 'candle-foot', 'candle', 'lens', 'optical-screen'];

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

function formatCm(metres) {
  if (metres === null || !Number.isFinite(metres)) return 'Vô cực';
  if (Math.abs(metres) >= 100) return `${vi(metres, 1)} m`;
  return `${vi(metres * 100, 1)} cm`;
}

function drawRay(c, x1, y1, x2, y2, color, width = 1.6, dash = [], arrowFrac = 0.52) {
  line(c, x1, y1, x2, y2, color, width, dash);
  if (dash.length || arrowFrac <= 0) return;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 34) return;
  const ax = x1 + dx * arrowFrac;
  const ay = y1 + dy * arrowFrac;
  if (ax < 18 || ax > W - 18 || ay < 18 || ay > H - 18) return;
  const a = Math.atan2(dy, dx);
  const sz = 6.5;
  c.beginPath();
  c.moveTo(ax, ay);
  c.lineTo(ax - sz * Math.cos(a - 0.44), ay - sz * Math.sin(a - 0.44));
  c.lineTo(ax - sz * Math.cos(a + 0.44), ay - sz * Math.sin(a + 0.44));
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

/** Draws a luminous teardrop flame from baseY to baseY + dir * h (dir = -1 upright, +1 inverted). */
function drawFlame(c, cx, baseY, h, dir, alpha = 1, withGlow = false) {
  if (h < 4) return;
  const w = clamp(h * 0.34, 3.5, 13);
  const tipY = baseY + dir * h;
  c.save();
  c.globalAlpha = alpha;
  if (withGlow) {
    const midY = baseY + dir * h * 0.48;
    const g = c.createRadialGradient(cx, midY, 2, cx, midY, h * 1.7);
    g.addColorStop(0, 'rgba(255, 204, 110, 0.32)');
    g.addColorStop(0.5, 'rgba(255, 160, 58, 0.10)');
    g.addColorStop(1, 'rgba(255, 140, 40, 0)');
    c.fillStyle = g;
    c.fillRect(cx - h * 1.8, midY - h * 1.8, h * 3.6, h * 3.6);
  }
  const grad = c.createLinearGradient(cx, tipY, cx, baseY);
  grad.addColorStop(0, '#ff8d24');
  grad.addColorStop(0.55, '#ffc456');
  grad.addColorStop(1, '#ff9c38');
  c.beginPath();
  c.moveTo(cx, tipY);
  c.bezierCurveTo(cx + w, baseY + dir * h * 0.52, cx + w * 0.82, baseY, cx, baseY);
  c.bezierCurveTo(cx - w * 0.82, baseY, cx - w, baseY + dir * h * 0.52, cx, tipY);
  c.fillStyle = grad;
  c.fill();

  const coreTip = baseY + dir * h * 0.68;
  c.beginPath();
  c.moveTo(cx, coreTip);
  c.bezierCurveTo(cx + w * 0.46, baseY + dir * h * 0.36, cx + w * 0.38, baseY + dir * h * 0.06, cx, baseY + dir * h * 0.06);
  c.bezierCurveTo(cx - w * 0.38, baseY + dir * h * 0.06, cx - w * 0.46, baseY + dir * h * 0.36, cx, coreTip);
  c.fillStyle = '#fff9e6';
  c.fill();
  c.restore();
}

/** Simple projected candle silhouette for the screen inset and faint on-bench image marker. */
function drawProjectedCandle(c, cx, baseY, h, dir, alpha = 1) {
  if (h < 4) return;
  const waxH = h * 0.46;
  const flameH = h * 0.52;
  const waxW = clamp(h * 0.16, 3.5, 14);
  const waxTop = baseY + dir * waxH;
  c.save();
  c.globalAlpha = alpha * 0.65;
  c.fillStyle = '#dfd3bc';
  c.fillRect(cx - waxW / 2, Math.min(baseY, waxTop), waxW, Math.abs(waxH));
  c.restore();
  drawFlame(c, cx, waxTop + dir * (h * 0.02), flameH, dir, alpha, false);
}

function drawBlurredProjectedCandle(c, cx, baseY, h, blurRadius) {
  if (blurRadius <= 0.01) {
    drawProjectedCandle(c, cx, baseY, h, 1, 1);
    return;
  }
  // Safari-safe concentric ring defocus blur (avoids ctx.filter).
  const samples = [[0, 0, 1.4]];
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8;
    samples.push([Math.cos(a) * blurRadius * 0.5, Math.sin(a) * blurRadius * 0.5, 1]);
  }
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * 2 * i) / 12 + 0.26;
    samples.push([Math.cos(a) * blurRadius, Math.sin(a) * blurRadius, 0.75]);
  }
  const energyFactor = clamp(1 / (1 + blurRadius * 0.045), 0.38, 0.92);
  const weightSum = samples.reduce((acc, s) => acc + s[2], 0);
  for (const [dx, dy, w] of samples) {
    drawProjectedCandle(c, cx + dx, baseY + dy, h, 1, (w / weightSum) * 2.2 * energyFactor);
  }
}

export function drawOpticalBench(c, P, opts = {}) {
  const { setup, screenDistance = 0.15 } = opts;
  const safeScreen = Number.isFinite(screenDistance) && screenDistance > 0 ? screenDistance : 0.15;
  const v = opticalBench(setup, safeScreen);
  const {
    lensX: lens, axisY: axis, objectX: ox, objectTipY: oy,
    screenX: sx, imageX: ix, imageTipY: iy, scale,
    objectDistance: d, focalLength: f, imageDistance: di,
    magnification: mag, imageType, screenFocused
  } = v;

  const C_INK = '#edf1ef';
  const C_MUTED = '#a8b3af';
  const C_LINE = '#38413e';
  const C_FOCUS = '#74cdbb';
  const C_WARM = '#ffd36e';
  const C_RAY1 = '#ffbf5e';
  const C_RAY2 = '#f0e7d6';

  // 1) Calm neutral dark room + dark laboratory bench surface.
  still(c, 'breadboard 456', c => {
    const room = c.createLinearGradient(0, 0, 0, 456);
    room.addColorStop(0, '#14181a');
    room.addColorStop(1, '#0d1011');
    c.fillStyle = room;
    c.fillRect(0, 0, W, 456);

    const bench = c.createLinearGradient(0, 456, 0, H);
    bench.addColorStop(0, '#1a1f21');
    bench.addColorStop(1, '#121618');
    c.fillStyle = bench;
    c.fillRect(0, 456, W, H - 456);
    const lit = wallLight(c, true, 456);
    return worktop(c, 'breadboard', 456, .3) && lit;
  });
  line(c, 0, 456, W, 456, '#2b3235', 1);

  // One quiet live status line at top-left (no title; strictly clear of badge x > 690, y < 48).
  const statusText = imageType === 'infinity'
    ? 'Vật tại tiêu điểm (d = f): tia ló song song, ảnh ở vô cực'
    : imageType === 'virtual'
      ? 'Ảnh ảo, cùng chiều: không hứng được trên màn'
      : screenFocused
        ? 'Ảnh thật, ngược chiều: màn đúng vị trí lấy nét'
        : 'Ảnh thật, ngược chiều: kéo màn tới vị trí ảnh để lấy nét';
  uiText(c, 26, 32, statusText, screenFocused ? C_FOCUS : C_WARM, 13.5, 'left', 500);

  // 2) Optical rail aligned so lens optical centre (z = 14 -> 138.3 px above rail) sits strictly at axisY = 285.
  const railY = 423;
  contactShadow(c, 80, 458, 56, 0.55);
  contactShadow(c, 880, 458, 56, 0.55);
  const okRail = placeApparatus(c, 'optical-rail', 480, railY, { scale: 1 });
  if (!okRail) {
    c.fillStyle = '#2a3134';
    c.fillRect(18, railY, 924, 16);
    c.fillStyle = '#aeb6b8';
    c.fillRect(24, railY + 3, 912, 9);
  }

  // Engraved live cm scale along the rail's aluminium strip (0 cm at lensX = 495).
  for (let cm = -86; cm <= 86; cm++) {
    const x = lens + (cm * scale) / 100;
    if (x < 28 || x > W - 28) continue;
    const major = cm % 10 === 0;
    const mid = cm % 5 === 0;
    const tickH = major ? 8 : mid ? 5.5 : 3;
    line(c, x, railY + 4, x, railY + 4 + tickH, major ? 'rgba(18, 22, 24, 0.85)' : 'rgba(18, 22, 24, 0.45)', major ? 1.2 : 0.8);
    if (major) {
      uiText(c, x, 476, String(Math.abs(cm)), cm === 0 ? C_INK : C_MUTED, 12.5, 'center', cm === 0 ? 600 : 400);
    }
  }
  uiText(c, 938, 476, 'cm', C_MUTED, 12.5, 'right', 500);

  // Principal optical axis & focal points F, F′.
  line(c, 22, axis, W - 22, axis, 'rgba(168, 179, 175, 0.28)', 1, [7, 6]);
  const fPx = f * scale;
  const fLeft = lens - fPx;
  const fRight = lens + fPx;
  if (fLeft >= 28 && fLeft <= W - 28) {
    dot(c, fLeft, axis, 3.5, C_WARM, '#0d1011', 1);
    sciText(c, Math.min(fLeft, lens - 26), axis + 22, 'F', C_WARM, 14.5, 'center', 500);
  }
  if (fRight >= 28 && fRight <= W - 28) {
    dot(c, fRight, axis, 3.5, C_WARM, '#0d1011', 1);
    sciText(c, Math.max(fRight, lens + 26), axis + 22, 'F′', C_WARM, 14.5, 'center', 500);
  }

  // 3) Instruments standing on the optical rail: candle-foot + candle, lens, optical-screen.
  const objH = axis - oy;
  let okFoot = true, okCandle = true;
  if (ox >= 24 && ox <= lens - 8) {
    contactShadow(c, ox, railY, 26, 0.4);
    okFoot = placeApparatus(c, 'candle-foot', ox, railY, { scale: 1 });
    const saucerY = railY - 81;
    const flameH = clamp(objH * 0.40, 18, 36);
    const flameBaseY = oy + flameH;
    const waxSpan = Math.max(20, saucerY - flameBaseY);
    const candleScaleY = waxSpan / 96.8;
    okCandle = placeApparatus(c, 'candle', ox, saucerY, { scaleX: 1, scaleY: candleScaleY });
    if (!okFoot) {
      line(c, ox, saucerY, ox, railY, '#7b8588', 4);
      c.fillStyle = '#4c5659';
      c.fillRect(ox - 16, railY - 12, 32, 12);
    }
    if (!okCandle) {
      c.fillStyle = '#ede3cf';
      c.fillRect(ox - 9, flameBaseY, 18, waxSpan);
    }
    // Live warm flame whose tip sits strictly at (ox, oy) — the ray origin and object drag handle.
    drawFlame(c, ox, flameBaseY, flameH, -1, 1, true);
    if (ox >= 78) {
      uiText(c, ox - 26, 398, 'Vật', C_WARM, 13, 'right', 500);
    } else {
      uiText(c, ox + 26, 398, 'Vật', C_WARM, 13, 'left', 500);
    }
  } else if (ox < 24) {
    drawRuns(c, 26, axis - 24, [
      ['← Vật ở ', C_WARM, 'ui'], ['d', C_WARM, 'sci'], [` = ${formatCm(d)}`, C_WARM, 'ui']
    ], { size: 13 });
  }

  // Biconvex lens in brass mount (optical centre strictly at (lens, axis)).
  contactShadow(c, lens, railY, 28, 0.4);
  const okLens = placeApparatus(c, 'lens', lens, railY, { scale: 1 });
  if (!okLens) {
    c.beginPath();
    c.ellipse(lens, axis, 12, 74, 0, 0, Math.PI * 2);
    c.fillStyle = 'rgba(170, 215, 230, 0.25)';
    c.fill();
    c.strokeStyle = '#c8a65a';
    c.lineWidth = 2;
    c.stroke();
  }
  if (oy < 210) {
    // Subtle vertical optical plane hairline when tall objects send Ray 1 above the physical brass rim.
    line(c, lens, oy - 6, lens, 206, 'rgba(200, 218, 224, 0.25)', 1, [3, 3]);
  }
  dot(c, lens, axis, 2.5, C_INK, null);
  uiText(c, lens, Math.min(186, oy - 16), 'Thấu kính', '#c9d7dc', 13, 'center', 500);

  // Projection screen on sliding mount (screen plane strictly at x = sx; top at y = 194, below inset y = 184).
  const offStage = lens + safeScreen * scale > sx + 1;
  contactShadow(c, sx, railY, 28, 0.4);
  const okScreen = placeApparatus(c, 'optical-screen', sx, railY, { scale: 1 });
  if (!okScreen) {
    line(c, sx, 360, sx, railY, '#7b8588', 4);
    c.fillStyle = '#e5e3db';
    c.fillRect(sx - 5, 204, 10, 156);
  }
  if (sx < 756) {
    uiText(c, sx, 184, 'Màn', screenFocused ? C_FOCUS : C_INK, 13, 'center', 500);
  } else {
    uiText(c, sx - 24, 208, offStage ? `Màn ở ${formatCm(safeScreen)} →` : 'Màn', screenFocused ? C_FOCUS : C_INK, 13, 'right', 500);
  }

  // 4) Thin warm principal rays with small arrowheads; real rays solid, extensions dashed.
  const endX = 934;
  const centralSlope = (axis - oy) / (lens - ox);
  const parallelSlope = (axis - oy) / fPx;
  const ray1StartX = Math.max(20, ox);

  drawRay(c, ray1StartX, oy, lens, oy, C_RAY1, 1.6, [], 0.5);
  const ray1EndY = oy + (endX - lens) * parallelSlope;
  const ray1AtScreenY = oy + (sx - lens) * parallelSlope;
  drawRay(c, lens, oy, sx, ray1AtScreenY, C_RAY1, 1.6, [], 0.55);
  if (sx < endX - 6) {
    line(c, sx, ray1AtScreenY, endX, ray1EndY, 'rgba(255, 191, 94, 0.34)', 1.2, [5, 4]);
  }

  const ray2StartX = Math.max(20, ox);
  const ray2StartY = oy + (ray2StartX - ox) * centralSlope;
  const ray2AtScreenY = axis + (sx - lens) * centralSlope;
  const ray2EndY = axis + (endX - lens) * centralSlope;
  drawRay(c, ray2StartX, ray2StartY, lens, axis, C_RAY2, 1.4, [], 0.5);
  drawRay(c, lens, axis, sx, ray2AtScreenY, C_RAY2, 1.4, [], 0.55);
  if (sx < endX - 6) {
    line(c, sx, ray2AtScreenY, endX, ray2EndY, 'rgba(240, 231, 214, 0.30)', 1.2, [5, 4]);
  }

  if (imageType === 'virtual' && ix !== null && Number.isFinite(iy)) {
    const tClip = ix < 24 ? (24 - lens) / (ix - lens) : 1;
    const vxEnd = lens + (ix - lens) * tClip;
    const vy1End = oy + (iy - oy) * tClip;
    const vy2End = axis + (iy - axis) * tClip;
    line(c, lens, oy, vxEnd, vy1End, 'rgba(255, 191, 94, 0.58)', 1.3, [5, 4]);
    line(c, lens, axis, vxEnd, vy2End, 'rgba(240, 231, 214, 0.52)', 1.3, [5, 4]);
  }

  // On-bench luminous image silhouette when on-stage.
  if (ix !== null && ix > 45 && ix < 936 && Number.isFinite(iy) && Math.abs(iy) < 1200) {
    const imgH = Math.abs(iy - axis);
    const imgDir = iy >= axis ? 1 : -1;
    drawProjectedCandle(c, ix, axis, clamp(imgH, 8, 165), imgDir, imageType === 'real' ? 0.8 : 0.55);
    if (imageType === 'real') {
      let lblX = clamp(ix, lens + 46, 902);
      if (Math.abs(lblX - sx) < 60) {
        lblX = clamp(sx > lens + 120 ? sx - 62 : sx + 62, lens + 46, 902);
      }
      const lblY = lblX >= 746 ? 210 : axis - 14;
      uiText(c, lblX, lblY, 'Ảnh thật', C_FOCUS, 13, 'center', 500);
    } else {
      const lblX = clamp(ix, 58, lens - 46);
      uiText(c, lblX, axis + 46, 'Ảnh ảo', '#cba6ff', 13, 'center', 500);
    }
  }

  // Subtle focused glow point on the screen face when in sharp focus.
  if (screenFocused && iy !== null && !offStage) {
    dot(c, sx, clamp(iy, 212, 356), 4, '#fff6d6', C_FOCUS, 1.5);
  }

  // 5) Picture seen on the screen: plain dark rectangle with hairline border, no card.
  const vx = 776, vy = 54, vw = 160, vh = 130;
  const scx = vx + vw / 2;
  const scy = vy + vh / 2 + 6;
  c.fillStyle = '#0e1214';
  c.fillRect(vx, vy, vw, vh);
  c.strokeStyle = screenFocused ? C_FOCUS : C_LINE;
  c.lineWidth = 1;
  c.strokeRect(vx + 0.5, vy + 0.5, vw - 1, vh - 1);

  c.save();
  c.beginPath();
  c.rect(vx + 1, vy + 1, vw - 2, vh - 2);
  c.clip();

  line(c, vx, scy, vx + vw, scy, 'rgba(168, 179, 175, 0.12)', 1, [3, 3]);
  line(c, scx, vy + 22, scx, vy + vh, 'rgba(168, 179, 175, 0.12)', 1, [3, 3]);

  if (imageType === 'virtual') {
    const glow = c.createRadialGradient(scx, scy, 4, scx, scy, 62);
    glow.addColorStop(0, 'rgba(255, 210, 128, 0.22)');
    glow.addColorStop(1, 'rgba(255, 195, 100, 0)');
    c.fillStyle = glow;
    c.fillRect(vx, vy, vw, vh);
    uiText(c, scx, scy - 2, 'Không hứng được', '#d8cfe8', 12.5, 'center', 500);
    uiText(c, scx, scy + 16, 'ảnh ảo', '#d8cfe8', 12.5, 'center', 500);
  } else if (imageType === 'infinity') {
    const beam = c.createRadialGradient(scx, scy, 6, scx, scy, 58);
    beam.addColorStop(0, 'rgba(255, 224, 148, 0.26)');
    beam.addColorStop(1, 'rgba(255, 224, 148, 0)');
    c.fillStyle = beam;
    c.fillRect(vx, vy, vw, vh);
    uiText(c, scx, scy - 2, 'Ảnh ở vô cực', C_WARM, 12.5, 'center', 500);
    uiText(c, scx, scy + 16, '(tia ló song song)', C_MUTED, 12, 'center', 400);
  } else {
    // Existing size & defocus blur computation preserved verbatim.
    const defocus = Math.abs(safeScreen - di) / Math.max(1e-4, di);
    const blurRadius = screenFocused ? 0 : clamp(defocus * 26, 1.2, 26);
    const baseRefH = clamp((setup.objectHeight / 0.05) * 90, 44, 110);
    const projH = clamp(baseRefH * Math.abs(mag), 10, 118);
    const projBaseY = scy - projH * 0.44;

    const poolR = clamp(projH * 0.68 + blurRadius * 1.3, 22, 72);
    const pool = c.createRadialGradient(scx, scy, 4, scx, scy, poolR);
    pool.addColorStop(0, screenFocused ? 'rgba(255, 222, 145, 0.20)' : 'rgba(255, 206, 120, 0.13)');
    pool.addColorStop(1, 'rgba(255, 206, 120, 0)');
    c.fillStyle = pool;
    c.fillRect(vx, vy, vw, vh);

    drawBlurredProjectedCandle(c, scx, projBaseY, projH, blurRadius);
  }
  uiText(c, vx + 8, vy + 16, 'Ảnh trên màn', C_MUTED, 12, 'left', 500);
  c.restore();

  // 6) Quiet bottom bench notes.
  uiText(
    c, 26, 524,
    Math.abs(objH - setup.objectHeight * scale * 2.5) < 1
      ? 'Chiều cao vẽ phóng đại 2,5 lần so với chiều dài'
      : 'Chiều cao vẽ không theo tỉ lệ chiều dài',
    '#8b9692', 12.5, 'left', 400
  );
  const runs = [['f', C_MUTED, 'sci'], [` = ${formatCm(f)}`, C_MUTED, 'ui']];
  if (mag !== null) {
    runs.push([' · |', C_MUTED, 'ui'], ['k', C_MUTED, 'sci'], [`| = ${vi(Math.abs(mag), 2)}`, C_MUTED, 'ui']);
  }
  drawRuns(c, W - 26, 524, runs, { align: 'right', size: 13 });

  const handles = [
    { id: 'lens-object', x: ox, y: oy, r: 49 },
    { id: 'lens-screen', x: sx, y: axis + 112, r: 49 }
  ];

  if (!okRail || !okFoot || !okCandle || !okLens || !okScreen) {
    repaintOnReady(c, OPTICS_SPRITES, () => {
      c.clearRect(0, 0, W, H);
      const res = drawOpticalBench(c, P, opts);
      res.handles.forEach(h => grip(c, P, h));
    });
  }

  return {
    state: v,
    handles,
    readouts: [
      ['Vật – kính d', formatCm(d)],
      ['Kính – ảnh d′', formatCm(di)],
      ['Màn hứng', screenFocused ? `${formatCm(safeScreen)} · nét` : formatCm(safeScreen)]
    ]
  };
}
