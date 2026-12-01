# Visual Revolution — Checkpoint

Cập nhật: 2026-11-30. Các mục đợt 1/2 ghi lại lịch sử ngày 27/11; vòng scientific audit hiện tại được tổng hợp ở `CODEX_TO_CLAUDE_HANDOFF.md`. Kiến trúc engine vẫn ở `docs/PHYSICSLAB_VISUAL_ENGINE_ARCHITECTURE.md` và `docs/CLAUDE_SIMULATION_VISUAL_HANDOFF.md`.

## Nguyên tắc đã áp dụng

- Chỉ đổi renderer/CSS. Không sửa `src/core/**`, storage, registry, SW.
- Mọi hình vẽ lấy từ cùng `model.at(t)`/`profile(t)` như readout và graph.
- Giữ id/selector mà browser/touch tests dùng (`#newton-force-handle`, `#newton-block`, `#wave-source-handle`, `#optics-object-knob`, `#oscillator-mass`, …).
- Nền stage cơ học luôn tối (cả 2 theme) → bảng màu vectơ tối ưu cho nền tối/máy chiếu.

## Trạng thái theo mô phỏng

| Mô phỏng | Trạng thái | Nội dung |
| --- | --- | --- |
| Newton | DONE (golden) | SVG uniform-scale (cao 400 đơn vị, rộng theo tỉ lệ khung); khối 2.5D kích thước ∝ √m; mặt bàn độ nhám ∝ μ, "mặt nhẵn" khi μ=0; thước mét; ảnh hoạt nghiệm 10 khung Δt đều; sơ đồ lực F/Fms/P/N cùng tỉ lệ N→đơn vị, dấu rút gọn khi P/N quá dài; v (nét đứt) và a; tay nắm ở đầu vectơ F, theo ngón tay 1:1; nhãn tự lật vào trong ở mép. |
| Wave | DONE (golden) | Bộ rung + thanh truyền; tường gạch chéo + ngàm (đầu cố định); trụ + vòng trượt bám li độ đầu dây (đầu tự do); 33 hạt phần tử tại x cố định, 4 hạt đánh dấu có ray dọc; thước λ giữa hai đỉnh và A (sóng truyền/giao thoa, từ công thức đóng); bao sóng dừng ±2A|sin kx|, nhãn N/B. Không vẽ thước giả ở chế độ xung. |
| Optics | DONE (golden) | Ray quang học có thước cm tính từ thấu kính; con trượt + trụ cho vật/thấu kính/màn; kẹp thấu kính, ánh phản quang; nhãn A, B, A′, B′, O, F, F′, 2F, 2F′; ảnh thật = mũi tên đặc, ảnh ảo = nét đứt, mờ, đầu rỗng; mũi tên chiều truyền chỉ trên tia thật. Nút kéo vật/màn chuyển xuống con trượt (không che ảnh). |
| Spring oscillation | DONE (vòng 1) | Lò xo xoắn 2.5D SVG co giãn theo x; tường gạch chéo; ray; vectơ F_đh = −kx hướng về VTCB với giá trị. |
| Projectile | DONE (vòng 1) | Bệ phóng (nòng xoay theo θ, bệ, trục), thước góc θ, tháp khi h₀ > 0, điểm rơi L, 13 chấm hoạt nghiệm Δt đều (khoảng ngang đều ⇒ vₓ không đổi). |
| Ideal gas | DONE (vòng 1) | Nhiệt kế thang K tuyến tính 0–1000; bộ trao đổi nhiệt dưới xi lanh theo dấu dQ/dt của model (lửa = nhận nhiệt, tấm xanh = tỏa nhiệt). |
| Inclined, Friction, Work-energy, Momentum, Circuit, Electric field, Magnetic field | DONE (vòng 1, đợt 2) | Xem `VISUAL_QA.md`. Friction/Work/Momentum dùng chung `src/simulations/mechanics-apparatus.js` (lớp SVG đơn vị px, cache node theo khóa). |

## Antigravity

