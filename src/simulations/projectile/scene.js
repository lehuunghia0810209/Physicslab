import { svg, path } from '../../engines/svg.js';
import { VectorRenderer } from '../../engines/vector.js';
import { format } from '../../core/units.js';
function nice(value) { const base = 10 ** Math.floor(Math.log10(value)); return [1, 2, 5, 10].find(n => n * base >= value) * base; }
export class ProjectileScene {
  constructor(container) {
    this.svg = svg('svg', { viewBox: '-45 0 965 440', role: 'group', 'aria-label': 'Quỹ đạo ném xiên trên hệ tọa độ x ngang, y thẳng đứng; đơn vị mét.' });
    this.svg.classList.add('projectile-scene'); container.append(this.svg);
    this.grid = svg('g', { class: 'scene-grid' });
    this.comparison = svg('path', { class: 'comparison-path', role: 'img', 'aria-label': 'Đường ném tham chiếu' });
    this.prediction = svg('path', { class: 'predicted-path' }); this.trace = svg('path', { class: 'traced-path' });
    this.apex = svg('g', { class: 'apex-marker' }); this.ball = svg('circle', { class: 'projectile-ball', r: 7 });
    // Apparatus: launch tower (h₀ > 0), cannon whose barrel follows α, protractor, landing marker and equal-Δt strobe dots.
    this.platform = svg('g', { class: 'launch-platform', 'aria-hidden': 'true' });
    this.strobe = svg('g', { class: 'projectile-strobe', 'aria-hidden': 'true' });
    for (let i = 0; i <= 12; i++) this.strobe.append(svg('circle', { r: 4 }));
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
    this.svg.append(this.grid, this.platform, this.comparison, this.prediction, this.trace, this.strobe, this.apex, this.landing, this.protractor, this.mound, this.launcherClip, this.ball);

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
    this.scale = Math.min(720 / Math.max(10, model.range, this.compareModel?.range || 0), 245 / Math.max(8, model.maxHeight, this.compareModel?.maxHeight || 0));
    this.position = p => [60 + p.x * this.scale, 350 - p.y * this.scale];
    const xmax = 780 / this.scale; const ymax = 260 / this.scale;
    this.grid.replaceChildren();
    for (let x = 0, step = nice(xmax / 6); x <= xmax; x += step) {
      const px = 60 + x * this.scale;
      this.grid.append(svg('line', { class: 'coordinate-grid', x1: px, x2: px, y1: 65, y2: 350 }), svg('text', { x: px, y: 375, 'text-anchor': 'middle' }, format(x, 0)));
    }
    for (let y = 0, step = nice(ymax / 4); y <= ymax; y += step) {
      const py = 350 - y * this.scale;
      this.grid.append(svg('line', { class: 'coordinate-grid', x1: 60, x2: 855, y1: py, y2: py }), svg('text', { x: 46, y: py + 4, 'text-anchor': 'end' }, format(y, 0)));
    }
    this.grid.append(svg('rect', { x: 60, y: 350, width: 795, height: 12, fill: '#d9e9e3' }), svg('path', { class: 'coordinate-axis', d: 'M60 65V350H855' }), svg('text', { x: 858, y: 374 }, 'x (m)'), svg('text', { x: 26, y: 52 }, 'y (m)'), svg('text', { x: 450, y: 404, class: 'scene-ground-label' }, 'MẶT ĐẤT · y = 0'));
    const points = model.sample(); this.prediction.setAttribute('d', path(points.map(this.position)));
    this.comparison.setAttribute('d', this.compareModel ? path(this.compareModel.sample().map(this.position)) : '');
    const [ax, ay] = this.position(model.at(model.apexTime));
    this.apex.replaceChildren(svg('circle', { cx: ax, cy: ay, r: 3 }), svg('text', { x: ax + 12, y: ay - 30 }, `H = ${format(model.maxHeight)} m`));
    this.launchOrigin = this.position({ x: 0, y: model.parameters.height });
    const [lx, ly] = this.launchOrigin, theta = model.parameters.angle, rad = theta * Math.PI / 180;
    // The muzzle stays at the launch point; the pivot sits 30 px back along the barrel axis, the mount below it.
    const px = -30 * Math.cos(rad), py = 30 * Math.sin(rad), baseY = ly + py + 16;
    this.mount.setAttribute('d', `M${px - 16},${py + 16} L${px - 9},${py} L${px + 9},${py} L${px + 16},${py + 16} Z`);
    this.pivot.setAttribute('cx', px); this.pivot.setAttribute('cy', py);
    this.mound.setAttribute('d', baseY > 350 ? `M${lx + px - 34},350 V${baseY + 3} H${lx + 12} V350 Z` : '');
    this.platform.replaceChildren(...(model.parameters.height > 0 && baseY < 350 ? [svg('rect', { class: 'launch-tower', x: lx + px - 22, y: baseY, width: 44, height: Math.max(0, 350 - baseY) }), svg('text', { class: 'launch-tower-label', x: lx + 28, y: (ly + 366) / 2 }, `h₀ = ${format(model.parameters.height)} m`)] : []));
    this.launcher.setAttribute('transform', `translate(${lx},${ly})`);
    this.barrel.setAttribute('transform', `rotate(${-theta})`);
    const arcR = 58, arcEnd = [lx + arcR * Math.cos(rad), ly - arcR * Math.sin(rad)];
    this.protractor.replaceChildren(svg('line', { class: 'protractor-base', x1: lx, y1: ly, x2: lx + 86, y2: ly }), svg('path', { class: 'protractor-arc', d: `M${lx + arcR},${ly} A${arcR},${arcR} 0 0 0 ${arcEnd[0]},${arcEnd[1]}` }), svg('text', { class: 'protractor-label', x: lx + (arcR + 16) * Math.cos(rad / 2), y: ly - (arcR + 16) * Math.sin(rad / 2) + 4 }, `α = ${format(theta, 0)}°`));
    const landX = 60 + model.range * this.scale;
    this.landing.replaceChildren(...(landX < 858 ? [svg('path', { d: `M${landX},350 l-7,-12 h14 Z` }), svg('text', { x: landX, y: 334, 'text-anchor': 'middle' }, `L = ${format(model.range)} m`)] : []));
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
    this.trace.setAttribute('d', path(Array.from({ length: 101 }, (_, i) => this.position(this.model.at(p.t * i / 100)))));
    // Equal time steps: horizontal spacing stays constant (vₓ const) while vertical spacing changes (gravity).
    // Strobe positions depend only on the model: place once per model, then toggle visibility.
    const dt = this.model.duration / 12;
    if (this.strobeModel !== this.model) { this.strobeModel = this.model; [...this.strobe.children].forEach((dot, i) => { const [sx, sy] = this.position(this.model.at(i * dt)); dot.setAttribute('cx', sx); dot.setAttribute('cy', sy); }); this.strobeShown = -1; }
    const shown = dt > 0 ? Math.min(12, Math.floor(p.t / dt + 1e-9)) : 0;
    if (shown !== this.strobeShown) { this.strobeShown = shown; [...this.strobe.children].forEach((dot, i) => dot.setAttribute('visibility', i <= shown ? 'visible' : 'hidden')); }
    this.strobe.style.display = this.options.trajectory ? '' : 'none';
    this.prediction.style.display = this.trace.style.display = this.apex.style.display = this.comparison.style.display = this.options.trajectory ? '' : 'none';
    this.grid.querySelectorAll('.coordinate-grid').forEach(el => { el.style.display = this.options.grid ? '' : 'none'; });
    this.vectors.render([
      { origin, magnitude: p.speed, direction: Math.atan2(p.vy, p.vx), label: 'v', scale: 1.1, role: 'velocity', visible: this.options.velocity },
      { origin, magnitude: Math.abs(p.vx), direction: p.vx >= 0 ? 0 : Math.PI, label: 'vₓ', scale: 1.1, role: 'horizontal', visible: this.options.components },
      { origin, magnitude: Math.abs(p.vy), direction: p.vy >= 0 ? Math.PI / 2 : -Math.PI / 2, label: 'vᵧ', scale: 1.1, role: 'vertical', visible: this.options.components },
      { origin, magnitude: Math.abs(p.ay), direction: -Math.PI / 2, label: 'a = g', scale: 3, role: 'acceleration' }
    ]);
    // At the apex v and vx coincide; keep their labels on opposite sides of the shared arrow.
    for (const item of this.vectors.items) {
      const y = Number(item.line.getAttribute('y2'));
      if (item.group.classList.contains('vector--horizontal')) item.label.setAttribute('y', y + 20);
      if (item.group.classList.contains('vector--velocity')) item.label.setAttribute('y', y - 16);
      if (item.group.classList.contains('vector--vertical')) item.label.setAttribute('x', Number(item.line.getAttribute('x2')) - 28);
      if (item.group.classList.contains('vector--acceleration')) item.label.setAttribute('y', y + 18);
    }
  }
}
