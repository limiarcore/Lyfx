import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

/**
 * CS-77: release-sync stamps a tag onto the cards it actually shipped.
 *
 * The script's whole point is the containment check, so these tests build a
 * throwaway git repo with a real commit graph and a real tag — mocking git
 * would test nothing. Each case runs the script exactly as the workflow does.
 */

const SCRIPT = path.resolve(process.cwd(), "scripts/roadmap-stamp-release.mjs");

let repo: string;

function git(...args: string[]) {
  return execFileSync("git", args, { cwd: repo, encoding: "utf8" }).trim();
}

function writeBoard(cards: Array<Record<string, unknown>>) {
  writeFileSync(
    path.join(repo, "docs/cs-board.json"),
    JSON.stringify({ version: 2, lastUpdated: "x", columns: [], cards }, null, 2)
  );
}

function readBoard() {
  return JSON.parse(readFileSync(path.join(repo, "docs/cs-board.json"), "utf8"));
}

function runScript(tag: string): { ok: boolean; out: string } {
  try {
    const out = execFileSync("node", [SCRIPT, tag], { cwd: repo, encoding: "utf8" });
    return { ok: true, out };
  } catch (e) {
    const err = e as { stdout?: string; stderr?: string };
    return { ok: false, out: (err.stdout ?? "") + (err.stderr ?? "") };
  }
}

/** Commits an empty change and returns the short SHA. */
function commit(msg: string): string {
  git("commit", "--allow-empty", "-m", msg);
  return git("rev-parse", "--short=7", "HEAD");
}

beforeEach(() => {
  repo = mkdtempSync(path.join(tmpdir(), "lyfx-release-sync-"));
  mkdirSync(path.join(repo, "docs"), { recursive: true });
  git("init", "-q");
  git("config", "user.email", "t@t.t");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
});

afterEach(() => {
  rmSync(repo, { recursive: true, force: true });
});

describe("roadmap-stamp-release", () => {
  it("stamps done cards whose commit the tag contains", () => {
    const a = commit("work A");
    const b = commit("work B");
    git("tag", "v1.16.0");
    writeBoard([
      { csNumber: "CS-1", columnId: "done", version: "", commitHash: a },
      { csNumber: "CS-2", columnId: "done", version: "", commitHash: b },
    ]);

    const { ok, out } = runScript("v1.16.0");
    expect(ok).toBe(true);
    expect(out).toContain("CS-1");
    expect(readBoard().cards.map((c: { version: string }) => c.version)).toEqual(["1.16.0", "1.16.0"]);
  });

  it("leaves work merged after the tag open for the next release", () => {
    const shipped = commit("shipped");
    git("tag", "v1.16.0");
    const later = commit("merged after the tag");
    writeBoard([
      { csNumber: "CS-1", columnId: "done", version: "", commitHash: shipped },
      { csNumber: "CS-2", columnId: "done", version: "", commitHash: later },
    ]);

    runScript("v1.16.0");
    const cards = readBoard().cards;
    expect(cards[0].version).toBe("1.16.0");
    expect(cards[1].version).toBe(""); // stays in "Em aberto"
  });

  it("never overwrites a version that is already set", () => {
    const c = commit("work");
    git("tag", "v1.16.0");
    writeBoard([{ csNumber: "CS-1", columnId: "done", version: "1.15.0", commitHash: c }]);

    runScript("v1.16.0");
    expect(readBoard().cards[0].version).toBe("1.15.0");
  });

  it("ignores cards that are not done, and cards with no commit to verify", () => {
    const c = commit("work");
    git("tag", "v1.16.0");
    writeBoard([
      { csNumber: "CS-1", columnId: "backlog", version: "", commitHash: c },
      { csNumber: "CS-2", columnId: "done", version: "", commitHash: "" },
    ]);

    const { out } = runScript("v1.16.0");
    expect(out).toContain("nothing to stamp");
    expect(readBoard().cards.every((x: { version: string }) => x.version === "")).toBe(true);
  });

  it("refuses a non-release tag instead of guessing", () => {
    commit("work");
    writeBoard([{ csNumber: "CS-1", columnId: "done", version: "", commitHash: "abc1234" }]);

    const { ok, out } = runScript("banana");
    expect(ok).toBe(false);
    expect(out).toMatch(/not a release tag/);
  });

  it("is idempotent — re-running the same tag changes nothing", () => {
    const c = commit("work");
    git("tag", "v1.16.0");
    writeBoard([{ csNumber: "CS-1", columnId: "done", version: "", commitHash: c }]);

    runScript("v1.16.0");
    const first = readFileSync(path.join(repo, "docs/cs-board.json"), "utf8");
    const { out } = runScript("v1.16.0");
    expect(out).toContain("nothing to stamp");
    expect(readFileSync(path.join(repo, "docs/cs-board.json"), "utf8")).toBe(first);
  });
});
