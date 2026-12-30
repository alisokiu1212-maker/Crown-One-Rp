import fs from 'node:fs/promises';
import path from 'node:path';

async function copyDirectory(source, destination) {
  await fs.mkdir(destination, { recursive: true });
  for (const entry of await fs.readdir(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);
    if (entry.isDirectory()) await copyDirectory(from, to);
    else await fs.copyFile(from, to);
  }
}

const moduleRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'node_modules', 'three');
await copyDirectory(path.join(moduleRoot, 'examples/jsm/libs/basis'), 'public/basis');
await copyDirectory(path.join(moduleRoot, 'examples/jsm/libs/draco'), 'public/draco');
console.log('KTX2/Basis and Draco decoders copied.');
