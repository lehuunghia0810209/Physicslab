# PhysicsLab — canonical AI project context

> Cập nhật từ source và kiểm thử tại workspace ngày 2026-10-16. Đây là nguồn kiến trúc chuẩn cho AI; các release note, audit và roadmap khác trong `docs/` là hồ sơ lịch sử hoặc phạm vi chuyên biệt.

## 1. Product overview

PhysicsLab là web app Vật lý THPT độc lập, miễn phí và local-first bằng tiếng Việt. Ứng dụng hiện có:

- 14 mô phỏng trong `src/data/registry.js`;
- 49 bài Learning hoàn chỉnh trong `src/data/learning/lesson-content.js` (17 lớp 10, 16 lớp 11, 16 lớp 12);
- 16 cấu hình thí nghiệm trong `src/core/lab-experiments.js`;
- Virtual Laboratory, Experiment Studio, Student Notebook và Teacher Studio;
- hai cảnh 3D Explorer dùng phép chiếu Canvas 2D từ state SI;
- backup hợp nhất và khôi phục dữ liệu cục bộ; từ 2.5 chạy online-only (PWA/offline đã được retire an toàn);
- mỗi mô phỏng có chế độ Khám phá/Phân tích dùng chung; bàn thí nghiệm chung có chế độ Có hướng dẫn/Tự do.

Không có backend, tài khoản, đồng bộ cloud, thanh toán hoặc subscription. Cloudflare Pages build từ GitHub và nhận output Vite ở `dist/`; push lên `main` là deploy production (xem mục 10). Repository không chứa file cấu hình deploy.

## 2. Stack và cấu trúc

| Path | Trách nhiệm |
| --- | --- |
| `index.html`, `src/main.js` | Bootstrap app, theme/role, progress, router, backup UI, retire Service Worker cũ |
| `src/app/` | Shell, router, search, lesson UI, measurement/studio, layout trình chiếu (`presentation-fit.js` + `styles/presentation.css`, xem `docs/PHYSICSLAB_VISUAL_REVOLUTION.md`) và update notice; `phone-stage.js` giữ cảnh đọc được trên điện thoại (khung vuốt ngang + nút toàn cảnh) |
| `src/core/` | Mô hình Vật lý, validation, storage, backup, phân tích đo đạc; ưu tiên không phụ thuộc DOM |
| `src/data/` | Registry, curriculum, Learning content/question bank và metadata hướng dẫn |
| `src/engines/` | Timeline, graph, SVG, vector và measurement primitives dùng chung |
| `src/pages/` | Home, Library, Learning, Lab, Tools, Notebook và 3D Explorer |
| `src/simulations/` | UI/lifecycle của từng mô phỏng, load động từ registry |
| `src/styles/` | Tokens, shell/layout và CSS theo feature |
| `scripts/` | Static checks, browser QA và online/SW-retirement QA |
| `tests/` | Node tests cho model, data contract, storage, routing/SW retirement và regressions |
| `public/` | Favicon, `sw.js` tự gỡ đăng ký (retire offline worker cũ), `kit/` dụng cụ render bằng Blender (xem `docs/DESIGN.md`), `fonts/` Archivo và STIX Two, `cutouts/` ảnh dụng cụ nền trong |

Runtime dependency duy nhất là `three`, chỉ được `src/field/stage/**` và `src/scene3d/{stage.js,scenes/**}` import, chỉ nạp khi mở `#/field` hoặc khi một bàn 3D thật sự hiện. Kiến trúc bàn 3D: `docs/PHYSICSLAB_3D_SCENE_ARCHITECTURE.md`. 3D Explorer vẫn dùng Canvas 2D, không được mô tả là Three.js/WebGL.

## 3. Application lifecycle và navigation

`index.html` nạp `src/main.js`. Main import global CSS, tạo shell, Progress store, context dùng chung và hash router; sau đó công bố API giới hạn qua `window.PhysicsLabApp`.

`src/app/router.js` hỗ trợ `#/home`, `#/simulations`, `#/simulation/<id>`, `#/learning`, `#/lab`, `#/tools`, `#/explorer3d` và `#/field/<hiện tượng>` (tham số `mode`, `mission`, `tour`, `debug`). Thanh điều hướng có Field; Khám phá 3D mở từ Công cụ và ô tìm kiếm.

