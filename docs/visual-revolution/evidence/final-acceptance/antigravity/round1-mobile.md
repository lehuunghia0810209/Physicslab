# PhysicsLab Mobile Usability Test Report (Round 1 — iPhone 13, 390×664)

## Plans Executed (`c01`–`c30`)

| Plan | Mode | Coverage |
|---|---|---|
| c01 | Dark (loaded Light) | Home (`#/`): overflow, snapshot, full-page layout |
| c02 | Dark (toggled) | Dark theme toggle, home category card → `#/simulations` (`Điện học`) |
| c03 | Light | `#/simulations` full list (13 sims), filter pill check, `#/lab` entry |
| c04 | Light | `#/lab`: experiment cards, guided steps, Electric Circuit Workbench |
| c05 | Light | `#/simulation/electric-circuits`: layout, overflow, workbench |
| c06 | Light | `electric-circuits`: tap off-screen bulb terminal, switch, inspector |
| c07 | Dark | `electric-circuits`: `＋ Bàn trống`, add 4 parts, wire loop, ammeter math |
| c08 | Light | `electric-circuits`: drag test, record measurement, `Phân tích` & graph btn |
| c09 | Light | `electric-circuits`: exact battery drag, switch toggle, parallel preset |
| c10 | Light | `#/lab`: `Lò xo Hooke`, `Lớp 10`, `Lớp 12` lab workbenches |
| c11 | Dark (loaded Light) | `#/learning`, `#/tools`, 3D page via bottom nav |
| c12 | Light | `#/simulation/projectile-motion`: canvas, controls, physics check |
| c13 | Dark | `#/simulation/inclined-plane`: canvas, play/scroll, physics check |
| c14 | Light | `#/simulation/newton`: force labels, play/scroll, physics check |
| c15 | Dark | `#/simulation/friction`: handle/label layout, physics check |
| c16 | Light | `#/simulation/work-energy`: canvas, progress bars, play/scroll |
| c17 | Dark | `#/simulation/momentum-collision`: carts, play/scroll, physics check |
| c18 | Light | `#/simulation/spring-oscillation`: spring canvas, play/scroll, math |
| c19 | Dark | `#/simulation/wave-on-string`: pulse & standing wave, play/scroll |
| c20 | Light | `#/simulation/electric-field`: touch drag `+q₁`, field lines, math |
| c21 | Dark | `#/simulation/magnetic-field`: Lorentz canvas, controls, math |
| c22 | Light | `#/simulation/lens`: optical bench, real/virtual presets, math |
| c23 | Dark | `#/simulation/ideal-gas`: piston, gauge, controls, math |
| c24 | Light | `magnetic-field`: parameter sliders (blank values) & induction mode |
| c25 | Light | Focus mode (`projectile-motion`) & `↗ Xem đồ thị` (`projectile-motion`, `ideal-gas`) |
| c26 | Light | Touch drag tests: `projectile-motion`, `inclined-plane`, `wave-on-string`, `ideal-gas` |
| c27 | Light | Top-bar `HS`→`GV` role toggle; invalid hash route 404 check |
| c28 | Light | 3D page touch rotation; `#/tools` vector workbench |
| c29 | Light (`keepStorage`) | `#/lab` notebook persistence across `reload`; top-bar Search modal |
| c30 | Light | `#/lab` Hooke's Law drag/ruler; `#/learning` lesson open |

## 13 Simulations Opened on Mobile

1. `#/simulation/projectile-motion` — Chuyển động ném xiên (`c12`, `c25`, `c26`)
2. `#/simulation/inclined-plane` — Mặt phẳng nghiêng (`c13`, `c26`)
3. `#/simulation/newton` — Định luật II Newton (`c14`)
4. `#/simulation/friction` — Ma sát nghỉ và ma sát trượt (`c15`)
5. `#/simulation/work-energy` — Công và động năng (`c16`)
6. `#/simulation/momentum-collision` — Động lượng và va chạm (`c17`)
7. `#/simulation/spring-oscillation` — Lò xo và dao động điều hòa (`c18`)
8. `#/simulation/wave-on-string` — Sóng trên dây (`c19`, `c26`)
9. `#/simulation/electric-circuits` — Lắp mạch điện một chiều (`c05`–`c09`)
10. `#/simulation/electric-field` — Điện trường của điện tích điểm (`c20`)
11. `#/simulation/magnetic-field` — Từ trường và cảm ứng điện từ (`c21`, `c24`)
12. `#/simulation/lens` — Thấu kính hội tụ (`c22`)
13. `#/simulation/ideal-gas` — Khí lí tưởng và các quá trình (`c23`, `c25`, `c26`)

