/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-portal.js
 * Role: Pass 4 (File 1) — Student & Parent Portal Page Controller
 *   - Strict pre-requireAuth CUSTOMER (Uxxxx) & Staff role routing
 *   - Array-capable GPN.loadModule() loader (portal-student, portal-parent,
 *     portal-exam) synced with modules/modules.json
 *   - Role/Mode-scoped 3-Zone Widgets (PARENT, OFFLINE, ONLINE, BOTH merge)
 *   - Surface-filtered Portal Announcements & Always-Visible Profile + Logout
 *   - OBS-22: Zero floating WhatsApp FAB (permanently removed)
 *   - OBS-31: Strict sorted drawer & Desktop Rail alignment
 *   - Distraction-free Online Exam Room handoff (window.GPN_PORTAL)
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN)
 * Exposes: window.GPN_PORTAL
 * ============================================================================ */

(function (global) {
  'use strict';

  global.GPN_MODULES = global.GPN_MODULES || {};

  /* Fallback ordered script arrays used only if modules/modules.json is unreachable */
  const FALLBACK_MODULE_SCRIPTS = {
    'portal-student': [
      'mod-portal-student-docs.js',
      'mod-portal-student-academics.js',
      'mod-portal-student-views.js',
      'mod-portal-student.js'
    ],
    'portal-parent': [
      'mod-portal-parent-docs.js',
      'mod-portal-parent-views.js',
      'mod-portal-parent.js'
    ],
    'portal-exam': [
      'mod-portal-exam.js'
    ]
  };

  const VALID_SECTIONS = {
    STUDENT: ['home', 'academics', 'toppers', 'hubs', 'vault'],
    PARENT: ['home', 'fees-cart', 'toppers', 'hubs', 'vault']
  };

  let activeUser = null;
  let activeSection = 'home';
  let shellCtrl = null;
  let booted = false;

  const $ = (id) => document.getElementById(id);

  function getGpn() {
    return global.GPN || {};
  }

  function syncTopbarHelpTopic(topic) {
    document.querySelectorAll('#gpnTopbarSlot [data-gpn-help]').forEach((el) => {
      el.setAttribute('data-gpn-help', topic);
    });
  }

  function parseArrayField(raw) {
    if (Array.isArray(raw)) return raw;
    const s = String(raw || '').trim();
    if (!s) return [];
    if (s.startsWith('[')) {
      try {
        const parsed = JSON.parse(s);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {}
    }
    return s.split(',').map((x) => x.trim()).filter(Boolean);
  }

  function getStudentModes(user) {
    const raw = Array.isArray(user && user.modes)
      ? user.modes.map((m) => String(m).trim().toUpperCase()).filter(Boolean)
      : [];
    const single = String((user && user.mode) || '').trim().toUpperCase();
    const hasOffline = raw.includes('OFFLINE') || single === 'BOTH' || (!raw.length && single !== 'ONLINE');
    const hasOnline = raw.includes('ONLINE') || single === 'ONLINE' || single === 'BOTH';
    return {
      hasOffline,
      hasOnline,
      isOnlineOnly: hasOnline && !hasOffline,
      isOfflineOnly: hasOffline && !hasOnline,
      isBoth: hasOffline && hasOnline
    };
  }

  function readInitialSection(role) {
    const allowed = VALID_SECTIONS[role] || ['home'];
    const rawHash = String(global.location.hash || '').replace(/^#/, '').trim().toLowerCase();
    if (rawHash && allowed.includes(rawHash)) return rawHash;
    return 'home';
  }

  /* ==========================================================================
   * 01. ROLE & MODE-SCOPED 3-ZONE WIDGETS (EMPTY = 0px HIDDEN)
   * ========================================================================== */
  function mountRoleScopedWidgets(user) {
    const GPN = getGpn();
    if (!user || !GPN.initWidgets) return;

    const role = String(user.role || '').toUpperCase();
    if (role === 'PARENT') {
      GPN.initWidgets('PARENT_PORTAL');
      return;
    }

    const m = getStudentModes(user);
    if (m.isOfflineOnly) {
      GPN.initWidgets('OFFLINE_STUDENT');
      return;
    }
    if (m.isOnlineOnly) {
      GPN.initWidgets('ONLINE_STUDENT');
      return;
    }

    /* BOTH Mode Student: merge widgets targeted to OFFLINE_STUDENT, ONLINE_STUDENT, or ALL */
    const zoneMap = {
      TOP: $('gpnZoneTop'),
      MIDDLE: $('gpnZoneMiddle'),
      BOTTOM: $('gpnZoneBottom')
    };

    function paintBothWidgets(bundle) {
      const rawList = (bundle && Array.isArray(bundle.widgets) && bundle.widgets.length)
        ? bundle.widgets
        : ((bundle && Array.isArray(bundle.banners)) ? bundle.banners : []);

      ['TOP', 'MIDDLE', 'BOTTOM'].forEach((zoneName) => {
        const el = zoneMap[zoneName];
        if (!el) return;

        const seenIds = new Set();
        const matched = rawList.filter((w) => {
          if (!w) return false;
          if (String(w.Status || w.status || 'ACTIVE').trim().toUpperCase() !== 'ACTIVE') return false;
          const html = String(w.HTML_Code || w.Custom_HTML || w.Content_HTML || w.html || '').trim();
          if (!html) return false;
          const pages = parseArrayField(w.Target_Pages_JSON || w.Target_Pages || w.pages)
            .map((x) => String(x).toUpperCase());
          const zones = parseArrayField(w.Target_Zones_JSON || w.Target_Zones || w.Zone || w.zone)
            .map((x) => String(x).toUpperCase());
          const pageOk = pages.includes('ALL') || pages.includes('OFFLINE_STUDENT') || pages.includes('ONLINE_STUDENT');
          if (!pageOk || !zones.includes(zoneName)) return false;
          const wid = String(w.Banner_ID || w.Widget_ID || w.id || html.slice(0, 40));
          if (seenIds.has(wid)) return false;
          seenIds.add(wid);
          return true;
        }).sort((a, b) => (
          Number(a.Display_Order ?? a.Sort_Order ?? 50) - Number(b.Display_Order ?? b.Sort_Order ?? 50)
        ));

        if (!matched.length) {
          el.innerHTML = '';
          el.classList.add('gpn-hidden');
          return;
        }

        el.innerHTML = '';
        el.classList.remove('gpn-hidden');
        matched.forEach((w) => {
          const mode = String(w.Render_Mode || w.Display_Mode || 'RAW_HTML').trim().toUpperCase();
          const rawCode = String(w.HTML_Code || w.Custom_HTML || w.Content_HTML || w.html || '').trim();
          const block = document.createElement('div');
          block.className = 'gpn-widget-block';
          if (mode === 'MARQUEE') {
            const plainLen = rawCode.replace(/<[^>]+>/g, '').length;
            const durSec = Math.max(18, Math.min(55, Math.round((plainLen + 20) * 0.24)));
            block.innerHTML =
              '<div class="gpn-marquee-bar" style="--gpn-marquee-dur:' + durSec + 's">' +
                '<div class="gpn-marquee-track"><span class="gpn-marquee-item">' + rawCode + '</span></div>' +
              '</div>';
            if (GPN.ui && GPN.ui.sweepBrokenImages) GPN.ui.sweepBrokenImages(block);
          } else if (typeof GPN.injectHtmlWithScripts === 'function') {
            GPN.injectHtmlWithScripts(block, rawCode);
          }
          el.appendChild(block);
        });
      });
    }

    if (typeof GPN.getCachedPublicBundle === 'function') {
      paintBothWidgets(GPN.getCachedPublicBundle());
    }
    if (typeof GPN.getPublicBundle === 'function') {
      GPN.getPublicBundle({
        onFresh: (fresh, changed) => {
          if (changed) paintBothWidgets(fresh);
        }
      });
    }
  }

  /* ==========================================================================
   * 02. SURFACE-FILTERED PORTAL ANNOUNCEMENTS
   * ========================================================================== */
  async function loadPortalAnnouncements(user) {
    const GPN = getGpn();
    const wrap = $('portalAnnouncements');
    if (!user || !wrap) return;

    const surface = String(user.role || '').toUpperCase() === 'PARENT' ? 'PARENT_PORTAL' : 'STUDENT_PORTAL';
    const res = await GPN.api('promos.portal.announcements', { surface }, { silentAuthRedirect: true });
    if (!res || !res.ok || !res.data || !Array.isArray(res.data.announcements)) return;

    const list = res.data.announcements;
    if (!list.length) {
      wrap.innerHTML = '';
      return;
    }

    const annIco = (GPN.URLS && GPN.URLS.ICON_ANNOUNCEMENTS) || GPN.r2IconUrl('icon-announcements.png');
    wrap.innerHTML = list.slice(0, 3).map((a) => {
      const isPinned = a.Is_Pinned === true || String(a.Is_Pinned).toUpperCase() === 'TRUE';
      const ctaUrl = String(a.CTA_URL || '').trim();
      const ctaLabel = GPN.ui.esc(a.CTA_Label || 'Open');
      return (
        '<div class="portal-ann-card' + (isPinned ? ' pinned' : '') + '">' +
          '<div class="gpn-between">' +
            '<span class="portal-ann-title">' +
              GPN.ui.r2Icon(annIco, 'icon-announcements', 'gpn-r2-ico-xs') +
              '<span>' + GPN.ui.esc(a.Title) + '</span>' +
            '</span>' +
            (isPinned ? '<span class="gpn-badge gpn-badge-gold">Pinned</span>' : '') +
          '</div>' +
          '<div class="portal-ann-body">' + GPN.ui.sanitizeRichHtml(a.Message) + '</div>' +
          (ctaUrl
            ? '<div class="gpn-mt-sm"><a class="gpn-btn gpn-btn-primary gpn-btn-xs" href="' + GPN.ui.esc(ctaUrl) + '" target="_blank" rel="noopener noreferrer">' + ctaLabel + ' &raquo;</a></div>'
            : '') +
        '</div>'
      );
    }).join('');

    if (GPN.ui && GPN.ui.sweepBrokenImages) GPN.ui.sweepBrokenImages(wrap);
  }

  /* ==========================================================================
   * 03. ARRAY-CAPABLE MODULE LOADER & SECTION / EXAM ROOM ROUTER
   * ========================================================================== */
  async function openSection(sectionId) {
    const GPN = getGpn();
    if (!activeUser) return;

    const target = String(sectionId || 'home').trim().toLowerCase() || 'home';
    activeSection = target;

    document.body.classList.remove('exam-room-active');
    if (GPN.pwa && typeof GPN.pwa.syncUI === 'function') GPN.pwa.syncUI();
    if (shellCtrl && typeof shellCtrl.setActive === 'function') shellCtrl.setActive(target);

    const main = $('portalMain');
    if (!main) return;
    main.innerHTML = '<div class="gpn-card">' + GPN.ui.skeletonRows(4) + '</div>';

    const modId = activeUser.role === 'PARENT' ? 'portal-parent' : 'portal-student';

    try {
      const handler = await GPN.loadModule(modId, { scripts: FALLBACK_MODULE_SCRIPTS[modId] });
      if (!handler || typeof handler.render !== 'function') {
        throw new Error('Portal module "' + modId + '" is not ready yet.');
      }
      await handler.render(main, activeUser, { section: target });
      if (typeof GPN.hydrateAssets === 'function') GPN.hydrateAssets(main);
      if (GPN.ui && typeof GPN.ui.sweepBrokenImages === 'function') GPN.ui.sweepBrokenImages(main);
    } catch (err) {
      main.innerHTML =
        '<div class="gpn-alert gpn-alert-err">' +
          GPN.ui.esc((err && err.message) || 'Failed to load portal section.') +
        '</div>';
    }
  }

  async function openExamRoom(examContext) {
    const GPN = getGpn();
    const main = $('portalMain');
    if (!activeUser || !main) return;

    document.body.classList.add('exam-room-active');
    if (GPN.pwa && typeof GPN.pwa.syncUI === 'function') GPN.pwa.syncUI();
    main.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-center gpn-muted">Entering distraction-free Online Exam Room...</div>' +
      '</div>';

    try {
      const handler = await GPN.loadModule('portal-exam', { scripts: FALLBACK_MODULE_SCRIPTS['portal-exam'] });
      if (!handler || typeof handler.render !== 'function') {
        throw new Error('Online Exam Room module is not available yet.');
      }
      await handler.render(main, activeUser, Object.assign({}, examContext || {}, {
        onExit() {
          document.body.classList.remove('exam-room-active');
          if (GPN.pwa && typeof GPN.pwa.syncUI === 'function') GPN.pwa.syncUI();
          openSection(activeSection || 'home');
        }
      }));
    } catch (err) {
      document.body.classList.remove('exam-room-active');
      if (GPN.pwa && typeof GPN.pwa.syncUI === 'function') GPN.pwa.syncUI();
      main.innerHTML =
        '<div class="gpn-alert gpn-alert-err">' +
          GPN.ui.esc((err && err.message) || 'Failed to launch Online Exam Room.') +
        '</div>';
    }
  }

  global.GPN_PORTAL = {
    openSection,
    openExamRoom,
    getUser: () => activeUser,
    getActiveSection: () => activeSection,
    refreshAnnouncements: () => (activeUser ? loadPortalAnnouncements(activeUser) : Promise.resolve())
  };

  /* ==========================================================================
   * 04. UNIFIED PWA APP SHELL & OBS-31 DRAWER / RAIL ALIGNMENT
   * ========================================================================== */
  function buildAndMountPortalShell() {
    const GPN = getGpn();
    if (!activeUser || !GPN.ui || typeof GPN.ui.renderAppShell !== 'function') return;

    const U = GPN.URLS || {};
    const vaultIco = U.ICON_VAULT || GPN.r2IconUrl('icon-vault.png');
    const isParent = activeUser.role === 'PARENT';
    const studentModes = isParent ? { isOnlineOnly: false } : getStudentModes(activeUser);

    let navItems;
    if (isParent) {
      navItems = [
        {
          id: 'home',
          iconUrl: U.NAV_HOME,
          fallbackKey: 'nav-home',
          label: GPN.t('nav_overview', 'Overview'),
          shortLabel: GPN.t('nav_overview', 'Overview')
        },
        {
          id: 'fees-cart',
          iconUrl: U.ICON_FINANCE,
          fallbackKey: 'icon-finance',
          label: GPN.t('nav_fees_cart', 'Fees & Cart'),
          shortLabel: GPN.t('nav_fees_cart', 'Fees & Cart')
        },
        {
          id: 'toppers',
          iconUrl: U.ICON_TOPPERS,
          fallbackKey: 'icon-toppers-leaderboard',
          label: GPN.t('nav_toppers', 'Toppers'),
          shortLabel: GPN.t('nav_toppers', 'Toppers')
        },
        {
          id: 'estore',
          iconUrl: U.ICON_ESTORE,
          fallbackKey: 'estore-shop',
          label: GPN.t('nav_estore', 'E-Store'),
          shortLabel: GPN.t('nav_estore', 'E-Store'),
          href: './estore.html'
        }
      ];
    } else {
      navItems = [
        {
          id: 'home',
          iconUrl: U.NAV_HOME,
          fallbackKey: 'nav-home',
          label: GPN.t('nav_home', 'Home'),
          shortLabel: GPN.t('nav_home', 'Home')
        },
        {
          id: 'academics',
          iconUrl: studentModes.isOnlineOnly ? U.ICON_ONLINE_BOARD : U.ICON_BATCHES,
          fallbackKey: studentModes.isOnlineOnly ? 'icon-online-board' : 'icon-batches',
          label: studentModes.isOnlineOnly ? 'Online Exams' : 'Coaching / Exams',
          shortLabel: studentModes.isOnlineOnly ? 'Exams' : 'Coaching'
        },
        {
          id: 'toppers',
          iconUrl: U.ICON_TOPPERS,
          fallbackKey: 'icon-toppers-leaderboard',
          label: GPN.t('nav_toppers', 'Toppers'),
          shortLabel: GPN.t('nav_toppers', 'Toppers')
        },
        {
          id: 'estore',
          iconUrl: U.ICON_ESTORE,
          fallbackKey: 'estore-shop',
          label: GPN.t('nav_estore', 'E-Store'),
          shortLabel: GPN.t('nav_estore', 'E-Store'),
          href: './estore.html'
        }
      ];
    }

    /* OBS-31 aligned Quick Links: core-shell.js keeps Vault in slot #3 of the
     * mobile drawer and automatically deduplicates Live Class Schedule & Resources Hub. */
    const drawerExtras = [];
    if (!studentModes.isOnlineOnly) {
      drawerExtras.push({
        id: 'schedule-link',
        iconUrl: U.ICON_CLASS_SCHEDULES,
        fallbackKey: 'icon-class-schedules',
        label: GPN.t('menu_schedule', 'Live Class Schedule'),
        href: './schedule.html'
      });
    }
    drawerExtras.push({
      id: 'vault',
      iconUrl: vaultIco,
      fallbackKey: 'icon-vault',
      label: GPN.t('menu_vault', 'Receipts & Report Vault')
    });
    drawerExtras.push({
      id: 'resources-link',
      iconUrl: U.ICON_STUDY_FILES,
      fallbackKey: 'icon-study-files',
      label: GPN.t('menu_hubs', 'Resources Hub'),
      href: './resources.html'
    });

    shellCtrl = GPN.ui.renderAppShell({
      railId: 'portalRail',
      railTitle: isParent ? 'Parent Portal' : 'Student Portal',
      moreLabel: GPN.t('nav_menu', 'Menu'),
      user: activeUser,
      items: navItems,
      bottomItems: navItems,
      drawerItems: drawerExtras,
      pageName: isParent ? 'Parent Portal' : 'Student Portal',
      helpTopic: isParent ? 'parent-login' : 'student-login',
      onSelect(id) {
        openSection(id);
      }
    });

    if (shellCtrl && typeof shellCtrl.setActive === 'function') {
      shellCtrl.setActive(activeSection);
    }
  }

  /* ==========================================================================
   * 05. AUTHENTICATION BOOT & IDENTITY BAR HYDRATION
   * ========================================================================== */
  function hydrateIdentityBar(user) {
    const GPN = getGpn();
    const isParent = user.role === 'PARENT';
    const modes = isParent ? null : getStudentModes(user);
    const modeLabel = isParent
      ? 'Parent'
      : (modes.isBoth ? 'Offline + Online' : (modes.isOnlineOnly ? 'Online' : 'Offline'));

    const roleIco = $('portalRoleIcon');
    if (roleIco) {
      roleIco.dataset.gpnFbApplied = '0';
      roleIco.dataset.fallbackKey = isParent ? 'parent-portal' : 'student-portal';
      roleIco.src = isParent
        ? ((GPN.URLS && GPN.URLS.ICON_PARENT_PORTAL) || GPN.r2IconUrl('parent-portal.png'))
        : ((GPN.URLS && GPN.URLS.ICON_STUDENT_PORTAL) || GPN.r2IconUrl('student-portal.png'));
      roleIco.alt = isParent ? 'Parent Portal' : 'Student Portal';
    }

    const nameEl = $('portalNameHeading');
    if (nameEl) {
      nameEl.innerHTML =
        '<span>' + GPN.ui.esc(user.displayName || user.fullName || user.name || user.userId) + '</span>' +
        '<span class="gpn-badge gpn-badge-info">' + GPN.ui.esc(user.userId) + '</span>' +
        '<span class="gpn-badge gpn-badge-gold">' + GPN.ui.esc(modeLabel) + '</span>';
    }

    const metaEl = $('portalIdentity');
    if (metaEl) {
      metaEl.textContent =
        (user.className ? (user.className + ' \u00B7 ') : '') +
        (isParent ? 'Parent Executive Portal' : 'Student Master Portal') +
        ' \u00B7 Guided Path Noida';
    }

    syncTopbarHelpTopic(isParent ? 'parent-login' : 'student-login');

    const profileBtn = $('btnPortalProfile');
    if (profileBtn && profileBtn.dataset.gpnBound !== '1') {
      profileBtn.dataset.gpnBound = '1';
      profileBtn.addEventListener('click', () => GPN.openProfileModal());
    }

    const logoutBtn = $('btnPortalLogout');
    if (logoutBtn && logoutBtn.dataset.gpnBound !== '1') {
      logoutBtn.dataset.gpnBound = '1';
      logoutBtn.addEventListener('click', () => GPN.auth.logout('index.html'));
    }
  }

  async function boot() {
    if (booted) return;
    booted = true;

    const GPN = getGpn();

    /* 1. Mount Unified Topbar, Marquee & Fixed 2-Line Footer immediately */
    GPN.renderTopbar('gpnTopbarSlot', { helpTopic: 'student-login' });
    GPN.initMarquee('gpnMarqueeBar');
    GPN.initFooter('gpnFooter');
    GPN.registerSW();

    /* 2. Pre-requireAuth External Customer (Uxxxx) Guard */
    const cachedUser = GPN.auth.getUser();
    if (cachedUser && cachedUser.role === 'CUSTOMER') {
      global.location.replace('./estore.html#purchases');
      return;
    }

    const token = GPN.auth.getToken();
    if (!token) {
      global.location.replace('./login.html');
      return;
    }

    /* 3. Verify live session via auth.me BEFORE role guard */
    const meRes = await GPN.api('auth.me', {}, { silentAuthRedirect: true });
    const liveUser = (meRes && meRes.ok && meRes.data)
      ? (meRes.data.user || meRes.data)
      : null;

    if (!liveUser || !liveUser.role) {
      GPN.auth.clearSession();
      global.location.replace('./login.html');
      return;
    }

    GPN.auth.setSession(token, liveUser);

    if (liveUser.role === 'CUSTOMER') {
      global.location.replace('./estore.html#purchases');
      return;
    }
    if (['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(liveUser.role)) {
      global.location.replace('./admin.html');
      return;
    }
    if (!['STUDENT', 'PARENT'].includes(liveUser.role)) {
      global.location.replace('./index.html');
      return;
    }

    activeUser = liveUser;
    hydrateIdentityBar(activeUser);

    if (activeUser.mustChangePassword) {
      GPN.openChangePasswordModal(true);
      return;
    }

    /* 4. Mount Role-Scoped 3-Zone Widgets & Surface Announcements (OBS-22: Zero WhatsApp FAB) */
    mountRoleScopedWidgets(activeUser);
    loadPortalAnnouncements(activeUser);

    /* 5. Warm modules/modules.json manifest, build OBS-31 App Shell & open initial section */
    if (typeof GPN.getModulesManifest === 'function') {
      await GPN.getModulesManifest();
    }

    activeSection = readInitialSection(activeUser.role);
    buildAndMountPortalShell();
    await openSection(activeSection);
  }

  global.addEventListener('gpn:langchange', () => {
    if (activeUser && !document.body.classList.contains('exam-room-active')) {
      buildAndMountPortalShell();
    }
  });

  if (typeof global.GPN_READY === 'function') {
    global.GPN_READY(boot);
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
