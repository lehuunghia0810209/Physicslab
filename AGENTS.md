# PhysicsLab agent guide

PhysicsLab là sản phẩm độc lập trong hệ sinh thái EduLab: website miễn phí bằng tiếng Việt cho học sinh THPT, gồm mô phỏng, Learning, Virtual Laboratory, Teacher Studio, 3D Explorer và lưu dữ liệu cục bộ. Từ 2.5 website chỉ chạy online (không PWA/offline). Không gộp repository này với EduLab Home hoặc sản phẩm môn học khác.

Trạng thái, quy tắc sửa nội dung và quay lui: [`PHYSICSLAB_FINAL_PROJECT.md`](PHYSICSLAB_FINAL_PROJECT.md). Từ 2027-01-01 chủ dự án mở lại phát triển cho bản 4.0 với PhysicsLab Field; ngoài phạm vi Field vẫn không thêm tính năng lớn khi chưa được yêu cầu.

Nguồn sự thật về kiến trúc là [`docs/AI_PROJECT_CONTEXT.md`](docs/AI_PROJECT_CONTEXT.md). Các báo cáo release/QA cũ trong `docs/` là hồ sơ lịch sử, không tự động mô tả trạng thái hiện tại.

## Workspace chính thức (chủ dự án quy định 2026-12-21)

- Chỉ phát triển tại `D:\EduLab\PhysicsLab` (repository Git của thư mục này). Không nhân bản dự án thành thư mục khác để phát triển.
- Production là nhánh `main`. Phát triển trên nhánh trong chính repository này (hiện tại `develop/2.5`).
- Worktree tạm chỉ dùng khi thật cần, đặt ngoài cây dự án và gỡ ngay khi xong (`git worktree list` phải chỉ còn thư mục chính).
- Không commit, push, merge hoặc deploy khi chưa được chủ dự án phê duyệt.
- Trạng thái bàn giao và danh sách việc tiếp theo: [`docs/PHYSICSLAB_MASTER_STATUS.md`](docs/PHYSICSLAB_MASTER_STATUS.md).

## Đọc trước khi sửa

1. Đọc file này và `docs/AI_PROJECT_CONTEXT.md`.
2. Chạy `git status --short --branch`; giữ nguyên staged, unstaged và untracked work.
3. Xác định module, callers, dynamic imports, registry, storage và tests liên quan.
4. Dùng Codebase Memory MCP cho truy vấn cấu trúc nếu có; luôn kiểm tra source thực tế và coverage.
5. Chạy baseline phù hợp trước khi sửa; với thay đổi release-sensitive, dùng `npm run check:release`.
6. Khi sửa Learning hoặc câu hỏi, đọc `docs/standards/PHYSICSLAB_QUESTION_DESIGN_STANDARD.md` và kiểm tra checkpoint `docs/learning/LEARNING_QUESTION_REVOLUTION_REPORT.md`.

## Stack và entry points

- Vanilla JavaScript ES modules, Vite, CSS; Node.js `>=22.12.0`.
- `index.html` → `src/main.js` → `src/app/router.js`.
- `src/pages/field.js` là PhysicsLab Field (`#/field/<hiện tượng>`), phòng thí nghiệm điện từ 3D. `three` chỉ được dùng ở đây và trong `src/scene3d` (bàn 3D của mô phỏng và Laboratory, `docs/PHYSICSLAB_3D_SCENE_ARCHITECTURE.md`). Kiến trúc: `docs/PHYSICSLAB_FIELD_ARCHITECTURE.md`.
- `src/data/registry.js` là registry 14 mô phỏng và các dynamic imports.
- `src/data/learning/lesson-content.js` là catalog 49 bài hoàn chỉnh.
- `src/core/lab-experiments.js` là catalog 16 thí nghiệm.
- `public/sw.js` là worker tự gỡ đăng ký để retire offline worker cũ; `src/app/retire-service-worker.js` dọn registration/cache `physicslab-static-*` phía trang.
- `src/core/progress.js`, `learning-store.js`, `experiment-store.js` và `unified-backup.js` bảo vệ dữ liệu local-first.

## Quy tắc bắt buộc

- Không tự commit, push, deploy, đổi branch production hoặc sửa repository khác.
- Không dùng `git reset --hard`, `git clean`, xóa hàng loạt hoặc ghi đè thay đổi chưa commit.
- Không sửa công thức, đơn vị, giả định khoa học hoặc nội dung bài học nếu nhiệm vụ không yêu cầu; mọi thay đổi khoa học cần test độc lập.
- Không xóa/đổi khóa hoặc schema localStorage, không làm mất dữ liệu cũ và không clear site data để chữa lỗi chunk.
- Không thêm thanh toán, subscription hoặc giới hạn trả phí.
- Không biến dynamic import thành eager import; giữ code splitting và cleanup của route/mô phỏng.
- Không tạo file hướng dẫn AI lặp lại. Cập nhật file này và `docs/AI_PROJECT_CONTEXT.md` khi kiến trúc thật đổi.
- Không tuyên bố PASS, số lượng chức năng, bundle size hoặc hiệu năng nếu chưa đo/chạy kiểm tra tương ứng.

