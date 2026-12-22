import './thermal.css';
import { createIdealGas, IDEAL_GAS_DEFAULTS } from '../../core/ideal-gas.js';
import { format } from '../../core/units.js';
import { GraphRenderer } from '../../engines/graph.js';
import { Timeline } from '../../engines/timeline.js';
import { quantizeParameter, clampSceneValue } from '../../core/direct-manipulation.js';
import { volumeToPistonX, pistonXToVolume } from '../../core/scene-geometry.js';
import { pressureGaugeMarkup, gaugeAngle } from './pressure-gauge.js';
import { formatGasDisplay, computeGasKinetics } from './gas-visuals.js';

const GAUGE_MAX_PA = 1e6; // 1 kPa – 1 MPa log dial; higher pressures show OVER and keep the digital reading
import { gasWorkbenchAction } from '../../core/gas-workbench-actions.js';
import { mountMeasurementPanel } from '../../app/measurement-panel.js';
import { holdTouchOnHandles } from '../../core/svg-touch-target.js';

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
  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">NHIỆT HỌC · LỚP 12</p><h1>Khí lí tưởng và các quá trình</h1><p>Điều khiển piston và quan sát mối liên hệ giữa áp suất, thể tích, nhiệt độ cùng trao đổi năng lượng.</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div>
    <div class="gas-layout"><section class="panel gas-workbench"><div class="gas-topline"><span class="tag">MÔ HÌNH KHÍ LÍ TƯỞNG ĐƠN NGUYÊN TỬ</span><strong id="gas-time"></strong></div>
      <div class="gas-preset-actions" role="group" aria-label="Tình huống thí nghiệm khí"><button type="button" data-gas-preset="expand">Giãn nở</button><button type="button" data-gas-preset="compress">Nén khí</button><button type="button" data-gas-preset="heat">Đẳng tích: gia nhiệt</button></div><div class="gas-apparatus-actions" role="group" aria-label="Thao tác trực tiếp với bình khí"><button type="button" data-gas-action="pump">➕ Bơm khí</button><button type="button" data-gas-action="vent">➖ Xả khí</button><button type="button" data-gas-action="heat">♨️ Gia nhiệt</button><button type="button" data-gas-action="cool">❄️ Làm lạnh</button></div>
      <svg id="gas-scene" viewBox="0 -50 620 350" role="group" aria-label="Bình khí có piston kéo được, các phân tử khí minh họa chuyển động nhiệt"><defs><clipPath id="gas-particle-clip"><rect id="gas-clip-rect" x="116" y="65" width="184" height="172" rx="3"/></clipPath></defs><rect class="gas-cylinder" x="100" y="55" width="420" height="190" rx="12"/><g id="gas-thermometer" class="gas-thermometer" role="img" aria-label="Nhiệt kế thang Kelvin"><rect class="gas-thermo-tube" x="52" y="54" width="14" height="182" rx="7"/><rect id="gas-thermo-column" class="gas-thermo-column" x="56" y="180" width="6" height="52" rx="3"/><circle class="gas-thermo-bulb" cx="59" cy="246" r="12"/><g class="gas-thermo-scale"><line x1="44" x2="50" y1="232.0" y2="232.0"/><text x="40" y="236.0" text-anchor="end">0</text><line x1="44" x2="50" y1="189.5" y2="189.5"/><text x="40" y="193.5" text-anchor="end">250</text><line x1="44" x2="50" y1="147.0" y2="147.0"/><text x="40" y="151.0" text-anchor="end">500</text><line x1="44" x2="50" y1="104.5" y2="104.5"/><text x="40" y="108.5" text-anchor="end">750</text><line x1="44" x2="50" y1="62.0" y2="62.0"/><text x="40" y="66.0" text-anchor="end">1000</text></g><text x="40" y="44" text-anchor="end" class="gas-thermo-unit">K</text><text id="gas-thermo-over" x="59" y="30" text-anchor="middle" class="gas-thermo-over" visibility="hidden">▲ &gt; 1000 K</text><text id="gas-thermo-value" class="gas-thermo-value" x="59" y="282" text-anchor="middle"></text></g><g id="gas-heat-exchanger" class="gas-heat" aria-hidden="true"><rect class="gas-heat-plate" x="116" y="247" width="184" height="7" rx="3"/><g class="gas-flames"><path d="M150,272 q-7,-8 0,-16 q7,8 0,16 Z"/><path d="M185,272 q-7,-8 0,-16 q7,8 0,16 Z"/><path d="M220,272 q-7,-8 0,-16 q7,8 0,16 Z"/><path d="M255,272 q-7,-8 0,-16 q7,8 0,16 Z"/></g><text id="gas-heat-label" class="gas-heat-label" x="116" y="294"></text></g><g id="gas-particle-trails" clip-path="url(#gas-particle-clip)" aria-hidden="true"></g><g id="gas-particles" clip-path="url(#gas-particle-clip)"></g><g id="gas-wall-hits" aria-hidden="true"></g><g id="gas-piston-pressure" aria-hidden="true"></g><line id="gas-target-line" class="gas-target-line" x1="324" y1="57" x2="324" y2="245" aria-hidden="true"/><rect id="gas-piston" class="gas-piston-hit" x="257" y="55" width="110" height="190" tabindex="0" role="slider" aria-label="Kéo piston để điều chỉnh thể tích cuối" aria-valuemin="0.001" aria-valuemax="0.4" aria-valuenow="0.04"/><rect id="gas-piston-visual" class="gas-piston" x="300" y="55" width="24" height="190" aria-hidden="true"/><g class="gas-piston-handle" aria-hidden="true"><path id="gas-handle-rod" d="M324 150H557"/><rect x="535" y="125" width="24" height="50" rx="7"/></g><text id="gas-piston-label" x="306" y="276"></text><text id="gas-target-label" x="420" y="256" class="gas-target-label">V đích</text><rect x="118" y="50" width="8" height="7" class="gas-gauge-pipe" aria-hidden="true"/><g id="gas-gauge" aria-hidden="true"></g><g id="gas-pressure-meter" role="img" aria-label="Đồng hồ áp suất khí"><rect x="206" y="-40" width="128" height="37" rx="9" class="gas-meter-box"/><text x="218" y="-24" class="gas-meter-caption">ÁP SUẤT</text><text id="gas-pressure-scene-value" x="218" y="-10" class="gas-meter-digits">-- kPa</text></g><g id="gas-speed-meter" aria-hidden="true"><rect x="344" y="-40" width="176" height="37" rx="9" class="gas-meter-box"/><text x="356" y="-24" class="gas-meter-caption">TỐC ĐỘ (∝ √T)</text><text id="gas-speed-scene-value" x="356" y="-10" class="gas-speed-digits">v = 1,00× v₃₀₀</text></g><text class="gas-scene-label" x="206" y="38">KHÍ LÍ TƯỞNG · MÔ HÌNH VI MÔ</text><text class="gas-scene-label" x="505" y="297" text-anchor="end">KÉO PISTON ↔</text></svg><div class="gas-live-legend"><span>│ Nét đứt: thể tích đích, nét liền: piston thực</span><span><i class="gas-legend-dot"></i> Vệt tốc độ ∝ √T · vòng sáng: va chạm thành bình tạo áp suất</span><span>Chuyển động minh họa · số đo lấy từ pV = nRT</span></div>
      <p class="gas-gesture-hint">Kéo piston sang trái hoặc phải để thay đổi thể tích cuối. Khi chọn đẳng tích, piston được cố định. Vị trí piston dùng thang logarit để dễ thấy cả thể tích nhỏ; số đo và công thức luôn sử dụng thể tích thực.</p>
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
    experiment: { id, title: 'Khí lí tưởng',
      // The experiment store accepts finite numbers only, so the process is saved as an index (0 đẳng nhiệt, 1 đẳng áp, 2 đẳng tích).
      parameters: () => { const { process, ...numeric } = params; return { ...numeric, processIndex: ['isothermal', 'isobaric', 'isochoric'].indexOf(process) }; }, assumptions: 'Khí lí tưởng đơn nguyên tử, quá trình chuẩn tĩnh: pV = nRT, U = 3nRT/2. Định luật I: ΔU = A + Q (A > 0 khi khí nhận công). Cột công trong bảng là công khí thực hiện, bằng −A.',
      reset: () => { timeline.reset(model.duration); persist(); }, seek: time => { timeline.seek(time); persist(); }, subscribe: fn => timeline.state.subscribe(fn) }
  });

  let particleNodes = [];
  let trailNodes = [];
  const heatScale = { model: null, total: 1 };
  const gaugeLayer = main.querySelector('#gas-gauge'), gaugeState = { status: null, needle: null };
  const wallHitLayer = main.querySelector('#gas-wall-hits');
  const pistonPressureLayer = main.querySelector('#gas-piston-pressure');
  const READOUT_KINDS = {
    pressure: 'pressure',
    volume: 'volume',
    temperature: 'temperature',
    internalEnergy: 'energy',
    work: 'energy',
    heat: 'energy'
  };
  function frame(time) {
    const state = model.at(time);
    for (const key of ['pressure','volume','temperature','internalEnergy','work','heat']) {
      const value = key === 'work' ? (state.work === 0 ? 0 : -state.work) : state[key]; // A = −W
      main.querySelector(`#gas-${key}`).textContent = formatGasDisplay(value, READOUT_KINDS[key]);
    }
    main.querySelector('#gas-time').textContent = `t = ${format(state.time)} s`;
    main.querySelector('#gas-pressure-scene-value').textContent = `${formatGasDisplay(state.pressure / 1000, 'pressureKpa')} kPa`;
    // Analog gauge: the dial is rebuilt only when its range status changes; each frame just turns the needle.
    const gaugeStatus = !(state.pressure > 0) ? 'n/a' : state.pressure > GAUGE_MAX_PA ? 'over' : state.pressure < 1000 ? 'under' : 'ok';
    if (gaugeStatus !== gaugeState.status) { gaugeState.status = gaugeStatus; gaugeLayer.innerHTML = pressureGaugeMarkup({ pressurePa: state.pressure, maxPa: GAUGE_MAX_PA, cx: 122, cy: -1, r: 44 }); gaugeState.needle = gaugeLayer.querySelector('polygon'); }
    gaugeState.needle?.setAttribute('transform', `rotate(${gaugeAngle(state.pressure, GAUGE_MAX_PA).toFixed(2)} 122 -1)`);
    main.querySelector('#gas-scene').dataset.thermal = state.temperature>=500?'hot':state.temperature<275?'cold':'normal';
    // Thermometer: linear 0–1000 K column. Heat exchanger: sign of dQ/dt from the model itself (no invented heating).
    main.querySelector('#gas-thermo-column').setAttribute('y', String(232 - Math.min(1, state.temperature / 1000) * 170));
    main.querySelector('#gas-thermo-column').setAttribute('height', String(Math.max(4, Math.min(1, state.temperature / 1000) * 170 + 2)));
    main.querySelector('#gas-thermo-over').setAttribute('visibility', state.temperature > 1000 ? 'visible' : 'hidden'); // off-scale, never silently clamped
    const thermoText = `${format(state.temperature, 0)} K`, thermoValue = main.querySelector('#gas-thermo-value');
    if (thermoValue.textContent !== thermoText) thermoValue.textContent = thermoText;
    if (heatScale.model !== model) { heatScale.model = model; heatScale.total = Math.max(1, Math.abs(model.at(model.duration).heat)); }
    const dq = model.at(Math.min(model.duration, time + .02)).heat - model.at(Math.max(0, time - .02)).heat, heatNode = main.querySelector('#gas-heat-exchanger');
    const flow = Math.abs(dq) < 1e-6 * heatScale.total ? 'none' : dq > 0 ? 'in' : 'out';
    if (heatNode.dataset.flow !== flow) { heatNode.dataset.flow = flow;
    main.querySelector('#gas-heat-label').textContent = heatNode.dataset.flow === 'in' ? 'Khí nhận nhiệt' : heatNode.dataset.flow === 'out' ? 'Khí tỏa nhiệt' : ''; }
    main.querySelector('#duration-label').textContent = `/ ${format(model.duration)} s`;
    scrubber.value = String(state.progress * 1000);
    play.textContent = timeline.state.get().playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy');
    // Piston area tracks volume linearly for each set of endpoints. The minimum
    // 18px width keeps small but nonzero volumes visible; numeric values stay exact.
    const pistonX = volumeToPistonX(Math.max(.001, Math.min(.4, state.volume)));
    main.querySelector('#gas-piston').setAttribute('x', pistonX - 43);
    main.querySelector('#gas-piston-visual').setAttribute('x', pistonX);
    main.querySelector('#gas-piston').setAttribute('aria-valuenow', String(params.finalVolume));
    main.querySelector('#gas-piston').setAttribute('aria-valuetext', `${format(params.finalVolume, 3)} mét khối`);
    main.querySelector('#gas-piston-label').setAttribute('x', Math.min(510, Math.max(155, pistonX + 10)));
    main.querySelector('#gas-piston-label').textContent = `V hiện tại = ${format(state.volume, 3)} m³`;
    const target=volumeToPistonX(params.process==='isochoric'?params.initialVolume:params.finalVolume);
    const guide=main.querySelector('#gas-target-line');
    guide.setAttribute('x1',target);guide.setAttribute('x2',target);
    guide.hidden=params.process==='isochoric';
    const label=main.querySelector('#gas-target-label');label.setAttribute('x',Math.min(490,Math.max(115,target-35)));
    label.textContent=params.process==='isochoric'?'Piston cố định':`V đích = ${format(params.finalVolume,3)} m³`;
    main.querySelector('#gas-clip-rect').setAttribute('width', Math.max(12, pistonX - 118));
    main.querySelector('#gas-handle-rod').setAttribute('d', `M${pistonX + 24} 150H557`);
    const width = Math.max(16, pistonX - 118);
    // Reuse the 28 tracer circles and their velocity trails; wall hits and piston pressure arrows reflect model state.
    const kinetics = computeGasKinetics({
      time, temperature: state.temperature, volume: state.volume,
      pressure: state.pressure, amount: state.amount, chamberWidth: width, count: 28
    });
    main.querySelector('#gas-speed-scene-value').textContent = `v = ${format(kinetics.speedRatio, 2)}× v₃₀₀`;
    if (particleNodes.length !== kinetics.particles.length) {
      const layer = main.querySelector('#gas-particles');
      const trailLayer = main.querySelector('#gas-particle-trails');
      layer.replaceChildren();
      trailLayer.replaceChildren();
      particleNodes = kinetics.particles.map(p => {
        const c = layer.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'circle'));
        c.setAttribute('class', 'gas-particle');
        c.setAttribute('r', String(p.radius));
        return c;
      });
      trailNodes = kinetics.particles.map(() => {
        const l = trailLayer.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'line'));
        l.setAttribute('class', 'gas-trail');
        return l;
      });
    }
    const trailOpacity = (0.3 + Math.min(0.55, kinetics.speedRatio * 0.34)).toFixed(2);
    kinetics.particles.forEach((p, index) => {
      particleNodes[index].setAttribute('cx', p.cx.toFixed(1));
      particleNodes[index].setAttribute('cy', p.cy.toFixed(1));
      trailNodes[index].setAttribute('x1', p.tailX.toFixed(1));
      trailNodes[index].setAttribute('y1', p.tailY.toFixed(1));
      trailNodes[index].setAttribute('x2', p.cx.toFixed(1));
      trailNodes[index].setAttribute('y2', p.cy.toFixed(1));
      trailNodes[index].setAttribute('opacity', trailOpacity);
    });
    // Wall impact flashes at molecule bounce points + outward pressure arrows pushing on the inner piston face.
    wallHitLayer.innerHTML = kinetics.wallHits.map(h =>
      `<circle class="gas-wall-hit is-${h.wall}" cx="${h.x.toFixed(1)}" cy="${h.y.toFixed(1)}" r="${h.radius.toFixed(1)}" opacity="${h.opacity.toFixed(2)}"/>`
    ).join('');
    const arrowLen = Math.min(width - 10, 10 + kinetics.pressureLevel * 28);
    const arrowOpacity = (0.34 + kinetics.pressureLevel * 0.62).toFixed(2);
    const arrowStroke = (2 + kinetics.pressureLevel * 2.2).toFixed(1);
    pistonPressureLayer.innerHTML = arrowLen > 8 ? [96, 150, 204].map(ay => {
      const tipX = pistonX - 2;
      const startX = tipX - arrowLen;
      return `<line class="gas-piston-arrow" x1="${startX.toFixed(1)}" y1="${ay}" x2="${(tipX - 6).toFixed(1)}" y2="${ay}" stroke-width="${arrowStroke}" opacity="${arrowOpacity}"/><path class="gas-piston-arrow-head" d="M${tipX.toFixed(1)},${ay} L${(tipX - 8).toFixed(1)},${ay - 4.5} L${(tipX - 8).toFixed(1)},${ay + 4.5} Z" opacity="${arrowOpacity}"/>`;
    }).join('') : '';
    const A = state.work === 0 ? 0 : -state.work;
    main.querySelector('#gas-equation').textContent = `pV = nRT · p = ${formatGasDisplay(state.pressure, 'pressure')} Pa · A = ${formatGasDisplay(A, 'energy')} J · Q = ${formatGasDisplay(state.heat, 'energy')} J · ΔU = A + Q = ${formatGasDisplay(state.changeInInternalEnergy, 'energy')} J`;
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
      for (const key of ['amount','initialVolume','finalVolume','initialTemperature','finalTemperature']) {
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

  for (const key of ['amount','initialVolume','finalVolume','initialTemperature','finalTemperature']) {
    main.querySelector(`#gas-${key}`).addEventListener('input', event => replaceModel({ ...params, [key]: Number(event.target.value) }), { signal: abort.signal });
    main.querySelector(`[data-gas-param="${key}"]`).textContent = `${format(params[key])} ${key.includes('Volume') ? 'm³' : key.includes('Temperature') ? 'K' : key === 'amount' ? 'mol' : ''}`;
  }
  main.querySelector('#gas-process').value = params.process;
  renderApplicableControls();
  main.querySelector('#gas-process').addEventListener('change', event => replaceModel({ ...params, process: event.target.value }), { signal: abort.signal });
  main.querySelectorAll('[data-gas-preset]').forEach(button=>button.addEventListener('click',()=>{
    const kind=button.dataset.gasPreset;
    if(kind==='expand')replaceModel({...params,process:'isothermal',initialVolume:.02,finalVolume:.07,initialTemperature:300});
    else if(kind==='compress')replaceModel({...params,process:'isothermal',initialVolume:.07,finalVolume:.02,initialTemperature:300});
    else replaceModel({...params,process:'isochoric',initialVolume:.035,finalTemperature:550,initialTemperature:300});
  },{signal:abort.signal}));
  main.querySelectorAll('[data-gas-action]').forEach(button => button.addEventListener('click',()=>{
    replaceModel(gasWorkbenchAction(params,button.dataset.gasAction));
    button.classList.add('gas-action-active');
    button.blur();
  },{signal:abort.signal}));
  main.querySelector('#play').addEventListener('click', () => timeline.state.get().playing ? timeline.pause() : timeline.play(), { signal: abort.signal });
  main.querySelector('#reset').addEventListener('click', () => { timeline.reset(model.duration); persist(); }, { signal: abort.signal });
  scrubber.addEventListener('input', event => { timeline.seek(Number(event.target.value) / 1000 * model.duration); persist(); }, { signal: abort.signal });
  main.querySelector('#playback-rate').addEventListener('change', event => timeline.rate(Number(event.target.value)), { signal: abort.signal });
  const gasScene = main.querySelector('#gas-scene');
  const piston = main.querySelector('#gas-piston');
  holdTouchOnHandles(gasScene, '#gas-piston, .gas-piston-handle', abort.signal);
  let draggingPiston = null;
  // Offset between finger and piston centre at grab time; the piston must not jump to the finger.
  let pistonGrabOffset = null;
  function updatePiston(event) {
    if (params.process === 'isochoric') return;
    const matrix = gasScene.getScreenCTM(); if (!matrix) return;
    const pos = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    if (pistonGrabOffset === null) pistonGrabOffset = pos.x - volumeToPistonX(Math.max(.001, Math.min(.4, params.finalVolume)));
    // quantizeParameter takes a 0–1 fraction of the range, not the volume itself.
    const volume = quantizeParameter((pistonXToVolume(pos.x - pistonGrabOffset) - .001) / (.4 - .001), { min: .001, max: .4, step: .001 });
    replaceModel({ ...params, finalVolume: volume });
  }
  // The visible rod and grip drag the piston too (relative to the grab point); they sit above the hit area.
  const startPistonDrag = event => {
    if (params.process === 'isochoric') return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    draggingPiston = event.pointerId; pistonGrabOffset = null;
    gasScene.setPointerCapture?.(event.pointerId); event.preventDefault();
    updatePiston(event);
  };
  piston.addEventListener('pointerdown', startPistonDrag, { signal: abort.signal });
  main.querySelector('.gas-piston-handle').addEventListener('pointerdown', startPistonDrag, { signal: abort.signal });
  gasScene.addEventListener('pointermove', event => { if (event.pointerId === draggingPiston) updatePiston(event); }, { signal: abort.signal });
  gasScene.addEventListener('pointerup', event => { if (event.pointerId === draggingPiston) draggingPiston = null; }, { signal: abort.signal });
  gasScene.addEventListener('pointercancel', event => { if (event.pointerId === draggingPiston) draggingPiston = null; }, { signal: abort.signal });
  piston.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key) || params.process === 'isochoric') return;
    event.preventDefault();
    const next = clampSceneValue(Number((params.finalVolume + (event.key === 'ArrowRight' ? .001 : -.001)).toFixed(3)), .001, .4);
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
