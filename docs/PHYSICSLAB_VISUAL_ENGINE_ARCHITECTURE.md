# PhysicsLab Visual Engine (PVE)

Trạng thái kiểm toán: 2026-11-23. PVE là runtime tăng dần, không thay physics model, `Timeline`, `GraphRenderer`, Measurement/Experiment Studio hay renderer riêng của mô phỏng.

## Trạng thái xác minh

| Hạng mục | Trạng thái | Bằng chứng |
| --- | --- | --- |
| Lifecycle/cleanup | COMPLETE | test mount/destroy 100 lần, observer/cleanup đúng 100 lần; browser route cleanup không còn rAF |
| Semantic layers | COMPLETE | 10 layer có thứ tự, visibility nhớ cho node gắn sau, updater theo layer, attach/detach |
| Coordinate mapping | COMPLETE | world ↔ scene ↔ screen round-trip, flip-Y, finite validation |
| HiDPI Canvas | COMPLETE | backing store/DPR tối đa 4, reset transform, unit test |
| Direct manipulation | COMPLETE cho scalar handle | pointer capture/release, grab offset, one-pointer guard, cancel, keyboard, ARIA, cleanup |
| SVG/HTML/Canvas composition | COMPLETE ở mức nền tảng | semantic DOM/SVG layers, Canvas helper, overlays không chặn pointer mặc định |
| Selection/hit testing | COMPLETE tối thiểu | scene-owned selection và `elementsFromPoint()` theo layer |
| Scientific primitives | PARTIAL có chủ ý | vector SVG ổn định; wave/optics dùng primitives chuyên ngành hiện có; không tạo stub |
| Guided scene | COMPLETE ở mức API | evidence callback, highlight/cleanup; Guided Lab thực tế tiếp tục dùng `lab-guide.js` và storage hiện có |
| Teacher presentation | COMPLETE | focus/presentation, vector/measurement visibility, state/model không đổi |
| Browser/visual QA | PASS | `npm run check:browser`, 13 route, 7 breakpoint, light/dark, touch/keyboard, không runtime/network error |

## Module và ownership

- `src/engines/visual-engine.js`
  - `VisualScene`: mount, attach/detach, update/render, play/pause/resume/seek/step/reset/resize/destroy.
  - `PVE_LAYERS`: background, environment, apparatus, objects, effects, vectors, measurements, annotations, interaction, teacher.
  - `createCoordinateSpace()`: world/physics ↔ scene/viewBox ↔ screen/pointer.
  - `configureHiDPICanvas()`: kích thước CSS/backing store và DPR.
  - `bindDragHandle()`: scalar drag dùng chung.
  - `createSceneGuide()`: highlight theo bước và kiểm tra evidence thật.
- `src/engines/vector.js`
  - `vectorArrowGeometry()`: primitive hình học thuần, trục y Vật lí hướng lên.
  - `VectorRenderer`: giữ ổn định SVG node identity, chỉ cập nhật thuộc tính mỗi frame.
- `src/styles/visual-engine.css`: boundary, overlay pointer policy, focus/drag/selection/presentation.
- `src/styles/tokens.css`: scene/apparatus/grid/vector/ray/field/charge/measurement/highlight cho light/dark.
- `src/app/simulation-studio.js`: bridge Presentation/Teacher và legacy adapter cho route chưa migrate.

## Data flow và clock

```text
validated controls
  → core physics model (SI, source of truth)
  → model.at(time)
  → existing Timeline OR VisualScene internal clock
  → scene.renderFrame(time, state)
  → SVG/Canvas/HTML renderer
  → readout + graph + measurement capture
```

Mô phỏng có `Timeline` phải dùng external clock như Newton/Wave; không gọi `scene.play()`. Internal clock dành cho scene mới chưa có Timeline và luôn chỉ có một scheduled frame. Delta render bị chặn ở 100 ms; physics model vẫn nhận time tuyệt đối và không tích phân từ CSS animation.

## Lifecycle contract

```js
const scene = new VisualScene({ root: stage, id, duration: model.duration }).mount();
context.visualScene = scene;

function frame(time) {
  const state = model.at(time);
  scene.renderFrame(time, state);
  draw(state);
}

return () => {
  timeline.destroy();
  scene.destroy();
  if (context.visualScene === scene) context.visualScene = null;
};
```

`destroy()` idempotent và thực hiện theo thứ tự: cancel frame → abort lifecycle listeners → disconnect ResizeObserver → cleanup đăng ký theo thứ tự ngược → callback destroy → clear selection/layers → đánh dấu `mounted=false`, `disposed=true`.

Route đang drag có thể đăng ký cleanup:

