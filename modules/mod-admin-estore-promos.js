/* ============================================================================
 * GPN CENTRAL SYSTEM 2026 — E-Store & Promotions Command Module
 * Covers: Unlimited Dynamic E-Store Categories + Digital/Physical Toggle (#32),
 * Optional All/General + Locked Nursery-Class 12 Product Class (#33), Private
 * R2 Path Input (#35), AUTO/MANUAL Store Orders + Manual Fallback Email &
 * WhatsApp/Email Dispatch Trigger (#37), 5-Tier Granular Announcements (#38),
 * Unlimited Footer Social Links & Manual SVG/URL Icon Customizer (#39).
 * Single-Letter 4-Digit IDs (#41 — K, L, LC, LD, LF, LK).
 * ============================================================================ */

(function () {
  'use strict';

  const { esc, formatINR, statusBadge, classOptions, renderSocialChip, toast, openModal, closeModal, loading, empty } = GPN.ui;

  const ICON_TYPES = [
    { val: 'youtube', label: 'YouTube (Built-in SVG)' },
    { val: 'instagram', label: 'Instagram (Built-in SVG)' },
    { val: 'whatsapp', label: 'WhatsApp (Built-in SVG)' },
    { val: 'telegram', label: 'Telegram (Built-in SVG)' },
    { val: 'facebook', label: 'Facebook (Built-in SVG)' },
    { val: 'x', label: 'X / Twitter (Built-in SVG)' },
    { val: 'website', label: 'Website / Globe (Built-in SVG)' },
    { val: 'email', label: 'Email (Built-in SVG)' }
  ];

  const AUDIENCE_OPTS = [
    { val: 'ALL', label: 'All Portal Users' },
    { val: 'OFFLINE_STUDENTS', label: 'Offline Students Only' },
    { val: 'ONLINE_STUDENTS', label: 'Online Students Only' },
    { val: 'UNIFIED_STUDENTS', label: 'Master / All Students (Offline + Online)' },
    { val: 'PARENTS', label: 'Parents Only' },
    { val: 'CUSTOMERS', label: 'E-Store Customers (U0001+)' },
    { val: 'PUBLIC_WEBSITE', label: 'Public Website / Blogger Ticker' }
  ];

  async function render(container) {
    let activeTab = 'products';

    container.innerHTML =
      '<div class="gpn-subtabs">' +
        '<button type="button" class="gpn-subtab active" data-tab="products">Categories &amp; Products</button>' +
        '<button type="button" class="gpn-subtab" data-tab="orders">Orders &amp; Coupons</button>' +
        '<button type="button" class="gpn-subtab" data-tab="anns">Announcements (#38)</button>' +
        '<button type="button" class="gpn-subtab" data-tab="footer">Footer &amp; Social Builder (#39)</button>' +
      '</div>' +
      '<div id="epContent">' + loading('Loading...') + '</div>';

    const contentEl = container.querySelector('#epContent');

    container.querySelectorAll('.gpn-subtab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-subtab').forEach((b) => b.classList.toggle('active', b === btn));
        loadTab();
      });
    });

    function loadTab() {
      if (activeTab === 'products') return renderProductsAndCategories(contentEl);
      if (activeTab === 'orders') return renderOrdersCoupons(contentEl);
      if (activeTab === 'anns') return renderAnnouncements(contentEl);
      if (activeTab === 'footer') return renderFooterAndSocials(contentEl);
    }

    loadTab();
  }

  /* ---- 1. DYNAMIC CATEGORIES (#32) & E-STORE PRODUCTS (#33, #35) ---- */
  async function renderProductsAndCategories(el) {
    el.innerHTML = loading('Loading categories & products...');
    const [cRes, pRes] = await Promise.all([
      GPN.api('estore.categories.list', { includeInactive: true }),
      GPN.api('estore.products.list')
    ]);
    const categories = (cRes.ok && cRes.data && cRes.data.categories) || [];
    const activeCategories = categories.filter((c) => String(c.Status || 'ACTIVE').toUpperCase() === 'ACTIVE');
    const list = (pRes.ok && pRes.data && pRes.data.products) || [];

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">Dynamic Store Categories — LC0001+ (' + categories.length + ')</h3>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAddCat">+ Add Custom Category</button>' +
        '</div>' +
        '<div class="gpn-scroll-frame compact">' +
          '<table class="gpn-table"><thead><tr><th>ID</th><th>Category Name</th><th>Type</th><th>Order</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
          (categories.length
            ? categories.map((c) =>
                '<tr>' +
                  '<td><strong>' + esc(c.Category_ID) + '</strong></td>' +
                  '<td><strong>' + esc(c.Name) + '</strong><div class="gpn-muted">' + esc(c.Description || c.Slug || '') + '</div></td>' +
                  '<td>' + statusBadge(c.Type || 'DIGITAL') + '</td>' +
                  '<td>' + esc(c.Display_Order || 0) + '</td>' +
                  '<td>' + statusBadge(c.Status || 'ACTIVE') + '</td>' +
                  '<td><button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdCat" data-id="' + esc(c.Category_ID) + '">Edit</button></td>' +
                '</tr>'
              ).join('')
            : '<tr><td colspan="6">' + empty('No categories yet.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">E-Store Products — K0001+ (' + list.length + ')</h3>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddProd">+ Add Product</button>' +
        '</div>' +
        '<div class="gpn-scroll-frame">' +
          '<table class="gpn-table"><thead><tr><th>ID</th><th>Product</th><th>Category / Type / Class</th><th>MRP / Disc / Final</th><th>Private R2 (#35)</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
          (list.length
            ? list.map((p) =>
                '<tr>' +
                  '<td><strong>' + esc(p.Product_ID) + '</strong></td>' +
                  '<td><strong>' + esc(p.Name) + '</strong><div class="gpn-muted">' + esc(p.Tag || '') + '</div></td>' +
                  '<td><div>' + esc(p.Category) + ' • ' + statusBadge(p.Product_Type || 'DIGITAL') + '</div><div class="gpn-muted">' + esc(p.Class || 'All / General') + '</div></td>' +
                  '<td style="white-space:nowrap">' + formatINR(p.Price) + ' (-' + esc(p.Discount_Pct || 0) + '%) → <strong>' + formatINR(p.Final_Price) + '</strong></td>' +
                  '<td>' + (p.R2_Download_Path ? '<span class="gpn-badge gpn-badge-gold">🔒 Private R2</span><div class="gpn-muted" style="font-size:0.74rem">' + esc(p.R2_Download_Path) + '</div>' : '<span class="gpn-muted">Physical / None</span>') + '</td>' +
                  '<td>' + statusBadge(p.Status) + '</td>' +
                  '<td><button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdProd" data-id="' + esc(p.Product_ID) + '">Edit</button></td>' +
                '</tr>'
              ).join('')
            : '<tr><td colspan="7">' + empty('No products yet.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>';

    function openCatModal(cat) {
      const c = cat || {};
      openModal(c.Category_ID ? 'Edit Category — ' + c.Category_ID : 'Add Custom E-Store Category (#32)',
        '<form id="frmCat">' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="ctName">Category Name *</label><input class="gpn-input" id="ctName" value="' + esc(c.Name || '') + '" required placeholder="e.g. Stationery, Drawing Copies, Sample Papers"></div>' +
            '<div class="gpn-field"><label for="ctType">Delivery Type</label><select class="gpn-select" id="ctType">' +
              ['DIGITAL', 'PHYSICAL', 'HYBRID'].map((t) => '<option value="' + t + '"' + ((c.Type || 'DIGITAL') === t ? ' selected' : '') + '>' + t + '</option>').join('') +
            '</select></div>' +
          '</div>' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="ctOrd">Display Order</label><input class="gpn-input" type="number" id="ctOrd" value="' + esc(c.Display_Order || 10) + '"></div>' +
            '<div class="gpn-field"><label for="ctSt">Status</label><select class="gpn-select" id="ctSt">' +
              '<option value="ACTIVE"' + (c.Status !== 'INACTIVE' ? ' selected' : '') + '>ACTIVE</option>' +
              '<option value="INACTIVE"' + (c.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option>' +
            '</select></div>' +
          '</div>' +
          '<div class="gpn-field"><label for="ctDesc">Description</label><input class="gpn-input" id="ctDesc" value="' + esc(c.Description || '') + '"></div>' +
          '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold">Save Category</button></div>' +
        '</form>'
      );
      document.getElementById('frmCat').addEventListener('submit', async (e) => {
        e.preventDefault();
        const r = await GPN.api('estore.categories.save', {
          Category_ID: c.Category_ID || '',
          Name: document.getElementById('ctName').value.trim(),
          Type: document.getElementById('ctType').value,
          Display_Order: Number(document.getElementById('ctOrd').value || 10),
          Status: document.getElementById('ctSt').value,
          Description: document.getElementById('ctDesc').value.trim()
        });
        if (r.ok) { closeModal(true); toast('Category saved (' + r.data.Category_ID + ').', 'ok'); renderProductsAndCategories(el); }
        else toast(r.error, 'err');
      });
    }

    el.querySelector('#btnAddCat').addEventListener('click', () => openCatModal(null));
    el.querySelectorAll('.btnEdCat').forEach((b) => {
      b.addEventListener('click', () => openCatModal(categories.find((x) => x.Category_ID === b.dataset.id)));
    });

    el.querySelector('#btnAddProd').addEventListener('click', () => openProductModal(null, activeCategories, () => renderProductsAndCategories(el)));
    el.querySelectorAll('.btnEdProd').forEach((b) => {
      b.addEventListener('click', () => {
        const prod = list.find((x) => x.Product_ID === b.dataset.id);
        if (prod) openProductModal(prod, activeCategories, () => renderProductsAndCategories(el));
      });
    });
  }

  function openProductModal(prod, activeCategories, onSaved) {
    const isEdit = Boolean(prod);
    const p = prod || {};
    const catList = activeCategories.length ? activeCategories : [{ Category_ID: 'LC0001', Name: 'Booklets' }];
    const catOpts = catList.map((c) =>
      '<option value="' + esc(c.Name) + '" data-cid="' + esc(c.Category_ID) + '"' + (p.Category === c.Name ? ' selected' : '') + '>' + esc(c.Name) + '</option>'
    ).join('');

    openModal(isEdit ? 'Edit Product — ' + p.Product_ID : 'Add E-Store Product',
      '<form id="frmProd">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="prName">Product Name *</label><input class="gpn-input" id="prName" value="' + esc(p.Name || '') + '" required></div>' +
          '<div class="gpn-field"><label for="prCat">Category (Dynamic #32)</label><select class="gpn-select" id="prCat">' + catOpts + '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="prType">Product Type</label><select class="gpn-select" id="prType">' +
            ['DIGITAL', 'PHYSICAL', 'HYBRID'].map((t) => '<option value="' + t + '"' + ((p.Product_Type || 'DIGITAL') === t ? ' selected' : '') + '>' + t + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label for="prClass">Class (Optional #33)</label><select class="gpn-select" id="prClass">' + classOptions(p.Class || '', { includeAll: true, allValue: '', allLabel: 'All / General (Not Applicable)' }) + '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="prPrice">MRP (₹) *</label><input class="gpn-input" type="number" min="0" id="prPrice" value="' + esc(p.Price || 0) + '" required></div>' +
          '<div class="gpn-field"><label for="prDisc">Discount %</label><input class="gpn-input" type="number" min="0" max="100" id="prDisc" value="' + esc(p.Discount_Pct || 0) + '"></div>' +
          '<div class="gpn-field"><label for="prOrd">Display Order</label><input class="gpn-input" type="number" id="prOrd" value="' + esc(p.Display_Order || 1) + '"></div>' +
        '</div>' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="prImg">Cover Image URL (Public assets.)</label><input class="gpn-input" id="prImg" value="' + esc(p.Image_URL || '') + '" placeholder="https://assets.guidedpathnoida.in/store/..."></div>' +
          '<div class="gpn-field"><label for="prR2">🔒 Private R2 Object Key (gpn-store-private #35)</label><input class="gpn-input" id="prR2" value="' + esc(p.R2_Download_Path || '') + '" placeholder="paid/class-10-science-pack.pdf"></div>' +
        '</div>' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="prTag">Sub-category / Badge Tag</label><input class="gpn-input" id="prTag" value="' + esc(p.Tag || '') + '" placeholder="Bestseller / CBSE 2026"></div>' +
          (isEdit ? '<div class="gpn-field"><label for="prStat">Status</label><select class="gpn-select" id="prStat"><option value="ACTIVE"' + (p.Status !== 'INACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (p.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select></div>' : '') +
        '</div>' +
        '<div class="gpn-field"><label for="prDesc">Description</label><textarea class="gpn-textarea" id="prDesc">' + esc(p.Description || '') + '</textarea></div>' +
        '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold">Save Product</button></div>' +
      '</form>',
      { wide: true }
    );

    document.getElementById('frmProd').addEventListener('submit', async (e) => {
      e.preventDefault();
      const catSel = document.getElementById('prCat');
      const selOpt = catSel.options[catSel.selectedIndex];
      const data = {
        Name: document.getElementById('prName').value.trim(),
        Category: catSel.value,
        Category_ID: selOpt ? (selOpt.dataset.cid || '') : '',
        Product_Type: document.getElementById('prType').value,
        Class: document.getElementById('prClass').value,
        Price: Number(document.getElementById('prPrice').value || 0),
        Discount_Pct: Number(document.getElementById('prDisc').value || 0),
        Image_URL: document.getElementById('prImg').value.trim(),
        R2_Download_Path: document.getElementById('prR2').value.trim(),
        Tag: document.getElementById('prTag').value.trim(),
        Display_Order: Number(document.getElementById('prOrd').value || 1),
        Description: document.getElementById('prDesc').value.trim()
      };
      if (isEdit) data.Status = document.getElementById('prStat').value;

      const r = isEdit
        ? await GPN.api('estore.products.update', { productId: p.Product_ID, patch: data })
        : await GPN.api('estore.products.create', data);

      if (r.ok) { closeModal(true); toast('Product saved! Final: ' + formatINR(r.data.Final_Price), 'ok'); onSaved(); }
      else toast(r.error, 'err');
    });
  }

  /* ---- 2. ORDERS (AUTO/MANUAL BADGES + FALLBACK #37) & COUPONS ---- */
  async function renderOrdersCoupons(el) {
    el.innerHTML = loading('Loading orders & coupons...');
    const [oRes, cRes, pRes] = await Promise.all([
      GPN.api('estore.orders.list'),
      GPN.api('estore.coupons.list'),
      GPN.api('estore.products.list')
    ]);
    const orders = (oRes.ok && oRes.data && oRes.data.orders) || [];
    const coupons = (cRes.ok && cRes.data && cRes.data.coupons) || [];
    const prods = (pRes.ok && pRes.data && pRes.data.products) || [];

    el.innerHTML =
      '<div class="gpn-alert">' +
        '<div><strong>Automated Primary Flow (#37):</strong> Paid Razorpay checkouts from <code>estore.html</code> auto-populate below with an <code>AUTO</code> badge and immediately unlock Private R2 downloads in the buyer\'s <strong>My Purchases</strong> portal.</div>' +
        '<div class="gpn-muted">Use <strong>+ Record Manual Order (Fallback)</strong> only for walk-in cash/UPI buyers or missed-webhook recovery.</div>' +
      '</div>' +
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">Store Orders — L0001+ (' + orders.length + ')</h3>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewOrd">+ Record Manual Order (Fallback)</button>' +
        '</div>' +
        '<div class="gpn-scroll-frame compact">' +
          '<table class="gpn-table"><thead><tr><th>Order</th><th>Date</th><th>Buyer &amp; Contact</th><th>Items</th><th>Paid / Method</th><th>Source / Status</th></tr></thead><tbody>' +
          (orders.length
            ? orders.map((o) =>
                '<tr>' +
                  '<td><strong>' + esc(o.Order_ID) + '</strong></td>' +
                  '<td style="white-space:nowrap">' + esc(o.Order_Date) + '</td>' +
                  '<td><div><strong>' + esc(o.Customer_Name) + '</strong> ' + (o.Buyer_ID ? '<span class="gpn-badge gpn-badge-gold">' + esc(o.Buyer_ID) + '</span>' : '') + '</div><div class="gpn-muted">' + esc(o.Phone || '') + (o.Email ? (' • ' + esc(o.Email)) : '') + '</div></td>' +
                  '<td>' + esc(o.Product_Name) + ' ×' + esc(o.Quantity) + '</td>' +
                  '<td><strong>' + formatINR(o.Amount_Paid) + '</strong><div class="gpn-muted">' + esc(o.Method) + '</div></td>' +
                  '<td>' + statusBadge(o.Order_Source || 'AUTO') + ' ' + statusBadge(o.Payment_Status || 'PAID') + '</td>' +
                '</tr>'
              ).join('')
            : '<tr><td colspan="6">' + empty('No orders recorded yet.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>' +
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">Discount Coupons — LD0001+ (' + coupons.length + ')</h3>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnNewCpn">+ Create Coupon</button>' +
        '</div>' +
        '<div class="gpn-scroll-frame compact">' +
          '<table class="gpn-table"><thead><tr><th>Code</th><th>Discount</th><th>Min Order</th><th>Validity</th><th>Used / Limit</th><th>Status</th></tr></thead><tbody>' +
          (coupons.length
            ? coupons.map((c) => '<tr><td><strong>' + esc(c.Code) + '</strong></td><td>' + esc(c.Value) + (c.Type === 'PERCENT' ? '%' : ' ₹') + '</td><td>' + formatINR(c.Min_Order) + '</td><td class="gpn-muted">' + esc(c.Valid_From || '-') + ' → ' + esc(c.Valid_Until || '∞') + '</td><td>' + esc(c.Used_Count) + ' / ' + esc(c.Usage_Limit || '∞') + '</td><td>' + statusBadge(c.Status) + '</td></tr>').join('')
            : '<tr><td colspan="6">' + empty('No coupons created.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>';

    el.querySelector('#btnNewOrd').addEventListener('click', () => {
      openModal('Record Manual Fallback Order (#37)',
        '<div class="gpn-alert">Provide the buyer\'s <strong>Email</strong> (or Student/Customer ID) so their Private R2 download automatically unlocks inside <strong>My Purchases</strong> at my.guidedpathnoida.in.</div>' +
        '<form id="frmOrd">' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="odName">Customer Name *</label><input class="gpn-input" id="odName" required></div>' +
            '<div class="gpn-field"><label for="odPhone">10-Digit Mobile</label><input class="gpn-input" id="odPhone" inputmode="numeric" placeholder="98XXXXXXXX"></div>' +
          '</div>' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="odEmail">Customer Email (Links Google Sign-In / My Purchases)</label><input class="gpn-input" type="email" id="odEmail" placeholder="buyer@gmail.com"></div>' +
            '<div class="gpn-field"><label for="odBid">Buyer ID (optional: S0001 / P0001 / U0001)</label><input class="gpn-input" id="odBid" placeholder="Auto-linked by Email if blank"></div>' +
          '</div>' +
          '<div class="gpn-field"><label for="odProd">Product *</label><select class="gpn-select" id="odProd" required>' +
            prods.map((p) => '<option value="' + esc(p.Product_ID) + '">' + esc(p.Product_ID) + ' — ' + esc(p.Name) + ' (' + formatINR(p.Final_Price) + ')</option>').join('') +
          '</select></div>' +
          '<div class="gpn-form-row gpn-mt">' +
            '<div class="gpn-field"><label for="odQty">Quantity</label><input class="gpn-input" type="number" min="1" id="odQty" value="1"></div>' +
            '<div class="gpn-field"><label for="odAmt">Amount Paid (₹)</label><input class="gpn-input" type="number" id="odAmt" placeholder="Defaults to Final Price"></div>' +
            '<div class="gpn-field"><label for="odMeth">Payment Mode</label><select class="gpn-select" id="odMeth"><option value="UPI">UPI</option><option value="CASH">CASH</option><option value="BANK">BANK</option><option value="RAZORPAY">RAZORPAY (Recovery)</option></select></div>' +
          '</div>' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="odCpn">Coupon Code</label><input class="gpn-input" id="odCpn"></div>' +
            '<div class="gpn-field"><label for="odNotes">Audit Reason / Ref</label><input class="gpn-input" id="odNotes" placeholder="Walk-in cash / missed webhook ref"></div>' +
          '</div>' +
          '<label class="gpn-check-inline gpn-mt"><input type="checkbox" id="odSendNotify" checked> Trigger WhatsApp &amp; Email order confirmation (fires when Kill-Switch is ON)</label>' +
          '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold">Save Manual Order &amp; Unlock Access</button></div>' +
        '</form>',
        { wide: true }
      );

      document.getElementById('frmOrd').addEventListener('submit', async (e) => {
        e.preventDefault();
        const amtVal = document.getElementById('odAmt').value;
        const r = await GPN.api('estore.orders.manualFallback', {
          Customer_Name: document.getElementById('odName').value.trim(),
          Phone: document.getElementById('odPhone').value.trim(),
          Email: document.getElementById('odEmail').value.trim(),
          Buyer_ID: document.getElementById('odBid').value.trim().toUpperCase(),
          Product_ID: document.getElementById('odProd').value,
          Quantity: Number(document.getElementById('odQty').value || 1),
          Amount_Paid: amtVal !== '' ? Number(amtVal) : undefined,
          Method: document.getElementById('odMeth').value,
          Order_Source: 'MANUAL',
          Coupon_Code: document.getElementById('odCpn').value.trim(),
          Notes: document.getElementById('odNotes').value.trim(),
          sendNotify: document.getElementById('odSendNotify').checked
        });
        if (r.ok) {
          closeModal(true);
          toast('Manual Order ' + r.data.Order_ID + ' saved! Unlocked for ' + (r.data.Buyer_ID || 'buyer') + ' (' + r.data.Notify_Status + ').', 'ok');
          renderOrdersCoupons(el);
        } else toast(r.error, 'err');
      });
    });

    el.querySelector('#btnNewCpn').addEventListener('click', () => {
      openModal('Create Discount Coupon',
        '<form id="frmCpn">' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="cpCode">Code *</label><input class="gpn-input" id="cpCode" required placeholder="GPN10"></div>' +
            '<div class="gpn-field"><label for="cpType">Type</label><select class="gpn-select" id="cpType"><option value="PERCENT">PERCENT (%)</option><option value="FLAT">FLAT (₹)</option></select></div>' +
            '<div class="gpn-field"><label for="cpVal">Value *</label><input class="gpn-input" type="number" min="1" id="cpVal" required></div>' +
          '</div>' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="cpMin">Min Order (₹)</label><input class="gpn-input" type="number" min="0" id="cpMin" value="0"></div>' +
            '<div class="gpn-field"><label for="cpLim">Usage Limit (0 = unlimited)</label><input class="gpn-input" type="number" min="0" id="cpLim" value="0"></div>' +
            '<div class="gpn-field"><label for="cpUntil">Valid Until (optional)</label><input class="gpn-input" type="date" id="cpUntil"></div>' +
          '</div>' +
          '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold">Create Coupon</button></div>' +
        '</form>'
      );
      document.getElementById('frmCpn').addEventListener('submit', async (e) => {
        e.preventDefault();
        const r = await GPN.api('estore.coupons.create', {
          Code: document.getElementById('cpCode').value.trim(),
          Type: document.getElementById('cpType').value,
          Value: Number(document.getElementById('cpVal').value),
          Min_Order: Number(document.getElementById('cpMin').value || 0),
          Usage_Limit: Number(document.getElementById('cpLim').value || 0),
          Valid_Until: document.getElementById('cpUntil').value
        });
        if (r.ok) { closeModal(true); toast('Coupon ' + r.data.Code + ' created.', 'ok'); renderOrdersCoupons(el); }
        else toast(r.error, 'err');
      });
    });
  }

  /* ---- 3. 5-TIER GRANULAR ANNOUNCEMENTS (#38) ---- */
  async function renderAnnouncements(el) {
    el.innerHTML = loading('Loading announcements...');
    const res = await GPN.api('promos.announcements.list');
    const list = (res.ok && res.data && res.data.announcements) || [];

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">Granular Portal &amp; Website Announcements — LF0001+ (' + list.length + ')</h3>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddAnn">+ New Announcement</button>' +
        '</div>' +
        '<div class="gpn-scroll-frame">' +
          '<table class="gpn-table"><thead><tr><th>ID</th><th>Title &amp; Message</th><th>Audience / Class</th><th>Priority / Window</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
          (list.length
            ? list.map((a) =>
                '<tr>' +
                  '<td><strong>' + esc(a.Ann_ID) + '</strong></td>' +
                  '<td><strong>' + esc(a.Title) + '</strong><div class="gpn-muted">' + esc(a.Message) + '</div></td>' +
                  '<td><span class="gpn-badge gpn-badge-info">' + esc(a.Audience || 'ALL') + '</span><div class="gpn-muted">' + esc(a.Target_Class || 'All Classes') + '</div></td>' +
                  '<td><div>' + esc(a.Priority || 'INFO') + '</div><div class="gpn-muted">' + esc(a.Start_Date || 'Now') + ' → ' + esc(a.End_Date || '∞') + '</div></td>' +
                  '<td>' + statusBadge(a.Status) + '</td>' +
                  '<td><button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdAnn" data-id="' + esc(a.Ann_ID) + '">Edit</button></td>' +
                '</tr>'
              ).join('')
            : '<tr><td colspan="6">' + empty('No announcements yet.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>';

    const openAnnModal = (a) => {
      a = a || {};
      openModal(a.Ann_ID ? 'Edit Announcement — ' + a.Ann_ID : 'New Targeted Announcement (#38)',
        '<form id="frmAnn">' +
          '<div class="gpn-field"><label for="anTitle">Title *</label><input class="gpn-input" id="anTitle" value="' + esc(a.Title || '') + '" required></div>' +
          '<div class="gpn-field gpn-mt"><label for="anMsg">Message *</label><textarea class="gpn-textarea" id="anMsg" required>' + esc(a.Message || '') + '</textarea></div>' +
          '<div class="gpn-form-row gpn-mt">' +
            '<div class="gpn-field"><label for="anAud">Target Audience (#38)</label><select class="gpn-select" id="anAud">' +
              AUDIENCE_OPTS.map((x) => '<option value="' + x.val + '"' + ((a.Audience || 'ALL') === x.val ? ' selected' : '') + '>' + esc(x.label) + '</option>').join('') +
            '</select></div>' +
            '<div class="gpn-field"><label for="anCls">Target Class (Optional)</label><select class="gpn-select" id="anCls">' + classOptions(a.Target_Class || '', { includeAll: true, allValue: '', allLabel: 'All Classes' }) + '</select></div>' +
          '</div>' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="anPri">Priority Style</label><select class="gpn-select" id="anPri">' +
              ['INFO', 'IMPORTANT', 'URGENT'].map((p) => '<option value="' + p + '"' + ((a.Priority || 'INFO') === p ? ' selected' : '') + '>' + p + '</option>').join('') +
            '</select></div>' +
            '<div class="gpn-field"><label for="anStart">Start Date (optional)</label><input class="gpn-input" type="date" id="anStart"></div>' +
            '<div class="gpn-field"><label for="anEnd">End Date (optional)</label><input class="gpn-input" type="date" id="anEnd"></div>' +
          '</div>' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="anCtaL">CTA Button Label</label><input class="gpn-input" id="anCtaL" value="' + esc(a.CTA_Label || '') + '" placeholder="View Details"></div>' +
            '<div class="gpn-field"><label for="anCtaU">CTA URL</label><input class="gpn-input" id="anCtaU" value="' + esc(a.CTA_URL || '') + '" placeholder="https://..."></div>' +
            '<div class="gpn-field"><label for="anSt">Status</label><select class="gpn-select" id="anSt"><option value="ACTIVE"' + (a.Status !== 'INACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (a.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select></div>' +
          '</div>' +
          '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold">Save Announcement</button></div>' +
        '</form>',
        { wide: true }
      );

      document.getElementById('frmAnn').addEventListener('submit', async (e) => {
        e.preventDefault();
        const r = await GPN.api('promos.announcements.save', {
          Ann_ID: a.Ann_ID || '',
          Title: document.getElementById('anTitle').value.trim(),
          Message: document.getElementById('anMsg').value.trim(),
          Audience: document.getElementById('anAud').value,
          Target_Class: document.getElementById('anCls').value,
          Priority: document.getElementById('anPri').value,
          Start_Date: document.getElementById('anStart').value || a.Start_Date || '',
          End_Date: document.getElementById('anEnd').value || a.End_Date || '',
          CTA_Label: document.getElementById('anCtaL').value.trim(),
          CTA_URL: document.getElementById('anCtaU').value.trim(),
          Status: document.getElementById('anSt').value
        });
        if (r.ok) { closeModal(true); toast('Announcement saved.', 'ok'); renderAnnouncements(el); }
        else toast(r.error, 'err');
      });
    };

    el.querySelector('#btnAddAnn').addEventListener('click', () => openAnnModal(null));
    el.querySelectorAll('.btnEdAnn').forEach((b) => {
      b.addEventListener('click', () => openAnnModal(list.find((x) => x.Ann_ID === b.dataset.id)));
    });
  }

  /* ---- 4. DYNAMIC FOOTER & UNLIMITED SOCIAL ICON BUILDER (#39) ---- */
  async function renderFooterAndSocials(el) {
    el.innerHTML = loading('Loading footer & social links...');
    const [bunRes, socRes] = await Promise.all([
      GPN.api('promos.public.bundle'),
      GPN.api('promos.socials.list')
    ]);
    const f = (bunRes.ok && bunRes.data && bunRes.data.footer) || {};
    const links = Array.isArray(f.links) ? f.links : [];
    const socials = (socRes.ok && socRes.data && socRes.data.socials) || [];

    el.innerHTML =
      '<div class="gpn-card">' +
        '<h3 class="gpn-card-title">Footer Branding &amp; Navigation Links</h3>' +
        '<p class="gpn-muted">Updates the live footer across Login, Admin, Student/Parent/Customer Portal, Leaderboard, and E-Store instantly.</p>' +
        '<div class="gpn-form-row gpn-mt">' +
          '<div class="gpn-field"><label for="ftTitle">Brand Title</label><input class="gpn-input" id="ftTitle" value="' + esc(f.brandTitle || 'Guided Path Noida') + '"></div>' +
          '<div class="gpn-field"><label for="ftTag">Tagline</label><input class="gpn-input" id="ftTag" value="' + esc(f.tagline || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-field"><label for="ftCopy">Copyright Line</label><input class="gpn-input" id="ftCopy" value="' + esc(f.copyright || '') + '"></div>' +
        '<div class="gpn-card-header gpn-mt"><h4 style="margin:0;color:var(--gpn-gold)">Footer Links</h4><button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnAddFtLink">+ Add Link</button></div>' +
        '<div id="ftLinksWrap"></div>' +
        '<button type="button" class="gpn-btn gpn-btn-gold gpn-mt" id="btnSaveFooter">Save Live Footer</button>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">Dynamic Social Links &amp; Manual Icon Customizer — LK0001+ (#39)</h3>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAddSocial">+ Add Social Link</button>' +
        '</div>' +
        '<div class="gpn-scroll-frame compact">' +
          '<table class="gpn-table"><thead><tr><th>Preview</th><th>ID</th><th>Label / Platform</th><th>Target URL</th><th>Order</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
          (socials.length
            ? socials.map((s) =>
                '<tr>' +
                  '<td>' + renderSocialChip(s) + '</td>' +
                  '<td><strong>' + esc(s.Social_ID) + '</strong></td>' +
                  '<td><strong>' + esc(s.Label) + '</strong><div class="gpn-muted">' + esc(s.Icon_Type || s.Platform) + '</div></td>' +
                  '<td style="max-width:240px;word-break:break-all"><a href="' + esc(s.URL) + '" target="_blank" rel="noopener">' + esc(s.URL) + '</a></td>' +
                  '<td>' + esc(s.Display_Order || 0) + '</td>' +
                  '<td>' + statusBadge(s.Status || 'ACTIVE') + '</td>' +
                  '<td><div class="gpn-flex" style="flex-wrap:nowrap">' +
                    '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdSoc" data-id="' + esc(s.Social_ID) + '">Edit</button>' +
                    '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelSoc" data-id="' + esc(s.Social_ID) + '">Delete</button>' +
                  '</div></td>' +
                '</tr>'
              ).join('')
            : '<tr><td colspan="7">' + empty('No social links configured yet.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>';

    const wrap = el.querySelector('#ftLinksWrap');
    function addLinkRow(label, url) {
      const div = document.createElement('div');
      div.className = 'gpn-toolbar ftLinkRow';
      div.innerHTML =
        '<input class="gpn-input ftL" placeholder="Label" value="' + esc(label || '') + '" style="max-width:200px">' +
        '<input class="gpn-input ftU" placeholder="https://www.guidedpathnoida.in/..." value="' + esc(url || '') + '" style="flex:1;min-width:200px">' +
        '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm">✕</button>';
      div.querySelector('button').addEventListener('click', () => div.remove());
      wrap.appendChild(div);
    }

    links.forEach((l) => addLinkRow(l.label, l.url));
    el.querySelector('#btnAddFtLink').addEventListener('click', () => addLinkRow('', ''));

    el.querySelector('#btnSaveFooter').addEventListener('click', async () => {
      const nextLinks = [];
      wrap.querySelectorAll('.ftLinkRow').forEach((row) => {
        const label = row.querySelector('.ftL').value.trim();
        const url = row.querySelector('.ftU').value.trim();
        if (label && url) nextLinks.push({ label, url });
      });
      const r = await GPN.api('promos.footer.save', {
        brandTitle: el.querySelector('#ftTitle').value.trim(),
        tagline: el.querySelector('#ftTag').value.trim(),
        copyright: el.querySelector('#ftCopy').value.trim(),
        links: nextLinks
      });
      if (r.ok) { toast('Footer updated live!', 'ok'); GPN.initFooter('gpnFooter'); }
      else toast(r.error, 'err');
    });

    function openSocialModal(soc) {
      const s = soc || {};
      const curType = String(s.Icon_Type || s.Platform || 'youtube').toLowerCase();
      openModal(s.Social_ID ? 'Edit Social Link — ' + s.Social_ID : 'Add Footer Social Link (#39)',
        '<form id="frmSoc">' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="scLabel">Display Label *</label><input class="gpn-input" id="scLabel" value="' + esc(s.Label || '') + '" required placeholder="e.g. GPN Pathshala YouTube"></div>' +
            '<div class="gpn-field"><label for="scIconType">Built-in Icon</label><select class="gpn-select" id="scIconType">' +
              ICON_TYPES.map((ic) => '<option value="' + ic.val + '"' + (curType === ic.val ? ' selected' : '') + '>' + esc(ic.label) + '</option>').join('') +
            '</select></div>' +
          '</div>' +
          '<div class="gpn-field"><label for="scUrl">Target URL (https:// or mailto:) *</label><input class="gpn-input" id="scUrl" value="' + esc(s.URL || '') + '" required placeholder="https://www.youtube.com/@guidedpathnoida"></div>' +
          '<div class="gpn-field gpn-mt"><label for="scIconUrl">Custom Icon Image/SVG URL (optional — overrides built-in SVG)</label><input class="gpn-input" id="scIconUrl" value="' + esc(s.Icon_URL || '') + '" placeholder="Leave blank to use built-in crisp SVG icon"></div>' +
          '<div class="gpn-form-row gpn-mt">' +
            '<div class="gpn-field"><label for="scOrd">Sort Order</label><input class="gpn-input" type="number" id="scOrd" value="' + esc(s.Display_Order || 10) + '"></div>' +
            '<div class="gpn-field"><label for="scSt">Status</label><select class="gpn-select" id="scSt"><option value="ACTIVE"' + (s.Status !== 'INACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (s.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select></div>' +
          '</div>' +
          '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold">Save Social Link</button></div>' +
        '</form>'
      );

      document.getElementById('frmSoc').addEventListener('submit', async (e) => {
        e.preventDefault();
        const icType = document.getElementById('scIconType').value;
        const r = await GPN.api('promos.socials.save', {
          Social_ID: s.Social_ID || '',
          Platform: icType.charAt(0).toUpperCase() + icType.slice(1),
          Label: document.getElementById('scLabel').value.trim(),
          URL: document.getElementById('scUrl').value.trim(),
          Icon_Type: icType,
          Icon_URL: document.getElementById('scIconUrl').value.trim(),
          Display_Order: Number(document.getElementById('scOrd').value || 10),
          Status: document.getElementById('scSt').value
        });
        if (r.ok) {
          closeModal(true);
          toast('Social link saved (' + r.data.Social_ID + ').', 'ok');
          GPN.initFooter('gpnFooter');
          renderFooterAndSocials(el);
        } else toast(r.error, 'err');
      });
    }

    el.querySelector('#btnAddSocial').addEventListener('click', () => openSocialModal(null));
    el.querySelectorAll('.btnEdSoc').forEach((b) => {
      b.addEventListener('click', () => openSocialModal(socials.find((x) => x.Social_ID === b.dataset.id)));
    });
    el.querySelectorAll('.btnDelSoc').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!confirm('Delete social link ' + b.dataset.id + '?')) return;
        const r = await GPN.api('promos.socials.delete', { socialId: b.dataset.id });
        if (r.ok) { toast('Deleted.', 'warn'); GPN.initFooter('gpnFooter'); renderFooterAndSocials(el); }
        else toast(r.error, 'err');
      });
    });
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-estore-promos'] = { render };
})();
