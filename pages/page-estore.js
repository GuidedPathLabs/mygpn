/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/pages/page-estore.js
 * Role: Main E-Store Shell, Header & Bootstrap Controller
 *       - Unified PWA App Shell (drawer + clean bottom nav: misleading bottom
 *         Home button removed; prominent Portal / Admin nav slot for signed-in
 *         students, parents & staff) & ?embed=1 mode
 *       - Integrated with persistent floating Back button (GPN_NAV stack) +
 *         Portal <-> E-Store state preservation (tab + selected child)
 *       - Always-visible Profile + Logout header sync for signed-in users
 *       - 0ms cached ESTORE_PERK announcements + live estore.public.list bootstrap
 *       - Coordinates all 6 E-Store companions: page-estore-auth, page-estore-perks,
 *         page-estore-elevate, page-estore-checkout, page-estore-purchases &
 *         page-estore-catalog
 *       - Hash routing (#cart / #purchases) & shareable ?item=K0001 deep-linking
 *       - Strictly 4 honest button variants & zero visual inline styling
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN) +
 *           page-estore-auth.js, page-estore-perks.js, page-estore-elevate.js,
 *           page-estore-checkout.js, page-estore-purchases.js, page-estore-catalog.js
 * Exposes:  window.GPN_ESTORE
 * ============================================================================ */

