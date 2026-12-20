import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The local server is a single process. Keep account files outside the public site.
export function localStore(root = fileURLToPath(new URL('../.decomplieme-data/', import.meta.url))) {
  const file = key => {
    if (!/^[a-f0-9]{64}$/.test(key)) throw Error('Invalid account key');
    return join(root, key + '.json');
  };
  const read = key => {
    try {
      const raw = readFileSync(file(key), 'utf8');
      return { data: JSON.parse(raw), etag: createHash('sha256').update(raw).digest('hex') };
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      throw error;
    }
  };
  return {
    getWithMetadata: read,
    list() {
      const files = existsSync(root) ? readdirSync(root) : [];
      return { blobs: files.filter(name => /^[a-f0-9]{64}\.json$/.test(name)).map(name => ({ key: name.slice(0, -5) })) };
    },
    setJSON(key, data, options) {
      const entry = read(key);
      if (options.onlyIfNew ? entry : options.onlyIfMatch !== entry?.etag) return { modified: false };
      mkdirSync(root, { recursive: true, mode: 0o700 });
      const tmp = join(root, randomUUID() + '.tmp');
      writeFileSync(tmp, JSON.stringify(data), { mode: 0o600, flag: 'wx' });
      renameSync(tmp, file(key));
      return { modified: true };
    },
    delete: key => unlinkSync(file(key))
  };
}
