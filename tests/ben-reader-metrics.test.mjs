import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { createHandler, reportingDate } from '../api/ben-reader-metrics.js';

test('daily report protects counts and distinguishes pre-launch dates', async () => {
  const token = 'a'.repeat(64);
  process.env.FOGBOUND_READER_REPORT_TOKEN = token;
  const counters = new Map();
  const handler = createHandler({
    now: () => new Date('2026-12-17T19:00:00Z'),
    command: async (op, ...keys) => {
      if (op === 'incr') counters.set(keys[0], (counters.get(keys[0]) ?? 0) + 1);
      else if (op === 'mget') return keys.map(key => counters.get(key) ?? null);
      else throw new Error(op);
    },
  });
  const request = async (req) => {
    const response = { headers: {}, setHeader(k,v) { this.headers[k] = v; },
      status(code) { this.code = code; return this; },
      json(body) { this.body = body; }, end() {} };
    await handler(req, response);
    return response;
  };
  const headers = { origin: 'https://fogboundstories.com', 'sec-fetch-site': 'same-origin' };
  assert.equal((await request({ method: 'GET' })).code, 403);
  assert.equal((await request({ method: 'POST', body: 'open', headers: { origin: 'https://example.com' } })).code, 403);
  assert.equal((await request({ method: 'POST', body: 'unexpected', headers })).code, 400);
  for (const event of ['open', 'open', 'archive_click']) {
    assert.equal((await request({ method: 'POST', body: event, headers })).code, 204);
  }
  const auth = { authorization: 'Bearer ' + token };
  assert.equal((await request({ method: 'GET', headers: auth, query: { days: '32' } })).code, 400);
  const report = await request({ method: 'GET', headers: auth, query: { days: '2' } });
  assert.equal(report.code, 200);
  assert.equal(report.headers['Cache-Control'], 'private, no-store');
  assert.deepEqual(report.body.days, [
    { date: '2026-12-16', coverage: 'not_tracked', opens: null, archiveClicks: null },
    { date: '2026-12-17', coverage: 'partial', opens: 2, archiveClicks: 1 },
  ]);
  assert.equal(reportingDate(new Date('2026-12-18T05:59:59Z')), '2026-12-17');
  assert.equal(reportingDate(new Date('2026-12-18T06:00:00Z')), '2026-12-18');
});

test('reader counts only visible opens and one archive click, with opt-out', () => {
  const script = readFileSync(new URL('../public/ben-reader-metrics.js', import.meta.url), 'utf8');
  for (const optedOut of [false, true, 'blocked']) {
    const events = [], documentEvents = {}, linkEvents = {};
    const document = {
      visibilityState: 'hidden',
      querySelector: () => ({ addEventListener: (name, fn) => { linkEvents[name] = fn; } }),
      addEventListener: (name, fn) => { documentEvents[name] = fn; },
    };
    runInNewContext(script, {
      document, localStorage: { getItem: () => {
        if (optedOut === 'blocked') throw new Error();
        return optedOut ? '1' : null;
      } },
      navigator: { sendBeacon: (url, body) => {
        assert.equal(url, '/api/ben-reader-metrics');
        events.push(body);
        return true;
      } },
    });
    assert.deepEqual(events, []);
    document.visibilityState = 'visible';
    documentEvents.visibilitychange();
    documentEvents.visibilitychange();
    linkEvents.click();
    linkEvents.click();
    assert.deepEqual(events, optedOut ? [] : ['open', 'archive_click']);
  }
});