Các page và mô phỏng đều dùng dynamic `import()`. Mỗi module export `mount(main, context)` và có thể trả cleanup function. Router gọi cleanup trước khi render route mới, chống race bằng sequence token, rồi gắn Experiment Guide/Teacher Studio cho route mô phỏng. Lỗi stale hashed chunk có UI phục hồi; cơ chế này không xóa dữ liệu trình duyệt.

## 4. Simulation và physics pipeline

`SimulationRegistry` là nguồn sự thật cho id, metadata, tham số, phép đo, phương trình và loader của 14 mô phỏng. Luồng chuẩn:

`registry → dynamic simulation module → core physics model → engines/rendering → measurement/progress`

Model nhận đầu vào đã validate, tính state SI hữu hạn; UI chỉ ánh xạ control/gesture và render state. Đồ thị, readout và phép đo phải lấy từ cùng model, không hard-code kết quả. Khi thêm/sửa mô phỏng, kiểm tra registry, core model, simulation view, experiment guide, Learning/Lab links, lifecycle cleanup và tests.

### Quy ước vật lí đã chốt ở đợt nghiệm thu cuối (2026-12-01)

- **Mặt phẳng nghiêng** (`src/core/incline-release.js`): cuối dốc có chặn, va chạm mềm. Tại `t_impact` vận tốc là √(2as); sau đó 0,8 s vật nằm yên: v = 0, a = 0, ΣF = 0. Trên chặn F_msn + Q = P·sinθ là bài toán không xác định tĩnh (F_msn ≤ μN); hình vẽ trường hợp F_msn = μN (Q nhỏ nhất) và ghi rõ dấu ≤/≥.
- **Sóng trên dây**: tốc độ truyền c do dây quy định; điều khiển là c và f, λ = c/f được suy ra. Model vẫn nhận (frequency, wavelength). Chế độ xung ẩn f/λ, hiện độ rộng xung. Bàn Lab `wave-speed` dùng tham số `speed`; `normalize()` trong `lab-experiments.js` giữ c = fλ cho setup cũ.
- **Newton** (`continueNewtonMotion` trong `src/core/newton.js`): đổi điều kiện khi vật đang chạy thì nối tiếp chuyển động (x, v, lịch sử giữ nguyên, ma sát trượt ngược chiều v rồi xét lại ma sát nghỉ khi v = 0). Lịch sử thay đổi lưu trong session `newton` (`initial`, `changes`). Hình vẽ lực theo F(t) của đoạn đang hiển thị.
- **Mạch điện** (`solveBench`): các pin cùng cặp nút, cùng chiều, cùng E gộp thành một bộ nguồn song song (E_b = E, chia đều dòng); khác E hoặc ngược cực → `conflict`. Dòng nguồn hiển thị lấy theo nhóm cặp nút (nối tiếp không cộng dòng).
- **Cảm ứng**: pháp tuyến hướng vào trang; Φ > 0 ⇔ ⊗; I > 0 ⇔ cùng chiều kim đồng hồ; ε = −N dΦ/dt. Từ thông hiển thị theo mWb.
- **Oracle độc lập**: `tests/claude-independent-oracles.test.js`, `circuit-kirchhoff-oracles.test.js`, `field-lines-oracles.test.js`, `newton-continuation.test.js`, `incline-release.test.js`. Kỳ vọng tính từ công thức, không đọc từ model.

### Chuẩn ký hiệu SGK Kết nối tri thức (2026-12-01)

Bảng chuẩn: `docs/standards/PHYSICSLAB_KNTT_NOTATION_MATRIX.md`; kiểm toán công thức và các điểm cần giáo viên xác nhận: `docs/standards/PHYSICSLAB_KNTT_FORMULA_AUDIT.md`. Khi thêm chữ hiển thị, dùng đúng các ký hiệu sau:

