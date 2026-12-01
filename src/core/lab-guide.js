/** Guided Lab: each step is checked from real workbench state, never from clicks alone. */
export const LAB_GUIDE_STEPS = Object.freeze([
  { id: 'equipment', title: 'Chuẩn bị dụng cụ', hint: 'Mở “Danh mục dụng cụ” hoặc phần độ chia để biết mỗi đại lượng được đo bằng gì.' },
  { id: 'adjust', title: 'Điều chỉnh điều kiện', hint: 'Kéo dụng cụ trên bàn hoặc đổi một thông số để tạo điều kiện thí nghiệm của bạn.' },
  { id: 'measure', title: 'Ghi phép đo đầu tiên', hint: 'Nhấn “Ghi phép đo” để lưu số đo kèm độ không đảm bảo của dụng cụ.' },
  { id: 'vary', title: 'Đo ở ít nhất 3 giá trị khác nhau', hint: 'Thay đổi biến độc lập rồi ghi thêm; cần 3 giá trị x khác nhau để đồ thị có ý nghĩa.' },
  { id: 'analyze', title: 'Phân tích và lưu kết quả', hint: 'Xem đồ thị, rồi xuất CSV hoặc tải báo cáo để ghi kết luận vào sổ tay.' }
]);

/** @param {{equipmentReviewed:boolean, setupChanged:boolean, rows:Array<{readings:{measuredX:number}}>, exported:boolean}} state */
export function guidedLabProgress({ equipmentReviewed = false, setupChanged = false, rows = [], exported = false } = {}) {
  const distinctX = new Set(rows.map(row => row?.readings?.measuredX).filter(Number.isFinite)).size;
  const done = {
    equipment: Boolean(equipmentReviewed),
    adjust: Boolean(setupChanged) || rows.length > 0,
    measure: rows.length > 0,
    vary: distinctX >= 3,
    analyze: distinctX >= 3 && Boolean(exported)
  };
  const steps = LAB_GUIDE_STEPS.map(step => ({ ...step, done: done[step.id] }));
  const current = steps.findIndex(step => !step.done);
  return { steps, current, complete: current === -1, distinctX };
}

const distinct = values => new Set(values.filter(Number.isFinite)).size;
function rail(stepDefs, done) {
  const steps = stepDefs.map(step => ({ ...step, done: Boolean(done[step.id]) }));
  const current = steps.findIndex(step => !step.done);
  return { steps, current, complete: current === -1 };
}

/** Hooke: rows are the persisted, calibrated measurements of `hooke-lab`. */
export function hookeGuideProgress({ mass = 0, rows = [], exported = false } = {}) {
  const valid = rows.filter(row => Number.isFinite(row?.mass) && row.mass > 0 && Number.isFinite(row?.extension));
  const bySpring = new Map();
  for (const row of valid) bySpring.set(row.springId, [...(bySpring.get(row.springId) || []), row.mass]);
  const vary = [...bySpring.values()].some(masses => distinct(masses) >= 3);
  return rail([
    { id: 'attach', title: 'Treo quả cân', hint: 'Kéo quả cân từ khay vào giá treo (hoặc nhấn để thêm).' },
    { id: 'measure', title: 'Ghi số đo khi cân bằng', hint: 'Chờ lò xo đứng yên rồi nhấn “Ghi phép đo”: lực kế và thước được đọc theo độ chia.' },
    { id: 'vary', title: 'Đo với 3 khối lượng khác nhau', hint: 'Thêm hoặc bớt quả cân, chờ cân bằng và ghi tiếp; cùng một lò xo.' },
    { id: 'analyze', title: 'Phân tích độ cứng k', hint: 'Xem đồ thị F–Δℓ và xuất CSV để ghi kết luận về độ cứng k.' }
  ], { attach: mass > 0 || valid.length > 0, measure: valid.length > 0, vary, analyze: vary && exported });
}

/** DC circuit: `samples` are recorded meter readings; only closed circuits count as measurements. */
export function circuitGuideProgress({ components = [], status = '', samples = [], exported = false } = {}) {
  const closed = samples.filter(sample => sample?.status === 'Kín' && Number.isFinite(sample.current));
  const vary = distinct(closed.map(sample => Math.round(sample.current * 1e6) / 1e6)) >= 3;
  const hasSource = components.some(part => part?.type === 'battery');
  return rail([
    { id: 'build', title: 'Lắp nguồn và tải', hint: 'Kéo pin và ít nhất một linh kiện tiêu thụ lên bàn.' },
    { id: 'close', title: 'Nối kín mạch', hint: 'Nối các đầu tròn để dòng điện chạy trong mạch kín (không đoản mạch).' },
    { id: 'measure', title: 'Ghi số đo mạch kín', hint: 'Nhấn “＋ Ghi phép đo” khi mạch đang kín để lưu U, I, P.' },
    { id: 'vary', title: 'Đo ở 3 dòng điện khác nhau', hint: 'Đổi điện áp nguồn hoặc điện trở rồi ghi tiếp.' },
    { id: 'analyze', title: 'Xuất dữ liệu', hint: 'Xuất CSV để vẽ I theo U và kết luận về định luật Ohm.' }
  ], { build: hasSource && components.length >= 2, close: status === 'running' || closed.length > 0, measure: closed.length > 0, vary, analyze: vary && exported });
}

/** Ideal gas: rows are Experiment Studio samples copied from the gas model. */
export function gasGuideProgress({ setupChanged = false, rows = [], exported = false } = {}) {
  const valid = rows.filter(row => Number.isFinite(row?.pressure) && Number.isFinite(row?.volume));
  const states = distinct(valid.map(row => Math.round(row.pressure * 1e3) / 1e3));
  return rail([
    { id: 'process', title: 'Chọn quá trình và điều kiện', hint: 'Chọn quá trình nhiệt, kéo piston hoặc đổi nhiệt độ cuối.' },
    { id: 'measure', title: 'Ghi trạng thái khí', hint: 'Chạy hoặc tua quá trình, rồi nhấn “Ghi phép đo” để lưu P, V, T.' },
    { id: 'vary', title: 'Ghi 3 trạng thái khác nhau', hint: 'Tua đến các thời điểm khác nhau của quá trình và ghi tiếp.' },
    { id: 'analyze', title: 'Xuất dữ liệu p–V', hint: 'Xuất CSV để kiểm tra pV = nRT và dấu của A, Q (ΔU = A + Q).' }
  ], { process: setupChanged || valid.length > 0, measure: valid.length > 0, vary: states >= 3, analyze: states >= 3 && exported });
}
