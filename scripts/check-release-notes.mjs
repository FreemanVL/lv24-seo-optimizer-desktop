#!/usr/bin/env node
/** Release notes gate, shared by early preflight and updater manifest assembly. */
import { lstatSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));

export function readRequiredNotes(file) {
  if (!lstatSync(file, { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`notes file not found or not a regular file: ${file}`);
  }
  const text = readFileSync(file, "utf8").trim();
  if (!text || text.includes("\u0000") || text.includes("\ufffd")) {
    throw new Error(`notes file is empty or invalid UTF-8 text: ${file}`);
  }
  return text;
}

export function checkReleaseNotes(base = root) {
  const version = JSON.parse(readFileSync(join(base, "package.json"), "utf8")).version;
  if (typeof version !== "string" || !/^\d+\.\d+\.\d+([.-][0-9A-Za-z.-]+)?$/.test(version)) {
    throw new Error("invalid package.json release version");
  }
  const files = [`${version}.md`, `${version}-update.md`];
  for (const file of files) readRequiredNotes(join(base, "docs", "releases", file));
  return files;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    for (const file of checkReleaseNotes()) console.log(`Release notes OK: ${file}`);
  } catch (error) {
    console.error(`::error::${error.message}`);
    process.exitCode = 1;
  }
}
