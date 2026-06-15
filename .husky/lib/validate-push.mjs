import { execSync } from 'node:child_process';

const PROTECTED_BRANCHES = new Set(['main', 'master']);
const ZERO_SHA = '0000000000000000000000000000000000000000';

function currentBranch() {
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', {
      encoding: 'utf8',
      stdio: [
        'ignore',
        'pipe',
        'ignore',
      ],
    }).trim();
  } catch {
    return '';
  }
}

function readStdin() {
  return new Promise((resolve) => {
    let raw = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (c) => (raw += c));
    process.stdin.on('end', () => resolve(raw));
  });
}

const remoteName = process.argv[2] || '';
const lines = (await readStdin()).split('\n').filter(Boolean);

const violations = [];

const branch = currentBranch();
if (PROTECTED_BRANCHES.has(branch)) {
  violations.push(`pushing from protected branch '${branch}'`);
}

for (const line of lines) {
  const [
    , localSha,
    remoteRef,
  ] = line.split(/\s+/);
  if (!remoteRef) continue;
  const refName = remoteRef.replace(/^refs\/heads\//, '');
  if (PROTECTED_BRANCHES.has(refName)) {
    const verb = localSha === ZERO_SHA ? 'deleting' : 'pushing to';
    violations.push(`refspec ${verb} protected branch '${refName}' on remote '${remoteName}'`);
  }
}

if (violations.length > 0) {
  console.error('\nPush rejected:');
  for (const v of violations) console.error(`  - ${v}`);
  console.error('\nSee docs/workflow/git-conventions.md#pipeline');
  console.error('Bypass: SKIP_PREPUSH=1 git push ...');
  process.exit(1);
}
