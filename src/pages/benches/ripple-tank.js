/** Overhead 2-D ripple tank for two-source wave interference, with bisector time traces and phase lever. */
import { interferenceDisplacement, waveSpeed } from '../../core/lab-16-physics.js';
import { W, H, vi, clamp, line, curve, label, box, dot } from './bench-kit.js';

const SPAN_STEPS = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
const BAR_STEPS = [1, 2, 2.5, 5, 10];

function chooseTankSpanM(wavelength) {
  // Choose a round physical width so 6.2 to 8.3 wavelengths always fit across the ripple tank.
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
  const iw = 196, ih = 130;
  const off = (scratch ??= createScratchCanvas(iw, ih));
  const k = (2 * Math.PI) / wavelength;
  const wt = 2 * Math.PI * frequency * time;
  const maxField = 2 * amplitude;
  // Keep gentle amplitudes readable while still showing brighter crests as amplitude increases.
  const contrast = 0.42 + 0.58 * clamp(amplitude, 0.05, 1);

  const scaleX = tw / iw;
  const scaleY = th / ih;
  const dxSq = new Float32Array(iw);
  for (let ix = 0; ix < iw; ix++) {
    const dxM = ((ix + 0.5) * scaleX - sxLocal) / ppm;
    dxSq[ix] = dxM * dxM;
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
      for (let ix = 0; ix < iw; ix++) {
        const dxs = dxSq[ix];
        const r1 = Math.sqrt(dxs + dy1Sq);
        const r2 = Math.sqrt(dxs + dy2Sq);
        const field = amplitude * (Math.sin(k * r1 - wt) + Math.sin(k * r2 - wt + phaseRad));
        const u = clamp((field / maxField) * contrast, -1, 1);

        // Water caustics palette: dark trough (#0c2230), calm nodal water (#29596d), bright crest (#cdeff5).
        let r, g, b;
        if (u >= 0) {
          r = 41 + 164 * u;
          g = 89 + 150 * u;
          b = 109 + 136 * u;
        } else {
          const t = -u;
          r = 41 - 29 * t;
          g = 89 - 55 * t;
          b = 109 - 61 * t;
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
    box(c, tx, ty, tw, th, 4, '#29596d', null);
  }
}

export function drawRippleTank(c, P, { setup, time = 0 } = {}) {
  const dark = P.bg === '#0e2029';
  const amplitude = Number(setup.amplitude);
  const frequency = Number(setup.frequency);
  const wavelength = Number(setup.wavelength);
  const phaseDeg = Number(setup.phaseDifference);
  const phaseRad = (phaseDeg * Math.PI) / 180;
  const speed = waveSpeed(setup);
  const bisectorAmp = 2 * amplitude * Math.abs(Math.cos(phaseRad / 2));

  // Full background.
  c.fillStyle = P.bg;
  c.fillRect(0, 0, W, H);

  // Bench title on top-left (strictly clear of HTML badge x > 690, y < 48).
  label(c, 26, 36, 'Bể sóng giao thoa (nhìn từ trên xuống)', P.ink, 17, 'left', 700);

  // 1) RIPPLE TANK FRAME + 2-D SUPERPOSITION FIELD.
  const tx = 32, ty = 64, tw = 588, th = 390;
  const tankSpanM = chooseTankSpanM(wavelength);
  const ppm = tw / tankSpanM;
  const sxLocal = 96;
  const midLocal = th / 2;
  const sepPx = 176;
  const s1Local = midLocal - sepPx / 2;
  const s2Local = midLocal + sepPx / 2;
  // M sits on the bisector: the traces use its true equal distance to both sources.
  const mX = tx + tw - 22;
  const mDistance = Math.hypot(mX - tx - sxLocal, sepPx / 2) / ppm;
  const disp = interferenceDisplacement(setup, mDistance, time);

  // Outer tank bezel.
  box(c, tx - 10, ty - 10, tw + 20, th + 20, 12, dark ? '#1f3742' : '#d5e0e1', P.edge, 2);

  renderWaveField(c, tx, ty, tw, th, {
    amplitude, frequency, wavelength, phaseRad, time,
    sxLocal, s1Local, s2Local, ppm
  });
  box(c, tx, ty, tw, th, 2, null, dark ? '#4b6e7d' : '#6f8b94', 1.5);

  const sx = tx + sxLocal;
  const midY = ty + midLocal;
  const s1Y = ty + s1Local;
  const s2Y = ty + s2Local;

  // Perpendicular bisector line (dashed) and clear high-contrast pill label.
  line(c, tx + 6, midY, tx + tw - 6, midY, '#0b1c26', 4.5, [8, 6]);
  line(c, tx + 6, midY, tx + tw - 6, midY, '#ffe082', 2.2, [8, 6]);
  box(c, tx + tw - 156, midY - 38, 146, 26, 7, 'rgba(10, 26, 35, 0.86)', '#ffd073', 1.2);
  label(c, tx + tw - 83, midY - 20, 'Đường trung trực', '#ffe499', 14, 'center', 650);

  // Observation point on the bisector linking visually to the right-hand trace strip.
  dot(c, mX, midY, 6, '#5ce1c5', '#0a1c24', 2);
  box(c, mX - 13, midY + 12, 26, 24, 6, 'rgba(10, 26, 35, 0.86)', null);
  label(c, mX, midY + 30, 'M', '#5ce1c5', 15, 'center', 700);

  // Mechanical dipper bar and two synchronised dippers S1, S2.
  const wt = 2 * Math.PI * frequency * time;
  const osc1 = Math.sin(-wt);
  const osc2 = Math.sin(-wt + phaseRad);
  line(c, tx - 4, s1Y, sx, s1Y, '#1c303a', 5);
  line(c, tx - 4, s2Y, sx, s2Y, '#1c303a', 5);
  line(c, tx - 4, s1Y, sx, s1Y, '#9eb4be', 2);
  line(c, tx - 4, s2Y, sx, s2Y, '#9eb4be', 2);

  // Source pulse rings showing instantaneous dipper phase.
  dot(c, sx, s1Y, 10 + osc1 * 3, 'rgba(134, 186, 255, 0.35)', '#86baff', 2);
  dot(c, sx, s1Y, 5.5, '#eaf5ff', '#16344a', 1.5);
  dot(c, sx, s2Y, 10 + osc2 * 3, 'rgba(255, 157, 118, 0.35)', '#ff9d76', 2);
  dot(c, sx, s2Y, 5.5, '#fff0e8', '#4a2016', 1.5);

  box(c, tx + 16, s1Y - 14, 34, 28, 7, 'rgba(10, 26, 35, 0.86)', '#86baff', 1.2);
  label(c, tx + 33, s1Y + 5, 'S₁', '#d9ebff', 14, 'center', 700);
  box(c, tx + 16, s2Y - 14, 34, 28, 7, 'rgba(10, 26, 35, 0.86)', '#ff9d76', 1.2);
  label(c, tx + 33, s2Y + 5, 'S₂', '#ffe3d6', 14, 'center', 700);

  // Scale bar below the tank with its true length in metres + no-decay note.
  const barM = chooseScaleBarM(tankSpanM);
  const barPx = barM * ppm;
  const barX = tx;
  const barY = 490;
  line(c, barX, barY, barX + barPx, barY, P.ink, 3);
  line(c, barX, barY - 7, barX, barY + 7, P.ink, 2.5);
  line(c, barX + barPx, barY - 7, barX + barPx, barY + 7, P.ink, 2.5);
  label(c, barX + barPx / 2, barY + 24, `${vi(barM, barM < 1 ? 2 : 1)} m`, P.ink, 14, 'center', 650);
  label(c, tx + tw, barY + 6, 'Không xét suy giảm biên độ theo khoảng cách', P.muted, 14, 'right', 550);
  label(c, tx + tw, barY + 28, `λ = ${vi(wavelength, 2)} m · f = ${vi(frequency, 1)} Hz`, P.muted, 14, 'right', 550);

  // 2) RIGHT-HAND STRIP (x 650..870): three stacked traces vs time on the bisector.
  const rx = 650, ry = 54, rw = 216, rh = 410;
  box(c, rx, ry, rw, rh, 12, P.panel, P.edge, 1.5);
  label(c, rx + rw / 2, ry + 24, 'Dao động tại điểm M', P.ink, 14, 'center', 700);
  label(c, rx + rw / 2, ry + 44, `MS₁ = MS₂ = ${vi(mDistance, 2)} m`, P.muted, 14, 'center', 550);

  const traceSpecs = [
    { key: 'first', title: 'Sóng 1', color: P.velocity, top: ry + 56, h: 102, value: disp.first },
    { key: 'second', title: 'Sóng 2', color: P.second, top: ry + 166, h: 102, value: disp.second },
    { key: 'total', title: 'Tổng', color: P.accent, top: ry + 276, h: 122, value: disp.total }
  ];
  const windowSec = 2 / frequency;
  const pxPerM = 34 / Math.max(0.05, 2 * amplitude);
  const subBg = dark ? '#0d1f28' : '#f4f8f8';

  for (const sp of traceSpecs) {
    const bx = rx + 10, bw = rw - 20;
    box(c, bx, sp.top, bw, sp.h, 8, subBg, P.edge, 1);
    label(c, bx + 8, sp.top + 19, sp.title, sp.color, 14, 'left', 700);
    label(c, bx + bw - 8, sp.top + 19, `${vi(sp.value, 2)} m`, sp.key === 'total' ? P.accent : P.muted, 14, 'right', 600);

    const cy = sp.top + 24 + (sp.h - 28) / 2;
    const xL = bx + 8;
    const xR = bx + bw - 10;
    line(c, xL, cy, xR, cy, P.edge, 1, [4, 4]);

    const pts = [];
    const n = 72;
    for (let i = 0; i <= n; i++) {
      const frac = i / n;
      const ts = time - windowSec * (1 - frac);
      const z = interferenceDisplacement(setup, mDistance, ts);
      const val = sp.key === 'first' ? z.first : sp.key === 'second' ? z.second : z.total;
      pts.push([xL + frac * (xR - xL), cy - val * pxPerM]);
    }
    curve(c, pts, sp.color, sp.key === 'total' ? 3 : 2.2);
    const curY = cy - sp.value * pxPerM;
    dot(c, xR, curY, sp.key === 'total' ? 5 : 4, sp.color, subBg, 1.5);
  }
  label(c, rx + rw / 2, ry + rh + 24, 'Trục ngang: thời gian t (2T)', P.muted, 14, 'center', 550);

  // 3) PHASE CONTROL: vertical dipper lever at x = 904, knob at y = 315 - 0.55 * phaseDifference.
  const leverX = 904;
  const knobY = 315 - phaseDeg * 0.55;

  // Value readout kept strictly above travel range y = 216..414 and outside radius 26 of top knob (y = 216).
  label(c, leverX, 132, 'Δφ', P.muted, 14, 'center', 650);
  box(c, leverX - 34, 140, 68, 28, 7, P.panel, P.edge, 1.5);
  label(c, leverX, 159, `${vi(phaseDeg, 0)}°`, P.ink, 15, 'center', 700);
  label(c, leverX, 187, '+180°', P.muted, 14, 'center', 550);

  // Slotted lever guide track spanning y = 216..414.
  box(c, leverX - 8, 210, 16, 210, 8, dark ? '#1a333f' : '#dde7e8', P.edge, 1.5);
  line(c, leverX, 216, leverX, 414, P.metalDark, 3);
  for (const deg of [180, 90, 0, -90, -180]) {
    const tyMark = 315 - deg * 0.55;
    line(c, leverX - 14, tyMark, leverX - 8, tyMark, deg === 0 ? P.accent : P.metalDark, deg === 0 ? 2.5 : 1.5);
    line(c, leverX + 8, tyMark, leverX + 14, tyMark, deg === 0 ? P.accent : P.metalDark, deg === 0 ? 2.5 : 1.5);
  }

  // Mechanical collar on the lever (the host draws the interactive grip circle on top at (904, knobY)).
  box(c, leverX - 14, knobY - 6, 28, 12, 4, P.second, P.panel, 1.5);
  label(c, leverX, 456, '−180°', P.muted, 14, 'center', 550);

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
