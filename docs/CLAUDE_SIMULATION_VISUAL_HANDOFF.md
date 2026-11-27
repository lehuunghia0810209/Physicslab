# Claude Code — PhysicsLab Visual Handoff

PVE foundation đã được harden ngày 2026-11-23. Claude tiếp tục high-fidelity graphics trên engine hiện có; không xây engine, storage hay Timeline thứ hai.

## 1. Bắt đầu trong 10 phút

1. Đọc `AGENTS.md`, `docs/AI_PROJECT_CONTEXT.md`, tài liệu Architecture và Migration.
2. Chọn route từ `src/data/registry.js`; đọc model trong `src/core/**` và test vật lí tương ứng.
3. Dùng Newton, Wave hoặc Optics làm reference gần nhất.
4. Giữ state SI, selector/id đang dùng, lazy import và cleanup contract.
5. Chạy targeted test trước, `npm run check:release` trước bàn giao.

## 2. Engine overview và API inventory

| API | Mục đích | Lưu ý |
| --- | --- | --- |
| `new VisualScene(options)` | Scene owner/lifecycle | root + id bắt buộc |
| `.mount(initialState)` | discover layers, listener/observer, resize/render đầu | idempotent trước destroy |
| `.attach/.detach(layer,node)` | node động | layer phải thuộc `PVE_LAYERS` |
| `.renderFrame(time,state)` | external clock | cách dùng chuẩn với Timeline |
| `.play/pause/resume/seek/step/reset` | internal clock | không dùng song song Timeline |
| `.resize(rect)` | responsive/DPR callback | gọi tự động lúc mount/ResizeObserver |
| `.setLayerVisibility()` | Teacher overlays | nhớ trạng thái cho node attach sau |
| `.setLayerUpdater()` | update riêng một layer | bỏ qua khi layer hidden |
| `.highlight/.select/.hitTest` | teaching/selection/event routing | hitTest chỉ trong scene |
| `.registerCleanup(fn)` | drag/subscription/resource cleanup | chạy reverse order |
| `.destroy()` | route disposal | idempotent |
| `createCoordinateSpace()` | world/scene/screen transforms | finite-only, flipY |
| `configureHiDPICanvas()` | canvas backing store | DPR cap 4 |
| `bindDragHandle()` | scalar drag + keyboard/ARIA | grab offset, capture/cancel |
| `createSceneGuide()` | highlight + evidence check | không tự ghi storage |
| `vectorArrowGeometry()` | pure vector geometry | physics +y upward |
| `VectorRenderer` | reusable stable SVG arrows | có `.destroy()` |

## 3. Three working references

### Newton — HTML/CSS + external Timeline + shared scalar drag

File: `src/simulations/newton/index.js`.

```js
const scene = new VisualScene({ root: stage, id: 'newton', duration: model.duration }).mount();
context.visualScene = scene;

function frame(time) {
  const state = model.at(time);
  scene.duration = model.duration;
  scene.renderFrame(time, state);
  // DOM, graph và readout đều dùng cùng state này.
}

scene.registerCleanup(bindDragHandle(handle, {
  axis: 'x', min: -80, max: 80, step: 1,
  getValue: () => params.force,
  setValue: setForce,
  span: () => Math.max(240, stage.getBoundingClientRect().width) * 160 / 180,
  pause: () => timeline.pause(),
  commit: persist,
  signal: abort.signal
}));
```

Pattern cần lấy: state model duy nhất, external clock, shared scalar drag, pointer cleanup, semantic vector/measurement/interaction layers.

### Wave — SVG CTM + 2D/domain-specific drag

File: `src/simulations/waves/index.js`.

Wave dùng `getScreenCTM().inverse()` vì source/probe cần scene coordinate và mobile scale chuyên biệt. PVE sở hữu lifecycle/layers; Timeline sở hữu time. Pointer up/cancel/lost capture đều kết thúc gesture, release capture và persist đúng lúc. Không ép loại interaction này vào scalar helper.

Pattern cần lấy: SVG CTM, large hit target, `holdTouchOnHandles()`, external clock, source/probe/model đồng bộ, overlay không chặn handle.

### Optics — SVG apparatus/rays + static geometry boundary

File: `src/simulations/optics/index.js`; geometry: `src/core/optical-scene-geometry.js`.

