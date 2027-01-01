import '../../styles/mechanics.css';
import './friction.css';
import { FRICTION_DEFAULTS, createFrictionMotion } from '../../core/friction.js';
import { format, clamp } from '../../core/units.js';
import { Timeline } from '../../engines/timeline.js';
import { setMarkupParts } from '../../engines/svg.js';
import { GraphRenderer } from '../../engines/graph.js';
import { normalizePointerX, quantizeParameter } from '../../core/direct-manipulation.js';
import { parameterFromDragDelta } from '../../core/hands-on-mechanics.js';
import { mountMeasurementPanel } from '../../app/measurement-panel.js';
import { apparatusMarkup } from '../../engines/apparatus.js';
import { contactProfiles } from './scene-layout.js';

const sym = s => `<tspan class="fr-sym">${s}</tspan>`;
const sub = (base, small) => `${sym(base)}<tspan class="fr-sub" dy="3">${small}</tspan><tspan dy="-3">&#8203;</tspan>`;

const SURFACE_NAMES = { smooth: 'Thép nhẵn', wood: 'Gỗ bào', rough: 'Nỉ thô' };

const config = {
  id: 'friction',
  title: 'Ma sát nghỉ và ma sát trượt',
  subtitle: 'Đổi bề mặt tiếp xúc và kéo lực kế để quan sát ngưỡng trượt.',
  grade: 10,
  kind: 'friction',
  sceneLabel: 'Khối gỗ trên bề mặt nằm ngang',
  defaults: FRICTION_DEFAULTS,
  create: createFrictionMotion,
  normalize: input => ({ ...input, staticCoefficient: Math.max(input.staticCoefficient, input.kineticCoefficient) }),
  parameters: [
    { key: 'mass', label: 'Khối lượng', min: 1, max: 30, step: 0.5, unit: 'kg' },
    { key: 'force', label: 'Lực kéo có hướng', min: -80, max: 80, step: 1, unit: 'N' },
    { key: 'staticCoefficient', label: 'Hệ số ma sát nghỉ', min: 0, max: 1.2, step: 0.05, unit: '' },
    { key: 'kineticCoefficient', label: 'Hệ số ma sát trượt', min: 0, max: 1.2, step: 0.05, unit: '' },
    { key: 'gravity', label: 'Gia tốc trọng trường', min: 1, max: 25, step: 0.1, unit: 'm/s²' }
  ],
  readouts: [
    { key: 'frictionForce', label: 'Lực ma sát (có hướng)', unit: 'N' },
    { key: 'staticFrictionLimit', label: 'Ngưỡng ma sát nghỉ', unit: 'N' },
    { key: 'netForce', label: 'Lực tổng', unit: 'N' },
    { key: 'acceleration', label: 'Gia tốc', unit: 'm/s²' },
    { key: 'velocity', label: 'Vận tốc', unit: 'm/s' },
    { key: 'position', label: 'Độ dời', unit: 'm' }
  ],
  graphs: [
    { key: 'position', label: 'Độ dời · x–t', unit: 'm', role: 'teal' },
    { key: 'velocity', label: 'Vận tốc · v–t', unit: 'm/s', role: 'blue' }
  ],
  graphHeading: 'Chuyển động khi có ma sát',
  explain: model => model.threshold
    ? `Lực kéo ${model.parameters.force} N chưa vượt ngưỡng ma sát nghỉ ${Number(model.staticFrictionLimit.toFixed(2)).toLocaleString('vi-VN').replace(/\./g, '\u00a0')} N. Ma sát cân bằng lực kéo nên vật đứng yên.`
    : `Vật trượt; Fₘₛₜ = μₜN = ${Number(Math.abs(model.frictionForce).toFixed(2)).toLocaleString('vi-VN').replace(/\./g, '\u00a0')} N, ngược chiều chuyển động. Giữ μₜ và N không đổi thì ma sát trượt không đổi khi tăng lực kéo. ΣF là tổng các lực, a = ΣF/m.`,
  assumptions: [
    'Mặt phẳng ngang, lực kéo song song mặt phẳng.',
    'Ma sát nghỉ tự điều chỉnh đến giới hạn μₙN; khi trượt dùng μₜN.',
    'Bỏ qua lực cản không khí.'
  ]
};

function surfacePatternsDefs() {
  return `<defs>
    <linearGradient id="fr-slab-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--fr-slab-hi)"/><stop offset="48%" stop-color="var(--fr-slab-mid)"/><stop offset="100%" stop-color="var(--fr-slab-lo)"/></linearGradient>
    <linearGradient id="fr-top-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--fr-top-hi)"/><stop offset="100%" stop-color="var(--fr-top-lo)"/></linearGradient>
    <pattern id="fr-pat-smooth" width="72" height="24" patternUnits="userSpaceOnUse">
      <line x1="0" y1="5" x2="72" y2="5" stroke="var(--fr-tex-a)" stroke-width="0.9"/>
      <line x1="0" y1="13" x2="72" y2="13" stroke="var(--fr-tex-b)" stroke-width="0.7"/>
      <line x1="0" y1="20" x2="72" y2="20" stroke="var(--fr-tex-a)" stroke-width="0.6"/>
    </pattern>
    <pattern id="fr-pat-wood" width="220" height="44" patternUnits="userSpaceOnUse">
      <path d="M0,7 Q55,3 110,8 T220,7" fill="none" stroke="var(--fr-tex-a)" stroke-width="1.4"/>
      <path d="M0,16 Q70,20 135,14 T220,16" fill="none" stroke="var(--fr-tex-b)" stroke-width="1"/>
      <path d="M0,25 Q48,21 115,27 T220,25" fill="none" stroke="var(--fr-tex-a)" stroke-width="1.6"/>
      <path d="M0,34 Q82,38 150,32 T220,34" fill="none" stroke="var(--fr-tex-b)" stroke-width="0.9"/>
      <path d="M0,41 Q60,39 125,42 T220,41" fill="none" stroke="var(--fr-tex-a)" stroke-width="1.1"/>
      <line x1="36" y1="11" x2="54" y2="11" stroke="var(--fr-tex-b)" stroke-width="0.8"/>
      <line x1="142" y1="29" x2="168" y2="29" stroke="var(--fr-tex-b)" stroke-width="0.8"/>
    </pattern>
    <pattern id="fr-pat-rough" width="42" height="34" patternUnits="userSpaceOnUse">
      <path d="M3,6 l6,-2 M14,4 l4,5 M27,7 l6,2 M36,3 l-4,6 M8,15 l5,4 M19,14 l-5,4 M31,15 l5,-4 M5,24 l7,-1 M18,22 l3,6 M28,26 l6,2 M37,21 l-3,6 M11,31 l5,-3 M23,32 l6,-2" fill="none" stroke="var(--fr-tex-a)" stroke-width="1.15" stroke-linecap="round"/>
      <path d="M9,9 l-4,4 M22,8 l5,3 M34,11 l5,1 M14,19 l6,-1 M25,20 l-4,5 M4,29 l4,4 M32,30 l-5,3" fill="none" stroke="var(--fr-tex-b)" stroke-width="0.95" stroke-linecap="round"/>
    </pattern>
  </defs>`;
}

