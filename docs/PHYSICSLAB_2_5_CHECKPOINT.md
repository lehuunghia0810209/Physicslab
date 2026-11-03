# PhysicsLab 2.5.0-RC — checkpoint (2026-10-16, phiên 4)

Trạng thái: **Release Candidate** (`package.json`/`package-lock.json` = `2.5.0-RC`). Chưa Stable: thiết bị cảm ứng thật và screen reader chưa kiểm chứng. Firefox và WebKit mới có smoke tự động qua Playwright (2026-11-03: 13 mô phỏng, route chính, kéo thả, persistence, không lỗi runtime), không thay thế QA thủ công và WebKit không phải Safari thật.

## Phạm vi đã xong

| Checkpoint | Nội dung | Kiểm chứng |
| --- | --- | --- |
| B | Online-only; retire Service Worker cũ (`src/app/retire-service-worker.js`, `public/sw.js` tự gỡ). Giữ `public/sw.js` trên deploy. | `tests/service-worker-retirement.test.js`, `check:online` |
| C | Token độ sâu/chuyển động áp vào component (`src/styles/depth-2-5.css`) | browser QA 7 viewport |
| D | 13 mô phỏng: Khám phá/Phân tích, toolbar trên cảnh, ⏭ Bước (10 mô phỏng có thời gian), nút "Nhãn gợi ý", tiêu điểm F kéo được, Experiment Studio cho khí | browser QA |
| E | Guided/Free Lab: bàn chung + Hooke + mạch điện + khí, bước chỉ xong từ dữ liệu đã lưu | `tests/lab-guide.test.js`, browser QA |
| F | Bài học ↔ mô phỏng; nút chế độ ngay trên cảnh | browser QA |
| Mobile | Kéo bằng cảm ứng chính xác, không nhảy, không chặn cuộn trang | `scripts/touch-check.cjs` (CDP touch, 360 px, cả hai chế độ) |
| Hiệu năng | Cache `Intl.NumberFormat` trong `format()`; tái sử dụng node phân tử khí; cache quỹ đạo Lorentz | `scripts/perf-audit.cjs` |

### Lỗi thật đã sửa trong phiên 3

- Khí lí tưởng: kéo piston đặt sai thể tích (truyền thể tích vào `quantizeParameter` vốn nhận tỉ lệ 0–1; V = 0,04 → 0,017 khi chỉ chạm).
- Khí: cần/tay cầm piston nhìn thấy được không kéo được (nằm ngoài `#gas-piston`); piston nhảy theo vị trí ngón tay.
- Sóng: núm nguồn vẽ theo 28 đơn vị/m, dây theo 20 đơn vị/m → núm nhảy; biên độ trên điện thoại chỉ ~19 px cho cả dải.
- Từ trường: núm nhảy theo độ lệch điểm chạm.
- Sóng/Từ trường: cảnh `touch-action:none` chặn cuộn trang; tay nắm trong cảnh `pan-y` (ném xiên, mặt phẳng nghiêng, thấu kính) bị trình duyệt cuộn và hủy thao tác kéo.
- Thấu kính: tay nắm F bị vùng chạm của màn che trên điện thoại.
- Khí: nhãn "V đích" bị đồng hồ áp suất che.

## Phiên 4 — Visual Experience (2026-10-16)

| Khu vực | Thay đổi |
| --- | --- |
| Design system | Trong `tokens.css`:<ul><li>Thang chuyển động `--motion-fast/normal/slow/page/stagger`.</li><li>`--ease-standard/emphasized`.</li><li>`--surface-floating`, khai báo trên `body` để đúng ở dark mode.</li></ul>`depth-2-5.css` viết lại thành 3 tầng bề mặt (nền → thẻ/panel → toolbar/dock/overlay), kèm trạng thái chung cho nút/tab/chip/slider: hover, pressed, focus, disabled, loading (spinner của route). |
| Mô phỏng | <ul><li>Chạy/Bước/Đặt lại gom vào dock nổi ngay dưới cảnh (5 kiểu thanh phát).</li><li>Tay nắm kéo có hover/pressed chung (chỉ `cursor`/`filter`, không transition vị trí).</li><li>Slider có vòng phản hồi.</li><li>Số đo `tabular-nums`.</li><li>Panel Phân tích hiện dần khi đổi chế độ.</li><li>Toolbar xếp 1 cột dưới 370 px.</li></ul> |
| Home / Thư viện | <ul><li>Hero có gradient và độ nổi.</li><li>Thẻ thống kê có chip biểu tượng và độ nổi.</li><li>Thẻ mô phỏng nổi tầng 1, hiện lần lượt khi vào trang hoặc đổi bộ lọc; không chạy lại khi đang gõ tìm kiếm.</li></ul> |
| Lab / Learning | <ul><li>Bỏ card lồng card: chương trình THPT thành phần đầu panel.</li><li>Tab lớp thành segmented control.</li><li>Thẻ thí nghiệm đang chọn có viền ngoài và độ nổi.</li><li>Tab, chip và thẻ bài học Learning dùng chung trạng thái và chuyển động.</li></ul> |

Lỗi thật đã sửa:

