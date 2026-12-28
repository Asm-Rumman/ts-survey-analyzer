import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyze } from "../src/analyze.js";
import { parseTable } from "../src/csv.js";
import { renderJson, renderMarkdown, renderText } from "../src/report.js";
import { parseSchemaText } from "../src/schema.js";
import type { LikertResult, NumberResult, ChoiceResult } from "../src/types.js";

// Tests run from the compiled dist/tests folder, so the project root is two levels up.
const root = new URL("../../", import.meta.url);
const table = parseTable(readFileSync(new URL("sample/survey.csv", root), "utf8"));
const schema = parseSchemaText(readFileSync(new URL("sample/schema.json", root), "utf8"));

test("the sample files analyze end to end", () => {
  const report = analyze(table, schema, { by: "district" });
  assert.equal(report.responses, 30);
  assert.equal(report.questions.length, 7);
  assert.equal(report.comparisons.length, 4); // one per Likert question

  const role = report.questions[0] as ChoiceResult;
  assert.equal(role.options[0]?.value, "Volunteer");
  assert.equal(role.options[0]?.count, 15);

  const age = report.questions[1] as NumberResult;
  assert.equal(age.n, 29);
  assert.equal(age.missing, 1);
  assert.equal(age.min, 19);
  assert.equal(age.max, 58);

  const useful = report.questions[3] as LikertResult;
  assert.equal(useful.mean, 3.7);
  assert.equal(useful.favourable, 60);

  const recommend = report.questions[5] as LikertResult;
  assert.equal(recommend.invalid, 1); // the answer "Maybe"
  assert.equal(recommend.n, 29);
});

test("comparisons are left out without --by", () => {
  const report = analyze(table, schema);
  assert.equal(report.comparisons.length, 0);
  assert.equal(report.by, null);
});

test("analysis fails clearly for a missing column", () => {
  const bad = parseSchemaText('{"questions":[{"column":"nope","type":"text"}]}');
  assert.throws(() => analyze(table, bad), /nope/);
});

test("text, markdown and json reports contain the key numbers", () => {
  const report = analyze(table, schema, { by: "district" });
  const text = renderText(report);
  assert.match(text, /Responses: 30/);
  assert.match(text, /mean 3\.7/);
  assert.match(text, /Comparison by district/);

  const md = renderMarkdown(report);
  assert.match(md, /^# Training feedback/);
  assert.match(md, /\| Answer \| Count \| Percent \|/);
  assert.match(md, /## Comparison by district/);

  const parsed = JSON.parse(renderJson(report)) as { responses: number; by: string };
  assert.equal(parsed.responses, 30);
  assert.equal(parsed.by, "district");
});

test("an empty data set still produces a report", () => {
  const empty = parseTable("role,age,q1_clear,q2_useful,q3_too_fast,q4_recommend,comment,district\n");
  const report = analyze(empty, schema, { by: "district" });
  assert.equal(report.responses, 0);
  assert.match(renderText(report), /answers: 0/);
});
