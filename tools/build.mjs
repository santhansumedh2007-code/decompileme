import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { scripts, siteFiles, useProductionUrl } from './assets.mjs';
import './public-topics.mjs';

const directory = new URL('../decomplieme-web/dist/', import.meta.url);
// Remove stale scripts and artwork before copying the public allowlist.
await rm(new URL('src/', directory), { recursive: true, force: true });
await rm(new URL('public/brand/', directory), { recursive: true, force: true });
await mkdir(new URL('src/', directory), { recursive: true });
for (const file of siteFiles) {
  const source = await readFile(new URL('../' + file, import.meta.url), 'utf8');
  await writeFile(new URL(file, directory), useProductionUrl(source, process.env.URL));
}
for (const file of ['public', ...scripts]) {
  await cp(new URL('../' + file, import.meta.url), new URL(file, directory), { recursive: true });
}
console.log('DeComplieMe is ready in decomplieme-web/dist');
