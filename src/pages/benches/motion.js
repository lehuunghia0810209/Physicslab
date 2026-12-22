/** Spring + chart recorder, projectile range, ramp + protractor, rope + stopwatch. Drawing only; numbers come from the core models. */
import { createOscillation } from '../../core/oscillation.js';
import { createProjectile } from '../../core/projectile.js';
import { rampState, ropeDisplacement, waveSpeed, ROPE_LENGTH } from '../../core/lab-16-physics.js';
import { createInclinedPlane } from '../../core/inclined.js';
import { projectileView } from '../../core/lab-workbench-model.js';
import { drawSprite } from '../apparatus-sprites.js';
import { springCues } from './motion-cues.js';
import { W, H, vi, clamp, line, curve, label, box, dot, arrow, ruler, cart, graph } from './bench-kit.js';

const fill = (c, color, x = 0, y = 0, w = W, h = H) => { c.fillStyle = color; c.fillRect(x, y, w, h); };

/** The mass writes its own x–t record on paper pulled downwards, so motion and graph share one horizontal axis. */
export function drawSpringBench(c, P, { setup, time }) {
  const model = createOscillation(setup), cue = springCues(model, time), { massX, state } = cue, A = setup.amplitude, T = model.period;
  fill(c, P.bg);
  const top = 262, bottom = 516, left = 96, right = 704, perSecond = (bottom - top) / (1.6 * T);
  // Paper with time lines that travel with it.
  box(c, left, top, right - left, bottom - top + 8, 4, P.panel, P.edge);
  const marks = [];
  c.save(); c.beginPath(); c.rect(left, top, right - left, bottom - top + 8); c.clip();
  for (let k = Math.ceil(cue.time / (T / 4)); k >= 0; k--) {
    const y = top + (cue.time - k * T / 4) * perSecond; if (y > bottom + 8) break;
    line(c, left, y, right, y, P.edge, k % 4 ? .8 : 2); if (k % 4 === 0) marks.push([y, k ? `${k}T` : 't = 0']);
  }
  for (const x of [-A, A]) line(c, 400 + x * 140, top, 400 + x * 140, bottom + 8, P.accent, 1.5, [3, 5]);
  line(c, 400, top, 400, bottom + 8, P.muted, 1.5, [8, 6]);
  const trace = [], from = Math.max(0, cue.time - (bottom - top + 8) / perSecond), n = 240;
  for (let i = 0; i <= n; i++) { const t = from + (cue.time - from) * i / n; trace.push([400 + model.at(t).position * 140, top + (cue.time - t) * perSecond]); }
  if (cue.time > 0) curve(c, trace, P.velocity, 3.5);
  c.restore();
  for (const [y, text] of marks) if (y < bottom + 6) label(c, left - 10, y + 5, text, P.muted, 14, 'right');
  // Support, smooth rod, spring, mass and the pen under it.
  box(c, 40, 92, 26, 148, 4, P.metalDark); for (let y = 96; y < 236; y += 16) line(c, 40, y + 12, 28, y + 22, P.metalDark, 2);
  line(c, 66, 168, 716, 168, P.metal, 7); line(c, 66, 166, 716, 166, P.panel, 1.5);
  const s0 = 66, s1 = massX - 46, coils = 13, helix = [[s0, 168], [s0 + 12, 168]];
  for (let i = 0; i <= coils * 12; i++) { const u = i / (coils * 12), a = u * coils * Math.PI * 2; helix.push([s0 + 12 + (s1 - s0 - 24) * u + 6 * Math.sin(a), 168 - 24 * Math.sin(a + .25)]); }
  helix.push([s1, 168]); curve(c, helix, P.metalDark, 4.5); curve(c, helix, P.metal, 2);
  box(c, massX - 46, 128, 92, 80, 8, '#b8552f', '#7d3416', 2); fill(c, 'rgba(255,255,255,.16)', massX - 43, 131, 86, 12);
  line(c, massX, 208, massX, top - 8, P.ink, 4); dot(c, massX, top - 3, 5, P.velocity);
  label(c, 400, 232, 'O', P.muted, 15, 'center');
  // Velocity and acceleration ride above the mass on separate levels, so they never cover each other.
  const vector = (px, y, name, color) => { if (!px) return; dot(c, massX, y, 4, color); arrow(c, massX, y, massX + px, y, color, 4.5); label(c, massX + px + Math.sign(px) * 10, y + 6, name, color, 18, px > 0 ? 'left' : 'right', 750); };
  vector(cue.velocityPx, 74, 'v', P.velocity); vector(cue.accelerationPx, 104, 'a', P.accel);
  const w2 = model.angularFrequency ** 2, xm = A * 1.15, am = w2 * A * 1.15;
  graph(c, P, { x: 722, y: 262, w: 222, h: 262, title: 'Gia tốc a theo li độ x', xMin: -xm, xMax: xm, yMin: -am, yMax: am, xLabel: 'x', yLabel: 'a',
    series: [{ points: [[-A, w2 * A], [A, -w2 * A]], color: P.accel }], now: [state.position, state.acceleration] });
  label(c, 744, 122, `Khối lượng m = ${vi(setup.mass, 1)} kg`, P.ink, 17); label(c, 744, 150, `Chu kì T = ${vi(T)} s`, P.ink, 17); label(c, 744, 178, `Biên độ A = ${vi(A)} m`, P.ink, 17);
  label(c, 744, 214, 'a luôn hướng về O', P.accel, 15);
  return { readouts: [['Li độ x', `${vi(state.position)} m`], ['Vận tốc v', `${vi(state.velocity)} m/s`], ['Gia tốc a', `${vi(state.acceleration)} m/s²`]] };
}

