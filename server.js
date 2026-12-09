import express from 'express';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { calculate, simulate } from './src/attendance.js';

const local = path => fileURLToPath(new URL(path, import.meta.url));
const { version } = JSON.parse(readFileSync(local('./package.json')));
export const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '8kb' }));
app.get('/health', (_, res) => res.json({ status: 'ok' }));
app.get('/api/info', (_, res) => res.json({ name: 'CleanUI — Attendance Calculator', version }));
for (const [route, compute] of Object.entries({ calculate, simulate })) {
  app.post('/api/' + route, (req, res) => {
    if (!req.is('application/json')) return res.status(415).json({ error: 'Send application/json.' });
    try { res.json(compute(req.body)); }
    catch (error) { res.status(400).json({ error: error.message }); }
  });
}
app.get('/js/attendance.js', (_, res) => res.sendFile(local('./src/attendance.js')));
app.use(express.static(local('./public')));
app.use((err, req, res, next) => res.status(err.status || 500).json({ error: err.type === 'entity.too.large' ? 'Request too large.' : 'Invalid request.' }));
if (process.argv[1] && resolve(process.argv[1]) === local('./server.js')) {
  const server = app.listen(process.env.PORT || 3000);
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => server.close());
}
