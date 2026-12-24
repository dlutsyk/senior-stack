#!/usr/bin/env node
// Locate the transcript whose opening user prompt carries a fragment.
//
//   node find-transcript.mjs <transcripts-dir> <opening-prompt-fragment>
//
// Prints the newest matching path, or exits 1 with "no transcript". Covers
// Claude Code's three layouts under one per-project directory (flat
// <id>.jsonl, nested <id>/<id>.jsonl, subagent <id>/subagents/<child>.jsonl).
// Each candidate is streamed line by line and abandoned at its first typed
// user record.
import { createReadStream } from "node:fs";
import process from "node:process";

import { candidates, invokedDirectly, jsonlLines, rethrowUnlessRemoved } from "./script-lib.mjs";

export function text(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .filter((block) => typeof block?.text === "string")
      .map((block) => block.text)
      .join("\n");
  }
  return null;
}

// `user` records Claude Code writes for a local command (/clear, !cmd) and its
// output, not a prompt the user typed. A skill invocation leads with
// <command-message> and is kept: its <command-args> carry what the user typed.
const LOCAL_COMMAND = /^\s*<(?:command-name|local-command-stdout|bash-input)>/u;

async function* parsed(lines) {
  for await (const line of lines) {
    try {
      yield JSON.parse(line);
    } catch {}
  }
}

// Harness messages Claude Code also writes as plain `user` records: background
// task completion notices and the marker left when the user interrupts a turn.
const HARNESS_MESSAGE = /^\s*(?:<task-notification>|\[Request interrupted)/u;

export function claudeUserPrompt(record) {
  if (record?.type !== "user" || record.isMeta || record.isCompactSummary) return null;
  if (record.origin?.kind === "task-notification") return null;
  const prompt = text(record.message?.content);
  return prompt && !LOCAL_COMMAND.test(prompt) && !HARNESS_MESSAGE.test(prompt) ? prompt : null;
}

// A Claude Code transcript opens with the first prompt the user typed.
export async function openingPrompt(path) {
  const stream = createReadStream(path, { encoding: "utf8" });
  try {
    for await (const record of parsed(jsonlLines(stream))) {
      const prompt = claudeUserPrompt(record);
      if (prompt) return prompt;
    }
    return null;
  } finally {
    stream.destroy();
  }
}

export async function findTranscript(projectsDir, fragment) {
  for (const { path } of candidates(projectsDir)) {
    try {
      const prompt = await openingPrompt(path);
      if (prompt?.includes(fragment)) return path;
    } catch (error) {
      rethrowUnlessRemoved(error);
    }
  }
  return null;
}

async function main(argv) {
  const [projectsDir, fragment] = argv;
  if (!projectsDir || !fragment || argv.length > 2) {
    console.error("usage: find-transcript.mjs <transcripts-dir> <opening-prompt-fragment>");
    return 2;
  }
  const path = await findTranscript(projectsDir, fragment);
  if (!path) {
    console.error(`no transcript under ${projectsDir} opens with ${JSON.stringify(fragment)}`);
    return 1;
  }
  console.log(path);
  return 0;
}

if (invokedDirectly(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
