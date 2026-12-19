#!/usr/bin/env node
/**
 * scripts/blind-ab-eval.mjs — CLI runner for Impulse's 5-Gate Blind A/B Multimodal Quality Gate (Apache-2.0)
 *
 * Usage:
 *   node scripts/blind-ab-eval.mjs --golden <dir> --candidate <dir> --out <dir> [options]
 *   node scripts/blind-ab-eval.mjs --score-existing <evalDir> --video-verdict-json <verdict.json>
 *
 * Options:
 *   --title <text>                 Topic title shown to anonymized judges
 *   --mp4                          Render 720p MP4 previews (or copy via --reuse-golden-mp4 / --reuse-candidate-mp4)
 *   --reuse-golden-mp4 <path>      Reuse an existing Golden 720p MP4 without re-rendering
 *   --reuse-candidate-mp4 <path>   Reuse an existing Candidate 720p MP4 without re-rendering
 *   --judge claude|none            4-beat Visual+Storyline judge (default: claude)
 *   --model sonnet|opus            Model for Claude Visual+Storyline judge (default: sonnet)
 *   --video-judge none|external|gemini-api|gemini-cli   MP4 Video+Audio blind judge (default: none)
 *   --video-model <id>             Model override for gemini-api / gemini-cli video judge
 *   --seed <val>                   Deterministic A/B slot randomization seed
 */
import fs from "node:fs/promises";
import path from "node:path";
import { runBlindAbEvaluation, finalizeBlindAbWithVideoVerdict } from "../src/eval-gate.mjs";

function argVal(flag, fallback = null) {
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === flag) return argv[i + 1] ?? fallback;
    if (argv[i].startsWith(`${flag}=`)) return argv[i].slice(flag.length + 1);
  }
  return fallback;
}
const hasFlag = (f) => process.argv.includes(f);

const scoreExistingDir = argVal("--score-existing");
const videoVerdictJsonPath = argVal("--video-verdict-json");

if (scoreExistingDir && videoVerdictJsonPath) {
  const raw = await fs.readFile(path.resolve(videoVerdictJsonPath), "utf8");
  const report = await finalizeBlindAbWithVideoVerdict(path.resolve(scoreExistingDir), raw);
  console.log(JSON.stringify({
    goldenSlot: report.golden.slot,
    candidateSlot: report.candidate.slot,
    gates: report.verdict?.gates,
    verdict: report.verdict,
  }, null, 2));
  if (report.verdict && !report.verdict.candidatePassed) process.exitCode = 1;
  process.exit();
}

const goldenDir = argVal("--golden");
const candidateDir = argVal("--candidate");
const outDir = argVal("--out", "./dist/blind_ab_eval");
if (!goldenDir || !candidateDir) {
  console.error("Usage: node scripts/blind-ab-eval.mjs --golden <dir> --candidate <dir> --out <dir> [--mp4] [--judge claude|none] [--video-judge none|external|gemini-api|gemini-cli]");
  process.exit(1);
}

const report = await runBlindAbEvaluation({
  goldenDir: path.resolve(goldenDir),
  candidateDir: path.resolve(candidateDir),
  outDir: path.resolve(outDir),
  topicTitle: argVal("--title", path.basename(goldenDir)),
  renderMp4: hasFlag("--mp4"),
  reuseGoldenMp4: argVal("--reuse-golden-mp4", null),
  reuseCandidateMp4: argVal("--reuse-candidate-mp4", null),
  judgeMode: argVal("--judge", "claude"),
  judgeModel: argVal("--model", "sonnet"),
  videoJudgeMode: argVal("--video-judge", "none"),
  videoJudgeModel: argVal("--video-model", null),
  seed: argVal("--seed", null),
});

const evaluationStatus = !report.verdict
  ? "not_evaluated"
  : report.verdict.pendingVideoVerdict
    ? "pending_video_verdict"
    : report.verdict.candidatePassed
      ? "passed"
      : "rejected";

console.log(JSON.stringify({
  evaluationStatus,
  goldenSlot: report.golden.slot,
  candidateSlot: report.candidate.slot,
  goldenCraft: report.golden.craftMetrics,
  candidateCraft: report.candidate.craftMetrics,
  goldenAudioStory: report.golden.audioStoryMetrics,
  candidateAudioStory: report.candidate.audioStoryMetrics,
  goldenQa: report.golden.qa,
  candidateQa: report.candidate.qa,
  judgeSec: report.judgeSec,
  videoJudgeSec: report.videoJudgeSec,
  mp4JudgePromptPath: report.mp4JudgePromptPath,
  verdict: report.verdict,
}, null, 2));

if (!report.verdict || report.verdict.pendingVideoVerdict) {
  process.exitCode = 2;
} else if (!report.verdict.candidatePassed) {
  process.exitCode = 1;
}
