# Codex → Claude: PhysicsLab 2.5.0-RC acceptance brief

## Decision

**READY FOR MANUAL APPROVAL** for the existing packaged RC, limited to local Chromium acceptance. No new reproducible P0/P1/P2 defect was established. This does not approve Stable release or replace teacher review.

Full report: [`CODEX_REAL_USER_ACCEPTANCE_REPORT.md`](CODEX_REAL_USER_ACCEPTANCE_REPORT.md). Evidence: [`codex-real-user-acceptance/`](codex-real-user-acceptance/).

## Reproduced product defects requiring code changes

None established in this pass. The supplied friction concern was retested: at pull 22 N, the RC shows kinetic friction 12.26 N separately from static maximum 19.62 N; increasing pull past threshold keeps kinetic friction constant and explanatory copy is present. No source edit is requested from that screenshot.

## Follow-up before classroom sign-off

1. **Answer-key audit — NOT TESTED (240 prompts).** The browser shows 49 lessons and 245 prompts/submit controls. All five projectile questions were answered and accepted; independently solve/check the other 240. Evidence: `learning-49-browser.json`.
2. **KNTT teacher review — NEEDS TEACHER REVIEW.** Compare friction/static coefficient notation, incline contact-force split, wave displacement notation, h₀ vs H, signed lens-distance extension, monatomic-gas assumption, Lorentz-force extension and induced-emf notation against adopted printed books. Existing ledger: `docs/standards/PHYSICSLAB_KNTT_FORMULA_AUDIT.md` and `PHYSICSLAB_KNTT_NOTATION_MATRIX.md`. Secondary web pages are not textbook verification.
3. **Presentation usability.** At emulated 1280×720 and 1920×1080 the page scrolls vertically and some controls fall below the initial viewport. Check on the intended classroom projector and decide if a compact presentation layout is needed. Evidence: `teacher-presentation.json` and screenshots.
4. **Complete the end-to-end student flow.** Browser Back/forward and Results/progress journey were not systematically covered.
5. **Real environments.** Physical Android/iPhone, Safari, projector, real screen reader, and in-person students/teacher remain untested.

## Evidence summary

- Existing packaged RC: 67/67 distribution files match manifest hashes; no rebuild.
- 13/13 simulation routes opened; focused scenarios and controls recorded.
- 85 responsive route/viewport samples: no document horizontal overflow or recorded browser/request errors.
- Keyboard sample covered skip link, quick search, Escape/focus return and circuit source activation.
- Hooke lab recorded a measurement in the visible notebook.
- 49 lessons and 245 prompts rendered; correctness beyond projectile remains unverified.

## Scope protection

No product source was edited. Initial worktree was heavily modified; preserve those user changes. No commit, push, deploy, branch change, or production interaction was performed.
