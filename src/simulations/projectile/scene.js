import { svg, path } from '../../engines/svg.js';
import { VectorRenderer } from '../../engines/vector.js';
import { format } from '../../core/units.js';
import { computeStrobeSamples, computeVelocityVectorScale } from './projectile-visuals.js';

function nice(value) { const base = 10 ** Math.floor(Math.log10(value)); return [1, 2, 5, 10].find(n => n * base >= value) * base; }

const STROBE_STEPS = 10;
const GROUND_Y = 354;
const MOON_G = 1.62;

// Static deterministic lunar star positions (no animation, respects prefers-reduced-motion).
const MOON_STARS = [
  [18, 34, 1.2], [86, 72, 1], [148, 28, 1.5], [212, 92, 0.9], [274, 46, 1.3],
  [338, 118, 1], [392, 32, 1.4], [456, 78, 1.1], [512, 24, 1.2], [568, 96, 0.9],
  [624, 52, 1.5], [688, 126, 1], [742, 38, 1.2], [810, 84, 1.4], [872, 56, 1],
  [112, 148, 0.9], [246, 166, 1.1], [428, 144, 0.9], [596, 162, 1.1], [774, 154, 1],
  [310, 68, 0.8], [488, 112, 1], [656, 86, 0.9], [848, 128, 1.1]
];

function textBox(x, y, text, anchor = 'start', charW = 8.2, height = 16) {
  const width = Math.max(20, String(text).length * charW);
  const left = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
  return { left, right: left + width, top: y - height + 3, bottom: y + 3 };
}

function boxesOverlap(a, b, pad = 4) {
  return !(a.right + pad <= b.left || b.right + pad <= a.left || a.bottom + pad <= b.top || b.bottom + pad <= a.top);
}

function pickLabelPosition(candidates, text, obstacles, bounds) {
  let best = candidates[0];
  let bestScore = Infinity;
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    const box = textBox(c.x, c.y, text, c.anchor);
    const inBounds = box.left >= bounds.left && box.right <= bounds.right && box.top >= bounds.top && box.bottom <= bounds.bottom;
    const hits = obstacles.reduce((n, obs) => n + (boxesOverlap(box, obs, 4) ? 1 : 0), 0);
    if (inBounds && hits === 0) return { ...c, box };
    const score = hits * 100 + (inBounds ? 0 : 45) + i * 0.1;
    if (score < bestScore) { bestScore = score; best = { ...c, box }; }
  }
  const w = best.box.right - best.box.left;
  let fx = best.x;
  if (best.anchor === 'start') fx = Math.max(bounds.left, Math.min(bounds.right - w, fx));
  else if (best.anchor === 'end') fx = Math.max(bounds.left + w, Math.min(bounds.right, fx));
  else fx = Math.max(bounds.left + w / 2, Math.min(bounds.right - w / 2, fx));
  const fy = Math.max(bounds.top + 13, Math.min(bounds.bottom, best.y));
  return { x: fx, y: fy, anchor: best.anchor, box: textBox(fx, fy, text, best.anchor) };
}

