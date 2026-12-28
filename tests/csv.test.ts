import test from "node:test";
import assert from "node:assert/strict";
import { parseCsv, parseTable } from "../src/csv.js";
import { SurveyError } from "../src/types.js";

test("parses plain rows", () => {
  assert.deepEqual(parseCsv("a,b\n1,2\n"), [["a", "b"], ["1", "2"]]);
});

test("handles quotes, doubled quotes, commas and line breaks inside quotes", () => {
  const rows = parseCsv('id,comment\n1,"Said ""hi"", then left"\n2,"two\nlines"\n');
  assert.equal(rows[1]?.[1], 'Said "hi", then left');
  assert.equal(rows[2]?.[1], "two\nlines");
});

test("handles CRLF endings, a BOM and missing final newline", () => {
  assert.deepEqual(parseCsv("\uFEFFa,b\r\n1,2"), [["a", "b"], ["1", "2"]]);
});

test("skips completely empty lines but keeps empty fields", () => {
  assert.deepEqual(parseCsv("a,b\n\n1,\n\n"), [["a", "b"], ["1", ""]]);
});

test("an unterminated quote is a SurveyError", () => {
  assert.throws(() => parseCsv('a,b\n1,"oops\n'), SurveyError);
});

test("parseTable trims values and builds records", () => {
  const t = parseTable("name , age\n Ana , 30 \n");
  assert.deepEqual(t.headers, ["name", "age"]);
  assert.deepEqual(t.rows, [{ name: "Ana", age: "30" }]);
});

test("parseTable rejects ragged rows, empty files and duplicate headers", () => {
  assert.throws(() => parseTable("a,b\n1\n"), /Data row 1 has 1 fields/);
  assert.throws(() => parseTable(""), /empty/);
  assert.throws(() => parseTable("a,a\n1,2\n"), /repeats/);
  assert.throws(() => parseTable("a,\n1,2\n"), /empty column name/);
});
