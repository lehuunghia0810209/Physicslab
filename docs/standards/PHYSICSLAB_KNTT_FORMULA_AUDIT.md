# PhysicsLab — Kiểm toán công thức theo SGK Kết nối tri thức

Ngày 2026-12-01. Đây là vòng chuẩn hóa học thuật bổ sung, thực hiện sau Final User Acceptance (`docs/visual-revolution/FINAL_ACCEPTANCE.md`).

Ký hiệu và mức tin cậy: xem `PHYSICSLAB_KNTT_NOTATION_MATRIX.md`. Không mục nào được xác minh trực tiếp từ sách in. Nguồn được dùng là các trang chép lại nội dung SGK, liệt kê trong `evidence/`.

## 1. Danh mục công thức theo mô phỏng

Mọi mục đều có oracle độc lập (kỳ vọng tính từ công thức) trong `tests/`.

| Mô phỏng | Công thức dùng trong mô hình | Điều kiện áp dụng | Nguồn đối chiếu | Kiểm chứng |
|---|---|---|---|---|
| Ném xiên | x = v₀ cos α·t; y = h₀ + v₀ sin α·t − ½gt²; vₓ = v₀ cos α; v_y = v₀ sin α − gt; t chạm đất = [v₀ sin α + √((v₀ sin α)² + 2gh₀)]/g; L = vₓ·t; H = h₀ + (v₀ sin α)²/(2g) | Bỏ qua lực cản; g không đổi. Công thức SGK L = v₀² sin 2α/g **chỉ đúng khi h₀ = 0**; mô hình dùng nghiệm tổng quát. | Vật lí 10 KNTT, Bài 12 | `scientific-oracles.test.js` (7 cấu hình × 4 giá trị g, gồm h₀ ≠ 0) |
| Mặt phẳng nghiêng | Pₓ = P sin α; N = P cos α; trượt khi P sin α > μN, khi đó a = g(sin α − μ cos α); chạm chặn với v = √(2as), sau đó nằm yên: Fₘₛₙ + Q = P sin α, Fₘₛₙ ≤ μN | Vật trượt không lăn; một hệ số μ cho cả nghỉ và trượt; va chạm mềm ở chặn | Vật lí 10 KNTT (lực ma sát, phân tích lực) | `incline-release.test.js`, `inclined.test.js` |
| Newton | a = ΣF/m; ΣF = F − Fₘₛₜ khi trượt; Fₘₛₜ = μmg ngược chiều v; ma sát nghỉ cân bằng lực khi \|F\| ≤ μmg; đổi lực giữa chừng nối tiếp x, v | Mặt ngang; lực không đổi trong từng đoạn | Vật lí 10 KNTT, Bài 15–18 | `newton.test.js`, `newton-continuation.test.js` |
| Ma sát | Fₘₛₙ ≤ μₙN; Fₘₛₜ = μₜN; a = ΣF/m | μₜ ≤ μₙ; mặt ngang | Vật lí 10 KNTT, Bài 18 (μ trượt) | `friction.test.js`, `claude-independent-oracles.test.js` |
| Công – năng lượng | A = F·s·cos α; Aₘₛ = −μ(mg − F sin α)·s; ΔWđ = ΣA | Lực không đổi; vật không rời mặt | Vật lí 10 KNTT, Bài 23–25 | `work-energy.test.js` |
| Va chạm | p = mv; Σp trước = Σp sau; e = (v₂ − v₁)/(u₁ − u₂) | Va chạm một chiều; **e là mở rộng** (SGK chỉ có va chạm đàn hồi và mềm) | Vật lí 10 KNTT, Bài 28–29 | `momentum.test.js` (e = 0; 0,6; 1) |
| Lò xo | x = A cos(ωt + φ); ω = √(k/m); F = −kx; W = Wđ + Wt = ½kA² | Không ma sát; trong giới hạn đàn hồi | Vật lí 11 KNTT (dao động); Vật lí 10 KNTT, Bài 33 (Fđh = k\|Δℓ\|) | `oscillation.test.js`, oracle cơ năng |
| Sóng | v do dây quy định; λ = v/f; u = A sin(kx − ωt + φ); sóng dừng u = 2A sin kx cos(ωt + φ); giao thoa u = u₁ + u₂ | Dây một chiều, không tán sắc; **sóng dừng trên dây hai đầu cố định chỉ có khi L = nλ/2** (mô phỏng biểu diễn dạng lí tưởng và có ghi chú) | Vật lí 11 KNTT, Bài 8–10 | `waves.test.js`, `lab-experiments.test.js` (v không đổi khi đổi f) |
| Mạch điện | Định luật Ohm U = IR; định luật Kirchhoff cho nút và vòng; 𝒫 = UI = I²R; bộ pin giống nhau mắc song song có E_b = ℰ | **Nguồn lí tưởng (r = 0) nên U nguồn = ℰ**; ampe kế 0,02 Ω, vôn kế 10⁷ Ω | Vật lí 11 KNTT, Bài 22–25 (U = ℰ − Ir, I = ℰ/(R + r)) | `circuit-kirchhoff-oracles.test.js` (8 nhóm, KCL, cân bằng công suất) |
| Điện trường | E = Σ k qᵢ rᵢ/\|rᵢ\|³ (cộng vectơ); V = Σ k qᵢ/\|rᵢ\|; k = 8,99·10⁹ N·m²/C² | Chân không (ε = 1); điện tích điểm; không đo tại khoảng cách < 8 cm | Vật lí 11 KNTT, Bài 16–19 | `electric-field.test.js`, `field-lines-oracles.test.js` |
| Từ trường | Φ = BS cos α (trong mô hình Φ = BS cos ωt); ℰ = −N ΔΦ/Δt (Δt → 0); I = ℰ/R; lực Lorentz F = \|q\|vB sin α, r = mv⊥/(\|q\|B) | Từ trường đều; **lực Lorentz là mở rộng ngoài Vật lí 12 KNTT** | Vật lí 12 KNTT, Bài 16 | `electromagnetism.test.js`, oracle Lenz 4 trường hợp, oracle quỹ đạo Lorentz |
| Thấu kính | Ảnh thật: h′/h = d′/d; mở rộng: 1/f = 1/d + 1/d′ với quy ước dấu (d′ < 0 với ảnh ảo) | Thấu kính mỏng hội tụ; tia gần trục | KHTN 9 KNTT, Bài 8–10 (dựng hình, tam giác đồng dạng) | `optics.test.js` (bộ số liệu của giáo viên), `optical-screen-focus.test.js` |
| Khí lí tưởng | pV = nRT; U = 3nRT/2 (đơn nguyên tử); ΔU = A + Q với A = −W | Quá trình chuẩn tĩnh; khí đơn nguyên tử | Vật lí 12 KNTT, Bài 2, 9–11 | `ideal-gas.test.js`, `scientific-oracles.test.js`; kiểm tra trong trình duyệt: A = −nRT ln 2 = −1 728,9 J khi giãn đẳng nhiệt V → 2V ở 300 K |

