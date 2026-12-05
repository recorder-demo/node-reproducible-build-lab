import { mkdir, readdir, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const sourceDir = path.join(root, 'src');
const outputDir = path.join(root, 'dist');

await mkdir(path.join(outputDir, 'assets'), { recursive: true });

const clientDir = path.join(sourceDir, 'client');
const assetDir = path.join(sourceDir, 'assets');

await copyFile(
  path.join(clientDir, 'index.html'),
  path.join(outputDir, 'index.html')
);

await copyFile(
  path.join(clientDir, 'app.js'),
  path.join(outputDir, 'assets', 'app.js')
);

const assets = (await readdir(assetDir)).sort();

for (const asset of assets) {
  await copyFile(
    path.join(assetDir, asset),
    path.join(outputDir, 'assets', asset)
  );
}

const buildInfo = {
  application: 'Fieldbook',
  version: '1.0.0'
  // builtAt: new Date().toISOString(),
  // nodeVersion: process.version
};

await writeFile(
  path.join(outputDir, 'build-info.json'),
  JSON.stringify(buildInfo, null, 2) + '\n'
);

console.log(`Build completed: ${outputDir}`);
