#!/usr/bin/env node
/**
 * scripts/blind-ab-eval.mjs — CLI runner for Impulse's fail-closed Blind A/B Multimodal Quality Gate (Apache-2.0)
 *
 * Usage:
 *   node scripts/blind-ab-eval.mjs --golden <dir> --candidate <dir> --out <dir> [--title "..."] [--mp4] [--judge claude|none] [--model sonnet|opus] [--seed 42]
 */
import path from "node:path";
import { runBlindAbEvaluation } from "../src/eval-gate.mjs";

function argVal(flag, fallback = null) {
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === flag) return argv[i + 1] ?? fallback;
    if (argv[i].startsWith(`${flag}=`)) return argv[i].slice(flag.length + 1);
  }
  return fallback;
}
const hasFlag = (f) => process.argv.includes(f);

const goldenDir = argVal("--golden");
const candidateDir = argVal("--candidate");
const outDir = argVal("--out", "./dist/blind_ab_eval");
if (!goldenDir || !candidateDir) {
  console.error("Usage: node scripts/blind-ab-eval.mjs --golden <dir> --candidate <dir> --out <dir> [--title ...] [--mp4] [--judge claude|none]");
  process.exit(1);
}

const report = await runBlindAbEvaluation({
  goldenDir: path.resolve(goldenDir),
  candidateDir: path.resolve(candidateDir),
  outDir: path.resolve(outDir),
  topicTitle: argVal("--title", path.basename(goldenDir)),
  renderMp4: hasFlag("--mp4"),
  judgeMode: argVal("--judge", "claude"),
  judgeModel: argVal("--model", "sonnet"),
  seed: argVal("--seed", null),
});

console.log(JSON.stringify({
  goldenSlot: report.golden.slot,
  candidateSlot: report.candidate.slot,
  goldenMetrics: report.golden.craftMetrics,
  candidateMetrics: report.candidate.craftMetrics,
  goldenQa: report.golden.qa,
  candidateQa: report.candidate.qa,
  judgeSec: report.judgeSec,
  verdict: report.verdict,
}, null, 2));

if (report.verdict && !report.verdict.candidatePassed) {
  process.exitCode = 1;
}