/** Outdoor range: stroboscopic ball, launch height drawn to the same scale as the path. */
export function drawProjectileBench(c, P, { setup, time }) {
  const model = createProjectile(setup), view = projectileView(setup), { x0, y0, groundY, scale, span } = view, dark = P.bg === '#0e2029';
  const sky = c.createLinearGradient(0, 0, 0, groundY); sky.addColorStop(0, dark ? '#132a3a' : '#cfe6f1'); sky.addColorStop(1, dark ? '#234252' : '#f4f8f3'); c.fillStyle = sky; c.fillRect(0, 0, W, groundY);
  c.fillStyle = dark ? '#1c3b3c' : '#bcd6c2'; c.beginPath(); c.moveTo(0, groundY); c.lineTo(0, groundY - 46); c.quadraticCurveTo(240, groundY - 96, 500, groundY - 38); c.quadraticCurveTo(760, groundY - 86, W, groundY - 34); c.lineTo(W, groundY); c.fill();
  fill(c, dark ? '#5d5138' : '#e2cd9c', 0, groundY, W, H - groundY); line(c, 0, groundY, W, groundY, dark ? '#a18d60' : '#a88d53', 3);
  const px = s => [x0 + s.x * scale, groundY - s.y * scale], sand = dark ? '#fbf3dc' : '#4a3a14';
  for (let i = 0; i <= 5; i++) { const x = x0 + span * scale * i / 5; line(c, x, groundY, x, groundY + 13, sand, 2.5); if (span * scale > 230 || i % 5 === 0) label(c, x, groundY + 32, vi(span * i / 5, 2), sand, 15, 'center'); }
  label(c, x0 + span * scale + 40, groundY + 32, 'm', sand, 15, 'center');
  if (setup.height > 0) { // tower of the launch height
    const w = 74; fill(c, P.metalDark, x0 - w / 2, y0 + 14, 8, groundY - y0 - 14); fill(c, P.metalDark, x0 + w / 2 - 8, y0 + 14, 8, groundY - y0 - 14);
    for (let y = y0 + 40; y < groundY - 8; y += 34) line(c, x0 - w / 2 + 4, y, x0 + w / 2 - 4, Math.min(groundY, y + 26), P.metalDark, 3);
    fill(c, P.metal, x0 - w / 2 - 8, y0 + 12, w + 16, 8); line(c, 62, y0, 62, groundY, P.ink, 2); label(c, 14, y0 - 12, `h₀ = ${vi(setup.height, 1)} m`, P.ink, 15);
  }
  const full = model.sample(90).map(px); curve(c, full, P.muted, 2, [3, 8]);
  const now = model.at(Math.min(time, model.duration)), [bx, by] = px(now), angle = setup.angle * Math.PI / 180;
  if (time > 0) {
    const passed = Array.from({ length: 61 }, (_, i) => px(model.at(now.t * i / 60))); curve(c, passed, P.friction, 3.5);
    const step = [.02, .05, .1, .2, .5, 1].find(s => model.duration / s <= 14) || 1;
    for (let t = 0; t < now.t; t += step) { const [x, y] = px(model.at(t)); c.save(); c.globalAlpha = .45; dot(c, x, y, 8, P.friction); c.restore(); }
    label(c, 330, 34, `Ảnh chụp cách nhau ${vi(step)} s`, P.ink, 15);
  }
  if (time > 0) dot(c, bx, by, 11, '#c8431d', '#7d2408', 2);
  drawSprite(c, 'launcher-base', x0 - 40, y0 - 24, 80, 38); c.save(); c.translate(x0, y0); c.rotate(-angle); if (!drawSprite(c, 'launcher-barrel', -14, -18, 100, 36)) box(c, -14, -13, 96, 26, 8, P.metalDark); c.restore();
  if (time === 0) arrow(c, x0, y0, x0 + 105 * Math.cos(angle), y0 - 105 * Math.sin(angle), P.velocity, 4);
  if (time > 0 && now.t < model.duration) {
    const k = 78 / Math.max(model.vx0, Math.hypot(model.vx0, model.at(model.duration).vy)), vx = now.vx * k, vy = now.vy * k;
    arrow(c, bx, by, bx + vx, by, P.velocity, 4); arrow(c, bx, by, bx, by - vy, P.accel, 4);
    label(c, bx + vx + 8, by + 6, 'vₓ', P.velocity, 17, 'left', 750); if (Math.abs(vy) > 14) label(c, bx + 12, by - vy + (vy > 0 ? 4 : 10), 'vᵧ', P.accel, 17, 'left', 750);
  }
  box(c, 716, 62, 226, 98, 12, P.panel, P.edge);
  label(c, 732, 90, `vₓ = ${vi(now.vx)} m/s`, P.velocity, 17); label(c, 926, 90, 'không đổi', P.muted, 14, 'right');
  label(c, 732, 118, `vᵧ = ${vi(now.vy)} m/s`, P.accel, 17); label(c, 732, 146, `t = ${vi(now.t)} s`, P.ink, 17);
  if (time >= model.duration) { const lx = px(model.at(model.duration))[0]; line(c, lx, groundY - 46, lx, groundY, P.ink, 3); c.fillStyle = P.friction; c.beginPath(); c.moveTo(lx, groundY - 46); c.lineTo(lx + 30, groundY - 36); c.lineTo(lx, groundY - 26); c.fill(); }
  return { focus: bx, readouts: [['Góc phóng α', `${vi(setup.angle, 0)}°`], ['Tầm xa L', `${vi(model.range)} m`], ['Độ cao cực đại', `${vi(model.maxHeight)} m`]] };
}

