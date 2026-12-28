import { SurveyError } from "./types.js";
import type { Question, QuestionType, Schema, Table } from "./types.js";

const TYPES: QuestionType[] = ["likert", "choice", "number", "text"];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Validates parsed JSON and turns it into a Schema. */
export function parseSchema(raw: unknown): Schema {
  if (!isObject(raw)) {
    throw new SurveyError("The schema must be a JSON object.");
  }
  const title = typeof raw["title"] === "string" && raw["title"].trim() !== "" ? raw["title"].trim() : "Survey report";
  const list = raw["questions"];
  if (!Array.isArray(list) || list.length === 0) {
    throw new SurveyError('The schema needs a non-empty "questions" list.');
  }

  const seen = new Set<string>();
  const questions: Question[] = list.map((item, index) => {
    const where = `questions[${index}]`;
    if (!isObject(item)) throw new SurveyError(`${where} must be an object.`);
    const column = item["column"];
    if (typeof column !== "string" || column.trim() === "") {
      throw new SurveyError(`${where} needs a "column" name.`);
    }
    if (seen.has(column)) throw new SurveyError(`${where}: column "${column}" is listed twice.`);
    seen.add(column);

    const type = item["type"];
    if (typeof type !== "string" || !TYPES.includes(type as QuestionType)) {
      throw new SurveyError(`${where} ("${column}"): type must be one of ${TYPES.join(", ")}.`);
    }
    const label = typeof item["label"] === "string" && item["label"].trim() !== "" ? item["label"].trim() : column;
    const question: Question = { column, label, type: type as QuestionType };

    if (type === "likert") {
      const scale = item["scale"];
      if (!Array.isArray(scale) || scale.length < 2 || !scale.every((s) => typeof s === "string" && s.trim() !== "")) {
        throw new SurveyError(`${where} ("${column}"): a likert question needs a "scale" of at least two labels.`);
      }
      const labels = scale.map((s) => (s as string).trim());
      if (new Set(labels.map((s) => s.toLowerCase())).size !== labels.length) {
        throw new SurveyError(`${where} ("${column}"): the scale labels must all be different.`);
      }
      question.scale = labels;
      if (item["reverse"] !== undefined) {
        if (typeof item["reverse"] !== "boolean") {
          throw new SurveyError(`${where} ("${column}"): "reverse" must be true or false.`);
        }
        question.reverse = item["reverse"];
      }
    }
    return question;
  });
  return { title, questions };
}

/** Reads schema JSON text. */
export function parseSchemaText(text: string): Schema {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    throw new SurveyError(`The schema is not valid JSON: ${(e as Error).message}`);
  }
  return parseSchema(raw);
}

/** Checks that every schema column (and the optional group column) exists in the data. */
export function checkSchemaAgainstTable(schema: Schema, table: Table, by?: string): void {
  const missing = schema.questions.map((q) => q.column).filter((c) => !table.headers.includes(c));
  if (missing.length > 0) {
    throw new SurveyError(`These schema columns are not in the CSV: ${missing.join(", ")}.`);
  }
  if (by !== undefined && !table.headers.includes(by)) {
    throw new SurveyError(`The --by column "${by}" is not in the CSV. Columns: ${table.headers.join(", ")}.`);
  }
}
