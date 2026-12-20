import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile, readdir, rm, mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localStore } from '../server/local-store.mjs';
import { accountRequest } from '../server/account.mjs';
import { sendVerificationCode } from '../server/mail.mjs';
import { passwordDelay } from '../server/throttle.mjs';
import { createLocalAdmin } from '../tools/create-admin.mjs';

const origin = 'https://decomplieme.example';
const password = randomBytes(32).toString('hex');
const registration = { action: 'register', username: 'learner_1', email: 'learner@example.test', agree: true };
async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'dcm-user-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const store = localStore(root);
  const inbox = [];
  const deliver = async (email, code, purpose) => { inbox.push({ email, code, purpose }); };
  const make = async (body, cookie, time, base = origin, query = '', sender = deliver, invitation) => {
    const headers = { Origin: base, 'Content-Type': 'application/json' };
    if (cookie) headers.Cookie = cookie;
    const req = new Request(base + '/api/account' + query, {
      headers, body: body ? JSON.stringify(body) : undefined, method: body ? 'POST' : 'GET'
    });
    const response = await accountRequest(req, store, time, sender, invitation);
    const setCookie = response.headers.get('set-cookie');
    assert.match(response.headers.get('cache-control'), /no-store/);
    assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin');
    return { status: response.status, data: await response.json(), setCookie, cookie: setCookie?.split(';')[0],
      retryAfter: response.headers.get('retry-after') };
  };
  const start = async (details = registration, time, base) => {
    const result = await make(details, null, time, base);
    assert.equal(result.status, 202);
    assert.equal(result.setCookie, null);
    assert.deepEqual(Object.keys(result.data).sort(), ['expiresIn', 'resendAfter', 'ticket']);
    assert.equal(inbox.at(-1).email, details.email.toLowerCase());
    assert.match(inbox.at(-1).code, /^\d{6}$/);
    return { ...details, action: 'verify', password, code: inbox.at(-1).code, ticket: result.data.ticket };
  };
  const signup = async (details, time, base) => make(await start(details, time, base), null, time, base);
  return { root, store, make, inbox, start, signup };
}

test('registration, sign-in, progress sync and sign-out work across a server restart', async t => {
  const { root, make, signup } = await fixture(t);
  assert.deepEqual((await make()).data, { account: null });
  assert.equal((await make({ ...registration, agree: false })).status, 400);
  const result = await signup();
  assert.equal(result.status, 201);
  assert.equal(result.data.account, 'learner_1');
  assert.match(result.setCookie, /^__Host-dcm=.*HttpOnly; SameSite=Strict; Max-Age=604800; Secure$/);
  assert.deepEqual(result.data.player.solved, []);
  const contents = (await Promise.all((await readdir(root)).map(file => readFile(join(root, file), 'utf8')))).join('');
  assert.ok(!contents.includes(registration.email));
  assert.match(contents, /"emailVerifiedAt":\d+/);
  assert.ok(!contents.includes(password));
  assert.ok(!contents.includes(result.cookie.split('.').pop()));
  assert.equal((await make(registration)).status, 409);
  const save = { action: 'save', account: result.data.account, player: { ...result.data.player, solved: ['cart'], saved: ['notes'] }, revision: 0 };
  assert.equal((await make(save, result.cookie)).status, 200);
  const restored = await accountRequest(new Request(origin + '/api/account', { headers: { Cookie: result.cookie } }), localStore(root));
  assert.deepEqual((await restored.json()).player.solved, ['cart']);
  const signedOut = await make({ action: 'logout', account: result.data.account }, result.cookie);
  assert.match(signedOut.setCookie, /Max-Age=0/);
  assert.equal((await make(null, result.cookie)).data.account, null);
  const signin = await make({ action: 'login', username: 'LEARNER_1', password });
  assert.equal(signin.status, 200);
  assert.deepEqual(signin.data.player.saved, ['notes']);
  assert.equal(signin.data.revision, 1);
  assert.equal((await make(save, signin.cookie)).status, 409);
});

