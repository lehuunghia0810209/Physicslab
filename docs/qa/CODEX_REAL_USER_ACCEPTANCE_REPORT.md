# PhysicsLab 2.5.0-RC — Independent Real-User Acceptance Report

**Decision: READY FOR MANUAL APPROVAL**  
**Audit date:** 2026-12-01  
**Target:** Existing package `work/release/physicslab-2.5.0-rc-kntt/dist`  
**Scope:** Independent browser acceptance; not release authorization.

## 1. Executive summary

I opened and used the packaged RC in Chromium via local preview. I did not rebuild it or edit product source. All 13 simulation routes loaded; five responsive widths had no document-level horizontal overflow; core interactions and focused numerical cases agreed with independent calculations; keyboard samples reached core flows; and a Hooke measurement was recorded in the lab notebook. No new P0/P1 issue was reproduced within this scope.

Decision **READY FOR MANUAL APPROVAL** means proceed to real teacher/device review. It does not mean classroom approval or Stable release. Teacher confirmation of KNTT-specific notation and assumptions remains necessary. The UI has 245 prompts across 49 lessons, but I did not independently validate all answer keys.

## 2. Build and worktree

- Manifest: 2.5.0-RC, built `2026-12-01T11:54:24.723Z`; source base commit `7d5521127704a6b6898043400c7cc92bac2b0f06`, matching initial HEAD.
- All 67 manifest-listed dist files were present and matched recorded sizes and SHA-256 hashes. Package metadata identifies an uncommitted source snapshot (87 tracked files changed at packaging).
- Initial Git worktree was already heavily modified (118 paths captured in `codex-real-user-acceptance/git-status-initial.txt`). It was preserved. No product code, branch, commit, deploy, or production data was changed by this audit.
- Reports/evidence were created under `docs/qa/`; the QA tree was already untracked in the initial status.

## 3. Method and environment

- Playwright with bundled Chromium, headless; local Vite preview `http://localhost:5198/`. Viewports: desktop 1440×900; presentation 1280×720 and 1920×1080; responsive 320/360/390/430/768 px; touch emulation 390×844.
- Black-box-first route and interaction review, followed by project standards/release-document review. No rebuild, production interaction, network-loss test, physical device, projector, screen reader, or human participant.
- Screenshots, JSON results and scripts are under [`codex-real-user-acceptance/`](codex-real-user-acceptance/). Corrected automation assumptions are documented in the planning checkpoint; they were not app failures.

## 4–9. Persona sessions

### Student, Grade 10

Used Library, projectile, friction, and a projectile lesson. At `v₀=20 m/s`, `α=30°`, `g=9.81 m/s²`, displayed `H=5.10 m`, `L=35.31 m`; at `h₀=20 m`, `α=45°`, displayed `H=30.19 m`, `L=55.47 m`. At zero angle and zero initial height, the UI showed no flight and zero range/height. Evidence: `physics-user-scenarios.json`, `task-projectile-*.png`.

### Student, Grades 11–12

Used spring, wave, circuits, electric/magnetic fields, lens, and gas controls. Examples: periodic wave `v=6 m/s,f=1.5 Hz → λ=4.00 m`; circuit series `9 V/12 Ω → 0.75 A`, parallel two 12 Ω loads → 1.50 A; isothermal gas expansion 0.02→0.04 m³ displayed `ΔU=0`, `A=−1728.94 J`, `Q=+1728.94 J` under its sign convention. Full state/evidence in `physics-user-scenarios.json`, `wave-periodic.json`, and `task-*.png`.

### Teacher and projection

The attached teacher concern about friction was retested. At pull `F=22 N`, the RC separately displays kinetic friction `12.26 N`, static maximum `19.62 N`, net force `9.74 N`, and acceleration `1.95 m/s²`. Raising pull to 80 N leaves kinetic friction at 12.26 N; reversing pull reverses friction direction. The UI also explains the distinction. The supplied screenshot arithmetic `38−19.62=12.6` is inconsistent (`18.38`); the RC value `12.26 N` represents its kinetic-friction model. Evidence: `task-friction-pull-max.png`, `physics-user-scenarios.json`.

