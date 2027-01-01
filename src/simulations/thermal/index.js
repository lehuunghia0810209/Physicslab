import './thermal.css';
import { createIdealGas, IDEAL_GAS_DEFAULTS } from '../../core/ideal-gas.js';
import { format } from '../../core/units.js';
import { GraphRenderer } from '../../engines/graph.js';
import { Timeline } from '../../engines/timeline.js';
import { apparatusMarkup } from '../../engines/apparatus.js';
import { quantizeParameter, clampSceneValue } from '../../core/direct-manipulation.js';
import { volumeToPistonX, pistonXToVolume } from '../../core/scene-geometry.js';
import { pressureGaugeMarkup, gaugeAngle } from './pressure-gauge.js';
import { formatGasDisplay, computeGasKinetics } from './gas-visuals.js';
import { gasWorkbenchAction } from '../../core/gas-workbench-actions.js';
import { mountMeasurementPanel } from '../../app/measurement-panel.js';
import { holdTouchOnHandles } from '../../core/svg-touch-target.js';

const GAUGE_MAX_PA = 1e6; // 1 kPa – 1 MPa log dial; higher pressures show over-scale while keeping digital reading
// Shared geometry on the 940×420 stage: cylinder bore, piston travel, molecules, arrows and drag handler stay 1:1.
const CYL_X = 152;
const CYL_Y = 224;
const CYL_SCALE = 1.04;
const BENCH_Y = 366;
const PISTON_MIN_X = 180;
const PISTON_MAX_X = 572;
const PISTON_SPAN = PISTON_MAX_X - PISTON_MIN_X;
const PISTON_RATIO = PISTON_SPAN / 350; // exact linear map from core's volumeToPistonX [142..492]
const KNOB_OFFSET_X = 336;
const CHAMBER_LEFT = 156;
const CHAMBER_TOP = 141;
const CHAMBER_HEIGHT = 166;
const GAUGE_CX = 214;
const GAUGE_CY = 62;
const GAUGE_R = 46;
// Live p–V chart on the wall above the piston rod.
const CHART = { x: 716, y: 40, w: 196, h: 104 };
const PROCESS = { isothermal: 'Đẳng nhiệt', isobaric: 'Đẳng áp', isochoric: 'Đẳng tích' };
const THERMO_Y0 = 312; // 0 K
const THERMO_SPAN = 240; // 0..1000 K

const toScenePistonX = volume => PISTON_MIN_X + (volumeToPistonX(volume) - 142) * PISTON_RATIO;
const fromScenePistonX = sx => pistonXToVolume(142 + (sx - PISTON_MIN_X) / PISTON_RATIO);

function thermometerTicksMarkup() {
  let out = '';
  for (let t = 0; t <= 1000; t += 50) {
    const y = (THERMO_Y0 - (t / 1000) * THERMO_SPAN).toFixed(1);
    const major = t % 250 === 0;
    out += `<line x1="${major ? 44 : 49}" x2="56" y1="${y}" y2="${y}" class="${major ? 'is-major' : ''}"/>`;
    if (major) out += `<text x="40" y="${(Number(y) + 4).toFixed(1)}" text-anchor="end">${t}</text>`;
  }
  return out;
}