- Thấu kính: d, d′, f, h, h′, h′/h (KHTN 9); 1/f = 1/d + 1/d′ chỉ là mở rộng.
- Sóng: v, λ = v/f, li độ u.
- Khí: p, pV = nRT, ΔU = A + Q (A > 0 khi khí nhận công; mô hình vẫn lưu `work` = công khí sinh ra W, giao diện hiện A = −W).
- Ma sát: Fₘₛₙ, Fₘₛₜ, μₙ, μₜ, ΣF.
- Năng lượng: A, Wđ, Wt, W.
- Góc: α.
- Điện: E đo bằng V/m; ℰ; 𝒫; Δℓ; Fđh.
- Lực Lorentz và hệ số phục hồi e: ghi là mở rộng.
- Quy tắc chữ: chỉ số dưới viết bằng Unicode, không dùng dấu gạch dưới trong chữ hiển thị; phẩy trên dùng ′ (U+2032).
- Không đổi giá trị có dấu trong mô hình/CSV khi chỉ chuẩn hóa hiển thị.

### Hiển thị dùng chung

- `src/engines/graph.js` dùng `niceTicks` (`graph-series.js`): mốc tròn, không nhãn âm cho dữ liệu không âm, không phóng đại sai số làm tròn; dòng đọc số dùng tên đại lượng tiếng Việt.
- `src/app/vector-notation.js`: Segoe UI không có U+20D7, nên "X⃗" trong text HTML được bọc `<span class="vec">` khi hiển thị (nội dung bài học giữ nguyên Unicode).
- `src/styles/base.css` có `[hidden]{display:none!important}`: thuộc tính `hidden` luôn thắng các quy tắc `display:flex/grid` của component.

## 5. Learning architecture

- `src/data/thpt-program.js`: bản đồ chương trình/coverage, không phải toàn bộ nội dung.
- `src/data/learning/lesson-content.js`: catalog canonical 49 Lesson Reader.
- `src/data/learning/question-bank.js`: câu hỏi và metadata chấm điểm. `reviewed-questions.js`: 40 câu đổi nội dung ngày 2026-12-23, tự tăng `version`. `four-option-questions.js`: 95 câu có đủ bốn phương án. `new-questions.js`: 76 câu mới. `explanation-review.js`: lời giải viết lại. `lesson-tasks.js`: nhiệm vụ gắn với mô phỏng và thí nghiệm. `review-status.js`: trạng thái kiểm duyệt; chưa có câu nào được giáo viên duyệt.
- `src/pages/worksheet.js` (`#/worksheet`): phiếu bài tập, in PDF và chiếu từng câu.
- `src/core/question-engine.js`, `revision-engine.js`, `lesson-filter.js`: validation, grading, ôn tập và lọc.
- `src/core/learning-store.js` + `learning-session.js`: attempts/notes local-first.
- `src/pages/learning.js` và `src/app/learning-*.js`: catalog, reader và flow tương tác.
- `src/data/learning/advanced-builder.js` dựng bài lớp 11–12 từ seed.
  - Mặc định, tiêu đề "Ví dụ n" lấy từ `sections[n]`.
  - Nếu nội dung ví dụ không khớp mục lí thuyết, khai báo `exampleTopics` thay vì đổi `sections`.
  - Ký hiệu trong bài phải theo `docs/standards/PHYSICSLAB_KNTT_NOTATION_MATRIX.md`; `tests/learning-content.test.js` chặn các ký hiệu cũ.

Một lesson chỉ được quảng bá khi đạt content contract và mapping hợp lệ. Không biến học liệu chưa có simulation/lab định lượng thành chức năng tương tác giả. Progress Learning và điểm tương thích cũ phải được giữ khi sửa schema hoặc workflow.

## 6. Laboratory và Experiment Studio

`LAB_EXPERIMENTS` chứa 16 thí nghiệm. `src/pages/lab.js` điều phối discovery, workbench chuyên dụng và workbench chung. Mạch DC, Hooke và khí lý tưởng có luồng chuyên sâu; các module `lab-16-*`, `lab-live-stage.js`, `lab-scenes.js` và model adapters phục vụ các bàn còn lại. Hình của 12 bàn canvas nằm ở `src/pages/benches/` (mỗi hiện tượng một cảnh). Ảnh thẻ chụp từ cảnh thật: `public/cutouts/`.

`experiment-store.js` lưu tối đa 30 runs, 100 rows/run và 1 MB; dữ liệu được validate trước khi commit/import. `experiment-session.js` cung cấp store dùng trong phiên. Notebook chỉ dùng bằng chứng đo thật của đúng experiment; không trộn rows khác loại hoặc tự sinh số đo.

## 7. 3D Explorer

