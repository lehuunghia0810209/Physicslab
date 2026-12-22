import './electricity.css';
import { mountCircuitWorkbench } from '../../pages/circuit-workbench.js';
import { solveBench } from '../../core/circuit-workbench.js';
import { format } from '../../core/units.js';
import { computeBulbVisual, computeWireFlowMarkers } from './circuit-visuals.js';

const SVGNS = 'http://www.w3.org/2000/svg';

/** The simulation and Virtual Lab intentionally share one construction bench and solver. */
export function mount(main, context) {
  const { progress } = context;
  const id = 'electric-circuits';
  let snapshot = {
    bench: { components: [], wires: [] }, samples: [], playing: false,
    measurements: { status: 'open', message: '', totalCurrent: 0, totalPower: 0, currents: {}, voltages: {}, powers: {} }
  };
  progress.visit(id, 'Tự lắp và đo mạch điện một chiều');
  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">ĐIỆN HỌC · LỚP 11</p><h1>Lắp mạch điện một chiều</h1><p>Kéo linh kiện, nối dây, đóng công tắc và đặt đồng hồ đo trên chính mạch bạn tạo.</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div><div id="circuit-construction-workbench"></div>`;

  const host = main.querySelector('#circuit-construction-workbench');
  let applying = false;

  function applyCircuitVisuals() {
    if (applying) return;
    const stage = host.querySelector('#cwb-stage');
    const wireLayer = host.querySelector('#cwb-wire-layer');
    const partLayer = host.querySelector('#cwb-part-layer');
    if (!stage || !wireLayer || !partLayer) return;

    applying = true;
    try {
      const bench = snapshot.bench;
      // During live drag, part transforms in DOM reflect the moved coordinates before onState commits.
      const liveBench = {
        wires: bench.wires,
        components: bench.components.map(part => {
          const node = partLayer.querySelector(`.cwb-part[data-id="${part.id}"]`);
          const match = node?.getAttribute('transform')?.match(/translate\(([-0-9.]+),([-0-9.]+)\)/);
          return match ? { ...part, x: Number(match[1]), y: Number(match[2]) } : part;
        })
      };
      const solved = solveBench(liveBench);

      let glowLayer = stage.querySelector('#sim2-bulb-glow-layer');
      if (!glowLayer) {
        glowLayer = document.createElementNS(SVGNS, 'g');
        glowLayer.setAttribute('id', 'sim2-bulb-glow-layer');
        glowLayer.setAttribute('class', 'sim2-bulb-glow-layer');
        glowLayer.setAttribute('pointer-events', 'none');
        glowLayer.setAttribute('aria-hidden', 'true');
        stage.insertBefore(glowLayer, partLayer);
      }

      let currentLayer = stage.querySelector('#sim2-current-layer');
      if (!currentLayer) {
        currentLayer = document.createElementNS(SVGNS, 'g');
        currentLayer.setAttribute('id', 'sim2-current-layer');
        currentLayer.setAttribute('class', 'sim2-current-layer');
        currentLayer.setAttribute('pointer-events', 'none');
        currentLayer.setAttribute('aria-hidden', 'true');
        wireLayer.insertAdjacentElement('afterend', currentLayer);
      }

      // 1. Always-visible conventional current direction chevrons on every live wire.
      const markers = computeWireFlowMarkers(liveBench, solved);
      currentLayer.innerHTML = markers.map(m =>
        `<g transform="translate(${m.x.toFixed(1)},${m.y.toFixed(1)}) rotate(${m.angleDeg.toFixed(1)}) scale(${m.scale.toFixed(2)})"><path class="sim2-current-arrow" d="M8 0 L-5.5 -6 L-2.5 0 L-5.5 6 Z"/></g>`
      ).join('');

      // 2. Power-driven bulb brightness (radiant halo, rays, continuous glass tint, and power tag).
      const glowMarkup = [];
      for (const part of liveBench.components) {
        if (part.type !== 'bulb') continue;
        const power = solved.powers[part.id] || 0;
        const vis = computeBulbVisual(power);
        if (vis.lit) {
          const rays = [];
          for (let i = 0; i < 8; i++) {
            const rad = (i * 45 + 22.5) * Math.PI / 180;
            const r0 = 34;
            const r1 = r0 + vis.rayLength;
            rays.push(`<line class="sim2-bulb-ray" x1="${(part.x + Math.cos(rad) * r0).toFixed(1)}" y1="${(part.y + Math.sin(rad) * r0).toFixed(1)}" x2="${(part.x + Math.cos(rad) * r1).toFixed(1)}" y2="${(part.y + Math.sin(rad) * r1).toFixed(1)}" stroke-width="${vis.rayWidth.toFixed(2)}" opacity="${vis.rayOpacity.toFixed(2)}"/>`);
          }
          glowMarkup.push(
            `<g class="sim2-bulb-glow" data-bulb-id="${part.id}">`,
            `<circle cx="${part.x}" cy="${part.y}" r="${vis.outerRadius.toFixed(1)}" fill="#ffbe2e" opacity="${vis.outerOpacity.toFixed(2)}"/>`,
            `<circle cx="${part.x}" cy="${part.y}" r="${vis.innerRadius.toFixed(1)}" fill="#ffe985" opacity="${vis.innerOpacity.toFixed(2)}"/>`,
            rays.join(''),
            `</g>`
          );
        }
        const partGroup = partLayer.querySelector(`.cwb-part[data-id="${part.id}"]`);
        if (partGroup) {
          const circles = partGroup.querySelectorAll('g > circle');
          const glass = circles[0];
          const oldHalo = circles[1];
          const filament = partGroup.querySelector('g > path:nth-of-type(2)');
          if (glass && vis.lit) {
            glass.setAttribute('fill', vis.coreFill);
            glass.setAttribute('stroke', vis.strokeColor);
          }
          if (oldHalo) oldHalo.setAttribute('opacity', '0');
          if (filament && vis.lit) {
            filament.setAttribute('stroke', vis.filamentStroke);
            filament.setAttribute('stroke-width', (3 + vis.level * 1.4).toFixed(1));
          }
          let badge = partGroup.querySelector('.sim2-bulb-power');
          if (!badge) {
            badge = document.createElementNS(SVGNS, 'text');
            badge.setAttribute('class', 'sim2-bulb-power');
            partGroup.append(badge);
          }
          const vertical = part.rotation === 90;
          badge.setAttribute('x', vertical ? '-65' : '0');
          badge.setAttribute('y', vertical ? '34' : '79');
          badge.setAttribute('text-anchor', vertical ? 'end' : 'middle');
          badge.classList.toggle('is-lit', vis.lit);
          const digits = power >= 10 ? 1 : 2;
          badge.textContent = vis.lit ? `𝒫 = ${format(power, digits)} W` : '0 W';
        }
      }
      glowLayer.innerHTML = glowMarkup.join('');
    } finally {
      applying = false;
    }
  }

  const expose = state => {
    snapshot = state;
    context.activeSimulation = () => ({
      id,
      parameters: { componentCount: snapshot.bench.components.length, wireCount: snapshot.bench.wires.length },
      state: { time: 0, playing: snapshot.playing, rate: 1 },
      measurements: snapshot.measurements,
      graphs: []
    });
    applyCircuitVisuals();
  };

  const disposeWorkbench = mountCircuitWorkbench(host, {
    onState: expose,
    onRecord: () => progress.complete(id)
  });

  const observer = typeof MutationObserver === 'function' ? new MutationObserver(() => applyCircuitVisuals()) : null;
  const wireLayer = host.querySelector('#cwb-wire-layer');
  const partLayer = host.querySelector('#cwb-part-layer');
  if (observer && wireLayer && partLayer) {
    observer.observe(wireLayer, { childList: true });
    observer.observe(partLayer, { childList: true });
  }

  applyCircuitVisuals();
  return () => {
    observer?.disconnect();
    disposeWorkbench();
    context.activeSimulation = null;
  };
}
