export const paragraphCount = 99;
export const firstParagraphTrackedDate = '2026-12-19';
const prefix = 'fogbound_ben_depth_v1';
const histogram = date => `${prefix}:counts:${date}`;

const updateDepth = `
local previous = redis.call('GET', KEYS[1])
if previous then
  local seq, paragraph = string.match(previous, '^(%d+):(%d+)$')
  if tonumber(seq) >= tonumber(ARGV[1]) then return 0 end
  if paragraph ~= ARGV[2] then
    redis.call('HINCRBY', KEYS[2], paragraph, -1)
  end
  if paragraph == ARGV[2] then
    redis.call('SET', KEYS[1], ARGV[1] .. ':' .. ARGV[2], 'EX', 172800)
    return 0
  end
end
redis.call('HINCRBY', KEYS[2], ARGV[2], 1)
redis.call('EXPIRE', KEYS[2], 7776000)
redis.call('SET', KEYS[1], ARGV[1] .. ':' .. ARGV[2], 'EX', 172800)
return 1
`;

export async function saveParagraph(command, body, today, yesterday) {
  const m = /^paragraph:(\d{4}-\d{2}-\d{2}):([a-f0-9]{24}):([1-9]\d{0,4}):(0|[1-9]\d?)$/.exec(body);
  if (!m || (m[1] !== today && m[1] !== yesterday) || m[1] < firstParagraphTrackedDate || Number(m[4]) > paragraphCount) return false;
  const [, date, visit, seq, paragraph] = m;
  await command('eval', updateDepth, 2, `${prefix}:visit:${date}:${visit}`, histogram(date), seq, paragraph);
  return true;
}

export async function reportParagraphs(command, dates) {
  if (!dates.length) return [];
  const hashes = await command('eval', `
    local out = {}
    for i, k in ipairs(KEYS) do out[i] = redis.call('HGETALL', k) end
    return out
  `, dates.length, ...dates.map(histogram));
  if (!Array.isArray(hashes) || hashes.length !== dates.length) throw new Error('Missing paragraph counts');
  return hashes.map(counts => {
    if (!Array.isArray(counts) || counts.length % 2) throw new Error('Invalid paragraph counts');
    const rows = [];
    for (let i = 0; i < counts.length; i += 2) {
      const paragraph = Number(counts[i]);
      const visits = Number(counts[i + 1]);
      if (!Number.isInteger(paragraph) || paragraph < 0 || paragraph > paragraphCount ||
          !Number.isSafeInteger(visits) || visits < 0) throw new Error('Invalid paragraph count');
      if (visits) rows.push({ paragraph, visits });
    }
    return rows.sort((a, b) => a.paragraph - b.paragraph);
  });
}
