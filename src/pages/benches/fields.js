/** Electromagnetic benches: Lorentz glass beam tube with Helmholtz coils, and hand generator with oscilloscope. */
import { createElectromagneticModel } from '../../core/electromagnetism.js';
import { lorentzView } from '../../core/lab-workbench-model.js';
import { drawSprite } from '../apparatus-sprites.js';
import { W, H, vi, clamp, benchPalette, line, curve, label, box, dot, arrow } from './bench-kit.js';

const DARK_VECTORS = benchPalette(true);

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
  return `thang ± ${vi(range, digits)} V`;
}

function drawCopperRingHalf(c, cx, cy, rx, ry, front) {
  // Back half sits behind the glass chamber; front half wraps over it for 3D Helmholtz depth.
  const start = front ? -Math.PI / 2 : Math.PI / 2;
  const end = front ? Math.PI / 2 : (Math.PI * 3) / 2;
  const bands = [
    { dr: 10, color: '#6b3715', width: 22 },
    { dr: 10, color: '#b86832', width: 16 },
    { dr: 10, color: '#df975d', width: 5 }
  ];
  for (const b of bands) {
    c.beginPath();
    c.ellipse(cx, cy, rx, ry + b.dr * 0.25, 0, start, end);
    c.strokeStyle = b.color;
    c.lineWidth = b.width;
    c.lineCap = 'butt';
    c.stroke();
  }
}