- **Newton mở trực tiếp:** dock phát, thanh tua và dãy số đo không có style. Nguyên nhân: các rule nằm trong `projectile.css`, chỉ nạp cùng Ném xiên. Sóng, Từ trường và Khí cũng mất style ô tốc độ vì lý do này. Đã chuyển các rule sang `simulation-experience.css` (global).
- **Dark mode:** ô chọn tốc độ có nền trắng cố định nên chữ không đọc được. Nay dùng `var(--surface)`.

Ảnh Before/After đã xem trực tiếp:

- 1440 px và 390 px: Home, Thư viện, Newton, Ném xiên, Sóng, Lab, Learning.
- 320 px: Ném xiên, Lab, Thư viện.
- Dark 1440 px: Home, Newton, Lab.

Đo sau phiên 4:

- **Tay nắm kéo** (Sóng, Newton, Điện trường, Thấu kính, Từ trường): computed style xác nhận có hover `brightness(1.12)` và pressed `brightness(.94)`. Chỉ transition `filter`.
- **`perf-audit` @4× CPU, 1 lần đo:**

  | Mô phỏng | fps | bận |
  | --- | --- | --- |
  | Khí | 93,7 | 99,7% |
  | Từ trường | 81,1 | 99,9% |
  | Ném xiên | 91,3 | 93,9% |
  | Lò xo | 106,5 | 61,7% |

  Không thấp hơn bảng RC dưới đây. Mức tăng có thể do tải máy khác lúc đo, không nên coi là cải thiện.
- **Heap:** 4,17 → 4,26 MB, ổn định.
- **Bundle:** CSS 234,66/53,16 → 242,28/54,42 kB; JS 824,30/272,54 → 824,43/272,60 kB. Không thêm dependency.

## Hiệu năng (cùng máy, Edge headless, viewport 1440×900, chế độ Phân tích, đo 3 s sau khi bấm Chạy, 1 lần đo)

| Mô phỏng | 2.4.1 @4× CPU | 2.5.0-RC @4× CPU | Bận luồng chính @1× (2.4.1 → RC) |
| --- | --- | --- | --- |
| ideal-gas | 56,6 fps | 63,0 fps | 44,9% → 37,6% |
| magnetic-field | 53,4 fps | 60,9 fps | 46,8% → 42,5% |
| projectile-motion | 59,9 fps | 67,6 fps | 44,2% → 39,4% |
| spring-oscillation | 82,8 fps | 91,2 fps | 39,9% → 35,3% |
| wave-on-string | 107,4 fps | 106,6 fps | 26,7% → 25,3% |
| newton | 119,3 fps | 118,9 fps | 41,5% → 30,5% |

Headless chạy ở ~120 Hz nên 1× luôn bị chặn trên ở ~120 fps; đây là so sánh tương đối, không phải benchmark thiết bị. Heap JS sau GC: 1,32 MB → 4,15 MB (180 lần chuyển trang) → 4,26 MB (360 lần): ổn định, không thấy rò rỉ. Profile CPU: ~70% thời gian là style/layout/paint (`(program)`), không phải JS mô hình.

Bundle production, tổng mọi chunk (raw/gzip): JS 810,23/270,00 kB → 824,30/272,54 kB (+1,7%/+0,9%); CSS 227,44/52,30 kB → 234,66/53,16 kB. Entry `index.js` 59,28/20,46 → 60,89/20,91 kB. Learning 237,63/67,86 kB (không đổi), Lab 122,67/41,64 → 131,33/44,21 kB (Guided Lab + chuyển `lab-notebook` vào chunk measurement-panel). Mô phỏng vẫn lazy-load.

## Kiểm thử cuối

Phiên 4: `npm run check:release` PASS trên code cuối gồm:

- 304/304 unit.
- Build.
- 68/68 kịch bản browser + online/SW.
- Sửa test `learning-catalog`: fake DOM thêm `classList` vì `render()` nay bật/tắt lớp `no-enter`.

Phiên 3: `npm run check:release` PASS: 304/304 unit, build, browser QA 64 kịch bản (gồm 7 viewport 320–1920, 13 mô phỏng, Guided/Free Lab, Learning, backup/restore, dọn animation, cảm ứng 360 px), online/SW 4 kịch bản.
NOT RUN: Firefox (Playwright Firefox chưa cài), thiết bị cảm ứng thật, screen reader, profiling trên thiết bị yếu thật.

## Còn lại

1. QA thủ công trên thiết bị cảm ứng thật, Firefox/Safari thật và screen reader trước Stable.
2. `check:online` hiện có 5 kịch bản, gồm tab cũ không bị reload và mất mạng giữa lúc nâng cấp.
3. Dependency `three` trong `package.json` không được source import; cần chủ dự án quyết định giữ/gỡ.
4. Ở 4× CPU, Khí/Từ trường/Ném xiên vẫn bận ~100%; bước tiếp theo là giảm cập nhật DOM mỗi frame (style/layout chiếm phần lớn).
5. **Hình ảnh còn lại sau phiên 4:**
   - Viền focus/hover riêng của vài mô phỏng vẫn dùng `drop-shadow` mờ (gần "glow"): ném xiên, mặt phẳng nghiêng, thấu kính, khí.
   - Dãy 5 số đo ở 390 px để trống 1 ô xám.
   - Tools, Teacher Studio và 3D Explorer chỉ nhận trạng thái dùng chung, chưa được làm lại riêng.
   - Thẻ bài học Learning vẫn nằm trong panel chương trình; giữ lại có chủ ý vì đó là danh sách tương tác.
