import { cardPicture, icon, escapeHtml } from '../app/icons.js';
import { categories, lessons } from '../data/curriculum.js';
import { summarizeDashboardLearning } from '../data/dashboard-stats.js';
import { summarizeSimulations } from '../data/simulation-stats.js';
import { heroScene, mountHeroSpring, HERO_PERIOD } from './home-hero.js';
import '../styles/home.css';

const FIELD_PICTURE = { mechanics: 'inclined-plane', waves: 'spring-oscillation', electricity: 'electric-circuits', magnetism: 'magnetic-field', optics: 'lens', thermal: 'ideal-gas' };
const FIELD_NOTE = {
  mechanics: 'Lực, chuyển động, năng lượng, động lượng', waves: 'Con lắc lò xo, sóng dừng, giao thoa', electricity: 'Điện trường, mạch điện, định luật Ôm',
  magnetism: 'Lực từ, cảm ứng điện từ', optics: 'Ảnh qua thấu kính hội tụ', thermal: 'Khí lí tưởng, nội năng'
};
const when = at => new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(at);

export function mount(main, { progress, registry }) {
  const data = progress.get();
  const simulations = summarizeSimulations(registry.all(), data.visited);
  const learning = summarizeDashboardLearning(lessons, data);
  const step = learning.next?.completed || 0;
  main.innerHTML = `<section class="home-field"><a class="home-field-picture" href="#/field/helix" aria-label="Mở cảnh hạt bay theo quỹ đạo xoắn ốc"><img class="hero-light" src="/field/home-light.webp" width="2200" height="1000" alt="Hạt mang điện bay theo đường xoắn ốc giữa hai cuộn dây" fetchpriority="high"><img class="hero-dark" src="/field/home-dark.webp" width="2200" height="1000" alt="" loading="lazy"></a>
      <div class="hero-copy"><h1>PhysicsLab Field</h1><p>Phòng thí nghiệm điện từ ba chiều. Đặt điện tích, đo cảm ứng từ, phóng hạt và xem nó bay theo đúng phương trình chuyển động.</p>
        <div class="hero-actions"><a class="button primary" href="#/field">Mở Field</a><a class="button" href="#/learning">Học theo bài</a></div>
        <ul class="field-rooms"><li><a href="#/field/dipole">Điện trường</a><span>kéo điện tích, đo <var>E</var> và <var>V</var></span></li><li><a href="#/field/magnet">Từ trường</a><span>nam châm, dây dẫn, ống dây</span></li><li><a href="#/field/circle">Hạt tích điện</a><span>đổi dấu, đổi tốc độ, so hai đường bay</span></li></ul></div>
    </section>
    <section class="home-resume" aria-label="Tiếp tục">
      <a class="continue-card" href="#/learning"><span class="subtle">${step || simulations.visited ? 'Học tiếp' : 'Bài khám phá đầu tiên'} · lớp ${learning.next?.grade || 10}</span><strong>${learning.next?.title || 'Khám phá Vật lí'}</strong>
        <span class="step-scale" style="--step:${step}" role="img" aria-label="Đã xong ${step} trong 4 bước"></span><span class="step-names"><span>Dự đoán</span><span>Thử nghiệm</span><span>Đo</span><span>Giải thích</span></span></a>
      <div class="activity"><h2>Gần đây</h2>${data.activity.length ? `<ol>${data.activity.slice(0, 3).map(a => `<li><span>${escapeHtml(a.label)}</span><time>${when(a.at)}</time></li>`).join('')}</ol>` : '<p>Chưa có hoạt động nào trên thiết bị này. Mở một mô phỏng hoặc thí nghiệm, lần sau bạn sẽ thấy lại ở đây.</p>'}</div>
    </section>
    <section class="home-hero">${heroScene()}
      <div class="hero-copy"><h2>Phòng thí nghiệm Vật lí THPT trên trình duyệt</h2><p>Kéo, thả, đo và ghi số liệu như trên bàn thực hành, rồi đối chiếu với công thức trong bài. Miễn phí cho mọi học sinh và giáo viên.</p>
        <div class="hero-actions"><a class="button primary" href="#/lab">Vào phòng thí nghiệm</a><a class="button secondary" href="#/lab/wave-interference">Xem giao thoa trên bể nước</a></div></div>
      <div class="hero-formula"><strong><var>T</var> = 2π√(<var>m</var>/<var>k</var>) = ${HERO_PERIOD.toFixed(2).replace('.', ',')} s</strong><span>Kéo quả nặng xuống rồi thả. Kéo mạnh hay nhẹ, chu kì vẫn vậy.</span></div>
    </section>
    <section class="home-fields"><div class="section-heading"><h2>${simulations.available} mô phỏng theo sáu mạch kiến thức</h2><a href="#/simulations">Xem tất cả ${icon('arrow')}</a></div>
      <div class="category-grid">${categories.slice(1).map(c => `<a class="category-card" href="#/simulations" data-category="${c.id}">${cardPicture(`/sim-cards/${FIELD_PICTURE[c.id]}`)}<h3>${c.title}</h3><p>${FIELD_NOTE[c.id]}</p><span class="subtle">${simulations.byCategory[c.id] || 0} mô phỏng · lớp ${c.grade}</span></a>`).join('')}</div></section>
    <section class="site-faq" aria-label="Câu hỏi thường gặp"><h2>Câu hỏi thường gặp</h2><div><h2>Câu hỏi thường gặp</h2><details><summary>PhysicsLab có bám chương trình Vật lí THPT Việt Nam không?</summary><p>Danh mục học theo các mạch kiến thức GDPT 2018 lớp 10–12. Đây là phân loại theo chủ đề, không tương đương toàn bộ số bài của từng bộ sách; những chủ đề chưa đủ mô phỏng sẽ được đánh dấu rõ.</p></details><details><summary>Thí nghiệm ảo có thay thế hoàn toàn thí nghiệm thật không?</summary><p>Không. Các mô hình giúp dự đoán và quan sát quy luật trong phạm vi giả định công bố; kết quả cần kết hợp thí nghiệm thực, sai số thiết bị và an toàn phòng thí nghiệm.</p></details><details><summary>Dữ liệu thí nghiệm của tôi được lưu ở đâu?</summary><p>Tiến độ và nhiều bản ghi thí nghiệm được lưu cục bộ trong trình duyệt, không có tài khoản dùng chung. Nên xuất bản sao JSON hoặc CSV để tránh mất dữ liệu khi xóa bộ nhớ trình duyệt.</p></details><details><summary>Tôi có cần tài khoản để sử dụng PhysicsLab không?</summary><p>Không. Bạn có thể mở các bài học, mô phỏng và phòng thí nghiệm trực tiếp. Tiến độ học tập được lưu trên trình duyệt của thiết bị đang dùng.</p></details></div></section>`;
  // PhysicsLab is free to use. No pricing tiers, billing cycles or subscriptions.
  const stopSpring = mountHeroSpring(main);
  main.querySelector('.continue-card')?.addEventListener('click', () => {
    if (learning.next?.id) progress.session('learning-active', { setup: { lessonId: learning.next.id } });
  });
  main.querySelectorAll('[data-category]').forEach(a => a.addEventListener('click', () => { try { sessionStorage.setItem('physicslab.library.category', a.dataset.category); } catch { /* Navigation still works when storage is blocked. */ } }));
  return stopSpring;
}
