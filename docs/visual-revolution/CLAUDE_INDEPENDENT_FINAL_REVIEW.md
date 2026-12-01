# PhysicsLab — Claude Independent Final Review

Ngày: 2026-12-01 · Model Antigravity: gemini-4-neon-high (audit, nghiên cứu, review ảnh), claude-opus-5-5-high (dựng áp kế; sau đó hết quota, HTTP 429) · Workspace `D:\EduLab\PhysicsLab` · HEAD `7d55211` (chưa commit thay đổi của Codex và Claude) · Không commit, push hay deploy.

**Trạng thái đề xuất: RELEASE CANDIDATE — REMAINING VALIDATION REQUIRED**

## 1. Tóm tắt điều hành

- Đã xác minh độc lập báo cáo của Codex: baseline khớp (317/317 unit, 19/19 audit khoa học, release gate 71/71).
- Vòng phản biện mới dùng Antigravity (agy) và kiểm tra của Claude. Phát hiện và sửa **4 lỗi khoa học / biểu diễn mức P1** mà Codex chưa thấy:
  - Dòng điện nguồn bị nhân đôi khi các pin mắc nối tiếp.
  - Đường sức không đi vào điện tích âm (sai thông lượng).
  - Chiều dòng điện cảm ứng ngược định luật Lenz.
  - Vật trùng cờ đích khi dừng sớm ở bài Công – năng lượng.
- Sửa thêm 6 lỗi P2/P3 và nhiều vấn đề đồ họa / sư phạm đã kiểm chứng bằng ảnh thật.
- Không còn lỗi khoa học nghiêm trọng đã biết. Các mục chưa kiểm chứng được (thiết bị thật, screen reader thật, Safari thật, máy chiếu, giáo viên duyệt) vẫn là **NOT RUN**.

## 2. Xác minh báo cáo Codex

| Khẳng định của Codex | Kết quả Claude chạy lại |
| --- | --- |
| 317 unit PASS | PASS 317/317 (baseline, trước khi Claude sửa) |
| 19 kiểm tra khoa học PASS | PASS 19/19 (`node scripts/scientific-audit.cjs`) |
| Release gate PASS | PASS: 71 bước browser/online, 0 lỗi. Release cuối sau sửa của Claude: **328/328 unit** (+11 test mới: 6 áp kế, 5 oracle) và 71/71 bước |
| axe 76 lượt, 0 vi phạm | PASS lặp lại trên production build (cổng 5199): 76 lượt, 0 vi phạm, 144 nhóm incomplete |
| Firefox/WebKit 26 smoke mỗi engine | PASS 26/26 mỗi engine (chạy bằng bản sao script, không ghi đè bằng chứng của Codex) |
| Outlier hiệu năng ném xiên 49 fps @4× | **Không tái hiện** trong 3 lần đo mới (xem mục 12) |

Những gì Codex bỏ sót: các lỗi ở mục 3. Codex không dùng được Antigravity (`read_file` bị từ chối). Phiên này dùng `--settings` theo phiên, chỉ cấp quyền đọc, không cấp quyền shell, theo cách người dùng đã chỉ ở ChemLab/MathLab.

## 3. Lỗi mới phát hiện (đã tái hiện trước khi sửa)

