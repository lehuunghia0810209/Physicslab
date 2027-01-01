import { icon } from './icons.js';
import { summarizeSimulations } from '../data/simulation-stats.js';
import { SimulationRegistry } from '../data/registry.js';
import { PAPER_LIGHT } from '../data/phenomena.js';
export const navigation = [
  ['home', 'Tổng quan', 'home'], ['simulations', 'Mô phỏng', 'grid'], ['learning', 'Học tập', 'book'], ['lab', 'Thí nghiệm', 'lab'], ['tools', 'Công cụ', 'tools'], ['field', 'Field 3D', 'magnet']
];
export function shell(root) {
  const ready = summarizeSimulations(SimulationRegistry.all()).available;
  root.innerHTML = `<header class="topbar"><div class="topbar-row"><a href="#/home" class="brand" title="PhysicsLab, về Tổng quan"><img src="/brand/physicslab-icon-48.png" width="32" height="32" alt="" decoding="async"><span>PhysicsLab<small>Thuộc hệ sinh thái EduLab</small></span></a>
    <span id="breadcrumb">Tổng quan</span>
    <nav class="mainnav" aria-label="Điều hướng chính">${navigation.map(([id, title, glyph]) => `<a class="nav-link" data-nav="${id}" href="#/${id}">${icon(glyph)}<span>${title}</span>${id === 'simulations' ? `<span class="nav-count">${ready}</span>` : ''}</a>`).join('')}</nav>
    <div class="topbar-right"><button class="quick-search-toggle" id="quick-search-toggle" type="button" aria-label="Tìm nhanh trang và mô phỏng" title="Tìm nhanh trang và mô phỏng, phím Ctrl K">${icon('search')}<span>Tìm</span><kbd>Ctrl K</kbd></button><button id="role-toggle" type="button" class="role-toggle" aria-label="Chuyển chế độ học sinh hoặc giáo viên">HS</button><button id="presentation-toggle" type="button" class="presentation-toggle" aria-pressed="false" title="Trình chiếu mô phỏng" hidden>Trình chiếu</button><button class="theme-toggle" id="theme-toggle" type="button"></button><input type="file" id="progress-import-file" accept="application/json,.json" hidden></div></div></header>
    <main id="main" tabindex="-1"></main>
    <footer class="page-footer"><a class="ecosystem-footer" href="https://edulab-education.pages.dev/" title="Về EduLab Home"><img src="/brand/edulab-logo-96.png" width="20" height="20" alt="" loading="lazy">Thuộc hệ sinh thái EduLab</a><span>Miễn phí cho học sinh và giáo viên</span><span class="local-label">Tiến độ lưu trên thiết bị này</span><span>PhysicsLab v${window.PHYSICSLAB_VERSION || '1.2.0'}</span></footer>`;
  return root.querySelector('#main');
}
/** The sticky lesson contents sit under the top bar, whose height changes with width and presentation mode. */
export function trackTopbarHeight() {
  const bar = document.querySelector('.topbar');
  const sync = () => document.documentElement.style.setProperty('--topbar-h', `${getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight : 0}px`);
  sync(); new ResizeObserver(sync).observe(bar);
}

/** The header takes the paper colour of the strand on screen; without one it goes back to enamel. */
export function tintChrome(strand = null) {
  const { dataset } = document.querySelector('.topbar');
  if (strand) { dataset.paper = strand; dataset.light = PAPER_LIGHT[strand]; } else { delete dataset.paper; delete dataset.light; }
}

export function updateNavigation(route, label = null) {
  const selected = route === 'simulation' ? 'simulations' : route;
  document.querySelectorAll('[data-nav]').forEach(el => {
    const active = el.dataset.nav === selected; el.classList.toggle('active', active);
    if (active) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  });
  document.querySelector('#breadcrumb').textContent = route === 'simulation' ? (label || 'Mô phỏng / Cơ học') : navigation.find(n => n[0] === selected)?.[1] || 'PhysicsLab';
}
