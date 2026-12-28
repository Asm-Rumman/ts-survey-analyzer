import type { ChoiceResult, NumberResult, Question, TextResult } from "./types.js";

export function isBlank(value: string): boolean {
  return value.trim() === "";
}

export function round(value: number, places = 2): number {
  const factor = 10 ** places;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] as number;
  return ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
}

/** Sample standard deviation (n - 1); null for fewer than two values. */
export function sampleSd(values: number[]): number | null {
  if (values.length < 2) return null;
  const m = mean(values) as number;
  const variance = values.reduce((sum, v) => sum + (v - m) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

export function percent(count: number, total: number): number {
  return total === 0 ? 0 : round((count * 100) / total, 1);
}

export function summarizeNumber(question: Question, values: string[]): NumberResult {
  const numbers: number[] = [];
  let missing = 0;
  let invalid = 0;
  for (const raw of values) {
    if (isBlank(raw)) {
      missing++;
      continue;
    }
    const value = Number(raw.trim());
    if (Number.isFinite(value)) numbers.push(value);
    else invalid++;
  }
  const m = mean(numbers);
  const med = median(numbers);
  const sd = sampleSd(numbers);
  return {
    kind: "number",
    column: question.column,
    label: question.label,
    n: numbers.length,
    missing,
    invalid,
    min: numbers.length ? Math.min(...numbers) : null,
    max: numbers.length ? Math.max(...numbers) : null,
    mean: m === null ? null : round(m),
    median: med === null ? null : round(med),
    sd: sd === null ? null : round(sd),
  };
}

/** Counts each distinct answer, ignoring case and keeping the first spelling seen. */
export function summarizeChoice(question: Question, values: string[]): ChoiceResult {
  const counts = new Map<string, { value: string; count: number }>();
  let missing = 0;
  let n = 0;
  for (const raw of values) {
    if (isBlank(raw)) {
      missing++;
      continue;
    }
    n++;
    const key = raw.trim().toLowerCase();
    const entry = counts.get(key);
    if (entry) entry.count++;
    else counts.set(key, { value: raw.trim(), count: 1 });
  }
  const options = [...counts.values()]
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
    .map((o) => ({ value: o.value, count: o.count, percent: percent(o.count, n) }));
  return { kind: "choice", column: question.column, label: question.label, n, missing, options };
}

const STOP_WORDS = new Set(
  (
    "a about after all also an and any are as at be because been but by can could did do does for from had has have " +
    "he her him his how i if in into is it its just me more most my no not of on one or our out so some than that the " +
    "their them then there these they this to too up us was we were what when which who will with would you your"
  ).split(" "),
);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}']+/u)
    .map((w) => w.replace(/^'+|'+$/g, ""))
    .filter((w) => w.length > 0);
}

export function summarizeText(question: Question, values: string[], topN = 8): TextResult {
  const counts = new Map<string, number>();
  let missing = 0;
  let n = 0;
  let words = 0;
  for (const raw of values) {
    if (isBlank(raw)) {
      missing++;
      continue;
    }
    n++;
    const tokens = tokenize(raw);
    words += tokens.length;
    for (const t of tokens) {
      if (t.length < 3 || STOP_WORDS.has(t)) continue;
      counts.set(t, (counts.get(t) ?? 0) + 1);
    }
  }
  const topWords = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, topN)
    .map(([word, count]) => ({ word, count }));
  return {
    kind: "text",
    column: question.column,
    label: question.label,
    n,
    missing,
    averageWords: n === 0 ? null : round(words / n, 1),
    topWords,
  };
}
