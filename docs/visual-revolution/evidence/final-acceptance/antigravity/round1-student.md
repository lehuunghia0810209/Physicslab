# PhysicsLab Usability Test Report — Round 1 (Student Roles)

**Roles:** New Student & Practising Student (desktop `1440×900` in `a01`–`a31`, `a33`; `1280×720` in `a32`; zero console errors across all 33 runs).

## Plans Executed

| Plan | Viewport | Coverage |
|---|---|---|
| `a01` | 1440×900 | Homepage (`#/`) layout, links, overflow |
| `a02` | 1440×900 | Category filter (`Từ trường`) & `Ctrl+K` quick search (`Newton`) |
| `a03` | 1440×900 | Full 13-sim catalog (`#/simulations`) & header `HS`/`GV` toggle |
| `a04` | 1440×900 | `newton`: initial view, force vectors, readouts, overflow |
| `a05` | 1440×900 | `newton`: run, `Đẩy trái`, `01 Đứng yên`, `Phân tích` graphs |
| `a06` | 1440×900 | `magnetic-field`: reset `HS`/Light, Lorentz initial & `Phân tích` |
| `a07` | 1440×900 | `magnetic-field`: `Đổi dấu q`, `Cảm ứng điện từ`, run & EMF/flux check |
| `a08` | 1440×900 | `inclined-plane`: 30° initial state, vectors, `v–t` graph |
| `a09` | 1440×900 | `inclined-plane`: run 30° to ramp end, `01 Dốc 10°` rest check |
| `a10` | 1440×900 | `wave-on-string`: pulse initial setup, sliders, `y–t`/`u–t` graphs |
| `a11` | 1440×900 | `wave-on-string`: `Phát xung`, `02 Sóng dừng`, `03 Giao thoa` |
| `a12` | 1440×900 | `electric-circuits`: series preset, readouts, layout |
| `a13` | 1440×900 | `electric-circuits`: `Mạch song song`, add `Vôn kế`, log measurement |
| `a14` | 1440×900 | `electric-circuits`: wire `Vôn kế` across bulb (`9 V`), inspect wire/switch |
| `a15` | 1440×900 | `electric-field`: dipole `E`/`V` math check, `Khám phá` vs `Phân tích` |
| `a16` | 1440×900 | `ideal-gas`: isothermal setup, gauge, `Phân tích` P–V graph |
| `a17` | 1440×900 | `ideal-gas`: scrub isothermal, `02 Đẳng áp` & `03 Đẳng tích` |
| `a18` | 1440×900 | `projectile-motion`: run 45°, `Phân tích` 4 graphs |
| `a19` | 1440×900 | `friction`: kinetic slip, spring scale, `Phân tích` graphs |
| `a20` | 1440×900 | `friction` (`Mặt thô` rest) & `work-energy` run + graphs |
| `a21` | 1440×900 | `work-energy` (`Kéo chếch 30°`) & `momentum-collision` initial + graphs |
| `a22` | 1440×900 | `momentum-collision` (`Dính vào nhau` run) & `spring-oscillation` run |
| `a23` | 1440×900 | `spring-oscillation` (`Lò xo mềm`) & `lens` real image + `dᵢ–dₒ` graph |
| `a24` | 1440×900 | Parameter changes: `projectile-motion` 60°, `electric-field` +/+, `lens` `Ảnh ảo` |
| `a25` | 1440×900 | Virtual Lab (`#/lab`) & Learning (`#/learning`) overview |
| `a26` | 1440×900 | Guided Lab (`Lắp mạch điện tương tác`): 2 readings, Notebook sync |
| `a27` | 1440×900 | Guided Lab (`Lò xo Hooke`): checklist, apparatus, initial state |
| `a28` | 1440×900 | Guided Lab (`Lò xo Hooke`): 3 masses, F–Δx fit, Notebook sync & reload |
| `a29` | 1440×900 | Free Lab (`#/lab` -> `Tự do` -> `Lớp 10`) exploration |
| `a30` | 1440×900 | Free Lab (`Định luật II Newton`): initial bench, sliders, graph |
| `a31` | 1440×900 | Free Lab (`Định luật II Newton`): 3 force trials, regression, Notebook |
| `a32` | 1280×720 | Laptop viewport check: `newton`, `magnetic-field`, `electric-circuits`, `#/lab` |
| `a33` | 1440×900 | Guided Lesson (`#/learning/newton-discovery`): theory, formulas, quiz |

