import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/challenges.js';
import { runExamples } from '../tools/run-examples.mjs';

test('the original Python predictions, traces, bug reports and examples match the lessons', () => {
  const items = globalThis.DeComplieMe.challenges.filter(c => c.language === 'Python');
  const programs = items.map(({id, code}) => ({ id, lang: 'py', code }));
  const find = id => programs.find(p => p.id === id);
  const weekend = find('weekend');
  programs.push({ ...weekend, id: 'saturday', code: weekend.code.replace(' or ', ' and ') });
  programs.push({ ...weekend, id: 'weekday', code: weekend.code.replace(' or ', ' and ').replace('("Sat")', '("Mon")') });
  find('counts').code += '\nprint(visits(["home", "shop", "home"]))';
  find('dedupe').code += '\nprint(list(unique([{"id": 1, "v": 8}, {"id": 1, "v": 2}, {"id": 3}])))';
  const result = runExamples(programs);
  for (const c of items.filter(c => c.mode === 'trace' || c.mode === 'predict')) {
    assert.equal(result.get(c.id), c.choices[c.answer], c.id);
  }
  assert.equal(result.get('weekend'), 'True');
  assert.equal(result.get('saturday'), 'False');
  assert.equal(result.get('weekday'), 'True');
  assert.equal(result.get('notes'), "['plan', 'review']");
  assert.equal(result.get('counts'), "{'home': 2, 'shop': 1}");
  assert.equal(result.get('dedupe'), "[{'id': 1, 'v': 8}, {'id': 3}]");
});
