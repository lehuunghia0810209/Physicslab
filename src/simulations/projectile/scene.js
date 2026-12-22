import { svg, path } from '../../engines/svg.js';
import { VectorRenderer } from '../../engines/vector.js';
import { format } from '../../core/units.js';
import { computeStrobeSamples, computeVelocityVectorScale } from './projectile-visuals.js';

function nice(value) { const base = 10 ** Math.floor(Math.log10(value)); return [1, 2, 5, 10].find(n => n * base >= value) * base; }

const STROBE_STEPS = 10;

export class ProjectileScene {
  constructor(container) {
    this.svg = svg('svg', { viewBox: '-45 0 965 440', role: 'group', 'aria-label': 'Quỹ đạo ném xiên trên hệ tọa độ x ngang, y thẳng đứng; đơn vị mét.' });
    this.svg.classList.add('projectile-scene'); container.append(this.svg);
    const defs = svg('defs');
    const ballGrad = svg('radialGradient', { id: 'projectile-ball-grad', cx: '32%', cy: '30%', r: '70%' });
    ballGrad.append(
      svg('stop', { offset: '0%', 'stop-color': '#fff6cc' }),
      svg('stop', { offset: '42%', 'stop-color': '#ffb838' }),
      svg('stop', { offset: '100%', 'stop-color': '#d95b16' })
    );
    const haloGrad = svg('radialGradient', { id: 'projectile-ball-halo-grad', cx: '50%', cy: '50%', r: '50%' });
    haloGrad.append(
      svg('stop', { offset: '0%', 'stop-color': '#ffd670', 'stop-opacity': '0.55' }),
      svg('stop', { offset: '100%', 'stop-color': '#ffb838', 'stop-opacity': '0' })
    );
    defs.append(ballGrad, haloGrad);
    this.grid = svg('g', { class: 'scene-grid' });
    this.comparison = svg('path', { class: 'comparison-path', role: 'img', 'aria-label': 'Đường ném tham chiếu' });
    this.prediction = svg('path', { class: 'predicted-path' }); this.trace = svg('path', { class: 'traced-path' });
    this.apex = svg('g', { class: 'apex-marker' });
    this.ballHalo = svg('circle', { class: 'projectile-ball-halo', r: 21, fill: 'url(#projectile-ball-halo-grad)', 'aria-hidden': 'true' });
    this.ball = svg('circle', { class: 'projectile-ball', r: 11, fill: 'url(#projectile-ball-grad)' });
    // Apparatus: launch tower (h₀ > 0), cannon whose barrel follows α, protractor, landing marker and equal-Δt strobe dots.
    this.platform = svg('g', { class: 'launch-platform', 'aria-hidden': 'true' });
    this.strobeGuides = svg('g', { class: 'projectile-strobe-guides', 'aria-hidden': 'true' });
    this.strobe = svg('g', { class: 'projectile-strobe', 'aria-hidden': 'true' });
    this.strobeCaption = svg('text', { class: 'strobe-caption', x: 850, y: 42, 'text-anchor': 'end', 'aria-hidden': 'true' });
    for (let i = 0; i <= STROBE_STEPS; i++) {
      this.strobeGuides.append(
        svg('line', { class: 'strobe-drop' }),
        svg('line', { class: 'strobe-xtick' }),
        svg('line', { class: 'strobe-ytick' })
      );
      this.strobe.append(svg('circle', { class: 'strobe-dot', r: 5.5 }));
    }
    this.landing = svg('g', { class: 'landing-marker', 'aria-hidden': 'true' });
    this.protractor = svg('g', { class: 'launch-protractor', 'aria-hidden': 'true' });
    this.launcher = svg('g', { class: 'launcher', 'aria-hidden': 'true' });
    this.barrel = svg('g', { class: 'launcher-barrel' });
    this.barrel.append(svg('rect', { x: -50, y: -8, width: 50, height: 16, rx: 4 }), svg('rect', { class: 'launcher-muzzle', x: -8, y: -9.5, width: 8, height: 19, rx: 2 }));
    this.mount = svg('path', { class: 'launcher-mount' }); this.pivot = svg('circle', { class: 'launcher-pivot', r: 6 });
    this.launcher.append(this.mount, this.barrel, this.pivot);
    // When the mount would sit below y = 0 the cannon is shown in a dug pit (cross-section) so the muzzle stays at ground level.
    this.mound = svg('path', { class: 'launcher-mound', 'aria-hidden': 'true' });
    this.launcherClip = svg('g', {}); this.launcherClip.append(this.launcher);
    this.velBox = svg('path', { class: 'velocity-component-box', 'aria-hidden': 'true' });
    this.svg.append(defs, this.grid, this.platform, this.strobeGuides, this.comparison, this.prediction, this.trace, this.strobe, this.strobeCaption, this.apex, this.landing, this.protractor, this.mound, this.launcherClip, this.velBox, this.ballHalo, this.ball);

    this.vectors = new VectorRenderer(this.svg);
    // Direct launch-vector handle: physical v₀ and α are still supplied by the validated model.
    this.aim = svg('g', { class: 'launch-aim-handle', tabindex: '0', role: 'slider', 'aria-label': 'Kéo đầu mũi tên để đổi vận tốc và góc phóng' });
    this.aimLine = svg('line', { class: 'launch-aim-line' });
    this.aimHit = svg('circle', { class: 'launch-aim-hit', r: 84 });
    this.aimPoint = svg('circle', { class: 'launch-aim-point', r: 14 });
    this.aimText = svg('text', { class: 'launch-aim-text', 'text-anchor': 'middle' }, 'KÉO');
    this.aim.append(this.aimLine, this.aimHit, this.aimPoint, this.aimText);
    this.svg.append(this.aim);
    this.options = { trajectory: true, velocity: true, components: true, grid: true };
  }
  setComparison(model = null) {
    const time = this.time ?? 0;
    this.compareModel = model;
    if (this.model) { this.setModel(this.model); this.update(time); }
  }
  setModel(model) {
    this.model = model;
    this.strobeModel = null; // Comparison can change the world-to-scene scale without changing the current model.
    this.velScale = computeVelocityVectorScale(model);
    this.scale = Math.min(745 / Math.max(10, model.range, this.compareModel?.range || 0), 260 / Math.max(8, model.maxHeight, this.compareModel?.maxHeight || 0));
    this.position = p => [60 + p.x * this.scale, 354 - p.y * this.scale];
    const xmax = 790 / this.scale; const ymax = 285 / this.scale;
    this.grid.replaceChildren();
    // The two zeros would sit behind the launcher, which stands at the origin.
    for (let x = 0, step = nice(xmax / 6); x <= xmax; x += step) {
      const px = 60 + x * this.scale;
      this.grid.append(svg('line', { class: 'coordinate-grid', x1: px, x2: px, y1: 56, y2: 354 }), ...(x ? [svg('text', { x: px, y: 378, 'text-anchor': 'middle' }, format(x, 0))] : []));
    }
    for (let y = 0, step = nice(ymax / 4); y <= ymax; y += step) {
      const py = 354 - y * this.scale;
      this.grid.append(svg('line', { class: 'coordinate-grid', x1: 60, x2: 855, y1: py, y2: py }), ...(y ? [svg('text', { x: 46, y: py + 4, 'text-anchor': 'end' }, format(y, 0))] : []));
    }
    this.grid.append(
      svg('rect', { class: 'scene-ground-bar', x: 60, y: 354, width: 795, height: 14 }),
      svg('line', { class: 'scene-ground-surface', x1: 60, y1: 354, x2: 855, y2: 354 }),
      svg('path', { class: 'coordinate-axis', d: 'M60 56V354H855' }),
      svg('text', { x: 858, y: 378 }, 'x (m)'),
      svg('text', { x: 26, y: 44 }, 'y (m)'),
      svg('text', { x: 450, y: 406, class: 'scene-ground-label' }, 'MẶT ĐẤT · y = 0')
    );
    const points = model.sample(); this.prediction.setAttribute('d', path(points.map(this.position)));
    this.comparison.setAttribute('d', this.compareModel ? path(this.compareModel.sample().map(this.position)) : '');
    const [ax, ay] = this.position(model.at(model.apexTime));
    this.apex.replaceChildren(
      svg('line', { class: 'apex-drop', x1: ax, y1: ay, x2: ax, y2: 354 }),
      svg('circle', { cx: ax, cy: ay, r: 4.5 }),
      svg('text', { x: Math.min(820, Math.max(110, ax)), y: Math.max(54, ay - 22), 'text-anchor': 'middle' }, `H = ${format(model.maxHeight)} m`)
    );
    this.launchOrigin = this.position({ x: 0, y: model.parameters.height });
    const [lx, ly] = this.launchOrigin, theta = model.parameters.angle, rad = theta * Math.PI / 180;
    // The muzzle stays at the launch point; the pivot sits 30 px back along the barrel axis, the mount below it.
    const px = -30 * Math.cos(rad), py = 30 * Math.sin(rad), baseY = ly + py + 16;
    this.mount.setAttribute('d', `M${px - 16},${py + 16} L${px - 9},${py} L${px + 9},${py} L${px + 16},${py + 16} Z`);
    this.pivot.setAttribute('cx', px); this.pivot.setAttribute('cy', py);
    this.mound.setAttribute('d', baseY > 354 ? `M${lx + px - 34},354 V${baseY + 3} H${lx + 12} V354 Z` : '');
    this.platform.replaceChildren(...(model.parameters.height > 0 && baseY < 354 ? [svg('rect', { class: 'launch-tower', x: lx + px - 22, y: baseY, width: 44, height: Math.max(0, 354 - baseY) }), svg('text', { class: 'launch-tower-label', x: lx + 28, y: (ly + 370) / 2 }, `h₀ = ${format(model.parameters.height)} m`)] : []));
    this.launcher.setAttribute('transform', `translate(${lx},${ly})`);
    this.barrel.setAttribute('transform', `rotate(${-theta})`);
    const arcR = 58, arcEnd = [lx + arcR * Math.cos(rad), ly - arcR * Math.sin(rad)];
    this.protractor.replaceChildren(svg('line', { class: 'protractor-base', x1: lx, y1: ly, x2: lx + 86, y2: ly }), svg('path', { class: 'protractor-arc', d: `M${lx + arcR},${ly} A${arcR},${arcR} 0 0 0 ${arcEnd[0]},${arcEnd[1]}` }), svg('text', { class: 'protractor-label', x: lx + (arcR + 18) * Math.cos(rad / 2), y: ly - (arcR + 18) * Math.sin(rad / 2) + 4 }, `α = ${format(theta, 0)}°`));
    const landX = 60 + model.range * this.scale;
    this.landing.replaceChildren(...(landX < 858 ? [svg('path', { d: `M${landX},354 l-8,-14 h16 Z` }), svg('text', { x: Math.min(820, landX), y: 334, 'text-anchor': 'middle' }, `L = ${format(model.range)} m`)] : []));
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
    this.update(0);
  }
  update(time) {
    const p = this.model.at(time); const origin = this.position(p);
    this.time = p.t;
    this.ball.setAttribute('cx', origin[0]); this.ball.setAttribute('cy', origin[1]);
    this.ballHalo.setAttribute('cx', origin[0]); this.ballHalo.setAttribute('cy', origin[1]);
    this.aim.classList.toggle('is-in-flight', p.t > 1e-6);
    this.trace.setAttribute('d', path(Array.from({ length: 101 }, (_, i) => this.position(this.model.at(p.t * i / 100)))));
    // Equal time steps: horizontal spacing stays constant (vₓ const) while vertical spacing changes (gravity).
    // Strobe positions depend only on the model: place once per model, then highlight reached positions.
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
        drop.setAttribute('y1', sy.toFixed(2)); drop.setAttribute('y2', '354');
        drop.setAttribute('visibility', i > 0 && i < samples.length - 1 ? 'visible' : 'hidden');
        xtick.setAttribute('x1', sx.toFixed(2)); xtick.setAttribute('x2', sx.toFixed(2));
        xtick.setAttribute('y1', '350'); xtick.setAttribute('y2', '362');
        xtick.setAttribute('visibility', this.model.duration > 0 ? 'visible' : 'hidden');
        ytick.setAttribute('x1', '54'); ytick.setAttribute('x2', '66');
        ytick.setAttribute('y1', sy.toFixed(2)); ytick.setAttribute('y2', sy.toFixed(2));
        ytick.setAttribute('visibility', this.model.duration > 0 ? 'visible' : 'hidden');
      });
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
    this.strobe.style.display = this.strobeGuides.style.display = this.strobeCaption.style.display = showTraj;
    this.prediction.style.display = this.trace.style.display = this.apex.style.display = this.comparison.style.display = showTraj;
    this.grid.querySelectorAll('.coordinate-grid').forEach(el => { el.style.display = this.options.grid ? '' : 'none'; });

    const vs = this.velScale || 2.5;
    const vxLen = p.vx * vs;
    const vyLen = p.vy * vs;
    // Show parallelogram dashed projections when both resultant v and its components are visible.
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
      { origin, magnitude: Math.abs(p.vy), direction: p.vy >= 0 ? Math.PI / 2 : -Math.PI / 2, label: `vᵧ ${format(p.vy, 1)}`, scale: vs, headSize: 10, role: 'vertical', visible: this.options.components },
      { origin, magnitude: Math.abs(p.ay), direction: -Math.PI / 2, label: 'a = g', scale: 4.2, headSize: 10, role: 'acceleration' }
    ]);
    // Keep velocity, component, and gravity labels readable and non-overlapping across ascent, apex, and descent.
    for (const item of this.vectors.items) {
      if (item.group.hasAttribute('hidden')) continue;
      const x2 = Number(item.line.getAttribute('x2'));
      const y2 = Number(item.line.getAttribute('y2'));
      item.label.setAttribute('text-anchor', 'start');
      if (item.group.classList.contains('vector--horizontal')) {
        item.label.setAttribute('x', String(Math.min(845, x2 + 8)));
        item.label.setAttribute('y', String(p.vy < 0 ? y2 - 10 : y2 + 20));
      } else if (item.group.classList.contains('vector--velocity')) {
        item.label.setAttribute('x', String(Math.min(865, x2 + 10)));
        const labelY = p.vy >= 0 ? Math.max(36, y2 - 10) : Math.min(395, y2 + 18);
        // Keep clear of the drag grip while it sits at the arrow tip.
        const onGrip = Math.abs(x2 + 10 - Number(this.aimPoint.getAttribute('cx'))) < 34 && Math.abs(labelY - Number(this.aimPoint.getAttribute('cy'))) < 24;
        item.label.setAttribute('y', String(onGrip ? Number(this.aimPoint.getAttribute('cy')) - 24 : labelY));
      } else if (item.group.classList.contains('vector--vertical')) {
        // Near the y axis the label goes right of the arrow, clear of the tick numbers.
        const nearAxis = x2 < 130;
        item.label.setAttribute('x', String(nearAxis ? x2 + 8 : x2 - 12));
        item.label.setAttribute('text-anchor', nearAxis ? 'start' : 'end');
        item.label.setAttribute('y', String(p.vy >= 0 ? Math.max(36, y2 - 4) : Math.min(395, y2 + 14)));
      } else if (item.group.classList.contains('vector--acceleration')) {
        item.label.setAttribute('x', String(Math.min(845, x2 + 10)));
        item.label.setAttribute('y', String(Math.min(416, y2 + 16)));
      }
    }
  }
}
