import { icon, escapeHtml } from '../app/icons.js';
import { lessons } from '../data/curriculum.js';
import { summarizeDashboardLearning } from '../data/dashboard-stats.js';
import { summarizeSimulations } from '../data/simulation-stats.js';
import { SIMULATION_QUESTIONS, LAB_QUESTIONS, cutout, paper } from '../data/phenomena.js';
import { LAB_EXPERIMENTS } from '../core/lab-experiments.js';
import { homeBench, mountHomeBench } from './home-bench.js';
import '../styles/home.css';

// A wall of phenomena that the first screen does not show. `wide` tiles carry the instruments that need the room.
const WALL = [['sim', 'momentum-collision', 'wide'], ['lab', 'electromagnetic-induction'], ['sim', 'simple-pendulum'], ['lab', 'archimedes'], ['sim', 'ideal-gas'], ['sim', 'electric-circuits', 'wide']];
const ROOMS = [['dipole', 'Điện trường', 'Kéo điện tích, đường sức uốn theo tay'], ['solenoid', 'Từ trường', 'Đưa đầu dò vào lòng ống dây'], ['helix', 'Hạt tích điện', 'Phóng hạt và nhìn nó bay xoắn ốc']];
const CLASSES = [[10, 'Động học, lực, năng lượng, động lượng'], [11, 'Dao động, sóng, điện trường, mạch điện'], [12, 'Nhiệt, khí lí tưởng, từ trường, hạt nhân']];
// Rows of a real Hooke bench reading: F = k·Δl with the soft spring of the Laboratory (25 N/m).
const SHEET = [0.1, 0.2, 0.3, 0.4].map(mass => [mass, mass * 9.8, mass * 9.8 / 25]);
const fixed = (value, digits) => value.toFixed(digits).replace('.', ',');
const when = at => new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(at);