`src/pages/explorer3d.js` render hai cảnh Projectile và Lorentz/Helix bằng Canvas 2D camera-fit. `src/core/projectile.js`, `helix.js`, `helix-viewport.js`, `scene-geometry.js` và `src/engines/timeline.js` cung cấp state, phép chiếu, picking/ruler và thời gian model. Đây không phải scene graph WebGL; chỉ chuyển sang Three.js khi lợi ích học tập/interaction rõ ràng và đã có kế hoạch disposal, fallback, mobile và regression test.

### PhysicsLab Field

Luồng một chiều: `src/core/field` (mô hình) → `src/field/state.js` (trạng thái dùng chung cho ba chế độ) → `src/field/stage` (Three.js) và `src/field/controls.js`, `plot.js`, `missions.js`, `tour.js` (giao diện). Mô hình không biết về Three.js; giao diện không tự tính vật lí. Nhiệm vụ đã xong lưu ở `progress` phiên `field`. Sổ thí nghiệm và so sánh A/B (`notebook.js`, `compare.js`, `records.js`) lưu ở khoá riêng `physicslab.field.v1`; lời dẫn Khám phá ở `guides.js`, `discover.js`; ghi chú người trình bày ở `presenter.js` và `src/data/field-tour-notes.js`. Chi tiết: [`PHYSICSLAB_FIELD_ARCHITECTURE.md`](PHYSICSLAB_FIELD_ARCHITECTURE.md).

## 8. Persistence, backup và recovery

| Store | Key | Vai trò |
| --- | --- | --- |
| Progress | `physicslab.progress.v1` | visited, lesson progress, sessions, notebook tương thích cũ |
| Learning | `physicslab.learning.v1` | attempts, notes, `history` (không bắt buộc) |
| Circuit workbench | `physicslab.circuit-workbench.v1` | mạch đang lắp, bảng số đo, `task` (không bắt buộc) |
| Experiments | `physicslab.experiments.v1` | drafts và các lần chạy Experiment Studio |
| Field | `physicslab.field.v1` | sổ thí nghiệm PhysicsLab Field, tối đa 60 mục; trong backup là phần tùy chọn `stores.field` |

Store bảo vệ dữ liệu JSON lỗi/khác version bằng cách khóa ghi hoặc giữ raw bytes thay vì silently reset. Multi-tab ghi theo snapshot để tránh overwrite không phát hiện. `src/core/unified-backup.js` dùng format `physicslab-unified-backup` version 2, giới hạn 5 MB, validate cả ba store trước khi mutate và rollback best-effort nếu ghi thất bại. Backup progress v1 cũ chỉ thay Progress, không xóa Learning/Experiments.

Mọi thay đổi storage phải có test cho dữ liệu hợp lệ, schema cũ, JSON hỏng, quota/storage unavailable, concurrency tab và backup round-trip.

## 9. Online-only và Service Worker retirement (2.5)

PhysicsLab 2.5 không còn manifest, precache, offline fallback hay update prompt. Vì các trình duyệt cũ có thể vẫn bị offline worker điều khiển, có hai đường retire độc lập:

- `src/app/retire-service-worker.js` (gọi từ `src/main.js` sau `load`): gỡ registration đúng scope của app và xóa cache `physicslab-static-*`. Navigation của worker cũ là network-first nên trang 2.5 luôn được tải và chạy đoạn này.
- `public/sw.js`: khi trình duyệt kiểm tra cập nhật, worker cũ được thay bằng worker `skipWaiting` → xóa cache `physicslab-static-*` → `unregister()`. Không có fetch handler, không reload tab.

Không xóa localStorage, IndexedDB hoặc cache của ứng dụng khác. Tab cũ đang mở có thể gặp chunk hash đã bị gỡ; router hiển thị UI "Cập nhật và thử lại" (reload thủ công). Giữ `public/sw.js` trên deploy cho đến khi chắc chắn không còn client cũ.

## 9a. Chế độ mô phỏng và Guided Lab (2.5)

