import { isBlank, mean, median, percent, round } from "./stats.js";
import type { LikertResult, Question } from "./types.js";

/**
 * Position (0-based) of a raw answer on the scale, or -1 when it is not on it.
 * A value matches a label (ignoring case) or a plain position number such as "4".
 */
export function levelIndex(question: Question, raw: string): number {
  const scale = question.scale ?? [];
  const text = raw.trim().toLowerCase();
  const byLabel = scale.findIndex((label) => label.toLowerCase() === text);
  if (byLabel !== -1) return byLabel;
  if (/^\d+$/.test(text)) {
    const position = Number(text);
    if (position >= 1 && position <= scale.length) return position - 1;
  }
  return -1;
}

/** Score from 1 to scale length (flipped when `reverse`), or null when not on the scale. */
export function scoreAnswer(question: Question, raw: string): number | null {
  const index = levelIndex(question, raw);
  if (index === -1) return null;
  const length = (question.scale ?? []).length;
  return question.reverse ? length - index : index + 1;
}

export function summarizeLikert(question: Question, values: string[]): LikertResult {
  const scale = question.scale ?? [];
  const levelCounts = new Array<number>(scale.length).fill(0);
  const scores: number[] = [];
  let missing = 0;
  let invalid = 0;

  for (const raw of values) {
    if (isBlank(raw)) {
      missing++;
      continue;
    }
    const index = levelIndex(question, raw);
    const score = scoreAnswer(question, raw);
    if (index === -1 || score === null) {
      invalid++;
      continue;
    }
    levelCounts[index] = (levelCounts[index] as number) + 1;
    scores.push(score);
  }

  const n = scores.length;
  const levels = scale.map((level, i) => ({
    level,
    count: levelCounts[i] as number,
    percent: percent(levelCounts[i] as number, n),
  }));
  const m = mean(scores);
  const med = median(scores);
  return {
    kind: "likert",
    column: question.column,
    label: question.label,
    n,
    missing,
    invalid,
    levels,
    mean: m === null ? null : round(m),
    median: med,
    favourable: n === 0 ? null : favourableShare(question, scores),
    unfavourable: n === 0 ? null : unfavourableShare(question, scores),
  };
}

/** How many top levels count as favourable: two on scales of 4+, otherwise one. */
function edgeSize(length: number): number {
  return length >= 4 ? 2 : 1;
}

export function favourableShare(question: Question, scores: number[]): number {
  const length = (question.scale ?? []).length;
  const cut = length - edgeSize(length) + 1;
  return percent(scores.filter((s) => s >= cut).length, scores.length);
}

export function unfavourableShare(question: Question, scores: number[]): number {
  const length = (question.scale ?? []).length;
  const cut = edgeSize(length);
  return percent(scores.filter((s) => s <= cut).length, scores.length);
}

/** Scores for all valid answers, used by group comparison. */
export function scoresFor(question: Question, values: string[]): number[] {
  const out: number[] = [];
  for (const raw of values) {
    if (isBlank(raw)) continue;
    const s = scoreAnswer(question, raw);
    if (s !== null) out.push(s);
  }
  return out;
}