export function drawLorentz(c, P, { setup, time = 0 } = {}) {
  const model = createElectromagneticModel({ ...setup, mode: 'lorentz' });
  const state = model.at(time);
  const view = lorentzView(setup, time);
  const theta = Number(setup.pitchAngle) * Math.PI / 180;
  const sense = Math.sign(setup.charge) || 1;
  const straight = Number(setup.pitchAngle) <= 0 || Number(setup.speed) <= 0;
  const hasCircle = Number(setup.pitchAngle) > 0 && Number(setup.speed) > 0 && state.radius > 1e-9;

  // Darkened physics room so the phosphor beam trail inside the glass tube reads clearly in both themes.
  const roomBg = c.createLinearGradient(0, 0, 0, H);
  roomBg.addColorStop(0, '#0a121b');
  roomBg.addColorStop(0.84, '#0f1b27');
  roomBg.addColorStop(1, '#091017');
  c.fillStyle = roomBg;
  c.fillRect(0, 0, W, H);

  // Lab bench surface.
  c.fillStyle = '#16212c';
  c.fillRect(0, 456, W, H - 456);
  line(c, 0, 456, W, 456, '#2f4556', 2);

  // Quiet title on top-left (keeps x > 690, y < 48 completely clear for the host badge).
  label(c, 28, 34, 'Ống tia hạt trong cuộn Helmholtz', '#eef5f8', 17, 'left', 700);
  label(c, 28, 56, 'Từ trường đều B hướng sang phải giữa hai cuộn dây đồng', '#a8bec9', 14, 'left', 500);

  const srcX = 310, srcY = 305;
  const leftCoilX = 148, rightCoilX = 626;
  const coilRx = 30, coilRy = 138;
  const tubeX = 92, tubeY = 188, tubeW = 582, tubeH = 234;

  // Supporting metal stands for the Helmholtz coils.
  for (const cx of [leftCoilX, rightCoilX]) {
    box(c, cx - 20, 434, 40, 22, 4, '#243542', '#476173', 1.5);
    box(c, cx - 32, 450, 64, 8, 3, '#314756', '#567285', 1.5);
  }

  // Back halves of left and right copper Helmholtz coils.
  drawCopperRingHalf(c, leftCoilX, srcY, coilRx, coilRy, false);
  drawCopperRingHalf(c, rightCoilX, srcY, coilRx, coilRy, false);

  // Horizontal evacuated glass beam tube.
  const glassGrad = c.createLinearGradient(0, tubeY, 0, tubeY + tubeH);
  glassGrad.addColorStop(0, 'rgba(130, 185, 212, 0.14)');
  glassGrad.addColorStop(0.18, 'rgba(16, 33, 46, 0.72)');
  glassGrad.addColorStop(0.82, 'rgba(12, 26, 38, 0.80)');
  glassGrad.addColorStop(1, 'rgba(125, 178, 204, 0.15)');
  box(c, tubeX, tubeY, tubeW, tubeH, 112, glassGrad, '#4e758c', 2);

  // Crisp subtle glass specular bands (upper and lower tube curvature).
  line(c, tubeX + 95, tubeY + 12, tubeX + tubeW - 95, tubeY + 12, 'rgba(215, 240, 252, 0.24)', 3);
  line(c, tubeX + 115, tubeY + tubeH - 12, tubeX + tubeW - 115, tubeY + tubeH - 12, 'rgba(180, 220, 240, 0.14)', 2);

  // Clean magnetic field arrows (B to the right) inside the uniform region between coils.
  line(c, leftCoilX + 18, srcY, rightCoilX - 18, srcY, 'rgba(120, 170, 200, 0.28)', 1.5, [6, 6]);
  for (const fy of [218, 392]) {
    for (const fx of [206, 376, 514]) {
      arrow(c, fx, fy, fx + 46, fy, '#5b88a8', 2.5);
    }
  }
  label(c, 578, 223, 'B', '#8ec0e0', 15, 'left', 700);

  // Clip internal particle trail cleanly inside the glass chamber.
  c.save();
  c.beginPath();
  c.roundRect(tubeX + 3, tubeY + 3, tubeW - 6, tubeH - 6, 108);
  c.clip();

  // Faint dotted preview of the trajectory before running so the helix/straight line is obvious at t = 0.
  if (time <= 1e-6 && Number(setup.speed) > 0) {
    const previewDur = Math.min(2.2, Math.max(0.6, model.period));
    const previewPts = [];
    for (let i = 0; i <= 90; i++) {
      const p = lorentzView(setup, (previewDur * i) / 90);
      previewPts.push([srcX + p.x, srcY + p.y]);
    }
    curve(c, previewPts, 'rgba(92, 225, 197, 0.36)', 2.5, [5, 5]);
  }

  // Fading phosphor trail along the real path from lorentzView.
  if (time > 1e-6) {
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
      curve(c, pts, `rgba(48, 178, 158, ${(0.08 + 0.24 * fade).toFixed(3)})`, 7);
      curve(c, pts, `rgba(116, 242, 218, ${(0.15 + 0.85 * fade).toFixed(3)})`, 2.8);
    }
  }

  // Electron-gun style source extending left from the emission nozzle at (310, 305).
  // It turns with v: the barrel always points along the launch direction.
  c.save();
  c.translate(srcX, srcY);
  c.rotate(-theta);
  box(c, -70, -14, 56, 28, 5, '#2b3e4c', '#7494a8', 1.5);
  box(c, -60, -10, 12, 20, 2, '#9c623c', '#cf9063', 1);
  box(c, -14, -9, 14, 18, 3, '#466173', '#9ab8ca', 1.5);
  dot(c, -54, 0, 4, '#ffd073', null);
  c.restore();

  // Active particle inside the tube.
  const px = srcX + view.x;
  const py = srcY + view.y;
  dot(c, px, py, 10, 'rgba(92, 225, 197, 0.28)', DARK_VECTORS.accent, 2);
  dot(c, px, py, 5, '#e8fffb', null);
  c.restore();

  // Front halves of copper Helmholtz coils drawn over the glass tube.
  drawCopperRingHalf(c, leftCoilX, srcY, coilRx, coilRy, true);
  drawCopperRingHalf(c, rightCoilX, srcY, coilRx, coilRy, true);

  // Source label placed cleanly away from the velocity handle arc (x >= 310, y <= 305).
  label(c, 212, srcY - 24, 'Nguồn hạt', '#a8bec9', 14, 'left', 600);

  // Velocity vector from (310, 305), length 105 px at pitchAngle (host draws grip on its tip).
  const vx = srcX + 105 * Math.cos(theta);
  const vy = srcY - 105 * Math.sin(theta);
  if (Number(setup.pitchAngle) > 2) {
    c.beginPath();
    c.arc(srcX, srcY, 42, -theta, 0);
    c.strokeStyle = DARK_VECTORS.velocity;
    c.lineWidth = 2;
    c.stroke();
  }
  if (Number(setup.speed) > 0) {
    arrow(c, srcX, srcY, vx, vy, DARK_VECTORS.velocity, 3.5);
  } else {
    line(c, srcX, srcY, vx, vy, DARK_VECTORS.velocity, 2, [5, 5]);
  }
  // Keep velocity label well clear of radius 26 around the tip (vx, vy).
  const vLabelX = srcX + 52 * Math.cos(theta) - 18 * Math.sin(theta);
  const vLabelY = srcY - 52 * Math.sin(theta) - 18 * Math.cos(theta);
  label(c, vLabelX, vLabelY, 'v', DARK_VECTORS.velocity, 16, 'center', 700);
  label(c, srcX + 26, srcY + 62, `α = ${vi(setup.pitchAngle, 0)}°`, '#b8d7f5', 14, 'left', 600);

  // Second large view on the right: "Nhìn dọc theo B" (x from 700, y from 60, 240 x 264).
  const inX = 700, inY = 60, inW = 240, inH = 264;
  box(c, inX, inY, inW, inH, 12, '#101d28', '#355264', 1.5);
  label(c, inX + inW / 2, inY + 26, 'Nhìn dọc theo B', '#eef5f8', 15, 'center', 700);

  const cx = inX + inW / 2;
  const cy = inY + 140;
  const R = view.radius;

  // B-into-page symbol (⊗) matches existing convention.
  dot(c, cx, cy, 11, '#172a38', '#6893b0', 1.5);
  line(c, cx - 5, cy - 5, cx + 5, cy + 5, '#8ec0e0', 1.8);
  line(c, cx - 5, cy + 5, cx + 5, cy - 5, '#8ec0e0', 1.8);

  if (straight) {
    dot(c, cx, cy, 6, DARK_VECTORS.accent, '#0a1922', 1.5);
    const msg1 = Number(setup.speed) <= 0 ? 'v = 0: F = 0' : 'v song song B:';
    const msg2 = Number(setup.speed) <= 0 ? 'hạt đứng yên' : 'F = 0, đi thẳng';
    label(c, cx, inY + inH - 42, msg1, DARK_VECTORS.force, 14, 'center', 650);
    label(c, cx, inY + inH - 22, msg2, '#eef5f8', 14, 'center', 600);
  } else {
    // Circular projection in the plane perpendicular to B.
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.setLineDash([5, 5]);
    c.strokeStyle = 'rgba(92, 225, 197, 0.55)';
    c.lineWidth = 2;
    c.stroke();
    c.setLineDash([]);

    const fx = cx + view.face.x;
    const fy = cy + view.face.y;

    // Centripetal magnetic force arrow pointing strictly to the centre (never overshoots centre).
    const ux = -view.face.x / R;
    const uy = -view.face.y / R;
    const fMax = Math.max(8, Math.min(48, R - 4));
    const fLen = clamp(Math.abs(state.force) * 4, Math.min(32, fMax), fMax);
    const fTipX = fx + ux * fLen;
    const fTipY = fy + uy * fLen;
    arrow(c, fx, fy, fTipX, fTipY, DARK_VECTORS.force, 3);

    // Tangent velocity vector matches d(face)/dt of lorentzView.
    const tx = (sense * view.face.y) / R;
    const ty = (-sense * view.face.x) / R;
    const vLen = clamp(state.perpendicularSpeed * 2, 38, 54);
    const vTipX = clamp(fx + tx * vLen, inX + 16, inX + inW - 16);
    const vTipY = clamp(fy + ty * vLen, inY + 42, inY + inH - 44);
    arrow(c, fx, fy, vTipX, vTipY, DARK_VECTORS.velocity, 3);

    dot(c, fx, fy, 7.5, DARK_VECTORS.accent, '#0a1922', 2);

    // Non-overlapping vector labels inside inset.
    const fLblX = clamp(fx + ux * (fLen * 0.55) + tx * 14, inX + 18, inX + inW - 18);
    const fLblY = clamp(fy + uy * (fLen * 0.55) + ty * 14 + 5, inY + 46, inY + inH - 42);
    label(c, fLblX, fLblY, 'F', DARK_VECTORS.force, 14, 'center', 700);

    const vLblX = clamp(vTipX + tx * 12, inX + 20, inX + inW - 20);
    const vLblY = clamp(vTipY + ty * 12 + 5, inY + 46, inY + inH - 42);
    label(c, vLblX, vLblY, 'v⊥', DARK_VECTORS.velocity, 14, 'center', 700);

    label(c, cx, inY + inH - 14, 'Mũi tên & R không theo tỉ lệ', '#a8bec9', 14, 'center', 500);
  }

  // Compact key panel below the right inset.
  const legY = 338;
  box(c, inX, legY, inW, 104, 10, '#101d28', '#2a4152', 1.5);
  label(c, inX + 14, legY + 26, '⊗  B hướng vào mặt phẳng', '#a8bec9', 14, 'left', 500);
  label(c, inX + 14, legY + 52, '→  v⊥ tiếp tuyến quỹ đạo', DARK_VECTORS.velocity, 14, 'left', 600);
  label(c, inX + 14, legY + 78, '→  F luôn hướng vào tâm', DARK_VECTORS.force, 14, 'left', 600);

  // Bench status line on the lab table.
  const benchNote = straight
    ? (Number(setup.speed) <= 0 ? 'v = 0: F = 0, hạt đứng yên tại nguồn' : 'v song song B: F = 0, đi thẳng')
    : (Number(setup.pitchAngle) >= 89.5 ? 'v vuông góc B: hạt chuyển động tròn đều' : 'v tạo góc α với B: quỹ đạo xoắn ốc dọc theo B');
  label(c, 28, 504, benchNote, straight ? DARK_VECTORS.force : '#d7eaef', 15, 'left', 600);
  label(c, W - 28, 504, `q = ${vi(setup.charge, 1)} C · v = ${vi(setup.speed, 1)} m/s`, '#a8bec9', 14, 'right', 500);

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