Teacher role switch and presentation mode were exercised. Projectile run, pause, step and reset updated time. At emulated 1280×720 and 1920×1080, the page remains vertically scrollable (2030 and 2074 px); some controls fall below the initial viewport. This is a browser observation, not a physical projector test. Evidence: `teacher-presentation.json` and presentation screenshots.

In Grade 10 Hooke’s lab, one measurement was recorded and shown in the notebook: `0.50 kg, 4.910 N, Δℓ=0.1962 m, k=25.03 N/m, ±0.02`. Guided/free toggle hid and restored the step rail in a fresh pass. Evidence: `lab-user-task.json`, `lab-guidance-toggle.json`, `lab-hooke-measurement.png`.

### Mobile and keyboard

Home, Library, Learning, Lab and all 13 simulations were sampled at five widths: 85 samples, zero document/body overflow and zero recorded page/console/request failures. Touch emulation added a circuit source and dragged the spring mass. These are browser emulations, not physical devices. Evidence: `mobile-matrix.json`, `touch-check.json`.

Keyboard sample: Tab focused the skip link with visible outline; Ctrl+K opened search; Escape closed it and restored focus; keyboard search/navigation reached the circuit sim; Enter added a source component. This is not a complete WCAG or screen-reader audit. Evidence: `keyboard-check-2.json` and `keyboard-*.png`.

## 10. Simulation coverage

All 13 routes were opened. Run/step/reset where offered, a major parameter boundary, and Analysis were exercised. Circuit, electric-field and lens views do not expose the same time controls. Inventory: `simulation-ui-baseline.json`; route control pass: `simulation-controls.json`; screenshots `sim-01`–`sim-13` and `*-analysis.png`.

| Simulation | Focused observation |
|---|---|
| Projectile | Angle/height and zero-angle boundaries above; landing assumptions shown. |
| Inclined plane | 55° preset changed acceleration 2.78→6.63 m/s²; forces updated. |
| Newton | Reversing applied force changed acceleration +2.93→−7.53 m/s². |
| Friction | Kinetic friction 12.26 N remained fixed when pull rose past static threshold. |
| Work–energy | `F=24 N,s=12 m` gave 288 J pull work; at 90°, work was zero. |
| Collision | Elastic and sticky presets conserved total momentum 8 kg·m/s at observed collision. |
| Spring | `k=16→200 N/m` changed period 1.57→0.44 s. |
| Wave | `v=6,f=1.5 → λ=4 m`; `f=5 → λ=1.2 m`. |
| Circuit | Series/parallel current checks above; two-battery configuration not tested. |
| Electric field | Midpoint dipole `|E|=24.97 V/m,V=0`; like charges `E=0,V=29.96 V`. |
| Magnetic field | `v⊥B`: `F=4 N,a=4 m/s²,r=16 m`; `v∥B`: transverse force/acceleration/radius zero. |
| Lens | Virtual preset: `f=.10 m,d=.05 m,d′=−.10 m`, upright, magnification 2. |
| Ideal gas | Isothermal expansion showed `ΔU=0` and opposite work/heat signs per displayed convention. |

Focused cases are not exhaustive coverage of parameter combinations or every rendered vector.

## 11. Learning and questions

Browser navigation opened 49/49 lesson routes. Rendered pages contained 245 prompts and 245 submit controls (five per lesson); all 49 contained substantive lesson text; 390 px samples had no horizontal overflow. Full capture: `learning-49-browser.json`.

All five projectile lesson questions were answered in the UI and accepted with feedback. The other 240 answers were **NOT TESTED** for correctness. Prompt/control availability is verified; answer-key validity is not. Direct `#/simulation/` links were absent in 18 lesson records; alternate lab/in-page affordances were not exhaustively checked.