## 13 Simulations Opened & Tested

1. `projectile-motion` — Chuyển động ném xiên (`a18`, `a24`)
2. `inclined-plane` — Mặt phẳng nghiêng (`a08`, `a09`)
3. `newton` — Định luật Newton (`a04`, `a05`, `a32`)
4. `friction` — Ma sát nghỉ và ma sát trượt (`a19`, `a20`)
5. `work-energy` — Công và động năng (`a20`, `a21`)
6. `momentum-collision` — Động lượng và va chạm (`a21`, `a22`)
7. `spring-oscillation` — Lò xo và dao động điều hòa (`a22`, `a23`)
8. `wave-on-string` — Sóng trên dây (`a10`, `a11`)
9. `electric-circuits` — Định luật Ohm và mạch điện (`a12`–`a14`, `a32`)
10. `electric-field` — Điện trường và điện thế (`a15`, `a24`)
11. `magnetic-field` — Từ trường, lực Lorentz và cảm ứng điện từ (`a06`, `a07`, `a32`)
12. `lens` — Thấu kính hội tụ (`a23`, `a24`)
13. `ideal-gas` — Khí lí tưởng và các quá trình nhiệt (`a16`, `a17`)

---

## Findings

### S-01 — Parameter sliders show no numeric values (`magnetic-field`)
- **Severity:** P1
- **Reproduce:** `a06` steps 0–8 (Lorentz); `a07` steps 5–9 (Induction).
- **Actual:** All five sliders in `Thiết lập thí nghiệm` (`q, m, v, B, θ`; `B₀, S, N, f, R`) render empty `<strong>` tags—no numbers or units appear. Angle `θ` (and `N`) is also duplicated across three sliders.
- **Expected:** Every slider shows its numeric value and SI unit so students can verify `F = qvB sin θ` and `ε = −N dΦ/dt`.
- **Evidence:** `out/a06/01-mag-initial.png`, `out/a07/03-mag-induction-full.png`
- **Suggested fix:** Display formatted values + units on all sliders and remove duplicate angle/`N` sliders.

### S-02 — Unreadable P–V graph: `0,0` volume ticks, negative pressure axis, blank isochore (`ideal-gas`)
- **Severity:** P1
- **Reproduce:** `a16` steps 6–9; `a17` steps 6–12.
- **Actual:** For `V = 0,02–0,04 m³`, all five X-axis ticks round to `0,0`, and Y-axis starts at impossible negative pressure (`-14.966,0 Pa` / `-22.449,0 Pa`). In `03 Đẳng tích` (`V = 0,02 m³`), X-axis expands to `0,0–1,0 m³`, pinning the vertical line onto the Y-axis so the chart looks empty.
- **Expected:** Volume ticks show 3 decimals (or litres), pressure starts at `≥ 0`, and isochores center cleanly off the Y-axis.
- **Evidence:** `out/a16/03-gas-analysis-full.png`, `out/a17/02-gas-isobaric-full.png`, `out/a17/03-gas-isochoric-full.png`
- **Suggested fix:** Use precision-aware axis formatting, clamp `P ≥ 0` (and `Wđ ≥ 0`), and pad constant-V domains (`[V₀/2, 1.5·V₀]`).

### S-03 — Velocity drops to `0,00 m/s` at ramp bottom while acceleration stays `2,78 m/s²` (`inclined-plane`)
- **Severity:** P1
- **Reproduce:** `a08` steps 0–5; `a09` steps 3–7.
- **Actual:** At `s = 10,00 m` (`t = 2,68 s`), `Vận tốc` resets to `0,00 m/s` (causing a vertical cliff on the `v–t` graph) while `Gia tốc` still reads `2,78 m/s²`.
- **Expected:** Final speed reads `7,46 m/s` (`√(2as)`) and the `v–t` line ends cleanly at `(2,68 s; 7,46 m/s)`.
- **Evidence:** `out/a08/02-incline-full.png`, `out/a09/02-incline-30-end.png`
- **Suggested fix:** Preserve final velocity at `t_end` instead of zeroing `v` on arrival.

