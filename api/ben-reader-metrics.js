import { matchesPasscode } from './_owner-auth.js';
import { kvCommand } from './_kv.js';
import { firstParagraphTrackedDate, paragraphCount, reportParagraphs, saveParagraph } from './_ben-paragraph-depth.js';

const timeZone = 'America/Chicago';
const firstTrackedDate = '2026-12-17';
const firstEndTrackedDate = '2026-12-19';
const eventTypes = new Set(['open', 'archive_click', 'end_seen']);
const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
});
const allowedOrigins = new Set(['https://fogboundstories.com', 'https://www.fogboundstories.com']);
const key = (date, kind) => `fogbound_ben_reader_v1:${date}:${kind}`;

export function reportingDate(now) {
  return dayFormatter.format(now);
}

function localCalendarDates(today, days) {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(`${today}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - (days - 1 - i));
    return d.toISOString().slice(0, 10);
  });
}

export function createHandler({ now = () => new Date(), command = kvCommand } = {}) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Robots-Tag', 'noindex');
    const send = (status, body) => res.status(status).json(body);
    try {
      if (req.method === 'POST') {
        const site = req.headers?.['sec-fetch-site'];
        if (!allowedOrigins.has(req.headers?.origin) || (site && site !== 'same-origin')) {
          return send(403, { ok: false });
        }
        if (typeof req.body === 'string' && req.body.startsWith('paragraph:')) {
          const today = reportingDate(now());
          const [yesterday] = localCalendarDates(today, 2);
          if (!await saveParagraph(command, req.body, today, yesterday)) return send(400, { ok: false });
          return res.status(204).end();
        }
        if (!eventTypes.has(req.body)) return send(400, { ok: false });
        await command('incr', key(reportingDate(now()), req.body));
        return res.status(204).end();
      }

      if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET, POST');
        return send(405, { ok: false });
      }
      const match = /^Bearer ([0-9a-f]{64})$/.exec(req.headers?.authorization ?? '');
      if (!match || !matchesPasscode(match[1], process.env.FOGBOUND_READER_REPORT_TOKEN)) {
        return send(403, { ok: false });
      }
      const rawDays = req.query?.days ?? '2';
      if (typeof rawDays !== 'string' || !/^(?:[1-9]|[12][0-9]|3[01])$/.test(rawDays)) {
        return send(400, { ok: false, error: 'days must be 1 to 31' });
      }
      const today = reportingDate(now());
      const dates = localCalendarDates(today, Number(rawDays));
      const tracked = dates.filter(date => date >= firstTrackedDate);
      const endTracked = dates.filter(date => date >= firstEndTrackedDate);
      const keys = [...tracked.flatMap(date => [key(date, 'open'), key(date, 'archive_click')]),
        ...endTracked.map(date => key(date, 'end_seen'))];
      const counts = keys.length ? await command('mget', ...keys) : [];
      if (!Array.isArray(counts) || counts.length !== keys.length ||
          counts.some(value => value !== null && !/^\d+$/.test(String(value)))) {
        throw new Error('Missing counters');
      }
      const withParagraphs = req.query?.depth === '1';
      const paragraphDates = withParagraphs ? dates.filter(date => date >= firstParagraphTrackedDate) : [];
      const stops = await reportParagraphs(command, paragraphDates);
      return send(200, {
        ok: true, timezone: timeZone, firstTrackedDate, firstEndTrackedDate,
        ...(withParagraphs ? { firstParagraphTrackedDate, paragraphCount } : {}),
        days: dates.map(date => {
          const i = tracked.indexOf(date) * 2;
          const coverage = i < 0 ? 'not_tracked' : date === today || date === firstTrackedDate ? 'partial' : 'full';
          const endIndex = endTracked.indexOf(date);
          const endCoverage = endIndex < 0 ? 'not_tracked' :
            date === today || date === firstEndTrackedDate ? 'partial' : 'full';
          const paragraphIndex = paragraphDates.indexOf(date);
          return {
            ...(withParagraphs ? {
              paragraphCoverage: paragraphIndex < 0 ? 'not_tracked' :
                date === today || date === firstParagraphTrackedDate ? 'partial' : 'full',
              paragraphStops: paragraphIndex < 0 ? null : stops[paragraphIndex],
            } : {}),
            date, coverage, endCoverage,
            opens: i < 0 ? null : Number(counts[i] ?? 0),
            archiveClicks: i < 0 ? null : Number(counts[i + 1] ?? 0),
            endViews: endIndex < 0 ? null : Number(counts[tracked.length * 2 + endIndex] ?? 0),
          };
        }),
      });
    } catch {
      return send(503, { ok: false, error: 'Reader metrics unavailable' });
    }
  };
}

export default createHandler();
