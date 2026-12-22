/** Dark optics room bench for a thin convex lens, with principal rays and defocused screen front view. */
import { opticalBench } from '../../core/lab-16-physics.js';
import { W, H, vi, clamp, line, label, box, dot } from './bench-kit.js';

function formatCm(metres) {
  if (metres === null || !Number.isFinite(metres)) return 'Vô cực';
  if (Math.abs(metres) >= 100) return `${vi(metres, 1)} m`;
  return `${vi(metres * 100, 1)} cm`;
}

function drawRayWithArrow(c, x1, y1, x2, y2, color, width = 2.4, dash = [], arrowFrac = 0.52) {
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
  const sz = 9;
  c.beginPath();
  c.moveTo(ax, ay);
  c.lineTo(ax - sz * Math.cos(a - 0.45), ay - sz * Math.sin(a - 0.45));
  c.lineTo(ax - sz * Math.cos(a + 0.45), ay - sz * Math.sin(a + 0.45));
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

function drawSaddle(c, x, railTopY, poleTopY, accent = '#547182') {
  // Metal optical carrier riding on the rail, with vertical post up to the instrument.
  line(c, x, poleTopY, x, railTopY, '#758f9e', 5);
  box(c, x - 20, railTopY - 12, 40, 16, 4, '#2c414f', accent, 1.5);
  box(c, x - 12, railTopY - 20, 24, 9, 3, '#3b5566', '#89a7b8', 1);
}

/** Upright (dir = -1) or inverted (dir = +1) luminous candle spanning from baseY to baseY + dir * h. */
function drawCandle(c, cx, baseY, h, dir, alpha = 1) {
  if (h < 4) return;
  const waxH = h * 0.52;
  const flameH = h * 0.46;
  const waxW = clamp(h * 0.22, 5, 22);
  const flameW = clamp(h * 0.17, 4, 16);
  const waxTop = baseY + dir * waxH;
  const tipY = baseY + dir * h;

  c.save();
  c.globalAlpha = alpha;

  // Wax cylinder.
  const yMin = Math.min(baseY, waxTop);
  box(c, cx - waxW / 2, yMin, waxW, Math.abs(waxH), 3, '#efe6d5', '#b9aa8f', 1);

  // Dark wick.
  line(c, cx, waxTop, cx, waxTop + dir * Math.max(2, h * 0.05), '#3a2d24', 1.6);

  // Outer warm flame teardrop.
  const fBase = waxTop + dir * (h * 0.04);
  c.beginPath();
  c.moveTo(cx, tipY);
  c.bezierCurveTo(
    cx + flameW, fBase + dir * flameH * 0.55,
    cx + flameW * 0.85, fBase,
    cx, fBase
  );
  c.bezierCurveTo(
    cx - flameW * 0.85, fBase,
    cx - flameW, fBase + dir * flameH * 0.55,
    cx, tipY
  );
  c.fillStyle = '#ffac38';
  c.fill();

  // Inner bright incandescent core.
  const coreTip = fBase + dir * flameH * 0.72;
  c.beginPath();
  c.moveTo(cx, coreTip);
  c.bezierCurveTo(
    cx + flameW * 0.48, fBase + dir * flameH * 0.4,
    cx + flameW * 0.42, fBase + dir * flameH * 0.06,
    cx, fBase + dir * flameH * 0.06
  );
  c.bezierCurveTo(
    cx - flameW * 0.42, fBase + dir * flameH * 0.06,
    cx - flameW * 0.48, fBase + dir * flameH * 0.4,
    cx, coreTip
  );
  c.fillStyle = '#fff8dc';
  c.fill();
  c.restore();
}

function drawBlurredProjectedCandle(c, cx, baseY, h, blurRadius) {
  if (blurRadius <= 0.01) {
    drawCandle(c, cx, baseY, h, 1, 1);
    return;
  }
  // Safari-safe defocus blur: draw multiple low-alpha copies on concentric offset rings (no ctx.filter).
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
    drawCandle(c, cx + dx, baseY + dy, h, 1, (w / weightSum) * 2.2 * energyFactor);
  }
}

