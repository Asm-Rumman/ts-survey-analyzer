import { scoresFor, favourableShare } from "./likert.js";
import { isBlank, mean, round } from "./stats.js";
import type { GroupComparison, GroupRow, Question, Table } from "./types.js";

export interface Crosstab {
  rowColumn: string;
  colColumn: string;
  rowLabels: string[];
  colLabels: string[];
  /** cells[r][c] = number of respondents with row label r and column label c. */
  cells: number[][];
  rowTotals: number[];
  colTotals: number[];
  total: number;
}

/** Distinct non-blank values in first-seen order, ignoring case. */
function distinct(values: string[]): string[] {
  const seen = new Map<string, string>();
  for (const v of values) {
    if (isBlank(v)) continue;
    const key = v.trim().toLowerCase();
    if (!seen.has(key)) seen.set(key, v.trim());
  }
  return [...seen.values()];
}

/** Counts how many respondents gave each pair of answers. Rows with a blank in either column are left out. */
export function crosstab(table: Table, rowColumn: string, colColumn: string): Crosstab {
  const rowLabels = distinct(table.rows.map((r) => r[rowColumn] ?? "")).sort((a, b) => a.localeCompare(b));
  const colLabels = distinct(table.rows.map((r) => r[colColumn] ?? "")).sort((a, b) => a.localeCompare(b));
  const rowIndex = new Map(rowLabels.map((l, i) => [l.toLowerCase(), i]));
  const colIndex = new Map(colLabels.map((l, i) => [l.toLowerCase(), i]));
  const cells = rowLabels.map(() => colLabels.map(() => 0));
  let total = 0;
  for (const row of table.rows) {
    const a = row[rowColumn] ?? "";
    const b = row[colColumn] ?? "";
    if (isBlank(a) || isBlank(b)) continue;
    const r = rowIndex.get(a.trim().toLowerCase()) as number;
    const c = colIndex.get(b.trim().toLowerCase()) as number;
    (cells[r] as number[])[c] = ((cells[r] as number[])[c] as number) + 1;
    total++;
  }
  const rowTotals = cells.map((r) => r.reduce((x, y) => x + y, 0));
  const colTotals = colLabels.map((_, c) => cells.reduce((sum, r) => sum + (r[c] as number), 0));
  return { rowColumn, colColumn, rowLabels, colLabels, cells, rowTotals, colTotals, total };
}

/** Mean score and favourable share of a Likert question for each group in `by`. */
export function compareLikert(table: Table, question: Question, by: string): GroupComparison {
  const labels = distinct(table.rows.map((r) => r[by] ?? "")).sort((a, b) => a.localeCompare(b));
  const groups: GroupRow[] = labels.map((group) => {
    const values = table.rows
      .filter((r) => (r[by] ?? "").trim().toLowerCase() === group.toLowerCase())
      .map((r) => r[question.column] ?? "");
    const scores = scoresFor(question, values);
    const m = mean(scores);
    return {
      group,
      n: scores.length,
      mean: m === null ? null : round(m),
      favourable: scores.length === 0 ? null : favourableShare(question, scores),
    };
  });
  return { column: question.column, label: question.label, by, groups };
}
