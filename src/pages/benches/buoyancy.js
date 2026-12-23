/** Overflow vessel, hanging force gauge and measuring cylinder. Drawing only; numbers come from core/archimedes.js. */
import { archimedesState, trialDepth, TRIAL, LIQUID_DEPTH, LIQUIDS, SOLIDS } from '../../core/archimedes.js';
import { ARCHIMEDES_VIEW, archimedesHook } from '../../core/lab-workbench-model.js';
import { darkTheme } from './theme.js';
import { room, stand, quantity } from './room.js';
import { vi, clamp, line, label, arrow, box, dot } from './bench-kit.js';

const TABLE = 474, NEEDLE = '#d5381a';
const LIQUID = { oil: ['rgba(222,176,58,.42)', '#a87a12'], water: ['rgba(92,160,200,.36)', '#3f7fa3'], brine: ['rgba(104,178,170,.46)', '#3b8279'] };
const SOLID = { wood: ['#c79a63', '#a5773f', '#70491f'], plastic: ['#d96a4a', '#b84d30', '#7c2f1b'], aluminium: ['#d3d9d8', '#a4adab', '#66706e'], steel: ['#8b9698', '#5f6a6d', '#33393b'] };
const range = weight => [2, 5, 10, 20].find(max => max >= weight);

function gauge(c, x, bottom, force, max) {
  const w = 46, h = 112, top = bottom - h - 10, y0 = top + 20, span = 78;
  line(c, x, top - 12, x, top, '#5a6462', 3);
  box(c, x - w / 2, top, w, h, 5, '#4f5a58', '#23282a', 1);
  box(c, x - w / 2 + 4, top + 11, w - 8, h - 22, 2, '#f4f2ea', '#9aa4a0', 1);
  for (let i = 0; i <= 20; i++) line(c, x - 19, y0 + span * i / 20, x - 19 + (i % 10 ? i % 5 ? 4 : 7 : 10), y0 + span * i / 20, '#2b3331', i % 10 ? .8 : 1.3);
  for (const i of [0, 1, 2]) label(c, x + 17, y0 + span * i / 2 + 4, vi(max * i / 2, 1), '#1c2422', 11, 'right', 600);
  const y = y0 + span * clamp(force / max, 0, 1);
  line(c, x - 19, y, x - 4, y, NEEDLE, 3);
  line(c, x, bottom - 10, x, bottom - 3, '#7c8884', 3); dot(c, x, bottom, 4, null, '#7c8884', 2);
}
function glass(c, left, top, right, bottom, dark) {
  c.beginPath(); c.moveTo(left, top); c.lineTo(left, bottom); c.lineTo(right, bottom); c.lineTo(right, top);
  c.strokeStyle = dark ? 'rgba(200,216,212,.75)' : 'rgba(70,92,90,.75)'; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke();
}