Model giữ `f`, `dₒ`, `dᵢ` SI; renderer dùng scale riêng. Real/virtual/infinity semantics nằm trong core geometry, không nằm trong PVE. Scene layers tách background/environment/vectors/apparatus/measurements/annotations/interaction. ResizeObserver chỉ thay hit radius; drag không đổi camera scale.

Pattern cần lấy: domain geometry tách khỏi view, clipping, movable screen/focus/object, accessible keyboard parity, cleanup observer/capture.

## 4. Renderer lifecycle checklist

- Tạo model từ control đã validate.
- Tạo renderer/static apparatus một lần.
- Mount `VisualScene`; set `context.visualScene`.
- Một frame lấy đúng một model state rồi cập nhật scene, graph, readout.
- Resize chỉ tính viewport/hit target/cache; không đổi physics.
- Parameter edit reset/seek qua Timeline hiện có.
- Route disposal: abort listeners, unsubscribe, destroy Timeline, renderer resources, scene, clear context.
- WebGL nếu dùng sau này phải dispose geometry/material/texture/context và có mobile fallback.

## 5. Coordinate, interaction và accessibility rules

- Model/world dùng SI; SVG viewBox/Canvas dùng scene coordinate; pointer dùng client CSS pixels.
- Dùng `createCoordinateSpace({world, viewport, screen, flipY:true})` cho affine mapping.
- Dùng SVG CTM inverse khi preserveAspectRatio/CSS transform cần browser matrix thật.
- Giữ grab offset. Không đặt tâm vật bằng pointerdown.
- Một active pointer; pointer thứ hai bị bỏ qua. Release capture ở up/cancel/cleanup.
- Scalar handle: `bindDragHandle()`. 2D/vector/domain gesture: giữ implementation chuyên biệt nhưng theo lifecycle contract.
- Handle có role/label/min/max/now/text, keyboard, focus ring và hit target ≥44 px.
- Chỉ `preventDefault` trên active handle; page vẫn cuộn dọc ngoài handle.
- Không transition position/transform của vật đang drag.

## 6. Layers và scientific conventions

Thứ tự: background → environment → apparatus → objects → effects → vectors → measurements → annotations → interaction → teacher.

- Tia/vector/field/measurement không trộn với apparatus.
- Measurement/annotation/teacher overlay mặc định không bắt pointer; thêm `data-pve-interactive` nếu thật sự cần.
- Cảnh báo an toàn hoặc điều kiện mô hình quan trọng không đặt vào layer tùy chọn có thể ẩn.
- Token: `--pve-force`, `--pve-friction`, `--pve-velocity`, `--pve-field`, `--pve-ray`, `--pve-positive`, `--pve-negative`, `--pve-apparatus`, `--pve-grid`, `--pve-measurement`, `--pve-highlight`, `--pve-focus`.
- Light/dark/projector contrast phải dùng token, không hard-code theo một theme.

## 7. Primitives nên tái sử dụng

- Mechanics vectors: `src/engines/vector.js`.
- Graph/cursor/CSV: `src/engines/graph.js`.
- Measurement log: `src/engines/measurements.js`.
- SVG nodes/path: `src/engines/svg.js`.
- Wave physics/profile: `src/core/waves.js`.
- Optical rays/screen: `src/core/optical-scene-geometry.js`.
- Electric field lines: `src/core/electric-field-lines.js`.
- Mobile SVG hit targets: `src/core/svg-touch-target.js`.
- Measurement/Experiment Studio: `src/app/measurement-panel.js` và storage hiện có.

Không tạo primitive chỉ để đủ danh sách. Extract khi có ít nhất hai usage thật và có test hành vi.

## 8. Teacher, Guided Lab và measurement

Teacher focus/presentation đi qua Simulation Studio → `context.visualScene`. Layer vector/measurement đổi visibility; graph/explanation dùng CSS Studio. Không đổi model state hoặc rows.

Guided Lab thật nằm ở `src/core/lab-guide.js` và các Lab pages. Nó chỉ tiến bước khi có equipment/setup/measurement/export evidence đã lưu. `createSceneGuide()` chỉ là visual highlighter cho simulation; nếu nối vào Lab, truyền evidence từ store hiện tại, không tạo key/schema mới và không tự complete từ animation.

## 9. Compatibility snapshot

