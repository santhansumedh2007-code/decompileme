import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import '../src/challenges.js';
import '../src/catalog.js';
import '../src/variants.js';
import '../src/core.js';
import '../src/community.js';

const dcm = globalThis.DeComplieMe;
const items = dcm.challenges;
const byId = id => items.find(c => c.id === id);

test('the catalog preserves the originals and offers all 500 tasks in each of six languages', () => {
  assert.equal(items.length, 500);
  assert.deepEqual(items.slice(0, 16).map(c => c.id), [
    'discount', 'weekend', 'inventory', 'labels', 'playlist', 'cart', 'checkpoints', 'counts',
    'rank', 'notes', 'buffer', 'cache', 'late-binding', 'snapshot', 'pipeline', 'dedupe'
  ]);
  assert.equal(new Set(items.map(c => c.code)).size, 500);
  assert.equal(new Set(items.map(c => c.title)).size, 500);
  assert.equal(Object.keys(dcm.skills).length, 11);
  for (const c of items) assert.ok(Object.hasOwn(dcm.skills, c.skill), c.id);
  for (const mode of Object.keys(dcm.modes)) assert.equal(items.filter(c => c.mode === mode).length, 125);
  assert.deepEqual(dcm.languages, ['JavaScript', 'Python', 'C', 'C++', 'Java', 'TypeScript']);
  for (const language of dcm.languages) {
    const library = dcm.library(language);
    assert.equal(library.length, 500);
    assert.equal(new Set(library.map(item => item.code)).size, 500);
    assert.ok(library.every((item, i) => item.id === items[i].id && item.language === language));
    assert.deepEqual(library.map(c => c.title), items.map(c => c.title));
    for (const mode of Object.keys(dcm.modes)) assert.equal(library.filter(c => c.mode === mode).length, 125);
    for (const skill of Object.keys(dcm.skills)) {
      for (const mode of Object.keys(dcm.modes)) {
        assert.ok(library.some(c => c.language === language && c.skill === skill && c.mode === mode),
          [language, skill, mode].join(' '));
      }
    }
  }
});

test('skill searches combine with filters, bookmarks and completion without losing results across pages', () => {
  const user = dcm.restore();
  const filters = { skill: 'recursion', language: 'Python', mode: 'debug' };
  const pool = opts => dcm.library(opts.language || user.language).filter(item => dcm.matches(item, opts, user));
  const matches = pool(filters);
  assert.ok(matches.length > 1);
  assert.ok(matches.every(c => c.mode === 'debug' && c.language === 'Python' && c.skill === 'recursion'));
  user.saved = matches.slice(0, 2).map(c => c.id);
  dcm.complete(user, matches[0]);
  assert.deepEqual(pool({ ...filters, saved: true, status: 'new' }), [matches[1]]);
  assert.deepEqual(pool({ search: '  ReCuRsIoN ' }), pool({ skill: 'recursion' }));
  assert.deepEqual(dcm.restore(JSON.stringify(user)), user);
  const first = dcm.paginate(items);
  assert.equal(first.pages, 25);
  assert.equal(first.rows.length, 20);
  assert.equal(dcm.next(user, first.rows.at(-1)), dcm.library(user.language)[20]);
  for (const sublist of [items, pool({ skill: 'loops' }), matches, []]) {
    const { pages } = dcm.paginate(sublist);
    const merged = Array.from({ length: pages }, (_, i) => dcm.paginate(sublist, i + 1).rows).flat();
    assert.deepEqual(merged, sublist);
    for (const index of [-3, 0, 1.5, NaN, Infinity]) assert.equal(dcm.paginate(sublist, index).page, 1);
    assert.equal(dcm.paginate(sublist, 9999).page, pages);
  }
});

test('every challenge has a unique key, feedback, valid line references and an answer', () => {
  assert.equal(new Set(items.map(c => c.id)).size, items.length);
  assert.equal(Object.keys(dcm.modes).length, 4);
  for (const c of dcm.languages.flatMap(dcm.library)) {
    assert.ok(dcm.modes[c.mode] && dcm.points(c) > 0);
    assert.ok(c.hint && c.prompt && c.solution && c.steps.length);
    for (const [line, body] of c.steps) {
      assert.ok(c.code.split('\n')[line - 1]?.trim() && body, c.id + ' line ' + line);
    }
    if (c.mode === 'explain') {
      assert.equal(c.checklist.length, 2);
      assert.equal(c.choices, undefined);
    } else {
      assert.equal(new Set(c.choices).size, 4);
      assert.ok(c.choices[c.answer]);
    }
  }
});

