import { compareLikert } from "./crosstab.js";
import { summarizeLikert } from "./likert.js";
import { checkSchemaAgainstTable } from "./schema.js";
import { summarizeChoice, summarizeNumber, summarizeText } from "./stats.js";
import type { GroupComparison, QuestionResult, Report, Schema, Table } from "./types.js";

export interface AnalyzeOptions {
  /** Column to split Likert questions by (for example "district"). */
  by?: string;
}

/** Runs every question of the schema over the table. */
export function analyze(table: Table, schema: Schema, options: AnalyzeOptions = {}): Report {
  checkSchemaAgainstTable(schema, table, options.by);

  const questions: QuestionResult[] = [];
  const comparisons: GroupComparison[] = [];

  for (const q of schema.questions) {
    const values = table.rows.map((r) => r[q.column] ?? "");
    switch (q.type) {
      case "likert":
        questions.push(summarizeLikert(q, values));
        if (options.by && options.by !== q.column) {
          comparisons.push(compareLikert(table, q, options.by));
        }
        break;
      case "choice":
        questions.push(summarizeChoice(q, values));
        break;
      case "number":
        questions.push(summarizeNumber(q, values));
        break;
      case "text":
        questions.push(summarizeText(q, values));
        break;
    }
  }

  return {
    title: schema.title,
    responses: table.rows.length,
    questions,
    comparisons,
    by: options.by ?? null,
  };
}
