import test from "node:test";
import assert from "node:assert/strict";
import { main, parseArgs } from "../src/cli.js";
import type { Io } from "../src/cli.js";

const csv = "district,q\nNorth,Agree\nSouth,Disagree\nNorth,Strongly agree\n";
const schema = JSON.stringify({
  title: "Mini",
  questions: [
    { column: "q", type: "likert", scale: ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"] },
  ],
});

function fakeIo(files: Record<string, string>): { io: Io; out: string[]; err: string[] } {
  const out: string[] = [];
  const err: string[] = [];
  const io: Io = {
    readFile(path) {
      const content = files[path];
      if (content === undefined) throw new Error("ENOENT");
      return content;
    },
    stdout: (t) => void out.push(t),
    stderr: (t) => void err.push(t),
  };
  return { io, out, err };
}

test("parseArgs reads paths, options and the format", () => {
  const a = parseArgs(["data.csv", "--schema", "s.json", "--by", "district", "--format", "markdown"]);
  assert.equal(a.csvPath, "data.csv");
  assert.equal(a.schemaPath, "s.json");
  assert.equal(a.by, "district");
  assert.equal(a.format, "markdown");
});

test("parseArgs rejects unknown options, formats, missing values and extra arguments", () => {
  assert.throws(() => parseArgs(["--wat"]), /Unknown option/);
  assert.throws(() => parseArgs(["--format", "pdf"]), /Unknown format/);
  assert.throws(() => parseArgs(["--schema"]), /needs a value/);
  assert.throws(() => parseArgs(["--schema", "--by"]), /needs a value/);
  assert.throws(() => parseArgs(["a.csv", "b.csv"]), /extra argument/);
});

test("no arguments or --help print the usage and succeed", () => {
  const a = fakeIo({});
  assert.equal(main([], a.io), 0);
  assert.match(a.out.join(""), /Usage:/);
  const b = fakeIo({});
  assert.equal(main(["--help"], b.io), 0);
});

test("a normal run prints the report", () => {
  const { io, out, err } = fakeIo({ "d.csv": csv, "s.json": schema });
  assert.equal(main(["d.csv", "--schema", "s.json", "--by", "district"], io), 0);
  assert.equal(err.length, 0);
  const text = out.join("");
  assert.match(text, /Mini/);
  assert.match(text, /Responses: 3/);
  assert.match(text, /North/);
});

test("json format prints parseable JSON", () => {
  const { io, out } = fakeIo({ "d.csv": csv, "s.json": schema });
  assert.equal(main(["d.csv", "--schema", "s.json", "--format", "json"], io), 0);
  assert.equal((JSON.parse(out.join("")) as { responses: number }).responses, 3);
});

test("errors give exit code 1 and a message on stderr", () => {
  const files = { "d.csv": csv, "s.json": schema };
  const cases: [string[], RegExp][] = [
    [["d.csv"], /--schema/],
    [["--schema", "s.json"], /CSV file/],
    [["missing.csv", "--schema", "s.json"], /Cannot read the CSV file/],
    [["d.csv", "--schema", "missing.json"], /Cannot read the schema file/],
    [["d.csv", "--schema", "s.json", "--by", "nope"], /--by column/],
    [["d.csv", "--bogus"], /Unknown option/],
  ];
  for (const [args, pattern] of cases) {
    const { io, err } = fakeIo(files);
    assert.equal(main(args, io), 1, args.join(" "));
    assert.match(err.join(""), pattern);
  }
});
