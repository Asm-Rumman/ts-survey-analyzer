import test from "node:test";
import assert from "node:assert/strict";
import { compareLikert, crosstab } from "../src/crosstab.js";
import { parseTable } from "../src/csv.js";
import type { Question } from "../src/types.js";

const table = parseTable(
  [
    "district,role,q",
    "North,Staff,Agree",
    "north,Volunteer,Disagree",
    "South,Staff,Strongly agree",
    "South,Staff,",
    ",Staff,Agree",
    "South,,Agree",
  ].join("\n"),
);

test("crosstab counts pairs, merges case variants and skips blanks", () => {
  const x = crosstab(table, "district", "role");
  assert.deepEqual(x.rowLabels, ["North", "South"]);
  assert.deepEqual(x.colLabels, ["Staff", "Volunteer"]);
  assert.deepEqual(x.cells, [[1, 1], [2, 0]]);
  assert.deepEqual(x.rowTotals, [2, 2]);
  assert.deepEqual(x.colTotals, [3, 1]);
  assert.equal(x.total, 4);
});

test("compareLikert gives mean and favourable share per group", () => {
  const question: Question = {
    column: "q",
    label: "Q",
    type: "likert",
    scale: ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"],
  };
  const c = compareLikert(table, question, "district");
  assert.equal(c.by, "district");
  const north = c.groups.find((g) => g.group === "North");
  const south = c.groups.find((g) => g.group === "South");
  assert.deepEqual(north, { group: "North", n: 2, mean: 3, favourable: 50 });
  // South: "Strongly agree" (5), blank skipped, "Agree" (4)
  assert.deepEqual(south, { group: "South", n: 2, mean: 4.5, favourable: 100 });
});
