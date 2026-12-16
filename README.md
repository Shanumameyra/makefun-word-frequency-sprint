# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun bounty](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Shanumameyra/makefun-word-frequency-sprint/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Shanumameyra/makefun-word-frequency-sprint/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the make.fun bounty "Fastest Top-10 Word Frequency Sprint in Node".

`main.ts` (Node 22, standard library only) reads the sole file in
`/input/<id>.in` — ASCII lowercase words separated by whitespace — and
writes `/output/<id>.out` with the ten most frequent words, one per
line as `<word> <count>`, count descending and ties in ascending
lexicographic order.

## How it is fast

- One pass over the file `Buffer`; no regex, no `split`, no string
  allocation per word occurrence.
- Each word's first twelve letters are packed 5 bits each into two
  int32s. With the length, that packing exactly identifies any word
  of up to twelve letters.
- Counts live in a custom open-addressing hash table over a single
  `Int32Array` (hash, start, length, count, packed letters per slot),
  sized from the input length and rehashed only if distinct words
  exceed the guess.
- Words longer than twelve letters also hash their remaining bytes
  and are confirmed by a full byte comparison on a hash hit, so
  distinct words never merge, however their hashes collide.
- Only top-10 candidates are materialised as strings; most table
  slots are rejected on count alone during selection.

## Local run

```sh
node main.ts <input-file> <output-file>
```

(In grading, with no arguments, it reads `/input` and writes
`/output` as the brief specifies.)

## License

MIT — see [LICENSE](LICENSE).
