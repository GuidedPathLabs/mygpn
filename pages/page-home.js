/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-home.js
 * Role: Public Homepage Controller (index.html)
 *   - Cooperates seamlessly with index.html's Frame-1 instant splash starter
 *     (never double-starts or resets a splash already running; acts as safe
 *     fallback if an older cached shell is loaded)
 *   - ?embed=1 Blogger iframe mode adjustments (chrome-free)
 *   - Unified 2-row sticky Topbar, 3-Zone Widgets, Marquee & 2-line Footer
 *   - Active Session Resume Banner with lazy auth.me full-name hydration
 *   - 0ms cached "At a Glance" Counters, APP_HOME Announcements & live Office
 *     Hours sync + single deduplicated background refresh
 *   - Bilingual EN/HI live updates (gpn:langchange)
 *   - Zero WhatsApp FAB | Zero inline styling | Zero diagonal arrows
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN)
 * ============================================================================ */

(function (global) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  let booted = false;

  /* ==========================================================================
   * 01. SPLASH SCREEN HANDOFF & FALLBACK CHOREOGRAPHY
   *     If index.html's inline Frame-1 starter already launched the splash,
   *     respect its live timer and avoid attaching duplicate listeners/loops.
   * ========================================================================== */
  function initSplashFallback() {
    const el = $('gpnSplash');
    const root = document.documentElement;
    if (!el) return;

    if (root.classList.contains('gpn-splash-skip') || global.__GPN_SPLASH_DONE__) {
      if (el.parentNode) el.parentNode.removeChild(el);
      root.classList.remove('gpn-splash-active');
      root.classList.add('gpn-anim-ready');
      return;
    }

    /* Frame-1 starter in index.html is already running cleanly */
    if (global.__GPN_SPLASH_STARTED__) {
      return;
    }
    global.__GPN_SPLASH_STARTED__ = true;

    const pctEl = $('gpnSplashPct');
    let started = false;
    let dismissed = false;
    let animStartTs = 0;
    let pctRafId = null;

    const SHOW_DURATION_MS = 4350;
    const BAR_DELAY_MS = 2100;
    const BAR_DUR_MS = 1950;
    const SKIP_UNLOCK_MS = 1800;
    const MAX_FAILSAFE_MS = 6500;

    function dismissSplash() {
      if (dismissed || global.__GPN_SPLASH_DONE__) return;
      dismissed = true;
      global.__GPN_SPLASH_DONE__ = true;
      if (pctRafId) {
        try { global.cancelAnimationFrame(pctRafId); } catch (e) {}
        pctRafId = null;
      }
      if (pctEl) pctEl.textContent = '100%';
      el.classList.add('is-exiting');
      root.classList.remove('gpn-splash-active');
      root.classList.add('gpn-anim-ready');
      global.setTimeout(() => {
        el.classList.add('is-gone');
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 500);
    }

    function tickProgressPct() {
      if (dismissed || global.__GPN_SPLASH_DONE__ || !pctEl) return;
      const elapsed = Date.now() - animStartTs;
      if (elapsed <= BAR_DELAY_MS) {
        pctEl.textContent = '0%';
      } else {
        const t = Math.min(1, (elapsed - BAR_DELAY_MS) / BAR_DUR_MS);
        const eased = 1 - Math.pow(1 - t, 1.75);
        pctEl.textContent = Math.min(100, Math.max(1, Math.round(eased * 100))) + '%';
        if (t >= 1) return;
      }
      pctRafId = global.requestAnimationFrame(tickProgressPct);
    }

    function beginChoreography() {
      if (started || dismissed || global.__GPN_SPLASH_DONE__) return;
      started = true;
      const raf = global.requestAnimationFrame || ((fn) => global.setTimeout(fn, 16));
      raf(() => {
        if (dismissed || global.__GPN_SPLASH_DONE__) return;
        animStartTs = Date.now();
        global.__GPN_SPLASH_START_TS__ = animStartTs;
        el.classList.add('is-running');
        if (pctEl && global.requestAnimationFrame) {
          pctRafId = global.requestAnimationFrame(tickProgressPct);
        }
        global.setTimeout(dismissSplash, SHOW_DURATION_MS);
      });
    }

    global.__GPN_DISMISS_SPLASH__ = dismissSplash;

    if (document.visibilityState === 'hidden') {
      document.addEventListener('visibilitychange', function onVis() {
        if (document.visibilityState !== 'hidden') {
          document.removeEventListener('visibilitychange', onVis);
          beginChoreography();
        }
      });
    } else {
      beginChoreography();
    }

    el.addEventListener('click', () => {
      if (animStartTs && (Date.now() - animStartTs) > SKIP_UNLOCK_MS) {
        dismissSplash();
      }
    });

    global.setTimeout(dismissSplash, MAX_FAILSAFE_MS);
  }

  initSplashFallback();

  /* ==========================================================================
   * 02. HOMEPAGE RUNTIME CONTROLLER
   * ========================================================================== */
  function boot() {
    if (booted) return;
    booted = true;

    const GPN = global.GPN || {};
    if (!GPN.ui) return;

    const { esc, sanitizeRichHtml, resolveCounterValue, r2Icon } = GPN.ui;
    const isEmb = typeof GPN.isEmbedMode === 'function' ? GPN.isEmbedMode() : false;
    const R2_ANN_ICO = (GPN.URLS && GPN.URLS.ICON_ANNOUNCEMENTS) || GPN.r2IconUrl('icon-announcements.png');

    /* 1. Embed Mode (?embed=1 inside Blogger /gpn-hub) Adjustments */
    if (isEmb) {
      document.body.classList.add('is-embed');
      const stCard = $('cardStudent');
      const prCard = $('cardParent');
      if (stCard) stCard.href = './login.html?role=student&embed=1';
      if (prCard) prCard.href = './login.html?role=parent&embed=1';

      [
        'cardResources', 'cardEstore', 'pillToppers',
        'qlinkCourses', 'qlinkSchedule', 'qlinkAdmission',
        'qlinkAbout', 'qlinkContact', 'qlinkLocate', 'qlinkChannels'
      ].forEach((id) => {
        const node = $(id);
        if (node) {
          node.setAttribute('target', '_blank');
          node.setAttribute('rel', 'noopener noreferrer');
        }
      });
    }

    /* 2. Mount Unified 2-Row Frameless Sticky Topbar (Suppressed in ?embed=1) */
    if (!isEmb) {
      GPN.renderTopbar('gpnTopbarSlot', { helpTopic: 'home' });
    }

    function syncLocalizedBadges() {
      const isHi = GPN.i18n && GPN.i18n.getLang() === 'hi';
      const tagEs = $('tagEstore');
      const tagCr = $('tagCourses');
      const tagSc = $('tagSchedule');
      const lblSc = $('lblQlinkSchedule');
      const subSc = $('subQlinkSchedule');
      const lblAd = $('lblQlinkAdmission');
      const subAd = $('subQlinkAdmission');

      if (tagEs) tagEs.textContent = isHi ? 'बुकलेट व पैक' : 'Packs';
      if (tagCr) tagCr.textContent = 'Nursery\u201312';
      if (tagSc) tagSc.textContent = isHi ? 'आज IST' : 'Today IST';
      if (lblSc) lblSc.textContent = isHi ? 'लाइव क्लास शेड्यूल' : 'Live Class Schedule';
      if (subSc) {
        subSc.textContent = isHi
          ? 'आज की लाइव बैच टाइमिंग व 1-टैप Google Calendar रिमाइंडर'
          : "Today's Live Batch Timings & 1-Tap Google Calendar Reminders";
      }
      if (lblAd) lblAd.textContent = isHi ? 'ऑफ़लाइन प्रवेश फॉर्म' : 'Offline Admission Form';
      if (subAd) {
        subAd.textContent = isHi
          ? 'सेक्टर 62 ऑफ़लाइन केंद्र बैच (Nursery\u2013Class 12) प्रवेश'
          : 'Enroll for Sector 62 Offline Center Batches (Nursery\u2013Class 12)';
      }
    }

    /* 3. Active Session Resume Banner (SessionStorage Only — Full Name + ID) */
    function formatResumeLabel(user) {
      if (!user || !user.userId) return '';
      const uid = String(user.userId).trim();
      const rawName = String(user.fullName || user.displayName || user.name || '').trim();
      if (rawName && rawName.toUpperCase() !== uid.toUpperCase()) {
        return rawName + ' (' + uid + ')';
      }
      return uid;
    }

    function renderSessionResume() {
      const banner = $('homeResumeBanner');
      const txt = $('homeResumeText');
      if (!banner || !txt || !GPN.auth) return;

      const user = GPN.auth.getUser();
      const tok = GPN.auth.getToken();
      if (!tok || !user || !user.userId) {
        banner.classList.add('gpn-hidden');
        return;
      }

      const role = String(user.role || '').toUpperCase();
      let dest = './portal.html';
      if (['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(role)) dest = './admin.html';
      else if (role === 'CUSTOMER') dest = './estore.html#purchases';

      banner.href = dest;
      if (isEmb) banner.setAttribute('target', '_top');

      txt.textContent = GPN.t('continue_as', 'Continue as') + ' ' + formatResumeLabel(user);
      banner.classList.remove('gpn-hidden');

      /* Auto-hydrate full name once if stale sessionStorage only held raw userId */
      const curName = String(user.fullName || user.displayName || user.name || '').trim();
      if ((!curName || curName.toUpperCase() === String(user.userId).trim().toUpperCase()) && !banner.dataset.hydrated) {
        banner.dataset.hydrated = '1';
        GPN.api('auth.me', {}, { silentAuthRedirect: true }).then((res) => {
          if (!res || !res.ok || !res.data) return;
          const freshUser = (res.data.user && typeof res.data.user === 'object') ? res.data.user : res.data;
          if (freshUser && freshUser.userId) {
            if (typeof GPN.auth.setUser === 'function') GPN.auth.setUser(freshUser);
            txt.textContent = GPN.t('continue_as', 'Continue as') + ' ' + formatResumeLabel(freshUser);
          }
        }).catch(() => {});
      }
    }

    /* 4. Render "At a Glance" Counters (Label_EN / Label_HI & Display_Order) */
    function renderCounters(bundle) {
      const grid = $('homeStatGrid');
      if (!grid) return;

      const raw = (bundle && Array.isArray(bundle.counters)) ? bundle.counters : [];
      const active = raw.filter((c) => {
        if (!c) return false;
        const mode = String(c.Mode || 'LIVE_AUTO').trim().toUpperCase();
        return mode !== 'HIDDEN' && String(c.Status || 'ACTIVE').trim().toUpperCase() === 'ACTIVE';
      }).sort((a, b) => (
        Number(a.Display_Order ?? a.Sort_Order ?? 50) - Number(b.Display_Order ?? b.Sort_Order ?? 50)
      ));

      if (!active.length) {
        grid.innerHTML = '';
        grid.classList.add('gpn-hidden');
        return;
      }

      const isHi = GPN.i18n && GPN.i18n.getLang() === 'hi';
      grid.innerHTML = active.map((c) => {
        const val = resolveCounterValue(c);
        const lbl = isHi
          ? (c.Label_HI || c.Label_Hi || c.Label_EN || c.Label || c.Title || c.Key || '')
          : (c.Label_EN || c.Label || c.Title || c.Key || '');
        const ico = String(c.Icon || '').trim();
        const icoHtml = ico
          ? (/^https:\/\//i.test(ico)
              ? '<div class="gpn-stat-ico" aria-hidden="true">' + r2Icon(GPN.r2Url(ico), 'logo', 'gpn-r2-ico-md') + '</div>'
              : '<div class="gpn-stat-ico" aria-hidden="true">' + esc(ico) + '</div>')
          : '';
        return (
          '<div class="gpn-stat-box">' +
            icoHtml +
            '<div class="gpn-stat-val">' + esc(val) + '</div>' +
            '<div class="gpn-stat-lbl">' + esc(lbl) + '</div>' +
          '</div>'
        );
      }).join('');

      grid.classList.remove('gpn-hidden');
      GPN.ui.sweepBrokenImages(grid);
    }

    /* 5. Render Non-Marquee APP_HOME Announcements (Strict Empty = 0px Hidden) */
    function renderHomeAnnouncements(bundle) {
      const sec = $('homeAnnSection');
      const listEl = $('homeAnnList');
      if (!sec || !listEl) return;

      const anns = (bundle && Array.isArray(bundle.announcements)) ? bundle.announcements : [];
      const homeCards = anns.filter((a) => {
        if (!a) return false;
        const mode = String(a.Display_Mode || 'CARD').trim().toUpperCase();
        if (mode === 'MARQUEE') return false;
        let surfaces = [];
        try {
          surfaces = Array.isArray(a.Target_Surfaces_JSON)
            ? a.Target_Surfaces_JSON
            : JSON.parse(String(a.Target_Surfaces_JSON || '[]'));
        } catch (e) {}
        if (!surfaces.length) return true;
        return surfaces.some((s) => ['APP_HOME', 'HOMEPAGE', 'ALL'].includes(String(s || '').trim().toUpperCase()));
      });

      if (!homeCards.length) {
        listEl.innerHTML = '';
        sec.classList.add('gpn-hidden');
        return;
      }

      listEl.innerHTML = homeCards.map((a) => {
        const pinned = a.Is_Pinned === true || String(a.Is_Pinned || '').toUpperCase() === 'TRUE';
        const prio = String(a.Priority || '').trim().toUpperCase();
        const ctaUrl = String(a.CTA_URL || '').trim();
        const ctaLabel = String(a.CTA_Label || '').trim();
        const badge = pinned
          ? '<span class="gpn-badge gpn-badge-gold">PINNED</span>'
          : ((prio === 'URGENT' || prio === 'HIGH') ? '<span class="gpn-badge gpn-badge-warn">' + esc(prio) + '</span>' : '');
        const ctaHtml = (ctaUrl && /^https:\/\//i.test(ctaUrl) && ctaLabel)
          ? '<div class="home-ann-cta"><a class="gpn-btn gpn-btn-primary gpn-btn-sm" href="' + esc(ctaUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(ctaLabel) + ' &raquo;</a></div>'
          : '';

        return (
          '<article class="home-ann-card' + (pinned ? ' is-pinned' : '') + '">' +
            '<div class="home-ann-head">' +
              '<div class="home-ann-title">' + r2Icon(R2_ANN_ICO, 'icon-announcements', 'gpn-r2-ico-xs') + '<span>' + esc(a.Title || 'Notice') + '</span></div>' +
              badge +
            '</div>' +
            '<div class="home-ann-body">' + sanitizeRichHtml(a.Message || '') + '</div>' +
            ctaHtml +
          '</article>'
        );
      }).join('');

      sec.classList.remove('gpn-hidden');
      GPN.ui.sweepBrokenImages(listEl);
    }

    function syncBundleOfficeHours(bundle) {
      if (bundle && typeof GPN.ui.setOfficeHours === 'function') {
        GPN.ui.setOfficeHours(bundle);
      }
    }

    /* 6. Boot Sequence: 0ms Instant Paint + Single Deduplicated Background Sync */
    const cachedBundle = GPN.getCachedPublicBundle();
    syncBundleOfficeHours(cachedBundle);
    syncLocalizedBadges();
    renderSessionResume();
    renderCounters(cachedBundle);
    renderHomeAnnouncements(cachedBundle);

    if (!isEmb) {
      GPN.initWidgets('HOMEPAGE');
      GPN.initMarquee('gpnMarqueeBar');
      GPN.initFooter('gpnFooter');
    }
    GPN.registerSW();

    GPN.getPublicBundle({
      onFresh: (fresh, changed) => {
        syncBundleOfficeHours(fresh);
        const grid = $('homeStatGrid');
        if (changed || (grid && !grid.innerHTML)) {
          renderCounters(fresh);
          renderHomeAnnouncements(fresh);
        }
      }
    });

    global.addEventListener('gpn:langchange', () => {
      syncLocalizedBadges();
      renderSessionResume();
      renderCounters(GPN.getCachedPublicBundle());
    });
  }

  if (typeof global.GPN_READY === 'function') {
    global.GPN_READY(boot);
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