## Summary of Strengths Observed

- **Zero page-level horizontal overflow** (`docWidth: 390`, `horizontalScroll: false`) and **zero console errors** across all 30 runs.
- **Touch dragging does not hijack page scroll**: dragging batteries (`c09`), charges (`c20`), launch vectors, slope handles, wave sources, pistons (`c26`), and 3D camera (`c28`) worked smoothly.
- **Core physics formulas checked out** across simulations (Ohm/Kirchhoff with 0.02 Ω ammeter, projectile H/R/T, inclined plane, Newton, friction, work-energy, inelastic collision, SHM, wave `v = fλ`, Coulomb dipole, Lorentz, thin lens, `PV = nRT`), and Lab notebook data persisted across reload (`c29`).

---

## Findings

### M-01 · Electric Circuit Workbench clips half the circuit off-screen; new parts line up off-screen and overlap wires
- **Feature:** Electric Circuit Workbench (`#/lab`, `#/simulation/electric-circuits`)
- **Severity:** **P1**
- **Steps to reproduce:** `c04` steps 9–11 (`#/lab`), `c05` steps 5–7, `c07` steps 4–30 (`#/simulation/electric-circuits`, tap `＋ Bàn trống`, add 4 parts, wire in series).
- **Actual result:** On 390px screens, the default series circuit overflows its container to the right: `Bóng đèn 12 Ω` is completely out of view and `Công tắc` is cut in half. Although the board scrolls horizontally (`c06` step 4), there is no scrollbar cue or zoom control, so toggling the switch hides the bulb. Adding 4 parts from `＋ Bàn trống` places them in one horizontal row past the right edge; wiring them routes lines straight through component symbols, and the bottom hint pill clips on the left.
- **Expected result:** Entire default circuit fits 390px (responsive SVG `viewBox` or fit-to-screen zoom), and newly added parts wrap onto a compact 2D grid inside the visible viewport.
- **Evidence:** `out/c04/04-lab-circuit-below.png`, `out/c07/02-wired-custom-circuit.png`
- **Suggested fix:** Scale the SVG canvas to fit container width on mobile (or add `Vừa khung` / `+`/`−` zoom), place new parts in a 2-column grid within visible bounds, and keep the hint pill outside the scrolled SVG wrapper.

### M-02 · Hooke's Law lab clips the measurement ruler completely off-screen on mobile
- **Feature:** Virtual Lab — Lò xo Hooke (`#/lab`)
- **Severity:** **P1**
- **Steps to reproduce:** `c10` steps 3–18 (`#/lab` → `Lò xo Hooke`), `c30` steps 2–7.
- **Actual result:** Guided step 3 instructs **"Đọc thước · Ghi kết quả"**, yet `Vị trí tự nhiê…` and the entire vertical ruler are clipped past the right edge of the 390px viewport. Below, the measurements table also clips `Δx (m)` on the right.
- **Expected result:** The stand, spring, mass, and ruler all fit cleanly inside 390px so phone users can read Δx.
- **Evidence:** `out/c30/01-hooke-before-drag.png`, `out/c10/02-lab-hooke-below.png`
- **Suggested fix:** Use a responsive SVG `viewBox` scaled to 100% width and compact mobile padding on the data table.

### M-03 · Magnetic Field & Induction parameter sliders show blank values; flux KPI rounds 5.00 mWb to 0.01 Wb (2× error)
- **Feature:** `#/simulation/magnetic-field` (Lực Lorentz & Cảm ứng điện từ)
- **Severity:** **P1**
- **Steps to reproduce:** `c24` steps 0–4 (scroll to `Thiết lập thí nghiệm`), then steps 6–13 (tap `Khảo sát cảm ứng`).
- **Actual result:** Every slider readout (`<strong>`) in `Thiết lập thí nghiệm` renders blank (`q, m, v, B, Góc với B` and `B₀, S, N, f, R`), leaving students blind to exact parameter values and units. In Induction mode (`B₀ = 0.5 T`, `S = 0.01 m²`), the canvas reads `Φ = 5,00 mWb`, while the KPI card below displays `Từ thông Φ: 0,01 Wb` (= 10 mWb, a 100% rounding error). Also, tapping `Khảo sát cảm ứng` removes all top quick-switch buttons, forcing users to scroll down to the `Hiện tượng` dropdown to return to Lorentz mode.
- **Expected result:** Each slider displays its formatted value + unit; flux KPI shows `5,00 mWb` (or `0,005 Wb`); a persistent mode switcher stays above the canvas.
- **Evidence:** `out/c24/01-mag-sliders-check.png`, `out/c24/02-mag-induction-canvas.png`, `out/c24/03-mag-induction-controls.png`
- **Suggested fix:** Bind the value text to each slider's `<strong>` element, switch flux KPI to `mWb` (or 4 decimals), and keep a Lorentz/Induction segmented toggle visible in both modes.