export function mount(main, context) {
  const { progress } = context;
  let params = { ...config.defaults };
  let savedTime = 0;
  const saved = progress.get().sessions[config.id];
  if (saved?.parameters) {
    try {
      params = config.create(saved.parameters).parameters;
      savedTime = Number.isFinite(saved.time) ? saved.time : 0;
    } catch {
      params = { ...config.defaults };
    }
  }
  let model = config.create(params);
  progress.visit(config.id, config.title);

  main.innerHTML = `
    <div class="page-heading"><div><p class="eyebrow">Cơ học · Lớp ${config.grade}</p><h1>${config.title}</h1><p>${config.subtitle}</p></div><a class="button secondary" href="#/simulations">Thư viện mô phỏng</a></div>
    <div class="mechanics-layout physics-first-layout">
      <section class="mechanics-workbench">
        <div class="mechanics-viewport physics-first-panel">
          <div class="mechanics-viewport-top"><strong id="mechanics-time">t = 0 s</strong></div>
          <div class="mechanics-scene mechanics-scene--friction physics-stage" tabindex="0" role="group" aria-label="${config.sceneLabel}. Chạm vùng trống để tua thời gian, kéo khối gỗ hoặc vòng lực kế để đổi lực kéo.">
            <div class="mechanics-stage-hud" aria-hidden="true"><span id="stage-left-status">Đứng yên · ma sát nghỉ</span><span id="stage-right-status">F kéo = 22 N | F msn = 12,26 N</span></div>
            <svg class="scene-env-svg" id="friction-env-svg" aria-hidden="true"></svg>
            <div class="force-track">
              <span class="force-label sr-only">Lực F</span>
              <span class="force-arrow" role="slider" aria-label="Kéo vòng lực kế để thay đổi lực kéo" tabindex="0" aria-valuemin="-80" aria-valuemax="80" aria-valuenow="${params.force}" title="Kéo vòng lực kế để đổi lực"></span>
              <span class="motion-block scene-grabbable" id="motion-block" tabindex="0" role="slider" aria-label="Kéo khối gỗ để thiết lập lực kéo"><span class="fr-mass sr-only">5 kg</span></span>
              <span class="motion-floor" aria-hidden="true"></span>
            </div>
            <svg class="friction-svg" id="friction-svg" aria-hidden="true">
              <defs><radialGradient id="fr-shadow"><stop offset="0" stop-color="#0b1211" stop-opacity=".34"/><stop offset="1" stop-color="#0b1211" stop-opacity="0"/></radialGradient><clipPath id="fr-loupe-clip"><circle/></clipPath></defs>
              <g id="fr-surface-layer"></g>
              <g id="fr-apparatus-layer"></g>
              <g id="fr-vectors-layer" data-pve-layer="vectors"></g>
              <g id="fr-scale-layer"></g>
            </svg>
          </div>
          <p id="scene-caption" class="scene-gesture-hint" role="status"></p>
          <div class="mechanics-quick physics-first-quick" role="group" aria-label="Chọn bề mặt và lực">
            <button type="button" class="button secondary" data-mech-example="smooth">Mặt nhẵn</button>
            <button type="button" class="button secondary" data-mech-example="wood">Mặt gỗ</button>
            <button type="button" class="button secondary" data-mech-example="rough">Mặt thô</button>
            <button type="button" class="button secondary" data-mech-example="zero">Ngừng đẩy</button>
          </div>
          <p class="scene-gesture-hint" id="mechanics-gesture-hint">Kéo khối gỗ hoặc vòng kéo lực kế để tăng lực. Quan sát kim đỏ vượt vạch Fₘₐₓ trên thước khắc mặt sàn.</p>
          <div class="mechanics-controls">
            <div class="mechanics-playback"><button class="button primary" id="play">Chạy</button><button class="button secondary" id="reset">Đặt lại</button><label class="speed-control">Tốc độ<select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div>
            <label class="timeline-label" for="scrubber">Thời gian <span id="duration-label"></span></label><input id="scrubber" type="range" min="0" max="1000" step="1" value="0" aria-label="Thời điểm trong mô phỏng">
          </div>
          <div class="mechanics-energy-bars" id="mechanics-energy-bars" hidden><div class="energy-item"><span id="energy-label-one">Động năng</span><progress id="energy-one" value="0" max="100"></progress></div><div class="energy-item"><span id="energy-label-two">Thế năng / Công</span><progress id="energy-two" value="0" max="100"></progress></div></div>
          <div class="mechanics-measurements physics-first-meters">${config.readouts.map(readout => `<div><span>${readout.label}</span><strong data-readout="${readout.key}">0</strong><small>${readout.unit}</small></div>`).join('')}</div>
        </div>
      </section>
      <aside class="mechanics-panel physics-first-controls">
        <div class="control-heading"><h2>Thiết lập</h2></div>
        <div class="mechanics-parameters">${config.parameters.map(parameter => `<div class="mechanics-parameter"><label for="param-${parameter.key}">${parameter.label}</label><input id="param-${parameter.key}" type="range" min="${parameter.min}" max="${parameter.max}" step="${parameter.step}" value="${params[parameter.key]}" aria-label="${parameter.label}"><span data-param-value="${parameter.key}"></span></div>`).join('')}</div>
        <p id="model-note" class="mechanics-note"></p>
        <details class="assumptions"><summary>Giả định vật lí</summary><ul>${config.assumptions.map(text => `<li>${text}</li>`).join('')}</ul></details>
      </aside>
    </div>
    <section class="mechanics-graphs"><div class="section-heading"><div><h2>${config.graphHeading}</h2><p>Đồ thị được đồng bộ với thời gian trên mô phỏng.</p></div></div><div class="graphs-grid">${config.graphs.map(graph => `<article class="graph-card" id="graph-${graph.key}"></article>`).join('')}</div></section>
    <section id="simulation-measurements"></section>`;

  const $ = selector => main.querySelector(selector);
  const stage = $('.mechanics-scene');
  const envSvg = $('#friction-env-svg');
  const svg = $('#friction-svg');
  const surfaceLayer = $('#fr-surface-layer');
  const apparatusLayer = $('#fr-apparatus-layer');
  const vectorsLayer = $('#fr-vectors-layer');
  const scaleLayer = $('#fr-scale-layer');
  const loupeClip = $('#fr-loupe-clip circle');
  const block = $('#motion-block');
  const forceArrow = $('.force-arrow');
  const play = $('#play');
  const scrubber = $('#scrubber');
  const valueElements = [...main.querySelectorAll('[data-readout]')];
  const graphs = config.graphs.map(graph => new GraphRenderer($(`#graph-${graph.key}`), graph));
  const abort = new AbortController();
  const bind = (selector, event, listener) => $(selector).addEventListener(event, listener, { signal: abort.signal });

  const timeline = new Timeline(model.duration, frame, () => {
    progress.complete(config.id);
    persist();
  });

  mountMeasurementPanel($('#simulation-measurements'), {
    columns: [
      { key: 't', label: 'Thời gian', unit: 's', csv: 't_s' },
      ...config.readouts.map(item => ({
        ...item,
        csv: `${item.key}_${item.unit || 'ratio'}`.replaceAll('²', '2').replaceAll('·', '_').replaceAll('/', '_')
      }))
    ],
    state: () => ({ ...model.at(timeline.state.get().time), t: timeline.state.get().time }),
    filename: `physicslab-${config.id}-measurements.csv`,
    signal: abort.signal,
    experiment: {
      id: config.id,
      title: config.title,
      parameters: () => ({ ...params }),
      assumptions: config.assumptions.join(' '),
      reset: () => { timeline.reset(model.duration); persist(); },
      seek: time => { timeline.seek(time); persist(); },
      subscribe: fn => timeline.state.subscribe(fn)
    }
  });

  let stageW = 760;
  let stageH = 448;
  let lastState = model.at(0);
  const measureStage = () => {
    if (stage.clientWidth > 0 && stage.clientHeight > 0) {
      stageW = stage.clientWidth;
      stageH = stage.clientHeight;
    }
    const vb = `0 0 ${stageW.toFixed(1)} ${stageH.toFixed(1)}`;
    envSvg.setAttribute('viewBox', vb);
    svg.setAttribute('viewBox', vb);
  };
  const resizeObserver = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => { measureStage(); renderScene(lastState); })
    : null;
  resizeObserver?.observe(stage);
  measureStage();

  function persist() {
    progress.session(config.id, { parameters: { ...params }, time: timeline.state.get().time });
  }

  // Magnified contact: two rough profiles that mesh at rest and ride over each other when sliding.
  // The lift is solved from the profiles, so they touch without ever passing through each other.
  function drawContactLoupe(parts, surfaceParts, state, { cx, s, bw, restY, blockTop, isHolding, narrow, surfaceKind }) {
    const r = narrow ? 34 : clamp(stageH * 0.16, 48, 76);
    const lx = s > 0 ? stageW - r - 18 : r + 18;
    const ly = narrow ? r + 14 : Math.max(r + 14, blockTop - r * 0.2);
    const limit = model.staticFrictionLimit;
    // At rest only the elastic give of the asperities, growing with the pull (exaggerated).
    const shift = isHolding ? s * 1.6 * (limit > 0 ? Math.min(1, Math.abs(params.force) / limit) : 0) : state.position * 60;
    const contact = contactProfiles(r, { smooth: 1.4, wood: 5, rough: 9 }[surfaceKind] * r / 60, shift);
    const outline = key => contact.map(p => `${(lx + p.x).toFixed(1)},${(ly - p[key]).toFixed(1)}`).join(' L');
    const dots = contact.filter((p, i) => p.upper - p.lower < 0.22 && (i % 4 === 0 || !(contact[i - 1]?.upper - contact[i - 1]?.lower < 0.22)));
    const edge = cx + s * bw * 0.36;
    surfaceParts.push(`<path class="fr-loupe-lead" d="M${edge.toFixed(1)},${restY} L${(lx - s * r * 0.72).toFixed(1)},${(ly + r * 0.7).toFixed(1)}"/>`);
    parts.push(`<circle class="fr-loupe-spot" cx="${edge.toFixed(1)}" cy="${restY}" r="5"/>`
      + `<g clip-path="url(#fr-loupe-clip)"><circle class="fr-loupe-air" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="${r}"/>`
      + `<path class="fr-loupe-slab" d="M${outline('lower')} L${(lx + r).toFixed(1)},${(ly + r).toFixed(1)} L${(lx - r).toFixed(1)},${(ly + r).toFixed(1)} Z"/>`
      + `<path class="fr-loupe-block" d="M${outline('upper')} L${(lx + r).toFixed(1)},${(ly - r).toFixed(1)} L${(lx - r).toFixed(1)},${(ly - r).toFixed(1)} Z"/>`
      + dots.map(p => `<circle class="fr-loupe-touch" cx="${(lx + p.x).toFixed(1)}" cy="${(ly - p.lower).toFixed(1)}" r="2"/>`).join('') + '</g>'
      + `<circle class="fr-loupe-rim" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="${r}"/>`);
    loupeClip.setAttribute('cx', lx.toFixed(1));
    loupeClip.setAttribute('cy', ly.toFixed(1));
    loupeClip.setAttribute('r', r.toFixed(1));
    if (!narrow) parts.push(`<text class="fr-loupe-note" x="${(lx - s * (r + 10)).toFixed(1)}" y="${(ly - r + 16).toFixed(1)}" text-anchor="${s > 0 ? 'end' : 'start'}">${isHolding ? 'Các gờ nhám cài vào nhau' : 'Các gờ nhám trượt qua nhau'}</text>`
      + `<text class="fr-loupe-note" x="${(lx - s * (r + 10)).toFixed(1)}" y="${(ly - r + 33).toFixed(1)}" text-anchor="${s > 0 ? 'end' : 'start'}">(phóng to, minh họa)</text>`);
  }

  function renderScene(state) {
    lastState = state;
    const travel = Math.max(model.maxDistance, Math.abs(model.at(model.duration).position));
    const ratio = clamp(state.position / Math.max(0.1, travel), -1, 1);
    const narrow = stageW < 520;

    // Lower 45% of the stage is the close-up slab of the chosen surface.
    const floorTop = Math.round(stageH * 0.55);
    const topBand = 24;
    const restY = floorTop + 13;
    const frontTop = floorTop + topBand;
    const frontH = Math.max(80, stageH - frontTop);

    const surfaceKind = params.staticCoefficient <= 0.1 ? 'smooth' : params.staticCoefficient >= 0.7 ? 'rough' : 'wood';
    stage.dataset.surface = surfaceKind;

    // Scale wood-block up to 1.8 on desktop; adapt smoothly on phones.
    const blockScale = clamp(stageW / 440, 0.92, 1.8);
    const bw = Math.round(124 * blockScale);
    const bh = Math.round(66 * blockScale);
    const force = params.force;
    const s = force >= 0 ? 1 : -1;

    // The lane is sized so the whole dynamometer, ring included, stays in frame at the end of the run.
    const dynScale = clamp((stageW - bw - 44) / 530, 0.58, 1.18);
    const laneEnd = stageW - 67.5 * blockScale - 262 * dynScale;
    const laneStart = Math.min(laneEnd, Math.max(bw / 2 + (narrow ? 44 : 64), laneEnd - stageW * 0.30));
    const lane = laneStart + Math.abs(ratio) * (laneEnd - laneStart);
    const cx = s > 0 ? lane : stageW - lane;
    const cy = restY - bh * 0.5;
    const blockTop = restY - bh;

    // Align transparent interactive #motion-block hit area 1:1 over the Blender wood-block sprite.
    block.style.width = `${bw}px`;
    block.style.height = `${bh}px`;
    block.style.left = `${cx.toFixed(1)}px`;
    block.style.setProperty('--block-bottom', `${(stageH - restY).toFixed(1)}px`);
    block.style.transform = 'translateX(-50%)';
    block.querySelector('.fr-mass').textContent = `${params.mass.toLocaleString('vi-VN').replace(/\./g, '\u00a0')} kg`;

    // 1. Close-up surface slab (lower 45% of stage) with material-specific cheap SVG pattern texture.
    const patId = `fr-pat-${surfaceKind}`;
    const envParts = [surfacePatternsDefs()];
    // Perspective top deck of the slab where the wood block rests.
    envParts.push(`<rect class="fr-slab-top" x="0" y="${floorTop}" width="${stageW.toFixed(1)}" height="${topBand}"/>`);
    envParts.push(`<rect x="0" y="${floorTop}" width="${stageW.toFixed(1)}" height="${topBand}" fill="url(#${patId})" opacity="0.5"/>`);
    // Tall close-up cross-section face filling the lower edge.
    envParts.push(`<rect class="fr-slab-front" x="0" y="${frontTop}" width="${stageW.toFixed(1)}" height="${frontH}"/>`);
    envParts.push(`<rect x="0" y="${frontTop}" width="${stageW.toFixed(1)}" height="${frontH}" fill="url(#${patId})" opacity="0.88"/>`);
    if (surfaceKind === 'smooth') {
      // Diagonal specular light reflections across polished steel / ice.
      for (let sx = 48; sx < stageW; sx += 170) {
        envParts.push(`<polygon class="fr-smooth-sheen" points="${sx},${floorTop} ${sx + 52},${floorTop} ${sx + 10},${stageH} ${sx - 42},${stageH}"/>`);
      }
    } else if (surfaceKind === 'rough') {
      // Short wool-felt edge fibres along the contact horizon.
      let fib = '';
      for (let fx = 4; fx < stageW - 4; fx += 9) {
        const fh = 2.5 + ((fx * 7) % 4);
        const tilt = ((fx % 18) === 4 ? -2 : 2);
        fib += `M${fx},${floorTop + 1} l${tilt},${-fh} `;
      }
      envParts.push(`<path class="fr-felt-edge" d="${fib}"/>`);
    }
    envParts.push(`<line class="fr-slab-horizon" x1="0" y1="${floorTop}" x2="${stageW.toFixed(1)}" y2="${floorTop}"/>`);
    envParts.push(`<line class="fr-slab-bevel" x1="0" y1="${frontTop}" x2="${stageW.toFixed(1)}" y2="${frontTop}"/>`);
    setMarkupParts(envSvg, envParts);

    // 2. Contact shadow + Blender wood-block + Blender dynamometer with live red pointer inside its window.
    const surfaceParts = [];
    const apparatusParts = [];
    const vectorParts = [];
    const scaleParts = [];

    surfaceParts.push(`<ellipse cx="${cx.toFixed(1)}" cy="${(restY + 2).toFixed(1)}" rx="${(66 * blockScale).toFixed(1)}" ry="${(5.5 * blockScale).toFixed(1)}" fill="url(#fr-shadow)"/>`);

    apparatusParts.push(apparatusMarkup('wood-block', cx.toFixed(1), restY.toFixed(1), {
      scaleX: Number((s * blockScale).toFixed(4)),
      scaleY: Number(blockScale.toFixed(4))
    }));
    // Mass written directly on the block's built-in cream plaque.
    const plaqueY = restY - 28.1 * blockScale + 5;
    apparatusParts.push(`<text class="fr-block-mass" x="${(cx - 17 * blockScale).toFixed(1)}" y="${plaqueY.toFixed(1)}" text-anchor="middle">${params.mass.toLocaleString('vi-VN').replace(/\./g, '\u00a0')} kg</text>`);

    // Dynamometer hooked to the block's brass ring, pulling along direction s.
    const hookX = cx + s * 67.5 * blockScale;
    const hookY = restY - 30.6 * blockScale;
    apparatusParts.push(apparatusMarkup('dynamometer', hookX.toFixed(1), hookY.toFixed(1), {
      scaleX: Number((s * dynScale).toFixed(4)),
      scaleY: Number(dynScale.toFixed(4))
    }));

    // Live engraved ticks & signature red pointer inside the dynamometer's cream window.
    const winStart = hookX + s * 48 * dynScale;
    const winSpan = 156 * dynScale;
    const winTop = hookY - 6.5 * dynScale;
    const winBot = hookY + 9.5 * dynScale;
    apparatusParts.push(`<line class="fr-dyn-base" x1="${winStart.toFixed(1)}" y1="${winBot.toFixed(1)}" x2="${(winStart + s * winSpan).toFixed(1)}" y2="${winBot.toFixed(1)}"/>`);
    for (let n = 0; n <= 80; n += 10) {
      const tx = winStart + s * (n / 80) * winSpan;
      const major = n % 20 === 0;
      apparatusParts.push(`<line class="fr-dyn-tick" x1="${tx.toFixed(1)}" y1="${winBot.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${(winBot - (major ? 6.5 : 3.5) * dynScale).toFixed(1)}"/>`);
    }
    const ptrX = winStart + s * (clamp(Math.abs(force), 0, 80) / 80) * winSpan;
    apparatusParts.push(`<line class="fr-dyn-needle" x1="${ptrX.toFixed(1)}" y1="${winTop.toFixed(1)}" x2="${ptrX.toFixed(1)}" y2="${(winBot + 2).toFixed(1)}"/>`);
    apparatusParts.push(`<path class="fr-dyn-needle-tip" d="M${ptrX.toFixed(1)},${(winBot - 1).toFixed(1)} l-3.2,4.5 h6.4 Z"/>`);

    // Position the calm ring handle (.force-arrow) right on the dynamometer's pull ring.
    const ringX = clamp(hookX + s * 244 * dynScale, 24, stageW - 24);
    forceArrow.style.setProperty('--ring-x', `${ringX.toFixed(1)}px`);
    forceArrow.style.setProperty('--ring-y', `${hookY.toFixed(1)}px`);

    // 3. Engraved horizontal force scale lying across the close-up slab's front face.
    const padX = narrow ? 20 : 40;
    const xL = padX;
    const xR = stageW - padX;
    const ruleSpan = Math.max(120, xR - xL);
    const scaleY = Math.round(frontTop + frontH * 0.57);

    const staticLimit = model.staticFrictionLimit;
    const kineticFriction = params.kineticCoefficient * model.normalForce;
    const absForce = Math.abs(force);
    const isHolding = model.threshold;
    const rawMax = Math.max(80, staticLimit * 1.12, absForce);
    const scaleMax = rawMax <= 80 ? 80 : Math.ceil(rawMax / 50) * 50;
    const mapF = v => xL + (clamp(v, 0, scaleMax) / scaleMax) * ruleSpan;

    const xStat = mapF(staticLimit);
    const xKin = mapF(kineticFriction);
    const xPtr = mapF(absForce);

    // Quiet engraved material caption (left) & live regime status (right) on upper slab front.
    const headerY = frontTop + 22;
    scaleParts.push(
      `<text class="fr-slab-caption" x="${xL}" y="${headerY}" text-anchor="start">${SURFACE_NAMES[surfaceKind]} · ${sub('μ', 'n')} = ${format(params.staticCoefficient, 2)} · ${sub('μ', 't')} = ${format(params.kineticCoefficient, 2)}</text>`
    );
    const regimeText = isHolding
      ? `Đứng yên · ${sub('F', 'msn')} = ${format(Math.abs(state.frictionForce), 1)} N`
      : `Đang trượt · ${sub('F', 'mst')} = ${format(Math.abs(state.frictionForce), 1)} N`;
    if (!narrow) {
      scaleParts.push(
        `<text class="fr-slab-status ${isHolding ? 'is-holding' : 'is-sliding'}" x="${xR}" y="${headerY}" text-anchor="end">${regimeText}</text>`
      );
    }

    // Subtle static-hold band along [0, Fmax].
    if (xStat > xL + 1) {
      scaleParts.push(`<rect class="fr-scale-static-band" x="${xL}" y="${scaleY - 3}" width="${(xStat - xL).toFixed(1)}" height="6"/>`);
    }
    // Main engraved baseline + ticks + tabular numbers.
    scaleParts.push(`<line class="fr-scale-line" x1="${xL}" y1="${scaleY}" x2="${xR}" y2="${scaleY}"/>`);
    const majorStep = scaleMax / 4;
    const minorStep = majorStep / 4;
    for (let v = 0; v <= scaleMax + 1e-6; v += minorStep) {
      const tx = mapF(v);
      const isMajor = Math.abs(v % majorStep) < 1e-6 || Math.abs(v - scaleMax) < 1e-6;
      const isMid = !isMajor && Math.abs(v % (majorStep / 2)) < 1e-6;
      const th = isMajor ? 10 : isMid ? 6.5 : 4;
      scaleParts.push(`<line class="fr-scale-tick${isMajor ? ' is-major' : ''}" x1="${tx.toFixed(1)}" y1="${scaleY}" x2="${tx.toFixed(1)}" y2="${scaleY + th}"/>`);
      if (isMajor) {
        const lbl = `${Math.round(v)}${Math.abs(v - scaleMax) < 1e-6 ? ' N' : ''}`;
        const anchor = Math.abs(v) < 1e-6 ? 'start' : Math.abs(v - scaleMax) < 1e-6 ? 'end' : 'middle';
        scaleParts.push(`<text class="fr-scale-num" x="${tx.toFixed(1)}" y="${scaleY + 23}" text-anchor="${anchor}">${lbl}</text>`);
      }
    }

    // Notch 2: sliding (kinetic) friction F_mst.
    if (kineticFriction > 0.05) {
      scaleParts.push(`<line class="fr-notch fr-notch--kinetic" x1="${xKin.toFixed(1)}" y1="${scaleY - 12}" x2="${xKin.toFixed(1)}" y2="${scaleY + 5}"/>`);
      scaleParts.push(`<path class="fr-notch-head fr-notch--kinetic" d="M${xKin.toFixed(1)},${scaleY - 1} l-4,-7 h8 Z"/>`);
    }
    // Notch 1: maximum static friction F_max.
    if (staticLimit > 0.05) {
      scaleParts.push(`<line class="fr-notch fr-notch--static" x1="${xStat.toFixed(1)}" y1="${scaleY - 14}" x2="${xStat.toFixed(1)}" y2="${scaleY + 5}"/>`);
      scaleParts.push(`<path class="fr-notch-head fr-notch--static" d="M${xStat.toFixed(1)},${scaleY - 1} l-4.5,-8 h9 Z"/>`);
    }

    // Non-overlapping notch labels above the engraved rule.
    const closeNotches = Math.abs(xStat - xKin) < (narrow ? 76 : 98);
    if (staticLimit > 0.05) {
      const statAnchor = xStat > xR - 64 ? 'end' : xStat < xL + 64 ? 'start' : 'middle';
      const statY = scaleY - 18;
      scaleParts.push(`<text class="fr-notch-label fr-notch--static" x="${xStat.toFixed(1)}" y="${statY}" text-anchor="${statAnchor}">${sub('F', 'max')} = ${format(staticLimit, 1)} N</text>`);
    }
    if (kineticFriction > 0.05 && Math.abs(staticLimit - kineticFriction) > 0.05) {
      const kinAnchor = xKin < xL + 64 ? 'start' : xKin > xR - 64 ? 'end' : 'middle';
      const kinY = closeNotches ? scaleY - 36 : scaleY - 18;
      if (closeNotches) {
        scaleParts.push(`<line class="fr-notch-leader" x1="${xKin.toFixed(1)}" y1="${scaleY - 12}" x2="${xKin.toFixed(1)}" y2="${kinY + 4}"/>`);
      }
      scaleParts.push(`<text class="fr-notch-label fr-notch--kinetic" x="${xKin.toFixed(1)}" y="${kinY}" text-anchor="${kinAnchor}">${sub('F', 'mst')} = ${format(kineticFriction, 1)} N</text>`);
    }

    // Live red pointer (--needle) for pulling force |F|.
    scaleParts.push(`<line class="fr-scale-needle" x1="${xPtr.toFixed(1)}" y1="${scaleY - 8}" x2="${xPtr.toFixed(1)}" y2="${scaleY + 13}"/>`);
    scaleParts.push(`<path class="fr-scale-needle-head" d="M${xPtr.toFixed(1)},${scaleY + 1} l-5.5,11 h11 Z"/>`);
    const ptrAnchor = xPtr > xR - 58 ? 'end' : xPtr < xL + 58 ? 'start' : 'middle';
    scaleParts.push(`<text class="fr-scale-ptr-label" x="${xPtr.toFixed(1)}" y="${scaleY + 41}" text-anchor="${ptrAnchor}">${sym('F')} = ${format(absForce, 0)} N</text>`);

    // 4. Clean free-body vectors on the block (thin 2.5–3 px shafts, slim heads, italic STIX symbols).
    const k = clamp((stageW * 0.28) / 80, 1.0, 2.2);
    const buildVec = (ax, ay, len, angle, cls, maxLen = Infinity, headMax = 11) => {
      const shown = Math.min(len, maxLen);
      if (!(shown > 2)) return { visible: false };
      const dx = Math.cos(angle), dy = -Math.sin(angle);
      const ex = ax + dx * shown, ey = ay + dy * shown;
      const h = Math.min(headMax, shown * 0.45), hw = h * 0.38;
      let mk = `<line class="fr-vec ${cls}" x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${(ex - dx * h * 0.82).toFixed(1)}" y2="${(ey - dy * h * 0.82).toFixed(1)}"/>`
        + `<path class="fr-head ${cls}" d="M${ex.toFixed(1)},${ey.toFixed(1)} L${(ex - dx * h - dy * hw).toFixed(1)},${(ey - dy * h + dx * hw).toFixed(1)} L${(ex - dx * h + dy * hw).toFixed(1)},${(ey - dy * h - dx * hw).toFixed(1)} Z"/>`;
      if (len > maxLen) {
        const mx = ax + dx * shown * 0.52, my = ay + dy * shown * 0.52;
        mk += `<path class="fr-break" d="M${(mx - 6 * dy - 3 * dx).toFixed(1)},${(my + 6 * dx - 3 * dy).toFixed(1)} l${(12 * dy).toFixed(1)},${(-12 * dx).toFixed(1)} M${(mx - 6 * dy + 3 * dx).toFixed(1)},${(my + 6 * dx + 3 * dy).toFixed(1)} l${(12 * dy).toFixed(1)},${(-12 * dx).toFixed(1)}"/>`;
      }
      vectorParts.push(mk);
      return { visible: true, x: ax, y: ay, ex, ey };
    };

    const fMag = Math.abs(state.frictionForce);
    const fSign = state.frictionForce > 0 ? 1 : state.frictionForce < 0 ? -1 : -s;
    const weight = params.mass * params.gravity;

    // Pulling force F cleanly above the dynamometer so the cream window stays unobstructed.
    const fVecY = hookY - 22 * dynScale;
    const fMaxLen = Math.max(0, s > 0 ? stageW - hookX - 18 : hookX - 18);
    const vForce = buildVec(hookX, fVecY, absForce * k, s > 0 ? 0 : Math.PI, 'fr-force', fMaxLen, 11);
    if (vForce.visible) {
      const fx = clamp(vForce.ex + s * 8, 18, stageW - 18);
      vectorParts.push(`<text class="fr-label fr-force" x="${fx.toFixed(1)}" y="${(fVecY + 5).toFixed(1)}" text-anchor="${s > 0 ? 'start' : 'end'}">${sym('F')}</text>`);
    }

    // Friction vector along the block–slab contact interface.
    const fStart = cx + fSign * bw * 0.5;
    const fMaxFric = Math.max(18, fSign > 0 ? stageW - fStart - 24 : fStart - 24);
    const vFric = buildVec(fStart, restY, fMag * k, fSign > 0 ? 0 : Math.PI, isHolding ? 'fr-friction is-static' : 'fr-friction', fMaxFric, 11);
    if (vFric.visible) {
      const fx = fSign > 0 ? Math.min(vFric.ex + 8, stageW - 42) : Math.max(vFric.ex - 8, 42);
      vectorParts.push(`<text class="fr-label fr-friction" x="${fx.toFixed(1)}" y="${(restY - 8).toFixed(1)}" text-anchor="${fSign > 0 ? 'start' : 'end'}">${sub('F', isHolding ? 'msn' : 'mst')}</text>`);
    }

    // Normal force N straight up from contact, capped safely below top edge.
    const vNorm = buildVec(cx, restY, model.normalForce * k, Math.PI / 2, 'fr-normal', Math.max(46, restY - 30), 10);
    if (vNorm.visible) {
      const nSide = -s;
      vectorParts.push(`<text class="fr-label fr-normal" x="${(cx + nSide * 10).toFixed(1)}" y="${Math.max(22, vNorm.ey + 4).toFixed(1)}" text-anchor="${nSide > 0 ? 'start' : 'end'}">${sym('N')}</text>`);
    }

    // Weight P straight down from CG, capped above the engraved force scale on the slab front.
    const maxP = Math.max(38, frontTop - cy + 2);
    const vWeight = buildVec(cx, cy, weight * k, -Math.PI / 2, 'fr-weight', maxP, 10);
    if (vWeight.visible) {
      const pSide = -fSign;
      vectorParts.push(`<text class="fr-label fr-weight" x="${(cx + pSide * 10).toFixed(1)}" y="${(vWeight.ey + 2).toFixed(1)}" text-anchor="${pSide > 0 ? 'start' : 'end'}">${sym('P')}</text>`);
    }

    drawContactLoupe(apparatusParts, surfaceParts, state, { cx, s, bw, restY, blockTop, isHolding, narrow, surfaceKind });

    // Parallel ΣF and a arrows above the block when sliding.
    if (!isHolding && Math.abs(state.netForce) > 1e-6) {
      const netDir = state.netForce >= 0 ? 1 : -1;
      const pairMax = Math.max(24, netDir > 0 ? stageW - cx - 44 : cx - 44);
      const yNet = Math.max(24, blockTop - 54);
      const yAcc = Math.max(46, blockTop - 30);
      vectorParts.push(`<line class="fr-pair-origin" x1="${cx.toFixed(1)}" y1="${yNet - 7}" x2="${cx.toFixed(1)}" y2="${yAcc + 7}"/>`);
      const vNet = buildVec(cx, yNet, Math.abs(state.netForce) * k, netDir > 0 ? 0 : Math.PI, 'fr-resultant', pairMax, 11);
      const vAcc = buildVec(cx, yAcc, Math.abs(state.acceleration) * k * 5, netDir > 0 ? 0 : Math.PI, 'fr-accel', pairMax, 11);
      if (vNet.visible) {
        vectorParts.push(`<text class="fr-label fr-resultant" x="${(vNet.ex + netDir * 7).toFixed(1)}" y="${(yNet + 5).toFixed(1)}" text-anchor="${netDir > 0 ? 'start' : 'end'}">Σ${sym('F')}</text>`);
      }
      if (vAcc.visible) {
        vectorParts.push(`<text class="fr-label fr-accel" x="${(vAcc.ex + netDir * 7).toFixed(1)}" y="${(yAcc + 5).toFixed(1)}" text-anchor="${netDir > 0 ? 'start' : 'end'}">${sym('a')}</text>`);
      }
    }

    vectorParts.push(`<circle class="fr-cg" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3"/>`);

    setMarkupParts(surfaceLayer, surfaceParts);
    apparatusLayer.innerHTML = apparatusParts.join('');
    vectorsLayer.innerHTML = vectorParts.join('');
    scaleLayer.innerHTML = scaleParts.join('');
    $('#scene-caption').textContent = isHolding
      ? 'Ma sát nghỉ cân bằng lực kéo — vật đứng yên'
      : 'Lực kéo vượt ngưỡng Fₘₐₓ — vật trượt với ma sát trượt không đổi';
  }

  function frame(time) {
    const state = model.at(time);
    graphs.forEach(graph => graph.update(time));
    $('#mechanics-time').textContent = `t = ${format(state.time)} s`;
    $('#duration-label').textContent = `/ ${format(model.duration)} s`;
    scrubber.value = String((state.time / Math.max(model.duration, 1e-9)) * 1000);
    scrubber.setAttribute('aria-valuetext', `${format(state.time)} giây`);
    play.textContent = timeline.state.get().playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy');
    valueElements.forEach(element => {
      const value = state[element.dataset.readout];
      element.textContent = Number.isFinite(value) ? format(value) : '—';
    });
    renderScene(state);
    $('#stage-left-status').textContent = model.threshold ? 'Đứng yên · ma sát nghỉ' : 'Đang trượt · ma sát trượt';
    $('#stage-right-status').textContent = `F kéo = ${format(params.force)} N | ${model.threshold ? 'F msn' : 'F mst'} = ${format(Math.abs(state.frictionForce))} N`;
    $('#model-note').textContent = config.explain(model);
  }

  function apply(next) {
    try {
      const normalized = config.normalize ? config.normalize(next) : next;
      model = config.create(normalized);
      params = { ...model.parameters };
      for (const parameter of config.parameters) {
        $(`#param-${parameter.key}`).value = params[parameter.key];
        $(`[data-param-value="${parameter.key}"]`).textContent = `${format(params[parameter.key])} ${parameter.unit}`;
      }
      forceArrow.setAttribute('aria-valuenow', String(params.force));
      timeline.reset(model.duration);
      graphs.forEach(graph => graph.setModel(model));
      frame(0);
      persist();
    } catch (error) {
      $('#model-note').textContent = error.message;
    }
  }

  for (const parameter of config.parameters) {
    $(`[data-param-value="${parameter.key}"]`).textContent = `${format(params[parameter.key])} ${parameter.unit}`;
    bind(`#param-${parameter.key}`, 'input', event => apply({ ...params, [parameter.key]: Number(event.target.value) }));
  }

  // Scene background time scrubbing
  let gestureId = null;
  const seekFromPointer = event => timeline.seek(normalizePointerX(event.clientX, stage.getBoundingClientRect()) * model.duration);
  stage.addEventListener('pointerdown', event => {
    if (event.target.closest('.force-arrow,.scene-grabbable')) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    if (gestureId !== null) return;
    gestureId = event.pointerId;
    stage.classList.add('scene-is-dragging');
    stage.setPointerCapture?.(event.pointerId);
    seekFromPointer(event);
  }, { signal: abort.signal });
  stage.addEventListener('pointermove', event => { if (event.pointerId === gestureId) seekFromPointer(event); }, { signal: abort.signal });
  const finishGesture = event => {
    if (event.pointerId !== gestureId) return;
    gestureId = null;
    stage.classList.remove('scene-is-dragging');
    persist();
  };
  stage.addEventListener('pointerup', finishGesture, { signal: abort.signal });
  stage.addEventListener('pointercancel', finishGesture, { signal: abort.signal });
  stage.addEventListener('lostpointercapture', finishGesture, { signal: abort.signal });
  stage.addEventListener('keydown', event => {
    if (event.target !== stage) return;
    const step = model.duration / 40;
    const offset = event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : null;
    const destination = event.key === 'Home' ? 0 : event.key === 'End' ? model.duration : offset === null ? null : timeline.state.get().time + offset;
    if (destination === null) return;
    event.preventDefault();
    timeline.seek(destination);
    persist();
  }, { signal: abort.signal });

  // Dynamometer pull-ring handle (.force-arrow) controls pulling force
  const forceConfig = config.parameters.find(p => p.key === 'force');
  let forcePointer = null;
  let forceStart = null;
  const moveForce = event => {
    if (!forceStart) return;
    const width = Math.max(180, forceStart.width);
    const raw = forceStart.value + (event.clientX - forceStart.clientX) / width * (forceConfig.max - forceConfig.min);
    const force = quantizeParameter((Math.max(forceConfig.min, Math.min(forceConfig.max, raw)) - forceConfig.min) / (forceConfig.max - forceConfig.min), forceConfig);
    apply({ ...params, force });
    forceArrow.title = `Lực kéo ${format(params.force)} N`;
  };
  forceArrow.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.stopPropagation();
    timeline.pause();
    forcePointer = event.pointerId;
    forceStart = { clientX: event.clientX, value: params.force, width: stage.getBoundingClientRect().width };
    forceArrow.setPointerCapture?.(event.pointerId);
  }, { signal: abort.signal });
  forceArrow.addEventListener('pointermove', event => { if (event.pointerId === forcePointer) moveForce(event); }, { signal: abort.signal });
  forceArrow.addEventListener('pointerup', () => { forcePointer = null; forceStart = null; persist(); }, { signal: abort.signal });
  forceArrow.addEventListener('pointercancel', () => { forcePointer = null; forceStart = null; }, { signal: abort.signal });
  forceArrow.addEventListener('lostpointercapture', () => { forcePointer = null; forceStart = null; }, { signal: abort.signal });
  forceArrow.addEventListener('keydown', event => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const value = event.key === 'Home' ? forceConfig.min : event.key === 'End' ? forceConfig.max
      : params.force + (event.key === 'ArrowRight' ? forceConfig.step : -forceConfig.step);
    apply({ ...params, force: quantizeParameter((value - forceConfig.min) / (forceConfig.max - forceConfig.min), forceConfig) });
  }, { signal: abort.signal });

  // Wood-block direct drag handle controls pulling force
  block.setAttribute('aria-valuemin', String(forceConfig.min));
  block.setAttribute('aria-valuemax', String(forceConfig.max));
  block.setAttribute('aria-valuenow', String(params.force));
  block.title = 'Kéo khối gỗ để đổi lực kéo';
  let grabbed = null;
  block.addEventListener('pointerdown', event => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    if (grabbed !== null) return;
    event.stopPropagation();
    event.preventDefault();
    timeline.pause();
    grabbed = { id: event.pointerId, startX: event.clientX, value: params.force, width: stage.getBoundingClientRect().width };
    block.classList.add('is-grabbed');
    block.setPointerCapture?.(event.pointerId);
  }, { signal: abort.signal });
  block.addEventListener('pointermove', event => {
    if (grabbed?.id !== event.pointerId) return;
    const force = parameterFromDragDelta(event.clientX - grabbed.startX, grabbed.width, grabbed.value, forceConfig);
    apply({ ...params, force });
    block.setAttribute('aria-valuenow', String(params.force));
    block.setAttribute('aria-valuetext', `${format(params.force)} N`);
  }, { signal: abort.signal });
  const releaseBlock = (event, run) => {
    if (grabbed?.id !== event.pointerId) return;
    grabbed = null;
    block.classList.remove('is-grabbed');
    persist();
    if (run && !model.threshold) timeline.play();
  };
  block.addEventListener('pointerup', event => releaseBlock(event, true), { signal: abort.signal });
  block.addEventListener('pointercancel', event => releaseBlock(event, false), { signal: abort.signal });
  block.addEventListener('lostpointercapture', event => releaseBlock(event, false), { signal: abort.signal });
  block.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.stopPropagation();
    event.preventDefault();
    timeline.pause();
    const val = event.key === 'Home' ? forceConfig.min : event.key === 'End' ? forceConfig.max
      : params.force + (event.key === 'ArrowRight' ? 1 : -1) * forceConfig.step;
    const next = quantizeParameter((val - forceConfig.min) / (forceConfig.max - forceConfig.min), forceConfig);
    apply({ ...params, force: next });
    block.setAttribute('aria-valuenow', String(params.force));
    persist();
  }, { signal: abort.signal });

  const examples = {
    smooth: { staticCoefficient: 0.05, kineticCoefficient: 0.03 },
    wood: { staticCoefficient: 0.4, kineticCoefficient: 0.25 },
    rough: { staticCoefficient: 0.85, kineticCoefficient: 0.65 },
    zero: { force: 0 }
  };
  main.querySelectorAll('[data-mech-example]').forEach(button => button.addEventListener('click', () => {
    const changes = examples[button.dataset.mechExample];
    if (!changes) return;
    const next = { ...params, ...changes };
    if (next.kineticCoefficient > next.staticCoefficient) next.kineticCoefficient = next.staticCoefficient;
    apply(next);
  }, { signal: abort.signal }));

  bind('#play', 'click', () => timeline.state.get().playing ? timeline.pause() : timeline.play());
  bind('#reset', 'click', () => { timeline.reset(model.duration); persist(); });
  bind('#scrubber', 'input', event => { timeline.seek(Number(event.target.value) / 1000 * model.duration); persist(); });
  bind('#playback-rate', 'change', event => timeline.rate(Number(event.target.value)));

  const unsubscribe = timeline.state.subscribe(state => {
    play.textContent = state.playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy');
  });
  graphs.forEach(graph => graph.setModel(model));
  timeline.reset(model.duration);
  timeline.seek(savedTime);
  frame(savedTime);
  persist();

  context.activeSimulation = () => ({
    id: config.id,
    parameters: { ...params },
    state: timeline.state.get(),
    measurements: model.at(timeline.state.get().time),
    graphs: config.graphs.map(graph => graph.key)
  });

  return () => {
    persist();
    abort.abort();
    unsubscribe();
    timeline.destroy();
    resizeObserver?.disconnect();
    context.activeSimulation = null;
  };
}
