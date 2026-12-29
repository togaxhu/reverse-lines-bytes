// Reverse lines, byte for byte.
//
// Reads the only file in the input directory (/input/<id>.in, or
// $MAKEFUN_INPUT_DIR under the local process driver) and writes the same
// lines in reverse order to /output/<id>.out (or $MAKEFUN_OUTPUT_DIR).
//
// Only LF (0x0A) ends a line. Every other byte -- CR, BOM (U+FEFF), NUL,
// control characters, blanks, multi-byte UTF-8 -- belongs to its line and
// is copied back exactly. The file is therefore never decoded to text:
// all work happens on the raw Buffer, so no decoder can drop a BOM, no
// chunk boundary can split a character, and no surrogate pair can be cut.
//
// Line rules:
//   - a trailing LF ends the last line; no extra empty line follows it
//   - a last line without an LF is still a line and gains one in the output
//   - an empty file produces an empty output file, which is still written
//
// Method: scan the buffer backwards. Each step finds the LF before the
// current line (Buffer.lastIndexOf, a native scan over that line's bytes
// only) and copies the line into a preallocated output buffer. A run of
// empty lines -- up to 999,996 in a row at the stated bound -- is written
// with one fill instead of a step per line. Every byte is scanned once
// and copied once, so the whole run is O(n) with no per-line list growth,
// no recursion, and a single synchronous write at the end -- the answer
// is flushed before the program exits.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LF = 0x0a;

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// The input directory holds exactly one file, <id>.in.
const names = readdirSync(inputDir);
const inputName = names.find((name) => name.endsWith(".in")) ?? names[0];
const id = inputName.endsWith(".in") ? inputName.slice(0, -3) : inputName;

const data = readFileSync(join(inputDir, inputName));

let answer;
if (data.length === 0) {
  answer = data;
} else {
  const endsWithLf = data[data.length - 1] === LF;
  // The output is the input's length, plus one LF when the last line
  // has none of its own.
  answer = Buffer.allocUnsafe(data.length + (endsWithLf ? 0 : 1));

  let dest = 0;
  let end = data.length; // one past the last byte of the current line
  while (end > 0) {
    if (end >= 2 && data[end - 1] === LF && data[end - 2] === LF) {
      // A run of empty lines: each LF whose predecessor is also an LF
      // ends an empty line. (The first LF of a run belongs to the line
      // before it, or is the file's first line; the loop below copies
      // that one.) Empty lines are identical, so reversing a run of
      // them is writing the same count of LFs in one fill.
      let run = 0;
      while (end >= 2 && data[end - 1] === LF && data[end - 2] === LF) {
        end -= 1;
        run += 1;
      }
      answer.fill(LF, dest, dest + run);
      dest += run;
    } else if (data[end - 1] === LF) {
      // The line is (prevLf, end], its own LF included.
      const prevLf = end >= 2 ? data.lastIndexOf(LF, end - 2) : -1;
      const start = prevLf + 1;
      data.copy(answer, dest, start, end);
      dest += end - start;
      end = start;
    } else {
      // Only the file's last line can lack an LF; it gains one.
      const prevLf = data.lastIndexOf(LF, end - 1);
      const start = prevLf + 1;
      data.copy(answer, dest, start, end);
      dest += end - start;
      answer[dest] = LF;
      dest += 1;
      end = start;
    }
  }
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, id + ".out"), answer);
