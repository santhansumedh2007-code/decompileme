import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { pathToFileURL } from 'node:url';
import { credentials, digest, validUsername } from '../server/credentials.mjs';
import { localStore } from '../server/local-store.mjs';

// Explicit local provisioning only. Never promote an existing registration.
export async function createLocalAdmin(store, name, password) {
  if (!validUsername(name)) throw new Error('Choose a valid username.');
  if (typeof password !== 'string' || password.length < 12 || password.length > 128 || !password.trim()) {
    throw new Error('Use a local passphrase of 12–128 characters.');
  }
  const username = name.toLowerCase();
  const record = {
    username, role: 'admin', localOnly: true, ...await credentials(password),
    sessions: [], player: { name: username, language: 'JavaScript' }, revision: 0
  };
  const result = await store.setJSON(digest(username), record, { onlyIfNew: true });
  if (!result.modified) throw new Error('An account already exists. No changes were made.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.stdin.isTTY) throw new Error('Run this command in an interactive terminal.');
  const silent = new Writable({ write(chunk, encoding, done) { done(); } });
  const input = createInterface({ input: process.stdin, output: silent, terminal: true, historySize: 0 });
  try {
    process.stdout.write('Local administrator passphrase (hidden) ');
    const password = await input.question('');
    process.stdout.write('\nRepeat passphrase (hidden) ');
    if (password !== await input.question('')) throw new Error('Passphrases did not match.');
    await createLocalAdmin(localStore(), process.argv[2], password);
    console.log('\nLocal administrator created.');
  } catch (error) {
    console.error('\n' + error.message);
    process.exitCode = 1;
  } finally { input.close(); }
}
