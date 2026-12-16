#!/usr/bin/env node
/**
 * scripts/release-preflight.mjs — Zero-Dependency Automated OSS Release Preflight (Apache-2.0)
 *
 * Verifies every public-launch invariant before publishing to GitHub or npm:
 *   1. Canonical unmodified Apache-2.0 LICENSE (exact SHA-256) + root NOTICE + package.json metadata (Node >=22)
 *   2. SECURITY.md lists current package.json major.minor.x version as supported
 *   3. Every package.json `exports` subpath (except `./package.json`) declares both `types` and `default`, and all targets exist on disk
 *   4. Workspace-local `AGENTS.md` is gitignored and untracked
 *   5. Zero hardcoded personal filesystem paths or local developer handles in public OSS files (including .github/, test/, site/index.html, site/demos/<demo>/*.html)
 *   6. Zero third-party creator IP references via `assertReferenceFree` (src/themes.mjs)
 *   7. Zero non-public model IDs in public docs, skills/, examples/, src/, test/, bin/, and site/index.html
 *   8. Clean `npm pack --dry-run --json` tarball (includes NOTICE & all declared types/*.d.ts, excludes examples/domains/, dist/, site/, .github/, .env)
 */
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { assertReferenceFree, FORBIDDEN_REFERENCE_TERMS } from "../src/themes.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const PUBLIC_SCAN_DIRS = ["bin", "src", "types", "skills", "examples", "scripts", ".github", "test"];
const PUBLIC_SCAN_FILES = [
  "README.md",
  "CONTRIBUTING.md",
  "CHANGELOG.md",
  "SECURITY.md",
  "CODE_OF_CONDUCT.md",
  "NOTICE",
  "package.json",
];
const IP_HYGIENE_FILES = [
  "README.md",
  "CONTRIBUTING.md",
  "CHANGELOG.md",
  "SECURITY.md",
  "CODE_OF_CONDUCT.md",
  "NOTICE",
  "skills/impulse-pharos-video/SKILL.md",
  "package.json",
];
const PUBLIC_MODEL_SCAN_FILES = [
  "README.md",
  "CONTRIBUTING.md",
  "CHANGELOG.md",
  "SECURITY.md",
  "site/index.html",
  "site/docs/index.html",
];
const PUBLIC_MODEL_SCAN_DIRS = ["skills", "examples", "src", "test", "bin", "types", "scripts", "site"];

const CANONICAL_APACHE2_SHA256 = "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30";

const CANONICAL_APACHE_PHRASES = [
  "changed the files",
  "acceptance of support, warranty, indemnity",
  "reproducing the content of the NOTICE file",
  "APPENDIX: How to apply the Apache License to your work.",
];

const NON_PUBLIC_MODEL_RULES = [
  { label: "gpt-6.3-astra", re: /\bgpt-6\.3-astra\b/i },
  { label: "gpt-5.5", re: /\bgpt-5\.5\b/i },
  { label: "opus 5.5", re: /\bopus\s+5\.5\b/i },
];

const BINARY_EXTENSIONS = new Set([
  ".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif", ".ico",
  ".mp3", ".wav", ".m4a", ".ogg", ".mp4", ".webm",
  ".pdf", ".pptx", ".zip", ".tgz", ".gz",
  ".woff", ".woff2", ".ttf", ".otf",
]);

const GENERIC_SYSTEM_USERS = new Set([
  "runner", "runneradmin", "ubuntu", "debian", "root", "admin",
  "user", "node", "github", "actions", "vscode", "codespace",
  "circleci", "travis", "jenkins", "build", "builder", "staff",
  "guest", "nobody", "daemon", "default", "workspace",
]);

const MAX_TARBALL_BYTES = 3.5 * 1024 * 1024;
const CANONICAL_PLACEHOLDER_ORG = "https://github.com/impulse-video/impulse";

