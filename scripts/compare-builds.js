
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const archivePath = path.join(
  root,
  'release',
  'fieldbook-1.0.0.tar.gz'
);

function sha256(content) {
  return createHash('sha256')
    .update(content)
    .digest('hex');
}

async function checksums(directory) {
  const results = {};

  async function walk(current) {
    const entries = await readdir(current, {
      withFileTypes: true
    });

    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);

      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (entry.isFile()) {
        const relative = path.relative(directory, fullPath);
        const content = await readFile(fullPath);

        results[relative] = sha256(content);
      }
    }
  }

  await walk(directory);
  return results;
}

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: 'utf8',
    stdio: 'inherit'
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(' ')} failed with status ${result.status}`
    );
  }
}

function validateMetadata(metadata, buildStartedAt, buildFinishedAt) {
  const requiredFields = [
    'application',
    'version',
    'nodeVersion',
    'builtAt'
  ];

  for (const field of requiredFields) {
    if (
      typeof metadata[field] !== 'string' ||
      metadata[field].length === 0
    ) {
      throw new Error(`Invalid or missing metadata field: ${field}`);
    }
  }

  const timestamp = Date.parse(metadata.builtAt);

  const validIsoTimestamp =
    Number.isFinite(timestamp) &&
    new Date(timestamp).toISOString() === metadata.builtAt;

  const timestampMatchesExecution =
    validIsoTimestamp &&
    timestamp >= buildStartedAt &&
    timestamp <= buildFinishedAt;

  if (!timestampMatchesExecution) {
    throw new Error(
      `Build timestamp does not match execution window: ${metadata.builtAt}`
    );
  }

  const stableMetadata = Object.fromEntries(
    Object.entries(metadata)
      .filter(([key]) => key !== 'builtAt')
      .sort(([a], [b]) => a.localeCompare(b))
  );

  return stableMetadata;
}

async function buildSnapshot(name) {
  run('npm', ['run', 'clean']);

  const buildStartedAt = Date.now();

  run('npm', ['run', 'build']);

  const buildFinishedAt = Date.now();

  run('npm', ['run', 'package']);

  const metadataPath = path.join(distDir, 'build-info.json');

  const metadata = JSON.parse(
    await readFile(metadataPath, 'utf8')
  );

  const stableMetadata = validateMetadata(
    metadata,
    buildStartedAt,
    buildFinishedAt
  );

  const snapshot = await checksums(distDir);

  const archiveChecksum = sha256(
    await readFile(archivePath)
  );

  delete snapshot['build-info.json'];

  console.log(`\n${name} deterministic payload checksums:`);
  console.log(snapshot);

  console.log(`${name} build timestamp: ${metadata.builtAt}`);
  console.log(`${name} archive SHA-256: ${archiveChecksum}`);

  return {
    snapshot,
    stableMetadata,
    builtAt: metadata.builtAt,
    archiveChecksum
  };
}

async function main() {
  const first = await buildSnapshot('Build 1');
  const second = await buildSnapshot('Build 2');

  const allFiles = new Set([
    ...Object.keys(first.snapshot),
    ...Object.keys(second.snapshot)
  ]);

  const missingOrExtraFiles = [...allFiles].filter(
    file =>
      !Object.hasOwn(first.snapshot, file) ||
      !Object.hasOwn(second.snapshot, file)
  );

  const payloadDifferences = [...allFiles].filter(
    file =>
      Object.hasOwn(first.snapshot, file) &&
      Object.hasOwn(second.snapshot, file) &&
      first.snapshot[file] !== second.snapshot[file]
  );

  const metadataMatches =
    JSON.stringify(first.stableMetadata) ===
    JSON.stringify(second.stableMetadata);

  const timestampsValidAndDistinct =
    first.builtAt !== second.builtAt;

  console.log('\nMissing or extra payload files:');
  console.log(
    missingOrExtraFiles.length
      ? missingOrExtraFiles.join('\n')
      : 'None'
  );

  console.log('\nPayload checksum differences:');
  console.log(
    payloadDifferences.length
      ? payloadDifferences.join('\n')
      : 'None'
  );

  console.log('\nStable metadata:');
  console.log(metadataMatches ? 'MATCH' : 'DIFFERENT');

  console.log('\nExecution timestamps:');
  console.log(`Build 1: ${first.builtAt}`);
  console.log(`Build 2: ${second.builtAt}`);
  console.log(
    `Distinct timestamps: ${timestampsValidAndDistinct ? 'YES' : 'NO'}`
  );

  console.log('\nRelease archive SHA-256:');
  console.log(`Build 1: ${first.archiveChecksum}`);
  console.log(`Build 2: ${second.archiveChecksum}`);
  console.log(
    first.archiveChecksum === second.archiveChecksum
      ? 'Raw archives: MATCH'
      : 'Raw archives: DIFFERENT'
  );

  const reproducible =
    missingOrExtraFiles.length === 0 &&
    payloadDifferences.length === 0 &&
    metadataMatches &&
    timestampsValidAndDistinct;

  console.log(
    `\nResult: ${
      reproducible
        ? 'REPRODUCIBLE PAYLOAD'
        : 'NON-REPRODUCIBLE PAYLOAD'
    }`
  );

  process.exitCode = reproducible ? 0 : 1;
}

main().catch(error => {
  console.error('\nReproducibility check failed:');
  console.error(error.message);
  process.exitCode = 1;
});
