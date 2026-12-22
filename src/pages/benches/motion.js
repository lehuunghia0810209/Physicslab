/** Spring + chart recorder, projectile range, ramp + protractor, rope + stopwatch. Drawing only; numbers come from the core models. */
import { wallLight } from './bench-kit.js';
import { createOscillation } from '../../core/oscillation.js';
import { createProjectile } from '../../core/projectile.js';
import { rampState, ropeDisplacement, waveSpeed, ROPE_LENGTH } from '../../core/lab-16-physics.js';
import { createInclinedPlane } from '../../core/inclined.js';
import { projectileView } from '../../core/lab-workbench-model.js';
import { placeApparatus, placeCart } from '../../engines/apparatus.js';
import { springCues } from './motion-cues.js';
import { darkTheme } from './theme.js';
import { room, stand, quantity, rod, TEXT } from './room.js';
import { W, H, still, vi, clamp, line, curve, label, dot, arrow, graph } from './bench-kit.js';
const NEEDLE = '#d5381a';

/** The mass writes its own x–t record on paper pulled downwards, so motion and graph share one horizontal axis. */
export function drawSpringBench(c, P, { setup, time }) {
  const model = createOscillation(setup), cue = springCues(model, time), { massX, state } = cue, A = setup.amplitude, T = model.period, dark = darkTheme();
  still(c, `spring ${dark}`, g => { const wall = g.createLinearGradient(0, 0, 0, H); wall.addColorStop(0, dark ? '#1b201f' : '#e3e7e5'); wall.addColorStop(1, dark ? '#252b29' : '#eef0ef'); g.fillStyle = wall; g.fillRect(0, 0, W, H); return wallLight(g, dark); });
  const top = 268, bottom = 530, left = 96, right = 704, perSecond = (bottom - top) / (1.6 * T), rule = dark ? '#46504d' : '#c6cecb', paper = dark ? '#e4e2da' : '#fdfdfb', ink = '#26302e';
  // Recorder paper with time lines that travel with it, fed from a roller.
  c.save(); c.shadowColor = 'rgba(10,16,16,.22)'; c.shadowBlur = 14; c.shadowOffsetY = 3; c.fillStyle = paper; c.fillRect(left, top, right - left, H - top); c.restore();
  const marks = [];
  c.save(); c.beginPath(); c.rect(left, top, right - left, H - top); c.clip();
  for (let k = Math.floor(cue.time / (T / 4) + 1e-9); k >= 0; k--) {
    const y = top + (cue.time - k * T / 4) * perSecond; if (y > H) break;
    line(c, left, y, right, y, k % 4 ? '#dfe3dd' : '#9fb1aa', k % 4 ? 1 : 1.5); if (k % 4 === 0) marks.push([y, k / 4]);
  }
  for (const x of [-A, A]) line(c, 400 + x * 140, top, 400 + x * 140, H, '#7d8a86', 1, [3, 5]);
  line(c, 400, top, 400, H, '#7d8a86', 1);
  const trace = [], from = Math.max(0, cue.time - (H - top) / perSecond), n = 240;
  for (let i = 0; i <= n; i++) { const t = from + (cue.time - from) * i / n; trace.push([400 + model.at(t).position * 140, top + (cue.time - t) * perSecond]); }
  if (cue.time > 0) curve(c, trace, '#1f58a6', 3);
  c.restore();
  for (const [y, k] of marks) if (y < bottom) quantity(c, left + 10, y - 6, k ? (k > 1 ? `${k}T` : 'T') : 't', k ? '' : ' = 0', ink, 14);
  quantity(c, 400 - A * 140, H - 12, '', '−A', ink, 14, 'center'); quantity(c, 400 + A * 140, H - 12, '', '+A', ink, 14, 'center'); quantity(c, 408, H - 12, 'O', '', ink, 14);
  rod(c, left - 18, top - 4, right + 18, top - 4, 15);
  // Two brackets, a polished rod, the steel spring and the mass with its pen.
  const axis = 150;
  rod(c, 66, axis, 712, axis, 9);
  placeApparatus(c, 'wall-block', 66, axis, { scale: 1.35 }); placeApparatus(c, 'wall-block', 712, axis, { scaleX: -1.35, scaleY: 1.35 });
  const end = massX - 60, stretch = (end - 66) / 252;
  placeApparatus(c, 'spring-stiff', 66 + 6 * stretch, axis, { scaleX: stretch, scaleY: 1.25 });
  line(c, massX, axis + 40, massX, top - 9, dark ? '#c9d1ce' : '#2b3331', 3); 
  c.fillStyle = NEEDLE; c.beginPath(); c.moveTo(massX - 6, top - 14); c.lineTo(massX + 6, top - 14); c.lineTo(massX, top + 2); c.fill();
  placeApparatus(c, 'oscillator-mass', massX, axis, { scale: 1.25 });
  quantity(c, massX, axis + 7, 'm', '', '#26302e', 18, 'center');
  // Velocity and acceleration ride above the mass on separate levels, so they never cover each other.
  const vector = (px, y, name, color) => { if (!px) return; line(c, massX, y - 7, massX, y + 7, color, 1.5); arrow(c, massX, y, massX + px, y, color, 3); quantity(c, massX + px + Math.sign(px) * 9, y + 6, name, '', color, 18, px > 0 ? 'left' : 'right'); };
  vector(cue.velocityPx, 48, 'v', P.velocity); vector(cue.accelerationPx, 76, 'a', P.accel);
  const w2 = model.angularFrequency ** 2, xm = A * 1.15, am = w2 * A * 1.15;
  graph(c, P, { x: 742, y: 268, w: 206, h: 256, title: 'Gia tốc a theo li độ x', xMin: -xm, xMax: xm, yMin: -am, yMax: am, xLabel: 'x', yLabel: 'a',
    series: [{ points: [[-A, w2 * A], [A, -w2 * A]], color: P.accel }], now: [state.position, state.acceleration] });
  quantity(c, 772, 102, 'm', ` = ${vi(setup.mass, 1)} kg`, P.ink); quantity(c, 772, 130, 'T', ` = ${vi(T)} s`, P.ink); quantity(c, 772, 158, 'A', ` = ${vi(A)} m`, P.ink);
  quantity(c, 772, 194, 'a', ' luôn hướng về ', P.accel, 15); 
  c.fillStyle = P.accel; c.font = `500 15px ${TEXT}`; c.fillText('O', 890, 194); line(c, 760, 84, 760, 200, rule, 1);
  return { readouts: [['Li độ x', `${vi(state.position)} m`], ['Vận tốc v', `${vi(state.velocity)} m/s`], ['Gia tốc a', `${vi(state.acceleration)} m/s²`]] };
}

