#!/usr/bin/env node
// Checks the plugin tree for dead references, leftover upstream names, and broken structure.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = `Usage: node scripts/check.mjs [--json] [--limit N]

Checks the plugin tree. Reads files only.

Options:
  --json      Print the report as one JSON object on stdout.
  --limit N   Print at most N findings for each check in the text report (default 15).
  --help      Print this text.

Exit codes:
  0  every check passed
  1  at least one check failed
  2  wrong command-line arguments

Example:
  node scripts/check.mjs --limit 40
`;

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const MODE = "senior-mode";
const TEXT_EXTENSIONS = new Set([".md", ".mjs", ".js", ".ts", ".mts", ".json", ".sh", ".awk", ".ps1", ".toml", ".yaml", ".yml", ".txt", ".tsv", ""]);
const SKIP_DIRS = new Set([".git", "node_modules"]);
const DESCRIPTION_LIMIT = 1024;

// Files that must keep upstream names: license texts, the provenance record, and this script.
const PROVENANCE = /^(LICENSE[^/]*|NOTICE\.md|README\.md|scripts\/check\.mjs|\.github\/workflows\/sync-upstream\.yml)$/;
// The PR watcher matches real GitHub bot names in code, so its sources keep the word "Bugbot".
// It also replays recorded pull requests of the upstream port, so those records keep its name.
const WATCHER_CODE = /\/scripts\/watch-pr\//;
const RECORDED_UPSTREAM = /pstack-claude|open-pstack/;

const skillReference = (name) =>
  new RegExp(`(\`/?${name}\`|\\*\\*${name}\\*\\*|skills/${name}\\b|skill://${name}\\b|(?<![\\w/.-])/${name}\\b|\\b${name} skill\\b)`);

// Each entry: what was removed from the fork, and the pattern that finds a leftover reference to it.
const REMOVED = [
  ["the skill bro", skillReference("bro")],
  ["the skill sharpen", skillReference("sharpen")],
  ["the skill reframe", skillReference("reframe")],
  ["the skill ketchup or ketchup-video", /\bketchup\b/i],
  ["the skill in-your-own-words", /\bin-your-own-words\b/],
  ["the skill statechart", /\bstatechart\b/i],
  ["the formal verification skills", /\bformal-verification\b/],
  ["an autonomy playbook", /\b(autonomous-run|autopilot|session-pickup|pause-safely|worktree-cleanup|worktree-audit|resume-storage)\b/i],
  ["an autonomy playbook", /\b(autonomous run|session pickup|pause safely|worktree cleanup)\b/i],
  ["a runtime adapter", /\b(codex|copilot|muse|antigravity|deepseek|minimax|kimi|grok|opencode|freehand|gemini)\b/i],
  ["a runtime adapter", /\b(agy|dsh|Pi)\b|\bVibe\b(?!-check)|\bpi-(tools|package|extension)\b/],
  ["Orca", /\borca\b/i],
  ["Claude Code cloud sessions", /cloud[- ]session/i],
];
const BUGBOT = /bugbot/i;
const BRAND = /(?<![a-z0-9])pstack|poteto/i;

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, out);
    else if (entry.isFile() && TEXT_EXTENSIONS.has(extname(entry.name)) && !entry.name.endsWith(".lock")) out.push(path);
  }
  return out;
}

