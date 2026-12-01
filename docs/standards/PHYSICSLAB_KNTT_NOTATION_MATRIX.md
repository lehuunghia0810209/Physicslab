# PhysicsLab — Bảng chuẩn ký hiệu theo SGK Kết nối tri thức (KNTT, GDPT 2018)

Ngày lập: 2026-12-01. Phạm vi: 13 mô phỏng, Laboratory, Learning, Teacher Studio, chế độ trình chiếu.

## Nguồn và mức xác minh

Phiên này **không truy cập được bản SGK gốc** của NXB Giáo dục Việt Nam. Vì vậy:
- Không có mục nào được ghi là `VERIFIED FROM TEXTBOOK`.
- Không ghi số trang.
- Số bài chỉ dẫn lại theo các trang chép nội dung sách.

Bằng chứng: `docs/standards/evidence/antigravity-kntt-notation-research.md`, gồm trích đoạn và URL do Antigravity tìm qua Google. Claude tự kiểm tra lại bằng tìm kiếm web và đọc trang vietjack.com, loigiaihay.com.

| Mức | Ý nghĩa |
|---|---|
| **SEC** | VERIFIED FROM SECONDARY REFERENCE: Claude tự đọc được trên trang chép lại nội dung SGK hoặc lời giải theo SGK. |
| **SEC-snippet** | Chỉ có trích đoạn kết quả tìm kiếm của Antigravity; Claude chưa đọc trọn trang. |
| **STD** | STANDARD PHYSICS CONVENTION: quy ước vật lí chuẩn, dùng khi nội dung vượt ngoài SGK. |
| **TCR** | TEACHER CONFIRMATION REQUIRED: cần giáo viên đối chiếu với sách in. |

Một ký hiệu có thể mang nhiều nghĩa. Bảng này chỉ thống nhất **trong từng ngữ cảnh**:
- **p**: áp suất (khí), động lượng (va chạm).
- **P**: trọng lực, trọng lượng; công suất dùng **𝒫**.
- **A**: công; biên độ dao động là A, đơn vị ampe cũng là A.
- **F**: lực; tiêu điểm trong hình quang học cũng là F.
- **v**: vận tốc vật, nhưng là tốc độ truyền sóng trong mô phỏng sóng.

## Bảng ký hiệu

