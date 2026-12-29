/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-resources.js
 * Role: Pass 4B (File 8) — Free Study Resources Hub Controller (resources.html)
 *       - 100% Admin-controlled gpn_hubs (strictly empty default — zero
 *         hardcoded fallback study-hub cards)
 *       - 0ms cached public bundle paint + live VPS background sync
 *       - Live search, dynamic category tabs, SVG badge fallback & EN/HI sync
 *       - Full ?embed=1 compatibility
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN)
 * Rules: Zero injected stylesheets, zero inline styling, 4 honest button
 *        variants only (OBS-21 P0), real Pass 1 CSS classes, strictly < 25 KB.
 * ============================================================================ */

(function (global) {
  'use strict';

  const GPN = global.GPN;
  if (!GPN || !GPN.ui) return;

  const { esc, sweepBrokenImages, r2Icon } = GPN.ui;
  const $ = (id) => document.getElementById(id);

  const isEmbed = typeof GPN.isEmbedMode === 'function' ? GPN.isEmbedMode() : false;
  const WEB_RES_URL = (GPN.URLS && GPN.URLS.WEBSITE_RESOURCES) || 'https://www.guidedpathnoida.in/resources';
  const ICO_FILES = (GPN.URLS && GPN.URLS.ICON_STUDY_FILES) ||
    (typeof GPN.r2IconUrl === 'function' ? GPN.r2IconUrl('icon-study-files.png') : '');
  const ICO_WEB = (GPN.URLS && GPN.URLS.NAV_WEBSITE) ||
    (typeof GPN.r2TopbarUrl === 'function' ? GPN.r2TopbarUrl('nav-website.png') : '');

  if (isEmbed) {
    document.body.classList.add('is-embed');
  } else {
    GPN.renderTopbar('gpnTopbarSlot', { helpTopic: 'resources' });
    GPN.initWidgets('RESOURCES_HUB');
    GPN.initMarquee('gpnMarqueeBar');
    GPN.initFooter('gpnFooter');
  }
  if (typeof GPN.registerSW === 'function') GPN.registerSW();

  let allHubs = [];
  let activeCategory = 'ALL';
  let searchQuery = '';
  let hasResolvedBundle = false;

  const catBarEl = $('resCatBar');
  const gridEl = $('resHubGrid');
  const searchInput = $('resSearchInput');
  const countPillEl = $('resCountPill');

  const isHi = () => Boolean(GPN.i18n && GPN.i18n.getLang() === 'hi');

  /* ==========================================================================
   * 01. DATA NORMALIZATION & VECTOR SVG FALLBACK GENERATOR
   * ========================================================================== */
  function normalizeCategory(raw) {
    const s = String(raw || '').trim();
    if (!s) return 'Study Hubs';
    const lower = s.toLowerCase();
    if (['website', 'hub', 'general', 'all', 'other'].includes(lower)) return 'Study Hubs';
    return s;
  }

  function sanitizeHubUrl(raw) {
    const u = String(raw || '').trim();
    if (/^(https?:\/\/|\.\/|\/)/i.test(u)) return u;
    return WEB_RES_URL;
  }

  /* Strictly Admin-Populated gpn_hubs — Zero Hardcoded Fallback Cards */
  function resolveHubList(bundle) {
    const raw = (bundle && Array.isArray(bundle.hubs)) ? bundle.hubs : [];
    return raw
      .filter((h) => {
        if (!h) return false;
        const status = String(h.Status ?? h.status ?? 'ACTIVE').trim().toUpperCase();
        const url = String(h.URL ?? h.url ?? '').trim();
        return status === 'ACTIVE' && Boolean(url);
      })
      .map((h) => ({
        Hub_ID: String(h.Hub_ID ?? h.hub_id ?? '').trim(),
        Title: String(h.Title ?? h.title ?? '').trim(),
        Title_HI: String(h.Title_HI ?? h.title_hi ?? '').trim(),
        Subtitle: String(h.Subtitle ?? h.subtitle ?? '').trim(),
        URL: String(h.URL ?? h.url ?? '').trim(),
        Platform: String(h.Platform ?? h.platform ?? '').trim(),
        Icon_URL: String(h.Icon_URL ?? h.icon_url ?? '').trim(),
        Display_Order: Number(h.Display_Order ?? h.display_order ?? 50),
        Status: 'ACTIVE'
      }))
      .sort((a, b) => a.Display_Order - b.Display_Order);
  }

  function buildHubSvg(title) {
    const t = String(title || 'HUB').toUpperCase();
    let label = 'HUB';
    let bg = '#0369A1';
    let fg = '#67E8F9';

    if (/CLASS\s*10/.test(t)) { label = 'C10'; bg = '#0E7490'; fg = '#FDE047'; }
    else if (/CLASS\s*9/.test(t)) { label = 'C09'; bg = '#0E7490'; fg = '#67E8F9'; }
    else if (/CLASS\s*8/.test(t)) { label = 'C08'; bg = '#0369A1'; fg = '#67E8F9'; }
    else if (/CLASS\s*7/.test(t)) { label = 'C07'; bg = '#0369A1'; fg = '#BAE6FD'; }
    else if (/CLASS\s*6/.test(t)) { label = 'C06'; bg = '#0369A1'; fg = '#BAE6FD'; }
    else if (/CLASS\s*11/.test(t)) { label = 'C11'; bg = '#1D4ED8'; fg = '#FDE047'; }
    else if (/CLASS\s*12/.test(t)) { label = 'C12'; bg = '#1D4ED8'; fg = '#FBBF24'; }
    else if (/ENGLISH/.test(t)) { label = 'ENG'; bg = '#0F766E'; fg = '#FDE047'; }
    else if (/HINDI|हिन्दी/.test(t)) { label = 'HIN'; bg = '#B45309'; fg = '#FEF08A'; }
    else if (/WORKSHEET/.test(t)) { label = 'WKS'; bg = '#059669'; fg = '#FFFFFF'; }
    else if (/KNOWLEDGE|ARTICLE/.test(t)) { label = 'ART'; bg = '#1E3A5F'; fg = '#67E8F9'; }
    else {
      const words = t.replace(/[^A-Z0-9 ]/g, '').trim().split(/\s+/).filter(Boolean);
      label = words.length >= 2
        ? (words[0][0] + words[1][0] + (words[2] ? words[2][0] : '')).slice(0, 3)
        : (words[0] || 'HUB').slice(0, 3);
    }

    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">' +
        '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + bg + '"/><stop offset="100%" stop-color="#071324"/>' +
        '</linearGradient></defs>' +
        '<rect width="96" height="96" rx="8" fill="url(#g)"/>' +
        '<rect x="3" y="3" width="90" height="90" rx="6" fill="none" stroke="#38BDF8" stroke-opacity="0.78" stroke-width="2.5"/>' +
        '<text x="48" y="57" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="800" font-size="25" fill="' + fg + '">' + esc(label) + '</text>' +
      '</svg>';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  }

  /* ==========================================================================
   * 02. CATEGORY FILTER BAR & RESOURCE HUB GRID RENDERERS
   * ========================================================================== */
  function renderCategoryBar() {
    if (!catBarEl) return;
    if (!allHubs.length) {
      catBarEl.innerHTML = '';
      catBarEl.classList.add('gpn-hidden');
      return;
    }

    catBarEl.classList.remove('gpn-hidden');
    const hi = isHi();
    const cats = [];
    allHubs.forEach((h) => {
      const c = normalizeCategory(h.Platform);
      if (!cats.includes(c)) cats.push(c);
    });

    if (activeCategory !== 'ALL' && !cats.includes(activeCategory)) {
      activeCategory = 'ALL';
    }

    let html =
      '<button type="button" class="gpn-cat-btn' + (activeCategory === 'ALL' ? ' active' : '') +
        '" data-cat="ALL" role="tab" aria-selected="' + (activeCategory === 'ALL' ? 'true' : 'false') + '">' +
        (hi ? 'सभी हब (' + allHubs.length + ')' : 'All Hubs (' + allHubs.length + ')') +
      '</button>';

    cats.forEach((c) => {
      const isAct = activeCategory === c;
      html +=
        '<button type="button" class="gpn-cat-btn' + (isAct ? ' active' : '') +
          '" data-cat="' + esc(c) + '" role="tab" aria-selected="' + (isAct ? 'true' : 'false') + '">' +
          esc(c) +
        '</button>';
    });

    catBarEl.innerHTML = html;
    catBarEl.querySelectorAll('.gpn-cat-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.cat || 'ALL';
        renderCategoryBar();
        renderHubGrid();
      });
    });
  }

  function renderHubGrid() {
    if (!gridEl) return;
    const hi = isHi();

    if (!allHubs.length) {
      if (countPillEl) countPillEl.textContent = '0' + (hi ? ' हब उपलब्ध' : ' Hubs');
      if (!hasResolvedBundle) return;
      gridEl.innerHTML =
        '<div class="gpn-card gpn-center res-empty-card">' +
          '<div class="gpn-mb-sm">' + r2Icon(ICO_FILES, 'icon-study-files', 'gpn-r2-ico-xl gpn-r2-ico-cyan') + '</div>' +
          '<div class="gpn-fw-700 gpn-text-md gpn-text-cyan">' + (hi ? 'अध्ययन हब जल्द उपलब्ध होंगे' : 'Study Hubs Coming Soon') + '</div>' +
          '<p class="gpn-muted gpn-mt-sm gpn-mb gpn-mx-auto gpn-maxw-md">' +
            (hi
              ? 'गाइडेड पाथ नोएडा के शिक्षकों द्वारा प्रकाशित होते ही निःशुल्क CBSE व NCERT अध्ययन हब यहाँ दिखाई देंगे। तब तक पूरी लाइब्रेरी www.GuidedPathNoida.in पर देखें।'
              : 'Free CBSE & NCERT study hubs will appear here as soon as they are published by Guided Path Noida faculty. Meanwhile, browse the full library on www.GuidedPathNoida.in.') +
          '</p>' +
          '<a class="gpn-btn gpn-btn-sm gpn-btn-wrap" href="' + esc(WEB_RES_URL) + '" target="_blank" rel="noopener noreferrer">' +
            r2Icon(ICO_WEB, 'nav-website', 'gpn-r2-ico-xs') +
            '<span>' + (hi ? 'पूरी लाइब्रेरी www.GuidedPathNoida.in पर' : 'Full Library on www.GuidedPathNoida.in') + '</span>' +
          '</a>' +
        '</div>';
      sweepBrokenImages(gridEl);
      return;
    }

    const q = searchQuery.trim().toLowerCase();
    const filtered = allHubs.filter((h) => {
      const cat = normalizeCategory(h.Platform);
      if (activeCategory !== 'ALL' && cat !== activeCategory) return false;
      if (!q) return true;
      const hay = (
        String(h.Title || '') + ' ' +
        String(h.Title_HI || '') + ' ' +
        String(h.Subtitle || '') + ' ' +
        String(cat)
      ).toLowerCase();
      return hay.indexOf(q) >= 0;
    });

    if (countPillEl) {
      countPillEl.textContent = filtered.length + (hi ? ' हब उपलब्ध' : (filtered.length === 1 ? ' Hub' : ' Hubs'));
    }

    if (!filtered.length) {
      gridEl.innerHTML =
        '<div class="gpn-card gpn-center res-empty-card">' +
          '<div class="gpn-mb-sm">' + r2Icon(ICO_FILES, 'icon-study-files', 'gpn-r2-ico-lg') + '</div>' +
          '<div class="gpn-fw-700 gpn-text-cyan">' + (hi ? 'कोई मिलान हब नहीं मिला' : 'No matching study hubs found') + '</div>' +
          '<p class="gpn-muted gpn-mt-sm gpn-mb">' + (hi ? 'कृपया खोज शब्द बदलें या सभी हब देखें।' : 'Try clearing your search or switching back to All Hubs.') + '</p>' +
          '<button type="button" class="gpn-btn gpn-btn-sm" id="btnResetResFilter">' + (hi ? 'फ़िल्टर रीसेट करें' : 'Show All Study Hubs') + '</button>' +
        '</div>';
      sweepBrokenImages(gridEl);
      const rBtn = $('btnResetResFilter');
      if (rBtn) {
        rBtn.addEventListener('click', () => {
          searchQuery = '';
          if (searchInput) searchInput.value = '';
          activeCategory = 'ALL';
          renderCategoryBar();
          renderHubGrid();
        });
      }
      return;
    }

    gridEl.innerHTML = filtered.map((h) => {
      const title = (hi && h.Title_HI) ? h.Title_HI : (h.Title || 'Study Hub');
      const sub = String(h.Subtitle || '').trim() ||
        (hi ? 'गाइडेड पाथ नोएडा निःशुल्क अध्ययन सामग्री' : 'Free CBSE/NCERT study material by Guided Path Noida');
      const cat = normalizeCategory(h.Platform);
      const url = sanitizeHubUrl(h.URL);
      const rawIcon = String(h.Icon_URL || '').trim();
      const hasValidIcon = /^https:\/\//i.test(rawIcon) &&
        rawIcon.indexOf('/assets/social/') < 0 &&
        rawIcon.indexOf('/assets/digital/') < 0;
      const resolvedIcon = hasValidIcon && /^https:\/\/assets\.guidedpathnoida\.in/i.test(rawIcon)
        ? GPN.r2Url(rawIcon)
        : rawIcon;
      const fallbackDataUri = buildHubSvg(h.Title);
      const iconHtml = hasValidIcon
        ? '<img class="gpn-resource-icon" src="' + esc(resolvedIcon) + '" alt="' + esc(title) + '" loading="lazy" decoding="async" onerror="this.onerror=null;this.dataset.gpnFbApplied=\'1\';this.src=\'' + fallbackDataUri + '\'">'
        : '<img class="gpn-resource-icon" src="' + fallbackDataUri + '" alt="' + esc(title) + '" loading="lazy" decoding="async">';

      return (
        '<a class="gpn-resource-card" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' +
          iconHtml +
          '<div class="res-card-copy">' +
            '<div class="res-card-title">' + esc(title) + '</div>' +
            '<div class="res-card-sub">' + esc(sub) + '</div>' +
            '<div class="res-card-meta">' +
              '<span class="gpn-badge gpn-badge-info">' + esc(cat) + '</span>' +
              '<span class="gpn-badge gpn-badge-ok">' + (hi ? 'निःशुल्क' : 'FREE') + '</span>' +
            '</div>' +
          '</div>' +
          '<span class="res-card-ext" aria-hidden="true">&rsaquo;</span>' +
        '</a>'
      );
    }).join('');

    sweepBrokenImages(gridEl);
  }

  /* ==========================================================================
   * 03. BILINGUAL EN/HI COPY SYNC & 0ms CACHED + LIVE VPS BOOTSTRAP
   * ========================================================================== */
  function syncLanguageCopy() {
    const hi = isHi();
    const setTxt = (id, v) => { const n = $(id); if (n) n.textContent = v; };

    setTxt('resHeroSub', hi
      ? 'गाइडेड पाथ नोएडा के शिक्षकों द्वारा तैयार निःशुल्क CBSE व NCERT नोट्स, अध्याय समाधान, अंग्रेज़ी व हिन्दी व्याकरण हब, साहित्य सारांश और अभ्यास वर्कशीट।'
      : 'Free CBSE & NCERT Notes, Chapter Solutions, English & Hindi Grammar Hubs, Literature Summaries, and Practice Worksheets curated by Guided Path Noida faculty.');
    setTxt('lblAllWebResources', hi
      ? 'पूरी लाइब्रेरी www.GuidedPathNoida.in पर'
      : 'Full Library on www.GuidedPathNoida.in');
    if (searchInput) {
      searchInput.placeholder = hi
        ? 'हब खोजें (जैसे: Class 10, गणित, English Grammar, हिन्दी, Worksheets)...'
        : 'Search hubs (e.g., Class 10, Maths, English Grammar, Hindi, Worksheets)...';
    }
    setTxt('resNextHeading', hi ? 'नियमित कोचिंग व परीक्षा अभ्यास' : 'Structured Coaching & Exam Practice');
    setTxt('resCoursesSub', hi
      ? 'सेक्टर 62 ऑफ़लाइन बैच (Nursery–Class 12) · मासिक 5-टेस्ट प्रणाली व व्यक्तिगत मार्गदर्शन'
      : 'Small-group Offline Batches (Nursery–Class 12) with Monthly 5-Test discipline');
    setTxt('resStoreTag', hi ? 'टेस्ट पैक' : 'Exam Packs');
    setTxt('resStoreSub', hi
      ? 'शिक्षकों द्वारा तैयार रिवीज़न बुकलेट, टेस्ट सीरीज़ और तुरंत सुरक्षित PDF पैक'
      : 'Curated revision booklets, sample test series & instant secure PDF packs');

    const footLabels = hi
      ? { schedule: 'लाइव शेड्यूल', board: 'टॉपर्स बोर्ड', contact: 'संपर्क करें', locate: 'लोकेशन' }
      : { schedule: 'Live Schedule', board: 'Toppers Board', contact: 'Contact Us', locate: 'Locate Us' };
    Object.keys(footLabels).forEach((k) => {
      const node = document.querySelector('[data-res-nav="' + k + '"]');
      if (node) node.textContent = footLabels[k];
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value || '';
      renderHubGrid();
    });
  }

  function paintFromBundle(bundle, resolved) {
    if (resolved) hasResolvedBundle = true;
    allHubs = resolveHubList(bundle);
    renderCategoryBar();
    renderHubGrid();
  }

  syncLanguageCopy();
  const cached = GPN.getCachedPublicBundle();
  if (cached && resolveHubList(cached).length) {
    paintFromBundle(cached, true);
  }

  const bundleReq = GPN.getPublicBundle({
    onFresh: (fresh) => paintFromBundle(fresh, true)
  });

  if (bundleReq && typeof bundleReq.then === 'function') {
    bundleReq
      .then((fresh) => paintFromBundle(fresh, true))
      .catch(() => paintFromBundle(GPN.getCachedPublicBundle(), true));
  }

  global.setTimeout(() => {
    if (!hasResolvedBundle) {
      paintFromBundle(GPN.getCachedPublicBundle(), true);
    }
  }, 3500);

  global.addEventListener('gpn:langchange', () => {
    syncLanguageCopy();
    renderCategoryBar();
    renderHubGrid();
  });

  sweepBrokenImages(document);
})(window);
