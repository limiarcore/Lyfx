#!/usr/bin/env node
/**
 * Release sync — stamps a release tag onto the cards it actually shipped.
 *
 * Invoked by .github/workflows/release-sync.yml when a `v*` tag is pushed, so
 * the "Em aberto" bucket (merged but unreleased) closes into its release group
 * with no manual step.
 *
 * Usage: node scripts/roadmap-stamp-release.mjs "<tag>"
 *
 * Authority rule (AGENTS.md → Versioning authority): a card's `version` is a
 * claim that the work shipped in that release, and the claim is only valid if
 * the tag actually contains the card's merge commit. So each candidate is
 * verified with `git merge-base --is-ancestor <commit> <tag>` rather than
 * blanket-stamping everything that happens to be unversioned — a card merged
 * AFTER the tag was cut must stay open for the next release.
 *
 * Cards with no commitHash cannot be verified and are left untouched.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const [, , tagArg = ""] = process.argv;
const BOARD = "docs/cs-board.json";

const tag = tagArg.trim();
if (!/^v\d+\.\d+\.\d+$/.test(tag)) {
  console.error(`release-sync: "${tag}" is not a release tag (expected vX.Y.Z) — aborting.`);
  process.exit(1);
}
// The board stores versions without the leading "v" (matches VERSIONING.md).
const version = tag.replace(/^v/, "");

/** True when `commit` is an ancestor of (i.e. included in) the tag. */
function tagContains(commit) {
  try {
    execFileSync("git", ["merge-base", "--is-ancestor", commit, tag], { stdio: "ignore" });
    return true;
  } catch {
    return false; // non-zero exit = not contained, or unknown commit
  }
}

const board = JSON.parse(readFileSync(BOARD, "utf8"));
const stamped = [];
const skipped = [];

for (const card of board.cards) {
  if (card.columnId !== "done") continue;
  if (card.version) continue;                    // already released
  if (!card.commitHash) {                        // unverifiable — never guess
    skipped.push(`${card.csNumber} (sem commit)`);
    continue;
  }
  if (!tagContains(card.commitHash)) {
    skipped.push(`${card.csNumber} (fora da tag)`);
    continue;
  }
  card.version = version;
  stamped.push(card.csNumber);
}

if (stamped.length === 0) {
  console.log(`release-sync: nothing to stamp for ${tag}.${skipped.length ? ` Skipped: ${skipped.join(", ")}.` : ""}`);
  process.exit(0);
}

board.lastUpdated = new Date().toISOString();
writeFileSync(BOARD, JSON.stringify(board, null, 2) + "\n", "utf8");
console.log(`release-sync: stamped ${version} on ${stamped.length} card(s): ${stamped.join(", ")}.`);
if (skipped.length) console.log(`release-sync: left open: ${skipped.join(", ")}.`);
