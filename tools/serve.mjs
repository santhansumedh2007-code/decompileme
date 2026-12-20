import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { accountRequest } from '../server/account.mjs';
import { mailProvider } from '../server/mail.mjs';
import { maxBodyBytes } from '../server/inputs.mjs';
import { localStore } from '../server/local-store.mjs';
import { isPublic } from './assets.mjs';
import { existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const env = new URL('.env', root);
if (existsSync(env)) process.loadEnvFile(env);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml; charset=utf-8' };
const port = Number(process.env.PORT || 5173);
const store = localStore();
let authRequests = [];
const limits = { maxHeaderSize: 16384, headersTimeout: 10000, requestTimeout: 20000, keepAliveTimeout: 5000 };
const server = createServer(limits, async (request, response) => {
  try {
    if (!['localhost:' + port, '127.0.0.1:' + port].includes(request.headers.host)) {
      return response.writeHead(403, { 'Cache-Control': 'no-store' }).end();
    }
    const { pathname: path, search } = new URL(request.url, 'http://localhost');
    if (path === '/api/account') {
      const deny = status => response.writeHead(status, { 'Cache-Control': 'private, no-store' }).end();
      if (!['GET', 'POST'].includes(request.method)) return deny(405);
      const options = { method: request.method, headers: request.headers };
      if (request.method === 'POST') {
        authRequests = authRequests.filter(time => time > Date.now() - 60000);
        if (authRequests.length >= 40) return deny(429);
        authRequests.push(Date.now());
        const chunks = [];
        let size = 0;
        for await (const chunk of request) {
          size += chunk.length;
          if (size > maxBodyBytes) return deny(413);
          chunks.push(chunk);
        }
        options.body = Buffer.concat(chunks);
      }
      const url = 'http://' + request.headers.host + path + search;
      const result = await accountRequest(new Request(url, options), store);
      response.writeHead(result.status, Object.fromEntries(result.headers));
      return response.end(await result.text());
    }
    if (!['GET', 'HEAD'].includes(request.method)) return response.writeHead(405).end();
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (!isPublic(file)) {
      response.writeHead(404).end();
      return;
    }
    const content = await readFile(new URL(file, root));
    response.writeHead(200, {
      'Content-Type': types[extname(file)] || 'text/plain', 'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
    });
    response.end(content);
  } catch {
    response.writeHead(404, { 'Cache-Control': 'no-store' }).end();
  }
});
server.on('error', error => {
  console.error('Unable to open the local server (' + error.code + '). Check that port ' + port + ' is available.');
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log('DeComplieMe is running at http://127.0.0.1:' + port);
  if (!mailProvider()) {
    console.warn('Email signup needs DECOMPLIEME_EMAIL_FROM and either BREVO_API_KEY or RESEND_API_KEY in .env. Restart after editing.');
  }
});
