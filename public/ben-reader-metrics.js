(() => {
  const link = document.querySelector('a.continue');
  let opened = false;
  let clicked = false;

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
  function onArchiveClick() {
    if (clicked) return;
    clicked = true;
    count('archive_click');
  }
  link?.addEventListener('click', onArchiveClick);
  link?.addEventListener('auxclick', event => { if (event.button === 1) onArchiveClick(); });
})();
