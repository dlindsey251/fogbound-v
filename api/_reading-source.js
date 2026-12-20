// Only a known on-site placement can be attached to a checkout. No URLs, emails or user IDs.
export function readingSource(artifactId, source) {
  if (artifactId === 'entry1' && source === 'ben') return 'ben';
  if (artifactId === '18-21' && source === 'nested') return 'nested';
  if (source === 'catalog' && ['entry1','18-21'].includes(artifactId)) return 'catalog';
  return '';
}
export function paidReadingEvent(session) {
  if (session?.payment_status !== 'paid') return '';
  const id = session.metadata?.artifactId;
  const source = readingSource(id,session.metadata?.readingSource);
  return source ? 'verified_sale_' + (source === 'catalog' ? (id === 'entry1' ? 'fog' : 'west') : source) : '';
}
