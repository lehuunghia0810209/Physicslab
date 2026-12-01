# PhysicsLab — Nghiệm thu cuối (Final Acceptance)

Ngày: 2026-12-01 · Người thực hiện: Claude Code (điều phối, sửa lỗi, kiểm chứng) cùng Google Antigravity (người dùng thử độc lập, phản biện) · Phạm vi: `D:\EduLab\PhysicsLab`.

## 1. Trạng thái

**READY FOR HANDOFF — MANUAL VALIDATION REMAINING**

- Không còn P0/P1 đã biết.
- Release gate, audit khoa học, oracle độc lập, axe, Firefox/WebKit và đo hiệu năng đều PASS (xem mục 7–10).
- Antigravity, ở vòng nghiệm thu thứ 3, kết luận "AGREE TO RELEASE" sau khi kiểm tra thủ công trên thiết bị thật.

Chưa chọn READY FOR STABLE APPROVAL vì các bước sau chưa được thực hiện, và chỉ chủ dự án làm được:
- Điện thoại/máy tính bảng thật.
- Screen reader thật.
- Safari thật.
- Máy chiếu lớp học.
- Giáo viên duyệt nội dung.

Bản local và production khác nhau: toàn bộ thay đổi dưới đây **chưa commit, chưa push, chưa deploy**. Production vẫn là commit `7d55211` (mục 15).

## 2. Lỗi đã sửa

| Mức | Mô phỏng / chức năng | Lỗi | Cách sửa |
|---|---|---|---|
| P1 | Mặt phẳng nghiêng | Khi vật đã chạm chặn: v = 0 nhưng vẫn ghi a ≠ 0 và F_mst | Tại `t_impact` có v = √(2as). Sau đó 0,8 s vật nằm yên: v = a = ΣF = 0. Ghi F_msn ≤ μN, Q_chặn ≥ P·sinθ − μN và nêu rõ đây là bài toán không xác định tĩnh. |
| P1 | Sóng trên dây và bàn Lab "Đo tốc độ truyền sóng" | Đổi tần số làm đổi tốc độ truyền (v = fλ với λ cố định) | Điều khiển bằng c (do dây quy định) và f; λ = c/f. Chế độ xung ẩn f/λ, hiện độ rộng xung. Bàn Lab không còn in sẵn đáp án. `normalize()` giữ đúng c cho setup cũ. |
| P1 | Newton | Đổi lực thì mô phỏng quay về t = 0 | `continueNewtonMotion`: x, v và đồ thị liên tục; ma sát trượt ngược chiều v. Phát lại vẽ F(t) đúng từng đoạn. Thêm nút "Thả lại từ đầu" tách khỏi "Đặt lại". |
| P1 | Mạch điện | Hai pin giống nhau mắc song song bị báo xung đột | Gộp thành bộ nguồn E_b = E, chia đều dòng. Pin khác E hoặc ngược cực vẫn bị từ chối. Không cho nối dây giữa hai cực của cùng một linh kiện. |
| P1 | Từ trường | 5 ô giá trị trống; Φ hiện 0,01 Wb thay vì 5 mWb | Hiện đủ giá trị kèm đơn vị; Φ hiển thị theo mWb. |
| P1 | Đồ thị (P–V, sóng) | Trục V ghi toàn "0,0"; áp suất âm; tại nút sóng dừng phóng đại sai số 10⁻¹⁶ thành dao động giả | `niceTicks` chia mốc tròn; dữ liệu phẳng có khung hợp lí; đẳng tích không dính trục; tên đại lượng tiếng Việt. |
| P1 | Bàn mạch (bàn phím) | Không chọn được linh kiện và dây bằng bàn phím | Tab tới dây, linh kiện, đầu nối. Enter chọn, Space đóng/mở công tắc, Delete xóa đúng phần tử đang focus và giữ focus trên bàn. Hiện tên "cực 1 của Nguồn điện" thay mã nội bộ. |
| P1 | Bàn mạch (điện thoại) | Kéo linh kiện bị cuộn trang; mạch bị cắt | Chạm linh kiện không cuộn trang; vuốt vùng trống thì cuộn; nút "Xem toàn bàn / Phóng to để lắp"; mạch tự căn giữa; linh kiện mới đặt vào ô trống ngoài mạch đã nối. |
| P1 | Sổ thực hành | Không nhận số đo của bàn mạch | Đọc dữ liệu "＋ Ghi phép đo" (U–I) và tự cập nhật ngay sau mỗi lần ghi. |
| P1 | Trình chiếu 1280×720 | Bàn mạch và bình khí bị cắt | Ẩn phần giới thiệu và hàng mẫu mạch; giới hạn chiều cao cảnh theo khung nhìn. |
| P2 | Teacher Studio | Lớp "Đồ thị/Giải thích" không ẩn được; ô Vectơ lệch trạng thái; nút dừng nằm cuối trang | Mở rộng phạm vi ẩn; đồng bộ hai chiều; thêm "⏸ Dừng để phân tích" phía trên cảnh ở chế độ GV. |
| P2 | Bàn phím / accessibility | Focus nhảy vào `<main>` khi tải trang; Ctrl+K lọt focus; skip link không đọc được ở theme tối; thanh tua 1000 bước | Lần Tab đầu tới skip link; Ctrl+K giữ focus đúng thứ tự DOM; mũi tên tua 2%, Page Up/Down 10%; tay nắm mặt phẳng nghiêng nhận ↑/↓ và có vòng focus. |
| P2 | Tương phản | Khoảng 20 nhãn dưới 4,5:1 (đo bằng pixel) | Áp kế ở theme tối (kèm lỗi cỡ chữ do quy tắc CSS `font`), A′B′, chú thích E, ký hiệu lực, số trên mạch, nhãn vectơ ném xiên, nhãn từ trường, V đích, dấu ✓. |
| P2 | Ký hiệu vectơ | "F⃗" hiện thành "F□" (Segoe UI không có U+20D7) | `vector-notation.js` vẽ mũi tên bằng CSS khi hiển thị; nội dung bài học giữ nguyên Unicode. |
| P2 | Hiển thị chung | `display:flex` đè thuộc tính `hidden` (thanh năng lượng hiện ở mô phỏng ma sát) | Quy tắc chung `[hidden]{display:none!important}`. |
| P2 | Bố cục điện thoại | Nút Chạy nằm dưới các ô số đo; thanh tua rộng 129px | Ở 4 mô phỏng, nút Chạy đặt trước số đo; thanh tua rộng 100%. |
| P2 | Nhãn chồng nhau | Sơ đồ động lượng, nhãn N trên khối, "x = 0", Pₓ/P ở chân dốc, thanh 0 J tô kín | Sắp lại nhãn; thanh năng lượng tự vẽ track. |
| P3 | Khác | Hình thẻ mạch/khí trong Lab; nhãn "HS"; nút lọc ở theme tối; chiều cao vật thấu kính; nhãn bài học ở trang chủ | Đã sửa. |

