import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Server } from 'node:http';
import vm from 'node:vm';
import { isPublic, useProductionUrl } from '../tools/assets.mjs';
import { mailProvider } from '../server/mail.mjs';
import '../src/challenges.js';
import '../src/catalog.js';
import '../src/variants.js';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const scripts = [...html.matchAll(/<script defer src="\.\/([^"]+)"/g)].map(match => match[1]);

test('the new name is consistent across browser tabs, link previews, header and footer', () => {
  assert.match(html, /<title>DeComplieMe — Practice reading code<\/title>/);
  assert.match(html, /property="og:site_name" content="DeComplieMe"/);
  assert.match(html, /aria-label="DeComplieMe home"/);
  assert.equal(html.match(/<span>DeComplieMe<\/span>/g)?.length, 2);
});

test('both spellings identify the same public home page, including after a domain change', async () => {
  const robots = await readFile(new URL('../robots.txt', import.meta.url), 'utf8');
  const sitemap = await readFile(new URL('../sitemap.xml', import.meta.url), 'utf8');
  for (const address of [undefined, 'https://practice.example.org']) {
    const home = (address || 'https://decompileme.netlify.app') + '/';
    const page = useProductionUrl(html, address);
    const schema = JSON.parse(page.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
    assert.equal(schema['@type'], 'WebSite');
    assert.equal(schema.name, 'DeComplieMe');
    assert.equal(schema.alternateName, 'DecompileMe');
    assert.equal(schema.url, home);
    assert.ok(page.includes('<link rel="canonical" href="' + home + '">'));
    assert.ok(page.includes('<meta property="og:url" content="' + home + '">'));
    assert.doesNotMatch(page, /noindex/i);
    assert.ok(useProductionUrl(robots, address).includes('Sitemap: ' + home + 'sitemap.xml'));
    const urls = [...useProductionUrl(sitemap, address).matchAll(/<loc>([^<]+)<\/loc>/g)];
    assert.deepEqual(urls.map(match => match[1]), [home]);
  }
});

test('the forest theme uses local assets available through the public server', async () => {
  const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8');
  const paths = new Set([...html.matchAll(/(?:src|href)="\.\/(public\/[^"]+)"/g)].map(match => match[1]));
  for (const [, path] of css.matchAll(/url\('\.\.\/(public\/[^']+)'\)/g)) paths.add(path);
  for (const file of ['forest.webp', 'relics.webp', 'pixel.woff2']) assert.ok(paths.has('public/brand/' + file));
  for (const path of paths) {
    assert.ok(isPublic(path), path);
    assert.ok((await readFile(new URL('../' + path, import.meta.url))).length, path);
  }
});

test('the initial HTML is the public cover with protected sections and navigation hidden', () => {
  assert.match(html, /<div id="cover">/);
  const cover = html.slice(html.indexOf('<div id="cover">'), html.indexOf('id="how-it-works"'));
  for (const id of ['signup', 'community', 'how-it-works']) assert.ok(cover.includes('href="#' + id + '"'));
  assert.match(html, /href="#login"[^>]+id="sign-in"/);
  for (const id of ['home', 'challenges', 'progress', 'admin']) assert.ok(html.includes('id="' + id + '" hidden'));
  assert.match(html, /href="#admin" data-admin hidden/);
  for (const id of ['challenges', 'progress', 'daily']) assert.ok(html.includes('href="#' + id + '" data-private hidden'));
  for (const file of scripts) assert.ok(isPublic(file));
});

test('public discussion prompts contain no private exercise fields and logout clears all language caches', async () => {
  const context = vm.createContext({ URLSearchParams });
  for (const script of ['src/topics.js', 'src/core.js', 'src/community.js']) {
    assert.ok(scripts.includes(script));
    vm.runInContext(await readFile(new URL('../' + script, import.meta.url), 'utf8'), context);
  }
  const client = context.DeComplieMe;
  const server = globalThis.DeComplieMe;
  assert.equal(client.challenges.length, server.challenges.length);
  const fields = new Set(['id', 'title', 'mode', 'language', 'skill', 'difficulty', 'topic']);
  for (const [i, topic] of client.challenges.entries()) {
    assert.ok(Object.keys(topic).every(field => fields.has(field)));
    for (const field of fields) assert.equal(topic[field], server.challenges[i][field]);
    assert.ok(client.community.topics[topic.id]);
  }
  const shared = () => client.community.fromQuery('topic=cart&language=Java').item;
  assert.equal(shared().code, undefined);
  assert.throws(() => client.setPractice({ challenges: [] }));
  client.setPractice({ challenges: server.challenges, translations: server.translations });
  assert.equal(shared().code, server.translations.Java.cart.code);
  for (const language of client.languages) assert.ok(client.library(language).every(q => q.code && q.solution));
  client.setPractice(null);
  assert.equal(shared().code, undefined);
  assert.equal(client.translations, undefined);
  for (const language of client.languages) assert.ok(client.library(language).every(q => !q.code && !q.solution));
});

test('the dev server exposes only public assets and no anonymous practice data', async t => {
  // Exercise the real HTTP handler without binding a port or touching a user account.
  let handler;
  t.mock.method(Server.prototype, 'listen', function () {
    [handler] = this.listeners('request');
    return this;
  });
  await import('../tools/serve.mjs');
  const get = async (url, host = '127.0.0.1:' + (process.env.PORT || 5173)) => {
    const result = {
      writeHead(code, headers) { this.status = code; this.headers = new Headers(headers); return this; },
      end(body) { this.body = body; }
    };
    await handler({ url, method: 'GET', headers: { host } }, result);
    return result;
  };
  const home = await get('/');
  assert.equal(home.body.toString(), html);
  const robots = await get('/robots.txt');
  const sitemap = await get('/sitemap.xml');
  assert.equal(robots.status, 200);
  assert.match(robots.headers.get('content-type'), /^text\/plain/);
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get('content-type'), /^application\/xml/);
  assert.match(home.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
  const invalidHost = await get('/', 'other.example.test');
  assert.equal(invalidHost.status, 403);
  assert.equal(invalidHost.headers.get('cache-control'), 'no-store');
  for (const file of scripts) assert.equal((await get('/' + file)).status, 200);
  for (const url of ['/src/catalog.js', '/src/challenges.js', '/src/variants.js', '/server/account.mjs',
                     '/server/admin.mjs', '/server/credentials.mjs', '/tools/create-admin.mjs',
                     '/.env', '/.decomplieme-data/user.json', '/public/../src/challenges.js', '/catalog/skills.mjs']) {
    assert.equal((await get(url)).status, 404, url);
  }
  const anonymous = await get('/api/account?practice=1');
  assert.equal(anonymous.status, 200);
  assert.match(anonymous.headers.get('cache-control'), /private, no-store/);
  assert.deepEqual(JSON.parse(anonymous.body), mailProvider() ? { account: null } : { account: null, signupOpen: false });
});