| ID | Mức | Nguồn phát hiện | Tái hiện | Gốc rễ |
| --- | --- | --- | --- | --- |
| C1 | P1 SCIENCE | agy (gemini-4-neon-high) | 2 pin 9 V nối tiếp + đèn 12 Ω: "dòng từ nguồn" 3 A, thực tế 1,5 A; Notebook ghi U = 9 V, I = 3 A | `solveBench` cộng dòng mọi pin |
| C2 | P1 SCIENCE | agy + ảnh | Lưỡng cực +2/−2 nC: 11 đường đi ra từ q₁ nhưng chỉ 6 đường chạm q₂ | Chỉ gieo đường từ điện tích dương |
| C3 | P1 SCIENCE | agy, Claude kiểm lại bằng quy tắc nắm tay phải | Φ > 0 ⇔ B vào trang; I > 0 phải cùng chiều kim đồng hồ, nhưng UI vẽ "→" ở dây dưới (ngược chiều); vẫn vẽ mũi tên khi I = 0; ống dây vẽ trục ngang nên chiều quấn không xác định | Renderer |
| C4 | P1 RENDER | agy | F = 0, μ = 0,5, v₀ = 2: vật dừng ở 0,41 m nhưng nằm ngay trên cờ "s = 12 m" | Chuẩn hóa theo quãng đường đạt được, không theo s |
| C5 | P2 RENDER | agy | va chạm m₁ = 1, m₂ = 10, e = 1: mũi tên p hệ co 62 % tại thời điểm va chạm dù p bảo toàn | Tỉ lệ lấy theo tổng tức thời |
| C6 | P2 PEDAGOGY | agy | Lò xo: khi Wđ = Wt = 1 J, cả hai thanh đều 100 % | Chuẩn hóa thanh năng lượng theo từng frame |
| C7 | P2 RENDER | agy | Ma sát với F < 0: tay nắm "F tác dụng ⟶" vẫn chỉ sang phải | Ký tự cố định |
| C8 | P2 BUG | agy | Sóng: đặt đầu dò 9 m ở dây 10 m rồi chuyển sang chế độ xung (dây 8 m): RangeError, UI lệch trạng thái | Không kẹp vị trí đầu dò |
| C9 | P3 MEASURE | agy | Thấu kính, ảnh ảo: CSV ghi "sai lệch lấy nét" 0,25 m | Điều kiện `isFinite` thay cho `> 0` |
| C10 | P3 RENDER | agy | Khí: T = 1500 K, cột nhiệt kế dừng ở 1000 K mà không báo | Thiếu dấu hiệu vượt thang |
| V1 | P2 VISUAL | agy (đã mở 39 ảnh) | Ném xiên h₀ = 0: thân nòng nằm dưới mặt đất | Miệng nòng tại gốc (đúng) nhưng thiếu hình hố/bệ |
| V2 | P2 VISUAL | agy + ảnh | Áp kế đầu tiên gắn sai phía (phía cần piston, không phải buồng khí) | Lỗi của chính Claude khi tích hợp; sửa trong phiên |
| V3 | P3 PEDAGOGY | agy (Google, chỉ snippet) | Ký hiệu không theo SGK 2018: W cho công, Eₖ, "F ms nghỉ" | Nhãn |
| V4 | P3 PEDAGOGY | agy | "e = 0,8 · không đàn hồi hoàn toàn" dễ hiểu thành e = 0 | Câu chữ |

## 4. Lỗi đã sửa

| ID | Sửa | File |
| --- | --- | --- |
| C1 | Nhóm pin theo cặp nút: pin cùng nhóm thì song song, các nhóm khác nhau thì coi là nối tiếp và có chung một dòng. Thêm `sourceVoltage` cho Notebook (U = 18 V, I = 1,5 A). Pin lí tưởng song song vẫn báo xung đột như trước. | `src/core/circuit-workbench.js`, `src/pages/circuit-workbench.js` |
| C2 | Gieo đường sức từ mọi điện tích (số đường ∝ \|q\|). Đường vẽ ngược từ điện tích âm mà kết thúc ở điện tích dương thì bỏ (trùng). Kết quả lưỡng cực: q₂ nhận 11 đường, đúng bằng số đường từ q₁. Công thức trường không đổi. | `src/core/electric-field-lines.js` |
| C3 | Vẽ lại thành khung dây phẳng trong mặt hình, ⊗/⊙ bên trong khung đổi theo dấu Φ, mũi tên I chạy theo chu vi khung: cùng chiều kim đồng hồ khi I > 0, không có khi I = 0. Có điện kế nối tiếp, nhãn "I cùng/ngược chiều kim đồng hồ", Φ tính bằng mWb. | `src/simulations/magnetism/index.js`, `.css` |
| C4 | Chuẩn hóa theo `params.distance` | `mechanics-view.js` |
| C5 | Tham chiếu tỉ lệ = max(trước, sau va chạm), cố định cho cả lượt chạy | `mechanics-apparatus.js` |
| C6 | Một tham chiếu năng lượng cho cả lượt chạy (max trên `model.sample`) | `mechanics-view.js` |
| C7 | Ký tự ⟶/⟵ theo dấu của F | `mechanics-view.js` |
| C8 | Kẹp vị trí đầu dò ≤ `ROPE_LENGTH` khi chuyển sang dây 8 m | `waves/index.js` |
| C9 | `focusError` chỉ có giá trị khi dᵢ > 0 | `optics/index.js` |
| C10 | Nhãn "▲ > 1000 K" khi vượt thang | `thermal/index.js`, `.css` |
| V1 | Trục quay đặt ở giữa thân nòng, bệ dưới trục quay. Khi bệ thấp hơn y = 0 thì vẽ mặt cắt hố pháo; miệng nòng vẫn đúng tại điểm phóng. Tháp h₀ đỡ dưới bệ. | `projectile/scene.js`, `.css` |
| V2 | Áp kế Bourdon thang log 1 kPa – 1 MPa gắn ở thành trái buồng khí (x = 122, luôn bên trái piston: piston nhỏ nhất ở x = 142). Mặt đồng hồ dựng lại chỉ khi trạng thái đổi, mỗi frame chỉ xoay kim. | `thermal/pressure-gauge.js` (bản nháp của agy, Claude review và tích hợp), `thermal/index.js` |
| V3 | A hợp lực, ΔWđ, Wđ–t, F_msn, F_msn,max, F_mst; catalog `A = Fs cosθ`, `A_hợp lực = ΔWđ`; nhiệm vụ khám phá | `mechanics-view.js`, `mechanics-apparatus.js`, `newton/index.js`, `work-energy/index.js`, `momentum/index.js`, `registry.js`, `exploration-missions.js` |
| V4 | "va chạm không đàn hồi (0 < e < 1)" | `mechanics-apparatus.js` |

