// Compile trusted repository examples in batches. Each example has its own
// scope, with only its entry point renamed. This avoids thousands of processes.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

function execute(dir, file, args) {
  const child = spawnSync(file, args, {
    cwd: dir, stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024
  });
  if (child.error) throw child.error;
  if (child.status !== 0) throw new Error(file + ' failed\n' + child.stderr.slice(0,2400));
  return child.stdout;
}

export function runNative(programs, lang) {
  const directory = mkdtempSync(join(tmpdir(), 'decomplieme-compile-'));
  const java = lang === 'java', cpp = lang === 'cpp';
  const file = java ? 'Batch.java' : cpp ? 'batch.cpp' : 'batch.c';
  const imports = new Set(), calls = [];
  const sources = programs.map(({ id, code }, i) => {
    const name = 'Item' + i;
    const body = code.replace(/^(#include .*|import .*;|using namespace std;)\n/gm, line => {
      imports.add(line);
      return '';
    });
    if (java) {
      calls.push(`${name}.main(args);`);
      return '// ' + id + '\n' + body.replace('class Main {', `class ${name} {`);
    }
    const marker = `#line 1 "${id}"\n`;
    if (cpp) {
      calls.push(`${name}::runTask();`);
      return marker + 'namespace ' + name + ' {\n' + body.replace('int main(', 'int runTask(') + '\n}';
    }
    calls.push(name + '_main();');
    const symbols = [...body.matchAll(/^(?:int|void|double) (\w+)\(/gm)].map(m => m[1]);
    return [marker, ...symbols.map(f => `#define ${f} ${name}_${f}`), body, ...symbols.map(f => '#undef ' + f)].join('\n');
  });
  const wrapper = java ? 'class Batch { public static void main(String[] args) {\n' + calls.join('\n') + '\n}}'
    : 'int main(void) {\n' + calls.join('\n') + '\nreturn 0;\n}';
  try {
    writeFileSync(join(directory, file), [...imports].join('') + sources.join('\n') + '\n' + wrapper);
    if (java) execute(directory, 'javac', ['--release', '17', '-encoding', 'UTF-8', file]);
    else execute(directory, cpp ? 'g++' : 'gcc', [cpp ? '-std=c++17' : '-std=c17', '-pedantic-errors', '-O0', file, '-o', 'batch']);
    const printed = java ? execute(directory, 'java', ['Batch']) : execute(directory, join(directory,'batch'), []);
    const rows = printed.trimEnd().split(/\r?\n/);
    assert.equal(rows.length, programs.length, lang);
    return new Map(programs.map((p,i) => [p.id, rows[i].trimEnd()]));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