test('the output of each JavaScript prediction and trace matches its answer key', async () => {
  for (const c of items.filter(c => c.language === 'JavaScript' && ['predict','trace'].includes(c.mode))) {
    let output;
    const context = {
      console: { log(...values) { output = values.map(x => Array.isArray(x) ? '[' + x.join(', ') + ']' : String(x)).join(' '); } },
      setTimeout, queueMicrotask
    };
    vm.runInNewContext(c.code, context);
    await new Promise(resolve => setTimeout(resolve, 10));
    assert.equal(output, c.choices[c.answer], c.id);
  }
});

test('solving earns XP only once, including a review on a different day', () => {
  const user = dcm.restore();
  const first = items[0];
  assert.equal(dcm.complete(user, first, 42), 10);
  assert.equal(dcm.complete(user, first, 42), 0);
  assert.equal(dcm.complete(user, first, 43), 0);
  assert.deepEqual(dcm.score(user, 43), { xp: 10, streak: 2 });
  assert.equal(dcm.score(user, 44).streak, 2);
  assert.equal(dcm.score(user, 45).streak, 0);
  assert.equal(dcm.complete(user, byId('snapshot'), 46), 30);
  assert.deepEqual(dcm.score(user, 46), { xp: 40, streak: 1 });
  assert.deepEqual(user.solved, ['snapshot', first.id]);
  assert.deepEqual(dcm.restore(JSON.stringify(user)), user);
});

test('daily mode follows local calendar days and covers the library', () => {
  const last = new Date(2026, 11, 31, 23, 59);
  const first = new Date(2027, 0, 1, 0, 1);
  assert.equal(dcm.dayKey(first), dcm.dayKey(last) + 1);
  const cycle = items.map((_, i) => dcm.daily(dcm.dayKey(first) + i).id);
  assert.equal(new Set(cycle).size, items.length);
  assert.equal(dcm.daily(dcm.dayKey(first) + items.length).id, cycle[0]);
});

test('navigation respects a selected mode and skips solved items', () => {
  const player = dcm.restore();
  const pool = dcm.library(player.language).filter(c => c.mode === 'debug');
  assert.equal(dcm.next(player), items[0]);
  dcm.complete(player, pool[1]);
  assert.equal(dcm.next(player, pool[0], pool), pool[2]);
  for (const c of pool) dcm.complete(player, c);
  assert.equal(dcm.next(player, pool.at(-1), pool), pool[0]);
  assert.equal(dcm.next(player, undefined, []), items[0]);
});

test('search, bookmarks and filters intersect', () => {
  const user = dcm.restore();
  user.saved.push('weekend', 'discount');
  dcm.complete(user, byId('weekend'));
  const search = fields => items.filter(c => dcm.matches(c, fields, user)).map(c => c.id);
  assert.deepEqual(search({ saved: true, status: 'new' }), ['discount']);
  assert.deepEqual(search({ saved: true, language: 'Python', mode: 'debug', difficulty: 'Easy' }), ['weekend']);
  assert.deepEqual(search({ search: '  SHIP ', language: 'Python', status: 'done' }), ['weekend']);
  assert.deepEqual(search({ mode: 'trace', saved: true }), []);
});

test('malformed saved data cannot inflate a score or introduce unknown challenges', () => {
  assert.deepEqual(dcm.restore('bad{'), dcm.restore());
  const state = dcm.restore('{"solved":["unknown","discount","discount"],"tint":99,"saved":true,"days":[1,2,2,null,"30"]}');
  assert.deepEqual(state.solved, ['discount']);
  assert.deepEqual(state.saved, []);
  assert.equal(state.tint, 0);
  assert.deepEqual(state.days, [1, 2]);
});

test('highlighting preserves each source line and escapes markup', () => {
  for (const item of items) {
    for (const line of item.code.split('\n')) {
      const plain = dcm.highlight(line).replace(/<\/?span[^>]*>/g, '');
      assert.equal(plain, dcm.escapeHTML(line));
    }
  }
  assert.equal(dcm.escapeHTML('"<&>'), '&quot;&lt;&amp;&gt;');
});