function frontmatter(text) {
  const lines = text.split("\n");
  if (lines[0] !== "---") return undefined;
  const end = lines.indexOf("---", 1);
  if (end < 0) return undefined;
  const fields = {};
  let key;
  for (const line of lines.slice(1, end)) {
    const field = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (field) {
      key = field[1];
      fields[key] = field[2];
    } else if (key && /^\s+\S/.test(line)) {
      fields[key] += ` ${line.trim()}`;
    }
  }
  for (const [name, value] of Object.entries(fields)) {
    fields[name] = value.replace(/^[>|]-?\s*/, "").replace(/^(["'])(.*)\1$/, "$2");
  }
  return fields;
}

const kebab = (title) => title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function runChecks() {
  const files = walk(ROOT).map((path) => ({ path, rel: relative(ROOT, path), text: readFileSync(path, "utf8") }));
  const skillsDir = join(ROOT, "skills");
  const skills = readdirSync(skillsDir).filter((name) => statSync(join(skillsDir, name)).isDirectory());

  const removed = [];
  const brand = [];
  for (const { rel, text } of files) {
    if (PROVENANCE.test(rel)) continue;
    text.split("\n").forEach((line, index) => {
      const where = `${rel}:${index + 1}`;
      for (const [what, pattern] of REMOVED) {
        const hit = !WATCHER_CODE.test(rel) && pattern.exec(line);
        if (hit) removed.push(`${where}: "${hit[0]}" refers to ${what}, which the fork removed. Delete the reference or rewrite the sentence`);
      }
      if (BUGBOT.test(line) && !WATCHER_CODE.test(rel)) removed.push(`${where}: "Bugbot" is a product name. Write "review bot"`);
      const name = BRAND.exec(line);
      if (name && !(WATCHER_CODE.test(rel) && RECORDED_UPSTREAM.test(line))) brand.push(`${where}: "${name[0]}" is an upstream name. Use the senior-stack names; provenance belongs in NOTICE.md`);
    });
  }
  for (const { rel } of files) {
    if (BRAND.test(rel)) brand.push(`${rel}: the path contains an upstream name. Rename the file or folder`);
  }

  const metadata = [];
  for (const name of skills) {
    const rel = `skills/${name}/SKILL.md`;
    if (!existsSync(join(ROOT, rel))) {
      metadata.push(`${rel}: the file is missing. Add it or delete the folder`);
      continue;
    }
    const fields = frontmatter(readFileSync(join(ROOT, rel), "utf8"));
    if (!fields) metadata.push(`${rel}: no frontmatter. Start the file with a --- block that has name and description`);
    else {
      if (fields.name !== name) metadata.push(`${rel}: name is "${fields.name}". Set it to the folder name "${name}"`);
      if (!fields.description) metadata.push(`${rel}: description is missing. Add a line that says when to load the skill`);
      else if (fields.description.length > DESCRIPTION_LIMIT) metadata.push(`${rel}: description has ${fields.description.length} characters. Shorten it to ${DESCRIPTION_LIMIT} or fewer`);
      if (fields["disable-model-invocation"] !== "true") metadata.push(`${rel}: add "disable-model-invocation: true" to the frontmatter. Each skill is read by path, so its description stays out of the session context`);
    }
  }
  for (const name of existsSync(join(ROOT, "agents")) ? readdirSync(join(ROOT, "agents")) : []) {
    const fields = frontmatter(readFileSync(join(ROOT, "agents", name), "utf8"));
    if (!fields?.name || !fields?.description) metadata.push(`agents/${name}: frontmatter needs name and description`);
  }

  const references = [];
  for (const { path, rel, text } of files.filter((file) => file.rel.endsWith(".md"))) {
    let fenced = false;
    text.split("\n").forEach((line, index) => {
      // A fenced block holds example code, where "](x)" is an index expression, not a link.
      if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
      if (fenced) return;
      const where = `${rel}:${index + 1}`;
      // Inline code can hold "](x)" too, as in `handlers[type](args)`.
      for (const link of line.replace(/`[^`]*\]\([^`]*`/g, "").matchAll(/\]\(([^)\s]+)\)/g)) {
        const target = link[1].split("#")[0];
        if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target) || /[<>{}$*]/.test(target)) continue;
        if (!existsSync(resolve(dirname(path), target))) references.push(`${where}: the link target "${link[1]}" does not exist. Fix the path or delete the link`);
      }
      for (const named of line.matchAll(/\*\*([a-z][a-z0-9-]+)\*\* (?:principle )?skill\b/g)) {
        if (!skills.includes(named[1]) && !skills.includes(`principle-${named[1]}`)) references.push(`${where}: the skill "${named[1]}" does not exist under skills/. Fix the name or delete the reference`);
      }
      for (const url of line.matchAll(/skill:\/\/([a-z][a-z0-9-]+)/g)) {
        if (url[1] !== "senior-stack" && !skills.includes(url[1])) references.push(`${where}: skill://${url[1]} names a skill that does not exist under skills/`);
      }
    });
  }

  const playbooks = [];
  const modePath = join(skillsDir, MODE, "SKILL.md");
  if (!existsSync(modePath)) playbooks.push(`skills/${MODE}/SKILL.md: the file is missing. The mode skill must be named ${MODE}`);
  else {
    const section = readFileSync(modePath, "utf8").split(/^## Playbooks$/m)[1]?.split(/^## /m)[0] ?? "";
    const list = section.split("\n").find((line) => /^[A-Z][^.]*, [^.]*\.$/.test(line.trim()));
    const listed = (list ?? "").trim().replace(/\.$/, "").split(", ").map(kebab).filter(Boolean);
    const onDisk = readdirSync(join(skillsDir, MODE, "playbooks")).map((name) => name.replace(/\.md$/, ""));
    if (!list) playbooks.push(`skills/${MODE}/SKILL.md: no playbook list under "## Playbooks". Add one line of comma-separated titles that ends with a period`);
    for (const name of listed.filter((name) => !onDisk.includes(name))) playbooks.push(`skills/${MODE}/SKILL.md: lists the playbook "${name}", but playbooks/${name}.md does not exist`);
    for (const name of onDisk.filter((name) => !listed.includes(name))) playbooks.push(`skills/${MODE}/playbooks/${name}.md: the playbook is not in the list under "## Playbooks" in SKILL.md`);
  }

  const syntax = [];
  for (const { path, rel, text } of files) {
    if (rel.endsWith(".json")) {
      try {
        JSON.parse(text);
      } catch (error) {
        syntax.push(`${rel}: invalid JSON: ${error.message}`);
      }
    } else if (rel.endsWith(".mjs")) {
      try {
        execFileSync(process.execPath, ["--check", path], { stdio: "pipe" });
      } catch (error) {
        syntax.push(`${rel}: node --check failed: ${String(error.stderr).split("\n").find((line) => /Error/.test(line)) ?? "syntax error"}`);
      }
    }
  }

  return {
    files: files.length,
    skills: skills.length,
    checks: [
      ["No reference to a removed skill, playbook, runtime, or product", removed],
      ["No upstream name outside LICENSE, NOTICE.md, and README.md", brand],
      ["Every skill and agent has valid frontmatter", metadata],
      ["Every link and skill reference resolves", references],
      ["The playbook list matches the playbook files", playbooks],
      ["Every JSON and .mjs file parses", syntax],
    ],
  };
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes("--help")) {
    process.stdout.write(USAGE);
    return 0;
  }
  let limit = 15;
  let asJson = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--json") asJson = true;
    else if (args[i] === "--limit" && /^\d+$/.test(args[i + 1] ?? "")) limit = Number(args[++i]);
    else {
      process.stderr.write(`Error: unknown argument "${args[i]}". Allowed: --json, --limit N, --help.\n`);
      return 2;
    }
  }

  const { files, skills, checks } = runChecks();
  const failed = checks.reduce((total, [, errors]) => total + errors.length, 0);
  const result = failed ? "FAIL" : "PASS";
  if (asJson) {
    const report = checks.map(([title, errors], index) => ({ id: index + 1, title, result: errors.length ? "FAIL" : "PASS", count: errors.length, errors }));
    process.stdout.write(`${JSON.stringify({ result, files, skills, failed, checks: report }, null, 2)}\n`);
  } else {
    checks.forEach(([title, errors], index) => {
      console.log(`${errors.length ? "FAIL" : "PASS"}  ${index + 1}. ${title}${errors.length ? ` (${errors.length})` : ""}`);
      for (const error of errors.slice(0, limit)) console.log(`        - ${error}`);
      if (errors.length > limit) console.log(`        ... ${errors.length - limit} more. Use --limit or --json to see all`);
    });
    console.log(`\nRESULT: ${result} (${files} files, ${skills} skills, ${failed} findings)`);
  }
  return failed ? 1 : 0;
}

// exitCode, not exit(): exit() can cut a piped stdout before the report is flushed.
process.exitCode = main();