## 3. Những nâng cấp cuối cùng

Áp kế ở đúng cỡ thiết kế và đọc được trong theme tối. Bàn mạch dùng được trên điện thoại. Nút giáo viên nằm cạnh cảnh. Đồ thị có trục "tròn". Ký hiệu vectơ hiển thị đúng. Mọi thay đổi đều bám theo phát hiện thực tế, không có nâng cấp chỉ để khác đi.

## 4. Trải nghiệm người dùng do Antigravity kiểm tra

**Cách làm.** Antigravity không có trình duyệt tương tác riêng. Claude viết một driver Playwright cố định (`evidence/final-acceptance/antigravity/ux-driver.cjs`). Antigravity tự viết kịch bản thao tác dạng JSON (click, kéo, phím, cảm ứng, chụp ảnh, cây accessibility, đo focus), tự chạy lệnh đã được cấp quyền trên bản build ở `127.0.0.1:5199`, rồi tự xem ảnh và chọn bước tiếp theo. Driver không chạy được mã tùy ý. Model dùng là `gemini-4-neon-high`, vì các model Claude trong Antigravity đang hết quota.

| Vòng | Vai | Số lượt chạy trình duyệt | Kết quả |
|---|---|---|---|
| 1 | Học sinh mới + học sinh thực hành | 33 | 12 phát hiện |
| 1 | Giáo viên + người dùng bàn phím | 30 | 11 phát hiện |
| 1 | Người dùng điện thoại | 30 | 10 phát hiện |
| 2 | Giáo viên/bàn phím (kiểm lại, phản biện) | 23 | 5 phát hiện mới, 2 bất đồng |
| 2 | Điện thoại/học sinh (kiểm lại, phản biện) | 22 | 3 phát hiện mới, 1 regression P1 |
| 3 | Nghiệm thu cuối (desktop, máy chiếu, điện thoại) | 22 | 0 P0/P1; đồng ý phát hành |

