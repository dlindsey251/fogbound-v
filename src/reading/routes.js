export const paths = {
  home: '/', ben: '/bens-story', nested: '/nested-dolls', fog: '/what-lies-in-the-fog',
  west: '/18-21', library: '/library', study: '/?open=study',
};
const legacy = {'18-21':'west',entry1:'fog','nested-dolls':'nested','ben-story':'ben'};
export function resolvePage(location, standalone = false) {
  const { pathname, searchParams:q, hash } = new URL(location);
  if (standalone) return Object.hasOwn(paths, hash.slice(1)) ? hash.slice(1) : 'home';
  if (q.has('checkout')) return ['18-21','entry1'].includes(q.get('artifact')) ? 'library' : 'study';
  if (q.has('archive')) return 'library';
  if (q.get('play') === 'what-lies-in-the-fog') return 'fog';
  const entry=q.get('entry');
  if (Object.hasOwn(legacy,entry)) return legacy[entry];
  if (q.has('open') || q.has('journal-preview')) return 'study';
  const path=pathname.replace(/\.html$/,'').replace(/\/$/,'') || '/';
  return Object.keys(paths).find(k=>paths[k]===path) || 'home';
}
export const isStoreHost = origin => ['https://fogboundstories.com','https://www.fogboundstories.com'].includes(origin);
export function contribution(value) {
  const amount = String(value).trim().replace(',','.');
  if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(amount)) return null;
  const cents = Math.round(Number(amount)*100);
  return cents >= 100 && cents <= 10000 ? cents : null;
}
export function orderData(id, amount, visitorId, source) {
  const origin = visitorId ? (source || 'catalog') : undefined;
  if (id === '18-21') return { artifactId:id, visitorId, readingSource:origin };
  if (id === 'entry1' && contribution(amount)) return { artifactId:id, amountCents:contribution(amount), visitorId, readingSource:origin };
  throw Error('Enter an amount between $1 and $100.');
}
