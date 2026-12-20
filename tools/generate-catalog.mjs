import { adaptOriginals } from '../catalog/originals.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { skills } from '../catalog/skills.mjs';
import { scriptRepairs } from '../catalog/paired-repairs.mjs';
import { repairs } from '../catalog/repairs.mjs';
import { folds, summaries } from '../catalog/stages.mjs';
import { runExamples } from './run-examples.mjs';
import { runNative } from './run-native.mjs';
import { nativeCode, nativeHint } from '../catalog/compiled.mjs';
import { native } from '../catalog/native.mjs';
import { stripTypeScriptTypes } from 'node:module';

const originals = {
  discount: 'branches', weekend: 'branches', inventory: 'loops', labels: 'strings',
  playlist: 'arrays', cart: 'loops', checkpoints: 'loops', counts: 'objects',
  rank: 'ordering', notes: 'functions', buffer: 'arrays', cache: 'functions',
  'late-binding': 'functions', snapshot: 'objects', pipeline: 'functions', dedupe: 'sets'
};
const print = (lang, expr) => lang === 'js' ? `console.log(${expr});` : `print(${expr})`;
const assign = (lang, name, value) => lang === 'js' ? `const ${name} = ${value};` : `${name} = ${value}`;
const mapRows = (lang, subject, name = 'measure') => lang === 'js' ? `${subject}.map(${name})` : `[${name}(x) for x in ${subject}]`;
const literal = value => JSON.stringify(value).replaceAll(',', ', ').replaceAll(':', ': ');
const inputs = rows => literal(rows).length > 46 ? '[\n  ' + rows.map(literal).join(',\n  ') + '\n]' : literal(rows);
const lineCount = text => text.split('\n').length;
const cap = s => s[0].toUpperCase() + s.slice(1);
function define(lang, body, name = 'measure') {
  body = body.replaceAll('measure(', name + '(');
  if (!body.includes('\n')) body = 'return ' + body + (lang === 'js' ? ';' : '');
  const indented = body.split('\n').map(line => (lang === 'js' ? '  ' : '    ') + line).join('\n');
  return lang === 'js' ? `function ${name}(x) {\n${indented}\n}` : `def ${name}(x):\n${indented}`;
}

