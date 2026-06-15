import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const PROTECTED_BRANCHES = new Set(['main', 'master']);
const ALLOWED_TYPES = new Set([
  'feat',
  'fix',
  'refactor',
  'test',
  'docs',
  'perf',
  'chore',
  'build',
  'ci',
]);
const SCOPE_REQUIRED = new Set([
  'feat',
  'fix',
  'refactor',
  'test',
]);
const VAGUE_SUBJECTS = new Set([
  'wip',
  'update',
  'misc',
  'cleanup',
  'tag',
  'split',
  'fix',
  'fixes',
  'fixed',
  'remove logs',
  'fix bug',
  'fix typo',
  'changes',
  'stuff',
]);
const TASK_ID_RE = /\bGS-[0-9]|\bP[0-9]-[0-9]|\bphase [0-9]|\bphase [a-z]\b|§[0-9]/i;
const FORMAT_RE = /^(?<type>[a-z]+)(?:\((?<scope>[a-z0-9-]+)\))?: (?<subject>.+)$/;
// game-shared cuts releases with `npm version`, which auto-commits a bare semver
// subject (e.g. "1.0.90" or "1.0.90-master"). Exempt that one shape.
const VERSION_COMMIT_RE = /^\d+\.\d+\.\d+(-[a-z0-9.]+)?$/i;

function validateSubject(subject) {
  const v = [];
  if (!subject || !subject.trim()) {
    v.push('empty subject');
    return v;
  }
  if (VERSION_COMMIT_RE.test(subject.trim())) return v;
  if (subject.length > 72) v.push(`subject > 72 chars (${subject.length})`);

  const m = subject.match(FORMAT_RE);
  if (!m) {
    v.push('not \'type(scope): subject\' format');
    return v;
  }
  const { type: ctype, scope, subject: text } = m.groups;

  if (!ALLOWED_TYPES.has(ctype)) {
    v.push(`invalid type '${ctype}' (allowed: ${[...ALLOWED_TYPES].sort().join(', ')})`);
  }
  if (SCOPE_REQUIRED.has(ctype) && !scope) v.push(`type '${ctype}' requires (scope)`);
  if (text.endsWith('.')) v.push('trailing period');

  const firstAlpha = text.match(/[a-zA-Z]/)?.[0];
  if (firstAlpha && firstAlpha === firstAlpha.toUpperCase()) {
    const firstWord = text.split(/\s+/)[0];
    const letters = firstWord.replace(/[^a-zA-Z]/g, '');
    const isAllCaps = letters.length > 0 && letters === letters.toUpperCase();
    if (!isAllCaps) v.push(`subject should start lowercase (got '${firstWord}')`);
  }

  if (TASK_ID_RE.test(text)) v.push('task ID in subject - describe the work, not the doc item');
  if (VAGUE_SUBJECTS.has(text.toLowerCase().trim())) v.push(`vague subject '${text}'`);

  return v;
}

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

const msgFile = process.argv[2];
if (!msgFile) {
  console.error('usage: validate-commit-msg.mjs <file>');
  process.exit(2);
}

const raw = readFileSync(msgFile, 'utf8');
const nonComment = raw.split('\n').filter(l => !l.startsWith('#'));
const subject = (nonComment.find(l => l.trim()) || '').trim();
const subjectIdx = nonComment.findIndex(l => l.trim());
const body = nonComment.slice(subjectIdx + 1).join('\n').trim();

const violations = [];

const branch = currentBranch();
if (PROTECTED_BRANCHES.has(branch)) {
  violations.push(`on protected branch '${branch}' - switch to a topic branch (\`git switch -c <type>/<topic>\`)`);
}

if (!VERSION_COMMIT_RE.test(subject)) {
  if (body) violations.push('commit body not allowed - subject only');
  if (/Co-Authored-By/i.test(raw)) violations.push('Co-Authored-By trailer not allowed');
  if (/Generated with.*Claude|\u{1F916}/u.test(raw)) violations.push('Claude attribution not allowed');
}

violations.push(...validateSubject(subject));

if (violations.length > 0) {
  console.error('\nCommit rejected:');
  for (const v of violations) console.error(`  - ${v}`);
  console.error('\nSee docs/workflow/git-conventions.md');
  console.error('Bypass: SKIP_PRECOMMIT=1 git commit ...');
  process.exit(1);
}
