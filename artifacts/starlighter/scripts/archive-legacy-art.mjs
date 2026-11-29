// Run once per explicitly approved new baseline, not on every build.
// This indexes existing files in place; it never changes or copies production art.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const artifact = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = path.join(artifact, 'public/art');
const assets = [];
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(fullPath);
    else if (/\.(png|jpe?g|webp|svg|gif)$/i.test(entry.name)) {
      const bytes = await readFile(fullPath);
      const relative = path.relative(root, fullPath).replaceAll(path.sep, '/');
      assets.push({
        path: relative,
        group: relative.startsWith('studies/') ? 'Studien' : relative.startsWith('rigs/') ? 'Alte Rigs' : 'Originale',
        bytes: bytes.length,
        sha256: createHash('sha256').update(bytes).digest('hex'),
      });
    }
  }
}
await walk(root);
assets.sort((a, b) => a.path.localeCompare(b.path, 'en'));
const manifest = {
  format: 'starlighter-legacy-art-archive',
  version: 1,
  baseline: 'cb20a3e',
  purpose: 'Historischer Bestand vor dem eigenständigen Grafik-Neustart. Keine automatische Grafikfreigabe.',
  assets,
};
await writeFile(path.join(artifact, 'src/dev/legacyArtManifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Indexed ${assets.length} legacy images in place; production bytes unchanged.`);
