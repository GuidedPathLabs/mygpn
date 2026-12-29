/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-admin.js
 * Role: Pass 4 (File 3) — Admin Command Center Page Controller
 *   - RBAC guard for SUPER_ADMIN, ADMIN, and TEACHER (T0001+)
 *   - Array-capable GPN.loadModule() sequential loader synced to modules.json
 *     (including split Pass 3 companions: admin-overview & admin-admissions)
 *   - Automatic preload of modules/mod-welcome-kit.js (Pure-White A4 PDFs)
 *   - Option A 2px-stroke SVG chrome for Desktop Rail, Bottom Nav & OBS-31 Drawer
 *   - Always-visible Profile + Logout wiring & #mod=<id> deep-link routing
 *   - OBS-22: Zero WhatsApp FAB | Zero inline styling
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN)
 * Exposes: window.GPN_ADMIN_OPEN_MODULE, window.GPN_ADMIN
 * ============================================================================ */

(function (global) {
  'use strict';

  global.GPN_MODULES = global.GPN_MODULES || {};

  /* Fallback ordered script arrays used only if a module entry omits scripts[] */
  const FALLBACK_MODULE_SCRIPTS = {
    'admin-overview': [
      'mod-admin-overview-maint.js',
      'mod-admin-overview-pdf.js',
      'mod-admin-overview-settings.js',
      'mod-admin-overview.js'
    ],
    'admin-students': ['mod-admin-students.js'],
    'admin-admissions': [
      'mod-admin-admissions-modals.js',
      'mod-admin-admissions.js'
    ],
    'admin-offline': ['mod-admin-offline.js'],
    'admin-online': ['mod-admin-online.js'],
    'admin-fees': ['mod-admin-fees.js'],
    'admin-estore-promos': ['mod-admin-estore-promos.js'],
    'admin-discussions': ['mod-admin-discussions.js']
  };

  const SHORT_LABELS = {
    'admin-overview': 'Overview',
    'admin-students': 'Students',
    'admin-offline': 'Offline',
    'admin-online': 'Online',
    'admin-fees': 'Fees',
    'admin-estore-promos': 'E-Store',
    'admin-discussions': 'Discuss'
  };

  let activeUser = null;
  let activeModule = null;
  let allowedModules = [];
  let shellCtrl = null;
  let booted = false;

  const $ = (id) => document.getElementById(id);

  function getGpn() {
    return global.GPN || {};
  }

  /* ==========================================================================
   * 01. OPTION A CRISP 2px-STROKE INLINE SVGs (RAIL, BOTTOM NAV & DRAWER)
   * ========================================================================== */
  function svg(paths) {
    return (
      '<svg class="admin-svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      paths +
      '</svg>'
    );
  }

  const SHELL_SVGS = {
    'admin-overview': svg('<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>'),
    'admin-students': svg('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'),
    'admin-offline': svg('<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>'),
    'admin-online': svg('<rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>'),
    'admin-fees': svg('<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>'),
    'admin-estore-promos': svg('<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>'),
    'admin-discussions': svg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'),
    more: svg('<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>'),
    estore: svg('<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>'),
    leaderboard: svg('<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/>'),
    home: svg('<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>'),
    resources: svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'),
    schedule: svg('<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>'),
    digital: svg('<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>'),
    website: svg('<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>'),
    profile: svg('<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'),
    push: svg('<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>'),
    help: svg('<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>'),
    logout: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>')
  };

  function replaceFirstIcon(containerEl, svgHtml) {
    if (!containerEl || !svgHtml) return;
    const oldIco = containerEl.querySelector('img.gpn-r2-ico, .gpn-bnav-ico, svg.admin-svg-ico, span:first-child');
    if (!oldIco) return;
    const tmp = document.createElement('span');
    tmp.innerHTML = svgHtml;
    const node = tmp.firstElementChild;
    if (node) oldIco.replaceWith(node);
  }

  function hydrateShellSvgIcons() {
    document.querySelectorAll('#adminRail [data-shell-id], #gpnBottomNav [data-shell-id], #gpnMenuDrawer [data-shell-id]').forEach((el) => {
      const ico = SHELL_SVGS[el.dataset.shellId];
      if (ico) replaceFirstIcon(el, ico);
    });

    replaceFirstIcon($('gpnOpenMenuBtn'), SHELL_SVGS.more);
    replaceFirstIcon($('gpnDrawerProfileBtn'), SHELL_SVGS.profile);
    replaceFirstIcon($('gpnDrawerPushBtn'), SHELL_SVGS.push);
    replaceFirstIcon($('gpnDrawerHelpBtn'), SHELL_SVGS.help);
    replaceFirstIcon($('gpnDrawerLogoutBtn'), SHELL_SVGS.logout);

    document.querySelectorAll('#adminRail a.gpn-nav-btn, #gpnMenuDrawer a.gpn-drawer-item').forEach((a) => {
      const h = String(a.getAttribute('href') || '').toLowerCase();
      if (h.includes('estore.html')) replaceFirstIcon(a, SHELL_SVGS.estore);
      else if (h.includes('leaderboard.html')) replaceFirstIcon(a, SHELL_SVGS.leaderboard);
      else if (h.includes('resources.html')) replaceFirstIcon(a, SHELL_SVGS.resources);
      else if (h.includes('schedule.html')) replaceFirstIcon(a, SHELL_SVGS.schedule);
      else if (h.includes('digital/')) replaceFirstIcon(a, SHELL_SVGS.digital);
      else if (h.includes('www.guidedpathnoida.in')) replaceFirstIcon(a, SHELL_SVGS.website);
      else if (h.includes('index.html')) replaceFirstIcon(a, SHELL_SVGS.home);
    });
  }

  /* ==========================================================================
   * 02. ROLE ACCESS & STAFF IDENTITY BAR
   * ========================================================================== */
  function roleCanAccess(userRole, modRoles) {
    if (!Array.isArray(modRoles) || !modRoles.length) return true;
    const role = String(userRole || '').toUpperCase();
    if (modRoles.includes(role)) return true;
    if (role === 'SUPER_ADMIN' && (modRoles.includes('ADMIN') || modRoles.includes('TEACHER'))) return true;
    if (role === 'ADMIN' && modRoles.includes('TEACHER')) return true;
    return false;
  }

  function renderIdentity(u) {
    const GPN = getGpn();
    const el = $('adminIdentity');
    const badgeEl = $('adminRoleBadge');
    const icoEl = $('adminRoleIcon');
    if (!el || !u) return;

    const role = String(u.role || '').toUpperCase();
    const uid = String(u.userId || '').toUpperCase();

    if (icoEl) {
      const U = GPN.URLS || {};
      let src = U.ICON_ADMIN_STAFF || GPN.r2IconUrl('admin-staff.png');
      let fbKey = 'admin-staff';
      if (role === 'SUPER_ADMIN' || uid === 'T0001') {
        src = U.ICON_SUPER_ADMIN || GPN.r2IconUrl('icon-super-admin.png');
        fbKey = 'icon-super-admin';
      } else if (role === 'ADMIN' || uid === 'T0002') {
        src = U.ICON_ACADEMIC_HEAD || GPN.r2IconUrl('icon-academic-head.png');
        fbKey = 'icon-academic-head';
      }
      icoEl.dataset.gpnFbApplied = '0';
      icoEl.dataset.fallbackKey = fbKey;
      icoEl.src = src;
    }

    if (badgeEl) {
      badgeEl.textContent = role === 'SUPER_ADMIN' ? 'SUPER ADMIN' : role;
      badgeEl.className = 'admin-role-pill' + (role === 'SUPER_ADMIN' ? ' is-super' : '');
    }

    el.innerHTML =
      '<a class="admin-identity-link" href="./digital/#about">' +
        GPN.ui.esc(u.displayName || u.fullName || u.name || u.userId) +
        ' (' + GPN.ui.esc(u.userId) + ')' +
      '</a>';
  }

  function resolveHashModuleId() {
    const m = String(global.location.hash || '').match(/mod=([^&]+)/);
    return m ? decodeURIComponent(m[1]).trim() : '';
  }

  /* ==========================================================================
   * 03. ARRAY-CAPABLE MODULE LOADER & COMMAND SHELL ROUTER
   * ========================================================================== */
  async function ensureWelcomeKitLoaded() {
    if (global.GPN_WELCOME_KIT && global.GPN_ADMIN_PDF) return;
    const GPN = getGpn();
    try {
      if (typeof GPN.loadModule === 'function') {
        await GPN.loadModule({ id: 'mod-welcome-kit', scripts: ['mod-welcome-kit.js'] });
      } else if (global.GPN_BOOT && typeof global.GPN_BOOT.loadScript === 'function') {
        await global.GPN_BOOT.loadScript('modules/mod-welcome-kit.js');
      }
    } catch (e) {
      /* Non-fatal: individual modules retain safe fallback alerts if PDF helper fails */
    }
  }

  async function openModule(mod) {
    const GPN = getGpn();
    if (!mod || !activeUser) return;

    activeModule = mod;
    if (shellCtrl && typeof shellCtrl.setActive === 'function') shellCtrl.setActive(mod.id);

    try {
      const nextHash = '#mod=' + encodeURIComponent(mod.id);
      if (global.location.hash !== nextHash) {
        global.history.replaceState(null, '', global.location.pathname + global.location.search + nextHash);
      }
    } catch (e) {}

    const main = $('adminMain');
    if (!main) return;
    main.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-muted gpn-mb">Loading ' + GPN.ui.esc(mod.label) + '...</div>' +
        GPN.ui.skeletonRows(4) +
      '</div>';

    try {
      const fallbackScripts = FALLBACK_MODULE_SCRIPTS[mod.id] || (mod.script ? [mod.script] : []);
      let handler = await GPN.loadModule(mod, { scripts: fallbackScripts });
      if (!handler) {
        handler =
          global.GPN_MODULES[mod.id] ||
          global.GPN_MODULES[String(mod.id || '').replace(/^admin-/, '')] ||
          null;
      }
      if (!handler || typeof handler.render !== 'function') {
        main.innerHTML =
          '<div class="gpn-alert gpn-alert-err">' +
            'Module <strong>' + GPN.ui.esc(mod.id) + '</strong> did not register a render handler.' +
          '</div>';
        return;
      }
      await handler.render(main, activeUser);
      if (typeof GPN.hydrateAssets === 'function') GPN.hydrateAssets(main);
      if (GPN.ui && typeof GPN.ui.sweepBrokenImages === 'function') GPN.ui.sweepBrokenImages(main);
    } catch (err) {
      main.innerHTML =
        '<div class="gpn-alert gpn-alert-err">' +
          GPN.ui.esc((err && err.message) || 'Module failed to load.') +
        '</div>';
    }
  }

  function openModuleById(modId) {
    const target = String(modId || '').trim();
    if (!target) return;
    const found = allowedModules.find((m) => (
      m.id === target || (Array.isArray(m.aliases) && m.aliases.includes(target))
    ));
    if (found) openModule(found);
  }

  global.GPN_ADMIN_OPEN_MODULE = openModuleById;
  global.GPN_ADMIN = {
    openModule,
    openModuleById,
    getUser: () => activeUser,
    getActiveModule: () => activeModule,
    getAllowedModules: () => allowedModules.slice()
  };

  function buildAndMountAdminShell() {
    const GPN = getGpn();
    if (!activeUser || !allowedModules.length || !GPN.ui || typeof GPN.ui.renderAppShell !== 'function') return;

    const shellItems = allowedModules.map((m) => ({
      id: m.id,
      icon: '•',
      label: m.label,
      shortLabel: m.shortLabel || SHORT_LABELS[m.id] || String(m.label || '').split(' ')[0]
    }));

    /* Keep ONLY extras not already rendered by core-shell.js OBS-31 drawer */
    const drawerExtras = [
      { id: 'ext-estore', icon: '•', label: 'Open E-Store', href: './estore.html', external: true },
      { id: 'ext-leaderboard', icon: '•', label: 'Public Leaderboards', href: './leaderboard.html', external: true }
    ];

    shellCtrl = GPN.ui.renderAppShell({
      railId: 'adminRail',
      railTitle: activeUser.role === 'TEACHER' ? 'Faculty Modules' : 'Command Center',
      moreLabel: GPN.t('nav_more', 'More'),
      user: activeUser,
      items: shellItems,
      bottomItems: shellItems.slice(0, 4),
      drawerItems: drawerExtras,
      pageName: 'GPN Admin Command Center',
      helpTopic: 'staff-login',
      onSelect(id) {
        openModuleById(id);
      }
    });

    hydrateShellSvgIcons();
    if (activeModule && shellCtrl && typeof shellCtrl.setActive === 'function') {
      shellCtrl.setActive(activeModule.id);
    }
  }

  /* ==========================================================================
   * 04. AUTH BOOTSTRAP & MANIFEST RESOLUTION
   * ========================================================================== */
  async function boot() {
    if (booted) return;
    booted = true;

    const GPN = getGpn();

    /* 1. Mount Unified Sticky Topbar & Fixed Anchor Footer immediately */
    GPN.renderTopbar('gpnTopbarSlot', { helpTopic: 'staff-login' });
    GPN.initFooter('gpnFooter', { hideReport: true });
    GPN.registerSW();

    /* 2. Enforce RBAC for SUPER_ADMIN, ADMIN, and TEACHER (T0001+) */
    activeUser = await GPN.auth.requireAuth(['SUPER_ADMIN', 'ADMIN', 'TEACHER'], { loginUrl: 'staff.html' });
    if (!activeUser) return;

    renderIdentity(activeUser);

    const profileBtn = $('btnAdminProfile');
    if (profileBtn && profileBtn.dataset.gpnBound !== '1') {
      profileBtn.dataset.gpnBound = '1';
      profileBtn.addEventListener('click', () => {
        GPN.openProfileModal({
          onUpdated(data) {
            if (data && data.displayName) {
              activeUser.displayName = data.displayName;
              renderIdentity(activeUser);
            }
          }
        });
      });
    }

    const logoutBtn = $('btnAdminLogout');
    if (logoutBtn && logoutBtn.dataset.gpnBound !== '1') {
      logoutBtn.dataset.gpnBound = '1';
      logoutBtn.addEventListener('click', () => GPN.auth.logout('staff.html'));
    }

    if (activeUser.mustChangePassword) return;

    /* 3. Load modules/modules.json via central core-api manifest cache + preload Welcome Kit PDF */
    let manifest = [];
    try {
      manifest = typeof GPN.getModulesManifest === 'function'
        ? await GPN.getModulesManifest()
        : [];
    } catch (e) {
      manifest = [];
    }

    if (!Array.isArray(manifest) || !manifest.length) {
      const main = $('adminMain');
      if (main) {
        main.innerHTML =
          '<div class="gpn-alert gpn-alert-err">Could not load ./modules/modules.json. Please refresh.</div>';
      }
      return;
    }

    allowedModules = manifest.filter((m) => (
      m && m.shell === 'admin' && roleCanAccess(activeUser.role, m.roles)
    ));

    if (!allowedModules.length) {
      const main = $('adminMain');
      if (main) {
        main.innerHTML =
          '<div class="gpn-alert gpn-alert-warn">' +
            'No modules are currently assigned to your staff role (' + GPN.ui.esc(activeUser.role) + '). Contact Super Admin.' +
          '</div>';
      }
      return;
    }

    /* Preload shared Welcome Kit & A4 PDF builder so Students/Admissions/Overview use it cleanly */
    await ensureWelcomeKitLoaded();

    /* 4. Mount OBS-31 Admin Shell & open deep-linked #mod=<id> or default module */
    buildAndMountAdminShell();

    const requestedId = resolveHashModuleId();
    const initialMod =
      allowedModules.find((m) => m.id === requestedId || (Array.isArray(m.aliases) && m.aliases.includes(requestedId))) ||
      allowedModules[0];
    await openModule(initialMod);
  }

  global.addEventListener('hashchange', () => {
    if (!activeUser || !allowedModules.length) return;
    const requestedId = resolveHashModuleId();
    if (requestedId && (!activeModule || activeModule.id !== requestedId)) {
      openModuleById(requestedId);
    }
  });

  global.addEventListener('gpn:langchange', () => {
    if (activeUser && allowedModules.length) {
      buildAndMountAdminShell();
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
