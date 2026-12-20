import { native } from './native.mjs';
import { summaries } from './stages.mjs';

const indent = text => text.split('\n').map(line => line ? '  ' + line : line).join('\n');
const cSort = `for (int i = 1; i < n; i++) {
  int v = a[i], j = i;
  while (j > 0 && a[j-1] > v) {
    a[j] = a[j-1];
    j--;
  }
  a[j] = v;
}`;
const lo = 'min(min(v[0],v[1]), min(v[2],v[3]))';
const hi = 'max(max(v[0],v[1]), max(v[2],v[3]))';
const sum = 'v[0] + v[1] + v[2] + v[3]';
const top = 'int a = max(v[0],v[1]), b = max(v[2],v[3]);\n' +
  'int c = min(v[0],v[1]), d = min(v[2],v[3]);\n';
const count = check => 'int count = 0;\nfor (int i = 0; i < 4; i++) {\n  if (' + check + ') count++;\n}\nint result = count;';
const stages = [
  `int result = ${sum};`,
  `int result = ${hi};`, `int result = ${lo};`,
  'int result = v[3] - v[0];',
  `int high = ${hi};\nint low = ${lo};\nint result = high - low;`,
  'int result = v[0] + v[3];',
  'int result = v[1] + v[2] + v[3];',
  'int result = v[0] + v[1] + v[2];',
  `int total = ${sum};\nint result = (total < 0 ? total-3 : total) / 4;`,
  count('v[i] > v[0]'),
  'int result = 0;\nfor (int i = 0; i < 4; i++) {\n  int j = 0;\n  while (j < i && v[j] != v[i]) j++;\n  if (j == i) result++;\n}',
  'int result = 0;\nfor (int i = 1; i < 4; i++) {\n  if (v[i] > v[result]) result = i;\n}',
  top + 'int result = min(min(a,b), max(c,d));',
  count('v[i] % 2 == 0'),
  'int result = abs(v[0] - v[3]);',
  'int result = v[0] + v[2];',
  count('i > 0 && v[i] > v[i-1]'),
  top + 'int result = max(a,b) + max(min(a,b),max(c,d));'
];

