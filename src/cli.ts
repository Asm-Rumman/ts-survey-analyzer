#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { analyze } from "./analyze.js";
import { parseTable } from "./csv.js";
import { render } from "./report.js";
import type { Format } from "./report.js";
import { parseSchemaText } from "./schema.js";
import { SurveyError } from "./types.js";

export const USAGE = `survey-analyzer - summarize survey answers from a CSV file

Usage:
  survey-analyzer <data.csv> --schema <schema.json> [--by <column>] [--format text|markdown|json]

Options:
  --schema <file>   JSON file describing the questions (required)
  --by <column>     also compare every Likert question across the values of this column
  --format <name>   text (default), markdown or json
  --help            show this help
`;

export interface Io {
  readFile(path: string): string;
  stdout(text: string): void;
  stderr(text: string): void;
}

export const nodeIo: Io = {
  readFile: (path) => readFileSync(path, "utf8"),
  stdout: (text) => void process.stdout.write(text),
  stderr: (text) => void process.stderr.write(text),
};

interface Parsed {
  help: boolean;
  csvPath?: string;
  schemaPath?: string;
  by?: string;
  format: Format;
}

export function parseArgs(argv: string[]): Parsed {
  const parsed: Parsed = { help: false, format: "text" };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] as string;
    const value = (): string => {
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) throw new SurveyError(`${arg} needs a value.`);
      i++;
      return next;
    };
    if (arg === "--help" || arg === "-h") parsed.help = true;
    else if (arg === "--schema") parsed.schemaPath = value();
    else if (arg === "--by") parsed.by = value();
    else if (arg === "--format") {
      const f = value();
      if (f !== "text" && f !== "markdown" && f !== "json") {
        throw new SurveyError(`Unknown format "${f}". Use text, markdown or json.`);
      }
      parsed.format = f;
    } else if (arg.startsWith("--")) throw new SurveyError(`Unknown option ${arg}.`);
    else if (parsed.csvPath === undefined) parsed.csvPath = arg;
    else throw new SurveyError(`Unexpected extra argument "${arg}".`);
  }
  return parsed;
}

function readOrFail(io: Io, path: string, what: string): string {
  try {
    return io.readFile(path);
  } catch {
    throw new SurveyError(`Cannot read the ${what} file: ${path}`);
  }
}

/** Runs the tool and returns the exit code (0 ok, 1 error, 2 usage). */
export function main(argv: string[], io: Io = nodeIo): number {
  try {
    const args = parseArgs(argv);
    if (args.help || argv.length === 0) {
      io.stdout(USAGE);
      return 0;
    }
    if (!args.csvPath) throw new SurveyError("Give the CSV file to analyze.");
    if (!args.schemaPath) throw new SurveyError("Give the schema file with --schema.");

    const table = parseTable(readOrFail(io, args.csvPath, "CSV"));
    const schema = parseSchemaText(readOrFail(io, args.schemaPath, "schema"));
    const report = analyze(table, schema, args.by ? { by: args.by } : {});
    io.stdout(render(report, args.format));
    return 0;
  } catch (e) {
    if (e instanceof SurveyError) {
      io.stderr(`error: ${e.message}\n`);
      return 1;
    }
    throw e;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
