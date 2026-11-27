/* ===== Query helpers — mirror React data/query.ts =====
   filterTitles / sortTitles / searchTitles / publishedTitles / byGenreRows /
   trendingTitles / featuredTitle / newReleases / topRated / relatedTitles /
   continueWatching / paginate + dashboard passthroughs. Reads from the live
   Catalog store so admin publish/unpublish reflects on the consumer side. */
(function (global) {
  function allTitles() {
    return Catalog.getTitles();
  }
  function publishedTitles() {
    return allTitles().filter((t) => t.status === 'published');
  }

  function searchTitles(list, query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.synopsis.toLowerCase().includes(q) ||
        t.tagline.toLowerCase().includes(q) ||
        (t.cast || []).some((c) => c.toLowerCase().includes(q)) ||
        (t.director || '').toLowerCase().includes(q)
    );
  }

  function filterTitles(list, f) {
    f = f || {};
    let out = list;
    if (f.publishedOnly) out = out.filter((t) => t.status === 'published');
    if (f.query) out = searchTitles(out, f.query);
    if (f.genre) out = out.filter((t) => t.genres.includes(f.genre));
    if (f.type) out = out.filter((t) => t.type === f.type);
    if (f.yearFrom != null) out = out.filter((t) => t.year >= f.yearFrom);
    if (f.yearTo != null) out = out.filter((t) => t.year <= f.yearTo);
    return out;
  }

  function sortTitles(list, sort) {
    const out = list.slice();
    switch (sort) {
      case 'newest':
        return out.sort((a, b) => b.year - a.year || +new Date(b.addedAt) - +new Date(a.addedAt));
      case 'rating':
        return out.sort((a, b) => b.rating - a.rating);
      case 'name':
        return out.sort((a, b) => a.name.localeCompare(b.name));
      case 'relevance':
      default:
        return out.sort(
          (a, b) => Number(!!b.trending) - Number(!!a.trending) || b.rating - a.rating || b.year - a.year
        );
    }
  }

  // Build "by genre" carousel rows for the home page (published only).
  function byGenreRows(limit) {
    limit = limit || 14;
    const pub = publishedTitles();
    return Data.genres
      .map((g) => ({
        slug: g.slug,
        key: g.key,
        icon: g.icon,
        titles: pub.filter((t) => t.genres.includes(g.slug)).slice(0, limit),
      }))
      .filter((row) => row.titles.length >= 3);
  }

  function trendingTitles(limit) {
    limit = limit || 12;
    return publishedTitles()
      .filter((t) => t.trending)
      .sort((a, b) => b.rating - a.rating)
      .slice(0, limit);
  }
  function featuredTitle() {
    const pub = publishedTitles();
    return pub.find((t) => t.featured) || pub[0];
  }
  function newReleases(limit) {
    limit = limit || 12;
    return sortTitles(publishedTitles(), 'newest').slice(0, limit);
  }
  function topRated(limit) {
    limit = limit || 12;
    return sortTitles(publishedTitles(), 'rating').slice(0, limit);
  }

  // Related titles share at least one genre, excluding the given slug.
  function relatedTitles(slug, limit) {
    limit = limit || 8;
    const base = Catalog.getTitle(slug);
    if (!base) return [];
    return publishedTitles()
      .filter((t) => t.slug !== slug && t.genres.some((g) => base.genres.includes(g)))
      .sort((a, b) => b.rating - a.rating)
      .slice(0, limit);
  }

  // Continue watching titles (published only), newest first.
  function continueWatching() {
    return Watch.continueWatching()
      .map((slug) => Catalog.getTitle(slug))
      .filter((t) => t && t.status === 'published');
  }

  function paginate(list, page, perPage) {
    const start = (page - 1) * perPage;
    return list.slice(start, start + perPage);
  }

  /* Dashboard / analytics passthroughs */
  function metrics() {
    return Data.metrics;
  }
  function viewsSeries() {
    return Data.viewsSeries;
  }
  function genreShare() {
    return Data.genreShare;
  }
  function topTitles() {
    return Data.topTitles;
  }

  global.Query = {
    publishedTitles,
    searchTitles,
    filterTitles,
    sortTitles,
    byGenreRows,
    trendingTitles,
    featuredTitle,
    newReleases,
    topRated,
    relatedTitles,
    continueWatching,
    paginate,
    metrics,
    viewsSeries,
    genreShare,
    topTitles,
  };
})(window);
