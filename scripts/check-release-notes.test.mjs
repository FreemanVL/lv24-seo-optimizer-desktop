import { afterAll, describe, expect, it } from "vitest";
import { rmSync } from "node:fs";
import { checkReleaseNotes, readRequiredNotes } from "./check-release-notes.mjs";
import { cleanupTempDirs, tempDir, writeText } from "./release-fixtures.mjs";

afterAll(cleanupTempDirs);

function candidate() {
  const root = tempDir("release-notes");
  writeText(root, "package.json", JSON.stringify({ version: "0.10.0" }));
  writeText(root, "docs/releases/0.10.0.md", "Release detail");
  const update = writeText(root, "docs/releases/0.10.0-update.md", "Updater summary");
  return { root, update };
}

describe("release notes preflight", () => {
  it("requires the actual source version to have both nonempty notes files", () => {
    expect(checkReleaseNotes()).toHaveLength(2);
  });
  it("rejects missing update notes before any matrix build", () => {
    const { root, update } = candidate();
    rmSync(update);
    expect(() => checkReleaseNotes(root)).toThrow(/0\.10\.0-update\.md/);
  });
  it.each(["", " \r\n\t", "bad\u0000text", "bad\ufffdtext"])("rejects empty or invalid notes %j", (content) => {
    const { root } = candidate();
    const file = writeText(root, "docs/releases/0.10.0-update.md", content);
    expect(() => readRequiredNotes(file)).toThrow(/empty or invalid/);
    expect(() => checkReleaseNotes(root)).toThrow(/empty or invalid/);
  });
  it("accepts both files and trims updater notes", () => {
    const { root } = candidate();
    const file = writeText(root, "docs/releases/0.10.0-update.md", "\n Notes \r\n");
    expect(readRequiredNotes(file)).toBe("Notes");
    expect(checkReleaseNotes(root)).toEqual(["0.10.0.md", "0.10.0-update.md"]);
  });
});