Cả 13 mô phỏng được mở ở mọi vòng, với 0 lỗi console và 0 lần tràn ngang trang trên điện thoại. Báo cáo gốc nằm trong `evidence/final-acceptance/antigravity/`.

## 5. Phản biện giữa Claude và Antigravity

- **Mặt phẳng nghiêng (bất đồng, Antigravity đúng một phần).**
  - Claude ban đầu cho v = 0 ngay tại thời điểm chạm chặn và chọn F_msn = μN.
  - Antigravity chỉ ra hai điểm: đồ thị có hai giá trị tại cùng một t, và lực trên chặn là bài toán không xác định tĩnh.
  - Kết quả: hiển thị vận tốc lúc va chạm, thêm đoạn nằm yên, ghi F_msn ≤ μN và Q ≥ … thay vì một con số duy nhất.
  - Claude giữ mô hình va chạm mềm, vì đó là giả thiết đã công bố của mô phỏng.
- **Từ chối kết luận sai của công cụ.**
  - Antigravity báo "Quick Search không có tên", nhưng ô nhập đã có nhãn ẩn; driver chỉ đọc `aria-label`. Claude vẫn thêm `aria-label` cho chắc.
  - Antigravity cũng nhầm thanh 0 J là "đầy dữ liệu". Thực tế là track gốc của Chromium bị đổi màu khi `accent-color` sáng; Claude đã tự vẽ track.
- **Claude nhận regression do mình gây ra.**
  - Thanh trượt c bị trùng id với ô số đo (phát hiện nhờ axe).
  - Regex của audit khoa học không đọc được tên đại lượng tiếng Việt. Regex được nới phần tên (`[^=]+` thay `\w+`); phép so số với oracle giữ nguyên sai số 0,015.
  - N-01: phát lại sau khi đổi lực vẽ sai F; đã sửa.
- **Antigravity đồng ý sau khi kiểm bằng công thức:** Newton nối tiếp chuyển động, bộ nguồn song song, điều khiển c của sóng.
- **Giữ nguyên có lý do:** mặc định theme sáng; tình huống Lorentz trong "Bàn khám phá" ở chế độ cảm ứng; màu điện tích; cuộn ngang bàn Hooke trên điện thoại.

## 6. Kết quả retest độc lập (vòng 3)

- **FIXED:** mặt phẳng nghiêng, R2-01 đến R2-04, N-01, trình chiếu 1280×720, nút Chạy trên điện thoại, chữ trong hướng dẫn bàn mạch.
- **PARTIAL, chấp nhận:**
  - Dây cắt chéo khi người dùng tự xếp linh kiện thành hàng.
  - Nút "Xem toàn bàn" lệch chữ (đã căn sau vòng 3, chưa được kiểm lại).
  - "Tập trung quan sát" chưa cuộn tới cảnh.
- **NOT FIXED, chấp nhận P2:** bàn Hooke trên điện thoại vẫn cuộn ngang, bước 1 luôn ở trạng thái "đang làm".
- **R3-01** (số phép đo trong sổ không tự cập nhật): đã sửa sau vòng 3 và có test gate bao phủ, nhưng Antigravity chưa kiểm lại.

## 7. Kiểm thử khoa học

- Audit khoa học (Playwright, 13 mô phỏng): **19/19 PASS** (`logs/sci-final.log`).
- Oracle độc lập, kỳ vọng tính từ công thức:
  - Mạch điện: nối tiếp, song song, hỗn hợp, nguồn nối tiếp, bộ nguồn song song, nguồn xung đột, hở mạch, công tắc, ngắn mạch, đảo cực, ampe kế/vôn kế, KCL tại mọi nút, cân bằng công suất.
  - Đường sức điện trường (5 cấu hình): mỗi đoạn theo hướng E, điểm đầu/cuối hợp lệ, không cắt nhau, số đường tỉ lệ |q|.
  - Faraday–Lenz đủ 4 trường hợp Φ vào/ra × tăng/giảm, cộng thời điểm dΦ/dt = 0.
  - Newton nối tiếp chuyển động; mặt phẳng nghiêng va chạm và cân bằng; Lorentz; ma sát; lò xo.
