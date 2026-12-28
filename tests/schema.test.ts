import test from "node:test";
import assert from "node:assert/strict";
import { checkSchemaAgainstTable, parseSchema, parseSchemaText } from "../src/schema.js";
import { parseTable } from "../src/csv.js";

const scale = ["No", "Maybe", "Yes"];

test("accepts a valid schema and fills defaults", () => {
  const s = parseSchema({ questions: [{ column: "q1", type: "likert", scale }, { column: "c", type: "choice" }] });
  assert.equal(s.title, "Survey report");
  assert.equal(s.questions[0]?.label, "q1");
  assert.deepEqual(s.questions[0]?.scale, scale);
});

test("rejects bad schemas with clear messages", () => {
  assert.throws(() => parseSchema([]), /JSON object/);
  assert.throws(() => parseSchema({}), /non-empty "questions"/);
  assert.throws(() => parseSchema({ questions: [{ type: "text" }] }), /needs a "column"/);
  assert.throws(() => parseSchema({ questions: [{ column: "a", type: "poll" }] }), /type must be one of/);
  assert.throws(() => parseSchema({ questions: [{ column: "a", type: "likert" }] }), /at least two labels/);
  assert.throws(
    () => parseSchema({ questions: [{ column: "a", type: "likert", scale: ["x", "X"] }] }),
    /all be different/,
  );
  assert.throws(
    () => parseSchema({ questions: [{ column: "a", type: "text" }, { column: "a", type: "text" }] }),
    /listed twice/,
  );
  assert.throws(
    () => parseSchema({ questions: [{ column: "a", type: "likert", scale, reverse: "yes" }] }),
    /true or false/,
  );
});

test("parseSchemaText reports invalid JSON", () => {
  assert.throws(() => parseSchemaText("{oops"), /not valid JSON/);
});

test("checkSchemaAgainstTable lists missing columns and a bad --by column", () => {
  const table = parseTable("a,b\n1,2\n");
  const schema = parseSchema({ questions: [{ column: "a", type: "text" }, { column: "zzz", type: "text" }] });
  assert.throws(() => checkSchemaAgainstTable(schema, table), /zzz/);
  const ok = parseSchema({ questions: [{ column: "a", type: "text" }] });
  assert.doesNotThrow(() => checkSchemaAgainstTable(ok, table, "b"));
  assert.throws(() => checkSchemaAgainstTable(ok, table, "nope"), /--by column "nope"/);
});