export class ProjectileScene {
  constructor(container) {
    this.container = container;
    this.svg = svg('svg', { viewBox: '-45 0 965 440', role: 'group', 'aria-label': 'Quỹ đạo ném xiên trên hệ tọa độ x ngang, y thẳng đứng; đơn vị mét.' });
    this.svg.classList.add('projectile-scene'); container.append(this.svg);

    const defs = svg('defs');
    const skyGrad = svg('linearGradient', { id: 'proj-sky-grad', x1: '0', y1: '0', x2: '0', y2: '1' });
    skyGrad.append(
      svg('stop', { offset: '0%', style: 'stop-color:var(--proj-sky-top)' }),
      svg('stop', { offset: '64%', style: 'stop-color:var(--proj-sky-mid)' }),
      svg('stop', { offset: '100%', style: 'stop-color:var(--proj-sky-horizon)' })
    );
    const grassGrad = svg('linearGradient', { id: 'proj-grass-grad', x1: '0', y1: '0', x2: '0', y2: '1' });
    grassGrad.append(
      svg('stop', { offset: '0%', style: 'stop-color:var(--proj-ground-top)' }),
      svg('stop', { offset: '100%', style: 'stop-color:var(--proj-ground-bottom)' })
    );
    const stoneGrad = svg('linearGradient', { id: 'proj-stone-grad', x1: '0', y1: '0', x2: '0', y2: '1' });
    stoneGrad.append(
      svg('stop', { offset: '0%', style: 'stop-color:var(--proj-stone-top)' }),
      svg('stop', { offset: '55%', style: 'stop-color:var(--proj-stone-mid)' }),
      svg('stop', { offset: '100%', style: 'stop-color:var(--proj-stone-dark)' })
    );
    const barrelGrad = svg('linearGradient', { id: 'proj-barrel-grad', x1: '0', y1: '0', x2: '0', y2: '1' });
    barrelGrad.append(
      svg('stop', { offset: '0%', style: 'stop-color:var(--proj-barrel-hi)' }),
      svg('stop', { offset: '48%', style: 'stop-color:var(--proj-barrel-mid)' }),
      svg('stop', { offset: '100%', style: 'stop-color:var(--proj-barrel-lo)' })
    );
    const ballGrad = svg('radialGradient', { id: 'projectile-ball-grad', cx: '32%', cy: '28%', r: '70%' });
    ballGrad.append(
      svg('stop', { offset: '0%', style: 'stop-color:var(--proj-ball-hi)' }),
      svg('stop', { offset: '45%', style: 'stop-color:var(--proj-ball-mid)' }),
      svg('stop', { offset: '100%', style: 'stop-color:var(--proj-ball-lo)' })
    );
    defs.append(skyGrad, grassGrad, stoneGrad, barrelGrad, ballGrad);

    // Physical environment: daylight open field (dark theme: dusk) or lunar regolith and black sky.
    this.env = svg('g', { class: 'proj-env', 'aria-hidden': 'true' });
    this.env.append(svg('rect', { class: 'proj-sky', x: -45, y: 0, width: 965, height: GROUND_Y, fill: 'url(#proj-sky-grad)' }));

    const earthEnv = svg('g', { class: 'proj-earth-only' });
    earthEnv.append(
      svg('path', { class: 'proj-cloud', d: 'M170,84 Q188,68 214,72 Q232,58 260,68 Q282,66 292,84 Z' }),
      svg('path', { class: 'proj-cloud', d: 'M555,70 Q574,56 602,60 Q624,48 652,58 Q674,58 684,72 Z' }),
      svg('path', { class: 'proj-hill-far', d: 'M-45,354 L-45,326 Q85,308 225,323 T510,316 T790,324 L920,318 L920,354 Z' }),
      svg('path', { class: 'proj-hill-near', d: 'M-45,354 L-45,340 Q140,326 320,338 T660,332 T920,341 L920,354 Z' }),
      svg('rect', { x: -45, y: GROUND_Y, width: 965, height: 86, fill: 'url(#proj-grass-grad)' })
    );
    // Alternating mown grass strips along the field.
    for (let sx = 60, idx = 0; sx < 860; sx += 44, idx++) {
      earthEnv.append(svg('rect', { class: idx % 2 === 0 ? 'proj-mown-a' : 'proj-mown-b', x: sx, y: GROUND_Y, width: Math.min(44, 860 - sx), height: 26 }));
    }

    const moonEnv = svg('g', { class: 'proj-moon-only' });
    for (const [sx, sy, sr] of MOON_STARS) moonEnv.append(svg('circle', { class: 'proj-star', cx: sx, cy: sy, r: sr }));
    moonEnv.append(
      svg('path', { class: 'proj-moon-ridge', d: 'M-45,354 L-45,324 L45,314 L152,330 L272,308 L402,328 L544,312 L692,326 L822,310 L920,324 L920,354 Z' }),
      svg('rect', { x: -45, y: GROUND_Y, width: 965, height: 86, fill: 'url(#proj-grass-grad)' }),
      svg('ellipse', { class: 'proj-crater', cx: 145, cy: 394, rx: 28, ry: 6 }),
      svg('ellipse', { class: 'proj-crater', cx: 318, cy: 416, rx: 38, ry: 7.5 }),
      svg('ellipse', { class: 'proj-crater', cx: 565, cy: 392, rx: 24, ry: 5.5 }),
      svg('ellipse', { class: 'proj-crater', cx: 744, cy: 414, rx: 34, ry: 7 }),
      svg('ellipse', { class: 'proj-crater', cx: 848, cy: 388, rx: 18, ry: 4.5 })
    );
    this.env.append(earthEnv, moonEnv);

    this.grid = svg('g', { class: 'scene-grid' });
    this.posts = svg('g', { class: 'proj-distance-posts', 'aria-hidden': 'true' });
    this.comparison = svg('path', { class: 'comparison-path', role: 'img', 'aria-label': 'Đường ném tham chiếu' });
    this.prediction = svg('path', { class: 'predicted-path' }); this.trace = svg('path', { class: 'traced-path' });
    this.apex = svg('g', { class: 'apex-marker' });
    this.ballShadow = svg('ellipse', { class: 'proj-ball-shadow', cy: GROUND_Y + 1.5, rx: 8, ry: 2.3, 'aria-hidden': 'true' });
    this.ballHalo = svg('circle', { class: 'projectile-ball-halo', r: 1, 'aria-hidden': 'true' });
    this.ball = svg('circle', { class: 'projectile-ball', r: 10.5, fill: 'url(#projectile-ball-grad)' });

    // Apparatus: masonry launch tower (h₀ > 0), wheeled launcher on stone emplacement, protractor, landing marker, equal-Δt strobe.
    this.platform = svg('g', { class: 'launch-platform', 'aria-hidden': 'true' });
    this.strobeGuides = svg('g', { class: 'projectile-strobe-guides', 'aria-hidden': 'true' });
    this.strobe = svg('g', { class: 'projectile-strobe', 'aria-hidden': 'true' });
    this.dxIndicator = svg('g', { class: 'proj-dx-indicator', 'aria-hidden': 'true' });
    this.strobeCaption = svg('text', { class: 'strobe-caption', x: 850, y: 40, 'text-anchor': 'end', 'aria-hidden': 'true' });
    for (let i = 0; i <= STROBE_STEPS; i++) {
      this.strobeGuides.append(
        svg('line', { class: 'strobe-drop' }),
        svg('line', { class: 'strobe-xtick' }),
        svg('line', { class: 'strobe-ytick' })
      );
      this.strobe.append(svg('circle', { class: 'strobe-dot', r: 7.4 }));
    }
    this.landing = svg('g', { class: 'landing-marker', 'aria-hidden': 'true' });
    this.protractor = svg('g', { class: 'launch-protractor', 'aria-hidden': 'true' });

    this.mound = svg('path', { class: 'launcher-mound', 'aria-hidden': 'true' });
    this.emplacementDetails = svg('g', { class: 'proj-emplacement', 'aria-hidden': 'true' });
    this.launcher = svg('g', { class: 'launcher', 'aria-hidden': 'true' });
    this.barrel = svg('g', { class: 'launcher-barrel' });
    this.barrel.append(
      svg('circle', { class: 'launcher-tube', cx: -53, cy: 0, r: 4.2 }),
      svg('path', { class: 'launcher-tube', d: 'M-52,-6.5 L-6,-7.4 L-6,7.4 L-52,6.5 Z' }),
      svg('rect', { class: 'launcher-band', x: -43, y: -7.2, width: 3.8, height: 14.4, rx: 0.8 }),
      svg('rect', { class: 'launcher-band', x: -23, y: -7.6, width: 3.8, height: 15.2, rx: 0.8 }),
      svg('rect', { class: 'launcher-muzzle', x: -7.5, y: -8.8, width: 7.5, height: 17.6, rx: 1.6 })
    );
    this.mount = svg('path', { class: 'launcher-mount' });
    this.wheel = svg('g', { class: 'launcher-wheel' });
    this.pivot = svg('circle', { class: 'launcher-pivot', r: 4.6 });
    this.launcher.append(this.mount, this.barrel, this.pivot, this.wheel);
    this.launcherClip = svg('g', {}); this.launcherClip.append(this.launcher);
    this.velBox = svg('path', { class: 'velocity-component-box', 'aria-hidden': 'true' });

    this.svg.append(
      defs, this.env, this.grid, this.posts, this.platform,
      this.strobeGuides, this.dxIndicator, this.comparison, this.prediction, this.trace,
      this.strobe, this.strobeCaption, this.apex, this.landing, this.protractor,
      this.mound, this.emplacementDetails, this.launcherClip,
      this.ballShadow, this.velBox, this.ballHalo, this.ball
    );

    this.vectors = new VectorRenderer(this.svg);
    this.aim = svg('g', { class: 'launch-aim-handle', tabindex: '0', role: 'slider', 'aria-label': 'Kéo đầu mũi tên để đổi vận tốc và góc phóng' });
    this.aimLine = svg('line', { class: 'launch-aim-line' });
    this.aimHit = svg('circle', { class: 'launch-aim-hit', r: 84 });
    this.aimPoint = svg('circle', { class: 'launch-aim-point', r: 14 });
    this.aimText = svg('text', { class: 'launch-aim-text', 'text-anchor': 'middle' }, 'KÉO');
    this.aim.append(this.aimLine, this.aimHit, this.aimPoint, this.aimText);
    this.svg.append(this.aim);
    this.options = { trajectory: true, velocity: true, components: true, grid: true };
    this.staticObstacles = [];
    this.xTickPositions = [];
  }