### M-04 · Ideal Gas P–V graph labels every volume axis tick `0,0` and leaks English key `pressure`
- **Feature:** `#/simulation/ideal-gas` (`↗ Xem đồ thị`)
- **Severity:** **P1**
- **Steps to reproduce:** `c25` steps 11–17 (`#/simulation/ideal-gas` → tap `↗ Xem đồ thị`).
- **Actual result:** All 5 X-axis ticks (`V ∈ [0.02, 0.04] m³`) format to 1 decimal and read `0,0  0,0  0,0  0,0  0,0`. The Y-axis shows negative pressure (`-14.966,0 Pa`), and the readout pill shows untranslated `pressure = 124.716,94 Pa`.
- **Expected result:** Dynamic tick precision (`0,020`…`0,040 m³`), non-negative P-axis floor, and Vietnamese label `Áp suất P`.
- **Evidence:** `out/c25/03-gas-graph-panel.png`
- **Suggested fix:** Compute tick decimal places from axis span (`Math.max(1, -Math.floor(Math.log10(step)))`), clamp P-axis min to `0`, and localize `pressure`.

### M-05 · Systemic mobile layout: Play (`Chạy` / `Phát xung`) controls sit off-screen below the canvas
- **Feature:** All 10 animated 2D simulations (`c12`–`c19`, `c21`, `c23`)
- **Severity:** **P2**
- **Steps to reproduce:** Open any animated simulation on 390×664 (e.g., `c13` steps 6–16, `c19` steps 6–11, `c23` steps 6–14) and scroll to tap `Chạy` or `Phát xung`.
- **Actual result:** Presets, legends, instructions, and 4–6 KPI cards sit between the canvas and playback buttons, pushing `Chạy` completely off-screen from the canvas. Short motions (`work-energy` 1.90 s, `inclined-plane` 2.68 s, `wave-on-string` pulse ~1.33 s) mostly finish while scrolling back up. `⛶ Tập trung quan sát` also fails to scroll to the canvas (`c25` step 6).
- **Expected result:** Primary Play/Pause/Step/Reset controls stay visible together with the canvas on mobile.
- **Evidence:** `out/c13/02-inclined-controls.png`, `out/c19/02-wave-controls.png`, `out/c23/03-gas-pv-diagram.png`, `out/c25/01-proj-focus-mode.png`
- **Suggested fix:** Move the compact playback bar immediately below (or sticky under) the canvas before legends/KPIs, and scroll the canvas into view when entering focus mode.

### M-06 · Electric Circuit Workbench: broken 3-column caption, raw IDs (`den:a`, `w8`, `part2:b`), and misleading graph button
- **Feature:** Electric Circuit Workbench (`#/lab`, `#/simulation/electric-circuits`)
- **Severity:** **P2**
- **Steps to reproduce:** `c05` step 10, `c06` steps 4 & 12, `c07` steps 18–33, `c08` steps 14–24.
- **Actual result:** (1) The yellow-arrow legend wraps into 3 broken narrow flex columns (`Mũi / tên / vàng:` | `dòng / điện / quy / ước` | `(từ cực +...)`). (2) Selecting terminals/wires displays raw IDs (`Đã chọn đầu den:a`, `Đường nối w8`, `part2:b đến part1:b`). (3) Tapping enabled `↗ Xem đồ thị` on `electric-circuits` replaces the button with `Mô phỏng này chưa có đồ thị riêng`. (4) `Sổ tay quan sát` hides `I nguồn` and `P nguồn` columns off-right without a scroll indicator.
- **Expected result:** Normal wrapped text, Vietnamese component/terminal labels, no fake graph CTA, and clear table scroll hint.
- **Evidence:** `out/c05/03-sim-circuits-below.png`, `out/c07/03-wired-status-inspector.png`, `out/c08/04-notebook-recorded.png`, `out/c08/05-circuits-analysis-graph.png`
- **Suggested fix:** Wrap the caption in a single inline block, map IDs to human labels, hide `↗ Xem đồ thị` when unsupported, and add a fade/scroll hint on the table.