- `src/app/simulation-studio.js` thêm nút Khám phá/Phân tích cho cả 14 mô phỏng. Chế độ chỉ đổi class `sim-mode-explore` trên `main` (CSS trong `exploration-studio.css` ẩn graphs, data/equations, measurement panel, compare workspace); controls vẫn mounted nên tham số và state model được giữ. Mặc định Khám phá; lựa chọn lưu ở `physicslab.simulation-mode`.
- Router truyền `returnHash` khi đi từ `#/learning/<id>` sang mô phỏng; studio hiện "← Quay lại bài học".
- `src/core/lab-guide.js`: thanh gợi ý 3 bước Thử → Quan sát → Kết luận, tính từ bằng chứng thật (đã đổi thiết lập hoặc ghi số đo; ≥3 giá trị khác nhau; đã viết kết luận trong sổ tay hoặc xuất dữ liệu). Không bước nào khoá thao tác và không yêu cầu mở danh mục dụng cụ. Áp dụng cho bàn chung và Hooke, mạch điện, khí lí tưởng; chế độ Tự do ẩn thanh và mở toàn bộ thông số. Trạm thực hành chuyên sâu nằm trong `<details>` đóng mặc định, tự mở với `#/lab/advanced-*`. Link `#/lab/<id>` cuộn thẳng tới bàn.
- Cảnh trên màn hình nhỏ và máy chiếu: `src/app/phone-stage.js` + `styles/phone-stage.css` (dưới 900 px: cảnh SVG rộng 660 px trong khung vuốt ngang, chữ tối thiểu 11 px, nút toàn cảnh; bàn canvas Lab vuốt ngang dưới 600 px) và `src/app/presentation-fit.js` + `styles/presentation.css` (trình chiếu). Dụng cụ: `public/kit/`, dựng bằng `scripts/blender/render-kit.py`, dùng qua `src/engines/apparatus.js`.
- Studio chèn `.sim-stage-toolbar` (Khám phá/Phân tích) ngay trước cảnh và nút `⏭ Bước` cạnh `#play` khi mô phỏng có `#scrubber` 0–1000; Bước tạm dừng rồi tua 1% qua scrubber (cùng đường với kéo thanh thời gian).
- Hệ thiết kế: đọc [`DESIGN.md`](DESIGN.md) trước khi sửa giao diện. CSS nạp theo thứ tự `fonts` → `tokens` → `base` → `shell` → `stage` → `graph-experience` → `simulation-experience` → `visual-engine` → `presentation` → `phone-stage` → `phone-compact` (`src/main.js`); mỗi trang và mỗi mô phỏng tự nạp CSS của mình *sau* đó. Không thêm lớp ghi đè mới: sửa file đang sở hữu quy tắc. Các lớp cũ (`depth-2-5`, `polish*`, `phet-experience`, `remake-*`, `sim-scenes-*`, `lab-1-5/1-6`, `dashboard`) đã xóa.
- Ảnh dụng cụ: `public/cutouts/<loại>-<id>.webp` nền trong, dùng chung cho sáng và tối; bản `-then` là cùng bàn sau khi đổi một điều kiện (`src/app/second-look.js`). `cutout()` trong `src/data/phenomena.js` là nơi duy nhất tạo thẻ ảnh. Đổi cảnh thì chụp lại bằng `scripts/cutouts.cjs` và `scripts/cutouts.py`.
- Toolbar còn có nút "Nhãn gợi ý" (`physicslab.simulation-mode`/`physicslab.simulation-hints` là preference UI): chỉ ẩn chữ hướng dẫn kéo thả, không ẩn số đo, đơn vị, chú giải khoa học hay cảnh báo.
- Cảm ứng trên cảnh SVG: Chromium bỏ qua `touch-action` trên phần tử con của SVG, nên cảnh để `pan-y` (cuộn trang được) và `holdTouchOnHandles()` (`src/core/svg-touch-target.js`) chặn `touchstart` chỉ khi chạm vào tay nắm. Mọi phép kéo dùng `getScreenCTM().inverse()` và giữ offset lúc chạm (không nhảy giá trị). Kiểm chứng bằng `scripts/touch-check.cjs` (CDP touch events, 360 px) trong `check:browser`.
- Đo hiệu năng: `node scripts/perf-audit.cjs [dist] [label]` (không thuộc release gate) đo rAF fps, tỉ lệ bận luồng chính, long tasks ở 1×/4× CPU throttle và heap sau 180/360 lần chuyển trang.

## 9b. PhysicsLab Visual Engine