export function drawOpticalBench(c, P, { setup, screenDistance = 0.15 } = {}) {
  const safeScreen = Number.isFinite(screenDistance) && screenDistance > 0 ? screenDistance : 0.15;
  const v = opticalBench(setup, safeScreen);
  const {
    lensX: lens, axisY: axis, objectX: ox, objectTipY: oy,
    screenX: sx, imageX: ix, imageTipY: iy, scale,
    objectDistance: d, focalLength: f, imageDistance: di,
    magnification: mag, imageType, screenFocused
  } = v;

  // Dark optics laboratory background (dark in both themes with explicit high-contrast light text).
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0a1017');
  bg.addColorStop(0.84, '#101922');
  bg.addColorStop(1, '#080d12');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  // Dark optical table surface.
  c.fillStyle = '#141e27';
  c.fillRect(0, 466, W, H - 466);
  line(c, 0, 466, W, 466, '#2b3e4c', 2);

  // Top-left header and live status (strictly clear of HTML badge x > 690, y < 48).
  label(c, 26, 34, 'Bàn quang học · Thấu kính hội tụ', '#eef4f7', 17, 'left', 700);
  const statusText = imageType === 'infinity'
    ? 'Vật tại tiêu điểm (d = f): tia ló song song, ảnh ở vô cực'
    : imageType === 'virtual'
      ? 'Ảnh ảo, cùng chiều: không hứng được trên màn'
      : screenFocused
        ? 'Ảnh thật, ngược chiều: màn đang đúng vị trí lấy nét'
        : 'Ảnh thật, ngược chiều: kéo màn tới vị trí ảnh để lấy nét';
  label(c, 26, 56, statusText, screenFocused ? '#6ce8cb' : '#ffd073', 14, 'left', 600);

  // 1) OPTICAL RAIL WITH CM SCALE (0 cm at lensX = 495).
  const railTop = 446;
  box(c, 24, railTop, W - 48, 22, 4, '#243440', '#5a7485', 1.5);
  line(c, 26, railTop + 3, W - 26, railTop + 3, '#6d8a9c', 2);
  for (let cm = -80; cm <= 80; cm += 5) {
    const x = lens + (cm * scale) / 100;
    if (x < 34 || x > W - 34) continue;
    const major = cm % 10 === 0;
    line(c, x, railTop + 22, x, railTop + (major ? 35 : 29), major ? '#b7cbd5' : '#6c8491', major ? 1.8 : 1);
    if (major) {
      label(c, x, railTop + 51, String(Math.abs(cm)), '#b7cbd5', 14, 'center', 550);
    }
  }
  label(c, W - 10, railTop + 51, 'cm', '#a9bcc6', 14, 'right', 600);

  // Principal optical axis.
  line(c, 26, axis, W - 26, axis, '#587282', 1.8, [9, 7]);

  // Focal points F and F′.
  const fPx = f * scale;
  const fLeft = lens - fPx;
  const fRight = lens + fPx;
  if (fLeft >= 30 && fLeft <= W - 30) {
    dot(c, fLeft, axis, 5, '#ffd073', '#101922', 1.5);
    label(c, Math.min(fLeft, lens - 22), axis + 26, 'F', '#ffd073', 15, 'center', 700);
  }
  if (fRight >= 30 && fRight <= W - 30) {
    dot(c, fRight, axis, 5, '#ffd073', '#101922', 1.5);
    label(c, Math.max(fRight, lens + 22), axis + 26, 'F′', '#ffd073', 15, 'center', 700);
  }

  // 2) SLIDING SADDLES & INSTRUMENTS.
  // Object candle on saddle (handle is at (ox, oy); host draws grip there).
  const objH = axis - oy;
  if (ox >= 24 && ox <= lens - 8) {
    drawSaddle(c, ox, railTop, axis + 6, '#d99559');
    box(c, ox - 14, axis, 28, 7, 2, '#9a6b3e', '#d6a46f', 1);
    drawCandle(c, ox, axis, objH, -1, 1);
    const objLblX = clamp(ox, 44, lens - 46);
    label(c, objLblX, railTop - 26, 'Vật', '#ffd58a', 14, 'center', 650);
  } else if (ox < 24) {
    // Object sits off-stage to the left when d > ~0.9 m; rays still use exact ox, oy.
    box(c, 26, axis - 52, 186, 30, 8, 'rgba(20, 34, 44, 0.9)', '#d99559', 1.2);
    label(c, 36, axis - 32, `← Vật ở d = ${formatCm(d)}`, '#ffd58a', 14, 'left', 600);
  }

  // Convex glass lens in ring holder on saddle at lensX = 495.
  const lensTop = 142;
  const lensBot = 428;
  drawSaddle(c, lens, railTop, lensBot, '#76b5db');
  // Ring holder top/bottom clamps.
  box(c, lens - 18, lensTop - 8, 36, 10, 3, '#4c6778', '#8eb0c4', 1.2);
  box(c, lens - 18, lensBot - 2, 36, 10, 3, '#4c6778', '#8eb0c4', 1.2);
  // Visible biconvex glass profile.
  const lensHalfW = 16;
  const glassGrad = c.createLinearGradient(lens - lensHalfW, 0, lens + lensHalfW, 0);
  glassGrad.addColorStop(0, 'rgba(138, 206, 242, 0.34)');
  glassGrad.addColorStop(0.45, 'rgba(210, 240, 255, 0.14)');
  glassGrad.addColorStop(1, 'rgba(120, 192, 232, 0.30)');
  c.beginPath();
  c.moveTo(lens, lensTop);
  c.quadraticCurveTo(lens + lensHalfW * 1.9, axis, lens, lensBot);
  c.quadraticCurveTo(lens - lensHalfW * 1.9, axis, lens, lensTop);
  c.closePath();
  c.fillStyle = glassGrad;
  c.fill();
  c.strokeStyle = '#9fd5f5';
  c.lineWidth = 2;
  c.stroke();
  // Specular highlight curve inside glass.
  c.beginPath();
  c.moveTo(lens - 4, lensTop + 26);
  c.quadraticCurveTo(lens - 12, axis, lens - 4, lensBot - 26);
  c.strokeStyle = 'rgba(235, 248, 255, 0.35)';
  c.lineWidth = 2;
  c.stroke();
  label(c, lens, lensTop - 18, 'Thấu kính', '#9fd5f5', 14, 'center', 650);

  // White projection screen on a sliding stand (kept below inset bottom y = 228 so it never collides).
  const offStage = lens + safeScreen * scale > sx + 1;
  const scrTop = 240;
  const scrBot = 418;
  drawSaddle(c, sx, railTop, scrBot, screenFocused ? '#6ce8cb' : '#7f99a6');
  // Slight 3D board edge + crisp matte white face.
  box(c, sx - 6, scrTop, 12, scrBot - scrTop, 3, screenFocused ? '#e8fff7' : '#d5e0e5', screenFocused ? '#6ce8cb' : '#7e97a3', 2);
  line(c, sx - 5, scrTop + 3, sx - 5, scrBot - 3, '#ffffff', 2);
  // Keep label clear of screen handle at (sx, 397) and inset at (x >= 762, y <= 228).
  if (sx < 746) {
    label(c, sx, scrTop - 10, 'Màn', screenFocused ? '#6ce8cb' : '#dce8ee', 14, 'center', 650);
  } else {
    label(c, sx - 14, scrTop + 18, offStage ? `Màn ở ${formatCm(safeScreen)} →` : 'Màn', screenFocused ? '#6ce8cb' : '#dce8ee', 14, 'right', 650);
  }

  // 3) CLEAN PRINCIPAL RAYS in warm yellow and warm white with small arrowheads.
  const endX = 934;
  const centralSlope = (axis - oy) / (lens - ox);
  const parallelSlope = (axis - oy) / fPx;
  const ray1StartX = Math.max(20, ox);

  // Ray 1: parallel to axis from object tip to lens, then refracted through far focus F′.
  drawRayWithArrow(c, ray1StartX, oy, lens, oy, '#ffd978', 2.4, [], 0.5);
  const ray1EndY = oy + (endX - lens) * parallelSlope;
  const ray1AtScreenY = oy + (sx - lens) * parallelSlope;
  drawRayWithArrow(c, lens, oy, sx, ray1AtScreenY, '#ffd978', 2.4, [], 0.55);
  if (sx < endX - 6) {
    line(c, sx, ray1AtScreenY, endX, ray1EndY, 'rgba(255, 217, 120, 0.34)', 1.8, [5, 5]);
  }

  // Ray 2: straight through optical center O without deviation.
  const ray2StartX = Math.max(20, ox);
  const ray2StartY = oy + (ray2StartX - ox) * centralSlope;
  const ray2AtScreenY = axis + (sx - lens) * centralSlope;
  const ray2EndY = axis + (endX - lens) * centralSlope;
  drawRayWithArrow(c, ray2StartX, ray2StartY, lens, axis, '#eef7f5', 2.1, [], 0.5);
  drawRayWithArrow(c, lens, axis, sx, ray2AtScreenY, '#eef7f5', 2.1, [], 0.55);
  if (sx < endX - 6) {
    line(c, sx, ray2AtScreenY, endX, ray2EndY, 'rgba(238, 247, 245, 0.32)', 1.6, [5, 5]);
  }

  // Virtual image backward dashed extensions.
  if (imageType === 'virtual' && ix !== null && Number.isFinite(iy)) {
    // Clip long backward rays gracefully if virtual image lies far off-stage.
    const tClip = ix < 24 ? (24 - lens) / (ix - lens) : 1;
    const vxEnd = lens + (ix - lens) * tClip;
    const vy1End = oy + (iy - oy) * tClip;
    const vy2End = axis + (iy - axis) * tClip;
    line(c, lens, oy, vxEnd, vy1End, 'rgba(255, 217, 120, 0.65)', 1.8, [6, 5]);
    line(c, lens, axis, vxEnd, vy2End, 'rgba(238, 247, 245, 0.6)', 1.8, [6, 5]);
  }

  // Image representation on the bench when on-stage.
  if (ix !== null && ix > 45 && ix < 936 && Number.isFinite(iy) && Math.abs(iy) < 1200) {
    const imgH = Math.abs(iy - axis);
    const imgDir = iy >= axis ? 1 : -1;
    drawCandle(c, ix, axis, clamp(imgH, 8, 175), imgDir, imageType === 'real' ? 0.82 : 0.62);
    const imgColor = imageType === 'real' ? '#6ce8cb' : '#d0a8ff';
    // Place real-image label above the axis (free of rays and screen handle at y = 397),
    // and virtual-image label below the axis (free of rays and object handle at y = oy).
    if (imageType === 'real') {
      const lblX = clamp(ix, lens + 46, 902);
      const lblY = lblX >= 736 ? 258 : axis - 16;
      label(c, lblX, lblY, 'Ảnh thật', imgColor, 14, 'center', 650);
    } else {
      const lblX = clamp(ix, 58, lens - 46);
      label(c, lblX, axis + 48, 'Ảnh ảo', imgColor, 14, 'center', 650);
    }
  }

  // Subtle focus marker dot where the focused image hits the white screen on the bench.
  if (screenFocused && iy !== null && !offStage) {
    dot(c, sx - 4, clamp(iy, scrTop + 8, scrBot - 8), 5.5, '#fff4cf', '#6ce8cb', 2);
  }

  // 4) FRONT VIEW OF THE SCREEN (top-right inset, below y = 52: 174 x 172).
  const inX = 762, inY = 56, inW = 174, inH = 172;
  box(c, inX, inY, inW, inH, 10, '#16222c', screenFocused ? '#6ce8cb' : '#4a6575', screenFocused ? 2 : 1.5);
  label(c, inX + inW / 2, inY + 21, 'Ảnh trên màn', '#eef4f7', 14, 'center', 700);

  const vx = inX + 8, vy = inY + 28, vw = inW - 16, vh = inH - 36;
  const scx = vx + vw / 2;
  const scy = vy + vh / 2;
  box(c, vx, vy, vw, vh, 5, '#19222a', '#354b58', 1);

  c.save();
  c.beginPath();
  c.roundRect(vx + 1, vy + 1, vw - 2, vh - 2, 4);
  c.clip();

  // Faint optical-axis crosshair on the screen front view.
  line(c, vx, scy, vx + vw, scy, 'rgba(180, 205, 218, 0.14)', 1, [4, 4]);
  line(c, scx, vy, scx, vy + vh, 'rgba(180, 205, 218, 0.14)', 1, [4, 4]);

  if (imageType === 'virtual') {
    const glow = c.createRadialGradient(scx, scy, 4, scx, scy, 70);
    glow.addColorStop(0, 'rgba(255, 214, 130, 0.24)');
    glow.addColorStop(0.65, 'rgba(255, 195, 100, 0.08)');
    glow.addColorStop(1, 'rgba(255, 195, 100, 0)');
    c.fillStyle = glow;
    c.fillRect(vx, vy, vw, vh);
    label(c, scx, scy - 6, 'Không hứng được', '#f0e4ff', 14, 'center', 650);
    label(c, scx, scy + 15, 'ảnh ảo', '#f0e4ff', 14, 'center', 650);
  } else if (imageType === 'infinity') {
    const beam = c.createRadialGradient(scx, scy, 8, scx, scy, 64);
    beam.addColorStop(0, 'rgba(255, 224, 148, 0.28)');
    beam.addColorStop(1, 'rgba(255, 224, 148, 0)');
    c.fillStyle = beam;
    c.fillRect(vx, vy, vw, vh);
    label(c, scx, scy - 6, 'Ảnh ở vô cực', '#ffe29c', 14, 'center', 650);
    label(c, scx, scy + 15, '(tia ló song song)', '#c3d5de', 14, 'center', 550);
  } else {
    // Real inverted image scaled with |magnification|, blurred strictly by defocus |s - d'| / d'.
    const defocus = Math.abs(safeScreen - di) / Math.max(1e-4, di);
    const blurRadius = screenFocused ? 0 : clamp(defocus * 26, 1.2, 26);
    const baseRefH = clamp((setup.objectHeight / 0.05) * 90, 44, 110);
    const projH = clamp(baseRefH * Math.abs(mag), 10, 118);
    const projBaseY = scy - projH * 0.44;

    // Soft illumination pool on the screen behind the projected candle.
    const poolR = clamp(projH * 0.72 + blurRadius * 1.4, 24, 78);
    const pool = c.createRadialGradient(scx, scy, 4, scx, scy, poolR);
    pool.addColorStop(0, screenFocused ? 'rgba(255, 225, 150, 0.22)' : 'rgba(255, 210, 125, 0.14)');
    pool.addColorStop(1, 'rgba(255, 210, 125, 0)');
    c.fillStyle = pool;
    c.fillRect(vx, vy, vw, vh);

    drawBlurredProjectedCandle(c, scx, projBaseY, projH, blurRadius);
  }
  c.restore();

  // Bottom bench notes (keeps vertical exaggeration statement as required).
  label(c, 26, 526, Math.abs(objH - setup.objectHeight * scale * 2.5) < 1 ? 'Chiều cao vẽ phóng đại 2,5 lần so với chiều dài' : 'Chiều cao vẽ không theo tỉ lệ chiều dài', '#a9bcc6', 14, 'left', 550);
  label(c, W - 26, 526, `f = ${formatCm(f)}${mag !== null ? ` · |k| = ${vi(Math.abs(mag), 2)}` : ''}`, '#a9bcc6', 14, 'right', 550);

  return {
    state: v,
    handles: [
      { id: 'lens-object', x: ox, y: oy, r: 49 },
      { id: 'lens-screen', x: sx, y: axis + 112, r: 49 }
    ],
    readouts: [
      ['Vật – kính d', formatCm(d)],
      ['Kính – ảnh d′', formatCm(di)],
      ['Màn hứng', screenFocused ? `${formatCm(safeScreen)} · nét` : formatCm(safeScreen)]
    ]
  };
}
