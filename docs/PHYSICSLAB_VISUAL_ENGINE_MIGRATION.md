# PVE migration matrix

Ngày audit: 2026-11-23. Danh sách lấy trực tiếp từ `src/data/registry.js`. “Adapter integrated” nghĩa route dùng PVE lifecycle/presentation bridge nhưng giữ renderer hiện tại; không có nghĩa đã redesign hình ảnh.

| Route / renderer | Model | Scene entry | Trạng thái PVE | Shared readiness / phần còn thiếu | Verification |
| --- | --- | --- | --- | --- | --- |
| `projectile-motion` · SVG `ProjectileScene` | `src/core/projectile.js` | `src/simulations/projectile/index.js` | ADAPTER INTEGRATED | VectorRenderer đã stable/PVE layer; cần semantic grid/object/interaction layers và scene ownership | Unit + browser PASS |
| `inclined-plane` · SVG/HTML | `src/core/inclined.js` | `src/simulations/inclined/index.js` | ADAPTER INTEGRATED | Có direct handles; cần semantic apparatus/vector/measurement layers | Unit + browser PASS |
| `newton` · HTML/CSS scene | `src/core/newton.js` | `src/simulations/newton/index.js` | PARTIALLY MIGRATED · GOLDEN | External Timeline, semantic layers, shared drag, measurements/teacher bridge; illustration có thể nâng fidelity | Unit + browser PASS |
| `friction` · shared mechanics SVG/HTML | `src/core/friction.js` | `src/simulations/friction/index.js` | ADAPTER INTEGRATED | Migrate tại shared mechanics renderer; giữ static/kinetic threshold | Unit + browser PASS |
| `work-energy` · shared mechanics SVG/HTML | `src/core/work-energy.js` | `src/simulations/work-energy/index.js` | ADAPTER INTEGRATED | Shared mechanics path; cần work/energy overlays | Unit + browser PASS |
| `momentum-collision` · shared mechanics SVG/HTML | `src/core/momentum.js` | `src/simulations/momentum/index.js` | ADAPTER INTEGRATED | Shared mechanics path; cần before/after markers và collision effects | Unit + browser PASS |
| `spring-oscillation` · shared mechanics SVG/HTML | `src/core/oscillation.js` | `src/simulations/oscillation/index.js` | ADAPTER INTEGRATED | Shared mechanics path; cần equilibrium/amplitude/phase guides | Unit + browser PASS |
| `wave-on-string` · SVG | `src/core/waves.js` | `src/simulations/waves/index.js` | PARTIALLY MIGRATED · GOLDEN | Semantic environment/apparatus/object/measurement/interaction; cần reusable wavelength/node primitive nếu route thứ hai dùng | Unit + browser/touch PASS |
| `electric-circuits` · DOM/SVG workbench | `src/core/circuit-workbench.js` | `src/simulations/electricity/index.js` | ADAPTER INTEGRATED | Giữ workbench/solver/storage; chỉ thêm semantic layers tại shared bench | Unit + browser PASS |
| `electric-field` · SVG | `src/core/electric-field.js`, `electric-field-lines.js` | `src/simulations/field/index.js` | ADAPTER INTEGRATED | Field lines đã chuyên ngành; thêm field/charge/probe layer và profile node count trước redesign | Unit + browser PASS |
| `magnetic-field` · SVG | `src/core/electromagnetism.js` | `src/simulations/magnetism/index.js` | ADAPTER INTEGRATED | Tách Lorentz/Faraday layers, giữ một Timeline và mapping knob hiện có | Unit + browser/touch PASS |
| `lens` · SVG | `src/core/optics.js`, `optical-scene-geometry.js` | `src/simulations/optics/index.js` | PARTIALLY MIGRATED · GOLDEN | Semantic ray/apparatus/measurement/annotation/interaction; cần polish labels/apparatus | Unit + browser PASS |
| `ideal-gas` · SVG/HTML | `src/core/ideal-gas.js`, `gas-particles.js` | `src/simulations/thermal/index.js` | ADAPTER INTEGRATED | Timeline và particles đã có; thêm semantic piston/gas/measurement layers sau profiling | Unit + browser/touch PASS |

## Adapter contract cho 10 legacy routes

`Simulation Studio` tìm stage từ `SIMULATION_STAGE_SELECTORS`. Nếu simulation chưa cấp `context.visualScene`, Studio mount một `VisualScene` với id `<simulation>-adapter`, gắn `data-pve-compatibility="legacy-adapter"`, nối Presentation Mode và destroy trước simulation cleanup. Adapter không sửa DOM con, model, Timeline, graph, measurement hay persistence.

Vì vậy cả 13 route có một đường tích hợp thống nhất:

```text
route mount
  ├─ reference scene sets context.visualScene → Studio reuses it
  └─ legacy scene has no PVE → Studio mounts lifecycle adapter
route cleanup
  → Studio exits focus/destroys adapter
  → simulation destroys Timeline/renderer/listeners
```

## Safe migration workflow

1. Giữ core model và state SI; không đưa công thức vào renderer.
2. Chọn stage thật từ module route, không bọc thêm card/layout.
3. Thay adapter bằng `new VisualScene(...).mount()` trong simulation.
4. Gắn layer cho node hiện có; giữ selector/id mà browser tests dùng.
5. Nối model state bằng external Timeline; không tạo RAF thứ hai.
6. Chuyển scalar handle phù hợp sang `bindDragHandle()`; SVG 2D tiếp tục dùng CTM inverse nếu cần cả x/y.
7. Nối `context.visualScene`, cleanup và pointer capture.
8. Chạy targeted physics tests, PVE tests, browser route và release gate.

## Thứ tự Claude nên làm

1. Projectile + Inclined: renderer độc lập, rủi ro thấp, primitives đã gần sẵn.
2. Shared mechanics: migrate một lần tại renderer dùng chung cho Friction/Work/Momentum/Oscillation.
3. Electric/Magnetic Field: semantic layers sau profiling node count/long task.
4. Ideal Gas: layer adapter sau khi giữ chính xác log-volume và particle lifecycle.
5. Circuit: chỉ migrate shared workbench boundary; không thay solver hoặc schema mạch.

## Giới hạn

- Ba Golden References là “partially migrated” vì hình ảnh vẫn là renderer hiện có, chưa phải high-fidelity final redesign.
- Adapter không cung cấp semantic visibility cho node chưa có `data-pve-layer`.
- Không route nào bị ép sang Canvas/WebGL.
- Firefox, screen reader và thiết bị cảm ứng vật lý chưa được xác minh.