  setComparison(model = null) {
    const time = this.time ?? 0;
    this.compareModel = model;
    if (this.model) { this.setModel(this.model); this.update(time); }
  }

  #buildWheel(cx, cy) {
    this.wheel.replaceChildren();
    const r = 11.5;
    this.wheel.append(
      svg('circle', { class: 'launcher-wheel-tire', cx, cy, r }),
      svg('circle', { class: 'launcher-wheel-felloe', cx, cy, r: r - 2.6 })
    );
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      this.wheel.append(svg('line', {
        class: 'launcher-wheel-spoke',
        x1: (cx + Math.cos(a) * 2.5).toFixed(1),
        y1: (cy + Math.sin(a) * 2.5).toFixed(1),
        x2: (cx + Math.cos(a) * (r - 2.6)).toFixed(1),
        y2: (cy + Math.sin(a) * (r - 2.6)).toFixed(1)
      }));
    }
    this.wheel.append(svg('circle', { class: 'launcher-wheel-hub', cx, cy, r: 3.1 }));
  }

  setModel(model) {
    this.model = model;
    this.strobeModel = null;
    const isMoon = Math.abs(model.parameters.g - MOON_G) < 0.05;
    this.svg.dataset.environment = isMoon ? 'moon' : 'earth';
    this.container.dataset.environment = isMoon ? 'moon' : 'earth';

    this.velScale = computeVelocityVectorScale(model);
    this.scale = Math.min(745 / Math.max(10, model.range, this.compareModel?.range || 0), 260 / Math.max(8, model.maxHeight, this.compareModel?.maxHeight || 0));
    this.position = p => [60 + p.x * this.scale, GROUND_Y - p.y * this.scale];
    const xmax = 790 / this.scale; const ymax = 285 / this.scale;
    const xStep = nice(xmax / 6);
    const yStep = nice(ymax / 4);

    this.grid.replaceChildren();
    this.xTickPositions = [];
    for (let x = 0; x <= xmax; x += xStep) {
      const px = 60 + x * this.scale;
      this.grid.append(
        svg('line', { class: 'coordinate-grid', x1: px, x2: px, y1: 56, y2: GROUND_Y }),
        ...(x ? [svg('text', { class: 'proj-ground-text', x: px, y: 382, 'text-anchor': 'middle' }, format(x, 0))] : [])
      );
      if (x) this.xTickPositions.push(px);
    }
    for (let y = 0; y <= ymax; y += yStep) {
      const py = GROUND_Y - y * this.scale;
      this.grid.append(
        svg('line', { class: 'coordinate-grid', x1: 60, x2: 855, y1: py, y2: py }),
        ...(y ? [svg('text', { x: 46, y: py + 4, 'text-anchor': 'end' }, format(y, 0))] : [])
      );
    }
    this.grid.append(
      svg('rect', { class: 'scene-ground-bar', x: 60, y: GROUND_Y, width: 795, height: 14 }),
      svg('line', { class: 'scene-ground-surface', x1: 60, y1: GROUND_Y, x2: 855, y2: GROUND_Y }),
      svg('path', { class: 'coordinate-axis', d: 'M60 56V354H855' }),
      svg('text', { class: 'proj-ground-text', x: 860, y: 382 }, 'x (m)'),
      svg('text', { x: 26, y: 44 }, 'y (m)'),
      svg('text', { x: 450, y: 414, 'text-anchor': 'middle', class: 'scene-ground-label' }, isMoon ? 'BỀ MẶT MẶT TRĂNG · y = 0' : 'MẶT ĐẤT · y = 0')
    );

    // Distance posts every 10 m when legible, otherwise matching the x-axis step.
    this.posts.replaceChildren();
    const postStep = 10 * this.scale >= 36 ? 10 : xStep;
    for (let x = postStep; x <= xmax; x += postStep) {
      const px = 60 + x * this.scale;
      if (px > 852) break;
      this.posts.append(
        svg('ellipse', { class: 'proj-post-shadow', cx: px + 2.5, cy: GROUND_Y + 1, rx: 4.5, ry: 1.5 }),
        svg('rect', { class: 'proj-post-body', x: px - 2.1, y: GROUND_Y - 15, width: 4.2, height: 15, rx: 0.8 }),
        svg('rect', { class: 'proj-post-cap', x: px - 2.5, y: GROUND_Y - 16, width: 5, height: 4, rx: 0.7 })
      );
    }

    const points = model.sample(); this.prediction.setAttribute('d', path(points.map(this.position)));
    this.comparison.setAttribute('d', this.compareModel ? path(this.compareModel.sample().map(this.position)) : '');

    // Static label obstacles checked during vector label placement.
    const staticObstacles = [{ left: 580, right: 865, top: 22, bottom: 52 }];

    const [ax, ay] = this.position(model.at(model.apexTime));
    const apexText = `H = ${format(model.maxHeight)} m`;
    let apexX = Math.min(815, Math.max(115, ax));
    let apexY = Math.max(54, ay - 20);
    if (apexX > 550 && apexY < 60) apexY = Math.min(320, ay + 24);
    this.apex.replaceChildren(
      svg('line', { class: 'apex-drop', x1: ax, y1: ay, x2: ax, y2: GROUND_Y }),
      svg('circle', { cx: ax, cy: ay, r: 4.5 }),
      svg('text', { x: apexX, y: apexY, 'text-anchor': 'middle' }, apexText)
    );
    staticObstacles.push(textBox(apexX, apexY, apexText, 'middle', 8, 16));

    this.launchOrigin = this.position({ x: 0, y: model.parameters.height });
    const [lx, ly] = this.launchOrigin, theta = model.parameters.angle, rad = theta * Math.PI / 180;
    // Keep the muzzle at the launch point; place trunnion 30 px back along the barrel and wheel touching baseY.
    const px = -30 * Math.cos(rad), py = 30 * Math.sin(rad), baseY = ly + py + 16;
    const wheelY = py + 4;
    this.mount.setAttribute('d', `M${(px - 22).toFixed(1)},${(py + 16).toFixed(1)} L${(px - 9).toFixed(1)},${(py - 2).toFixed(1)} L${(px + 9).toFixed(1)},${(py - 2).toFixed(1)} L${(px + 13).toFixed(1)},${(py + 16).toFixed(1)} L${(px + 5).toFixed(1)},${(py + 16).toFixed(1)} L${(px + 3).toFixed(1)},${(py + 6).toFixed(1)} L${(px - 6).toFixed(1)},${(py + 6).toFixed(1)} L${(px - 14).toFixed(1)},${(py + 16).toFixed(1)} Z`);
    this.pivot.setAttribute('cx', px.toFixed(1)); this.pivot.setAttribute('cy', py.toFixed(1));
    this.#buildWheel(px, wheelY);

    // Dressed stone emplacement (recessed cleanly when muzzle is at y = 0, flush slab when elevated).
    this.emplacementDetails.replaceChildren();
    const empLeft = Math.max(-40, lx + px - 32);
    const empRight = lx + 12;
    if (baseY > GROUND_Y) {
      const floorY = Math.min(426, baseY + 7);
      this.mound.setAttribute('d', `M${empLeft.toFixed(1)},${GROUND_Y} V${floorY.toFixed(1)} H${empRight.toFixed(1)} V${GROUND_Y} Z`);
      this.emplacementDetails.append(
        svg('rect', { class: 'proj-stone-curb', x: empLeft - 5, y: GROUND_Y - 3, width: 9, height: 8, rx: 1 }),
        svg('rect', { class: 'proj-stone-curb', x: empRight - 3, y: GROUND_Y - 3, width: 9, height: 8, rx: 1 }),
        svg('rect', { class: 'proj-stone-curb', x: empLeft + 1, y: baseY, width: Math.max(12, empRight - empLeft - 2), height: Math.max(5, floorY - baseY), rx: 1 }),
        svg('line', { class: 'proj-stone-joint', x1: (empLeft + empRight) / 2, y1: baseY, x2: (empLeft + empRight) / 2, y2: floorY })
      );
    } else {
      this.mound.setAttribute('d', '');
      this.emplacementDetails.append(
        svg('rect', { class: 'proj-stone-curb', x: empLeft, y: baseY, width: Math.max(20, empRight - empLeft), height: 7, rx: 1.5 })
      );
    }

    // Masonry stone launch tower when h₀ > 0.
    this.platform.replaceChildren();
    if (model.parameters.height > 0 && baseY < GROUND_Y) {
      const tx = Math.max(-36, lx + px - 24);
      const tw = 48;
      const th = Math.max(0, GROUND_Y - baseY);
      this.platform.append(svg('rect', { class: 'launch-tower', x: tx, y: baseY, width: tw, height: th, rx: 1 }));
      for (let cy = baseY + 14; cy < GROUND_Y - 4; cy += 14) {
        this.platform.append(svg('line', { class: 'proj-stone-joint', x1: tx, y1: cy, x2: tx + tw, y2: cy }));
      }
      const hText = `h₀ = ${format(model.parameters.height)} m`;
      const hY = (ly + GROUND_Y) / 2 + 4;
      this.platform.append(svg('text', { class: 'launch-tower-label', x: lx + 26, y: hY }, hText));
      staticObstacles.push(textBox(lx + 26, hY, hText, 'start', 7.5, 15));
    }

    this.launcher.setAttribute('transform', `translate(${lx},${ly})`);
    this.barrel.setAttribute('transform', `rotate(${-theta})`);

    const arcR = 58, arcEnd = [lx + arcR * Math.cos(rad), ly - arcR * Math.sin(rad)];
    const protLabelX = lx + (arcR + 18) * Math.cos(rad / 2);
    const protLabelY = ly - (arcR + 18) * Math.sin(rad / 2) + 4;
    const protText = `α = ${format(theta, 0)}°`;
    this.protractor.replaceChildren(
      svg('line', { class: 'protractor-base', x1: lx, y1: ly, x2: lx + 86, y2: ly }),
      svg('path', { class: 'protractor-arc', d: `M${lx + arcR},${ly} A${arcR},${arcR} 0 0 0 ${arcEnd[0]},${arcEnd[1]}` }),
      svg('text', { class: 'protractor-label', x: protLabelX, y: protLabelY }, protText)
    );
    staticObstacles.push(textBox(protLabelX, protLabelY, protText, 'start', 7.5, 16));

    const landX = 60 + model.range * this.scale;
    this.landing.replaceChildren();
    if (landX < 858) {
      const landText = `L = ${format(model.range)} m`;
      const landTextX = Math.min(820, Math.max(120, landX));
      let landTextY = 332;
      for (const candidateY of [332, 312, 292]) {
        const box = textBox(landTextX, candidateY, landText, 'middle', 8, 16);
        if (!staticObstacles.some(obs => boxesOverlap(box, obs, 4))) { landTextY = candidateY; break; }
      }
      this.landing.append(
        svg('path', { d: `M${landX},${GROUND_Y} l-7,-13 h14 Z` }),
        svg('text', { x: landTextX, y: landTextY, 'text-anchor': 'middle' }, landText)
      );
      staticObstacles.push(textBox(landTextX, landTextY, landText, 'middle', 8, 16));
    }

    const launchLength = 30 + model.parameters.v0 * 2;
    const radians = model.parameters.angle * Math.PI / 180;
    const tipX = this.launchOrigin[0] + Math.cos(radians) * launchLength;
    const tipY = this.launchOrigin[1] - Math.sin(radians) * launchLength;
    this.aimLine.setAttribute('x1', this.launchOrigin[0]); this.aimLine.setAttribute('y1', this.launchOrigin[1]);
    this.aimLine.setAttribute('x2', tipX); this.aimLine.setAttribute('y2', tipY);
    this.aimHit.setAttribute('cx', tipX); this.aimHit.setAttribute('cy', tipY);
    this.aimPoint.setAttribute('cx', tipX); this.aimPoint.setAttribute('cy', tipY);
    this.aimText.setAttribute('x', tipX); this.aimText.setAttribute('y', tipY + 4);
    this.aim.setAttribute('aria-valuenow', String(model.parameters.v0));
    this.aim.setAttribute('aria-valuetext', `${model.parameters.v0} mét trên giây, góc ${model.parameters.angle} độ`);
    staticObstacles.push({ left: tipX - 20, right: tipX + 20, top: tipY - 20, bottom: tipY + 20 });

    this.staticObstacles = staticObstacles;
    this.update(0);
  }

  update(time) {
    const p = this.model.at(time); const origin = this.position(p);
    this.time = p.t;
    this.ball.setAttribute('cx', origin[0]); this.ball.setAttribute('cy', origin[1]);
    this.ballHalo.setAttribute('cx', origin[0]); this.ballHalo.setAttribute('cy', origin[1]);

    // Grounded shadow beneath the ball on y = 0.
    const shadowScale = Math.max(0.4, 1 - p.y * 0.025);
    this.ballShadow.setAttribute('cx', origin[0].toFixed(1));
    this.ballShadow.setAttribute('rx', (10 * shadowScale).toFixed(1));
    this.ballShadow.setAttribute('opacity', (0.32 * shadowScale).toFixed(2));

    this.aim.classList.toggle('is-in-flight', p.t > 1e-6);
    this.trace.setAttribute('d', path(Array.from({ length: 101 }, (_, i) => this.position(this.model.at(p.t * i / 100)))));

    // Equal time steps: horizontal spacing stays constant (vₓ const) while vertical spacing changes (gravity).
    const dt = this.model.duration / STROBE_STEPS;
    if (this.strobeModel !== this.model) {
      this.strobeModel = this.model;
      const samples = computeStrobeSamples(this.model, STROBE_STEPS);
      const dots = [...this.strobe.children];
      const guideNodes = [...this.strobeGuides.children];
      dots.forEach((dot, i) => {
        const sample = samples[i];
        const drop = guideNodes[i * 3];
        const xtick = guideNodes[i * 3 + 1];
        const ytick = guideNodes[i * 3 + 2];
        if (!sample) {
          dot.setAttribute('visibility', 'hidden');
          drop.setAttribute('visibility', 'hidden');
          xtick.setAttribute('visibility', 'hidden');
          ytick.setAttribute('visibility', 'hidden');
          return;
        }
        const [sx, sy] = this.position(sample);
        dot.setAttribute('cx', sx.toFixed(2));
        dot.setAttribute('cy', sy.toFixed(2));
        dot.setAttribute('visibility', 'visible');
        drop.setAttribute('x1', sx.toFixed(2)); drop.setAttribute('x2', sx.toFixed(2));
        drop.setAttribute('y1', sy.toFixed(2)); drop.setAttribute('y2', String(GROUND_Y));
        drop.setAttribute('visibility', i > 0 && i < samples.length - 1 ? 'visible' : 'hidden');
        xtick.setAttribute('x1', sx.toFixed(2)); xtick.setAttribute('x2', sx.toFixed(2));
        xtick.setAttribute('y1', String(GROUND_Y - 4)); xtick.setAttribute('y2', String(GROUND_Y + 8));
        xtick.setAttribute('visibility', this.model.duration > 0 ? 'visible' : 'hidden');
        ytick.setAttribute('x1', '54'); ytick.setAttribute('x2', '66');
        ytick.setAttribute('y1', sy.toFixed(2)); ytick.setAttribute('y2', sy.toFixed(2));
        ytick.setAttribute('visibility', this.model.duration > 0 ? 'visible' : 'hidden');
      });

      // Highlight one Δx interval on the ground strip when spacing is wide and clear of x-axis tick labels.
      this.dxIndicator.replaceChildren();
      if (samples.length >= 3 && this.model.range > 0.5) {
        const [x1] = this.position(samples[1]);
        const [x2] = this.position(samples[2]);
        const dxPx = x2 - x1;
        const mid = (x1 + x2) / 2;
        const hitsTick = this.xTickPositions.some(tx => Math.abs(tx - mid) < 32);
        if (dxPx >= 42 && !hitsTick) {
          this.dxIndicator.append(
            svg('path', { class: 'proj-dx-bracket', d: `M${x1.toFixed(1)},${GROUND_Y + 9} V${GROUND_Y + 14} H${x2.toFixed(1)} V${GROUND_Y + 9}` }),
            svg('text', { class: 'proj-dx-label', x: mid.toFixed(1), y: GROUND_Y + 25, 'text-anchor': 'middle' }, 'Δx')
          );
        }
      }
      this.strobeCaption.textContent = dt > 0 ? `Mốc Δt = ${format(dt, 2)} s · Δx đều, Δy đổi` : '';
      this.strobeShown = -1;
    }
    const shown = dt > 0 ? Math.min(STROBE_STEPS, Math.floor(p.t / dt + 1e-9)) : 0;
    if (shown !== this.strobeShown) {
      this.strobeShown = shown;
      const guideNodes = [...this.strobeGuides.children];
      [...this.strobe.children].forEach((dot, i) => {
        const reached = p.t > 1e-6 && i <= shown;
        dot.classList.toggle('is-reached', reached);
        guideNodes[i * 3]?.classList.toggle('is-reached', reached);
        guideNodes[i * 3 + 1]?.classList.toggle('is-reached', reached);
        guideNodes[i * 3 + 2]?.classList.toggle('is-reached', reached);
      });
    }
    const showTraj = this.options.trajectory ? '' : 'none';
    this.strobe.style.display = this.strobeGuides.style.display = this.dxIndicator.style.display = this.strobeCaption.style.display = showTraj;
    this.prediction.style.display = this.trace.style.display = this.apex.style.display = this.comparison.style.display = showTraj;
    this.grid.querySelectorAll('.coordinate-grid').forEach(el => { el.style.display = this.options.grid ? '' : 'none'; });

    const vs = this.velScale || 2.5;
    const vxLen = p.vx * vs;
    const vyLen = p.vy * vs;
    if (this.options.velocity && this.options.components && Math.abs(p.vx) > 0.05 && Math.abs(p.vy) > 0.05) {
      const tipX = origin[0] + vxLen, tipY = origin[1] - vyLen;
      this.velBox.setAttribute('d', `M${tipX.toFixed(1)},${origin[1].toFixed(1)} L${tipX.toFixed(1)},${tipY.toFixed(1)} L${origin[0].toFixed(1)},${tipY.toFixed(1)}`);
      this.velBox.style.display = '';
    } else {
      this.velBox.setAttribute('d', '');
      this.velBox.style.display = 'none';
    }

    this.vectors.render([
      { origin, magnitude: p.speed, direction: Math.atan2(p.vy, p.vx), label: 'v', scale: vs, headSize: 11, role: 'velocity', visible: this.options.velocity },
      { origin, magnitude: Math.abs(p.vx), direction: p.vx >= 0 ? 0 : Math.PI, label: `vₓ ${format(p.vx, 1)}`, scale: vs, headSize: 10, role: 'horizontal', visible: this.options.components },
      { origin, magnitude: Math.abs(p.vy), direction: p.vy >= 0 ? Math.PI / 2 : -Math.PI / 2, label: `vᵧ ${format(p.vy, 1)}`, scale: vs, headSize: 10, role: 'vertical', visible: this.options.components && Math.abs(p.vx) > 0.05 }, // straight up: vᵧ would lie on v itself
      { origin, magnitude: Math.abs(p.ay), direction: -Math.PI / 2, label: 'a = g', scale: 4.2, headSize: 10, role: 'acceleration' }
    ]);

    // Deterministic label de-collision against H, L, α, aim grip, ball, arrow tips, and sibling vector labels.
    const obstacles = [
      ...this.staticObstacles,
      { left: origin[0] - 15, right: origin[0] + 15, top: origin[1] - 15, bottom: origin[1] + 15 }
    ];
    for (const item of this.vectors.items) {
      if (item.group.hasAttribute('hidden')) continue;
      const x2 = Number(item.line.getAttribute('x2'));
      const y2 = Number(item.line.getAttribute('y2'));
      obstacles.push({ left: x2 - 7, right: x2 + 7, top: y2 - 7, bottom: y2 + 7 });
    }
    const bounds = { left: 68, right: 868, top: 30, bottom: 348 };
    const accelBounds = { left: 68, right: 868, top: 30, bottom: 424 };

    for (const item of this.vectors.items) {
      if (item.group.hasAttribute('hidden')) continue;
      const x2 = Number(item.line.getAttribute('x2'));
      const y2 = Number(item.line.getAttribute('y2'));
      const text = item.label.textContent || '';
      let candidates;
      let boxBounds = bounds;
      if (item.group.classList.contains('vector--horizontal')) {
        candidates = p.vy < 0
          ? [
            { x: x2 + 10, y: y2 - 10, anchor: 'start' },
            { x: x2 + 10, y: y2 + 18, anchor: 'start' },
            { x: (origin[0] + x2) / 2, y: y2 - 12, anchor: 'middle' },
            { x: x2 - 8, y: y2 - 14, anchor: 'end' }
          ]
          : [
            { x: x2 + 10, y: y2 + 18, anchor: 'start' },
            { x: x2 + 10, y: y2 - 10, anchor: 'start' },
            { x: (origin[0] + x2) / 2, y: y2 + 20, anchor: 'middle' },
            { x: x2 - 8, y: y2 + 20, anchor: 'end' }
          ];
      } else if (item.group.classList.contains('vector--velocity')) {
        candidates = p.vy >= 0
          ? [
            { x: x2 + 11, y: y2 - 8, anchor: 'start' },
            { x: x2 + 11, y: y2 + 16, anchor: 'start' },
            { x: x2 - 10, y: y2 - 10, anchor: 'end' },
            { x: x2 + 12, y: y2 - 26, anchor: 'start' }
          ]
          : [
            { x: x2 + 11, y: y2 + 16, anchor: 'start' },
            { x: x2 + 11, y: y2 - 8, anchor: 'start' },
            { x: x2 - 10, y: y2 + 16, anchor: 'end' },
            { x: x2 - 10, y: y2 - 10, anchor: 'end' }
          ];
      } else if (item.group.classList.contains('vector--vertical')) {
        const nearAxis = x2 < 135;
        const primary = nearAxis ? { x: x2 + 10, anchor: 'start' } : { x: x2 - 12, anchor: 'end' };
        const alt = nearAxis ? { x: x2 - 10, anchor: 'end' } : { x: x2 + 10, anchor: 'start' };
        const yPref = p.vy >= 0 ? y2 - 4 : y2 + 14;
        const yAlt = p.vy >= 0 ? y2 + 14 : y2 - 8;
        candidates = [
          { x: primary.x, y: yPref, anchor: primary.anchor },
          { x: primary.x, y: yAlt, anchor: primary.anchor },
          { x: alt.x, y: yPref, anchor: alt.anchor },
          { x: alt.x, y: yAlt, anchor: alt.anchor }
        ];
      } else {
        boxBounds = accelBounds;
        candidates = [
          { x: x2 + 10, y: y2 + 14, anchor: 'start' },
          { x: x2 - 10, y: y2 + 14, anchor: 'end' },
          { x: x2 + 10, y: y2 - 4, anchor: 'start' },
          { x: x2 - 10, y: y2 - 4, anchor: 'end' },
          { x: x2, y: y2 + 44, anchor: 'middle' }
        ];
      }
      const chosen = pickLabelPosition(candidates, text, obstacles, boxBounds);
      item.label.setAttribute('x', chosen.x.toFixed(1));
      item.label.setAttribute('y', chosen.y.toFixed(1));
      item.label.setAttribute('text-anchor', chosen.anchor);
      obstacles.push(chosen.box);
    }
  }
}