/** Adjustable board with a large protractor; the side panel compares what pulls the cart down with what can hold it. */
export function drawRampBench(c, P, { setup, time, release = 0, vectors = true }) {
  const st = rampState(setup, time, release), g = st.geometry, a = setup.angle * Math.PI / 180, dark = P.bg === '#0e2029';
  const wood = dark ? '#a9794a' : '#d6a468', edge = dark ? '#6b4524' : '#8d5d2c';
  fill(c, P.bg); fill(c, dark ? '#2a4550' : '#d5dfe1', 0, 484, W, H - 484); line(c, 0, 484, W, 484, P.metalDark, 3);
  // Lab stand holding the upper end.
  const sx = g.top.x + 24; box(c, sx - 44, 470, 88, 14, 4, P.metalDark); line(c, sx, 472, sx, Math.max(96, g.top.y - 64), P.metal, 9); box(c, sx - 34, g.top.y + 4, 44, 18, 4, P.metalDark);
  // Protractor centred on the hinge.
  const R = 128; c.beginPath(); c.moveTo(g.foot.x, g.foot.y); c.arc(g.foot.x, g.foot.y, R, -Math.PI / 2, 0); c.closePath(); c.fillStyle = dark ? 'rgba(134,186,255,.13)' : 'rgba(29,95,192,.10)'; c.fill(); c.strokeStyle = P.velocity; c.lineWidth = 1.5; c.stroke();
  for (let d = 0; d <= 90; d += 5) { const u = d * Math.PI / 180, r = R - (d % 10 ? 7 : 13); line(c, g.foot.x + r * Math.cos(u), g.foot.y - r * Math.sin(u), g.foot.x + R * Math.cos(u), g.foot.y - R * Math.sin(u), P.velocity, d % 10 ? 1 : 2);
    if (d % 30 === 0 && d) label(c, g.foot.x + (R + 17) * Math.cos(u), g.foot.y - (R + 17) * Math.sin(u) + 5, d, P.velocity, 14, 'center'); }
  // Board with thickness and metre marks along it.
  const ux = Math.cos(a), uy = -Math.sin(a), nx = -Math.sin(a), ny = -Math.cos(a), L = Math.hypot(g.top.x - g.foot.x, g.top.y - g.foot.y), at = (s, n) => [g.foot.x + ux * s + nx * n, g.foot.y + uy * s + ny * n];
  const quad = (s0, s1, n0, n1, color) => { c.beginPath(); [[s0, n0], [s1, n0], [s1, n1], [s0, n1]].forEach(([s, n], i) => { const [x, y] = at(s, n); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fillStyle = color; c.fill(); };
  quad(-8, L + 8, -9, 7, wood); quad(-8, L + 8, -9, -4, edge); quad(-8, 2, 7, 26, P.metalDark);
  for (let m = 0; m <= 4; m += .5) { const s = L * (1 - m / 4), [x, y] = at(s, 6), [x2, y2] = at(s, m % 1 ? 1 : -3); line(c, x, y, x2, y2, edge, 2); }
  const label0 = [g.foot.x + 52 * Math.cos(a / 2), g.foot.y - 52 * Math.sin(a / 2)];
  c.beginPath(); c.arc(g.foot.x, g.foot.y, 84, -a, 0); c.strokeStyle = P.force; c.lineWidth = 4; c.stroke();
  if (setup.angle >= 18) label(c, label0[0] + 6, label0[1] + 8, `${vi(setup.angle, 0)}°`, P.force, 21, 'center', 750); else label(c, g.foot.x + 188, g.foot.y + 34, `α = ${vi(setup.angle, 0)}°`, P.force, 20, 'left', 750);
  c.save(); c.translate(st.x, st.y); c.rotate(-a); if (!drawSprite(c, 'cart-teal', -49, -91, 98, 84)) cart(c, 0, -7, '', 'teal', 98); c.restore();
  const model = createInclinedPlane(setup), weight = setup.mass * setup.gravity, k = 105 / weight;
  if (vectors) { // common scale: P is always 105 px
    const [cx, cy] = [st.x + nx * 46, st.y + ny * 46];
    arrow(c, cx, cy, cx, cy + 105, P.ink, 4); label(c, cx + 10, cy + 104, 'P', P.ink, 18, 'left', 750);
    const Pt = st.downForce * k, N = st.normalForce * k, F = Math.abs(st.frictionForce) * k;
    arrow(c, cx, cy, cx + nx * N, cy + ny * N, P.velocity, 4); label(c, cx + nx * (N + 16) - 6, cy + ny * (N + 16) + 6, 'N', P.velocity, 18, 'left', 750);
    arrow(c, cx, cy, cx - ux * Pt, cy - uy * Pt, P.force, 4);
    if (F > 6) { const [fx, fy] = at((1 - st.distance / 4) * L + 50, 14); arrow(c, fx, fy, fx + ux * F, fy + uy * F, P.friction, 4); }
  }
  box(c, 716, 62, 226, 268, 12, P.panel, P.edge); label(c, 732, 90, `Xe ${vi(setup.mass, 1)} kg có trượt không?`, P.ink, 16);
  const hold = setup.mu * st.normalForce, full = Math.max(st.downForce, hold, .01);
  [['Kéo xuống dốc: P sinα', st.downForce, P.force], ['Giữ lại, tối đa: μN', hold, P.friction]].forEach(([name, value, color], i) => { const y = 122 + i * 74; label(c, 732, y, name, P.ink, 15); box(c, 732, y + 10, 194, 20, 4, P.bg); if (value > 0) box(c, 732, y + 10, Math.max(3, 194 * value / full), 20, 4, color); label(c, 926, y + 49, `${vi(value, 1)} N`, color, 16, 'right', 750); });
  label(c, 732, 286, model.moving ? 'P sinα > μN' : 'P sinα ≤ μN', P.ink, 17, 'left', 750); label(c, 732, 312, model.moving ? 'Xe trượt xuống' : 'Xe đứng yên', model.moving ? P.force : P.accent, 17, 'left', 750);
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
  const rope = 330, k = 110, dark = P.bg === '#0e2029', opts = { mode: waveMode, boundary, amplitude: .5 }, clock = travelClock(setup, probe, time, waveMode);
  fill(c, P.bg); fill(c, dark ? '#233f4a' : '#dfe6e3', 0, 470, W, H - 470); line(c, 0, 470, W, 470, P.metalDark, 3);
  // Vibrator on the left, clamp or sliding ring on the right.
  box(c, 42, 392, 74, 78, 8, P.metalDark); label(c, 79, 438, 'Nguồn', dark ? '#fff' : '#fff', 15, 'center');
  const y0 = rope - ropeDisplacement(setup, 0, time, opts) * k; line(c, 112, 392, 112, y0, P.metal, 7); dot(c, 118, y0, 8, P.friction);
  line(c, 850, 206, 850, 470, P.metal, 10); box(c, 816, 458, 68, 12, 3, P.metalDark);
  const yEnd = rope - ropeDisplacement(setup, ROPE_LENGTH, time, opts) * k;
  if (boundary === 'fixed') box(c, 834, rope - 13, 32, 26, 4, P.metalDark); else dot(c, 850, yEnd, 11, null, P.friction, 5);
  label(c, 874, boundary === 'fixed' ? rope + 6 : 300, boundary === 'fixed' ? 'Cố định' : 'Tự do', P.muted, 15);
  line(c, 125, rope, 835, rope, P.edge, 1.5, [6, 6]);
  const points = []; for (let x = 125; x <= 835; x += 2) points.push([x, rope - ropeDisplacement(setup, (x - 125) * ROPE_LENGTH / 710, time, opts) * k]);
  curve(c, points, dark ? '#c9b18b' : '#6d4c22', 7); curve(c, points, dark ? '#f2e3c6' : '#c79a5b', 2.5);
  // Coloured knots show that the rope itself only moves up and down.
  for (let m = .5; m < ROPE_LENGTH; m += 1) dot(c, ropeX(m), rope - ropeDisplacement(setup, m, time, opts) * k, 6, P.velocity, P.panel);
  ruler(c, P, 125, 482, 835, ROPE_LENGTH, 'm', 8);
  const px = ropeX(probe), py = rope - ropeDisplacement(setup, probe, time, opts) * k;
  line(c, px, 235, px, 482, P.force, 2.5, [7, 5]); dot(c, px, py, 9, P.force, P.panel);
  arrow(c, 125, 448, px, 448, P.force, 3); label(c, clamp((125 + px) / 2, 170, 800), 440, `d = ${vi(probe, 1)} m`, P.force, 17, 'center', 750);
  // Stopwatch.
  const cx = 612, cy = 122, r = 74, turn = clock.elapsed / Math.max(1, Math.ceil(probe / waveSpeed(setup))) * Math.PI * 2;
  box(c, cx - 9, cy - r - 22, 18, 18, 3, P.metalDark); dot(c, cx, cy, r + 8, P.metalDark); dot(c, cx, cy, r, P.panel);
  for (let i = 0; i < 20; i++) { const u = i * Math.PI / 10, q = r - (i % 5 ? 7 : 13); line(c, cx + q * Math.sin(u), cy - q * Math.cos(u), cx + (r - 2) * Math.sin(u), cy - (r - 2) * Math.cos(u), P.metalDark, i % 5 ? 1.5 : 3); }
  line(c, cx, cy, cx + (r - 18) * Math.sin(turn), cy - (r - 18) * Math.cos(turn), P.friction, 3.5); dot(c, cx, cy, 5, P.friction);
  label(c, cx + r + 26, cy + 10, `t = ${clock.elapsed.toFixed(2).replace('.', ',')} s`, P.ink, 26, 'left', 750);
  label(c, 40, 72, waveMode === 'pulse' ? 'Xung sóng chạy dọc dây' : 'Sóng tuần hoàn chạy dọc dây', P.ink, 20, 'left', 750);
  label(c, 40, 102, 'Đồng hồ chạy từ lúc sóng rời nguồn', P.muted, 16); label(c, 40, 126, 'và dừng khi sóng tới đầu dò.', P.muted, 16);
  label(c, 40, 162, clock.arrived ? 'Đã tới đầu dò: tính v = d/t' : 'Hãy đo d và t để tính v = d/t', clock.arrived ? P.accent : P.ink, 17, 'left', 750);
  const local = ropeDisplacement(setup, probe, time, opts);
  return { state: { speed: waveSpeed(setup), probe, displacement: local }, focus: Math.min(px, ropeX(waveSpeed(setup) * time)), handles: [{ id: 'wave-probe', x: px, y: 235, r: 50 }],
    readouts: [['Quãng đường d', `${vi(probe)} m`], ['Thời gian truyền t', clock.arrived ? `${vi(clock.elapsed, 3)} s` : 'đang đo'], ['Li độ tại đầu dò', `${vi(local)} m`]] };
}