(function (global) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };

  const getGpn = () => global.GPN || {};
  const getNav = () => global.GPN_NAV || (global.GPN && global.GPN.nav) || null;
  const getAuth = () => global.GPN_ESTORE_AUTH || {};
  const getPerks = () => global.GPN_ESTORE_PERKS || {};
  const getCheckout = () => global.GPN_ESTORE_CHECKOUT || {};
  const getPurchases = () => global.GPN_ESTORE_PURCHASES || {};
  const getCatalog = () => global.GPN_ESTORE_CATALOG || {};

  const params = new URLSearchParams(global.location.search);
  const isEmbed = params.get('embed') === '1';
  const deepItemId = String(params.get('item') || '').trim().toUpperCase();

  const PORTAL_STATE_KEY = 'gpn_portal_return_state';
  const PORTAL_STATE_TTL_MS = 6 * 60 * 60 * 1000;
  const VALID_PORTAL_SECTIONS = {
    STUDENT: ['home', 'academics', 'toppers', 'hubs', 'vault'],
    PARENT: ['home', 'fees-cart', 'toppers', 'hubs', 'vault']
  };

  let currentUser = null;
  let storeOpen = true;
  let allProducts = [];
  let allCategories = [];
  let estorePerkAnnouncements = [];
  let selectedBeneficiaryId = '';
  let activeView = 'store';
  let shellCtrl = null;
  let ICO = {};
  let DEFAULT_COVER = '';
  let booted = false;
  let portalReturnHookBound = false;

  function buildIcons(GPN) {
    const U = GPN.URLS || {};
    DEFAULT_COVER = U.ESTORE_DEFAULT_IMG || GPN.r2IconUrl('estore-default.png');
    ICO = {
      home: U.NAV_HOME,
      store: U.ICON_ESTORE,
      cart: U.ICON_CART,
      purchases: U.ICON_PURCHASES,
      print: U.ICON_PRINT,
      profile: U.ICON_PROFILE,
      logout: U.ICON_LOGOUT,
      student: U.ICON_STUDENT_PORTAL,
      parent: U.ICON_PARENT_PORTAL,
      staff: U.ICON_ADMIN_STAFF,
      fees: U.ICON_INFO_FEES,
      finance: U.ICON_FINANCE,
      files: U.ICON_STUDY_FILES,
      share: U.ICON_SHARE,
      privacy: U.ICON_INFO_PRIVACY,
      online: U.ICON_ONLINE_BOARD,
      star: U.BADGE_FACULTY_STAR,
      whatsapp: typeof GPN.r2SocialUrl === 'function' ? GPN.r2SocialUrl('whatsapp.png') : '',
      ann: U.ICON_ANNOUNCEMENTS
    };
  }

  function parseJsonArr(raw) {
    if (Array.isArray(raw)) return raw;
    try {
      const p = JSON.parse(String(raw || '[]'));
      return Array.isArray(p) ? p : [];
    } catch (e) {
      return [];
    }
  }

  function extractEstorePerks(bundle) {
    const anns = (bundle && Array.isArray(bundle.announcements)) ? bundle.announcements : [];
    return anns.filter((a) => {
      const surfs = parseJsonArr(a.Target_Surfaces_JSON).map((x) => String(x || '').trim().toUpperCase());
      return surfs.includes('ESTORE_PERK');
    });
  }

  /* ==========================================================================
   * 00. PORTAL <-> E-STORE RETURN STATE PRESERVATION (TAB + SELECTED CHILD)
   * ========================================================================== */
  function readSavedPortalState(user) {
    if (!user || !['STUDENT', 'PARENT'].includes(user.role)) return null;
    try {
      const raw = global.sessionStorage.getItem(PORTAL_STATE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      if (parsed.role !== user.role) return null;
      if (user.userId && parsed.userId && String(parsed.userId).trim() !== String(user.userId).trim()) {
        return null;
      }
      if (parsed.ts && (Date.now() - Number(parsed.ts)) > PORTAL_STATE_TTL_MS) {
        global.sessionStorage.removeItem(PORTAL_STATE_KEY);
        return null;
      }
      const allowed = VALID_PORTAL_SECTIONS[user.role] || ['home'];
      const sec = String(parsed.section || 'home').trim().toLowerCase();
      return {
        role: user.role,
        userId: String(parsed.userId || user.userId || ''),
        section: allowed.includes(sec) ? sec : 'home',
        childId: String(parsed.childId || '').trim(),
        pendingRestore: Boolean(parsed.pendingRestore),
        ts: Number(parsed.ts || Date.now())
      };
    } catch (e) {
      return null;
    }
  }

  function persistPortalReturnState(user, overrides) {
    if (!user || !['STUDENT', 'PARENT'].includes(user.role)) return null;
    const GPN = getGpn();
    const existing = readSavedPortalState(user) || {
      role: user.role,
      userId: String(user.userId || ''),
      section: 'home',
      childId: '',
      pendingRestore: false
    };
    const allowed = VALID_PORTAL_SECTIONS[user.role] || ['home'];
    const rawSec = overrides && overrides.section !== undefined ? overrides.section : existing.section;
    const cleanSec = String(rawSec || 'home').trim().toLowerCase();
    const nextSec = allowed.includes(cleanSec) ? cleanSec : 'home';

    let nextChildId = '';
    if (user.role === 'PARENT') {
      const kids = Array.isArray(user.linkedStudentIds) ? user.linkedStudentIds : [];
      const cand = String(
        (overrides && overrides.childId !== undefined ? overrides.childId : '') ||
        selectedBeneficiaryId ||
        (GPN.auth && typeof GPN.auth.getActiveChildId === 'function' ? GPN.auth.getActiveChildId() : '') ||
        existing.childId ||
        ''
      ).trim();
      nextChildId = (cand && (!kids.length || kids.includes(cand))) ? cand : (kids[0] || '');
      if (nextChildId && GPN.auth && typeof GPN.auth.setActiveChildId === 'function') {
        GPN.auth.setActiveChildId(nextChildId);
      }
    }

    const nextState = {
      role: user.role,
      userId: String(user.userId || existing.userId || ''),
      section: nextSec,
      childId: nextChildId,
      pendingRestore: (overrides && overrides.pendingRestore !== undefined)
        ? Boolean(overrides.pendingRestore)
        : Boolean(existing.pendingRestore),
      ts: Date.now()
    };

    try {
      global.sessionStorage.setItem(PORTAL_STATE_KEY, JSON.stringify(nextState));
    } catch (e) {}
    return nextState;
  }

  function getPortalReturnHref(user) {
    const saved = readSavedPortalState(user);
    if (saved && saved.section && saved.section !== 'home') {
      return './portal.html#' + encodeURIComponent(saved.section);
    }
    return './portal.html';
  }

  function bindPortalReturnHook() {
    if (portalReturnHookBound) return;
    portalReturnHookBound = true;
    document.addEventListener('click', (ev) => {
      const link = ev.target && typeof ev.target.closest === 'function'
        ? ev.target.closest('a[href]')
        : null;
      if (!link || !currentUser || !['STUDENT', 'PARENT'].includes(currentUser.role)) return;
      const href = String(link.getAttribute('href') || '').trim();
      if (!/(^|\/)portal\.html($|[?#])/i.test(href)) return;

      const state = persistPortalReturnState(currentUser, {
        childId: currentUser.role === 'PARENT' ? selectedBeneficiaryId : '',
        pendingRestore: true
      });
      if (state && state.section && state.section !== 'home' && href.indexOf('#') < 0) {
        link.setAttribute('href', './portal.html#' + encodeURIComponent(state.section));
      }
    }, true);
  }

  /* ==========================================================================
   * 01. VIEW ROUTING, CART BADGES, PWA APP SHELL & ACCOUNT HEADER SYNC
   * ========================================================================== */
  function setView(viewName, opts) {
    const nextView = ['store', 'cart', 'purchases'].includes(viewName) ? viewName : 'store';
    const nav = getNav();
    const skipPush = Boolean(opts && (opts.fromBack || opts.silentNav));
    if (!skipPush && nav && typeof nav.pushCurrent === 'function' && nextView !== activeView) {
      nav.pushCurrent({ tab: activeView, childId: selectedBeneficiaryId });
    }

    activeView = nextView;
    if (nav && typeof nav.setContext === 'function') {
      nav.setContext({ tab: activeView, childId: selectedBeneficiaryId });
    }

    if ($('viewStore')) $('viewStore').classList.toggle('gpn-hidden', activeView !== 'store');
    if ($('viewCart')) $('viewCart').classList.toggle('gpn-hidden', activeView !== 'cart');
    if ($('viewPurchases')) $('viewPurchases').classList.toggle('gpn-hidden', activeView !== 'purchases');

    if (shellCtrl && typeof shellCtrl.setActive === 'function') shellCtrl.setActive(activeView);
    document.querySelectorAll('#storeInlineTabs [data-view]').forEach((b) => {
      b.classList.toggle('active', b.dataset.view === activeView);
    });

    if (activeView === 'cart' && typeof getCheckout().renderCartView === 'function') {
      getCheckout().renderCartView();
    }
    if (activeView === 'purchases' && typeof getPurchases().loadMyPurchases === 'function') {
      getPurchases().loadMyPurchases();
    }
    if (nav && typeof nav.syncVisibility === 'function') nav.syncVisibility();
  }

  function updateCartBadges() {
    const GPN = getGpn();
    const cnt = GPN.cart ? GPN.cart.count() : 0;
    document.querySelectorAll('.cartCountLbl').forEach((el) => { el.textContent = String(cnt); });
    if (shellCtrl && typeof shellCtrl.updateBadge === 'function') shellCtrl.updateBadge('cart', cnt);
  }

  function mountShell() {
    if (isEmbed) return;
    const GPN = getGpn();
    if (!GPN.ui || typeof GPN.ui.renderAppShell !== 'function') return;

    const hi = typeof GPN.getLang === 'function' && GPN.getLang() === 'hi';
    const isCust = currentUser && currentUser.role === 'CUSTOMER';

    /* Removed confusing bottom Home button: keep Store, Cart, Purchases and
     * surface Portal / Admin directly in the bottom bar when signed in. */
    const items = [
      { id: 'store', iconUrl: ICO.store, fallbackKey: 'estore-shop', label: GPN.t('nav_store', 'Store'), shortLabel: GPN.t('nav_store', 'Store') },
      { id: 'cart', iconUrl: ICO.cart, fallbackKey: 'icon-cart', label: GPN.t('nav_cart', 'Cart'), shortLabel: GPN.t('nav_cart', 'Cart'), badge: GPN.cart.count() || '' },
      { id: 'purchases', iconUrl: ICO.purchases, fallbackKey: 'icon-purchases', label: GPN.t('nav_purchases', 'Purchases'), shortLabel: GPN.t('nav_purchases', 'Purchases') }
    ];

    const drawerExtras = [
      { id: 'courses-link', iconUrl: ICO.fees, fallbackKey: 'info-fees', label: hi ? 'कोर्स और फीस विवरण' : 'Courses & Fee Structure', href: './digital/#courses' }
    ];

    if (currentUser) {
      if (['STUDENT', 'PARENT'].includes(currentUser.role)) {
        const portalItem = {
          id: 'portal-return',
          iconUrl: currentUser.role === 'PARENT' ? ICO.parent : ICO.student,
          fallbackKey: currentUser.role === 'PARENT' ? 'parent-portal' : 'student-portal',
          label: hi ? 'मेरा पोर्टल' : 'My Portal',
          shortLabel: hi ? 'पोर्टल' : 'Portal',
          href: getPortalReturnHref(currentUser)
        };
        items.push(portalItem);
        drawerExtras.unshift(Object.assign({}, portalItem, {
          id: 'back-portal',
          label: hi ? 'मेरे पोर्टल पर वापस जाएँ' : 'Back to My Portal'
        }));
      } else if (['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(currentUser.role)) {
        const adminItem = {
          id: 'admin-return',
          iconUrl: ICO.staff,
          fallbackKey: 'admin-staff',
          label: hi ? 'एडमिन पैनल' : 'Admin Panel',
          shortLabel: hi ? 'एडमिन' : 'Admin',
          href: './admin.html'
        };
        items.push(adminItem);
        drawerExtras.unshift(Object.assign({}, adminItem, {
          id: 'back-admin',
          label: hi ? 'कमांड सेंटर पर वापस जाएँ' : 'Back to Command Center'
        }));
      }
    } else {
      drawerExtras.unshift({
        id: 'portal-login',
        iconUrl: ICO.student,
        fallbackKey: 'student-portal',
        label: hi ? 'छात्र / अभिभावक लॉगिन' : 'Student / Parent Login',
        href: './login.html'
      });
    }

    shellCtrl = GPN.ui.renderAppShell({
      railId: 'storeRail',
      railTitle: isCust ? 'GPN Customer Hub' : 'GPN E-Store',
      moreLabel: isCust ? GPN.t('nav_profile', 'Profile') : GPN.t('nav_menu', 'Menu'),
      user: currentUser,
      items,
      bottomItems: items,
      drawerItems: drawerExtras,
      pageName: 'GPN E-Store',
      helpTopic: 'estore',
      onSelect(id, meta) {
        if (id === 'store' || id === 'cart' || id === 'purchases') {
          setView(id, { fromBack: Boolean(meta && meta.fromBack) });
        }
      }
    });

    if (shellCtrl && typeof shellCtrl.setActive === 'function') shellCtrl.setActive(activeView);
    updateCartBadges();
  }

  function syncUserHeader() {
    const GPN = getGpn();
    const { r2Icon, sweepBrokenImages } = GPN.ui;
    const auth = getAuth();
    const perks = getPerks();
    const catalog = getCatalog();
    const hi = typeof GPN.getLang === 'function' && GPN.getLang() === 'hi';

    const signInBtn = $('btnTopSignIn');
    const logoutBtn = $('btnStoreLogout');
    const backPortalBtn = $('btnBackPortal');
    const backPortalIco = $('btnBackPortalIco');
    const backPortalLbl = $('btnBackPortalLbl');
    const subEl = $('storeSubline');

    if (currentUser && currentUser.userId) {
      if (subEl) {
        const name = currentUser.displayName || currentUser.fullName || currentUser.userId;
        subEl.textContent = name + ' (' + currentUser.userId + ') \u00B7 ' + GPN.ui.humanLabel(currentUser.role);
      }
      if (signInBtn) {
        signInBtn.innerHTML = r2Icon(ICO.profile, 'icon-profile', 'gpn-r2-ico-xs') + `<span>${hi ? 'प्रोफ़ाइल' : 'Profile'}</span>`;
        signInBtn.className = 'gpn-btn gpn-btn-xs';
        signInBtn.onclick = () => GPN.openProfileModal({
          onUpdated(data) {
            if (data && data.user) {
              currentUser = Object.assign({}, currentUser, data.user);
              GPN.auth.setSession(GPN.auth.getToken(), currentUser);
              syncUserHeader();
              if (typeof catalog.renderShelves === 'function') catalog.renderShelves();
            }
          }
        });
      }
      if (logoutBtn) logoutBtn.classList.remove('gpn-hidden');

      if (currentUser.role === 'PARENT') {
        const kids = Array.isArray(currentUser.linkedStudentIds) ? currentUser.linkedStudentIds : [];
        const savedPortal = readSavedPortalState(currentUser);
        const activeChild = GPN.auth.getActiveChildId();
        const savedChild = (savedPortal && savedPortal.childId) || '';
        selectedBeneficiaryId =
          (activeChild && kids.includes(activeChild) ? activeChild : '') ||
          (savedChild && kids.includes(savedChild) ? savedChild : '') ||
          (kids[0] || '');
        if (selectedBeneficiaryId && GPN.auth && typeof GPN.auth.setActiveChildId === 'function') {
          GPN.auth.setActiveChildId(selectedBeneficiaryId);
        }
      } else if (currentUser.role === 'STUDENT') {
        selectedBeneficiaryId = currentUser.userId;
      } else {
        selectedBeneficiaryId = '';
      }

      if (backPortalBtn && backPortalIco && backPortalLbl) {
        if (['STUDENT', 'PARENT'].includes(currentUser.role)) {
          backPortalBtn.href = getPortalReturnHref(currentUser);
          backPortalIco.dataset.gpnFbApplied = '0';
          backPortalIco.src = currentUser.role === 'PARENT' ? ICO.parent : ICO.student;
          backPortalLbl.textContent = hi ? 'मेरा पोर्टल' : 'My Portal';
          backPortalBtn.className = 'gpn-btn gpn-btn-primary gpn-btn-xs';
        } else if (['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(currentUser.role)) {
          backPortalBtn.href = './admin.html';
          backPortalIco.dataset.gpnFbApplied = '0';
          backPortalIco.src = ICO.staff;
          backPortalLbl.textContent = hi ? 'एडमिन' : 'Admin';
          backPortalBtn.className = 'gpn-btn gpn-btn-primary gpn-btn-xs';
        } else {
          backPortalBtn.classList.add('gpn-hidden');
        }
      }
    } else {
      if (subEl) subEl.textContent = GPN.t('estore_sub', 'Booklets \u00B7 Test Packs \u00B7 Study Materials');
      if (signInBtn) {
        signInBtn.innerHTML = r2Icon(ICO.profile, 'icon-profile', 'gpn-r2-ico-xs') + `<span>${hi ? 'लॉगिन / जुड़ें' : 'Sign In / Join'}</span>`;
        signInBtn.className = 'gpn-btn gpn-btn-primary gpn-btn-xs';
        signInBtn.onclick = () => {
          if (typeof auth.openVisitorAuthModal === 'function') auth.openVisitorAuthModal('google');
        };
      }
      if (logoutBtn) logoutBtn.classList.add('gpn-hidden');
      if (backPortalBtn) backPortalBtn.classList.add('gpn-hidden');
    }

    const heroBar = document.querySelector('.store-hero-bar');
    if (heroBar) sweepBrokenImages(heroBar);
    mountShell();
    if (typeof perks.renderCustomerPerksBar === 'function') perks.renderCustomerPerksBar();
    if (typeof perks.renderCustomerLinkedStudentBanner === 'function') perks.renderCustomerLinkedStudentBanner();
  }

  /* ==========================================================================
   * 02. BOOTSTRAP, COMPANION WIRING & LIVE CATALOG LOAD
   * ========================================================================== */
  async function boot() {
    if (booted) return;
    booted = true;

    const GPN = getGpn();
    if (!GPN.ui) return;

    buildIcons(GPN);
    bindPortalReturnHook();

    const clsFilter = $('storeClassFilter');
    if (clsFilter) clsFilter.innerHTML = GPN.ui.classOptionsHtml('ALL', { includeAll: true, allLabel: 'All Classes' });
    const policyLinks = $('checkoutPolicyLinks');
    if (policyLinks) policyLinks.innerHTML = GPN.ui.contextualPolicyLinks(['privacy', 'refunds', 'exam-rules', 'disclaimer']);

    if (isEmbed) {
      document.body.classList.add('is-embed');
      if ($('storeInlineTabs')) $('storeInlineTabs').classList.remove('gpn-hidden');
      if ($('embedReportStrip')) $('embedReportStrip').classList.remove('gpn-hidden');
    } else {
      GPN.renderTopbar('gpnTopbarSlot', { helpTopic: 'estore' });
      GPN.initWidgets('ESTORE');
      GPN.initMarquee('gpnMarqueeBar');
      GPN.initFooter('gpnFooter');
      GPN.registerSW();
    }

    /* 0ms Instant Read for E-Store Perk Announcements + background refresh */
    estorePerkAnnouncements = extractEstorePerks(GPN.getCachedPublicBundle());
    GPN.getPublicBundle({
      onFresh: (fresh) => { estorePerkAnnouncements = extractEstorePerks(fresh); }
    });

    /* Shared context passed cleanly to all E-Store companions */
    const sharedCtx = {
      getUser: () => currentUser,
      setUser: (u) => { currentUser = u || null; },
      isStoreOpen: () => storeOpen,
      getProducts: () => allProducts,
      getCategories: () => allCategories,
      getPerkAnnouncements: () => estorePerkAnnouncements,
      getBeneficiaryId: () => selectedBeneficiaryId,
      setBeneficiaryId: (id) => {
        selectedBeneficiaryId = String(id || '').trim();
        if (currentUser && currentUser.role === 'PARENT' && selectedBeneficiaryId) {
          persistPortalReturnState(currentUser, { childId: selectedBeneficiaryId });
        }
      },
      getActiveView: () => activeView,
      setView,
      syncUserHeader,
      renderShelves: () => (getCatalog().renderShelves ? getCatalog().renderShelves() : undefined),
      renderCartView: () => (getCheckout().renderCartView ? getCheckout().renderCartView() : undefined),
      applyCouponCode: (c) => (getCheckout().applyCouponCode ? getCheckout().applyCouponCode(c) : undefined),
      getIcons: () => ICO,
      getDefaultCover: () => DEFAULT_COVER
    };

    if (typeof getAuth().init === 'function') getAuth().init(sharedCtx);
    if (typeof getPerks().init === 'function') getPerks().init(sharedCtx);
    if (typeof getCheckout().init === 'function') getCheckout().init(sharedCtx);
    if (typeof getPurchases().init === 'function') getPurchases().init(sharedCtx);
    if (typeof getCatalog().init === 'function') getCatalog().init(sharedCtx);

    /* Static Chrome & Filter Listeners */
    document.querySelectorAll('#storeInlineTabs [data-view]').forEach((b) => {
      b.addEventListener('click', () => setView(b.dataset.view));
    });
    on('btnTopCartQuick', 'click', () => setView('cart'));
    on('btnContinueShopping', 'click', () => setView('store'));
    on('btnRefreshPurchases', 'click', () => {
      if (typeof getPurchases().loadMyPurchases === 'function') getPurchases().loadMyPurchases();
    });
    on('btnStoreLogout', 'click', () => GPN.auth.logout('estore.html'));
    on('storeSearch', 'input', () => { if (getCatalog().renderCatalogGrid) getCatalog().renderCatalogGrid(); });
    on('storeClassFilter', 'change', () => { if (getCatalog().renderCatalogGrid) getCatalog().renderCatalogGrid(); });
    on('storeTypeFilter', 'change', () => { if (getCatalog().renderCatalogGrid) getCatalog().renderCatalogGrid(); });

    global.addEventListener('gpn:cartchange', updateCartBadges);
    global.addEventListener('gpn:langchange', () => {
      if ($('checkoutPolicyLinks')) {
        $('checkoutPolicyLinks').innerHTML = GPN.ui.contextualPolicyLinks(['privacy', 'refunds', 'exam-rules', 'disclaimer']);
      }
      syncUserHeader();
    });

    /* Verify live session if token exists */
    if (GPN.auth && GPN.auth.getToken()) {
      const me = await GPN.api('auth.me', {}, { silentAuthRedirect: true });
      if (me && me.ok && me.data) {
        currentUser = me.data.user || me.data;
        GPN.auth.setSession(GPN.auth.getToken(), currentUser);
      } else {
        GPN.auth.clearSession();
        currentUser = null;
      }
    }
    syncUserHeader();

    /* Load Public E-Store Catalog */
    const catRes = await GPN.api('estore.public.list', {}, { silentAuthRedirect: true });
    if (!catRes || !catRes.ok || !catRes.data) {
      if ($('storeGrid')) {
        $('storeGrid').innerHTML =
          '<div class="store-grid-empty gpn-alert gpn-alert-err">Could not load E-Store catalog. Please refresh.</div>';
      }
      return;
    }

    storeOpen = catRes.data.storeOpen !== false;
    allProducts = Array.isArray(catRes.data.products) ? catRes.data.products : [];
    allCategories = Array.isArray(catRes.data.categories) ? catRes.data.categories : [];

    const noticeWrap = $('storeNoticeWrap');
    if (noticeWrap) {
      if (!storeOpen) {
        noticeWrap.innerHTML =
          '<div class="gpn-alert gpn-alert-warn"><strong>E-Store Notice:</strong> Checkout is temporarily paused by Guided Path Noida Admin. You can still browse our catalog and access existing purchases.</div>';
      } else if (catRes.data.notice) {
        noticeWrap.innerHTML =
          '<div class="gpn-alert store-inline-head gpn-w-full">' +
            GPN.ui.r2Icon(ICO.ann, 'icon-announcements', 'gpn-r2-ico-xs') +
            '<span>' + GPN.ui.esc(catRes.data.notice) + '</span>' +
          '</div>';
        GPN.ui.sweepBrokenImages(noticeWrap);
      }
    }

    const catalog = getCatalog();
    if (typeof catalog.renderCategoryPills === 'function') catalog.renderCategoryPills();
    if (typeof catalog.renderShelves === 'function') catalog.renderShelves();
    if (typeof catalog.renderCatalogGrid === 'function') catalog.renderCatalogGrid();

    const nav = getNav();
    const pendingNav = nav && typeof nav.consumePendingRestore === 'function' ? nav.consumePendingRestore() : null;
    const hash = String(global.location.hash || '').toLowerCase();
    if (pendingNav && ['store', 'cart', 'purchases'].includes(pendingNav.tab)) {
      setView(pendingNav.tab, { silentNav: true });
    } else if (hash === '#purchases') {
      setView('purchases', { silentNav: true });
    } else if (hash === '#cart') {
      setView('cart', { silentNav: true });
    } else {
      setView('store', { silentNav: true });
    }

    if (deepItemId && typeof catalog.openProductDetailModal === 'function') {
      const found = allProducts.find((p) => String(p.Product_ID || '').toUpperCase() === deepItemId);
      if (found) catalog.openProductDetailModal(found);
    }

    GPN.ui.sweepBrokenImages(document);
  }

  global.GPN_ESTORE = {
    setView,
    getUser: () => currentUser,
    getProducts: () => allProducts.slice(),
    openProductDetailModal: (p) => (getCatalog().openProductDetailModal ? getCatalog().openProductDetailModal(p) : undefined)
  };

  if (typeof global.GPN_READY === 'function') {
    global.GPN_READY(boot);
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
