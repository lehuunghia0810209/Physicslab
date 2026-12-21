/** Guided Lab: three light hints (try, observe, conclude), each checked from real workbench state. Nothing is locked behind them. */
const stepsWith = hints => ['try', 'observe', 'conclude'].map((id, i) => ({ id, title: ['Thử', 'Quan sát', 'Kết luận'][i], hint: hints[i] }));
export const LAB_GUIDE_STEPS = Object.freeze(stepsWith([
  'Kéo dụng cụ trên bàn và xem hiện tượng thay đổi.',
  'Nhấn “Ghi phép đo” ở 3 giá trị khác nhau rồi nhìn đồ thị.',
  'Viết một câu kết luận vào sổ tay (hoặc tải báo cáo).'
]));

/** @param {{setupChanged:boolean, rows:Array<{readings:{measuredX:number}}>, exported:boolean, concluded:boolean}} state */
export function guidedLabProgress({ setupChanged = false, rows = [], exported = false, concluded = false } = {}) {
  const distinctX = new Set(rows.map(row => row?.readings?.measuredX).filter(Number.isFinite)).size;
  return { ...rail(LAB_GUIDE_STEPS, { try: setupChanged || rows.length > 0, observe: distinctX >= 3, conclude: distinctX >= 3 && (exported || concluded) }), distinctX };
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
  return rail(stepsWith([
    'Kéo quả cân vào giá treo (hoặc nhấn để thêm) rồi quan sát lò xo.',
    'Chờ lò xo đứng yên, ghi phép đo với 3 khối lượng trên cùng một lò xo.',
    'Xem đồ thị F–Δℓ để rút ra độ cứng k, rồi xuất dữ liệu.'
  ]), { try: mass > 0 || valid.length > 0, observe: vary, conclude: vary && exported });
}

/** DC circuit: `samples` are recorded meter readings; only closed circuits count as measurements. */
export function circuitGuideProgress({ components = [], status = '', samples = [], exported = false } = {}) {
  const closed = samples.filter(sample => sample?.status === 'Kín' && Number.isFinite(sample.current));
  const vary = distinct(closed.map(sample => Math.round(sample.current * 1e6) / 1e6)) >= 3;
  const built = components.some(part => part?.type === 'battery') && components.length >= 2;
  return rail(stepsWith([
    'Lắp nguồn và tải, nối kín mạch cho dòng điện chạy.',
    'Đổi điện áp hoặc điện trở, ghi phép đo ở 3 dòng điện khác nhau.',
    'So sánh I với U để kiểm tra định luật Ohm, rồi xuất dữ liệu.'
  ]), { try: (built && status === 'running') || closed.length > 0, observe: vary, conclude: vary && exported });
}

/** Ideal gas: rows are Experiment Studio samples copied from the gas model. */
export function gasGuideProgress({ setupChanged = false, rows = [], exported = false } = {}) {
  const valid = rows.filter(row => Number.isFinite(row?.pressure) && Number.isFinite(row?.volume));
  const states = distinct(valid.map(row => Math.round(row.pressure * 1e3) / 1e3));
  return rail(stepsWith([
    'Chọn quá trình nhiệt, kéo piston hoặc đổi nhiệt độ.',
    'Chạy hoặc tua quá trình, ghi 3 trạng thái khác nhau.',
    'Xem p, V, T thay đổi thế nào để kiểm tra pV = nRT, rồi xuất dữ liệu.'
  ]), { try: setupChanged || valid.length > 0, observe: states >= 3, conclude: states >= 3 && exported });
}
