import { categories } from '../data/curriculum.js';
import { icon, escapeHtml } from '../app/icons.js';
import { summarizeSimulations } from '../data/simulation-stats.js';

function simulationIllustration(simulation) {
  const label = escapeHtml(simulation.title);
  const art = {
    'projectile-motion': `
      <line x1="22" y1="146" x2="298" y2="146" class="art-ground"/>
      <path d="M44 146 Q152 14 276 146" class="art-dash"/>
      <path d="M44 146 Q98 76 154 62" class="art-main"/>
      <path d="M44 146 L78 146 A34 34 0 0 0 67 120" class="art-guides"/>
      <text x="82" y="138" class="art-label faint">α</text>
      <line x1="154" y1="62" x2="226" y2="62" class="art-guides"/>
      <line x1="154" y1="62" x2="154" y2="26" class="art-guides"/>
      <line x1="154" y1="62" x2="222" y2="62" class="art-velocity"/>
      <path d="M214 57 L224 62 L214 67" class="art-velocity"/>
      <line x1="154" y1="62" x2="154" y2="28" class="art-vector"/>
      <path d="M149 36 L154 26 L159 36" class="art-vector"/>
      <line x1="154" y1="62" x2="214" y2="32" class="art-accent-line"/>
      <path d="M204 31 L216 31 L210 41" class="art-accent-line"/>
      <circle cx="154" cy="62" r="9" class="art-accent"/>
      <text x="228" y="67" class="art-label">vₓ</text>
      <text x="162" y="34" class="art-label">vᵧ</text>
      <text x="218" y="28" class="art-label">v</text>`,
    'inclined-plane': `
      <line x1="24" y1="150" x2="296" y2="150" class="art-ground"/>
      <polygon points="56,150 256,52 256,150" class="art-main-fill"/>
      <path d="M104 150 A48 48 0 0 0 99 129" class="art-guides"/>
      <text x="112" y="143" class="art-label faint">α</text>
      <g transform="translate(174 92) rotate(-26)">
        <rect x="-24" y="-28" width="48" height="28" rx="6" class="art-accent-fill"/>
        <line x1="0" y1="-14" x2="0" y2="-62" class="art-velocity"/>
        <path d="M-5 -53 L0 -64 L5 -53" class="art-velocity"/>
        <line x1="0" y1="-14" x2="48" y2="-14" class="art-friction"/>
        <path d="M39 -19 L50 -14 L39 -9" class="art-friction"/>
      </g>
      <line x1="168" y1="80" x2="168" y2="142" class="art-vector"/>
      <path d="M163 133 L168 144 L173 133" class="art-vector"/>
      <circle cx="168" cy="80" r="4" class="art-accent"/>
      <text x="128" y="42" class="art-label">N</text>
      <text x="212" y="54" class="art-label">Fₘₛ</text>
      <text x="176" y="138" class="art-label">P</text>`,
    newton: `
      <line x1="22" y1="142" x2="298" y2="142" class="art-ground"/>
      <line x1="60" y1="142" x2="60" y2="150" class="art-ground-detail"/>
      <line x1="120" y1="142" x2="120" y2="150" class="art-ground-detail"/>
      <line x1="180" y1="142" x2="180" y2="150" class="art-ground-detail"/>
      <line x1="240" y1="142" x2="240" y2="150" class="art-ground-detail"/>
      <rect x="114" y="84" width="76" height="50" rx="10" class="art-accent-fill"/>
      <circle cx="132" cy="138" r="6" class="art-main-fill"/>
      <circle cx="172" cy="138" r="6" class="art-main-fill"/>
      <text x="152" y="115" text-anchor="middle" class="art-symbol">m</text>
      <line x1="190" y1="109" x2="274" y2="109" class="art-vector"/>
      <path d="M263 102 L276 109 L263 116" class="art-vector"/>
      <line x1="114" y1="109" x2="58" y2="109" class="art-friction"/>
      <path d="M68 103 L56 109 L68 115" class="art-friction"/>
      <line x1="126" y1="54" x2="198" y2="54" class="art-velocity"/>
      <path d="M188 48 L200 54 L188 60" class="art-velocity"/>
      <text x="234" y="96" class="art-label">F</text>
      <text x="64" y="96" class="art-label">f</text>
      <text x="156" y="44" class="art-label">a</text>`,
    friction: `
      <line x1="24" y1="136" x2="296" y2="136" class="art-ground"/>
      <path d="M28 148 l12-12 m8 12 l12-12 m8 12 l12-12 m8 12 l12-12 m8 12 l12-12 m8 12 l12-12 m8 12 l12-12 m8 12 l12-12 m8 12 l12-12 m8 12 l12-12 m8 12 l12-12 m8 12 l12-12 m8 12 l12-12" class="art-ground-detail"/>
      <rect x="112" y="76" width="84" height="58" rx="10" class="art-accent-fill"/>
      <text x="154" y="111" text-anchor="middle" class="art-symbol">m</text>
      <line x1="196" y1="105" x2="278" y2="105" class="art-vector"/>
      <path d="M266 98 L280 105 L266 112" class="art-vector"/>
      <line x1="154" y1="134" x2="66" y2="134" class="art-friction"/>
      <path d="M78 127 L64 134 L78 141" class="art-friction"/>
      <text x="236" y="92" class="art-label">F</text>
      <text x="58" y="120" class="art-label">fₘₛ</text>
      <line x1="154" y1="42" x2="154" y2="74" class="art-guides"/>
      <text x="164" y="54" class="art-label faint">μN</text>`,
    'work-energy': `
      <line x1="24" y1="142" x2="206" y2="142" class="art-ground"/>
      <rect x="44" y="96" width="54" height="44" rx="8" class="art-accent-fill"/>
      <line x1="98" y1="108" x2="162" y2="76" class="art-vector"/>
      <path d="M150 75 L164 75 L156 87" class="art-vector"/>
      <line x1="98" y1="108" x2="164" y2="108" class="art-guides"/>
      <text x="132" y="72" class="art-label">F</text>
      <line x1="44" y1="156" x2="178" y2="156" class="art-velocity"/>
      <path d="M170 152 L178 156 L170 160" class="art-velocity"/>
      <text x="108" y="170" text-anchor="middle" class="art-label faint">s</text>
      <line x1="214" y1="142" x2="296" y2="142" class="art-ground"/>
      <rect x="226" y="88" width="24" height="54" rx="5" class="art-accent-fill"/>
      <rect x="260" y="48" width="24" height="94" rx="5" class="art-main-fill"/>
      <text x="238" y="78" text-anchor="middle" class="art-label">A</text>
      <text x="272" y="38" text-anchor="middle" class="art-label">Wđ</text>`,
    'momentum-collision': `
      <line x1="22" y1="138" x2="298" y2="138" class="art-ground"/>
      <rect x="46" y="84" width="60" height="52" rx="10" class="art-accent-fill"/>
      <rect x="214" y="84" width="60" height="52" rx="10" class="art-main-fill"/>
      <text x="76" y="116" text-anchor="middle" class="art-symbol">m₁</text>
      <text x="244" y="116" text-anchor="middle" class="art-symbol">m₂</text>
      <line x1="110" y1="110" x2="150" y2="110" class="art-vector"/>
      <path d="M140 104 L152 110 L140 116" class="art-vector"/>
      <line x1="210" y1="110" x2="170" y2="110" class="art-velocity"/>
      <path d="M180 104 L168 110 L180 116" class="art-velocity"/>
      <path d="M160 64 L160 80 M144 74 L154 84 M176 74 L166 84" class="art-accent-line"/>
      <text x="122" y="96" class="art-label">p₁</text>
      <text x="182" y="96" class="art-label">p₂</text>`,
    'spring-oscillation': `
      <line x1="34" y1="42" x2="34" y2="144" class="art-ground"/>
      <path d="M24 52 l10-10 m-10 26 l10-10 m-10 26 l10-10 m-10 26 l10-10 m-10 26 l10-10 m-10 26 l10-10" class="art-ground-detail"/>
      <path d="M34 92 H58 L68 68 L82 116 L96 68 L110 116 L124 68 L138 116 L152 68 L162 92 H182" class="art-main"/>
      <rect x="182" y="64" width="54" height="56" rx="10" class="art-accent-fill"/>
      <text x="209" y="98" text-anchor="middle" class="art-symbol">m</text>
      <line x1="209" y1="32" x2="209" y2="150" class="art-guides"/>
      <line x1="158" y1="146" x2="260" y2="146" class="art-velocity"/>
      <path d="M168 141 L156 146 L168 151 M250 141 L262 146 L250 151" class="art-velocity"/>
      <text x="150" y="164" text-anchor="middle" class="art-label faint">−A</text>
      <text x="209" y="164" text-anchor="middle" class="art-label faint">O</text>
      <text x="268" y="164" text-anchor="middle" class="art-label faint">+A</text>`,
    'wave-on-string': `
      <line x1="22" y1="92" x2="298" y2="92" class="art-guides"/>
      <path d="M28 92 Q64 24 100 92 T172 92 T244 92 T296 92" class="art-main"/>
      <path d="M28 92 Q64 160 100 92 T172 92 T244 92 T296 92" class="art-dash"/>
      <circle cx="28" cy="92" r="5.5" class="art-node"/>
      <circle cx="100" cy="92" r="5.5" class="art-node"/>
      <circle cx="172" cy="92" r="5.5" class="art-node"/>
      <circle cx="244" cy="92" r="5.5" class="art-node"/>
      <line x1="64" y1="62" x2="64" y2="122" class="art-vector"/>
      <path d="M59 70 L64 60 L69 70 M59 114 L64 124 L69 114" class="art-vector"/>
      <line x1="64" y1="30" x2="208" y2="30" class="art-velocity"/>
      <path d="M72 26 L64 30 L72 34 M200 26 L208 30 L200 34" class="art-velocity"/>
      <text x="136" y="24" text-anchor="middle" class="art-label">λ</text>`,
    'electric-circuits': `
      <path d="M58 50 H112 M176 50 H262 V136 H204 M118 136 H58 V108 M58 76 V50" class="art-main"/>
      <line x1="40" y1="76" x2="76" y2="76" class="art-vector"/>
      <line x1="48" y1="90" x2="68" y2="90" class="art-main"/>
      <line x1="40" y1="100" x2="76" y2="100" class="art-vector"/>
      <line x1="48" y1="108" x2="68" y2="108" class="art-main"/>
      <path d="M112 50 L122 36 L134 64 L146 36 L158 64 L168 50 H176" class="art-vector"/>
      <text x="144" y="28" text-anchor="middle" class="art-label">R</text>
      <circle cx="161" cy="136" r="22" class="art-accent-fill"/>
      <text x="161" y="142" text-anchor="middle" class="art-symbol">A</text>
      <path d="M212 44 L224 50 L212 56" class="art-velocity"/>
      <text x="218" y="36" text-anchor="middle" class="art-label">I</text>
      <text x="30" y="72" class="art-label">+</text>`,
    'electric-field': `
      <path d="M104 92 H216" class="art-main"/>
      <path d="M156 86 L168 92 L156 98" class="art-main"/>
      <path d="M98 76 C132 30 188 30 222 76" class="art-main"/>
      <path d="M156 38 L168 42 L156 48" class="art-main"/>
      <path d="M98 108 C132 154 188 154 222 108" class="art-main"/>
      <path d="M156 136 L168 140 L156 146" class="art-main"/>
      <path d="M84 72 C62 38 38 30 26 28 M84 112 C62 146 38 154 26 156" class="art-dash"/>
      <path d="M236 72 C258 38 282 30 294 28 M236 112 C258 146 282 154 294 156" class="art-dash"/>
      <circle cx="88" cy="92" r="20" class="art-charge-pos"/>
      <circle cx="232" cy="92" r="20" class="art-charge-neg"/>
      <text x="88" y="99" text-anchor="middle" class="art-charge-text">+</text>
      <text x="232" y="99" text-anchor="middle" class="art-charge-text">−</text>`,
    'magnetic-field': `
      <rect x="44" y="28" width="232" height="124" rx="14" class="art-field-box"/>
      <g class="art-guides">
        <path d="M72 48 l10 10 m0-10 l-10 10 M132 48 l10 10 m0-10 l-10 10 M192 48 l10 10 m0-10 l-10 10 M244 48 l10 10 m0-10 l-10 10"/>
        <path d="M72 88 l10 10 m0-10 l-10 10 M132 88 l10 10 m0-10 l-10 10 M192 88 l10 10 m0-10 l-10 10 M244 88 l10 10 m0-10 l-10 10"/>
        <path d="M72 124 l10 10 m0-10 l-10 10 M132 124 l10 10 m0-10 l-10 10 M192 124 l10 10 m0-10 l-10 10 M244 124 l10 10 m0-10 l-10 10"/>
      </g>
      <path d="M24 128 H94 A56 56 0 0 0 150 72" class="art-main"/>
      <circle cx="150" cy="72" r="10" class="art-charge-pos"/>
      <text x="150" y="77" text-anchor="middle" class="art-charge-text small">+</text>
      <line x1="150" y1="62" x2="150" y2="30" class="art-velocity"/>
      <path d="M145 38 L150 28 L155 38" class="art-velocity"/>
      <line x1="140" y1="72" x2="104" y2="72" class="art-vector"/>
      <path d="M112 67 L102 72 L112 77" class="art-vector"/>
      <text x="160" y="42" class="art-label">v</text>
      <text x="108" y="64" class="art-label">F</text>
      <text x="256" y="44" class="art-label">B</text>`,
    lens: `
      <line x1="20" y1="92" x2="300" y2="92" class="art-guides"/>
      <path d="M160 26 Q180 92 160 158 Q140 92 160 26 Z" class="art-main-fill"/>
      <circle cx="106" cy="92" r="3.5" class="art-accent"/>
      <circle cx="214" cy="92" r="3.5" class="art-accent"/>
      <text x="106" y="112" text-anchor="middle" class="art-label faint">F</text>
      <text x="214" y="112" text-anchor="middle" class="art-label faint">F′</text>
      <line x1="56" y1="92" x2="56" y2="48" class="art-velocity"/>
      <path d="M51 56 L56 46 L61 56" class="art-velocity"/>
      <polyline points="56,48 160,48 264,136" class="art-vector"/>
      <line x1="56" y1="48" x2="264" y2="136" class="art-accent-line"/>
      <line x1="264" y1="92" x2="264" y2="136" class="art-main"/>
      <path d="M259 128 L264 138 L269 128" class="art-main"/>`,
    'ideal-gas': `
      <rect x="44" y="40" width="196" height="104" rx="10" class="art-field-box"/>
      <rect x="176" y="44" width="22" height="96" rx="4" class="art-main-fill"/>
      <line x1="198" y1="92" x2="266" y2="92" class="art-main"/>
      <line x1="266" y1="74" x2="266" y2="110" class="art-main"/>
      <line x1="248" y1="62" x2="212" y2="62" class="art-vector"/>
      <path d="M222 56 L210 62 L222 68" class="art-vector"/>
      <text x="252" y="54" class="art-label">p</text>
      <circle cx="78" cy="70" r="6" class="art-accent"/>
      <line x1="78" y1="70" x2="98" y2="58" class="art-velocity"/>
      <circle cx="116" cy="112" r="6" class="art-accent"/>
      <line x1="116" y1="112" x2="138" y2="122" class="art-velocity"/>
      <circle cx="144" cy="74" r="6" class="art-accent"/>
      <line x1="144" y1="74" x2="128" y2="56" class="art-velocity"/>
      <circle cx="84" cy="118" r="6" class="art-accent"/>
      <line x1="84" y1="118" x2="66" y2="106" class="art-velocity"/>
      <text x="110" y="162" text-anchor="middle" class="art-label faint">pV = nRT</text>`
  }[simulation.id] || '<path d="M40 124H280" class="art-ground"/><circle cx="160" cy="88" r="36" class="art-orbit"/><path d="M128 88h64" class="art-main"/>';

  return `<svg class="simulation-illustration" viewBox="0 0 320 180" role="img" aria-label="Minh họa cho ${label}">
    <defs>
      <linearGradient id="art-fill-${simulation.id}" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0%" stop-color="var(--art-fill-start)"/>
        <stop offset="100%" stop-color="var(--art-fill-end)"/>
      </linearGradient>
    </defs>
    ${art.replaceAll('class="art-main-fill"', `fill="url(#art-fill-${simulation.id})" class="art-main-fill"`).replaceAll('class="art-accent-fill"', `fill="var(--art-accent-fill)" class="art-accent-fill"`)}
  </svg>`;
}