test('two learners retain independent records and deletion clears only the selected account', async t => {
  const { make, signup, root } = await fixture(t);
  const a = await signup();
  const b = await signup({ ...registration, username: 'learner_2', email: 'second@example.test' });
  assert.equal((await make({ action: 'save', account: a.data.account, player: { saved: ['rank'] }, revision: 0 }, a.cookie)).status, 200);
  assert.deepEqual((await make(null, b.cookie)).data.player.saved, []);
  assert.equal((await make({ action: 'delete', account: a.data.account, password }, a.cookie)).status, 200);
  assert.equal((await make(null, a.cookie)).data.account, null);
  assert.equal((await make(null, b.cookie)).data.account, 'learner_2');
  const rows = await Promise.all((await readdir(root)).map(async file => JSON.parse(await readFile(join(root, file), 'utf8'))));
  assert.deepEqual(rows.filter(row => row.username).map(row => row.username), ['learner_2']);
});

test('only the expected username alphabet and field lengths reach email delivery', async t => {
  const { make, inbox } = await fixture(t);
  for (const username of ['ab', 'a'.repeat(25), 'a'.repeat(52), 'Kid', 'résumé', 'learn er']) {
    assert.equal((await make({ ...registration, username })).status, 400);
  }
  assert.equal(inbox.length, 0);
  assert.equal((await make({ ...registration, username: 'A'.repeat(24) })).status, 202);
  assert.equal(inbox.length, 1);
});

test('the password check limit persists, expires and is independent for each username', async t => {
  const { store, root, make } = await fixture(t);
  const user = registration.username;
  const results = await Promise.all(Array.from({ length: 6 }, () => passwordDelay(store, user, 1000)));
  assert.equal(results.filter(delay => delay === 0).length, 5);
  assert.equal(await passwordDelay(localStore(root), user, 2000), 59);
  const limited = await make({ action: 'login', username: user.toUpperCase(), password }, null, 2000);
  assert.equal(limited.status, 429);
  assert.equal(limited.retryAfter, '59');
  assert.equal(limited.setCookie, null);
  assert.equal(await passwordDelay(store, 'second_learner', 2000), 0);
  assert.equal(await passwordDelay(store, user, 61000), 0);
});

test('account operations accept only their own fields and bounded UTF-8 request bodies', async t => {
  const { make, inbox } = await fixture(t);
  assert.equal((await make([registration])).status, 400);
  assert.equal((await make({ ...registration, extra: true })).status, 400);
  assert.equal((await make({ ...registration, username: { name: 'student' } })).status, 400);
  assert.equal((await make({ ...registration, username: 'é'.repeat(33000) })).status, 413);
  assert.equal(inbox.length, 0);
});

test('only the session owner can change progress and invalid changes preserve the last revision', async t => {
  const { make, signup } = await fixture(t);
  const { cookie, data } = await signup();
  const body = { action: 'save', account: data.account, revision: 0, player: data.player };
  assert.equal((await make({ ...body, account: 'second_learner' }, cookie)).status, 401);
  assert.equal((await make(null, cookie + '; ' + cookie)).data.account, null);
  for (const player of [[], { roles: ['member'] }, { saved: [1] }, { days: ['Monday'] },
                        { solvedIn: { unknown: 'p' } }, { tint: 9 }, { name: 'n'.repeat(27) }]) {
    assert.equal((await make({ ...body, player }, cookie)).status, 400);
  }
  assert.equal((await make(null, cookie)).data.revision, 0);
  assert.equal((await make(body, cookie)).status, 200);
});

test('the local server supports expiring sessions on the loopback address', async t => {
  const { make, signup } = await fixture(t);
  const base = 'http://127.0.0.1:5173';
  const record = await signup(registration, 1, base);
  assert.equal(record.status, 201);
  assert.match(record.setCookie, /^dcm-local=/);
  assert.equal((await make(null, record.cookie, 2, base)).data.account, registration.username);
  assert.equal((await make(null, record.cookie, 8 * 86400000, base)).data.account, null);
});

