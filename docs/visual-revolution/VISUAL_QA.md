# Visual Revolution — Visual QA & so sánh trước/sau

Ngày: 2026-11-27. Ảnh trong `evidence/<route>/`:

- `baseline.jpg`: trước nâng cấp, toàn trang 1440 px.
- `desktop-dark.jpg`, `desktop-light.jpg`: vùng mô phỏng ở 1280 px.
- `mobile-light.jpg`: vùng mô phỏng ở 390 px.

Ảnh "sau" được chụp lại sau khi xử lý review vòng 2. Thư mục `docs/` không nằm trong bundle.

Cách chụp: Playwright Chromium headless trên dev server; chạy khoảng 1,1 s rồi Pause. Cả 39 ảnh "sau" đều không lỗi console và không tràn trang. Chưa kiểm tra trên Firefox, Safari, thiết bị thật, máy chiếu thật hay screen reader thật.

## Quy ước chung

Màu vectơ:

| Màu | Đại lượng |
| --- | --- |
| Cam | F (lực tác dụng) |
| Xanh lam | F_ms (ma sát) |
| Tím | P, Pₓ, Pᵧ |
| Xanh lá | N |
| Ngọc | v, p₁ |
| Xanh dương nhạt | v₂, p₂ |
| Hồng | a |
| Vàng nhạt | p hệ, θ |

Quy tắc vẽ:

