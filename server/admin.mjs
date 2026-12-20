import { digest, validUsername } from './credentials.mjs';

const settingsKey = digest('decomplieme:site:v1');
const defaults = { revision: 0, signupOpen: true, notice: '', day: 0, challenge: '' };
const read = (store, key) => store.getWithMetadata(key, { type: 'json' });
const ok = data => ({ status: 200, data });
const failure = (status, error) => ({ status, data: { error } });
const conflict = () => failure(409, 'Another change was saved. Refresh the dashboard and try again.');

export async function getSite(store) {
  return (await read(store, settingsKey))?.data || { ...defaults };
}

// The account endpoint verifies the session and role before dispatching here.
export async function administer(body, store, now, dcm) {
  if (body.operation === 'dashboard') {
    const { blobs } = await store.list();
    const users = [];
    for (let i = 0; i < blobs.length; i += 16) {
      await Promise.all(blobs.slice(i, i + 16).map(async ({ key }) => {
        const user = (await read(store, key))?.data;
        if (!validUsername(user?.username) || digest(user.username) !== key || !Array.isArray(user.sessions)) return;
        users.push({
          username: user.username, isAdmin: user.role === 'admin', suspended: !!user.suspended,
          language: user.player.language, solved: user.player.solved?.length || 0,
          sessions: user.sessions.filter(s => s.expires > now).length
        });
      }));
    }
    users.sort((a, b) => a.username.localeCompare(b.username));
    return ok({ users, site: await getSite(store) });
  }
  if (body.operation === 'settings') {
    const { signupOpen, notice, day, challenge, revision } = body;
    if (typeof signupOpen !== 'boolean' || typeof notice !== 'string' || notice.length > 240 ||
        !Number.isSafeInteger(day) || Math.abs(day - dcm.dayKey(new Date(now))) > 1 ||
        typeof challenge !== 'string' || (challenge !== '' && !dcm.variant(challenge))) {
      return failure(400, 'Check the announcement, registration setting and daily quest.');
    }
    const entry = await read(store, settingsKey);
    if (revision !== (entry?.data.revision ?? 0)) return conflict();
    const site = { revision: revision + 1, signupOpen, notice: notice.trim(), day, challenge };
    const result = await store.setJSON(settingsKey, site, entry ? { onlyIfMatch: entry.etag } : { onlyIfNew: true });
    return result.modified ? ok({ site }) : conflict();
  }
  if (['suspend', 'restore', 'revoke'].includes(body.operation) && validUsername(body.target)) {
    const key = digest(body.target);
    const entry = await read(store, key);
    const target = entry?.data;
    if (target?.username !== body.target || !Array.isArray(target.sessions)) return failure(404, 'Account unavailable.');
    if (target.role === 'admin') return failure(403, 'Only learner accounts can be managed here.');
    if (body.operation === 'suspend') target.suspended = true;
    if (body.operation === 'restore') target.suspended = false;
    if (body.operation !== 'restore') target.sessions = [];
    const result = await store.setJSON(key, target, { onlyIfMatch: entry.etag });
    return result.modified ? ok({ updated: target.username }) : conflict();
  }
  return failure(400, 'Choose a valid administrator action.');
}
