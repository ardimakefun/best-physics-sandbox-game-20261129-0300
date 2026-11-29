// main.ts — penyalin + pembangun dossier untuk entry physics sandbox.
//
// Alur:
//   1. Salin seluruh game/ dari repo ke <output>/game.
//   2. Salin screenshots/ (kalau ada) ke <output>/screenshots.
//   3. Minta ./vendor/makefun-game.ts membangun dossier dari hasil
//      salinan itu, lalu tulis ke <output>/dossier.json.
// Aturan isi dossier (batas ukuran, jumlah file, dst.) hidup di vendor;
// file ini hanya menyiapkan bahan dan memanggilnya.

import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

// Folder repo = folder tempat main.ts ini berada.
const REPO_DIR = fileURLToPath(new URL('.', import.meta.url));

// Folder output: env MAKEFUN_OUTPUT_DIR, default /output (container juri).
const OUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// Batas dossier sesuai RULES kit.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

interface FileInfo {
  path: string;
  size: number;
}

// Kumpulkan semua file di bawah root beserta ukurannya.
async function collectFiles(root: string): Promise<FileInfo[]> {
  const found: FileInfo[] = [];
  async function walk(dir: string): Promise<void> {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.isFile()) {
        found.push({ path: full, size: (await stat(full)).size });
      }
    }
  }
  await walk(root);
  return found;
}

// True kalau buffer diawali magic byte JPEG (FF D8 FF) atau PNG (89 50 4E 47).
function looksLikePhoto(head: Buffer): boolean {
  const jpeg = head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  const png = head.length >= 4 && head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
  return jpeg || png;
}

// Pemeriksaan awal (advisory, hanya mencetak): index.html ada, screenshot
// berupa foto betulan, jumlah + ukuran file masih di bawah caps.
async function preflight(gameDir: string, shotsDir: string): Promise<void> {
  const notes: string[] = [];
  if (!existsSync(join(gameDir, 'index.html'))) {
    notes.push('PERINGATAN: game/index.html tidak ditemukan');
  }
  const gameFiles = await collectFiles(gameDir);
  const gameBytes = gameFiles.reduce((sum, f) => sum + f.size, 0);
  if (gameFiles.length > CAPS.game_max_files) {
    notes.push(`PERINGATAN: file game ${gameFiles.length} melebihi batas ${CAPS.game_max_files}`);
  }
  if (gameBytes > CAPS.game_max_bytes) {
    notes.push(`PERINGATAN: ukuran game ${gameBytes} melebihi batas ${CAPS.game_max_bytes}`);
  }
  if (existsSync(shotsDir)) {
    const shots = await collectFiles(shotsDir);
    if (shots.length > CAPS.screenshots.max) {
      notes.push(`PERINGATAN: screenshot ${shots.length} melebihi batas ${CAPS.screenshots.max}`);
    }
    for (const shot of shots) {
      const head = (await readFile(shot.path)).subarray(0, 8);
      if (!looksLikePhoto(head)) {
        notes.push(`PERINGATAN: ${shot.path} bukan JPEG/PNG (magic byte tidak cocok)`);
      }
      if (shot.size > CAPS.screenshots.max_bytes) {
        notes.push(`PERINGATAN: ${shot.path} (${shot.size} byte) melebihi batas ${CAPS.screenshots.max_bytes}`);
      }
    }
  }
  console.log(`preflight: ${gameFiles.length} file game, ${gameBytes} byte`);
  for (const note of notes) {
    console.error(note);
  }
}

async function run(): Promise<void> {
  await mkdir(OUT_DIR, { recursive: true });

  const gameFrom = join(REPO_DIR, 'game');
  const gameTo = join(OUT_DIR, 'game');
  await rm(gameTo, { recursive: true, force: true });
  await cp(gameFrom, gameTo, { recursive: true });

  const shotsFrom = join(REPO_DIR, 'screenshots');
  const shotsTo = join(OUT_DIR, 'screenshots');
  await rm(shotsTo, { recursive: true, force: true });
  await mkdir(shotsTo, { recursive: true });
  if (existsSync(shotsFrom)) {
    await cp(shotsFrom, shotsTo, { recursive: true });
  }

  await preflight(gameTo, shotsTo);

  let dossier: unknown;
  try {
    dossier = await buildDossier(OUT_DIR, CAPS);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`dossier gagal ditulis: ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }

  // buildDossier mengembalikan byte dossier (Uint8Array): tulis byte itu
  // apa adanya. String ditulis langsung; objek lain diserialisasi JSON.
  let bytes: Uint8Array;
  if (typeof dossier === 'string') {
    bytes = new TextEncoder().encode(dossier);
  } else if (dossier instanceof Uint8Array) {
    bytes = dossier;
  } else {
    bytes = new TextEncoder().encode(`${JSON.stringify(dossier, null, 2)}\n`);
  }
  await writeFile(join(OUT_DIR, 'dossier.json'), bytes);
  console.log(`dossier ditulis: ${join(OUT_DIR, 'dossier.json')} (${bytes.length} byte)`);
}

await run();
