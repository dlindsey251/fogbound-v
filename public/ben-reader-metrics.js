(() => {
  const link = document.querySelector('a.continue');
  const end = document.querySelector('.prose > p:last-of-type');
  let opened = false;
  let clicked = false;
  let endSeen = false;

  function count(event) {
    try {
      if (localStorage.getItem('fogbound_metrics_opt_out') === '1') return;
    } catch {
      return;
    }
    const url = '/api/ben-reader-metrics';
    if (navigator.sendBeacon?.(url, event)) return;
    fetch(url, { method: 'POST', body: event, keepalive: true }).catch(() => {});
  }

  function onVisible() {
    if (opened || document.visibilityState !== 'visible' || document.prerendering) return;
    opened = true;
    count('open');
  }

  document.addEventListener('visibilitychange', onVisible);
  document.addEventListener('prerenderingchange', onVisible, { once: true });
  onVisible();

  if (end && typeof IntersectionObserver === 'function') {
    const observer = new IntersectionObserver(entries => {
      if (endSeen || document.visibilityState !== 'visible' || document.prerendering) return;
      const entry = entries[entries.length - 1];
      if (!entry?.isIntersecting || entry.intersectionRatio < 0.5) return;
      endSeen = true;
      observer.disconnect();
      count('end_seen');
    }, { threshold: 0.5 });

    function observeEnd() {
      observer.unobserve(end);
      if (!endSeen && document.visibilityState === 'visible' && !document.prerendering) {
        observer.observe(end);
      }
    }

    document.addEventListener('visibilitychange', observeEnd);
    document.addEventListener('prerenderingchange', observeEnd, { once: true });
    observeEnd();
  }

  const paragraphs = [...(document.querySelectorAll?.('.prose > p') ?? [])];
  if (paragraphs.length === 99 && globalThis.crypto?.getRandomValues) {
    const readingDay = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit',
    });
    let visit, day, sequence = 0, last = -1, timer;

    function recordStop(allowHidden = false) {
      if (document.prerendering || (!allowHidden && document.visibilityState !== 'visible')) return;
      if (!visit) {
        if (document.visibilityState !== 'visible') return;
        visit = Array.from(crypto.getRandomValues(new Uint8Array(12)),
          byte => byte.toString(16).padStart(2, '0')).join('');
        const parts = Object.fromEntries(readingDay.formatToParts(new Date())
          .map(({ type, value }) => [type, value]));
        day = `${parts.year}-${parts.month}-${parts.day}`;
      }
      const line = window.innerHeight * 0.55;
      let lo = 0, hi = paragraphs.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (paragraphs[mid].getBoundingClientRect().top <= line) lo = mid + 1;
        else hi = mid;
      }
      if (lo === last) return;
      last = lo;
      count(`paragraph:${day}:${visit}:${++sequence}:${lo}`);
    }

    function queueStop() {
      if (document.visibilityState !== 'visible' || document.prerendering) return;
      clearTimeout(timer);
      timer = setTimeout(recordStop, 800);
    }

    function flushStop() {
      clearTimeout(timer);
      if (visit) recordStop(true);
    }

    window.addEventListener('scroll', queueStop, { passive: true });
    window.addEventListener('resize', queueStop, { passive: true });
    window.addEventListener('pagehide', flushStop);
    window.addEventListener('pageshow', queueStop);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') recordStop();
      else flushStop();
    });
    document.addEventListener('prerenderingchange', () => recordStop(), { once: true });
    recordStop();
  }

  function onArchiveClick() {
    if (clicked) return;
    clicked = true;
    count('archive_click');
  }
  link?.addEventListener('click', onArchiveClick);
  link?.addEventListener('auxclick', event => { if (event.button === 1) onArchiveClick(); });
})();