### S-04 — Severe magnetic flux rounding error & stale Lorentz prompts in Induction mode (`magnetic-field`)
- **Severity:** P1
- **Reproduce:** `a07` steps 5–12.
- **Actual:** Canvas reads `Φ = 5,00 mWb` (`0,005 Wb`), but `Từ thông Φ` card rounds to `0,01 Wb` (100% error) and reads `0,00 Wb` at `t = 1,52 s` when `Φ ≈ -4,96 mWb`. `Bàn khám phá` still shows Lorentz prompts (`01 Song song B`, `02 Góc 35°`).
- **Expected:** Flux card displays `mWb` (or 4 decimals in `Wb`) and prompts switch to Faraday–Lenz scenarios.
- **Evidence:** `out/a07/03-mag-induction-full.png`, `out/a07/04-mag-induction-running.png`
- **Suggested fix:** Format `Φ` in `mWb` and bind `Bàn khám phá` scenarios to the selected phenomenon.

### S-05 — Lab Notebook fails to sync Circuit Lab measurements (`#/lab`)
- **Severity:** P1
- **Reproduce:** `a26` steps 0–11 (log 2 circuits in `Sổ tay quan sát`, click `Cập nhật số liệu`).
- **Actual:** `Sổ thực hành điện tử` stays at `SỐ PHÉP ĐO ĐÃ LƯU: 0` with an empty table (unlike `Lò xo Hooke` in `a28` and `Newton` in `a31`). Guided Step 3 also refers to `"Ghi số đo"` while the button says `"＋ Ghi phép đo"`.
- **Expected:** Circuit readings sync into the Notebook for JSON/PDF export and labels match.
- **Evidence:** `out/a26/01-lab-guided-circuit-progress.png`, `out/a26/02-lab-notebook-after-sync.png`
- **Suggested fix:** Connect `Sổ tay quan sát` storage to the Student Lab Notebook and unify button wording.

### S-06 — Voltmeter spawns over battery, wire path breaks visually, raw IDs leak (`electric-circuits`)
- **Severity:** P1
- **Reproduce:** `a13` steps 2–10; `a14` steps 3–10.
- **Actual:** Added `Ⓥ Vôn kế` spawns directly atop the battery. When wired across the bulb (`a14`), voltage calculates (`9 V`), but wire `w5` draws only a short stub into empty space instead of reaching the bulb terminal. Inspector shows raw IDs: `"Đường nối w5 — Đang nối part1:b đến den:b."`
- **Expected:** Components spawn in free space, wires visibly connect terminals, and inspector uses Vietnamese names.
- **Evidence:** `out/a13/02-circuits-add-voltmeter.png`, `out/a14/01-circuits-voltmeter-wired.png`, `out/a14/02-circuits-switch-selected.png`
- **Suggested fix:** Auto-place components on empty grid cells, fix edge wire routing, and humanize terminal names.

### S-07 — Primary controls and circuit board pushed below the fold, worse at `1280×720` (Cross-app)
- **Severity:** P2
- **Reproduce:** `a04` step 3, `a08` step 3, `a10` step 3, `a12` step 3, `a32` steps 3/11/15.
- **Actual:** At `1440×900`, Play buttons and sliders fall below the fold on `newton`, `inclined-plane`, and `wave-on-string` (sliders cannot be adjusted while viewing the canvas). On `electric-circuits`, a duplicate hero banner hides 100% of the circuit board at `1280×720`. On `#/lab` at `1280×720`, experiment cards sit off-screen.
- **Expected:** Stage, Play/Reset, and key controls fit above the fold on `1280×720`.
- **Evidence:** `out/a04/01-newton-initial.png`, `out/a12/01-circuits-initial.png`, `out/a32/01-1280-newton.png`, `out/a32/03-1280-circuits.png`, `out/a32/04-1280-lab.png`
- **Suggested fix:** Remove duplicate circuit header, place sliders beside the canvas (as in `electric-field`/`lens`), and move Play/Reset into the stage header.

### S-08 — `Phân tích` is a no-op on `electric-field`; missing meter ticks & inverted charge colors
- **Severity:** P2
- **Reproduce:** `a15` steps 3–9.
- **Actual:** Clicking `Phân tích` adds no graphs or data tools. The XY plane lacks coordinate ticks (hiding `q₁, q₂` at `±1,2 m` so students cannot check `E = k|q|/r²`), yellow `E = 11,32 N/C` has poor contrast on white, and `+` is green / `−` is red (opposite standard red `+` / blue `−`).
- **Expected:** `Phân tích` displays `E(x)`/`V(x)` plots (or is hidden), axes show meter ticks, and charge colors follow textbook convention.
- **Evidence:** `out/a15/02-efield-full.png`, `out/a15/03-efield-analysis-full.png`
- **Suggested fix:** Add a 1D field/potential plot in `Phân tích`, add meter ticks, darken the `E` label, and swap to red `+` / blue `−`.

