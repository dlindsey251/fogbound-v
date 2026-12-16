import { createHash, timingSafeEqual } from 'node:crypto';

export function matchesPasscode(input, expected) {
  if (typeof expected !== 'string' || expected.length < 32) return false;
  if (typeof input !== 'string' || !input || input.length > 256) return false;
  const digest = (value) => createHash('sha256').update(value, 'utf8').digest();
  return timingSafeEqual(digest(input), digest(expected));
}
