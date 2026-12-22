// Analog Bourdon-tube pressure gauge (áp kế) rendered as an SVG fragment.
// Angles are degrees clockwise from 12 o'clock, which matches SVG's rotate() direction.
import { apparatusMarkup } from '../../engines/apparatus.js';

const MIN_KPA = 1;
const START = -135; // bottom-left
const SWEEP = 270; // ends bottom-right, leaving the bottom free for the stem

const f = (n) => +n.toFixed(2);
const idPart = (v) => String(v).replace(/[^0-9a-z]/gi, '_');
const maxKpa = (maxPa) => (Number.isFinite(maxPa) && maxPa > MIN_KPA * 1000 ? maxPa / 1000 : 1000);

function logAngle(kpa, maxK) {
  const frac = (Math.log10(kpa) - Math.log10(MIN_KPA)) / (Math.log10(maxK) - Math.log10(MIN_KPA));
  return START + SWEEP * frac;
}

function point(cx, cy, radius, deg) {
  const a = (deg * Math.PI) / 180;
  return [f(cx + radius * Math.sin(a)), f(cy - radius * Math.cos(a))];
}

export function gaugeAngle(pressurePa, maxPa = 1e6) {
  const maxK = maxKpa(maxPa);
  if (!Number.isFinite(pressurePa) || pressurePa <= 0) return START;
  return logAngle(Math.min(Math.max(pressurePa / 1000, MIN_KPA), maxK), maxK);
}

function scale(cx, cy, r, maxK) {
  let out = '';
  for (let dec = MIN_KPA; dec <= maxK; dec *= 10) {
    for (let m = 1; m < 10 && dec * m <= maxK; m++) {
      const major = m === 1;
      const a = logAngle(dec * m, maxK);
      const [x1, y1] = point(cx, cy, r * 0.84, a);
      const [x2, y2] = point(cx, cy, r * (major ? 0.65 : 0.75), a);
      out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1c2422" stroke-width="${f(r * (major ? 0.036 : 0.017))}" stroke-linecap="round"/>`;
      if (major) {
        const [lx, ly] = point(cx, cy, r * 0.47, a);
        out += `<text x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="middle" style="fill:#18201e;font-size:${f(r * 0.2)}px;font-weight:500">${dec}</text>`;
      }
    }
  }
  return out;
}

function stopPin(cx, cy, r, deg, active) {
  const [x, y] = point(cx, cy, r * 0.76, deg);
  return `<circle cx="${x}" cy="${y}" r="${f(r * 0.035)}" fill="${active ? '#d5381a' : '#7a8380'}"/>`;
}

export function pressureGaugeMarkup({ pressurePa, maxPa = 1e6, cx = 0, cy = 0, r = 34, sprite = false } = {}) {
  cx = Number.isFinite(cx) ? cx : 0;
  cy = Number.isFinite(cy) ? cy : 0;
  r = Number.isFinite(r) && r > 0 ? r : 34;
  const s = (k) => f(r * k);
  const X = (k) => f(cx + r * k);
  const Y = (k) => f(cy + r * k);
  const maxK = maxKpa(maxPa);
  const valid = Number.isFinite(pressurePa) && pressurePa > 0;
  const kpa = valid ? pressurePa / 1000 : MIN_KPA;
  const status = !valid ? 'n/a' : kpa > maxK ? 'over' : kpa < MIN_KPA ? 'under' : 'ok';
  const angle = gaugeAngle(pressurePa, maxPa);
  const id = `pg_${idPart(cx)}_${idPart(cy)}`;
  const label = { 'n/a': ['n/a', '#6f7b77'], over: ['▲ VƯỢT THANG', '#d5381a'], under: ['▼ DƯỚI THANG', '#d5381a'] }[status];

  // Blender sprite dial (origin at pivot, inner dial radius 50 px) or standalone SVG dial fallback/test mode.
  const body = sprite
    ? apparatusMarkup('pressure-gauge', cx, cy, { scale: f(r / 50) })
    : [
      `<defs>`,
      `<linearGradient id="${id}-rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f5f5f5"/><stop offset="1" stop-color="#666"/></linearGradient>`,
      `<linearGradient id="${id}-rim-in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5c5c5c"/><stop offset="1" stop-color="#e2e2e2"/></linearGradient>`,
      `<radialGradient id="${id}-dial" cx="0.5" cy="0.42" r="0.6"><stop offset="0.75" stop-color="#fff"/><stop offset="1" stop-color="#e8e8e8"/></radialGradient>`,
      `<linearGradient id="${id}-brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a6d3b"/><stop offset="0.5" stop-color="#ecd393"/><stop offset="1" stop-color="#8a6d3b"/></linearGradient>`,
      `</defs>`,
      `<rect x="${X(-0.12)}" y="${Y(0.85)}" width="${s(0.24)}" height="${s(0.3)}" fill="url(#${id}-brass)" stroke="#5a4520" stroke-width="${s(0.015)}"/>`,
      `<rect x="${X(-0.2)}" y="${Y(1.13)}" width="${s(0.4)}" height="${s(0.14)}" rx="${s(0.03)}" fill="url(#${id}-brass)" stroke="#5a4520" stroke-width="${s(0.015)}"/>`,
      `<circle cx="${cx}" cy="${cy}" r="${f(r)}" fill="url(#${id}-rim)" stroke="#444" stroke-width="${s(0.02)}"/>`,
      `<circle cx="${cx}" cy="${cy}" r="${s(0.9)}" fill="url(#${id}-rim-in)"/>`,
      `<circle cx="${cx}" cy="${cy}" r="${s(0.84)}" fill="url(#${id}-dial)" stroke="#999" stroke-width="${s(0.01)}"/>`,
    ].join('');

  return [
    `<g class="pressure-gauge" data-status="${status}" font-family="'Archivo', 'Segoe UI', sans-serif">`,
    `<title>${valid ? `${f(kpa)} kPa` : 'n/a'}</title>`,
    body,
    scale(cx, cy, r, maxK),
    stopPin(cx, cy, r, START - 7, status === 'under'),
    stopPin(cx, cy, r, START + SWEEP + 7, status === 'over'),
    `<text x="${cx}" y="${Y(0.58)}" text-anchor="middle" style="fill:#18201e;font-size:${s(0.17)}px;font-weight:600">kPa</text>`,
    `<text x="${cx}" y="${Y(0.73)}" text-anchor="middle" style="fill:#505b58;font-size:${s(0.11)}px;font-style:italic">thang log</text>`,
    label ? `<text x="${cx}" y="${Y(0.29)}" text-anchor="middle" style="fill:${label[1]};font-size:${s(0.11)}px;font-weight:600">${label[0]}</text>` : '',
    `<polygon points="${cx},${Y(-0.74)} ${X(0.04)},${cy} ${cx},${Y(0.16)} ${X(-0.04)},${cy}" fill="#d5381a" transform="rotate(${f(angle)} ${cx} ${cy})"/>`,
    `<circle cx="${cx}" cy="${cy}" r="${s(0.085)}" fill="#23282a"/>`,
    `<circle cx="${cx}" cy="${cy}" r="${s(0.036)}" fill="#b4babd"/>`,
    `</g>`,
  ].join('');
}
