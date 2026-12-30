/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-admin-overview.js
 * Role: Admin Overview Main Controller & Executive/Finance
 * Companions:
 * - modules/mod-admin-overview-maint.js    (window.GPN_ADMIN_OVERVIEW_MAINT)
 * - modules/mod-admin-overview-pdf.js      (window.GPN_ADMIN_OVERVIEW_PDF)
 * - modules/mod-admin-overview-settings.js (window.GPN_ADMIN_OVERVIEW_SETTINGS)
 * Chat B Fixes Applied:
 * - Instant scroll-to-top on Admin sub-tab switches (Executive, PDF Hub,
 *   Settings, Errors, Maintenance)
 * - Formats SUPER_ADMIN -> Super Admin on faculty load cards
 * - Preserved all Wave 2 fixes: live PostgreSQL stack copy, 4 honest button
 *   variants only, zero gold borders/orange ledges
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes.
 * ============================================================================ */

(function (global) {
  'use strict';

  const {
    esc, formatINR, todayISTStr, classOptionsHtml,
    toast, printPureWhitePdf, empty, skeletonCards
  } = GPN.ui;

  /* ==========================================================================
   * 01. DEFENSIVE COMPANION LOADER
   * ========================================================================== */
  const _companionPromises = Object.create(null);

  function loadCompanionScript(relPath) {
    if (_companionPromises[relPath]) return _companionPromises[relPath];
    let p;
    if (global.GPN_BOOT && typeof global.GPN_BOOT.loadScript === 'function') {
      p = global.GPN_BOOT.loadScript(relPath);
    } else {
      p = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        const ver = (global.GPN && global.GPN.VERSION) || '2026.6.1';
        const base = (global.GPN && typeof global.GPN.resolveAsset === 'function')
          ? global.GPN.resolveAsset(relPath)
          : ('./' + relPath);
        s.src = base + '?v=' + encodeURIComponent(ver);
        s.async = false;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error('Could not load ' + relPath));
        (document.head || document.documentElement).appendChild(s);
      });
    }
    _companionPromises[relPath] = p.catch((err) => {
      delete _companionPromises[relPath];
      throw err;
    });
    return _companionPromises[relPath];
  }

  async function ensureOverviewCompanions(tabKey) {
    if (!global.GPN_ADMIN_OVERVIEW_MAINT) {
      await loadCompanionScript('modules/mod-admin-overview-maint.js');
    }
    if ((tabKey === 'pdfhub' || tabKey === 'logs') && !global.GPN_ADMIN_OVERVIEW_PDF) {
      await loadCompanionScript('modules/mod-admin-overview-pdf.js');
    }
    if (tabKey === 'settings' && !global.GPN_ADMIN_OVERVIEW_SETTINGS) {
      await loadCompanionScript('modules/mod-admin-overview-settings.js');
    }
    return {
      MAINT: global.GPN_ADMIN_OVERVIEW_MAINT || null,
      PDF: global.GPN_ADMIN_OVERVIEW_PDF || null,
      SETTINGS: global.GPN_ADMIN_OVERVIEW_SETTINGS || null
    };
  }

  function svgIco(name, cls) {
    const M = global.GPN_ADMIN_OVERVIEW_MAINT;
    return (M && typeof M.svgIco === 'function') ? M.svgIco(name, cls) : '';
  }

  function formatRoleLabel(roleRaw) {
    const raw = String(roleRaw || '').trim();
    if (!raw) return '';
    const u = raw.toUpperCase();
    if (u === 'SUPER_ADMIN') return 'Super Admin';
    if (GPN.ui && typeof GPN.ui.humanLabel === 'function') {
      return GPN.ui.humanLabel(raw);
    }
    return raw.toLowerCase().replace(/_/g, ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase());
  }

  function scrollAdminTopInstant() {
    try {
      const main = document.getElementById('adminMain') || document.querySelector('main');
      if (main && typeof main.scrollTo === 'function') {
        main.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
      global.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    } catch (e) {}
  }

  function openMod(modId) {
    if (typeof global.GPN_ADMIN_OPEN_MODULE === 'function') {
      global.GPN_ADMIN_OPEN_MODULE(modId);
    }
  }

  function downloadCsv(filename, headers, rows) {
    const clean = (v) => {
      const s = String(v == null ? '' : v).replace(/"/g, '""');
      return /[",\n\r]/.test(s) ? '"' + s + '"' : s;
    };
    const lines = [headers.map(clean).join(',')].concat(
      rows.map((r) => r.map(clean).join(','))
    );
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 300);
  }

  /* ==========================================================================
   * 02. MODULE ENTRY POINT & TAB ROUTER
   * ========================================================================== */
  async function render(container, user) {
    const isSuper = Boolean(user && user.role === 'SUPER_ADMIN');
    let activeTab = 'overview';

    try {
      await ensureOverviewCompanions('overview');
    } catch (err) {
      container.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc((err && err.message) || 'Could not load Overview helper.') + '</div>';
      return;
    }

    container.innerHTML =
      '<div class="gpn-tabs">' +
        '<button type="button" class="gpn-tab-btn active" data-tab="overview">' + svgIco('chart') + '<span>Executive &amp; Finance</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="pdfhub">' + svgIco('print') + '<span>Pure-White PDF Hub</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="settings">' + svgIco('settings') + '<span>Settings &amp; Staff</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="logs">' + svgIco('clipboard') + '<span>Errors &amp; Activity</span></button>' +
        (isSuper ? '<button type="button" class="gpn-tab-btn" data-tab="maint">' + svgIco('wrench') + '<span>Maintenance (T0001)</span></button>' : '') +
      '</div>' +
      '<div id="ovBody">' + skeletonCards(3) + '</div>';

    const bodyEl = container.querySelector('#ovBody');

    container.querySelectorAll('.gpn-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        scrollAdminTopInstant();
        loadTab();
      });
    });

    async function loadTab() {
      if (activeTab === 'overview') return renderExecutiveAndFinance(bodyEl, isSuper);

      bodyEl.innerHTML = skeletonCards(2);
      try {
        const { MAINT, PDF, SETTINGS } = await ensureOverviewCompanions(activeTab);
        if (activeTab === 'maint' && isSuper) {
          if (!MAINT || typeof MAINT.renderMaintenance !== 'function') throw new Error('Maintenance companion unavailable.');
          return MAINT.renderMaintenance(bodyEl);
        }
        if (activeTab === 'settings') {
          if (!SETTINGS || typeof SETTINGS.renderSettingsAndStaff !== 'function') throw new Error('Settings companion unavailable.');
          return SETTINGS.renderSettingsAndStaff(bodyEl, isSuper);
        }
        if (activeTab === 'pdfhub') {
          if (!PDF || typeof PDF.renderPdfHub !== 'function') throw new Error('PDF Hub companion unavailable.');
          return PDF.renderPdfHub(bodyEl);
        }
        if (activeTab === 'logs') {
          if (!PDF || typeof PDF.renderErrorsAndActivity !== 'function') throw new Error('Logs companion unavailable.');
          return PDF.renderErrorsAndActivity(bodyEl, isSuper);
        }
      } catch (err) {
        bodyEl.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc((err && err.message) || 'Could not load tab.') + '</div>';
      }
    }

    loadTab();
  }

  /* ==========================================================================
   * 03. TAB 1: EXECUTIVE OVERVIEW + SINGLE-FETCH FINANCIAL CONSOLE
   * ========================================================================== */
  async function renderExecutiveAndFinance(el, isSuper) {
    el.innerHTML = skeletonCards(4);

    const [ovRes, finRes, discRes] = await Promise.all([
      GPN.api('master.overview'),
      GPN.api('reports.financialConsole', { sessionLabel: 'ALL' }),
      GPN.api('discussions.admin.kpis', {}, { silentAuthRedirect: true })
    ]);

    if (!ovRes.ok) {
      el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(ovRes.error || 'Could not load overview.') + '</div>';
      return;
    }

    const d = ovRes.data || {};
    const fc = (finRes.ok && finRes.data) ? finRes.data : { totals: {}, admins: [], batches: [], feeCycles: [], estoreOrders: [], walletCredits: [] };
    const dk = (discRes.ok && discRes.data && discRes.data.kpis) ? discRes.data.kpis : {};
    const pendingComments = Number(dk.pending || 0);
    const activeAdmins = Array.isArray(d.admins) && d.admins.length ? d.admins : (fc.admins || []);
    const byT = d.byTeacher || {};

    const alertChips = [];
    if (d.pendingApprovals > 0) {
      alertChips.push('<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnJumpPending">' + svgIco('clock', 'gpn-svg-ico-xs') + '<span>' + esc(d.pendingApprovals) + ' Online Self-Reg Pending</span></button>');
    }
    if (d.reactivationRequests > 0) {
      alertChips.push('<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnJumpReact">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>' + esc(d.reactivationRequests) + ' Reactivation Request(s)</span></button>');
    }
    if (pendingComments > 0) {
      alertChips.push('<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnJumpDisc">' + svgIco('message', 'gpn-svg-ico-xs') + '<span>' + esc(pendingComments) + ' Pending Student Comments</span></button>');
    }

    el.innerHTML =
      '<div class="gpn-alert ' + (d.launchEnabled ? 'gpn-alert-ok' : 'gpn-alert-warn') + ' gpn-between">' +
        '<div><strong>Guided Path Noida</strong> &middot; Session <strong>' + esc(d.session || '2026-27') + '</strong> &middot; Automation Status: ' +
          (d.launchEnabled ? '<span class="gpn-badge gpn-badge-ok">LIVE</span> Live WhatsApp/Email Active' : '<span class="gpn-badge gpn-badge-warn">DRAFT</span> Safe Pre-Launch Staging Mode') +
        '</div>' +
        '<button type="button" class="gpn-btn gpn-btn-sm" id="btnOvRefresh">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
      '</div>' +

      (alertChips.length ? '<div class="gpn-flex gpn-mb">' + alertChips.join('') + '</div>' : '') +

      '<div class="gpn-grid gpn-grid-4 gpn-mb">' +
        '<button type="button" class="gpn-kpi gpn-ta-left" data-jump="admin-students">' +
          '<div class="gpn-kpi-label">Active Students</div>' +
          '<div class="gpn-kpi-value">' + esc(d.activeStudents || 0) + '</div>' +
          '<div class="gpn-kpi-sub">Offline: ' + esc(d.offlineActive || 0) + ' &middot; Online: ' + esc(d.onlineActive || 0) + '</div>' +
        '</button>' +

        '<button type="button" class="gpn-kpi gpn-ta-left" data-jump="admin-fees">' +
          '<div class="gpn-kpi-label">GPN Center Fees</div>' +
          '<div class="gpn-kpi-value">' + formatINR((d.fees && d.fees.paidTotal) || 0) + '</div>' +
          '<div class="gpn-kpi-sub">Pending: ' + formatINR((d.fees && d.fees.pendingTotal) || 0) + ' &middot; Overdue: ' + esc((d.fees && d.fees.overdueCycles) || 0) + '</div>' +
        '</button>' +

        '<button type="button" class="gpn-kpi gpn-ta-left" data-jump="admin-estore-promos">' +
          '<div class="gpn-kpi-label">E-Store &amp; Customers</div>' +
          '<div class="gpn-kpi-value">' + formatINR((fc.totals && fc.totals.estoreSales) || 0) + '</div>' +
          '<div class="gpn-kpi-sub">Customers: ' + esc(d.customersCount || 0) + ' &middot; Contacts: ' + esc(d.contactsCount || 0) + '</div>' +
        '</button>' +

        '<button type="button" class="gpn-kpi gpn-ta-left" data-jump="admin-discussions">' +
          '<div class="gpn-kpi-label">Discussions &amp; Alerts</div>' +
          '<div class="gpn-kpi-value">' + esc(pendingComments) + '</div>' +
          '<div class="gpn-kpi-sub">Pending Comments &middot; Open Errors: ' + esc(d.openErrors || 0) + '</div>' +
        '</button>' +
      '</div>' +

      '<div class="gpn-card gpn-mb">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + svgIco('users') + '<span>Active Faculty Student Load</span></h3>' +
          '<span class="gpn-muted">Live from PostgreSQL gpn_central</span>' +
        '</div>' +
        '<div class="gpn-grid gpn-grid-3">' +
          activeAdmins.map((a) => {
            const roleTxt = formatRoleLabel(a.Role);
            const subLine = [roleTxt, a.Full_Name || a.Email || ''].filter(Boolean).join(' \u00B7 ');
            return (
              '<div class="gpn-kpi">' +
                '<div class="gpn-kpi-label">' + esc(a.Display_Name) + ' (' + esc(a.Admin_ID) + ')</div>' +
                '<div class="gpn-kpi-value">' + esc(byT[a.Admin_ID] || 0) + '</div>' +
                '<div class="gpn-kpi-sub">' + esc(subLine) + '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
      '</div>' +

      '<div class="gpn-card is-spotlight">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + svgIco('rupee') + '<span>Financial Overview Console (Tax-Ready Slicing)</span></h3>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="btnFinCsv">' + svgIco('download', 'gpn-svg-ico-xs') + '<span>Export CSV</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnFinPrint">' + svgIco('print', 'gpn-svg-ico-xs') + '<span>Pure-White Print</span></button>' +
          '</div>' +
        '</div>' +
        '<p class="gpn-muted gpn-mt-0">Instant zero-lag slicing across GPN Center Fees, E-Store Sales, and Exam Wallet Credits from Contabo VPS API.</p>' +

        '<div class="gpn-filter-bar gpn-mb">' +
          '<select class="gpn-select" id="finTeacher"><option value="ALL">All Faculty</option>' +
            activeAdmins.map((a) => '<option value="' + esc(a.Admin_ID) + '">' + esc(a.Display_Name) + ' (' + esc(a.Admin_ID) + ')</option>').join('') +
          '</select>' +
          '<select class="gpn-select" id="finClass">' + classOptionsHtml('ALL', { includeAll: true }) + '</select>' +
          '<select class="gpn-select" id="finBatch"><option value="ALL">All Batches</option>' +
            (fc.batches || []).map((b) => '<option value="' + esc(b.Batch_Name) + '">' + esc(b.Batch_Name) + '</option>').join('') +
          '</select>' +
          '<select class="gpn-select" id="finSource">' +
            '<option value="ALL">All Sources / Modes</option>' +
            '<option value="RAZORPAY">Online / Razorpay</option>' +
            '<option value="MANUAL">Manual / Cash / UPI</option>' +
          '</select>' +
          '<select class="gpn-select" id="finSession"><option value="ALL">All Sessions</option></select>' +
        '</div>' +

        '<div id="finSliceOutput"></div>' +
      '</div>';

    const sessSet = new Set([d.session || '2026-27']);
    (fc.feeCycles || []).forEach((x) => { if (x.Session_Label) sessSet.add(String(x.Session_Label)); });
    (fc.estoreOrders || []).forEach((x) => { if (x.Session_Label) sessSet.add(String(x.Session_Label)); });
    (fc.walletCredits || []).forEach((x) => { if (x.Session_Label) sessSet.add(String(x.Session_Label)); });
    const sessSel = el.querySelector('#finSession');
    Array.from(sessSet).sort().reverse().forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s;
      opt.textContent = s;
      sessSel.appendChild(opt);
    });

    el.querySelector('#btnOvRefresh').addEventListener('click', () => renderExecutiveAndFinance(el, isSuper));
    el.querySelectorAll('[data-jump]').forEach((card) => {
      card.addEventListener('click', () => openMod(card.dataset.jump));
    });
    const jPend = el.querySelector('#btnJumpPending');
    if (jPend) jPend.addEventListener('click', () => openMod('admin-online'));
    const jReact = el.querySelector('#btnJumpReact');
    if (jReact) jReact.addEventListener('click', () => openMod('admin-online'));
    const jDisc = el.querySelector('#btnJumpDisc');
    if (jDisc) jDisc.addEventListener('click', () => openMod('admin-discussions'));

    let lastSliced = { rows: [], feePaid: 0, feePending: 0, estorePaid: 0, walletPaid: 0, grandTotal: 0, feeCount: 0, orderCount: 0, walletCount: 0 };

    function computeSlice() {
      const tF = el.querySelector('#finTeacher').value;
      const cF = el.querySelector('#finClass').value;
      const bF = el.querySelector('#finBatch').value;
      const srcF = el.querySelector('#finSource').value;
      const sF = el.querySelector('#finSession').value;

      function matchSource(method, source) {
        if (srcF === 'ALL') return true;
        const comb = (String(method || '') + ' ' + String(source || '')).toUpperCase();
        const isRzp = comb.includes('RAZORPAY') || comb.includes('AUTO');
        return srcF === 'RAZORPAY' ? isRzp : !isRzp;
      }

      const fees = (fc.feeCycles || []).filter((r) => {
        if (tF !== 'ALL' && String(r.Teacher_ID) !== tF) return false;
        if (cF !== 'ALL' && String(r.Class) !== cF) return false;
        if (bF !== 'ALL' && String(r.Batch_Name) !== bF) return false;
        if (sF !== 'ALL' && r.Session_Label && String(r.Session_Label) !== sF) return false;
        if (r.Payment_Status === 'PAID' && !matchSource(r.Payment_Method, r.Payment_Source)) return false;
        return true;
      });

      const orders = (fc.estoreOrders || []).filter((r) => {
        if (tF !== 'ALL' && String(r.Teacher_ID) !== tF) return false;
        if (cF !== 'ALL' && String(r.Class) !== cF) return false;
        if (sF !== 'ALL' && r.Session_Label && String(r.Session_Label) !== sF) return false;
        if (!matchSource(r.Method, r.Order_Source)) return false;
        return true;
      });

      const wallets = (fc.walletCredits || []).filter((r) => {
        if (tF !== 'ALL' && String(r.Teacher_ID) !== tF) return false;
        if (cF !== 'ALL' && String(r.Class) !== cF) return false;
        if (sF !== 'ALL' && r.Session_Label && String(r.Session_Label) !== sF) return false;
        if (!matchSource(r.Method, r.Type)) return false;
        return true;
      });

      let feePaid = 0;
      let feePending = 0;
      const byClass = {};
      const bump = (cls, key, val) => {
        const k = cls || 'General / Unassigned';
        if (!byClass[k]) byClass[k] = { cls: k, fees: 0, estore: 0, wallet: 0 };
        byClass[k][key] += Number(val || 0);
      };

      fees.forEach((f) => {
        if (f.Payment_Status === 'PAID') {
          const amt = Number(f.Paid_Amount || f.Cycle_Fee || 0);
          feePaid += amt;
          bump(f.Class, 'fees', amt);
        } else if (f.Payment_Status === 'UNPAID' || f.Payment_Status === 'OVERDUE') {
          feePending += Number(f.Cycle_Fee || 0);
        }
      });

      let estorePaid = 0;
      orders.forEach((o) => {
        const amt = Number(o.Amount_Paid || 0);
        estorePaid += amt;
        bump(o.Class, 'estore', amt);
      });

      let walletPaid = 0;
      wallets.forEach((w) => {
        const amt = Number(w.Amount || 0);
        walletPaid += amt;
        bump(w.Class, 'wallet', amt);
      });

      const grandTotal = feePaid + estorePaid + walletPaid;
      const breakdownRows = Object.values(byClass).sort((a, b) => (b.fees + b.estore + b.wallet) - (a.fees + a.estore + a.wallet));
      lastSliced = {
        rows: breakdownRows,
        feePaid,
        feePending,
        estorePaid,
        walletPaid,
        grandTotal,
        feeCount: fees.filter((x) => x.Payment_Status === 'PAID').length,
        orderCount: orders.length,
        walletCount: wallets.length
      };

      el.querySelector('#finSliceOutput').innerHTML =
        '<div class="gpn-grid gpn-grid-4 gpn-mb">' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">GPN Center Fees Paid</div><div class="gpn-kpi-value gpn-text-ok">' + formatINR(feePaid) + '</div><div class="gpn-kpi-sub">Pending: ' + formatINR(feePending) + '</div></div>' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">E-Store Paid Sales</div><div class="gpn-kpi-value gpn-text-cyan">' + formatINR(estorePaid) + '</div><div class="gpn-kpi-sub">' + orders.length + ' paid order(s)</div></div>' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Exam Wallet Credits</div><div class="gpn-kpi-value">' + formatINR(walletPaid) + '</div><div class="gpn-kpi-sub">' + wallets.length + ' credit(s)</div></div>' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Grand Total Collected</div><div class="gpn-kpi-value gpn-text-gold">' + formatINR(grandTotal) + '</div><div class="gpn-kpi-sub">Isolated Tax Summary</div></div>' +
        '</div>' +
        '<div class="gpn-table-wrap">' +
          '<table class="gpn-table"><thead><tr><th>Class / Segment</th><th>GPN Center Fees</th><th>E-Store Sales</th><th>Exam Wallet</th><th>Total Collected</th></tr></thead><tbody>' +
          (breakdownRows.length
            ? breakdownRows.map((r) =>
                '<tr><td><strong>' + esc(r.cls) + '</strong></td><td>' + formatINR(r.fees) + '</td><td>' + formatINR(r.estore) + '</td><td>' + formatINR(r.wallet) + '</td><td><strong>' + formatINR(r.fees + r.estore + r.wallet) + '</strong></td></tr>'
              ).join('')
            : '<tr><td colspan="5">' + empty('No financial records match the selected slice.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>';
    }

    ['finTeacher', 'finClass', 'finBatch', 'finSource', 'finSession'].forEach((id) => {
      el.querySelector('#' + id).addEventListener('change', computeSlice);
    });
    computeSlice();

    el.querySelector('#btnFinCsv').addEventListener('click', () => {
      downloadCsv(
        'GPN_Financial_Summary_' + todayISTStr() + '.csv',
        ['Class / Segment', 'GPN Center Fees (INR)', 'E-Store Sales (INR)', 'Exam Wallet Credits (INR)', 'Total Collected (INR)'],
        lastSliced.rows.map((r) => [r.cls, r.fees, r.estore, r.wallet, r.fees + r.estore + r.wallet])
      );
      toast('Financial CSV exported.', 'ok');
    });

    el.querySelector('#btnFinPrint').addEventListener('click', () => {
      const M = global.GPN_ADMIN_OVERVIEW_MAINT || {};
      const logoUrl = typeof M.getPrintLogo === 'function'
        ? M.getPrintLogo()
        : ((GPN.URLS && (GPN.URLS.INSTITUTE_LOGO || GPN.URLS.LOGO)) || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg');
      const html =
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(logoUrl) + '" alt="Guided Path Noida">' +
          '<div><h2>Guided Path Noida — Financial &amp; Tax Summary</h2>' +
          '<div class="meta">Generated (IST): ' + esc(todayISTStr()) + ' &middot; Teacher: ' + esc(el.querySelector('#finTeacher').value) + ' &middot; Class: ' + esc(el.querySelector('#finClass').value) + ' &middot; Source: ' + esc(el.querySelector('#finSource').value) + '</div></div></div></div>' +
        '<div class="box"><table><thead><tr><th>Revenue Stream</th><th>Collected (INR)</th><th>Notes</th></tr></thead><tbody>' +
          '<tr><td>GPN Center Fees</td><td><strong>' + formatINR(lastSliced.feePaid) + '</strong></td><td>' + lastSliced.feeCount + ' paid cycles &middot; Pending: ' + formatINR(lastSliced.feePending) + '</td></tr>' +
          '<tr><td>GPN Study E-Store</td><td><strong>' + formatINR(lastSliced.estorePaid) + '</strong></td><td>' + lastSliced.orderCount + ' paid orders</td></tr>' +
          '<tr><td>Online Exam Wallet Credits</td><td><strong>' + formatINR(lastSliced.walletPaid) + '</strong></td><td>' + lastSliced.walletCount + ' wallet credits</td></tr>' +
          '<tr><th>Grand Total</th><th>' + formatINR(lastSliced.grandTotal) + '</th><th>Isolated Multi-Stream Total</th></tr>' +
        '</tbody></table></div>' +
        '<div class="box"><h3>Class-Wise Collection Breakdown</h3><table><thead><tr><th>Class</th><th>Center Fees</th><th>E-Store</th><th>Wallet</th><th>Total</th></tr></thead><tbody>' +
          lastSliced.rows.map((r) => '<tr><td>' + esc(r.cls) + '</td><td>' + formatINR(r.fees) + '</td><td>' + formatINR(r.estore) + '</td><td>' + formatINR(r.wallet) + '</td><td><strong>' + formatINR(r.fees + r.estore + r.wallet) + '</strong></td></tr>').join('') +
        '</tbody></table></div>';
      printPureWhitePdf('GPN Financial Summary — ' + todayISTStr(), html, { extraCss: M.PRINT_PORTRAIT_CSS || '' });
    });
  }

  global.GPN_MODULES = global.GPN_MODULES || {};
  global.GPN_MODULES['admin-overview'] = { render };
})(window);