test('all 3,000 language completions, dates and bookmarks fit and survive a reload', async t => {
  const { make, signup } = await fixture(t);
  const { data, cookie } = await signup();
  const ids = globalThis.DeComplieMe.challenges.map(c => c.id);
  assert.equal(ids.length, 500);
  const dcm = globalThis.DeComplieMe;
  const player = { ...data.player, saved: ids.slice().reverse() };
  for (const language of dcm.languages) {
    for (const item of dcm.challenges) dcm.complete(player, { ...item, language });
  }
  player.days = Array.from({length: 3661}, (_, i) => dcm.dayKey()-i);
  for (const language of dcm.languages) assert.equal(dcm.solvedCount(player, language), 500);
  const body = { action: 'save', account: data.account, player, revision: data.revision };
  assert.ok(Buffer.byteLength(JSON.stringify(body)) < 65536);
  assert.equal((await make(body, cookie)).status, 200);
  assert.deepEqual((await make(null, cookie)).data.player, player);
});

test('preferred language and language history persist after registration, profile editing and login', async t => {
  const { make, signup } = await fixture(t);
  const dcm = globalThis.DeComplieMe;
  const result = await signup({ ...registration, language:'C++' });
  assert.equal(result.data.player.language,'C++');
  const {player,account,revision} = result.data;
  dcm.complete(player,{...dcm.challenges[0],language:'C++'});
  player.language = 'Java';
  dcm.complete(player,{...dcm.challenges[0],language:'Java'});
  const body={action:'save',account,player,revision};
  assert.equal((await make(body,result.cookie)).status,200);
  await make({action:'logout',account},result.cookie);
  const login = await make({action:'login',username:account,password});
  assert.deepEqual(login.data.player,player);
  assert.equal(dcm.solvedCount(login.data.player,'Java'),1);
  assert.equal(dcm.solvedCount(login.data.player,'C++'),1);
  assert.equal(dcm.solvedCount(login.data.player,'C'),0);
  assert.equal((await make({...registration,language:'unsupported'})).status,400);
});

test('signup requires a code tied to the email, username, selected language and original ticket', async t => {
  const { make, start, root, inbox } = await fixture(t);
  for (const email of [undefined, 'bad', 'x@example.test,other@example.test', 'x@example.test\nbcc:second@test.dev']) {
    assert.equal((await make({ ...registration, email })).status, 400);
  }
  assert.equal(inbox.length, 0);
  const attempt = await start({ ...registration, email: 'LeARner@example.test' });
  const files = await readdir(root);
  const stored = await readFile(join(root, files[0]), 'utf8');
  for (const secret of [attempt.email.toLowerCase(), attempt.ticket, attempt.username, '"' + attempt.code + '"']) {
    assert.ok(!stored.includes(secret));
  }
  assert.equal((await make({ action: 'login', username: registration.username, password })).status, 401);
  for (const change of [{ code: undefined }, { email: 'other@test.example' }, { username: 'other' },
                        { language: 'C' }, { ticket: 'a'.repeat(43) }, { agree: false }]) {
    const response = await make({ ...attempt, ...change });
    assert.equal(response.status, 400);
    assert.equal(response.setCookie, null);
  }
  const [a, b] = await Promise.all([make(attempt), make(attempt)]);
  assert.deepEqual([a.status, b.status].sort(), [201, 400]);
  assert.equal((await make(attempt)).setCookie, null);
});