/** Dark-room range: the steel ball is lit by a strobe, so equal time steps are what you see. */
export function drawProjectileBench(c, P, { setup, time }) {
  const model = createProjectile(setup), view = projectileView(setup), { x0, y0, groundY, scale, span } = view;
  const chalk = '#e8edeb', faint = 'rgba(214,226,222,.13)', quiet = '#a9b6b2', blue = '#8fbcff', magenta = '#e3a6ff', floor = groundY + 74;
  const board = c.createRadialGradient(W * .5, 200, 60, W * .5, 240, 720); board.addColorStop(0, '#232b2a'); board.addColorStop(1, '#101413'); c.fillStyle = board; c.fillRect(0, 0, W, H);
  // Chalk grid: one square is the same number of metres both ways.
  const cell = [.1, .2, .25, .5, 1, 2, 2.5, 5, 10, 20].find(s => s * scale >= 46) || 50;
  for (let k = 0; x0 + k * cell * scale < W; k++) line(c, x0 + k * cell * scale, 0, x0 + k * cell * scale, groundY, faint, 1);
  for (let k = 0; groundY - k * cell * scale > 0; k++) line(c, 0, groundY - k * cell * scale, W, groundY - k * cell * scale, faint, 1);
  const px = s => [x0 + s.x * scale, groundY - s.y * scale];
  // The launcher stands on the floor; the ball lands on a table at the zero level.
  c.fillStyle = '#0b0e0e'; c.fillRect(0, floor, W, H - floor); line(c, 0, floor, W, floor, '#39423f', 1);
  if (y0 + 75 < floor - 4) rod(c, x0, y0 + 60, x0, floor, 14);
  placeApparatus(c, 'launcher-stand', x0, setup.height > 0 ? y0 : floor - 75, { scale: 1 });
  const table = x0 + 96; c.save(); c.beginPath(); c.rect(table, groundY - 20, W - table, 60); c.clip(); placeApparatus(c, 'bench-top', table + 520, groundY + 10, { scale: 1 }); c.restore();
  for (let i = 0; i <= 5; i++) { const x = x0 + span * scale * i / 5; if (x < table) continue; line(c, x, groundY + 12, x, groundY + 22, '#2b2013', 2); label(c, x, groundY + 54, vi(span * i / 5, 2), quiet, 14, 'center', 500); }
  label(c, Math.min(W - 24, x0 + span * scale + 44), groundY + 54, 'm', quiet, 14, 'center', 500);
  if (setup.height > 0) { line(c, 40, y0, 40, groundY, chalk, 1.5); line(c, 34, y0, 46, y0, chalk, 1.5); line(c, 34, groundY, 46, groundY, chalk, 1.5); quantity(c, 14, y0 - 12, 'h₀', ` = ${vi(setup.height, 1)} m`, chalk, 15); }
  curve(c, model.sample(90).map(px), 'rgba(214,226,222,.34)', 1.5, [2, 7]);
  const now = model.at(Math.min(time, model.duration)), [bx, by] = px(now), angle = setup.angle * Math.PI / 180;
  if (time > 0) {
    const step = [.02, .05, .1, .2, .5, 1].find(s => model.duration / s <= 14) || 1;
    for (let t = 0; t < now.t; t += step) { const [x, y] = px(model.at(t)); dot(c, x, y, 12, 'rgba(232,240,238,.3)'); placeApparatus(c, 'steel-ball', x, y, { scale: .72 }); }
    label(c, W - 24, 150, `Đèn chớp mỗi ${vi(step)} s`, quiet, 15, 'right', 500);
  }
  placeApparatus(c, 'launcher-barrel', x0, y0, { rotate: -angle, scale: .92 });
  if (time > 0) { dot(c, bx, by, 17, 'rgba(255,255,255,.16)'); placeApparatus(c, 'steel-ball', bx, by, { scale: .86 }); }
  if (time === 0) { const s = 106, e = 180; arrow(c, x0 + s * Math.cos(angle), y0 - s * Math.sin(angle), x0 + e * Math.cos(angle), y0 - e * Math.sin(angle), blue, 3); quantity(c, x0 + (e + 12) * Math.cos(angle), y0 - (e + 12) * Math.sin(angle), 'v₀', '', blue, 18); }
  if (time > 0 && now.t < model.duration) {
    const k = 78 / Math.max(model.vx0, Math.hypot(model.vx0, model.at(model.duration).vy)), vx = now.vx * k, vy = now.vy * k;
    arrow(c, bx, by, bx + vx, by, blue, 3); arrow(c, bx, by, bx, by - vy, magenta, 3);
    quantity(c, bx + vx + 8, by + 6, 'vₓ', '', blue, 17); if (Math.abs(vy) > 14) quantity(c, bx + 12, by - vy + (vy > 0 ? 4 : 10), 'vᵧ', '', magenta, 17);
  }
  quantity(c, W - 24, 70, 'vₓ', ` = ${vi(now.vx)} m/s, không đổi`, blue, 16, 'right'); quantity(c, W - 24, 96, 'vᵧ', ` = ${vi(now.vy)} m/s`, magenta, 16, 'right'); quantity(c, W - 24, 122, 't', ` = ${vi(now.t)} s`, chalk, 16, 'right');
  if (time >= model.duration) { const lx = px(model.at(model.duration))[0]; c.fillStyle = '#ff6b45'; c.beginPath(); c.moveTo(lx - 7, groundY + 24); c.lineTo(lx + 7, groundY + 24); c.lineTo(lx, groundY + 4); c.fill(); }
  return { focus: bx, readouts: [['Góc phóng α', `${vi(setup.angle, 0)}°`], ['Tầm xa L', `${vi(model.range)} m`], ['Độ cao cực đại', `${vi(model.maxHeight)} m`]] };
}