Đồ họa / sư phạm khác đã quan sát và sửa:

- **Ma sát:**
  - Thang lực 1,27 → 2,25 px/N ở khung 600 px.
  - Dây kéo chạy dọc F, lực kế nằm sau mũi tên F; F vẫn đặt tại móc (giữ yêu cầu TF02).
  - ΣF và a đặt ngay trên vật; nhãn F mọc ra ngoài vật.
- **Từ trường (Lorentz):**
  - Quỹ đạo phóng to khoảng 20 %, thêm tâm quỹ đạo và bán kính r = mv⊥/|q|B (bán kính nằm ngang, vì F đã nằm trên bán kính tới hạt).
  - F chỉ hướng, dài tối đa 0,6r; đầu mũi tên nhỏ hơn.
- **Ném xiên:** nhãn "a = g" thay cho "a = −g".
- **Ghi chú tỉ lệ:** bỏ chữ "đơn vị SVG" ở Newton và Ném xiên. Ở Mặt phẳng nghiêng vẫn giữ con số "80 … = P" vì đó là công bố tỉ lệ có kiểm thử.

## 5. Đánh giá 13 mô phỏng (sau sửa, thang 100)

Điểm là công cụ ưu tiên nội bộ do Claude chấm, dựa trên ảnh thật và kiểm thử. Không phải chứng nhận.