## 2. Khác biệt so với phiên bản trước

**Không đổi bất kỳ hàm mô hình vật lí nào.** Mọi thay đổi chỉ nằm ở ký hiệu, hiển thị và nội dung giải thích:
- **Thấu kính:**
  - Ký hiệu chuyển sang d, d′, h, h′, h′/h.
  - Ô "Độ phóng đại" trước đây hiện −0,5 (có dấu); nay hiện độ lớn h′/h = 0,5, chiều ảnh ghi bằng chữ.
  - Chiều cao vật mặc định là 0,05 m (thay đổi từ đợt trước).
- **Sóng:** đổi c → v (sửa lại ký hiệu do chính đợt trước đưa vào); y → u; nhãn vận tốc phần tử không còn dùng chữ u.
- **Khí:**
  - P → p.
  - "Công W" (công khí sinh ra) → "Công khí nhận A" = −W.
  - Phương trình hiển thị viết ΔU = A + Q.
  - Bài Learning "12-thermal" chuyển sang quy ước SGK; đáp số các ví dụ không đổi.
- **Ma sát, Newton:** μₛ/μₖ, fₛ/fₖ, Fnet → μₙ/μₜ, Fₘₛₙ/Fₘₛₜ, ΣF; "ma sát động" → "ma sát trượt".
- **Năng lượng:** trong 4 bài Learning, W/K/U/E đổi thành A/Wđ/Wt/W (công; động năng, thế năng, cơ năng); d đổi thành s trong A = F·s·cos α.
- **Góc:** θ → α trong 20 file.
- **Điện:** N/C → V/m; ε → ℰ; P → 𝒫 cho công suất ở bàn mạch; Δx → Δℓ, Fđh = kΔℓ ở bàn Hooke.

