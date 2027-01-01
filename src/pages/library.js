import '../styles/library.css';
import { categories } from '../data/curriculum.js';
import { icon, escapeHtml } from '../app/icons.js';
import { summarizeSimulations } from '../data/simulation-stats.js';
import { SIMULATION_QUESTIONS, cutout, paper } from '../data/phenomena.js';

/** Widths of n tiles on a wall of four columns: rows of wide + small + small and of two wide, so no row ever has a hole. */
export function wallWidths(n) {
  if (n === 1) return ['full'];
  const widths = []; let left = n, flip = false;
  while (left) {
    if (left === 2 || left % 3 === 1) { widths.push('wide', 'wide'); left -= 2; }
    else { widths.push(...(flip ? ['', '', 'wide'] : ['wide', '', ''])); flip = !flip; left -= 3; }
  }
  return widths;
}

function renderSimulationCard(simulation, size) {
  const ready = simulation.status === 'available', about = SIMULATION_QUESTIONS[simulation.id];
  const inner = `<span class="tile-words"><strong>${escapeHtml(about?.question || simulation.title)}</strong><span class="tile-name">${escapeHtml(simulation.title)}, lớp ${simulation.grade}${ready ? '' : ' (dự kiến)'}</span></span>${about ? cutout('sim', simulation.id, { className: 'simulation-illustration' }) : ''}`;
  const attributes = `class="tile simulation-card ${ready ? 'ready' : ''} ${size}" ${paper(about?.strand || simulation.category)}`;
  return ready ? `<a ${attributes} href="#/simulation/${simulation.id}">${inner}</a>` : `<article ${attributes}>${inner}</article>`;
}

export function mount(main, { registry }) {
  let category = 'all';
  try {
    category = sessionStorage.getItem('physicslab.library.category') || 'all';
    sessionStorage.removeItem('physicslab.library.category');
  } catch { /* Optional filter preference. */ }
  const readyCount = summarizeSimulations(registry.all()).available;
  main.innerHTML = `<div class="page-heading library-heading"><h1>Bạn muốn thử câu hỏi nào?</h1><p>${readyCount} mô phỏng cho lớp 10, 11 và 12. Mỗi màu giấy là một mạch kiến thức.</p></div><div class="library-controls"><div class="library-toolbar"><label class="search-field">${icon('search')}<input type="search" id="search" placeholder="Tìm hiện tượng, khái niệm…" aria-label="Tìm mô phỏng"></label><label class="grade-filter">Lớp <select id="grade" aria-label="Lọc theo lớp"><option value="all">Tất cả</option><option value="10">10</option><option value="11">11</option><option value="12">12</option></select></label><p class="library-count" role="status" id="result-count"></p></div><div class="filter-tabs" role="group" aria-label="Lọc lĩnh vực">${categories.map(c => `<button type="button" data-filter="${c.id}" class="filter-tab">${c.id === 'all' ? '' : `<i ${paper(c.id)}></i>`}${escapeHtml(c.title)}</button>`).join('')}</div></div><div class="tiles" id="library-results"></div><p class="scope-note">Mọi số đo đều tính từ mô hình Vật lí, giả định của mô hình được ghi ngay trong từng trang.</p>`;

  function render() {
    const normalize = text => text.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
    const query = normalize(main.querySelector('#search').value);
    const grade = main.querySelector('#grade').value;
    const items = registry.all().filter(simulation => (category === 'all' || simulation.category === category)
      && (grade === 'all' || String(simulation.grade) === grade)
      && normalize([simulation.title, simulation.description, ...simulation.concepts].join(' ')).includes(query));

    main.querySelectorAll('[data-filter]').forEach(button => {
      const selected = button.dataset.filter === category;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    main.querySelector('#result-count').textContent = `${items.length} mô phỏng`;

    const results = main.querySelector('#library-results');

    if (!items.length) {
      results.innerHTML = '<div class="empty-state"><h2>Chưa có kết quả phù hợp</h2><p>Thử từ khóa khác hoặc bỏ bớt bộ lọc.</p><button class="button secondary" id="clear-filters">Xóa bộ lọc</button></div>';
      main.querySelector('#clear-filters')?.addEventListener('click', () => {
        category = 'all';
        main.querySelector('#search').value = '';
        main.querySelector('#grade').value = 'all';
        render();
      });
      return;
    }

    const order = categories.map(c => c.id), widths = wallWidths(items.length);
    results.innerHTML = items.sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category)).map((simulation, i) => renderSimulationCard(simulation, widths[i])).join('');
  }

  main.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => { category = button.dataset.filter; render(); }));
  for (const id of ['search', 'grade']) main.querySelector(`#${id}`).addEventListener('input', () => render());
  render();
}
