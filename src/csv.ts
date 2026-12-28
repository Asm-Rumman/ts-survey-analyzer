import { SurveyError } from "./types.js";
import type { Table } from "./types.js";

/**
 * Parses CSV text into rows of fields.
 * Handles quoted fields, doubled quotes, commas and line breaks inside quotes,
 * CRLF or LF line endings and a leading byte-order mark.
 * Completely empty lines are skipped.
 */
export function parseCsv(input: string): string[][] {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let fieldWasQuoted = false;
  let fieldWasQuotedRow = false;
  let line = 1;

  const endField = (): void => {
    row.push(field);
    field = "";
    fieldWasQuoted = false;
  };
  const endRow = (): void => {
    endField();
    // Skip lines that are completely empty (one empty, unquoted field).
    if (!(row.length === 1 && row[0] === "" && !fieldWasQuotedRow)) {
      rows.push(row);
    }
    row = [];
    fieldWasQuotedRow = false;
  };

  for (let i = 0; i < text.length; i++) {
    const c = text[i] as string;
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        if (c === "\n") line++;
        field += c;
      }
    } else if (c === '"' && field === "" && !fieldWasQuoted) {
      inQuotes = true;
      fieldWasQuoted = true;
      fieldWasQuotedRow = true;
    } else if (c === ",") {
      endField();
    } else if (c === "\n") {
      endRow();
      line++;
    } else if (c === "\r") {
      if (text[i + 1] !== "\n") {
        endRow();
        line++;
      }
    } else {
      field += c;
    }
  }
  if (inQuotes) {
    throw new SurveyError(`CSV ends inside a quoted field (the quote opened before line ${line}).`);
  }
  if (field !== "" || row.length > 0 || fieldWasQuoted) {
    endRow();
  }
  return rows;
}

/** Parses CSV text with a header row into a Table, checking every row's width. */
export function parseTable(input: string): Table {
  const rows = parseCsv(input);
  const header = rows[0];
  if (!header) {
    throw new SurveyError("The CSV file is empty.");
  }
  const headers = header.map((h) => h.trim());
  const seen = new Set<string>();
  for (const h of headers) {
    if (h === "") throw new SurveyError("The CSV header has an empty column name.");
    if (seen.has(h)) throw new SurveyError(`The CSV header repeats the column name "${h}".`);
    seen.add(h);
  }
  const data = rows.slice(1).map((fields, index) => {
    if (fields.length !== headers.length) {
      throw new SurveyError(
        `Data row ${index + 1} has ${fields.length} fields but the header has ${headers.length}.`,
      );
    }
    const record: Record<string, string> = {};
    headers.forEach((h, col) => {
      record[h] = (fields[col] as string).trim();
    });
    return record;
  });
  return { headers, rows: data };
}
