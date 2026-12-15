import {
  existsSync,
  readdirSync,
  readFileSync,
  writeFileSync,
  unlinkSync,
} from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const embeddedArchive = path.join(root, 'source-bundle.tar.gz');
const chunksDirectory = path.join(root, 'source-chunks');
const temporaryArchive = path.join(root, '.studysprint-source.tar.gz');

let archiveToExtract = embeddedArchive;

try {
  // Prefer the committed archive. The chunked fallback supports exports where
  // a file uploader omitted the binary archive but retained text-safe chunks.
  if (!existsSync(embeddedArchive)) {
    const files = readdirSync(chunksDirectory)
      .filter((name) => /^part-\\d{2}\\.txt$/.test(name))
      .sort();

    if (files.length === 0) {
      throw new Error('StudySprint source bundle and source chunks are missing.');
    }

    const encoded = files
      .map((name) => readFileSync(path.join(chunksDirectory, name), 'utf8').trim())
      .join('');

    if (!encoded || encoded.length % 4 !== 0) {
      throw new Error('StudySprint source bundle is incomplete.');
    }

    writeFileSync(temporaryArchive, Buffer.from(encoded, 'base64'));
    archiveToExtract = temporaryArchive;
  }

  const result = spawnSync('tar', ['-xzf', archiveToExtract, '-C', root], {
    stdio: 'inherit',
  });

  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Source extraction failed with exit code ${result.status ?? 'unknown'}.`);
  }

  const requiredFiles = [
    path.join(root, 'src', 'main.tsx'),
    path.join(root, 'src', 'App.tsx'),
    path.join(root, 'src', 'components', 'generated', 'StudySprintDashboard.tsx'),
    path.join(root, 'src', 'components', 'generated', 'StudySprintDashboard.css'),
  ];

  const missing = requiredFiles.filter((file) => !existsSync(file));
  if (missing.length) {
    throw new Error(`Source archive is missing required files: ${missing.map((f) => path.relative(root, f)).join(', ')}`);
  }
} catch (error) {
  console.error(
    'Could not restore StudySprint source:',
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
} finally {
  try {
    unlinkSync(temporaryArchive);
  } catch {
    // No temporary archive was created or it was already removed.
  }
}