`src/engines/visual-engine.js` là runtime đồ họa tăng dần, không thay physics model hay renderer hiện có. Nó cung cấp lifecycle/RAF an toàn, semantic scene layers, world–scene–screen coordinates, HiDPI Canvas, reusable scalar drag, hit testing/selection, presentation mode và evidence-based scene guide. Newton, Sóng trên dây và Thấu kính là ba Golden References ở trạng thái partially migrated; 10 route khác được `Simulation Studio` gắn lifecycle/presentation adapter và giữ renderer hiện tại. `context.visualScene` là reference tạm của route đang mở và phải được xóa khi cleanup. Vector SVG dùng `src/engines/vector.js` với stable node identity. Chi tiết và trạng thái thật tại `docs/PHYSICSLAB_VISUAL_ENGINE_ARCHITECTURE.md` và `docs/PHYSICSLAB_VISUAL_ENGINE_MIGRATION.md`.

## 10. Build, QA và deployment

| Command | Nội dung |
| --- | --- |
| `npm run check:core` | Syntax/import/export scanner + toàn bộ Node tests |
| `npm run check` | Core gate + Vite production build |
| `npm run check:browser` | Playwright real-browser QA, responsive, cảm ứng 360 px, console/network và lifecycle |
| `npm run check:online` | Build + migrate client có offline worker cũ, tab cũ không bị reload, mất mạng giữa lúc nâng cấp, 15 reload, lazy routes, tab mới, không lỗi request |
| `npm run check:release` | `check` + browser + online |

`scripts/check.mjs` cũng đảm bảo registry chỉ lazy-load simulation và named imports tồn tại. Sau release gate còn cần review diff, QA thiết bị/trình duyệt thích hợp và phê duyệt chủ dự án.

### Deployment thực tế (Cloudflare API, 2026-11-03)

- Project `physicslab-edulab`, nối GitHub `lehuunghia0810209/Physicslab`, production branch `main`, `npm run build` → `dist`, build bằng Node 22.16.0/npm 10.9.2.
- **Push lên `main` tự động thay production.** Mọi nhánh khác tạo preview riêng và không chạm production.
- Production đang chạy `42b8089c` (ad hoc, 2026-10-16, `commit_dirty: true`, nền `120ddcf`): bản 2.5.0-RC deploy từ working tree, không tương ứng commit nào trên GitHub. So với local HEAD cùng nguồn: 53/55 chunk trùng sau khi chuẩn hóa hash, `sw.js` trùng byte, 19 route có DOM và nội dung giống nhau; khác biệt chỉ ở shell branding (`index.js`, `index.css`).
- Khi `origin/main` chưa có 2.5: không retry deployment Git `2fa4516f` hoặc commit `120ddcf`, vì sẽ hạ production về 2.4.1 và đăng ký lại offline worker. Điểm rollback an toàn là `42b8089c`.

Quy trình đồng bộ: đẩy snapshot lên nhánh `release/*` → kiểm tra preview → so với production → chủ dự án duyệt → fast-forward `main`. Chi tiết trong báo cáo phát hành.

PVE hardening checkpoint ngày 2026-11-23 tại workspace: `npm run check:release` PASS — syntax/import/export, 314/314 unit, production build (173 modules), browser QA trên 13 simulations/7 breakpoint và 5 online/SW-retirement scenarios; không runtime/console/network error. Perf audit headless đạt 60.1–60.3 fps ở 1×, 43.2–59.4 fps ở 4×, 0 long task; heap sau GC 1.28/4.12/4.24 MB tại 0/180/360 route (gần plateau, không phải bằng chứng leak-free). Kết quả chỉ áp dụng đúng worktree lúc đo.

## 11. Module ownership map

