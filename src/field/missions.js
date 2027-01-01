// Mission panel: predict, do, observe, explain, check. Results live in the existing progress store (session `field`).
import { FIELD_MISSIONS } from '../data/field-missions.js';
import { PRESETS } from './presets.js';
import { snapshot, compareRuns } from './compare.js';
import { compareTable, verdict } from './records.js';
import { escapeHtml as safe } from '../app/icons.js';


export const doneMissions = progress => Object.entries(progress.get().sessions.field?.setup?.missions || {}).filter(([, x]) => x === 'done').map(([id]) => id);

export function mountMissions(root, lab, progress) {
  let current = null, predicted = null, runs = {};
  const mark = id => progress.session('field', { setup: { missions: { ...progress.get().sessions.field?.setup?.missions, [id]: 'done' } } });
  function list() {
    current = null; lab.change('layers', { measure: null }); const done = new Set(doneMissions(progress));
    root.innerHTML = `<p class="field-missions-lead">Dự đoán trước, rồi tự kiểm chứng bằng thí nghiệm. Làm theo thứ tự nào cũng được. Đã xong ${done.size}/${FIELD_MISSIONS.length}.</p>
      <ol class="field-mission-list">${FIELD_MISSIONS.map(m => `<li><button type="button" data-mission="${m.id}"><strong>${m.title}</strong><small>${PRESETS[m.preset].title}, lớp ${m.grade}${m.extension ? ', mở rộng' : ''}</small>${done.has(m.id) ? '<span class="field-done">✓ Đã xong</span>' : ''}</button></li>`).join('')}</ol>`;
  }
  const choices = (name, options) => `<div class="field-options" data-question="${name}">${options.map((o, i) => `<button type="button" data-option="${i}" aria-pressed="false"><span>${'ABCD'[i]}</span>${safe(o.text)}</button>`).join('')}</div><p class="field-feedback" data-feedback="${name}" role="status"></p>`;
  function show(id) {
    const m = current = FIELD_MISSIONS.find(x => x.id === id); if (!m) return list();
    predicted = null; runs = {}; lab.open(m.preset); lab.change('layers', { measure: true });
    root.innerHTML = `<button type="button" class="field-back" data-back>← Tất cả nhiệm vụ</button><h2 tabindex="-1">${m.title}</h2>${m.extension ? '<p class="field-extension">Lực từ lên hạt mang điện là phần mở rộng, ngoài SGK Vật lí 12 Kết nối tri thức.</p>' : ''}
      <section><h3>1. Dự đoán</h3><p>${safe(m.predict.question)}</p>${choices('predict', m.predict.options)}</section>
      <section><h3>2. Thử</h3><ol>${m.steps.map(s => `<li>${safe(s)}</li>`).join('')}</ol><button type="button" class="button" data-restart>Đặt lại hiện tượng</button></section>
      <section class="field-measure"><h3>3. Đo và đối chiếu</h3><ol type="A"><li>${safe(m.measure.first)} <button type="button" class="button" data-take="a" disabled>Ghi lần A</button></li><li>${safe(m.measure.second)} <button type="button" class="button" data-take="b" disabled>Ghi lần B</button></li></ol><div data-measured role="status"></div><p>${safe(m.observe)}</p></section>
      <details><summary>4. Giải thích</summary>${m.explain.map(p => `<p>${safe(p)}</p>`).join('')}</details>
      <section><h3>5. Kiểm tra</h3><p>${safe(m.check.question)}</p>${choices('check', m.check.options)}</section>
      <p class="field-next"><a href="#/learning/${m.lesson}">Mở bài học liên quan</a></p>`;
    update(); root.closest('.field-panel').scrollTop = 0; root.querySelector('h2').focus({ preventScroll: true });
  }
  /** The prediction beside what was read: the two ratios speak, the panel does not grade. */
  function measured() {
    const { a, b } = runs, m = current; update();
    root.querySelector('[data-measured]').innerHTML = !a ? '' : !b ? '<p>Đã ghi lần A. Làm tiếp lần B.</p>' : (c => `${compareTable(c, m.measure.show)}${verdict(c)}${predicted === null ? '' : `<p>Dự đoán của bạn: “${safe(m.predict.options[predicted].text)}”. Số đo có ủng hộ dự đoán đó không?</p>`}`)(compareRuns(a, b));
  }
  /** A run is worth recording once the readings of this mission exist: a full turn, or the end of the flight. */
  function update() {
    const buttons = current && root.querySelectorAll('[data-take]'); if (!buttons?.length) return;
    const orbit = current.measure.show.includes('radius'), { results } = lab.state.chamber === 'particle' ? snapshot(lab) : {}, ready = !results || (orbit ? results.period !== null : !!lab.flight.ended);
    buttons.forEach(b => { b.disabled = !ready || b.dataset.take === 'b' && !runs.a; b.title = ready ? '' : orbit ? 'Cho hạt bay đủ một vòng rồi ghi' : 'Chờ hạt dừng rồi ghi'; });
  }
  function take(which) { const run = snapshot(lab); if (which === 'a') { runs = { a: run }; lab.mark(run); } else runs.b = run; measured(); }
  function answer(button) {
    const name = button.parentNode.dataset.question, question = current[name], index = Number(button.dataset.option), option = question.options[index], note = root.querySelector(`[data-feedback="${name}"]`);
    button.parentNode.querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', String(b === button)); b.classList.remove('is-right', 'is-wrong'); });
    if (name === 'predict') { predicted = index; measured(); note.textContent = `Cách tự kiểm chứng: ${option.evidence}`; return; }
    button.classList.add(option.correct ? 'is-right' : 'is-wrong');
    const first = predicted === null ? '' : current.predict.options[predicted].correct ? ' Dự đoán ban đầu của bạn khớp với thí nghiệm.' : ` Dự đoán ban đầu chưa khớp: thí nghiệm cho thấy "${current.predict.options.find(o => o.correct).text}".`;
    note.textContent = option.correct ? `✓ Đúng. ${option.feedback}${first}` : `× Chưa đúng. ${option.feedback}`;
    if (option.correct) mark(current.id);
  }
  root.addEventListener('click', event => {
    const b = event.target.closest('button'); if (!b) return;
    if (b.dataset.mission) show(b.dataset.mission); else if ('back' in b.dataset) { const id = current.id; list(); root.querySelector(`[data-mission="${id}"]`).focus(); }
    else if ('restart' in b.dataset) lab.open(current.preset); else if (b.dataset.take) take(b.dataset.take); else if (b.dataset.option) answer(b);
  });
  list();
  return { show, list, update };
}