function formatGradeRange(items) {
  const grades = [...new Set(items.map(item => item.grade))].sort((a, b) => a - b);
  if (!grades.length) return '';
  return grades.length === 1 ? `Lớp ${grades[0]}` : `Lớp ${grades[0]} – ${grades[grades.length - 1]}`;
}

function renderSimulationCard(simulation, topicTitle) {
  const ready = simulation.status === 'available';
  const badge = ready ? '' : '<span class="status-badge planned">Dự kiến</span>';
  const action = ready
    ? `<a class="simulation-open-link button primary full-width" href="#/simulation/${simulation.id}"><span class="simulation-open-label">Mở mô phỏng</span><span class="simulation-open-arrow" aria-hidden="true">→</span></a>`
    : '<p class="planned-label">Dự kiến phát triển trong các phiên bản tiếp theo</p>';

  return `<article class="simulation-card ${ready ? 'ready' : ''}">
    <div class="simulation-art art-${simulation.category}">${simulationIllustration(simulation)}${ready ? `<img class="simulation-photo" src="/sim-cards/${simulation.id}.webp" width="640" height="360" loading="lazy" decoding="async" alt="">` : ''}${badge}</div>
    <div class="simulation-body">
      <p class="eyebrow">${escapeHtml(topicTitle)} · LỚP ${simulation.grade}</p>
      <h3>${escapeHtml(simulation.title)}</h3>
      <p class="simulation-summary">${escapeHtml(simulation.description)}</p>
      <div class="concepts">${simulation.concepts.map(concept => `<span>${escapeHtml(concept)}</span>`).join('')}</div>
      ${action}
    </div>
  </article>`;
}