// Repeatable choices, independent of the user's clock and browser.
function seed(key) {
  let h = 5381;
  for (const ch of key) h = Math.imul(h, 33) ^ ch.charCodeAt(0);
  return h >>> 0;
}
function mix(array, initialSeed) {
  const items = [...array];
  let h = initialSeed;
  for (let i = items.length - 1; i > 0; --i) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const j = Math.floor(h / 4294967296 * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
function quiz(id, right, alternatives) {
  const answers = [...new Set([right, ...alternatives])].slice(0, 4);
  assert.equal(answers.length, 4, id);
  const choices = mix(answers, seed(id + '/choices'));
  return { choices, answer: choices.indexOf(right) };
}

const lessons = skills.flatMap(skill => skill.lessons.map(lesson => ({ ...lesson, skill })));
const programs = [];
for (const lesson of lessons) {
  const { key, skill: { samples } } = lesson;
  for (const lang of ['js', 'py']) {
    const [original, ...alternatives] = scriptRepairs(key, lang);
    assert.equal(lesson[lang].split(original).length, 2, key + ' needs one repair location');
    [original, ...alternatives].forEach((option, i) => programs.push({
      id: key + lang + i, lang, code: [define(lang, lesson[lang].replace(original, option)),
        assign(lang, 'rows', inputs(samples)), print(lang, mapRows(lang, 'rows'))].join('\n')
    }));
  }
}
const examples = runExamples(programs);
const nativeSamples = lessons.flatMap(lesson => native[lesson.key].repairs.map((_, option) => ({
  id: lesson.key + option, code: nativeCode(lesson, 'c', lesson.skill.samples, { option }).code
})));
const nativeResults = runNative(nativeSamples, 'c');
for (const lesson of lessons) {
  const { key, skill: { samples } } = lesson;
  const expected = JSON.parse(examples.get(key + 'js0'));
  assert.deepEqual(JSON.parse(examples.get(key + 'py0')), expected, key + ' differs between languages');
  assert.ok(expected.every(Number.isSafeInteger) && new Set(expected).size > 1, key);
  lesson.cases = {};
  assert.deepEqual(JSON.parse(nativeResults.get(key+'0')), expected, key + ' native implementation');
  const wrong = [1,2,3,4].map(i => JSON.parse(nativeResults.get(key+i)));
  for (const [i, alt] of wrong.entries()) {
    assert.ok(alt.some((v,j) => v !== expected[j]), key + ' native equivalent ' + native[key].repairs[i+1]);
  }
  lesson.cases.native = samples.map((x,i) => ({ x, result: expected[i], wrong: wrong.map(a => a[i]) }));
  for (const lang of ['js', 'py']) {
    const alternatives = scriptRepairs(key, lang).slice(1).map((_, i) => JSON.parse(examples.get(key + lang + (i+1))));
    for (const [i, alt] of alternatives.entries()) {
      assert.ok(alt.some((v,j) => v !== expected[j]), key + ' equivalent replacement ' + scriptRepairs(key,lang)[i+1]);
    }
    lesson.cases[lang] = samples.map((x, i) => ({ x, result: expected[i], wrong: alternatives.map(a => a[i]) }));
  }
  // Preserve the published inputs, adding a case only when another language's
  // bug or a distractor would otherwise pass all the examples.
  const id = `q-${key}-debug`;
  const source = lesson.cases[repairs[key][0]];
  const shared = source.map((row, i) => ({
    ...row, i, wrong: Object.values(lesson.cases).flatMap(cases => cases[i].wrong)
  }));
  const first = repairCases(source, id).map(row => shared[source.indexOf(row)]);
  lesson.debugIndices = repairCases(shared, id, first).map(row => row.i);
}

// Pick examples that expose the bug AND exclude every distractor.
function repairCases(cases, id, chosen = []) {
  const pool = mix(cases, seed(id));
  const missing = new Set(cases[0].wrong.keys());
  for (const row of chosen) for (const i of missing) if (row.wrong[i] !== row.result) missing.delete(i);
  while (missing.size) {
    const score = c => [...missing].filter(i => c.wrong[i] !== c.result).length;
    const options = chosen.length ? pool : pool.filter(c => c.wrong[0] !== c.result);
    const best = options.reduce((a, b) => score(b) > score(a) ? b : a);
    assert.ok(score(best) > 0, id);
    chosen.push(best);
    for (const i of missing) if (best.wrong[i] !== best.result) missing.delete(i);
  }
  return fill(chosen, pool, 3);
}
function fill(chosen, pool, size) {
  if (new Set(chosen.map(c => c.result)).size < 2) {
    chosen.push(pool.find(c => c.result !== chosen[0].result));
  }
  for (const c of pool) if (!chosen.includes(c) && chosen.length < size) chosen.push(c);
  return chosen;
}
function sample(cases, id, size) {
  const pool = mix(cases, seed(id));
  return fill([pool[0]], pool, size);
}
const results = rows => rows.map(c => c.result);
const describe = (name, { x, result }) => `${name}(${literal(x)}) returns ${result}.`;
const compile = (lesson, rows, options) => lesson.nativeLang ?
  nativeCode(lesson, lesson.nativeLang, rows.map(c => c.x), options) : null;
function debug(lesson, id, lang) {
  const { name, cases, skill: { subject }, purpose, hint } = lesson;
  const rows = lesson.debugIndices.map(i => cases[i]);
  const compiled = compile(lesson, rows, { option: 1 });
  const [right, bug, ...wrong] = compiled?.fixes ?? lesson.repairs;
  const body = define(lang, lesson[lang], name);
  const line = compiled?.site ?? body.split('\n').findIndex(l => l.includes(right)) + 1;
  const code = compiled?.code ?? [body.replace(right, bug), '', assign(lang, subject, inputs(rows.map(c => c.x))), print(lang, mapRows(lang, subject, name))].join('\n');
  const test = rows.find(c => c.wrong[0] !== c.result);
  const expected = literal(results(rows));
  const failure = `For ${literal(test.x)}, the current code gives ${test.wrong[0]}. The correct result is ${test.result}.`;
  return {
    code, title: lesson.title + ' · Repair',
    prompt: `${name} should ${purpose}. What should replace “${bug}” on line ${line}?`,
    ...quiz(id, right, wrong),
    solution: `${failure} ${hint} Use ${right} to get ${expected}.`,
    steps: [
      [compiled?.start ?? lineCount(code), `The program calls ${name} once for each of the ${rows.length} inputs.`],
      [line, failure], [line, hint],
      [compiled?.printed ?? lineCount(code), `After the change, the results in order are ${expected}.`]
    ],
    topic: `Why does ${name}(${literal(test.x)}) expose the bug on line ${line}? Suggest a second test to catch the same mistake.`,
    expected, repairLine: line, offset: compiled?.offset ?? body.split('\n')[line-1].indexOf(right), samples: rows.map(r=>r.x)
  };
}

function predict(lesson, id, lang, index) {
  const { name, skill: { subject }, purpose, hint } = lesson;
  const rows = sample(lesson.cases, id, 4);
  const values = results(rows);
  const stage = summaries[index % summaries.length];
  const correct = stage.result(values);
  const alternatives = mix(summaries.filter(s => s !== stage), seed(id))
    .map(s => s.result(values)).filter(n => n >= 0 || correct < 0);
  const body = define(lang, lesson[lang], name);
  const compiled = compile(lesson, rows, { stage });
  const code = compiled?.code ?? [
    body, '', assign(lang, subject, inputs(rows.map(c => c.x))),
    assign(lang, 'values', mapRows(lang, subject, name)), print(lang, stage[lang])
  ].join('\n');
  const line = compiled?.printed ?? lineCount(code);
  const end = `${cap(stage.rule)} to get ${correct}.`;
  const mapped = `The four calls give ${literal(values)}.`;
  return {
    title: lesson.title, code,
    prompt: [
      'Which number does the last line print?',
      `What is printed after all four calls to ${name}?`,
      `Follow the inputs through ${name}. Which value reaches the console?`,
      'What does the final expression produce for these ' + subject + '?'
    ][index % 4],
    ...quiz(id, String(correct), [...alternatives, correct+1, correct+2, correct+3].map(String)),
    solution: `For each input, ${purpose}. ${hint} ${mapped} ${end}`,
    steps: [
      [compiled ? compiled.start+1 : line-1, `Start with the first input. ${describe(name, rows[0])}`],
      [compiled?.site ?? 2, hint], [compiled?.start ?? line-1, mapped], [line, end]
    ],
    topic: `How does ${name}(${literal(rows[0].x)}) affect the output? Would the answer change if you reversed the ${subject}?`,
    expected: String(correct)
  };
}

function trace(lesson, id, lang, index) {
  const { name, skill: { subject }, purpose } = lesson;
  const rows = sample(lesson.cases, id, 4);
  const values = results(rows);
  let fold, history, steps;
  for (let offset = 0; offset < folds.length; ++offset) {
    fold = folds[(index + offset) % folds.length];
    let state = fold.start;
    history = [];
    steps = [];
    for (const { x, result } of rows) {
      const old = state;
      state = fold.advance(state, result);
      history.push(state);
      steps.push(`Input ${literal(x)} gives ${result}. State moves from ${old} to ${state}.`);
    }
    if (new Set(history).size >= 2 && history.some((n,i) => n !== values[i])) break;
  }
  const data = assign(lang, subject, inputs(rows.map(c => c.x)));
  const loop = lang === 'js'
    ? [`let state = ${fold.start};`, 'const history = [];', `for (const x of ${subject}) {`,
       `  const value = ${name}(x);`, `  state = ${fold.js};`, '  history.push(state);', '}']
    : [`state = ${fold.start}`, 'history = []', `for x in ${subject}:`,
       `    value = ${name}(x)`, `    state = ${fold.py}`, '    history.append(state)'];
  const compiled = compile(lesson, rows, { fold });
  const code = compiled?.code ?? [define(lang, lesson[lang], name), '', data, ...loop, print(lang, 'history')].join('\n');
  const update = compiled?.update ?? lineCount(code) - (lang === 'js' ? 3 : 2);
  const right = literal(history);
  const alternatives = [
    [fold.start, ...history.slice(0,-1)], values,
    values.map(v => fold.advance(fold.start, v)),
    values.map((_, i) => values.slice(0, i+1).reduce((s,v) => s+v, fold.start)),
    history.map(v => v+1), history.map(v => v-1)
  ];
  return {
    code, title: lesson.title + ' · ' + fold.title,
    prompt: `Each pass calls ${name} and updates state. Which sequence ends up in history?`,
    ...quiz(id, right, alternatives.map(literal)),
    solution: `First, ${purpose}. The readings are ${literal(values)}. Start at ${fold.start} and ${fold.rule} on each pass. Recording after each update gives ${right}.`,
    steps: [[compiled?.state ?? update-4, `The initial state is ${fold.start}. History is still empty.`],
      ...steps.map(note => [update, note]), [update+1, `Append after the update. The final history is ${right}.`]],
    topic: `What would history contain if ${name} received ${literal(rows[1].x)} first and ${literal(rows[0].x)} second? Which later states would change?`,
    expected: right
  };
}

function explain(lesson, id, lang, index) {
  const { name, purpose, hint } = lesson;
  const [a, b, extra] = sample(lesson.cases, id, 3);
  const shown = [a,b];
  const body = define(lang, lesson[lang], name);
  const compiled = compile(lesson, shown);
  const code = compiled?.code ?? [body, '', assign(lang, 'examples', inputs(shown.map(c => c.x))),
    print(lang, mapRows(lang, 'examples', name))].join('\n');
  const line = compiled?.printed ?? lineCount(code);
  const followup = describe(name, extra);
  const expected = literal(results(shown));
  const prompts = [
    'Explain the rule behind the two results to a teammate.',
    `What does ${name} take in and return? Use the two calls to illustrate it.`,
    'How does this function turn each input into a number? Walk through both examples.',
    'Describe the function in plain language and explain why the two results differ.'
  ];
  return {
    code, title: lesson.title + ' · Code review',
    prompt: `${prompts[index % prompts.length]} What would ${name} return for ${literal(extra.x)}?`,
    solution: `The rule is to ${purpose}. ${hint} ${describe(name, a)} ${describe(name, b)} The program prints ${expected}. For the extra case, ${followup}`,
    steps: [[compiled?.site ?? 2, hint], [compiled ? compiled.start+1 : line, describe(name, a)], [compiled ? compiled.start+2 : line, describe(name, b)], [compiled?.start ?? 1, `Apply the same rule to a new input. ${followup}`]],
    checklist: [
      `I explained how to ${purpose}.`,
      `I accounted for both printed values and explained why the extra input gives ${extra.result}.`
    ],
    topic: `How would you document ${name} for another developer? Include a test using ${literal(extra.x)} and an edge case of your own.`,
    expected
  };
}

const modes = [predict, debug, trace, explain];
const directory = Object.fromEntries(skills.map(s => [s.key, s.title]));
const languages = { js:'JavaScript', py:'Python', c:'C', cpp:'C++', java:'Java', ts:'TypeScript' };
const translated = Object.fromEntries(Object.values(languages).map(lang => [lang, {}]));
const questions = [];
const checks = [];
function addVersions(original, versions) {
  for (const [language, exercise] of Object.entries(versions)) {
    if (original.language === language) continue;
    const patch = {};
    for (const [k, v] of Object.entries(exercise)) {
      if (k !== 'language' && JSON.stringify(original[k]) !== JSON.stringify(v)) patch[k] = v;
    }
    assert.ok(patch.code, original.id + ' missing translation to ' + language);
    translated[language][original.id] = patch;
  }
}
function typeCode(code, lesson) {
  const type = lesson.skill.key === 'objects' ? 'Record<string, number>' :
    Array.isArray(lesson.cases[0].x) ? 'number[]' : typeof lesson.cases[0].x;
  return code.replace('(x) {', `(x: ${type}): number {`)
    .replace('const history = [];', 'const history: number[] = [];')
    .replace('const seen = new Set();', 'const seen = new Set<number>();');
}
for (const lesson of lessons) {
  const [debugLang] = repairs[lesson.key];
  const other = debugLang === 'js' ? 'py' : 'js';
  for (const [modeIndex, build] of modes.entries()) {
    const mode = build.name;
    const id = `q-${lesson.key}-${mode}`;
    // Preserve the initial language of each published ID for old progress records.
    const originalLang = modeIndex % 2 ? debugLang : other;
    const i = seed(id + '/stage');
    const depth = mode === 'trace' && lesson.depth === 2 && i % 3 === 0 ? 3 : lesson.depth;
    const difficulty = ['Easy', 'Medium', 'Hard'][depth-1];
    const versions = {};
    for (const [target, language] of Object.entries(languages)) {
      const compiled = ['c','cpp','java'].includes(target);
      const lang = target === 'py' ? 'py' : 'js';
      const name = lang === 'py' || target === 'c' ? lesson.name : lesson.name.replace(/_(.)/g, (_, c) => c.toUpperCase());
      const fixes = scriptRepairs(lesson.key,lang).map(s => s.replaceAll('measure(', name + '('));
      const variant = { ...lesson, cases: lesson.cases[compiled ? 'native' : lang], name, repairs: fixes,
        nativeLang: compiled ? target : null, hint: compiled ? nativeHint(lesson) : lesson.hint };
      const { expected, repairLine, offset, samples, ...exercise } = build(variant, id, lang, i);
      if (target === 'ts') exercise.code = typeCode(exercise.code, variant);
      const item = { id, mode, language, difficulty, skill: lesson.skill.key, hint: variant.hint, ...exercise };
      versions[language] = item;
      const check = (code, suffix, matches) => checks.push({ id: id + '-' + target + suffix, lang: target, code, expected, matches });
      check(item.code, '', mode !== 'debug');
      if (mode === 'debug') {
        const [right, bug, ...wrong] = compiled ? nativeCode(variant,target,samples).fixes : fixes;
        for (const [option, choice] of item.choices.entries()) {
          const lines = item.code.split('\n');
          const line = lines[repairLine-1];
          assert.equal(line.slice(offset, offset+bug.length), bug, id);
          lines[repairLine-1] = line.slice(0,offset) + choice + line.slice(offset+bug.length);
          const patched = lines.join('\n');
          if (compiled) {
            const which = [right, bug, ...wrong].indexOf(choice);
            assert.equal(patched, nativeCode(variant,target,samples,{option:which}).code, item.id);
          }
          check(patched, '-' + option, option === item.answer);
        }
      }
    }
    const item = versions[languages[originalLang]];
    addVersions(item, versions);
    const pass = (modeIndex + seed(lesson.key)) % modes.length;
    questions.push({ pass, depth, item });
  }
}

adaptOriginals(addVersions, checks, languages);
for (const lang of Object.keys(languages)) {
  const jobs = checks.filter(c => c.lang === lang);
  const printed = ['js','py','ts'].includes(lang)
    ? runExamples(lang === 'ts' ? jobs.map(c => ({...c, code: stripTypeScriptTypes(c.code)})) : jobs)
    : runNative(jobs, lang);
  for (const { id, expected, matches } of jobs) {
    assert.equal(printed.get(id) === expected, matches, `${id} printed ${printed.get(id)}, target ${expected}`);
  }
  console.log(`Verified ${jobs.length} ${languages[lang]} examples and repairs.`);
}

// Preserve the published order and daily rotation independently of the app name.
const catalogOrderSeed = 1685724814;
const items = mix(questions, catalogOrderSeed).sort((a,b) => a.pass-b.pass || a.depth-b.depth).map(q => q.item);
const source = `// Generated by npm run catalog from catalog/*.mjs. Keep the original IDs for existing learners.
(function (dcm) {
  dcm.skills = ${JSON.stringify(directory, null, 2).replaceAll('\n', '\n  ')};
  const original = ${JSON.stringify(originals)};
  for (const item of dcm.challenges) item.skill = original[item.id];
  dcm.challenges.push(
    ${items.map(q => JSON.stringify(q)).join(',\n    ')}
  );
})(globalThis.DeComplieMe);
`;
const variants = `// Generated by npm run catalog. Only fields that differ from the original are included.
globalThis.DeComplieMe.translations = {
${Object.entries(translated).map(([lang, exercises]) => `  "${lang}": {\n${Object.entries(exercises)
    .map(([id, patch]) => `    "${id}": ${JSON.stringify(patch)}`).join(',\n')}\n  }`).join(',\n')}
};
`;
for (const [file, text] of [['catalog.js', source], ['variants.js', variants]]) {
  const target = new URL('../src/' + file, import.meta.url);
  if (process.argv.includes('--check')) {
    assert.ok(await readFile(target, 'utf8') === text, 'Stale ' + file + '. Run npm run catalog.');
  } else await writeFile(target, text);
}
