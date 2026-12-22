/** Overhead 2-D ripple tank for two-source wave interference, with shared-axis bisector traces and phase lever. */
import { interferenceDisplacement, waveSpeed } from '../../core/lab-16-physics.js';
import { contactShadow } from '../../engines/apparatus.js';
import { W, H, vi, clamp, line, curve, dot } from './bench-kit.js';

const FONT_UI = "'Archivo', 'Segoe UI', sans-serif";
const FONT_SCI = "'STIX Two Text', Cambria, serif";
const SPAN_STEPS = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
const BAR_STEPS = [1, 2, 2.5, 5, 10];

const isDark = P => parseInt(P.bg.slice(1, 3), 16) < 128;

function uiText(c, x, y, text, color, size = 13, align = 'left', weight = 500) {
  c.font = `${weight} ${size}px ${FONT_UI}`;
  c.fillStyle = color;
  c.textAlign = align;
  c.fillText(String(text), x, y);
  c.textAlign = 'left';
}

function haloText(c, x, y, text, color, halo, size = 13, align = 'left', weight = 600) {
  c.font = `${weight} ${size}px ${FONT_UI}`;
  c.textAlign = align;
  c.lineJoin = 'round';
  c.lineWidth = 3.5;
  c.strokeStyle = halo;
  c.strokeText(String(text), x, y);
  c.fillStyle = color;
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

function chooseTankSpanM(wavelength) {
  const target = 6.2 * wavelength;
  const dec = 10 ** Math.floor(Math.log10(Math.max(1e-6, target)));
  return dec * (SPAN_STEPS.find(k => k * dec >= target * (1 - 1e-9)) || 10);
}

function chooseScaleBarM(tankSpanM) {
  const target = tankSpanM * 0.22;
  const dec = 10 ** Math.floor(Math.log10(Math.max(1e-6, target)));
  return dec * (BAR_STEPS.find(k => k * dec >= target * 0.85) || 2);
}

function createScratchCanvas(w, h) {
  if (typeof document !== 'undefined') {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    return el;
  }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  return null;
}

let scratch;
function renderWaveField(c, tx, ty, tw, th, { amplitude, frequency, wavelength, phaseRad, time, sxLocal, s1Local, s2Local, ppm }) {
  const iw = 232, ih = 164;
  const off = (scratch ??= createScratchCanvas(iw, ih));
  const k = (2 * Math.PI) / wavelength;
  const wt = 2 * Math.PI * frequency * time;
  const maxField = 2 * amplitude;
  const contrast = 0.44 + 0.56 * clamp(amplitude, 0.05, 1);

  const scaleX = tw / iw;
  const scaleY = th / ih;
  const dxSq = new Float32Array(iw);
  const nxSq = new Float32Array(iw);
  for (let ix = 0; ix < iw; ix++) {
    const dxM = ((ix + 0.5) * scaleX - sxLocal) / ppm;
    dxSq[ix] = dxM * dxM;
    const nx = (ix + 0.5) / iw - 0.5;
    nxSq[ix] = nx * nx;
  }

  if (off) {
    const oc = off.getContext('2d');
    const img = oc.createImageData(iw, ih);
    const data = img.data;
    let ptr = 0;
    for (let iy = 0; iy < ih; iy++) {
      const yPx = (iy + 0.5) * scaleY;
      const dy1M = (yPx - s1Local) / ppm;
      const dy2M = (yPx - s2Local) / ppm;
      const dy1Sq = dy1M * dy1M;
      const dy2Sq = dy2M * dy2M;
      const ny = (iy + 0.5) / ih - 0.5;
      const nySq = ny * ny;
      for (let ix = 0; ix < iw; ix++) {
        const dxs = dxSq[ix];
        const r1 = Math.sqrt(dxs + dy1Sq);
        const r2 = Math.sqrt(dxs + dy2Sq);
        const field = amplitude * (Math.sin(k * r1 - wt) + Math.sin(k * r2 - wt + phaseRad));
        const u = clamp((field / maxField) * contrast, -1, 1);
        // Subtle overhead ripple-tank lamp falloff toward the metal walls.
        const lamp = 1 - 0.16 * (nxSq[ix] + nySq);

        // Neutral blue-grey water with caustic-like bright crests and deep slate troughs.
        let r, g, b;
        if (u >= 0) {
          const caustic = 0.62 * u + 0.38 * u * u;
          r = (76 + 162 * caustic) * lamp;
          g = (92 + 152 * caustic) * lamp;
          b = (105 + 143 * caustic) * lamp;
        } else {
          const t = -u;
          r = (76 - 58 * t) * lamp;
          g = (92 - 66 * t) * lamp;
          b = (105 - 71 * t) * lamp;
        }
        data[ptr++] = r;
        data[ptr++] = g;
        data[ptr++] = b;
        data[ptr++] = 255;
      }
    }
    oc.putImageData(img, 0, 0);
    c.save();
    c.imageSmoothingEnabled = true;
    c.drawImage(off, tx, ty, tw, th);
    c.restore();
  } else {
    c.fillStyle = '#4c5c69';
    c.fillRect(tx, ty, tw, th);
  }
}

function drawBrushedFrame(c, tx, ty, tw, th, dark) {
  const f = 14;
  const fx = tx - f, fy = ty - f, fw = tw + f * 2, fh = th + f * 2;
  contactShadow(c, tx + tw / 2, fy + fh + 4, fw * 0.5, dark ? 0.55 : 0.26);

  // Outer brushed-metal frame body.
  const metal = c.createLinearGradient(fx, fy, fx + fw, fy + fh);
  if (dark) {
    metal.addColorStop(0, '#4a5256');
    metal.addColorStop(0.5, '#343b3e');
    metal.addColorStop(1, '#262b2d');
  } else {
    metal.addColorStop(0, '#c8cdcf');
    metal.addColorStop(0.48, '#adb4b7');
    metal.addColorStop(1, '#929a9e');
  }
  c.fillStyle = metal;
  c.beginPath();
  c.roundRect(fx, fy, fw, fh, 5);
  c.fill();
  c.strokeStyle = dark ? '#5b6468' : '#7d868a';
  c.lineWidth = 1;
  c.stroke();

  // Subtle brushed highlight along top/left lip and mitre seams at corners.
  line(c, fx + 4, fy + 1.5, fx + fw - 4, fy + 1.5, dark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.45)', 1);
  line(c, fx + 1.5, fy + 4, fx + 1.5, fy + fh - 4, dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.32)', 1);
  const mitre = dark ? 'rgba(12,16,18,0.45)' : 'rgba(55,64,68,0.32)';
  line(c, fx + 2, fy + 2, tx, ty, mitre, 1);
  line(c, fx + fw - 2, fy + 2, tx + tw, ty, mitre, 1);
  line(c, fx + 2, fy + fh - 2, tx, ty + th, mitre, 1);
  line(c, fx + fw - 2, fy + fh - 2, tx + tw, ty + th, mitre, 1);

  // Four corner screws.
  for (const [cx, cy] of [[fx + 7, fy + 7], [fx + fw - 7, fy + 7], [fx + 7, fy + fh - 7], [fx + fw - 7, fy + fh - 7]]) {
    dot(c, cx, cy, 2.8, dark ? '#2a3033' : '#8b9396', dark ? '#636c70' : '#656d70', 0.9);
    line(c, cx - 1.8, cy - 1.2, cx + 1.8, cy + 1.2, dark ? '#161a1c' : '#535b5e', 0.8);
  }

  // Dark rubber water seal framing the tank interior.
  c.fillStyle = '#191e21';
  c.fillRect(tx - 3, ty - 3, tw + 6, th + 6);
}

export function drawRippleTank(c, P, { setup, time = 0 } = {}) {
  const dark = isDark(P);
  const amplitude = Number(setup.amplitude);
  const frequency = Number(setup.frequency);
  const wavelength = Number(setup.wavelength);
  const phaseDeg = Number(setup.phaseDifference);
  const phaseRad = (phaseDeg * Math.PI) / 180;
  const speed = waveSpeed(setup);
  const bisectorAmp = 2 * amplitude * Math.abs(Math.cos(phaseRad / 2));

  const C_INK = dark ? '#edf1ef' : '#151c1b';
  const C_MUTED = dark ? '#a8b3af' : '#505b58';
  const C_LINE = dark ? '#38413e' : '#b8c1be';
  const C_LINE_SUB = dark ? 'rgba(168, 179, 175, 0.14)' : 'rgba(21, 28, 27, 0.10)';
  const C_NEEDLE = dark ? '#ff6b45' : '#d5381a';
  const C_S1 = dark ? '#8fbcff' : '#1f58a6';
  const C_S2 = dark ? '#ff8f85' : '#b3261e';
  const C_SUM = dark ? '#74cdbb' : '#0b5c50';

  // 1) Calm neutral studio surface (no hue gradient, no title inside canvas).
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, dark ? '#14181a' : '#e6e9e7');
  bg.addColorStop(1, dark ? '#0d1011' : '#d8dcda');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  // 2) Real ripple tank seen from above: brushed-metal frame, water caustics, two dippers.
  const tx = 30, ty = 34, tw = 584, th = 414;
  const tankSpanM = chooseTankSpanM(wavelength);
  const ppm = tw / tankSpanM;
  const sxLocal = 96;
  const midLocal = th / 2;
  const sepPx = 180;
  const s1Local = midLocal - sepPx / 2;
  const s2Local = midLocal + sepPx / 2;
  const mX = tx + tw - 22;
  const mDistance = Math.hypot(mX - tx - sxLocal, sepPx / 2) / ppm;
  const disp = interferenceDisplacement(setup, mDistance, time);

  drawBrushedFrame(c, tx, ty, tw, th, dark);
  renderWaveField(c, tx, ty, tw, th, {
    amplitude, frequency, wavelength, phaseRad, time,
    sxLocal, s1Local, s2Local, ppm
  });
  c.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  c.lineWidth = 1;
  c.strokeRect(tx + 0.5, ty + 0.5, tw - 1, th - 1);

  const sx = tx + sxLocal;
  const midY = ty + midLocal;
  const s1Y = ty + s1Local;
  const s2Y = ty + s2Local;

  // Quiet perpendicular bisector hairline & direct observation point M.
  line(c, tx + 6, midY, tx + tw - 6, midY, 'rgba(16, 22, 26, 0.65)', 2.4, [6, 5]);
  line(c, tx + 6, midY, tx + tw - 6, midY, 'rgba(255, 222, 138, 0.85)', 1.2, [6, 5]);
  haloText(c, tx + tw - 14, midY - 12, 'Đường trung trực', '#ffe49c', 'rgba(16, 22, 26, 0.88)', 12.5, 'right', 500);

  dot(c, mX, midY, 5, '#74cdbb', '#111719', 1.6);
  haloText(c, mX, midY + 21, 'M', '#98ebd9', 'rgba(16, 22, 26, 0.9)', 13.5, 'center', 600);

  // Overhead vibrator crossbar clamped to the left rim + two precision dipper arms.
  const wt = 2 * Math.PI * frequency * time;
  const osc1 = Math.sin(-wt);
  const osc2 = Math.sin(-wt + phaseRad);
  c.fillStyle = dark ? '#566064' : '#858e92';
  c.fillRect(tx - 11, s1Y - 16, 11, sepPx + 32);
  c.strokeStyle = '#202629';
  c.lineWidth = 1;
  c.strokeRect(tx - 11.5, s1Y - 16.5, 12, sepPx + 33);

  for (const [dy, osc, col, name] of [
    [s1Y, osc1, '#8fbcff', 'S₁'],
    [s2Y, osc2, '#ff8f85', 'S₂']
  ]) {
    // Drop shadow of dipper rod on the water + machined steel rod.
    line(c, tx - 2, dy + 4, sx, dy + 4, 'rgba(10, 16, 20, 0.35)', 4);
    line(c, tx - 2, dy, sx, dy, '#2a3134', 4.2);
    line(c, tx - 2, dy - 0.8, sx, dy - 0.8, '#cfd6d9', 1.4);
    // Live concentric dipper pulse ring + metallic dipper sphere.
    dot(c, sx, dy, 9 + osc * 2.5, null, col, 1.5);
    dot(c, sx, dy, 4.8, '#20272a', col, 1.4);
    dot(c, sx - 1.2, dy - 1.2, 1.4, '#eef3f5', null);
    haloText(c, sx - 20, dy - 11, name, col, 'rgba(14, 20, 24, 0.88)', 13, 'right', 600);
  }

  // Engraved scale bar & quiet parameters beneath the tank.
  const barM = chooseScaleBarM(tankSpanM);
  const barPx = barM * ppm;
  const barX = tx;
  const barY = 488;
  line(c, barX, barY, barX + barPx, barY, C_INK, 1.5);
  line(c, barX, barY - 5, barX, barY + 5, C_INK, 1.5);
  line(c, barX + barPx, barY - 5, barX + barPx, barY + 5, C_INK, 1.5);
  uiText(c, barX + barPx / 2, barY + 20, `${vi(barM, barM < 1 ? 2 : 1)} m`, C_INK, 13, 'center', 500);

  drawRuns(c, tx + tw, barY + 2, [
    ['λ', C_MUTED, 'sci'], [` = ${vi(wavelength, 2)} m · `, C_MUTED, 'ui'],
    ['f', C_MUTED, 'sci'], [` = ${vi(frequency, 1)} Hz`, C_MUTED, 'ui']
  ], { align: 'right', size: 13 });
  uiText(c, tx + tw, barY + 22, 'Không xét suy giảm biên độ theo khoảng cách', C_MUTED, 12.5, 'right', 400);

  // 3) Three oscillation graphs stacked directly on the wall at right — shared time axis, hairline axes, no cards.
  const gx0 = 646, gx1 = 852;
  const gTop = 112, gBot = 450;
  uiText(c, gx0, 66, 'Dao động tại M', C_INK, 13.5, 'left', 600);
  uiText(c, gx0, 84, `MS₁ = MS₂ = ${vi(mDistance, 2)} m`, C_MUTED, 12.5, 'left', 400);

  // Shared vertical time grid hairlines (T/2 intervals across 2T) linking all three stacked waves.
  for (let i = 0; i <= 4; i++) {
    const gx = gx0 + ((gx1 - gx0) * i) / 4;
    line(c, gx, gTop, gx, gBot, i === 4 ? C_LINE : C_LINE_SUB, 1);
  }

  const traceSpecs = [
    { key: 'first', title: 'Sóng 1', color: C_S1, cy: 152, half: 32, value: disp.first },
    { key: 'second', title: 'Sóng 2', color: C_S2, cy: 266, half: 32, value: disp.second },
    { key: 'total', title: 'Tổng', color: C_SUM, cy: 392, half: 44, value: disp.total }
  ];
  const windowSec = 2 / frequency;
  const pxPerM = 32 / Math.max(0.05, 2 * amplitude);

  for (const sp of traceSpecs) {
    // Direct trace header & live value above each waveform (no card box).
    uiText(c, gx0, sp.cy - sp.half - 6, sp.title, sp.color, 13, 'left', 600);
    uiText(c, gx1, sp.cy - sp.half - 6, `${vi(sp.value, 2)} m`, sp.key === 'total' ? C_SUM : C_MUTED, 12.5, 'right', 500);

    // Hairline equilibrium axis.
    line(c, gx0, sp.cy, gx1, sp.cy, C_LINE, 1, [3, 3]);

    const pts = [];
    const n = 76;
    for (let i = 0; i <= n; i++) {
      const frac = i / n;
      const ts = time - windowSec * (1 - frac);
      const z = interferenceDisplacement(setup, mDistance, ts);
      const val = sp.key === 'first' ? z.first : sp.key === 'second' ? z.second : z.total;
      pts.push([gx0 + frac * (gx1 - gx0), sp.cy - val * pxPerM]);
    }
    curve(c, pts, sp.color, sp.key === 'total' ? 2.3 : 1.7);
    dot(c, gx1, sp.cy - sp.value * pxPerM, sp.key === 'total' ? 4.2 : 3.4, sp.color, dark ? '#101416' : '#dfe3e1', 1.2);
  }

  // One shared horizontal time axis at the bottom of the three graphs.
  line(c, gx0, gBot, gx1 + 4, gBot, C_INK, 1);
  for (const [frac, labelRuns] of [
    [0, [['−2', C_MUTED, 'ui'], ['T', C_MUTED, 'sci']]],
    [0.5, [['−', C_MUTED, 'ui'], ['T', C_MUTED, 'sci']]],
    [1, [['t', C_INK, 'sci']]]
  ]) {
    const x = gx0 + (gx1 - gx0) * frac;
    line(c, x, gBot, x, gBot + 5, C_INK, 1);
    drawRuns(c, x, gBot + 19, labelRuns, { align: frac === 0 ? 'left' : frac === 1 ? 'right' : 'center', size: 12.5 });
  }

  // 4) Phase control at exact hit area: leverX = 904, knobY = 315 - phaseDeg * 0.55.
  const leverX = 904;
  const knobY = 315 - phaseDeg * 0.55;

  // Readout kept cleanly above the top grip excursion (216 - 25 = 191).
  drawRuns(c, leverX, 138, [['Δφ', C_MUTED, 'sci', 500]], { align: 'center', size: 14 });
  uiText(c, leverX, 159, `${vi(phaseDeg, 0)}°`, C_INK, 14.5, 'center', 600);
  line(c, leverX - 24, 166, leverX + 24, 166, C_LINE, 1);
  uiText(c, leverX, 184, '+180°', C_MUTED, 12.5, 'center', 400);

  // Engraved vertical instrument scale spanning y = 216..414.
  line(c, leverX, 216, leverX, 414, C_INK, 1.2);
  for (let deg = -180; deg <= 180; deg += 45) {
    const tyMark = 315 - deg * 0.55;
    const major = deg % 90 === 0;
    const half = major ? 11 : 6;
    line(c, leverX - half, tyMark, leverX + half, tyMark, deg === 0 ? C_SUM : (major ? C_INK : C_MUTED), deg === 0 ? 1.8 : 1);
  }

  // Engraved cursor with red hairline pointer at (leverX, knobY) underneath the host drag grip.
  c.fillStyle = dark ? '#1c2120' : '#f8f9f8';
  c.strokeStyle = C_INK;
  c.lineWidth = 1.2;
  c.beginPath();
  c.roundRect(leverX - 15, knobY - 7, 30, 14, 2);
  c.fill();
  c.stroke();
  line(c, leverX - 14, knobY, leverX + 14, knobY, C_NEEDLE, 2);

  uiText(c, leverX, 456, '−180°', C_MUTED, 12.5, 'center', 400);

  return {
    state: { speed, displacement: disp.total },
    handles: [{ id: 'wave-phase', x: leverX, y: knobY, r: 52 }],
    readouts: [
      ['Độ lệch pha Δφ', `${vi(phaseDeg, 0)}°`],
      ['Biên độ trên trung trực', `${vi(bisectorAmp, 2)} m`],
      ['Tốc độ truyền sóng v', `${vi(speed, 2)} m/s`]
    ]
  };
}
