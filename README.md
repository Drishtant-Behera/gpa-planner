# GPA Planner

An unofficial GPA calculator and academic planner for **East Brunswick Magnet School** (NJ) that follows the school's own grading rules. Students will be able to see their GPA, try "what if I get a B+ in this class?", and plan future courses.

> **Unofficial estimate. Confirm with your counselor.**

## Privacy

Everything runs in your browser. There is no server, no account and no analytics, and nothing you enter is sent anywhere. Saved courses stay in your browser's local storage on your own device.

## Status

Milestone 2 of 6, plus importing grades from Genesis (transcript PDF or pasted gradebook): pick your grade and career major, get your courses filled in, add letter grades, and see your weighted and unweighted GPA. What-if comes next.

## How the GPA is calculated (EBMS)

- Each letter grade earns points (A+ 4.3, A 4.0, A- 3.7, B+ 3.3, ...), plus a bonus for the course level in the weighted GPA: AP +1.0, Honors +0.5, College Prep +0.25, career major +0.25.
- GPA = total of (credits × points) ÷ total credits, rounded half-up to 4 decimals.
- Rules that aren't verified yet are marked in the app and listed in [`src/schools/ebms/config.ts`](src/schools/ebms/config.ts).

## Development

Requires Node 22 or newer.

```sh
npm install
npm run dev        # local site with live reload
npm test           # run the tests
npm run build      # build the static site into dist/
```

| Folder | What's in it |
|---|---|
| `src/engine/` | The GPA maths: pure functions with exact fractions, the same for every school |
| `src/schools/` | One config per school, plus the shared CSV loader and validator |
| `src/import/` | Reads a Genesis transcript or gradebook, in the browser |
| `src/plan/` | A student's courses and grades, and saving them in the browser |
| `src/ui/` | The screens (Preact) |
| `data/<school>/` | Each school's course catalog as CSV |
| `tests/` | Tests with made-up students |

### Adding a school

1. Add `data/<school>/courses.csv` and `career-majors.csv` (same columns as EBMS's).
2. Copy `src/schools/ebms/config.ts` to `src/schools/<school>/config.ts` and set the school's grading rules, sources and open questions.
3. Add it to `src/schools/index.ts`. The tests check every school's config automatically.

Every push runs the tests on GitHub Actions; the site deploys to GitHub Pages only when they all pass.
