/* ===== Streaming layout (three shells) + shared component library =====
   Renders a CONSUMER shell (translucent OTT navbar over hero + footer) for the
   catalog/player site, an APP shell (sidebar + topbar, guarded) for the management
   area, or a BLANK shell for auth and 404. Chooses by <body data-shell="consumer|app|blank">.
   Exposes UI.* render helpers (heroBanner, titleCard, contentRow, episodeRow,
   videoPlayerMock, planCard, genrePill, kpiCard, dataTable, tabs, modal, drawer,
   badge, pagination, filterBar, emptyState, toast, ...) and wires global theme/lang/
   menu/sidebar handlers. Mirrors the React layouts. */
(function (global) {
  const SHELL = (document.body.getAttribute('data-shell') || 'consumer').toLowerCase();

  function t(key, opts) {
    return global.I18n ? global.I18n.t(key, opts) : key;
  }
  function lang() {
    return global.I18n ? global.I18n.getLang() : 'pt-BR';
  }
  function fmtCurrency(v) {
    return Data.formatCurrency(v, lang());
  }
  function fmtNumber(v) {
    return Data.formatNumber(v, lang());
  }
  function fmtCompact(v) {
    return Data.formatCompact(v, lang());
  }
  function fmtDuration(v) {
    return Data.formatDuration(v);
  }
  function fmtDate(v) {
    return Data.formatDate(v, lang());
  }
  function fmtRating(v) {
    return Data.formatRating(v);
  }
  function genreKey(slug) {
    const g = Data.getGenre(slug);
    return g ? g.key : slug;
  }

  const LANGS = global.I18n ? global.I18n.LANGUAGES : [{ code: 'pt-BR', flag: '🇧🇷', label: 'Português' }];

  // Load shared scripts once (pwa).
  (function loadScriptsOnce() {
    ['assets/js/pwa.js'].forEach((src) => {
      if (!document.querySelector(`script[src="${src}"]`)) {
        const sc = document.createElement('script');
        sc.src = src;
        document.head.appendChild(sc);
      }
    });
  })();

  // ============================================================
  // Generic helpers
  // ============================================================
  function langMenu() {
    return LANGS.map(
      (l) =>
        `<button type="button" class="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 ${
          l.code === lang() ? 'font-medium text-brand-600' : 'text-body'
        }" data-action="set-lang" data-lang="${l.code}"><span>${l.flag}</span> ${l.label}${
          l.code === lang() ? icon('check', { size: 14, className: 'ml-auto' }) : ''
        }</button>`
    ).join('');
  }
  function langDropdown(id, opts) {
    opts = opts || {};
    const btnCls = opts.onDark
      ? 'flex h-10 w-10 items-center justify-center rounded-full text-base text-white/80 hover:bg-white/10'
      : 'flex h-10 w-10 items-center justify-center rounded-full border border-themed text-base hover:bg-gray-50 dark:hover:bg-gray-800';
    return (
      `<div class="relative" id="${id}"><button type="button" data-action="toggle-menu" data-menu="#${id}-menu" aria-label="${t(
        'common.language'
      )}" class="${btnCls}">${LANGS.find((l) => l.code === lang()).flag}</button>` +
      `<div id="${id}-menu" class="surface-card absolute right-0 mt-3 w-44 rounded-xl border py-1 shadow-theme-lg hidden z-50">${langMenu()}</div></div>`
    );
  }

  function avatar(src, name, size) {
    const dims = { sm: 'h-9 w-9 text-xs', md: 'h-11 w-11 text-sm', xl: 'h-16 w-16 text-lg' };
    const cls = dims[size] || dims.md;
    if (src) return `<img src="${src}" alt="${name || ''}" class="${cls} shrink-0 rounded-full object-cover"/>`;
    const initials = (name || '?')
      .split(' ')
      .slice(0, 2)
      .map((w) => (w[0] || '').toUpperCase())
      .join('');
    return `<span class="flex shrink-0 items-center justify-center rounded-full bg-brand-500 font-semibold text-white ${cls}">${initials}</span>`;
  }

  const BADGE_COLORS = {
    success: 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500',
    warning: 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500',
    error: 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500',
    brand: 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400',
    gray: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  };
  // badge(label, color, {dot, icon})
  function badge(label, color, opts) {
    color = color || 'gray';
    opts = opts || {};
    const dot = opts.dot
      ? `<span class="mr-1.5 h-1.5 w-1.5 rounded-full bg-current"></span>`
      : '';
    const ic = opts.icon ? icon(opts.icon, { size: 12, className: 'mr-1' }) : '';
    return `<span class="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
      BADGE_COLORS[color] || BADGE_COLORS.gray
    }">${dot}${ic}${label}</span>`;
  }

  function emptyState(o) {
    o = o || {};
    return (
      `<div class="flex flex-col items-center justify-center py-16 text-center">` +
      `<span class="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">${icon(o.icon || 'film', { size: 28 })}</span>` +
      `<h3 class="mt-5 text-lg font-semibold text-heading">${o.title || ''}</h3>` +
      (o.description ? `<p class="mt-2 max-w-sm text-sm text-muted">${o.description}</p>` : '') +
      (o.action ? `<div class="mt-6">${o.action}</div>` : '') +
      `</div>`
    );
  }

  function kpiCard(o) {
    const accent = {
      brand: 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400',
      success: 'bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-500',
      warning: 'bg-warning-50 text-warning-600 dark:bg-warning-500/15 dark:text-warning-500',
      info: 'bg-blue-light-50 text-blue-light-500 dark:bg-blue-light-500/15',
    };
    const delta =
      o.delta != null
        ? `<span class="inline-flex items-center gap-0.5 text-xs font-semibold ${
            o.delta >= 0 ? 'text-success-600' : 'text-error-600'
          }">${icon(o.delta >= 0 ? 'arrow-up' : 'arrow-down', { size: 12 })}${Math.abs(o.delta)}%</span>`
        : '';
    return (
      `<div class="surface-card rounded-2xl border p-5">` +
      `<div class="flex items-start justify-between">` +
      `<span class="flex h-11 w-11 items-center justify-center rounded-xl ${accent[o.accent] || accent.brand}">${icon(o.icon, { size: 22 })}</span>` +
      delta +
      `</div>` +
      `<p class="mt-4 text-2xl font-bold text-heading">${o.value}</p>` +
      `<p class="mt-1 text-sm text-muted">${o.title}</p>` +
      `</div>`
    );
  }

  // pagination(page, totalPages) — emits data-page buttons; page handler re-renders.
  function pagination(page, totalPages) {
    if (totalPages <= 1) return '';
    const pages = [];
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) pages.push(i);
      else if (pages[pages.length - 1] !== '...') pages.push('...');
    }
    const btn = 'flex h-10 min-w-10 items-center justify-center rounded-lg border border-themed px-3 text-sm font-medium transition disabled:opacity-40';
    let html = `<nav class="flex items-center justify-center gap-2" aria-label="Pagination">`;
    html += `<button type="button" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''} class="${btn} text-muted hover:text-heading">${icon('chevron-left', { size: 16 })}</button>`;
    pages.forEach((p) => {
      if (p === '...') html += `<span class="px-1 text-muted">…</span>`;
      else
        html += `<button type="button" data-page="${p}" class="${btn} ${p === page ? 'border-brand-500 bg-brand-500 text-white' : 'text-body hover:text-heading'}">${p}</button>`;
    });
    html += `<button type="button" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''} class="${btn} text-muted hover:text-heading">${icon('chevron-right', { size: 16 })}</button>`;
    html += `</nav>`;
    return html;
  }

  // tabs(items, active) — items: [{label, icon}]. Panels rendered by caller via onTabChange.
  function tabs(items, active) {
    active = active || 0;
    const heads = items
      .map(
        (it, i) =>
          `<button type="button" data-tab="${i}" class="flex items-center gap-2 whitespace-nowrap border-b-2 px-1 pb-3 text-sm font-medium transition ${
            i === active ? 'border-brand-500 text-brand-600 dark:text-brand-400' : 'border-transparent text-muted hover:text-heading'
          }">${it.icon ? icon(it.icon, { size: 16 }) : ''}${it.label}</button>`
      )
      .join('');
    return `<div data-tabs><div class="flex gap-6 overflow-x-auto border-b border-themed no-scrollbar">${heads}</div><div data-tab-panel class="pt-6"></div></div>`;
  }

  function switchToggle(checked, attrs) {
    return (
      `<button type="button" role="switch" aria-checked="${!!checked}" ${attrs || ''} class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
        checked ? 'bg-brand-500' : 'bg-gray-300 dark:bg-gray-700'
      }"><span class="inline-block h-4 w-4 transform rounded-full bg-white shadow-theme-xs transition ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }"></span></button>`
    );
  }

  // modal(id, opts) — opts: { title, body, size }. Hidden by default.
  const MODAL_SIZE = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-3xl' };
  function modal(id, opts) {
    opts = opts || {};
    return (
      `<div id="${id}" class="fixed inset-0 z-[80] hidden" data-modal>` +
      `<div class="absolute inset-0 bg-gray-900/60" data-modal-close></div>` +
      `<div class="relative flex min-h-full items-center justify-center p-4"><div class="surface-card w-full ${
        MODAL_SIZE[opts.size] || MODAL_SIZE.md
      } rounded-2xl border shadow-theme-xl">` +
      (opts.title
        ? `<div class="flex items-center justify-between border-b border-themed px-6 py-4"><h2 class="text-lg font-semibold text-heading">${opts.title}</h2><button type="button" data-modal-close class="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:text-heading">${icon('x', { size: 20 })}</button></div>`
        : `<button type="button" data-modal-close class="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-muted hover:text-heading dark:bg-gray-dark/80">${icon('x', { size: 20 })}</button>`) +
      `<div class="px-6 py-5" data-modal-body>${opts.body || ''}</div>` +
      `</div></div></div>`
    );
  }
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }
  function closeModal(id) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    if (el) el.classList.add('hidden');
  }

  // drawer(id, opts) — slide-over panel. opts: { title, body, side }
  function drawer(id, opts) {
    opts = opts || {};
    const side = opts.side || 'right';
    const sideCls = side === 'left' ? 'left-0 border-r -translate-x-full' : 'right-0 border-l translate-x-full';
    return (
      `<div id="${id}" class="fixed inset-0 z-[80] hidden" data-drawer>` +
      `<div class="absolute inset-0 bg-gray-900/60" data-drawer-close></div>` +
      `<aside class="surface-card absolute top-0 ${sideCls} flex h-full w-full max-w-md flex-col shadow-theme-xl transition-transform duration-300" data-drawer-panel role="dialog">` +
      `<div class="flex items-center justify-between border-b border-themed px-5 py-4"><h2 class="text-lg font-semibold text-heading">${opts.title || ''}</h2><button type="button" data-drawer-close class="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:text-heading">${icon('x', { size: 20 })}</button></div>` +
      `<div class="flex-1 overflow-y-auto px-5 py-4" data-drawer-body>${opts.body || ''}</div>` +
      `</aside></div>`
    );
  }
  function openDrawer(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    const panel = el.querySelector('[data-drawer-panel]');
    if (panel) requestAnimationFrame(() => panel.classList.remove('translate-x-full', '-translate-x-full'));
  }
  function closeDrawer(id) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    if (el) el.classList.add('hidden');
  }

  // dataTable(opts) — opts: { columns:[{header, cell(row), className}], rows, pageSize, page, emptyTitle }
  function dataTable(opts) {
    opts = opts || {};
    const cols = opts.columns || [];
    const rows = opts.rows || [];
    const pageSize = opts.pageSize || 10;
    const page = opts.page || 1;
    const totalPages = Math.ceil(rows.length / pageSize) || 1;
    const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
    if (rows.length === 0) {
      return `<div class="surface-card rounded-2xl border">${emptyState({ icon: 'film', title: opts.emptyTitle || t('browse.emptyTitle') })}</div>`;
    }
    const head = cols
      .map((c) => `<th class="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-muted ${c.headClass || ''}">${c.header}</th>`)
      .join('');
    const body = pageRows
      .map(
        (row) =>
          `<tr class="border-t border-themed transition hover:bg-gray-50 dark:hover:bg-gray-800/40">` +
          cols.map((c) => `<td class="px-5 py-3.5 align-middle ${c.cellClass || ''}">${c.cell(row)}</td>`).join('') +
          `</tr>`
      )
      .join('');
    return (
      `<div class="surface-card overflow-hidden rounded-2xl border">` +
      `<div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>` +
      (totalPages > 1
        ? `<div class="flex items-center justify-between gap-4 border-t border-themed px-5 py-3">` +
          `<span class="text-sm text-muted">${rows.length}</span>${pagination(page, totalPages)}</div>`
        : '') +
      `</div>`
    );
  }

  // ============================================================
  // Consumer / OTT render helpers
  // ============================================================
  // heroBanner(title) — full-bleed backdrop hero with play / my-list / info actions.
  function heroBanner(title) {
    const inList = Watch.isInWatchlist(title.slug);
    const meta =
      title.type === 'movie' && title.runtime
        ? fmtDuration(title.runtime)
        : `${Data.totalEpisodes(title)} ${t('common.episodes').toLowerCase()}`;
    const genresLabel = title.genres.map((g) => t('genres.' + genreKey(g))).join(' · ');
    return (
      `<section class="relative min-h-[78vh] w-full">` +
      `<img src="${title.backdrop}" alt="${title.name}" class="absolute inset-0 h-full w-full object-cover"/>` +
      `<div class="absolute inset-0 bg-gradient-to-r from-gray-950 via-gray-950/70 to-transparent"></div>` +
      `<div class="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/10 to-gray-950/40"></div>` +
      `<div class="relative mx-auto flex min-h-[78vh] max-w-7xl flex-col justify-end px-4 pb-16 pt-28 sm:px-6 lg:px-8"><div class="max-w-2xl">` +
      `<span class="inline-flex items-center gap-1.5 rounded-full bg-brand-500/90 px-3 py-1 text-xs font-semibold text-white">${icon(title.type === 'series' ? 'tv' : 'film', { size: 12 })}${t('home.featuredBadge')}</span>` +
      `<h1 class="mt-4 text-4xl font-extrabold leading-tight text-white sm:text-5xl lg:text-6xl">${title.name}</h1>` +
      `<p class="mt-3 text-base italic text-white/70 sm:text-lg">${title.tagline}</p>` +
      `<div class="mt-4 flex flex-wrap items-center gap-3 text-sm text-white/80">` +
      `<span class="flex items-center gap-1 font-semibold text-warning-400">${icon('star', { size: 15, className: 'fill-current' })} ${fmtRating(title.rating)}</span>` +
      `<span>${title.year}</span><span class="rounded border border-white/30 px-1.5 text-xs">${title.maturity}</span><span>${meta}</span>` +
      `<span class="capitalize">${genresLabel}</span></div>` +
      `<p class="mt-4 line-clamp-3 max-w-xl text-sm text-white/80 sm:text-base">${title.synopsis}</p>` +
      `<div class="mt-7 flex flex-wrap gap-3">` +
      `<a href="assistir.html?slug=${title.slug}" class="flex h-12 items-center gap-2 rounded-lg bg-white px-7 text-base font-semibold text-gray-900 transition hover:bg-white/90">${icon('play', { size: 20 })} ${t('home.watchNow')}</a>` +
      `<button type="button" data-watchlist="${title.slug}" class="flex h-12 items-center gap-2 rounded-lg bg-white/15 px-6 text-base font-semibold text-white backdrop-blur transition hover:bg-white/25">${icon(inList ? 'check' : 'plus', { size: 20 })} ${t('titleDetail.addToList')}</button>` +
      `<a href="titulo.html?slug=${title.slug}" class="flex h-12 items-center gap-2 rounded-lg border border-white/30 px-6 text-base font-semibold text-white transition hover:bg-white/10">${icon('info', { size: 20 })} ${t('home.moreInfo')}</a>` +
      `</div></div></div></section>`
    );
  }

  // titleCard(title, {showProgress}) — poster card with hover actions.
  function titleCard(title, opts) {
    opts = opts || {};
    const inList = Watch.isInWatchlist(title.slug);
    const progress = Watch.getProgress(title.slug);
    const meta =
      title.type === 'series'
        ? `${Data.totalEpisodes(title)} ${t('common.episodes').toLowerCase()}`
        : title.runtime
        ? fmtDuration(title.runtime)
        : t('common.season', { count: (title.seasons || []).length });
    return (
      `<div class="group relative w-full">` +
      `<a href="titulo.html?slug=${title.slug}" class="block"><div class="relative overflow-hidden rounded-xl bg-gray-800 shadow-theme-md ring-1 ring-white/5 transition-transform duration-300 group-hover:scale-[1.04] group-hover:ring-white/20">` +
      `<div class="aspect-[2/3] w-full"><img src="${title.poster}" alt="${title.name}" loading="lazy" class="h-full w-full object-cover"/></div>` +
      `<span class="absolute left-2 top-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white">${title.maturity}</span>` +
      `<div class="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/90 via-black/30 to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">` +
      `<h3 class="line-clamp-2 text-sm font-semibold text-white">${title.name}</h3>` +
      `<div class="mt-1 flex items-center gap-2 text-[11px] text-white/70"><span class="flex items-center gap-1 text-warning-400">${icon('star', { size: 11, className: 'fill-current' })} ${fmtRating(title.rating)}</span><span>·</span><span>${title.year}</span><span>·</span><span>${meta}</span></div>` +
      `</div></div></a>` +
      `<div class="pointer-events-none absolute right-2 top-2 flex gap-1.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">` +
      `<a href="assistir.html?slug=${title.slug}" class="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full bg-white text-gray-900 shadow-md transition hover:scale-105" aria-label="${t('home.watchNow')}">${icon('play', { size: 14 })}</a>` +
      `<button type="button" data-watchlist="${title.slug}" class="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border shadow-md transition hover:scale-105 ${
        inList ? 'border-brand-500 bg-brand-500 text-white' : 'border-white/40 bg-black/60 text-white'
      }" aria-label="${t('titleDetail.addToList')}">${icon(inList ? 'check' : 'plus', { size: 14 })}</button>` +
      `</div>` +
      (opts.showProgress && progress
        ? `<div class="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/15"><div class="h-full rounded-full bg-brand-500" style="width:${progress.progress}%"></div></div>`
        : '') +
      `</div>`
    );
  }

  // contentRow(o) — horizontally-scrolling carousel. o: { title, titles, href, showProgress }
  let rowSeq = 0;
  function contentRow(o) {
    o = o || {};
    if (!o.titles || o.titles.length === 0) return '';
    const id = 'row-' + ++rowSeq;
    const cards = o.titles
      .map(
        (tt) => `<div class="w-32 shrink-0 sm:w-36 md:w-40 lg:w-44">${titleCard(tt, { showProgress: o.showProgress })}</div>`
      )
      .join('');
    return (
      `<section class="group/row relative">` +
      `<div class="mb-3 flex items-center justify-between px-4 sm:px-6 lg:px-8"><h2 class="text-lg font-bold text-white sm:text-xl">${o.title}</h2>` +
      (o.href ? `<a href="${o.href}" class="flex items-center gap-1 text-sm font-medium text-white/60 transition hover:text-white">${t('common.viewAll')} ${icon('chevron-right', { size: 14 })}</a>` : '') +
      `</div><div class="relative">` +
      `<button type="button" data-row-scroll="-1" data-row-target="${id}" class="absolute left-0 top-0 z-10 hidden h-full w-12 items-center justify-center bg-gradient-to-r from-gray-950 to-transparent text-white opacity-0 transition-opacity hover:opacity-100 group-hover/row:opacity-100 lg:flex" aria-label="Scroll left">${icon('chevron-left', { size: 28 })}</button>` +
      `<div id="${id}" class="no-scrollbar flex gap-3 overflow-x-auto scroll-smooth px-4 pb-2 sm:px-6 lg:px-8">${cards}</div>` +
      `<button type="button" data-row-scroll="1" data-row-target="${id}" class="absolute right-0 top-0 z-10 hidden h-full w-12 items-center justify-center bg-gradient-to-l from-gray-950 to-transparent text-white opacity-0 transition-opacity hover:opacity-100 group-hover/row:opacity-100 lg:flex" aria-label="Scroll right">${icon('chevron-right', { size: 28 })}</button>` +
      `</div></section>`
    );
  }

  // episodeRow(episode, titleSlug, {active})
  function episodeRow(episode, titleSlug, opts) {
    opts = opts || {};
    return (
      `<a href="assistir.html?slug=${titleSlug}&ep=${episode.id}" class="group flex gap-4 rounded-xl border p-3 transition ${
        opts.active ? 'border-brand-500 bg-brand-500/10' : 'border-white/10 hover:border-white/25 hover:bg-white/5'
      }">` +
      `<div class="relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg bg-gray-800 sm:w-40"><img src="${episode.still}" alt="${episode.title}" loading="lazy" class="h-full w-full object-cover"/>` +
      `<span class="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition group-hover:opacity-100">${icon('play-circle', { size: 32, className: 'text-white' })}</span></div>` +
      `<div class="min-w-0 flex-1"><div class="flex items-center justify-between gap-2"><h4 class="truncate text-sm font-semibold text-white">${episode.number}. ${episode.title}</h4><span class="shrink-0 text-xs text-white/50">${fmtDuration(episode.duration)}</span></div>` +
      `<p class="mt-1 line-clamp-2 text-xs text-white/60">${episode.synopsis}</p></div></a>`
    );
  }

  // videoPlayerMock(o) — 16:9 styled, non-functional-but-interactive player.
  // o: { poster, title, subtitle, durationSeconds, initialProgress }
  function videoPlayerMock(o) {
    o = o || {};
    const dur = o.durationSeconds || 5400;
    const prog = o.initialProgress || 0;
    const current = Math.round((prog / 100) * dur);
    return (
      `<div class="group relative aspect-video w-full overflow-hidden rounded-xl bg-black ring-1 ring-white/10" data-player data-duration="${dur}" data-progress="${prog}">` +
      `<img src="${o.poster}" alt="${o.title}" class="absolute inset-0 h-full w-full object-cover opacity-60"/>` +
      `<div class="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-black/40"></div>` +
      `<div class="absolute left-0 right-0 top-0 flex items-start justify-between p-4 sm:p-6"><div><p class="text-xs uppercase tracking-wider text-white/60">${t('player.playing')}</p><h2 class="mt-1 text-lg font-bold text-white sm:text-2xl">${o.title}</h2>${o.subtitle ? `<p class="text-sm text-white/70">${o.subtitle}</p>` : ''}</div></div>` +
      `<button type="button" data-player-toggle class="absolute inset-0 flex items-center justify-center" aria-label="Play"><span class="flex h-16 w-16 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition group-hover:bg-white/25 sm:h-20 sm:w-20" data-player-center>${icon('play', { size: 32 })}</span></button>` +
      `<div class="absolute inset-x-0 bottom-0 space-y-2 bg-gradient-to-t from-black/90 to-transparent p-4 sm:p-5">` +
      `<input type="range" min="0" max="100" value="${prog}" data-player-seek class="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/25" style="background:linear-gradient(to right,#465fff ${prog}%,rgba(255,255,255,0.25) ${prog}%)" aria-label="Seek"/>` +
      `<div class="flex items-center gap-3 text-white">` +
      `<button type="button" data-player-toggle aria-label="Play/Pause" data-player-btn>${icon('play', { size: 22 })}</button>` +
      `<button type="button" data-player-rewind aria-label="Rewind">${icon('skip-back', { size: 20 })}</button>` +
      `<button type="button" data-player-forward aria-label="Forward">${icon('skip-forward', { size: 20 })}</button>` +
      `<div class="flex items-center gap-2"><button type="button" data-player-mute aria-label="Mute">${icon('volume', { size: 20 })}</button>` +
      `<input type="range" min="0" max="100" value="80" data-player-volume class="hidden h-1 w-20 cursor-pointer appearance-none rounded-full bg-white/25 sm:block" aria-label="Volume"/></div>` +
      `<span class="ml-1 text-xs tabular-nums text-white/80" data-player-time>${Data.formatTimecode(current)} / ${Data.formatTimecode(dur)}</span>` +
      `<div class="ml-auto flex items-center gap-3"><span class="hidden rounded border border-white/30 px-1.5 text-[10px] font-semibold sm:inline">${t('player.subtitles')}</span><button type="button" aria-label="${t('player.quality')}">${icon('settings2', { size: 20 })}</button><button type="button" aria-label="Fullscreen">${icon('fullscreen', { size: 20 })}</button></div>` +
      `</div></div></div>`
    );
  }

  // planCard(plan) — pricing card.
  function planCard(plan) {
    const features = [
      { icon: 'monitor', label: t('plans.screens', { count: plan.screens }) },
      { icon: 'tv', label: t('plans.quality', { quality: plan.quality }) },
      { icon: plan.downloads ? 'download' : 'x', label: plan.downloads ? t('plans.downloads') : t('plans.noDownloads'), muted: !plan.downloads },
      { icon: 'film', label: t('plans.featureCatalog') },
    ];
    const items = features
      .map(
        (f) =>
          `<li class="flex items-center gap-2.5 text-sm ${f.muted ? 'text-muted' : 'text-body'}"><span class="flex h-5 w-5 items-center justify-center rounded-full ${
            f.muted ? 'bg-gray-100 text-gray-400 dark:bg-gray-800' : 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
          }">${icon(f.icon, { size: 12, strokeWidth: 2.4 })}</span>${f.label}</li>`
      )
      .join('');
    return (
      `<div class="surface-card relative flex flex-col rounded-2xl border p-6 ${plan.highlight ? 'border-brand-500 shadow-theme-lg ring-1 ring-brand-500' : ''}">` +
      (plan.highlight ? `<span class="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-500 px-3 py-1 text-xs font-semibold text-white">${t('plans.popular')}</span>` : '') +
      `<h3 class="text-lg font-bold text-heading">${t('plans.names.' + plan.key)}</h3>` +
      `<p class="mt-1 text-sm text-muted">${t('plans.descriptions.' + plan.key)}</p>` +
      `<div class="mt-5 flex items-end gap-1"><span class="text-3xl font-extrabold text-heading">${fmtCurrency(plan.price)}</span><span class="mb-1 text-sm text-muted">${t('plans.perMonth')}</span></div>` +
      `<ul class="mt-6 flex-1 space-y-3">${items}</ul>` +
      `<button type="button" data-choose-plan="${plan.slug}" class="mt-7 h-11 rounded-lg text-sm font-semibold transition ${
        plan.highlight ? 'bg-brand-500 text-white hover:bg-brand-600' : 'border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800'
      }">${t('plans.choose')}</button>` +
      `</div>`
    );
  }

  // genrePill(o) — selectable chip. o: { label, icon, active, attrs }
  function genrePill(o) {
    o = o || {};
    return (
      `<button type="button" ${o.attrs || ''} class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
        o.active ? 'border-brand-500 bg-brand-500 text-white' : 'border-themed text-body hover:border-brand-300 hover:text-brand-600 dark:hover:text-brand-400'
      }">${o.icon ? icon(o.icon, { size: 14 }) : ''}${o.label}</button>`
    );
  }

  // filterBar(o) — genres pills + type segmented + sort select + clear.
  // o: { genre, type, sort, hasActive }. Emits data-filter-* attrs handled by the page.
  function filterBar(o) {
    o = o || {};
    const SORTS = ['relevance', 'newest', 'rating', 'name'];
    const TYPES = ['', 'movie', 'series'];
    const pills =
      genrePill({ label: t('common.all'), active: o.genre === '', attrs: `data-filter-genre=""` }) +
      Data.genres.map((g) => genrePill({ label: t('genres.' + g.key), icon: g.icon, active: o.genre === g.slug, attrs: `data-filter-genre="${g.slug}"` })).join('');
    const typeBtns = TYPES.map(
      (ty) =>
        `<button type="button" data-filter-type="${ty}" class="rounded-md px-3 py-1.5 text-sm font-medium transition ${
          o.type === ty ? 'bg-brand-500 text-white' : 'text-muted hover:text-body'
        }">${ty === '' ? t('common.all') : ty === 'movie' ? t('common.movies') : t('common.seriesPlural')}</button>`
    ).join('');
    const sortOpts = SORTS.map((s) => `<option value="${s}" ${o.sort === s ? 'selected' : ''}>${t('browse.sort.' + s)}</option>`).join('');
    return (
      `<div class="space-y-4">` +
      `<div class="no-scrollbar flex gap-2 overflow-x-auto pb-1">${pills}</div>` +
      `<div class="flex flex-wrap items-center gap-3">` +
      `<div class="inline-flex rounded-lg border border-themed p-0.5">${typeBtns}</div>` +
      `<div class="relative"><select data-filter-sort class="focus-ring h-10 appearance-none rounded-lg border border-themed bg-transparent pl-3 pr-9 text-sm text-body">${sortOpts}</select><span class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted">${icon('chevron-down', { size: 16 })}</span></div>` +
      (o.hasActive ? `<button type="button" data-filter-clear class="flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-brand-600 transition hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10">${icon('x', { size: 14 })} ${t('browse.clear')}</button>` : '') +
      `</div></div>`
    );
  }

  // ============================================================
  // Chrome: consumer navbar / footer
  // ============================================================
  let scrolled = false;
  function renderNavbar() {
    const dark = UIState.get().darkMode;
    const isAuth = Auth.isAuthenticated();
    const user = Auth.getUser();
    const here = window.location.pathname.split('/').pop() || 'index.html';
    const overHero = here === 'index.html' || here === 'titulo.html';
    const solid = scrolled || !overHero;
    const headerCls = solid
      ? 'border-b border-white/10 bg-gray-950/85 backdrop-blur-md'
      : 'bg-gradient-to-b from-black/70 to-transparent';
    const linkBase = 'rounded-lg px-3 py-2 text-sm font-medium transition';
    const navLink = (href, label) => {
      const active = href === here;
      return `<a href="${href}" class="${linkBase} ${active ? 'text-white' : 'text-white/70 hover:text-white'}">${label}</a>`;
    };
    const account = isAuth
      ? `<div class="relative" id="tx-user"><button type="button" data-action="toggle-menu" data-menu="#tx-user-menu" class="ml-1 flex items-center gap-2">${avatar(user && user.avatar, user && user.name, 'sm')}${icon('chevron-down', { size: 16, className: 'hidden text-white/70 sm:block' })}</button>` +
        `<div id="tx-user-menu" class="surface-card absolute right-0 mt-3 w-52 rounded-xl border py-1 shadow-theme-lg hidden z-50"><div class="border-b border-themed px-4 py-3"><p class="text-sm font-medium text-heading">${(user && user.name) || ''}</p><p class="truncate text-xs text-muted">${(user && user.email) || ''}</p></div>` +
        `<a href="app.html" class="flex items-center gap-2 px-4 py-2 text-sm text-body hover:bg-gray-50 dark:hover:bg-gray-800">${icon('dashboard', { size: 16 })} ${t('nav.manage')}</a>` +
        `<a href="minha-lista.html" class="flex items-center gap-2 px-4 py-2 text-sm text-body hover:bg-gray-50 dark:hover:bg-gray-800">${icon('plus', { size: 16 })} ${t('nav.myList')}</a>` +
        `<button type="button" data-action="logout" class="flex w-full items-center gap-2 px-4 py-2 text-sm text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10">${icon('logout', { size: 16 })} ${t('nav.logout')}</button></div></div>`
      : `<a href="login.html" class="hidden h-10 items-center rounded-lg px-3 text-sm font-medium text-white/80 transition hover:text-white sm:flex">${t('nav.login')}</a>` +
        `<a href="registro.html" class="flex h-10 items-center rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600">${t('nav.register')}</a>`;

    return (
      `<div class="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 text-white sm:px-6 lg:px-8">` +
      `<a href="index.html" class="flex items-center gap-2.5"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white shadow-theme-md">${icon('play', { size: 18 })}</span><span class="text-lg font-bold tracking-tight">${t('brand')}</span></a>` +
      `<nav class="ml-4 hidden items-center gap-1 lg:flex">${navLink('index.html', t('nav.home'))}${navLink('browse.html', t('nav.browse'))}${navLink('minha-lista.html', t('nav.myList'))}${navLink('planos.html', t('nav.plans'))}</nav>` +
      `<div class="ml-auto flex items-center gap-1 sm:gap-2">` +
      `<form data-search class="hidden items-center sm:flex"><div class="flex items-center overflow-hidden rounded-full border border-white/30 bg-black/40 px-3"><button type="submit" class="flex h-10 w-10 shrink-0 items-center justify-center text-white/80 hover:text-white" aria-label="${t('common.search')}">${icon('search', { size: 18 })}</button><input type="search" data-search-input placeholder="${t('common.searchPlaceholder')}" class="h-10 w-40 bg-transparent text-sm text-white placeholder:text-white/50 outline-none lg:w-48"/></div></form>` +
      `<button type="button" data-action="toggle-dark" aria-label="${t('common.theme')}" class="flex h-10 w-10 items-center justify-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white">${icon(dark ? 'sun' : 'moon', { size: 18 })}</button>` +
      langDropdown('tx-lang', { onDark: true }) +
      account +
      `</div></div>`
    );
  }

  function renderFooter() {
    const year = new Date().getFullYear();
    const COMPANY = ['footer.about', 'footer.careers', 'footer.press', 'footer.blog'];
    const SUPPORT = ['footer.help', 'footer.faq', 'footer.terms', 'footer.privacy'];
    const SOCIAL = ['globe', 'mail', 'message-circle', 'star'];
    const DEVICES = ['tv', 'monitor', 'smartphone', 'cast'];
    const explore = Data.genres
      .slice(0, 5)
      .map((g) => `<li><a href="browse.html?genre=${g.slug}" class="text-sm transition hover:text-white">${t('genres.' + g.key)}</a></li>`)
      .join('');
    const company = COMPANY.map((k) => `<li><a href="#" class="text-sm transition hover:text-white">${t(k)}</a></li>`).join('');
    const support = SUPPORT.map((k) => `<li><a href="#" class="text-sm transition hover:text-white">${t(k)}</a></li>`).join('');
    const social = SOCIAL.map((ic) => `<a href="#" aria-label="${ic}" class="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 transition hover:border-white/40 hover:text-white">${icon(ic, { size: 18 })}</a>`).join('');
    const devices = DEVICES.map((d) => icon(d, { size: 18, className: 'text-white/50' })).join('');
    return (
      `<div class="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">` +
      `<div class="grid grid-cols-2 gap-8 md:grid-cols-5">` +
      `<div class="col-span-2"><div class="flex items-center gap-2.5"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white">${icon('play', { size: 18 })}</span><span class="text-lg font-bold text-white">${t('brand')}</span></div>` +
      `<p class="mt-4 max-w-xs text-sm">${t('footer.tagline')}</p><div class="mt-5 flex gap-2">${social}</div></div>` +
      `<div><h3 class="text-sm font-semibold text-white">${t('footer.explore')}</h3><ul class="mt-4 space-y-3">${explore}</ul></div>` +
      `<div><h3 class="text-sm font-semibold text-white">${t('footer.company')}</h3><ul class="mt-4 space-y-3">${company}</ul></div>` +
      `<div><h3 class="text-sm font-semibold text-white">${t('footer.support')}</h3><ul class="mt-4 space-y-3">${support}</ul></div>` +
      `</div>` +
      `<div class="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center"><p class="text-sm">© ${year} ${t('brand')}. ${t('footer.rights')}</p><div class="flex items-center gap-3"><span class="text-xs uppercase tracking-wider text-white/40">${t('footer.devices')}</span>${devices}</div></div>` +
      `</div>`
    );
  }

  // ============================================================
  // Chrome: app sidebar / topbar
  // ============================================================
  const APP_SECTIONS = [
    {
      titleKey: 'appNav.main',
      items: [
        { href: 'app.html', labelKey: 'appNav.dashboard', icon: 'dashboard' },
        { href: 'app-conteudo.html', labelKey: 'appNav.content', icon: 'film' },
        { href: 'app-assinantes.html', labelKey: 'appNav.subscribers', icon: 'users' },
      ],
    },
    {
      titleKey: 'appNav.analytics',
      items: [
        { href: 'app-audiencia.html', labelKey: 'appNav.audience', icon: 'activity' },
        { href: 'app-configuracoes.html', labelKey: 'appNav.settings', icon: 'settings' },
      ],
    },
  ];

  function renderSidebar() {
    const collapsed = UIState.get().sidebarCollapsed;
    const here = window.location.pathname.split('/').pop() || 'app.html';
    const navCls = (active) =>
      `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${collapsed ? 'justify-center' : ''} ${
        active ? 'is-sidebar-active' : 'is-sidebar-inactive'
      }`;
    const sections = APP_SECTIONS.map(
      (section) =>
        `<nav>${collapsed ? '' : `<h3 class="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider">${t(section.titleKey)}</h3>`}<ul class="flex flex-col gap-1">${section.items
          .map(
            (item) =>
              `<li><a href="${item.href}" class="${navCls(item.href === here)}" ${collapsed ? `title="${t(item.labelKey)}"` : ''}>${icon(item.icon, { size: 20 })}${
                collapsed ? '' : `<span class="flex-1">${t(item.labelKey)}</span>`
              }</a></li>`
          )
          .join('')}</ul></nav>`
    ).join('');

    return (
      `<div class="flex items-center pt-7 pb-6 ${collapsed ? 'justify-center' : 'justify-between'}">` +
      `<a href="app.html" class="flex items-center gap-2.5"><span class="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-white shadow-theme-sm">${icon('play', { size: 18 })}</span>${
        collapsed ? '' : `<span data-brand-text class="text-lg font-semibold">${t('brand')}</span>`
      }</a>` +
      (collapsed
        ? ''
        : `<button type="button" data-action="toggle-sidebar" class="is-sidebar-inactive hidden h-8 w-8 items-center justify-center rounded-lg border border-themed lg:flex" title="${t('appNav.collapse')}">${icon('chevron-right', { size: 14, className: 'rotate-180' })}</button>`) +
      `</div>` +
      `<div class="flex flex-col gap-5 overflow-y-auto no-scrollbar pb-4">${sections}</div>` +
      `<div class="mt-auto space-y-3 border-t border-themed py-4">` +
      (collapsed
        ? ''
        : `<a href="index.html" class="flex items-center gap-3 rounded-xl bg-brand-50 p-4 dark:bg-brand-500/10">${icon('play-circle', { size: 22, className: 'text-brand-500' })}<span class="text-sm font-semibold text-heading">${t('appNav.viewSite')}</span></a>`) +
      `<button type="button" data-action="logout" class="${navCls(false)} w-full" ${collapsed ? `title="${t('appNav.logout')}"` : ''}>${icon('logout', { size: 20 })}${collapsed ? '' : `<span>${t('appNav.logout')}</span>`}</button>` +
      `</div>`
    );
  }

  function renderTopbar() {
    const dark = UIState.get().darkMode;
    const user = Auth.getUser();
    const NOTIFS = [
      { text: 'Engrenagem entrou no Top 10 da semana', time: 'Há 12 min', read: false },
      { text: '320 novos assinantes nas últimas 24h', time: 'Há 1 hora', read: false },
      { text: 'Relatório mensal de audiência disponível', time: 'Ontem', read: true },
    ];
    const notifs = NOTIFS.map(
      (n) =>
        `<li class="flex gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800"><span class="mt-1.5 flex h-2 w-2 shrink-0 rounded-full ${
          n.read ? 'bg-gray-300' : 'bg-brand-500'
        }"></span><div class="flex-1"><p class="text-sm text-body">${n.text}</p><p class="mt-0.5 text-xs text-muted">${n.time}</p></div></li>`
    ).join('');

    return (
      `<div class="flex flex-grow items-center justify-between gap-4 px-4 py-3 md:px-6 2xl:px-10">` +
      `<div class="flex items-center gap-3">` +
      `<button type="button" data-action="toggle-sidebar-responsive" class="flex h-10 w-10 items-center justify-center rounded-lg border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="Toggle sidebar">${icon('menu', { size: 20 })}</button>` +
      `<div class="hidden md:block"><div class="relative"><span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">${icon('search', { size: 18 })}</span><input type="text" placeholder="${t('appNav.searchPlaceholder')}" class="h-10 w-[260px] rounded-lg border border-themed bg-gray-50 pl-10 pr-4 text-sm text-body outline-none focus:border-brand-300 focus-ring dark:bg-gray-900 xl:w-[340px]"/></div></div>` +
      `</div>` +
      `<div class="flex items-center gap-2">` +
      `<a href="index.html" class="hidden h-10 items-center gap-2 rounded-lg border border-themed px-3 text-sm font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800 sm:flex">${icon('play', { size: 16 })} ${t('appNav.viewSite')}</a>` +
      langDropdown('tx-app-lang') +
      `<button type="button" data-action="toggle-dark" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="${t('common.theme')}">${icon(dark ? 'sun' : 'moon', { size: 18 })}</button>` +
      `<div class="relative" id="tx-notif"><button type="button" data-action="toggle-menu" data-menu="#tx-notif-menu" class="relative flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="${t('appNav.notifications')}">${icon('bell', { size: 18 })}<span class="absolute top-1.5 right-1.5 flex h-2 w-2"><span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-error-400 opacity-75"></span><span class="relative inline-flex h-2 w-2 rounded-full bg-error-500"></span></span></button><div id="tx-notif-menu" class="surface-card absolute right-0 mt-3 w-80 rounded-xl border shadow-theme-lg hidden z-50"><div class="flex items-center justify-between border-b border-themed px-4 py-3"><p class="text-sm font-semibold text-heading">${t('appNav.notifications')}</p></div><ul class="max-h-72 divide-themed overflow-y-auto">${notifs}</ul></div></div>` +
      `<div class="relative" id="tx-profile"><button type="button" data-action="toggle-menu" data-menu="#tx-profile-menu" class="ml-1 flex items-center gap-3"><span class="hidden text-right lg:block"><span class="block text-sm font-medium text-heading">${
        (user && user.name) || 'Admin'
      }</span><span class="block text-xs text-muted">${(user && user.role) || '—'}</span></span>${avatar(user && user.avatar, (user && user.name) || '?', 'sm')}${icon('chevron-down', { size: 16, className: 'text-muted' })}</button><div id="tx-profile-menu" class="surface-card absolute right-0 mt-3 w-56 rounded-xl border shadow-theme-lg hidden z-50"><div class="border-b border-themed px-4 py-3"><p class="text-sm font-medium text-heading">${
        (user && user.name) || 'Admin'
      }</p><p class="truncate text-xs text-muted">${(user && user.email) || ''}</p></div><ul class="py-1"><li><a href="app-configuracoes.html" class="flex items-center gap-2 px-4 py-2 text-sm text-body hover:bg-gray-50 dark:hover:bg-gray-800">${icon('settings', { size: 16 })} ${t('appNav.settings')}</a></li></ul><div class="border-t border-themed py-1"><button type="button" data-action="logout" class="flex w-full items-center gap-2 px-4 py-2 text-sm text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10">${icon('logout', { size: 16 })} ${t('appNav.logout')}</button></div></div></div>` +
      `</div></div>`
    );
  }

  // ============================================================
  // Toasts
  // ============================================================
  const TOAST_STYLES = {
    success: { border: 'border-success-200 dark:border-success-500/30', icon: 'check-circle', color: 'text-success-500' },
    error: { border: 'border-error-200 dark:border-error-500/30', icon: 'x', color: 'text-error-500' },
    warning: { border: 'border-warning-200 dark:border-warning-500/30', icon: 'bell', color: 'text-warning-500' },
    info: { border: 'border-blue-light-200 dark:border-blue-light-500/30', icon: 'bell', color: 'text-blue-light-500' },
  };
  function notify(message, type, duration) {
    type = type || 'info';
    duration = duration || 4000;
    const s = TOAST_STYLES[type] || TOAST_STYLES.info;
    const stack = document.getElementById('tx-toast-stack');
    if (!stack) {
      console.log('[notify]', message);
      return;
    }
    const el = document.createElement('div');
    el.className = 'pointer-events-auto flex w-80 items-start gap-3 rounded-lg border bg-white p-4 shadow-theme-md dark:bg-gray-dark ' + s.border;
    el.innerHTML =
      '<span class="' + s.color + '">' + icon(s.icon, { size: 20 }) + '</span>' +
      '<div class="flex-1"><p class="text-sm font-medium text-heading">' + message + '</p></div>' +
      '<button type="button" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">' + icon('x', { size: 16 }) + '</button>';
    el.querySelector('button').addEventListener('click', () => el.remove());
    stack.appendChild(el);
    setTimeout(() => el.remove(), duration);
  }

  // ============================================================
  // DOM update helpers
  // ============================================================
  function updateNavbar() {
    const el = document.getElementById('tx-navbar');
    if (el) el.innerHTML = renderNavbar();
  }
  function updateFooter() {
    const el = document.getElementById('tx-footer');
    if (el) el.innerHTML = renderFooter();
  }
  function updateSidebar() {
    const el = document.getElementById('tx-sidebar');
    if (!el) return;
    el.style.width = UIState.get().sidebarCollapsed ? '90px' : '280px';
    el.innerHTML = renderSidebar();
  }
  function updateTopbar() {
    const el = document.getElementById('tx-topbar');
    if (el) el.innerHTML = renderTopbar();
  }
  function updateSidebarMobile() {
    const el = document.getElementById('tx-sidebar');
    const overlay = document.getElementById('tx-sidebar-overlay');
    if (!el) return;
    const open = UIState.get().sidebarMobileOpen;
    el.classList.toggle('translate-x-0', open);
    el.classList.toggle('-translate-x-full', !open);
    if (overlay) overlay.classList.toggle('hidden', !open);
  }

  // ============================================================
  // Event delegation
  // ============================================================
  function closeAllMenus(except) {
    document.querySelectorAll('[id$="-menu"]').forEach((m) => {
      if (m !== except) m.classList.add('hidden');
    });
  }

  function handleClick(e) {
    const trigger = e.target.closest(
      '[data-action], [data-tab], [data-modal-close], [data-drawer-close], [data-page], [data-watchlist], [data-choose-plan], [data-row-scroll], [data-player-toggle], [data-player-rewind], [data-player-forward], [data-player-mute]'
    );

    if (
      !trigger ||
      ((trigger.getAttribute('data-action') || '').indexOf('toggle-menu') === -1 &&
        trigger.getAttribute('data-action') !== 'toggle-lang')
    ) {
      closeAllMenus();
    }
    if (!trigger) return;

    if (trigger.hasAttribute('data-watchlist')) {
      e.preventDefault();
      const slug = trigger.getAttribute('data-watchlist');
      const added = Watch.toggleWatchlist(slug);
      notify(t(added ? 'titleDetail.addedToList' : 'titleDetail.removedFromList'), 'success');
      return;
    }

    if (trigger.hasAttribute('data-choose-plan')) {
      const plan = Data.getPlan(trigger.getAttribute('data-choose-plan'));
      if (plan) notify(`${t('plans.choose')}: ${t('plans.names.' + plan.key)} · ${fmtCurrency(plan.price)}${t('plans.perMonth')}`, 'success');
      return;
    }

    if (trigger.hasAttribute('data-row-scroll')) {
      const dir = Number(trigger.getAttribute('data-row-scroll'));
      const el = document.getElementById(trigger.getAttribute('data-row-target'));
      if (el) el.scrollBy({ left: dir * (el.clientWidth * 0.8), behavior: 'smooth' });
      return;
    }

    // ----- player mock controls -----
    if (
      trigger.hasAttribute('data-player-toggle') ||
      trigger.hasAttribute('data-player-rewind') ||
      trigger.hasAttribute('data-player-forward') ||
      trigger.hasAttribute('data-player-mute')
    ) {
      const wrap = trigger.closest('[data-player]');
      if (!wrap) return;
      if (trigger.hasAttribute('data-player-toggle')) {
        const playing = wrap.getAttribute('data-playing') === 'true';
        wrap.setAttribute('data-playing', String(!playing));
        wrap.querySelectorAll('[data-player-center], [data-player-btn]').forEach((b) => {
          b.innerHTML = icon(!playing ? 'pause' : 'play', { size: b.hasAttribute('data-player-center') ? 32 : 22 });
        });
      } else if (trigger.hasAttribute('data-player-mute')) {
        const muted = wrap.getAttribute('data-muted') === 'true';
        wrap.setAttribute('data-muted', String(!muted));
        trigger.innerHTML = icon(!muted ? 'volume-x' : 'volume', { size: 20 });
      } else {
        const delta = trigger.hasAttribute('data-player-forward') ? 5 : -5;
        const seek = wrap.querySelector('[data-player-seek]');
        if (seek) {
          seek.value = String(Math.max(0, Math.min(100, Number(seek.value) + delta)));
          seek.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
      return;
    }

    if (trigger.hasAttribute('data-tab')) {
      const wrap = trigger.closest('[data-tabs]');
      if (wrap && typeof global.onTabChange === 'function') global.onTabChange(Number(trigger.getAttribute('data-tab')), wrap);
      return;
    }
    if (trigger.hasAttribute('data-page')) {
      if (typeof global.onPageChange === 'function') global.onPageChange(Number(trigger.getAttribute('data-page')));
      return;
    }
    if (trigger.hasAttribute('data-modal-close')) {
      closeModal(trigger.closest('[data-modal]'));
      return;
    }
    if (trigger.hasAttribute('data-drawer-close')) {
      closeDrawer(trigger.closest('[data-drawer]'));
      return;
    }

    const action = trigger.getAttribute('data-action');
    switch (action) {
      case 'toggle-dark':
        UIState.toggleDarkMode();
        if (SHELL === 'app') updateTopbar();
        else if (SHELL === 'consumer') updateNavbar();
        if (typeof global.onThemeChange === 'function') global.onThemeChange();
        break;
      case 'toggle-lang':
      case 'toggle-menu': {
        e.stopPropagation();
        const sel = trigger.getAttribute('data-menu');
        const menu = sel && document.querySelector(sel);
        closeAllMenus(menu);
        if (menu) menu.classList.toggle('hidden');
        break;
      }
      case 'set-lang':
        e.stopPropagation();
        closeAllMenus();
        if (global.I18n) global.I18n.setLang(trigger.getAttribute('data-lang'));
        break;
      case 'toggle-sidebar':
        UIState.toggleSidebar();
        updateSidebar();
        break;
      case 'toggle-sidebar-responsive':
        if (window.innerWidth < 1024) UIState.toggleSidebarMobile();
        else {
          UIState.toggleSidebar();
          updateSidebar();
        }
        break;
      case 'close-sidebar-mobile':
        UIState.toggleSidebarMobile(false);
        break;
      case 'logout':
        Auth.logout();
        window.location.href = 'login.html';
        break;
    }
  }

  function handleInput(e) {
    const seek = e.target.closest('[data-player-seek]');
    if (seek) {
      const wrap = seek.closest('[data-player]');
      const val = Number(seek.value);
      seek.style.background = `linear-gradient(to right,#465fff ${val}%,rgba(255,255,255,0.25) ${val}%)`;
      if (wrap) {
        const dur = Number(wrap.getAttribute('data-duration')) || 5400;
        const time = wrap.querySelector('[data-player-time]');
        if (time) time.textContent = `${Data.formatTimecode((val / 100) * dur)} / ${Data.formatTimecode(dur)}`;
      }
    }
  }

  function handleSubmit(e) {
    const search = e.target.closest('[data-search]');
    if (search) {
      e.preventDefault();
      const input = search.querySelector('[data-search-input]');
      const q = input ? input.value.trim() : '';
      window.location.href = q ? `browse.html?q=${encodeURIComponent(q)}` : 'browse.html';
    }
  }

  // ============================================================
  // Shells
  // ============================================================
  function buildConsumerShell(inner) {
    return (
      `<div class="flex min-h-screen flex-col bg-gray-950">` +
      `<header id="tx-navbar" class="fixed top-0 z-40 w-full transition-colors duration-300"></header>` +
      `<main id="tx-main" class="flex-1">${inner}</main>` +
      `<footer id="tx-footer" class="border-t border-white/10 bg-gray-950 text-white/70"></footer>` +
      `<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>` +
      `</div>`
    );
  }
  function buildAppShell(inner) {
    return (
      `<div class="flex h-screen overflow-hidden" style="background-color:var(--tx-body-bg)">` +
      `<aside id="tx-sidebar" class="surface-sidebar fixed left-0 top-0 z-50 flex h-screen flex-col overflow-y-hidden border-r px-4 transition-transform duration-300 -translate-x-full lg:static lg:translate-x-0" style="width:280px"></aside>` +
      `<div id="tx-sidebar-overlay" class="fixed inset-0 z-40 bg-gray-900/50 lg:hidden hidden" data-action="close-sidebar-mobile"></div>` +
      `<div class="relative flex flex-1 flex-col overflow-x-hidden overflow-y-auto">` +
      `<header id="tx-topbar" class="surface-header sticky top-0 z-30 flex w-full border-b"></header>` +
      `<main class="flex-1"><div class="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">${inner}</div></main>` +
      `</div>` +
      `<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>` +
      `</div>`
    );
  }
  function buildBlankShell(inner) {
    return inner + `<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>`;
  }

  function init() {
    const app = document.getElementById('app');
    if (!app) return;

    if (SHELL === 'app' || document.body.getAttribute('data-guard') === 'true') {
      if (!Auth.requireAuth()) return;
    }

    const inner = app.innerHTML;
    if (SHELL === 'app') app.outerHTML = buildAppShell(inner);
    else if (SHELL === 'blank') app.outerHTML = buildBlankShell(inner);
    else app.outerHTML = buildConsumerShell(inner);

    global.UIToast = notify;
    global.notify = notify;

    const renderChrome = () => {
      if (SHELL === 'app') {
        updateSidebar();
        updateTopbar();
        updateSidebarMobile();
      } else if (SHELL === 'consumer') {
        updateNavbar();
        updateFooter();
      }
    };
    renderChrome();

    if (SHELL === 'consumer') {
      const onScroll = () => {
        const next = window.scrollY > 24;
        if (next !== scrolled) {
          scrolled = next;
          updateNavbar();
        }
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    document.addEventListener('i18n:changed', () => {
      renderChrome();
      if (typeof global.renderPage === 'function') global.renderPage();
    });

    // Re-render chrome + page when watchlist/catalog change (consumer side).
    Watch.subscribe(() => {
      if (typeof global.renderPage === 'function') global.renderPage();
    });
    Catalog.subscribe(() => {
      if (typeof global.renderPage === 'function') global.renderPage();
    });

    UIState.subscribe(() => {
      if (SHELL === 'app') updateSidebarMobile();
    });

    document.addEventListener('click', handleClick);
    document.addEventListener('submit', handleSubmit);
    document.addEventListener('input', handleInput);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllMenus();
        document.querySelectorAll('[data-modal]:not(.hidden)').forEach((m) => m.classList.add('hidden'));
        document.querySelectorAll('[data-drawer]:not(.hidden)').forEach((m) => m.classList.add('hidden'));
        if (UIState.get().sidebarMobileOpen) UIState.toggleSidebarMobile(false);
      }
    });

    if (global.I18n) global.I18n.whenReady(() => typeof global.renderPage === 'function' && global.renderPage());
    else if (typeof global.renderPage === 'function') global.renderPage();
  }

  global.UI = {
    t,
    lang,
    fmtCurrency,
    fmtNumber,
    fmtCompact,
    fmtDuration,
    fmtDate,
    fmtRating,
    genreKey,
    icon,
    notify,
    avatar,
    badge,
    emptyState,
    kpiCard,
    pagination,
    tabs,
    switchToggle,
    modal,
    openModal,
    closeModal,
    drawer,
    openDrawer,
    closeDrawer,
    dataTable,
    heroBanner,
    titleCard,
    contentRow,
    episodeRow,
    videoPlayerMock,
    planCard,
    genrePill,
    filterBar,
  };
  global.Layout = { init, updateSidebar, updateTopbar, updateNavbar, updateFooter };

  if (document.getElementById('app')) init();
  else document.addEventListener('DOMContentLoaded', init);
})(window);