## Nơi cần sửa

| Công việc | Nguồn chính | Cần kiểm tra thêm |
| --- | --- | --- |
| Route/lazy loading | `src/app/router.js`, `src/data/registry.js` | `src/main.js`, shell, chunk recovery, browser tests |
| Trang chủ, câu hỏi mở đầu, ảnh dụng cụ | `src/pages/home*.js`, `src/core/home-benches.js`, `src/data/phenomena.js`, `public/cutouts/` | `tests/phenomena.test.js`, `npm run check:home`, `docs/PHYSICSLAB_5_0_UI.md` |
| Mô phỏng | `src/core/<model>.js`, `src/simulations/**` | engines, registry, model/unit/browser tests |
| Learning | `src/data/learning/**`, `src/pages/learning.js` | question engine, learning store/session, progress tests |
| Laboratory | `src/core/lab-*.js`, `src/pages/lab*.js` | experiment store/session, notebook, backup tests |
| PhysicsLab Field | `src/core/field/**` (vật lí, không import three), `src/field/**` (trạng thái, cảnh, điều khiển), `src/data/field-missions.js` | `tests/field-*.test.js`, `npm run check:field`, `docs/PHYSICSLAB_FIELD_SCIENTIFIC_VALIDATION.md` |
| 3D Explorer | `src/pages/explorer3d.js`, `src/core/helix*.js`, `projectile.js` | timeline, viewport, lifecycle/browser tests |
| Dữ liệu/backup | `src/core/*store.js`, `progress.js`, `unified-backup.js` | compatibility, quota, corruption, multi-tab tests |
| SW retirement | `public/sw.js`, `src/app/retire-service-worker.js` | `tests/service-worker-retirement.test.js`, `npm run check:online` |
| UI/CSS | `src/styles/**`, page/simulation scope | tokens, keyboard/focus, 44 px targets, responsive QA |

## Testing

- `npm run check:core`: syntax/import/export và unit tests.
- `npm run check`: core + production build.
- `npm run check:browser`: Playwright QA cho luồng thực, responsive, console và lifecycle.
- `npm run check:field`: Playwright QA cho PhysicsLab Field (kéo, phóng hạt, mất ngữ cảnh WebGL, bộ nhớ, không có WebGL, năm cỡ màn hình).
- `npm run check:scene3d`: Playwright QA cho 27 bàn 3D (kéo, bàn phím, oracle, toàn cảnh, không WebGL, bộ nhớ, bốn cỡ màn hình).
- `npm run check:home`: Playwright QA cho trang chủ (sáu bàn sống: kéo, bàn phím, nhãn, tương phản, nhịp khung hình, không WebGL).
- `npm run check:online`: production build + migrate client SW cũ, reload/lazy-route/new-tab QA.
- `npm run check:release`: toàn bộ release gate ở trên.

Chọn targeted tests trong lúc phát triển, rồi chạy regression tương ứng. Thay đổi SW retirement, route, registry, storage, Learning hoặc Laboratory phải ưu tiên `check:release`. Ghi rõ PASS/FAIL/NOT RUN/BLOCKED.

## Dữ liệu và online-only

Các khóa tương thích hiện tại là `physicslab.progress.v1`, `physicslab.learning.v1`, `physicslab.experiments.v1` và `physicslab.field.v1` (sổ thí nghiệm Field, tùy chọn trong backup); tùy chọn UI `physicslab.simulation-mode`, `physicslab.lab-mode` và `physicslab.stage-view` chỉ là preference. Backup hợp nhất phải validate toàn bộ trước khi ghi và rollback best-effort khi lỗi. Không đổi semantics của dữ liệu lỗi/khác phiên bản: dữ liệu gốc phải còn cứu hộ được.

Push lên `main` tự động deploy production qua Cloudflare Pages; dùng nhánh khác để có preview (`docs/AI_PROJECT_CONTEXT.md` mục 10).

Từ 2.5 không đăng ký Service Worker. `public/sw.js` phải tiếp tục được deploy để client cũ tự cập nhật sang worker tự gỡ: worker này chỉ xóa cache `physicslab-static-*`, không có fetch handler, không reload tab và không chạm localStorage/IndexedDB. Không thêm lại manifest/precache nếu chưa có quyết định sản phẩm mới.

## Definition of Done

- Diff nhỏ nhất giải quyết đủ yêu cầu và không chạm ngoài phạm vi.
- Callers, registry, tests, fixtures, config và docs liên quan đã được kiểm tra/cập nhật.
- Công thức, dữ liệu cũ, SW retirement, accessibility và cleanup lifecycle được bảo toàn.
- Kiểm thử phù hợp đã chạy; kết quả và giới hạn được báo trung thực.
- Không còn debug artifact mới, dependency thừa hoặc tài liệu mâu thuẫn do thay đổi vừa tạo.