## 3. Giữ nguyên có chủ đích

- **Nghiệm tổng quát của ném xiên** cho h₀ ≠ 0. Không dùng L = v₀² sin 2α/g khi điểm ném và điểm rơi khác độ cao.
- **Giá trị có dấu trong mô hình và CSV** (độ phóng đại, chiều cao ảnh, công W của khí). Đổi chúng sẽ làm sai lệch dữ liệu học sinh đã lưu; nhãn cột đã ghi rõ dấu.
- **Khóa localStorage, schema và id của DOM.**

## 4. Cần giáo viên xác nhận

**Thang mức tin cậy** (giống `PHYSICSLAB_KNTT_NOTATION_MATRIX.md`):
- **SEC**: Claude đã tự đọc trên trang chép lại nội dung SGK.
- **SEC-snippet**: chỉ có trích đoạn tìm kiếm của Antigravity (`evidence/antigravity-kntt-notation-research.md`).
- **STD**: quy ước vật lí chuẩn.
- **TCR**: cần đối chiếu sách in.

Chưa mục nào được đối chiếu với sách in. Cũng không ghi số trang, vì chưa đọc bản gốc.

| # | Công thức / ký hiệu | Đang dùng ở đâu | Nguồn đã kiểm tra | Mức chắc chắn | Rủi ro hiểu nhầm | Đề xuất cho giáo viên |
|---|---|---|---|---|---|---|
| 1 | Thấu kính: 1/f = 1/d + 1/d′; quy ước d′ < 0 khi ảnh ảo; nhãn lớp "11 (mở rộng)" | Mô phỏng `lens` (ô công thức mở rộng); bài "11-lens-extension" (ví dụ 2: d = 5 cm ⇒ d′ = −10 cm); câu hỏi "11-lens-extension-q1" | Trích đoạn Antigravity về KHTN 9 KNTT, Bài 8–9: SGK chỉ dạy dựng ảnh và tam giác đồng dạng, không có công thức đại số, không có d′ < 0 | "KHTN 9 không có công thức": SEC-snippet. Quy ước dấu: STD | Học sinh chỉ quen d, d′ là độ dài dương, nên có thể hiểu d′ = −10 cm là "khoảng cách âm". Tài liệu ngoài cũng hay viết 1/f = 1/d − 1/d′ cho ảnh ảo, với d′ > 0 | Chọn một trong hai cách. (a) Giữ công thức có dấu và nhãn "mở rộng", thêm câu "d′ < 0 nghĩa là ảnh ảo, cùng phía vật". (b) Chỉ hiện độ dài dương, ghi chiều ảnh bằng chữ. Về nhãn lớp, đề xuất "Kiến thức nền KHTN 9 · mở rộng THPT" |
| 2 | Sóng: u là li độ phần tử, u = A sin(kx − ωt + φ); v là tốc độ truyền | Mô phỏng `wave-on-string`. Các bài "11-wavelength", "11-standing", "wave-discovery" chỉ dùng v, λ, f, T, không dùng u | Trích đoạn: tiêu đề "đồ thị (u – x)" trong Vật lí 11 KNTT, Bài 8 | u: SEC, nhưng chỉ dựa vào tiêu đề. v và λ = v/f: SEC | Nếu SGK dùng x hoặc y cho li độ, học sinh có thể nhầm u với vận tốc (một số tài liệu cũ dùng u cho vận tốc). Mô phỏng đã bỏ chữ u khỏi nhãn vận tốc phần tử | Mở Bài 8 Vật lí 11 KNTT, xem chữ dùng cho li độ trong phương trình và trên trục đồ thị. Nếu không phải u thì chỉ đổi nhãn hiển thị, không đụng mô hình |
| 3 | Hệ số ma sát μₙ (nghỉ), μₜ (trượt); lực Fₘₛₙ, Fₘₛₜ | Mô phỏng `friction`, `newton`, `inclined-plane`. Bài "10-friction": vòng này đổi thêm μ → μₜ trong ví dụ mặt dốc | Trích đoạn Vật lí 10 KNTT, Bài 18: "hệ số ma sát trượt, kí hiệu là μ"; Fₘₛ = μN; có ký hiệu Fₘₛₜ | μ trượt: SEC-snippet. Cặp μₙ/μₜ: quy ước phổ biến (STD) | SGK có thể không định nghĩa hệ số ma sát nghỉ, nên μₙ có thể là kiến thức ngoài sách. Mô phỏng mặt phẳng nghiêng dùng chung một μ cho nghỉ và trượt | Xác nhận có giữ μₙ (ngưỡng trượt) không. Nếu bỏ: ghi "lực ma sát nghỉ cực đại F₀" và chỉ giữ μ cho ma sát trượt |
| 4 | Suất điện động cảm ứng: ứng dụng dùng ℰ, SGK có thể dùng e_c | Mô phỏng `magnetic-field` (ℰ = −N ΔΦ/Δt). Bài "12-induction": vòng này đổi chữ "emf" thành "suất điện động" | Trích đoạn Vật lí 12 KNTT, Bài 16: e_c = −N ΔΦ/Δt | e_c: SEC-snippet | Học sinh gặp ℰ ở bài nguồn điện (lớp 11) và e_c trong SGK 12. Hai ký hiệu cho cùng một đại lượng dễ gây lúng túng, nhưng không sai vật lí | Nếu sách in dùng e_c thì đổi nhãn hiển thị ở mô phỏng và bài "12-induction". Khóa dữ liệu `emf` giữ nguyên |
| 5 | Ném ngang: SGK dùng H cho độ cao ban đầu; ứng dụng dùng h₀, bài "10-freefall" dùng h | Mô phỏng `projectile-motion`; bài "10-freefall", "10-projectile". Vòng này đổi tầm xa R → L | Trích đoạn Vật lí 10 KNTT, Bài 12: ném ngang t = √(2H/g), L = v₀√(2H/g); ném xiên H = v₀² sin²α/(2g) | SEC-snippet | Dùng H cho cả độ cao ném ngang lẫn tầm cao ném xiên thì trùng chữ khi hai đại lượng cùng hiển thị. Dùng h₀ thì lệch chữ so với SGK | Mô phỏng giữ h₀, vì cùng lúc phải hiện tầm cao H. Bài "10-freefall" có thể ghi "h (SGK kí hiệu H)" |
| 6 | Mặt phẳng nghiêng, vật tựa vào chặn: Fₘₛₙ + Q = P sin α; hình vẽ chọn trường hợp Fₘₛₙ = μN | Mô phỏng `inclined-plane`, sau khi vật chạm chặn | Không có trong SGK. Mô hình có oracle `incline-release.test.js` | STD | Đây là bài toán không xác định tĩnh: tổng Fₘₛₙ + Q đúng, nhưng cách chia giữa hai lực là giả thiết. Học sinh có thể tưởng Fₘₛₙ luôn đạt cực đại | Xác nhận có chấp nhận cách vẽ hiện tại không. Phương án khác: chỉ vẽ tổng phản lực song song mặt dốc |
| 7 | Khí đơn nguyên tử: U = 3nRT/2 | Mô phỏng `ideal-gas` (ΔU, Q trong các quá trình). Bài "12-thermal" không dùng công thức này | Trích đoạn Vật lí 12 KNTT, Bài 2 và 9–11: có ΔU = A + Q và pV = nRT; không thấy U = 3nRT/2 | ΔU = A + Q: SEC. U = 3nRT/2: STD | Áp dụng U = 3nRT/2 cho không khí (khí lưỡng nguyên tử) sẽ sai đáng kể. Mô phỏng có ghi giả thiết | Giữ và gắn nhãn "giả thiết khí đơn nguyên tử, ngoài SGK", hoặc ẩn giá trị ΔU ở chế độ học sinh |
| 8 | Nội dung mở rộng: hệ số phục hồi e (va chạm); lực Lorentz F = \|q\|vB sin α; công thức thấu kính có dấu | `momentum-collision`, `magnetic-field`, Explorer 3D, bài "12-magnet" | Trích đoạn: Vật lí 10 KNTT chỉ có va chạm đàn hồi và va chạm mềm; Vật lí 12 KNTT không có lực Lorentz | SEC-snippet | Học sinh có thể tưởng đây là nội dung thi. Bài "12-magnet" là bài lớp 12, nhưng phần lực Lorentz nằm ngoài SGK | Xác nhận giữ làm nội dung mở rộng có nhãn. Nếu cần bám sát SGK thì bài "12-magnet" nên ghi rõ "mở rộng" ở mục lực Lorentz |