### M-07 · Overlapping canvas labels, clipped units, and broken 0 J progress bar across 2D simulations
- **Feature:** `inclined-plane`, `newton`, `friction`, `work-energy`, `momentum-collision`, `projectile-motion`, `lens`
- **Severity:** **P2**
- **Steps to reproduce:** `c12` step 7, `c14` step 6, `c15` step 8, `c16` steps 9 & 14, `c17` step 8, `c22` step 6, `c26` step 13.
- **Actual result:** `inclined-plane` piles vectors onto the top-left caption (with `80 đơn vị hình (SVG)` jargon) at `61°` and uses unreadable dark-gray caption text on a dark canvas in Light Mode; `newton` and `friction` overlap `N = 49,05 N` on `5 kg` (and `friction`'s oval handle covers `F tác dụng` and `|F| > Fmsn,max`); `work-energy` clips `s = 12,00` (`m` cut off), collides `d = 5,91 m` with the white pill, and fills the `|CÔNG TỔNG|: 0,00 J` bar 100% dark; `momentum-collision` collides `↔ khoảng cách` with `p hệ`; `projectile-motion` overlaps `a = g` on `MẶT ĐẤT`; `lens` `cm` ruler ticks (~5px) and `F'` diamond (~8px) are tiny on mobile.
- **Expected result:** Clear, non-overlapping labels, readable contrast, empty progress bar at 0 J, and ≥44px touch hitboxes.
- **Evidence:** `out/c26/02-inclined-after-drag.png`, `out/c14/01-newton-canvas.png`, `out/c15/01-friction-canvas.png`, `out/c16/02-work-controls.png`, `out/c16/03-work-running.png`, `out/c17/01-mom-canvas.png`, `out/c22/01-lens-canvas.png`
- **Suggested fix:** Offset labels cleanly from object boxes/handles, fix `work-energy` bar fill at 0 J, brighten Light-mode caption text on dark canvases, and enlarge mobile SVG label/hitbox sizes.

### M-08 · Dark Mode omits active filter styling on `#/simulations` and ignores OS `prefers-color-scheme: dark`
- **Feature:** Global theme & `#/simulations`
- **Severity:** **P2**
- **Steps to reproduce:** `c01` step 0 (`colorScheme: "dark"`), `c02` steps 2–9 vs `c03` steps 5–7.
- **Actual result:** First load ignores dark OS preference and opens in Light Mode. After switching to `Tối`, the pressed category button (`Điện học`) on `#/simulations` looks visually identical to unpressed pills (unlike Light Mode).
- **Expected result:** Respect OS color scheme when no saved preference exists, and highlight `[aria-pressed="true"]` filter pills clearly in Dark Mode.
- **Evidence:** `out/c01/01-home-top.png`, `out/c02/02-simulations-top.png`, `out/c03/02-sim-filter-light.png`
- **Suggested fix:** Initialize theme from `matchMedia('(prefers-color-scheme: dark)')` and add dark-theme accent border/fill styles for active filter pills.

### M-09 · Time-scrubber sliders are truncated to ~35% width on three simulations
- **Feature:** `inclined-plane`, `magnetic-field`, `ideal-gas`
- **Severity:** **P2**
- **Steps to reproduce:** `c13` step 11, `c21` step 11, `c23` step 14.
- **Actual result:** The `<input type="range">` time slider spans only ~35% of the card width while the end-time label sits at the far right, cramping touch scrubbing.
- **Expected result:** Full-width slider track (`100%`).
- **Evidence:** `out/c13/02-inclined-controls.png`, `out/c21/02-mag-controls.png`, `out/c23/03-gas-pv-diagram.png`
- **Suggested fix:** Apply `width: 100%` to the scrubber range input.

### M-10 · Wrong illustration on `#/lab` "Lắp mạch điện tương tác" card
- **Feature:** Virtual Lab picker (`#/lab`)
- **Severity:** **P3**
- **Steps to reproduce:** `c03` steps 8–15, `c04` steps 0–5.
- **Actual result:** The card **"Lắp mạch điện tương tác"** renders the exact spring-and-ruler thumbnail of **"Lò xo Hooke"**, and the inner scroll container clips lower cards mid-text.
- **Expected result:** Circuit diagram thumbnail for the circuit workbench card.
- **Evidence:** `out/c03/04-lab-mid.png`, `out/c04/01-lab-cards-more.png`
- **Suggested fix:** Assign the circuit SVG preview to the circuit lab card.
