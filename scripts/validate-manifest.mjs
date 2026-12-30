import fs from 'node:fs/promises';
const file = 'public/assets/processed/assets.manifest.json';
const manifest = JSON.parse(await fs.readFile(file, 'utf8'));
if (!Array.isArray(manifest.assets)) throw new Error('Manifest assets must be an array');
const ids = new Set();
for (const asset of manifest.assets) {
  if (!asset.id || !asset.url || ids.has(asset.id)) throw new Error(`Invalid or duplicate asset: ${asset.id}`);
  ids.add(asset.id);
}
console.log(`Manifest OK: ${manifest.assets.length} assets.`);
