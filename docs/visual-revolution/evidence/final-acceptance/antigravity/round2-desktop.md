# PhysicsLab Usability Report — Round 2 (Teacher & Keyboard-Only)

**Scope:** Teacher (`1920×1080`, `1280×720`, light/dark, `GV`, `Trình chiếu`, Teacher Studio) & keyboard-only (`1440×900`). **Zero console errors** across all 23 runs (`d01`–`d23`).

## Plans Executed & 13 Simulations Opened

| Plans | Viewport / Theme | Coverage |
|---|---|---|
| `d01`–`d03` | 1440×900 / 1920×1080, light & dark | Initial focus, skip link (light/dark), `Ctrl+K` focus trap, `HS`/`GV` toggle, `#/lab` cards & `Đo tốc độ truyền sóng` |
| `d04` | 1280×720 light | `GV` + `Trình chiếu` projector fit: Newton, Inclined, Circuits, Ideal Gas, Projectile |
| `d05`–`d06` | 1920×1080 light | Newton continuing motion (`Đẩy trái`, `Cân bằng`), `Thả lại từ đầu`/`Đặt lại`, Teacher Studio layers |
| `d07`–`d09` | 1920×1080 & 1440×900 light | Inclined Plane 30° end-stop, high-`μ` check, 10° static, Teacher Studio, keyboard grips (`↑`/`↓`) & scrubber |
| `d10`–`d15` | 1440×900 light | Circuits keyboard (`Tab`/`Enter`/`Space`/`Delete`), parallel identical `9 V` vs conflicting `9 V∥12 V` cells |
| `d16`, `d23` | 1440×900 light | Wave (`c` slider, pulse width, standing wave node, `Δφ=180°` interference); Ideal Gas Teacher Studio |
| `d17` | 1440×900 light | `#/lab` Circuit Notebook sync & `Đo tốc độ truyền sóng` advanced sliders (`f`, `c`) |
| `d18`–`d22` | 1280×720 & 1440×900, light & dark | Magnetic Field, Ideal Gas, Lens (dark/light + keyboard handles), Electric Field, Newton lesson, Projectile, Friction, Work–Energy, Momentum, Spring |

**Simulations opened (13/13):** `projectile-motion`, `inclined-plane`, `newton`, `friction`, `work-energy`, `momentum-collision`, `spring-oscillation`, `wave-on-string`, `electric-circuits`, `electric-field`, `magnetic-field`, `lens`, `ideal-gas`.

---

## Re-Test of Round-1 Findings

| ID | Summary | Status | Round-2 Evidence & Notes |
|---|---|---|---|
| **TK-01** | Circuits keyboard reachability & raw IDs | **FIXED** | `d10`, `d11`: Wires, part bodies, terminals Tab-reachable with amber focus highlight; `Enter` inspects, `Space` toggles switch, `Delete` removes; Vietnamese terminal names. (Minor: `Delete` drops focus to `BODY` → `R2-04`.) |
| **TK-02** | Magnetic Field blank sliders & 2× flux error | **FIXED** | `d18`: All 5 Lorentz & Faraday slider readouts display with SI units; `Từ thông Φ: 5,00 mWb` matches canvas; high-contrast `v`/`F` labels; full-width scrubber. (Stale Lorentz presets remain in `Bàn khám phá` during Faraday mode.) |
| **TK-03** | Ideal Gas P–V `0,0` ticks, negative `P`, gauge clip | **FIXED** | `d19`: P–V shows `0,020–0,040 m³`, `P ≥ 0`, centered isochore (`0,010–0,030`), Vietnamese readout; crisp non-overlapping gauge dial & dark contrast. |
| **TK-04** | Teacher Studio broken layers & buried panel | **PARTIAL** | `d06`, `d07`, `d23`: `Đồ thị`, `Số đo`, `Giải thích` now hide properly, **but** `Vectơ` checkbox still desyncs with canvas toggle on Newton & Inclined Plane (`R2-03`), and panel stays buried ~1500 px below canvas. |
| **TK-05** | 1280×720 `Trình chiếu` clips apparatus | **PARTIAL** | `d04`: Newton & Inclined canvases fit above the fold (Play bar just below), **but** Electric Circuits still clips ~70% of the board (battery & bulb off-screen) and Ideal Gas clips lower cylinder; Projectile keeps `← Thư viện mô phỏng`. |
| **TK-06** | Undiscoverable `HS`/`GV` header toggle | **FIXED** | `d01`, `d03`: Header clearly displays `HS · Học sinh` / `GV · Giáo viên`. |
| **TK-07** | Quick Search (`Ctrl+K`) focus trap & input label | **PARTIAL** | `d01`: Tab/Shift+Tab trapped inside modal, `Escape` restores focus, wrapper shows focus border, **but** `#quick-search-input` still exposes `name: ""`. |
| **TK-08** | Load steals focus to `<main>`; dark skip link invisible | **FIXED** | `d01`, `d03`: First `Tab` reaches `Đi đến nội dung`; dark-mode pill renders dark text on light mint. |
| **TK-09** | SVG handle focus rings, slope `↑`, 1000-step scrubbers | **FIXED** | `d09`, `d21`: Clear amber rings on Inclined & Lens handles; `↑`/`↓` changes slope angle; scrubbers full-width with 2% arrow / 10% `PageUp` steps. |
| **TK-10** | Label collisions, tiny Lens arrows, tofu `□` vectors | **PARTIAL** | `d04`, `d08`, `d09`, `d20`–`d22`: Fixed 10° incline labels, Momentum separate rows, Electric Field bold vectors & dark `E` caption, Lens `hₒ = 0,05 m` & dark `A′B′`. Still broken: Inclined `y` collides with `"80 đơn vị hình (SVG)"` at 30°–35°; Projectile `a = g` overlaps `MẶT ĐẤT`. |
| **TK-11** | `#/lab` Circuit card shows spring thumbnail | **FIXED** | `d02`: Displays circuit preview; dark done-step ticks readable. |
| **S-05** | `#/lab` Circuit Notebook fails to sync | **FIXED** | `d17`: `Sổ thực hành điện tử` now records saved circuit rows (`SỐ PHÉP ĐO ĐÃ LƯU: 1`). |