export function program(lang, helpers, main, options = '') {
  if (lang === 'java') {
    const methods = helpers.replace(/^int (\w+)\(/gm, 'static int $1(');
    const imports = [helpers, main, options].join('\n');
    return (imports.includes('Arrays.') ? 'import java.util.Arrays;\n' : '') +
      (/\b(min|max|abs)\(/.test(imports) ? 'import static java.lang.Math.*;\n' : '') +
      'class Main {\n' + (methods ? indent(methods) + '\n\n' : '') +
      '  public static void main(String[] args) {\n' + indent(indent(main)) + '\n  }\n}';
  }
  const cpp = lang === 'cpp';
  const head = cpp ? ['#include <iostream>'] : ['#include <stdio.h>'];
  const all = options + helpers + '\n' + main;
  if (cpp) {
    if (all.includes('abs(')) head.push('#include <cstdlib>');
    if (all.includes('vector<')) head.push('#include <vector>');
    if (all.includes('string')) head.push('#include <string>');
    if (/\b(min|max|sort)\(/.test(all)) head.push('#include <algorithm>');
    head.push('using namespace std;');
  } else {
    if (all.includes('abs(')) head.push('#include <stdlib.h>');
    if (all.includes('strlen(')) head.push('#include <string.h>');
    for (const [f, op] of [['min','<'],['max','>']]) {
      if (all.includes(f+'(')) head.push(`int ${f}(int a, int b) { return a ${op} b ? a : b; }`);
    }
  }
  return head.join('\n') + '\n\n' + (helpers ? helpers + '\n\n' : '') +
    (cpp ? 'int main() {\n' : 'int main(void) {\n') + indent(main) + '\n  return 0;\n}';
}

const nativeOps = {
  last: 'A new match replaces the saved position. What does the last match leave behind?',
  edge: 'The first entry is at zero. The last valid index is n minus one.',
  tails: 'Compare only the entries at positions n minus two and n minus one.',
  inner: 'Start one step after the first entry and stop before the last one.',
  gate: 'Only a nonzero first amount lets the second amount through.',
  matches: 'Two zeroes still form a matching pair.',
  truthy: 'The first value must be positive. Missing fields are represented by −1.',
  merge: 'A value of −1 marks an absent field. Zero is an explicit value.',
  'delete-key': 'The middle position represents b. Missing fields contribute zero.',
  presence: 'Zero represents a value. Only −1 marks a field as missing.',
  weights: 'Each multiplier is one greater than its field index.',
  cardinality: 'Each nonzero frequency contributes exactly one distinct value.',
  'unique-total': 'Use the index of each positive frequency once, regardless of its size.',
  surplus: 'The first copy of a value is free. Count only its remaining copies.',
  'min-index': 'A strict comparison keeps the earlier position when values tie.',
  'reverse-search': 'Allowing equality replaces the saved position on ties.',
  'top-two': 'Ignore entries of eight or more. A new high moves the previous high into second place.',
  expansion: 'Each entry increments two neighboring counters. Count the occupied positions.',
  'default-arg': 'The caller supplies the default factor explicitly here.',
  shadow: 'The parameter inside twice has its own scope, even though the caller also uses x.',
  capture: 'The offset helper receives the input as its second parameter.',
  apply: 'Evaluate the inner call first. Both calls use the same transformation.',
  binding: 'The multiplication updates x before the helper reads it.',
  arguments: 'The helper subtracts both costs, one constant and one remainder.',
  counter: 'Each prefix increment changes x before saving the next reading.',
  freeze: 'The saved integer keeps its old value when x changes.',
  dispatch: 'The remainder selects which branch of apply handles the value.',
  splice: 'The skipped index never gets copied. Every later item moves left by one slot.',
  trim: 'Remove leading and trailing spaces while retaining spaces between characters.',
  words: 'A word starts at a non-space character following a space or at position zero.',
  letters: 'Both uppercase and lowercase letters contribute to the same count.',
  'parity-order': 'Look for the first even entry and remember what happens if there is none.',
  product: 'Start at one and skip every zero. An empty product equals one.'
};
export function nativeHint(lesson) {
  return nativeOps[lesson.key] || lesson.hint;
}

export function nativeCode(lesson, lang, samples, { stage, fold, option = 0 } = {}) {
  const { name, key, skill } = lesson;
  const java = lang === 'java', cpp = lang === 'cpp';
  const spec = native[key];
  const fixes = spec.repairs.map(s => s.replaceAll('measure(', name+'('));
  const text = skill.key === 'strings';
  const object = skill.key === 'objects';
  const scalar = typeof samples[0] === 'number';
  const param = scalar ? 'int x' : text ? (java ? 'char[] x' : cpp ? 'const string& x' : 'const char *x')
    : java ? 'int[] x' : cpp ? 'const vector<int>& x' : 'const int x[], int n';
  const decode = x => {
    if (scalar) return String(x);
    if (text) return JSON.stringify(x) + (java ? '.toCharArray()' : '');
    const row = object ? [x.a ?? -1, x.b ?? -1, x.c ?? -1] : x;
    const data = '{' + row.join(', ') + '}';
    return java ? 'new int[]' + data : cpp ? data : '(int[])' + data + ', ' + row.length;
  };
  let body = spec.body.replace('SORT', java ? 'Arrays.sort(a, 0, n);' : cpp ? 'sort(a, a+n);' : cSort);
  if (!scalar && /\bn\b/.test(body + ' ' + fixes.join(' '))) {
    if (java) body = 'int n = x.length;\n' + body;
    else if (cpp) body = 'int n = (int)x.size();\n' + body;
    else if (text) body = 'int n = (int)strlen(x);\n' + body;
  }
  if (java) body = body.replace(/int (\w+)\[(\d+)\] = \{0\};/g, 'int[] $1 = new int[$2];');
  const fn = `int ${name}(${param}) {\n${indent(body)}\n}`;
  const helper = (object ? '// Positions a, b, c. A missing field is -1.\n' : '') +
    (spec.helper ? spec.helper + '\n' : '') + fn;
  const values = samples.map(x => `${name}(${decode(x)})`);
  const init = java ? 'int[] v = {' : 'int v[] = {';
  const lines = [init, '  ' + values.join(',\n  '), '};'];
  let output = 'v';
  if (stage) {
    lines.push(stages[summaries.indexOf(stage)]);
    output = 'result';
  } else if (fold) {
    let update = fold.js.replaceAll('Math.', '').replace('value % 2 ?', 'value % 2 != 0 ?');
    if (update.startsWith('floor')) update = '(state + value < 0 ? state + value - 1 : state + value) / 2';
    lines.push(`int state = ${fold.start};`, java ? 'int[] history = new int[4];' : 'int history[4];',
      'for (int i = 0; i < 4; i++) {', '  int value = v[i];', `  state = ${update};`, '  history[i] = state;', '}');
    output = 'history';
  }
  const terms = samples.map((_, i) => `${output}[${i}]`);
  if (java) lines.push(`System.out.println(${stage ? output : `Arrays.toString(${output})`});`);
  else if (cpp) lines.push(`cout << ${stage ? output : `"[" << ${terms.join(' << ", " << ')} << "]"`} << "\\n";`);
  else lines.push(stage ? 'printf("%d\\n", result);' :
    `printf("[${terms.map(()=>'%d').join(', ')}]\\n", ${terms.join(', ')});`);
  const raw = program(lang, helper, lines.join('\n'), fixes.join(' ')).replaceAll('measure(', name+'(');
  const source = raw.split('\n');
  const line = needle => source.findIndex(s => s.includes(needle)) + 1;
  const printed = source.findLastIndex(s => /printf\(|cout <<|System.out.print/.test(s)) + 1;
  return {
    code: raw.replace('@', fixes[option]), fixes, site: line('@'), offset: source[line('@') - 1].indexOf('@'), start: line(init),
    printed, state: line('int state ='), update: line('  state = '), record: line('history[i] =')
  };
}
