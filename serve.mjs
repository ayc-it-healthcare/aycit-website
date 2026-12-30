/* ============================================================
   Local preview server for the aycit.org build. No dependencies.

     node serve.mjs          http://localhost:8080
     node serve.mjs 3000     another port

   Serves this folder as static files, on this machine only.

   There is no PHP here, so a POST to contact.php is printed to
   this terminal and answered with 503. The form then falls back
   to opening the visitor's email app, which is exactly what it
   does if the real handler fails, and it never claims an
   enquiry was sent.

   Not part of the deploy: build-live.ps1 and build-preview.ps1
   leave it out.
   ============================================================ */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)));
const PORT = Number(process.argv[2]) || 8080;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.svg':  'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ico':  'image/x-icon',
  '.txt':  'text/plain; charset=utf-8',
  '.xml':  'application/xml; charset=utf-8'
};

/* dotfiles, PHP source and the dev tooling are never served */
const HIDDEN = /(^|\/)\.|\.php$|(^|\/)(serve\.mjs|build-preview\.ps1|build-live\.ps1)$/i;

function send(res, code, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}

async function enquiry(req, res) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const form = await new Request('http://localhost/contact.php', {
    method: 'POST', headers: req.headers, body: Buffer.concat(chunks)
  }).formData();

  const lines = [];
  for (const [k, v] of form) if (k !== 'website' && String(v).trim()) lines.push(`  ${k.replace('[]', '')}: ${v}`);
  console.log(`\n[contact.php] enquiry received locally (not emailed)\n${lines.join('\n')}\n`);

  send(res, 503, JSON.stringify({ ok: false, error: 'No mail handler on the local preview server.' }),
       'application/json; charset=utf-8');
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');

    if (url.pathname === '/contact.php' && req.method === 'POST') return await enquiry(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');

    let path = decodeURIComponent(url.pathname);
    if (path.endsWith('/')) path += 'index.html';
    if (HIDDEN.test(path)) return send(res, 404, 'Not found');

    const file = resolve(join(ROOT, path));
    if (file !== ROOT && !file.startsWith(ROOT + sep)) return send(res, 404, 'Not found');
    const info = await stat(file).catch(() => null);
    /* /links -> /links/, the way Apache's DirectorySlash does it live */
    if (info?.isDirectory()) { res.writeHead(301, { Location: url.pathname + '/' + url.search }); return res.end(); }
    if (!info?.isFile()) return send(res, 404, await readFile(join(ROOT, '404.html')), TYPES['.html']);

    const type = TYPES[extname(file).toLowerCase()] || 'application/octet-stream';
    send(res, 200, req.method === 'HEAD' ? '' : await readFile(file), type);
  } catch (err) {
    console.error(err);
    send(res, 500, 'Server error');
  }
}).listen(PORT, '127.0.0.1', () => {
  console.log(`aycit.org preview: http://localhost:${PORT}/   (Ctrl+C to stop)`);
});
