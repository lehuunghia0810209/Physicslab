# PhysicsLab Final Acceptance Report — Round 3

**Build tested:** `http://127.0.0.1:5199/` (`PhysicsLab v2.5.0-RC`) · **Plans:** `f01`–`f22` (desktop `1440×900`, projector `1280×720` in `GV` + `Trình chiếu`, mobile iPhone 13 `390×664`, light & dark) · **Console errors:** `0` across all 22 runs · **Mobile horizontal page overflow:** `0` (`docWidth: 390`).

## Plans Executed & 13 Simulations Opened

| Plans | Viewport / Mode | Coverage |
|---|---|---|
| `f01`–`f03` | `1440×900` light | Quick Search (`Ctrl+K`) name (`R2-04`); `#/lab` guided circuit hint, `Sổ thực hành điện tử` record & reload persistence, `Đo tốc độ truyền sóng` pulse & harmonic (`R2-02`) |
| `f04`, `f06`, `f11` | `1440×900` light & `GV` | `inclined-plane` 30° impact + `0,8 s` rest, `v–t` graph, 35° `y`/SVG note, `GV` toolbar pause, `Vectơ` bidirectional sync (`R2-03`) |
| `f05`, `f07`, `f09` | `1440×900` light | `wave-on-string` `02 Sóng dừng` node (`x = 2,00 m`) + resonance note, `03 Giao thoa` `Δφ = 180°` graphs (`R2-01`) |
| `f08`, `f10` | `1440×900` light & `GV` | `newton` mid-run `Đẩy trái` (`-45 N`), replay before/after change (`N-01`), `GV` `⏸ Dừng để phân tích` |
| `f12` | `1280×720` `GV` + `Trình chiếu` | Projector fit: `electric-circuits`, `ideal-gas`, `newton`, `inclined-plane`, `projectile-motion` |
| `f13`, `f15` | `1440×900` light | `electric-circuits` keyboard `Delete` focus (`R2-04`) & self-wiring refusal (`R2-05`); `lens` rays checkbox name (`R2-04`); `work-energy` track |
| `f14`, `f16`–`f18` | `390×664` mobile | Play-control placement (`M-05`) on 4 sims, `projectile-motion` focus mode, `electric-circuits` fit-all drag & button alignment (`N-02`), `#/lab` Hooke (`N-03`) |
| `f19`–`f22` | `1440×900` light & dark | Regression sweep of remaining sims (`projectile-motion`, `friction`, `work-energy` `0,00 J` bar, `momentum-collision`, `spring-oscillation`, `electric-field` dark, `magnetic-field`, `lens`, `ideal-gas`) |

**All 13 simulations opened (13/13):** `projectile-motion` (`f12,f14,f19`), `inclined-plane` (`f04,f06,f11,f12,f14,f16`), `newton` (`f08,f10,f11,f12`), `friction` (`f19`), `work-energy` (`f13,f15,f19`), `momentum-collision` (`f20`), `spring-oscillation` (`f20`), `wave-on-string` (`f05,f07,f09,f14,f16`), `electric-circuits` (`f12,f13,f15–f17`), `electric-field` (`f20,f22`), `magnetic-field` (`f14,f16,f21`), `lens` (`f13,f21`), `ideal-gas` (`f12,f14,f16,f21`).

---

## Round-2 Re-Test Results

