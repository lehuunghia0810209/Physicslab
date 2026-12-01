import './magnetism.css';
import { createElectromagneticModel, ELECTROMAGNETISM_DEFAULTS } from '../../core/electromagnetism.js';
import { format } from '../../core/units.js';
import { GraphRenderer } from '../../engines/graph.js';
import { Timeline } from '../../engines/timeline.js';
import { path } from '../../engines/svg.js';
import { normalizePointerX } from '../../core/direct-manipulation.js';
import { orbitForceDirection } from '../../core/lorentz-vectors.js';
import { magneticKnobValue, magneticKnobX } from '../../core/magnetism-gestures.js';
import { holdTouchOnHandles } from '../../core/svg-touch-target.js';

export function mount(main, context) {
  const { progress } = context;
  const id = 'magnetic-field';
  let params = { ...ELECTROMAGNETISM_DEFAULTS };
  let savedTime = 0;
  const saved = progress.get().sessions[id];
  if (saved?.parameters) {
    try {
      const restored = createElectromagneticModel(saved.parameters);
      params = { ...ELECTROMAGNETISM_DEFAULTS, ...restored.parameters };
      savedTime = Number.isFinite(saved.time) ? saved.time : 0;
    } catch {
      params = { ...ELECTROMAGNETISM_DEFAULTS };
    }
  }
  let model = createElectromagneticModel(params);
  progress.visit(id, 'Khám phá từ trường và cảm ứng điện từ');
  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">ĐIỆN TỪ HỌC · LỚP 11–12</p><h1>Từ trường và cảm ứng điện từ</h1><p>Khảo sát lực Lorentz lên điện tích chuyển động và suất điện động cảm ứng khi từ thông biến thiên.</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div>
    <div class="em-layout"><section class="panel em-workbench"><div class="em-heading"><span class="tag">MÔ HÌNH ĐIỆN TỪ</span><strong id="em-mode-label"></strong></div>
      <div class="em-primary-actions" role="group" aria-label="Các tình huống điện từ"><button type="button" data-em-preset="perpendicular">v ⟂ B</button><button type="button" data-em-preset="parallel">v ∥ B</button><button type="button" data-em-preset="reverse">Đổi dấu q</button><button type="button" data-em-preset="induction">Khảo sát cảm ứng</button></div><label class="em-direct-control" for="em-direct-value"><span id="em-direct-label">Góc giữa v và B</span><strong id="em-direct-reading">90°</strong><input id="em-direct-value" type="range" min="0" max="90" step="1" value="90" aria-label="Góc giữa vận tốc và từ trường"></label><svg id="em-scene" viewBox="0 0 620 300" role="slider" tabindex="0" aria-label="Kéo trên cảnh để tua thời gian của hiện tượng" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></svg><p class="em-gesture-hint">Kéo nút trên cảnh để đổi góc vận tốc hoặc số vòng dây. Kéo trên nền để tua thời gian; số đo luôn lấy từ cùng mô hình.</p>
      <div class="em-playback"><button class="button primary" id="play">Chạy</button><button class="button secondary" id="reset">Đặt lại</button><label class="speed-control">Tốc độ<select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label><strong id="em-time"></strong></div><div id="em-readouts" class="em-readouts"></div>
      <label class="timeline-label" for="scrubber">Thời gian <span id="duration-label"></span></label><input id="scrubber" type="range" min="0" max="1000" step="1" value="0" aria-label="Thời điểm trong mô phỏng"></section>
      <aside class="panel em-controls"><h2>Thiết lập thí nghiệm</h2><label class="em-mode" for="em-mode"><span>Hiện tượng</span><select id="em-mode" aria-label="Hiện tượng điện từ"><option value="lorentz">Lực Lorentz</option><option value="induction">Cảm ứng điện từ</option></select></label><div id="em-parameters"></div><p id="em-equation" class="em-equation"></p><p id="em-assumption" class="em-assumption"></p></aside></div>
    <section class="em-graph"><div class="section-heading"><div><h2 id="em-graph-heading"></h2><p id="em-graph-description"></p></div></div><article id="em-graph" class="graph-card"></article></section>`;

  const scene = main.querySelector('#em-scene');
  const scrubber = main.querySelector('#scrubber');
  const play = main.querySelector('#play');
  let graph;
  let configuredMode = null;
  let unsubscribe;
  let abort = new AbortController();
  let timeline;

  function persist() { progress.session(id, { parameters: { ...params }, time: timeline?.state.get().time ?? 0 }); }
  function readout(key, label, unit) { return `<div><span>${label}</span><strong id="em-${key}"></strong><small>${unit}</small></div>`; }

  function configure() {
    const forceMode = params.mode === 'lorentz';
    const definitions = forceMode
      ? [['charge', 'Điện tích q', -5, 5, 0.1, 'C', true], ['mass', 'Khối lượng m', 0.1, 20, 0.1, 'kg'], ['speed', 'Tốc độ v', 0, 50, 0.5, 'm/s'], ['magneticField', 'Cảm ứng từ B', 0.01, 2, 0.01, 'T'], ['pitchAngle', 'Góc với B', 0, 90, 1, '°']]
      : [['magneticField', 'Cảm ứng từ cực đại B₀', 0.01, 2, 0.01, 'T'], ['area', 'Diện tích cuộn dây S', 0.001, 2, 0.001, 'm²'], ['turns', 'Số vòng dây N', 1, 1000, 1, 'vòng'], ['frequency', 'Tần số biến thiên f', 0.1, 20, 0.1, 'Hz'], ['resistance', 'Điện trở mạch R', 0.1, 1000, 0.1, 'Ω']];
    // Do not replace input elements on every range `input` event: doing so
    // detaches the dragged slider and makes the experiment look frozen.
    const modeChanged = configuredMode !== params.mode;
    main.querySelector('[data-em-preset="perpendicular"]').hidden=!forceMode;
    main.querySelector('[data-em-preset="parallel"]').hidden=!forceMode;
    main.querySelector('[data-em-preset="reverse"]').hidden=!forceMode;
    main.querySelector('[data-em-preset="induction"]').hidden=!forceMode;
    const direct=main.querySelector('#em-direct-value');
    direct.min=forceMode?'0':'1';direct.max=forceMode?'90':'1000';direct.step=forceMode?'1':'1';direct.value=forceMode?params.pitchAngle:params.turns;
    direct.setAttribute('aria-label',forceMode?'Góc giữa vận tốc và từ trường':'Số vòng dây');
    main.querySelector('#em-direct-label').textContent=forceMode?'Góc giữa v và B':'Số vòng dây N';
    main.querySelector('#em-direct-reading').textContent=forceMode?`${params.pitchAngle}°`:`${params.turns} vòng`;
    if (modeChanged) {
      main.querySelector('#em-parameters').innerHTML = definitions.map(([key, label, min, max, step, unit, signed]) => `<label class="em-parameter" for="em-param-${key}"><span>${label}</span><strong data-em-param="${key}"></strong><input id="em-param-${key}" type="range" min="${min}" max="${max}" step="${step}" value="${params[key]}" aria-label="${label}"></label>${signed ? `<p class="em-hint">Dấu của điện tích quyết định chiều lực từ.</p>` : ''}`).join('');
    }
    // Live value beside every slider (they were rendered empty).
    for (const [name, , , , , unit] of definitions) { const out = main.querySelector(`[data-em-param="${name}"]`); if (out) out.textContent = `${format(params[name])} ${unit}`.trim(); }
    const key = forceMode ? 'force' : 'emf';
    const graphLabel = forceMode ? 'Lực từ theo thời gian · F–t' : 'Suất điện động cảm ứng theo thời gian · ℰ–t';
    main.querySelector('#em-graph-heading').textContent = graphLabel;
    main.querySelector('#em-graph-description').textContent = forceMode ? 'Lực từ vuông góc với vận tốc và cảm ứng từ.' : 'Suất điện động cảm ứng tuân theo định luật Faraday–Lenz.';
    if (modeChanged) {
      graph = new GraphRenderer(main.querySelector('#em-graph'), { key, label: graphLabel, unit: forceMode ? 'N' : 'V', role: forceMode ? 'teal' : 'blue' });
      configuredMode = params.mode;
    }
    graph.setModel(model);
    main.querySelector('#em-mode-label').textContent = forceMode ? 'LỰC LORENTZ · QUỸ ĐẠO HẠT' : 'ĐỊNH LUẬT FARADAY–LENZ';
    main.querySelector('#em-equation').textContent = forceMode
      ? 'Lực Lorentz (mở rộng ngoài SGK Vật lí 12): F = |q|vB sinα · r = mv⊥/(|q|B) · T = 2πm/(|q|B)'
      : 'Φ = BS cos(ωt) · ℰ = −N ΔΦ/Δt (Δt → 0) · I = ℰ/R';
    main.querySelector('#em-assumption').textContent = forceMode
      ? 'Điện tích chuyển động trong từ trường đều; mũi tên F luôn hướng về tâm quỹ đạo tròn. Dấu q quyết định chiều quay; thành phần song song B không bị đổi hướng. Giá trị F trên đồ thị mang dấu q.'
      : 'Từ trường đều vuông góc cuộn dây; điện trở cuộn dây và tải được gộp thành R.';
    if(modeChanged)renderReadouts();
  }

  function renderReadouts() {
    main.querySelector('#em-readouts').innerHTML = params.mode === 'lorentz'
      ? readout('force', 'Lực từ F', 'N') + readout('acceleration', 'Gia tốc a', 'm/s²') + readout('radius', 'Bán kính r', 'm') + readout('period', 'Chu kỳ T', 's')
      : readout('flux', 'Từ thông Φ', 'mWb') + readout('emf', 'Suất điện động cảm ứng ℰ', 'V') + readout('current', 'Dòng cảm ứng I', 'A') + readout('period', 'Chu kỳ T', 's');
  }

  let orbitCache = null;
  function renderScene(state) {
    if (params.mode === 'lorentz') {
      // The full orbit depends only on the model, not on time: sample it once per model.
      if (orbitCache?.model !== model) {
        const samples = Array.from({ length: 121 }, (_, index) => model.at(model.duration * index / 120));
        const maxRadius = Math.max(1, ...samples.map(point => Math.hypot(point.x, point.y)));
        const scale = Math.min(18, 125 / maxRadius);
        orbitCache = { model, scale, coords: samples.map(point => [300 + point.x * scale, 150 - point.y * scale]) };
      }
      const { scale, coords } = orbitCache;
      const currentX = 300 + state.x * scale;
      const currentY = 150 - state.y * scale;
      const forceDirection = orbitForceDirection(state,params.charge);
      // Velocity direction from the model's own trajectory (central difference), so v stays tangent and ⟂ F.
      const dt = model.duration / 4000, before = model.at(Math.max(0, state.time - dt)), after = model.at(Math.min(model.duration, state.time + dt));
      const vdx = after.x - before.x, vdy = after.y - before.y, vlen = Math.hypot(vdx, vdy);
      const velX = vlen ? currentX + vdx / vlen * 46 : currentX, velY = vlen ? currentY - vdy / vlen * 46 : currentY;
      // Fixed horizontal radius (the radial F arrow already lies on the particle-centre line).
      // Orbit centre from the model's own geometry: x = r sin φ, y = sign(q)·r(1 − cos φ) ⇒ centre (0, sign(q)·r).
      const centreY = 150 - Math.sign(params.charge || 1) * state.radius * scale;
      const radiusMarkup = state.radius > 0 && Number.isFinite(state.radius) ? `<circle class="em-centre" cx="300" cy="${centreY}" r="3"/><line class="em-radius" x1="300" y1="${centreY}" x2="${300 - state.radius * scale}" y2="${centreY}"/><text class="em-radius-label" x="${300 - state.radius * scale / 2}" y="${centreY - 6}" text-anchor="middle">r = ${format(state.radius)} m</text>` : '';
      const vHead = vlen ? (() => { const ux = vdx / vlen, uy = -vdy / vlen, ex = velX, ey = velY; return `<line class="em-velocity" x1="${currentX}" y1="${currentY}" x2="${ex - ux * 9}" y2="${ey - uy * 9}"/><path class="em-velocity-head" d="M${ex},${ey}L${ex - ux * 12 - uy * 5.5},${ey - uy * 12 + ux * 5.5}L${ex - ux * 12 + uy * 5.5},${ey - uy * 12 - ux * 5.5}Z"/><text class="em-velocity-label" x="${Math.min(593, Math.max(18, ex + ux * 10 + 4))}" y="${Math.min(280, Math.max(18, ey + uy * 10 + 4))}">v</text>`; })() : '';
      const arrowX=forceDirection?currentX+forceDirection.x*Math.min(53,.6*state.radius*scale):currentX;
      const arrowY=forceDirection?currentY-forceDirection.y*Math.min(53,.6*state.radius*scale):currentY;
      scene.setAttribute('aria-label', 'Điện tích trong từ trường đều chịu lực Lorentz và chuyển động cong');
      scene.innerHTML = `<g class="em-field">${Array.from({ length: 5 }, (_, row) => Array.from({ length: 9 }, (_, column) => {
        const x = 35 + column * 69, y = 30 + row * 58;
        return `<circle cx="${x}" cy="${y}" r="7"/><path d="M${x - 4} ${y - 4} L${x + 4} ${y + 4} M${x + 4} ${y - 4} L${x - 4} ${y + 4}"/>`;
      }).join('')).join('')}</g><path class="em-trajectory" d="${path(coords)}"/>${forceDirection?`<defs><marker id="em-force-arrowhead" markerWidth="4" markerHeight="4" refX="5" refY="3" viewBox="0 0 6 6" orient="auto"><path d="M0 0 L6 3 L0 6Z" class="em-arrow"/></marker></defs><line class="em-force" x1="${currentX}" y1="${currentY}" x2="${arrowX}" y2="${arrowY}" marker-end="url(#em-force-arrowhead)"/>`:''}${radiusMarkup}${vHead}<circle class="em-particle ${params.charge >= 0 ? 'is-pos' : 'is-neg'}" cx="${currentX}" cy="${currentY}" r="10"/><text class="em-particle-sign" x="${currentX}" y="${currentY + 4.5}" text-anchor="middle">${params.charge >= 0 ? '+' : '−'}</text><text x="18" y="24">B hướng vào mặt phẳng · q = ${format(params.charge)} C</text>${forceDirection?`<text x="${Math.min(593,Math.max(18,arrowX+12))}" y="${Math.min(280,Math.max(18,arrowY-7))}" class="em-vector-label">F = ${format(Math.abs(state.force))} N</text>`:''}<g data-em-gesture="pitchAngle" aria-hidden="true"><rect class="em-gesture-hit" x="375" y="180" width="230" height="120" rx="16"/><rect class="em-gesture-track-bg" x="385" y="210" width="213" height="73" rx="13"/><text x="402" y="231" class="em-gesture-label">KÉO ĐIỂM ĐỂ ĐỔI GÓC v/B · ${params.pitchAngle}°</text><path class="em-gesture-track" d="M406 256H570"/><circle class="em-gesture-knob" cx="${406+params.pitchAngle/90*164}" cy="256" r="12"/></g>`;
    } else {
      const current = state.current;
      const arrow = current >= 0 ? '→' : '←';
      scene.setAttribute('aria-label', 'Cuộn dây trong từ trường biến thiên tạo suất điện động cảm ứng');
      const ratio = state.flux / (params.magneticField * params.area), bIn = ratio >= 0, br = 3 + 5 * Math.min(1, Math.abs(ratio));
      const iMax = params.turns * params.magneticField * params.area * 2 * Math.PI * params.frequency / params.resistance; // amplitude of I = ε/R
      const needle = (Math.abs(iMax) > 1e-12 ? Math.max(-1, Math.min(1, current / iMax)) : 0) * 55 * Math.PI / 180;
      const gx = 265, gy = 250, gr = 24;
      const galvanometer = `<g class="em-galvanometer"><circle cx="${gx}" cy="${gy}" r="${gr}" class="em-galv-body"/><path d="M${gx - 20} ${gy + 4} A20 20 0 0 1 ${gx + 20} ${gy + 4}" class="em-galv-scale"/><line x1="${gx}" y1="${gy + 8}" x2="${gx + Math.sin(needle) * 22}" y2="${gy + 8 - Math.cos(needle) * 22}" class="em-galv-needle"/><circle cx="${gx}" cy="${gy + 8}" r="3" class="em-galv-pivot"/><text x="${gx}" y="${gy + 21}" text-anchor="middle" class="em-galv-label">G</text></g>`;
      // Flat N-turn loop lying in the page. Φ > 0 ⇔ B into the page (⊗); with that normal, the positive
      // circulation of ε = −N dΦ/dt is clockwise (right-hand rule), so I > 0 is drawn clockwise (Lenz).
      const L = 90, T = 58, Rt = 430, Bt = 192, flow = Math.abs(current) < 1e-6 ? 0 : Math.sign(current);
      const symbols = [];
      for (let row = 0; row < 3; row++) for (let col = 0; col < 7; col++) {
        const cx = 130 + col * 48, cy = 88 + row * 38, d = br * .6;
        symbols.push(bIn ? `<circle cx="${cx}" cy="${cy}" r="${br}"/><path d="M${cx - d} ${cy - d} L${cx + d} ${cy + d} M${cx + d} ${cy - d} L${cx - d} ${cy + d}"/>` : `<circle cx="${cx}" cy="${cy}" r="${br}"/><circle cx="${cx}" cy="${cy}" r="${Math.max(1.5, br * .3)}" class="em-dot"/>`);
      }
      const head = (x, y, dx, dy) => `<path class="em-current-head" d="M${x + dx * 7},${y + dy * 7} L${x - dx * 6 - dy * 6},${y - dy * 6 + dx * 6} L${x - dx * 6 + dy * 6},${y - dy * 6 - dx * 6}Z"/>`;
      const heads = flow ? [head((L + Rt) / 2, T, flow, 0), head(Rt, (T + Bt) / 2, 0, flow), head(L + 50, Bt, -flow, 0), head(L, (T + Bt) / 2, 0, -flow)].join('') : '';
      const loops = [0, 5, 10].map(o => `<rect class="em-loop" x="${L + o}" y="${T + o}" width="${Rt - L - 2 * o}" height="${Bt - T - 2 * o}" rx="10"/>`).join('');
      scene.innerHTML = `<g class="em-field ${bIn ? 'is-in' : 'is-out'}">${symbols.join('')}</g>${loops}<path class="em-wire" d="M240 ${Bt} V250 H${gx - gr} M${gx + gr} 250 H290 V${Bt}"/><rect class="em-gap" x="244" y="${Bt - 4}" width="42" height="18"/>${heads}${galvanometer}<text x="600" y="24" text-anchor="end" class="em-flux-note">${bIn ? '⊗ B hướng vào' : '⊙ B hướng ra'} · |Φ|/BS = ${format(Math.abs(ratio), 2)}</text><text x="${(L + Rt) / 2}" y="${T - 8}" text-anchor="middle" class="em-loop-label">${flow ? `I ${flow > 0 ? 'cùng' : 'ngược'} chiều kim đồng hồ` : 'I = 0'} · N = ${params.turns} vòng · Φ = ${format(state.flux * 1000, 2)} mWb</text><text x="18" y="24">B biến thiên vuông góc với mặt khung dây</text><g data-em-gesture="turns" aria-hidden="true"><rect class="em-gesture-hit" x="375" y="180" width="230" height="120" rx="16"/><rect class="em-gesture-track-bg" x="380" y="233" width="220" height="57" rx="12"/><text x="397" y="252" class="em-gesture-label">KÉO ĐỔI SỐ VÒNG N = ${params.turns}</text><path class="em-gesture-track" d="M400 271H576"/><circle class="em-gesture-knob" cx="${400+(params.turns-1)/999*176}" cy="271" r="10"/></g>`;
    }
  }

  function frame(time) {
    const state = model.at(time);
    for (const [key, value] of Object.entries(state)) {
      const element = main.querySelector(`#em-${key}`);
      if (element && Number.isFinite(value)) element.textContent = format(key === 'flux' ? value * 1000 : value); // Φ in mWb: 2 decimals of Wb hid it
    }
    main.querySelector('#em-time').textContent = `t = ${format(time)} s`;
    main.querySelector('#duration-label').textContent = `/ ${format(model.duration)} s`;
    scrubber.value = String(time / model.duration * 1000);
    play.textContent = timeline.state.get().playing ? 'Tạm dừng' : (time >= model.duration ? 'Chạy lại' : 'Chạy');
    graph.update(time);
    scene.setAttribute('aria-valuenow',String(Number(time.toFixed(3))));
    scene.setAttribute('aria-valuemax',String(Number(model.duration.toFixed(3))));
    scene.setAttribute('aria-valuetext',`${format(time)} giây`);
    renderScene(state);
  }

  function replaceModel(next,{retainTime=false}={}) {
    try {
      const candidate = createElectromagneticModel(next);
      params = { ...ELECTROMAGNETISM_DEFAULTS, ...candidate.parameters };
      model = candidate;
      main.querySelector('#em-mode').value = params.mode;
      configure();
      for (const [key, value] of Object.entries(params)) {
        const input = main.querySelector(`#em-param-${key}`);
        if (input) input.value = value;
      }
      const previousTime=timeline.state.get().time;
      timeline.reset(model.duration);
      if(retainTime)timeline.seek(Math.min(previousTime,model.duration));
      frame(timeline.state.get().time);
      persist();
    } catch (error) {
      main.querySelector('#em-assumption').textContent = error.message;
    }
  }

  function startTimeline() {
    timeline = new Timeline(model.duration, frame, () => { progress.complete(id); persist(); });
    timeline.reset(model.duration);
    timeline.seek(savedTime);
    unsubscribe?.();
    unsubscribe = timeline.state.subscribe(state => { play.textContent = state.playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy'); });
  }

  configure();
  startTimeline();
  frame(savedTime);
  const bind = (selector, event, handler) => main.querySelector(selector).addEventListener(event, handler, { signal: abort.signal });
  let scenePointer = null;
  let sceneGesture = null;
  let grabOffset = 0;
  const moveScenePointer = event => {
    const matrix=scene.getScreenCTM();
    const scenePoint=matrix?new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse()):null;
    if(!scenePoint)return;
    // Knobs keep the offset between finger and knob centre, so grabbing never jumps the value.
    const fraction=Math.max(0,Math.min(1,(scenePoint.x-(sceneGesture?grabOffset:0))/620));
    if (sceneGesture === 'pitchAngle') {
      const angle = magneticKnobValue(fraction,'pitchAngle');
      if (angle !== params.pitchAngle) replaceModel({...params,pitchAngle:angle},{retainTime:true});
    } else if (sceneGesture === 'turns') {
      const turns = magneticKnobValue(fraction,'turns');
      if (turns !== params.turns) replaceModel({...params,turns},{retainTime:true});
    } else {
      timeline.seek(fraction*model.duration);persist();
    }
  };
  holdTouchOnHandles(scene, '[data-em-gesture]', abort.signal);
  scene.addEventListener('pointerdown',event=>{
    if(event.button!==0&&event.pointerType==='mouse')return;
    scenePointer=event.pointerId;
    sceneGesture=event.target.closest?.('[data-em-gesture]')?.dataset.emGesture||null;
    grabOffset=0;
    if(sceneGesture){
      const matrix=scene.getScreenCTM();
      const start=matrix?new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse()):null;
      if(start)grabOffset=start.x-magneticKnobX(params[sceneGesture],sceneGesture);
    }
    scene.setPointerCapture?.(event.pointerId);moveScenePointer(event);
  },{signal:abort.signal});
  scene.addEventListener('pointermove',event=>{if(event.pointerId===scenePointer)moveScenePointer(event);},{signal:abort.signal});
  const endGesture = event=>{if(event.pointerId===scenePointer){scenePointer=null;sceneGesture=null;}};
  scene.addEventListener('pointerup',endGesture,{signal:abort.signal});
  scene.addEventListener('pointercancel',endGesture,{signal:abort.signal});
  scene.addEventListener('keydown',event=>{
    const handle=event.target.closest?.('[data-em-gesture]');
    if(handle && ['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
      event.preventDefault();event.stopPropagation();
      const field=handle.dataset.emGesture;
      const [min,max,step]=field==='pitchAngle'?[0,90,1]:[1,1000,10];
      const value=event.key==='Home'?min:event.key==='End'?max:Math.max(min,Math.min(max,params[field]+(event.key==='ArrowRight'?step:-step)));
      replaceModel({...params,[field]:value},{retainTime:true});return;
    }
  },{signal:abort.signal});
  scene.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();timeline.seek(timeline.state.get().time+(event.key==='ArrowRight'?1:-1)*model.duration/40);persist();
  },{signal:abort.signal});
  main.querySelectorAll('[data-em-preset]').forEach(button=>button.addEventListener('click',()=>{
    const preset=button.dataset.emPreset;
    if(preset==='induction')replaceModel({...params,mode:'induction'});
    else if(preset==='reverse')replaceModel({...params,charge:-params.charge},{retainTime:true});
    else replaceModel({...params,pitchAngle:preset==='parallel'?0:90},{retainTime:true});
  },{signal:abort.signal}));
  bind('#em-direct-value','input',event=>replaceModel({...params,[params.mode==='lorentz'?'pitchAngle':'turns']:Number(event.target.value)},{retainTime:true}));
  bind('#em-mode', 'change', event => replaceModel({ ...ELECTROMAGNETISM_DEFAULTS, ...params, mode: event.target.value }));
  bind('#em-parameters', 'input', event => {
    if (event.target.matches('input[type="range"]')) replaceModel({ ...params, [event.target.id.replace('em-param-', '')]: Number(event.target.value) },{retainTime:true});
  });
  bind('#play', 'click', () => timeline.state.get().playing ? timeline.pause() : timeline.play());
  bind('#reset', 'click', () => { timeline.reset(model.duration); persist(); });
  bind('#scrubber', 'input', event => { timeline.seek(Number(event.target.value) / 1000 * model.duration); persist(); });
  bind('#playback-rate', 'change', event => timeline.rate(Number(event.target.value)));
  context.activeSimulation = () => ({ id, parameters: { ...params }, state: timeline.state.get(), measurements: model.at(timeline.state.get().time), graphs: [params.mode === 'lorentz' ? 'force' : 'emf'] });
  persist();
  return () => { persist(); abort.abort(); unsubscribe?.(); timeline.destroy(); context.activeSimulation = null; };
}
