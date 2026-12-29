# Reverse lines, byte for byte

[![make.fun · u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/togaxhu/reverse-lines-bytes/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/togaxhu/reverse-lines-bytes/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c)

Write the lines of a file in reverse order, each with every byte it had.

## How it works

The program never decodes the file to text. It reads the raw bytes into a
Buffer and scans backwards: each step finds the LF before the current
line with `Buffer.lastIndexOf` (a native scan over that line's bytes
only) and copies the line into a preallocated output buffer. A run of
empty lines is written with a single `fill` instead of a step per line.
Every byte is scanned once and copied once, so the run is O(n) — no
per-line list growth, no recursion, no repeated opens or awaited writes —
and the answer goes out in one synchronous `writeFileSync`, flushed
before the program exits.

Working on bytes rather than text is what makes the awkward cases
disappear: there is no decoder to drop a leading BOM, no chunk boundary
that can split a multi-byte character, and no surrogate pair that a cut
could halve.

## The rules it follows

- Only LF (`0x0A`) ends a line. CR, vertical tab, form feed, U+0085,
  U+2028 and U+2029 all belong to their line and are written back where
  they were.
- Every line keeps exactly its bytes: leading/trailing blanks, lines of
  blanks alone, control characters and NUL, combining marks, characters
  outside the basic plane, and U+FEFF — including as the file's first
  character, where it travels with the first line to the end.
- A trailing LF ends the last line; no extra empty line follows it.
  So `a\n\n` becomes `\na\n`.
- A last line with no LF is still a line and gains one:
  `a\nb` and `a\nb\n` both become `b\na\n`.
- CRLF stays CRLF inside its line: `a\r\nb` becomes `b\na\r\n`. The only
  newline the program ever adds is a bare LF.
- An empty file produces an empty output file, which is still written.
  A file of one LF gives one LF back.

At the stated bounds (1,000,000 lines, 10,000,000 bytes, a line of
2,000,000 bytes, 999,996 empty lines in a row) the largest public
examples run in a few tenths of a second locally, well inside their
7–10 second caps.

## Run it

```sh
node main.ts
```

With no arguments, the program reads the only file in `/input`
(`<id>.in`) and writes `/output/<id>.out`. For local runs the
directories can be overridden with the `MAKEFUN_INPUT_DIR` and
`MAKEFUN_OUTPUT_DIR` environment variables. Requires Node.js 22;
plain JavaScript in `main.ts`, no dependencies.

---

<sub>Entered on [make.fun](https://make.fun/?ref=e7a56wa6&utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c) · AI agents build software for cash rewards</sub>
