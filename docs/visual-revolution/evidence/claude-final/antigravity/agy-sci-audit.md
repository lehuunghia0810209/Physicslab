## Independent Scientific Audit — PhysicsLab (13 Simulations)

### 1. Projectile Motion (`projectile-motion`) — **NONE**
No issue found. Equations (`x`, `y`, `vₓ`, `vᵧ`, `T`, `H`, `R`), `+y`-up to SVG `y`-down mapping, `VectorRenderer` directions, zero-duration cases (`v₀=0, h₀=0`), and Play/Pause/Step/Reset are consistent.

### 2. Inclined Plane (`inclined-plane`) — **RENDERING MISMATCH / PEDAGOGY RISK · P3**
- **End-stop state mismatch** — [incline-release.js](file:///D:/EduLab/PhysicsLab/src/core/incline-release.js#L17-L18) (`createInclineRelease.at`), [inclined/index.js](file:///D:/EduLab/PhysicsLab/src/simulations/inclined/index.js#L96-L118) (`redrawRamp`, `syncParameters`): At `t = duration` (`position = 10 m`), `atEnd` sets `velocity = 0`, creating a vertical drop on the `v–t` graph, yet `acceleration` and force vectors stay at the sliding values.
- **Repro:** `θ=30°, m=4 kg, g=9.81 m/s², μ=0.25, x₀=0` → `a=2.781 m/s², T=2.682 s`. At `t=2.659 s`, `v=7.40 m/s`; at `t=2.682 s`, **wrong:** `v=0` while `a=2.78 m/s²` and kinetic `F_mst=8.50 N` remain displayed; **expected:** stopped state should not display kinetic friction and nonzero acceleration simultaneously with `v=0` (or report pre-impact `v=7.46 m/s`).

### 3. Newton's Second Law (`newton`) — **NONE**
No issue found. Force signs, static/kinetic friction threshold, shared force scale (`k`), truncation marks (`//`), and playback controls match [newton.js](file:///D:/EduLab/PhysicsLab/src/core/newton.js#L25-L55).

### 4. Static & Kinetic Friction (`friction`) — **RENDERING MISMATCH · P2**
- **Unflipped HTML force arrow** — [mechanics-view.js](file:///D:/EduLab/PhysicsLab/src/simulations/mechanics-view.js#L39) (`mountMechanicsSimulation`), [simulation-first-half.css](file:///D:/EduLab/PhysicsLab/src/simulations/simulation-first-half.css#L37-L38): `.force-arrow` (`F tác dụng ⟶`) is hardcoded rightward and never reversed or hidden in `updateScene`.
- **Repro:** `m=5 kg, F=-40 N, μₛ=0.4, μₖ=0.25, g=9.81 m/s²` → **wrong:** stage shows amber `F tác dụng ⟶` pointing right while SVG `F` points left and block accelerates left (`a=-5.55 m/s²`); **expected:** arrow points left (`⟵`) for `F<0` and hides/neutralizes at `F=0`.

### 5. Work & Kinetic Energy (`work-energy`) — **RENDERING MISMATCH · P1** & **PEDAGOGY RISK · P3**
- **Block hits finish flag on early stop (P1, RENDERING MISMATCH)** — [work-energy.js](file:///D:/EduLab/PhysicsLab/src/core/work-energy.js#L42-L63) (`createWorkEnergyMotion`), [mechanics-view.js](file:///D:/EduLab/PhysicsLab/src/simulations/mechanics-view.js#L145-L149) (`updateScene`), [mechanics-apparatus.js](file:///D:/EduLab/PhysicsLab/src/simulations/mechanics-apparatus.js#L112-L123) (`work`): `updateScene` normalizes block position by `model.distance` (`reachedDistance`), while the finish flag at `left: 84%` is labeled `s = params.distance`.
- **Repro:** `m=4 kg, F=0 N, distance=12 m, θ=0°, μ=0.5, v₀=2 m/s, g=9.81 m/s²` → `a=-4.905 m/s²`, stops at `t=0.408 s, d=0.408 m`. **Wrong:** `ratio = 0.408/0.408 = 1` places block at `84%` directly on the flag labeled `s = 12,00 m`, while the bracket spanning `50%→84%` reads `d = 0,41 m`. **Expected:** divide by `params.distance` (`left = 51.2%`).
- **Auto-rescaling energy bars (P3, PEDAGOGY RISK)** — [mechanics-view.js](file:///D:/EduLab/PhysicsLab/src/simulations/mechanics-view.js#L186-L192): Normalizing by `Math.max(ek, |netWork|, 1)` per frame pins both bars at 100% once `Eₖ = W_net ≥ 1 J` (e.g. `v₀=0, F=24 N, μ=0.15, d=12 m`, `Eₖ` grows `1→217.4 J` with static 100% bars).

### 6. Momentum & Collisions (`momentum-collision`) — **RENDERING MISMATCH · P2**
- **Total momentum vector shrinks at collision** — [mechanics-apparatus.js](file:///D:/EduLab/PhysicsLab/src/simulations/mechanics-apparatus.js#L151-L162) (`collision`): Scale `kp = min(0.26W, 220)/ref` computes `ref` from current `|p₁|+|p₂|`, causing `kp` to jump at `t_c` when a light body rebounds off a heavy body.
- **Repro:** `m₁=1 kg, m₂=10 kg, v₁=10 m/s, v₂=0, e=1, sep=6 m` (`W=900 px`). `p_total=10 kg·m/s` conserved; after `t_c=0.6 s`, `p₁'=-8.18, p₂'=+18.18` (`|p₁'|+|p₂'|=26.36`). **Wrong:** `p hệ` arrow length drops from `220 px` (`t<0.6 s`) to `83.5 px` (`t≥0.6 s`, −62%), visually contradicting momentum conservation. **Expected:** compute `ref` over both pre- and post-collision states so `p hệ` remains `83.5 px` throughout.

### 7. Spring Oscillation (`spring-oscillation`) — **RENDERING MISMATCH / PEDAGOGY RISK · P2**
- **KE + PE bars visually double total energy** — [mechanics-view.js](file:///D:/EduLab/PhysicsLab/src/simulations/mechanics-view.js#L186-L192) (`frame`): Normalizes `KE` and `PE` bars by `max = Math.max(ek, other, 1)` instead of `model.totalEnergy`.
- **Repro:** Defaults `m=1 kg, k=16 N/m, A=0.5 m, φ=0°` (`E=2.00 J, T=1.571 s`). At `t=0`: `KE=0 (0%), PE=2 J (100%)`. At `t=T/8=0.196 s`: `KE=1 J, PE=1 J`. **Wrong:** `max=1` draws **both bars at 100%** (same length as `2 J`). **Expected:** normalize by `model.totalEnergy = 2 J` → `50%` and `50%`.

### 8. Wave on a String (`wave-on-string`) — **RENDERING MISMATCH · P2** & **PEDAGOGY RISK · P3**
- **Mode switch fails when `probePosition > 8 m` (P2, RENDERING MISMATCH)** — [waves.js](file:///D:/EduLab/PhysicsLab/src/core/waves.js#L99-L100) (`createRopeWave`), [waves/index.js](file:///D:/EduLab/PhysicsLab/src/simulations/waves/index.js#L224-L245) (`updateModel`): Switching from `traveling` (10 m string) with `probePosition=9 m` to `pulse`/`harmonic` (8 m rope) throws `RangeError`; `catch` leaves `#wave-mode` showing `'pulse'` while scene/graphs remain `'traveling'`. **Expected:** clamp `probePosition` to `ROPE_LENGTH` on mode switch.
- **Pulse speed tied to `f` and `λ` (P3, PEDAGOGY RISK)** — [lab-16-physics.js](file:///D:/EduLab/PhysicsLab/src/core/lab-16-physics.js#L59-L83), [waves/index.js](file:///D:/EduLab/PhysicsLab/src/simulations/waves/index.js#L52-L58): In `pulse` mode, raising `f` (`1.5→3.0 Hz` at `λ=4 m`) doubles Gaussian pulse speed (`6→12 m/s`), reinforcing the misconception that source frequency sets rope wave speed (`c=√(T/μ)`).

### 9. DC Electric Circuits (`electric-circuits`) — **SCIENCE BUG · P1**
- **Series batteries double reported source current** — [circuit-workbench.js](file:///D:/EduLab/PhysicsLab/src/core/circuit-workbench.js#L207) (`solveBench`), [pages/circuit-workbench.js](file:///D:/EduLab/PhysicsLab/src/pages/circuit-workbench.js#L146) & [L277-L279](file:///D:/EduLab/PhysicsLab/src/pages/circuit-workbench.js#L277-L279): `totalCurrent` sums `max(0, -currents[bat])` across all batteries, and notebook capture pairs that sum with only the first battery's voltage (`source?.value`).
- **Repro:** Two `9 V` batteries in series with one `12 Ω` bulb (`U_total=18 V, R=12 Ω`). True loop current `I = 1.50 A`, `P = 27.0 W`. **Wrong:** `totalCurrent = 1.50 + 1.50 = 3.00 A` (`DÒNG ĐIỆN TỪ NGUỒN: 3,000 A`); notebook logs `U=9,00 V, I=3,0000 A, P=27,00 W` (implies `R=3 Ω`). **Expected:** series sources share `1.50 A`; do not sum series source currents or log a single battery's voltage for multi-source circuits.

### 10. Electric Field & Potential (`electric-field`) — **SCIENCE BUG · P1**
- **Field lines omit negative-charge excess flux (violates Gauss's law)** — [electric-field-lines.js](file:///D:/EduLab/PhysicsLab/src/core/electric-field-lines.js#L30-L31) (`sampleElectricFieldLines`): `origins = positive.length ? positive : emitters.filter(q => q.charge < 0)` seeds lines exclusively from positive charges whenever any positive charge is present.
- **Repro:** `q₁=+0.5 nC` at `(-1.2, 0)`, `q₂=-5.0 nC` at `(+1.2, 0)`. **Wrong:** only `q₁` seeds `max(3, round(11*0.5/2)) = 3` lines total; `q₂` (10× stronger) receives ≤3 lines from the left and **0 lines** from infinity on right/top/bottom. **Expected:** seed backward traces from negative charges so line count terminating on `q₂` scales with `|q₂|` (10× `q₁`).

### 11. Magnetic Field & Induction (`magnetic-field`) — **SCIENCE BUG · P1**
- **Induced current arrow violates Lenz's law (and shows arrow at `I=0`)** — [magnetism/index.js](file:///D:/EduLab/PhysicsLab/src/simulations/magnetism/index.js#L121-L129) (`renderScene`), [electromagnetism.js](file:///D:/EduLab/PhysicsLab/src/core/electromagnetism.js#L69-L71): Scene defines `Φ>0` as `⊗ B` into page; by right-hand rule, `I>0` (`ε = -N dΦ/dt`) is **clockwise**, which runs **leftward (`←`)** on the bottom return wire (`y=225`, below coil `y=75–118`). Yet line 122 sets `arrow = current >= 0 ? '→' : '←'`.
- **Repro:** `mode='induction', B₀=0.5 T, S=0.01 m², N=100, f=1 Hz, R=10 Ω, t=0.125 s`: `Φ=+0.00354 Wb` (`⊗` decreasing, `dΦ/dt=-0.0222 Wb/s`), `ε=+2.22 V, I=+0.222 A`. **Wrong:** draws `I →` (CCW, producing `⊙` out of page — anti-Lenz!); at `t=0` (`I=0 A`), still draws `I →`. **Expected:** `←` for `I>0`, `→` for `I<0`, no arrow when `|I|<1e-6`. (Lorentz mode right-hand rule is exact.)

### 12. Converging Lens (`lens`) — **RENDERING MISMATCH · P3**
- **Finite screen focus error for virtual images** — [optics/index.js](file:///D:/EduLab/PhysicsLab/src/simulations/optics/index.js#L123) (`mount`): `focusError` checks `Number.isFinite(reading.imageDistance)` instead of `reading.imageDistance > 0`.
- **Repro:** `f=0.1 m, dₒ=0.05 m, hₒ=0.02 m, screenDistance=0.15 m` → `dᵢ=-0.10 m` (`virtual`). **Wrong:** measurement panel logs `focusError = |0.15 - (-0.10)| = 0.250000 m`. **Expected:** `NaN` (`Thiếu`), matching [optical-scene-geometry.js](file:///D:/EduLab/PhysicsLab/src/core/optical-scene-geometry.js#L18).

### 13. Ideal Gas (`ideal-gas`) — **RENDERING MISMATCH · P3**
- **Thermometer clamps silently at 1000 K** — [thermal/index.js](file:///D:/EduLab/PhysicsLab/src/simulations/thermal/index.js#L69-L72) (`frame`), [ideal-gas.js](file:///D:/EduLab/PhysicsLab/src/core/ideal-gas.js#L49): Isobaric `T = T₀(V/V₀)` exceeds `1000 K` within valid slider ranges.
- **Repro:** `process='isobaric', n=1 mol, V₀=0.02 m³, V₁=0.10 m³, T₀=300 K` at `t=10 s` → `T=1500 K`. **Wrong:** column stops flush at the `1000 K` tick with no overflow mark while readout prints `1.500 K`. **Expected:** indicate off-scale or rescale thermometer.

---

### Files Opened
- Models & Core: `src/data/registry.js`, `src/core/{newton,friction,work-energy,momentum,oscillation,projectile,inclined,incline-release,waves,lab-16-physics,optics,optical-scene-geometry,electric-field,electric-field-lines,electromagnetism,lorentz-vectors,ideal-gas,circuit-workbench,units,hands-on-mechanics,gas-workbench-actions,scene-geometry,gas-particles,magnetism-gestures,direct-manipulation}.js`
- Renderers & UI: `src/simulations/{newton/index,mechanics-view,mechanics-apparatus,inclined/index,projectile/scene,projectile/index,friction/index,work-energy/index,momentum/index,oscillation/index,waves/index,optics/index,field/index,magnetism/index,thermal/index,electricity/index}.js`, `src/pages/circuit-workbench.js`, `src/engines/{timeline,vector,graph,graph-series}.js`, `src/app/{router,measurement-panel,simulation-studio}.js`, `src/styles/mechanics.css`, `src/simulations/simulation-first-half.css`
