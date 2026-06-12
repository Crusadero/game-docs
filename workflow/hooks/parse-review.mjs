let raw = '';
process.stdin.on('data', c => raw += c);
process.stdin.on('end', () => {
  try {
    const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) {
      process.stderr.write('parse-review: no JSON object found in agent output\n');
      process.stdout.write('parse-error');
      return;
    }
    const obj = JSON.parse(match[0]);

    if (obj.verdict === 'allow') {
      process.stdout.write('allow');
      return;
    }

    if (obj.verdict === 'block') {
      if (Array.isArray(obj.violations) && obj.violations.length > 0) {
        process.stderr.write('\nViolations:\n');
        for (const v of obj.violations) {
          const file = v.file || '?';
          const line = v.line ?? '?';
          const rule = v.rule || '?';
          const reason = v.reason || '?';
          const snippet = (v.snippet || '').replace(/\s+/g, ' ').trim();
          process.stderr.write(`  ${file}:${line} [${rule}] — ${reason}\n`);
          if (snippet) process.stderr.write(`    > ${snippet}\n`);
        }
      } else {
        process.stderr.write('block verdict with no violations listed\n');
      }
      process.stdout.write('block');
      return;
    }

    process.stderr.write(`parse-review: unknown verdict ${JSON.stringify(obj.verdict)}\n`);
    process.stdout.write('parse-error');
  } catch (e) {
    process.stderr.write(`parse-review: ${e.message}\n`);
    process.stderr.write(`raw (first 800 chars):\n${raw.slice(0, 800)}\n`);
    process.stdout.write('parse-error');
  }
});