export function drawArchimedesBench(c, P, { setup, time }) {
  const depth = trialDepth(setup.depth, time), now = archimedesState({ ...setup, depth }), set = archimedesState(setup), dark = darkTheme();
  const { x, surfaceY, perCm } = ARCHIMEDES_VIEW, half = 2.5 * perCm, mark = dark ? '#c9d1ce' : '#2b3331';
  const left = x - 92, right = x + 92, floor = surfaceY + LIQUID_DEPTH * perCm, [fluid, edge] = LIQUID[setup.liquid], solid = SOLID[setup.solid];
  // While the body leaves the vessel the level drops (nothing flows back); it is topped up before the next dip.
  const lifting = time > 0 && time < TRIAL.lift, refill = time >= TRIAL.lift && time < TRIAL.refill ? (time - TRIAL.lift) / (TRIAL.refill - TRIAL.lift) : 1;
  const vessel = 14 * 10, drop = lifting ? (set.displaced - now.displaced) / vessel : set.displaced / vessel * (1 - refill);
  const level = surfaceY + perCm * drop, caught = lifting ? set.displaced : refill < 1 ? set.displaced * (1 - refill) : now.displaced;
  room(c, dark, TABLE - 8);
  const hook = archimedesHook({ ...setup, depth }), hookY = hook.y, armY = hookY - 130;
  stand(c, 'stand', 236, TABLE + 4, 1.02, { scaleX: -1.02, scaleY: 1.02 });
  line(c, 266, armY, x + 6, armY, '#6d7876', 7); line(c, 266, armY - 2, x + 6, armY - 2, 'rgba(255,255,255,.35)', 1.5);
  box(c, 253, armY - 11, 24, 22, 3, '#23282a');
  // Body behind the front liquid layer, so the wet part is tinted.
  const base = surfaceY + perCm * now.bottom, top = base - perCm * now.height;
  c.beginPath(); c.moveTo(x, hookY + 3);
  if (now.floating) c.quadraticCurveTo(x + 9, (hookY + top) / 2, x, top - 5); else c.lineTo(x, top - 5);
  c.strokeStyle = mark; c.lineWidth = 1.6; c.stroke();
  dot(c, x, top - 4, 3.5, null, '#7c8884', 2);
  const face = c.createLinearGradient(x - half, 0, x + half, 0); face.addColorStop(0, solid[0]); face.addColorStop(1, solid[1]);
  box(c, x - half, top, half * 2, base - top, 3, face, solid[2], 1.2);
  if (setup.solid === 'wood') for (const k of [-.6, -.15, .35, .7]) line(c, x + half * k, top + 3, x + half * k + 3, base - 3, 'rgba(112,73,31,.35)', 1);
  c.fillStyle = fluid; c.fillRect(left, level, right - left, floor - level); line(c, left, level, right, level, edge, 2);
  glass(c, left, surfaceY - 22, right, floor, dark);
  // Spout and measuring cylinder.
  const cx = 556, cup = 26, unit = .62, cupTop = floor - 200 * unit - 14;
  line(c, right, surfaceY, cx - 8, surfaceY + 13, dark ? 'rgba(200,216,212,.75)' : 'rgba(70,92,90,.75)', 5);
  const flowing = time > TRIAL.refill && now.displaced > 0 && now.submerged < now.height && !now.floating && time < TRIAL.end;
  c.fillStyle = fluid; c.fillRect(cx - cup, floor - caught * unit, cup * 2, caught * unit); line(c, cx - cup, floor - caught * unit, cx + cup, floor - caught * unit, edge, 1.6);
  if (flowing) { line(c, right, surfaceY - 2, cx - 8, surfaceY + 11, edge, 2); line(c, cx - 6, surfaceY + 13, cx - 5, floor - caught * unit, edge, 2.6); }
  glass(c, cx - cup, cupTop, cx + cup, floor, dark);
  for (let v = 0; v <= 200; v += 10) { const y = floor - v * unit, big = v % 50 === 0; line(c, cx + cup, y, cx + cup - (big ? 14 : 7), y, mark, big ? 1.4 : .8); if (big && v) label(c, cx + cup + 7, y + 4, v, mark, 12, 'left', 500); }
  label(c, cx + cup + 7, floor - 200 * unit - 12, 'cm³', mark, 12, 'left', 500);
  label(c, left + 10, floor - 10, LIQUIDS[setup.liquid].label, P.ink, 13, 'left', 500);
  gauge(c, x, hookY, now.tension, range(now.weight));
  // Forces share one scale; the weight is always 88 px long.
  const k = 88 / Math.max(now.weight, now.buoyancy), mid = (top + base) / 2;
  arrow(c, x, mid, x, mid + now.weight * k, P.ink, 3); quantity(c, x + 9, mid + now.weight * k, 'P', '', P.ink, 18);
  if (now.buoyancy * k > 4) { arrow(c, x - 20, mid, x - 20, mid - now.buoyancy * k, P.velocity, 3); if (now.buoyancy * k > 16) quantity(c, x - 28, mid - now.buoyancy * k + 10, 'F', 'ₐ', P.velocity, 18, 'right'); }
  if (now.tension * k > 4) arrow(c, x + 20, mid, x + 20, mid - now.tension * k, P.force, 3);
  // The comparison the experiment is about.
  const px = 690, full = Math.max(set.weight - set.tension, .01), wide = 226;
  label(c, px, 66, now.status, now.floating ? P.force : P.accent, 18, 'left', 600);
  label(c, px, 92, `${SOLIDS[setup.solid].label} · V = ${vi(setup.volume, 0)} cm³`, P.muted, 14, 'left', 500);
  quantity(c, px, 128, 'P', ` = ${vi(now.weight)} N`, P.ink, 17); quantity(c, px + 118, 128, 'F', ` = ${vi(now.tension)} N`, P.force, 17);
  [['Lực đẩy tính từ lực kế', 'P − F', now.weight - now.tension, P.velocity], ['Trọng lượng chất lỏng tràn ra', 'ρgV', now.displacedWeight, edge]].forEach(([name, symbol, value, color], i) => {
    const y = 176 + i * 78, ink = i && dark ? P.ink : color; label(c, px, y, name, P.ink, 15, 'left', 500);
    c.fillStyle = color; c.fillRect(px, y + 10, Math.max(1, wide * clamp(value / full, 0, 1)), 12); quantity(c, px, y + 43, symbol, ` = ${vi(value)} N`, ink, 16);
  });
  line(c, px, 180, px, 280, mark, 1);
  return { focus: x + 60, readouts: [['Lực kế F', `${vi(now.tension)} N`], ['V chiếm chỗ', `${vi(now.displaced, 1)} cm³`], ['Lực đẩy P − F', `${vi(now.weight - now.tension)} N`]] };
}
