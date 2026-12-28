# ts-survey-analyzer

A command-line survey analyzer written in TypeScript. Give it a CSV of responses and a
small JSON file that describes the questions, and it prints a report with Likert
distributions, choice counts, number statistics, frequent words in comments, and a
comparison of Likert questions across groups such as district or role.

This is a learning project built for a portfolio. It has not been used on real survey
data, and the files in `sample/` are invented.

## Problem it solves

Training feedback forms and small surveys usually end up as a spreadsheet where each
person re-does the same counting by hand. This tool makes the counting repeatable: the
schema says how each column should be read (including reversed questions), and the
report comes out the same way every time, as text, Markdown or JSON.

## Features

* Four question types: `likert`, `choice`, `number`, `text`
* Likert answers matched by label (any case) or by position number, with optional
  `reverse` scoring for negatively worded questions
* Mean, median, favourable and unfavourable percentages, blank and invalid counts
* `--by <column>` compares every Likert question across groups
* Handles quoted CSV fields, commas and line breaks inside quotes, CRLF and a BOM
* Clear error messages for bad CSV rows, bad schemas and unknown columns
* Output as plain text with bars, Markdown tables, or JSON
* Usable as a library as well as a command

## Tech stack

* TypeScript 5 (strict mode, ES modules)
* Node.js 20 or newer, built-in `node:test` for tests
* No runtime dependencies

## Project structure

    ts-survey-analyzer/
    ├── package.json
    ├── tsconfig.json
    ├── src/
    │   ├── cli.ts        # arguments, file reading, exit codes
    │   ├── analyze.ts    # runs every question, builds the report
    │   ├── csv.ts        # CSV parser and table builder
    │   ├── schema.ts     # schema validation
    │   ├── stats.ts      # numbers, choices, text
    │   ├── likert.ts     # scales, scoring, favourable shares
    │   ├── crosstab.ts   # two-way counts and group comparison
    │   ├── report.ts     # text, Markdown, JSON renderers
    │   ├── types.ts      # shared types and SurveyError
    │   └── index.ts      # library exports
    ├── tests/            # one test file per module, plus the CLI
    ├── sample/           # invented survey.csv and schema.json
    └── docs/DESIGN.md    # rules and design notes

## Setup

    git clone https://github.com/Asm-Rumman/ts-survey-analyzer.git
    cd ts-survey-analyzer
    npm install
    npm run build

## Usage

    node dist/src/cli.js sample/survey.csv --schema sample/schema.json --by district

or `npm run sample` to build and run the same command. Other options:

    --format markdown    # or json, default is text
    --help

The schema is a JSON file. Each question names a CSV column and a type:

    {
      "title": "Training feedback",
      "questions": [
        { "column": "role", "type": "choice" },
        { "column": "age", "type": "number" },
        { "column": "q3_too_fast", "label": "The training moved too fast", "type": "likert",
          "reverse": true,
          "scale": ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"] },
        { "column": "comment", "type": "text" }
      ]
    }

Example output for one Likert question and the group comparison on the sample data:

    The material was useful for my work  [q2_useful]
      answers: 30   blank: 0   not on scale: 0
      Strongly disagree #................... 1   3.3%
      Disagree          #................... 2   6.7%
      Neutral           ######.............. 9   30%
      Agree             #######............. 11  36.7%
      Strongly agree    #####............... 7   23.3%
      mean 3.7   median 4   favourable 60%   unfavourable 10%

    The trainer explained clearly by district
      East  n 10  mean 2.8   favourable 30%
      North n 10  mean 3.6   favourable 70%
      South n 10  mean 3.5   favourable 60%

On the sample data the question "I would recommend this training" reports one answer
as `not on scale`, because one row contains "Maybe", which is not one of the five labels.

## Running the tests

    npm test

This compiles the project and runs 38 tests with `node:test`: CSV edge cases, schema
validation errors, Likert scoring (including reversed questions and empty data),
statistics, group comparison, the full sample analysis, all three report formats and
the command-line layer with injected file access.

## Limitations and next steps

* The CSV file is read fully into memory, which is fine for thousands of responses but
  not for millions
* Statistics are descriptive only: no significance tests or confidence intervals
* Word counts for comments use a short English stop-word list, so Bangla comments are
  counted word by word without filtering
* Possible additions: a `crosstab` command for choice questions (the function exists in
  `src/crosstab.ts` but is not wired to the CLI), weights, and an HTML report
