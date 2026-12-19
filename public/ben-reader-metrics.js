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

  function onArchiveClick() {
    if (clicked) return;
    clicked = true;
    count('archive_click');
  }
  link?.addEventListener('click', onArchiveClick);
  link?.addEventListener('auxclick', event => { if (event.button === 1) onArchiveClick(); });
})();
