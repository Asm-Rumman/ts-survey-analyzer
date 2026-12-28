import type { GroupComparison, QuestionResult, Report } from "./types.js";

export type Format = "text" | "markdown" | "json";

const BAR_WIDTH = 20;

function bar(percent: number): string {
  const filled = Math.round((percent / 100) * BAR_WIDTH);
  return "#".repeat(filled) + ".".repeat(BAR_WIDTH - filled);
}

function fmt(value: number | null, suffix = ""): string {
  return value === null ? "n/a" : `${value}${suffix}`;
}

function pad(text: string, width: number): string {
  return text.length >= width ? text : text + " ".repeat(width - text.length);
}

function textQuestion(r: QuestionResult): string[] {
  const lines: string[] = [];
  switch (r.kind) {
    case "likert": {
      lines.push(`${r.label}  [${r.column}]`);
      lines.push(`  answers: ${r.n}   blank: ${r.missing}   not on scale: ${r.invalid}`);
      const width = Math.max(...r.levels.map((l) => l.level.length), 5);
      for (const l of r.levels) {
        lines.push(`  ${pad(l.level, width)} ${bar(l.percent)} ${pad(String(l.count), 3)} ${l.percent}%`);
      }
      lines.push(
        `  mean ${fmt(r.mean)}   median ${fmt(r.median)}   favourable ${fmt(r.favourable, "%")}   unfavourable ${fmt(r.unfavourable, "%")}`,
      );
      break;
    }
    case "choice": {
      lines.push(`${r.label}  [${r.column}]`);
      lines.push(`  answers: ${r.n}   blank: ${r.missing}`);
      const width = Math.max(...r.options.map((o) => o.value.length), 5);
      for (const o of r.options) {
        lines.push(`  ${pad(o.value, width)} ${bar(o.percent)} ${pad(String(o.count), 3)} ${o.percent}%`);
      }
      break;
    }
    case "number":
      lines.push(`${r.label}  [${r.column}]`);
      lines.push(`  answers: ${r.n}   blank: ${r.missing}   not a number: ${r.invalid}`);
      lines.push(
        `  min ${fmt(r.min)}   max ${fmt(r.max)}   mean ${fmt(r.mean)}   median ${fmt(r.median)}   sd ${fmt(r.sd)}`,
      );
      break;
    case "text":
      lines.push(`${r.label}  [${r.column}]`);
      lines.push(`  answers: ${r.n}   blank: ${r.missing}   average words: ${fmt(r.averageWords)}`);
      lines.push(
        `  frequent words: ${r.topWords.length ? r.topWords.map((w) => `${w.word} (${w.count})`).join(", ") : "none"}`,
      );
      break;
  }
  return lines;
}

function textComparison(c: GroupComparison): string[] {
  const width = Math.max(...c.groups.map((g) => g.group.length), 5);
  const lines = [`${c.label} by ${c.by}`];
  for (const g of c.groups) {
    lines.push(`  ${pad(g.group, width)} n ${pad(String(g.n), 3)} mean ${pad(fmt(g.mean), 5)} favourable ${fmt(g.favourable, "%")}`);
  }
  return lines;
}

export function renderText(report: Report): string {
  const out: string[] = [report.title, "=".repeat(report.title.length), `Responses: ${report.responses}`, ""];
  for (const q of report.questions) {
    out.push(...textQuestion(q), "");
  }
  if (report.comparisons.length > 0) {
    out.push(`Comparison by ${report.by}`, "-".repeat(`Comparison by ${report.by}`.length));
    for (const c of report.comparisons) out.push(...textComparison(c), "");
  }
  return out.join("\n").replace(/\n+$/, "\n");
}

function mdTable(headers: string[], rows: string[][]): string[] {
  return [
    `| ${headers.join(" | ")} |`,
    `| ${headers.map(() => "---").join(" | ")} |`,
    ...rows.map((r) => `| ${r.join(" | ")} |`),
    "",
  ];
}

export function renderMarkdown(report: Report): string {
  const out: string[] = [`# ${report.title}`, "", `Responses: **${report.responses}**`, ""];
  for (const r of report.questions) {
    out.push(`## ${r.label}`, "");
    switch (r.kind) {
      case "likert":
        out.push(`Answers: ${r.n}, blank: ${r.missing}, not on scale: ${r.invalid}`, "");
        out.push(...mdTable(["Answer", "Count", "Percent"], r.levels.map((l) => [l.level, String(l.count), `${l.percent}%`])));
        out.push(
          `Mean ${fmt(r.mean)}, median ${fmt(r.median)}, favourable ${fmt(r.favourable, "%")}, unfavourable ${fmt(r.unfavourable, "%")}`,
          "",
        );
        break;
      case "choice":
        out.push(`Answers: ${r.n}, blank: ${r.missing}`, "");
        out.push(...mdTable(["Answer", "Count", "Percent"], r.options.map((o) => [o.value, String(o.count), `${o.percent}%`])));
        break;
      case "number":
        out.push(`Answers: ${r.n}, blank: ${r.missing}, not a number: ${r.invalid}`, "");
        out.push(
          ...mdTable(
            ["Min", "Max", "Mean", "Median", "SD"],
            [[fmt(r.min), fmt(r.max), fmt(r.mean), fmt(r.median), fmt(r.sd)]],
          ),
        );
        break;
      case "text":
        out.push(`Answers: ${r.n}, blank: ${r.missing}, average words: ${fmt(r.averageWords)}`, "");
        out.push(`Frequent words: ${r.topWords.length ? r.topWords.map((w) => `${w.word} (${w.count})`).join(", ") : "none"}`, "");
        break;
    }
  }
  if (report.comparisons.length > 0) {
    out.push(`## Comparison by ${report.by}`, "");
    for (const c of report.comparisons) {
      out.push(`### ${c.label}`, "");
      out.push(
        ...mdTable(
          [c.by, "Answers", "Mean", "Favourable"],
          c.groups.map((g) => [g.group, String(g.n), fmt(g.mean), fmt(g.favourable, "%")]),
        ),
      );
    }
  }
  return out.join("\n").replace(/\n+$/, "\n");
}

export function renderJson(report: Report): string {
  return JSON.stringify(report, null, 2) + "\n";
}

export function render(report: Report, format: Format): string {
  switch (format) {
    case "markdown":
      return renderMarkdown(report);
    case "json":
      return renderJson(report);
    default:
      return renderText(report);
  }
}