| Yêu cầu | Bắt đầu tại | Ảnh hưởng bắt buộc kiểm tra |
| --- | --- | --- |
| Thêm/đổi route | `src/app/router.js` | shell nav, page `mount`, cleanup, lazy error, browser/online QA |
| Thêm/đổi simulation | `src/data/registry.js` | core model, simulation UI, guide, Learning/Lab mapping, tests |
| Sửa công thức | `src/core/<domain>.js` | units/edge cases, views, graphs/readouts, independent numeric tests |
| Sửa Learning | `src/data/learning/**` | question/revision engine, store/session, reader, catalog tests |
| Sửa Lab | `src/core/lab-*.js`, `src/pages/lab*.js` | experiment store, notebook evidence, backup, browser tests |
| Sửa 3D | `src/pages/explorer3d.js` | helix/projectile core, viewport/picking, timeline cleanup, theme/mobile |
| Sửa lưu trữ | `src/core/*store.js` | sessions, unified backup, import UI, corruption/quota/multi-tab tests |
| Sửa SW retirement | `public/sw.js`, `src/app/retire-service-worker.js` | chunk recovery, `check:online`, retirement unit tests |
| Sửa UI | feature JS/CSS + `src/styles/tokens.css` | focus, keyboard, labels, contrast, 44 px touch target, 320–1920 px |

## 12. Known risks và roadmap

- Nội dung 49 bài cần phản biện học thuật độc lập của giáo viên; automated tests không chứng minh chất lượng sư phạm.
- Firefox và WebKit chỉ được kiểm bằng smoke Playwright (26/26 mỗi engine, 2026-12-01); WebKit không tương đương Safari thật. Screen reader, thiết bị cảm ứng thật và máy chiếu chưa được xác minh.
- Chưa có profiling CPU/FPS/heap dài hạn; browser gate chỉ chứng minh frame chạy và active rAF về 0 sau navigation. Learning (~237.67 kB raw/~67.90 kB gzip) và Lab (~131.33 kB raw/~44.21 kB gzip) là hai JS chunks lớn nhất.
- 3D Explorer còn giới hạn bởi phép chiếu Canvas 2D; không tuyên bố lighting/occlusion/scene graph thật.
- UI/workbench giữa các simulation chưa đồng đều; chỉ hợp nhất khi giảm lỗi/lặp có bằng chứng, không refactor toàn bộ.
- `README.md`, `KNOWN_ISSUES.md` và nhiều release report chứa checkpoint lịch sử. Dùng tài liệu này cho trạng thái kiến trúc hiện tại.

Ưu tiên tiếp theo: review học thuật; QA Firefox/touch/screen reader; profiling thực tế; sau đó mới quyết định tối ưu hai bundle lớn hoặc chuyển 3D sang WebGL.

Trạng thái nghiệm thu cuối và checklist thủ công còn lại: `docs/visual-revolution/FINAL_ACCEPTANCE.md` (2026-12-01). Vòng chuẩn hóa học thuật và gói Release Candidate local: `docs/visual-revolution/FINAL_STANDARDIZATION_AND_PACKAGING.md` (gói ở `work/release/`, không commit).

## 13. AI onboarding workflow

Learning checkpoint ngày 2026-12-20: `question.version` mặc định 1; ba câu discovery Newton/sóng/khí đã có phiên bản 2 với bốn nhận định. `physicslab.learning.v1` bổ sung tùy chọn `attempt.questionVersions` để phân biệt bộ câu và phiên bản đã chấm; backup cũ vẫn đọc được, không di trú/xóa dữ liệu khi mở bài. Hình câu hỏi dùng `figure.src` SVG cục bộ trong `public/learning/` và `figure.alt`. Quy chuẩn và trạng thái kiểm định thật tại `docs/standards/PHYSICSLAB_QUESTION_DESIGN_STANDARD.md` và `docs/learning/LEARNING_QUESTION_REVOLUTION_REPORT.md`; chưa coi toàn bộ 49 bài được nghiệm thu học thuật.

0. Làm việc tại `D:\EduLab\PhysicsLab` (workspace duy nhất); đọc `docs/PHYSICSLAB_MASTER_STATUS.md`.
1. Đọc `AGENTS.md`.
2. Đọc tài liệu này.
3. Kiểm tra `git status`, diff staged/unstaged và untracked files.
4. Xác định đúng module, registry, callers, storage và dynamic imports.
5. Đọc tests và tài liệu feature liên quan.
6. Chạy baseline phù hợp.
7. Chốt phạm vi, rủi ro dữ liệu/khoa học/SW retirement và kế hoạch kiểm chứng.
8. Thực hiện thay đổi nhỏ nhất, không ghi đè công việc khác.
9. Chạy targeted tests rồi regression/release gate tương ứng.
10. Báo cáo diff, test thực tế, mục chưa chạy và rủi ro còn lại; không commit/push/deploy.