test('codes expire, have limited guesses, and are replaced on resend with a send cooldown and hourly cap', async t => {
  const { make, start, inbox } = await fixture(t);
  const first = await start(registration, 0);
  assert.equal((await make(registration, null, 59999)).status, 429);
  const second = await start(registration, 60000);
  assert.notEqual(first.ticket, second.ticket);
  assert.equal((await make(first, null, 60001)).status, 400);
  const wrong = { ...second, code: second.code === '000000' ? '000001' : '000000' };
  for (let i = 0; i < 5; i++) assert.equal((await make(wrong, null, 60002)).status, 400);
  assert.equal((await make(second, null, 60003)).status, 400);
  const third = await start(registration, 120000);
  assert.equal((await make(third, null, 720000)).status, 400);
  await start(registration, 730000);
  await start(registration, 790000);
  assert.equal((await make(registration, null, 860000)).status, 429);
  assert.equal(inbox.length, 5);
  await start(registration, 3600001);
});

test('private challenges require a current session and are not cached or included on initial registration', async t => {
  const { make, start } = await fixture(t);
  const read = (cookie, when) => make(null, cookie, when, origin, '?practice=1');
  assert.deepEqual((await read()).data, { account: null });
  const body = await start(registration, 1);
  const session = await make(body, null, 2, origin, '?practice=1');
  assert.equal(session.status, 201);
  assert.equal(session.data.practice.challenges.length, 500);
  assert.equal(session.data.practice.translations.Java.cart.code, globalThis.DeComplieMe.variant('cart', 'Java').code);
  assert.ok(!(await make(null, session.cookie, 10)).data.practice);
  assert.equal((await read(session.cookie, 10)).data.practice.challenges.length, 500);
  assert.ok(!(await read(session.cookie, 8 * 86400000)).data.practice);
  await make({ action: 'logout', account: registration.username }, session.cookie, 15);
  assert.deepEqual((await read(session.cookie, 20)).data, { account: null });
});

test('delivery rejection returns no ticket and cannot create a session', async t => {
  const { make } = await fixture(t);
  const missing = await make(registration, null, 1, origin, '?practice=1', async () => { throw Error('do not leak'); });
  assert.equal(missing.status, 503);
  assert.equal(missing.setCookie, null);
  assert.deepEqual(Object.keys(missing.data), ['error']);
  assert.doesNotMatch(missing.data.error, /do not leak/);
  assert.equal((await make({ action: 'login', username: registration.username, password })).status, 401);
});

test('the Resend adapter sends to the supplied address and requires provider acceptance', async t => {
  const brevo = process.env.BREVO_API_KEY;
  delete process.env.BREVO_API_KEY;
  t.after(() => { if (brevo !== undefined) process.env.BREVO_API_KEY = brevo; });
  const key = process.env.RESEND_API_KEY;
  const from = process.env.DECOMPLIEME_EMAIL_FROM;
  t.after(() => {
    if (key === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = key;
    if (from === undefined) delete process.env.DECOMPLIEME_EMAIL_FROM;
    else process.env.DECOMPLIEME_EMAIL_FROM = from;
  });
  let outgoing;
  let accepted = true;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    outgoing = { url, options, data: JSON.parse(options.body) };
    return accepted ? Response.json({ id: 'delivery-1' }) : Response.json({}, { status: 403 });
  });
  delete process.env.RESEND_API_KEY;
  await assert.rejects(sendVerificationCode(registration.email, '001234'));
  assert.equal(outgoing, undefined);
  process.env.RESEND_API_KEY = 'test-key';
  process.env.DECOMPLIEME_EMAIL_FROM = 'test@decomplieme.example';
  const { make } = await fixture(t);
  const sent = await make(registration, null, 0, origin, '?practice=1', sendVerificationCode);
  assert.equal(sent.status, 202);
  assert.equal(outgoing.url, 'https://api.resend.com/emails');
  assert.equal(outgoing.options.headers.Authorization, 'Bearer test-key');
  assert.deepEqual(outgoing.data.to, [registration.email]);
  assert.equal(outgoing.data.from, 'test@decomplieme.example');
  assert.equal(outgoing.data.subject, 'Your DeComplieMe verification code');
  assert.match(outgoing.data.text, /^Your DeComplieMe signup code is /);
  const code = outgoing.data.text.match(/\b\d{6}\b/)[0];
  const verified = await make({ ...registration, action: 'verify', password, ticket: sent.data.ticket, code }, null, 1);
  assert.equal(verified.status, 201);
  accepted = false;
  await assert.rejects(sendVerificationCode(registration.email, '123456'));
});

