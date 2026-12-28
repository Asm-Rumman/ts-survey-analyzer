/** Shared types for the survey analyzer. */

export type QuestionType = "likert" | "choice" | "number" | "text";

export interface Question {
  /** Column name in the CSV header. */
  column: string;
  /** Human-readable label used in reports. */
  label: string;
  type: QuestionType;
  /** Ordered answer labels, lowest to highest. Only for "likert". */
  scale?: string[];
  /** Flip the score for negatively worded Likert questions. */
  reverse?: boolean;
}

export interface Schema {
  title: string;
  questions: Question[];
}

export type Row = Record<string, string>;

export interface Table {
  headers: string[];
  rows: Row[];
}

export interface LevelCount {
  level: string;
  count: number;
  percent: number;
}

export interface LikertResult {
  kind: "likert";
  column: string;
  label: string;
  /** Valid answers. */
  n: number;
  /** Blank cells. */
  missing: number;
  /** Non-blank values that are not on the scale. */
  invalid: number;
  levels: LevelCount[];
  /** Mean score from 1 (lowest level) to scale length (highest). */
  mean: number | null;
  median: number | null;
  /** Percent of valid answers in the top level(s). */
  favourable: number | null;
  /** Percent of valid answers in the bottom level(s). */
  unfavourable: number | null;
}

export interface ChoiceResult {
  kind: "choice";
  column: string;
  label: string;
  n: number;
  missing: number;
  options: { value: string; count: number; percent: number }[];
}

export interface NumberResult {
  kind: "number";
  column: string;
  label: string;
  n: number;
  missing: number;
  invalid: number;
  min: number | null;
  max: number | null;
  mean: number | null;
  median: number | null;
  /** Sample standard deviation; null with fewer than two values. */
  sd: number | null;
}

export interface TextResult {
  kind: "text";
  column: string;
  label: string;
  n: number;
  missing: number;
  averageWords: number | null;
  topWords: { word: string; count: number }[];
}

export type QuestionResult = LikertResult | ChoiceResult | NumberResult | TextResult;

export interface GroupRow {
  group: string;
  n: number;
  mean: number | null;
  favourable: number | null;
}

export interface GroupComparison {
  column: string;
  label: string;
  by: string;
  groups: GroupRow[];
}

export interface Report {
  title: string;
  responses: number;
  questions: QuestionResult[];
  /** Present only when a `by` column was requested. */
  comparisons: GroupComparison[];
  by: string | null;
}

/** Error with a message that is safe to show to the user. */
export class SurveyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SurveyError";
  }
}