export function mount(main, context) {
  const { progress } = context;
  const id = 'ideal-gas';
  let params = { ...IDEAL_GAS_DEFAULTS };
  let savedTime = 0;
  const saved = progress.get().sessions[id];
  if (saved?.parameters) {
    try {
      const restored = createIdealGas(saved.parameters);
      params = restored.parameters;
      savedTime = Number.isFinite(saved.time) ? saved.time : 0;
    } catch {
      params = { ...IDEAL_GAS_DEFAULTS };
    }
  }
  let model = createIdealGas(params);
  progress.visit(id, 'Khám phá định luật khí lí tưởng');

  const cylinderSprite = apparatusMarkup('gas-cylinder', CYL_X, CYL_Y, { scale: CYL_SCALE });
  const pistonSprite = apparatusMarkup('piston', 0, 0, { scale: CYL_SCALE });

  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">Nhiệt học · Lớp 12</p><h1>Khí lí tưởng và các quá trình</h1><p>Điều khiển piston và quan sát mối liên hệ giữa áp suất, thể tích, nhiệt độ cùng trao đổi năng lượng.</p></div><a class="button secondary" href="#/simulations">Thư viện mô phỏng</a></div>
    <div class="gas-layout"><section class="panel gas-workbench"><div class="gas-topline"><span class="gas-model-caption">Khí lí tưởng đơn nguyên tử · các hạt chỉ là hình minh họa, không đúng tỉ lệ</span><strong id="gas-time"></strong></div>
      <div class="gas-preset-actions" role="group" aria-label="Tình huống thí nghiệm khí"><button type="button" data-gas-preset="expand">Giãn nở</button><button type="button" data-gas-preset="compress">Nén khí</button><button type="button" data-gas-preset="heat">Đẳng tích: gia nhiệt</button></div><div class="gas-apparatus-actions" role="group" aria-label="Thao tác trực tiếp với bình khí"><button type="button" data-gas-action="pump">Bơm khí</button><button type="button" data-gas-action="vent">Xả khí</button><button type="button" data-gas-action="heat">Gia nhiệt</button><button type="button" data-gas-action="cool">Làm lạnh</button></div>
      <svg id="gas-scene" viewBox="0 0 940 420" preserveAspectRatio="xMidYMax meet" role="group" aria-label="Bình khí có piston kéo được, các phân tử khí minh họa chuyển động nhiệt">
        <defs>
          <radialGradient id="gas-shadow-grad" cx="50%" cy="50%" r="50%"><stop offset="25%" stop-color="#0b1010" stop-opacity="0.3"/><stop offset="100%" stop-color="#0b1010" stop-opacity="0"/></radialGradient>
          <radialGradient id="gas-sphere-cold" cx="34%" cy="30%" r="68%"><stop offset="0%" stop-color="#dceefa"/><stop offset="48%" stop-color="#5f99c7"/><stop offset="100%" stop-color="#2c5b82"/></radialGradient>
          <radialGradient id="gas-sphere-normal" cx="34%" cy="30%" r="68%"><stop offset="0%" stop-color="#faebd2"/><stop offset="48%" stop-color="#c98b44"/><stop offset="100%" stop-color="#7c4d1a"/></radialGradient>
          <radialGradient id="gas-sphere-hot" cx="34%" cy="30%" r="68%"><stop offset="0%" stop-color="#ffe1cc"/><stop offset="48%" stop-color="#d85b2c"/><stop offset="100%" stop-color="#872b0f"/></radialGradient>
          <linearGradient id="gas-thermo-glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#d7e4e6" stop-opacity="0.72"/><stop offset="28%" stop-color="#ffffff" stop-opacity="0.92"/><stop offset="68%" stop-color="#e4ecee" stop-opacity="0.6"/><stop offset="100%" stop-color="#9aa8ab" stop-opacity="0.75"/></linearGradient>
          <radialGradient id="gas-bulb-grad" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#ff8a73"/><stop offset="50%" stop-color="#d5381a"/><stop offset="100%" stop-color="#881d0b"/></radialGradient>
          <linearGradient id="gas-glass-sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.36"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
          <clipPath id="gas-particle-clip"><rect id="gas-clip-rect" x="${CHAMBER_LEFT}" y="${CHAMBER_TOP}" width="216" height="${CHAMBER_HEIGHT}" rx="3"/></clipPath>
        </defs>
        <g class="gas-room" aria-hidden="true">
          ${apparatusMarkup('wall-day', 470, 210, { attrs: 'class="gas-wall-day"' })}${apparatusMarkup('wall-night', 470, 210, { attrs: 'class="gas-wall-night"' })}
          ${apparatusMarkup('bench-beech', 470, 376)}
          <ellipse cx="390" cy="${BENCH_Y + 2}" rx="270" ry="9" fill="url(#gas-shadow-grad)"/>
        </g>
        <rect id="gas-chamber-tint" class="gas-chamber-tint" x="${CHAMBER_LEFT}" y="${CHAMBER_TOP - 3}" width="216" height="${CHAMBER_HEIGHT + 6}" aria-hidden="true"/>
        <g id="gas-cylinder-wrap" aria-hidden="true">${cylinderSprite}</g>
        <g id="gas-particle-trails" clip-path="url(#gas-particle-clip)" aria-hidden="true"></g>
        <g id="gas-particles" clip-path="url(#gas-particle-clip)"></g>
        <g id="gas-wall-hits" aria-hidden="true"></g>
        <g id="gas-piston-pressure" aria-hidden="true"></g>
        <line id="gas-target-line" class="gas-target-line" x1="422" y1="138" x2="422" y2="310" aria-hidden="true"/>
        <g id="gas-piston-visual" transform="translate(376 ${CYL_Y})" aria-hidden="true">${pistonSprite}</g>
        <rect class="gas-front-sheen" x="156" y="144" width="468" height="22" rx="4" fill="url(#gas-glass-sheen)" aria-hidden="true"/>
        <g id="gas-heat-exchanger" class="gas-heat" data-flow="none" aria-hidden="true">
          ${apparatusMarkup('heater-off', 391, 352, { attrs: 'class="gas-heater-off"' })}${apparatusMarkup('heater-on', 391, 352, { attrs: 'class="gas-heater-on"' })}${apparatusMarkup('ice-tray', 391, 352, { attrs: 'class="gas-ice"' })}
          <text id="gas-heat-label" class="gas-heat-label" x="391" y="409" text-anchor="middle"></text>
        </g>
        <g id="gas-thermometer" class="gas-thermometer" role="img" aria-label="Nhiệt kế thang Kelvin">
          <ellipse cx="68" cy="${BENCH_Y}" rx="18" ry="4" fill="url(#gas-shadow-grad)"/>
          <rect class="gas-thermo-tube" x="59" y="60" width="18" height="266" rx="9" fill="url(#gas-thermo-glass)"/>
          <rect class="gas-thermo-bore" x="65" y="70" width="6" height="252" rx="3"/>
          <rect id="gas-thermo-column" class="gas-thermo-column" x="65.5" y="240" width="5" height="82" rx="2.5"/>
          <circle class="gas-thermo-bulb" cx="68" cy="336" r="15" fill="url(#gas-bulb-grad)"/>
          <ellipse class="gas-thermo-glint" cx="63" cy="331" rx="3.2" ry="5" transform="rotate(-24 63 331)"/>
          <line class="gas-thermo-highlight" x1="63" y1="68" x2="63" y2="316"/>
          <g class="gas-thermo-scale">${thermometerTicksMarkup()}</g>
          <text x="40" y="54" text-anchor="end" class="gas-thermo-unit">K</text>
          <text id="gas-thermo-over" x="68" y="42" text-anchor="middle" class="gas-thermo-over" visibility="hidden">▲ &gt; 1000 K</text>
          <text id="gas-thermo-value" class="gas-thermo-value" x="14" y="409"></text>
        </g>
        <rect x="204" y="131" width="20" height="7" rx="1.5" class="gas-gauge-boss" aria-hidden="true"/>
        <g id="gas-gauge" aria-hidden="true"></g>
        <g id="gas-pressure-meter" role="img" aria-label="Đồng hồ áp suất khí">
          <text id="gas-pressure-scene-value" x="282" y="56" class="gas-meter-digits">-- kPa</text>
          <text id="gas-speed-scene-value" x="282" y="80" class="gas-speed-digits"><tspan class="qty">v</tspan> = 1,00× v₃₀₀</text>
        </g>
        <g id="gas-rod-lock" aria-hidden="true">${apparatusMarkup('rod-lock', 0, 0)}</g>
        <g class="gas-pv" aria-hidden="true">
          <text id="gas-pv-title" class="gas-pv-title" x="${CHART.x}" y="24"></text>
          <path class="gas-pv-axis" d="M${CHART.x} ${CHART.y - 6}V${CHART.y + CHART.h}H${CHART.x + CHART.w + 8}"/>
          <text class="qty" x="${CHART.x - 14}" y="${CHART.y + 4}">p</text><text class="qty" x="${CHART.x + CHART.w + 2}" y="${CHART.y + CHART.h + 16}">V</text>
          <path id="gas-pv-path" class="gas-pv-path"/><path id="gas-pv-guide" class="gas-pv-guide"/><circle id="gas-pv-point" class="gas-pv-point" r="5"/>
        </g>
        <text id="gas-piston-label" class="gas-volume-label" x="376" y="122" text-anchor="middle"></text>
        <text id="gas-target-label" class="gas-target-label" x="422" y="102" text-anchor="middle"></text>
        <rect id="gas-piston" class="gas-piston-hit" x="316" y="132" width="120" height="184" tabindex="0" role="slider" aria-label="Kéo piston để điều chỉnh thể tích cuối" aria-valuemin="0.001" aria-valuemax="0.4" aria-valuenow="0.04"/>
        <g class="gas-piston-handle" aria-hidden="true">
          <rect id="gas-handle-hit" class="gas-handle-hit" x="400" y="176" width="350" height="96"/>
          <circle id="gas-grip-ring" class="gas-grip-ring" cx="712" cy="${CYL_Y}" r="10"/>
          <circle id="gas-grip-core" class="gas-grip-core" cx="712" cy="${CYL_Y}" r="3"/>
        </g>
      </svg>
      <p class="gas-gesture-hint">Kéo piston hoặc tay cầm sang trái/phải để đổi thể tích cuối (khi chọn đẳng tích, piston cố định). Vị trí piston dùng thang logarit để quan sát rõ cả thể tích nhỏ; mọi số đo và công thức dùng thể tích thực.</p>
      <div class="gas-playback"><button class="button primary" id="play">Chạy</button><button class="button secondary" id="reset">Đặt lại</button><label class="speed-control">Tốc độ<select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div>
      <div class="gas-readouts">${[['pressure','Áp suất p','Pa'],['volume','Thể tích V','m³'],['temperature','Nhiệt độ T','K'],['internalEnergy','Nội năng U','J'],['work','Công khí nhận A','J'],['heat','Nhiệt lượng khí nhận Q','J']].map(([key,label,unit])=>`<div><span>${label}</span><strong id="gas-${key}"></strong><small>${unit}</small></div>`).join('')}</div>
      <label class="timeline-label" for="scrubber">Tiến trình <span id="duration-label"></span></label><input id="scrubber" type="range" min="0" max="1000" step="1" value="0" aria-label="Tiến trình quá trình nhiệt"></section>
      <aside class="panel gas-controls"><h2>Điều kiện ban đầu và quá trình</h2><label class="gas-process" for="gas-process"><span>Quá trình nhiệt</span><select id="gas-process" aria-label="Chọn quá trình nhiệt"><option value="isothermal">Đẳng nhiệt</option><option value="isobaric">Đẳng áp</option><option value="isochoric">Đẳng tích</option></select></label>
        ${[['amount','Lượng chất n',0.1,10,0.1,'mol'],['initialVolume','Thể tích đầu V₀',0.001,0.2,0.001,'m³'],['finalVolume','Thể tích cuối V₁',0.001,0.4,0.001,'m³'],['initialTemperature','Nhiệt độ đầu T₀',100,1000,5,'K'],['finalTemperature','Nhiệt độ cuối T₁',100,1000,5,'K']].map(([key,label,min,max,step,unit])=>`<label class="gas-parameter" data-gas-field="${key}" for="gas-${key}"><span>${label}</span><strong data-gas-param="${key}"></strong><input id="gas-${key}" type="range" min="${min}" max="${max}" step="${step}" value="${params[key]}" aria-label="${label}"></label>`).join('')}
        <p id="gas-equation" class="gas-equation"></p><p class="gas-assumption">pV = nRT, khí lí tưởng đơn nguyên tử: U = 3nRT/2. Định luật I (SGK): ΔU = A + Q, với A &gt; 0 khi khí nhận công (bị nén), A &lt; 0 khi khí thực hiện công (giãn nở); Q &gt; 0 khi khí nhận nhiệt.</p></aside></div>
    <section class="gas-graph"><div class="section-heading"><div><h2>Đồ thị trạng thái p–V</h2><p>Đường đi nhiệt động lực học ứng với quá trình đã chọn.</p></div></div><article id="graph-pv" class="graph-card"></article></section>
    <section id="simulation-measurements"></section>`;

  const graph = new GraphRenderer(main.querySelector('#graph-pv'), { key: 'pressure', label: 'Áp suất theo thể tích · p–V', unit: 'Pa', role: 'blue', xKey: 'volume', xLabel: 'V (m³)' });
  const scrubber = main.querySelector('#scrubber');
  const play = main.querySelector('#play');
  const abort = new AbortController();
  const timeline = new Timeline(model.duration, frame, () => { progress.complete(id); persist(); });
  function persist() { progress.session(id, { parameters: { ...params }, time: timeline.state.get().time }); }
  mountMeasurementPanel(main.querySelector('#simulation-measurements'), {
    columns: [['t','Thời gian','s','t_s'],['pressure','Áp suất p','Pa','pressure_pa'],['volume','Thể tích V','m³','volume_m3'],['temperature','Nhiệt độ T','K','temperature_k'],['internalEnergy','Nội năng U','J','internal_energy_j'],['work','Công khí thực hiện (A = −giá trị này)','J','work_j'],['heat','Nhiệt lượng Q','J','heat_j']].map(([key,label,unit,csv])=>({key,label,unit,csv})),
    state: () => ({ ...model.at(timeline.state.get().time), t: timeline.state.get().time }),
    filename: 'physicslab-ideal-gas-measurements.csv', signal: abort.signal,
    experiment: {
      id, title: 'Khí lí tưởng',
      parameters: () => { const { process, ...numeric } = params; return { ...numeric, processIndex: ['isothermal', 'isobaric', 'isochoric'].indexOf(process) }; },
      assumptions: 'Khí lí tưởng đơn nguyên tử, quá trình chuẩn tĩnh: pV = nRT, U = 3nRT/2. Định luật I: ΔU = A + Q (A > 0 khi khí nhận công). Cột công trong bảng là công khí thực hiện, bằng −A.',
      reset: () => { timeline.reset(model.duration); persist(); }, seek: time => { timeline.seek(time); persist(); }, subscribe: fn => timeline.state.subscribe(fn)
    }
  });

  let particleNodes = [];
  let trailNodes = [];
  const heatScale = { model: null, total: 1 };
  const gaugeLayer = main.querySelector('#gas-gauge'), gaugeState = { status: null, needle: null };
  const wallHitLayer = main.querySelector('#gas-wall-hits');
  const pistonPressureLayer = main.querySelector('#gas-piston-pressure');
  const READOUT_KINDS = {
    pressure: 'pressure', volume: 'volume', temperature: 'temperature',
    internalEnergy: 'energy', work: 'energy', heat: 'energy'
  };

  const found = {};
  const el = selector => found[selector] ??= main.querySelector(selector);
  const pvScale = { model: null };

  function frame(time) {
    const state = model.at(time);
    for (const key of ['pressure', 'volume', 'temperature', 'internalEnergy', 'work', 'heat']) {
      const value = key === 'work' ? (state.work === 0 ? 0 : -state.work) : state[key]; // A = −W
      el(`#gas-${key}`).textContent = formatGasDisplay(value, READOUT_KINDS[key]);
    }
    el('#gas-time').textContent = `t = ${format(state.time)} s`;
    el('#gas-pressure-scene-value').textContent = `${formatGasDisplay(state.pressure / 1000, 'pressureKpa')} kPa${params.process === 'isobaric' ? ' · không đổi' : ''}`;

    // Analog gauge over the kit sprite: dial rebuilds only when range status changes; each frame turns the red needle.
    const gaugeStatus = !(state.pressure > 0) ? 'n/a' : state.pressure > GAUGE_MAX_PA ? 'over' : state.pressure < 1000 ? 'under' : 'ok';
    if (gaugeStatus !== gaugeState.status) {
      gaugeState.status = gaugeStatus;
      gaugeLayer.innerHTML = pressureGaugeMarkup({ pressurePa: state.pressure, maxPa: GAUGE_MAX_PA, cx: GAUGE_CX, cy: GAUGE_CY, r: GAUGE_R, sprite: true });
      gaugeState.needle = gaugeLayer.querySelector('polygon');
    }
    gaugeState.needle?.setAttribute('transform', `rotate(${gaugeAngle(state.pressure, GAUGE_MAX_PA).toFixed(2)} ${GAUGE_CX} ${GAUGE_CY})`);

    const thermalBand = state.temperature >= 500 ? 'hot' : state.temperature < 275 ? 'cold' : 'normal';
    const gasSvg = el('#gas-scene');
    gasSvg.dataset.thermal = thermalBand;
    gasSvg.classList.toggle('is-isochoric', params.process === 'isochoric');

    // Thermometer: linear 0–1000 K capillary column.
    const fracT = Math.min(1, Math.max(0, state.temperature / 1000));
    const colY = THERMO_Y0 - fracT * THERMO_SPAN;
    const colEl = el('#gas-thermo-column');
    colEl.setAttribute('y', colY.toFixed(1));
    colEl.setAttribute('height', Math.max(6, THERMO_Y0 + 16 - colY).toFixed(1));
    el('#gas-thermo-over').setAttribute('visibility', state.temperature > 1000 ? 'visible' : 'hidden');
    const thermoText = `${format(state.temperature, 0)} K${params.process === 'isothermal' ? ' · không đổi' : ''}`, thermoValue = el('#gas-thermo-value');
    if (thermoValue.textContent !== thermoText) thermoValue.textContent = thermoText;

    // Heating coil / ice bath driven strictly by sign of dQ/dt from the thermodynamic model.
    if (heatScale.model !== model) { heatScale.model = model; heatScale.total = Math.max(1, Math.abs(model.at(model.duration).heat)); }
    const dq = model.at(Math.min(model.duration, time + 0.02)).heat - model.at(Math.max(0, time - 0.02)).heat;
    const heatNode = el('#gas-heat-exchanger');
    const flow = Math.abs(dq) < 1e-6 * heatScale.total ? 'none' : dq > 0 ? 'in' : 'out';
    if (heatNode.dataset.flow !== flow) {
      heatNode.dataset.flow = flow;
      el('#gas-heat-label').textContent = flow === 'in' ? 'Khí nhận nhiệt từ bếp' : flow === 'out' ? 'Khí tỏa nhiệt cho khay đá' : 'Không trao đổi nhiệt';
    }

    el('#duration-label').textContent = `/ ${format(model.duration)} s`;
    scrubber.value = String(state.progress * 1000);
    play.textContent = timeline.state.get().playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy');

    // Exact piston mapping shared with kit piston sprite, clip rect, molecules and drag handler.
    const pistonX = toScenePistonX(Math.max(0.001, Math.min(0.4, state.volume)));
    el('#gas-piston-visual').setAttribute('transform', `translate(${pistonX.toFixed(1)} ${CYL_Y})`);
    el('#gas-piston').setAttribute('x', (pistonX - 60).toFixed(1));
    el('#gas-piston').setAttribute('aria-valuenow', String(params.finalVolume));
    el('#gas-piston').setAttribute('aria-valuetext', `${format(params.finalVolume, 3)} mét khối`);
    el('#gas-handle-hit').setAttribute('x', (pistonX + 20).toFixed(1));
    const gripX = (pistonX + KNOB_OFFSET_X).toFixed(1);
    el('#gas-grip-ring').setAttribute('cx', gripX);
    el('#gas-grip-core').setAttribute('cx', gripX);

    const chamberWidth = Math.max(14, pistonX - CHAMBER_LEFT - 2);
    el('#gas-clip-rect').setAttribute('width', chamberWidth.toFixed(1));
    el('#gas-chamber-tint').setAttribute('width', (chamberWidth + 2).toFixed(1));

    // Non-overlapping volume and target labels directly above the cylinder bore.
    const targetX = toScenePistonX(params.process === 'isochoric' ? params.initialVolume : params.finalVolume);
    const guide = el('#gas-target-line');
    guide.setAttribute('x1', targetX.toFixed(1));
    guide.setAttribute('x2', targetX.toFixed(1));
    guide.hidden = params.process === 'isochoric';
    const volLabel = el('#gas-piston-label');
    const volX = Math.min(620, Math.max(320, pistonX));
    volLabel.setAttribute('x', volX.toFixed(1));
    volLabel.innerHTML = `<tspan class="qty">V</tspan> = ${format(state.volume, 3)} m³`;
    const targetLabel = el('#gas-target-label');
    const tgtX = Math.min(640, Math.max(320, targetX));
    targetLabel.setAttribute('x', tgtX.toFixed(1));
    targetLabel.setAttribute('y', Math.abs(tgtX - volX) < 110 ? '100' : '122');
    targetLabel.innerHTML = params.process === 'isochoric'
      ? '<tspan class="qty">V</tspan> không đổi · piston bị khóa'
      : `<tspan class="qty">V</tspan> đích = ${format(params.finalVolume, 3)} m³`;

    // 28 molecular spheres with restrained cool-to-warm tint and short motion trails inside the bore.
    const kinetics = computeGasKinetics({
      time, temperature: state.temperature, volume: state.volume,
      pressure: state.pressure, amount: state.amount,
      chamberLeft: CHAMBER_LEFT, chamberTop: CHAMBER_TOP,
      chamberWidth: Math.max(16, chamberWidth), chamberHeight: CHAMBER_HEIGHT, count: 28
    });
    el('#gas-speed-scene-value').innerHTML = `<tspan class="qty">v̄</tspan> = ${format(kinetics.speedRatio, 2)}× v₃₀₀`;

    if (particleNodes.length !== kinetics.particles.length) {
      const layer = el('#gas-particles');
      const trailLayer = el('#gas-particle-trails');
      layer.replaceChildren();
      trailLayer.replaceChildren();
      particleNodes = kinetics.particles.map(p => {
        const c = layer.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'circle'));
        c.setAttribute('class', 'gas-particle');
        c.setAttribute('r', (p.radius * 1.15).toFixed(1));
        return c;
      });
      trailNodes = kinetics.particles.map(() => {
        const l = trailLayer.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'line'));
        l.setAttribute('class', 'gas-trail');
        return l;
      });
    }
    const sphereFill = `url(#gas-sphere-${thermalBand})`;
    const trailOpacity = (0.24 + Math.min(0.42, kinetics.speedRatio * 0.24)).toFixed(2);
    kinetics.particles.forEach((p, index) => {
      particleNodes[index].setAttribute('cx', p.cx.toFixed(1));
      particleNodes[index].setAttribute('cy', p.cy.toFixed(1));
      particleNodes[index].setAttribute('fill', sphereFill);
      trailNodes[index].setAttribute('x1', p.tailX.toFixed(1));
      trailNodes[index].setAttribute('y1', p.tailY.toFixed(1));
      trailNodes[index].setAttribute('x2', p.cx.toFixed(1));
      trailNodes[index].setAttribute('y2', p.cy.toFixed(1));
      trailNodes[index].setAttribute('opacity', trailOpacity);
    });

    wallHitLayer.innerHTML = kinetics.wallHits.map(h =>
      `<circle class="gas-wall-hit is-${h.wall}" cx="${h.x.toFixed(1)}" cy="${h.y.toFixed(1)}" r="${(h.radius * 0.85).toFixed(1)}" opacity="${(h.opacity * 0.7).toFixed(2)}"/>`
    ).join('');

    const arrowLen = Math.min(chamberWidth - 10, 12 + kinetics.pressureLevel * 28);
    const arrowOpacity = (0.32 + kinetics.pressureLevel * 0.56).toFixed(2);
    const arrowStroke = (1.8 + kinetics.pressureLevel * 1.4).toFixed(1);
    pistonPressureLayer.innerHTML = arrowLen > 9 ? [174, 224, 274].map(ay => {
      const tipX = pistonX - 3;
      const startX = tipX - arrowLen;
      return `<line class="gas-piston-arrow" x1="${startX.toFixed(1)}" y1="${ay}" x2="${(tipX - 6).toFixed(1)}" y2="${ay}" stroke-width="${arrowStroke}" opacity="${arrowOpacity}"/><path class="gas-piston-arrow-head" d="M${tipX.toFixed(1)},${ay} L${(tipX - 7.5).toFixed(1)},${ay - 3.6} L${(tipX - 7.5).toFixed(1)},${ay + 3.6} Z" opacity="${arrowOpacity}"/>`;
    }).join('') : '';

    // The collar is clamped on the rod only for the constant-volume process; otherwise it waits on the bench.
    el('#gas-rod-lock').setAttribute('transform', params.process === 'isochoric' ? `translate(${Math.min(662, pistonX + 290).toFixed(1)} ${CYL_Y})` : 'translate(694 350)');

    if (pvScale.model !== model) {
      const points = model.sample(40);
      const vMax = Math.max(...points.map(p => p.volume)) * 1.15, pMax = Math.max(...points.map(p => p.pressure)) * 1.15;
      Object.assign(pvScale, { model, x: v => CHART.x + v / vMax * CHART.w, y: p => CHART.y + CHART.h * (1 - p / pMax) });
      el('#gas-pv-path').setAttribute('d', points.map((p, i) => `${i ? 'L' : 'M'}${pvScale.x(p.volume).toFixed(1)} ${pvScale.y(p.pressure).toFixed(1)}`).join(''));
      el('#gas-pv-title').textContent = PROCESS[params.process];
    }
    const pvX = pvScale.x(state.volume).toFixed(1), pvY = pvScale.y(state.pressure).toFixed(1);
    el('#gas-pv-guide').setAttribute('d', `M${CHART.x} ${pvY}H${pvX}V${CHART.y + CHART.h}`);
    el('#gas-pv-point').setAttribute('cx', pvX);
    el('#gas-pv-point').setAttribute('cy', pvY);

    const A = state.work === 0 ? 0 : -state.work;
    el('#gas-equation').textContent = `pV = nRT · p = ${formatGasDisplay(state.pressure, 'pressure')} Pa · A = ${formatGasDisplay(A, 'energy')} J · Q = ${formatGasDisplay(state.heat, 'energy')} J · ΔU = A + Q = ${formatGasDisplay(state.changeInInternalEnergy, 'energy')} J`;
    graph.update(time);
  }

  function replaceModel(next) {
    try {
      model = createIdealGas(next);
      params = { ...model.parameters };
      main.querySelector('#gas-process').value = params.process;
      renderApplicableControls();
      for (const key of Object.keys(IDEAL_GAS_DEFAULTS)) {
        const input = main.querySelector(`#gas-${key}`);
        if (input) input.value = params[key];
      }
      for (const key of ['amount', 'initialVolume', 'finalVolume', 'initialTemperature', 'finalTemperature']) {
        const unit = key.includes('Volume') ? 'm³' : key.includes('Temperature') ? 'K' : 'mol';
        main.querySelector(`[data-gas-param="${key}"]`).textContent = `${format(params[key])} ${unit}`;
      }
      graph.setModel(model);
      timeline.reset(model.duration);
      frame(0);
      persist();
    } catch (error) {
      main.querySelector('#gas-equation').textContent = error.message;
    }
  }

  function renderApplicableControls() {
    main.querySelector('[data-gas-field="finalVolume"]').hidden = params.process === 'isochoric';
    main.querySelector('[data-gas-field="finalTemperature"]').hidden = params.process !== 'isochoric';
  }

  for (const key of ['amount', 'initialVolume', 'finalVolume', 'initialTemperature', 'finalTemperature']) {
    main.querySelector(`#gas-${key}`).addEventListener('input', event => replaceModel({ ...params, [key]: Number(event.target.value) }), { signal: abort.signal });
    main.querySelector(`[data-gas-param="${key}"]`).textContent = `${format(params[key])} ${key.includes('Volume') ? 'm³' : key.includes('Temperature') ? 'K' : key === 'amount' ? 'mol' : ''}`;
  }
  main.querySelector('#gas-process').value = params.process;
  renderApplicableControls();
  main.querySelector('#gas-process').addEventListener('change', event => replaceModel({ ...params, process: event.target.value }), { signal: abort.signal });
  main.querySelectorAll('[data-gas-preset]').forEach(button => button.addEventListener('click', () => {
    const kind = button.dataset.gasPreset;
    if (kind === 'expand') replaceModel({ ...params, process: 'isothermal', initialVolume: 0.02, finalVolume: 0.07, initialTemperature: 300 });
    else if (kind === 'compress') replaceModel({ ...params, process: 'isothermal', initialVolume: 0.07, finalVolume: 0.02, initialTemperature: 300 });
    else replaceModel({ ...params, process: 'isochoric', initialVolume: 0.035, finalTemperature: 550, initialTemperature: 300 });
  }, { signal: abort.signal }));
  main.querySelectorAll('[data-gas-action]').forEach(button => button.addEventListener('click', () => {
    replaceModel(gasWorkbenchAction(params, button.dataset.gasAction));
    button.classList.add('gas-action-active');
    button.blur();
  }, { signal: abort.signal }));
  main.querySelector('#play').addEventListener('click', () => timeline.state.get().playing ? timeline.pause() : timeline.play(), { signal: abort.signal });
  main.querySelector('#reset').addEventListener('click', () => { timeline.reset(model.duration); persist(); }, { signal: abort.signal });
  scrubber.addEventListener('input', event => { timeline.seek(Number(event.target.value) / 1000 * model.duration); persist(); }, { signal: abort.signal });
  main.querySelector('#playback-rate').addEventListener('change', event => timeline.rate(Number(event.target.value)), { signal: abort.signal });

  const gasScene = main.querySelector('#gas-scene');
  const piston = main.querySelector('#gas-piston');
  holdTouchOnHandles(gasScene, '#gas-piston, .gas-piston-handle', abort.signal);
  let draggingPiston = null;
  let pistonGrabOffset = null;
  function updatePiston(event) {
    if (params.process === 'isochoric') return;
    const matrix = gasScene.getScreenCTM();
    if (!matrix) return;
    const pos = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    if (pistonGrabOffset === null) pistonGrabOffset = pos.x - toScenePistonX(Math.max(0.001, Math.min(0.4, params.finalVolume)));
    const volume = quantizeParameter((fromScenePistonX(pos.x - pistonGrabOffset) - 0.001) / (0.4 - 0.001), { min: 0.001, max: 0.4, step: 0.001 });
    replaceModel({ ...params, finalVolume: volume });
  }
  const startPistonDrag = event => {
    if (params.process === 'isochoric') return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    draggingPiston = event.pointerId;
    pistonGrabOffset = null;
    gasScene.setPointerCapture?.(event.pointerId);
    event.preventDefault();
    updatePiston(event);
  };
  piston.addEventListener('pointerdown', startPistonDrag, { signal: abort.signal });
  main.querySelector('.gas-piston-handle').addEventListener('pointerdown', startPistonDrag, { signal: abort.signal });
  gasScene.addEventListener('pointermove', event => { if (event.pointerId === draggingPiston) updatePiston(event); }, { signal: abort.signal });
  gasScene.addEventListener('pointerup', event => { if (event.pointerId === draggingPiston) draggingPiston = null; }, { signal: abort.signal });
  gasScene.addEventListener('pointercancel', event => { if (event.pointerId === draggingPiston) draggingPiston = null; }, { signal: abort.signal });
  piston.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || params.process === 'isochoric') return;
    event.preventDefault();
    const next = clampSceneValue(Number((params.finalVolume + (event.key === 'ArrowRight' ? 0.001 : -0.001)).toFixed(3)), 0.001, 0.4);
    replaceModel({ ...params, finalVolume: next });
  }, { signal: abort.signal });

  graph.setModel(model);
  timeline.reset(model.duration);
  timeline.seek(savedTime);
  frame(savedTime);
  context.activeSimulation = () => ({ id, parameters: { ...params }, state: timeline.state.get(), measurements: model.at(timeline.state.get().time), graphs: ['pressure'] });
  persist();
  return () => { persist(); abort.abort(); timeline.destroy(); context.activeSimulation = null; };
}