/** Adjustable beech board with a protractor; beside it, what pulls the cart down against what can hold it. */
export function drawRampBench(c, P, { setup, time, release = 0, vectors = true }) {
  const st = rampState(setup, time, release), g = st.geometry, a = setup.angle * Math.PI / 180, dark = darkTheme(), mark = dark ? '#c9d1ce' : '#2b3331';
  room(c, dark, 496);
  const ux = Math.cos(a), uy = -Math.sin(a), nx = -Math.sin(a), ny = -Math.cos(a), L = Math.hypot(g.top.x - g.foot.x, g.top.y - g.foot.y), at = (s, n) => [g.foot.x + ux * s + nx * n, g.foot.y + uy * s + ny * n];
  const sx = g.top.x + 14, clampY = g.top.y + 12;
  stand(c, 'stand', sx + 30, 486, .98);
  // Protractor centred on the hinge: a printed plate behind the board.
  const R = 138, [hx, hy] = [g.foot.x, g.foot.y];
  c.beginPath(); c.moveTo(hx, hy); c.arc(hx, hy, R, -Math.PI / 2, 0); c.closePath(); c.fillStyle = dark ? 'rgba(237,241,239,.07)' : 'rgba(255,255,255,.72)'; c.fill(); c.strokeStyle = mark; c.lineWidth = 1; c.stroke();
  for (let d = 0; d <= 90; d += 2.5) { const u = d * Math.PI / 180, r = R - (d % 10 ? (d % 5 ? 5 : 9) : 15); line(c, hx + r * Math.cos(u), hy - r * Math.sin(u), hx + R * Math.cos(u), hy - R * Math.sin(u), mark, d % 10 ? .8 : 1.4);
    if (d % 30 === 0 && d && Math.abs(d - setup.angle) > 9) label(c, hx + (R + 16) * Math.cos(u), hy - (R + 16) * Math.sin(u) + 5, d, mark, 13, 'center', 500); }
  const [bx, by] = at(-8, 7); placeApparatus(c, 'ramp-board', bx, by, { rotate: -a, scaleX: (L + 22) / 620, scaleY: 1.15 });
  c.fillStyle = '#23282a'; c.fillRect(sx - 20, clampY - 9, 40, 20); c.fillStyle = '#c9a046'; c.beginPath(); c.arc(sx + 24, clampY + 1, 7, 0, 7); c.fill();
  for (let m = 0; m <= 4; m += .5) { const s = L * (1 - m / 4), [x, y] = at(s, 2), [x2, y2] = at(s, m % 1 ? -3 : -8); line(c, x, y, x2, y2, '#3a2814', 1.6); }
  // The red pointer reads the angle on the protractor.
  const tip = [hx + (R - 3) * ux, hy + (R - 3) * uy], back = [hx + (R - 24) * ux, hy + (R - 24) * uy];
  c.fillStyle = dark ? '#ff6b45' : NEEDLE; c.beginPath(); c.moveTo(...tip); c.lineTo(back[0] + nx * 6, back[1] + ny * 6); c.lineTo(back[0] - nx * 6, back[1] - ny * 6); c.fill();
  quantity(c, setup.angle >= 18 ? hx + 62 * Math.cos(a / 2) : hx + 150, setup.angle >= 18 ? hy - 62 * Math.sin(a / 2) + 8 : hy + 40, 'α', ` = ${vi(setup.angle, 0)}°`, mark, 17, 'left', 600);
  const [px, py] = [st.x + nx * 8, st.y + ny * 8]; placeCart(c, 'cart-teal', px, py, { rotate: -a, scale: .92, travel: (st.x - hx) * ux + (st.y - hy) * uy });
  const model = createInclinedPlane(setup), k = 84 / (setup.mass * setup.gravity);
  if (vectors) { // common scale: P is always 84 px
    const [cx, cy] = [st.x + nx * 40, st.y + ny * 40];
    arrow(c, cx, cy, cx, cy + 84, P.ink, 3); quantity(c, cx + 10, cy + 82, 'P', '', P.ink, 19);
    const Pt = st.downForce * k, N = st.normalForce * k, F = Math.abs(st.frictionForce) * k;
    arrow(c, cx, cy, cx + nx * N, cy + ny * N, P.velocity, 3); quantity(c, cx + nx * (N + 16) - 6, cy + ny * (N + 16) + 6, 'N', '', P.velocity, 19);
    arrow(c, cx, cy, cx - ux * Pt, cy - uy * Pt, P.force, 3);
    if (F > 6) { const [fx, fy] = at((1 - st.distance / 4) * L + 56, 16); arrow(c, fx, fy, fx + ux * F, fy + uy * F, P.friction, 3); }
  }
  // Two bars on one scale: the longer one wins.
  const x = 716, width = 220, hold = setup.mu * st.normalForce, full = Math.max(st.downForce, hold, .01);
  quantity(c, x, 62, 'm', ` = ${vi(setup.mass, 1)} kg`, P.ink, 16);
  [['Kéo xuống dốc', 'P', ' sin α', st.downForce, P.force], ['Giữ lại, lớn nhất', 'μN', '', hold, P.friction]].forEach(([name, s, rest, value, color], i) => { const y = 100 + i * 78;
    label(c, x, y, name, P.ink, 15, 'left', 500); quantity(c, x, y + 42, s, `${rest} = ${vi(value, 1)} N`, color, 15);
    c.fillStyle = color; c.fillRect(x, y + 9, Math.max(1, width * value / full), 12); });
  line(c, x, 104, x, 206, mark, 1);
  quantity(c, x + quantity(c, x, 262, 'P', ` sin α ${model.moving ? '>' : '≤'} `, P.ink, 17), 262, 'μN', '', P.ink, 17);
  label(c, x, 290, model.moving ? 'Xe trượt xuống' : 'Xe đứng yên', model.moving ? P.force : P.accent, 17, 'left', 600);
  const reach = 125 / L, knob = { x: g.top.x + (g.foot.x - g.top.x) * reach, y: g.top.y + (g.foot.y - g.top.y) * reach };
  return { state: st, focus: st.x, handles: [{ id: 'ramp-angle', x: knob.x, y: knob.y, r: 48 }, { id: 'ramp-cart', x: st.x + nx * 46, y: st.y + ny * 46, r: 47 }],
    readouts: [['Gia tốc a', `${vi(st.acceleration)} m/s²`], ['Đã trượt s', `${vi(st.distance)} m`], ['Vận tốc v', `${vi(st.velocity)} m/s`]] };
}

