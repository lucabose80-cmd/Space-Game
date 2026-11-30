import './style.css';

const url = new URL(window.location.href);
let removedLegacyLabQuery = false;

for (const key of [...url.searchParams.keys()]) {
  if (key.toLowerCase() === 'hdlab' || key.toLowerCase() === 'shoppreview') {
    url.searchParams.delete(key);
    removedLegacyLabQuery = true;
  }
}

if (removedLegacyLabQuery) {
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
}

if (url.searchParams.has('newgame')) {
  void import('./dev/newGamePreview').then(({ startNewGamePreview }) => {
    startNewGamePreview();
  });
} else {
  void import('./main');
}