function rel(filePath) {
  return path.relative(ROOT, filePath).split(path.sep).join("/");
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function collectExportTargets(node, acc = []) {
  if (typeof node === "string") {
    acc.push(node);
  } else if (node && typeof node === "object") {
    for (const val of Object.values(node)) {
      collectExportTargets(val, acc);
    }
  }
  return acc;
}

function walkTextFiles(dirPath, out = []) {
  if (!fs.existsSync(dirPath)) return out;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const ent of entries) {
    if (ent.name === "node_modules" || ent.name === ".git" || ent.name === "dist" || ent.name === "site") {
      continue;
    }
    const full = path.join(dirPath, ent.name);
    if (ent.isDirectory()) {
      walkTextFiles(full, out);
    } else if (ent.isFile()) {
      const ext = path.extname(ent.name).toLowerCase();
      if (!BINARY_EXTENSIONS.has(ext)) {
        out.push(full);
      }
    }
  }
  return out;
}

function collectSiteHtmlFiles() {
  const out = [];
  const siteIndex = path.join(ROOT, "site", "index.html");
  if (fs.existsSync(siteIndex)) out.push(siteIndex);
  const docsIndex = path.join(ROOT, "site", "docs", "index.html");
  if (fs.existsSync(docsIndex)) out.push(docsIndex);
  const demosRoot = path.join(ROOT, "site", "demos");
  if (fs.existsSync(demosRoot)) {
    for (const ent of fs.readdirSync(demosRoot, { withFileTypes: true })) {
      if (!ent.isDirectory()) continue;
      const demoDir = path.join(demosRoot, ent.name);
      for (const fileEnt of fs.readdirSync(demoDir, { withFileTypes: true })) {
        if (fileEnt.isFile() && fileEnt.name.toLowerCase().endsWith(".html")) {
          out.push(path.join(demoDir, fileEnt.name));
        }
      }
    }
  }
  return out;
}

function buildPersonalLeakRules() {
  // Construct absolute home-path matchers dynamically so this script itself never embeds literal path prefixes.
  // Require a username segment after the home root so defensive guard strings checking the bare prefix
  // do not trigger false positives while real user home directory paths are caught.
  const unixHomeRe = new RegExp("\\/(?:Us" + "ers|ho" + "me)\\/[A-Za-z0-9._-]+", "i");
  const winHomeRe = new RegExp("[A-Za-z]:\\\\Us" + "ers\\\\[A-Za-z0-9._-]+", "i");
  const rules = [
    { label: "hardcoded Unix home path", re: unixHomeRe },
    { label: "hardcoded Windows home path", re: winHomeRe },
  ];

  // Dynamically derive non-generic local developer handle tokens from the host OS profile
  // plus any caller-specified IMPULSE_DISALLOWED_TERMS (comma-separated).
  const candidateTokens = new Set();
  const addUserCandidate = (raw) => {
    const clean = String(raw || "").trim().toLowerCase();
    if (!clean || GENERIC_SYSTEM_USERS.has(clean)) return;
    if (clean.length >= 5) candidateTokens.add(clean);
    for (const part of clean.split(/[._-]+/)) {
      if (part.length >= 5 && !GENERIC_SYSTEM_USERS.has(part)) {
        candidateTokens.add(part);
      }
    }
  };

  try {
    addUserCandidate(os.userInfo().username);
  } catch {
    // Some minimal containers omit /etc/passwd entries.
  }
  try {
    const homeBase = path.basename(os.homedir());
    addUserCandidate(homeBase);
  } catch {
    // Ignore unavailable homedir.
  }
  if (process.env.IMPULSE_DISALLOWED_TERMS) {
    for (const term of process.env.IMPULSE_DISALLOWED_TERMS.split(",")) {
      const clean = term.trim();
      if (clean.length >= 3) candidateTokens.add(clean.toLowerCase());
    }
  }

  for (const token of candidateTokens) {
    rules.push({
      label: `personal handle ("${token}")`,
      re: new RegExp(escapeRegExp(token), "i"),
    });
  }
  return rules;
}

function parseNpmPackJson(rawStdout) {
  const trimmed = String(rawStdout || "").trim();
  const start = trimmed.indexOf("[");
  const end = trimmed.lastIndexOf("]");
  if (start < 0 || end <= start) {
    throw new Error(`Could not locate JSON array in npm pack output: ${trimmed.slice(0, 200)}`);
  }
  const parsed = JSON.parse(trimmed.slice(start, end + 1));
  if (!Array.isArray(parsed) || !parsed[0]) {
    throw new Error("Unexpected empty JSON array from npm pack --dry-run --json");
  }
  return parsed[0];
}