| Việc | Kết quả |
| --- | --- |
| Nghiên cứu PhET/EduToolkit (gemini-4-neon-high, plan mode, web-only) | Nhận được. Tự khai: chỉ đọc snippet/trang (b), **không tương tác trực tiếp** mô phỏng nào. Khuyến nghị dùng: hạt đánh dấu trên dây, phần cứng biên, ảnh ảo nét đứt + mờ, ray có vạch chia, bề mặt mã hóa μ. |
| Review độc lập golden scenes (claude-opus-5-5-high, plan mode) | Hoàn tất (đọc code + diff; **không mở được screenshot** vì thiếu công cụ liệt kê thư mục). 12 phát hiện, xem bảng dưới. Quyền: session-only `read_file` trong thư mục review tạm; không cấp quyền shell. |

Lần đầu headless bị từ chối `read_file`; không chỉnh settings toàn cục của agy, chỉ dùng `--settings` theo phiên với quyền đọc thư mục review.

## Phát hiện của review độc lập và xử lý

| # | Mức | Phát hiện | Xử lý |
| --- | --- | --- | --- |
| 1 | major | Newton: model giữ thời lượng tối thiểu 1,8 s nên lượt chạy nhanh vượt quá ray vẽ, khối "đứng" ở mép | FIXED: ray/thước dùng `max(maxDistance, |x(duration)|)`; xác minh khối tiếp tục chạy |
| 2 | major | Newton: vectơ v, a tự co giãn theo từng lượt chạy → đổi m không đổi độ dài a | FIXED: tỉ lệ cố định 7 đơn vị/(m/s), 14 đơn vị/(m/s²), có dấu rút gọn |
| 3 | major | Wave: SVG `role="img"` che 2 slider với trình đọc màn hình | FIXED: `role="group"` |
| 4 | minor | Newton: P cắt qua hàng số thước | KNOWN: chấp nhận (vectơ nằm trên lớp thước) |
| 5 | minor | Optics: nhãn A trùng F/2F khi vật tại F/2F | FIXED: bỏ chữ mốc khi trùng, giữ vạch |
| 6 | minor | Wave: thước λ chỉ hiện ~25% thời gian khi λ = 8 m | FIXED: đo giữa hai điểm cùng pha bắt đầu trong λ/4 đầu; xác minh 21/21 khung |
| 7 | minor | Wave: chú thích "sóng truyền" hiện ở sóng dừng | FIXED |
| 8 | minor | Wave: nhãn N/B ẩn khi λ < 1,21 m | KNOWN: chủ ý tránh chữ chồng nhau |
| 9 | minor | DOM churn mỗi frame | FIXED: cache nhãn vectơ Newton, cache bao sóng dừng; querySelector mỗi frame của Wave là code cũ, để nguyên |
| 10 | minor | Optics: thiếu aria-valuetext; nhãn F đặt ở F′ | FIXED valuetext + nhãn "F′"; Home/End chưa thêm |
| 11 | minor | Chữ nhỏ khi trình chiếu | FIXED: cỡ chữ `.pve-presentation` cho Wave/Optics |
| 12 | — | Nguy cơ TDZ nếu Timeline gọi frame trong constructor | NOT A BUG: đã đọc `timeline.js`, constructor không gọi frame |

Lỗi tự phát hiện: id `gas-heat` của nhóm SVG mới trùng id ô "Nhiệt lượng Q" → trang Ideal Gas lỗi; đã đổi thành `gas-heat-exchanger` trước khi chạy release gate.

## Kiểm thử đã chạy

- `npm run check:core`: PASS 314/314 (trước và sau thay đổi golden).
- Playwright script tạm (scratchpad): Newton (lực âm, ma sát nghỉ, m=30/g=25 dấu rút gọn, μ=0, kéo chuột, phím, target 78×88 px, ẩn vectơ), Wave (đầu tự do: vòng = li độ đầu dây; x hạt không đổi theo t ở 3 chế độ), Optics (thật/ảo/F/2F: dᵢ=0,2 m, k=−1). Không lỗi console.
- Xác minh sau review: F=80 N, m=1 kg, μ=0 khối vẫn chạy đến hết (x tăng 430→660 đơn vị); λ=8 m thước λ hiện 21/21 khung.
- `npm run check:release` (cuối, gồm mọi thay đổi): PASS — unit 314/314, 71 dòng PASS browser/online, 0 FAIL.
- Chưa chạy: thiết bị cảm ứng thật, Firefox/Safari, trình đọc màn hình thật, đo hiệu năng trước/sau (perf-audit).