| Mô phỏng | KH /20 | SP /20 | ĐH /20 | CĐ /15 | TT /10 | TC /5 | RA /5 | HN /5 | Tổng | Lý do trừ điểm chính |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Newton | 20 | 17 | 16 | 13 | 8 | 4 | 4 | 5 | 87 | Tay nắm về t = 0 khi đổi lực (F14, đúng semantics); mobile chật |
| Mặt phẳng nghiêng | 19 | 17 | 14 | 12 | 8 | 4 | 4 | 5 | 83 | Cuối dốc: v = 0 nhưng vẫn vẽ a và F_mst (P3, chưa sửa) |
| Ma sát | 20 | 18 | 16 | 13 | 8 | 4 | 3 | 5 | 87 | Mobile chật; P/N luôn bị rút gọn ở mặc định |
| Công – năng lượng | 20 | 16 | 14 | 13 | 8 | 4 | 3 | 5 | 83 | F_mst ngắn; mobile chật |
| Va chạm | 20 | 16 | 15 | 13 | 8 | 4 | 3 | 5 | 84 | Mobile ẩn tiêu đề / nhãn e |
| Lò xo | 20 | 16 | 15 | 14 | 8 | 4 | 4 | 5 | 86 | F_đh ngắn khi x nhỏ (đúng tỉ lệ) |
| Ném xiên | 20 | 17 | 15 | 14 | 8 | 4 | 4 | 5 | 87 | Pháo nhỏ ở khung hẹp |
| Sóng | 19 | 17 | 16 | 14 | 9 | 3 | 3 | 5 | 86 | Xung: tốc độ phụ thuộc f và λ (model c = fλ, P3); chữ nhỏ trên mobile |
| Thấu kính | 20 | 17 | 17 | 12 | 9 | 4 | 4 | 5 | 88 | Vật mặc định thấp, ảnh sát màn |
| Khí lí tưởng | 20 | 16 | 15 | 13 | 8 | 4 | 4 | 5 | 85 | Piston dùng thang log (đã có ghi chú); áp kế nhỏ trên mobile |
| Mạch điện | 20 | 16 | 15 | 12 | 9 | 4 | 2 | 5 | 83 | Bàn mạch phải cuộn ngang trên mobile (F15) |
| Điện trường | 20 | 16 | 15 | 12 | 8 | 4 | 4 | 5 | 84 | Nhãn q đôi khi chạm đường sức |
| Từ trường | 20 | 15 | 14 | 13 | 8 | 4 | 4 | 5 | 83 | Lorentz vẫn trừu tượng; q = 1 C là tham số của model |

## 6–8. Cải tiến đồ họa, chuyển động, sư phạm

Xem mục 4. Về chuyển động:

- Mọi hình mới lấy trực tiếp từ `model.at(t)` hoặc `model.sample()`. Không dùng CSS easing cho chuyển động vật lí.
- Áp kế chỉ đổi thuộc tính `transform`; thanh năng lượng và tỉ lệ động lượng cố định theo từng lượt chạy, nên không còn nhảy khung.

## 9. Kiểm tra khoa học

| Lệnh | Kết quả |
| --- | --- |
| `node --test tests/scientific-oracles.test.js tests/claude-independent-oracles.test.js tests/pressure-gauge.test.js` | PASS 14/14 |
| `node scripts/scientific-audit.cjs claude` | PASS 19/19 |
| Test mới `tests/claude-independent-oracles.test.js` | Kỳ vọng tính từ công thức SGK, không gọi lại model: quỹ đạo Lorentz (hai dấu q); ma sát nghỉ/trượt (9 giá trị F); lò xo ma = −kx và E = ½kA²; mạch nối tiếp I = ΣE/R, U = 18 V, song song lí tưởng báo xung đột; Faraday ε = −N dΦ/dt và dấu Lenz |
| `tests/pressure-gauge.test.js` (của agy, Claude kiểm) | 6/6: góc log tại 1/10/100/1000 kPa, kẹp thang, không có NaN |

Một thay đổi ở script kiểm thử: `scripts/scientific-audit.cjs` dòng 136 đổi chuỗi khớp từ "Cùng tỉ lệ lực" sang "vẽ cùng tỉ lệ", vì câu ghi chú đã viết lại. Assert regex `/80.*SVG.*P/` (công bố tỉ lệ định lượng) giữ nguyên và PASS. Không nới lỏng assert nào.

## 10. Accessibility

- axe-core trên production build: 76 lượt (sáng/tối × 1440/390 × 19 trang), **0 vi phạm tự động**, 144 nhóm incomplete cần người đánh giá.
- Release gate: target ≥ 44 px, keyboard, focus, reduced motion, 7 độ rộng màn hình — PASS.
- Screen reader thật: **NOT RUN**. Thiết bị cảm ứng thật: **NOT RUN**.

## 11. Cross-browser

- Chromium: release gate đầy đủ, PASS.
- Firefox: smoke 26/26 PASS. WebKit: smoke 26/26 PASS (13 mô phỏng × 1440/390: route, scene, Analyze, scrub, không tràn trang, không giá trị phi hữu hạn, không lỗi trang).
- Đây là smoke hẹp, không phải toàn bộ gate trên Firefox/WebKit. **Safari thật: NOT RUN.**

## 12. Performance

`scripts/perf-audit.cjs`, headless, cùng máy, 3 lần liên tiếp mỗi đợt:

| Đợt | 4× fps min (6 cảnh) | Long task @4× | Ghi chú |
| --- | --- | --- | --- |
| Codex (bàn giao) | 49,0 (ném xiên) | 2 | outlier F16 |
| Claude giữa phiên | 56,5 | 0 / 18 lần đo | đã có áp kế |
| Claude cuối phiên | 56,9 (từ trường; các cảnh khác 58,6–60,4) | 0 / 18 lần đo | sau mọi sửa đổi; heap 1,29 → 4,29 → 4,38 MB (0/180/360 route) |

Kết luận: outlier của Codex không tái hiện. Áp kế chỉ xoay kim mỗi frame nên không làm Khí chậm đi. Không có trace CDP cho từng long task. FPS headless không thay cho đo trên thiết bị thật.

## 13. Bằng chứng

`docs/visual-revolution/evidence/claude-final/`:

- Ảnh trước/sau cho các mô phỏng đã sửa.
- Bảng ghép 13 mô phỏng.
- Log kiểm thử.
- Báo cáo Antigravity (audit khoa học, nghiên cứu ký hiệu, review 39 ảnh, áp kế).

## 14. File đã thay đổi trong phiên Claude

- Core / logic hiển thị: `src/core/circuit-workbench.js`, `src/core/electric-field-lines.js`
- Renderer:
  - `src/simulations/mechanics-apparatus.js`, `mechanics-view.js`
  - `magnetism/index.js` (+ `.css`)
  - `thermal/index.js` (+ `.css`)
  - `thermal/pressure-gauge.js` (mới)
  - `projectile/scene.js`, `projectile/index.js` (+ `.css`)
  - `newton/index.js`, `inclined/index.js`, `optics/index.js`, `waves/index.js`
  - `work-energy/index.js`, `momentum/index.js`
  - `src/pages/circuit-workbench.js`
- Dữ liệu: `src/data/registry.js` (chỉ phương trình công), `src/data/exploration-missions.js` (một câu giải thích)
- Test: `tests/claude-independent-oracles.test.js` (mới), `tests/pressure-gauge.test.js` (mới), `scripts/scientific-audit.cjs` (một chuỗi khớp)
- Docs: báo cáo này, `CHECKPOINT.md`, bằng chứng

Không đổi: khóa và schema localStorage, ID và loader trong registry, kiến trúc online-only, cơ chế gỡ Service Worker, nội dung 49 bài học, dependency.

## 15. Chưa thể kiểm tra

- Thiết bị cảm ứng thật, screen reader thật, Safari thật, máy chiếu thật.
- Giáo viên hoặc học sinh thật duyệt bản sửa.
- Gate đầy đủ trên Firefox/WebKit.
- Trace CDP cho long task.

## 16. Vấn đề còn tồn tại

- **Mặt phẳng nghiêng (P3):** khi vật chạm chặn cuối dốc, v = 0 nhưng vẫn vẽ a và F_mst.
- **Sóng – chế độ xung (P3):** tốc độ c = fλ thay đổi khi đổi f. Đây là thiết kế của model, cần quyết định sư phạm trước khi sửa core.
- **Mạch điện:** board cuộn ngang trên mobile (F15). Pin lí tưởng song song chưa hỗ trợ (báo xung đột).
- **Newton:** về t = 0 khi đổi lực (F14, giữ semantics).
- **Khí lí tưởng:** piston thang log (đã có ghi chú). Từ trường: q = 1 C không thực tế (tham số model).
- **Accessibility:** 144 nhóm axe incomplete cần đánh giá thủ công (F17).
- **Bản production** vẫn là bản cũ, mọi sửa đổi chỉ ở local.

## 17. Đề xuất nghiệm thu

**RELEASE CANDIDATE — REMAINING VALIDATION REQUIRED.**

Không còn lỗi khoa học nghiêm trọng đã biết. Gate tự động PASS. Trước khi phát hành Stable cần:

1. Người dùng duyệt các sửa đổi C1–C3, vì chúng chạm `src/core` (logic hiển thị và nghiệm thu dòng điện, không đổi công thức vật lí).
2. Giáo viên duyệt nhanh trên máy chiếu.
3. Kiểm tra trên một thiết bị cảm ứng thật và một screen reader thật.
4. Quyết định commit / deploy.

Claude không tự commit, push hay deploy.