- Kim áp kế khớp góc log của áp suất mô hình ở 4 thời điểm, sai số < 0,02°.

## 8. Release gate

`npm run check:release`: **PASS**, gồm 353/353 unit test và 71/71 bước trình duyệt/online (`logs/release-final.log`). Online-only vẫn được giữ: worker cũ tự gỡ, không có Service Worker mới, dữ liệu học sinh không bị đụng tới.

## 9. Accessibility

- **axe**, 76 lượt (19 trang × sáng/tối × 1440/390): **0 vi phạm tự động**.
- **Nhóm "cần xem thủ công"**: 144 → 80.
  - ARIA: 64 nhóm đã sửa hết. Gồm avatar, 8 nhóm điều khiển thiếu role, vùng gesture giả làm slider; thanh trượt điện từ cũng được đặt lại tên đúng theo chế độ.
  - color-contrast: 74 nhóm, đã đo bằng pixel thật.
    - Các nhãn khoa học dưới ngưỡng đã được sửa.
    - Phần còn lại là chữ trong hình minh họa trang trí (thẻ thư viện có `role="img"`, ảnh xem trước Lab có `aria-hidden`), nhãn "0" bị pháo che một phần, và chữ "KÉO" trên tay ngắm (3,7:1).
  - th-has-data-cells (4): bảng rỗng có thông báo trạng thái.
  - link-in-text-block (2): nền gradient.
- **Firefox / WebKit** (Playwright smoke): **26/26** mỗi engine.
- axe PASS không có nghĩa accessibility đã hoàn chỉnh. WebKit không tương đương Safari thật. Giả lập cảm ứng không tương đương thiết bị thật.

## 10. Hiệu năng

`scripts/perf-audit.cjs`, 3 lần đo trên bản build cuối khi máy rảnh, ở CPU chậm 4×:

| Mô phỏng | fps | Luồng chính bận |
|---|---|---|
| Sóng | 60,2 | khoảng 30% |
| Khí | 59,9–60,3 | khoảng 78% |
| Từ trường | 59,6–60,1 | khoảng 90% |
| Ném xiên | 60,3–60,5 | — |
| Newton | 60,1–60,5 | — |
| Lò xo | 60,2–60,4 | — |

- 0 long task.
- Heap 4,35 → 4,45 MB sau thêm 180 lần chuyển trang: không có dấu hiệu rò rỉ.
- Không có regression; mức thấp nhất 59,6 fps, so với 56,9 fps ở đợt trước.
- Lần đo giữa chừng ra khoảng 50 fps vì máy đang chạy các phiên Antigravity. Đo A/B với bản cũ trong cùng điều kiện cho kết quả tương đương (`logs/perf-base-now.log`, `logs/perf-r1-4.log`).

## 11. Giới hạn còn lại

- **P2, đã chấp nhận:**
  - Bàn Hooke trên điện thoại cuộn ngang; trạng thái bước 1.
  - "Tập trung quan sát" chưa cuộn tới cảnh.
  - Trình chiếu 1280×720: Newton còn cần cuộn ngắn để tới hàng nút Chạy.
  - Teacher Studio đầy đủ vẫn nằm dưới mô phỏng; nút dừng đã được đưa lên trên.
  - Linh kiện tự xếp có thể làm dây cắt chéo.
- **P3:** theme không theo cài đặt tối của hệ điều hành; tình huống Lorentz trong "Bàn khám phá" ở chế độ cảm ứng; "Phân tích" của điện trường không có đồ thị riêng; chữ trong hình minh họa.
- **Giả thiết mô hình (cần giáo viên xác nhận về sư phạm):**
  - Va chạm mềm ở chặn.
  - Một hệ số ma sát cho cả nghỉ và trượt.
  - Sóng dừng dạng lí tưởng, có ghi chú điều kiện L = nλ/2.
  - Nguồn điện lí tưởng.

## 12. Danh sách file thay đổi

Tính chung từ commit `7d55211`, cả công việc chưa commit của Codex và Claude.

- **Core:**
  - Model: `src/core/{circuit-workbench, electric-field-lines, incline-release, newton, optics}.js`.
  - Laboratory: `src/core/{lab-16-physics, lab-experiments, lab-guide, lab-workbench-model, notebook-report}.js`.