| Simulation | Đại lượng | Ký hiệu trước đợt này | Ký hiệu chuẩn (đã áp dụng) | Đơn vị | Công thức | Lớp/Bài/Nguồn | Độ tin cậy | Hành động |
|---|---|---|---|---|---|---|---|---|
| Thấu kính | Khoảng cách vật | dₒ | **d** | m | — | KHTN 9 KNTT, Bài 8–10 | SEC | Đổi (mô phỏng, Lab, Learning, nhiệm vụ) |
| Thấu kính | Khoảng cách ảnh | dᵢ, dʹ (U+02B9) | **d′** (U+2032); d′ < 0 với ảnh ảo trong công thức mở rộng | m | — | KHTN 9 KNTT | SEC (d′), TCR (dấu) | Đổi, thống nhất ký tự ′ |
| Thấu kính | Chiều cao vật / ảnh | hₒ, hᵢ (có dấu) | **h**, **h′** (hiển thị là độ dài); chiều ảnh ghi riêng bằng chữ | m | h′/h = d′/d (ảnh thật) | KHTN 9 KNTT (lời giải bài kính lúp) | SEC | Đổi; CSV giữ h′ có dấu và ghi chú |
| Thấu kính | Độ phóng đại | m (có dấu) | **h′/h** (độ lớn) + "ngược/cùng chiều"; cột dữ liệu −d′/d (có dấu) | lần | h′/h = d′/d | KHTN 9 không dùng k | SEC-snippet | Đổi hiển thị; mô hình giữ giá trị có dấu |
| Thấu kính | Công thức thấu kính | 1/f = 1/dₒ + 1/dᵢ | **1/f = 1/d + 1/d′**, ghi là mở rộng có quy ước dấu | m⁻¹ | — | Không có trong KHTN 9 KNTT (trích đoạn); bài Learning "11-lens-extension" | SEC-snippet, TCR | Giữ, gắn nhãn mở rộng |
| Sóng | Tốc độ truyền sóng | c (đợt trước) | **v** (c dành cho ánh sáng) | m/s | v = λf, λ = v/f | Vật lí 11 KNTT, Bài 8 | SEC | Đổi (mô phỏng, Lab) |
| Sóng | Li độ phần tử | y | **u** | m | u = A sin(kx − ωt + φ) | Vật lí 11 KNTT ("đồ thị (u – x)") | SEC (chỉ tiêu đề), TCR | Đổi |
| Sóng | Vận tốc dao động phần tử | "u" | "Vận tốc dao động của phần tử" (không dùng chữ u) | m/s | — | Tránh trùng với u | STD | Đổi |
| Khí lí tưởng | Áp suất | P | **p** | Pa | pV = nRT | Vật lí 12 KNTT, Bài 9–11 | SEC | Đổi (mô phỏng, Lab, nhiệm vụ, đồ thị p–V) |
| Khí lí tưởng | Định luật I | ΔU = Q − W (W khí sinh ra) | **ΔU = A + Q**, A > 0 khi khí nhận công | J | A = −W | Vật lí 12 KNTT, Bài 2 | SEC | Đổi hiển thị A = −W; bài Learning "12-thermal" viết lại theo SGK |
| Ma sát | Ma sát nghỉ / trượt | fₛ, fₖ, "F mst", Fms | **Fₘₛₙ**, **Fₘₛₜ** | N | Fₘₛₜ = μN | Vật lí 10 KNTT, Bài 18 | SEC-snippet | Đổi (mô phỏng, Learning, registry) |
| Ma sát | Hệ số ma sát | μₛ, μₖ, μs, μk | **μₙ** (nghỉ), **μₜ** (trượt); SGK chỉ nêu μ trượt | — | Fₘₛₙ ≤ μₙN | Vật lí 10 KNTT (μ) + quy ước Việt Nam | STD, TCR | Đổi |
| Newton | Hợp lực | Fnet, F_hợp | **ΣF** | N | a = ΣF/m | Vật lí 10 KNTT | STD | Đổi |
| Công – năng lượng | Công | W (bài Learning) | **A** | J | A = F·s·cos α | Vật lí 10 KNTT, Bài 23 | SEC-snippet | Đổi bài "10-energy" |
| Công – năng lượng | Động năng / thế năng / cơ năng | K, U, E | **Wđ**, **Wt**, **W** | J | W = Wđ + Wt; ΔWđ = A | Vật lí 10 KNTT, Bài 25–26 | SEC-snippet | Đổi bài "10-kinetic", "11-osc-energy", "11-damping" |
| Lò xo | Cơ năng dao động | E = ½kA² | **W = ½kA²** | J | x = A cos(ωt + φ), ω = √(k/m) | Vật lí 11 KNTT (dao động) | STD | Đổi |
| Hooke (Lab) | Độ biến dạng | Δx, F = kΔx | **Δℓ**, **Fđh = kΔℓ** | m, N | Fđh = k\|Δℓ\| | Vật lí 10 KNTT, Bài 33 | SEC-snippet | Đổi |
| Ném xiên | Góc ném | θ | **α** | ° | L = v₀² sin 2α / g (cùng độ cao); H = v₀² sin²α / (2g) | Vật lí 10 KNTT, Bài 12 | SEC-snippet | Đổi; mô hình dùng nghiệm tổng quát khi h₀ ≠ 0 |
| Ném xiên | Tầm xa / tầm cao / độ cao đầu | L, H, h₀ | giữ **L**, **H**, **h₀** | m | y = h₀ + v₀ sin α·t − ½gt² | Vật lí 10 KNTT (ném ngang dùng H cho độ cao đầu) | SEC-snippet, TCR | Giữ h₀ để không trùng H |
| Mặt phẳng nghiêng, công | Góc | θ | **α** | ° | Pₓ = P sin α, N = P cos α | Vật lí 10 KNTT | SEC-snippet | Đổi |
| Mặt phẳng nghiêng | Phản lực chặn | — | **Q** (≥ P sin α − μN) | N | Fₘₛₙ + Q = P sin α | Mở rộng của mô phỏng | STD | Giữ |
| Va chạm | Động lượng | p | **p** | kg·m/s | p = mv | Vật lí 10 KNTT, Bài 28 | SEC-snippet | Giữ |
| Va chạm | Hệ số phục hồi | e | **e** (mở rộng) | — | — | Ngoài SGK (chỉ có va chạm đàn hồi/mềm) | STD | Giữ, là nội dung mở rộng |
| Điện trường | Cường độ điện trường | E (N/C) | **E (V/m)**, ghi chú 1 V/m = 1 N/C | V/m | E = k\|Q\|/(εr²), k ≈ 9·10⁹ | Vật lí 11 KNTT, Bài 17 | SEC-snippet | Đổi đơn vị (mô phỏng, Learning) |
| Điện trường | Vectơ | E⃗ (ô vuông trên Windows) | **E** in đậm khi là vectơ | — | E = Σ kqᵢrᵢ/\|rᵢ\|³ | STD | STD | Đã sửa hiển thị |
| Mạch điện | Suất điện động / công suất | (chỉ ghi V), P | **ℰ**, **𝒫** | V, W | 𝒫 = I²R; nguồn lí tưởng r = 0 nên U = ℰ | Vật lí 11 KNTT, Bài 24–25 | SEC-snippet | Đổi công suất; nguồn ghi giá trị ℰ |
| Từ trường | Từ thông | Φ (Wb) | **Φ** (mWb trong giao diện) | Wb | Φ = BS cos α | Vật lí 12 KNTT, Bài 16 | SEC-snippet | Giữ |
| Từ trường | Suất điện động cảm ứng | ε | **ℰ** (SGK 12 có thể viết e_c) | V | ℰ = −N ΔΦ/Δt | Vật lí 12 KNTT, Bài 16 | SEC-snippet, TCR | Đổi về ℰ, khớp bài Learning |
| Từ trường | Lực Lorentz | F = qvB sinθ | **F = \|q\|vB sin α**, ghi "mở rộng ngoài SGK Vật lí 12" | N | r = mv⊥/(\|q\|B) | Không có trong Vật lí 12 KNTT | SEC-snippet | Gắn nhãn mở rộng |
| Learning (Final Closure) | Tầm xa | R | **L** | m | L = v₀√(2H/g); L = v₀² sin 2α/g (h₀ = 0) | Vật lí 10 KNTT, Bài 12 | SEC-snippet | Đổi bài "10-freefall", "10-projectile", trang Công cụ, nhiệm vụ khám phá |
| Learning | Công / công suất cơ | W, P | **A**, **𝒫** | J, W | 𝒫 = A/t = Fv cos α | Vật lí 10 KNTT, Bài 24 | SEC-snippet | Đổi bài "10-power"; "11-electric-power" dùng 𝒫 = UI |
| Learning | Gia tốc hướng tâm | ac | **aₕₜ** | m/s² | aₕₜ = v²/r = ω²r | Quy ước SGK Việt Nam | STD, TCR | Đổi bài "10-circular" |
| Learning | Điện trở tương đương | Req | **Rtđ** | Ω | Rtđ = R₁ + R₂; 1/Rtđ = 1/R₁ + 1/R₂ | Quy ước SGK Việt Nam (đã có trong `curriculum.js`) | STD | Đổi bài "11-circuit" |
| Learning | Nhiệt độ Celsius | T (°C) | **t** (°C); T dành cho kelvin | °C | T = t + 273,15 | Vật lí 12 KNTT (thang nhiệt độ) | STD | Đổi bài "12-phase", "12-calorimetry" |
| Learning | Hoạt độ phóng xạ | A | **H** (tránh trùng số khối A) | Bq | H = λN | Vật lí 12 KNTT (phóng xạ) | STD, TCR | Đổi bài "12-nuclear" |
| Learning | Điện áp hiệu dụng | U_rms | **U** (biên độ U₀) | V | U = U₀/√2 | Chuyên đề Vật lí 12 | STD | Đổi bài "12-ac-elective" |
| Learning | Công thoát / động năng cực đại | W, K_max | **A**, **Wđmax** | eV, J | Wđmax = hf − A | Chuyên đề Vật lí 12 | STD, TCR | Đổi bài "12-quantum-elective" |
| Learning | Năng lượng liên kết | E_liên kết | **Wlk** | J, MeV | Wlk = Δm·c² | Vật lí 12 KNTT | STD | Đổi bài "12-atom" |

## Quy tắc hiển thị

- **Chỉ số dưới.**
  - Trong văn bản thường: dùng ký tự Unicode (Fₘₛₜ, μₙ, v₀).
  - Trong SVG: dùng `<tspan>`.
  - Không dùng dấu gạch dưới trong chữ hiển thị.
- **Phẩy trên:** dùng ′ (U+2032), không dùng ʹ (U+02B9) hay dấu nháy.
- **Vectơ:**
  - "X⃗" trong nội dung được `src/app/vector-notation.js` vẽ lại bằng CSS, vì Segoe UI thiếu U+20D7.
  - Trong mô phỏng điện trường dùng chữ in đậm.
- **Định dạng số:** hiển thị theo locale vi-VN (dấu phẩy thập phân). Dữ liệu, CSV và localStorage giữ số máy (dấu chấm).
