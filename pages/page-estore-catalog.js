/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-estore-catalog.js
 * Role: Pass 4 (File 12F) — E-Store Catalog Grid, Smart Discovery Shelves,
 *   Category/Class/Type Filters & Shareable Product Detail Modal (?item=)
 *   - Product cards (Digital PDF, Test Pack, Course Pack, Bundle, Physical,
 *     Affiliate Partner Pick) with zero inline styling
 *   - Smart Discovery Shelves: Recommended for Your Class, Best Sellers, New
 *   - Category Filter Bar + Search / Class / Type filtering
 *   - Shareable Product Detail Modal (?item=K0001) + Copy Link & Buy Now guard
 *   - Strictly 4 honest button variants & zero visual inline styling
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN) +
 *   page-estore-auth.js, page-estore-elevate.js, page-estore-checkout.js
 * Exposes: window.GPN_ESTORE_CATALOG
 * ============================================================================ */

(function (global) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const noop = () => {};
  const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };

  const getGpn = () => global.GPN || {};
  const getAuth = () => global.GPN_ESTORE_AUTH || {};
  const getElevate = () => global.GPN_ESTORE_ELEVATE || {};
  const getCheckout = () => global.GPN_ESTORE_CHECKOUT || {};

  let ctx = {
    getUser: () => null,
    isStoreOpen: () => true,
    getProducts: () => [],
    getCategories: () => [],
    setView: noop,
    getIcons: () => ({}),
    getDefaultCover: () => ''
  };

  let selectedCategory = 'ALL';

  function parseJsonArr(raw) {
    if (Array.isArray(raw)) return raw;
    try {
      const p = JSON.parse(String(raw || '[]'));
      return Array.isArray(p) ? p : [];
    } catch (e) {
      return [];
    }
  }

  function safeProductCover(rawImg) {
    const GPN = getGpn();
    const fallback = ctx.getDefaultCover() || (GPN.URLS && GPN.URLS.ESTORE_DEFAULT_IMG) || GPN.r2IconUrl('estore-default.png');
    const s = String(rawImg || '').trim();
    if (!s || /gpn-yt\.jpg$/i.test(s)) return fallback;
    return /^https:\/\/assets\.guidedpathnoida\.in/i.test(s) ? GPN.r2Url(s) : s;
  }

  function productTypeBadge(pType) {
    const GPN = getGpn();
    const t = String(pType || 'DIGITAL').toUpperCase();
    if (t === 'DIGITAL') return '<span class="gpn-badge gpn-badge-info">Digital PDF</span>';
    if (t === 'TEST_PACK') return '<span class="gpn-badge gpn-badge-gold">Test Pack</span>';
    if (t === 'COURSE_PACK') return '<span class="gpn-badge gpn-badge-gold">Course Pack</span>';
    if (t === 'BUNDLE') return '<span class="gpn-badge gpn-badge-ok">Combo Bundle</span>';
    if (t === 'PHYSICAL') return '<span class="gpn-badge gpn-badge-warn">Physical Booklet</span>';
    if (t === 'AFFILIATE') return '<span class="gpn-badge gpn-badge-info">Partner Pick</span>';
    return '<span class="gpn-badge gpn-badge-info">' + GPN.ui.esc(t) + '</span>';
  }

  /* ==========================================================================
   * 01. PRODUCT CARD RENDERER & BUY NOW / CART WIRING
   * ========================================================================== */
  function renderProductCardHtml(p) {
    const GPN = getGpn();
    const { esc, formatINR } = GPN.ui;
    const pType = String(p.Product_Type || 'DIGITAL').toUpperCase();
    const isAffiliate = pType === 'AFFILIATE';
    const imgSrc = safeProductCover(p.Image_URL);
    const hasDisc = Number(p.Discount_Pct) > 0 && Number(p.Price) > Number(p.Final_Price);
    const stars = Number(p.GPN_Star_Rating || 0);
    const starHtml = stars > 0
      ? '<span class="gpn-star-pill">&#9733; ' + esc(stars.toFixed(1)) + ' GPN Pick</span>'
      : '';
    const pickNote = p.Teacher_Pick_Note
      ? '<div class="store-pick-note"><strong>Faculty Pick:</strong> ' + esc(p.Teacher_Pick_Note) + '</div>'
      : '';

    const storeOpen = ctx.isStoreOpen();
    const actionsHtml = isAffiliate
      ? '<a class="gpn-btn gpn-btn-primary gpn-btn-sm gpn-btn-block" href="' + esc(p.Affiliate_URL || '#') + '" target="_blank" rel="noopener noreferrer sponsored">View on Partner Store &raquo;</a>'
      : (!storeOpen
        ? '<button type="button" class="gpn-btn gpn-btn-sm gpn-btn-block" disabled>Store Temporarily Paused</button>'
        : '<div class="gpn-flex gpn-gap-sm">' +
            '<button type="button" class="gpn-btn gpn-btn-sm gpn-flex-1 btnAddCart" data-pid="' + esc(p.Product_ID) + '">+ Cart</button>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm gpn-flex-1 btnBuyNow" data-pid="' + esc(p.Product_ID) + '">' +
              (Number(p.Final_Price) === 0 ? 'Get Free &raquo;' : 'Buy Now &raquo;') +
            '</button>' +
          '</div>');

    return (
      '<article class="gpn-store-card" data-card-pid="' + esc(p.Product_ID) + '">' +
        '<img class="gpn-store-img btnOpenDetail" data-pid="' + esc(p.Product_ID) + '" data-fallback-key="estore-default" src="' + esc(imgSrc) + '" alt="' + esc(p.Name) + '" loading="lazy" decoding="async">' +
        '<div class="gpn-store-body">' +
          '<div class="gpn-flex gpn-gap-xs">' +
            productTypeBadge(pType) +
            (p.Class && p.Class !== 'All / General' ? '<span class="gpn-badge gpn-badge-gold">' + esc(p.Class) + '</span>' : '') +
            (p.Is_Best_Seller ? '<span class="gpn-badge gpn-badge-ok">Best Seller</span>' : '') +
            (p.Is_New_Launch ? '<span class="gpn-badge gpn-badge-info">New</span>' : '') +
          '</div>' +
          '<h3 class="store-card-title btnOpenDetail" data-pid="' + esc(p.Product_ID) + '">' + esc(p.Name) + '</h3>' +
          (starHtml ? '<div class="gpn-flex gpn-gap-xs">' + starHtml + GPN.ui.helpIcon('estore-stars') + '</div>' : '') +
          pickNote +
          '<p class="gpn-muted store-card-desc">' + esc(p.Description || '') + '</p>' +
          '<div class="gpn-price-row">' +
            (isAffiliate
              ? '<span class="gpn-price-final gpn-text-md">Partner Store</span>'
              : (Number(p.Final_Price) === 0
                ? '<span class="gpn-price-final gpn-text-ok">FREE</span>'
                : '<span class="gpn-price-final">' + formatINR(p.Final_Price) + '</span>') +
                (hasDisc ? '<span class="gpn-price-mrp">' + formatINR(p.Price) + '</span><span class="gpn-badge gpn-badge-ok">' + esc(p.Discount_Pct) + '% OFF</span>' : '')) +
          '</div>' +
          '<div class="gpn-mt-sm">' + actionsHtml + '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function handleBuyNowProduct(p) {
    const GPN = getGpn();
    const auth = getAuth();
    const elevate = getElevate();
    const checkout = getCheckout();
    const user = ctx.getUser();

    const proceed = () => {
      const goCart = () => {
        GPN.cart.add(p, 1);
        if (typeof checkout.clearCoupon === 'function') checkout.clearCoupon();
        ctx.setView('cart');
      };
      if (
        typeof elevate.isProductOnlineProgrammeTrigger === 'function' &&
        elevate.isProductOnlineProgrammeTrigger(p) &&
        typeof elevate.isPureOfflineStudent === 'function' &&
        elevate.isPureOfflineStudent(ctx.getUser()) &&
        typeof elevate.isOfflineUpgradeConfirmed === 'function' &&
        !elevate.isOfflineUpgradeConfirmed()
      ) {
        elevate.openOfflineToBothConfirmPrompt(goCart);
      } else {
        goCart();
      }
    };

    if (!user && typeof auth.openVisitorAuthModal === 'function') {
      auth.openVisitorAuthModal('google', proceed);
    } else {
      proceed();
    }
  }

  function wireProductButtons(scopeEl) {
    const GPN = getGpn();
    const checkout = getCheckout();
    if (!scopeEl) return;

    const allProducts = ctx.getProducts() || [];
    GPN.ui.sweepBrokenImages(scopeEl);

    scopeEl.querySelectorAll('.btnOpenDetail').forEach((el) => {
      el.addEventListener('click', () => {
        const p = allProducts.find((x) => x.Product_ID === el.dataset.pid);
        if (p) openProductDetailModal(p);
      });
    });

    scopeEl.querySelectorAll('.btnAddCart').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = allProducts.find((x) => x.Product_ID === btn.dataset.pid);
        if (!p) return;
        GPN.cart.add(p, 1);
        if (typeof checkout.clearCoupon === 'function') checkout.clearCoupon();
        GPN.ui.toast('Added "' + p.Name + '" to Cart!', 'ok');
      });
    });

    scopeEl.querySelectorAll('.btnBuyNow').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = allProducts.find((x) => x.Product_ID === btn.dataset.pid);
        if (p) handleBuyNowProduct(p);
      });
    });
  }

  /* ==========================================================================
   * 02. SHAREABLE PRODUCT DETAIL MODAL (?item=K0001)
   * ========================================================================== */
  function openProductDetailModal(p) {
    const GPN = getGpn();
    const { esc, formatINR, toast, openModal, closeModal, r2Icon, sweepBrokenImages } = GPN.ui;
    const checkout = getCheckout();
    const ICO = ctx.getIcons() || {};
    const shareIco = ICO.share || (GPN.URLS && GPN.URLS.ICON_SHARE) || GPN.r2IconUrl('icon-share.png');
    const allProducts = ctx.getProducts() || [];

    const pType = String(p.Product_Type || 'DIGITAL').toUpperCase();
    const isAffiliate = pType === 'AFFILIATE';
    const shareUrl = 'https://my.guidedpathnoida.in/estore.html?item=' + encodeURIComponent(p.Product_ID);

    let bundleHtml = '';
    if (pType === 'BUNDLE' && p.Bundle_Items_JSON) {
      const arr = parseJsonArr(p.Bundle_Items_JSON);
      if (arr.length) {
        const names = arr.map((it) => {
          const pid = typeof it === 'string' ? it : (it.productId || it.Product_ID || '');
          const found = allProducts.find((x) => x.Product_ID === pid);
          return found ? found.Name : pid;
        });
        bundleHtml = '<div class="gpn-alert gpn-mt-sm"><strong>Bundle Includes:</strong> ' + esc(names.join(' + ')) + '</div>';
      }
    }

    const storeOpen = ctx.isStoreOpen();
    const buyCtaHtml = isAffiliate
      ? '<a class="gpn-btn gpn-btn-primary" href="' + esc(p.Affiliate_URL || '#') + '" target="_blank" rel="noopener noreferrer sponsored">View on Partner Store &raquo;</a>'
      : (!storeOpen
        ? '<button type="button" class="gpn-btn" disabled>Store Temporarily Paused</button>'
        : '<button type="button" class="gpn-btn" id="mdlAddCart">+ Add to Cart</button>' +
          '<button type="button" class="gpn-btn gpn-btn-primary" id="mdlBuyNow">' +
            (Number(p.Final_Price) === 0 ? 'Get Free &raquo;' : 'Buy Now &raquo;') +
          '</button>');

    const body =
      '<img class="store-detail-cover" src="' + esc(safeProductCover(p.Image_URL)) + '" data-fallback-key="estore-default" alt="' + esc(p.Name) + '">' +
      '<div class="gpn-flex gpn-mb">' +
        productTypeBadge(pType) +
        '<span class="gpn-badge gpn-badge-gold">' + esc(p.Class || 'All Classes') + '</span>' +
        '<span class="gpn-badge gpn-badge-info">' + esc(p.Category || 'Item') + '</span>' +
        (Number(p.GPN_Star_Rating) > 0 ? '<span class="gpn-star-pill">&#9733; ' + esc(Number(p.GPN_Star_Rating).toFixed(1)) + ' GPN Pick</span>' : '') +
      '</div>' +
      (p.Teacher_Pick_Note ? '<div class="store-pick-note gpn-mb"><strong>Faculty Note:</strong> ' + esc(p.Teacher_Pick_Note) + '</div>' : '') +
      '<p class="gpn-mt-0 gpn-mb-sm">' + esc(p.Description || 'Curated study resource by Guided Path Noida.') + '</p>' +
      bundleHtml +
      '<div class="gpn-price-row gpn-mb">' +
        (isAffiliate
          ? '<span class="gpn-price-final gpn-text-md">External Partner Book / Tool</span>'
          : '<span class="gpn-price-final">' + (Number(p.Final_Price) === 0 ? 'FREE' : formatINR(p.Final_Price)) + '</span>' +
            (Number(p.Discount_Pct) > 0 ? '<span class="gpn-price-mrp">' + formatINR(p.Price) + '</span><span class="gpn-badge gpn-badge-ok">' + esc(p.Discount_Pct) + '% OFF</span>' : '')) +
      '</div>' +
      '<div class="gpn-flex">' +
        buyCtaHtml +
        '<button type="button" class="gpn-btn gpn-btn-sm" id="mdlShareLink">' +
          r2Icon(shareIco, 'icon-share', 'gpn-r2-ico-xs') +
          '<span>Copy Link</span>' +
        '</button>' +
      '</div>' +
      GPN.ui.contextualPolicyLinks(['privacy', 'refunds', 'exam-rules', 'disclaimer']);

    openModal(p.Name, body);
    const mdlBody = $('gpnModalBody');
    if (mdlBody) sweepBrokenImages(mdlBody);

    on('mdlShareLink', 'click', () => {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(shareUrl)
          .then(() => toast('Product link copied for WhatsApp sharing!', 'ok'))
          .catch(() => toast(shareUrl, 'info'));
      } else {
        toast(shareUrl, 'info');
      }
    });

    on('mdlAddCart', 'click', () => {
      GPN.cart.add(p, 1);
      if (typeof checkout.clearCoupon === 'function') checkout.clearCoupon();
      toast('Added to Cart!', 'ok');
    });

    on('mdlBuyNow', 'click', () => {
      closeModal(true);
      handleBuyNowProduct(p);
    });
  }

  /* ==========================================================================
   * 03. SMART DISCOVERY SHELVES, CATEGORY PILLS & SEARCHABLE CATALOG GRID
   * ========================================================================== */
  function renderShelves() {
    const allProducts = ctx.getProducts() || [];
    const user = ctx.getUser();
    const userClass = (user && user.className && user.className !== 'Parent / General')
      ? String(user.className)
      : '';

    const recWrap = $('shelfRecommended');
    if (recWrap) {
      const recItems = userClass ? allProducts.filter((p) => String(p.Class) === userClass) : [];
      if (recItems.length) {
        if ($('shelfRecTitle')) $('shelfRecTitle').textContent = 'Recommended for ' + userClass;
        const row = $('shelfRecRow');
        if (row) {
          row.innerHTML = recItems.slice(0, 8).map(renderProductCardHtml).join('');
          wireProductButtons(row);
        }
        recWrap.classList.remove('gpn-hidden');
      } else {
        recWrap.classList.add('gpn-hidden');
      }
    }

    const bestWrap = $('shelfBestSellers');
    if (bestWrap) {
      const bestItems = allProducts.filter((p) => p.Is_Best_Seller);
      if (bestItems.length) {
        const row = $('shelfBestRow');
        if (row) {
          row.innerHTML = bestItems.slice(0, 8).map(renderProductCardHtml).join('');
          wireProductButtons(row);
        }
        bestWrap.classList.remove('gpn-hidden');
      } else {
        bestWrap.classList.add('gpn-hidden');
      }
    }

    const newWrap = $('shelfNewLaunch');
    if (newWrap) {
      const newItems = allProducts.filter((p) => p.Is_New_Launch);
      if (newItems.length) {
        const row = $('shelfNewRow');
        if (row) {
          row.innerHTML = newItems.slice(0, 8).map(renderProductCardHtml).join('');
          wireProductButtons(row);
        }
        newWrap.classList.remove('gpn-hidden');
      } else {
        newWrap.classList.add('gpn-hidden');
      }
    }
  }

  function renderCategoryPills() {
    const GPN = getGpn();
    const { esc } = GPN.ui;
    const wrap = $('storeCatPills');
    if (!wrap) return;

    const allCategories = ctx.getCategories() || [];
    const allProducts = ctx.getProducts() || [];
    const names = [{ key: 'ALL', label: 'All Categories' }];
    const seen = new Set(['ALL']);

    allCategories.forEach((c) => {
      const nm = String(c.Name || '').trim();
      if (nm && !seen.has(nm.toUpperCase())) {
        seen.add(nm.toUpperCase());
        names.push({ key: nm.toUpperCase(), label: nm });
      }
    });

    allProducts.forEach((p) => {
      const nm = String(p.Category || '').trim();
      if (nm && !seen.has(nm.toUpperCase())) {
        seen.add(nm.toUpperCase());
        names.push({ key: nm.toUpperCase(), label: nm });
      }
    });

    wrap.innerHTML = names.map((c) => (
      '<button type="button" class="gpn-cat-btn' + (selectedCategory === c.key ? ' active' : '') + '" data-cat="' + esc(c.key) + '" role="tab" aria-selected="' + (selectedCategory === c.key ? 'true' : 'false') + '">' +
        esc(c.label) +
      '</button>'
    )).join('');

    wrap.querySelectorAll('.gpn-cat-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedCategory = btn.dataset.cat;
        renderCategoryPills();
        renderCatalogGrid();
      });
    });
  }

  function renderCatalogGrid() {
    const GPN = getGpn();
    const allProducts = ctx.getProducts() || [];
    const q = String(($('storeSearch') && $('storeSearch').value) || '').trim().toLowerCase();
    const cls = String(($('storeClassFilter') && $('storeClassFilter').value) || 'ALL');
    const ptype = String(($('storeTypeFilter') && $('storeTypeFilter').value) || 'ALL');

    const filtered = allProducts.filter((p) => {
      if (selectedCategory !== 'ALL' && String(p.Category || '').trim().toUpperCase() !== selectedCategory) return false;
      if (cls !== 'ALL' && String(p.Class || '') !== cls) return false;
      if (ptype !== 'ALL' && String(p.Product_Type || 'DIGITAL').toUpperCase() !== ptype) return false;
      if (q) {
        const hay = [p.Name, p.Description, p.Class, p.Category, p.Tag, p.Teacher_Pick_Note].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if ($('catalogCount')) $('catalogCount').textContent = filtered.length + ' item(s)';
    const grid = $('storeGrid');
    if (!grid) return;

    if (!filtered.length) {
      grid.innerHTML = '<div class="store-grid-empty">' + GPN.ui.empty('No products match your filter right now.') + '</div>';
      return;
    }

    grid.innerHTML = filtered.map(renderProductCardHtml).join('');
    wireProductButtons(grid);
  }

  function init(options) {
    ctx = Object.assign({}, ctx, options || {});
  }

  global.GPN_ESTORE_CATALOG = {
    init,
    renderShelves,
    renderCategoryPills,
    renderCatalogGrid,
    openProductDetailModal,
    handleBuyNowProduct
  };
})(window);
