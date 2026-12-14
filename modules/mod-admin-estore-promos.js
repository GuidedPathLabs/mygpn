/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.4.2)
 * Module: admin-estore-promos (mod-admin-estore-promos.js)
 * Complete E-Store & Promotions Command Suite:
 *  1. Categories & 6-Enum Products (DIGITAL|TEST_PACK|COURSE_PACK|PHYSICAL|BUNDLE|AFFILIATE)
 *  2. Orders (AUTO/MANUAL, Dispatch_Status, Manual Fallback + Notify, Delete) & 5-Rule Coupons
 *  3. Rich Safe-HTML Announcements + Header Marquee Composer (MARQUEE + TOP_MARQUEE)
 *  4. 3-Zone Multi-Surface Custom HTML/CSS/JS Widget Manager (9 Surfaces x 3 Zones, T0001 Lock)
 *  5. 4-Mode Showcase Counters (LIVE_AUTO|MANUAL_OVERRIDE|DAILY_RANGE|HIDDEN) & Unlimited Resources Hub (GPN_Hubs)
 *  6. Online Channels Full-Page HTML/CSS/JS Override (ONLINE_CHANNELS_CUSTOM_HTML) & Footer/Socials
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, todayISTStr, classOptionsHtml, statusBadge,
    sanitizeRichHtml, sanitizeFooterHtml, computeDailyRangeValue,
    imgWithFallback, sweepBrokenImages, toast, openModal, closeModal,
    confirm: confirmDialog, loading, empty, skeletonCards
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
    { key: 'ALL', label: '🌐 All 9 App Surfaces' },
    { key: 'HOMEPAGE', label: '🏠 Homepage (index.html)' },
    { key: 'LOGIN', label: '🔑 Login & Self-Reg (login.html)' },
    { key: 'RESOURCES_HUB', label: '📚 Resources Hub (resources.html)' },
    { key: 'ESTORE', label: '🛒 GPN E-Store (estore.html)' },
    { key: 'TOPPERS_BOARD', label: '🏆 Toppers Board (leaderboard.html)' },
    { key: 'DIGITAL_HUB', label: '📖 Info & Policy Hub (digital/)' },
    { key: 'OFFLINE_STUDENT', label: '🏫 Offline Student Portal' },
    { key: 'ONLINE_STUDENT', label: '💻 Online Student Portal' },
    { key: 'PARENT_PORTAL', label: '👨‍👩‍👧 Parent Portal' }
  ];

  const WIDGET_ZONES = [
    { key: 'TOP', label: '⬆️ TOP (Below Sticky Topbar)' },
    { key: 'MIDDLE', label: '↔️ MIDDLE (Mid-Page / Below Key Cards)' },
    { key: 'BOTTOM', label: '⬇️ BOTTOM (Above Fixed Anchor)' }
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

  function cleanR2Client(val) {
    return String(val || '').trim().replace(/^https?:\/\/[^/]+\//i, '').replace(/^\/+/, '');
  }

  function parseJsonArr(raw) {
    if (Array.isArray(raw)) return raw;
    const s = String(raw || '').trim();
    if (!s) return [];
    if (s.startsWith('[')) {
      try {
        const a = JSON.parse(s);
        return Array.isArray(a) ? a : [];
      } catch (e) {
        return [];
      }
    }
    return s.split(',').map((x) => x.trim()).filter(Boolean);
  }

  function refreshLocalPublicBundle() {
    if (typeof GPN.getPublicBundle === 'function') {
      GPN.getPublicBundle({ force: true }).catch(() => {});
    }
  }

  /* ==========================================================================
   * MODULE ENTRY POINT
   * ========================================================================== */
  async function render(container, user) {
    const isSuper = Boolean(user && user.role === 'SUPER_ADMIN');
    let activeTab = 'products';

    container.innerHTML =
      '<div class="gpn-tabs">' +
      '<button type="button" class="gpn-tab-btn active" data-tab="products">🛒 Products &amp; Categories</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="orders">📦 Orders &amp; Coupons</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="anns">📢 Announcements &amp; Marquee</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="widgets">🧩 3-Zone Widgets</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="counters">📊 Counters &amp; Resources Hub</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="footer">🌐 Online Channels &amp; Footer</button>' +
      '</div>' +
      '<div id="epBody">' + skeletonCards(3) + '</div>';

    const bodyEl = container.querySelector('#epBody');

    container.querySelectorAll('.gpn-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        loadTab();
      });
    });

    function loadTab() {
      if (activeTab === 'products') return renderProductsAndCatsTab(bodyEl);
      if (activeTab === 'orders') return renderOrdersAndCouponsTab(bodyEl, isSuper);
      if (activeTab === 'anns') return renderAnnouncementsTab(bodyEl);
      if (activeTab === 'widgets') return renderWidgetsTab(bodyEl, isSuper);
      if (activeTab === 'counters') return renderCountersAndHubsTab(bodyEl);
      if (activeTab === 'footer') return renderOnlineChannelsAndFooterTab(bodyEl, isSuper);
    }

    loadTab();
  }

  /* ==========================================================================
   * TAB 1: DYNAMIC CATEGORIES & 6-ENUM PRODUCTS CRUD
   * ========================================================================== */
  async function renderProductsAndCatsTab(el) {
    el.innerHTML = skeletonCards(3);
    const [pRes, cRes, prgRes] = await Promise.all([
      GPN.api('estore.products.list'),
      GPN.api('estore.categories.list', { includeInactive: true }),
      GPN.api('online.programmes.list')
    ]);
    const products = (pRes.ok && pRes.data && pRes.data.products) || [];
    const categories = (cRes.ok && cRes.data && cRes.data.categories) || [];
    const progs = (prgRes.ok && prgRes.data && prgRes.data.programmes) || [];

    el.innerHTML =
      '<div class="gpn-card gpn-mb">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">🏷️ Dynamic Store Categories (' + categories.length + ')</h3>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAddCat">+ Add Category</button></div>' +
      '<div class="gpn-flex" style="flex-wrap:wrap;gap:8px">' +
      (categories.length
        ? categories.map((c) =>
            '<div class="gpn-card" style="padding:8px 12px;margin:0;display:inline-flex;align-items:center;gap:8px">' +
            '<span><strong>' + esc(c.Name) + '</strong> <span class="gpn-muted" style="font-size:0.75rem">(' + esc(c.Type) + ')</span></span>' +
            statusBadge(c.Status) +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdCat" data-id="' + esc(c.Category_ID) + '">✏</button>' +
            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelCat" data-id="' + esc(c.Category_ID) + '">🗑</button>' +
            '</div>'
          ).join('')
        : empty('No categories yet.')) +
      '</div></div>' +

      '<div class="gpn-card">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">🛒 E-Store Catalog (' + products.length + ')</h3>' +
      '<button type="button" class="gpn-btn gpn-btn-special gpn-btn-sm" id="btnAddProd">+ Add Product</button></div>' +
      '<div class="gpn-grid gpn-grid-2">' +
      (products.length
        ? products.map((p) => {
            const pType = String(p.Product_Type || 'DIGITAL').toUpperCase();
            const stars = Number(p.GPN_Star_Rating || 0);
            return (
              '<div class="gpn-card" style="padding:13px;margin:0">' +
              '<div class="gpn-between" style="align-items:flex-start;gap:10px">' +
              '<div class="gpn-flex" style="align-items:flex-start">' +
              imgWithFallback(p.Image_URL || GPN.URLS.ESTORE_DEFAULT_IMG, 'estore-default', p.Name, '', 'style="width:52px;height:52px;border-radius:4px;object-fit:cover;flex-shrink:0"') +
              '<div>' +
              '<div style="font-weight:800;color:#FFF">' + esc(p.Name) + ' <span class="gpn-badge gpn-badge-gold">' + esc(p.Product_ID) + '</span></div>' +
              '<div class="gpn-muted" style="font-size:0.78rem">' + esc(p.Category) + ' • ' + esc(p.Class || 'All / General') + ' • <strong>' + esc(pType) + '</strong></div>' +
              '</div></div>' +
              statusBadge(p.Status) +
              '</div>' +

              '<div style="margin:8px 0;font-size:0.83rem">' +
              '<div>💰 MRP ' + formatINR(p.Price) + ' (-' + esc(p.Discount_Pct || 0) + '%) → <strong style="color:var(--gpn-amber-bright)">' + formatINR(p.Final_Price) + '</strong>' +
              (stars > 0 ? ' • ⭐ ' + esc(stars) : '') + '</div>' +
              '<div class="gpn-flex gpn-mt-sm" style="flex-wrap:wrap">' +
              (String(p.Is_Best_Seller).toUpperCase() === 'TRUE' ? '<span class="gpn-badge gpn-badge-ok">Best Seller</span>' : '') +
              (String(p.Is_New_Launch).toUpperCase() === 'TRUE' ? '<span class="gpn-badge gpn-badge-info">New Launch</span>' : '') +
              (p.Linked_Programme_ID ? '<span class="gpn-badge gpn-badge-info">Prog: ' + esc(p.Linked_Programme_ID) + '</span>' : '') +
              (p.R2_Download_Path ? '<span class="gpn-badge gpn-badge-ok">🔐 Private R2</span>' : '') +
              '</div></div>' +

              '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdProd" data-id="' + esc(p.Product_ID) + '">✏ Edit</button>' +
              '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelProd" data-id="' + esc(p.Product_ID) + '">🗑 Delete</button>' +
              '</div></div>'
            );
          }).join('')
        : empty('No products in catalog yet.')) +
      '</div></div>';

    sweepBrokenImages(el);

    el.querySelector('#btnAddCat').addEventListener('click', () => openCategoryModal(null, () => renderProductsAndCatsTab(el)));
    el.querySelectorAll('.btnEdCat').forEach((b) => {
      b.addEventListener('click', () => {
        const c = categories.find((x) => x.Category_ID === b.dataset.id);
        if (c) openCategoryModal(c, () => renderProductsAndCatsTab(el));
      });
    });
    el.querySelectorAll('.btnDelCat').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Category?', 'Hard-deletes if unused, or safely soft-archives to INACTIVE if products reference it.', { danger: true });
        if (!ok) return;
        const r = await GPN.api('estore.categories.delete', { categoryId: b.dataset.id });
        if (r.ok) {
          toast(r.data.hardDeleted ? 'Category deleted.' : 'Category soft-archived (in use by products).', 'ok');
          renderProductsAndCatsTab(el);
        } else {
          toast(r.error || 'Failed.', 'err');
        }
      });
    });

    el.querySelector('#btnAddProd').addEventListener('click', () => openProductModal(null, categories, progs, products, () => renderProductsAndCatsTab(el)));
    el.querySelectorAll('.btnEdProd').forEach((b) => {
      b.addEventListener('click', () => {
        const p = products.find((x) => x.Product_ID === b.dataset.id);
        if (p) openProductModal(p, categories, progs, products, () => renderProductsAndCatsTab(el));
      });
    });
    el.querySelectorAll('.btnDelProd').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Product ' + b.dataset.id + '?', 'Removes product from E-Store catalog.', { requireText: 'DELETE', danger: true });
        if (!ok) return;
        const r = await GPN.api('estore.products.delete', { productId: b.dataset.id });
        if (r.ok) {
          toast('Product deleted.', 'ok');
          renderProductsAndCatsTab(el);
        } else {
          toast(r.error || 'Delete failed.', 'err');
        }
      });
    });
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
      '<div class="gpn-field gpn-mt-sm"><label>Description</label><input class="gpn-input" id="ctDesc" value="' + esc(c.Description || '') + '"></div>' +
      (isEdit ? '<div class="gpn-field gpn-mt-sm"><label>Status</label><select class="gpn-select" id="ctSt"><option value="ACTIVE"' + (c.Status === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (c.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select></div>' : '') +
      '<button type="submit" class="gpn-btn gpn-btn-special gpn-mt">Save Category »</button></form>',
      { size: 'sm' }
    );
    document.getElementById('frmCat').addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = await GPN.api('estore.categories.save', {
        Category_ID: isEdit ? c.Category_ID : '',
        Name: document.getElementById('ctName').value.trim(),
        Type: document.getElementById('ctType').value,
        Display_Order: Number(document.getElementById('ctOrd').value || 10),
        Description: document.getElementById('ctDesc').value.trim(),
        Status: isEdit ? document.getElementById('ctSt').value : 'ACTIVE'
      });
      if (r.ok) { closeModal(true); toast('Category saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Failed.', 'err');
    });
  }

  function openProductModal(prod, categories, progs, allProducts, onSaved) {
    const isEdit = Boolean(prod);
    const p = prod || {};
    const curBundle = parseJsonArr(p.Bundle_Items_JSON).map((x) => typeof x === 'string' ? x : (x.productId || x.Product_ID || ''));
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
      (categories.length ? categories.map((c) => '<option value="' + esc(c.Category_ID) + '" data-name="' + esc(c.Name) + '"' + (p.Category_ID === c.Category_ID || p.Category === c.Name ? ' selected' : '') + '>' + esc(c.Name) + '</option>').join('') : '<option value="">Booklets</option>') +
      '</select></div>' +
      '<div class="gpn-field"><label>Target Class (Optional)</label><select class="gpn-select" id="prCls">' + classOptionsHtml(p.Class || '', { placeholder: 'All / General' }) + '</select></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>MRP (₹) *</label><input class="gpn-input" type="number" min="0" id="prPrice" value="' + esc(p.Price || 0) + '" required></div>' +
      '<div class="gpn-field"><label>Discount %</label><input class="gpn-input" type="number" min="0" max="100" id="prDisc" value="' + esc(p.Discount_Pct || 0) + '"></div>' +
      '<div class="gpn-field"><label>GPN Faculty Stars (0–5)</label><input class="gpn-input" type="number" step="0.1" min="0" max="5" id="prStars" value="' + esc(p.GPN_Star_Rating || '') + '" placeholder="4.9"></div>' +
      '<div class="gpn-field"><label>Order</label><input class="gpn-input" type="number" id="prOrd" value="' + esc(p.Display_Order || 10) + '"></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Cover Image URL (Blank = R2 estore-default.png)</label><input class="gpn-input" type="url" id="prImg" value="' + esc(p.Image_URL || '') + '" placeholder="https://assets.guidedpathnoida.in/..."></div>' +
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
      otherProds.map((op) => '<label style="font-size:0.8rem;padding:4px 8px;border-radius:4px;background:rgba(255,255,255,0.06)"><input type="checkbox" class="prBunChk" value="' + esc(op.Product_ID) + '"' + (curBundle.includes(op.Product_ID) ? ' checked' : '') + '> ' + esc(op.Product_ID) + ': ' + esc(op.Name) + '</label>').join('') +
      '</div></div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Short Tag</label><input class="gpn-input" id="prTag" value="' + esc(p.Tag || '') + '" placeholder="CBSE 2026-27"></div>' +
      '<div class="gpn-field"><label>Teacher Pick Note</label><input class="gpn-input" id="prPick" value="' + esc(p.Teacher_Pick_Note || '') + '" placeholder="Must-have for Board Revision"></div>' +
      '</div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Description</label><textarea class="gpn-textarea" id="prDesc" rows="2">' + esc(p.Description || '') + '</textarea></div>' +
      '<div class="gpn-flex gpn-mt-sm">' +
      '<label><input type="checkbox" id="prBest"' + (String(p.Is_Best_Seller).toUpperCase() === 'TRUE' ? ' checked' : '') + '> ⭐ Best Seller Shelf</label>' +
      '<label><input type="checkbox" id="prNew"' + (String(p.Is_New_Launch).toUpperCase() === 'TRUE' ? ' checked' : '') + '> 🆕 New Launch Shelf</label>' +
      (isEdit ? '<select class="gpn-select" id="prSt" style="max-width:130px"><option value="ACTIVE"' + (p.Status === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (p.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select>' : '') +
      '</div>' +
      '<button type="submit" class="gpn-btn gpn-btn-special gpn-mt">Save Product »</button></form>',
      { size: 'lg' }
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
        Display_Order: Number(document.getElementById('prOrd').value || 10),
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
  async function renderOrdersAndCouponsTab(el, isSuper) {
    el.innerHTML = skeletonCards(3);
    const [oRes, cRes, pRes, setRes] = await Promise.all([
      GPN.api('estore.orders.list'),
      GPN.api('estore.coupons.list'),
      GPN.api('estore.products.list'),
      GPN.api('master.settings.get')
    ]);
    const orders = (oRes.ok && oRes.data && oRes.data.orders) || [];
    const coupons = (cRes.ok && cRes.data && cRes.data.coupons) || [];
    const products = (pRes.ok && pRes.data && pRes.data.products) || [];
    const sMap = (setRes.ok && setRes.data && setRes.data.settingsMap) || {};

    el.innerHTML =
      '<div class="gpn-card gpn-mb">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">📦 E-Store Orders (' + orders.length + ')</h3>' +
      '<button type="button" class="gpn-btn gpn-btn-special gpn-btn-sm" id="btnManOrd">+ Record Manual Order</button></div>' +
      '<div class="gpn-table-wrap">' +
      (orders.length
        ? '<table class="gpn-table"><thead><tr><th>Order ID</th><th>Buyer / Beneficiary</th><th>Product(s)</th><th>Amount / Source</th><th>Status</th><th>Dispatch / Actions</th></tr></thead><tbody>' +
          orders.slice(0, 100).map((o) =>
            '<tr><td><strong>' + esc(o.Order_ID) + '</strong><div class="gpn-muted" style="font-size:0.74rem">' + esc(o.Order_Date) + '</div></td>' +
            '<td><strong>' + esc(o.Customer_Name) + '</strong><div class="gpn-muted" style="font-size:0.74rem">Buyer: ' + esc(o.Buyer_ID || '-') + (o.Beneficiary_Student_ID ? ' → Benef: ' + esc(o.Beneficiary_Student_ID) : '') + '</div></td>' +
            '<td>' + esc(o.Product_Name) + (o.Coupon_Code ? '<div class="gpn-muted" style="font-size:0.74rem">Coupon: <code>' + esc(o.Coupon_Code) + '</code></div>' : '') + '</td>' +
            '<td><strong>' + formatINR(o.Amount_Paid) + '</strong><div><span class="gpn-badge ' + (o.Order_Source === 'AUTO' ? 'gpn-badge-ok' : 'gpn-badge-info') + '">' + esc(o.Order_Source || 'AUTO') + ' • ' + esc(o.Method) + '</span></div></td>' +
            '<td>' + statusBadge(o.Payment_Status) + '</td>' +
            '<td><div class="gpn-flex">' +
            '<select class="gpn-select selDisp" data-id="' + esc(o.Order_ID) + '" style="width:120px;padding:4px;min-height:32px;font-size:0.78rem">' +
            ['NA', 'PENDING', 'DISPATCHED', 'DELIVERED'].map((ds) => '<option value="' + ds + '"' + ((o.Dispatch_Status || 'NA') === ds ? ' selected' : '') + '>' + ds + '</option>').join('') +
            '</select>' +
            (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelOrd" data-id="' + esc(o.Order_ID) + '">🗑</button>' : '') +
            '</div></td></tr>'
          ).join('') +
          '</tbody></table>'
        : empty('No E-Store orders yet.')) +
      '</div></div>' +

      '<div class="gpn-card is-spotlight">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">🎟️ Coupons &amp; Welcome Reward Caps (' + coupons.length + ')</h3>' +
      '<button type="button" class="gpn-btn gpn-btn-special gpn-btn-sm" id="btnAddCpn">+ Add Coupon</button></div>' +

      '<div class="gpn-alert gpn-mb">' +
      '<div class="gpn-between" style="flex-wrap:wrap;gap:8px">' +
      '<div><strong>🎁 Auto-Minted Welcome Perk Caps:</strong> 50% Profile (<code>GPN5-Uxxxx</code>) &amp; 100% WhatsApp Verified (<code>GPN10-Uxxxx</code>)</div>' +
      '<div class="gpn-flex">' +
      '<label style="font-size:0.8rem">5% Cap ₹ <input class="gpn-input" type="number" id="cap5Inp" value="' + esc(sMap.ESTORE_WELCOME_5_CAP || 100) + '" style="width:80px;display:inline-block;padding:4px 6px"' + (isSuper ? '' : ' readonly') + '></label>' +
      '<label style="font-size:0.8rem">10% Cap ₹ <input class="gpn-input" type="number" id="cap10Inp" value="' + esc(sMap.ESTORE_WELCOME_10_CAP || 250) + '" style="width:80px;display:inline-block;padding:4px 6px"' + (isSuper ? '' : ' readonly') + '></label>' +
      (isSuper ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnSaveCaps">Save Caps</button>' : '') +
      '</div></div></div>' +

      '<div class="gpn-table-wrap">' +
      (coupons.length
        ? '<table class="gpn-table"><thead><tr><th>Code</th><th>Discount / Cap</th><th>Scope &amp; Rules</th><th>Valid / Usage</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
          coupons.slice(0, 80).map((c) =>
            '<tr><td><code><strong>' + esc(c.Code) + '</strong></code><div class="gpn-muted" style="font-size:0.74rem">' + esc(c.Coupon_ID) + '</div></td>' +
            '<td><strong>' + (c.Type === 'PERCENT' ? esc(c.Value) + '%' : formatINR(c.Value)) + '</strong>' + (Number(c.Max_Discount_Cap) > 0 ? '<div class="gpn-muted" style="font-size:0.75rem">Cap: ' + formatINR(c.Max_Discount_Cap) + '</div>' : '') + '</td>' +
            '<td style="font-size:0.78rem">' + esc(c.Scope_Type || 'ALL') + (c.Scope_ID ? ': <code>' + esc(c.Scope_ID) + '</code>' : '') +
            '<div class="gpn-muted">Min: ' + formatINR(c.Min_Order || 0) + (String(c.One_Use_Per_Buyer).toUpperCase() === 'TRUE' ? ' • 1/Buyer' : '') + '</div></td>' +
            '<td style="font-size:0.78rem">' + esc(c.Valid_From || '-') + ' → ' + esc(c.Valid_Until || '∞') + '<div class="gpn-muted">Used: ' + esc(c.Used_Count || 0) + '/' + (Number(c.Usage_Limit) > 0 ? esc(c.Usage_Limit) : '∞') + '</div></td>' +
            '<td>' + statusBadge(c.Status) + '</td>' +
            '<td><div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdCpn" data-id="' + esc(c.Coupon_ID) + '">Edit</button>' +
            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelCpn" data-id="' + esc(c.Coupon_ID) + '">🗑</button>' +
            '</div></td></tr>'
          ).join('') +
          '</tbody></table>'
        : empty('No coupons created yet.')) +
      '</div></div>';

    el.querySelectorAll('.selDisp').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const r = await GPN.api('estore.orders.updateDispatch', { orderId: sel.dataset.id, dispatchStatus: sel.value });
        if (r.ok) toast(sel.dataset.id + ' dispatch -> ' + sel.value, 'ok');
        else toast(r.error || 'Failed.', 'err');
      });
    });

    el.querySelectorAll('.btnDelOrd').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Order ' + b.dataset.id + '?', 'Live PAID orders are tax-audit locked. Pre-launch/pending/cancelled orders can be deleted.', { requireText: 'DELETE', danger: true });
        if (!ok) return;
        const r = await GPN.api('estore.orders.delete', { orderId: b.dataset.id, confirmText: 'DELETE' });
        if (r.ok) { toast('Order deleted.', 'ok'); renderOrdersAndCouponsTab(el, isSuper); }
        else toast(r.error || 'Delete blocked/failed.', 'err');
      });
    });

    el.querySelector('#btnManOrd').addEventListener('click', () => openManualOrderModal(products, () => renderOrdersAndCouponsTab(el, isSuper)));

    const capsBtn = el.querySelector('#btnSaveCaps');
    if (capsBtn) {
      capsBtn.addEventListener('click', async () => {
        capsBtn.disabled = true;
        const [r1, r2] = await Promise.all([
          GPN.api('master.settings.update', { Setting_Key: 'ESTORE_WELCOME_5_CAP', Setting_Value: el.querySelector('#cap5Inp').value.trim() }),
          GPN.api('master.settings.update', { Setting_Key: 'ESTORE_WELCOME_10_CAP', Setting_Value: el.querySelector('#cap10Inp').value.trim() })
        ]);
        capsBtn.disabled = false;
        if (r1.ok && r2.ok) toast('Welcome Reward Caps updated!', 'ok');
        else toast('Failed to update caps.', 'err');
      });
    }

    el.querySelector('#btnAddCpn').addEventListener('click', () => openCouponModal(null, () => renderOrdersAndCouponsTab(el, isSuper)));
    el.querySelectorAll('.btnEdCpn').forEach((b) => {
      b.addEventListener('click', () => {
        const c = coupons.find((x) => x.Coupon_ID === b.dataset.id);
        if (c) openCouponModal(c, () => renderOrdersAndCouponsTab(el, isSuper));
      });
    });
    el.querySelectorAll('.btnDelCpn').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Coupon?', 'Delete coupon ' + b.dataset.id + '?', { danger: true });
        if (!ok) return;
        const r = await GPN.api('estore.coupons.delete', { couponId: b.dataset.id });
        if (r.ok) { toast('Coupon deleted.', 'ok'); renderOrdersAndCouponsTab(el, isSuper); }
        else toast(r.error || 'Failed.', 'err');
      });
    });
  }

  function openManualOrderModal(products, onSaved) {
    const activeProds = (products || []).filter((p) => String(p.Product_Type).toUpperCase() !== 'AFFILIATE');
    openModal('+ Record Manual Fallback Order',
      '<form id="frmMOrd">' +
      '<div class="gpn-field"><label>Product *</label><select class="gpn-select" id="moProd" required>' +
      activeProds.map((p) => '<option value="' + esc(p.Product_ID) + '" data-price="' + esc(p.Final_Price) + '">' + esc(p.Product_ID) + ' — ' + esc(p.Name) + ' (' + formatINR(p.Final_Price) + ')</option>').join('') +
      '</select></div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Customer Name *</label><input class="gpn-input" id="moName" required></div>' +
      '<div class="gpn-field"><label>Buyer ID (S/P/U — Optional)</label><input class="gpn-input" id="moBid" placeholder="Auto-provisions U if blank"></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>10-Digit Mobile</label><input class="gpn-input" maxlength="10" id="moPhone"></div>' +
      '<div class="gpn-field"><label>Email</label><input class="gpn-input" type="email" id="moEmail"></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Amount Paid (₹)</label><input class="gpn-input" type="number" min="0" id="moAmt" value="' + esc(activeProds[0] ? activeProds[0].Final_Price : 0) + '"></div>' +
      '<div class="gpn-field"><label>Method</label><select class="gpn-select" id="moMet"><option value="UPI">UPI</option><option value="CASH">CASH</option><option value="BANK_TRANSFER">BANK_TRANSFER</option></select></div>' +
      '<div class="gpn-field"><label>Beneficiary S-ID (Optional)</label><input class="gpn-input" id="moBenef" placeholder="S0001"></div>' +
      '</div>' +
      '<label class="gpn-flex gpn-mt-sm"><input type="checkbox" id="moNot" checked> Dispatch Order Confirmation Notification (respects Kill-Switch)</label>' +
      '<button type="submit" class="gpn-btn gpn-btn-special gpn-mt">Create Manual Order »</button></form>',
      { size: 'md' }
    );
    document.getElementById('moProd').addEventListener('change', (e) => {
      const opt = e.target.selectedOptions[0];
      if (opt) document.getElementById('moAmt').value = opt.dataset.price || 0;
    });
    document.getElementById('frmMOrd').addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = await GPN.api('estore.orders.manualFallback', {
        Product_ID: document.getElementById('moProd').value,
        Customer_Name: document.getElementById('moName').value.trim(),
        Buyer_ID: document.getElementById('moBid').value.trim().toUpperCase(),
        Beneficiary_Student_ID: document.getElementById('moBenef').value.trim().toUpperCase(),
        Phone: document.getElementById('moPhone').value.trim(),
        Email: document.getElementById('moEmail').value.trim(),
        Amount_Paid: Number(document.getElementById('moAmt').value || 0),
        Method: document.getElementById('moMet').value,
        sendNotify: document.getElementById('moNot').checked
      });
      if (r.ok) { closeModal(true); toast('Manual Order ' + r.data.Order_ID + ' recorded!', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Failed.', 'err');
    });
  }

  function openCouponModal(cpn, onSaved) {
    const isEdit = Boolean(cpn);
    const c = cpn || {};
    openModal(isEdit ? 'Edit Coupon — ' + c.Code : 'Create 5-Rule E-Store Coupon',
      '<form id="frmCpn">' +
      '<div class="gpn-form-row">' +
      '<div class="gpn-field"><label>Coupon Code *</label><input class="gpn-input" id="cpCode" value="' + esc(c.Code || '') + '" placeholder="BOARD2026" style="text-transform:uppercase"' + (isEdit ? ' readonly' : ' required') + '></div>' +
      '<div class="gpn-field"><label>Discount Type</label><select class="gpn-select" id="cpType"><option value="PERCENT"' + ((c.Type || 'PERCENT') === 'PERCENT' ? ' selected' : '') + '>PERCENT (%)</option><option value="FLAT"' + (c.Type === 'FLAT' ? ' selected' : '') + '>FLAT (₹)</option></select></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Value *</label><input class="gpn-input" type="number" min="1" id="cpVal" value="' + esc(c.Value || 10) + '" required></div>' +
      '<div class="gpn-field"><label>Max Discount Cap (₹, 0=None)</label><input class="gpn-input" type="number" min="0" id="cpCap" value="' + esc(c.Max_Discount_Cap || 0) + '"></div>' +
      '<div class="gpn-field"><label>Min Order (₹)</label><input class="gpn-input" type="number" min="0" id="cpMin" value="' + esc(c.Min_Order || 0) + '"></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Scope Type</label><select class="gpn-select" id="cpScType">' +
      ['ALL', 'CATEGORY', 'PRODUCT', 'BUYER'].map((s) => '<option value="' + s + '"' + ((c.Scope_Type || 'ALL') === s ? ' selected' : '') + '>' + s + '</option>').join('') +
      '</select></div>' +
      '<div class="gpn-field"><label>Scope ID (LCxxxx / Kxxxx / Uxxxx)</label><input class="gpn-input" id="cpScId" value="' + esc(c.Scope_ID || '') + '" placeholder="Leave blank for ALL"></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Valid From (dd-MMM-yyyy)</label><input class="gpn-input" id="cpFrom" value="' + esc(c.Valid_From || todayISTStr()) + '"></div>' +
      '<div class="gpn-field"><label>Valid Until (Optional)</label><input class="gpn-input" id="cpUntil" value="' + esc(c.Valid_Until || '') + '" placeholder="31-Mar-2027"></div>' +
      '<div class="gpn-field"><label>Usage Limit (0=∞)</label><input class="gpn-input" type="number" min="0" id="cpLim" value="' + esc(c.Usage_Limit || 0) + '"></div>' +
      '</div>' +
      '<div class="gpn-flex gpn-mt-sm">' +
      '<label><input type="checkbox" id="cpOne"' + (String(c.One_Use_Per_Buyer).toUpperCase() === 'TRUE' ? ' checked' : '') + '> One Use Per Buyer</label>' +
      (isEdit ? '<select class="gpn-select" id="cpSt" style="max-width:140px"><option value="ACTIVE"' + (c.Status === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (c.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select>' : '') +
      '</div>' +
      '<button type="submit" class="gpn-btn gpn-btn-special gpn-mt">Save Coupon »</button></form>',
      { size: 'md' }
    );
    document.getElementById('frmCpn').addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {
        Code: document.getElementById('cpCode').value.trim().toUpperCase(),
        Type: document.getElementById('cpType').value,
        Value: Number(document.getElementById('cpVal').value),
        Max_Discount_Cap: Number(document.getElementById('cpCap').value || 0),
        Min_Order: Number(document.getElementById('cpMin').value || 0),
        Scope_Type: document.getElementById('cpScType').value,
        Scope_ID: document.getElementById('cpScId').value.trim(),
        Valid_From: document.getElementById('cpFrom').value.trim(),
        Valid_Until: document.getElementById('cpUntil').value.trim(),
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
  async function renderAnnouncementsTab(el) {
    el.innerHTML = skeletonCards(2);
    const r = await GPN.api('promos.announcements.list');
    const list = (r.ok && r.data && r.data.announcements) || [];

    el.innerHTML =
      '<div class="gpn-card">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">📢 Rich-HTML Announcements &amp; Header Marquee (' + list.length + ')</h3>' +
      '<div class="gpn-flex">' +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnDelExpAnn">🧹 Delete Expired</button>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnNewMarquee">✨ + Header Marquee</button>' +
      '<button type="button" class="gpn-btn gpn-btn-special gpn-btn-sm" id="btnNewAnn">+ New Announcement</button>' +
      '</div></div>' +
      '<p class="gpn-muted" style="margin-top:0">Use <strong>+ Header Marquee</strong> (or select <code>MARQUEE</code> + <code>Top Header Marquee</code>) to publish a live scrolling top ticker across all pages.</p>' +

      (list.length
        ? '<div class="gpn-grid gpn-grid-2">' +
          list.map((a) => {
            const surfs = parseJsonArr(a.Target_Surfaces_JSON);
            const isPinned = String(a.Is_Pinned).toUpperCase() === 'TRUE';
            const isMarquee = String(a.Display_Mode).toUpperCase() === 'MARQUEE' || surfs.includes('TOP_MARQUEE');
            return (
              '<div class="gpn-card' + (isPinned ? ' is-spotlight' : '') + '" style="padding:13px;margin:0">' +
              '<div class="gpn-between" style="align-items:flex-start">' +
              '<div><strong>' + (isPinned ? '📌 ' : '') + esc(a.Title) + '</strong> ' +
              (isMarquee ? '<span class="gpn-badge gpn-badge-gold">MARQUEE</span>' : '<span class="gpn-badge gpn-badge-info">' + esc(a.Display_Mode || 'CARD') + '</span>') + '</div>' +
              statusBadge(a.Status) +
              '</div>' +
              '<div style="font-size:0.84rem;margin:8px 0">' + sanitizeRichHtml(a.Message) + '</div>' +
              '<div class="gpn-muted" style="font-size:0.75rem;margin-bottom:8px">Surfaces: ' + esc(surfs.join(', ') || 'ALL') + ' • Audience: ' + esc(a.Audience) + ' • Dates: ' + esc(a.Start_Date || 'Now') + ' → ' + esc(a.End_Date || '∞') + '</div>' +
              '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdAnn" data-id="' + esc(a.Ann_ID) + '">✏ Edit</button>' +
              '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelAnn" data-id="' + esc(a.Ann_ID) + '">🗑</button>' +
              '</div></div>'
            );
          }).join('') +
          '</div>'
        : empty('No announcements published yet.')) +
      '</div>';

    el.querySelector('#btnNewAnn').addEventListener('click', () => openAnnouncementModal(null, false, () => renderAnnouncementsTab(el)));
    el.querySelector('#btnNewMarquee').addEventListener('click', () => openAnnouncementModal(null, true, () => renderAnnouncementsTab(el)));
    el.querySelectorAll('.btnEdAnn').forEach((b) => {
      b.addEventListener('click', () => {
        const a = list.find((x) => x.Ann_ID === b.dataset.id);
        if (a) openAnnouncementModal(a, false, () => renderAnnouncementsTab(el));
      });
    });
    el.querySelectorAll('.btnDelAnn').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Announcement?', 'Remove ' + b.dataset.id + '?', { danger: true });
        if (!ok) return;
        const dr = await GPN.api('promos.announcements.delete', { annId: b.dataset.id });
        if (dr.ok) { refreshLocalPublicBundle(); toast('Deleted.', 'ok'); renderAnnouncementsTab(el); }
        else toast(dr.error || 'Failed.', 'err');
      });
    });
    el.querySelector('#btnDelExpAnn').addEventListener('click', async () => {
      const ok = await confirmDialog('Bulk Delete Expired Announcements?', 'Removes all announcements whose End_Date has passed.');
      if (!ok) return;
      const dr = await GPN.api('promos.announcements.delete', { deleteExpired: true });
      if (dr.ok) { refreshLocalPublicBundle(); toast('Deleted ' + (dr.data.deletedCount || 0) + ' expired announcement(s).', 'ok'); renderAnnouncementsTab(el); }
      else toast(dr.error || 'Failed.', 'err');
    });
  }

  function openAnnouncementModal(ann, marqueePreset, onSaved) {
    const isEdit = Boolean(ann);
    const a = ann || {};
    const curSurfs = isEdit ? parseJsonArr(a.Target_Surfaces_JSON) : (marqueePreset ? ['TOP_MARQUEE'] : ['APP_HOME']);
    const curAuds = isEdit ? parseJsonArr(a.Target_Audiences_JSON) : ['ALL'];
    const dispMode = isEdit ? (a.Display_Mode || 'CARD') : (marqueePreset ? 'MARQUEE' : 'CARD');

    openModal(isEdit ? 'Edit Announcement — ' + a.Ann_ID : (marqueePreset ? '✨ Header Marquee Composer' : 'New Rich-HTML Announcement'),
      '<form id="frmAnn">' +
      '<div class="gpn-form-row">' +
      '<div class="gpn-field"><label>Title *</label><input class="gpn-input" id="anTitle" value="' + esc(a.Title || '') + '" required placeholder="e.g. Admissions Open 2026–27"></div>' +
      '<div class="gpn-field"><label>Display Mode</label><select class="gpn-select" id="anMode">' +
      ['CARD', 'BANNER', 'MARQUEE'].map((m) => '<option value="' + m + '"' + (dispMode === m ? ' selected' : '') + '>' + m + (m === 'MARQUEE' ? ' (Scrolling Header Strip)' : '') + '</option>').join('') +
      '</select></div>' +
      '</div>' +

      '<div class="gpn-field gpn-mt-sm"><label>Target Surfaces (Check <strong>Top Header Marquee</strong> for global scrolling ticker)</label>' +
      '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
      SURFACES.map((sf) => '<label style="font-size:0.8rem;padding:5px 9px;border-radius:4px;background:rgba(255,255,255,0.07);cursor:pointer"><input type="checkbox" class="anSurfChk" value="' + sf.key + '"' + (curSurfs.includes(sf.key) ? ' checked' : '') + '> ' + sf.label + '</label>').join('') +
      '</div></div>' +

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
      AUDIENCES.map((aud) => '<label style="font-size:0.78rem;padding:4px 8px;border-radius:4px;background:rgba(255,255,255,0.06)"><input type="checkbox" class="anAudChk" value="' + aud + '"' + (curAuds.includes(aud) || (!curAuds.length && aud === 'ALL') ? ' checked' : '') + '> ' + aud + '</label>').join('') +
      '</div></div>' +

      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Priority</label><select class="gpn-select" id="anPrio">' +
      ['INFO', 'IMPORTANT', 'URGENT'].map((p) => '<option value="' + p + '"' + ((a.Priority || 'INFO') === p ? ' selected' : '') + '>' + p + '</option>').join('') +
      '</select></div>' +
      '<div class="gpn-field"><label>Start Date (dd-MMM-yyyy)</label><input class="gpn-input" id="anStart" value="' + esc(a.Start_Date || todayISTStr()) + '"></div>' +
      '<div class="gpn-field"><label>End Date (Optional)</label><input class="gpn-input" id="anEnd" value="' + esc(a.End_Date || '') + '" placeholder="31-Mar-2027"></div>' +
      '</div>' +

      '<div class="gpn-flex gpn-mt-sm">' +
      '<label><input type="checkbox" id="anPin"' + (String(a.Is_Pinned).toUpperCase() === 'TRUE' ? ' checked' : '') + '> 📌 Pin to Top</label>' +
      '<select class="gpn-select" id="anSt" style="max-width:130px"><option value="ACTIVE"' + ((a.Status || 'ACTIVE') === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (a.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select>' +
      '</div>' +
      '<button type="submit" class="gpn-btn gpn-btn-special gpn-mt">Publish Announcement »</button></form>',
      { size: 'lg' }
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
   * TAB 4: 3-ZONE MULTI-SURFACE CUSTOM HTML/CSS/JS WIDGET MANAGER
   * Targets 9 App Surfaces x 3 Vertical Zones (TOP | MIDDLE | BOTTOM)
   * Write-Locked Strictly to SUPER_ADMIN (T0001)
   * ========================================================================== */
  async function renderWidgetsTab(el, isSuper) {
    el.innerHTML = skeletonCards(2);
    const r = await GPN.api('promos.banners.list');
    const widgets = (r.ok && r.data && (r.data.widgets || r.data.banners)) || [];

    el.innerHTML =
      '<div class="gpn-card is-spotlight">' +
      '<div class="gpn-card-header">' +
      '<h3 class="gpn-card-title">🧩 3-Zone Custom HTML / CSS / JS Widgets (' + widgets.length + ')</h3>' +
      (isSuper
        ? '<button type="button" class="gpn-btn gpn-btn-special gpn-btn-sm" id="btnAddWidget">+ Add Custom Widget</button>'
        : '<span class="gpn-badge gpn-badge-warn">🔒 Super Admin (T0001) Write-Only</span>') +
      '</div>' +
      '<p class="gpn-muted" style="margin-top:0;font-size:0.84rem">' +
      'Inject Blogger-style HTML, <code>&lt;style&gt;</code>, or <code>&lt;script&gt;</code> blocks across any combination of the <strong>9 App Surfaces</strong> and <strong>3 Vertical Zones (TOP, MIDDLE, BOTTOM)</strong>. When no widget targets a zone, it stays strictly <code>0px</code> hidden.' +
      '</p>' +

      (widgets.length
        ? '<div class="gpn-grid gpn-grid-2">' +
          widgets.map((w) => {
            const pages = parseJsonArr(w.Target_Pages_JSON || w.Target_Pages || w.Placement);
            const zones = parseJsonArr(w.Target_Zones_JSON || w.Target_Zones || w.Zone);
            const mode = String(w.Render_Mode || 'RAW_HTML').toUpperCase();
            const rawHtml = String(w.HTML_Code || '').trim();
            return (
              '<div class="gpn-card" style="padding:13px;margin:0">' +
              '<div class="gpn-between" style="align-items:flex-start;gap:8px">' +
              '<div><strong>' + esc(w.Title || w.Banner_ID) + '</strong> <span class="gpn-badge gpn-badge-gold">' + esc(w.Banner_ID) + '</span></div>' +
              statusBadge(w.Status || 'ACTIVE') +
              '</div>' +
              '<div class="gpn-flex gpn-mt-sm" style="flex-wrap:wrap;gap:5px">' +
              '<span class="gpn-badge gpn-badge-info">' + esc(mode) + '</span>' +
              '<span class="gpn-badge gpn-badge-ok">Order #' + esc(w.Display_Order || 10) + '</span>' +
              (zones.length ? zones.map((z) => '<span class="gpn-badge gpn-badge-gold">' + esc(z) + '</span>').join('') : '<span class="gpn-badge gpn-badge-warn">No Zone</span>') +
              '</div>' +
              '<div class="gpn-muted gpn-mt-sm" style="font-size:0.76rem">Surfaces: <strong>' + esc(pages.join(', ') || 'None') + '</strong></div>' +
              '<div class="gpn-muted" style="font-size:0.74rem;margin-top:2px">Dates: ' + esc(w.Start_Date || 'Immediate') + ' → ' + esc(w.End_Date || '∞') + ' • Code: ' + rawHtml.length + ' chars</div>' +
              (isSuper
                ? '<div class="gpn-flex gpn-mt-sm">' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdWid" data-id="' + esc(w.Banner_ID) + '">✏ Edit</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelWid" data-id="' + esc(w.Banner_ID) + '">🗑 Delete</button>' +
                  '</div>'
                : '') +
              '</div>'
            );
          }).join('') +
          '</div>'
        : empty('No 3-zone custom widgets created yet. Tap "+ Add Custom Widget" to deploy HTML/CSS/JS to any surface.')) +
      '</div>';

    if (isSuper) {
      const addBtn = el.querySelector('#btnAddWidget');
      if (addBtn) addBtn.addEventListener('click', () => openWidgetModal(null, () => renderWidgetsTab(el, isSuper)));

      el.querySelectorAll('.btnEdWid').forEach((b) => {
        b.addEventListener('click', () => {
          const w = widgets.find((x) => x.Banner_ID === b.dataset.id);
          if (w) openWidgetModal(w, () => renderWidgetsTab(el, isSuper));
        });
      });

      el.querySelectorAll('.btnDelWid').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Widget ' + b.dataset.id + '?', 'Removes this custom widget from all targeted surfaces immediately.', { danger: true });
          if (!ok) return;
          const dr = await GPN.api('promos.banners.delete', { bannerId: b.dataset.id });
          if (dr.ok) {
            refreshLocalPublicBundle();
            toast('Widget deleted.', 'ok');
            renderWidgetsTab(el, isSuper);
          } else {
            toast(dr.error || 'Delete failed.', 'err');
          }
        });
      });
    }
  }

  function openWidgetModal(widget, onSaved) {
    const isEdit = Boolean(widget);
    const w = widget || {};
    const curPages = isEdit ? parseJsonArr(w.Target_Pages_JSON || w.Target_Pages) : ['HOMEPAGE'];
    const curZones = isEdit ? parseJsonArr(w.Target_Zones_JSON || w.Target_Zones) : ['MIDDLE'];
    const curMode = String(w.Render_Mode || 'RAW_HTML').toUpperCase();

    openModal(isEdit ? 'Edit 3-Zone Widget — ' + w.Banner_ID : 'Create 3-Zone Custom HTML / CSS / JS Widget',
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
      '<label>Target Vertical Zones (Select TOP, MIDDLE, and/or BOTTOM) *</label>' +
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
      '<textarea class="gpn-textarea" id="wdHtml" rows="7" required style="font-family:ui-monospace,Consolas,monospace;font-size:0.82rem" placeholder="<div style=&quot;padding:14px;border-radius:4px;border:1px solid #38BDF8;background:#09172B;color:#FFF&quot;>&#10;  Your custom widget HTML, &lt;style&gt;, or &lt;script&gt;...&#10;</div>">' + esc(w.HTML_Code || '') + '</textarea>' +
      '<div class="gpn-card gpn-mt-sm" style="padding:10px;margin-bottom:0;background:rgba(5,14,29,0.9)">' +
      '<div class="gpn-muted" style="font-size:0.74rem;margin-bottom:5px">👁 Live Visual Preview (HTML/CSS):</div>' +
      '<div id="wdLivePreview"></div>' +
      '</div>' +
      '</div>' +

      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Display Order</label><input class="gpn-input" type="number" id="wdOrd" value="' + esc(w.Display_Order || 10) + '"></div>' +
      '<div class="gpn-field"><label>Start Date (dd-MMM-yyyy)</label><input class="gpn-input" id="wdStart" value="' + esc(w.Start_Date || todayISTStr()) + '"></div>' +
      '<div class="gpn-field"><label>End Date (Optional)</label><input class="gpn-input" id="wdEnd" value="' + esc(w.End_Date || '') + '" placeholder="31-Mar-2027"></div>' +
      '<div class="gpn-field"><label>Status</label><select class="gpn-select" id="wdSt">' +
      '<option value="ACTIVE"' + ((w.Status || 'ACTIVE') === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option>' +
      '<option value="INACTIVE"' + (w.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option>' +
      '</select></div>' +
      '</div>' +

      '<button type="submit" class="gpn-btn gpn-btn-special gpn-mt" id="btnSaveWidget">🚀 Publish Widget »</button>' +
      '</form>',
      { size: 'lg' }
    );

    const htmlInp = document.getElementById('wdHtml');
    const prevBox = document.getElementById('wdLivePreview');
    function updateWidgetPreview() {
      const val = htmlInp.value.trim();
      if (!val) {
        prevBox.innerHTML = '<span class="gpn-muted" style="font-size:0.78rem">(Enter HTML above to preview)</span>';
        return;
      }
      /* Strip script tags only in the modal preview to avoid double-running admin scripts while typing */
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

      if (!pages.length) {
        toast('Select at least one target app surface.', 'err');
        return;
      }
      if (!zones.length) {
        toast('Select at least one vertical zone (TOP, MIDDLE, or BOTTOM).', 'err');
        return;
      }
      if (!code) {
        toast('Custom HTML / CSS / JS code cannot be empty.', 'err');
        return;
      }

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

      if (r.ok) {
        closeModal(true);
        refreshLocalPublicBundle();
        toast('3-Zone Widget published!', 'ok');
        if (onSaved) onSaved();
      } else {
        toast(r.error || 'Failed to save widget.', 'err');
      }
    });
  }

  /* ==========================================================================
   * TAB 5: 4-MODE SHOWCASE COUNTERS & UNLIMITED RESOURCES HUB (GPN_Hubs)
   * ========================================================================== */
  async function renderCountersAndHubsTab(el) {
    el.innerHTML = skeletonCards(2);
    const [ctRes, hbRes] = await Promise.all([
      GPN.api('promos.counters.list'),
      GPN.api('promos.hubs.list')
    ]);
    const counters = (ctRes.ok && ctRes.data && ctRes.data.counters) || [];
    const hubs = (hbRes.ok && hbRes.data && hbRes.data.hubs) || [];

    el.innerHTML =
      '<div class="gpn-card is-spotlight gpn-mb">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">📊 "Guided Path Noida at a Glance" Counters (' + counters.length + ')</h3>' +
      '<button type="button" class="gpn-btn gpn-btn-special gpn-btn-sm" id="btnAddCnt">+ Add Custom Counter</button></div>' +
      '<p class="gpn-muted" style="margin-top:0">Supports 4 modes: <code>LIVE_AUTO</code> (exact Sheet count), <code>MANUAL_OVERRIDE</code> (e.g. 2,500+), <code>DAILY_RANGE</code> (IST date-seeded random range like <code>125-148+</code>), or <code>HIDDEN</code>.</p>' +

      '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Counter</th><th>Mode</th><th>Value / Range</th><th>Today Preview</th><th>Actions</th></tr></thead><tbody>' +
      (counters.length
        ? counters.map((c) => {
            const mode = String(c.Mode || 'LIVE_AUTO').toUpperCase();
            const preview = mode === 'DAILY_RANGE'
              ? computeDailyRangeValue(c.Counter_ID, c.Manual_Value, todayISTStr())
              : (mode === 'HIDDEN' ? '(Hidden)' : (mode === 'LIVE_AUTO' ? '(Auto: ' + c.Key + ')' : c.Manual_Value));
            return (
              '<tr><td><strong>' + esc(c.Icon || '✨') + ' ' + esc(c.Label_EN) + '</strong><div class="gpn-muted" style="font-size:0.75rem">' + esc(c.Counter_ID) + ' • ' + esc(c.Label_HI || '') + '</div></td>' +
              '<td>' + statusBadge(mode) + '</td>' +
              '<td><code>' + esc(c.Manual_Value || '-') + '</code></td>' +
              '<td><strong style="color:var(--gpn-amber-bright)">' + esc(preview) + '</strong></td>' +
              '<td><div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdCnt" data-id="' + esc(c.Counter_ID) + '">Edit</button>' +
              '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelCnt" data-id="' + esc(c.Counter_ID) + '">🗑</button>' +
              '</div></td></tr>'
            );
          }).join('')
        : '<tr><td colspan="5">' + empty('No showcase counters configured.') + '</td></tr>') +
      '</tbody></table></div></div>' +

      '<div class="gpn-card">' +
      '<div class="gpn-card-header">' +
      '<div>' +
      '<h3 class="gpn-card-title">📚 Unlimited Resources Hub Manager (<code>resources.html</code> • ' + hubs.length + ')</h3>' +
      '<div class="gpn-muted" style="font-size:0.78rem;margin-top:2px">Every active hub below renders live on <strong>Resources Hub</strong> (<code>/resources.html</code>) with category filtering &amp; instant search.</div>' +
      '</div>' +
      '<button type="button" class="gpn-btn gpn-btn-special gpn-btn-sm" id="btnAddHub">+ Add Study Hub</button>' +
      '</div>' +
      '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Study Hub</th><th>Category</th><th>Target URL</th><th>Order / Status</th><th>Actions</th></tr></thead><tbody>' +
      (hubs.length
        ? hubs.map((h) =>
            '<tr><td><strong>' + esc(h.Title) + '</strong>' + (h.Title_HI ? ' <span class="gpn-muted" style="font-size:0.76rem">(' + esc(h.Title_HI) + ')</span>' : '') + '<div class="gpn-muted" style="font-size:0.75rem">' + esc(h.Subtitle || '') + '</div></td>' +
            '<td><span class="gpn-badge gpn-badge-info">' + esc(h.Platform || 'Study Hubs') + '</span></td>' +
            '<td><a href="' + esc(h.URL) + '" target="_blank" rel="noopener noreferrer" style="font-size:0.8rem">' + esc(h.URL) + ' ↗</a></td>' +
            '<td>#' + esc(h.Display_Order || 0) + ' ' + statusBadge(h.Status) + '</td>' +
            '<td><div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdHub" data-id="' + esc(h.Hub_ID) + '">Edit</button>' +
            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelHub" data-id="' + esc(h.Hub_ID) + '">🗑</button>' +
            '</div></td></tr>'
          ).join('')
        : '<tr><td colspan="5">' + empty('No custom study hubs yet (resources.html shows the 11 verified baseline hubs until you add rows here).') + '</td></tr>') +
      '</tbody></table></div></div>';

    el.querySelector('#btnAddCnt').addEventListener('click', () => openCounterModal(null, () => renderCountersAndHubsTab(el)));
    el.querySelectorAll('.btnEdCnt').forEach((b) => {
      b.addEventListener('click', () => {
        const c = counters.find((x) => x.Counter_ID === b.dataset.id);
        if (c) openCounterModal(c, () => renderCountersAndHubsTab(el));
      });
    });
    el.querySelectorAll('.btnDelCnt').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Counter?', 'Delete counter ' + b.dataset.id + '?', { danger: true });
        if (!ok) return;
        const r = await GPN.api('promos.counters.delete', { counterId: b.dataset.id });
        if (r.ok) { refreshLocalPublicBundle(); toast('Deleted.', 'ok'); renderCountersAndHubsTab(el); }
        else toast(r.error || 'Failed.', 'err');
      });
    });

    el.querySelector('#btnAddHub').addEventListener('click', () => openHubModal(null, () => renderCountersAndHubsTab(el)));
    el.querySelectorAll('.btnEdHub').forEach((b) => {
      b.addEventListener('click', () => {
        const h = hubs.find((x) => x.Hub_ID === b.dataset.id);
        if (h) openHubModal(h, () => renderCountersAndHubsTab(el));
      });
    });
    el.querySelectorAll('.btnDelHub').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Study Hub?', 'Delete ' + b.dataset.id + ' from Resources Hub?', { danger: true });
        if (!ok) return;
        const r = await GPN.api('promos.hubs.delete', { hubId: b.dataset.id });
        if (r.ok) { refreshLocalPublicBundle(); toast('Deleted.', 'ok'); renderCountersAndHubsTab(el); }
        else toast(r.error || 'Failed.', 'err');
      });
    });
  }

  function openCounterModal(cnt, onSaved) {
    const isEdit = Boolean(cnt);
    const c = cnt || {};
    const curMode = String(c.Mode || 'DAILY_RANGE').toUpperCase();

    openModal(isEdit ? 'Edit Counter — ' + c.Counter_ID : 'Add Custom Showcase Counter',
      '<form id="frmCnt">' +
      '<div class="gpn-form-row">' +
      '<div class="gpn-field"><label>Label (English) *</label><input class="gpn-input" id="cnEn" value="' + esc(c.Label_EN || '') + '" placeholder="Active Learners Today" required></div>' +
      '<div class="gpn-field"><label>Label (हिन्दी)</label><input class="gpn-input" id="cnHi" value="' + esc(c.Label_HI || '') + '" placeholder="आज सक्रिय छात्र"></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Icon Emoji</label><input class="gpn-input" id="cnIco" value="' + esc(c.Icon || '🎓') + '"></div>' +
      '<div class="gpn-field"><label>Counter Mode (4 Modes) *</label><select class="gpn-select" id="cnMode">' +
      '<option value="LIVE_AUTO"' + (curMode === 'LIVE_AUTO' ? ' selected' : '') + '>LIVE_AUTO (Live Sheet Count)</option>' +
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
      '<button type="submit" class="gpn-btn gpn-btn-special gpn-mt">Save Counter »</button></form>',
      { size: 'sm' }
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
        prevEl.innerHTML = '📅 Today (' + esc(todayISTStr()) + ' IST) preview: <strong style="color:var(--gpn-amber-bright)">' + esc(pv) + '</strong> (shifts automatically at 00:00 IST)';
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
      '<div class="gpn-field"><label>Hub Title (English) *</label><input class="gpn-input" id="hbEn" value="' + esc(h.Title || '') + '" placeholder="e.g. Class 10 Maths &amp; Science" required></div>' +
      '<div class="gpn-field"><label>Hub Title (हिन्दी)</label><input class="gpn-input" id="hbHi" value="' + esc(h.Title_HI || '') + '" placeholder="e.g. कक्षा 10 गणित एवं विज्ञान"></div>' +
      '</div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Description / Subtitle</label><input class="gpn-input" id="hbSub" value="' + esc(h.Subtitle || '') + '" placeholder="Free NCERT notes, solutions &amp; practice sheets"></div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Target URL (https://) *</label><input class="gpn-input" type="url" id="hbUrl" value="' + esc(h.URL || '') + '" placeholder="https://www.guidedpathnoida.in/p/..." required></div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Category Filter Tab (on resources.html)</label>' +
      '<input class="gpn-input" id="hbCat" list="hbCatList" value="' + esc(curCat) + '" placeholder="Classes / Languages & Grammar / Practice & Knowledge">' +
      '<datalist id="hbCatList">' + HUB_CATEGORIES.map((ct) => '<option value="' + esc(ct) + '">').join('') + '</datalist>' +
      '</div>' +
      '<div class="gpn-field"><label>R2 Icon URL (Optional — blank = crisp vector badge)</label><input class="gpn-input" type="url" id="hbIco" value="' + esc(h.Icon_URL || '') + '" placeholder="https://assets.guidedpathnoida.in/..."></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Display Order</label><input class="gpn-input" type="number" id="hbOrd" value="' + esc(h.Display_Order || 10) + '"></div>' +
      '<div class="gpn-field"><label>Status</label><select class="gpn-select" id="hbSt">' +
      '<option value="ACTIVE"' + ((h.Status || 'ACTIVE') === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option>' +
      '<option value="INACTIVE"' + (h.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option>' +
      '</select></div>' +
      '</div>' +
      '<button type="submit" class="gpn-btn gpn-btn-special gpn-mt">Save Study Hub »</button></form>',
      { size: 'md' }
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
   * TAB 6: ONLINE CHANNELS FULL-PAGE HTML/CSS/JS OVERRIDE (ONLINE_CHANNELS_CUSTOM_HTML)
   * + SOCIAL LINKS & MINIMAL ANCHOR SETTINGS
   * ========================================================================== */
  async function renderOnlineChannelsAndFooterTab(el, isSuper) {
    el.innerHTML = skeletonCards(2);
    const [bunRes, socRes] = await Promise.all([
      GPN.api('promos.public.bundle', {}),
      GPN.api('promos.socials.list')
    ]);
    const bundle = (bunRes.ok && bunRes.data) || {};
    const fc = bundle.footer || {};
    const socials = (socRes.ok && socRes.data && socRes.data.socials) || [];
    const curOnlineChannelsHtml = String(bundle.onlineChannelsCustomHtml || fc.onlineChannelsCustomHtml || '');

    el.innerHTML =
      '<div class="gpn-card is-spotlight gpn-mb">' +
      '<div class="gpn-card-header">' +
      '<h3 class="gpn-card-title">🌐 Online Channels — Full-Page HTML / CSS / JS Override</h3>' +
      (isSuper
        ? '<span class="gpn-badge gpn-badge-gold">Live on digital/#online-channels</span>'
        : '<span class="gpn-badge gpn-badge-warn">🔒 Super Admin (T0001) Write-Only</span>') +
      '</div>' +
      '<p class="gpn-muted" style="margin-top:0;font-size:0.84rem">' +
      'Paste complete custom HTML, <code>&lt;style&gt;</code>, or <code>&lt;script&gt;</code> here and click <strong>Publish Online Channels Page</strong> to replace the entire body of <code>digital/#online-channels</code> (and <code>digital/online-presence.html</code>). Leave blank to display the built-in 14-channel verified directory.' +
      '</p>' +

      '<form id="frmOnlineChannels">' +
      '<div class="gpn-field">' +
      '<label for="ocCustomHtml">Full-Page Custom HTML / CSS / JS (<code>ONLINE_CHANNELS_CUSTOM_HTML</code>)</label>' +
      '<textarea class="gpn-textarea" id="ocCustomHtml" rows="8" style="font-family:ui-monospace,Consolas,monospace;font-size:0.82rem"' + (isSuper ? '' : ' readonly') + ' placeholder="<!-- Leave blank to show the built-in 14-channel directory, or paste your full custom HTML/CSS/JS page here -->">' + esc(curOnlineChannelsHtml) + '</textarea>' +
      '</div>' +

      '<div class="gpn-card gpn-mt-sm" style="padding:12px;background:rgba(5,14,29,0.9)">' +
      '<div class="gpn-muted" style="font-size:0.75rem;margin-bottom:6px">👁 Live Preview (Online Channels Body):</div>' +
      '<div id="ocLivePreview"></div>' +
      '</div>' +

      (isSuper
        ? '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-special" id="btnSaveOnlineChannels">🚀 Publish Online Channels Page »</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnClearOnlineChannels">↺ Clear Override (Use Built-In 14 Channels)</button>' +
          '</div>'
        : '') +
      '</form></div>' +

      '<div class="gpn-card gpn-mb">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">🔗 Social Links Directory (' + socials.length + ')</h3>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAddSoc">+ Add Social Link</button></div>' +
      '<p class="gpn-muted" style="margin-top:0;font-size:0.82rem">Optional structured social entries stored in <code>PROMOTIONS &gt; Social_Links</code>. (Site footer remains locked to the clean 2-line anchor across all pages.)</p>' +
      '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Icon &amp; Label</th><th>Platform / URL</th><th>Order</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
      (socials.length
        ? socials.map((s) =>
            '<tr><td><div class="gpn-flex">' +
            imgWithFallback(s.Icon_URL || '', s.Icon_Type || s.Platform || 'website', s.Label, '', 'style="width:28px;height:28px;border-radius:4px;object-fit:cover"') +
            '<strong>' + esc(s.Label) + '</strong></div></td>' +
            '<td><div class="gpn-muted" style="font-size:0.76rem">' + esc(s.Platform) + '</div><a href="' + esc(s.URL) + '" target="_blank" rel="noopener noreferrer" style="font-size:0.8rem">' + esc(s.URL) + ' ↗</a></td>' +
            '<td>#' + esc(s.Display_Order || 0) + '</td>' +
            '<td>' + statusBadge(s.Status) + '</td>' +
            '<td><div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdSoc" data-id="' + esc(s.Social_ID) + '">Edit</button>' +
            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelSoc" data-id="' + esc(s.Social_ID) + '">🗑</button>' +
            '</div></td></tr>'
          ).join('')
        : '<tr><td colspan="5">' + empty('No custom social links added yet.') + '</td></tr>') +
      '</tbody></table></div></div>';

    sweepBrokenImages(el);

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
      el.querySelector('#btnClearOnlineChannels').addEventListener('click', () => {
        ocInp.value = '';
        updateOcPreview();
      });

      el.querySelector('#frmOnlineChannels').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = el.querySelector('#btnSaveOnlineChannels');
        btn.disabled = true;
        const r = await GPN.api('promos.footer.save', {
          onlineChannelsCustomHtml: ocInp.value.trim()
        });
        btn.disabled = false;
        if (r.ok) {
          refreshLocalPublicBundle();
          toast('Online Channels page updated live!', 'ok');
        } else {
          toast(r.error || 'Publish failed.', 'err');
        }
      });
    }

    el.querySelector('#btnAddSoc').addEventListener('click', () => openSocialModal(null, () => renderOnlineChannelsAndFooterTab(el, isSuper)));
    el.querySelectorAll('.btnEdSoc').forEach((b) => {
      b.addEventListener('click', () => {
        const s = socials.find((x) => x.Social_ID === b.dataset.id);
        if (s) openSocialModal(s, () => renderOnlineChannelsAndFooterTab(el, isSuper));
      });
    });
    el.querySelectorAll('.btnDelSoc').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Social Link?', 'Remove ' + b.dataset.id + '?', { danger: true });
        if (!ok) return;
        const r = await GPN.api('promos.socials.delete', { socialId: b.dataset.id });
        if (r.ok) { refreshLocalPublicBundle(); toast('Social link deleted.', 'ok'); renderOnlineChannelsAndFooterTab(el, isSuper); }
        else toast(r.error || 'Failed.', 'err');
      });
    });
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
      '<div class="gpn-field gpn-mt-sm"><label>Custom R2 Icon URL (PNG/JPG — Blank uses crisp SVG badge)</label><input class="gpn-input" type="url" id="scIcoUrl" value="' + esc(s.Icon_URL || '') + '" placeholder="https://assets.guidedpathnoida.in/gpn/..."></div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Fallback SVG Type</label><select class="gpn-select" id="scIcoType">' +
      ['youtube', 'instagram', 'facebook', 'whatsapp', 'whatsapp-channel', 'telegram', 'pinterest', 'x', 'google-maps', 'website'].map((t) => '<option value="' + t + '"' + ((s.Icon_Type || 'website') === t ? ' selected' : '') + '>' + t + '</option>').join('') +
      '</select></div>' +
      '<div class="gpn-field"><label>Display Order</label><input class="gpn-input" type="number" id="scOrd" value="' + esc(s.Display_Order || 10) + '"></div>' +
      (isEdit ? '<div class="gpn-field"><label>Status</label><select class="gpn-select" id="scSt"><option value="ACTIVE"' + (s.Status === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (s.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select></div>' : '') +
      '</div>' +
      '<button type="submit" class="gpn-btn gpn-btn-special gpn-mt">Save Social Link »</button></form>',
      { size: 'sm' }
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
  window.GPN_MODULES['estore-promos'] = { render };
})();
