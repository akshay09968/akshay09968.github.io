(() => {
  const routes = new Set(['work', 'experience', 'about', 'hobbies', 'resume']);
  const { pathname, search, hash } = window.location;
  const legacy = pathname.match(/^\/([^/]+)\.html$/);
  if (legacy && routes.has(legacy[1])) {
    window.location.replace(`/${legacy[1]}${search}${hash}`);
    return;
  }

  // Directory index files allow direct visits and refreshes on GitHub Pages.
  // Keep the displayed URL consistent after its automatic directory redirect.
  const directory = pathname.match(/^\/([^/]+)\/(?:index\.html)?$/);
  const clean = pathname === '/index.html' ? '/'
    : directory && routes.has(directory[1]) ? `/${directory[1]}` : pathname;
  if (clean !== pathname) window.history.replaceState(window.history.state, '', `${clean}${search}${hash}`);
})();
