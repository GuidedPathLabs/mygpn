/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.3.2 — Phase 4)
 * Module: admin-estore-promos (mod-admin-estore-promos.js)
 * Complete E-Store & Promotions Suite + All Phase 3.5 Carry-Forward Controls:
 * 1. Categories & 6-Enum Products (DIGITAL|TEST_PACK|COURSE_PACK|PHYSICAL|BUNDLE|AFFILIATE)
 * 2. Orders (AUTO/MANUAL, Dispatch_Status, Manual Fallback + Notify, Delete)
 * 3. 5-Rule Coupons (+ Phase 3.5 ESTORE_WELCOME_5_CAP / 10_CAP Quick Config)
 * 4. Rich Safe-HTML Announcements + Header Marquee Composer (MARQUEE + TOP_MARQUEE)
 * 5. 4-Mode Showcase Counters (LIVE_AUTO|MANUAL_OVERRIDE|DAILY_RANGE|HIDDEN) & GPN Hubs
 * 6. Custom HTML Footer Textarea (FOOTER_CUSTOM_HTML) + Live Preview + Social Links Builder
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
  const AUDIENCES = [
    'ALL', 'PUBLIC_WEBSITE', 'UNIFIED_STUDENTS', 'OFFLINE_STUDENTS', 'ONLINE_STUDENTS', 'PARENTS', 'CUSTOMERS'
  ];

  function cleanR2Client(val) {
    return String(val || '').trim().replace(/^https?:\/\/[^/]+\//i, '').replace(/^\/+/, '');
  }

  function parseJsonArr(raw) {
    if (Array.isArray(raw)) return raw;
    try { const a = JSON.parse(String(raw || '[]')); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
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
    const isSuper = user && user.role === 'SUPER_ADMIN';
    let activeTab = 'products';

    container.innerHTML =
      '<div class="gpn-tabs">' +
      '<button type="button" class="gpn-tab-btn active" data-tab="products">🛒 Products &amp; Categories</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="orders">📦 Orders &amp; Coupons</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="anns">📢 Announcements &amp; Marquee</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="counters">📊 Counters &amp; Hubs</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="footer">🧩 Footer HTML &amp; Socials</button>' +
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
      if (activeTab === 'counters') return renderCountersAndHubsTab(bodyEl);
      if (activeTab === 'footer') return renderFooterAndSocialsTab(bodyEl);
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
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddProd">+ Add Product</button></div>' +
      '<div class="gpn-grid gpn-grid-2">' +
      (products.length
        ? products.map((p) => {
            const pType = String(p.Product_Type || 'DIGITAL').toUpperCase();
            const stars = Number(p.GPN_Star_Rating || 0);
            return (
              '<div class="gpn-card" style="padding:13px;margin:0">' +
              '<div class="gpn-between" style="align-items:flex-start;gap:10px">' +
              '<div class="gpn-flex" style="align-items:flex-start">' +
              imgWithFallback(p.Image_URL || GPN.URLS.ESTORE_DEFAULT_IMG, 'estore-default', p.Name, '', 'style="width:52px;height:52px;border-radius:10px;object-fit:cover;flex-shrink:0"') +
              '<div>' +
              '<div style="font-weight:800;color:#FFF">' + esc(p.Name) + ' <span class="gpn-badge gpn-badge-gold">' + esc(p.Product_ID) + '</span></div>' +
              '<div class="gpn-muted" style="font-size:0.78rem">' + esc(p.Category) + ' • ' + esc(p.Class || 'All / General') + ' • <strong>' + esc(pType) + '</strong></div>' +
              '</div></div>' +
              statusBadge(p.Status) +
              '</div>' +

              '<div style="margin:8px 0;font-size:0.83rem">' +
              '<div>💰 MRP ' + formatINR(p.Price) + ' (-' + esc(p.Discount_Pct || 0) + '%) → <strong style="color:var(--gpn-gold)">' + formatINR(p.Final_Price) + '</strong>' +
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
        if (r.ok) { toast(r.data.hardDeleted ? 'Category deleted.' : 'Category soft-archived (in use by products).', 'ok'); renderProductsAndCatsTab(el); }
        else toast(r.error || 'Failed.', 'err');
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
        if (r.ok) { toast('Product deleted.', 'ok'); renderProductsAndCatsTab(el); }
        else toast(r.error || 'Delete failed.', 'err');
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
      '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Category</button></form>',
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
      otherProds.map((op) => '<label style="font-size:0.8rem;padding:4px 8px;border-radius:8px;background:rgba(255,255,255,0.06)"><input type="checkbox" class="prBunChk" value="' + esc(op.Product_ID) + '"' + (curBundle.includes(op.Product_ID) ? ' checked' : '') + '> ' + esc(op.Product_ID) + ': ' + esc(op.Name) + '</label>').join('') +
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
      '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Product</button></form>',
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
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnManOrd">+ Record Manual Order</button></div>' +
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

      // Phase 3.5 Welcome Reward Caps Card + 5-Rule Coupons
      '<div class="gpn-card gpn-card-gold">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">🎟️ Coupons &amp; Welcome Reward Caps (' + coupons.length + ')</h3>' +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddCpn">+ Add Coupon</button></div>' +

      '<div class="gpn-alert gpn-mb">' +
      '<div class="gpn-between" style="flex-wrap:wrap;gap:8px">' +
      '<div><strong>🎁 Auto-Minted Welcome Perk Caps (Phase 3.5):</strong> 50% Profile (<code>GPN5-Uxxxx</code>) &amp; 100% WhatsApp Verified (<code>GPN10-Uxxxx</code>)</div>' +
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
      '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Create Manual Order</button></form>',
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
      '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Coupon</button></form>',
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
   * TAB 3: RICH SAFE-HTML ANNOUNCEMENTS & HEADER MARQUEE COMPOSER (PHASE 3.5)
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
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewAnn">+ New Announcement</button>' +
      '</div></div>' +
      '<p class="gpn-muted" style="margin-top:0">Use <strong>+ Header Marquee</strong> (or select <code>MARQUEE</code> + <code>Top Header Marquee</code>) to publish a live scrolling top ticker across all pages.</p>' +

      (list.length
        ? '<div class="gpn-grid gpn-grid-2">' +
          list.map((a) => {
            const surfs = parseJsonArr(a.Target_Surfaces_JSON);
            const isPinned = String(a.Is_Pinned).toUpperCase() === 'TRUE';
            const isMarquee = String(a.Display_Mode).toUpperCase() === 'MARQUEE' || surfs.includes('TOP_MARQUEE');
            return (
              '<div class="gpn-card" style="padding:13px;margin:0' + (isPinned ? ';border-color:rgba(250,204,21,0.55)' : '') + '">' +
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
      SURFACES.map((sf) => '<label style="font-size:0.8rem;padding:5px 9px;border-radius:8px;background:rgba(255,255,255,0.07);cursor:pointer"><input type="checkbox" class="anSurfChk" value="' + sf.key + '"' + (curSurfs.includes(sf.key) ? ' checked' : '') + '> ' + sf.label + '</label>').join('') +
      '</div></div>' +

      '<div class="gpn-field gpn-mt-sm"><label>Rich Safe-HTML Message * (Supports &lt;b&gt;, &lt;span style="color:#FACC15"&gt;, &lt;a href="https://..."&gt;)</label>' +
      '<textarea class="gpn-textarea" id="anMsg" rows="4" required>' + esc(a.Message || '') + '</textarea>' +
      '<div class="gpn-card gpn-mt-sm" style="padding:10px;margin-bottom:0"><div class="gpn-muted" style="font-size:0.74rem;margin-bottom:4px">Live Sanitized Preview:</div><div id="anLivePrev"></div></div>' +
      '</div>' +

      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>CTA Label (Optional)</label><input class="gpn-input" id="anCtaL" value="' + esc(a.CTA_Label || '') + '" placeholder="Explore E-Store"></div>' +
      '<div class="gpn-field"><label>CTA URL (https://)</label><input class="gpn-input" type="url" id="anCtaU" value="' + esc(a.CTA_URL || '') + '" placeholder="https://my.guidedpathnoida.in/estore.html"></div>' +
      '</div>' +

      '<div class="gpn-field gpn-mt-sm"><label>Target Audiences</label>' +
      '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
      AUDIENCES.map((aud) => '<label style="font-size:0.78rem;padding:4px 8px;border-radius:8px;background:rgba(255,255,255,0.06)"><input type="checkbox" class="anAudChk" value="' + aud + '"' + (curAuds.includes(aud) || (!curAuds.length && aud === 'ALL') ? ' checked' : '') + '> ' + aud + '</label>').join('') +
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
      '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Publish Announcement</button></form>',
      { size: 'lg' }
    );

    const msgEl = document.getElementById('anMsg');
    const prevEl = document.getElementById('anLivePrev');
    const updatePrev = () => { prevEl.innerHTML = sanitizeRichHtml(msgEl.value); };
    msgEl.addEventListener('input', updatePrev);
    updatePrev();

    // Auto-check TOP_MARQUEE when MARQUEE Display_Mode is chosen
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
   * TAB 4: 4-MODE SHOWCASE COUNTERS (INCL. IST DAILY_RANGE) & GPN HUBS (HBxxxx)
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
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">📊 "Guided Path Noida at a Glance" Counters (' + counters.length + ')</h3>' +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddCnt">+ Add Custom Counter</button></div>' +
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
              '<td><strong style="color:var(--gpn-gold)">' + esc(preview) + '</strong></td>' +
              '<td><div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdCnt" data-id="' + esc(c.Counter_ID) + '">Edit</button>' +
              '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelCnt" data-id="' + esc(c.Counter_ID) + '">🗑</button>' +
              '</div></td></tr>'
            );
          }).join('')
        : '<tr><td colspan="5">' + empty('No showcase counters configured.') + '</td></tr>') +
      '</tbody></table></div></div>' +

      '<div class="gpn-card">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">🌐 GPN Hubs &amp; Community Channels (' + hubs.length + ')</h3>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAddHub">+ Add Hub Card</button></div>' +
      '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Hub</th><th>URL</th><th>Order / Status</th><th>Actions</th></tr></thead><tbody>' +
      (hubs.length
        ? hubs.map((h) =>
            '<tr><td><strong>' + esc(h.Title) + '</strong><div class="gpn-muted" style="font-size:0.75rem">' + esc(h.Subtitle || '') + '</div></td>' +
            '<td><a href="' + esc(h.URL) + '" target="_blank" rel="noopener noreferrer" style="font-size:0.8rem">' + esc(h.URL) + ' ↗</a></td>' +
            '<td>#' + esc(h.Display_Order || 0) + ' ' + statusBadge(h.Status) + '</td>' +
            '<td><div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdHub" data-id="' + esc(h.Hub_ID) + '">Edit</button>' +
            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelHub" data-id="' + esc(h.Hub_ID) + '">🗑</button>' +
            '</div></td></tr>'
          ).join('')
        : '<tr><td colspan="4">' + empty('No GPN hubs yet.') + '</td></tr>') +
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
        const ok = await confirmDialog('Delete Hub?', 'Delete ' + b.dataset.id + '?', { danger: true });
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
      '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Counter</button></form>',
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
        prevEl.innerHTML = '📅 Today (' + esc(todayISTStr()) + ' IST) preview: <strong style="color:var(--gpn-gold)">' + esc(pv) + '</strong> (shifts automatically at 00:00 IST)';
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
    openModal(isEdit ? 'Edit GPN Hub — ' + h.Hub_ID : 'Add GPN Hub Card',
      '<form id="frmHub">' +
      '<div class="gpn-form-row">' +
      '<div class="gpn-field"><label>Title (English) *</label><input class="gpn-input" id="hbEn" value="' + esc(h.Title || '') + '" required></div>' +
      '<div class="gpn-field"><label>Title (हिन्दी)</label><input class="gpn-input" id="hbHi" value="' + esc(h.Title_HI || '') + '"></div>' +
      '</div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Subtitle</label><input class="gpn-input" id="hbSub" value="' + esc(h.Subtitle || '') + '"></div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Target URL (https://) *</label><input class="gpn-input" type="url" id="hbUrl" value="' + esc(h.URL || '') + '" required></div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>R2 Icon URL (Optional)</label><input class="gpn-input" type="url" id="hbIco" value="' + esc(h.Icon_URL || '') + '" placeholder="https://assets.guidedpathnoida.in/..."></div>' +
      '<div class="gpn-field"><label>Display Order</label><input class="gpn-input" type="number" id="hbOrd" value="' + esc(h.Display_Order || 10) + '"></div>' +
      '</div>' +
      '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Hub</button></form>',
      { size: 'sm' }
    );
    document.getElementById('frmHub').addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = await GPN.api('promos.hubs.save', {
        Hub_ID: isEdit ? h.Hub_ID : '',
        Title: document.getElementById('hbEn').value.trim(),
        Title_HI: document.getElementById('hbHi').value.trim(),
        Subtitle: document.getElementById('hbSub').value.trim(),
        URL: document.getElementById('hbUrl').value.trim(),
        Icon_URL: document.getElementById('hbIco').value.trim(),
        Display_Order: Number(document.getElementById('hbOrd').value || 10)
      });
      if (r.ok) { closeModal(true); refreshLocalPublicBundle(); toast('Hub saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 5: CUSTOM HTML FOOTER TEXTAREA (FOOTER_CUSTOM_HTML) + LIVE PREVIEW
   *        + STRUCTURED FOOTER LINKS & UNLIMITED SOCIAL LINKS (R2 Icon_URL)
   * ========================================================================== */
  async function renderFooterAndSocialsTab(el) {
    el.innerHTML = skeletonCards(2);
    const [bunRes, socRes] = await Promise.all([
      GPN.api('promos.public.bundle', {}),
      GPN.api('promos.socials.list')
    ]);
    const fc = (bunRes.ok && bunRes.data && bunRes.data.footer) || {};
    const socials = (socRes.ok && socRes.data && socRes.data.socials) || [];
    const links = Array.isArray(fc.links) ? fc.links : [];

    el.innerHTML =
      // Feature 2: Custom HTML Footer Textarea + Live Preview
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">🧩 Custom HTML Footer Builder (FOOTER_CUSTOM_HTML)</h3>' +
      '<span class="gpn-badge gpn-badge-gold">Live Across All Pages</span></div>' +
      '<p class="gpn-muted" style="margin-top:0">Paste custom HTML with R2 icons, links &amp; flex layout and click <strong>Publish Footer</strong>. Leave Custom HTML blank to automatically use the structured Brand + Links + Socials below.</p>' +

      '<form id="frmFooter">' +
      '<div class="gpn-field"><label>Custom HTML Footer Block (Safe-HTML Sanitized — leave blank to use structured footer)</label>' +
      '<textarea class="gpn-textarea" id="ftCustomHtml" rows="6" placeholder="<div style=&quot;display:flex;justify-content:center;gap:12px;flex-wrap:wrap&quot;>&#10;  <a href=&quot;https://www.youtube.com/@GPNPathshala&quot;><img src=&quot;https://assets.guidedpathnoida.in/...&quot; width=&quot;28&quot; height=&quot;28&quot;> YouTube</a>&#10;</div>">' + esc(fc.customHtml || '') + '</textarea></div>' +

      '<div class="gpn-card gpn-mt-sm" style="padding:12px;background:rgba(6,18,36,0.85)">' +
      '<div class="gpn-muted" style="font-size:0.75rem;margin-bottom:6px">👁 Live Footer HTML Preview:</div>' +
      '<div id="ftLivePreview"></div>' +
      '</div>' +

      '<hr class="gpn-divider">' +
      '<div class="gpn-form-row">' +
      '<div class="gpn-field"><label>Brand Title</label><input class="gpn-input" id="ftBrand" value="' + esc(fc.brandTitle || 'Guided Path Noida') + '"></div>' +
      '<div class="gpn-field"><label>Tagline</label><input class="gpn-input" id="ftTag" value="' + esc(fc.tagline || '') + '"></div>' +
      '<div class="gpn-field"><label>Copyright Line (Always Shown)</label><input class="gpn-input" id="ftCopy" value="' + esc(fc.copyright || '© 2026 Guided Path Noida. All rights reserved.') + '"></div>' +
      '</div>' +

      '<div class="gpn-field gpn-mt-sm"><label>Structured Footer Links (1 per line: <code>Label | https://...</code>)</label>' +
      '<textarea class="gpn-textarea" id="ftLinksTxt" rows="5">' +
      esc(links.map((l) => (l.label || '') + ' | ' + (l.url || '')).join('\n')) +
      '</textarea></div>' +

      '<div class="gpn-flex gpn-mt">' +
      '<button type="submit" class="gpn-btn gpn-btn-gold" id="btnSaveFooter">🚀 Publish Footer</button>' +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnClearCustomHtml">Clear Custom HTML (Use Structured)</button>' +
      '</div></form></div>' +

      // Unlimited Social Links Manager (Feeds Footer & digital/online-presence.html)
      '<div class="gpn-card">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">🔗 Official Social Links &amp; R2 Icons (' + socials.length + ')</h3>' +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddSoc">+ Add Social Link</button></div>' +
      '<p class="gpn-muted" style="margin-top:0">Drives both the structured site footer and <code>digital/#online-presence</code> with zero hardcoded icons.</p>' +
      '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Icon &amp; Label</th><th>Platform / URL</th><th>Order</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
      (socials.length
        ? socials.map((s) =>
            '<tr><td><div class="gpn-flex">' +
            imgWithFallback(s.Icon_URL || '', s.Icon_Type || s.Platform || 'website', s.Label, '', 'style="width:28px;height:28px;border-radius:8px;object-fit:cover"') +
            '<strong>' + esc(s.Label) + '</strong></div></td>' +
            '<td><div class="gpn-muted" style="font-size:0.76rem">' + esc(s.Platform) + '</div><a href="' + esc(s.URL) + '" target="_blank" rel="noopener noreferrer" style="font-size:0.8rem">' + esc(s.URL) + ' ↗</a></td>' +
            '<td>#' + esc(s.Display_Order || 0) + '</td>' +
            '<td>' + statusBadge(s.Status) + '</td>' +
            '<td><div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdSoc" data-id="' + esc(s.Social_ID) + '">Edit</button>' +
            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelSoc" data-id="' + esc(s.Social_ID) + '">🗑</button>' +
            '</div></td></tr>'
          ).join('')
        : '<tr><td colspan="5">' + empty('No social links added yet.') + '</td></tr>') +
      '</tbody></table></div></div>';

    sweepBrokenImages(el);

    const htmlInp = el.querySelector('#ftCustomHtml');
    const prevEl = el.querySelector('#ftLivePreview');
    function updateFooterPrev() {
      const raw = htmlInp.value.trim();
      prevEl.innerHTML = raw
        ? sanitizeFooterHtml(raw)
        : '<span class="gpn-muted" style="font-size:0.82rem">(Blank — Structured Brand + Links + Socials will be rendered)</span>';
      sweepBrokenImages(prevEl);
    }
    htmlInp.addEventListener('input', updateFooterPrev);
    updateFooterPrev();

    el.querySelector('#btnClearCustomHtml').addEventListener('click', () => {
      htmlInp.value = '';
      updateFooterPrev();
    });

    el.querySelector('#frmFooter').addEventListener('submit', async (e) => {
      e.preventDefault();
      const parsedLinks = el.querySelector('#ftLinksTxt').value.split(/\r?\n/).map((ln) => {
        const p = ln.split('|').map((x) => x.trim());
        return (p[0] && p[1]) ? { label: p[0], url: p[1] } : null;
      }).filter(Boolean);

      const btn = el.querySelector('#btnSaveFooter');
      btn.disabled = true;
      const r = await GPN.api('promos.footer.save', {
        brandTitle: el.querySelector('#ftBrand').value.trim(),
        tagline: el.querySelector('#ftTag').value.trim(),
        copyright: el.querySelector('#ftCopy').value.trim(),
        customHtml: htmlInp.value.trim(),
        links: parsedLinks
      });
      btn.disabled = false;
      if (r.ok) {
        refreshLocalPublicBundle();
        toast('Footer published live!', 'ok');
      } else {
        toast(r.error || 'Publish failed.', 'err');
      }
    });

    el.querySelector('#btnAddSoc').addEventListener('click', () => openSocialModal(null, () => renderFooterAndSocialsTab(el)));
    el.querySelectorAll('.btnEdSoc').forEach((b) => {
      b.addEventListener('click', () => {
        const s = socials.find((x) => x.Social_ID === b.dataset.id);
        if (s) openSocialModal(s, () => renderFooterAndSocialsTab(el));
      });
    });
    el.querySelectorAll('.btnDelSoc').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Social Link?', 'Remove ' + b.dataset.id + '?', { danger: true });
        if (!ok) return;
        const r = await GPN.api('promos.socials.delete', { socialId: b.dataset.id });
        if (r.ok) { refreshLocalPublicBundle(); toast('Social link deleted.', 'ok'); renderFooterAndSocialsTab(el); }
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
      '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Social Link</button></form>',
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
})();