**Điểm phát sinh khi rà soát Learning** (đã ghi vào bảng 49/49 ở mục 5):
- **"10-speed":** độ dịch chuyển đang viết Δx. Nhiều tài liệu theo KNTT dùng d. Chưa có nguồn trong `evidence/`, nên để TCR.
- **"10-energy":** A = F·s·cos α. Trích đoạn Bài 23 dùng s, nhưng một trích đoạn khác nhắc tới d.
- **"11-potential":** thế năng điện viết Wp, trong V = Wp/q. Chưa có nguồn cho ký hiệu của SGK.
- **"12-nuclear":** hoạt độ đổi A → H để không trùng số khối A ở bài "12-atom". Mức STD, chưa có trích đoạn.
- **"12-quantum-elective":** công thoát đổi W → A để không trùng cơ năng W. Mức STD.

## 5. Rà soát toàn văn 49/49 bài Learning (Final Closure Patch, 2026-12-01)

### Cách làm

1. **Lấy danh sách và xuất văn bản.** Danh sách bài lấy từ `COMPLETE_LESSONS` trong `src/data/learning/lesson-content.js`. Mỗi bài và 5 câu hỏi của bài được xuất ra văn bản thuần.
2. **Claude đọc từng dòng.** Các phần được đọc:
   - mục tiêu, đại lượng;
   - lí thuyết, công thức, điều kiện;
   - ví dụ và từng bước tính;
   - hoạt động, tóm tắt;
   - câu hỏi, đáp án đúng, đáp số, đơn vị.

   Mọi phép tính trong ví dụ và câu hỏi số đều được tính lại.
