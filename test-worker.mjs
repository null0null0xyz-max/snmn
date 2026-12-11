// Локальный тест воркера nomoonlight: эмулируем fetch через Node
// Запуск: node test-worker.mjs (файл должен лежать рядом с worker.js)

import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const workerCode = await readFile(new URL('./worker.js', import.meta.url), 'utf8');
// превращаем "export default" в default export для импорта
const mod = await import(
  'data:text/javascript;base64,' + Buffer.from(workerCode).toString('base64')
);

const handler = mod.default;
const base = 'https://nomoonlight.example.workers.dev';

function makeRequest(path) {
  return new Request(base + path, {
    headers: { 'cf-latency': '1' },
  });
}

const cases = [
  { path: '/', check: (r) => r.status === 200 && (r.headers.get('content-type') || '').includes('text/html') },
  { path: '/health', check: (r) => r.status === 200 },
  { path: '/api/info', check: (r) => r.status === 200 },
  { path: '/no-such-page', check: (r) => r.status === 404 },
];

let failed = 0;
for (const { path, check } of cases) {
  const res = await handler.fetch(makeRequest(path));
  const okStatus = check(res);
  const body = await res.text();
  const json = path.includes('health') || path.includes('api') ? JSON.parse(body) : null;
  const ok = okStatus && body.length > 0;
  if (!ok) failed++;
  console.log(
    `${ok ? 'OK ' : 'FAIL'} ${path} -> ${res.status} ${res.headers.get('content-type')} len=${body.length}`,
    json ? JSON.stringify(json) : ''
  );
}

// контентные проверки главной
const home = await (await handler.fetch(makeRequest('/'))).text();
const contentChecks = [
  ['viewport meta', /name="viewport"/.test(home)],
  ['lang=ru', /html lang="ru"/.test(home)],
  ['title nomoonlight', /nomoonlight/.test(home)],
  ['нет TODO/XXX', !/(TODO|XXX|待补充|【)/.test(home)],
  ['нет ** markdown', !/\*\*/.test(home)],
];
for (const [name, ok] of contentChecks) {
  if (!ok) failed++;
  console.log(`${ok ? 'OK ' : 'FAIL'} ${name}`);
}

console.log(failed === 0 ? '\nALL TESTS PASSED' : `\n${failed} FAILURES`);
process.exit(failed === 0 ? 0 : 1);
