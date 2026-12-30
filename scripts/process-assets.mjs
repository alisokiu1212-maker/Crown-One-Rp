import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const sourceFile = 'assets.sources.json';
const inputDir = 'assets/source';
const outputDir = 'public/assets/processed';
const manifestPath = path.join(outputDir, 'assets.manifest.json');
const maxBytes = 150 * 1024 * 1024;

await fs.mkdir(inputDir, { recursive: true });
await fs.mkdir(outputDir, { recursive: true });
const config = JSON.parse(await fs.readFile(sourceFile, 'utf8'));
const manifest = { version: 1, generatedAt: new Date().toISOString(), assets: [] };

for (const item of config.assets.filter((entry) => entry.enabled)) {
  if (!item.url.startsWith('https://')) throw new Error(`HTTPS required: ${item.id}`);
  if (!item.license || item.license.includes('RECORD_')) throw new Error(`License missing: ${item.id}`);
  const response = await fetch(item.url, { redirect: 'error' });
  if (!response.ok) throw new Error(`Download failed ${item.id}: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 20 || bytes.length > maxBytes) throw new Error(`Invalid asset size: ${item.id}`);
  const input = path.join(inputDir, `${item.id}.glb`);
  const output = path.join(outputDir, `${item.id}.glb`);
  await fs.writeFile(input, bytes);
  await run('npx', ['gltf-transform', 'validate', input], { maxBuffer: 10 * 1024 * 1024 });
  await run('npx', ['gltf-transform', 'optimize', input, output, '--compress', 'draco', '--texture-compress', 'ktx2'], { maxBuffer: 10 * 1024 * 1024 });
  await run('npx', ['gltf-transform', 'validate', output], { maxBuffer: 10 * 1024 * 1024 });
  const stat = await fs.stat(output);
  manifest.assets.push({
    id: item.id,
    category: item.category,
    license: item.license,
    url: `./${path.relative('public', output).replaceAll(path.sep, '/')}`,
    bytes: stat.size,
    fallback: item.category === 'building' ? 'procedural-building' : 'procedural-vehicle'
  });
}
await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));
console.log(`Manifest generated with ${manifest.assets.length} assets.`);