## 12. KNTT alignment and teacher confirmation

The project’s notation/formula audit states that original KNTT books were not directly available to prior reviewers and marks several items `TEACHER CONFIRMATION REQUIRED`; this pass does not upgrade those claims. Tested numerical scenarios showed no obvious contradiction. A qualified teacher should compare friction notation/shared static-sliding coefficient, incline stop/contact-force split, wave displacement notation, h₀ vs H, signed lens-distance extension, monatomic ideal-gas assumption, Lorentz-force extension, and induced-emf symbol with the adopted print editions. Detail: `docs/standards/PHYSICSLAB_KNTT_FORMULA_AUDIT.md` and `PHYSICSLAB_KNTT_NOTATION_MATRIX.md`.

The Ministry’s GDPT 2018 framework does not itself settle textbook-specific notation; no page-by-page textbook check was performed. Reference: [MOET, Chương trình giáo dục phổ thông](https://moet.gov.vn/content/tintuc/Lists/News/Attachments/8421/chuong-trinh-tong-the-ctgdpt-2018.pdf).

## 13–14. End-to-end and UX scores

Exercised Home→Library→Simulation→Learning and Home→Laboratory→measurement notebook. Browser Back/forward was not systematic; Results/progress was not completed as one end-to-end student flow.

| Criterion | Score | Evidence-based deduction |
|---|---:|---|
| Scientific accuracy | 23/25 | Focused independent oracles passed; KNTT/model questions remain for teacher review. |
| Student clarity | 17/20 | Structured lessons, assumptions and feedback; 240 answer keys not independently checked. |
| Teacher convenience | 12/15 | Role/presentation/analysis work; vertical scrolling and no live teacher review. |
| Interaction/control | 14/15 | Main controls, resets, keyboard sample, touch emulation and notebook worked; not exhaustive. |
| Graphics/observability | 8/10 | Views and values present; some presentation controls below initial fold. |
| Mobile/accessibility | 8/10 | Five widths and keyboard sample; no axe/WCAG, screen reader, or physical-device audit. |
| Stability | 5/5 | 13 route pass and 85 responsive samples had no recorded browser/request errors. |
| **Total** | **87/100** | Comparative signal only; not a certification. |

## 15. Findings ledger

No new reproducible P0/P1/P2 defect was established in the performed scope. The supplied friction concern was retested and the RC separately shows the kinetic-friction value and static threshold. Open items below are review/coverage limits, not confirmed software bugs.

| ID | Classification | State | Next action |
|---|---|---|---|
| COV-01 | NOT TESTED | Open | Independently verify remaining 240 Learning answers; prompts are in `learning-49-browser.json`. |
| REV-01 | NEEDS TEACHER REVIEW | Open | Compare §12 notation/model items with adopted KNTT print editions. |
| ENV-01 | NOT TESTED | Open | Physical Android/iPhone, real Safari/projector, NVDA/VoiceOver, and human sessions. |
| FLOW-01 | NOT TESTED | Open | Complete systematic browser history and Results/progress journey. |

## 16. Evidence index

Evidence is in [`codex-real-user-acceptance/`](codex-real-user-acceptance/). Key files: `release-manifest.json`, `git-status-initial.txt`, `simulation-controls.json`, `physics-user-scenarios.json`, `learning-49-browser.json`, `mobile-matrix.json`, `keyboard-check-2.json`, `touch-check.json`, `lab-user-task.json`, `teacher-presentation.json`, and referenced screenshots.

## 17–20. Limits and acceptance

Not performed: physical Android/iPhone, actual Safari, physical projector, screen reader, human student/teacher evaluation, all 245 answer-key checks, exhaustive book comparison, systematic history/results flow, and network-loss behavior. No Stable release is recommended by this audit alone.

**Acceptance: READY FOR MANUAL APPROVAL.** The packaged RC may proceed to manual teacher/device checks. This decision is limited to Chromium on the local packaged build. Existing worktree changes were preserved.
