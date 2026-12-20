import { createRoot } from 'react-dom/client';
import { resolvePage, isStoreHost } from './reading/routes';

const root = createRoot(document.getElementById('root'));
const page = resolvePage(window.location.href);
const live = isStoreHost(window.location.origin);
if (page === 'study' && live) {
  // Keep the forest, soundtrack and existing interactive journal off the reading path.
  Promise.all([import('./App'),import('../script.js')]).then(([{ default: App }]) => {
    root.render(<App />);
  });
} else {
  import('./reading/Store').then(({ default: Store }) => {
    root.render(<Store live={live} />);
  });
}
