import { svg, path } from '../../engines/svg.js';
import { VectorRenderer } from '../../engines/vector.js';
import { apparatusMarkup } from '../../engines/apparatus.js';
import { format } from '../../core/units.js';
import { computeStrobeSamples, computeVelocityVectorScale } from './projectile-visuals.js';

function nice(value) {
  const base = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 5, 10].find(n => n * base >= value) * base;
}

const STROBE_STEPS = 10;
const ORIGIN_X = 92;
const MAX_X = 918;
const GROUND_Y = 392;
const TOP_Y = 40;
const MOON_G = 1.62;
const STAND_SCALE = 0.60;
const BARREL_SCALE = 0.56;
const BALL_SCALE = 0.78;
const STROBE_SCALE = 0.36;
const STAND_FOOT_OFFSET = 49.8; // (104.5 - 21.5) * 0.60 from pivot to base

// Deterministic pinpoint stars for the lunar sky (static, reduced-motion safe).
const MOON_STARS = [
  [36, 42, 1.1, 0.75], [108, 78, 0.9, 0.55], [174, 34, 1.3, 0.85], [242, 98, 0.8, 0.45],
  [316, 48, 1.1, 0.7], [388, 112, 0.9, 0.5], [452, 30, 1.2, 0.8], [526, 76, 1.0, 0.6],
  [594, 40, 0.9, 0.55], [662, 104, 1.1, 0.7], [718, 52, 0.8, 0.45], [888, 46, 1.2, 0.78],
  [924, 118, 0.9, 0.5], [148, 152, 0.8, 0.4], [344, 168, 0.9, 0.45], [556, 158, 0.8, 0.4],
  [742, 164, 1.0, 0.5], [882, 184, 0.8, 0.4]
];