3. **Antigravity rà soát độc lập.** Model gemini-4-neon-high, chế độ chỉ đọc, rà toàn bộ 49 bài (không gồm câu hỏi). Claude kiểm tra từng nhận định trên source rồi mới sửa. Antigravity phát hiện ngộ nhận viết ngược ở "10-acceleration" và nhiều tiêu đề ví dụ sai mục, là những lỗi Claude đã bỏ sót ở lần đọc đầu.
4. **Sửa có kiểm soát.** Không thay thế hàng loạt trên toàn repo:
   - mỗi thay thế chỉ áp dụng trong khối dữ liệu của đúng một bài;
   - mỗi thay thế có số lần thay kỳ vọng;
   - sau khi sửa, đọc lại toàn bộ diff ở mức token.

### Kết quả

**32 FIXED · 15 PASS · 2 NEEDS TEACHER REVIEW · 0 BLOCKED.** Không bài nào sai đáp số hay số học.

| Bài | Trạng thái | Bằng chứng / thay đổi |
|---|---|---|
| 10-intro | PASS | Biến độc lập và biến phụ thuộc đúng; trung bình 4 s đúng |
| 10-measure | PASS | u bằng nửa độ chia; (12,40 ± 0,05) cm đúng quy tắc làm tròn |
| 10-speed | NEEDS TEACHER REVIEW | Nội dung đúng. Ký hiệu độ dịch chuyển: Δx hay d như SGK (mục 4) |
| 10-acceleration | FIXED | Ngộ nhận bị viết ngược: "Gia tốc âm luôn có nghĩa nhanh dần" → "chậm dần" |
| 10-freefall | FIXED | Tầm xa R → L (8 chỗ). SGK ném ngang: L = v₀√(2H/g) |
| 10-kinematics | PASS | v = v₀ + at; x = x₀ + v₀t + at²/2, điều kiện a không đổi |
| 10-projectile | FIXED | R → L (18 chỗ). R30/R60/R45 → L(30°)/L(60°)/L(45°). Câu hỏi: "cùng L", "L = 20²/10 = 40 m" |
| 10-forces | PASS | Hợp lực √(6² + 8²) = 10 N; thành phần F cos α khi α đo từ Ox |
| 10-equilibrium | PASS | ΣF = 0; cặp lực – phản lực đặt trên hai vật |
| 10-friction | FIXED | Ví dụ mặt dốc: μ → μₜ (μₜmg cos α; a = g(sin α − μₜ cos α) ≈ 3,27 m/s²). Thêm đơn vị g = 10 m/s² (3 chỗ) |
| 10-energy | PASS | A = F·s·cos α; ΔWđ = A. Ghi chú s/d ở mục 4 |
| 10-power | FIXED | Công W → A; công suất P → 𝒫 (𝒫 = A/Δt, 𝒫 = Fv cos α). Giữ W là đơn vị watt |
| 10-kinetic | FIXED | Thêm đơn vị g = 10 m/s². Wđ = 36 J và v = √(2gh) đúng |
| 10-momentum | FIXED | Hoạt động: "K₁, K₂, ΣK", "tổng K" → Wđ₁, Wđ₂, ΣWđ. Σp = 5 kg·m/s đúng |
| 10-circular | FIXED | ac → aₕₜ (12 chỗ); aₕₜ = v²/r = 8 m/s² |
| 10-deformation | FIXED | Δl → Δℓ (20 chỗ), thêm uΔℓ. Ví dụ tính độ dốc ghi rõ "độ biến dạng tăng thêm 10 − 4 = 6 cm" |
| 11-osc | FIXED | Ví dụ "Li độ và pha" lại tính T: đổi thứ tự hai ví dụ. "Hình chiếu toán học của dao động" → "hình chiếu của chuyển động tròn đều lên một đường kính". Điều kiện của T = 2π√(m/k): bỏ "dao động nhỏ", thay bằng "trong giới hạn đàn hồi" |
| 11-osc-energy | FIXED | Tiêu đề ví dụ khớp nội dung (cơ năng ½kA² = 1 J; Wđ = W − Wt = 0,5 J) |
| 11-damping | FIXED | Ví dụ 2 (biên độ 6, 5, 4 cm) mang tên "Cưỡng bức và cộng hưởng" → "Nhận biết dao động tắt dần từ số liệu" |
| 11-wavelength | PASS | λ = v/f = 3 m; T = 1/f; khoảng đỉnh – đáy bằng λ/2 |
| 11-standing | FIXED | Tiêu đề ví dụ khớp nội dung. λ = 2L/n = 1 m và 2 × 25 = 50 cm đúng |
| 11-interf | FIXED | Thêm "k = 0, 1, 2, …" cho điều kiện \|d₂ − d₁\|. Tiêu đề ví dụ cực đại / cực tiểu |
| 11-field | PASS | E = k\|Q\|/r² = 18 V/m; chồng chất vectơ |
| 11-potential | FIXED | "A_AB = q(V_A − V_B)" hiện nguyên dấu gạch dưới → "AAB = q(VA − VB)". Tiêu đề ví dụ khớp nội dung. Ký hiệu Wp: xem mục 4 |
| 11-capacitor | FIXED | Tiêu đề ví dụ khớp nội dung (W = CU²/2 = 0,01 J; Q = CU = 48 μC) |
| 11-current | PASS | I = U/R; ampe kế mắc nối tiếp |
| 11-electric-power | FIXED | P → 𝒫, kể cả trong A = 𝒫t. "W=J/s" → "1 W = 1 J/s". Mục "Điện năng và hiệu suất" không nói về hiệu suất → đổi thành "Điện năng tiêu thụ" |
| 11-source | FIXED | Tiêu đề ví dụ 2 "Đặc tuyến tải" → "Cường độ dòng điện trong mạch kín" (I = ℰ/(R + r) = 1 A) |
| 11-circuit | FIXED | Req → Rtđ (21 chỗ). Ví dụ mang tên "Định luật Kirchhoff" thực ra tính mạch song song → "Mạch song song" |
| 11-lens-extension | FIXED | Tiêu đề ví dụ: ảnh thật d′ = 15 cm; ảnh ảo d′ = −10 cm. Quy ước dấu: xem mục 4 |
| 11-gravity-elective | FIXED | Thêm đơn vị của G (N·m²/kg²); sửa tiêu đề ví dụ |
| 12-thermal | PASS | ΔU = A + Q: 300 J; nén đoạn nhiệt +100 J; câu hỏi khớp quy ước SGK |
| 12-temperature | FIXED | Tiêu đề ví dụ: "Đổi °C sang K" và "Đổi K sang °C" |
| 12-phase | FIXED | "T = 0 °C", "T (°C)" → t (SGK dùng t cho °C, T cho K) |
| 12-specific-heat | FIXED | "c = 900" thêm J/(kg·K); "c (J/kg·K)" → "J/(kg·K)"; sửa tiêu đề ví dụ |
| 12-calorimetry | FIXED | T₁, T₂, Tcb (°C) → t₁, t₂, tcb (34 chỗ, chỉ trong bài này). tcb = 44 °C và 40 °C đúng |
| 12-isothermal | FIXED | Tiêu đề ví dụ (nén / giãn đẳng nhiệt). p₂ = 200 kPa và V₂ = 4 L đúng |
| 12-isochoric | PASS | p/T và V/T không đổi; 200 kPa, 3 L |
| 12-magnet | NEEDS TEACHER REVIEW | Vật lí đúng: F = \|q\|vB sin α = 10⁻³ N. Lực Lorentz nằm ngoài SGK (mục 4, điểm 8) |
| 12-induction | FIXED | "emf" → "suất điện động" (14 chỗ). Chọn ℰ hay e_c: xem mục 4 |
| 12-magnetic-force | FIXED | Phân tích ví dụ 1 chép nhầm từ bài lực Lorentz ("Vận tốc vuông góc từ trường") → "Dây vuông góc từ trường" |
| 12-atom | FIXED | "E_liên kết" → "Wlk = Δm·c²"; sửa tiêu đề ví dụ 2 (tính số khối) |
| 12-half-life | PASS | N = N₀/2ⁿ: 1000 hạt; tỉ lệ 1/4 |
| 12-nuclear | FIXED | Hoạt độ A → H, tránh trùng số khối A (H = λN = 10 Bq; H₀/2² = 20 Bq); sửa tiêu đề ví dụ |
| 12-ac-elective | FIXED | U_rms → điện áp hiệu dụng U = U₀/√2 (ký hiệu SGK). Hai tiêu đề ví dụ đổi chỗ cho đúng nội dung |
| 12-quantum-elective | FIXED | "E_photon", "K_max/Kmax" → E, Wđmax. Công thoát W → A, tránh trùng cơ năng W. Đáp số 1,5 eV đúng |
| newton-discovery | PASS | ΣF = ma, 3 m/s²; ba định luật đúng |
| wave-discovery | PASS | v = fλ = 3,0 m/s; λ = 1,5 m |
| ideal-gas-discovery | PASS | pV = nRT; 150 kPa (đẳng tích, đẳng nhiệt); 200 kPa, 2 L |

### Ngoài Learning

- Hai chỗ khác còn ghi tầm xa là R, nay đã sửa thành L:
  - trang Công cụ (`src/pages/tools.js`);
  - nhiệm vụ khám phá ném xiên (`src/data/exploration-missions.js`).
- Khóa dữ liệu `emf` trong mô hình và CSV giữ nguyên, vì chỉ là định danh, không hiển thị cho người dùng.

### Thay đổi mã

- `advanced-builder.js` nhận thêm trường tùy chọn `exampleTopics`, để tiêu đề ví dụ khớp nội dung thay vì lấy máy móc từ tên mục lí thuyết. Bài không khai báo trường này giữ hành vi cũ.
- Thêm test hồi quy trong `tests/learning-content.test.js`. Test khẳng định:
  - không còn dấu gạch dưới trong chữ hiển thị;
  - không còn emf, Req, U_rms, Kmax;
  - không còn tầm xa R ở "10-projectile", P = W/ ở "10-power", A = λN ở "12-nuclear".
