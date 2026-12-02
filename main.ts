// Send-X entry program (Node 22, standard library only).
//
// The entry is one public X post carrying a native video about following
// @hammsyyh_, with @hammsyyh_ and one of our play codes in the post's own
// text. The house reads POST.json from this repository and the post itself
// from X; nothing this program writes is scored.
//
// What this program does: read POST.json at the repository root, check it
// names exactly one post address (an x.com/twitter.com status URL with an
// 18-19 digit id), copy it to the output directory, and exit 0 only when
// the check passes.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const POST_PATH = join(BOT_DIR, 'POST.json');

// A post address: https://x.com/<handle>/status/<id> (twitter.com, www. or
// mobile. prefixes, and /i/web/status/<id> are read the same way).
const ADDRESS =
  /^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i\/web\/status\/|[A-Za-z0-9_]+\/status\/)(\d{18,19})(?:[?#].*)?$/;

function fail(message: string): never {
  console.error(`POST.json invalid: ${message}`);
  process.exit(1);
}

let raw: string;
try {
  raw = readFileSync(POST_PATH, 'utf8');
} catch (err) {
  fail(`cannot be read from ${POST_PATH}: ${(err as Error).message}`);
}

if (Buffer.byteLength(raw, 'utf8') > 16 * 1024) {
  fail('larger than 16 KiB');
}

let data: unknown;
try {
  data = JSON.parse(raw);
} catch {
  fail('not valid JSON');
}

if (
  typeof data !== 'object' ||
  data === null ||
  typeof (data as { url?: unknown }).url !== 'string'
) {
  fail('must be an object of the form {"url": "<post address>"}');
}

const url = (data as { url: string }).url.trim();
const match = ADDRESS.exec(url);
if (!match) {
  fail(`not a post address: ${url}`);
}
if (/^0+$/.test(match[1])) {
  fail('post id is a placeholder (all zeros), not a real post');
}

mkdirSync(OUTPUT_DIR, { recursive: true });
copyFileSync(POST_PATH, join(OUTPUT_DIR, 'POST.json'));
console.log(
  `OK: post ${match[1]} validated, POST.json copied to ${OUTPUT_DIR}`,
);
