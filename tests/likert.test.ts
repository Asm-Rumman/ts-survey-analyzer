import test from "node:test";
import assert from "node:assert/strict";
import { favourableShare, levelIndex, scoreAnswer, scoresFor, summarizeLikert } from "../src/likert.js";
import type { Question } from "../src/types.js";

const five: Question = {
  column: "q",
  label: "Q",
  type: "likert",
  scale: ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"],
};

test("matches labels ignoring case and plain position numbers", () => {
  assert.equal(levelIndex(five, "agree"), 3);
  assert.equal(levelIndex(five, "  STRONGLY AGREE "), 4);
  assert.equal(levelIndex(five, "2"), 1);
  assert.equal(levelIndex(five, "6"), -1);
  assert.equal(levelIndex(five, "0"), -1);
  assert.equal(levelIndex(five, "Maybe"), -1);
});

test("reverse flips the score but not the counts", () => {
  const rev: Question = { ...five, reverse: true };
  assert.equal(scoreAnswer(five, "Agree"), 4);
  assert.equal(scoreAnswer(rev, "Agree"), 2);
  assert.equal(scoreAnswer(rev, "Strongly disagree"), 5);
  const r = summarizeLikert(rev, ["Agree", "Agree", "Strongly disagree"]);
  assert.equal(r.levels[3]?.count, 2);
  assert.equal(r.mean, 3); // (2 + 2 + 5) / 3
});

test("summarizes counts, blanks and invalid answers", () => {
  const r = summarizeLikert(five, ["Agree", "agree", "4", "Neutral", "", "  ", "Maybe", "Strongly agree"]);
  assert.equal(r.n, 5);
  assert.equal(r.missing, 2);
  assert.equal(r.invalid, 1);
  assert.equal(r.levels[3]?.count, 3);
  assert.equal(r.levels[3]?.percent, 60);
  assert.equal(r.mean, 4); // (4+4+4+3+5)/5
  assert.equal(r.median, 4);
});

test("favourable counts the top two levels on a five-point scale", () => {
  const r = summarizeLikert(five, ["Strongly agree", "Agree", "Neutral", "Disagree"]);
  assert.equal(r.favourable, 50);
  assert.equal(r.unfavourable, 25);
});

test("a three-point scale uses only the top and bottom level", () => {
  const three: Question = { column: "q", label: "Q", type: "likert", scale: ["No", "Maybe", "Yes"] };
  assert.equal(favourableShare(three, [1, 2, 3, 3]), 50);
});

test("no valid answers gives nulls instead of NaN", () => {
  const r = summarizeLikert(five, ["", "what"]);
  assert.equal(r.n, 0);
  assert.equal(r.mean, null);
  assert.equal(r.median, null);
  assert.equal(r.favourable, null);
  assert.equal(r.unfavourable, null);
  assert.equal(r.levels[0]?.percent, 0);
});

test("scoresFor skips blanks and unknown values", () => {
  assert.deepEqual(scoresFor(five, ["Agree", "", "zzz", "Neutral"]), [4, 3]);
});
