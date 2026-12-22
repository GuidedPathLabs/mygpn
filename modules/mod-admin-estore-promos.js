/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.15 — Step F E-Store)
 * File: gpn-hub/modules/mod-admin-estore-promos.js
 * Module: admin-estore-promos
 * Complete E-Store & Promotions Command Suite:
 *   1. Dynamic Store Categories & 6-Enum Products (DIGITAL|TEST_PACK|COURSE_PACK|PHYSICAL|BUNDLE|AFFILIATE)
 *   2. Orders (AUTO/MANUAL, Dispatch Status, Manual Fallback + Notify, T0001 Delete) & 5-Rule Coupons
 *   3. Rich Safe-HTML Announcements & Global Top Header Marquee Composer
 *   4. 3-Zone Multi-Surface Custom HTML/CSS/JS Widget Manager (9 Surfaces x 3 Zones, T0001 Lock)
 *   5. 4-Mode Showcase Counters (LIVE_AUTO|MANUAL_OVERRIDE|DAILY_RANGE|HIDDEN) & Resources Hub Manager
 *   6. Online Channels Full-Page HTML/CSS/JS Override (ONLINE_CHANNELS_CUSTOM_HTML) & Social Links
 * - Option A 2px-stroke inline SVGs & sleek full-width rows (zero emojis / diagonal arrows)
 * - In-memory Stale-While-Revalidate tab cache (90s TTL + automatic write invalidation)
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, todayISTStr, classOptionsHtml, statusBadge,
    sanitizeRichHtml, computeDailyRangeValue,
    imgWithFallback, sweepBrokenImages, toast, openModal, closeModal,
    confirm: confirmDialog, empty, skeletonCards, skeletonRows
  } = GPN.ui;

  const PRODUCT_TYPES = ['DIGITAL', 'TEST_PACK', 'COURSE_PACK', 'PHYSICAL', 'BUNDLE', 'AFFILIATE'];

  const SURFACES = [
    { key: 'APP_HOME', label: 'App Home' },
    { key: 'ESTORE_PERK', label: 'E-Store Perk' },
    { key: 'STUDENT_PORTAL', label: 'Student Portal' },
    { key: 'PARENT_PORTAL', label: 'Parent Portal' },
    { key: 'TOP_MARQUEE', label: 'Top Header Marquee' }
  ];

  const WIDGET_PAGES = [
    { key: 'ALL', label: 'All 9 App Surfaces' },
    { key: 'HOMEPAGE', label: 'Homepage (index.html)' },
    { key: 'LOGIN', label: 'Login & Self-Reg (login.html)' },
    { key: 'RESOURCES_HUB', label: 'Resources Hub (resources.html)' },
    { key: 'ESTORE', label: 'GPN E-Store (estore.html)' },
    { key: 'TOPPERS_BOARD', label: 'Toppers Board (leaderboard.html)' },
    { key: 'DIGITAL_HUB', label: 'Info & Policy Hub (digital/)' },
    { key: 'OFFLINE_STUDENT', label: 'Offline Student Portal' },
    { key: 'ONLINE_STUDENT', label: 'Online Student Portal' },
    { key: 'PARENT_PORTAL', label: 'Parent Portal' }
  ];

  const WIDGET_ZONES = [
    { key: 'TOP', label: 'TOP (Below Sticky Topbar)' },
    { key: 'MIDDLE', label: 'MIDDLE (Mid-Page / Below Key Cards)' },
    { key: 'BOTTOM', label: 'BOTTOM (Above Fixed Anchor)' }
  ];

  const AUDIENCES = [
    'ALL', 'PUBLIC_WEBSITE', 'UNIFIED_STUDENTS', 'OFFLINE_STUDENTS', 'ONLINE_STUDENTS', 'PARENTS', 'CUSTOMERS'
  ];

  const HUB_CATEGORIES = [
    'Classes',
    'Languages & Grammar',
    'Practice & Knowledge',
    'NCERT Solutions',
    'Board Exam Prep',
    'Study Hubs'
  ];

  /* Option A: Crisp 2px-Stroke Inline Vector Icons */
  const SVG_PATHS = {
    bag: '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
    megaphone: '<path d="M3 11l18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    barChart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    pin: '<line x1="12" y1="17" x2="12" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>'
  };

  function svgIco(name, cls) {
    const p = SVG_PATHS[name] || SVG_PATHS.bag;
    return '<svg class="gpn-svg-ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  /* Strip full URLs or bare domains cleanly */
  function cleanR2Client(val) {
    return String(val || '')
      .trim()
      .replace(/^https?:\/\/[^/]+\//i, '')
      .replace(/^(?:files|download|assets|secure-dl)\.guidedpathnoida\.in\/+/i, '')
      .replace(/^\/+/, '');
  }

  function parseJsonArr(raw) {
    if (Array.isArray(raw)) return raw;
    const s = String(raw || '').trim();
    if (!s) return [];
    if (s.charCodeAt(0) === 91) {
      try {
        const a = JSON.parse(s);
        return Array.isArray(a) ? a : [];
      } catch (e) {
        return [];
      }
    }
    return s.split(',').map((x) => x.trim()).filter(Boolean);
  }

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function toDateInputYmd(raw) {
    if (!raw) return '';
    const s = String(raw).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const m = s.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
    if (m) {
      const idx = MONTHS_SHORT.findIndex((x) => x.toLowerCase() === m[2].toLowerCase());
      if (idx >= 0) return m[3] + '-' + String(idx + 1).padStart(2, '0') + '-' + String(Number(m[1])).padStart(2, '0');
    }
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return '';
    const ist = new Date(d.getTime() + 330 * 60000);
    return ist.getUTCFullYear() + '-' + String(ist.getUTCMonth() + 1).padStart(2, '0') + '-' + String(ist.getUTCDate()).padStart(2, '0');
  }

  function refreshLocalPublicBundle() {
    if (typeof GPN.getPublicBundle === 'function') {
      GPN.getPublicBundle({ force: true }).catch(() => {});
    }
  }

  /* ==========================================================================
   * IN-MEMORY STALE-WHILE-REVALIDATE TAB CACHE (Instant Tab Switch + Safe Writes)
   * ========================================================================== */
  const TAB_CACHE_TTL_MS = 90000;
  const _cache = Object.create(null);

  function getCached(key) {
    const item = _cache[key];
    if (!item) return null;
    if ((Date.now() - item.ts) > TAB_CACHE_TTL_MS) return null;
    return item.data;
  }

  function setCached(key, data) {
    _cache[key] = { data, ts: Date.now() };
  }

  function invalidateCache(keys) {
    if (!keys) {
      Object.keys(_cache).forEach((k) => { delete _cache[k]; });
      return;
    }
    (Array.isArray(keys) ? keys : [keys]).forEach((k) => { delete _cache[k]; });
  }

  /* ==========================================================================
   * MODULE ENTRY POINT
   * ========================================================================== */
  async function render(container, user) {
    const isSuper = Boolean(user && String(user.role || '').toUpperCase() === 'SUPER_ADMIN');
    let activeTab = 'products';
    let renderToken = 0;

    container.innerHTML =
      '<div class="gpn-tabs">' +
        '<button type="button" class="gpn-tab-btn active" data-tab="products">' + svgIco('bag') + '<span>Products &amp; Categories</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="orders">' + svgIco('box') + '<span>Orders &amp; Coupons</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="anns">' + svgIco('megaphone') + '<span>Announcements &amp; Marquee</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="widgets">' + svgIco('code') + '<span>3-Zone Widgets</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="counters">' + svgIco('barChart') + '<span>Counters &amp; Resources Hub</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="footer">' + svgIco('globe') + '<span>Online Channels &amp; Footer</span></button>' +
      '</div>' +
      '<div id="epBody">' + skeletonRows(4) + '</div>';

    const bodyEl = container.querySelector('#epBody');
    const getToken = () => renderToken;

    container.querySelectorAll('.gpn-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (activeTab === btn.dataset.tab) return;
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        loadTab(false);
      });
    });

    function loadTab(forceRefresh) {
      renderToken++;
      const tok = renderToken;
      if (activeTab === 'products') return renderProductsAndCatsTab(bodyEl, { forceRefresh, tok, getToken });
      if (activeTab === 'orders') return renderOrdersAndCouponsTab(bodyEl, isSuper, { forceRefresh, tok, getToken });
      if (activeTab === 'anns') return renderAnnouncementsTab(bodyEl, { forceRefresh, tok, getToken });
      if (activeTab === 'widgets') return renderWidgetsTab(bodyEl, isSuper, { forceRefresh, tok, getToken });
      if (activeTab === 'counters') return renderCountersAndHubsTab(bodyEl, { forceRefresh, tok, getToken });
      if (activeTab === 'footer') return renderOnlineChannelsAndFooterTab(bodyEl, isSuper, { forceRefresh, tok, getToken });
    }

    loadTab(false);
  }

  /* ==========================================================================
   * TAB 1: DYNAMIC CATEGORIES & 6-ENUM PRODUCTS CRUD
   * ========================================================================== */
  async function renderProductsAndCatsTab(el, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('products') : null;

    function paint(data) {
      const products = data.products || [];
      const categories = data.categories || [];
      const progs = data.progs || [];

      el.innerHTML =
        '<div class="gpn-card gpn-mb">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('tag') + '<span>Dynamic Store Categories (' + categories.length + ')</span></h3>' +
            '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnRefStore">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAddCat">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Add Category</span></button>' +
            '</div>' +
          '</div>' +
          '<div class="gpn-flex" style="flex-wrap:wrap;gap:8px">' +
            (categories.length
              ? categories.map((c) =>
                  '<div style="padding:7px 11px;border-radius:4px;background:rgba(7,20,40,0.92);border:1px solid rgba(56,189,248,0.28);display:inline-flex;align-items:center;gap:8px">' +
                    '<span><strong>' + esc(c.Name) + '</strong> <span class="gpn-muted" style="font-size:0.75rem">(' + esc(c.Type || 'DIGITAL') + ')</span></span>' +
                    statusBadge(c.Status) +
                    '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdCat" data-id="' + esc(c.Category_ID) + '">' + svgIco('edit', 'gpn-svg-ico-xs') + '</button>' +
                    '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelCat" data-id="' + esc(c.Category_ID) + '">' + svgIco('trash', 'gpn-svg-ico-xs') + '</button>' +
                  '</div>'
                ).join('')
              : empty('No categories yet.')) +
          '</div>' +
        '</div>' +

        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('bag') + '<span>E-Store Catalog (' + products.length + ')</span></h3>' +
            '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddProd">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Add Product</span></button>' +
          '</div>' +
          (products.length
            ? '<div class="gpn-row-list">' +
              products.map((p) => {
                const pType = String(p.Product_Type || 'DIGITAL').toUpperCase();
                const stars = Number(p.GPN_Star_Rating || 0);
                const isBest = String(p.Is_Best_Seller).toUpperCase() === 'TRUE';
                const isNew = String(p.Is_New_Launch).toUpperCase() === 'TRUE';
                return (
                  '<div class="gpn-row ' + (isBest ? 'is-gold' : 'is-cyan') + '">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-flex" style="align-items:flex-start;gap:10px;flex:1 1 auto;min-width:0">' +
                        imgWithFallback(p.Image_URL || GPN.URLS.ESTORE_DEFAULT_IMG, 'estore-default', p.Name, '', 'style="width:48px;height:48px;border-radius:4px;object-fit:cover;flex-shrink:0"') +
                        '<div class="gpn-row-body">' +
                          '<div class="gpn-row-head">' +
                            '<span class="gpn-row-title">' + esc(p.Name) + '</span>' +
                            '<span class="gpn-badge gpn-badge-gold">' + esc(p.Product_ID) + '</span>' +
                            '<span class="gpn-badge gpn-badge-info">' + esc(pType) + '</span>' +
                            statusBadge(p.Status) +
                          '</div>' +
                          '<div class="gpn-row-meta">' +
                            '<span>' + esc(p.Category) + '</span><span class="gpn-row-dot">&middot;</span>' +
                            '<span>' + esc(p.Class || 'All / General') + '</span>' +
                            (stars > 0 ? '<span class="gpn-row-dot">&middot;</span><span>Rating: ' + esc(stars) + '/5</span>' : '') +
                            (p.Linked_Programme_ID ? '<span class="gpn-row-dot">&middot;</span><span>Prog: <code>' + esc(p.Linked_Programme_ID) + '</code></span>' : '') +
                            (p.R2_Download_Path ? '<span class="gpn-row-dot">&middot;</span><span style="color:var(--gpn-ok)">Private R2</span>' : '') +
                            (isBest ? '<span class="gpn-row-dot">&middot;</span><span style="color:var(--gpn-amber-bright)">Best Seller</span>' : '') +
                            (isNew ? '<span class="gpn-row-dot">&middot;</span><span style="color:var(--gpn-cyan-bright)">New Launch</span>' : '') +
                          '</div>' +
                        '</div>' +
                      '</div>' +
                      '<div class="gpn-row-right">' +
                        '<div style="text-align:right;margin-right:4px">' +
                          '<div class="gpn-row-metric">' + formatINR(p.Final_Price) + '</div>' +
                          (Number(p.Discount_Pct || 0) > 0 ? '<div class="gpn-muted" style="font-size:0.72rem">MRP ' + formatINR(p.Price) + ' (-' + esc(p.Discount_Pct) + '%)</div>' : '') +
                        '</div>' +
                        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdProd" data-id="' + esc(p.Product_ID) + '">Edit</button>' +
                        '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelProd" data-id="' + esc(p.Product_ID) + '">' + svgIco('trash', 'gpn-svg-ico-xs') + '</button>' +
                      '</div>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
              '</div>'
            : empty('No products in catalog yet.')) +
        '</div>';

      sweepBrokenImages(el);

      const reload = () => {
        invalidateCache(['products', 'orders']);
        renderProductsAndCatsTab(el, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
      };

      el.querySelector('#btnRefStore').addEventListener('click', reload);
      el.querySelector('#btnAddCat').addEventListener('click', () => openCategoryModal(null, reload));
      el.querySelectorAll('.btnEdCat').forEach((b) => {
        b.addEventListener('click', () => {
          const c = categories.find((x) => x.Category_ID === b.dataset.id);
          if (c) openCategoryModal(c, reload);
        });
      });
      el.querySelectorAll('.btnDelCat').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Category?', 'Hard-deletes if unused, or safely soft-archives to INACTIVE if products reference it.', { danger: true });
          if (!ok) return;
          const r = await GPN.api('estore.categories.delete', { categoryId: b.dataset.id });
          if (r.ok) {
            const hard = Boolean(r.data && (r.data.hardDeleted || r.data.deleted));
            toast(hard ? 'Category deleted.' : 'Category soft-archived (in use by products).', 'ok');
            reload();
          } else {
            toast(r.error || 'Failed.', 'err');
          }
        });
      });

      el.querySelector('#btnAddProd').addEventListener('click', () => openProductModal(null, categories, progs, products, reload));
      el.querySelectorAll('.btnEdProd').forEach((b) => {
        b.addEventListener('click', () => {
          const p = products.find((x) => x.Product_ID === b.dataset.id);
          if (p) openProductModal(p, categories, progs, products, reload);
        });
      });
      el.querySelectorAll('.btnDelProd').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Product ' + b.dataset.id + '?', 'Removes product from E-Store catalog.', { requireText: 'DELETE', danger: true });
          if (!ok) return;
          const r = await GPN.api('estore.products.delete', { productId: b.dataset.id });
          if (r.ok) { toast('Product deleted.', 'ok'); reload(); }
          else toast(r.error || 'Delete failed.', 'err');
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonRows(4);

    const [pRes, cRes, prgRes] = await Promise.all([
      GPN.api('estore.products.list'),
      GPN.api('estore.categories.list', { includeInactive: true }),
      GPN.api('online.programmes.list')
    ]);
    if (opts.getToken && opts.tok !== opts.getToken()) return;

    const fresh = {
      products: (pRes.ok && pRes.data && pRes.data.products) || [],
      categories: (cRes.ok && cRes.data && cRes.data.categories) || [],
      progs: (prgRes.ok && prgRes.data && prgRes.data.programmes) || []
    };
    setCached('products', fresh);
    paint(fresh);
  }

  function openCategoryModal(cat, onSaved) {
    const isEdit = Boolean(cat);
    const c = cat || {};
    openModal(isEdit ? 'Edit Category — ' + c.Category_ID : 'Add E-Store Category',
      '<form id="frmCat">' +
        '<div class="gpn-field"><label>Category Name *</label><input class="gpn-input" id="ctName" value="' + esc(c.Name || '') + '" required></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Default Type</label><select class="gpn-select" id="ctType">' +
            PRODUCT_TYPES.map((t) => '<option value="' + t + '"' + ((c.Type || 'DIGITAL') === t ? ' selected' : '') + '>' + t + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Display Order</label><input class="gpn-input" type="number" id="ctOrd" value="' + esc(c.Display_Order || 10) + '"></div>' +
        '</div>' +
        (isEdit ? '<div class="gpn-field gpn-mt-sm"><label>Status</label><select class="gpn-select" id="ctSt"><option value="ACTIVE"' + (c.Status === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (c.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select></div>' : '') +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Category</button>' +
      '</form>',
      { titleHtml: svgIco('tag', 'gpn-svg-ico-sm') + '<span>' + (isEdit ? 'Edit Category — ' + esc(c.Category_ID) : 'Add E-Store Category') + '</span>', size: 'sm', centeredZoom: true }
    );
    document.getElementById('frmCat').addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = await GPN.api('estore.categories.save', {
        Category_ID: isEdit ? c.Category_ID : '',
        Name: document.getElementById('ctName').value.trim(),
        Type: document.getElementById('ctType').value,
        Display_Order: Number(document.getElementById('ctOrd').value || 10),
        Status: isEdit ? document.getElementById('ctSt').value : 'ACTIVE'
      });
      if (r.ok) { closeModal(true); toast('Category saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Failed.', 'err');
    });
  }

  function openProductModal(prod, categories, progs, allProducts, onSaved) {
    const isEdit = Boolean(prod);
    const p = prod || {};
    const curBundle = parseJsonArr(p.Bundle_Items_JSON).map((x) => (typeof x === 'string' ? x : (x.productId || x.Product_ID || '')));
    const otherProds = (allProducts || []).filter((x) => x.Product_ID !== p.Product_ID && String(x.Product_Type).toUpperCase() !== 'AFFILIATE');

    openModal(isEdit ? 'Edit Product — ' + p.Product_ID : 'Add E-Store Product',
      '<form id="frmProd">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Product Name *</label><input class="gpn-input" id="prName" value="' + esc(p.Name || '') + '" required></div>' +
          '<div class="gpn-field"><label>Product Type (6 Enums) *</label><select class="gpn-select" id="prType">' +
            PRODUCT_TYPES.map((t) => '<option value="' + t + '"' + ((p.Product_Type || 'DIGITAL') === t ? ' selected' : '') + '>' + t + '</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Category</label><select class="gpn-select" id="prCat">' +
            (categories.length
              ? categories.map((c) => '<option value="' + esc(c.Category_ID) + '" data-name="' + esc(c.Name) + '"' + (p.Category_ID === c.Category_ID || p.Category === c.Name ? ' selected' : '') + '>' + esc(c.Name) + '</option>').join('')
              : '<option value="">Booklets</option>') +
          '</select></div>' +
          '<div class="gpn-field"><label>Target Class (Optional)</label><select class="gpn-select" id="prCls">' + classOptionsHtml(p.Class || '', { placeholder: 'All / General' }) + '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>MRP (INR) *</label><input class="gpn-input" type="number" min="0" id="prPrice" value="' + esc(p.Price || 0) + '" required></div>' +
          '<div class="gpn-field"><label>Discount %</label><input class="gpn-input" type="number" min="0" max="100" id="prDisc" value="' + esc(p.Discount_Pct || 0) + '"></div>' +
          '<div class="gpn-field"><label>Faculty Stars (0–5)</label><input class="gpn-input" type="number" step="0.1" min="0" max="5" id="prStars" value="' + esc(p.GPN_Star_Rating || '') + '" placeholder="4.9"></div>' +
          '<div class="gpn-field"><label>Subject / Tag</label><input class="gpn-input" id="prTag" value="' + esc(p.Subject || p.Tag || '') + '" placeholder="CBSE 2026-27"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Cover Image URL (Blank = R2 default)</label><input class="gpn-input" type="url" id="prImg" value="' + esc(p.Image_URL || '') + '" placeholder="https://assets.guidedpathnoida.in/..."></div>' +
          '<div class="gpn-field"><label>Private R2 Key (gpn-estore-private)</label><input class="gpn-input" id="prR2" value="' + esc(p.R2_Download_Path || '') + '" placeholder="booklets/class10-maths.pdf"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Linked Online Programme (TEST_PACK / COURSE_PACK)</label><select class="gpn-select" id="prProg"><option value="">-- None --</option>' +
            progs.map((pg) => '<option value="' + esc(pg.Programme_ID) + '"' + (p.Linked_Programme_ID === pg.Programme_ID ? ' selected' : '') + '>' + esc(pg.Programme_ID) + ' — ' + esc(pg.Name) + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Affiliate URL (AFFILIATE Type Only)</label><input class="gpn-input" type="url" id="prAff" value="' + esc(p.Affiliate_URL || '') + '" placeholder="https://amazon.in/..."></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm" id="prBundleWrap"><label>Bundle Child Products (BUNDLE Type Only — unrolls downloads &amp; enrolments)</label>' +
          '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
            otherProds.map((op) => '<label style="font-size:0.8rem;padding:4px 8px;border-radius:4px;background:rgba(255,255,255,0.06);cursor:pointer"><input type="checkbox" class="prBunChk" value="' + esc(op.Product_ID) + '"' + (curBundle.includes(op.Product_ID) ? ' checked' : '') + '> ' + esc(op.Product_ID) + ': ' + esc(op.Name) + '</label>').join('') +
          '</div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Teacher Pick Note</label><input class="gpn-input" id="prPick" value="' + esc(p.Teacher_Pick_Note || '') + '" placeholder="Must-have for Board Revision"></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Description</label><textarea class="gpn-textarea" id="prDesc" rows="2">' + esc(p.Description || '') + '</textarea></div>' +
        '<div class="gpn-flex gpn-mt-sm">' +
          '<label style="cursor:pointer"><input type="checkbox" id="prBest"' + (String(p.Is_Best_Seller).toUpperCase() === 'TRUE' ? ' checked' : '') + '> Best Seller Shelf</label>' +
          '<label style="cursor:pointer"><input type="checkbox" id="prNew"' + (String(p.Is_New_Launch).toUpperCase() === 'TRUE' ? ' checked' : '') + '> New Launch Shelf</label>' +
          (isEdit ? '<select class="gpn-select" id="prSt" style="max-width:130px"><option value="ACTIVE"' + (p.Status === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (p.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select>' : '') +
        '</div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Product</button>' +
      '</form>',
      { titleHtml: svgIco('bag', 'gpn-svg-ico-sm') + '<span>' + (isEdit ? 'Edit Product — ' + esc(p.Product_ID) : 'Add E-Store Product') + '</span>', size: 'lg' }
    );

    const typeSel = document.getElementById('prType');
    const bunWrap = document.getElementById('prBundleWrap');
    const syncType = () => { bunWrap.classList.toggle('gpn-hidden', typeSel.value !== 'BUNDLE'); };
    typeSel.addEventListener('change', syncType);
    syncType();

    document.getElementById('frmProd').addEventListener('submit', async (e) => {
      e.preventDefault();
      const catSel = document.getElementById('prCat');
      const catName = catSel.selectedOptions[0] ? (catSel.selectedOptions[0].dataset.name || catSel.selectedOptions[0].textContent) : 'Booklets';
      const bundleIds = typeSel.value === 'BUNDLE'
        ? Array.from(document.querySelectorAll('.prBunChk:checked')).map((c) => c.value)
        : [];

      const data = {
        Name: document.getElementById('prName').value.trim(),
        Product_Type: typeSel.value,
        Category_ID: catSel.value,
        Category: catName,
        Class: document.getElementById('prCls').value,
        Price: Number(document.getElementById('prPrice').value || 0),
        Discount_Pct: Number(document.getElementById('prDisc').value || 0),
        GPN_Star_Rating: document.getElementById('prStars').value,
        Image_URL: document.getElementById('prImg').value.trim(),
        R2_Download_Path: cleanR2Client(document.getElementById('prR2').value),
        Linked_Programme_ID: document.getElementById('prProg').value,
        Affiliate_URL: document.getElementById('prAff').value.trim(),
        Bundle_Items_JSON: bundleIds.length ? JSON.stringify(bundleIds) : '',
        Tag: document.getElementById('prTag').value.trim(),
        Teacher_Pick_Note: document.getElementById('prPick').value.trim(),
        Description: document.getElementById('prDesc').value.trim(),
        Is_Best_Seller: document.getElementById('prBest').checked,
        Is_New_Launch: document.getElementById('prNew').checked
      };
      if (isEdit) data.Status = document.getElementById('prSt').value;

      const r = isEdit
        ? await GPN.api('estore.products.update', { productId: p.Product_ID, patch: data })
        : await GPN.api('estore.products.create', data);
      if (r.ok) { closeModal(true); toast('Product saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 2: ORDERS (DISPATCH + MANUAL FALLBACK + DELETE) & 5-RULE COUPONS
   * ========================================================================== */
  async function renderOrdersAndCouponsTab(el, isSuper, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('orders') : null;

    function paint(data) {
      const orders = data.orders || [];
      const coupons = data.coupons || [];
      const products = data.products || [];
      const sMap = data.sMap || {};

      el.innerHTML =
        '<div class="gpn-card gpn-mb">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('box') + '<span>E-Store Orders (' + orders.length + ')</span></h3>' +
            '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnRefOrd">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnManOrd">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Manual Order</span></button>' +
            '</div>' +
          '</div>' +

          (orders.length
            ? '<div class="gpn-row-list">' +
              orders.slice(0, 120).map((o) => {
                const isPaid = String(o.Payment_Status || '').toUpperCase() === 'PAID';
                const isAuto = o.Order_Source === 'AUTO';
                return (
                  '<div class="gpn-row ' + (isPaid ? 'is-ok' : 'is-gold') + '">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-head">' +
                          '<span class="gpn-row-title">' + esc(o.Customer_Name) + '</span>' +
                          '<span class="gpn-badge gpn-badge-gold">' + esc(o.Order_ID) + '</span>' +
                          statusBadge(o.Payment_Status) +
                          '<span class="gpn-badge ' + (isAuto ? 'gpn-badge-ok' : 'gpn-badge-info') + '">' + esc(o.Order_Source) + ' &middot; ' + esc(o.Method) + '</span>' +
                        '</div>' +
                        '<div class="gpn-row-meta">' +
                          '<span>' + esc(o.Product_Name) + '</span>' +
                          (o.Coupon_Code ? '<span class="gpn-row-dot">&middot;</span><span>Coupon: <code>' + esc(o.Coupon_Code) + '</code></span>' : '') +
                        '</div>' +
                        '<div class="gpn-row-meta" style="margin-top:2px">' +
                          '<span>' + esc(o.Order_Date) + '</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>Buyer: ' + esc(o.Buyer_ID || '-') + '</span>' +
                          (o.Beneficiary_Student_ID ? '<span class="gpn-row-dot">&middot;</span><span>Beneficiary: ' + esc(o.Beneficiary_Student_ID) + '</span>' : '') +
                        '</div>' +
                      '</div>' +
                      '<div class="gpn-row-right">' +
                        '<span class="gpn-row-metric" style="margin-right:4px">' + formatINR(o.Amount_Paid) + '</span>' +
                        '<select class="gpn-select selDisp" data-id="' + esc(o.Order_ID) + '" style="width:118px;padding:4px;min-height:32px;font-size:0.78rem">' +
                          ['NA', 'PENDING', 'DISPATCHED', 'DELIVERED'].map((ds) => '<option value="' + ds + '"' + ((o.Dispatch_Status || 'NA') === ds ? ' selected' : '') + '>' + ds + '</option>').join('') +
                        '</select>' +
                        (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelOrd" data-id="' + esc(o.Order_ID) + '">' + svgIco('trash', 'gpn-svg-ico-xs') + '</button>' : '') +
                      '</div>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
              '</div>'
            : empty('No E-Store orders yet.')) +
        '</div>' +

        '<div class="gpn-card gpn-card-gold">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('ticket') + '<span>E-Store Coupons &amp; Welcome Reward Caps (' + coupons.length + ')</span></h3>' +
            '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddCpn">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Add Coupon</span></button>' +
          '</div>' +

          '<div class="gpn-act-summary gpn-mb">' +
            '<div class="gpn-between" style="flex-wrap:wrap;gap:8px">' +
              '<div style="font-size:0.84rem"><strong>Auto-Minted Welcome Perk Caps:</strong> 50% Profile (<code>GPN5-Uxxxx</code>) &amp; 100% WhatsApp Verified (<code>GPN10-Uxxxx</code>)</div>' +
              '<div class="gpn-flex">' +
                '<label style="font-size:0.8rem">5% Cap INR <input class="gpn-input" type="number" id="cap5Inp" value="' + esc(sMap.ESTORE_WELCOME_5_CAP || 100) + '" style="width:80px;display:inline-block;padding:4px 6px"' + (isSuper ? '' : ' readonly') + '></label>' +
                '<label style="font-size:0.8rem">10% Cap INR <input class="gpn-input" type="number" id="cap10Inp" value="' + esc(sMap.ESTORE_WELCOME_10_CAP || 250) + '" style="width:80px;display:inline-block;padding:4px 6px"' + (isSuper ? '' : ' readonly') + '></label>' +
                (isSuper ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnSaveCaps">Save Caps</button>' : '') +
              '</div>' +
            '</div>' +
          '</div>' +

          (coupons.length
            ? '<div class="gpn-row-list">' +
              coupons.slice(0, 80).map((c) => {
                const disc = c.Type === 'PERCENT' ? (esc(c.Value) + '% OFF') : (formatINR(c.Value) + ' FLAT');
                return (
                  '<div class="gpn-row ' + (c.Status === 'ACTIVE' ? 'is-gold' : 'is-cyan') + '">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-head">' +
                          '<span class="gpn-badge gpn-badge-gold">' + esc(c.Code) + '</span>' +
                          '<span class="gpn-row-title">' + disc + '</span>' +
                          '<span class="gpn-badge gpn-badge-info">' + esc(c.Coupon_ID) + '</span>' +
                          statusBadge(c.Status) +
                        '</div>' +
                        '<div class="gpn-row-meta">' +
                          '<span>Scope: ' + esc(c.Scope_Type || 'ALL') + (c.Scope_ID ? ' (' + esc(c.Scope_ID) + ')' : '') + '</span>' +
                          (Number(c.Max_Discount_Cap) > 0 ? '<span class="gpn-row-dot">&middot;</span><span>Cap: ' + formatINR(c.Max_Discount_Cap) + '</span>' : '') +
                          (String(c.One_Use_Per_Buyer).toUpperCase() === 'TRUE' ? '<span class="gpn-row-dot">&middot;</span><span>1/Buyer</span>' : '') +
                          '<span class="gpn-row-dot">&middot;</span><span>Used: ' + esc(c.Used_Count || 0) + '/' + (Number(c.Usage_Limit) > 0 ? esc(c.Usage_Limit) : 'Unlimited') + '</span>' +
                          '<span class="gpn-row-dot">&middot;</span><span>Valid: ' + esc(c.Valid_Until || 'No expiry') + '</span>' +
                        '</div>' +
                      '</div>' +
                      '<div class="gpn-row-right">' +
                        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdCpn" data-id="' + esc(c.Coupon_ID) + '">Edit</button>' +
                        '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelCpn" data-id="' + esc(c.Coupon_ID) + '">' + svgIco('trash', 'gpn-svg-ico-xs') + '</button>' +
                      '</div>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
              '</div>'
            : empty('No E-Store coupons created yet.')) +
        '</div>';

      const reload = () => {
        invalidateCache('orders');
        renderOrdersAndCouponsTab(el, isSuper, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
      };

      el.querySelector('#btnRefOrd').addEventListener('click', reload);

      el.querySelectorAll('.selDisp').forEach((sel) => {
        sel.addEventListener('change', async () => {
          const r = await GPN.api('estore.orders.updateDispatch', { orderId: sel.dataset.id, dispatchStatus: sel.value });
          if (r.ok) { invalidateCache('orders'); toast(sel.dataset.id + ' dispatch updated to ' + sel.value, 'ok'); }
          else toast(r.error || 'Failed.', 'err');
        });
      });

      el.querySelectorAll('.btnDelOrd').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Order ' + b.dataset.id + '?', 'Live PAID orders are audit-locked once SYSTEM_LAUNCH_ENABLED = TRUE. Pre-launch or pending orders can be deleted.', { requireText: 'DELETE', danger: true });
          if (!ok) return;
          const r = await GPN.api('estore.orders.delete', { orderId: b.dataset.id, confirmText: 'DELETE' });
          if (r.ok) { toast('Order deleted.', 'ok'); reload(); }
          else toast(r.error || 'Delete blocked/failed.', 'err');
        });
      });

      el.querySelector('#btnManOrd').addEventListener('click', () => openManualOrderModal(products, reload));

      const capsBtn = el.querySelector('#btnSaveCaps');
      if (capsBtn) {
        capsBtn.addEventListener('click', async () => {
          capsBtn.disabled = true;
          const [r1, r2] = await Promise.all([
            GPN.api('config.settings.update', { key: 'ESTORE_WELCOME_5_CAP', value: el.querySelector('#cap5Inp').value.trim() }),
            GPN.api('config.settings.update', { key: 'ESTORE_WELCOME_10_CAP', value: el.querySelector('#cap10Inp').value.trim() })
          ]);
          capsBtn.disabled = false;
          if (r1.ok && r2.ok) { invalidateCache('orders'); toast('Welcome Reward Caps updated!', 'ok'); }
          else toast((r1.error || r2.error) || 'Failed to update caps.', 'err');
        });
      }

      el.querySelector('#btnAddCpn').addEventListener('click', () => openCouponModal(null, reload));
      el.querySelectorAll('.btnEdCpn').forEach((b) => {
        b.addEventListener('click', () => {
          const c = coupons.find((x) => x.Coupon_ID === b.dataset.id);
          if (c) openCouponModal(c, reload);
        });
      });
      el.querySelectorAll('.btnDelCpn').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Coupon?', 'Delete coupon ' + b.dataset.id + '?', { danger: true });
          if (!ok) return;
          const r = await GPN.api('estore.coupons.delete', { couponId: b.dataset.id });
          if (r.ok) { toast('Coupon deleted.', 'ok'); reload(); }
          else toast(r.error || 'Failed.', 'err');
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonRows(4);

    const [oRes, cRes, pRes, setRes] = await Promise.all([
      GPN.api('estore.orders.list'),
      GPN.api('estore.coupons.list'),
      GPN.api('estore.products.list'),
      GPN.api('config.settings.get')
    ]);
    if (opts.getToken && opts.tok !== opts.getToken()) return;

    const sMap = (setRes.ok && setRes.data && (setRes.data.settings || setRes.data.settingsMap)) || {};
    const fresh = {
      orders: (oRes.ok && oRes.data && oRes.data.orders) || [],
      coupons: (cRes.ok && cRes.data && cRes.data.coupons) || [],
      products: (pRes.ok && pRes.data && pRes.data.products) || [],
      sMap
    };
    setCached('orders', fresh);
    paint(fresh);
  }

  function openManualOrderModal(products, onSaved) {
    const activeProds = (products || []).filter((p) => String(p.Product_Type).toUpperCase() !== 'AFFILIATE');
    if (!activeProds.length) { toast('Create an E-Store product first.', 'warn'); return; }
    openModal('Record Manual Fallback Order',
      '<form id="frmMOrd">' +
        '<div class="gpn-field"><label>Product *</label><select class="gpn-select" id="moProd" required>' +
          activeProds.map((p) => '<option value="' + esc(p.Product_ID) + '" data-price="' + esc(p.Final_Price) + '">' + esc(p.Product_ID) + ' — ' + esc(p.Name) + ' (' + formatINR(p.Final_Price) + ')</option>').join('') +
        '</select></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Buyer ID (Sxxxx / Pxxxx / Uxxxx) *</label><input class="gpn-input" id="moBid" required placeholder="e.g. S0001 or U0001" style="text-transform:uppercase"></div>' +
          '<div class="gpn-field"><label>Beneficiary Student ID (Optional)</label><input class="gpn-input" id="moBenef" placeholder="e.g. S0001" style="text-transform:uppercase"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Amount Paid (INR) *</label><input class="gpn-input" type="number" min="0" id="moAmt" value="' + esc(activeProds[0] ? activeProds[0].Final_Price : 0) + '" required></div>' +
          '<div class="gpn-field"><label>Method</label><select class="gpn-select" id="moMet"><option value="UPI">UPI</option><option value="CASH">CASH</option><option value="BANK_TRANSFER">BANK_TRANSFER</option></select></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Order Notes / Desk Reference</label><input class="gpn-input" id="moNote" placeholder="e.g. Paid via office UPI UTR #..."></div>' +
        '<label class="gpn-flex gpn-mt-sm" style="cursor:pointer"><input type="checkbox" id="moNot" checked> Dispatch Order Confirmation Notification (respects Kill-Switch)</label>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Create Manual Order</button>' +
      '</form>',
      { titleHtml: svgIco('box', 'gpn-svg-ico-sm') + '<span>Record Manual Fallback Order</span>', size: 'md', centeredZoom: true }
    );
    document.getElementById('moProd').addEventListener('change', (e) => {
      const opt = e.target.selectedOptions[0];
      if (opt) document.getElementById('moAmt').value = opt.dataset.price || 0;
    });
    document.getElementById('frmMOrd').addEventListener('submit', async (e) => {
      e.preventDefault();
      const prodId = document.getElementById('moProd').value;
      const buyerId = document.getElementById('moBid').value.trim().toUpperCase();
      const benId = document.getElementById('moBenef').value.trim().toUpperCase();
      const totalAmount = Number(document.getElementById('moAmt').value || 0);
      const met = document.getElementById('moMet').value;
      const note = document.getElementById('moNote').value.trim();

      const r = await GPN.api('estore.orders.manualFallback', {
        buyerId,
        beneficiaryStudentId: benId || undefined,
        items: [{ productId: prodId, qty: 1 }],
        totalAmount,
        notes: [met, note].filter(Boolean).join(' — '),
        sendNotify: document.getElementById('moNot').checked
      });
      if (r.ok) {
        const oid = (r.data && (r.data.Order_ID || (r.data.order && r.data.order.order_id))) || '';
        closeModal(true);
        toast('Manual Order ' + oid + ' recorded!', 'ok');
        if (onSaved) onSaved();
      } else {
        toast(r.error || 'Failed.', 'err');
      }
    });
  }

  function openCouponModal(cpn, onSaved) {
    const isEdit = Boolean(cpn);
    const c = cpn || {};
    openModal(isEdit ? 'Edit Coupon — ' + c.Code : 'Create 5-Rule E-Store Coupon',
      '<form id="frmCpn">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Coupon Code *</label><input class="gpn-input" id="cpCode" value="' + esc(c.Code || '') + '" placeholder="BOARD2026" style="text-transform:uppercase"' + (isEdit ? ' readonly' : ' required') + '></div>' +
          '<div class="gpn-field"><label>Discount Type</label><select class="gpn-select" id="cpType"><option value="PERCENT"' + ((c.Type || 'PERCENT') === 'PERCENT' ? ' selected' : '') + '>PERCENT (%)</option><option value="FLAT"' + (c.Type === 'FLAT' ? ' selected' : '') + '>FLAT (INR)</option></select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Value *</label><input class="gpn-input" type="number" min="1" id="cpVal" value="' + esc(c.Value || 10) + '" required></div>' +
          '<div class="gpn-field"><label>Max Discount Cap (INR, 0=None)</label><input class="gpn-input" type="number" min="0" id="cpCap" value="' + esc(c.Max_Discount_Cap || 0) + '"></div>' +
          '<div class="gpn-field"><label>Usage Limit (0=Unlimited)</label><input class="gpn-input" type="number" min="0" id="cpLim" value="' + esc(c.Usage_Limit || 0) + '"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Scope Type</label><select class="gpn-select" id="cpScType">' +
            ['ALL', 'CATEGORY', 'PRODUCT', 'BUYER'].map((s) => '<option value="' + s + '"' + ((c.Scope_Type || 'ALL') === s ? ' selected' : '') + '>' + s + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Scope ID (Vxxxx / Kxxxx / Uxxxx)</label><input class="gpn-input" id="cpScId" value="' + esc(c.Scope_ID || '') + '" placeholder="Leave blank for ALL"></div>' +
          '<div class="gpn-field"><label>Valid Until (Optional)</label><input class="gpn-input" type="date" id="cpUntil" value="' + esc(toDateInputYmd(c.valid_until || c.Valid_Until)) + '"></div>' +
        '</div>' +
        '<div class="gpn-flex gpn-mt-sm">' +
          '<label style="cursor:pointer"><input type="checkbox" id="cpOne"' + (String(c.One_Use_Per_Buyer).toUpperCase() === 'TRUE' ? ' checked' : '') + '> One Use Per Buyer</label>' +
          (isEdit ? '<select class="gpn-select" id="cpSt" style="max-width:140px"><option value="ACTIVE"' + (c.Status === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (c.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select>' : '') +
        '</div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Coupon</button>' +
      '</form>',
      { titleHtml: svgIco('ticket', 'gpn-svg-ico-sm') + '<span>' + (isEdit ? 'Edit Coupon — ' + esc(c.Code) : 'Create E-Store Coupon') + '</span>', size: 'md', centeredZoom: true }
    );
    document.getElementById('frmCpn').addEventListener('submit', async (e) => {
      e.preventDefault();
      const ymd = document.getElementById('cpUntil').value;
      const data = {
        Code: document.getElementById('cpCode').value.trim().toUpperCase(),
        Type: document.getElementById('cpType').value,
        Value: Number(document.getElementById('cpVal').value),
        Max_Discount_Cap: Number(document.getElementById('cpCap').value || 0),
        Scope_Type: document.getElementById('cpScType').value,
        Scope_ID: document.getElementById('cpScId').value.trim(),
        Valid_Until: ymd ? (ymd + 'T23:59:59+05:30') : null,
        Usage_Limit: Number(document.getElementById('cpLim').value || 0),
        One_Use_Per_Buyer: document.getElementById('cpOne').checked
      };
      if (isEdit) data.Status = document.getElementById('cpSt').value;
      const r = isEdit
        ? await GPN.api('estore.coupons.update', { couponId: c.Coupon_ID, patch: data })
        : await GPN.api('estore.coupons.create', data);
      if (r.ok) { closeModal(true); toast('Coupon saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 3: RICH SAFE-HTML ANNOUNCEMENTS & HEADER MARQUEE COMPOSER
   * ========================================================================== */
  async function renderAnnouncementsTab(el, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('anns') : null;

    function paint(list) {
      el.innerHTML =
        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('megaphone') + '<span>Rich-HTML Announcements &amp; Header Marquee (' + list.length + ')</span></h3>' +
            '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnDelExpAnn">' + svgIco('trash', 'gpn-svg-ico-xs') + '<span>Delete Expired</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnNewMarquee">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Header Marquee</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewAnn">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>New Announcement</span></button>' +
            '</div>' +
          '</div>' +
          '<p class="gpn-muted" style="margin-top:0">Use <strong>Header Marquee</strong> (or select <code>MARQUEE</code> + <code>Top Header Marquee</code>) to publish a live scrolling top ticker across all pages.</p>' +

          (list.length
            ? '<div class="gpn-row-list">' +
              list.map((a) => {
                const surfs = parseJsonArr(a.Target_Surfaces_JSON);
                const isPinned = String(a.Is_Pinned).toUpperCase() === 'TRUE';
                const isMarquee = String(a.Display_Mode).toUpperCase() === 'MARQUEE' || surfs.includes('TOP_MARQUEE');
                return (
                  '<div class="gpn-row ' + (isPinned || isMarquee ? 'is-gold' : 'is-cyan') + '">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-head">' +
                          (isPinned ? '<span style="color:var(--gpn-amber-bright);display:inline-flex">' + svgIco('pin', 'gpn-svg-ico-xs') + '</span>' : '') +
                          '<span class="gpn-row-title">' + esc(a.Title) + '</span>' +
                          (isMarquee ? '<span class="gpn-badge gpn-badge-gold">MARQUEE</span>' : '<span class="gpn-badge gpn-badge-info">' + esc(a.Display_Mode || 'CARD') + '</span>') +
                          statusBadge(a.Status) +
                        '</div>' +
                        '<div style="font-size:0.84rem;margin:6px 0;color:#E2EEFF">' + sanitizeRichHtml(a.Message) + '</div>' +
                        '<div class="gpn-row-meta">' +
                          '<span>Surfaces: ' + esc(surfs.join(', ') || 'ALL') + '</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>Audience: ' + esc(a.Audience || 'ALL') + '</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>Dates: ' + esc(a.Start_Date || 'Now') + ' – ' + esc(a.End_Date || 'No expiry') + '</span>' +
                        '</div>' +
                      '</div>' +
                      '<div class="gpn-row-right">' +
                        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdAnn" data-id="' + esc(a.Ann_ID) + '">Edit</button>' +
                        '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelAnn" data-id="' + esc(a.Ann_ID) + '">' + svgIco('trash', 'gpn-svg-ico-xs') + '</button>' +
                      '</div>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
              '</div>'
            : empty('No announcements published yet.')) +
        '</div>';

      const reload = () => {
        invalidateCache('anns');
        renderAnnouncementsTab(el, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
      };

      el.querySelector('#btnNewAnn').addEventListener('click', () => openAnnouncementModal(null, false, reload));
      el.querySelector('#btnNewMarquee').addEventListener('click', () => openAnnouncementModal(null, true, reload));
      el.querySelectorAll('.btnEdAnn').forEach((b) => {
        b.addEventListener('click', () => {
          const a = list.find((x) => x.Ann_ID === b.dataset.id);
          if (a) openAnnouncementModal(a, false, reload);
        });
      });
      el.querySelectorAll('.btnDelAnn').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Announcement?', 'Remove ' + b.dataset.id + '?', { danger: true });
          if (!ok) return;
          const dr = await GPN.api('promos.announcements.delete', { annId: b.dataset.id });
          if (dr.ok) { refreshLocalPublicBundle(); toast('Deleted.', 'ok'); reload(); }
          else toast(dr.error || 'Failed.', 'err');
        });
      });
      el.querySelector('#btnDelExpAnn').addEventListener('click', async () => {
        const ok = await confirmDialog('Bulk Delete Expired Announcements?', 'Removes all announcements whose End Date has passed.');
        if (!ok) return;
        const dr = await GPN.api('promos.announcements.delete', { deleteExpired: true });
        if (dr.ok) { refreshLocalPublicBundle(); toast('Deleted ' + (dr.data.deletedCount || 0) + ' expired announcement(s).', 'ok'); reload(); }
        else toast(dr.error || 'Failed.', 'err');
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonRows(3);

    const r = await GPN.api('promos.announcements.list');
    if (opts.getToken && opts.tok !== opts.getToken()) return;
    const list = (r.ok && r.data && r.data.announcements) || [];
    setCached('anns', list);
    paint(list);
  }

  function openAnnouncementModal(ann, marqueePreset, onSaved) {
    const isEdit = Boolean(ann);
    const a = ann || {};
    const curSurfs = isEdit ? parseJsonArr(a.Target_Surfaces_JSON) : (marqueePreset ? ['TOP_MARQUEE'] : ['APP_HOME']);
    const curAuds = isEdit ? parseJsonArr(a.Target_Audiences_JSON) : ['ALL'];
    const dispMode = isEdit ? (a.Display_Mode || 'CARD') : (marqueePreset ? 'MARQUEE' : 'CARD');

    openModal(isEdit ? 'Edit Announcement — ' + a.Ann_ID : (marqueePreset ? 'Header Marquee Composer' : 'New Rich-HTML Announcement'),
      '<form id="frmAnn">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Title *</label><input class="gpn-input" id="anTitle" value="' + esc(a.Title || '') + '" required placeholder="e.g. Admissions Open 2026-27"></div>' +
          '<div class="gpn-field"><label>Display Mode</label><select class="gpn-select" id="anMode">' +
            ['CARD', 'BANNER', 'MARQUEE'].map((m) => '<option value="' + m + '"' + (dispMode === m ? ' selected' : '') + '>' + m + (m === 'MARQUEE' ? ' (Scrolling Header Strip)' : '') + '</option>').join('') +
          '</select></div>' +
        '</div>' +

        '<div class="gpn-field gpn-mt-sm"><label>Target Surfaces (Check <strong>Top Header Marquee</strong> for global scrolling ticker)</label>' +
          '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
            SURFACES.map((sf) => '<label style="font-size:0.8rem;padding:5px 9px;border-radius:4px;background:rgba(255,255,255,0.07);cursor:pointer"><input type="checkbox" class="anSurfChk" value="' + sf.key + '"' + (curSurfs.includes(sf.key) ? ' checked' : '') + '> ' + sf.label + '</label>').join('') +
          '</div>' +
        '</div>' +

        '<div class="gpn-field gpn-mt-sm"><label>Rich Safe-HTML Message * (Supports &lt;b&gt;, &lt;span style="color:#FBBF24"&gt;, &lt;a href="https://..."&gt;)</label>' +
          '<textarea class="gpn-textarea" id="anMsg" rows="4" required>' + esc(a.Message || '') + '</textarea>' +
          '<div class="gpn-card gpn-mt-sm" style="padding:10px;margin-bottom:0"><div class="gpn-muted" style="font-size:0.74rem;margin-bottom:4px">Live Sanitized Preview:</div><div id="anLivePrev"></div></div>' +
        '</div>' +

        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>CTA Label (Optional)</label><input class="gpn-input" id="anCtaL" value="' + esc(a.CTA_Label || '') + '" placeholder="Explore E-Store"></div>' +
          '<div class="gpn-field"><label>CTA URL (https://)</label><input class="gpn-input" type="url" id="anCtaU" value="' + esc(a.CTA_URL || '') + '" placeholder="https://my.guidedpathnoida.in/estore.html"></div>' +
        '</div>' +

        '<div class="gpn-field gpn-mt-sm"><label>Target Audiences</label>' +
          '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
            AUDIENCES.map((aud) => '<label style="font-size:0.78rem;padding:4px 8px;border-radius:4px;background:rgba(255,255,255,0.06);cursor:pointer"><input type="checkbox" class="anAudChk" value="' + aud + '"' + (curAuds.includes(aud) || (!curAuds.length && aud === 'ALL') ? ' checked' : '') + '> ' + aud + '</label>').join('') +
          '</div>' +
        '</div>' +

        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Priority</label><select class="gpn-select" id="anPrio">' +
            ['INFO', 'IMPORTANT', 'URGENT'].map((p) => '<option value="' + p + '"' + ((a.Priority || 'INFO') === p ? ' selected' : '') + '>' + p + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Start Date (dd-MMM-yyyy)</label><input class="gpn-input" id="anStart" value="' + esc(a.Start_Date || todayISTStr()) + '"></div>' +
          '<div class="gpn-field"><label>End Date (Optional)</label><input class="gpn-input" id="anEnd" value="' + esc(a.End_Date || '') + '" placeholder="31-Mar-2027"></div>' +
        '</div>' +

        '<div class="gpn-flex gpn-mt-sm">' +
          '<label style="cursor:pointer"><input type="checkbox" id="anPin"' + (String(a.Is_Pinned).toUpperCase() === 'TRUE' ? ' checked' : '') + '> Pin to Top</label>' +
          '<select class="gpn-select" id="anSt" style="max-width:130px"><option value="ACTIVE"' + ((a.Status || 'ACTIVE') === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (a.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select>' +
        '</div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">' + svgIco('send', 'gpn-svg-ico-xs') + '<span>Publish Announcement</span></button>' +
      '</form>',
      { titleHtml: svgIco('megaphone', 'gpn-svg-ico-sm') + '<span>' + (isEdit ? 'Edit Announcement' : (marqueePreset ? 'Header Marquee Composer' : 'New Announcement')) + '</span>', size: 'lg' }
    );

    const msgEl = document.getElementById('anMsg');
    const prevEl = document.getElementById('anLivePrev');
    const updatePrev = () => { prevEl.innerHTML = sanitizeRichHtml(msgEl.value); };
    msgEl.addEventListener('input', updatePrev);
    updatePrev();

    document.getElementById('anMode').addEventListener('change', (e) => {
      if (e.target.value === 'MARQUEE') {
        const cb = document.querySelector('.anSurfChk[value="TOP_MARQUEE"]');
        if (cb) cb.checked = true;
      }
    });

    document.getElementById('frmAnn').addEventListener('submit', async (e) => {
      e.preventDefault();
      const surfs = Array.from(document.querySelectorAll('.anSurfChk:checked')).map((c) => c.value);
      const auds = Array.from(document.querySelectorAll('.anAudChk:checked')).map((c) => c.value);
      const r = await GPN.api('promos.announcements.save', {
        Ann_ID: isEdit ? a.Ann_ID : '',
        Title: document.getElementById('anTitle').value.trim(),
        Display_Mode: document.getElementById('anMode').value,
        Message: msgEl.value.trim(),
        CTA_Label: document.getElementById('anCtaL').value.trim(),
        CTA_URL: document.getElementById('anCtaU').value.trim(),
        Audience: auds[0] || 'ALL',
        Target_Audiences_JSON: auds.length ? auds : ['ALL'],
        Target_Surfaces_JSON: surfs,
        Priority: document.getElementById('anPrio').value,
        Start_Date: document.getElementById('anStart').value.trim(),
        End_Date: document.getElementById('anEnd').value.trim(),
        Is_Pinned: document.getElementById('anPin').checked,
        Status: document.getElementById('anSt').value
      });
      if (r.ok) { closeModal(true); refreshLocalPublicBundle(); toast('Announcement saved!', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 4: 3-ZONE MULTI-SURFACE CUSTOM HTML/CSS/JS WIDGET MANAGER (T0001 LOCK)
   * ========================================================================== */
  async function renderWidgetsTab(el, isSuper, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('widgets') : null;

    function paint(widgets) {
      el.innerHTML =
        '<div class="gpn-card gpn-card-gold">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('code') + '<span>3-Zone Custom HTML / CSS / JS Widgets (' + widgets.length + ')</span></h3>' +
            (isSuper
              ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddWidget">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Add Custom Widget</span></button>'
              : '<span class="gpn-badge gpn-badge-warn">Super Admin (T0001) Write-Only</span>') +
          '</div>' +
          '<p class="gpn-muted" style="margin-top:0;font-size:0.84rem">Deploy custom HTML, <code>&lt;style&gt;</code>, or <code>&lt;script&gt;</code> blocks across any combination of the <strong>9 App Surfaces</strong> and <strong>3 Vertical Zones (TOP, MIDDLE, BOTTOM)</strong>. Zones with no active widget remain strictly <code>0px</code> hidden.</p>' +

          (widgets.length
            ? '<div class="gpn-row-list">' +
              widgets.map((w) => {
                const pages = parseJsonArr(w.Target_Pages_JSON || w.Target_Pages || w.Placement);
                const zones = parseJsonArr(w.Target_Zones_JSON || w.Target_Zones || w.Zone);
                const mode = String(w.Render_Mode || 'RAW_HTML').toUpperCase();
                const rawHtml = String(w.HTML_Code || '').trim();
                return (
                  '<div class="gpn-row is-gold">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-head">' +
                          '<span class="gpn-row-title">' + esc(w.Title || w.Banner_ID) + '</span>' +
                          '<span class="gpn-badge gpn-badge-gold">' + esc(w.Banner_ID) + '</span>' +
                          '<span class="gpn-badge gpn-badge-info">' + esc(mode) + '</span>' +
                          zones.map((z) => '<span class="gpn-badge gpn-badge-ok">' + esc(z) + '</span>').join('') +
                          statusBadge(w.Status || 'ACTIVE') +
                        '</div>' +
                        '<div class="gpn-row-meta">' +
                          '<span>Surfaces: <strong>' + esc(pages.join(', ') || 'None') + '</strong></span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>Order #' + esc(w.Display_Order || 10) + '</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>' + rawHtml.length + ' chars</span>' +
                        '</div>' +
                      '</div>' +
                      (isSuper
                        ? '<div class="gpn-row-right">' +
                            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdWid" data-id="' + esc(w.Banner_ID) + '">Edit</button>' +
                            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelWid" data-id="' + esc(w.Banner_ID) + '">' + svgIco('trash', 'gpn-svg-ico-xs') + '</button>' +
                          '</div>'
                        : '') +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
              '</div>'
            : empty('No 3-zone custom widgets created yet.')) +
        '</div>';

      const reload = () => {
        invalidateCache('widgets');
        renderWidgetsTab(el, isSuper, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
      };

      if (isSuper) {
        const addBtn = el.querySelector('#btnAddWidget');
        if (addBtn) addBtn.addEventListener('click', () => openWidgetModal(null, reload));
        el.querySelectorAll('.btnEdWid').forEach((b) => {
          b.addEventListener('click', () => {
            const w = widgets.find((x) => x.Banner_ID === b.dataset.id);
            if (w) openWidgetModal(w, reload);
          });
        });
        el.querySelectorAll('.btnDelWid').forEach((b) => {
          b.addEventListener('click', async () => {
            const ok = await confirmDialog('Delete Widget ' + b.dataset.id + '?', 'Removes this custom widget from all targeted surfaces immediately.', { danger: true });
            if (!ok) return;
            const dr = await GPN.api('promos.banners.delete', { bannerId: b.dataset.id });
            if (dr.ok) { refreshLocalPublicBundle(); toast('Widget deleted.', 'ok'); reload(); }
            else toast(dr.error || 'Delete failed.', 'err');
          });
        });
      }
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonRows(3);

    const r = await GPN.api('promos.banners.list');
    if (opts.getToken && opts.tok !== opts.getToken()) return;
    const widgets = (r.ok && r.data && (r.data.widgets || r.data.banners)) || [];
    setCached('widgets', widgets);
    paint(widgets);
  }

  function openWidgetModal(widget, onSaved) {
    const isEdit = Boolean(widget);
    const w = widget || {};
    const curPages = isEdit ? parseJsonArr(w.Target_Pages_JSON || w.Target_Pages) : ['HOMEPAGE'];
    const curZones = isEdit ? parseJsonArr(w.Target_Zones_JSON || w.Target_Zones) : ['MIDDLE'];
    const curMode = String(w.Render_Mode || 'RAW_HTML').toUpperCase();

    openModal(isEdit ? 'Edit 3-Zone Widget — ' + w.Banner_ID : 'Create 3-Zone Custom Widget',
      '<form id="frmWidget">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Widget Title (Admin Label) *</label><input class="gpn-input" id="wdTitle" value="' + esc(w.Title || '') + '" required placeholder="e.g. Admission Drive Promo Banner"></div>' +
          '<div class="gpn-field"><label>Render Mode</label><select class="gpn-select" id="wdMode">' +
            '<option value="RAW_HTML"' + (curMode === 'RAW_HTML' ? ' selected' : '') + '>RAW_HTML (Custom HTML + CSS + JS)</option>' +
            '<option value="MARQUEE"' + (curMode === 'MARQUEE' ? ' selected' : '') + '>MARQUEE (Scrolling Ticker Strip)</option>' +
          '</select></div>' +
        '</div>' +

        '<div class="gpn-field gpn-mt-sm">' +
          '<label>Target App Surfaces (Select 1 or More of the 9 Surfaces) *</label>' +
          '<div class="gpn-grid gpn-grid-2" style="gap:6px;margin-top:4px">' +
            WIDGET_PAGES.map((pg) =>
              '<label style="font-size:0.8rem;padding:6px 9px;border-radius:4px;background:rgba(255,255,255,0.06);border:1px solid rgba(56,189,248,0.22);cursor:pointer;display:flex;align-items:center;gap:6px">' +
                '<input type="checkbox" class="wdPageChk" value="' + esc(pg.key) + '"' + (curPages.includes(pg.key) ? ' checked' : '') + '> ' +
                '<span>' + esc(pg.label) + '</span>' +
              '</label>'
            ).join('') +
          '</div>' +
        '</div>' +

        '<div class="gpn-field gpn-mt-sm">' +
          '<label>Target Vertical Zones (TOP, MIDDLE, and/or BOTTOM) *</label>' +
          '<div class="gpn-flex" style="flex-wrap:wrap;gap:8px;margin-top:4px">' +
            WIDGET_ZONES.map((zn) =>
              '<label style="font-size:0.82rem;padding:7px 11px;border-radius:4px;background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.42);cursor:pointer;display:inline-flex;align-items:center;gap:6px">' +
                '<input type="checkbox" class="wdZoneChk" value="' + esc(zn.key) + '"' + (curZones.includes(zn.key) ? ' checked' : '') + '> ' +
                '<strong>' + esc(zn.label) + '</strong>' +
              '</label>'
            ).join('') +
          '</div>' +
        '</div>' +

        '<div class="gpn-field gpn-mt-sm">' +
          '<label>Custom HTML / CSS / JS Code *</label>' +
          '<textarea class="gpn-textarea" id="wdHtml" rows="7" required style="font-family:ui-monospace,Consolas,monospace;font-size:0.82rem">' + esc(w.HTML_Code || '') + '</textarea>' +
          '<div class="gpn-card gpn-mt-sm" style="padding:10px;margin-bottom:0;background:rgba(5,14,29,0.9)">' +
            '<div class="gpn-muted" style="font-size:0.74rem;margin-bottom:5px">Live Visual Preview (HTML/CSS):</div>' +
            '<div id="wdLivePreview"></div>' +
          '</div>' +
        '</div>' +

        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Display Order</label><input class="gpn-input" type="number" id="wdOrd" value="' + esc(w.Display_Order || 10) + '"></div>' +
          '<div class="gpn-field"><label>Start Date (dd-MMM-yyyy)</label><input class="gpn-input" id="wdStart" value="' + esc(w.Start_Date || todayISTStr()) + '"></div>' +
          '<div class="gpn-field"><label>End Date (Optional)</label><input class="gpn-input" id="wdEnd" value="' + esc(w.End_Date || '') + '" placeholder="31-Mar-2027"></div>' +
          '<div class="gpn-field"><label>Status</label><select class="gpn-select" id="wdSt"><option value="ACTIVE"' + ((w.Status || 'ACTIVE') === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (w.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select></div>' +
        '</div>' +

        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt" id="btnSaveWidget">' + svgIco('send', 'gpn-svg-ico-xs') + '<span>Publish Widget</span></button>' +
      '</form>',
      { titleHtml: svgIco('code', 'gpn-svg-ico-sm') + '<span>' + (isEdit ? 'Edit 3-Zone Widget' : 'Create 3-Zone Widget') + '</span>', size: 'lg' }
    );

    const htmlInp = document.getElementById('wdHtml');
    const prevBox = document.getElementById('wdLivePreview');
    function updateWidgetPreview() {
      const val = htmlInp.value.trim();
      if (!val) {
        prevBox.innerHTML = '<span class="gpn-muted" style="font-size:0.78rem">(Enter HTML above to preview)</span>';
        return;
      }
      prevBox.innerHTML = val.replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '<div class="gpn-badge gpn-badge-info">&lt;script&gt; block attached (executes live on target surfaces)</div>');
      sweepBrokenImages(prevBox);
    }
    htmlInp.addEventListener('input', updateWidgetPreview);
    updateWidgetPreview();

    document.getElementById('frmWidget').addEventListener('submit', async (e) => {
      e.preventDefault();
      const pages = Array.from(document.querySelectorAll('.wdPageChk:checked')).map((c) => c.value);
      const zones = Array.from(document.querySelectorAll('.wdZoneChk:checked')).map((c) => c.value);
      const code = htmlInp.value.trim();
      if (!pages.length) { toast('Select at least one target app surface.', 'err'); return; }
      if (!zones.length) { toast('Select at least one vertical zone.', 'err'); return; }
      if (!code) { toast('Custom HTML / CSS / JS code cannot be empty.', 'err'); return; }

      const btn = document.getElementById('btnSaveWidget');
      btn.disabled = true;
      const r = await GPN.api('promos.banners.save', {
        Banner_ID: isEdit ? w.Banner_ID : '',
        Title: document.getElementById('wdTitle').value.trim(),
        Render_Mode: document.getElementById('wdMode').value,
        Target_Pages_JSON: pages,
        Target_Zones_JSON: zones,
        HTML_Code: code,
        Display_Order: Number(document.getElementById('wdOrd').value || 10),
        Start_Date: document.getElementById('wdStart').value.trim(),
        End_Date: document.getElementById('wdEnd').value.trim(),
        Status: document.getElementById('wdSt').value
      });
      btn.disabled = false;
      if (r.ok) { closeModal(true); refreshLocalPublicBundle(); toast('3-Zone Widget published!', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Failed to save widget.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 5: 4-MODE SHOWCASE COUNTERS & RESOURCES HUB MANAGER (resources.html)
   * ========================================================================== */
  async function renderCountersAndHubsTab(el, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('counters') : null;

    function paint(data) {
      const counters = data.counters || [];
      const hubs = data.hubs || [];

      el.innerHTML =
        '<div class="gpn-card gpn-card-gold gpn-mb">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('barChart') + '<span>Guided Path Noida at a Glance Counters (' + counters.length + ')</span></h3>' +
            '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddCnt">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Add Counter</span></button>' +
          '</div>' +
          '<p class="gpn-muted" style="margin-top:0">Supports 4 modes: <code>LIVE_AUTO</code> (exact PostgreSQL live count), <code>MANUAL_OVERRIDE</code> (e.g. 2,500+), <code>DAILY_RANGE</code> (IST date-seeded range like <code>125-148+</code>), or <code>HIDDEN</code>.</p>' +

          (counters.length
            ? '<div class="gpn-row-list">' +
              counters.map((c) => {
                const mode = String(c.Mode || 'LIVE_AUTO').toUpperCase();
                const preview = mode === 'DAILY_RANGE'
                  ? computeDailyRangeValue(c.Counter_ID, c.Manual_Value, todayISTStr())
                  : (mode === 'HIDDEN' ? '(Hidden)' : (mode === 'LIVE_AUTO' ? '(Auto: ' + c.Key + ')' : c.Manual_Value));
                return (
                  '<div class="gpn-row is-cyan">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-head">' +
                          '<span class="gpn-row-title">' + esc(c.Label_EN) + '</span>' +
                          '<span class="gpn-badge gpn-badge-info">' + esc(c.Counter_ID) + '</span>' +
                          statusBadge(mode) +
                        '</div>' +
                        '<div class="gpn-row-meta">' +
                          (c.Label_HI ? '<span>' + esc(c.Label_HI) + '</span><span class="gpn-row-dot">&middot;</span>' : '') +
                          '<span>Spec: <code>' + esc(c.Manual_Value || '-') + '</code></span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>Today: <strong style="color:var(--gpn-amber-bright)">' + esc(preview) + '</strong></span>' +
                        '</div>' +
                      '</div>' +
                      '<div class="gpn-row-right">' +
                        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdCnt" data-id="' + esc(c.Counter_ID) + '">Edit</button>' +
                        '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelCnt" data-id="' + esc(c.Counter_ID) + '">' + svgIco('trash', 'gpn-svg-ico-xs') + '</button>' +
                      '</div>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
              '</div>'
            : empty('No showcase counters configured.')) +
        '</div>' +

        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('book') + '<span>Resources Hub Manager (resources.html &middot; ' + hubs.length + ')</span></h3>' +
            '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddHub">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Add Study Hub</span></button>' +
          '</div>' +
          '<p class="gpn-muted" style="margin-top:0">Active hubs render live on <strong>Resources Hub</strong> (<code>/resources.html</code>) with category filtering &amp; instant search.</p>' +

          (hubs.length
            ? '<div class="gpn-row-list">' +
              hubs.map((h) =>
                '<div class="gpn-row is-gold">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-head">' +
                        '<span class="gpn-row-title">' + esc(h.Title) + '</span>' +
                        '<span class="gpn-badge gpn-badge-info">' + esc(h.Platform || 'Study Hubs') + '</span>' +
                        statusBadge(h.Status) +
                      '</div>' +
                      '<div class="gpn-row-meta">' +
                        (h.Subtitle ? '<span>' + esc(h.Subtitle) + '</span><span class="gpn-row-dot">&middot;</span>' : '') +
                        '<a href="' + esc(h.URL) + '" target="_blank" rel="noopener noreferrer">' + esc(h.URL) + '</a>' +
                        '<span class="gpn-row-dot">&middot;</span><span>Order #' + esc(h.Display_Order || 0) + '</span>' +
                      '</div>' +
                    '</div>' +
                    '<div class="gpn-row-right">' +
                      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdHub" data-id="' + esc(h.Hub_ID) + '">Edit</button>' +
                      '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelHub" data-id="' + esc(h.Hub_ID) + '">' + svgIco('trash', 'gpn-svg-ico-xs') + '</button>' +
                    '</div>' +
                  '</div>' +
                '</div>'
              ).join('') +
              '</div>'
            : empty('No custom study hubs added yet (resources.html displays the verified baseline hubs until you add entries here).')) +
        '</div>';

      const reload = () => {
        invalidateCache('counters');
        renderCountersAndHubsTab(el, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
      };

      el.querySelector('#btnAddCnt').addEventListener('click', () => openCounterModal(null, reload));
      el.querySelectorAll('.btnEdCnt').forEach((b) => {
        b.addEventListener('click', () => {
          const c = counters.find((x) => x.Counter_ID === b.dataset.id);
          if (c) openCounterModal(c, reload);
        });
      });
      el.querySelectorAll('.btnDelCnt').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Counter?', 'Delete counter ' + b.dataset.id + '?', { danger: true });
          if (!ok) return;
          const r = await GPN.api('promos.counters.delete', { counterId: b.dataset.id });
          if (r.ok) { refreshLocalPublicBundle(); toast('Deleted.', 'ok'); reload(); }
          else toast(r.error || 'Failed.', 'err');
        });
      });

      el.querySelector('#btnAddHub').addEventListener('click', () => openHubModal(null, reload));
      el.querySelectorAll('.btnEdHub').forEach((b) => {
        b.addEventListener('click', () => {
          const h = hubs.find((x) => x.Hub_ID === b.dataset.id);
          if (h) openHubModal(h, reload);
        });
      });
      el.querySelectorAll('.btnDelHub').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Study Hub?', 'Delete ' + b.dataset.id + ' from Resources Hub?', { danger: true });
          if (!ok) return;
          const r = await GPN.api('promos.hubs.delete', { hubId: b.dataset.id });
          if (r.ok) { refreshLocalPublicBundle(); toast('Deleted.', 'ok'); reload(); }
          else toast(r.error || 'Failed.', 'err');
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonRows(3);

    const [ctRes, hbRes] = await Promise.all([
      GPN.api('promos.counters.list'),
      GPN.api('promos.hubs.list')
    ]);
    if (opts.getToken && opts.tok !== opts.getToken()) return;

    const fresh = {
      counters: (ctRes.ok && ctRes.data && ctRes.data.counters) || [],
      hubs: (hbRes.ok && hbRes.data && hbRes.data.hubs) || []
    };
    setCached('counters', fresh);
    paint(fresh);
  }

  function openCounterModal(cnt, onSaved) {
    const isEdit = Boolean(cnt);
    const c = cnt || {};
    const curMode = String(c.Mode || 'DAILY_RANGE').toUpperCase();

    openModal(isEdit ? 'Edit Counter — ' + c.Counter_ID : 'Add Custom Showcase Counter',
      '<form id="frmCnt">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Label (English) *</label><input class="gpn-input" id="cnEn" value="' + esc(c.Label_EN || '') + '" placeholder="Active Learners Today" required></div>' +
          '<div class="gpn-field"><label>Label (Hindi)</label><input class="gpn-input" id="cnHi" value="' + esc(c.Label_HI || '') + '" placeholder="Optional Hindi label"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Icon URL / Key (Optional)</label><input class="gpn-input" id="cnIco" value="' + esc(c.Icon || '') + '" placeholder="Optional R2 icon URL"></div>' +
          '<div class="gpn-field"><label>Counter Mode (4 Modes) *</label><select class="gpn-select" id="cnMode">' +
            '<option value="LIVE_AUTO"' + (curMode === 'LIVE_AUTO' ? ' selected' : '') + '>LIVE_AUTO (Live DB Count)</option>' +
            '<option value="MANUAL_OVERRIDE"' + (curMode === 'MANUAL_OVERRIDE' ? ' selected' : '') + '>MANUAL_OVERRIDE (Static Text)</option>' +
            '<option value="DAILY_RANGE"' + (curMode === 'DAILY_RANGE' ? ' selected' : '') + '>DAILY_RANGE (IST Daily Random Range)</option>' +
            '<option value="HIDDEN"' + (curMode === 'HIDDEN' ? ' selected' : '') + '>HIDDEN</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Value / Range <span id="cnValHint" class="gpn-muted"></span></label>' +
          '<input class="gpn-input" id="cnVal" value="' + esc(c.Manual_Value || '125-148') + '" placeholder="e.g. 125-148 or 2,500+">' +
          '<div id="cnRangePrev" class="gpn-muted gpn-mt-sm" style="font-size:0.8rem"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Auto Metric Key (For LIVE_AUTO)</label><select class="gpn-select" id="cnKey">' +
            ['ACTIVE_STUDENTS', 'ONLINE_TESTS', 'STUDY_RESOURCES', 'ESTORE_ITEMS', 'ESTORE_SOLD', 'CUSTOM'].map((k) => '<option value="' + k + '"' + ((c.Key || 'CUSTOM') === k ? ' selected' : '') + '>' + k + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Display Order</label><input class="gpn-input" type="number" id="cnOrd" value="' + esc(c.Display_Order || 10) + '"></div>' +
        '</div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Counter</button>' +
      '</form>',
      { titleHtml: svgIco('barChart', 'gpn-svg-ico-sm') + '<span>' + (isEdit ? 'Edit Counter' : 'Add Counter') + '</span>', size: 'sm', centeredZoom: true }
    );

    const modeEl = document.getElementById('cnMode');
    const valEl = document.getElementById('cnVal');
    const hintEl = document.getElementById('cnValHint');
    const prevEl = document.getElementById('cnRangePrev');

    function syncHint() {
      const m = modeEl.value;
      if (m === 'DAILY_RANGE') {
        hintEl.textContent = '(Use min-max format, e.g. 125-148 or 125-148+)';
        const pv = computeDailyRangeValue(c.Counter_ID || 'PREVIEW', valEl.value, todayISTStr());
        prevEl.innerHTML = 'Today (' + esc(todayISTStr()) + ' IST) preview: <strong style="color:var(--gpn-amber-bright)">' + esc(pv) + '</strong> (shifts automatically at 00:00 IST)';
      } else if (m === 'MANUAL_OVERRIDE') {
        hintEl.textContent = '(Exact text, e.g. 2,500+ or 98%)';
        prevEl.textContent = '';
      } else {
        hintEl.textContent = '(Fallback value if auto count is 0)';
        prevEl.textContent = '';
      }
    }
    modeEl.addEventListener('change', syncHint);
    valEl.addEventListener('input', syncHint);
    syncHint();

    document.getElementById('frmCnt').addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = await GPN.api('promos.counters.save', {
        Counter_ID: isEdit ? c.Counter_ID : '',
        Key: document.getElementById('cnKey').value,
        Label_EN: document.getElementById('cnEn').value.trim(),
        Label_HI: document.getElementById('cnHi').value.trim(),
        Icon: document.getElementById('cnIco').value.trim(),
        Mode: modeEl.value,
        Manual_Value: valEl.value.trim(),
        Display_Order: Number(document.getElementById('cnOrd').value || 10),
        Status: 'ACTIVE'
      });
      if (r.ok) { closeModal(true); refreshLocalPublicBundle(); toast('Counter saved!', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  function openHubModal(hub, onSaved) {
    const isEdit = Boolean(hub);
    const h = hub || {};
    const curCat = String(h.Platform || 'Classes').trim();

    openModal(isEdit ? 'Edit Study Hub — ' + h.Hub_ID : 'Add Study Hub to Resources Hub',
      '<form id="frmHub">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Hub Title (English) *</label><input class="gpn-input" id="hbEn" value="' + esc(h.Title || '') + '" placeholder="e.g. Class 10 Maths & Science" required></div>' +
          '<div class="gpn-field"><label>Hub Title (Hindi)</label><input class="gpn-input" id="hbHi" value="' + esc(h.Title_HI || '') + '" placeholder="Optional Hindi title"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Description / Subtitle</label><input class="gpn-input" id="hbSub" value="' + esc(h.Subtitle || '') + '" placeholder="Free NCERT notes, solutions & practice sheets"></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Target URL (https://) *</label><input class="gpn-input" type="url" id="hbUrl" value="' + esc(h.URL || '') + '" placeholder="https://www.guidedpathnoida.in/p/..." required></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Category Filter Tab (on resources.html)</label>' +
            '<input class="gpn-input" id="hbCat" list="hbCatList" value="' + esc(curCat) + '" placeholder="Classes / Languages & Grammar / Practice & Knowledge">' +
            '<datalist id="hbCatList">' + HUB_CATEGORIES.map((ct) => '<option value="' + esc(ct) + '">').join('') + '</datalist>' +
          '</div>' +
          '<div class="gpn-field"><label>R2 Icon URL (Optional)</label><input class="gpn-input" type="url" id="hbIco" value="' + esc(h.Icon_URL || '') + '" placeholder="https://assets.guidedpathnoida.in/..."></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Display Order</label><input class="gpn-input" type="number" id="hbOrd" value="' + esc(h.Display_Order || 10) + '"></div>' +
          '<div class="gpn-field"><label>Status</label><select class="gpn-select" id="hbSt"><option value="ACTIVE"' + ((h.Status || 'ACTIVE') === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (h.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select></div>' +
        '</div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Study Hub</button>' +
      '</form>',
      { titleHtml: svgIco('book', 'gpn-svg-ico-sm') + '<span>' + (isEdit ? 'Edit Study Hub' : 'Add Study Hub') + '</span>', size: 'md', centeredZoom: true }
    );
    document.getElementById('frmHub').addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = await GPN.api('promos.hubs.save', {
        Hub_ID: isEdit ? h.Hub_ID : '',
        Title: document.getElementById('hbEn').value.trim(),
        Title_HI: document.getElementById('hbHi').value.trim(),
        Subtitle: document.getElementById('hbSub').value.trim(),
        URL: document.getElementById('hbUrl').value.trim(),
        Platform: document.getElementById('hbCat').value.trim() || 'Study Hubs',
        Icon_URL: document.getElementById('hbIco').value.trim(),
        Display_Order: Number(document.getElementById('hbOrd').value || 10),
        Status: document.getElementById('hbSt').value
      });
      if (r.ok) { closeModal(true); refreshLocalPublicBundle(); toast('Study Hub published!', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 6: ONLINE CHANNELS FULL-PAGE OVERRIDE & SOCIAL LINKS DIRECTORY
   * ========================================================================== */
  async function renderOnlineChannelsAndFooterTab(el, isSuper, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('footer') : null;

    function paint(data) {
      const curOnlineChannelsHtml = data.curOnlineChannelsHtml || '';
      const socials = data.socials || [];

      el.innerHTML =
        '<div class="gpn-card gpn-card-gold gpn-mb">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('globe') + '<span>Online Channels — Full-Page HTML / CSS / JS Override</span></h3>' +
            (isSuper
              ? '<span class="gpn-badge gpn-badge-gold">Live on digital/#online-channels</span>'
              : '<span class="gpn-badge gpn-badge-warn">Super Admin (T0001) Write-Only</span>') +
          '</div>' +
          '<p class="gpn-muted" style="margin-top:0;font-size:0.84rem">Paste complete custom HTML, <code>&lt;style&gt;</code>, or <code>&lt;script&gt;</code> here to replace the body of <code>digital/#online-channels</code>. Leave blank to display the built-in 14-channel verified directory.</p>' +

          '<form id="frmOnlineChannels">' +
            '<div class="gpn-field">' +
              '<label for="ocCustomHtml">Full-Page Custom HTML / CSS / JS (<code>ONLINE_CHANNELS_CUSTOM_HTML</code>)</label>' +
              '<textarea class="gpn-textarea" id="ocCustomHtml" rows="7" style="font-family:ui-monospace,Consolas,monospace;font-size:0.82rem"' + (isSuper ? '' : ' readonly') + '>' + esc(curOnlineChannelsHtml) + '</textarea>' +
            '</div>' +
            '<div class="gpn-card gpn-mt-sm" style="padding:12px;background:rgba(5,14,29,0.9)">' +
              '<div class="gpn-muted" style="font-size:0.75rem;margin-bottom:6px">Live Preview (Online Channels Body):</div>' +
              '<div id="ocLivePreview"></div>' +
            '</div>' +
            (isSuper
              ? '<div class="gpn-flex gpn-mt">' +
                  '<button type="submit" class="gpn-btn gpn-btn-gold" id="btnSaveOnlineChannels">' + svgIco('send', 'gpn-svg-ico-xs') + '<span>Publish Online Channels Page</span></button>' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnClearOnlineChannels">Clear Override (Use Built-In 14 Channels)</button>' +
                '</div>'
              : '') +
          '</form>' +
        '</div>' +

        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('link') + '<span>Social Links Directory (' + socials.length + ')</span></h3>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAddSoc">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Add Social Link</span></button>' +
          '</div>' +
          '<p class="gpn-muted" style="margin-top:0;font-size:0.82rem">Structured social directory entries stored in PostgreSQL <code>social_links</code>. (Site footer remains locked to the clean 2-line anchor across all pages.)</p>' +

          (socials.length
            ? '<div class="gpn-row-list">' +
              socials.map((s) =>
                '<div class="gpn-row is-cyan">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-flex" style="gap:10px;flex:1 1 auto;min-width:0">' +
                      imgWithFallback(s.Icon_URL || '', s.Icon_Type || s.Platform || 'website', s.Label, '', 'style="width:28px;height:28px;border-radius:4px;object-fit:cover;flex-shrink:0"') +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(s.Label) + '</span><span class="gpn-badge gpn-badge-info">' + esc(s.Platform) + '</span>' + statusBadge(s.Status) + '</div>' +
                        '<div class="gpn-row-meta"><a href="' + esc(s.URL) + '" target="_blank" rel="noopener noreferrer">' + esc(s.URL) + '</a><span class="gpn-row-dot">&middot;</span><span>Order #' + esc(s.Display_Order || 0) + '</span></div>' +
                      '</div>' +
                    '</div>' +
                    '<div class="gpn-row-right">' +
                      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdSoc" data-id="' + esc(s.Social_ID) + '">Edit</button>' +
                      '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelSoc" data-id="' + esc(s.Social_ID) + '">' + svgIco('trash', 'gpn-svg-ico-xs') + '</button>' +
                    '</div>' +
                  '</div>' +
                '</div>'
              ).join('') +
              '</div>'
            : empty('No custom social links added yet.')) +
        '</div>';

      sweepBrokenImages(el);

      const reload = () => {
        invalidateCache('footer');
        renderOnlineChannelsAndFooterTab(el, isSuper, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
      };

      const ocInp = el.querySelector('#ocCustomHtml');
      const ocPrev = el.querySelector('#ocLivePreview');
      function updateOcPreview() {
        const raw = ocInp.value.trim();
        if (!raw) {
          ocPrev.innerHTML = '<span class="gpn-muted" style="font-size:0.82rem">(Blank — Built-in 14-Channel Verified Directory is active on <code>digital/#online-channels</code>)</span>';
          return;
        }
        ocPrev.innerHTML = raw.replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '<div class="gpn-badge gpn-badge-info">&lt;script&gt; block attached (executes live on Online Channels)</div>');
        sweepBrokenImages(ocPrev);
      }
      ocInp.addEventListener('input', updateOcPreview);
      updateOcPreview();

      if (isSuper) {
        el.querySelector('#btnClearOnlineChannels').addEventListener('click', () => { ocInp.value = ''; updateOcPreview(); });
        el.querySelector('#frmOnlineChannels').addEventListener('submit', async (e) => {
          e.preventDefault();
          const btn = el.querySelector('#btnSaveOnlineChannels');
          btn.disabled = true;
          const r = await GPN.api('promos.footer.save', { onlineChannelsCustomHtml: ocInp.value.trim() });
          btn.disabled = false;
          if (r.ok) { invalidateCache('footer'); refreshLocalPublicBundle(); toast('Online Channels page updated live!', 'ok'); }
          else toast(r.error || 'Publish failed.', 'err');
        });
      }

      el.querySelector('#btnAddSoc').addEventListener('click', () => openSocialModal(null, reload));
      el.querySelectorAll('.btnEdSoc').forEach((b) => {
        b.addEventListener('click', () => {
          const s = socials.find((x) => x.Social_ID === b.dataset.id);
          if (s) openSocialModal(s, reload);
        });
      });
      el.querySelectorAll('.btnDelSoc').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Social Link?', 'Remove ' + b.dataset.id + '?', { danger: true });
          if (!ok) return;
          const r = await GPN.api('promos.socials.delete', { socialId: b.dataset.id });
          if (r.ok) { refreshLocalPublicBundle(); toast('Social link deleted.', 'ok'); reload(); }
          else toast(r.error || 'Failed.', 'err');
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(2);

    const [bunRes, socRes] = await Promise.all([
      GPN.api('promos.public.bundle', {}),
      GPN.api('promos.socials.list')
    ]);
    if (opts.getToken && opts.tok !== opts.getToken()) return;

    const bundle = (bunRes.ok && bunRes.data) || {};
    const fc = bundle.footer || {};
    const fresh = {
      curOnlineChannelsHtml: String(bundle.onlineChannelsCustomHtml || fc.onlineChannelsCustomHtml || ''),
      socials: (socRes.ok && socRes.data && socRes.data.socials) || []
    };
    setCached('footer', fresh);
    paint(fresh);
  }

  function openSocialModal(soc, onSaved) {
    const isEdit = Boolean(soc);
    const s = soc || {};
    openModal(isEdit ? 'Edit Social Link — ' + s.Social_ID : 'Add Social Link',
      '<form id="frmSoc">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Label *</label><input class="gpn-input" id="scLbl" value="' + esc(s.Label || '') + '" placeholder="GPN Pathshala" required></div>' +
          '<div class="gpn-field"><label>Platform</label><input class="gpn-input" id="scPlat" value="' + esc(s.Platform || 'YouTube') + '" placeholder="YouTube / Instagram / WhatsApp"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Target URL (https:// or mailto:) *</label><input class="gpn-input" type="url" id="scUrl" value="' + esc(s.URL || '') + '" required></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Custom R2 Icon URL (Optional)</label><input class="gpn-input" type="url" id="scIcoUrl" value="' + esc(s.Icon_URL || '') + '" placeholder="https://assets.guidedpathnoida.in/gpn/..."></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Fallback SVG Type</label><select class="gpn-select" id="scIcoType">' +
            ['youtube', 'instagram', 'facebook', 'whatsapp', 'whatsapp-channel', 'telegram', 'pinterest', 'x', 'google-maps', 'website'].map((t) => '<option value="' + t + '"' + ((s.Icon_Type || 'website') === t ? ' selected' : '') + '>' + t + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Display Order</label><input class="gpn-input" type="number" id="scOrd" value="' + esc(s.Display_Order || 10) + '"></div>' +
          (isEdit ? '<div class="gpn-field"><label>Status</label><select class="gpn-select" id="scSt"><option value="ACTIVE"' + (s.Status === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (s.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select></div>' : '') +
        '</div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Social Link</button>' +
      '</form>',
      { titleHtml: svgIco('link', 'gpn-svg-ico-sm') + '<span>' + (isEdit ? 'Edit Social Link' : 'Add Social Link') + '</span>', size: 'sm', centeredZoom: true }
    );
    document.getElementById('frmSoc').addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = await GPN.api('promos.socials.save', {
        Social_ID: isEdit ? s.Social_ID : '',
        Label: document.getElementById('scLbl').value.trim(),
        Platform: document.getElementById('scPlat').value.trim(),
        URL: document.getElementById('scUrl').value.trim(),
        Icon_URL: document.getElementById('scIcoUrl').value.trim(),
        Icon_Type: document.getElementById('scIcoType').value,
        Display_Order: Number(document.getElementById('scOrd').value || 10),
        Status: isEdit ? document.getElementById('scSt').value : 'ACTIVE'
      });
      if (r.ok) { closeModal(true); refreshLocalPublicBundle(); toast('Social link saved!', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Failed.', 'err');
    });
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-estore-promos'] = { render };
})();