- PARTIALLY MIGRATED · GOLDEN: Newton, Wave on String, Lens.
- ADAPTER INTEGRATED: Projectile, Inclined, Friction, Work-Energy, Momentum, Oscillation, Circuit, Electric Field, Magnetic Field, Ideal Gas.
- VISUAL REDESIGN PENDING: cả 13 ở các mức khác nhau; “adapter” không phải final graphics.

Chi tiết renderer/model/action theo route nằm trong Migration matrix.

## 10. Performance boundaries

- Một animation clock/scene. Reference có Timeline thì PVE không play.
- Reuse SVG nodes; không rebuild static apparatus trong frame.
- Không thêm particle/field-line density trước khi đo node count/long task.
- Canvas DPR cap 4; clip scene; không đọc layout lặp trong inner loop.
- Build hiện tại: 173 modules, main 71.39 kB raw / 24.45 kB gzip.
- Browser QA xác minh active rAF về 0 sau navigation; unit test mount/destroy 100 lần.
- Perf audit headless: 1× 60.1–60.3 fps, 0 long task; 4× 43.2–59.4 fps, 0 long task. Heap sau GC 1.28 → 4.12 → 4.24 MB tại 0/180/360 route; gần plateau, không phải bằng chứng leak-free.
- Chưa có bằng chứng cần WebGL/Three.js cho 2D routes.

## 11. Detailed visual redesign backlog

1. Newton: nâng vật liệu/floor/force arrow/force decomposition; giữ threshold friction và selectors.
2. Wave: wavelength/amplitude/node/antinode/phase guides dùng state thật; không tạo guide giả trong pulse mode.
3. Optics: apparatus silhouette, ray extension semantics và label collision.
4. Projectile/Inclined: semantic layer migration và PVE ownership đầy đủ.
5. Shared mechanics: migrate một shared renderer cho bốn route, không bốn bản riêng.
6. Electric/Magnetic Field: semantic field/charge/probe layers sau profiling.
7. Ideal Gas: piston/environment/measurement layers, giữ particle/model separation.
8. Circuit: visual materials và semantic workbench boundary, giữ solver/wires/storage.

## 12. Files không được sửa chỉ để đạt graphics

- Công thức trong `src/core/**`.
- Storage keys/schema, `progress.js`, Experiment/Learning stores và backup.
- `src/data/registry.js` lazy loader nếu không thêm/đổi route thật.
- Service-worker retirement/online-only code.
- `physics_extracted/` (không phải source route chạy).
- Browser/unit tests theo hướng nới assertion để che regression.

## 13. Verification commands và trạng thái hiện tại

```text
node --test tests/visual-engine.test.js        # PASS 10/10
npm run check:core                            # PASS 314/314
npm run build                                 # PASS
npm run check:browser                         # PASS
npm run check:online                          # chạy trong release gate
npm run check:release                         # PASS toàn bộ
node scripts/perf-audit.cjs dist pve-phase2  # PASS, số đo tại mục 10
```

Browser coverage: 320/360/390/768/1024/1440/1920, 13 simulations + Home/Library/Lab/Learning/Tools/3D, light/dark, reduced motion, mouse/touch/keyboard, overflow, target size, runtime/console/network, animation cleanup.

## 14. Quality acceptance criteria

- Physics/readout/graph/measurement cùng model state.
- Không NaN/Infinity, không fake measurement/evidence.
- Pointer không jump; keyboard parity; no page-scroll conflict.
- Route đi/đến không còn RAF/listener/observer/pointer capture.
- Light/dark/reduced motion và 320–1920 px đạt browser gate.
- Không đổi storage/SW/dynamic loader ngoài phạm vi.
- Targeted tests + build + browser + online đều PASS.
- Tài liệu Migration cập nhật đúng trạng thái, không gọi adapter là fully migrated.

## 15. Known limitations

- Firefox, screen reader và thiết bị cảm ứng thật chưa chạy.
- Không có heap proof dài hạn; không tuyên bố memory-leak-free tuyệt đối.
- PVE không tự sinh apparatus/field/ray theo domain.
- Three.js dependency có sẵn nhưng PVE không dùng; không thêm WebGL nếu chưa có use case đo được.
- High-fidelity redesign của 13 scene vẫn là công việc đồ họa tiếp theo.
