import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { create } from 'tar';

const root = process.cwd();
const releaseDir = path.join(root, 'release');

await mkdir(releaseDir, { recursive: true });

const archivePath = path.join(
  releaseDir,
  'fieldbook-1.0.0.tar.gz'
);

await create(
  {
    gzip: true,
    file: archivePath,
    portable: true,
    mtime: new Date('1985-10-26T08:15:00.000Z')
  },
  ['dist']
);

console.log(`Release archive created: ${archivePath}`);