export function drawInduction(c, P, { setup, time = 0 } = {}) {
  const dark = P.bg === '#0e2029';
  const model = createElectromagneticModel({ ...setup, mode: 'induction' });
  const period = model.period;
  // Wrap t into [0, period) so periodic waveforms keep running past model.duration = 3/f.
  const sampleAt = t => {
    const wrapped = ((t % period) + period) % period;
    return model.at(wrapped);
  };
  const state = sampleAt(time);
  const peakEmf = Math.max(1e-6, Math.abs(model.at(period / 4).emf));
  const peakFlux = Math.max(1e-9, Math.abs(model.at(0).flux));
  const emfRange = niceScale(peakEmf);

  // Full background: clean laboratory wall + workbench tabletop.
  c.fillStyle = P.bg;
  c.fillRect(0, 0, W, H);
  c.fillStyle = dark ? '#132731' : '#e2eae9';
  c.fillRect(0, 344, W, H - 344);
  line(c, 0, 344, W, 344, P.edge, 2);

  // 1) OSCILLOSCOPE (top-left: x 22..366, y 20..280).
  const ox = 22, oy = 20, ow = 344, oh = 260;
  box(c, ox, oy, ow, oh, 12, P.panel, P.edge, 2);
  label(c, ox + 14, oy + 24, 'DAO ĐỘNG KÍ', P.ink, 14, 'left', 750);
  label(c, ox + ow - 14, oy + 24, formatScaleV(emfRange), P.muted, 14, 'right', 600);

  const sx = ox + 14, sy = oy + 36, sw = ow - 28, sh = 178;
  box(c, sx, sy, sw, sh, 8, '#0c1c20', dark ? '#35525d' : '#506a72', 1.5);

  // Oscilloscope graticule grid.
  const midY = sy + sh / 2;
  for (let i = 1; i < 8; i++) {
    const gx = sx + (sw * i) / 8;
    line(c, gx, sy + 2, gx, sy + sh - 2, 'rgba(130, 185, 195, 0.14)', 1);
  }
  for (let j = 1; j < 4; j++) {
    const gy = sy + (sh * j) / 4;
    line(c, sx + 2, gy, sx + sw - 2, gy, j === 2 ? 'rgba(160, 210, 218, 0.42)' : 'rgba(130, 185, 195, 0.14)', j === 2 ? 1.5 : 1);
  }

  // Scrolling traces over 2 periods ending at the right live cursor.
  const windowSec = 2 * period;
  const traceLeft = sx + 8;
  const traceRight = sx + sw - 12;
  const traceW = traceRight - traceLeft;
  const halfAmpPx = sh * 0.41;
  const emfPts = [];
  const fluxPts = [];
  const steps = 120;
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const tSample = time - windowSec * (1 - frac);
    const st = sampleAt(tSample);
    const px = traceLeft + frac * traceW;
    emfPts.push([px, midY - clamp(st.emf / emfRange, -1, 1) * halfAmpPx]);
    fluxPts.push([px, midY - clamp(st.flux / peakFlux, -1, 1) * (halfAmpPx * 0.78)]);
  }
  curve(c, fluxPts, '#86baff', 2, [6, 4]);
  curve(c, emfPts, '#5ce1c5', 3);

  // Live points at current time on the right edge of the oscilloscope screen.
  const curEmfY = midY - clamp(state.emf / emfRange, -1, 1) * halfAmpPx;
  const curFluxY = midY - clamp(state.flux / peakFlux, -1, 1) * (halfAmpPx * 0.78);
  line(c, traceRight, sy + 6, traceRight, sy + sh - 6, 'rgba(234, 245, 246, 0.35)', 1, [3, 3]);
  dot(c, traceRight, curFluxY, 4.5, '#86baff', '#0c1c20', 1.5);
  dot(c, traceRight, curEmfY, 6, '#5ce1c5', '#0c1c20', 2);

  // Oscilloscope bottom legend.
  const legY = oy + oh - 19;
  line(c, ox + 14, legY - 5, ox + 32, legY - 5, P.accent, 3);
  label(c, ox + 38, legY, 'e(t)', P.ink, 14, 'left', 650);
  line(c, ox + 78, legY - 5, ox + 96, legY - 5, P.velocity, 2, [5, 3]);
  label(c, ox + 102, legY, 'Φ(t)', P.ink, 14, 'left', 650);
  label(c, ox + ow - 30, legY, 'e cực đại khi Φ = 0', P.muted, 14, 'right', 550);

  // 2) WIRES connecting coil to both needle voltmeter and oscilloscope.
  const coilCX = 438, coilCY = 248;
  const meterX = 22, meterY = 304, meterW = 244, meterH = 212;
  const wireColorA = dark ? '#d98a5f' : '#a8532a';
  const wireColorB = dark ? '#86baff' : '#2c64b0';

  // Coil terminals at bottom of bobbin -> meter right binding posts.
  curve(c, [[410, 356], [410, 424], [316, 424], [meterX + meterW, 424]], wireColorA, 3);
  curve(c, [[466, 356], [466, 456], [316, 456], [meterX + meterW, 456]], wireColorB, 3);
  // Tap from coil up to oscilloscope input port.
  curve(c, [[410, 356], [386, 356], [386, 232], [ox + ow, 232]], P.metalDark, 2, [4, 3]);

  // 3) NEEDLE METER wired to the coil (bottom-left: x 24..268, y 304..516).
  box(c, meterX, meterY, meterW, meterH, 12, P.panel, P.edge, 2);
  // Meter scale face stays light-ivory so black graduations and red needle stay crisp in both themes.
  box(c, meterX + 14, meterY + 14, meterW - 28, 124, 8, '#f4f7f6', '#7b929a', 1.5);
  const pivotX = meterX + meterW / 2;
  const pivotY = meterY + 122;
  const swing = u => -Math.PI / 2 + u * 0.96;

  // Graduated arc and ticks.
  c.beginPath();
  c.arc(pivotX, pivotY, 84, swing(-1), swing(1));
  c.strokeStyle = '#536c75';
  c.lineWidth = 1.5;
  c.stroke();
  for (let n = -4; n <= 4; n++) {
    const a = swing(n / 4);
    const r0 = n % 2 === 0 ? 72 : 77;
    line(c, pivotX + r0 * Math.cos(a), pivotY + r0 * Math.sin(a), pivotX + 86 * Math.cos(a), pivotY + 86 * Math.sin(a), '#1d3640', n % 4 === 0 ? 2.5 : 1.5);
  }
  label(c, pivotX - 64, meterY + 52, '−', '#12303a', 15, 'center', 700);
  label(c, pivotX, meterY + 34, '0', '#12303a', 14, 'center', 700);
  label(c, pivotX + 64, meterY + 52, '+', '#12303a', 15, 'center', 700);

  const needleAngle = swing(clamp(state.emf / emfRange, -1, 1));
  line(c, pivotX, pivotY, pivotX + 78 * Math.cos(needleAngle), pivotY + 78 * Math.sin(needleAngle), '#c0392b', 3);
  dot(c, pivotX, pivotY, 7, '#27424f', '#eef5f6', 1.5);

  label(c, pivotX, meterY + 166, `e = ${vi(state.emf, peakEmf < 0.05 ? 3 : 2)} V`, P.ink, 16, 'center', 700);
  label(c, pivotX, meterY + 190, formatScaleV(emfRange), P.muted, 14, 'center', 550);
  dot(c, meterX + meterW, 424, 5, wireColorA, P.panel, 1.5);
  dot(c, meterX + meterW, 456, 5, wireColorB, P.panel, 1.5);

  // 4) HAND GENERATOR: mechanical belt from crank (735, 395) to rotating magnet (564, 250) + big coil.
  const magX = 564, magY = 250;
  const dialX = 735, dialY = 395;
  const theta = 2 * Math.PI * Number(setup.frequency) * time;

  // Drive belt connecting hand-crank wheel to magnet axle.
  const beltAngle = Math.atan2(dialY - magY, dialX - magX);
  const bx = -Math.sin(beltAngle) * 16;
  const by = Math.cos(beltAngle) * 16;
  line(c, magX + bx, magY + by, dialX + bx, dialY + by, P.metalDark, 3.5);
  line(c, magX - bx, magY - by, dialX - bx, dialY - by, P.metalDark, 3.5);

  // Subtle magnetic flux arcs between magnet and coil (brightest when |cos(theta)| is near 1).
  const fluxCoupling = Math.abs(Math.cos(theta));
  if (fluxCoupling > 0.08) {
    c.save();
    c.globalAlpha = 0.14 + 0.36 * fluxCoupling;
    for (const dy of [-34, 0, 34]) {
      line(c, coilCX - 46, coilCY + dy, magX - 18, magY + dy * 0.4, P.velocity, 2, [6, 5]);
    }
    c.restore();
  }

  // Big coil on a stand (uses existing coil sprite with detailed vector fallback).
  box(c, coilCX - 58, 340, 116, 16, 4, P.metalDark, P.edge, 1.5);
  if (!drawSprite(c, 'coil', coilCX - 86, coilCY - 110, 172, 206)) {
    box(c, coilCX - 60, coilCY - 80, 14, 160, 4, '#70492e', '#3f2818', 1.5);
    box(c, coilCX + 46, coilCY - 80, 14, 160, 4, '#70492e', '#3f2818', 1.5);
    for (let i = 0; i < 8; i++) {
      const cx = coilCX - 42 + i * 12;
      box(c, cx - 5, coilCY - 68, 10, 136, 5, '#c47238', '#783e18', 1.2);
      line(c, cx - 2, coilCY - 60, cx - 2, coilCY + 60, '#eaa56e', 2);
    }
  }
  dot(c, 410, 356, 4.5, wireColorA, P.panel, 1.5);
  dot(c, 466, 356, 4.5, wireColorB, P.panel, 1.5);
  label(c, coilCX, 120, `Cuộn dây · ${vi(setup.turns, 0)} vòng`, P.ink, 14, 'center', 650);

  // Rotating bar magnet beside the coil (horizontal at t = 0 so flux = BA cos(0) is maximum).
  // Stand pillar behind the magnet axle.
  box(c, magX - 10, magY, 20, 96, 4, P.metalDark, P.edge, 1.5);
  box(c, magX - 28, 340, 56, 12, 3, P.metal, P.metalDark, 1.5);

  c.save();
  c.translate(magX, magY);
  c.rotate(theta);
  box(c, -60, -21, 60, 42, 5, '#c9493b', '#7d241b', 1.5);
  box(c, 0, -21, 60, 42, 5, '#2b6cb0', '#1a426e', 1.5);
  label(c, -30, 7, 'N', '#ffffff', 20, 'center', 750);
  label(c, 30, 7, 'S', '#ffffff', 20, 'center', 750);
  dot(c, 0, 0, 8, P.metal, P.metalDark, 2);
  c.restore();
  label(c, magX, 156, 'Nam châm quay', P.ink, 15, 'center', 650);

  // 5) HAND-CRANK DIAL centred at (735, 395), radius 50 (keep radius 26 around grip free of text!).
  // Outer tick arc matching benchHandlePoint('electromagnetic-induction'): angle from -2.4 to +2.4 rad.
  const freqFrac = clamp((Number(setup.frequency) - 0.1) / 4.9, 0, 1);
  dot(c, dialX, dialY, 56, P.panel, P.edge, 2);
  for (let i = 0; i <= 10; i++) {
    const a = -2.4 + (4.8 * i) / 10;
    const active = i / 10 <= freqFrac + 0.01;
    const r0 = i % 5 === 0 ? 45 : 49;
    line(c, dialX + r0 * Math.cos(a), dialY - r0 * Math.sin(a), dialX + 54 * Math.cos(a), dialY - 54 * Math.sin(a), active ? P.accent : P.metalDark, i % 5 === 0 ? 2.5 : 1.5);
  }
  dot(c, dialX, dialY, 44, dark ? '#183440' : '#edf2f2', P.metalDark, 2);
  // Inner spinning crank arm tied to theta (distinct from outer frequency grip at r = 47).
  line(c, dialX, dialY, dialX + 28 * Math.cos(theta), dialY - 28 * Math.sin(theta), P.metalDark, 5);
  dot(c, dialX + 28 * Math.cos(theta), dialY - 28 * Math.sin(theta), 6, P.accent, P.panel, 2);
  dot(c, dialX, dialY, 8, P.metal, P.metalDark, 2);

  // Dial caption placed safely below the dial + 26 px grip exclusion zone (395 + 47 + 26 = 468).
  label(c, dialX, 496, `Tay quay tần số · f = ${vi(setup.frequency, 1)} Hz`, P.ink, 15, 'center', 650);

  // 6) Compact circuit/coil parameters card (top-right, strictly below y = 48).
  const cardX = 706, cardY = 66, cardW = 230, cardH = 148;
  box(c, cardX, cardY, cardW, cardH, 10, P.panel, P.edge, 1.5);
  label(c, cardX + 14, cardY + 26, 'Thông số máy phát', P.ink, 14, 'left', 700);
  label(c, cardX + 14, cardY + 54, `B cực đại: ${vi(setup.magneticField, 2)} T`, P.muted, 14, 'left', 550);
  label(c, cardX + 14, cardY + 80, `Diện tích S: ${vi(setup.area * 1e4, 1)} cm²`, P.muted, 14, 'left', 550);
  label(c, cardX + 14, cardY + 106, `Điện trở R: ${vi(setup.resistance, 0)} Ω`, P.muted, 14, 'left', 550);
  const curAbs = Math.abs(state.current);
  label(c, cardX + 14, cardY + 132, `Dòng I = e/R: ${vi(state.current, curAbs > 0 && curAbs < 0.05 ? 3 : 2)} A`, P.accent, 14, 'left', 650);

  return {
    readouts: [
      ['Suất điện động e', `${vi(state.emf, peakEmf < 0.05 ? 3 : 2)} V`],
      ['Từ thông Φ', formatFlux(state.flux)],
      ['Tần số f', `${vi(setup.frequency, 1)} Hz`]
    ]
  };
}