const loopback = 'http://127.0.0.1:5173';
async function adminFixture(t) {
  const env = await fixture(t);
  const username = 'project_manager';
  const secret = randomBytes(9).toString('base64url');
  await createLocalAdmin(env.store, username, secret);
  const local = (body, cookie) => env.make(body, cookie, undefined, loopback);
  const login = { action: 'login', username, password: secret };
  const session = await local(login);
  assert.equal(session.status, 200);
  assert.equal(session.data.isAdmin, true);
  const command = (operation, fields = {}) => ({ action: 'admin', operation, account: username, ...fields });
  const admin = (operation, fields) => local(command(operation, fields), session.cookie);
  return { ...env, local, admin, session, command, login };
}

test('only a provisioned admin can manage accounts and the role cannot be set by a learner', async t => {
  const { store, local, admin, command, session, signup, make, login } = await adminFixture(t);
  const learner = await signup(registration, undefined, loopback);
  const account = learner.data.account;
  assert.equal(learner.data.isAdmin, false);
  assert.equal((await local(command('dashboard'))).status, 401);
  assert.equal((await local(command('dashboard'), learner.cookie)).status, 401);
  for (const operation of ['dashboard', 'settings', 'suspend', 'restore', 'revoke']) {
    assert.equal((await local(command(operation, { account }), learner.cookie)).status, 403);
  }
  assert.equal((await local({ ...registration, role: 'admin' })).status, 400);
  assert.equal((await local({ action: 'save', account, revision: 0, player: { role: 'admin' } }, learner.cookie)).status, 400);
  await assert.rejects(createLocalAdmin(store, account.toUpperCase(), password), /already exists/);
  assert.equal((await local(null, learner.cookie)).data.isAdmin, false);
  assert.equal((await admin('suspend', { target: login.username })).status, 403);
  const dashboard = await admin('dashboard');
  assert.equal(dashboard.status, 200);
  assert.equal(dashboard.data.users.length, 2);
  assert.deepEqual(dashboard.data.users[0], {
    username: account, language: 'JavaScript', solved: 0, sessions: 1, suspended: false, isAdmin: false
  });
  assert.doesNotMatch(JSON.stringify(dashboard.data), /password|email|salt|token|hash|ticket/i);
  const hostedCookie = session.cookie.replace('dcm-local=', '__Host-dcm=');
  assert.equal((await make(command('dashboard'), hostedCookie)).status, 401);
  assert.equal((await make(null, hostedCookie)).data.account, null);
  assert.equal((await local({ action: 'logout', account: login.username }, session.cookie)).status, 200);
  assert.equal((await admin('dashboard')).status, 401);
});

test('site settings persist, apply to learners and block both steps of registration while paused', async t => {
  const { admin, local, signup, start, inbox } = await adminFixture(t);
  const learner = await signup(registration, undefined, loopback);
  const details = { ...registration, username: 'reader2', email: 'other@example.test' };
  const verify = await start(details, undefined, loopback);
  const before = inbox.length;
  const values = { revision: 0, notice: '  Read <code> today!  ', signupOpen: false,
    challenge: 'cart', day: globalThis.DeComplieMe.dayKey() };
  for (const change of [{ challenge: 'unknown' }, { day: -90 }, { notice: 'a'.repeat(241) }, { signupOpen: 'yes' }]) {
    assert.equal((await admin('settings', { ...values, ...change })).status, 400);
  }
  assert.equal((await admin('settings', values)).status, 200);
  assert.equal((await admin('settings', values)).status, 409);
  assert.equal((await local(details)).status, 403);
  assert.equal((await local(verify)).status, 403);
  assert.equal(inbox.length, before);
  assert.deepEqual((await local(null, learner.cookie)).data.site, { ...values, notice: values.notice.trim(), revision: 1 });
  assert.deepEqual((await local()).data, { account: null, signupOpen: false });
  assert.equal((await admin('settings', { ...values, revision: 1, challenge: '', notice: '', signupOpen: true })).status, 200);
  assert.equal((await local(verify)).status, 201);
});

