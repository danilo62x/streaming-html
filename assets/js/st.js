/* ===== Streaming stores (localStorage) — mirror React catalog + watch stores =====
   Catalog (st-catalog): titles/seasons/episodes/subscribers + addTitle / updateTitle /
   publish / removeTitle. Persists the full titles list so admin edits survive reloads.
   Watch (st-watch): watchlist + progress / continue-watching. */
(function (global) {
  /* ---------------- Catalog store (st-catalog) ---------------- */
  const CATALOG_KEY = 'st-catalog';
  const catListeners = new Set();

  let catTitles = Data.titles.slice();
  const subscribers = Data.subscribers.slice();

  try {
    const raw = localStorage.getItem(CATALOG_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p.titles)) catTitles = p.titles;
    }
  } catch (_) {}

  function persistCatalog() {
    try {
      localStorage.setItem(CATALOG_KEY, JSON.stringify({ titles: catTitles }));
    } catch (_) {}
  }
  function emitCatalog() {
    catListeners.forEach((cb) => cb());
  }

  function slugify(name) {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  function getTitle(slug) {
    return catTitles.find((t) => t.slug === slug);
  }
  function getTitles() {
    return catTitles;
  }
  function getSubscribers() {
    return subscribers;
  }
  function addTitle(input) {
    const id = Math.max(0, ...catTitles.map((t) => t.id)) + 1;
    let slug = slugify(input.name) || `titulo-${id}`;
    if (catTitles.some((t) => t.slug === slug)) slug = `${slug}-${id}`;
    const title = {
      id,
      slug,
      name: input.name,
      type: input.type,
      genres: input.genres,
      year: input.year,
      maturity: input.maturity,
      synopsis: input.synopsis,
      tagline: input.tagline || '',
      poster: Data._unsplash(Data._imgHash('st-poster-new-' + id), 360, 540),
      backdrop: Data._unsplash(Data._imgHash('st-back-new-' + id), 1280, 720),
      rating: input.rating,
      runtime: input.type === 'movie' ? input.runtime : undefined,
      seasons: input.type === 'series' ? [] : undefined,
      cast: [],
      director: '—',
      status: input.status || 'draft',
      addedAt: new Date().toISOString(),
    };
    catTitles = [title, ...catTitles];
    persistCatalog();
    emitCatalog();
    return title;
  }
  function updateTitle(slug, patch) {
    catTitles = catTitles.map((t) => (t.slug === slug ? { ...t, ...patch } : t));
    persistCatalog();
    emitCatalog();
  }
  function publish(slug, published) {
    if (published === undefined) published = true;
    updateTitle(slug, { status: published ? 'published' : 'draft' });
  }
  function removeTitle(slug) {
    catTitles = catTitles.filter((t) => t.slug !== slug);
    persistCatalog();
    emitCatalog();
  }
  function subscribeCatalog(cb) {
    catListeners.add(cb);
    return () => catListeners.delete(cb);
  }

  global.Catalog = {
    getTitle,
    getTitles,
    getSubscribers,
    addTitle,
    updateTitle,
    publish,
    removeTitle,
    subscribe: subscribeCatalog,
  };

  /* ---------------- Watch store (st-watch) ---------------- */
  const WATCH_KEY = 'st-watch';
  const watchListeners = new Set();

  let watchlist = ['engrenagem', 'maestro', 'estrelas-cadentes'];
  let progress = {};
  Data.progressSeeds.forEach((p) => {
    progress[p.titleSlug] = { progress: p.progress, episodeId: p.episodeId, watchedAt: p.watchedAt };
  });

  try {
    const raw = localStorage.getItem(WATCH_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p.watchlist)) watchlist = p.watchlist;
      if (p.progress && typeof p.progress === 'object') progress = p.progress;
    }
  } catch (_) {}

  function persistWatch() {
    try {
      localStorage.setItem(WATCH_KEY, JSON.stringify({ watchlist, progress }));
    } catch (_) {}
  }
  function emitWatch() {
    watchListeners.forEach((cb) => cb());
  }

  function isInWatchlist(slug) {
    return watchlist.includes(slug);
  }
  function addToWatchlist(slug) {
    if (isInWatchlist(slug)) return;
    watchlist = [slug, ...watchlist];
    persistWatch();
    emitWatch();
  }
  function removeFromWatchlist(slug) {
    watchlist = watchlist.filter((s) => s !== slug);
    persistWatch();
    emitWatch();
  }
  function toggleWatchlist(slug) {
    const has = isInWatchlist(slug);
    if (has) removeFromWatchlist(slug);
    else addToWatchlist(slug);
    return !has;
  }
  function getWatchlist() {
    return watchlist;
  }
  function getProgress(slug) {
    return progress[slug];
  }
  function setProgress(slug, value, episodeId) {
    progress = {
      ...progress,
      [slug]: { progress: Math.min(100, Math.max(0, value)), episodeId, watchedAt: new Date().toISOString() },
    };
    persistWatch();
    emitWatch();
  }
  function clearProgress(slug) {
    const next = { ...progress };
    delete next[slug];
    progress = next;
    persistWatch();
    emitWatch();
  }
  function continueWatching() {
    return Object.entries(progress)
      .filter(([, p]) => p.progress > 0 && p.progress < 98)
      .sort((a, b) => +new Date(b[1].watchedAt) - +new Date(a[1].watchedAt))
      .map(([slug]) => slug);
  }
  function subscribeWatch(cb) {
    watchListeners.add(cb);
    return () => watchListeners.delete(cb);
  }

  global.Watch = {
    isInWatchlist,
    toggleWatchlist,
    addToWatchlist,
    removeFromWatchlist,
    getWatchlist,
    getProgress,
    setProgress,
    clearProgress,
    continueWatching,
    subscribe: subscribeWatch,
  };
})(window);
