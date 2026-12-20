import { timingSafeEqual } from 'node:crypto';
import { digest, nonce, validUsername, credentials, verifyPassword } from './credentials.mjs';
import { administer, getSite } from './admin.mjs';
import '../src/challenges.js';
import '../src/catalog.js';
import '../src/variants.js';
import '../src/core.js';
import { issueCode, consumeCode } from './verification.mjs';
import { mailProvider, sendVerificationCode } from './mail.mjs';
import { readAccountBody, validProgress } from './inputs.mjs';
import { passwordDelay } from './throttle.mjs';

const lifetime = 7 * 24 * 60 * 60;
const passphrase = (value, minimum = 15) =>
  typeof value === 'string' && value.length >= minimum && value.length <= 128 && !!value.trim();
function normalizedEmail(value) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return email.length <= 254 && /^[a-z0-9.!#$%&'*+/=?^_\x60{|}~-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email) ? email : '';
}
const dcm = globalThis.DeComplieMe;

function reply(status, data, cookie, retryAfter) {
  const headers = {
    'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin', 'Vary': 'Cookie'
  };
  if (cookie) headers['Set-Cookie'] = cookie;
  if (retryAfter) headers['Retry-After'] = String(retryAfter);
  return Response.json(data, { status, headers });
}

const problem = (status, error) => reply(status, { error });
const wait = seconds => reply(429, { error: 'Too many password checks. Try again in ' + seconds + ' seconds.' }, null, seconds);
const conflict = () => problem(409, 'This account changed in another window. Refresh to get the latest progress.');
const expired = () => problem(401, 'Your session ended. Sign in again to continue.');
function normalizePlayer(data) {
  const player = dcm.restore(JSON.stringify(data));
  const today = dcm.dayKey();
  player.days = player.days.filter(day => day >= today - 3660 && day <= today + 1);
  return player;
}
function view(record, url, expiresIn, site, canClaimAdmin) {
  const data = { account: record.username, isAdmin: record.role === 'admin', canClaimAdmin, site,
    player: normalizePlayer(record.player), revision: record.revision, expiresIn };
  if (url.searchParams.get('practice') === '1') {
    data.practice = { challenges: dcm.challenges, translations: dcm.translations };
  }
  return data;
}

function parseSession(request, cookieName) {
  const cookies = (request.headers.get('Cookie') || '').split(';').map(s => s.trim())
    .filter(s => s.startsWith(cookieName + '='));
  if (cookies.length !== 1) return null;
  const match = cookies[0].slice(cookieName.length + 1).match(/^([0-9a-f]{64})\.([a-zA-Z0-9_-]{43})$/);
  return match && { key: match[1], hash: digest(match[2]) };
}

function sameSession(stored, supplied) {
  return typeof stored === 'string' && /^[0-9a-f]{64}$/.test(stored) &&
    timingSafeEqual(Buffer.from(stored, 'hex'), Buffer.from(supplied, 'hex'));
}

