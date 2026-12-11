#!/usr/bin/env node
/**
 * devtools/run-tscert.ts — advisory differential corpus runner for TScert.
 *
 * Runs TScert (`tscert --batch`) over a set of TypeScript files, joins each
 * verdict with SKJS's static expectation (`@skjs-expect-error` / `@ts-expect-error`),
 * classifies disagreements per docs/tscert.md, optionally diffs against a
 * baseline JSON manifest, and emits text / JSON / Markdown reports.
 *
 * Executed directly via Node's built-in erasable TypeScript support (Node 22.18+
 * / 26.13.0) with zero build step and zero external dependencies.
 *
 * TScert proves safety relative to its own formal model and TCB, so results are
 * strictly advisory triage signals (never merge-blocking).
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export type SkjsVerdict = "accept" | "reject";
export type SkipReason =
  | "declaration-file"
  | "parse-error-fixture"
  | "skjs-intrinsic"
  | "baseline-skip";
export type Classification =
  | "agree-accept"
  | "agree-reject"
  | "soundness-audit-candidate"
  | "over-strict-or-model-gap"
  | "unsupported"
  | "inconclusive";

export interface TscertUnit {
  status?: string;
}

export interface TscertRecord {
  source?: string;
  status: string;
  phase?: string | null;
  detail?: string;
  artifacts?: string;
  units?: readonly TscertUnit[];
}

export interface UnitCounts {
  verified: number;
  unverified: number;
  unsupported: number;
  exhausted: number;
  error: number;
}

export interface SkjsAnnotation {
  line: number;
  kind: "skjs-expect-error" | "ts-expect-error";
  message: string;
}

export interface SourceLocation {
  startLine: number;
  endLine: number;
  snippet: string;
  label: string;
}

export interface FileResult {
  file: string;
  skjs: SkjsVerdict;
  skjsAnnotations?: readonly SkjsAnnotation[];
  tscertStatus: string;
  phase: string | null;
  classification: Classification;
  detail: string;
  units: UnitCounts | null;
  location?: SourceLocation | null;
}

export interface BaselineEntry {
  skjs: SkjsVerdict;
  tscert: string;
  category: string;
  reason: string;
}

export interface BaselineManifest {
  tscert_version?: string;
  skip?: Record<string, string>;
  entries?: Record<string, BaselineEntry>;
}

export interface BaselinedResult extends FileResult {
  baseline: BaselineEntry;
}

export interface StaleBaselineEntry {
  file: string;
  expected: BaselineEntry;
  actual: FileResult | null;
}

export interface BaselineDiff {
  newCandidates: FileResult[];
  baselined: BaselinedResult[];
  stale: StaleBaselineEntry[];
}

export interface TopReason {
  classification: "unsupported" | "inconclusive";
  reason: string;
  count: number;
}

export interface SkippedFile {
  file: string;
  reason: SkipReason;
  detail?: string;
}

export interface AuditReport {
  generatedAt?: string;
  repoBlobUrl?: string | null;
  targets: readonly string[];
  counts: Partial<Record<Classification, number>>;
  skipped: readonly SkippedFile[];
  diff: BaselineDiff;
  results: readonly FileResult[];
}

interface CliOptions {
  targets: string[];
  tscertBin: string | null;
  project: string | null;
  baseline: string | null;
  repoBlobUrl: string | null;
  writeJson: string | null;
  writeMarkdown: string | null;
  stepLimit: number;
  batchSize: number;
  selftest: boolean;
  help: boolean;
}

interface BatchRunResult {
  bySource: Map<string, TscertRecord>;
  stderr: string;
  exitCode: number | null;
  signal: string | null;
  timedOut: boolean;
}

const DEFAULT_TARGETS: readonly string[] = ["examples/src"];
const DEFAULT_STEP_LIMIT = 30;
const DEFAULT_BATCH_SIZE = 10;
const MAX_DETAIL_CHARS = 2000;
const MAX_CANDIDATE_CARDS = 25;

const SKJS_ERROR_ANNOTATION_RE =
  /^\s*\/\/\s*@(?:skjs|ts)-expect-error(?:\s|$)/m;
const SKJS_ERROR_ANNOTATION_LINE_RE =
  /^\s*\/\/\s*@(skjs-expect-error|ts-expect-error)(?:\s+(.*))?$/;
const SKJS_INTRINSIC_RE = /\b__SKJS_show(?:_expanded)?\b/;

export function shouldSkipFile(
  relPath: string,
  content: string,
  baselineSkip?: Readonly<Record<string, string>>,
): SkipReason | null {
  if (baselineSkip && Object.hasOwn(baselineSkip, relPath)) {
    return "baseline-skip";
  }
  if (relPath.endsWith(".d.ts")) {
    return "declaration-file";
  }
  if (relPath.endsWith("-prettier-ignore.ts")) {
    return "parse-error-fixture";
  }
  if (SKJS_INTRINSIC_RE.test(content)) {
    return "skjs-intrinsic";
  }
  return null;
}

export function inferSkjsVerdict(content: string): SkjsVerdict {
  return SKJS_ERROR_ANNOTATION_RE.test(content) ? "reject" : "accept";
}

export function extractSkjsAnnotations(
  content: string,
  limit = 3,
): SkjsAnnotation[] {
  const annotations: SkjsAnnotation[] = [];
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(SKJS_ERROR_ANNOTATION_LINE_RE);
    if (!m) continue;
    annotations.push({
      line: i + 1,
      kind: m[1] as "skjs-expect-error" | "ts-expect-error",
      message: (m[2] || "").trim(),
    });
    if (annotations.length >= limit) break;
  }
  return annotations;
}

export function formatCodeContext(
  content: string,
  startLine: number,
  endLine: number,
  contextLines = 2,
  maxLines = 7,
): string {
  const allLines = content.split(/\r?\n/);
  if (allLines.length === 0) return "";
  const clampedStart = Math.max(1, Math.min(startLine, allLines.length));
  const clampedEnd = Math.max(clampedStart, Math.min(endLine, allLines.length));
  const ctxStart = Math.max(1, clampedStart - contextLines);
  const rawEnd = Math.min(allLines.length, clampedEnd + contextLines);
  const ctxEnd = Math.min(rawEnd, ctxStart + maxLines - 1);
  const width = String(ctxEnd).length;
  const out: string[] = [];
  for (let ln = ctxStart; ln <= ctxEnd; ln++) {
    const marker = ln >= clampedStart && ln <= clampedEnd ? ">" : " ";
    out.push(`${marker} ${String(ln).padStart(width)} | ${allLines[ln - 1]}`);
  }
  return out.join("\n");
}

export function extractTscertLocation(
  content: string,
  detail: string,
): SourceLocation | null {
  if (!content || !detail) return null;
  const spanMatch = detail.match(/\[(\d+),(\d+)\)/);
  if (spanMatch) {
    const start = Math.max(0, Math.min(Number(spanMatch[1]), content.length));
    const end = Math.max(start, Math.min(Number(spanMatch[2]), content.length));
    const startLine = content.slice(0, start).split("\n").length;
    const endIdx = end > start ? end - 1 : start;
    const endLine = content.slice(0, endIdx).split("\n").length;
    return {
      startLine,
      endLine,
      snippet: formatCodeContext(content, startLine, endLine),
      label:
        startLine === endLine
          ? `TScert points to line ${startLine}`
          : `TScert points to lines ${startLine}-${endLine}`,
    };
  }
  const lineMatch = detail.match(/\(line (\d+), col \d+\)/);
  if (lineMatch) {
    const line = Number(lineMatch[1]);
    if (Number.isInteger(line) && line >= 1) {
      return {
        startLine: line,
        endLine: line,
        snippet: formatCodeContext(content, line, line),
        label: `TScert points to line ${line}`,
      };
    }
  }
  return null;
}

export function extractCandidateLocation(
  content: string,
  classification: Classification,
  detail: string,
  skjsAnnotations: readonly SkjsAnnotation[],
): SourceLocation | null {
  const tscertLoc = extractTscertLocation(content, detail);
  if (tscertLoc) return tscertLoc;
  if (
    classification === "over-strict-or-model-gap" &&
    skjsAnnotations.length > 0
  ) {
    const line = skjsAnnotations[0].line;
    return {
      startLine: line,
      endLine: Math.min(line + 1, content.split(/\r?\n/).length),
      snippet: formatCodeContext(content, line, line + 1),
      label: `SKJS rejects at line ${line}`,
    };
  }
  return null;
}

export function formatFileLink(
  file: string,
  location: Pick<SourceLocation, "startLine" | "endLine"> | null | undefined,
  repoBlobUrl: string | null | undefined,
): string {
  const lineSuffix = location
    ? location.startLine === location.endLine
      ? `:${location.startLine}`
      : `:${location.startLine}-${location.endLine}`
    : "";
  const text = `\`${file}${lineSuffix}\``;
  if (!repoBlobUrl) return text;
  const base = repoBlobUrl.replace(/\/+$/, "");
  const anchor = location
    ? location.startLine === location.endLine
      ? `#L${location.startLine}`
      : `#L${location.startLine}-L${location.endLine}`
    : "";
  return `[${text}](${base}/${file}${anchor})`;
}

export function parseBatchOutput(stdout: string): TscertRecord[] {
  const records: TscertRecord[] = [];
  for (const rawLine of stdout.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line.startsWith("{")) continue;
    try {
      const parsed: unknown = JSON.parse(line);
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "status" in parsed &&
        typeof (parsed as { status: unknown }).status === "string"
      ) {
        records.push(parsed as TscertRecord);
      }
    } catch {
      // Ignore non-JSON diagnostic lines interleaved on stdout.
    }
  }
  return records;
}

export function summarizeUnits(
  units: readonly TscertUnit[] | undefined,
): UnitCounts {
  const counts: UnitCounts = {
    verified: 0,
    unverified: 0,
    unsupported: 0,
    exhausted: 0,
    error: 0,
  };
  if (!Array.isArray(units)) return counts;
  for (const u of units) {
    const s = u && typeof u.status === "string" ? u.status : "error";
    switch (s) {
      case "verified":
        counts.verified += 1;
        break;
      case "unverified":
        counts.unverified += 1;
        break;
      case "unsupported":
        counts.unsupported += 1;
        break;
      case "exhausted":
        counts.exhausted += 1;
        break;
      default:
        counts.error += 1;
        break;
    }
  }
  return counts;
}

export function classifyResult(
  skjsVerdict: SkjsVerdict,
  record: TscertRecord | null,
): Classification {
  if (!record || typeof record.status !== "string") {
    return "inconclusive";
  }
  const { status, phase } = record;
  if (status === "error" || status === "exhausted") {
    return "inconclusive";
  }
  if (status === "unsupported" || phase === "source" || phase === "proposal") {
    return "unsupported";
  }
  if (status === "verified") {
    return skjsVerdict === "accept"
      ? "agree-accept"
      : "over-strict-or-model-gap";
  }
  if (status === "unverified") {
    return skjsVerdict === "accept"
      ? "soundness-audit-candidate"
      : "agree-reject";
  }
  return "inconclusive";
}

export function isFileUnderTargets(
  file: string,
  targets: readonly string[] | null,
): boolean {
  if (!Array.isArray(targets) || targets.length === 0) return true;
  const normFile = file.split(path.sep).join("/").replace(/^\.\//, "");
  return targets.some((raw) => {
    const t = raw
      .split(path.sep)
      .join("/")
      .replace(/^\.\//, "")
      .replace(/\/+$/, "");
    return normFile === t || normFile.startsWith(t + "/");
  });
}

export function diffBaseline(
  results: readonly FileResult[],
  baseline: BaselineManifest | null,
  targets: readonly string[] | null = null,
): BaselineDiff {
  const entries = (baseline && baseline.entries) || {};
  const seen = new Set<string>();
  const newCandidates: FileResult[] = [];
  const baselined: BaselinedResult[] = [];
  const stale: StaleBaselineEntry[] = [];

  for (const r of results) {
    const isCandidate =
      r.classification === "soundness-audit-candidate" ||
      r.classification === "over-strict-or-model-gap";
    const base = entries[r.file];
    if (base) {
      seen.add(r.file);
      if (base.skjs === r.skjs && base.tscert === r.tscertStatus) {
        baselined.push({ ...r, baseline: base });
      } else {
        stale.push({ file: r.file, expected: base, actual: r });
        if (isCandidate) {
          newCandidates.push(r);
        }
      }
    } else if (isCandidate) {
      newCandidates.push(r);
    }
  }

  for (const [file, base] of Object.entries(entries)) {
    if (!seen.has(file) && isFileUnderTargets(file, targets)) {
      stale.push({ file, expected: base, actual: null });
    }
  }

  return { newCandidates, baselined, stale };
}

export function normalizeReason(detail: string): string {
  const firstLine = (detail || "")
    .split(/\r?\n/)[0]
    .trim()
    .replace(/\s+/g, " ");
  if (!firstLine) return "(no detail)";
  return firstLine
    .replace(/(?:\/[^\s():]+)+\.tsx?/g, "<file>")
    .replace(/\(line \d+, col \d+\)/g, "(line <n>, col <n>)")
    .replace(/\[\d+,\d+\)/g, "[<span])")
    .replace(/\|/g, "\\|")
    .slice(0, 140);
}

export function summarizeTopReasons(
  results: readonly Pick<FileResult, "classification" | "detail">[],
  limit = 10,
): TopReason[] {
  const grouped = new Map<string, TopReason>();
  for (const r of results) {
    if (
      r.classification !== "unsupported" &&
      r.classification !== "inconclusive"
    ) {
      continue;
    }
    const reason = normalizeReason(r.detail);
    const key = `${r.classification}\0${reason}`;
    const prev = grouped.get(key);
    if (prev) {
      prev.count += 1;
    } else {
      grouped.set(key, {
        classification: r.classification,
        reason,
        count: 1,
      });
    }
  }
  return [...grouped.values()]
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason))
    .slice(0, limit);
}

function formatUnitsSummary(units: UnitCounts | null): string {
  if (!units) return "";
  const parts: string[] = [];
  if (units.verified > 0) parts.push(`${units.verified} verified`);
  if (units.unverified > 0) parts.push(`${units.unverified} unverified`);
  if (units.unsupported > 0) parts.push(`${units.unsupported} unsupported`);
  if (units.exhausted > 0) parts.push(`${units.exhausted} exhausted`);
  if (units.error > 0) parts.push(`${units.error} error`);
  return parts.length > 0 ? `, units: ${parts.join(" / ")}` : "";
}

function formatSkjsAnswer(
  result: FileResult,
  repoBlobUrl: string | null | undefined,
): string {
  if (result.skjs === "accept") {
    return "`accept` (no `@skjs-expect-error` / `@ts-expect-error` annotations)";
  }
  const anns = result.skjsAnnotations || [];
  if (anns.length === 0) {
    return "`reject` (`@skjs-expect-error` / `@ts-expect-error` annotation present)";
  }
  const first = anns[0];
  const locLink = formatFileLink(
    result.file,
    { startLine: first.line, endLine: first.line },
    repoBlobUrl,
  );
  const msg = first.message
    ? `: \`@${first.kind} ${first.message}\``
    : ` (\`@${first.kind}\`)`;
  const extra = anns.length > 1 ? ` (+${anns.length - 1} more)` : "";
  return `\`reject\` at ${locLink}${msg}${extra}`;
}

function formatTscertAnswer(result: FileResult): string {
  const phaseInfo = result.phase ? `phase: \`${result.phase}\`` : "";
  const unitInfo = formatUnitsSummary(result.units);
  const meta = phaseInfo || unitInfo ? ` (${phaseInfo}${unitInfo})` : "";
  const conciseDetail = (result.detail || "")
    .split(/\r?\n/)
    .slice(0, 2)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 220);
  if (!conciseDetail) {
    return `\`${result.tscertStatus}\`${meta}`;
  }
  return `\`${result.tscertStatus}\`${meta} — ${conciseDetail}`;
}

export function renderMarkdownReport(report: AuditReport): string {
  const { counts, skipped, diff, targets, repoBlobUrl } = report;
  const lines: string[] = [
    "## TScert Advisory Audit Summary",
    "",
    "> **Note:** TScert proves safety relative to its own formal operational model and TCB (see `docs/tscert.md`). Disagreements below are advisory triage signals, not automatic verdicts.",
    "",
    `- **Targets:** ${targets.map((t) => `\`${t}\``).join(", ")}`,
    `- **Checked files:** ${report.results.length} (skipped: ${skipped.length}, baselined disagreements: ${diff.baselined.length})`,
    "",
    "| Classification | Count |",
    "| --- | ---: |",
    `| Agree (SKJS accept, TScert verified) | ${counts["agree-accept"] || 0} |`,
    `| Agree (SKJS reject, TScert unverified) | ${counts["agree-reject"] || 0} |`,
    `| **Soundness-audit candidate** (SKJS accept, TScert unverified) | ${counts["soundness-audit-candidate"] || 0} |`,
    `| **Over-strict / model-gap candidate** (SKJS reject, TScert verified) | ${counts["over-strict-or-model-gap"] || 0} |`,
    `| Unsupported (out of TScert fragment) | ${counts.unsupported || 0} |`,
    `| Inconclusive (timeout / tool error) | ${counts.inconclusive || 0} |`,
    "",
  ];

  if (diff.newCandidates.length > 0) {
    lines.push(
      `### Unbaselined Triage Candidates (${diff.newCandidates.length})`,
      "",
    );
    const cards = diff.newCandidates.slice(0, MAX_CANDIDATE_CARDS);
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      const link = formatFileLink(c.file, c.location, repoBlobUrl);
      lines.push(`#### ${i + 1}. ${link} (\`${c.classification}\`)`, "");
      lines.push(`- **SKJS:** ${formatSkjsAnswer(c, repoBlobUrl)}`);
      lines.push(`- **TScert:** ${formatTscertAnswer(c)}`);
      if (c.location && c.location.snippet) {
        lines.push("", "```ts");
        lines.push(`// ${c.file} (${c.location.label})`);
        lines.push(c.location.snippet);
        lines.push("```");
      }
      lines.push("");
    }
    const overflow = diff.newCandidates.slice(MAX_CANDIDATE_CARDS);
    if (overflow.length > 0) {
      lines.push(
        `#### Remaining Unbaselined Candidates (${overflow.length})`,
        "",
      );
      lines.push(
        "| Location | SKJS | TScert | Classification | TScert Detail |",
      );
      lines.push("| --- | --- | --- | --- | --- |");
      for (const c of overflow) {
        const link = formatFileLink(c.file, c.location, repoBlobUrl);
        const detail = (c.detail || "")
          .replace(/\s+/g, " ")
          .replace(/\|/g, "\\|")
          .slice(0, 140);
        lines.push(
          `| ${link} | \`${c.skjs}\` | \`${c.tscertStatus}\` | \`${c.classification}\` | ${detail} |`,
        );
      }
      lines.push("");
    }
  }

  if (diff.baselined.length > 0) {
    lines.push(`### Baselined Disagreements (${diff.baselined.length})`, "");
    lines.push("| Location | SKJS | TScert | Category | Reason |");
    lines.push("| --- | --- | --- | --- | --- |");
    for (const b of diff.baselined) {
      const link = formatFileLink(b.file, b.location, repoBlobUrl);
      const reason = (b.baseline.reason || "")
        .replace(/\s+/g, " ")
        .replace(/\|/g, "\\|");
      lines.push(
        `| ${link} | \`${b.skjs}\` | \`${b.tscertStatus}\` | \`${b.baseline.category}\` | ${reason} |`,
      );
    }
    lines.push("");
  }

  if (diff.stale.length > 0) {
    lines.push("### Stale Baseline Entries", "");
    for (const s of diff.stale) {
      const actualDesc = s.actual
        ? `${s.actual.skjs} / ${s.actual.tscertStatus}`
        : "not checked";
      lines.push(
        `- \`${s.file}\`: baseline expected \`${s.expected.skjs} / ${s.expected.tscert}\`, observed \`${actualDesc}\``,
      );
    }
    lines.push("");
  }

  const topReasons = summarizeTopReasons(report.results);
  if (topReasons.length > 0) {
    lines.push("### Top Unsupported / Inconclusive Reasons", "");
    lines.push("| Count | Classification | Reason |");
    lines.push("| ---: | --- | --- |");
    for (const item of topReasons) {
      lines.push(
        `| ${item.count} | \`${item.classification}\` | ${item.reason} |`,
      );
    }
    lines.push("");
  }

  return lines.join("\n");
}

function collectTsFiles(targets: readonly string[], cwd: string): string[] {
  const files: string[] = [];
  function walk(absPath: string): void {
    const stat = fs.statSync(absPath);
    if (stat.isFile()) {
      if (absPath.endsWith(".ts")) {
        files.push(path.relative(cwd, absPath).split(path.sep).join("/"));
      }
      return;
    }
    if (!stat.isDirectory()) return;
    const entries = fs.readdirSync(absPath, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name === "node_modules" || entry.name === ".git") continue;
      walk(path.join(absPath, entry.name));
    }
  }
  for (const target of targets) {
    const resolved = path.resolve(cwd, target);
    if (!fs.existsSync(resolved)) {
      throw new Error(`Target path does not exist: ${target}`);
    }
    walk(resolved);
  }
  return [...new Set(files)].sort();
}

function requireNextArg(
  argv: readonly string[],
  index: number,
  flag: string,
): string {
  const value = argv[index];
  if (value === undefined) {
    throw new Error(`Missing value for ${flag}`);
  }
  return value;
}

function parseArgs(argv: readonly string[]): CliOptions {
  const opts: CliOptions = {
    targets: [],
    tscertBin: null,
    project: null,
    baseline: null,
    repoBlobUrl: null,
    writeJson: null,
    writeMarkdown: null,
    stepLimit: DEFAULT_STEP_LIMIT,
    batchSize: DEFAULT_BATCH_SIZE,
    selftest: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--selftest") {
      opts.selftest = true;
    } else if (arg === "-h" || arg === "--help") {
      opts.help = true;
    } else if (arg === "--tscert-bin") {
      opts.tscertBin = requireNextArg(argv, ++i, "--tscert-bin");
    } else if (arg === "--project") {
      opts.project = requireNextArg(argv, ++i, "--project");
    } else if (arg === "--baseline") {
      opts.baseline = requireNextArg(argv, ++i, "--baseline");
    } else if (arg === "--repo-blob-url") {
      opts.repoBlobUrl = requireNextArg(argv, ++i, "--repo-blob-url");
    } else if (arg === "--write-json") {
      opts.writeJson = requireNextArg(argv, ++i, "--write-json");
    } else if (arg === "--write-markdown") {
      opts.writeMarkdown = requireNextArg(argv, ++i, "--write-markdown");
    } else if (arg === "--step-limit") {
      opts.stepLimit = Number(requireNextArg(argv, ++i, "--step-limit"));
      if (!Number.isFinite(opts.stepLimit) || opts.stepLimit <= 0) {
        throw new Error("--step-limit must be a positive number");
      }
    } else if (arg === "--batch-size") {
      opts.batchSize = Number(requireNextArg(argv, ++i, "--batch-size"));
      if (!Number.isInteger(opts.batchSize) || opts.batchSize <= 0) {
        throw new Error("--batch-size must be a positive integer");
      }
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      opts.targets.push(arg);
    }
  }

  if (opts.targets.length === 0) {
    opts.targets = [...DEFAULT_TARGETS];
  }
  return opts;
}

function resolveTscertBin(explicitBin: string | null, cwd: string): string {
  if (explicitBin) return explicitBin;
  const launcher = path.resolve(cwd, "devtools/tscert.sh");
  const res = spawnSync(launcher, ["--print-bin"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
  if (res.status !== 0) {
    throw new Error(
      `devtools/tscert.sh --print-bin failed (exit ${res.status})`,
    );
  }
  const bin = res.stdout.trim();
  if (!bin) {
    throw new Error("devtools/tscert.sh --print-bin returned empty path");
  }
  return bin;
}

export function truncateDetail(
  detail: string,
  maxChars = MAX_DETAIL_CHARS,
): string {
  if (!detail || detail.length <= maxChars) return detail || "";
  return detail.slice(0, maxChars) + "… [truncated]";
}

export function isSafeArtifactDir(
  artifactPath: unknown,
  tmpRoot = os.tmpdir(),
): artifactPath is string {
  if (typeof artifactPath !== "string" || !artifactPath) return false;
  const resolvedTmp = path.resolve(tmpRoot);
  const resolved = path.resolve(artifactPath);
  const rel = path.relative(resolvedTmp, resolved);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) return false;
  const parts = rel.split(path.sep);
  return parts.some((p) => p.startsWith("tscert-runs-"));
}

function cleanupArtifacts(records: readonly TscertRecord[]): void {
  const parents = new Set<string>();
  for (const rec of records) {
    if (!rec || !isSafeArtifactDir(rec.artifacts)) continue;
    try {
      fs.rmSync(rec.artifacts, { recursive: true, force: true });
      const parent = path.dirname(rec.artifacts);
      if (
        path.basename(parent).startsWith("tscert-runs-") &&
        isSafeArtifactDir(parent)
      ) {
        parents.add(parent);
      }
    } catch {
      // Best-effort temp cleanup.
    }
  }
  for (const parent of parents) {
    try {
      if (fs.existsSync(parent) && fs.readdirSync(parent).length === 0) {
        fs.rmdirSync(parent);
      }
    } catch {
      // Ignore non-empty or already-removed parent dirs.
    }
  }
}

export function buildBatchArgs(
  files: readonly string[],
  projectPath: string | null,
): string[] {
  const args = ["--batch", ...files];
  if (projectPath) {
    args.push("--project", projectPath);
  }
  return args;
}

function runBatch(
  tscertBin: string,
  files: readonly string[],
  projectPath: string | null,
  stepLimit: number,
  cwd: string,
): BatchRunResult {
  const args = buildBatchArgs(files, projectPath);
  const env = {
    ...process.env,
    TSCERT_STEP_LIMIT: String(stepLimit),
    TSCERT_UNIT_JOBS: process.env.TSCERT_UNIT_JOBS || "1",
  };
  const timeoutMs = Math.max(stepLimit * files.length * 1000 + 60_000, 120_000);
  const res = spawnSync(tscertBin, args, {
    cwd,
    env,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    timeout: timeoutMs,
  });
  const records = parseBatchOutput(res.stdout || "");
  cleanupArtifacts(records);
  const bySource = new Map<string, TscertRecord>();
  for (const rec of records) {
    if (typeof rec.source === "string") {
      bySource.set(rec.source.split(path.sep).join("/"), rec);
    }
  }
  const errCode =
    res.error && "code" in res.error
      ? (res.error as { code?: unknown }).code
      : undefined;
  const timedOut = errCode === "ETIMEDOUT";
  return {
    bySource,
    stderr: (res.stderr || "").trim(),
    exitCode: res.status,
    signal: res.signal || null,
    timedOut,
  };
}

function runSelftest(): void {
  // Filtering
  assert.equal(
    shouldSkipFile("foo.d.ts", "export const x: number;"),
    "declaration-file",
  );
  assert.equal(
    shouldSkipFile("foo-prettier-ignore.ts", "const x = ;"),
    "parse-error-fixture",
  );
  assert.equal(shouldSkipFile("a.ts", "__SKJS_show(x);"), "skjs-intrinsic");
  assert.equal(
    shouldSkipFile("a.ts", "__SKJS_show_expanded(x);"),
    "skjs-intrinsic",
  );
  assert.equal(
    shouldSkipFile(
      "a.ts",
      "export function f(x: number): number { return x; }",
    ),
    null,
  );
  assert.equal(
    shouldSkipFile(
      "a.ts",
      "export function f(x: number): number { return x; }",
      { "a.ts": "combinatorial stress test" },
    ),
    "baseline-skip",
  );

  // Annotation inference
  assert.equal(inferSkjsVerdict("function f(): void {}"), "accept");
  assert.equal(
    inferSkjsVerdict("// @skjs-expect-error bad\nconst x: number = 'a';"),
    "reject",
  );
  assert.equal(
    inferSkjsVerdict("  // @ts-expect-error bad\nconst x: number = 'a';"),
    "reject",
  );
  assert.equal(
    inferSkjsVerdict("// @skjs-expect-warning warn\nconst x = 1;"),
    "accept",
  );
  assert.equal(
    inferSkjsVerdict("// @skjs-expect-error-line2 detail\nconst x = 1;"),
    "accept",
  );

  // Detail truncation & safe temp artifact path guard
  assert.equal(truncateDetail("short", 10), "short");
  assert.equal(truncateDetail("abcdefghijk", 5), "abcde… [truncated]");
  assert.equal(
    isSafeArtifactDir("/tmp/tscert-runs-abc/pipeline-123", "/tmp"),
    true,
  );
  assert.equal(isSafeArtifactDir("/tmp/other-dir/pipeline-123", "/tmp"), false);
  assert.equal(isSafeArtifactDir("/etc/passwd", "/tmp"), false);
  assert.equal(isSafeArtifactDir("", "/tmp"), false);

  // Batch CLI arguments (omit --project for standalone files so TScert uses
  // its built-in per-file strict snapshot rather than an empty temp tsconfig).
  assert.deepEqual(buildBatchArgs(["a.ts", "b.ts"], null), [
    "--batch",
    "a.ts",
    "b.ts",
  ]);
  assert.deepEqual(buildBatchArgs(["a.ts"], "tsconfig.json"), [
    "--batch",
    "a.ts",
    "--project",
    "tsconfig.json",
  ]);

  // Batch output parsing
  const parsed = parseBatchOutput(
    [
      "non-json log line",
      JSON.stringify({
        source: "a.ts",
        status: "verified",
        phase: "check",
        units: [{ status: "verified" }],
      }),
      JSON.stringify({
        source: "b.ts",
        status: "unverified",
        phase: "search",
        detail: "proof failed",
      }),
    ].join("\n"),
  );
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].status, "verified");
  assert.deepEqual(summarizeUnits(parsed[0].units), {
    verified: 1,
    unverified: 0,
    unsupported: 0,
    exhausted: 0,
    error: 0,
  });

  // Classification matrix
  assert.equal(
    classifyResult("accept", { status: "verified", phase: "check" }),
    "agree-accept",
  );
  assert.equal(
    classifyResult("reject", { status: "unverified", phase: "search" }),
    "agree-reject",
  );
  assert.equal(
    classifyResult("accept", { status: "unverified", phase: "search" }),
    "soundness-audit-candidate",
  );
  assert.equal(
    classifyResult("reject", { status: "verified", phase: "check" }),
    "over-strict-or-model-gap",
  );
  assert.equal(
    classifyResult("accept", { status: "unsupported", phase: "source" }),
    "unsupported",
  );
  assert.equal(
    classifyResult("accept", { status: "exhausted", phase: "search" }),
    "inconclusive",
  );
  assert.equal(
    classifyResult("accept", { status: "error", phase: "source" }),
    "inconclusive",
  );

  // Baseline diffing
  const results: FileResult[] = [
    {
      file: "a.ts",
      skjs: "accept",
      tscertStatus: "unverified",
      phase: "search",
      classification: "soundness-audit-candidate",
      detail: "missing @requires",
      units: null,
    },
    {
      file: "b.ts",
      skjs: "accept",
      tscertStatus: "unverified",
      phase: "search",
      classification: "soundness-audit-candidate",
      detail: "new candidate",
      units: null,
    },
    {
      file: "c.ts",
      skjs: "accept",
      tscertStatus: "verified",
      phase: "check",
      classification: "agree-accept",
      detail: "",
      units: null,
    },
  ];
  const baseline: BaselineManifest = {
    tscert_version: "1.1.0",
    entries: {
      "a.ts": {
        skjs: "accept",
        tscert: "unverified",
        category: "tscert-requires-annotation",
        reason: "safe",
      },
      "c.ts": {
        skjs: "accept",
        tscert: "unverified",
        category: "tscert-requires-annotation",
        reason: "now verified",
      },
    },
  };
  const diff = diffBaseline(results, baseline);
  assert.equal(diff.baselined.length, 1);
  assert.equal(diff.baselined[0].file, "a.ts");
  assert.equal(diff.newCandidates.length, 1);
  assert.equal(diff.newCandidates[0].file, "b.ts");
  assert.equal(diff.stale.length, 1);
  assert.equal(diff.stale[0].file, "c.ts");

  // Scoped stale checks: baseline entries outside audited targets are not stale
  const scopedBaseline: BaselineManifest = {
    tscert_version: "1.1.0",
    entries: {
      "examples/src/deck.ts": {
        skjs: "accept",
        tscert: "unverified",
        category: "different-sound-discipline",
        reason: "ok",
      },
      "tests/expect-error/missing.ts": {
        skjs: "accept",
        tscert: "unverified",
        category: "different-sound-discipline",
        reason: "ok",
      },
    },
  };
  const scopedDiff = diffBaseline([], scopedBaseline, ["tests/expect-error"]);
  assert.equal(scopedDiff.stale.length, 1);
  assert.equal(scopedDiff.stale[0].file, "tests/expect-error/missing.ts");

  // Reason normalization & top-reason grouping
  assert.equal(
    normalizeReason(
      "gate: TypeScript did not load /home/runner/work/skjs/examples/src/a.ts (line 8, col 3)",
    ),
    "gate: TypeScript did not load <file> (line <n>, col <n>)",
  );
  const topReasons = summarizeTopReasons([
    {
      classification: "unsupported",
      detail: "gate: TypeScript did not load /a/b.ts (line 1, col 2)",
    },
    {
      classification: "unsupported",
      detail: "gate: TypeScript did not load /a/c.ts (line 9, col 4)",
    },
    {
      classification: "inconclusive",
      detail: "timeout after 30s",
    },
    {
      classification: "agree-accept",
      detail: "ignored",
    },
  ]);
  assert.equal(topReasons.length, 2);
  assert.equal(topReasons[0].count, 2);
  assert.equal(topReasons[0].classification, "unsupported");

  // Source location, SKJS annotation extraction, and GitHub blob links
  const sampleSrc = [
    "function f(xs: string[]): string {",
    "  // @skjs-expect-error bad return",
    "  return xs[0];",
    "}",
  ].join("\n");
  const anns = extractSkjsAnnotations(sampleSrc);
  assert.equal(anns.length, 1);
  assert.deepEqual(anns[0], {
    line: 2,
    kind: "skjs-expect-error",
    message: "bad return",
  });
  const spanStart = sampleSrc.indexOf("xs[0]");
  const loc = extractTscertLocation(
    sampleSrc,
    `reject: source expression obligation at [${spanStart},${spanStart + 5}): failed`,
  );
  assert.ok(loc !== null);
  assert.equal(loc.startLine, 3);
  assert.equal(loc.endLine, 3);
  assert.ok(loc.snippet.includes("> 3 |   return xs[0];"));
  assert.equal(
    formatFileLink(
      "examples/src/deck.ts",
      { startLine: 42, endLine: 42 },
      "https://github.com/SkipLabs/skjs/blob/abc123",
    ),
    "[`examples/src/deck.ts:42`](https://github.com/SkipLabs/skjs/blob/abc123/examples/src/deck.ts#L42)",
  );
  assert.equal(
    formatFileLink(
      "examples/src/deck.ts",
      { startLine: 42, endLine: 44 },
      null,
    ),
    "`examples/src/deck.ts:42-44`",
  );

  // Markdown rendering
  const md = renderMarkdownReport({
    repoBlobUrl: "https://github.com/SkipLabs/skjs/blob/abc123",
    targets: ["examples/src"],
    results: [
      ...results,
      {
        file: "d.ts",
        skjs: "accept",
        tscertStatus: "unsupported",
        phase: "source",
        classification: "unsupported",
        detail:
          "gate: top-level statement outside the fragment (ExportDeclaration) (line 10, col 1)",
        units: null,
      },
    ],
    skipped: [],
    counts: {
      "soundness-audit-candidate": 2,
      "agree-accept": 1,
      unsupported: 1,
    },
    diff: {
      ...diff,
      newCandidates: [
        {
          ...diff.newCandidates[0],
          location: loc,
        },
      ],
    },
  });
  assert.ok(md.includes("TScert Advisory Audit Summary"));
  assert.ok(
    md.includes(
      "[`b.ts:3`](https://github.com/SkipLabs/skjs/blob/abc123/b.ts#L3)",
    ),
  );
  assert.ok(md.includes("- **SKJS:** `accept`"));
  assert.ok(md.includes("- **TScert:** `unverified`"));
  assert.ok(md.includes("> 3 |   return xs[0];"));
  assert.ok(md.includes("Baselined Disagreements (1)"));
  assert.ok(md.includes("Stale Baseline Entries"));
  assert.ok(md.includes("Top Unsupported / Inconclusive Reasons"));

  console.log("devtools/run-tscert.ts: selftest passed");
}

function main(): void {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(
      [
        "Usage: devtools/run-tscert.ts [options] [paths...]",
        "",
        "Options:",
        "  --tscert-bin <path>      Explicit tscert binary (default: devtools/tscert.sh --print-bin)",
        "  --project <path>         Optional tsconfig.json or project dir (omit for standalone files)",
        "  --baseline <path>        Optional baseline JSON manifest",
        "  --repo-blob-url <url>    Base GitHub blob URL for clickable line links",
        "  --write-json <path>      Write full JSON report to path",
        "  --write-markdown <path>  Write Markdown summary to path",
        `  --step-limit <sec>       TSCERT_STEP_LIMIT per stage (default: ${DEFAULT_STEP_LIMIT})`,
        `  --batch-size <n>         Files per tscert --batch call (default: ${DEFAULT_BATCH_SIZE})`,
        "  --selftest               Run built-in unit tests and exit",
      ].join("\n"),
    );
    return;
  }

  if (opts.selftest) {
    runSelftest();
    return;
  }

  const cwd = process.cwd();
  let baseline: BaselineManifest | null = null;
  if (opts.baseline) {
    baseline = JSON.parse(
      fs.readFileSync(path.resolve(cwd, opts.baseline), "utf8"),
    ) as BaselineManifest;
  }

  const allFiles = collectTsFiles(opts.targets, cwd);
  const eligible: Array<{
    file: string;
    content: string;
    skjs: SkjsVerdict;
    skjsAnnotations: SkjsAnnotation[];
  }> = [];
  const skipped: SkippedFile[] = [];

  for (const relPath of allFiles) {
    const content = fs.readFileSync(path.resolve(cwd, relPath), "utf8");
    const reason = shouldSkipFile(relPath, content, baseline?.skip);
    if (reason) {
      const detail =
        reason === "baseline-skip" ? baseline?.skip?.[relPath] : undefined;
      skipped.push(
        detail ? { file: relPath, reason, detail } : { file: relPath, reason },
      );
    } else {
      const skjsAnnotations = extractSkjsAnnotations(content);
      eligible.push({
        file: relPath,
        content,
        skjs: skjsAnnotations.length > 0 ? "reject" : inferSkjsVerdict(content),
        skjsAnnotations,
      });
    }
  }

  // When --project is omitted, TScert creates its own isolated per-file strict
  // snapshot tsconfig (`strict: true, target: "es2022"`). Passing an empty
  // temp tsconfig in os.tmpdir() causes TypeScript to load zero repo files.
  const projectPath = opts.project;
  const tscertBin = resolveTscertBin(opts.tscertBin, cwd);
  const results: FileResult[] = [];
  const totalBatches = Math.ceil(eligible.length / opts.batchSize);

  for (let i = 0; i < eligible.length; i += opts.batchSize) {
    const batchNum = Math.floor(i / opts.batchSize) + 1;
    const chunk = eligible.slice(i, i + opts.batchSize);
    const t0 = Date.now();
    const batchRes = runBatch(
      tscertBin,
      chunk.map((c) => c.file),
      projectPath,
      opts.stepLimit,
      cwd,
    );
    const { bySource } = batchRes;

    // If a multi-file batch terminated early (e.g., timeout or OOM signal),
    // isolate remaining files one-by-one so one bad file doesn't drop the rest.
    const missing = chunk.filter((item) => !bySource.has(item.file));
    if (missing.length > 0 && chunk.length > 1) {
      console.error(
        `[batch ${batchNum}/${totalBatches}] ${missing.length}/${chunk.length} files missing` +
          (batchRes.signal ? ` (signal ${batchRes.signal})` : "") +
          (batchRes.timedOut ? " (timed out)" : "") +
          "; retrying individually",
      );
      for (const item of missing) {
        const single = runBatch(
          tscertBin,
          [item.file],
          projectPath,
          opts.stepLimit,
          cwd,
        );
        const rec = single.bySource.get(item.file);
        if (rec) {
          bySource.set(item.file, rec);
        } else {
          const reason = single.timedOut
            ? `tscert timed out after ${opts.stepLimit}s`
            : single.signal
              ? `tscert terminated by signal ${single.signal}`
              : "no verdict returned by tscert";
          bySource.set(item.file, {
            status: "error",
            phase: "check",
            detail: reason,
          });
        }
      }
    }

    const elapsedSec = ((Date.now() - t0) / 1000).toFixed(1);
    console.error(
      `[batch ${batchNum}/${totalBatches}] checked ${chunk.length} files in ${elapsedSec}s`,
    );

    for (const item of chunk) {
      const rec = bySource.get(item.file) || null;
      const classification = classifyResult(item.skjs, rec);
      const rawDetail = rec
        ? rec.detail || ""
        : "no verdict returned by tscert";
      const location = extractCandidateLocation(
        item.content,
        classification,
        rawDetail,
        item.skjsAnnotations,
      );
      results.push({
        file: item.file,
        skjs: item.skjs,
        skjsAnnotations: item.skjsAnnotations,
        tscertStatus: rec ? rec.status : "error",
        phase: rec ? rec.phase || null : null,
        classification,
        detail: truncateDetail(rawDetail),
        units: rec ? summarizeUnits(rec.units) : null,
        location,
      });
    }
  }

  const counts: Partial<Record<Classification, number>> = {};
  for (const r of results) {
    counts[r.classification] = (counts[r.classification] || 0) + 1;
  }

  const diff = diffBaseline(results, baseline, opts.targets);

  const report: AuditReport = {
    generatedAt: new Date().toISOString(),
    repoBlobUrl: opts.repoBlobUrl,
    targets: opts.targets,
    counts,
    skipped,
    diff,
    results,
  };

  const markdown = renderMarkdownReport(report);
  if (opts.writeJson) {
    fs.mkdirSync(path.dirname(path.resolve(cwd, opts.writeJson)), {
      recursive: true,
    });
    fs.writeFileSync(
      path.resolve(cwd, opts.writeJson),
      JSON.stringify(report, null, 2) + "\n",
    );
  }
  if (opts.writeMarkdown) {
    fs.mkdirSync(path.dirname(path.resolve(cwd, opts.writeMarkdown)), {
      recursive: true,
    });
    fs.writeFileSync(path.resolve(cwd, opts.writeMarkdown), markdown + "\n");
  }

  console.log(markdown);
}

main();