```js
scene.registerCleanup(bindDragHandle(handle, {
  min, max, step, span: () => stage.getBoundingClientRect().width,
  getValue: () => params.force,
  setValue: setForce,
  pause: () => timeline.pause(),
  commit: persist,
  signal: abort.signal
}));
```

## Layer contract

DOM/SVG node khai báo `data-pve-layer`. PVE ghi `data-pve-layer-order` và `--pve-layer-order`; renderer vẫn giữ DOM order hợp lệ cho SVG. Measurement, annotation và teacher overlays mặc định `pointer-events:none`; phần tử thực sự tương tác phải có `data-pve-interactive`. Interaction layer dùng `touch-action:none`; SVG mobile hiện có vẫn dùng thêm `holdTouchOnHandles()` để Chromium không chặn cuộn cả trang.

`setLayerVisibility()` giữ trạng thái cho cả node hiện tại và node attach sau. `setLayerUpdater()` chỉ chạy updater của layer đang visible. `hitTest()` chỉ trả target thuộc scene và thuộc layer cho phép.

## Coordinate rules

- `world`: đơn vị Vật lí/SI.
- `viewport`: SVG viewBox hoặc logical Canvas scene.
- `screen`: CSS pixel từ `getBoundingClientRect()`.
- `pointer`: `clientX/clientY`, tức cùng hệ với screen; scroll trang không cần cộng lại.
- `flipY:true`: world +y hướng lên, screen +y hướng xuống.
- Mọi box phải hữu hạn và có width/height dương; mọi điểm NaN/Infinity bị từ chối.
- Drag dùng delta từ điểm grab và giá trị ban đầu nên không nhảy tay nắm khi chạm lệch tâm.

## Scientific graphics hiện dùng thật

| Primitive | Implementation | Usage |
| --- | --- | --- |
| Vector arrow | `vectorArrowGeometry`, `VectorRenderer` | Projectile velocity/components; sẵn sàng cho force/field |
| Wave profile/probe | `waves.js`, SVG path + probe guides | Wave on String |
| Optical rays/focus/screen | `optical-scene-geometry.js` | Lens real/virtual/infinity semantics |
| Measurement/CSV | `MeasurementSystem`, `mountMeasurementPanel` | Newton, Optics và các route có panel |
| Graph/cursor | `GraphRenderer` | reference scenes và legacy scenes |

Không có apparatus generator hoặc field-line DSL chung. Chỉ trích xuất primitive khi ít nhất hai scene có cùng semantics; không nhân bản `field-lines.js`, ray geometry hoặc model formula vào PVE.

## Presentation và classroom

Simulation Studio gọi `setPresentationMode()`; Teacher Studio gọi `setLayerVisibility('vectors'|'measurements')`. Graph/explanation tiếp tục do CSS Studio quản lý. Thao tác này chỉ đổi presentation, không đổi model, time, measurement rows hoặc storage. Guided/Free Lab, Notebook, CSV và evidence tiếp tục dùng `src/core/lab-guide.js`, `progress.js`, `experiment-store.js`; PVE không tạo storage song song.

## Performance boundaries và kết quả

- SVG vector reuse node, không `replaceChildren()` mỗi frame.
- Static apparatus giữ nguyên; reference render chỉ cập nhật thuộc tính/markup động cần thiết.
- Canvas DPR giới hạn 4 để tránh backing store quá lớn.
- Browser QA xác minh animation route tạo frame và về 0 active rAF sau navigation.
- Node test xác minh 100 mount/destroy: 100 observer disconnect và 100 cleanup.
- Build hiện tại: 173 modules; main JS 71.39 kB raw / 24.45 kB gzip; Learning và Lab vẫn là hai chunk lớn nhất.
- `perf-audit` cùng máy/headless: 1× đạt 60.1–60.3 fps, 0 long task; 4× đạt 43.2–59.4 fps, 0 long task. Ideal Gas/Magnetic/Projectile đạt 92.8–100.7% busy ở 4×, là ứng viên profile trước khi tăng hiệu ứng.
- Heap sau GC: 1.28 MB lúc đầu, 4.12 MB sau 180 route, 4.24 MB sau 360 route; xu hướng vòng hai gần plateau nhưng không đủ để tuyên bố memory-leak-free.

## Verification

```text
node --test tests/visual-engine.test.js
npm run check:core
npm run build
npm run check:browser
npm run check:release
node scripts/perf-audit.cjs dist pve-phase2
```

`tests/visual-engine.test.js` kiểm tra round-trip, invalid coordinates, grab offset, multi-pointer guard, pointer cancellation, release/cleanup, HiDPI, vector geometry, layer updater/visibility, single RAF, 100 lifecycle cycles và evidence guide.