export async function accountRequest(request, store, now = Date.now(), deliver = sendVerificationCode, invitation) {
  try {
    const url = new URL(request.url);
    const https = url.protocol === 'https:';
    const local = url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname);
    if (!https && !local) return problem(403, 'HTTPS is required.');
    const cookieName = https ? '__Host-dcm' : 'dcm-local';
    const cookie = (value, age) => `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${https ? '; Secure' : ''}`;
    const clear = () => reply(200, { account: null }, cookie('', 0));
    const session = parseSession(request, cookieName);
    const reading = request.method === 'GET';
    if (!reading && request.method !== 'POST') return problem(405, 'Method not supported.');
    let body;
    if (!reading) {
      if (request.headers.get('Origin') !== url.origin) return problem(403, 'Please use the DeComplieMe site to sign in.');
      if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return problem(415, 'JSON required.');
      const parsed = await readAccountBody(request);
      if (parsed.error) return problem(parsed.status, parsed.error);
      body = parsed.body;
    }

    const action = reading ? 'session' : body.action;
    const emailEnabled = deliver !== sendVerificationCode || !!mailProvider();
    const invitedName = https ? invitation?.username?.trim().toLowerCase() : undefined;
    const ownerEmail = normalizedEmail(invitation?.email);
    const eligible = record => record.username === invitedName && !!ownerEmail &&
      record.role !== 'admin' && !record.localOnly && !record.suspended;

    async function openSession(record, key, entry, site) {
      const token = nonce();
      record.sessions = record.sessions.filter(s => s.expires > now).slice(-4);
      record.sessions.push({ hash: digest(token), expires: now + lifetime * 1000 });
      const result = await store.setJSON(key, record, entry ? { onlyIfMatch: entry.etag } : { onlyIfNew: true });
      if (!result.modified) return conflict();
      return reply(entry ? 200 : 201, view(record, url, lifetime, site, eligible(record)), cookie(key + '.' + token, lifetime));
    }

    if (['login', 'register', 'verify'].includes(action)) {
      // Validate before case conversion so only the same alphabet as the form is accepted.
      if (!validUsername(body.username)) {
        return problem(400, 'Use 3–24 characters from A–Z, a–z, 0–9 or underscore.');
      }
      const username = body.username.toLowerCase();
      const create = action !== 'login';
      const minimum = !create && local ? 12 : 15;
      if (action !== 'register' && !passphrase(body.password, minimum)) {
        return problem(400, 'Use a passphrase of ' + minimum + '–128 characters.');
      }
      if (create && body.agree !== true) return problem(400, 'Review the account terms before registering.');
      if (create && body.language !== undefined && !dcm.validLanguage(body.language)) return problem(400, 'Choose a supported practice language.');
      if (!create) {
        const delay = await passwordDelay(store, username, now);
        if (delay) return wait(delay);
      }
      const key = digest(username);
      const entry = await store.getWithMetadata(key, { type: 'json' });
      const site = await getSite(store);
      let grantAdmin = false;
      if (create) {
        if (!site.signupOpen) return problem(403, 'New registrations are temporarily paused. Existing accounts can still sign in.');
        if (!emailEnabled && action === 'register') return problem(503, 'Email verification is temporarily unavailable.');
        const email = normalizedEmail(body.email);
        if (!email) return problem(400, 'Enter a valid email address.');
        // Only the Netlify adapter supplies an invitation. Both values are bound
        // to the one-time code. Registration cannot promote an existing account.
        const reserved = username === invitedName;
        if (entry || (reserved && email !== ownerEmail)) {
          return problem(409, 'That username is unavailable. Choose a different one.');
        }
        const identity = { username, email, language: body.language || 'JavaScript' };
        const result = action === 'register' ? await issueCode(store, now, identity, deliver)
          : await consumeCode(store, now, identity, body);
        if (result.error) return problem(result.status, result.error);
        if (action === 'register') return reply(202, result);
        if (!result.verified) return problem(400, 'Verify your email to continue.');
        grantAdmin = reserved;
      }
      const localAdmin = local && entry?.data.localOnly === true && entry.data.role === 'admin';
      if (!create && (!await verifyPassword(body.password, entry?.data) ||
          (entry.data.localOnly && !local) || (!localAdmin && body.password.length < 15))) {
        return problem(401, 'The username or passphrase is incorrect.');
      }
      if (entry?.data.suspended) return problem(403, 'This account is suspended. Contact DeComplieMe for help.');
      const record = entry?.data || {
        username, ...await credentials(body.password), sessions: [], emailVerifiedAt: now,
        ...(grantAdmin ? { role: 'admin' } : {}),
        player: normalizePlayer({ name: username, language: body.language }), revision: 0
      };
      return await openSession(record, key, entry, site);
    }

    const entry = session && await store.getWithMetadata(session.key, { type: 'json' });
    const record = entry?.data;
    const valid = !record?.suspended && (!record?.localOnly || local) &&
      record?.sessions?.find(s => s.expires > now && sameSession(s.hash, session.hash));
    if (!valid) {
      if (reading) {
        const { signupOpen } = await getSite(store);
        const open = signupOpen && emailEnabled;
        return reply(200, open ? { account: null } : { account: null, signupOpen: false }, session ? cookie('', 0) : null);
      }
      return action === 'logout' ? clear() : expired();
    }
    if (reading) return reply(200, view(record, url, Math.ceil((valid.expires - now) / 1000), await getSite(store), eligible(record)));
    if (body.account !== record.username) return expired();
    if (action === 'requestAdminCode' || action === 'claimAdmin') {
      if (!eligible(record)) return problem(403, 'No active administrator invitation for this account.');
      const identity = { username: record.username, email: ownerEmail, adminSession: session.hash };
      if (action === 'requestAdminCode') {
        if (!emailEnabled) return problem(503, 'Email verification is temporarily unavailable.');
        if (!passphrase(body.password)) return problem(400, 'Enter your current passphrase.');
        const delay = await passwordDelay(store, record.username, now);
        if (delay) return wait(delay);
        if (!await verifyPassword(body.password, record)) return problem(403, 'Incorrect passphrase.');
        const sent = await issueCode(store, now, identity, deliver);
        return sent.error ? problem(sent.status, sent.error) : reply(202, sent);
      }
      const result = await consumeCode(store, now, identity, body);
      if (result.error) return problem(result.status, result.error);
      if (!result.verified) return problem(400, 'Verify the administrator code to continue.');
      // Replace every pre-activation session in the same conditional write as the role.
      record.role = 'admin';
      record.sessions = [];
      return await openSession(record, session.key, entry, await getSite(store));
    }
    if (action === 'admin') {
      if (record.role !== 'admin') return problem(403, 'Administrator access required.');
      const result = await administer(body, store, now, dcm);
      return reply(result.status, result.data);
    }
    const update = values => store.setJSON(session.key, values, { onlyIfMatch: entry.etag });
    if (action === 'logout') {
      record.sessions = record.sessions.filter(s => s.expires > now && !sameSession(s.hash, session.hash));
      if (!(await update(record)).modified) return conflict();
      return clear();
    }
    if (action === 'delete' || action === 'password') {
      if (typeof body.password !== 'string' || body.password.length > 128) return problem(400, 'Enter your passphrase.');
      if (action === 'password' && (!passphrase(body.newPassword) || body.password === body.newPassword)) {
        return problem(400, 'Choose a different passphrase of 15–128 characters.');
      }
      const delay = await passwordDelay(store, record.username, now);
      if (delay) return wait(delay);
      if (!await verifyPassword(body.password, record)) return problem(403, 'Incorrect passphrase.');
      if (action === 'password') {
        Object.assign(record, await credentials(body.newPassword), { sessions: [] });
        if (!(await update(record)).modified) return conflict();
        return clear();
      }
      if (!(await update({ deleted: true })).modified) return conflict();
      await store.delete(session.key);
      return clear();
    }
    if (action === 'save') {
      if (body.revision !== record.revision) return conflict();
      if (!validProgress(body.player, dcm)) return problem(400, 'Invalid progress data.');
      record.player = normalizePlayer(body.player);
      record.revision++;
      if (!(await update(record)).modified) return conflict();
      return reply(200, { revision: record.revision });
    }
    return problem(400, 'Unknown account action.');
  } catch {
    return problem(503, 'The account service is temporarily unavailable. Please try again.');
  }
}