test('the local entry point and CSS use only existing project assets', async () => {
  for (const name of ['index.html', 'src/style.css']) {
    const source = new URL('../' + name, import.meta.url);
    // Only inspect assets fetched by the browser. Site metadata is tested separately.
    const content = (await readFile(source, 'utf8')).replace(/<a\s[^>]*>|<link rel="canonical" href="[^"]+">/g, '');
    for (const [, path] of content.matchAll(/(?:href="|src="|url\(')([^'")#]+)/g)) {
      const url = new URL(path, source);
      assert.equal(url.protocol, 'file:');
      assert.ok((await readFile(url)).length, path);
    }
  }
});

test('the JavaScript debugging fixes correct the original failure', () => {
  const execute = source => {
    let output;
    vm.runInNewContext(source, { console: { log(value) { output = value; } } });
    return output;
  };
  const cart = byId('cart');
  assert.ok(Number.isNaN(execute(cart.code)));
  assert.equal(execute(cart.code.replace('i <= prices.length', cart.choices[cart.answer])), 18);
  const copy = byId('snapshot');
  assert.equal(execute(copy.code), false);
  assert.equal(execute(copy.code.replace('const copy = { ...state };', copy.choices[copy.answer])), true);
  assert.equal(execute(byId('discount').code.replace('||', '??')), 100);
});

test('written JavaScript examples demonstrate the documented behavior', () => {
  assert.deepEqual([...vm.runInNewContext(byId('labels').code)], ['js', 'js', 'css']);
  const once = vm.runInNewContext(byId('cache').code + '\nonce');
  let calls = 0;
  const wrapper = once(() => ++calls);
  assert.deepEqual([wrapper(), wrapper(), wrapper()], [1, 1, 1]);
  assert.equal(once(() => ++calls)(), 2);
});

test('older saved progress can be cleared without reading it or touching unrelated data', () => {
  const records = new Map([['unrelated', 'keep'], ['decomplieme.player.v1', 'profile'], ['decomplieme.storage.v1', 'allow']]);
  assert.equal(dcm.clearLegacyData(() => ({ removeItem: key => records.delete(key) })), true);
  assert.deepEqual([...records.keys()], ['unrelated']);
  assert.equal(dcm.clearLegacyData(() => { throw Error('Unavailable'); }), false);
});

test('community links round-trip text without including a player profile or local path', () => {
  assert.equal(new Set(Object.values(dcm.community.topics)).size, items.length);
  const notes = ['Do we need a fallback? 0 & "" both matter.', 'What about 🧩 or \n #newlines?'];
  for (const item of items) {
    assert.ok(dcm.community.topics[item.id]);
    const link = dcm.community.linkFor(item, notes);
    assert.match(link, /^#community\?topic=/);
    assert.ok(!link.includes('file:'));
    assert.deepEqual(dcm.community.fromQuery(link.split('?')[1]), { item, notes });
  }
  const huge = '&note=' + 'x'.repeat(500);
  const parsed = dcm.community.fromQuery('topic=missing' + huge.repeat(10));
  assert.equal(parsed.item, items[0]);
  assert.equal(parsed.notes.length, 8);
  assert.equal(parsed.notes[0].length, 360);
});

test('text, main action states, code tokens and form boundaries have adequate contrast', async () => {
  const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8');
  const luminance = color => color.match(/[a-f\d]{2}/gi).reduce((sum, hex, i) => {
    const v = parseInt(hex, 16) / 255;
    return sum + [0.2126, 0.7152, 0.0722][i] * (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  }, 0);
  const palette = Object.fromEntries([...css.matchAll(/--([a-z-]+): #([a-f\d]{6});/g)].map(([, name, hex]) => [name, hex]));
  const check = (fg, bg, min = 4.5) => {
    fg = palette[fg] ?? fg;
    bg = palette[bg] ?? bg;
    for (const hex of [fg, bg]) assert.ok(css.includes('#' + hex), hex);
    const pair = [luminance(fg), luminance(bg)];
    const ratio = (Math.max(...pair) + .05) / (Math.min(...pair) + .05);
    assert.ok(ratio >= min, fg + ' on ' + bg + ' has ratio ' + ratio);
  };
  for (const surface of ['paper', 'mint']) {
    for (const text of ['ink', 'muted', 'link']) check(text, surface);
    check('stroke', surface, 3);
  }
  check('ink', 'accent');
  check('link', 'accent', 3);
  for (const text of ['paper', 'mist', 'accent']) check(text, 'night');
  assert.doesNotMatch(css, /#(?:fff|ffffff)\b|\b(?:purple|violet)\b/i);
  for (const token of ['paper', 'mint', 'accent', 'a6c1b4', 'aff0ca']) check(token, 'ink');
  assert.match(css, /\.primary\s*\{[^}]*background:\s*var\(--accent\)/);
  assert.match(css, /\.btn\s*\{[^}]*color:\s*var\(--ink\)/);
  assert.match(css, /\.source\s*\{[^}]*--editor:\s*var\(--ink\)/);
});

test('a feedback draft contains only the selected topic and escaped message', () => {
  const body = 'New & improved? #1 🧩\ncc=test@example.com&subject=new';
  const uri = new URL(dcm.feedbackDraft('mailto:hello@example.com', 'feedback', body));
  assert.equal(uri.protocol, 'mailto:');
  assert.equal(uri.pathname, 'hello@example.com');
  assert.deepEqual([...uri.searchParams], [
    ['subject', 'DeComplieMe · feedback'], ['body', body.replace('\n', '\r\n')]
  ]);
  assert.equal(uri.hash, '');
});

test('forms and images follow the expected privacy and accessibility defaults', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const [image] of html.matchAll(/<img [^>]+>/g)) assert.match(image, /alt="[^"]*"/);
  assert.doesNotMatch(html, /<iframe|type="email"|type="date"|<script[^>]+https?:/);
  assert.match(html, /id="send-consent"><input type="checkbox" required>/);
  assert.match(html, /name="decomplieme-feedback"[^>]* hidden>/);
  assert.doesNotMatch(html, /refund|practice as a guest/i);
  for (const id of ['contact','privacy','cookies','terms','how-it-works','community']) {
    assert.ok(html.includes('href="#' + id + '"') && html.includes('id="' + id + '"'));
  }
});

test('prior progress is credited to the original language and replays preserve overall XP', () => {
  const student = dcm.restore(JSON.stringify({solved: items.map(q=>q.id), saved:['cart'], days:[100]}));
  assert.equal(dcm.solvedCount(student,'JavaScript'),250);
  assert.equal(dcm.solvedCount(student,'Python'),250);
  assert.equal(dcm.solvedCount(student,'Java'),0);
  const before = dcm.score(student,100);
  for (const item of dcm.library('Java')) assert.equal(dcm.complete(student,item,100),0);
  assert.equal(dcm.solvedCount(student,'Java'),500);
  assert.deepEqual(dcm.score(student,100),before);
  assert.deepEqual(dcm.restore(JSON.stringify(student)),student);
  assert.equal(student.solved.length,500);
});

test('language navigation, bookmarks and Community links preserve the selected implementation', () => {
  const user = dcm.restore();
  for (const language of dcm.languages) {
    user.language = language;
    const first = dcm.next(user);
    assert.equal(first.id,'discount');
    assert.equal(first.language,language);
    assert.equal(dcm.daily(0,language),first);
    assert.equal(dcm.hasSolved(user,first.id,language),false);
    assert.equal(dcm.complete(user,first,50),language === 'JavaScript' ? 10 : 0);
    assert.equal(dcm.lastLanguage(user,first.id),language);
    assert.equal(dcm.solvedCount(user,language),1);
    assert.equal(dcm.next(user).id,'weekend');
    assert.equal(dcm.next(user).language,language);
    assert.equal(dcm.matches(first,{status:'done'},user),true);
    user.saved = ['discount'];
    assert.ok(dcm.matches(first,{saved:true},user));
    const question = dcm.library(language)[69];
    const query = dcm.community.linkFor(question,['How about zero?']).split('?')[1];
    assert.equal(dcm.community.fromQuery(query, 'Python').item, question);
  }
  assert.deepEqual(user.solved,['discount']);
  assert.equal(dcm.community.fromQuery('topic=weekend','Java').item.language,'Python');
  assert.equal(dcm.community.fromQuery('', 'C++').item.language, 'C++');
  assert.equal(dcm.restore('{"language":"unknown"}').language,'JavaScript');
  const options = dcm.restore(JSON.stringify(user));
  assert.equal(dcm.solvedCount(options,'C++'),1);
  assert.equal(dcm.score(options,50).xp,10);
});
