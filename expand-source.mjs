import { readdirSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const chunksDirectory = path.join(root, 'source-chunks');
const archive = path.join(root, '.studysprint-source.tar.gz');

try {
  const files = readdirSync(chunksDirectory)
    .filter((name) => /^part-\d{2}\.txt$/.test(name))
    .sort();
  if (files.length === 0) throw new Error('StudySprint source chunks are missing.');

  const encoded = files.map((name) => readFileSync(path.join(chunksDirectory, name), 'utf8').trim()).join('');
  if (!encoded || encoded.length % 4 !== 0) throw new Error('StudySprint source bundle is incomplete.');
  writeFileSync(archive, Buffer.from(encoded, 'base64'));

  const result = spawnSync('tar', ['-xzf', archive, '-C', root], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
} catch (error) {
  console.error('Could not restore StudySprint source:', error instanceof Error ? error.message : error);
  process.exit(1);
} finally {
  try { unlinkSync(archive); } catch { /* No temporary archive was left behind. */ }
}
