import test from "node:test";
import assert from "node:assert/strict";
import {
  mean,
  median,
  percent,
  round,
  sampleSd,
  summarizeChoice,
  summarizeNumber,
  summarizeText,
  tokenize,
} from "../src/stats.js";
import type { Question } from "../src/types.js";

const q = (type: Question["type"]): Question => ({ column: "c", label: "C", type });

test("mean, median and sample standard deviation", () => {
  assert.equal(mean([1, 2, 3, 4]), 2.5);
  assert.equal(mean([]), null);
  assert.equal(median([5, 1, 3]), 3);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(median([]), null);
  assert.equal(round(sampleSd([2, 4, 4, 4, 5, 5, 7, 9]) as number, 3), 2.138);
  assert.equal(sampleSd([5]), null);
});

test("percent rounds to one decimal and survives zero totals", () => {
  assert.equal(percent(1, 3), 33.3);
  assert.equal(percent(0, 0), 0);
});

test("summarizeNumber separates blanks and non-numbers", () => {
  const r = summarizeNumber(q("number"), ["10", "20", "", "abc", "30", "1e2"]);
  assert.equal(r.n, 4);
  assert.equal(r.missing, 1);
  assert.equal(r.invalid, 1);
  assert.equal(r.min, 10);
  assert.equal(r.max, 100);
  assert.equal(r.mean, 40);
  assert.equal(r.median, 25);
});

test("summarizeNumber with no numbers gives nulls", () => {
  const r = summarizeNumber(q("number"), ["", "x"]);
  assert.equal(r.n, 0);
  assert.equal(r.min, null);
  assert.equal(r.mean, null);
  assert.equal(r.sd, null);
});

test("summarizeChoice groups ignoring case and sorts by count then name", () => {
  const r = summarizeChoice(q("choice"), ["Staff", "staff", "Volunteer", "", "Trainee", "volunteer", "STAFF"]);
  assert.equal(r.n, 6);
  assert.equal(r.missing, 1);
  assert.deepEqual(
    r.options.map((o) => [o.value, o.count]),
    [["Staff", 3], ["Volunteer", 2], ["Trainee", 1]],
  );
  assert.equal(r.options[0]?.percent, 50);
});

test("tokenize keeps letters, digits and inner apostrophes", () => {
  assert.deepEqual(tokenize("Don't stop! 2 days, 'really'"), ["don't", "stop", "2", "days", "really"]);
});

test("summarizeText counts frequent words without stop words or short words", () => {
  const r = summarizeText(q("text"), [
    "The venue was far and the venue was hot",
    "Venue far from home",
    "",
    "Good examples",
  ]);
  assert.equal(r.n, 3);
  assert.equal(r.missing, 1);
  assert.deepEqual(r.topWords[0], { word: "venue", count: 3 });
  assert.deepEqual(r.topWords[1], { word: "far", count: 2 });
  assert.ok(!r.topWords.some((w) => w.word === "the" || w.word === "was"));
  assert.equal(r.averageWords, 5);
});