export function mount(main, { progress, registry }) {
  const data = progress.get();
  const simulations = summarizeSimulations(registry.all(), data.visited);
  const learning = summarizeDashboardLearning(lessons, data);
  const step = learning.next?.completed || 0, returning = step || simulations.visited || data.activity.length;
  const tile = ([kind, id, size = '']) => { const { strand, question } = (kind === 'lab' ? LAB_QUESTIONS : SIMULATION_QUESTIONS)[id]; return `<a class="tile ${size}" ${paper(strand)} href="#/${kind === 'lab' ? 'lab' : 'simulation'}/${id}"><strong>${question}</strong>${cutout(kind, id)}</a>`; };
  main.innerHTML = `${homeBench()}
    ${returning ? `<section class="home-resume" aria-label="Tiếp tục"><a class="continue-card" href="#/learning"><span class="subtle">Học tiếp, lớp ${learning.next?.grade || 10}</span><strong>${learning.next?.title || 'Khám phá Vật lí'}</strong>
        <span class="step-scale" style="--step:${step}" role="img" aria-label="Đã xong ${step} trong 4 bước"></span><span class="step-names"><span>Dự đoán</span><span>Thử nghiệm</span><span>Đo</span><span>Giải thích</span></span></a>
      ${data.activity.length ? `<div class="activity"><h2>Gần đây</h2><ol>${data.activity.slice(0, 3).map(a => `<li><span>${escapeHtml(a.label)}</span><time>${when(a.at)}</time></li>`).join('')}</ol></div>` : ''}</section>` : ''}
    <section class="home-wall"><div class="section-heading"><h2>Còn nhiều câu hỏi khác, mỗi câu một cái bàn</h2><a href="#/simulations">Xem ${simulations.available} mô phỏng ${icon('arrow')}</a></div>
      <div class="tiles">${WALL.map(tile).join('')}</div></section>
    <section class="home-field" ${paper('magnetism')} aria-labelledby="home-field-title"><div class="home-field-copy"><h2 id="home-field-title">PhysicsLab Field: nhìn thấy trường</h2><p>Điện trường và từ trường không nhìn được bằng mắt. Ở đây chúng hiện thành đường sức trong không gian ba chiều, kèm đầu dò và đồng hồ để đo.</p><a class="button primary" href="#/field">Vào Field</a></div>
      <div class="home-rooms">${ROOMS.map(([id, title, note]) => `<a class="room" href="#/field/${id}"><img src="/cutouts/field-${id === 'helix' ? 'hero' : id}.webp" width="1120" height="630" alt="" loading="lazy" decoding="async"><strong>${title}</strong><span>${note}</span></a>`).join('')}</div></section>
    <section class="home-lab"><div class="home-lab-bench">${cutout('lab', 'hooke-law')}</div>
      <div class="home-lab-sheet"><h2>Đo thật, ghi thật</h2><p>${LAB_EXPERIMENTS.length} thí nghiệm theo chương trình. Bạn đổi điều kiện, đọc thước và đồng hồ, ghi vào phiếu rồi tự rút ra quy luật.</p>
        <table><caption>Ví dụ: treo quả cân vào lò xo 25 N/m</caption><thead><tr><th scope="col"><var>m</var> (kg)</th><th scope="col"><var>F</var> (N)</th><th scope="col">Δ<var>l</var> (m)</th></tr></thead><tbody>${SHEET.map(([m, F, x]) => `<tr><td>${fixed(m, 1)}</td><td>${fixed(F, 2)}</td><td>${fixed(x, 3)}</td></tr>`).join('')}</tbody></table>
        <a class="button primary" href="#/lab">Vào phòng thí nghiệm</a></div></section>
    <section class="home-classes" aria-labelledby="home-classes-title"><div class="section-heading"><h2 id="home-classes-title">Học theo lớp của bạn</h2><a href="#/learning/revision">Ôn tập và kiểm tra ${icon('arrow')}</a></div>
      <div class="classes">${CLASSES.map(([grade, topics]) => `<a href="#/learning?grade=${grade}" data-grade="${grade}"><b>${grade}</b><span>${topics}</span></a>`).join('')}</div>
      <p class="home-teacher">Miễn phí cho mọi học sinh và giáo viên. Thầy cô có thể <a href="#/worksheet">soạn phiếu học tập</a>, hoặc mở một mô phỏng rồi bấm <strong>Trình chiếu</strong> để chữ và số đủ lớn cho cả lớp.</p></section>
    <section class="site-faq" aria-label="Câu hỏi thường gặp"><h2>Câu hỏi thường gặp</h2><div><details><summary>PhysicsLab có bám chương trình Vật lí THPT Việt Nam không?</summary><p>Danh mục học theo các mạch kiến thức GDPT 2018 lớp 10–12. Đây là phân loại theo chủ đề, không tương đương toàn bộ số bài của từng bộ sách; những chủ đề chưa đủ mô phỏng sẽ được đánh dấu rõ.</p></details><details><summary>Thí nghiệm ảo có thay thế hoàn toàn thí nghiệm thật không?</summary><p>Không. Các mô hình giúp dự đoán và quan sát quy luật trong phạm vi giả định công bố; kết quả cần kết hợp thí nghiệm thực, sai số thiết bị và an toàn phòng thí nghiệm.</p></details><details><summary>Dữ liệu thí nghiệm của tôi được lưu ở đâu?</summary><p>Tiến độ và nhiều bản ghi thí nghiệm được lưu cục bộ trong trình duyệt, không có tài khoản dùng chung. Nên xuất bản sao JSON hoặc CSV để tránh mất dữ liệu khi xóa bộ nhớ trình duyệt.</p></details><details><summary>Tôi có cần tài khoản để sử dụng PhysicsLab không?</summary><p>Không. Bạn có thể mở các bài học, mô phỏng và phòng thí nghiệm trực tiếp. Tiến độ học tập được lưu trên trình duyệt của thiết bị đang dùng.</p></details></div></section>`;
  // PhysicsLab is free to use. No pricing tiers, billing cycles or subscriptions.
  main.querySelector('.continue-card')?.addEventListener('click', () => {
    if (learning.next?.id) progress.session('learning-active', { setup: { lessonId: learning.next.id } });
  });
  return mountHomeBench(main);
}
