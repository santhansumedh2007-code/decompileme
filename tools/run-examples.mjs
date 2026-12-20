// Development only. Only run reviewed snippets from this repository here.
// The web app serves static questions. It never executes learner input.
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

export function runExamples(programs) {
  const output = new Map();
  const python = [];
  for (const { id, lang, code } of programs) {
    if (lang === 'py') {
      python.push({ id, code });
      continue;
    }
    const log = value => output.set(id, Array.isArray(value) ? '[' + value.join(', ') + ']' : String(value));
    vm.runInNewContext(code, { console: { log } }, { filename: id, timeout: 1000 });
    assert.ok(output.has(id), id);
  }
  if (python.length) {
    const script = `
import contextlib, io, json, sys
results = {}
for item in json.load(open(sys.argv[1], encoding="utf-8")):
    with contextlib.redirect_stdout(io.StringIO()) as stream:
        exec(compile(item["code"], item["id"], "exec"), {})
        results[item["id"]] = stream.getvalue().strip()
print(json.dumps(results))`;
    const directory = mkdtempSync(join(tmpdir(), 'dcm-examples-'));
    try {
      const file = join(directory, 'examples.json');
      writeFileSync(file, JSON.stringify(python));
      const result = spawnSync('python3', ['-I', '-c', script, file], {
        stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', timeout: 15000, maxBuffer: 4 * 1024 * 1024
      });
      if (result.error) throw result.error;
      assert.equal(result.status, 0, result.stderr);
      for (const [id, value] of Object.entries(JSON.parse(result.stdout))) output.set(id, value);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }
  assert.equal(output.size, programs.length, 'Examples must have distinct keys');
  return output;
}
