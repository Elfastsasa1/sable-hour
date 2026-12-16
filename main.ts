// Sable Hour, the hand-in program (Node 22, standard library only).
//
// The game itself is the folder game/ beside this file: plain static files a desktop browser
// loads with no build step and no network request. This program only hands it in: it copies
// game/ and screenshots/ into the output directory and writes dossier.json, the summary the
// judge reads, with the vendored make.fun library.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// It is written so that two runs produce the same bytes.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's own caps (reference/gate.json): the same numbers every game entry is held to. */
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy one folder of the repository into the output, when the repository has it. */
function handIn(name: string): void {
  const from = join(here, name);
  if (!existsSync(from)) return;
  mkdirSync(join(out, name), { recursive: true });
  cpSync(from, join(out, name), { recursive: true });
}

/** Every entry under a folder, with its size; a link or a special file is named as one. */
function walk(dir: string): { path: string; bytes: number; kind: 'file' | 'directory' | 'other' }[] {
  const found: { path: string; bytes: number; kind: 'file' | 'directory' | 'other' }[] = [];
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop() as string;
    for (const entry of readdirSync(rel === '' ? dir : join(dir, rel), { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      const stats = lstatSync(join(dir, path));
      if (stats.isDirectory()) {
        found.push({ path, bytes: 0, kind: 'directory' });
        stack.push(path);
      } else if (stats.isFile()) {
        found.push({ path, bytes: stats.size, kind: 'file' });
      } else {
        found.push({ path, bytes: 0, kind: 'other' });
      }
    }
  }
  return found;
}

/**
 * Every reason buildDossier would refuse this entry, one line each. buildDossier stops at the
 * first one it meets; this walks the same rules so a local run can print them all at once.
 */
function refusals(): string[] {
  const lines: string[] = [];
  const gameDir = join(out, 'game');
  if (!existsSync(gameDir)) {
    lines.push('dossier: game/ is missing (it holds the static files, index.html at its root)');
  } else {
    const entries = walk(gameDir);
    const files = entries.filter((entry) => entry.kind === 'file');
    const bytes = files.reduce((sum, entry) => sum + entry.bytes, 0);
    for (const entry of entries) {
      if (entry.kind === 'other') lines.push(`dossier: game/${entry.path} is a link or a special file (game/ holds plain files and directories only)`);
      if (Buffer.byteLength(entry.path) > caps.game_path_max_bytes!) lines.push(`dossier cap: game/${entry.path} is a path over ${caps.game_path_max_bytes} bytes`);
    }
    if (entries.length > caps.game_max_files!) lines.push(`dossier cap: game/ has ${entries.length} files and directories (max ${caps.game_max_files})`);
    if (bytes > caps.game_max_bytes!) lines.push(`dossier cap: game/ comes to ${bytes} bytes (max ${caps.game_max_bytes})`);
    const index = files.find((entry) => entry.path === 'index.html');
    if (index === undefined) lines.push('dossier: game/index.html is missing (the page a browser opens)');
    else if (index.bytes > 1024 * 1024) lines.push(`dossier cap: game/index.html is ${index.bytes} bytes (max 1048576)`);
  }
  const shotsDir = join(out, 'screenshots');
  if (!existsSync(shotsDir)) {
    lines.push('dossier: screenshots/ is missing (it holds 3 or 4 PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = walk(shotsDir)
      .filter((entry) => entry.kind === 'file' && !entry.path.startsWith('.'))
      .map((entry) => entry.path)
      .sort();
    if (shots.length === 0) lines.push('dossier: screenshots/ holds no image');
    if (shots.length > caps.screenshots!.max) lines.push(`dossier cap: screenshots/ has ${shots.length} files (max ${caps.screenshots!.max}): ${shots.join(', ')}`);
    for (const name of shots) {
      const stats = lstatSync(join(shotsDir, name));
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) lines.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters`);
      if (stats.size > caps.screenshots!.max_bytes) lines.push(`dossier cap: screenshots/${name} is ${stats.size} bytes (max ${caps.screenshots!.max_bytes})`);
    }
  }
  return lines;
}

mkdirSync(out, { recursive: true });
handIn('game');
handIn('screenshots');

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const entries = walk(join(out, 'game')).length;
  const shots = walk(join(out, 'screenshots')).filter((entry) => entry.kind === 'file').length;
  console.log(`handed in game/ (${entries} entries) and screenshots/ (${shots} files) with dossier.json`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  const lines = refusals();
  console.error(`main.ts: no dossier.json written: buildDossier refuses this entry (${lines.length} reasons):`);
  for (const line of lines) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at the first it met: ${error.message})`);
  process.exitCode = 1;
}
