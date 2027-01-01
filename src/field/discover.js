// The first minutes with a phenomenon: predict, act, look, and only then the reason. One thing at a time.
import { GUIDES } from './guides.js';

export function mountDiscover(root, lab) {
  let id = null, start = null, choice = null, seen = false;
  function draw() {
    const g = GUIDES[id], right = choice === g.answer;
    root.innerHTML = `<p class="guide-ask">${g.ask}</p><div class="guide-options" role="group" aria-label="Dự đoán">${g.options.map((text, i) => `<button type="button" data-guess="${i}" aria-pressed="${i === choice}">${text}</button>`).join('')}</div>
      <p class="guide-act"><strong>Làm thử</strong> ${g.act}</p>
      <div role="status">${seen ? `<p class="guide-see"><strong>Quan sát</strong> ${g.see}${choice === null ? '' : right ? ' Dự đoán của bạn khớp.' : ` Kết quả: “${g.options[g.answer]}”.`}</p><details class="guide-why"><summary>Vì sao?</summary><p>${g.why}</p></details>` : ''}</div>`;
  }
  root.addEventListener('click', event => { const b = event.target.closest('[data-guess]'); if (!b) return; choice = Number(b.dataset.guess); draw(); root.querySelector(`[data-guess="${choice}"]`).focus({ preventScroll: true }); });
  return {
    /** Called on every change and while a particle flies. `active` is false while another mode or the missions are on screen. */
    update(what, active) {
      if (what === 'open' || id === null) { id = lab.state.preset; start = structuredClone({ probes: lab.state.probes, charges: lab.state.charges, source: lab.state.source, beam: lab.state.beam }); choice = null; seen = false; draw(); }
      else if (!seen && GUIDES[id].done(lab, start)) { seen = true; draw(); }
      lab.cue = active && !seen ? GUIDES[id].cue : null;
    }
  };
}