| Item | Status | Round-3 Evidence & Verification |
|---|---|---|
| **Inclined-plane disagreement** | **FIXED** | `f04/02`, `f06/03`, `f11/02`: Slides to impact (`t = 2,68 s`, `v = 7,46 m/s`), continues `0,80 s` at rest (`t = 3,48 s`); `v–t` shows ramp to `7,46 m/s` then `0` post-impact. Status cites `7,46 m/s` and statics indeterminacy (`F_msn + Q = P·sinθ = 19,62 N`, `F_msn ≤ μN`, drawing shows `F_msn = μN`); labels read `F_msn ≤ 8,50 N`, `Q_chặn ≥ 11,12 N`; KPI shows `Ma sát: ≤ 8,50 N`. Scale note shortened (`Lực vẽ cùng tỉ lệ: 80 đv SVG ↔ P = 39,24 N`), clear of `y` at `30°`/`35°` (`f04/01`, `f11/01`). |
| **R2-01** (Wave flat-zero graphs) | **FIXED** | `f07/01` (standing-wave node `x = 2,00 m`), `f09/01` (`Δφ = 180,00°`): `y–t` and `u–t` draw flat `0,00` lines on `[-0,10; 0,10]` with clean 2-decimal ticks. Standing-wave note explains `L = nλ/2` resonance vs ideal superposition (`f07`). |
| **R2-02** (Lab wave-speed leak) | **FIXED** | `f02/03` (pulse: `Đo tốc độ c = d/t bằng đầu dò và đồng hồ`, no `fλ`), `f03/01` (harmonic: `f = 2.00 Hz · đo c = d/t rồi tính λ = c/f`); KPI shows `TỐC ĐỘ c: đo bằng d/t`. |
| **R2-03** (`Vectơ` sync & `GV` pause) | **FIXED** | `f11`: Unchecking Teacher Studio `Vectơ` unchecks `Hiện vectơ` (Newton) and `Hiện các lực` (Inclined Plane); re-checking the sim box re-checks `Vectơ`. `GV` toolbar above scene shows `⏸ Dừng để phân tích` and pauses live playback (`f10/01–02`). |
| **R2-04** (Focus & names) | **FIXED** | `f01`: `#quick-search-input` exposes `"Tìm trang hoặc mô phỏng"`. `f13`: `#optics-show-rays` exposes `"Hiện các tia sáng"`. `f15/02`: Keyboard `Delete` on `Nguồn điện 9 V` removes it and keeps focus on `#cwb-stage` (`solid 3px` blue ring). |
| **R2-05** (`0 J` bar, self-wire, `y` collision) | **PARTIAL** | `f19/04` (`|CÔNG TỔNG|: 0,00 J` empty on gray track), `f13/01` (self-wiring `Vôn kế` refused), `f04/01` & `f11/01` (`y` clear of scale note) all **FIXED**. Empty-bench inline crossing wires remain by design (user layout; accepted P2). |
| **N-01** (Newton replay sync) | **FIXED** | `f08`, `f10/02–03`: Run stops at `t = 3,68 s`; replaying (`↺ Chạy lại`) and pausing at `t = 0,53 s` shows `+22,00 N`, rightward `F`, `ĐẨY SANG PHẢI`, `ΣF = +14,64 N`, `a = +2,93 m/s²`; scrubbing to `t = 2,74 s` shows `-45,00 N`, leftward `F`, `ĐẨY SANG TRÁI`, `ΣF = -37,64 N`, `a = -7,53 m/s²`. |
| **N-02** (Mobile circuits drag/self-wire/btn) | **PARTIAL** | Self-wiring refused (`f13/01`) and `Xem toàn bàn` drag moves parts without selecting text (`f17/02`); only top-aligned text in `⤢ Xem toàn bàn / 🔍 Phóng to để lắp` remains (`f16/05`, `f17/02`; cosmetic P3). |
| **N-03** (Mobile Hooke bench) | **NOT FIXED** | Unchanged by design: stand rod sits off-left (horizontal scroll inside bench) and Step 1 still says `"Treo quả cân — Đang làm"` with `0,50 kg` hung (`f18/01`, `0` page overflow). Accepted P2. |
| **Presentation `1280×720`** | **FIXED** | `f12/01–05`: Full `electric-circuits` board (templates hidden, battery/switch/bulb visible) and full `ideal-gas` cylinder/piston/gauge/flame fit cleanly above the fold alongside `newton`, `inclined-plane`, and `projectile-motion`. |
| **M-05** (Mobile play controls) | **PARTIAL** | **Play controls FIXED:** `Chạy`/`Phát xung` now sit above KPIs on `inclined-plane`, `wave-on-string`, `magnetic-field`, and `ideal-gas` (`f16/01–04`). **Focus scroll NOT FIXED:** `⛶ Tập trung quan sát` on `projectile-motion` still lands near the footer (`f14/05`). |
| **Guided circuit hint** | **FIXED** | `f01`: Step 3 now says `Nhấn “＋ Ghi phép đo” khi mạch đang kín để lưu U, I, P.`. |