export function mount(main, { registry }) {
  let category = 'all';
  try {
    category = sessionStorage.getItem('physicslab.library.category') || 'all';
    sessionStorage.removeItem('physicslab.library.category');
  } catch { /* Optional filter preference. */ }
  const readyCount = summarizeSimulations(registry.all()).available;
  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">HỌC BẰNG THỬ NGHIỆM</p><h1>Thư viện mô phỏng</h1><p>Chạm vào hiện tượng. Nhìn thấy quy luật.</p></div><span class="version-pill">${readyCount} mô phỏng sẵn sàng</span></div><div class="library-toolbar"><label class="search-field">${icon('search')}<input type="search" id="search" placeholder="Tìm hiện tượng, khái niệm…" aria-label="Tìm mô phỏng"></label><label class="grade-filter">Lớp <select id="grade" aria-label="Lọc theo lớp"><option value="all">Tất cả</option><option value="10">10</option><option value="11">11</option><option value="12">12</option></select></label><label class="available-filter"><input id="available" type="checkbox"> Chỉ mô phỏng sẵn sàng</label></div><div class="filter-tabs" role="group" aria-label="Lọc lĩnh vực">${categories.map(c => `<button data-filter="${c.id}" class="filter-tab">${icon(c.icon)}${escapeHtml(c.title)}</button>`).join('')}</div><p class="library-count" role="status" id="result-count"></p><div class="library-groups" id="library-results"></div><p class="scope-note">${readyCount} mô phỏng tương tác đã sẵn sàng, thuộc các lĩnh vực Cơ học, Sóng, Điện từ học, Quang học và Nhiệt học. Các mô phỏng hoạt động dựa trên mô hình Vật lý có kiểm chứng và nêu rõ giả định.</p>`;

  const topicCategories = categories.filter(c => c.id !== 'all');

  function render(animate = true) {
    const normalize = text => text.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
    const query = normalize(main.querySelector('#search').value);
    const grade = main.querySelector('#grade').value;
    const onlyAvailable = main.querySelector('#available').checked;
    const items = registry.all().filter(simulation => (category === 'all' || simulation.category === category)
      && (grade === 'all' || String(simulation.grade) === grade)
      && (!onlyAvailable || simulation.status === 'available')
      && normalize([simulation.title, simulation.description, ...simulation.concepts].join(' ')).includes(query));

    main.querySelectorAll('[data-filter]').forEach(button => {
      const selected = button.dataset.filter === category;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    main.querySelector('#result-count').textContent = `${items.length} kết quả · ${items.filter(simulation => simulation.status === 'available').length} sẵn sàng`;

    const results = main.querySelector('#library-results');
    // Typing re-renders on every keystroke; only filter changes replay the card entrance.
    results.classList.toggle('no-enter', !animate);

    if (!items.length) {
      results.innerHTML = '<div class="empty-state"><h2>Chưa có kết quả phù hợp</h2><p>Thử từ khóa khác hoặc bỏ bớt bộ lọc.</p><button class="button secondary" id="clear-filters">Xóa bộ lọc</button></div>';
      main.querySelector('#clear-filters')?.addEventListener('click', () => {
        category = 'all';
        main.querySelector('#search').value = '';
        main.querySelector('#grade').value = 'all';
        main.querySelector('#available').checked = false;
        render();
      });
      return;
    }

    const groups = topicCategories
      .map(topic => ({ topic, items: items.filter(simulation => simulation.category === topic.id) }))
      .filter(group => group.items.length > 0);

    results.innerHTML = groups.map(({ topic, items: groupItems }) => {
      const gradeLabel = formatGradeRange(groupItems);
      return `<section class="library-topic-group" data-topic="${topic.id}" aria-labelledby="topic-${topic.id}">
        <header class="library-topic-header">
          <div class="library-topic-heading">
            <span class="library-topic-icon" aria-hidden="true">${icon(topic.icon)}</span>
            <h2 id="topic-${topic.id}">${escapeHtml(topic.title)}</h2>
            <span class="library-topic-grade">${escapeHtml(gradeLabel)}</span>
          </div>
          <span class="library-topic-count">${groupItems.length} mô phỏng</span>
        </header>
        <div class="simulation-grid${animate ? '' : ' no-enter'}">${groupItems.map(simulation => renderSimulationCard(simulation, topic.title)).join('')}</div>
      </section>`;
    }).join('');
  }

  main.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => { category = button.dataset.filter; render(); }));
  for (const id of ['search', 'grade', 'available']) main.querySelector(`#${id}`).addEventListener('input', () => render(id !== 'search'));
  render();
}