function textBox(x, y, text, anchor = 'start', charW = 7.8, height = 16) {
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

function setQuantityLabel(el, sym, sub = '', rest = '') {
  el.replaceChildren();
  if (sym) el.append(svg('tspan', { class: 'qty' }, sym));
  if (sub) el.append(svg('tspan', { class: 'qty-sub', dy: '3' }, sub), svg('tspan', { dy: '-3' }, ''));
  if (rest) el.append(svg('tspan', {}, rest));
}

export class ProjectileScene {
  constructor(container) {
    this.container = container;
    this.svg = svg('svg', {
      viewBox: '0 0 960 480', preserveAspectRatio: 'xMidYMax meet',
      role: 'group',
      'aria-label': 'Quỹ đạo ném xiên trên hệ tọa độ x ngang, y thẳng đứng; đơn vị mét.'
    });
    this.svg.classList.add('projectile-scene');
    container.append(this.svg);

    const defs = svg('defs');
    const skyGrad = svg('linearGradient', { id: 'proj-sky-grad', x1: '0', y1: '0', x2: '0', y2: '1' });
    skyGrad.append(
      svg('stop', { offset: '0%', style: 'stop-color:var(--proj-sky-top)' }),
      svg('stop', { offset: '62%', style: 'stop-color:var(--proj-sky-mid)' }),
      svg('stop', { offset: '100%', style: 'stop-color:var(--proj-sky-horizon)' })
    );
    const groundGrad = svg('linearGradient', { id: 'proj-ground-grad', x1: '0', y1: '0', x2: '0', y2: '1' });
    groundGrad.append(
      svg('stop', { offset: '0%', style: 'stop-color:var(--proj-soil-top)' }),
      svg('stop', { offset: '48%', style: 'stop-color:var(--proj-soil-mid)' }),
      svg('stop', { offset: '100%', style: 'stop-color:var(--proj-soil-deep)' })
    );
    const shadowGrad = svg('radialGradient', { id: 'proj-contact-shadow', cx: '50%', cy: '50%', r: '50%' });
    shadowGrad.append(
      svg('stop', { offset: '25%', 'stop-color': '#0b1010', 'stop-opacity': '0.32' }),
      svg('stop', { offset: '100%', 'stop-color': '#0b1010', 'stop-opacity': '0' })
    );
    const colGrad = svg('linearGradient', { id: 'proj-column-grad', x1: '0', y1: '0', x2: '1', y2: '0' });
    colGrad.append(
      svg('stop', { offset: '0%', 'stop-color': '#6e787b' }),
      svg('stop', { offset: '34%', 'stop-color': '#d7dede' }),
      svg('stop', { offset: '68%', 'stop-color': '#909b9e' }),
      svg('stop', { offset: '100%', 'stop-color': '#4c5457' })
    );
    const earthDiscGrad = svg('radialGradient', { id: 'proj-earth-disc', cx: '34%', cy: '32%', r: '68%' });
    earthDiscGrad.append(
      svg('stop', { offset: '0%', 'stop-color': '#6ea8dc' }),
      svg('stop', { offset: '55%', 'stop-color': '#2b5e94' }),
      svg('stop', { offset: '100%', 'stop-color': '#0f243d' })
    );
    const earthClip = svg('clipPath', { id: 'proj-earth-clip' });
    earthClip.append(svg('circle', { cx: 822, cy: 84, r: 23 }));
    const skyClip = svg('clipPath', { id: 'proj-sky-clip' });
    skyClip.append(svg('rect', { x: 0, y: 0, width: 960, height: GROUND_Y + 2 }));
    defs.append(skyGrad, groundGrad, shadowGrad, colGrad, earthDiscGrad, earthClip, skyClip);

    // Environment: overcast open country (Earth) or deep-space lunar plain (Moon).
    this.env = svg('g', { class: 'proj-env', 'aria-hidden': 'true' });
    this.env.append(svg('rect', { class: 'proj-sky', x: 0, y: 0, width: 960, height: GROUND_Y, fill: 'url(#proj-sky-grad)' }));

    const earthEnv = svg('g', { class: 'proj-earth-only' });
    earthEnv.append(
      // Three layered desaturated grey-green ridges with aerial perspective.
      svg('path', { class: 'proj-hill-far', d: `M0,${GROUND_Y} L0,336 Q135,302 285,322 T590,308 T865,324 L960,315 L960,${GROUND_Y} Z` }),
      svg('path', { class: 'proj-hill-mid', d: `M0,${GROUND_Y} L0,356 Q170,332 345,350 T710,338 T960,352 L960,${GROUND_Y} Z` }),
      svg('path', { class: 'proj-hill-near', d: `M0,${GROUND_Y} L0,374 Q220,360 465,372 T960,368 L960,${GROUND_Y} Z` }),
      // Geological ground cross-section below y = 0.
      svg('rect', { x: 0, y: GROUND_Y, width: 960, height: 480 - GROUND_Y, fill: 'url(#proj-ground-grad)' }),
      svg('rect', { class: 'proj-turf-band', x: 0, y: GROUND_Y, width: 960, height: 11 }),
      svg('path', { class: 'proj-stratum-line', d: 'M0,432 Q210,426 440,435 T960,429' }),
      svg('path', { class: 'proj-stratum-deep', d: 'M0,456 Q290,462 560,453 T960,459 L960,480 L0,480 Z' })
    );

    const moonEnv = svg('g', { class: 'proj-moon-only' });
    for (const [sx, sy, sr, op] of MOON_STARS) {
      moonEnv.append(svg('circle', { class: 'proj-star', cx: sx, cy: sy, r: sr, opacity: op }));
    }
    // Small quiet Earth hanging in the lunar sky.
    const miniEarth = svg('g', { class: 'proj-mini-earth' });
    miniEarth.append(
      svg('circle', { cx: 822, cy: 84, r: 23, fill: 'url(#proj-earth-disc)' }),
      svg('g', { 'clip-path': 'url(#proj-earth-clip)' }),
      svg('circle', { cx: 822, cy: 84, r: 23, fill: 'none', stroke: 'rgba(170,210,245,0.38)', 'stroke-width': 1 })
    );
    miniEarth.children[1].append(
      svg('path', { d: 'M804,74 Q816,69 826,75 Q833,82 823,88 Q812,86 804,78 Z', fill: 'rgba(195,214,200,0.42)' }),
      svg('path', { d: 'M814,91 Q826,88 838,95 Q832,103 818,101 Z', fill: 'rgba(235,244,252,0.34)' }),
      svg('path', { d: 'M826,59 A25,25 0 0 1 826,109 A17,25 0 0 0 826,59 Z', fill: 'rgba(4,7,13,0.68)' })
    );
    moonEnv.append(
      miniEarth,
      svg('path', { class: 'proj-moon-far', d: `M0,${GROUND_Y} L0,360 L92,348 L214,364 L356,342 L492,362 L646,346 L798,358 L912,344 L960,354 L960,${GROUND_Y} Z` }),
      // Low crater rims along the lunar horizon.
      svg('path', { class: 'proj-crater-rim', d: 'M244,392 Q278,381 312,392' }),
      svg('path', { class: 'proj-crater-rim', d: 'M612,392 Q660,377 708,392' }),
      svg('path', { class: 'proj-crater-rim', d: 'M818,392 Q846,384 874,392' }),
      svg('rect', { x: 0, y: GROUND_Y, width: 960, height: 480 - GROUND_Y, fill: 'url(#proj-ground-grad)' }),
      svg('rect', { class: 'proj-turf-band', x: 0, y: GROUND_Y, width: 960, height: 8 }),
      svg('path', { class: 'proj-stratum-line', d: 'M0,434 Q260,429 520,438 T960,432' }),
      svg('path', { class: 'proj-stratum-deep', d: 'M0,458 Q310,464 620,455 T960,460 L960,480 L0,480 Z' })
    );
    this.env.append(earthEnv, moonEnv);

    this.grid = svg('g', { class: 'scene-grid' });
    this.platform = svg('g', { class: 'launch-platform', 'aria-hidden': 'true' });
    this.historyGroup = svg('g', { class: 'projectile-history', 'clip-path': 'url(#proj-sky-clip)', 'aria-hidden': 'true' });
    this.historyLabels = svg('g', { class: 'projectile-history-labels', 'aria-hidden': 'true' });
    this.strobeGuides = svg('g', { class: 'projectile-strobe-guides', 'aria-hidden': 'true' });
    this.dxIndicator = svg('g', { class: 'proj-dx-indicator', 'aria-hidden': 'true' });
    this.comparison = svg('path', { class: 'comparison-path', role: 'img', 'aria-label': 'Đường ném tham chiếu' });
    this.prediction = svg('path', { class: 'predicted-path' });
    this.trace = svg('path', { class: 'traced-path' });
    this.strobe = svg('g', { class: 'projectile-strobe', 'aria-hidden': 'true' });
    this.strobeCaption = svg('text', { class: 'strobe-caption', x: MAX_X, y: 28, 'text-anchor': 'end', 'aria-hidden': 'true' });

    for (let i = 0; i <= STROBE_STEPS; i++) {
      this.strobeGuides.append(
        svg('line', { class: 'strobe-drop' }),
        svg('line', { class: 'strobe-xtick' })
      );
      const dot = svg('g', { class: 'strobe-dot' });
      dot.innerHTML = apparatusMarkup('steel-ball', 0, 0, { scale: STROBE_SCALE });
      this.strobe.append(dot);
    }

    this.apex = svg('g', { class: 'apex-marker' });
    this.landing = svg('g', { class: 'landing-marker', 'aria-hidden': 'true' });
    this.protractor = svg('g', { class: 'launch-protractor', 'aria-hidden': 'true' });

    // Kit launcher: stand + barrel rotated strictly around the shared pivot origin.
    this.standShadow = svg('ellipse', { class: 'proj-contact-shadow', fill: 'url(#proj-contact-shadow)', rx: 52, ry: 7, 'aria-hidden': 'true' });
    this.launcherStand = svg('g', { class: 'launcher-stand-wrap', 'aria-hidden': 'true' });
    this.launcherStand.innerHTML = apparatusMarkup('launcher-stand', 0, 0, { scale: STAND_SCALE });
    this.launcherBarrel = svg('g', { class: 'launcher-barrel-wrap', 'aria-hidden': 'true' });
    this.launcherBarrel.innerHTML = apparatusMarkup('launcher-barrel', 0, 0, { scale: BARREL_SCALE });

    this.ballShadow = svg('ellipse', { class: 'proj-ball-shadow', cy: GROUND_Y + 1.5, rx: 11, ry: 2.6, 'aria-hidden': 'true' });
    this.velBox = svg('path', { class: 'velocity-component-box', 'aria-hidden': 'true' });
    this.ballWrap = svg('g', { class: 'projectile-ball-wrap', 'aria-hidden': 'true' });
    this.ballWrap.innerHTML = apparatusMarkup('steel-ball', 0, 0, { scale: BALL_SCALE });

    this.svg.append(
      defs, this.env, this.grid, this.platform,
      this.historyGroup, this.strobeGuides, this.dxIndicator,
      this.comparison, this.prediction, this.trace,
      this.strobe, this.strobeCaption, this.historyLabels,
      this.apex, this.landing, this.protractor,
      this.standShadow, this.launcherStand, this.launcherBarrel,
      this.ballShadow, this.velBox, this.ballWrap
    );

    this.vectors = new VectorRenderer(this.svg);

    // Calm velocity aim handle: 44+ px transparent hit ring, clean r=10 grip, no word inside.
    this.aim = svg('g', { class: 'launch-aim-handle', tabindex: '0', role: 'slider', 'aria-label': 'Kéo đầu mũi tên để đổi vận tốc và góc phóng' });
    this.aimLine = svg('line', { class: 'launch-aim-line' });
    this.aimHit = svg('circle', { class: 'launch-aim-hit', r: 72 });
    this.aimPoint = svg('circle', { class: 'launch-aim-point', r: 10 });
    this.aimCore = svg('circle', { class: 'launch-aim-core', r: 3 });
    this.aim.append(this.aimLine, this.aimHit, this.aimPoint, this.aimCore);
    this.svg.append(this.aim);

    this.options = { trajectory: true, velocity: true, components: true, grid: true };
    this.staticObstacles = [];
    this.history = [];
    this.shotLaunched = false;

    // Reset button clears the visual-only previous shot paths inside this scene module.
    const resetBtn = container.closest('.viewport-panel')?.querySelector('#reset')
      || container.ownerDocument?.getElementById('reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (!this.history.length && !this.shotLaunched) return;
        this.history = [];
        this.shotLaunched = false;
        if (this.model) this.setModel(this.model);
      });
    }
  }

  setComparison(model = null) {
    const time = this.time ?? 0;
    this.compareModel = model;
    if (this.model) {
      this.setModel(this.model);
      this.update(time);
    }
  }

  #recordPreviousShot(prevModel) {
    if (!prevModel || prevModel.duration <= 0) return;
    const prev = prevModel.parameters;
    const last = this.history[this.history.length - 1];
    if (last && Math.abs(last.angle - prev.angle) < 1e-6 && Math.abs(last.v0 - prev.v0) < 1e-6
      && Math.abs(last.height - prev.height) < 1e-6 && Math.abs(last.g - prev.g) < 1e-6) {
      return;
    }
    this.history.push({
      samples: prevModel.sample(72),
      apex: prevModel.at(prevModel.apexTime),
      angle: prev.angle,
      v0: prev.v0,
      height: prev.height,
      g: prev.g,
      range: prevModel.range,
      maxHeight: prevModel.maxHeight
    });
    if (this.history.length > 3) this.history.shift();
  }

  setModel(model) {
    if (this.model && model !== this.model && this.shotLaunched) {
      this.#recordPreviousShot(this.model);
      this.shotLaunched = false;
    }
    this.model = model;
    this.strobeModel = null;
    const isMoon = Math.abs(model.parameters.g - MOON_G) < 0.05;
    this.svg.dataset.environment = isMoon ? 'moon' : 'earth';
    this.container.dataset.environment = isMoon ? 'moon' : 'earth';

    this.velScale = computeVelocityVectorScale(model);
    let maxRange = Math.max(10, model.range, this.compareModel?.range || 0);
    let maxH = Math.max(8, model.maxHeight, this.compareModel?.maxHeight || 0);
    // Keep comparable recent shots on the same world scale without letting a lunar shot squash Earth shots.
    for (const h of this.history) {
      if (h.range <= maxRange * 2.2) maxRange = Math.max(maxRange, h.range);
      if (h.maxHeight <= maxH * 2.2) maxH = Math.max(maxH, h.maxHeight);
    }
    this.scale = Math.min((MAX_X - ORIGIN_X - 34) / maxRange, (GROUND_Y - TOP_Y - 34) / maxH);
    this.position = p => [ORIGIN_X + p.x * this.scale, GROUND_Y - p.y * this.scale];

    const xmax = (MAX_X - ORIGIN_X) / this.scale;
    const ymax = (GROUND_Y - TOP_Y) / this.scale;
    const xStep = nice(xmax / 6);
    const yStep = nice(ymax / 4);

    // Coordinate grid and engraved distance ruler on the top edge of the ground section.
    this.grid.replaceChildren();
    for (let x = 0; x <= xmax + 1e-9; x += xStep) {
      const px = ORIGIN_X + x * this.scale;
      if (px > MAX_X + 1) break;
      const showNum = this.position({ x: 0, y: model.parameters.height })[1] + STAND_FOOT_OFFSET <= GROUND_Y + 1 || px > ORIGIN_X + 58;
      this.grid.append(
        svg('line', { class: 'coordinate-grid', x1: px, x2: px, y1: TOP_Y, y2: GROUND_Y }),
        svg('line', { class: 'proj-ruler-tick-major', x1: px, x2: px, y1: GROUND_Y, y2: GROUND_Y + 10 }),
        ...(showNum ? [svg('text', { class: 'proj-ruler-text', x: px, y: GROUND_Y + 24, 'text-anchor': 'middle' }, format(x, 0))] : [])
      );
      const halfX = px + (xStep * this.scale) / 2;
      if (halfX <= MAX_X) {
        this.grid.append(svg('line', { class: 'proj-ruler-tick-minor', x1: halfX, x2: halfX, y1: GROUND_Y, y2: GROUND_Y + 6 }));
      }
    }
    for (let y = yStep; y <= ymax + 1e-9; y += yStep) {
      const py = GROUND_Y - y * this.scale;
      if (py < TOP_Y - 1) break;
      this.grid.append(
        svg('line', { class: 'coordinate-grid', x1: ORIGIN_X, x2: MAX_X, y1: py, y2: py }),
        svg('line', { class: 'proj-axis-tick', x1: ORIGIN_X - 5, x2: ORIGIN_X, y1: py, y2: py }),
        svg('text', { class: 'proj-axis-text', x: ORIGIN_X - 10, y: py + 4, 'text-anchor': 'end' }, format(y, 0))
      );
    }
    const yAxisLabel = svg('text', { class: 'proj-axis-text', x: ORIGIN_X - 10, y: TOP_Y - 10, 'text-anchor': 'end' });
    setQuantityLabel(yAxisLabel, 'y', '', ' (m)');
    const xAxisLabel = svg('text', { class: 'proj-ruler-text', x: MAX_X + 8, y: GROUND_Y + 24, 'text-anchor': 'start' });
    setQuantityLabel(xAxisLabel, 'x', '', ' (m)');
    this.grid.append(
      svg('line', { class: 'scene-ground-surface', x1: 0, y1: GROUND_Y, x2: 960, y2: GROUND_Y }),
      svg('line', { class: 'proj-ruler-edge', x1: ORIGIN_X, y1: GROUND_Y, x2: MAX_X, y2: GROUND_Y }),
      svg('line', { class: 'coordinate-axis', x1: ORIGIN_X, y1: TOP_Y, x2: ORIGIN_X, y2: GROUND_Y }),
      yAxisLabel, xAxisLabel
    );

    const points = model.sample();
    this.prediction.setAttribute('d', path(points.map(this.position)));
    this.comparison.setAttribute('d', this.compareModel ? path(this.compareModel.sample().map(this.position)) : '');

    // Static obstacles tracked so no label overlaps another.
    const staticObstacles = [
      { left: MAX_X - 240, right: MAX_X + 6, top: 10, bottom: 38 }
    ];
    if (isMoon) staticObstacles.push({ left: 794, right: 850, top: 56, bottom: 112 });

    // Maximum height H as a thin vertical dimension line.
    const [ax, ay] = this.position(model.at(model.apexTime));
    const apexPlain = `H = ${format(model.maxHeight)} m`;
    const apexCandidates = [
      { x: ax, y: ay - 16, anchor: 'middle' },
      { x: ax + 12, y: ay + 16, anchor: 'start' },
      { x: ax - 12, y: ay + 16, anchor: 'end' }
    ];
    const apexPos = pickLabelPosition(apexCandidates, apexPlain, staticObstacles, { left: ORIGIN_X + 12, right: MAX_X - 8, top: 20, bottom: GROUND_Y - 22 });
    const apexLabel = svg('text', { x: apexPos.x.toFixed(1), y: apexPos.y.toFixed(1), 'text-anchor': apexPos.anchor });
    setQuantityLabel(apexLabel, 'H', '', ` = ${format(model.maxHeight)} m`);
    this.apex.replaceChildren(
      svg('line', { class: 'dim-line apex-drop', x1: ax, y1: ay + 4, x2: ax, y2: GROUND_Y - 2 }),
      svg('line', { class: 'dim-tick', x1: ax - 7, y1: ay, x2: ax + 7, y2: ay }),
      svg('path', { class: 'dim-head', d: `M${ax},${ay + 1} l-3.2,7 h6.4 Z` }),
      svg('path', { class: 'dim-head', d: `M${ax},${GROUND_Y - 1} l-3.2,-7 h6.4 Z` }),
      apexLabel
    );
    staticObstacles.push(apexPos.box);

    // Previous launch paths (up to 3) as thin fading lines with angle written at the top.
    this.historyGroup.replaceChildren();
    this.historyLabels.replaceChildren();
    const opacities = [0.24, 0.42, 0.62];
    const offset = Math.max(0, 3 - this.history.length);
    this.history.forEach((entry, idx) => {
      const op = opacities[offset + idx] ?? 0.45;
      this.historyGroup.append(svg('path', {
        class: 'history-path',
        d: path(entry.samples.map(this.position)),
        opacity: op.toFixed(2)
      }));
      const [hx, hy] = this.position(entry.apex);
      if (hx >= ORIGIN_X + 14 && hx <= MAX_X - 10 && hy >= 18 && hy <= GROUND_Y - 14) {
        const angleText = `${format(entry.angle, 0)}°`;
        const hPos = pickLabelPosition(
          [
            { x: hx, y: hy - 10, anchor: 'middle' },
            { x: hx + 14, y: hy - 8, anchor: 'start' },
            { x: hx - 14, y: hy - 8, anchor: 'end' },
            { x: hx, y: hy + 16, anchor: 'middle' }
          ],
          angleText,
          staticObstacles,
          { left: ORIGIN_X + 10, right: MAX_X - 8, top: 18, bottom: GROUND_Y - 14 }
        );
        this.historyLabels.append(svg('text', {
          class: 'history-angle',
          x: hPos.x.toFixed(1),
          y: hPos.y.toFixed(1),
          'text-anchor': hPos.anchor,
          opacity: Math.min(0.88, op + 0.22).toFixed(2)
        }, angleText));
        staticObstacles.push(hPos.box);
      }
    });

    // Launcher positioning: stand and barrel share exact pivot at launchOrigin (lx, ly).
    this.launchOrigin = this.position({ x: 0, y: model.parameters.height });
    const [lx, ly] = this.launchOrigin;
    const theta = model.parameters.angle;
    const rad = theta * Math.PI / 180;
    const standBaseY = ly + STAND_FOOT_OFFSET;

    this.launcherStand.setAttribute('transform', `translate(${lx.toFixed(1)} ${ly.toFixed(1)})`);
    this.launcherBarrel.setAttribute('transform', `translate(${lx.toFixed(1)} ${ly.toFixed(1)}) rotate(${(-theta).toFixed(2)})`);
    this.standShadow.setAttribute('cx', lx.toFixed(1));
    this.standShadow.setAttribute('cy', (standBaseY - 2).toFixed(1));

    // Support column (when h₀ > 0) or neat recessed launch pad (when at ground level).
    this.platform.replaceChildren();
    if (standBaseY > GROUND_Y + 1) {
      const padY = Math.min(454, standBaseY - 2);
      this.platform.append(
        svg('rect', { class: 'proj-launch-bay', x: Math.max(12, lx - 60), y: GROUND_Y, width: 120, height: padY - GROUND_Y + 6, rx: 2 }),
        svg('line', { class: 'proj-launch-pad', x1: Math.max(12, lx - 60), y1: padY, x2: lx + 60, y2: padY })
      );
    } else if (model.parameters.height > 0) {
      const colTop = standBaseY - 4;
      const colH = Math.max(0, GROUND_Y - colTop);
      this.platform.append(
        svg('ellipse', { fill: 'url(#proj-contact-shadow)', cx: lx, cy: GROUND_Y + 1, rx: 44, ry: 5.5 }),
        svg('rect', { x: lx - 10, y: colTop, width: 20, height: colH, fill: 'url(#proj-column-grad)', stroke: '#3c4548', 'stroke-width': 0.9 }),
        svg('rect', { class: 'proj-column-foot', x: lx - 32, y: GROUND_Y - 6, width: 64, height: 7, rx: 1.5 })
      );
      if (GROUND_Y - ly >= 36) {
        const hText = `h₀ = ${format(model.parameters.height)} m`;
        const hDimX = lx + 24;
        const hMidY = (ly + GROUND_Y) / 2 + 4;
        const hLabel = svg('text', { class: 'launch-tower-label', x: lx + 34, y: hMidY, 'text-anchor': 'start' });
        setQuantityLabel(hLabel, 'h', '0', ` = ${format(model.parameters.height)} m`);
        this.platform.append(
          svg('line', { class: 'dim-line', x1: hDimX, y1: ly + 2, x2: hDimX, y2: GROUND_Y - 2 }),
          svg('line', { class: 'dim-tick', x1: hDimX - 5, y1: ly, x2: hDimX + 5, y2: ly }),
          svg('line', { class: 'dim-tick', x1: hDimX - 5, y1: GROUND_Y, x2: hDimX + 5, y2: GROUND_Y }),
          hLabel
        );
        staticObstacles.push(textBox(lx + 34, hMidY, hText, 'start', 7.5, 16));
      }
    }

    // Quiet protractor arc for launch angle α.
    const arcR = 76;
    const arcEnd = [lx + arcR * Math.cos(rad), ly - arcR * Math.sin(rad)];
    const protText = `α = ${format(theta, 0)}°`;
    const protPos = pickLabelPosition(
      [
        { x: lx + (arcR + 14) * Math.cos(rad / 2), y: ly - (arcR + 14) * Math.sin(rad / 2) + 4, anchor: 'start' },
        { x: lx + arcR + 16, y: ly - 14, anchor: 'start' }
      ],
      protText,
      staticObstacles,
      { left: ORIGIN_X + 6, right: MAX_X - 8, top: 20, bottom: GROUND_Y - 12 }
    );
    const protLabel = svg('text', { class: 'protractor-label', x: protPos.x.toFixed(1), y: protPos.y.toFixed(1), 'text-anchor': protPos.anchor });
    setQuantityLabel(protLabel, 'α', '', ` = ${format(theta, 0)}°`);
    this.protractor.replaceChildren(
      svg('line', { class: 'protractor-base', x1: lx, y1: ly, x2: lx + arcR + 16, y2: ly }),
      theta > 1 ? svg('path', { class: 'protractor-arc', d: `M${lx + arcR},${ly} A${arcR},${arcR} 0 0 0 ${arcEnd[0].toFixed(1)},${arcEnd[1].toFixed(1)}` }) : svg('g'),
      protLabel
    );
    staticObstacles.push(protPos.box);

    // Range L as a thin horizontal dimension line inside the ground section + red needle pointer on the ruler.
    const landX = ORIGIN_X + model.range * this.scale;
    this.landing.replaceChildren();
    if (model.range > 0.01 && landX <= MAX_X + 4) {
      const dimY = GROUND_Y + 56;
      const midX = (ORIGIN_X + landX) / 2;
      const labelX = Math.max(ORIGIN_X + 48, Math.min(MAX_X - 48, midX));
      const leftWitnessTop = standBaseY > GROUND_Y + 1 ? Math.max(GROUND_Y + 32, standBaseY + 2) : GROUND_Y + 32;
      const rangeLabel = svg('text', { class: 'range-dim-label', x: labelX.toFixed(1), y: (dimY + 18).toFixed(1), 'text-anchor': 'middle' });
      setQuantityLabel(rangeLabel, 'L', '', ` = ${format(model.range)} m`);
      this.landing.append(
        // Signature red needle marker on the engraved ruler.
        svg('path', { class: 'landing-needle', d: `M${landX.toFixed(1)},${GROUND_Y} l-5.5,-11 h11 Z` }),
        svg('line', { class: 'dim-witness', x1: ORIGIN_X, y1: leftWitnessTop.toFixed(1), x2: ORIGIN_X, y2: dimY + 6 }),
        svg('line', { class: 'dim-witness', x1: landX.toFixed(1), y1: GROUND_Y + 32, x2: landX.toFixed(1), y2: dimY + 6 }),
        svg('line', { class: 'dim-line range-dim-line', x1: (ORIGIN_X + 2).toFixed(1), y1: dimY, x2: (landX - 2).toFixed(1), y2: dimY }),
        svg('path', { class: 'dim-head range-dim-head', d: `M${ORIGIN_X + 1},${dimY} l7,-3 v6 Z` }),
        svg('path', { class: 'dim-head range-dim-head', d: `M${(landX - 1).toFixed(1)},${dimY} l-7,-3 v6 Z` }),
        rangeLabel
      );
    }

    // Velocity aim handle: keeps exact 30 + v0 * 2 SVG-unit mapping for 1:1 pointer drag.
    const launchLength = 30 + model.parameters.v0 * 2;
    const tipX = this.launchOrigin[0] + Math.cos(rad) * launchLength;
    const tipY = this.launchOrigin[1] - Math.sin(rad) * launchLength;
    this.aimLine.setAttribute('x1', this.launchOrigin[0]);
    this.aimLine.setAttribute('y1', this.launchOrigin[1]);
    this.aimLine.setAttribute('x2', tipX);
    this.aimLine.setAttribute('y2', tipY);
    this.aimHit.setAttribute('cx', tipX);
    this.aimHit.setAttribute('cy', tipY);
    this.aimPoint.setAttribute('cx', tipX);
    this.aimPoint.setAttribute('cy', tipY);
    this.aimCore.setAttribute('cx', tipX);
    this.aimCore.setAttribute('cy', tipY);
    this.aim.setAttribute('aria-valuenow', String(model.parameters.v0));
    this.aim.setAttribute('aria-valuetext', `${model.parameters.v0} mét trên giây, góc ${model.parameters.angle} độ`);
    staticObstacles.push({ left: tipX - 16, right: tipX + 16, top: tipY - 16, bottom: tipY + 16 });

    this.staticObstacles = staticObstacles;
    this.update(0);
  }

  update(time) {
    const p = this.model.at(time);
    const origin = this.position(p);
    this.time = p.t;
    if (this.model.duration > 0 && p.t >= Math.min(0.15 * this.model.duration, 0.25)) {
      this.shotLaunched = true;
    }

    this.ballWrap.setAttribute('transform', `translate(${origin[0].toFixed(2)} ${origin[1].toFixed(2)})`);

    const shadowScale = Math.max(0.35, 1 - p.y * 0.022);
    this.ballShadow.setAttribute('cx', origin[0].toFixed(1));
    this.ballShadow.setAttribute('rx', (12 * shadowScale).toFixed(1));
    this.ballShadow.setAttribute('opacity', (0.3 * shadowScale).toFixed(2));

    this.aim.classList.toggle('is-in-flight', p.t > 1e-6);
    this.trace.setAttribute('d', path(Array.from({ length: 101 }, (_, i) => this.position(this.model.at(p.t * i / 100)))));

    // Equal-Δt strobe positions as small steel balls.
    const dt = this.model.duration / STROBE_STEPS;
    if (this.strobeModel !== this.model) {
      this.strobeModel = this.model;
      const samples = computeStrobeSamples(this.model, STROBE_STEPS);
      const dots = [...this.strobe.children];
      const guideNodes = [...this.strobeGuides.children];
      dots.forEach((dot, i) => {
        const sample = samples[i];
        const drop = guideNodes[i * 2];
        const xtick = guideNodes[i * 2 + 1];
        if (!sample || i === 0) {
          dot.setAttribute('visibility', 'hidden');
          drop.setAttribute('visibility', 'hidden');
          xtick.setAttribute('visibility', 'hidden');
          return;
        }
        const [sx, sy] = this.position(sample);
        dot.setAttribute('transform', `translate(${sx.toFixed(2)} ${sy.toFixed(2)})`);
        dot.setAttribute('visibility', 'visible');
        drop.setAttribute('x1', sx.toFixed(2));
        drop.setAttribute('x2', sx.toFixed(2));
        drop.setAttribute('y1', sy.toFixed(2));
        drop.setAttribute('y2', String(GROUND_Y));
        drop.setAttribute('visibility', i < samples.length - 1 ? 'visible' : 'hidden');
        xtick.setAttribute('x1', sx.toFixed(2));
        xtick.setAttribute('x2', sx.toFixed(2));
        xtick.setAttribute('y1', String(GROUND_Y - 3));
        xtick.setAttribute('y2', String(GROUND_Y + 5));
        xtick.setAttribute('visibility', this.model.duration > 0 ? 'visible' : 'hidden');
      });

      this.dxIndicator.replaceChildren();
      if (samples.length >= 4 && this.model.range > 0.5) {
        const [x1] = this.position(samples[2]);
        const [x2] = this.position(samples[3]);
        if (x2 - x1 >= 44 && x1 > ORIGIN_X + 62) {
          const mid = (x1 + x2) / 2;
          const dxLabel = svg('text', { class: 'proj-dx-label', x: mid.toFixed(1), y: GROUND_Y - 12, 'text-anchor': 'middle' });
          setQuantityLabel(dxLabel, '', '', 'Δ');
          dxLabel.append(svg('tspan', { class: 'qty' }, 'x'));
          this.dxIndicator.append(
            svg('path', { class: 'proj-dx-bracket', d: `M${x1.toFixed(1)},${GROUND_Y - 4} V${GROUND_Y - 8} H${x2.toFixed(1)} V${GROUND_Y - 4}` }),
            dxLabel
          );
        }
      }
      this.strobeCaption.replaceChildren();
      if (dt > 0) {
        this.strobeCaption.append(
          svg('tspan', {}, 'Ảnh chớp mỗi Δ'),
          svg('tspan', { class: 'qty' }, 't'),
          svg('tspan', {}, ` = ${format(dt, 2)} s`)
        );
      }
      this.strobeShown = -1;
    }

    const shown = dt > 0 ? Math.min(STROBE_STEPS, Math.floor(p.t / dt + 1e-9)) : 0;
    if (shown !== this.strobeShown) {
      this.strobeShown = shown;
      const guideNodes = [...this.strobeGuides.children];
      [...this.strobe.children].forEach((dot, i) => {
        const reached = p.t > 1e-6 && i <= shown;
        dot.classList.toggle('is-reached', reached);
        guideNodes[i * 2]?.classList.toggle('is-reached', reached);
        guideNodes[i * 2 + 1]?.classList.toggle('is-reached', reached);
      });
    }

    const showTraj = this.options.trajectory ? '' : 'none';
    this.strobe.style.display = this.strobeGuides.style.display = this.dxIndicator.style.display = this.strobeCaption.style.display = showTraj;
    this.prediction.style.display = this.trace.style.display = this.apex.style.display = this.comparison.style.display = showTraj;
    this.historyGroup.style.display = this.historyLabels.style.display = showTraj;
    this.grid.querySelectorAll('.coordinate-grid').forEach(el => { el.style.display = this.options.grid ? '' : 'none'; });

    const vs = this.velScale || 2.5;
    const vxLen = p.vx * vs;
    const vyLen = p.vy * vs;
    if (this.options.velocity && this.options.components && Math.abs(p.vx) > 0.05 && Math.abs(p.vy) > 0.05) {
      const tipX = origin[0] + vxLen;
      const tipY = origin[1] - vyLen;
      this.velBox.setAttribute('d', `M${tipX.toFixed(1)},${origin[1].toFixed(1)} L${tipX.toFixed(1)},${tipY.toFixed(1)} L${origin[0].toFixed(1)},${tipY.toFixed(1)}`);
      this.velBox.style.display = '';
    } else {
      this.velBox.setAttribute('d', '');
      this.velBox.style.display = 'none';
    }

    this.vectors.render([
      { origin, magnitude: p.speed, direction: Math.atan2(p.vy, p.vx), label: 'v', scale: vs, headSize: 9.5, role: 'velocity', visible: this.options.velocity },
      { origin, magnitude: Math.abs(p.vx), direction: p.vx >= 0 ? 0 : Math.PI, label: `vₓ ${format(p.vx, 1)}`, scale: vs, headSize: 9, role: 'horizontal', visible: this.options.components },
      { origin, magnitude: Math.abs(p.vy), direction: p.vy >= 0 ? Math.PI / 2 : -Math.PI / 2, label: `vᵧ ${format(p.vy, 1)}`, scale: vs, headSize: 9, role: 'vertical', visible: this.options.components && Math.abs(p.vx) > 0.05 },
      { origin, magnitude: Math.abs(p.ay), direction: -Math.PI / 2, label: 'a = g', scale: 4.2, headSize: 9, role: 'acceleration' }
    ]);

    const obstacles = [
      ...this.staticObstacles,
      { left: origin[0] - 18, right: origin[0] + 18, top: origin[1] - 18, bottom: origin[1] + 18 }
    ];
    for (const item of this.vectors.items) {
      if (item.group.hasAttribute('hidden')) continue;
      const x2 = Number(item.line.getAttribute('x2'));
      const y2 = Number(item.line.getAttribute('y2'));
      obstacles.push({ left: x2 - 7, right: x2 + 7, top: y2 - 7, bottom: y2 + 7 });
    }
    const bounds = { left: ORIGIN_X + 6, right: MAX_X + 18, top: 20, bottom: GROUND_Y - 8 };
    const accelBounds = { left: ORIGIN_X + 6, right: MAX_X + 18, top: 20, bottom: 468 };

    for (const item of this.vectors.items) {
      if (item.group.hasAttribute('hidden')) continue;
      const x2 = Number(item.line.getAttribute('x2'));
      const y2 = Number(item.line.getAttribute('y2'));
      const plain = item.label.textContent || '';
      let candidates;
      let boxBounds = bounds;
      if (item.group.classList.contains('vector--horizontal')) {
        setQuantityLabel(item.label, 'v', 'x', ` ${format(p.vx, 1)}`);
        candidates = p.vy < 0
          ? [{ x: x2 + 10, y: y2 - 10, anchor: 'start' }, { x: x2 + 10, y: y2 + 16, anchor: 'start' }, { x: (origin[0] + x2) / 2, y: y2 - 12, anchor: 'middle' }, { x: x2 - 8, y: y2 - 14, anchor: 'end' }]
          : [{ x: x2 + 10, y: y2 + 16, anchor: 'start' }, { x: x2 + 10, y: y2 - 10, anchor: 'start' }, { x: (origin[0] + x2) / 2, y: y2 + 18, anchor: 'middle' }, { x: x2 - 8, y: y2 + 18, anchor: 'end' }];
      } else if (item.group.classList.contains('vector--velocity')) {
        setQuantityLabel(item.label, 'v');
        candidates = p.vy >= 0
          ? [{ x: x2 + 10, y: y2 - 8, anchor: 'start' }, { x: x2 + 10, y: y2 + 16, anchor: 'start' }, { x: x2 - 10, y: y2 - 8, anchor: 'end' }, { x: x2 + 10, y: y2 - 24, anchor: 'start' }]
          : [{ x: x2 + 10, y: y2 + 16, anchor: 'start' }, { x: x2 + 10, y: y2 - 8, anchor: 'start' }, { x: x2 - 10, y: y2 + 16, anchor: 'end' }, { x: x2 - 10, y: y2 - 8, anchor: 'end' }];
      } else if (item.group.classList.contains('vector--vertical')) {
        setQuantityLabel(item.label, 'v', 'y', ` ${format(p.vy, 1)}`);
        const nearAxis = x2 < ORIGIN_X + 75;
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
        item.label.replaceChildren(
          svg('tspan', { class: 'qty' }, 'a'),
          svg('tspan', {}, ' = '),
          svg('tspan', { class: 'qty' }, 'g')
        );
        boxBounds = accelBounds;
        candidates = [
          { x: x2 + 10, y: y2 + 12, anchor: 'start' },
          { x: x2 - 10, y: y2 + 12, anchor: 'end' },
          { x: x2 + 10, y: y2 - 4, anchor: 'start' },
          { x: x2 - 10, y: y2 - 4, anchor: 'end' }
        ];
      }
      const chosen = pickLabelPosition(candidates, plain, obstacles, boxBounds);
      item.label.setAttribute('x', chosen.x.toFixed(1));
      item.label.setAttribute('y', chosen.y.toFixed(1));
      item.label.setAttribute('text-anchor', chosen.anchor);
      obstacles.push(chosen.box);
    }
  }
}