## Đợt 2 (2026-11-27)

- 13/13 mô phỏng có nâng cấp đồ họa; chi tiết và bằng chứng ở `VISUAL_QA.md` và `evidence/`.
- Review vòng 2 của Antigravity **có mở ảnh** (31 file); các phát hiện có thật đã sửa (xem `VISUAL_QA.md`).
- Lỗi khoa học tự phát hiện từ review: Điện trường dùng tỉ lệ trục không đều. Đã sửa ánh xạ thế giới → px cho đẳng hướng.
- Hiệu năng: `scripts/perf-audit.cjs` trên build trước (`fba84fa`, git worktree tạm) và sau, cùng máy, mỗi bản chạy 2 lần.
  - 1×: 60 fps cả hai bản, 0 long task.
  - 4× trước tối ưu: Khí 54,7 → 34; Ném xiên 50,6 → 35,9; Từ trường 36,8 → 29,6; Lò xo 56,8 → 48,3.
  - Đã tối ưu: cache vị trí hoạt nghiệm, chỉ ghi DOM khi giá trị đổi, cache Q cuối.
  - 4× lần 2 (trước/sau): Khí 51,2/46,6; Ném xiên 41,3/53,0; Từ trường 45,8/60,1; Lò xo 54,6/59,3; Sóng 58,7/54,9; Newton 59,6/59,2. Long task 0.
  - Dao động giữa các lần đo tới khoảng 10 fps (Từ trường trước: 36,8 rồi 45,8). Khí lí tưởng và Sóng có thể chậm nhẹ ở 4×.
  - Heap sau 360 route: 4,18 → 4,31 MB.
- Release gate từng FAIL vì `tools @390 small targets`: `.vector-input-group input{min-height:40px}` hòa độ ưu tiên với rule 44 px và thắng tùy thứ tự chunk CSS. Đã sửa thành 44 px.

## Bước tiếp theo

### Scientific audit — 2026-11-30

Vòng audit cục bộ trên HEAD `7d55211` có sửa renderer/nhãn khoa học chưa commit: điểm đặt lực, tỉ lệ lực, ma sát/hợp lực, chuyển động bị chặn bởi viewport, chấm hoạt nghiệm và trạng thái so sánh ném xiên. Không đổi công thức core, storage hay SW. Regression khoa học bổ sung và evidence ở `evidence/final-audit/`; trạng thái bàn giao đầy đủ ở `CODEX_TO_CLAUDE_HANDOFF.md`. Các số đo/nghiệm thu ngày 27 ở trên là lịch sử, không thay thế kiểm tra hiện tại. Antigravity CLI bị từ chối quyền đọc trong chế độ headless, nên chưa có retest độc lập.

### Các bước từng ghi ngày 27/11 (lịch sử)

Người dùng xác nhận trong phiên 30/11: bỏ Anti khi không khả dụng, Codex tự thực hiện QA; Anti không còn là điều kiện nghiệm thu của vòng này.

1. Nâng cấp `mechanics-view.js` một lần cho Friction / Work-energy / Momentum (khối, xe, ray, vectơ lực).
2. Inclined, Electric field, Magnetic field, Circuit.
3. Chạy `node scripts/perf-audit.cjs dist <label>` để so sánh với số đo trong handoff mục 10.
4. Antigravity review vòng 2 có screenshot (cần cung cấp tên file cụ thể trong prompt vì agy không liệt kê được thư mục).

## Đợt Claude độc lập (2026-12-01)

Báo cáo: `CLAUDE_INDEPENDENT_FINAL_REVIEW.md`; bằng chứng: `evidence/claude-final/`. Trạng thái: **RELEASE CANDIDATE — REMAINING VALIDATION REQUIRED**. Release gate 328/328 + 71/71, audit khoa học 19/19, axe 0 vi phạm (144 incomplete), Firefox/WebKit 26/26. Chưa commit/push/deploy.