- Trong một sơ đồ lực, mọi lực dùng **cùng một tỉ lệ**. Vectơ bị cắt bớt cho vừa khung có dấu rút gọn (//).
- Ma sát nghỉ vẽ nét đứt, ma sát trượt vẽ nét liền.
- Ảnh ảo vẽ nét đứt và mờ; tia kéo dài không có mũi tên chiều truyền.
- Mọi hình vẽ lấy từ `model.at(t)` hoặc `profile(t)`. Renderer không tự tích phân.

## Theo mô phỏng

| Mô phỏng | Thay đổi chính | Kiểm chứng vật lí đã chạy | Còn tồn tại |
| --- | --- | --- | --- |
| Newton | Khối 2.5D, mặt bàn theo μ, thước m (số nằm trên vectơ), hoạt nghiệm, sơ đồ F/Fms/P/N, v, a tỉ lệ cố định | ma sát nghỉ a = 0, Fms = F; m = 30 kg có dấu rút gọn; khối chạy hết ray với F = 80 N, m = 1 kg | Tay nắm "nhảy" khi đổi lực vì model đặt lại t = 0 (giữ semantics) |
| Mặt phẳng nghiêng | Hệ trục Ox dọc dốc / Oy pháp tuyến, P → Pₓ, Pᵧ (hình bình hành), N, F_ms nghỉ/trượt, cung θ; hiện lực mặc định | P = 39,24; Pₓ = 19,62 = P sin30°; N = 33,98 = P cos30°; F_mst = 8,50 = μN | Tỉ lệ lực chuẩn hóa theo P (80 px) trong mỗi cấu hình |
| Ma sát | Lực kế kim đo \|F\|, dây kéo, F/Fms/P/N, thanh so sánh \|F\| với F_ms,max | F = 22 > 19,62 → trượt, F_mst = 12,26 | Mobile còn chật |
| Công – năng lượng | Mốc đầu, cờ đích s, thước d, F nghiêng θ, F cos θ, cung θ, Fms; nhãn "W hợp lực" | F cos30° = 20,78 N | Không vẽ P/N (tập trung vào công) |
| Va chạm | Xe có bánh, ray, mặt trước chạm đúng lúc va chạm, v₁/v₂, giản đồ p₁ + p₂ = p hệ, nhãn e | m₁ = 2, v₁ = 4, m₂ = 3, e = 0,8 → v₁′ = −0,32; v₂′ = 2,88; p = 8 trước/sau | Nhãn mobile được rút gọn |
| Lò xo | Lò xo xoắn 2.5D co giãn, tường, ray, F_đh = −kx từ mép vật | x = −0,49 m → F = +7,83 N (k = 16) | — |
| Ném xiên | Bệ phóng xoay θ, thước góc, tháp h₀, điểm rơi L, chấm Δt đều | L = 40,77 m = v₀² sin2θ / g | Nhãn vₓ/vᵧ (renderer cũ) đã tăng cỡ chữ nhưng vẫn gần nhau ở đỉnh |
| Sóng | Bộ rung, ngàm/trụ + vòng, 33 hạt chỉ dao động dọc, thước λ/A, bao sóng dừng, N/B (λ nhỏ dùng chấm) | x hạt bất biến theo t; vòng bám li độ đầu dây; nút tại nλ/2 | — |
| Mạch điện | Ký hiệu nguồn chuẩn (bản dài +), điện trở hình chữ nhật, mũi tên **dòng điện quy ước** kèm chú thích (electron ngược chiều; tốc độ/độ sáng định tính) | solver: V(a) − V(b) = 9 V, dây ra từ cực + có I = +0,75 A | Bàn mạch trên mobile phải cuộn ngang (thiết kế cũ) |
| Điện trường | **Sửa tỉ lệ trục không đều** (102,8 / 87,5 px/m → cùng 87,5 px/m), điện tích dạng cầu + quầng ∝ \|q\|, nhãn q, mũi tên chiều trên đường sức theo E thật, E tại đầu dò có giá trị | Mũi tên ra từ q > 0, vào q < 0; E tại (0; 1) theo +x | — |
| Từ trường | Lorentz: v tiếp tuyến (sai phân của model) ⟂ F, hạt mang dấu q, giá trị F. Faraday: ⊗/⊙ đổi chiều và co giãn theo Φ/BS, điện kế G kim ∝ I/I_max | v ⟂ F hướng tâm | Mô phỏng không có nam châm N/S nên không vẽ thêm |
| Thấu kính | Ray cm, con trượt, kẹp, A/B/A′/B′/O/F/F′/2F/2F′, ảnh thật đặc / ảo đứt; **màn chắn tia** (sau màn chỉ còn vệt mờ), ảnh vẽ trên màn | 2F → 2F′, k = −1; trong F: dᵢ = −0,1 m, k = 2 | Thang logarit của vị trí vật/ảnh không áp dụng (thang tuyến tính) |
| Khí lí tưởng | Nhiệt kế K tuyến tính, bộ trao đổi nhiệt theo dấu dQ/dt | đẳng áp giãn nở: T tăng, nhận nhiệt; đẳng nhiệt: T = 300 K | Piston dùng thang logarit (đã có trong code cũ, có ghi chú trên trang) |

## Review độc lập (Antigravity)

Người dùng đã cho phép bỏ Anti trong vòng 30/11 nếu không khả dụng. Các kiểm tra mới là QA do Codex thực hiện; kết quả review Anti ngày 27 dưới đây vẫn chỉ là lịch sử.

**Bổ sung 2026-11-30:** các ảnh `evidence/final-audit/` và `scientific-current.json` ghi nhận vòng audit/sửa lỗi sau review dưới đây. Xem `CODEX_TO_CLAUDE_HANDOFF.md` để phân biệt kết quả hiện tại với lịch sử; ảnh mới và kiểm thử Codex không được coi là retest độc lập của Anti.

- **Vòng 1** (claude-opus-5-5-high): chỉ đọc code và diff, không mở được ảnh. 12 phát hiện, xem `CHECKPOINT.md`.
- **Vòng 2** (claude-opus-5-5-high): mở thật 31 file, gồm 13 ảnh hiện tại, 13 baseline và 5 model. Đối chiếu số liệu với model.
  - Điểm tự đánh giá của agy (chưa phải đánh giá của giáo viên thật):

    | Mô phỏng | Điểm |
    | --- | --- |
    | Mạch điện, Điện trường, Thấu kính, Sóng | 8 |
    | Ma sát, Newton, Ném xiên, Lò xo | 7 |
    | Khí lí tưởng, Từ trường, Công – năng lượng | 6 |
    | Mặt phẳng nghiêng (lực đang ẩn trong ảnh chụp) | 5 |
    | Va chạm | 4 |

  - Đã xử lý:
    - Xe va chạm chồng nhau trước khi chạm.
    - Nhãn W gây hiểu nhầm.
    - Thước 0–5 không đơn vị.
    - Tia xuyên qua màn.
    - Ảnh A′B′ bị màn che.
    - Lỗi "đẩy" và "kéo" không nhất quán.
    - Mặt phẳng nghiêng ẩn lực mặc định.
    - "KÉO XE" nhưng vật là khối.
    - Tỉ lệ trục không đều ở Điện trường (đã tự kiểm tra lại: đúng là lỗi).
    - Nhiệt kế thiếu đơn vị.
  - Chưa xử lý: hạt 1 C "không thực tế" (tham số của model); thang logarit của piston (thiết kế cũ có ghi chú).
  - Chưa chụp lại ảnh để Antigravity chấm lại sau khi sửa.
