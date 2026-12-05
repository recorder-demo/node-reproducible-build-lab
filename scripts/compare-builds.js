
import { createHash } from 'node:crypto';
import { readdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();

async function checksums(directory) {
  const results = {};

  async function walk(current) {
    const entries = await readdir(current, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);

      if (entry.isDirectory()) {
        await walk(fullPath);
      } else {
        const relative = path.relative(directory, fullPath);
        const content = await readFile(fullPath);

        results[relative] = createHash('sha256')
          .update(content)
          .digest('hex');
      }
    }
  }

  await walk(directory);
  return results;
}

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: 'inherit'
  });

  if (result.status !== 0) {
    throw new Error(`${command} failed`);
  }
}

async function buildSnapshot(name) {
  run('npm', ['run', 'clean']);
  run('npm', ['run', 'build']);
  run('npm', ['run', 'package'])

  const snapshot = await checksums(path.join(root, 'dist'));

  const archive = await readFile(
    path.join(root, 'release', 'fieldbook-1.0.0.tar.gz')
  );
  const archieveChecksum = createHash('sha256')
  .update(archive)
  .digest('hex');

  console.log(`\n${name} checksums:`);
  console.log(snapshot);

  return {snapshot, archieveChecksum};
}

const first = await buildSnapshot('Build 1');
const second = await buildSnapshot('Build 2');

const files = new Set([
  ...Object.keys(first.snapshot),
  ...Object.keys(second.snapshot)
]);

const differences = [...files].filter(
  file => first.snapshot[file] !== second.snapshot[file]
);

console.log('\nDiffering files:');

if (differences.length === 0) {
  console.log('None');
} else {
  for (const file of differences) {
    console.log(`DIFFERENT: ${file}`);
  }
}

const archieveMatches = first.archieveChecksum === second.archieveChecksum

console.log(`\nRelease archieve: ${archieveMatches ? 'MATCH': 'DIFFERENT'}`);
const reproducible = differences.length === 0 && archieveMatches;

console.log(
`\nResult: ${reproducible ? 'REPRODUCIBLE': 'NON-REPRODUCIBLE'}`
);

process.exitCode = reproducible === 0 ? 0 : 1;