---

## NEW Findings & Regressions

### R2-01 — Regression: Wave `y–t`/`u–t` graphs plot giant fake oscillations & `00000000` ticks at zero-amplitude nodes
- **Feature:** `wave-on-string` (`Phân tích`)
- **Severity:** **P1** (wrong physics regression from graph auto-scaling change #8)
- **Reproduce:** `d16` steps 6–9 (`02 Sóng dừng`, default probe `x = 2,00 m` at node for `λ = 4,00 m`); `d23` steps 3–8 (`03 Giao thoa`, `Δφ = 180°`).
- **Actual:** Because `sin(π) ≈ 1.22×10⁻¹⁶`, auto-scaling magnifies floating-point noise into a full-height cosine/jagged waveform while Y-axis ticks print `0,000000000000` (clipped visually to `00000000`), even though readout says `0,00 m`. A student sees a node oscillating violently.
- **Expected:** Flat `y = 0` line centered on a sane symmetric scale (e.g., `[-0,5; 0,5]`).
- **Evidence:** `out/d16/02-wave-standing-initial.png`, `out/d23/01-wave-destructive-180-graph.png`
- **Suggested fix:** Clamp values with `|y| < 1e-9` to `0` and enforce a minimum y-span (e.g., `±0.5`) when plotting constant-zero series.

### R2-02 — Wave-speed lab prints `v = fλ = 6.00 m/s` in pulse mode and gives away the measurement answer
- **Feature:** `#/lab` → `Đo tốc độ truyền sóng`
- **Severity:** **P1**
- **Reproduce:** `d03` steps 15–19; `d17` steps 8–13.
- **Actual:** In `Phát xung` (pulse) mode, the canvas displays `v = fλ = 6.00 m/s` (a single pulse has no `f`/`λ`, contradicting Claude's own fix on `wave-on-string`), and both canvas and KPI card reveal `6.00 m/s` before any `d/t` measurement.
- **Expected:** Omit `fλ` in pulse mode and hide/mask true `c` during guided measurement until the student computes slope `d/t`.
- **Evidence:** `out/d03/03-lab-wave-speed.png`, `out/d17/02-lab-wave-speed-sliders.png`
- **Suggested fix:** Match pulse-mode physics text from `wave-on-string`, and show `c` only after student fit or in reveal mode.

### R2-03 — Teacher Studio `Vectơ` checkbox remains desynchronized on Newton & Inclined Plane
- **Feature:** Teacher Studio (`newton`, `inclined-plane`)
- **Severity:** **P2**
- **Reproduce:** `d06` steps 22–24; `d07` steps 18–20.
- **Actual:** Unchecking Teacher Studio `Vectơ` hides canvas vectors, yet on Newton Teacher Studio's `Vectơ` box stays checked (while `Hiện vectơ` unchecks), and on Inclined Plane `Hiện các lực` stays checked (while `Vectơ` unchecks).
- **Expected:** Both checkboxes reflect the exact same state bidirectionally.
- **Evidence:** `out/d06/03-newton-teacher-layers-off.png`, `out/d07/04-incline-teacher-layers-off.png`
- **Suggested fix:** Bind both inputs to one shared boolean state and re-sync `.checked` on change.

### R2-04 — Keyboard focus lost to `BODY` on Circuit `Delete`; unlabeled checkboxes/inputs
- **Feature:** `electric-circuits`, `lens`, Quick Search
- **Severity:** **P2**
- **Reproduce:** `d11` steps 7–9 & 22–24; `d20` step 17; `d01` step 10.
- **Actual:** Pressing `Delete` on a wire or component in `electric-circuits` removes it but drops focus to `BODY` (forcing Tabbing from top of page). `#optics-show-rays` (Lens) and `#quick-search-input` report `name: ""`.
- **Expected:** Move focus to the next board item or `#cwb-stage` after `Delete`; add `aria-label`/`for` bindings.
- **Evidence:** `out/d11/02-kb-circuits-after-wire-delete.png`, `out/d11/05-kb-circuits-after-bulb-delete.png`, `out/d01/03-quick-search-open.png`
- **Suggested fix:** Focus `#cwb-stage` (or sibling part) in the `Delete` handler; associate `<label>` / `aria-label` on `#optics-show-rays` and `#quick-search-input`.

### R2-05 — Remaining visual/routing defects: `0,00 J` full bar (`work-energy`), inline wire-through-icons (`electric-circuits`), `y`/`(SVG)` collision (`inclined-plane`)
- **Feature:** `work-energy`, `electric-circuits`, `inclined-plane`
- **Severity:** **P2**
- **Reproduce:** `d22` step 8; `d15` steps 4–19; `d04` step 10 & `d09` step 12.
- **Actual:** `work-energy` fills `|CÔNG TỔNG|: 0,00 J` 100% dark; `electric-circuits` routes parallel wires straight through component symbols when added in a row (appearing series); `inclined-plane` collides the `y` axis label with `"80 đơn vị hình (SVG)"` at 30°–35°.
- **Expected:** Empty bar at `0 J`, orthogonal wire detour around icons, plain-language scale caption placed clear of `y`.
- **Evidence:** `out/d22/03-work-1280-light.png`, `out/d15/02-circuits-parallel-identical-9v-working.png`, `out/d09/03-kb-incline-angle-after-arrowup.png`
- **Suggested fix:** Guard `0/0` bar ratio to `0%`, offset horizontal wires above/below part bounding boxes, and shorten/reposition the scale note.

---

## Disagreements with Claude

1. **Inclined Plane end-stop (`v = 0` at `t = 2,68 s` & `F_msn = μN`) — DISAGREE:**
   - **Graph error:** On `d07/01-incline-30-endstop.png`, setting `v = 0` at the exact arrival time `t = 2,68 s` creates a vertical cliff `(2,68 s; 7,46 m/s) → (2,68 s; 0,00 m/s)` (not a single-valued function; infinite deceleration) and contradicts `v = a·t = 2,78 × 2,68 = 7,46 m/s` while the caption claims uniform-acceleration equations.
   - **Statics indeterminacy:** Once resting against the stop, equilibrium only requires `F_msn + Q_chặn = P·sinθ = 19,62 N` with `|F_msn| ≤ μN = 8,50 N` and `Q_chặn ≥ 0` (so `Q_chặn ∈ [11,12; 19,62] N`). Assuming `F_msn = μN` picks one arbitrary extreme; a slightly elastic stop could carry all `19,62 N` with `F_msn = 0`.
   - **Recommendation:** Either stop the slide cleanly at impact (`v = 7,46 m/s` on `v–t`) OR extend the time axis slightly past `2,68 s` for the post-impact rest state and explain that `F_msn + Q = P·sinθ` is statically indeterminate (showing the `F_msn = μN` bound explicitly as a limit, not a unique law).
2. **Wave speed slider `c` — AGREE on `wave-on-string`, DISAGREE on `#/lab`:** On `wave-on-string` (`d16`), medium-determined `c` with `λ = c/f` and hidden `f`/`λ` in pulse mode is physically sound (`c = √(T/μ)`). On `#/lab` `Đo tốc độ truyền sóng` (`d03`), however, `v = fλ = 6.00 m/s` still appears in pulse mode and spoils the measurement lab (`R2-02`).
3. **Newton continuing motion (`d05`, `d06`) & parallel identical cells (`d15`) — AGREE:** Verified mathematically: pushing left (`F = -45 N`) while `v > 0` yields `ΣF = -45 - 7,36 = -52,36 N`, `a = -10,47 m/s²`, then flips friction to `+7,36 N` (`ΣF = -37,64 N`, `a = -7,53 m/s²`) once `v < 0`, with a clean slope kink at `v = 0`; `F = 0` coasts smoothly to rest. Two identical `9 V` cells in parallel share `0,75 A` equally (`0,375 A` each) and `9 V ∥ 12 V` is cleanly refused.
4. **"Known and NOT changed" — MUST FIX TWO BEFORE RELEASE:**
   - **1280×720 `Trình chiếu` (`TK-05`):** It is NOT merely "some play buttons need a short scroll." On `d04`, **Electric Circuits hides ~70% of the board** (neither battery nor bulb visible!) and **Ideal Gas cuts off half the cylinder**. Collapse the duplicate `Hãy tự lắp một mạch điện` header and toolbar in `Trình chiếu`.
   - **Teacher Studio placement (`TK-04`):** Keeping `Dừng để phân tích` ~1500 px below the canvas defeats its purpose—a teacher cannot watch the animation they are trying to freeze. Dock a compact sticky control strip in `GV` mode.
   - Agree that decorative card micro-labels and the cannon partly overlapping `"0"` can wait.