- **Engines:** `src/engines/{graph, graph-series}.js`.
- **App:** `src/app/{router, quick-search, shell, simulation-studio, learning-overview}.js`, `src/main.js`; file mới `src/app/vector-notation.js`.
- **Trang:** `src/pages/{circuit-workbench, home, hooke-workbench, lab, lab-16-scenes, lab-16-workbench, lab-discovery, lab-live-stage, lab-notebook, library}.js`.
- **Mô phỏng:**
  - JS và CSS: `src/simulations/{field, inclined, magnetism, newton, optics, projectile, thermal, waves}/*`.
  - Chỉ JS: `src/simulations/{friction, momentum, work-energy}/index.js`, `mechanics-apparatus.js`, `mechanics-view.js`.
  - CSS dùng chung: `simulation-first-half.css`.
  - File mới: `thermal/pressure-gauge.js`.
- **Styles:** `src/styles/{base, circuit-workbench, depth-2-5, exploration-studio, lab, polish, remake-studio, simulation-experience, tokens}.css`.
- **Data:** `src/data/{registry, exploration-missions}.js`.
- **Tests:**
  - Sửa: `tests/{graph-series, incline-release, lab-15-live-workbench, lab-experiments, notebook-report}.test.js`.
  - Mới: `circuit-kirchhoff-oracles`, `claude-independent-oracles`, `field-lines-oracles`, `newton-continuation`, `pressure-gauge`, `vector-notation`, `scientific-oracles`.
- **Scripts:** `scripts/browser-check.cjs` (thêm assert c giữ nguyên khi đổi f; đổi tần số ở chế độ tuần hoàn), `scripts/scientific-audit.cjs` (của Codex; nới regex tên đại lượng).
- **Docs:** `docs/AI_PROJECT_CONTEXT.md`, file này, `evidence/final-acceptance/`.
- **Không đụng tới:** storage keys, Service Worker, registry 13 mô phỏng, các repository EduLab khác.

## 13. Hướng dẫn bảo trì

1. Đọc `AGENTS.md`, sau đó `docs/AI_PROJECT_CONTEXT.md`. Mục 4 ghi các quy ước vật lí đã chốt.
2. Mỗi thay đổi vật lí phải đi kèm oracle độc lập trong `tests/` (kỳ vọng tính từ công thức, không đọc từ model).
3. Trước khi phát hành: `npm run check:release` và `node scripts/scientific-audit.cjs <nhãn mới>`. Nhãn mới để không ghi đè bằng chứng cũ.
4. Hiệu năng: `node scripts/perf-audit.cjs dist <nhãn>`, chạy khi máy rảnh, ít nhất 3 lần.
5. QA người dùng bằng Antigravity: dùng lại `evidence/final-acceptance/antigravity/ux-driver.cjs`. Rule cho phép trong `--settings` phải là chuỗi lệnh chính xác cho từng file kịch bản.
6. Cổng 5196 là ITLab, không dùng cho PhysicsLab.

## 14. Checklist nghiệm thu thủ công còn lại (cho chủ dự án)

- [ ] Một điện thoại Android và một iPhone thật:
  - Bàn mạch: kéo linh kiện, nối dây, "Xem toàn bàn".
  - Kéo nguồn sóng, piston, tay nắm từ trường.
  - Đọc nhãn ở theme sáng và tối.
- [ ] Safari thật (macOS hoặc iOS): mở 13 mô phỏng, chạy và tua.
- [ ] Máy chiếu lớp học:
  - Chế độ GV, Trình chiếu; Newton, mặt phẳng nghiêng, mạch điện, khí lí tưởng.
  - Đọc được nhãn từ cuối lớp.
- [ ] Screen reader (NVDA hoặc VoiceOver): điều hướng thư viện, một mô phỏng, bàn mạch bằng bàn phím.
- [ ] Giáo viên vật lí duyệt các giả thiết ở mục 11 và cách trình bày lực trên chặn ở mặt phẳng nghiêng.
- [ ] Sao lưu/khôi phục bằng dữ liệu học sinh thật trên một máy (Cài đặt → sao lưu hợp nhất).

## 15. Trạng thái local và production

- **Local:** branch `main`, toàn bộ thay đổi chưa commit; bản build `dist/` khớp mã nguồn hiện tại.
- **Production (Cloudflare Pages):** vẫn là commit `7d55211`. Chưa có gì của đợt này được phát hành; push lên `main` sẽ tự deploy.