test('ending sessions and suspending learners preserve work and require fresh sign-in after restoration', async t => {
  const { signup, admin, local } = await adminFixture(t);
  const learner = await signup(registration, undefined, loopback);
  const target = learner.data.account;
  const signin = { action: 'login', username: target, password };
  const save = { action: 'save', account: target, player: { solved: ['cart'] }, revision: 0 };
  assert.equal((await local(save, learner.cookie)).status, 200);
  const second = await local(signin);
  assert.equal((await admin('revoke', { target })).status, 200);
  for (const cookie of [learner.cookie, second.cookie]) assert.equal((await local(save, cookie)).status, 401);
  const fresh = await local(signin);
  assert.equal(fresh.status, 200);
  assert.equal((await admin('suspend', { target })).status, 200);
  assert.equal((await local(null, fresh.cookie)).data.account, null);
  assert.equal((await local(signin)).status, 403);
  assert.equal((await admin('restore', { target })).status, 200);
  assert.equal((await local(save, fresh.cookie)).status, 401);
  assert.deepEqual((await local(signin)).data.player.solved, ['cart']);
});

test('rotating an admin password ends all sessions and keeps local-only access and privileges', async t => {
  const { login, local, make, session, admin } = await adminFixture(t);
  const change = { action: 'password', account: login.username, password: login.password, newPassword: password };
  assert.equal((await local({ ...change, newPassword: 'short' }, session.cookie)).status, 400);
  assert.equal((await local({ ...change, password: 'wrong password' }, session.cookie)).status, 403);
  assert.equal((await local(change, session.cookie)).status, 200);
  assert.equal((await admin('dashboard')).status, 401);
  assert.equal((await local(login)).status, 401);
  assert.equal((await local({ ...login, password })).data.isAdmin, true);
  assert.equal((await make({ ...login, password }, null, Date.now() + 61000)).status, 401);
});

test('a verified mailbox can send a signup code via Brevo without a custom site domain', async t => {
  const vars = ['BREVO_API_KEY','DECOMPLIEME_EMAIL_FROM','RESEND_API_KEY'];
  for (const name of vars) {
    const original = process.env[name];
    t.after(() => {
      if (original === undefined) delete process.env[name];
      else process.env[name] = original;
    });
  }
  process.env.BREVO_API_KEY = 'test-brevo-only';
  process.env.DECOMPLIEME_EMAIL_FROM = 'sender@example.test';
  process.env.RESEND_API_KEY = 'unused-resend-key';
  const { make } = await fixture(t);
  let sent;
  let receipt = { messageId: '<delivery-1@example.test>' };
  const calls = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.brevo.com/v3/smtp/email');
    assert.equal(options.headers['api-key'], 'test-brevo-only');
    assert.equal(options.headers.Authorization, undefined);
    assert.equal(options.redirect, 'error');
    sent = JSON.parse(options.body);
    return Response.json(receipt, { status: 201 });
  });
  const base = 'https://decomplieme.netlify.app';
  const result = await make(registration, null, 0, base, '?practice=1', sendVerificationCode);
  assert.equal(result.status, 202);
  assert.deepEqual(sent.sender, { name: 'DeComplieMe', email: 'sender@example.test' });
  assert.deepEqual(sent.to, [{ email: registration.email }]);
  assert.equal(sent.subject, 'Your DeComplieMe verification code');
  const code = sent.textContent.match(/\b\d{6}\b/)[0];
  assert.deepEqual(Object.keys(result.data).sort(), ['expiresIn', 'resendAfter', 'ticket']);
  const verified = await make({ ...registration, action: 'verify', password, ticket: result.data.ticket, code }, null, 1, base);
  assert.equal(verified.status, 201);
  assert.equal(verified.data.isAdmin, false);
  await sendVerificationCode(registration.email, code, 'admin');
  assert.match(sent.subject, /administrator access/);
  assert.ok(sent.textContent.includes(code));
  assert.doesNotMatch(sent.textContent, /signup/);
  receipt = { id: 'not-a-brevo-receipt' };
  await assert.rejects(sendVerificationCode(registration.email, code), /not accepted/);
  assert.equal(calls.mock.callCount(), 3);
  process.env.DECOMPLIEME_EMAIL_FROM = 'Invalid sender';
  await assert.rejects(sendVerificationCode(registration.email, code), /not configured/);
  assert.equal(calls.mock.callCount(), 3);
});