---

## Regression Sweep (13 Simulations & Lab Notebook)

All 13 simulations rendered cleanly with accurate physics and zero console errors:
- **Mechanics (`f04–f12, f19–f20`):** `projectile-motion` (`25°`, `v₀ = 20 m/s` → `x = 31,24 m`, `vₓ = 18,13 m/s`, `vᵧ = -8,45 m/s` at `t = 1,72 s`); `friction` (`Mặt thô`, `F = 22 N < 41,69 N` holds static `a = 0`); `work-energy` (`Kéo chếch 30°`, `ΔWđ = 100,23 - 8,00 = 92,23 J = A_tổng`); `momentum-collision` (`Va chạm mềm`, `p = 8,00 kg·m/s` conserved, `Wđ: 16,00 → 6,40 J`); `spring-oscillation` (`ω = 4 rad/s`, `Wđ + Wt = 1,28 + 0,72 = 2,00 J`).
- **Waves, E&M, Optics, Thermo (`f05–f22`):** `electric-field` (`Hai điện tích +` in dark mode: `|E| = Eᵧ = 9,43 N/C`, `V = 23,01 V` exact); `magnetic-field` (Faraday `Φ = 4,97 mWb`, all 5 sliders with SI units); `lens` (`Ảnh ảo`: `10,00 = 20,00 + -10,00 m⁻¹`, crisp `A'B'`); `ideal-gas` (`Đẳng tích` centered isochore at `0,035 m³`, `77.601,26 Pa`).
- **Lab Notebook (`f02, f03`):** Recording a circuit measurement (`＋ Ghi phép đo`) and typing `Mục tiêu` persisted reliably across `reload` (`f03/03`), **however** one minor UX lag was observed (**R3-01, P2**): immediately after clicking `＋ Ghi phép đo` (`f03/02`), `Sổ thực hành điện tử` still displayed `SỐ PHÉP ĐO ĐÃ LƯU: 0` until `reload` (`f03/03`) or manually clicking `Cập nhật số liệu`. No data is lost.

---

## Final Release Verdict

- **Remaining P0 / P1 blockers:** **None.** Every P1 physics and learning defect from Rounds 1–2 (`R2-01`, `R2-02`, `N-01`, inclined-plane impact/statics, `1280×720` projector clipping, mobile play-control placement) is resolved and verified.
- **Accepted P2 items for release (non-blocking):**
  1. **R3-01 (Lab Notebook count refresh lag, `f03/02`):** Data saves and survives reload, and `Cập nhật số liệu` is visible in the card header.
  2. **N-03 (Mobile Hooke internal horizontal scroll & Step-1 label, `f18/01`):** Spring, ruler, mass tray, and measurement workflow remain usable with zero page overflow.
  3. **M-05 Focus-mode scroll on `projectile-motion` (`f14/05`):** Optional shortcut only; main canvas and play controls work normally.
  4. **Claude's unchanged design choices:** Light-default theme (manual dark toggle persists), Lorentz presets in magnetic `Bàn khám phá`, no extra `electric-field` graph / green `+` palette, and user-laid crossing wires on an empty circuit bench — none teach wrong physics or block core tasks.
  *(Cosmetic P3 items like top-aligned `Xem toàn bàn` button text or `a = g` touching `MẶT ĐẤT` are non-blocking.)*

**Verdict: AGREE TO RELEASE** as a stable version after routine manual spot-checks on real phones and a physical projector.