function formatTable(rows) {
  const headers = ["Check", "Status", "Details"];
  const widths = [
    Math.max(headers[0].length, ...rows.map((r) => r.name.length)),
    Math.max(headers[1].length, ...rows.map((r) => r.status.length)),
    Math.max(headers[2].length, ...rows.map((r) => r.detail.length)),
  ];
  const sep = `+-${"-".repeat(widths[0])}-+-${"-".repeat(widths[1])}-+-${"-".repeat(widths[2])}-+`;
  const rowLine = (a, b, c) =>
    `| ${a.padEnd(widths[0])} | ${b.padEnd(widths[1])} | ${c.padEnd(widths[2])} |`;

  return [
    sep,
    rowLine(headers[0], headers[1], headers[2]),
    sep,
    ...rows.map((r) => rowLine(r.name, r.status, r.detail)),
    sep,
  ].join("\n");
}

function main() {
  const results = [];
  const failures = [];
  let pkg = null;

  // 1. Canonical Apache-2.0 LICENSE (exact SHA-256), root NOTICE & package.json contract
  {
    const errs = [];
    const licensePath = path.join(ROOT, "LICENSE");
    if (!fs.existsSync(licensePath)) {
      errs.push("LICENSE:1 — missing Apache-2.0 LICENSE file");
    } else {
      const licBuf = fs.readFileSync(licensePath);
      const licSha256 = crypto.createHash("sha256").update(licBuf).digest("hex");
      if (licSha256 !== CANONICAL_APACHE2_SHA256) {
        errs.push(
          `LICENSE:1 — SHA-256 mismatch (got ${licSha256}, expected canonical Apache-2.0 ${CANONICAL_APACHE2_SHA256})`
        );
      }
      const lic = licBuf.toString("utf8");
      if (!/Apache License/i.test(lic) || !/Version 2\.0/i.test(lic)) {
        errs.push("LICENSE:1 — LICENSE does not appear to be Apache License Version 2.0");
      }
      const normalizedLic = lic.replace(/\s+/g, " ");
      for (const phrase of CANONICAL_APACHE_PHRASES) {
        if (!normalizedLic.includes(phrase)) {
          errs.push(`LICENSE:1 — missing canonical unmodified Apache-2.0 clause: "${phrase}"`);
        }
      }
    }

    const noticePath = path.join(ROOT, "NOTICE");
    if (!fs.existsSync(noticePath)) {
      errs.push("NOTICE:1 — missing root NOTICE file");
    } else {
      const notice = fs.readFileSync(noticePath, "utf8").trim();
      if (!notice || !/Apache License,\s*Version 2\.0/i.test(notice)) {
        errs.push("NOTICE:1 — root NOTICE file is empty or missing Apache License, Version 2.0 header");
      }
    }

    const pkgPath = path.join(ROOT, "package.json");
    if (!fs.existsSync(pkgPath)) {
      errs.push("package.json:1 — missing package.json");
    } else {
      pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
      if (pkg.license !== "Apache-2.0") {
        errs.push(`package.json:1 — expected "license": "Apache-2.0", got ${JSON.stringify(pkg.license)}`);
      }
      const depCount = pkg.dependencies ? Object.keys(pkg.dependencies).length : 0;
      if (depCount > 0) {
        errs.push(`package.json:1 — expected zero runtime "dependencies", found ${depCount}`);
      }
      const nodeEngine = String(pkg.engines?.node || "").trim();
      const nodeMatch = nodeEngine.match(/^>=\s*(\d+)(?:\.(\d+)\.(\d+))?$/);
      if (!nodeMatch || Number(nodeMatch[1]) < 22) {
        errs.push(`package.json:1 — expected "engines.node" >= 22 (e.g. ">=22.0.0"), got ${JSON.stringify(pkg.engines?.node)}`);
      }
      if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(String(pkg.version || ""))) {
        errs.push(`package.json:1 — invalid semver version ${JSON.stringify(pkg.version)}`);
      }
    }

    const ok = errs.length === 0;
    failures.push(...errs);
    results.push({
      name: "License, NOTICE & pkg",
      status: ok ? "PASS" : "FAIL",
      detail: ok
        ? `v${pkg.version}, canonical Apache-2.0 SHA-256 + NOTICE, 0 deps, node ${pkg.engines.node}`
        : `${errs.length} license/metadata issue(s)`,
    });
  }

  // 2. SECURITY.md supported version alignment
  {
    const errs = [];
    const securityPath = path.join(ROOT, "SECURITY.md");
    const verMatch = String(pkg?.version || "").match(/^(\d+)\.(\d+)\.\d+/);
    const expectedLine = verMatch ? `${verMatch[1]}.${verMatch[2]}.x` : null;

    if (!fs.existsSync(securityPath)) {
      errs.push("SECURITY.md:1 — missing SECURITY.md");
    } else if (!expectedLine) {
      errs.push("SECURITY.md:1 — unable to derive major.minor.x from package.json version");
    } else {
      const secText = fs.readFileSync(securityPath, "utf8");
      const rows = secText.split(/\r?\n/).filter((line) => line.trim().startsWith("|"));
      const versionRe = new RegExp(`\\|\\s*\`?${escapeRegExp(expectedLine)}\`?\\s*\\|`);
      const matchedRow = rows.find((line) => versionRe.test(line));
      if (!matchedRow) {
        errs.push(`SECURITY.md:1 — Supported Versions table does not list "${expectedLine}"`);
      } else if (/unsupported/i.test(matchedRow)) {
        errs.push(`SECURITY.md:1 — "${expectedLine}" is marked unsupported: ${matchedRow.trim()}`);
      }
    }

    const ok = errs.length === 0;
    failures.push(...errs);
    results.push({
      name: "SECURITY.md versions",
      status: ok ? "PASS" : "FAIL",
      detail: ok
        ? `${expectedLine} listed as supported`
        : `${errs.length} security policy issue(s)`,
    });
  }

  // 3. Exports, bin, and per-subpath TypeScript declarations
  const declaredTypeRelPaths = new Set();
  {
    const errs = [];
    const typesPath = path.join(ROOT, "types/index.d.ts");
    if (!fs.existsSync(typesPath)) {
      errs.push("types/index.d.ts:1 — missing TypeScript declaration file");
    } else {
      declaredTypeRelPaths.add("types/index.d.ts");
    }

    const binTargets = pkg?.bin
      ? typeof pkg.bin === "string"
        ? [pkg.bin]
        : Object.values(pkg.bin)
      : [];
    for (const target of binTargets) {
      const abs = path.resolve(ROOT, target);
      if (!fs.existsSync(abs)) {
        errs.push(`package.json:1 — missing bin target ${target}`);
      }
    }

    const exportsMap = pkg?.exports && typeof pkg.exports === "object" ? pkg.exports : {};
    const exportEntries = Object.entries(exportsMap);
    let typedSubpathCount = 0;
    for (const [subpath, cond] of exportEntries) {
      if (subpath === "./package.json") {
        const pkgExportTarget = typeof cond === "string" ? cond : cond?.default;
        if (!pkgExportTarget || !fs.existsSync(path.resolve(ROOT, pkgExportTarget))) {
          errs.push(`package.json:1 — invalid "./package.json" export target ${JSON.stringify(cond)}`);
        }
        continue;
      }
      if (!cond || typeof cond !== "object" || Array.isArray(cond)) {
        errs.push(`package.json:1 — export "${subpath}" must declare both "types" and "default" conditions`);
        continue;
      }
      const keys = Object.keys(cond);
      const typesTarget = cond.types;
      const defaultTarget = cond.default;
      if (typeof typesTarget !== "string" || !typesTarget.trim()) {
        errs.push(`package.json:1 — export "${subpath}" missing "types" condition`);
      } else {
        declaredTypeRelPaths.add(typesTarget.replace(/^\.\//, ""));
        if (!fs.existsSync(path.resolve(ROOT, typesTarget))) {
          errs.push(`package.json:1 — export "${subpath}" types target missing on disk: ${typesTarget}`);
        }
      }
      if (typeof defaultTarget !== "string" || !defaultTarget.trim()) {
        errs.push(`package.json:1 — export "${subpath}" missing "default" condition`);
      } else if (!fs.existsSync(path.resolve(ROOT, defaultTarget))) {
        errs.push(`package.json:1 — export "${subpath}" default target missing on disk: ${defaultTarget}`);
      }
      if (
        typeof typesTarget === "string" &&
        typeof defaultTarget === "string" &&
        keys.indexOf("types") > keys.indexOf("default")
      ) {
        errs.push(`package.json:1 — export "${subpath}" must declare "types" before "default" for NodeNext resolution`);
      }
      if (typeof typesTarget === "string" && typeof defaultTarget === "string") {
        typedSubpathCount++;
      }
    }

    const exportTargets = [...new Set(collectExportTargets(exportsMap))];
    for (const target of exportTargets) {
      const abs = path.resolve(ROOT, target);
      if (!fs.existsSync(abs)) {
        errs.push(`package.json:1 — missing exports target ${target}`);
      }
    }

    const ok = errs.length === 0;
    failures.push(...errs);
    results.push({
      name: "Exports, bin & types",
      status: ok ? "PASS" : "FAIL",
      detail: ok
        ? `${typedSubpathCount} typed exports (${declaredTypeRelPaths.size} .d.ts), ${binTargets.length} bin(s)`
        : `${errs.length} export/types issue(s)`,
    });
  }

  // 4. AGENTS.md gitignore guard (prevent accidental commit of workspace-local instructions)
  {
    const errs = [];
    const gitignorePath = path.join(ROOT, ".gitignore");
    const agentsPath = path.join(ROOT, "AGENTS.md");
    const hasGitDir = fs.existsSync(path.join(ROOT, ".git"));
    const agentsExists = fs.existsSync(agentsPath);

    if (!fs.existsSync(gitignorePath)) {
      errs.push(".gitignore:1 — missing .gitignore");
    } else {
      const giLines = fs.readFileSync(gitignorePath, "utf8").split(/\r?\n/).map((l) => l.trim());
      if (!giLines.some((l) => l === "AGENTS.md" || l === "/AGENTS.md")) {
        errs.push(".gitignore:1 — must ignore private workspace-local AGENTS.md");
      }
    }

    if (hasGitDir) {
      const tracked = spawnSync("git", ["ls-files", "--error-unmatch", "AGENTS.md"], {
        cwd: ROOT,
        stdio: "ignore",
      });
      if (tracked.status === 0) {
        errs.push("AGENTS.md:1 — AGENTS.md is tracked in git index; untrack it immediately");
      }

      const checkArgs = agentsExists
        ? ["check-ignore", "-q", "AGENTS.md"]
        : ["check-ignore", "-q", "--no-index", "AGENTS.md"];
      const ignored = spawnSync("git", checkArgs, { cwd: ROOT, stdio: "ignore" });
      if (ignored.status !== 0) {
        errs.push(`AGENTS.md:1 — git ${checkArgs.join(" ")} failed; AGENTS.md is not gitignored`);
      }
    }

    const ok = errs.length === 0;
    failures.push(...errs);
    results.push({
      name: "AGENTS.md gitignored",
      status: ok ? "PASS" : "FAIL",
      detail: ok
        ? agentsExists
          ? "AGENTS.md present on disk, untracked & gitignored"
          : ".gitignore blocks AGENTS.md (clean checkout)"
        : `${errs.length} gitignore issue(s)`,
    });
  }

  // 5. Zero hardcoded personal paths / handles across public OSS files (including .github/, test/, and site/ HTML)
  {
    const errs = [];
    const filesToScan = new Set();
    for (const dirName of PUBLIC_SCAN_DIRS) {
      for (const f of walkTextFiles(path.join(ROOT, dirName))) {
        filesToScan.add(f);
      }
    }
    for (const fileName of PUBLIC_SCAN_FILES) {
      const abs = path.join(ROOT, fileName);
      if (fs.existsSync(abs)) filesToScan.add(abs);
    }
    for (const siteHtml of collectSiteHtmlFiles()) {
      filesToScan.add(siteHtml);
    }

    const rules = buildPersonalLeakRules();
    const sortedFiles = [...filesToScan].sort();
    for (const filePath of sortedFiles) {
      const rPath = rel(filePath);
      if (rPath === "AGENTS.md" || rPath.startsWith("dist/")) continue;
      const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const hits = rules.filter((rule) => rule.re.test(line)).map((rule) => rule.label);
        if (hits.length > 0) {
          errs.push(`${rPath}:${i + 1} — matched ${hits.join(", ")}`);
        }
      }
    }

    const ok = errs.length === 0;
    failures.push(...errs);
    results.push({
      name: "Zero personal path leaks",
      status: ok ? "PASS" : "FAIL",
      detail: ok
        ? `${sortedFiles.length} public OSS + site HTML files scanned, 0 leaks`
        : `${errs.length} leak(s) across ${sortedFiles.length} files`,
    });
  }

  // 6. Zero third-party creator IP leaks (assertReferenceFree)
  {
    const errs = [];
    let scanned = 0;
    for (const relFile of IP_HYGIENE_FILES) {
      const abs = path.join(ROOT, relFile);
      if (!fs.existsSync(abs)) {
        errs.push(`${relFile}:1 — expected OSS doc missing`);
        continue;
      }
      scanned++;
      const text = fs.readFileSync(abs, "utf8");
      try {
        assertReferenceFree(text, relFile);
      } catch (err) {
        const lines = text.split(/\r?\n/);
        let matchedAnyLine = false;
        for (let i = 0; i < lines.length; i++) {
          const hitTerms = FORBIDDEN_REFERENCE_TERMS.filter((term) =>
            new RegExp(`\\b${escapeRegExp(term)}\\b`, "i").test(lines[i])
          );
          if (hitTerms.length > 0) {
            matchedAnyLine = true;
            errs.push(`${relFile}:${i + 1} — forbidden creator IP term(s): [${hitTerms.join(", ")}]`);
          }
        }
        if (!matchedAnyLine) {
          errs.push(`${relFile}:1 — ${err.message}`);
        }
      }
    }

    const ok = errs.length === 0;
    failures.push(...errs);
    results.push({
      name: "Creator IP hygiene",
      status: ok ? "PASS" : "FAIL",
      detail: ok
        ? `${scanned} public docs verified via assertReferenceFree`
        : `${errs.length} IP-hygiene violation(s)`,
    });
  }

  // 7. Zero non-public model IDs in public docs, skills/, examples/, src/, test/, bin/, and site/index.html
  {
    const errs = [];
    const filesToScan = new Set();
    for (const fileName of PUBLIC_MODEL_SCAN_FILES) {
      const abs = path.join(ROOT, fileName);
      if (fs.existsSync(abs)) filesToScan.add(abs);
    }
    for (const dirName of PUBLIC_MODEL_SCAN_DIRS) {
      for (const f of walkTextFiles(path.join(ROOT, dirName))) {
        filesToScan.add(f);
      }
    }

    const sortedFiles = [...filesToScan].sort();
    for (const filePath of sortedFiles) {
      const rPath = rel(filePath);
      if (rPath === "scripts/release-preflight.mjs") continue;
      const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const hits = NON_PUBLIC_MODEL_RULES.filter((rule) => rule.re.test(lines[i])).map((rule) => rule.label);
        if (hits.length > 0) {
          errs.push(`${rPath}:${i + 1} — non-public model ID(s): [${hits.join(", ")}]`);
        }
      }
    }

    const ok = errs.length === 0;
    failures.push(...errs);
    results.push({
      name: "Public model IDs only",
      status: ok ? "PASS" : "FAIL",
      detail: ok
        ? `${sortedFiles.length} docs/src/test/skills/examples/site files scanned, 0 leaks`
        : `${errs.length} non-public model reference(s)`,
    });
  }

  // 8. Clean npm pack tarball (pure Apache-2.0, includes NOTICE & all .d.ts, excludes examples/domains/ & dev files)
  {
    const errs = [];
    let detail = "";
    try {
      const stdout = execFileSync("npm", ["pack", "--dry-run", "--json"], {
        cwd: ROOT,
        encoding: "utf8",
        maxBuffer: 10 * 1024 * 1024,
        stdio: ["ignore", "pipe", "pipe"],
      });
      const pack = parseNpmPackJson(stdout);
      const files = Array.isArray(pack.files) ? pack.files : [];
      const packedPaths = new Set();
      const forbiddenPrefixes = ["dist/", "site/", ".github/", "examples/domains/"];
      for (const entry of files) {
        const p = String(entry.path || "").replace(/^\.\//, "");
        packedPaths.add(p);
        const base = path.basename(p);
        if (p.startsWith("examples/domains/photos/")) {
          errs.push(`package.json:1 — tarball must exclude CC BY-SA sample photo "${p}"`);
        } else if (p.startsWith("examples/domains/")) {
          errs.push(`package.json:1 — tarball must exclude broken-relative-media domain asset/spec "${p}"`);
        } else if (forbiddenPrefixes.some((pref) => p.startsWith(pref))) {
          errs.push(`package.json:1 — tarball includes forbidden path "${p}"`);
        } else if (base === ".env" || base.startsWith(".env.") || p.includes("/.env")) {
          errs.push(`package.json:1 — tarball includes forbidden env file "${p}"`);
        } else if (p === "AGENTS.md" || p.endsWith(".tgz")) {
          errs.push(`package.json:1 — tarball includes non-OSS file "${p}"`);
        }
      }
      if (!packedPaths.has("NOTICE")) {
        errs.push('package.json:1 — tarball missing root "NOTICE" file');
      }
      if (!packedPaths.has("LICENSE")) {
        errs.push('package.json:1 — tarball missing root "LICENSE" file');
      }
      for (const dtsRel of declaredTypeRelPaths) {
        if (!packedPaths.has(dtsRel)) {
          errs.push(`package.json:1 — tarball missing declared TypeScript file "${dtsRel}"`);
        }
      }
      const sizeBytes = Number(pack.size) || 0;
      const sizeKb = Math.round(sizeBytes / 1024);
      const sizeMb = (sizeBytes / (1024 * 1024)).toFixed(2);
      if (sizeBytes <= 0) {
        errs.push("package.json:1 — npm pack reported empty tarball size");
      } else if (sizeBytes >= MAX_TARBALL_BYTES) {
        errs.push(`package.json:1 — tarball size ${sizeMb} MB exceeds 3.50 MB budget`);
      }
      detail = `${files.length} files (${declaredTypeRelPaths.size} .d.ts), ${sizeKb} KB (${sizeMb} MB < 3.50 MB), 0 examples/domains/ leaks`;
    } catch (err) {
      errs.push(`package.json:1 — npm pack --dry-run --json failed: ${err.message}`);
      detail = "npm pack check errored";
    }

    const ok = errs.length === 0;
    failures.push(...errs);
    results.push({
      name: "Clean npm tarball",
      status: ok ? "PASS" : "FAIL",
      detail: ok ? detail : `${errs.length} tarball issue(s)`,
    });
  }

  console.log(`\nImpulse Release Preflight (${pkg?.name || "impulse-video"}@${pkg?.version || "?"})\n`);
  console.log(formatTable(results));

  const repoUrl = typeof pkg?.repository === "string" ? pkg.repository : pkg?.repository?.url || "";
  if (repoUrl.includes("github.com/impulse-video/impulse")) {
    console.log(
      `\nNote: package.json uses canonical placeholder URL (${CANONICAL_PLACEHOLDER_ORG}).` +
        ` Update homepage/repository/bugs before your first push if publishing under a different GitHub org.`
    );
  }

  if (failures.length > 0) {
    console.error(`\nRELEASE PREFLIGHT FAILED (${failures.length} issue${failures.length === 1 ? "" : "s"}):`);
    for (const f of failures) {
      console.error(`  - ${f}`);
    }
    console.error("");
    process.exit(1);
  }

  console.log("\nRELEASE PREFLIGHT PASSED (0 issues).\n");
  process.exit(0);
}

main();
