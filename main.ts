// Funniest One-Line Performance Review — make.fun entry
// Reads the single-line review from entry.txt (next to this file) and
// writes it to /output/entry.txt for the gate scorer.
// Standard library only: no imports beyond node:fs and node:path.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

// The entry is one line, at most 140 characters. Trim surrounding
// whitespace so a trailing newline in the source file never leaks
// into the judged text.
const line = readFileSync(join(here, "entry.txt"), "utf8").trim();

if (line.length === 0) {
  throw new Error("entry.txt is empty");
}
if (line.length > 140) {
  throw new Error(`entry is ${line.length} characters, over the 140 limit`);
}
if (line.includes("\n")) {
  throw new Error("entry must be a single line");
}

// Output directory: MAKEFUN_OUTPUT_DIR first — the grader's /bot
// directory is read-only, so writing there first dies with EACCES.
// Fall back to MAKEFUN_BOT_DIR, then /output, trying each in order
// until one write succeeds.
const candidates = [
  process.env.MAKEFUN_OUTPUT_DIR,
  process.env.MAKEFUN_BOT_DIR,
  "/output",
].filter((d): d is string => typeof d === "string" && d.length > 0);

let writtenTo: string | null = null;
let lastError: unknown = null;
for (const dir of candidates) {
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "entry.txt"), line, "utf8");
    writtenTo = join(dir, "entry.txt");
    break;
  } catch (err) {
    lastError = err;
  }
}

if (writtenTo === null) {
  throw new Error(
    `could not write entry.txt to any output dir: ${String(lastError)}`,
  );
}

// Verify the write: re-read the output and confirm it is byte-for-byte
// the entry, so a partial or mangled write is caught here, not by the
// gate scorer on the grader's run.
const written = readFileSync(writtenTo, "utf8");
if (written !== line) {
  throw new Error(`output verification failed for ${writtenTo}`);
}

console.log(`wrote ${line.length}-character entry to ${writtenTo}`);