test('only the invited username and verified address can create a hosted administrator', async t => {
  const { make, inbox } = await fixture(t);
  const registrationDetails = { ...registration, username: 'owner', email: 'owner@example.test' };
  const invitation = { username: 'Owner', email: 'Owner@EXAMPLE.test' };
  const hosted = (body, cookie) => make(body, cookie, undefined, origin, '', undefined, invitation);
  assert.equal((await hosted({ ...registration, username: 'owner' })).status, 409);
  assert.equal(inbox.length, 0);
  const sent = await hosted(registrationDetails);
  assert.equal(sent.status, 202);
  assert.equal(sent.setCookie, null);
  const verify = { ...registrationDetails, action: 'verify', password, ticket: sent.data.ticket, code: inbox[0].code };
  assert.equal((await hosted({ ...verify, email: registration.email })).status, 409);
  assert.equal((await hosted({ ...verify, code: 'bad' })).status, 400);
  const owner = await hosted(verify);
  assert.equal(owner.status, 201);
  assert.equal(owner.data.isAdmin, true);
  assert.equal((await hosted(verify)).status, 409);
  const dashboard = await make({ action: 'admin', account: 'owner', operation: 'dashboard' }, owner.cookie);
  assert.equal(dashboard.status, 200);
  assert.equal(dashboard.data.users[0].isAdmin, true);
  assert.equal(JSON.stringify(dashboard.data).includes(registrationDetails.email), false);
  const normal = await hosted(registration);
  const learner = await hosted({ ...registration, action: 'verify', password, code: inbox.at(-1).code, ticket: normal.data.ticket });
  assert.equal(learner.data.isAdmin, false);
  const later = await make({ action: 'login', username: registration.username, password }, null, undefined,
    origin, '', undefined, { username: registration.username, email: registration.email });
  assert.equal(later.data.isAdmin, false);
});