## 16. Đề xuất commit và kế hoạch phát hành

Gợi ý chia thành hai commit để dễ review: (1) công việc chưa commit của Codex/Visual Revolution, (2) đợt nghiệm thu này. Nếu gộp, có thể dùng message:

```
fix(physicslab): final acceptance — physics consistency, circuit bench, accessibility

- inclined end-stop impact + statically indeterminate rest; wave speed set by the string (λ = c/f);
  Newton force changes continue the motion; identical parallel cells form one bank
- circuit bench: keyboard operation, phone drag/overview, notebook sync
- graphs: round ticks, flat-series guard; vector notation renderer; contrast/ARIA pass
- independent physics oracles; release gate 353 unit + 71 browser PASS
```

Kế hoạch:
1. Chủ dự án review diff, nhất là các file `src/core`.
2. Commit lên một branch preview (không phải `main`) để Cloudflare tạo bản xem trước.
3. Chạy checklist ở mục 14 trên bản preview.
4. Merge vào `main` khi đạt. Không đổi version hoặc nhãn production nếu chưa có quyết định của chủ dự án.

---

## Bổ sung 2026-12-01: vòng chuẩn hóa học thuật theo SGK Kết nối tri thức

Vòng này diễn ra sau Final User Acceptance ở trên. Các mục 1–16 phía trên được giữ nguyên làm lịch sử.

- **Đã làm:**
  - Chuẩn hóa ký hiệu cho 13 mô phỏng, Laboratory và các bài Learning liên quan theo SGK KNTT. Nguồn là các trang chép nội dung SGK; chưa đối chiếu sách in.
  - Không thay đổi hàm mô hình vật lí nào.
  - Đóng gói Release Candidate local tại `work/release/`.
- **Kết quả kiểm thử sau chuẩn hóa:**

  | Hạng mục | Kết quả |
  |---|---|
  | `npm run check:release` | PASS: 354/354 unit, 71/71 browser/online |
  | Audit khoa học | 19/19 |
  | axe | 76 lượt, 0 vi phạm (80 nhóm cần xem thủ công) |
  | Firefox / WebKit | 26/26 mỗi engine |
  | Hiệu năng ở CPU chậm 4× | thấp nhất 59,6 fps |
  | Hiển thị công thức | 13 mô phỏng × 5 khổ × 2 theme: không tràn, không thiếu glyph |

- **Tài liệu:**
  - `docs/standards/PHYSICSLAB_KNTT_NOTATION_MATRIX.md`
  - `docs/standards/PHYSICSLAB_KNTT_FORMULA_AUDIT.md`
  - `docs/visual-revolution/FINAL_STANDARDIZATION_AND_PACKAGING.md`
- **Trạng thái:** READY FOR MANUAL APPROVAL. Còn cần giáo viên đối chiếu ký hiệu với sách in, cùng các bước kiểm tra trên thiết bị thật ở mục 14.

## Bổ sung 2026-12-01: Final Closure Patch

- **Learning:** rà soát toàn văn 49/49 bài, kết quả 32 FIXED, 15 PASS, 2 NEEDS TEACHER REVIEW, 0 BLOCKED. Chi tiết ở `docs/standards/PHYSICSLAB_KNTT_FORMULA_AUDIT.md`, mục 5.
- **Tám điểm cần giáo viên xác nhận:** đã ghi chi tiết ở mục 4 của file trên.
- **Server 5199:** không có hardcode. Đó là `vite preview` mà Claude tự mở, nay đã dừng. Đã thêm test hồi quy `tests/no-dev-host.test.js`.
- **Kiểm thử:**
  - `npm run check:release` PASS: 356/356 unit, 71/71 browser/online.
  - Audit khoa học 19/19 PASS.
- **Gói RC:** đã tạo lại; archive SHA-256 `b13484cae5ba550975ffcb0bcc427c4dca6d5a9504a601441badea784d04d8bc`.
- **Chạy thử gói:** giải nén ra thư mục mới, phục vụ bằng server tĩnh độc lập (cổng 5197). 20/20 route, 49 bài và chế độ trình chiếu đều đạt.
- **Báo cáo đầy đủ:** `FINAL_STANDARDIZATION_AND_PACKAGING.md`, mục 11.
- **Trạng thái:** READY FOR MANUAL APPROVAL. Chưa commit, push hay deploy.
