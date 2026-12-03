// Word Cascade — a tiny static server for local playtesting. Serves game/
// at the root, nothing else, no network beyond localhost.
//
//   node serve.ts [port]     (default 8080, then open http://localhost:8080)

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = new URL('.', import.meta.url).pathname;
const gameRoot = resolve(fileURLToPath(new URL('./game/', import.meta.url)));
const port = Number(process.argv[2] ?? '8080');

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    const clean = path === '/' ? '/index.html' : path;
    const file = resolve(join(gameRoot, clean));
    if (!file.startsWith(gameRoot)) {
      res.writeHead(403);
      res.end('forbidden');
      return;
    }
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});

server.listen(port, () => {
  console.log(`Word Cascade at http://localhost:${port}/`);
});