### S-09 — `THẾ NĂNG / CÔNG` bar renders 100% full when block is stationary (`friction`)
- **Severity:** P2
- **Reproduce:** `a20` steps 0–5 (`Mặt thô` + `Chạy`).
- **Actual:** At rest (`F = 22 N < F_msn,max = 41,69 N`, `s = 0`, `v = 0`), the `THẾ NĂNG / CÔNG` bar is 100% filled.
- **Expected:** Work/energy bars remain `0%` when displacement is zero.
- **Evidence:** `out/a20/01-friction-rough-run.png`
- **Suggested fix:** Drive bar fill from `|F·s|` (`0%` at `s = 0`) and omit `THẾ NĂNG` on a flat surface.

### S-10 — Vector arrow characters render as tofu boxes (`□`) (`#/learning/newton-discovery`, `electric-field`)
- **Severity:** P2
- **Reproduce:** `a15` step 4; `a33` step 4.
- **Actual:** Combining U+20D7 arrows render as boxes: `ΣF□ = ma□` in the Newton lesson and `E□ = Σ kqᵢr□ᵢ/|rᵢ|³` in Electric Field.
- **Expected:** Clean vector arrows on Windows Chromium.
- **Evidence:** `out/a15/02-efield-full.png`, `out/a33/02-lesson-newton-full.png`
- **Suggested fix:** Replace U+20D7 with KaTeX/SVG vector styling or bold vector notation.

### S-11 — Virtual Lab clutter, wrong circuit thumbnail, contradictory Hooke Step 1, raw Notebook metadata (`#/lab`)
- **Severity:** P2
- **Reproduce:** `a25` steps 3–4; `a27` steps 2–4; `a28` steps 15–23.
- **Actual:** `Lắp mạch điện tương tác` shows a spring-weight thumbnail; an unrelated `Trạm thực hành chuyên sâu` (with a Y-axis-less `emf` plot) sits permanently between the active bench and Notebook; Hooke Step 1 says `"Treo quả cân — Đang làm"` while `0,50 kg` is already hung; Notebook prints raw keys (`springId=standard · rulerId=ruler-0.1mm...`) and dashes (`—`) for `Δx, Δy`.
- **Expected:** Accurate thumbnails, focused single-lab page, consistent initial step state, readable metadata, and synced uncertainties.
- **Evidence:** `out/a25/01-lab-home.png`, `out/a25/02-lab-full.png`, `out/a27/01-lab-hooke-full.png`, `out/a28/02-hooke-notebook-synced.png`
- **Suggested fix:** Fix circuit card graphic, move advanced station to a tab, start Hooke at `0 kg` (or complete Step 1), and format Notebook fields/uncertainties.

### S-12 — Untranslated graph labels, squished time sliders, and canvas overlaps (Cross-simulation)
- **Severity:** P2
- **Reproduce:** `a04` step 3, `a05` step 14, `a06` step 7, `a08` steps 3–4, `a10` step 4, `a16` step 3.
- **Actual:** Graph readouts expose English camelCase (`position`, `velocity`, `force`, `emf`, `displacement`, `particleVelocity`, `appliedWork`, `kineticEnergy`, `pressure`, `imageDistance`). Time sliders collapse to ~15% width on `magnetic-field`, `inclined-plane`, and `ideal-gas`. Canvas overlaps hurt legibility: `ΣF` (solid despite `nét đứt` caption) covers `x = 0` (`newton`); orange `+` handle covers `F_mst`, dark-on-dark caption and `"80 đơn vị hình (SVG)"` jargon (`inclined-plane`); `kPa / thang log / 1000` collide inside gas gauge and flames light at `t = 0` (`ideal-gas`); `B` text overlaps `⊗` (`magnetic-field`). Home also reports `0 / 16 Bài học` while `#/learning` lists `49 bài học`.
- **Expected:** Localized Vietnamese graph labels, full-width scrubbers, legible non-overlapping canvas labels, and matching lesson counts.
- **Evidence:** `out/a04/01-newton-initial.png`, `out/a05/04-newton-analysis-full.png`, `out/a06/02-mag-full.png`, `out/a08/01-incline-initial.png`, `out/a16/01-gas-initial.png`
- **Suggested fix:** Localize series keys, set `width: 100%` on timeline inputs, offset/pill canvas labels, fix caption contrast/jargon, and align Home's lesson counter.
