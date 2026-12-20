import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

const digest = value => createHash('sha256').update(value).digest('hex');
const bucket = digest('decomplieme:verification:v1');
const lifetime = 600;
const cooldown = 60;
const hour = 3600000;
const invalid = { status: 400, error: 'That code is incorrect or expired. Check the latest email or request another code.' };
const limited = { status: 429, error: 'Too many codes requested. Please try again in an hour.' };

// The ticket stays in the requesting tab. Only hashes are kept in the store.
function proof(ticket, { username, email, language, adminSession }, code) {
  const fields = adminSession ? ['admin', username, email, adminSession, code] : [username, email, language, code];
  return createHmac('sha256', ticket).update(JSON.stringify(fields)).digest('hex');
}

// Public signup requests must never replace an owner's admin code.
const codeKey = identity => digest(identity.adminSession ? 'admin:' + identity.email : identity.email);

// Serialize changes through conditional writes so simultaneous attempts cannot
// reuse an accepted code or skip the attempt counter. Prune old keys on activity.
async function change(store, now, update) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const entry = await store.getWithMetadata(bucket, { type: 'json' });
    const records = entry?.data || {};
    for (const [id, record] of Object.entries(records)) {
      record.sent = record.sent.filter(time => time > now - hour);
      if (!record.sent.length) delete records[id];
      else if (record.pending?.expires <= now) delete record.pending;
    }
    const result = update(records);
    const options = entry ? { onlyIfMatch: entry.etag } : { onlyIfNew: true };
    if ((await store.setJSON(bucket, records, options)).modified) return result;
  }
  return { status: 503, error: 'Signups are busy. Please try again.' };
}

export async function issueCode(store, now, identity, deliver) {
  const key = codeKey(identity);
  const ticket = randomBytes(32).toString('base64url');
  const code = String(randomInt(1000000)).padStart(6, '0');
  const token = digest(ticket);
  const result = await change(store, now, records => {
    const record = records[key] || { sent: [] };
    if (record.sent.length >= 5 || (!records[key] && Object.keys(records).length >= 1000)) return limited;
    if (record.sent.at(-1) > now - cooldown * 1000) {
      return { status: 429, error: 'Please wait one minute between verification emails.' };
    }
    record.sent.push(now);
    record.pending = { token, hash: proof(ticket, identity, code), expires: now + lifetime * 1000, attempts: 5 };
    records[key] = record;
    return { ticket, expiresIn: lifetime, resendAfter: cooldown };
  });
  if (result.error) return result;
  try {
    await deliver(identity.email, code, identity.adminSession ? 'admin' : 'signup');
    return result;
  } catch {
    await change(store, now, records => {
      if (records[key]?.pending?.token === token) delete records[key].pending;
    });
    return { status: 503, error: 'DeComplieMe could not send a verification email. Please try again later or contact the site owner.' };
  }
}

export async function consumeCode(store, now, identity, { ticket, code }) {
  if (typeof ticket !== 'string' || !/^[\w-]{43}$/.test(ticket) ||
      typeof code !== 'string' || !/^[0-9]{6}$/.test(code)) return invalid;
  const key = codeKey(identity);
  return change(store, now, records => {
    const current = records[key]?.pending;
    if (!current || current.token !== digest(ticket)) return invalid;
    const matches = timingSafeEqual(Buffer.from(current.hash, 'hex'), Buffer.from(proof(ticket, identity, code), 'hex'));
    if (matches || --current.attempts === 0) delete records[key].pending;
    return matches ? { verified: true } : invalid;
  });
}
