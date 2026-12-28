# Design notes

## Data flow

    CSV text --parseTable--> Table  --+
                                      +--analyze--> Report --render--> text | markdown | json
    schema JSON --parseSchemaText--> Schema --+

`analyze` is a pure function: it takes a `Table`, a `Schema` and options and returns a
`Report` object. Rendering is a separate step, so the same report can be printed,
saved as Markdown or consumed as JSON.

## Modules

| File | Responsibility |
| --- | --- |
| `types.ts` | Shared types and `SurveyError`, the error shown to users |
| `csv.ts` | CSV parser (quotes, line breaks in quotes, CRLF, BOM) and `parseTable` |
| `schema.ts` | Schema validation and the check against the CSV header |
| `stats.ts` | Mean, median, sample SD, choice counts, number and text summaries |
| `likert.ts` | Matching answers to a scale, scoring, favourable / unfavourable shares |
| `crosstab.ts` | Two-way counts and Likert comparison across groups |
| `analyze.ts` | Runs every schema question and builds the report |
| `report.ts` | Text, Markdown and JSON renderers |
| `cli.ts` | Argument parsing and `main`, with file access injected so tests need no files |
| `index.ts` | Public exports for use as a library |

## Rules

* **Blank cells** are counted as `blank` and never as answers.
* **Likert answers** match a scale label ignoring case, or a position number (`"4"` on a
  five-point scale). Anything else is `not on scale` and is left out of the statistics.
* **Scores** run from 1 (first label) to N (last label). With `"reverse": true` the
  score is flipped for negatively worded questions, while the answer counts still show
  what people actually chose.
* **Favourable / unfavourable** is the share of valid answers in the top / bottom two
  levels on scales of four or more levels, and the top / bottom level on shorter scales.
* **Standard deviation** is the sample standard deviation (n - 1).
* **Choice answers** are grouped ignoring case; the first spelling seen is displayed.
* **Text answers** report the average word count and the most frequent words after
  removing a small list of common English words and words shorter than three letters.

## Errors

Every problem the user can fix (bad CSV, bad schema, missing column, unknown option)
throws `SurveyError`. The CLI prints `error: <message>` and exits with code 1. Other
exceptions are real bugs and are not hidden.

## Why these choices

* No runtime dependencies: only TypeScript and the Node type definitions are needed to build.
* ES modules with `NodeNext` resolution, so imports use the `.js` extension in source.
* `noUncheckedIndexedAccess` is on, which forces array lookups to be checked.
* Tests use the built-in `node:test` runner and run on the compiled output in `dist/`.
