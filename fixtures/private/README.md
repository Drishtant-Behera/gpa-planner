# Private fixtures (never committed)

Everything in this folder except this README is ignored by git, because it holds a real student's grades and this repo is public.

`tests/private/real-transcript.test.ts` reads `real-transcript.json` from here and checks that the engine reproduces the transcript's GPAs exactly. Without the file, the test is skipped. In GitHub Actions, the workflow writes the file from the `REAL_TRANSCRIPT_FIXTURE` repository secret.

Format (the values below are made up):

```json
{
  "school": "ebms",
  "years": [
    {
      "label": "9th grade",
      "courses": [
        { "credits": 5, "level": "Honors", "letter": "A" },
        { "credits": 3.75, "level": "PE", "letter": "B+" }
      ],
      "expect": { "attempted": 8.75, "weightedQP": 34.875, "weightedGpa": "3.9857" }
    }
  ],
  "extraTotals": [
    { "label": "10th grade MP1", "attempted": 10, "weightedQP": 40, "unweightedQP": 38 }
  ],
  "cumulative": { "attempted": 18.75, "weightedQP": 74.875, "weightedGpa": "3.9933" }
}
```

- `courses[].level` is a level id from the school config (`AP`, `Honors`, `CP`, `Standard`, `PE`, `Health`, `Career major`). Add `"periods": 1` for a marking-period grade.
- `expect` can hold `attempted`, `weightedQP`, `weightedGpa`, `unweightedQP` and `unweightedGpa`. GPAs are text, written exactly as the transcript prints them.
- `extraTotals` is for terms you only have as totals.