test('an invited learner confirms their passphrase and owner inbox, keeps progress and replaces all previous sessions', async t => {
  const { make, signup, inbox } = await fixture(t);
  const invitation = { username: ' LEARNER_1 ', email: ' Owner@example.TEST ' };
  const account = registration.username;
  const first = await signup();
  const player = { ...first.data.player, language: 'Java', saved: ['notes'], solved: ['cart'] };
  assert.equal((await make({ action: 'save', account, revision: 0, player }, first.cookie)).status, 200);
  const hosted = (body, cookie, query = '') => make(body, cookie, undefined, origin, query, undefined, invitation);
  const second = await hosted({ action: 'login', username: account, password });
  assert.equal(second.data.isAdmin, false);
  assert.equal(second.data.canClaimAdmin, true);
  const before = (await hosted(null, first.cookie)).data;
  assert.equal(before.canClaimAdmin, true);
  assert.ok(!JSON.stringify(before).includes('owner@example.test'));
  const dashboard = { action: 'admin', account, operation: 'dashboard' };
  assert.equal((await hosted(dashboard, first.cookie)).status, 403);
  const request = { action: 'requestAdminCode', account, password };
  assert.equal((await hosted({ ...request, password: password + 'x' }, first.cookie)).status, 403);
  assert.equal(inbox.length, 1);
  const sent = await hosted(request, first.cookie);
  assert.equal(sent.status, 202);
  assert.equal(sent.setCookie, null);
  assert.deepEqual(Object.keys(sent.data).sort(), ['expiresIn', 'resendAfter', 'ticket']);
  const { code, email, purpose } = inbox.at(-1);
  assert.equal(email, 'owner@example.test');
  assert.equal(purpose, 'admin');
  const claim = { action: 'claimAdmin', account, code, ticket: sent.data.ticket };
  assert.equal((await hosted(claim, second.cookie)).status, 400);
  assert.equal((await hosted({ ...claim, code: code === '000000' ? '000001' : '000000' }, first.cookie)).status, 400);
  assert.equal((await hosted(dashboard, first.cookie)).status, 403);
  const granted = await hosted(claim, first.cookie, '?practice=1');
  assert.equal(granted.status, 200);
  assert.notEqual(granted.cookie, first.cookie);
  assert.equal(granted.data.isAdmin, true);
  assert.equal(granted.data.canClaimAdmin, false);
  assert.deepEqual(granted.data.player, before.player);
  assert.equal(granted.data.revision, 1);
  assert.equal(granted.data.practice.challenges.length, 500);
  for (const cookie of [first.cookie, second.cookie]) {
    assert.equal((await hosted(dashboard, cookie)).status, 401);
    assert.equal((await hosted(claim, cookie)).status, 401);
  }
  assert.equal((await hosted(claim, granted.cookie)).status, 403);
  // Removing the invitation after activation does not remove the saved role.
  assert.equal((await make(dashboard, granted.cookie)).status, 200);
  const signedBackIn = await make({ action: 'login', username: account, password });
  assert.equal(signedBackIn.data.isAdmin, true);
  assert.deepEqual(signedBackIn.data.player, before.player);
});

test('admin activation requires an active hosted invitation and a fresh code for this purpose', async t => {
  const { make, inbox, signup, start } = await fixture(t);
  const account = registration.username;
  const invitation = { username: account, email: registration.email };
  const { cookie } = await signup(registration, 0);
  const hosted = (body, when, invite = invitation) => make(body, cookie, when, origin, '', undefined, invite);
  const request = { action: 'requestAdminCode', account, password };
  assert.equal((await make(request, null, 1, origin, '', undefined, invitation)).status, 401);
  assert.equal((await hosted({ ...request, email: 'other@example.test' }, 1)).status, 400);
  for (const invite of [null, { username: account }, { ...invitation, email: 'bad email' },
    { ...invitation, username: 'different' }]) {
    assert.equal((await hosted(null, 1, invite)).data.canClaimAdmin, false);
    assert.equal((await hosted(request, 1, invite)).status, 403);
  }
  assert.equal(inbox.length, 1);
  const local = await signup({ ...registration, username: 'local_user', email: 'local@example.test' }, 1, loopback);
  const localRequest = { ...request, account: 'local_user' };
  assert.equal((await make(localRequest, local.cookie, 2, loopback, '', undefined,
    { username: 'local_user', email: registration.email })).status, 403);
  const sent = await hosted(request, 2);
  assert.equal(sent.status, 202);
  const claim = { action: 'claimAdmin', account, code: inbox.at(-1).code, ticket: sent.data.ticket };
  assert.equal((await hosted(request, 3)).status, 429);
  assert.equal((await hosted(claim, 3, null)).status, 403);
  assert.equal((await hosted(claim, 3, { ...invitation, email: 'changed@example.test' })).status, 400);
  const other = await start({ ...registration, username: 'other' }, 60001);
  assert.equal((await hosted({ ...claim, ticket: other.ticket, code: other.code }, 60002)).status, 400);
  assert.equal((await hosted(claim, 600002)).status, 400);
  assert.equal((await hosted(null, 600002)).data.isAdmin, false);
});
