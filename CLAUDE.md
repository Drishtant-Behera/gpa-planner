# GPA Planner: rules for working on this repo

An unofficial GPA calculator and academic planner for East Brunswick Magnet School (NJ), built so other schools can be added later. The owner is a high school student who is learning: explain choices briefly and plainly.

## Privacy: this repo is PUBLIC

- Never commit a real student's grades, transcript, GPA or schedule. Not in code, tests, CSV notes, commit messages, issues, PRs, this file, or CI logs.
- The real-transcript fixture lives only in `fixtures/private/real-transcript.json` (gitignored) and in the `REAL_TRANSCRIPT_FIXTURE` Actions secret. Its test (`tests/private/`) must never print values: compare to booleans with value-free messages.
- Public tests use made-up students only, with expected values worked out by hand, not by the engine.
- Before every push, check that `git ls-files` contains no fixture and that the diff contains no real grades.

## Hard requirements

- Runs entirely in the browser: no backend, no accounts, no analytics, no outside fonts or scripts, nothing sent to a server. Saved data lives in `localStorage`.
- Works well on phones and school Chromebooks; nothing to install.
- Always show: "Unofficial estimate. Confirm with your counselor."
- Free hosting (GitHub Pages via `.github/workflows/ci.yml`), no ads.
- Ask before adding any dependency beyond the agreed ones (vite, typescript, vitest, preact, pdfjs-dist). Never add a backend.

## Architecture

- `src/engine/`: pure functions, no DOM, the same for every school. All arithmetic is exact (`fraction.ts`, BigInt numerator/denominator); round once at the end, half-up. Never use floating-point maths or `toFixed` for GPA values.
- `src/schools/<school>/config.ts`: the school's rules. `data/<school>/*.csv`: its catalog (edit the CSVs, not generated code; the config loads them with `?raw`). Adding a school = adding these plus an entry in `src/schools/index.ts`, never engine changes.
- `src/import/`: reads text pasted from Genesis (gradebook or transcript). Pasted text also holds names, emails and addresses: keep only courses and grades, never save or log the text. The gradebook's FG column is a running average, so it is not imported while marking periods are missing.
- `src/plan/`: the student's plan (courses, grades, saving), pure and tested. `src/ui/`: Preact screens, no GPA maths. Colors for light and dark mode are the variables at the top of `src/style.css`; `src/ui/theme.ts` picks the mode. The first screen is always light. Animations are in `style.css` and `src/ui/motion.ts`, and must stay off for reduced motion.
- A course's final grade replaces its marking periods. New plans start at the level the student picks, College Prep or Honors (`starting` in the config), never at a real student's schedule.
- Each course: name, other names, grade, level, subject, credits, dual-credit flag, confidence (Confirmed / Published / Inferred / Ask counselor). The owner does not want "best guess" messages on the site: the UI flags only Ask counselor courses. Unverified rules stay marked in the config and `unverifiedRulesUsed`, and the unofficial-estimate notice always shows.
- Confidence is about the rules a course relies on, never about whether a particular student took it.

## EBMS GPA rules (verified against a real transcript to the decimal)

- Letter grades, not percentages. Points: A+ 4.3, A 4.0, A- 3.7, B+ 3.3 (verified). B 3.0, B- 2.7, C+ 2.3, C 2.0, C- 1.7, D 1.0, F 0 (NOT verified; marked so in config).
- Bonuses added to points: AP +1.0, Honors +0.5, CP +0.25, career major +0.25 (as CP), PE and Health +0 (they still count). Dual credit adds nothing beyond the level. General (no level listed; `Standard` in the data): +0, from the School Profile listing no bonus for it. Failing grade gets no bonus: an assumption, unverified.
- GPA = Σ(credits × (points + bonus)) / Σ(credits attempted). Unweighted: same points, no bonus (A+ = 4.3 there too).
- Credits: core 5, PE 3.75, Health 1.25, career major 10 (9th) and 15 (10th-11th), 20 (12th, worked out: a block is 10, half a block 5, and every year totals 40).
- Current-year marking-period grades count in cumulative GPA right away, each MP at its share of the course: 1/4 for full-year courses, 1/3 for PE (runs 3 MPs), all of it for Health (runs 1). Verified. Set in the `Marking periods` column of courses.csv.
- Round to 4 decimals, half-up: 3.80625 -> 3.8063.
- Percent -> letter (2025-26 School Profile): A+ 98-100, A 92-97, A- 90-91, B+ 86-89, B 82-85, B- 80-81, C+ 76-79, C 72-75, C- 70-71, D 65-69, F below 65, minimum grade 50. A 2023 syllabus puts B+ at 87 and C+ at 77, so cutoffs are configurable. Genesis confirms B+ at 86 and that percents are rounded half-up first; C+ at 76 is confirmed by three district profiles.

A rules change that breaks the tests must not ship: CI deploys only after all tests pass.

## Milestones (one at a time; a working, tested app at the end of each; get the owner's OK before starting the next)

1. GPA engine + school config + tests passing + CI. **Done.**
2. Core UI: pick grade level and career major, get pre-filled courses (credits and levels filled in), swap any course, enter letter grades, see weighted and unweighted GPA. Under a minute on a phone. **Done.**
3. What-if: change any grade or level and see the GPA change. "AP vs Honors": the AP grade needed to beat a given Honors grade.
4. Four-year planner: projected GPA through 12th grade.
5. Import by copy-paste from the Genesis grades page, parsed in the browser. Names can be cut off ("Manufacturing Engineering & Automa"), so match by prefix and other names. **Built: gradebook paste, transcript paste, transcript PDF upload.** A transcript's current school year imports courses only, never grades.
6. College views, labeled as approximations: unweighted 4.0 scale (A+ = 4.0), core-only unweighted, core weighted (+0.5 Honors, +1 AP).

Not in scope: Genesis login, storing passwords, browser extensions, a backend.

## Commands

`npm run dev` (local site), `npm test`, `npm run typecheck`, `npm run build`. Node 24 is in `~/.local/bin` on the owner's laptop.
