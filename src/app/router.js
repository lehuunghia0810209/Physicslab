import { updateNavigation, tintChrome } from './shell.js';
import { escapeHtml } from './icons.js';
import { isLazyModuleLoadFailure } from './chunk-recovery.js';
import { addExperimentGuide } from './experiment-guide.js';
import { installSimulationStudio } from './simulation-studio.js';
import { SIMULATION_STAGE_SELECTORS } from '../core/simulation-stage-layout.js';

// All simulation routes: show the active phenomenon before long explanations and teacher panels.
function promoteSimulationStage(main,id){
  const selector=SIMULATION_STAGE_SELECTORS[id];
  if(!selector)return;
  const stage=main.querySelector(selector);
  if(!stage)return;
  let after=stage;
  for(const selector of ['.simulation-studio-bar','.experiment-guide','.teacher-studio']){
    const section=main.querySelector(selector);
    if(!section)continue;
    if(selector==='.experiment-guide')section.open=false;
    after.insertAdjacentElement('afterend',section);
    after=section;
  }
}

const pages = {
  home: () => import('../pages/home.js'), simulations: () => import('../pages/library.js'),
  learning: () => import('../pages/learning.js'), lab: () => import('../pages/lab.js'), tools: () => import('../pages/tools.js'),
  explorer3d: () => import('../pages/explorer3d.js'), field: () => import('../pages/field.js'), worksheet: () => import('../pages/worksheet.js')
};
export function createRouter(main, context) {
  let dispose = () => {}; let sequence = 0; let current = null;
  let initialRender = true; // on first load keep the natural Tab order (skip link first); focus <main> only after navigation
  async function render() {
    const token = ++sequence;
    dispose(); dispose = () => {}; tintChrome();
    const [route, id] = (location.hash.replace(/^#\/?/, '').split('?')[0] || 'home').split('/');
    // Learning → simulation keeps a way back to the exact lesson the learner came from.
    const returnHash = route === 'simulation' && current?.route === 'learning' && /^[\w-]+$/.test(current.id || '') ? `#/learning/${current.id}` : null;
    current = { route, id };
    const badge = route === 'simulation' ? context.registry.get(id)?.title || 'Mô phỏng' : null;
    updateNavigation(route === 'worksheet' || route === 'explorer3d' ? 'tools' : route, badge);
    main.innerHTML = '<div class="loading" role="status">Đang chuẩn bị không gian khám phá…</div>';
    try {
      let module;
      if (route === 'simulation') module = await context.registry.load(id);
      else if (pages[route]) module = await pages[route]();
      else throw new Error('Trang bạn tìm chưa có trong PhysicsLab.');
      if (token !== sequence) return;
      const result = module.mount(main, context);
      const simulationDispose = typeof result === 'function' ? result : () => {};
      let studioDispose = () => {};
      if (route === 'simulation') { addExperimentGuide(main, id); studioDispose = installSimulationStudio(main, id, context, { returnHash }); promoteSimulationStage(main,id); }
      dispose = () => { studioDispose(); simulationDispose(); };
      document.title = `${route === 'simulation' ? badge || 'Mô phỏng' : document.querySelector('[data-nav].active span')?.textContent || 'PhysicsLab'} · PhysicsLab | EduLab`;
      window.scrollTo({ top: 0, behavior: 'instant' }); if (!initialRender) main.focus({ preventScroll: true }); initialRender = false;
    } catch (error) {
      if (token !== sequence) return;
      if (isLazyModuleLoadFailure(error)) {
        // A tab may still reference chunks from an older Cloudflare deployment.
        // Never clear site data: notes and measured results live in localStorage.
        main.innerHTML = '<div class="empty-state"><h1>PhysicsLab cần tải phiên bản mới</h1>'
          + '<p>Một phần của website đã thay đổi sau lần cập nhật. Hãy kết nối Internet rồi tải lại để tiếp tục.</p>'
          + '<button type="button" class="button primary" data-reload-chunks>Cập nhật và thử lại</button>'
          + '<a class="button" href="#/home">Về Tổng quan</a></div>';
        main.querySelector('[data-reload-chunks]')?.addEventListener('click', () => {
          window.dispatchEvent(new Event('physicslab:before-update'));
          // PhysicsLab is online-only: a reload fetches the newest HTML/chunk hashes.
          window.location.reload();
        }, { once: true });
      } else {
        main.innerHTML = `<div class="empty-state"><h1>Chưa thể mở trang này</h1><p>${escapeHtml(error?.message || 'Đã xảy ra lỗi không xác định.')}</p><a class="button primary" href="#/home">Về Tổng quan</a></div>`;
      }
    }
  }
  window.addEventListener('hashchange', render);
  return { start: render, navigate(route) { const hash = `#/${route.replace(/^#?\/?/, '')}`; if (location.hash === hash) render(); else location.hash = hash; }, current: () => ({ ...current }) };
}
