import { createHash } from 'node:crypto';

const digest = value => createHash('sha256').update(value).digest('hex');
const interval = 60_000;
const maxChecks = 5;

// Reserve a password check before starting scrypt. The same budget applies to
// unknown names, across workers, without relying on client-provided IP headers.
export async function passwordDelay(store, username, now) {
  const id = digest('password-check:' + username);
  // Keep a bounded number of buckets even if many different names are submitted.
  const key = digest('decomplieme:limits:' + id.slice(0, 2));
  for (let attempt = 0; attempt < 6; attempt++) {
    const entry = await store.getWithMetadata(key, { type: 'json' });
    const records = entry?.data || {};
    for (const [subject, times] of Object.entries(records)) {
      const recent = times.filter(time => time > now - interval);
      if (recent.length) records[subject] = recent;
      else delete records[subject];
    }
    const times = records[id] || [];
    if (times.length >= maxChecks) return Math.ceil((Math.min(...times) + interval - now) / 1000);
    if (!times.length && Object.keys(records).length >= 512) return 60;
    records[id] = [...times, now];
    const conditions = entry ? { onlyIfMatch: entry.etag } : { onlyIfNew: true };
    if ((await store.setJSON(key, records, conditions)).modified) return 0;
  }
  return 1;
}
