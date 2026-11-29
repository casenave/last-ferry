// Static file server serving `dist/` at a nested path (simulates GitHub Pages /owner/repo/).
// Usage: node scripts/serve-dist.mjs [port] [prefix]
import http from 'http';
import fs from 'fs';
import path from 'path';

const port = Number(process.argv[2] || process.env.PORT || 4174);
const prefix = process.argv[3] || '/last-ferry';
const root = path.resolve('dist');

const type = (f) => /\.html$/.test(f) ? 'text/html' : /\.js$/.test(f) ? 'text/javascript' : /\.mjs$/.test(f) ? 'text/javascript' : /\.map$/.test(f) ? 'application/json' : /\.css$/.test(f) ? 'text/css' : 'application/octet-stream';

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (prefix && p.startsWith(prefix)) p = p.slice(prefix.length);
  if (!p) p = '/';
  let f = path.join(root, p);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'content-type': type(f) });
  fs.createReadStream(f).pipe(res);
});
server.listen(port, () => console.log(`serving dist at ${prefix} on :${port}`));
