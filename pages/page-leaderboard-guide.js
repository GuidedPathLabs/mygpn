/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-leaderboard-guide.js
 * Role: Pass 4B (File 1) — 16-Badge Gaming Trophy Guide, Badge Detail Modal,
 *       Offline-Only Badge Sync (offline.badges.catalog -> Master Registry),
 *       Holder Count Aggregation & Podium Icon Helpers.
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN)
 * Exposes: window.GPN_LB_GUIDE (used by page-leaderboard-peek.js & page-leaderboard.js)
 * Rules: Zero injected stylesheets, zero inline styling, real Pass 1 CSS classes
 *        only (OBS-21 P0 compliant), compact & strictly < 25 KB for future scope.
 * ============================================================================ */

(function (global) {
  'use strict';

  /* Legacy VPS snake_case badge_key -> Master 16-Badge Registry bridge */
  const LEGACY_KEY_MAP = {
    consistent_learner: 'RARE_CONSISTENT',
    streak_10_days: 'RARE_STREAK10',
    comeback_champ: 'RARE_COMEBACK',
    notes_explorer: 'RARE_NOTES',
    top3_streak_2: 'MYTHIC_STREAK2',
    udaan_achiever: 'MYTHIC_UDAAN',
    warrior_5_tests: 'MYTHIC_WARRIOR5',
    senior_mentor: 'MYTHIC_SENIOR',
    hattrick_rank1: 'LEGEND_HATTRICK',
    major_topper: 'LEGEND_MAJOR',
    centurion_100: 'LEGEND_CENTURION',
    session_veteran: 'LEGEND_VETERAN',
    faculty_star: 'FACULTY_STAR'
  };

  const r2Badge = (file) => (
    (global.GPN && typeof global.GPN.r2BadgeUrl === 'function')
      ? global.GPN.r2BadgeUrl(file)
      : 'https://assets.guidedpathnoida.in/gpn/app-badges/' + file
  );

  const PODIUM_DEFAULT = {
    1: r2Badge('podium-rank-1.png'),
    2: r2Badge('podium-rank-2.png'),
    3: r2Badge('podium-rank-3.png')
  };

  let catalogList = (global.GPN && typeof global.GPN.mergeBadgeCatalog === 'function')
    ? global.GPN.mergeBadgeCatalog([], { includePodium: true, includeSpecial: true })
    : [];
  let catalogByKey = {};
  const podiumIcons = Object.assign({}, PODIUM_DEFAULT);
  const badgeTotalCounts = {};
  const badgeClassCounts = {};
  let badgePopupRegistry = {};
  let badgePopupSeq = 0;

  function resolveMasterKey(rawObjOrKey) {
    if (!rawObjOrKey) return '';
    const rawKey = typeof rawObjOrKey === 'string'
      ? rawObjOrKey.trim()
      : String(rawObjOrKey.badge_key || rawObjOrKey.badgeKey || rawObjOrKey.key || rawObjOrKey.id || '').trim();
    const low = rawKey.toLowerCase();
    if (LEGACY_KEY_MAP[low]) return LEGACY_KEY_MAP[low];
    const meta = (global.GPN && typeof global.GPN.getBadgeMeta === 'function')
      ? global.GPN.getBadgeMeta(rawObjOrKey)
      : null;
    return meta ? meta.badge_key : rawKey.toUpperCase();
  }

  function indexCatalog(list) {
    catalogByKey = {};
    (list || []).forEach((b) => {
      [b.badge_key, b.server_badge_key].forEach((raw) => {
        const k = String(raw || '').trim();
        if (!k) return;
        catalogByKey[k] = b;
        catalogByKey[k.toUpperCase()] = b;
        catalogByKey[k.toLowerCase()] = b;
      });
    });
  }
  indexCatalog(catalogList);

  function tierClass(tier) {
    const t = String(tier || 'RARE').toUpperCase();
    if (t === 'LEGENDARY') return 'tier-legendary';
    if (t === 'MYTHIC') return 'tier-mythic';
    if (t === 'SPECIAL' || t === 'FACULTY') return 'tier-special';
    return 'tier-rare';
  }

  function tierPillHtml(tier, tierColor) {
    const esc = global.GPN.ui.esc;
    const t = String(tier || 'RARE').toUpperCase();
    const mod = t === 'LEGENDARY' ? ' is-legendary'
      : t === 'MYTHIC' ? ' is-mythic'
      : (t === 'SPECIAL' || t === 'FACULTY') ? ' is-special'
      : t === 'PODIUM' ? ' is-podium'
      : '';
    return '<span class="lb-tier-pill' + mod + '">' + esc(tierColor ? (t + ' · ' + tierColor) : t) + '</span>';
  }

  function resolveHolderCount(key, serverKey, fallbackFromObj) {
    const cands = [key, serverKey].filter(Boolean);
    for (let i = 0; i < cands.length; i++) {
      const c = String(cands[i]).trim();
      const v = badgeTotalCounts[c] ?? badgeTotalCounts[c.toUpperCase()] ?? badgeTotalCounts[c.toLowerCase()];
      if (v !== undefined && v !== null && Number.isFinite(Number(v))) return Number(v);
    }
    return (fallbackFromObj !== undefined && fallbackFromObj !== null && Number.isFinite(Number(fallbackFromObj)))
      ? Number(fallbackFromObj)
      : 0;
  }

  function resolveClassHolderCount(key, serverKey, studentClass) {
    if (!studentClass) return null;
    const cands = [key, serverKey].filter(Boolean);
    for (let i = 0; i < cands.length; i++) {
      const c = String(cands[i]).trim();
      const m = badgeClassCounts[c] || badgeClassCounts[c.toUpperCase()] || badgeClassCounts[c.toLowerCase()];
      if (m && m[studentClass] !== undefined) return Number(m[studentClass]);
    }
    return null;
  }

  function resetBadgePopupRegistry() {
    badgePopupRegistry = {};
    badgePopupSeq = 0;
  }

  function registerBadgePopup(info) {
    const id = 'bp_' + (++badgePopupSeq);
    badgePopupRegistry[id] = info;
    return id;
  }

  /* ==========================================================================
   * 01. TAP-TO-OPEN BADGE DETAIL POPUP (16-BADGE MASTER METADATA)
   * ========================================================================== */
  function openBadgeDetailPopup(info) {
    if (!info || !global.GPN || !global.GPN.ui) return;
    const { esc, imgWithFallback, sweepBrokenImages, openModal } = global.GPN.ui;

    const hi = global.GPN.i18n.getLang() === 'hi';
    const mk = resolveMasterKey(info);
    const cat = catalogByKey[mk] || (typeof global.GPN.getBadgeMeta === 'function' ? global.GPN.getBadgeMeta(mk) : null) || {};
    const title = cat.title || info.title || mk || 'Achievement Badge';
    const tier = String(cat.tier || info.tier || 'RARE').toUpperCase();
    const tierColor = cat.tierColor || info.tierColor || '';
    const iconUrl = cat.iconUrl || global.GPN.r2Url(info.icon_url || info.iconUrl || '') || r2Badge('badge-faculty-star.png');
    const animal = cat.animal || cat.subject || '';
    const tagline = cat.tagline || '';
    const coreQuality = cat.coreQuality || '';
    const meaning = cat.meaning || info.criteria || 'Awarded for outstanding merit and discipline at Guided Path Noida.';
    const message = cat.message || '';
    const criteria = cat.criteria || info.criteria || '';
    const isPodium = Boolean(cat.isPodium || tier === 'PODIUM');
    const isFaculty = Boolean(cat.isFacultySpecial || tier === 'SPECIAL');
    const classDisplay = info.studentClass || (hi ? 'सभी कक्षाएं' : 'All Classes');
    const totalOwn = resolveHolderCount(
      mk,
      cat.server_badge_key || info.server_badge_key,
      info.holderCount !== undefined ? info.holderCount : cat.holders_count
    );
    const classOwn = resolveClassHolderCount(mk, cat.server_badge_key || info.server_badge_key, info.studentClass);
    const rewardTeaser = info.discountSummary || info.reward_label || cat.reward_label ||
      (cat.couponEligible ? (hi ? 'सुपर-रेयर इनाम कूपन के लिए पात्र' : 'Super-Rare Reward Coupon Eligible') : '');

    const scopeLabel = isFaculty
      ? (hi ? 'केवल GPN शिक्षकों के लिए विशेष सम्मान' : 'Reserved for GPN Faculty Members')
      : isPodium
        ? (hi ? 'लीडरबोर्ड रैंक संकेतक (अंक आधारित)' : 'Leaderboard Position Indicator (Pure Marks)')
        : (hi ? 'केवल ऑफ़लाइन सेंटर के छात्रों के लिए (सेक्टर 62, नोएडा)' : 'Offline Center Students Only (Sector 62, Noida)');

    const holderText = hi
      ? (totalOwn + ' छात्र यह बैज धारण करते हैं')
      : (totalOwn + (totalOwn === 1 ? ' student owns this badge' : ' students own this badge'));

    const kvRow = (lbl, valHtml, rowMod, valMod) => {
      const rCls = rowMod ? ('lb-badge-kv-row ' + rowMod) : 'lb-badge-kv-row';
      const vCls = valMod ? ('lb-badge-kv-val ' + valMod) : 'lb-badge-kv-val';
      return (
        '<div class="' + rCls + '">' +
          '<span class="lb-badge-kv-lbl">' + esc(lbl) + '</span>' +
          '<span class="' + vCls + '">' + valHtml + '</span>' +
        '</div>'
      );
    };

    const html =
      '<div class="lb-badge-modal-card">' +
        imgWithFallback(iconUrl, cat.filename || mk || 'badge-faculty-star', title, 'lb-badge-modal-img') +
        '<div>' +
          '<div class="lb-badge-modal-title">' + esc(title) + '</div>' +
          (tagline ? '<div class="lb-tagline-line">&ldquo;' + esc(tagline) + '&rdquo;</div>' : '') +
          '<div class="gpn-mt-sm">' + tierPillHtml(tier, tierColor) + '</div>' +
        '</div>' +
        '<div class="lb-badge-kv">' +
          kvRow(hi ? 'पात्रता' : 'Eligibility', esc(scopeLabel), '', 'gpn-text-cyan') +
          (animal ? kvRow(isFaculty ? (hi ? 'प्रतीक' : 'Subject') : (hi ? 'प्रतीक (Animal)' : 'Totem / Animal'), esc(animal)) : '') +
          (coreQuality ? kvRow(hi ? 'मुख्य गुण' : 'Core Quality', esc(coreQuality), '', 'gpn-text-gold') : '') +
          kvRow(hi ? 'अर्थ व महत्व' : 'Meaning', esc(meaning), 'is-col') +
          (message ? kvRow(hi ? 'संदेश' : 'Message', '&ldquo;' + esc(message) + '&rdquo;', 'is-col', 'lb-msg-quote') : '') +
          (criteria ? kvRow(hi ? 'मानदंड' : 'Unlock Rule', esc(criteria), 'is-col', 'gpn-muted') : '') +
          (!isPodium && !isFaculty
            ? kvRow(
                hi ? 'कक्षा' : 'Class',
                esc(classDisplay) + (classOwn !== null && info.studentClass ? (' (' + esc(classOwn) + ' in class)') : ''),
                '',
                'gpn-text-cyan'
              ) +
              kvRow(hi ? 'कुल धारक' : 'Total Holders', esc(holderText), '', 'gpn-text-gold')
            : '') +
        '</div>' +
        (rewardTeaser ? '<div class="lb-reward-callout">' + esc(rewardTeaser) + '</div>' : '') +
      '</div>';

    openModal(title, html, { size: 'sm', centeredZoom: true });
    sweepBrokenImages(document.getElementById('gpnModalBody'));
  }

  /* ==========================================================================
   * 02. FULL 16-BADGE TROPHY GUIDE MODAL (OFFLINE CENTER SCOPE + PHILOSOPHY)
   * ========================================================================== */
  function openTrophyGuideModal() {
    if (!global.GPN || !global.GPN.ui) return;
    const { esc, imgWithFallback, sweepBrokenImages, openModal } = global.GPN.ui;

    const hi = global.GPN.i18n.getLang() === 'hi';
    const phil = global.GPN.BADGE_PHILOSOPHY || {};
    const groups = [
      { tier: 'RARE', title: hi ? '1. रेयर बैज — इलेक्ट्रिक ब्लू (4 बैज)' : '1. Rare Badges — Electric Blue', cls: '' },
      { tier: 'MYTHIC', title: hi ? '2. मिथिक बैज — क्रिमसन रेड (4 बैज)' : '2. Mythic Badges — Crimson Red', cls: ' is-mythic' },
      { tier: 'LEGENDARY', title: hi ? '3. लेजेंडरी बैज — रॉयल गोल्ड (सुपर-रेयर कूपन पात्र)' : '3. Legendary Badges — Royal Gold (Coupon Eligible)', cls: ' is-legend' },
      { tier: 'SPECIAL', title: hi ? '4. विशेष बैज — एमरल्ड ग्रीन (शिक्षक सम्मान)' : '4. Special Badge — Emerald Green (Faculty)', cls: ' is-special' },
      { tier: 'PODIUM', title: hi ? '5. पोडियम रैंक बैज (रैंक 1–3)' : '5. Podium Rank Badges (Leaderboard Positions)', cls: ' is-podium' }
    ];

    let html =
      '<div class="lb-guide-scope-banner">' +
        '<strong>' + (hi ? 'महत्वपूर्ण: ये 3D अचीवमेंट बैज केवल ऑफ़लाइन सेंटर के छात्रों के लिए हैं' : 'Offline Center Students Only (Sector 62, Noida)') + '</strong><br>' +
        (hi
          ? 'यह बैज प्रणाली ऑफ़लाइन उपस्थिति, नोट्स अनुशासन और मासिक 5-टेस्ट पर आधारित है। ऑनलाइन परीक्षा बोर्ड शुद्ध अंकों की मेरिट पर आधारित होता है। बैज कभी भी शुद्ध अंकों की रैंक नहीं बदलते।'
          : 'These 12 student achievement badges recognise offline attendance, regular study habits, and Monthly 5-Test milestones. Online Exams Board ranks students purely by programme test marks. Badges never alter pure-mark ranks.') +
      '</div>';

    groups.forEach((g) => {
      const items = catalogList.filter((b) => String(b.tier || 'RARE').toUpperCase() === g.tier);
      if (!items.length) return;
      const tMeta = (global.GPN.BADGE_TIERS && global.GPN.BADGE_TIERS[g.tier]) || {};
      html +=
        '<div class="lb-tier-title' + g.cls + '">' +
          '<span>' + esc(g.title) + '</span>' +
          tierPillHtml(g.tier, items.length + ' Badge' + (items.length === 1 ? '' : 's')) +
        '</div>' +
        (tMeta.note ? '<p class="gpn-muted gpn-text-xs gpn-mt-0 gpn-mb-sm">' + esc(tMeta.note) + '</p>' : '') +
        '<div class="gpn-row-list">' +
          items.map((b) => {
            const cnt = resolveHolderCount(b.badge_key, b.server_badge_key, b.holders_count);
            const popId = registerBadgePopup(Object.assign({}, b, { holderCount: cnt }));
            const rwCallout = b.reward_label
              ? '<div class="lb-reward-callout">' + esc(b.reward_label) + '</div>'
              : (b.couponEligible ? '<div class="lb-reward-callout">Super-Rare Reward Coupon Eligible</div>' : '');
            const countChip = (!b.isPodium && !b.isFacultySpecial)
              ? '<span class="gpn-badge gpn-badge-info">' + esc(cnt) + ' own</span>'
              : (b.isFacultySpecial
                  ? '<span class="lb-tier-pill is-special">Faculty Only</span>'
                  : '<span class="lb-tier-pill is-podium">Rank #' + esc(b.rank || '') + '</span>');

            const subLine = b.animal
              ? '<div class="gpn-muted gpn-text-xs gpn-mt-xs">' + (b.isFacultySpecial ? 'Subject: ' : 'Totem: ') + '<strong>' + esc(b.animal) + '</strong>' + (b.coreQuality ? ' &middot; ' + esc(b.coreQuality) : '') + '</div>'
              : (b.coreQuality ? '<div class="lb-quality-line">' + esc(b.coreQuality) + '</div>' : '');

            return (
              '<div class="gpn-row is-clickable is-cyan" data-bpop="' + esc(popId) + '" role="button" tabindex="0">' +
                '<div class="gpn-row-main">' +
                  '<div class="gpn-row-left">' +
                    imgWithFallback(b.iconUrl, b.filename || b.badge_key, b.title, 'gpn-r2-ico gpn-r2-ico-lg gpn-r2-ico-cyan') +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(b.title) + '</span>' + countChip + '</div>' +
                      subLine +
                      (b.tagline ? '<div class="lb-tagline-line">&ldquo;' + esc(b.tagline) + '&rdquo;</div>' : '') +
                      '<div class="gpn-muted gpn-text-sm gpn-mt-sm">' + esc(b.meaning || '') + '</div>' +
                      (b.message ? '<div class="lb-msg-quote">&ldquo;' + esc(b.message) + '&rdquo;</div>' : '') +
                      rwCallout +
                    '</div>' +
                  '</div>' +
                  '<div class="gpn-row-right"><span class="gpn-row-chev" aria-hidden="true">&rsaquo;</span></div>' +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>';
    });

    if (phil && Array.isArray(phil.pillars)) {
      html +=
        '<div class="lb-philosophy-box">' +
          '<h4>' + esc(phil.heading || 'GPN BADGE PHILOSOPHY') + '</h4>' +
          '<p class="gpn-mt-0 gpn-mb-sm">' + esc(phil.lead || '') + '</p>' +
          '<ul class="gpn-arrow-list gpn-mb-sm gpn-text-sm">' +
            phil.pillars.map((p) => '<li>' + esc(p) + '</li>').join('') +
          '</ul>' +
          '<div class="gpn-fw-600 gpn-text-gold">' + esc(phil.closing || '') + '</div>' +
        '</div>';
    }

    openModal(
      hi ? 'ऑफ़लाइन ट्रॉफी गाइड — सभी 16 GPN बैज' : 'Offline Trophy Guide — All 16 GPN Badges',
      html,
      { size: 'lg', centeredZoom: true }
    );
    const modalBody = document.getElementById('gpnModalBody');
    sweepBrokenImages(modalBody);
    wireBadgePopups(modalBody);
  }

  function wireBadgePopups(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll('[data-bpop]').forEach((el) => {
      if (el.dataset.bpopWired === '1') return;
      el.dataset.bpopWired = '1';
      const trigger = (ev) => {
        if (ev) ev.stopPropagation();
        const info = badgePopupRegistry[el.dataset.bpop];
        if (info) openBadgeDetailPopup(info);
      };
      el.addEventListener('click', trigger);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          trigger(e);
        }
      });
    });
  }

  /* ==========================================================================
   * 03. LIVE VPS CATALOG SYNC & EARNED BADGE ENRICHMENT
   * ========================================================================== */
  function normalizeBadges(rawBadges, allowBadges) {
    if (!allowBadges || !Array.isArray(rawBadges)) return [];
    return rawBadges.map((b) => {
      if (typeof b === 'string') {
        const mk = resolveMasterKey(b);
        const cat = catalogByKey[mk] || (typeof global.GPN.getBadgeMeta === 'function' ? global.GPN.getBadgeMeta(mk) : null);
        return cat ? Object.assign({}, cat) : { badge_key: mk || b, title: b, tier: 'RARE', iconUrl: r2Badge('badge-faculty-star.png') };
      }
      const mk = resolveMasterKey(b);
      const merged = (typeof global.GPN.enrichEarnedBadge === 'function')
        ? global.GPN.enrichEarnedBadge(Object.assign({}, b, { badge_key: mk || b.badge_key }))
        : b;
      const cat = catalogByKey[mk] || {};
      return Object.assign({}, cat, merged, {
        badge_key: (merged && merged.badge_key) || mk || 'badge',
        server_badge_key: String(b.badge_key || b.key || (cat && cat.server_badge_key) || mk),
        title: (cat && cat.title) || (merged && merged.title) || b.title || mk,
        tier: String((cat && cat.tier) || (merged && merged.tier) || 'RARE').toUpperCase(),
        iconUrl: (cat && cat.iconUrl) || (merged && merged.iconUrl) || r2Badge('badge-faculty-star.png'),
        holderCount: b.holderCount ?? b.holder_count ?? cat.holders_count,
        discountSummary: b.discountSummary || cat.reward_label || '',
        reward_label: b.reward_label || b.rewardLabel || cat.reward_label || '',
        coupon_code: b.coupon_code || b.couponCode || ''
      });
    });
  }

  function absorbBadgeCounts(data, rows) {
    if (data && data.badgeCounts && typeof data.badgeCounts === 'object') {
      Object.keys(data.badgeCounts).forEach((k) => {
        const val = Number(data.badgeCounts[k]) || 0;
        const mk = resolveMasterKey(k);
        badgeTotalCounts[k] = val;
        if (mk) badgeTotalCounts[mk] = val;
      });
    }
    if (data && data.badgeClassCounts && typeof data.badgeClassCounts === 'object') {
      Object.keys(data.badgeClassCounts).forEach((k) => {
        const mk = resolveMasterKey(k);
        badgeClassCounts[k] = data.badgeClassCounts[k];
        if (mk) badgeClassCounts[mk] = data.badgeClassCounts[k];
      });
    }
    if (Array.isArray(rows) && rows.length && !Object.keys(badgeTotalCounts).length) {
      rows.forEach((r) => {
        const seen = new Set();
        (r.badges || []).forEach((b) => {
          const mk = resolveMasterKey(b);
          if (!mk || seen.has(mk)) return;
          seen.add(mk);
          badgeTotalCounts[mk] = (badgeTotalCounts[mk] || 0) + 1;
        });
      });
    }
  }

  async function loadBadgeCatalog() {
    try {
      const res = await global.GPN.api('offline.badges.catalog', {}, { silentAuthRedirect: true });
      if (res && res.ok && res.data) {
        if (res.data.badgeCounts) absorbBadgeCounts({ badgeCounts: res.data.badgeCounts }, []);
        if (res.data.badgeClassCounts) absorbBadgeCounts({ badgeClassCounts: res.data.badgeClassCounts }, []);
        const rawCat = res.data.catalog || res.data.badges || [];
        if (Array.isArray(rawCat) && rawCat.length) {
          const mapped = rawCat.map((item) => {
            const mk = resolveMasterKey(item);
            return Object.assign({}, item, {
              badge_key: mk || item.badge_key || item.key || item.id,
              server_badge_key: item.badge_key || item.key || item.id
            });
          });
          catalogList = global.GPN.mergeBadgeCatalog(mapped, { includePodium: true, includeSpecial: true });
          indexCatalog(catalogList);
        }
        const pod = res.data.podium || res.data.podiumIcons || {};
        if (pod[1] || pod.rank1) podiumIcons[1] = global.GPN.r2Url(pod[1] || pod.rank1);
        if (pod[2] || pod.rank2) podiumIcons[2] = global.GPN.r2Url(pod[2] || pod.rank2);
        if (pod[3] || pod.rank3) podiumIcons[3] = global.GPN.r2Url(pod[3] || pod.rank3);
      }
    } catch (e) {}
  }

  global.GPN_LB_GUIDE = {
    PODIUM_DEFAULT,
    LEGACY_KEY_MAP,
    resolveMasterKey,
    tierClass,
    tierPillHtml,
    loadBadgeCatalog,
    absorbBadgeCounts,
    normalizeBadges,
    registerBadgePopup,
    resetBadgePopupRegistry,
    openBadgeDetailPopup,
    openTrophyGuideModal,
    wireBadgePopups,
    getCatalogList: () => catalogList,
    getCatalogByKey: () => catalogByKey,
    getPodiumIcons: () => podiumIcons,
    getPodiumUrl: (rank) => podiumIcons[rank] || PODIUM_DEFAULT[rank] || ''
  };
})(window);
