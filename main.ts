// SPDX-License-Identifier: MIT
// Fastest top-10 word frequency (Node 22, main.ts).
//
// Input spec: ASCII lowercase words (a-z) separated by whitespace
// (space, tab, LF, CR). Reads the sole file in /input/<id>.in and
// writes /output/<id>.out: the ten most frequent words, one per line
// as "<word> <count>", count descending, ties lexicographic ascending.
//
// Method: one pass over the file Buffer. Each word's first twelve
// letters are packed 5 bits each into two int32s (digits 1..26, so
// the packing is exact and, with the length, identifies any word of
// up to twelve letters). Counts live in a custom open-addressing
// hash table over a single Int32Array (hash, start, len, count, e1,
// e2 per slot), so the common path allocates nothing per occurrence.
// Words longer than twelve letters hash their remaining bytes too
// and are confirmed by a full byte comparison on a hash hit, so no
// two distinct words ever merge. Only top-10 candidates are ever
// materialised as strings.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

let inPath, outPath;
try {
  const name = readdirSync('/input')[0];
  inPath = '/input/' + name;
  outPath = '/output/' + name.replace(/\.in$/, '.out');
} catch {
  // Local runs: node main.ts <input> <output>
  inPath = process.argv[2];
  outPath = process.argv[3];
}

const buf = readFileSync(inPath);
const n = buf.length;

// Size the table from the file: prose-like text has far fewer
// distinct words than bytes/32; grow (rehash) if that guess is low.
let cap = 1024;
while (cap * 32 < n && cap < 2097152) cap <<= 1;
let mask = cap - 1;
let size = 0;
let T = new Int32Array(cap * 6);

function grow() {
  const oT = T, ocap = cap;
  cap <<= 1;
  mask = cap - 1;
  T = new Int32Array(cap * 6);
  for (let i = 0; i < ocap; i++) {
    const ob = i * 6, c = oT[ob + 3];
    if (c === 0) continue;
    let j = oT[ob] & mask;
    while (T[j * 6 + 3] !== 0) j = (j + 1) & mask;
    const nb = j * 6;
    T[nb] = oT[ob];
    T[nb + 1] = oT[ob + 1];
    T[nb + 2] = oT[ob + 2];
    T[nb + 3] = c;
    T[nb + 4] = oT[ob + 4];
    T[nb + 5] = oT[ob + 5];
  }
}

let i = 0;
while (i < n) {
  let c = buf[i];
  if (c < 97 || c > 122) { i++; continue; }
  const s = i;
  let e1 = 0, e2 = 0, k = 0;
  while (k < 6 && i < n && (c = buf[i]) >= 97 && c <= 122) {
    e1 = (e1 << 5) | (c - 96);
    i++; k++;
  }
  if (k === 6) {
    k = 0;
    while (k < 6 && i < n && (c = buf[i]) >= 97 && c <= 122) {
      e2 = (e2 << 5) | (c - 96);
      i++; k++;
    }
    if (k === 6) {
      while (i < n && (c = buf[i]) >= 97 && c <= 122) i++;
    }
  }
  const len = i - s;
  let hh = Math.imul(e1 ^ e2 ^ len, 0x9e3779b1);
  if (len > 12) {
    for (let q = s + 12; q < i; q++) hh = Math.imul(hh ^ buf[q], 0x9e3779b1);
  }
  hh ^= hh >>> 15;

  let j = hh & mask;
  for (;;) {
    const base = j * 6;
    if (T[base + 3] === 0) {
      T[base] = hh;
      T[base + 1] = s;
      T[base + 2] = len;
      T[base + 3] = 1;
      T[base + 4] = e1;
      T[base + 5] = e2;
      if (++size * 5 > cap * 3) grow();
      break;
    }
    if (T[base] === hh && T[base + 2] === len && T[base + 4] === e1 && T[base + 5] === e2) {
      let eq = true;
      if (len > 12) {
        const st = T[base + 1];
        for (let q = 12; q < len; q++) {
          if (buf[st + q] !== buf[s + q]) { eq = false; break; }
        }
      }
      if (eq) { T[base + 3]++; break; }
    }
    j = (j + 1) & mask;
  }
}

// Select the top 10: count descending, word ascending on ties.
// Most slots are rejected on count alone, without building a string.
const top = [];
for (let slot = 0; slot < cap; slot++) {
  const base = slot * 6;
  const c = T[base + 3];
  if (c === 0) continue;
  if (top.length === 10 && c < top[9][1]) continue;
  const w = buf.toString('latin1', T[base + 1], T[base + 1] + T[base + 2]);
  if (top.length === 10 && c === top[9][1] && w > top[9][0]) continue;
  let j = top.length;
  while (j > 0 && (top[j - 1][1] < c || (top[j - 1][1] === c && top[j - 1][0] > w))) j--;
  top.splice(j, 0, [w, c]);
  if (top.length > 10) top.length = 10;
}

let out = '';
for (const [w, c] of top) out += w + ' ' + c + '\n';
try {
  writeFileSync(outPath, out);
} catch {
  mkdirSync(outPath.slice(0, outPath.lastIndexOf('/')), { recursive: true });
  writeFileSync(outPath, out);
}