const ropeX = x => 125 + 710 * x / ROPE_LENGTH;
/** Reading of the bench stopwatch: runs from the crest (or wave front) leaving the source until it reaches the probe. */
export function travelClock(setup, probe, time, mode) {
  const start = mode === 'harmonic' ? 0 : .35, needed = probe / waveSpeed(setup), elapsed = clamp(time - start, 0, needed);
  return { elapsed, arrived: time - start >= needed - 1e-9 };
}
export function drawWaveSpeedBench(c, P, { setup, time, probe, waveMode = 'pulse', boundary = 'fixed' }) {
  const rope = 316, k = 110, dark = darkTheme(), opts = { mode: waveMode, boundary, amplitude: .5 }, clock = travelClock(setup, probe, time, waveMode), mark = dark ? '#c9d1ce' : '#2b3331', needle = dark ? '#ff6b45' : NEEDLE;
  const height = x => rope - ropeDisplacement(setup, x, time, opts) * k;
  room(c, dark, 492);
  // Vibration generator on the left; its rod carries the end of the rope.
  const y0 = height(0); stand(c, 'wave-driver', 104, 372, .8); rod(c, 104, y0, 104, 374, 7);
  if (boundary === 'fixed') stand(c, 'end-post', 835, rope, 1.12);
  else { stand(c, 'stand', 835 + 21, 482, .7); c.strokeStyle = '#c9a046'; c.lineWidth = 4; c.beginPath(); c.ellipse(835, height(ROPE_LENGTH), 11, 5, 0, 0, 7); c.stroke(); }
  line(c, 125, rope, 835, rope, mark, .8, [2, 6]);
  const points = [[104, y0]]; for (let x = 125; x <= 835; x += 2) points.push([x, height((x - 125) * ROPE_LENGTH / 710)]);
  c.save(); c.shadowColor = 'rgba(10,16,16,.25)'; c.shadowBlur = 7; c.shadowOffsetY = 9; curve(c, points, '#7a4a1c', 7); c.restore();
  curve(c, points.map(([x, y]) => [x, y - 1.2]), '#d79a55', 3); curve(c, points, 'rgba(70,38,10,.55)', 6, [1.5, 5]);
  // Coloured knots show that the rope itself only moves up and down.
  for (let m = .5; m < ROPE_LENGTH; m += 1) dot(c, ropeX(m), height(m), 6, '#1f58a6', '#eef3fb', 1.5);
  // Steel rule on the front of the bench.
  c.fillStyle = dark ? '#9aa3a1' : '#dfe3e2'; c.fillRect(110, 496, 740, 28); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(110, 496, 740, 1.5);
  for (let i = 0; i <= 80; i++) { const x = ropeX(i / 10); line(c, x, 496, x, 496 + (i % 10 ? (i % 5 ? 5 : 8) : 12), '#1a201f', i % 10 ? .8 : 1.4); if (i % 10 === 0) label(c, x, 521, i / 10, '#1a201f', 13, 'center', 500); }
  label(c, 868, 516, 'm', '#fff', 14, 'left', 500);
  const px = ropeX(probe), py = height(probe);
  line(c, px, 235, px, 496, needle, 1.5); dot(c, px, py, 7, needle, '#fff', 2); c.fillStyle = needle; c.beginPath(); c.moveTo(px - 7, 484); c.lineTo(px + 7, 484); c.lineTo(px, 500); c.fill();
  const dy = 438; line(c, 125, dy, px, dy, mark, 1); line(c, 125, dy - 6, 125, dy + 6, mark, 1); line(c, px, dy - 6, px, dy + 6, mark, 1); quantity(c, clamp((125 + px) / 2, 200, 760), dy - 9, 'd', ` = ${vi(probe, 1)} m`, mark, 17, 'center', 600);
  const cx = 610, cy = 132, r = 69, turn = clock.elapsed / Math.max(1, Math.ceil(probe / waveSpeed(setup))) * Math.PI * 2;
  placeApparatus(c, 'stopwatch', cx, cy, { scale: 1.1 });
  for (let i = 0; i < 60; i++) { const u = i * Math.PI / 30, q = r - 8 - (i % 15 ? (i % 3 ? 5 : 8) : 13); line(c, cx + q * Math.sin(u), cy - q * Math.cos(u), cx + (r - 8) * Math.sin(u), cy - (r - 8) * Math.cos(u), '#26302e', i % 15 ? .9 : 2); }
  line(c, cx - 16 * Math.sin(turn), cy + 16 * Math.cos(turn), cx + (r - 20) * Math.sin(turn), cy - (r - 20) * Math.cos(turn), NEEDLE, 2.5); dot(c, cx, cy, 5, '#26302e');
  quantity(c, cx + r + 26, cy + 12, 't', ` = ${clock.elapsed.toFixed(2).replace('.', ',')} s`, P.ink, 28, 'left', 500);
  label(c, 40, 62, clock.arrived ? 'Sóng đã tới đầu dò' : 'Đồng hồ chạy khi sóng rời nguồn', P.ink, 19, 'left', 600);
  if (clock.arrived) quantity(c, 40, 92, 'v', ' = d/t', P.accent, 19); else label(c, 40, 90, 'và dừng khi sóng tới đầu dò', P.muted, 16, 'left', 400);
  const local = ropeDisplacement(setup, probe, time, opts);
  return { state: { speed: waveSpeed(setup), probe, displacement: local }, focus: Math.min(px, ropeX(waveSpeed(setup) * time)), handles: [{ id: 'wave-probe', x: px, y: 235, r: 50 }],
    readouts: [['Quãng đường d', `${vi(probe)} m`], ['Thời gian truyền t', clock.arrived ? `${vi(clock.elapsed, 3)} s` : 'đang đo'], ['Li độ tại đầu dò', `${vi(local)} m`]] };
}
