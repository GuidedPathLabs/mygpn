/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-admin-overview-maint.js
 * Role: Maintenance & Shared Helpers Companion for admin-overview
 * - Shared Option A 2px-Stroke SVG Icon Helper & Print Utilities
 * - Tab 5: Super-Admin (T0001) Contabo VPS API & PostgreSQL gpn_central
 *   Diagnostics, Cloudflare D1 / R2 Hygiene Cleaners, Cloudflare R2
 *   Encrypted Vault Backups & Restore, Session Rollover (IST date pickers),
 *   and Pre-Launch Factory Reset
 * Chat B Fixes Applied:
 * - Fixed double-escaped &amp; in Diagnostics empty state text ("Worker & R2 health.")
 * - Fixed clipped last digit on Session Rollover Start/End Date inputs
 *   (e.g. 31-Mar-2028) by giving each date-picker field full card width
 * - Live Office Hours getter wired to GPN.ui.getOfficeHours()
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes,
 * 4 honest button variants only (.gpn-btn / -primary / -ok / -danger).
 * Exposes: window.GPN_ADMIN_OVERVIEW_MAINT
 * ============================================================================ */

(function (global) {
  'use strict';

  const {
    esc, formatDateIST, toast, confirm: confirmDialog, loading, empty
  } = GPN.ui;

  const U = GPN.URLS || {};
  const FALLBACK_OFFICE_HOURS = 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM';
  const PRINT_PORTRAIT_CSS =
    '@page{size:A4 portrait;margin:11mm;}' +
    'table{width:100%;border-collapse:collapse;table-layout:fixed;}' +
    'th,td{word-wrap:break-word;overflow-wrap:break-word;}' +
    '.doc-right{text-align:right;font-size:11px;}' +
    '.doc-hi-note{margin:0;font-size:12px;}';

  function getOfficeHours(lang) {
    if (GPN.ui && typeof GPN.ui.getOfficeHours === 'function') {
      return GPN.ui.getOfficeHours(lang || 'en');
    }
    return GPN.OFFICE_HOURS || FALLBACK_OFFICE_HOURS;
  }

  function getPrintLogo(brandLogo) {
    return brandLogo || U.INSTITUTE_LOGO || U.LOGO || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg';
  }

  function fmtDateSafe(val) {
    if (!val || val === '-') return '-';
    if (typeof formatDateIST === 'function') {
      const f = formatDateIST(val);
      if (f) return f;
    }
    return String(val);
  }

  /* ==========================================================================
   * 01. OPTION A CRISP 2px-STROKE INLINE SVG ICONS
   * ========================================================================== */
  const SVG_PATHS = {
    chart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    print: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    clipboard: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    key: '<path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    archive: '<polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    rupee: '<path d="M6 3h12M6 8h12M6 13l8.5 8M6 13h3a4.5 4.5 0 0 0 0-9"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>'
  };

  function svgIco(name, cls) {
    const p = SVG_PATHS[name] || SVG_PATHS.activity;
    return '<svg class="gpn-svg-ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  /* ==========================================================================
   * 02. DIAGNOSTICS RENDERER
   * ========================================================================== */
  function renderDiagnosticsResult(c) {
    const badge = (ok, yesLbl, noLbl) => ok
      ? '<span class="gpn-badge gpn-badge-ok">' + esc(yesLbl || 'OK') + '</span>'
      : '<span class="gpn-badge gpn-badge-err">' + esc(noLbl || 'FAIL') + '</span>';

    const sections = [];

    const workers = c.workers && typeof c.workers === 'object' ? Object.keys(c.workers) : [];
    const extServices = Array.isArray(c.externalServices) ? c.externalServices : [];
    if (workers.length || extServices.length) {
      const workerRows = workers.map((wk) => {
        const info = c.workers[wk] || {};
        const ok = Boolean(info.ok && info.online !== false);
        const label = wk === 'secureDl' ? 'Private R2 Signer (secure-dl)' : (wk === 'discussions' ? 'Discussions D1 API (comments)' : wk);
        return '<div class="gpn-between gpn-text-sm gpn-mb-xs"><span>' + esc(label) + (info.status ? ' (HTTP ' + esc(info.status) + ')' : '') + '</span>' + badge(ok, 'ONLINE', 'OFFLINE') + '</div>';
      }).concat(extServices.map((x) =>
        '<div class="gpn-between gpn-text-sm gpn-mb-xs"><span>' + esc(x.name || 'Edge Service') + '</span>' + badge(Boolean(x.ok)) + '</div>'
      ));
      sections.push('<div class="gpn-card gpn-p-sm gpn-m-0"><strong>Cloudflare Workers &amp; Edge</strong><div class="gpn-mt-sm">' + workerRows.join('') + '</div></div>');
    }

    const r2h = c.r2Hygiene && typeof c.r2Hygiene === 'object' ? c.r2Hygiene : null;
    const dbTables = Array.isArray(c.tables) ? c.tables : (Array.isArray(c.spreadsheets) ? c.spreadsheets : []);
    const infraRows = [];
    if (c.db || c.database) {
      const dbOk = typeof c.db === 'string' ? c.db === 'connected' : Boolean((c.db && c.db.ok !== false) || c.database);
      infraRows.push('<div class="gpn-between gpn-text-sm gpn-mb-xs"><span>PostgreSQL 16 (gpn_central)</span>' + badge(dbOk, 'CONNECTED', 'CHECK') + '</div>');
    }
    if (r2h) {
      const sfBad = Array.isArray(r2h.malformedStudyFiles) ? r2h.malformedStudyFiles.length : 0;
      const omBad = Array.isArray(r2h.malformedOnlineMaterials) ? r2h.malformedOnlineMaterials.length : 0;
      const prBad = Array.isArray(r2h.malformedProducts) ? r2h.malformedProducts.length : 0;
      infraRows.push('<div class="gpn-between gpn-text-sm gpn-mb-xs"><span>Cloudflare R2 Path Hygiene (Study / Material / Store)</span>' + badge(Boolean(r2h.clean), 'CLEAN', (sfBad + omBad + prBad) + ' ISSUE(S)') + '</div>');
    }
    dbTables.forEach((s) => {
      infraRows.push('<div class="gpn-between gpn-text-sm gpn-mb-xs"><span>' + esc(s.key || s.name || 'PostgreSQL Table') + (s.rows != null ? ' (' + esc(s.rows) + ' rows)' : '') + '</span>' + badge(Boolean(s.ok)) + '</div>');
    });
    if (infraRows.length) {
      sections.push('<div class="gpn-card gpn-p-sm gpn-m-0"><strong>PostgreSQL gpn_central &amp; R2 Health</strong><div class="gpn-mt-sm">' + infraRows.join('') + '</div></div>');
    }

    let envList = [];
    if (c.env && typeof c.env === 'object' && !Array.isArray(c.env)) {
      envList = Object.keys(c.env).map((k) => ({ key: k, set: Boolean(c.env[k]) }));
    } else if (Array.isArray(c.scriptProperties)) {
      envList = c.scriptProperties.map((p) => ({ key: p.key, set: Boolean(p.set) }));
    }

    const envHtml = envList.length
      ? '<details class="gpn-mt-sm" open><summary class="gpn-text-sm gpn-text-cyan gpn-fw-700">Contabo VPS API .env Integration Keys (' + envList.filter((p) => p.set).length + '/' + envList.length + ' configured)</summary>' +
        '<div class="gpn-flex gpn-mt-sm">' +
        envList.map((p) => '<span class="gpn-badge ' + (p.set ? 'gpn-badge-ok' : 'gpn-badge-warn') + '">' + esc(p.key) + '</span>').join('') +
        '</div></details>'
      : '';

    if (!sections.length && !envHtml) {
      return '<div class="gpn-alert gpn-alert-ok gpn-text-sm gpn-m-0"><strong>Diagnostics OK:</strong> ' + esc(JSON.stringify(c)) + '</div>';
    }

    return (
      '<div class="gpn-grid gpn-grid-2">' + sections.join('') + '</div>' +
      envHtml +
      (c.error ? '<div class="gpn-alert gpn-alert-err gpn-mt-sm gpn-mb-0">' + esc(c.error) + '</div>' : '')
    );
  }

  /* ==========================================================================
   * 03. TAB 5: SUPER-ADMIN (T0001) CONTABO VPS & POSTGRESQL MAINTENANCE CONSOLE
   * ========================================================================== */
  async function renderMaintenance(el) {
    el.innerHTML =
      '<div class="gpn-card is-spotlight gpn-mb">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + svgIco('activity') + '<span>Contabo VPS API &amp; PostgreSQL Diagnostics</span></h3>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnRunDiag">' + svgIco('activity', 'gpn-svg-ico-xs') + '<span>Run Diagnostics</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="btnRunSync">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Verify DB &amp; Sync</span></button>' +
          '</div>' +
        '</div>' +
        '<p class="gpn-muted gpn-mt-0">Verifies Contabo VPS API, PostgreSQL 16 (<code>gpn_central</code>), root-only <code>.env</code> integration keys, Cloudflare Workers (<code>secure-dl</code> &amp; <code>comments</code>/D1), Cloudflare R2 path hygiene, and VPS PostgreSQL <code>webhook_log</code> / <code>n8n</code> bridge.</p>' +
        '<div id="diagResultWrap">' + empty('Click "Run Diagnostics" to inspect live Contabo VPS API, PostgreSQL gpn_central, Worker & R2 health.') + '</div>' +
      '</div>' +

      '<div class="gpn-grid gpn-grid-2 gpn-mb">' +

        '<div class="gpn-card">' +
          '<h4 class="gpn-card-title gpn-mb-sm">' + svgIco('shield') + '<span>Cloudflare D1 SQL &amp; R2 Hygiene Cleaners</span></h4>' +
          '<p class="gpn-muted gpn-mt-0">Safe edge maintenance across Cloudflare D1 discussions and Cloudflare R2 object keys.</p>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="btnD1Rate">Clear Expired Rate-Limits</button>' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="btnD1Spam">Delete Spam &amp; Rejected</button>' +
            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="btnD1Purge">Purge Test Comments (Pre-Launch)</button>' +
          '</div>' +
          '<hr class="gpn-divider">' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnR2Scan">Scan R2 Paths</button>' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="btnR2Fix">Auto-Fix R2 Domain Prefixes</button>' +
          '</div>' +
          '<div id="cleanerOut" class="gpn-mt-sm"></div>' +
        '</div>' +

        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h4 class="gpn-card-title">' + svgIco('database') + '<span>Cloudflare R2 Encrypted Vault Backups</span></h4>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnBackupNow">+ Instant Snapshot</button>' +
          '</div>' +
          '<div id="backupWrap">' + loading('Loading Cloudflare R2 Encrypted Vault status...') + '</div>' +
        '</div>' +

      '</div>' +

      '<div class="gpn-grid gpn-grid-2">' +

        '<div class="gpn-card">' +
          '<h4 class="gpn-card-title gpn-mb-sm">' + svgIco('calendar') + '<span>Annual Academic Session Rollover</span></h4>' +
          '<p class="gpn-muted gpn-mt-0">Saves a PreAction encrypted snapshot to Cloudflare R2 Encrypted Vault first, updates session dates in PostgreSQL <code>gpn_central</code>, and optionally promotes active classes.</p>' +
          '<form id="frmRollover">' +
            '<div class="gpn-field"><label for="roLabel">New Session Label *</label><input class="gpn-input" id="roLabel" placeholder="2027-28" required></div>' +
            '<div class="gpn-field gpn-mt-sm"><label for="roStart">Start Date (dd-MMM-yyyy) *</label><input class="gpn-input" id="roStart" data-gpn-date="1" placeholder="01-Apr-2027" required></div>' +
            '<div class="gpn-field gpn-mt-sm"><label for="roEnd">End Date (dd-MMM-yyyy) *</label><input class="gpn-input" id="roEnd" data-gpn-date="1" placeholder="31-Mar-2028" required></div>' +
            '<label class="gpn-flex gpn-mt-sm"><input type="checkbox" id="roPromote"> Auto-promote active students (Nursery &rarr; Class 12)</label>' +
            '<button type="submit" class="gpn-btn gpn-btn-primary gpn-mt">Run Session Rollover</button>' +
          '</form>' +
        '</div>' +

        '<div class="gpn-card">' +
          '<h4 class="gpn-card-title gpn-mb-sm gpn-text-err">' + svgIco('alert') + '<span>Pre-Launch Factory Reset (Staging Only)</span></h4>' +
          '<p class="gpn-muted gpn-mt-0">Hard-blocked whenever <code>SYSTEM_LAUNCH_ENABLED = TRUE</code>. Preserves Admins, Settings, Presets, Categories, Footer, Socials, Counters &amp; Hubs in PostgreSQL <code>gpn_central</code>; wipes staging dummy rows and resets IDs to 0001.</p>' +
          '<div class="gpn-grid gpn-grid-2 gpn-gap-sm gpn-text-sm">' +
            '<label><input type="checkbox" id="frProd"> Also wipe Products</label>' +
            '<label><input type="checkbox" id="frCpn"> Also wipe Coupons</label>' +
            '<label><input type="checkbox" id="frAnn"> Also wipe Announcements</label>' +
            '<label><input type="checkbox" id="frFiles"> Also wipe Study Files</label>' +
            '<label><input type="checkbox" id="frMat"> Also wipe Online Material</label>' +
            '<label><input type="checkbox" id="frCont"> Also wipe dummy Contacts</label>' +
          '</div>' +
          '<button type="button" class="gpn-btn gpn-btn-danger gpn-mt" id="btnFactoryReset">' + svgIco('trash', 'gpn-svg-ico-xs') + '<span>Run Pre-Launch Factory Reset</span></button>' +
        '</div>' +

      '</div>';

    if (typeof GPN.initDatePickers === 'function') GPN.initDatePickers(el);

    /* 1. Diagnostics */
    el.querySelector('#btnRunDiag').addEventListener('click', async () => {
      const wrap = el.querySelector('#diagResultWrap');
      wrap.innerHTML = loading('Checking Contabo VPS API, PostgreSQL 16 (gpn_central), .env keys, Workers & R2 hygiene...');
      let r = await GPN.api('reports.diagnostics');
      if (!r.ok && (r.code === 'UNKNOWN_ACTION' || r.code === 'NOT_FOUND')) {
        r = await GPN.api('maintenance.diagnostics');
      }
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      wrap.innerHTML = renderDiagnosticsResult(r.data || {});
    });

    /* 2. Verify DB & Safe Sync */
    el.querySelector('#btnRunSync').addEventListener('click', async () => {
      const ok = await confirmDialog('Verify PostgreSQL gpn_central & Run Sync?', 'Checks PostgreSQL schema integrity, verifies sequences/defaults, and runs safe in-place maintenance sync via Contabo VPS API.');
      if (!ok) return;
      const btn = el.querySelector('#btnRunSync');
      btn.disabled = true;
      btn.textContent = 'Syncing...';
      const r = await GPN.api('maintenance.syncAll', { forcePrune: false });
      btn.disabled = false;
      btn.innerHTML = svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Verify DB &amp; Sync</span>';
      if (!r.ok) { toast(r.error || 'DB sync check failed.', 'err'); return; }
      const rep = r.data || {};
      toast(rep.message || 'PostgreSQL gpn_central verification & sync completed.', 'ok');
    });

    /* 3. D1 SQL Cleaner & R2 Hygiene */
    async function runD1Clean(action, needPurge) {
      let confirmText = '';
      if (needPurge) {
        const ok = await confirmDialog('Purge Pre-Launch Test Comments?', 'Permanently deletes all test comments from Cloudflare D1 (strictly blocked in Live Mode).', { requireText: 'PURGE', danger: true, okText: 'Purge D1' });
        if (!ok) return;
        confirmText = 'PURGE';
      }
      const r = await GPN.api('discussions.admin.cleanD1', { cleanAction: action, confirmText });
      if (r.ok) {
        toast('D1 Cleaner (' + action + ') completed.', 'ok');
        el.querySelector('#cleanerOut').innerHTML = '<div class="gpn-alert gpn-alert-ok gpn-text-sm">' + esc(JSON.stringify(r.data)) + '</div>';
      } else {
        toast(r.error || 'D1 Cleaner failed.', 'err');
      }
    }
    el.querySelector('#btnD1Rate').addEventListener('click', () => runD1Clean('CLEAR_EXPIRED_RATE_LIMITS', false));
    el.querySelector('#btnD1Spam').addEventListener('click', () => runD1Clean('DELETE_SPAM_REJECTED', false));
    el.querySelector('#btnD1Purge').addEventListener('click', () => runD1Clean('PURGE_TEST_COMMENTS', true));

    async function runR2(autoFix) {
      const r = await GPN.api('maintenance.r2Hygiene', { autoFix });
      if (!r.ok) { toast(r.error || 'R2 Hygiene failed.', 'err'); return; }
      const d = r.data || {};
      el.querySelector('#cleanerOut').innerHTML =
        '<div class="gpn-alert ' + (d.issuesCount ? 'gpn-alert-warn' : 'gpn-alert-ok') + ' gpn-text-sm">' +
        'Scanned PostgreSQL R2 path tables: <strong>' + (d.issuesCount || 0) + '</strong> issue(s) found, <strong>' + (d.fixedCount || 0) + '</strong> auto-fixed.</div>';
    }
    el.querySelector('#btnR2Scan').addEventListener('click', () => runR2(false));
    el.querySelector('#btnR2Fix').addEventListener('click', () => runR2(true));

    /* 4. Cloudflare R2 Encrypted Vault Backups & Restore */
    async function loadBackups() {
      const wrap = el.querySelector('#backupWrap');
      const r = await GPN.api('maintenance.backups.list');
      if (!r.ok) {
        wrap.innerHTML =
          '<div class="gpn-alert gpn-text-sm">' +
          'Automated 6-hourly AES-256 encrypted PostgreSQL <code>gpn_central</code> dumps run on the Contabo VPS and sync offsite to Cloudflare R2 Encrypted Vault (<code>gpn-db-backups</code>).' +
          '</div>' +
          '<div class="gpn-muted gpn-text-xs">' + esc(r.error || 'Snapshot listing endpoint currently unavailable.') + '</div>';
        return;
      }
      const list = (r.data && r.data.backups) || [];
      const flag = r.data && r.data.restoreInProgress;

      wrap.innerHTML =
        (flag ? '<div class="gpn-alert gpn-alert-warn gpn-between"><span>Restore Flag: ' + esc(flag) + '</span><button type="button" class="gpn-btn gpn-btn-sm" id="btnClrFlag">Clear Flag</button></div>' : '') +
        (list.length
          ? '<div class="gpn-field"><label for="selBakFile">Select Encrypted Vault Snapshot</label><select class="gpn-select" id="selBakFile">' +
            list.map((b) => '<option value="' + esc(b.fileId) + '">[' + esc(b.bucket || 'R2 Vault') + '] ' + esc(b.fileName) + ' (' + esc(b.sizeKb) + ' KB)</option>').join('') +
            '</select></div>' +
            '<div class="gpn-field gpn-mt-sm"><label for="selBakWb">Target PostgreSQL Schema Scope</label><select class="gpn-select" id="selBakWb">' +
            ['MASTER', 'OFFLINE', 'ONLINE', 'FEE_LEDGER', 'ESTORE', 'AUTOMATION', 'PROMOTIONS', 'CONTACT_DIRECTORY'].map((w) => '<option value="' + w + '">' + w + '</option>').join('') +
            '</select></div>' +
            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm gpn-mt" id="btnRestoreWb">Restore Selected Scope</button>'
          : empty('No snapshots listed yet. Automated 6-hourly AES-256 PostgreSQL dumps sync to Cloudflare R2 Encrypted Vault (gpn-db-backups).'));

      const clrBtn = wrap.querySelector('#btnClrFlag');
      if (clrBtn) {
        clrBtn.addEventListener('click', async () => {
          const cr = await GPN.api('maintenance.restore.clearFlag');
          if (cr.ok) { toast('Restore flag cleared.', 'ok'); loadBackups(); }
        });
      }

      const restBtn = wrap.querySelector('#btnRestoreWb');
      if (restBtn) {
        restBtn.addEventListener('click', async () => {
          const fid = wrap.querySelector('#selBakFile').value;
          const wb = wrap.querySelector('#selBakWb').value;
          const ok = await confirmDialog('Restore ' + wb + ' Scope?', 'Creates an automatic PreRestore encrypted snapshot first, then restores ' + wb + ' tables in PostgreSQL gpn_central from the selected Cloudflare R2 Encrypted Vault backup.', { requireText: 'RESTORE', danger: true, okText: 'Restore ' + wb });
          if (!ok) return;
          restBtn.disabled = true;
          const rr = await GPN.api('maintenance.restore.workbook', { backupFileId: fid, workbookKey: wb, confirmText: 'RESTORE' });
          restBtn.disabled = false;
          if (rr.ok) { toast('Restored ' + wb + ' from Cloudflare R2 Encrypted Vault.', 'ok'); loadBackups(); }
          else toast(rr.error || 'Restore failed.', 'err');
        });
      }
    }
    loadBackups();

    el.querySelector('#btnBackupNow').addEventListener('click', async () => {
      const btn = el.querySelector('#btnBackupNow');
      btn.disabled = true;
      btn.textContent = 'Snapshotting...';
      const r = await GPN.api('maintenance.backupNow');
      btn.disabled = false;
      btn.textContent = '+ Instant Snapshot';
      if (r.ok) { toast('Encrypted snapshot saved: ' + (r.data && r.data.fileName ? r.data.fileName : 'OK'), 'ok'); loadBackups(); }
      else toast(r.error || 'Backup failed.', 'err');
    });

    /* 5. Annual Academic Session Rollover */
    el.querySelector('#frmRollover').addEventListener('submit', async (e) => {
      e.preventDefault();
      const label = el.querySelector('#roLabel').value.trim();
      const ok = await confirmDialog('Run Annual Session Rollover?', 'Roll over active session to ' + label + '? A full encrypted PostgreSQL snapshot is taken automatically first.', { requireText: label, danger: true });
      if (!ok) return;
      const r = await GPN.api('maintenance.rollover', {
        newSessionLabel: label,
        newSessionStart: el.querySelector('#roStart').value.trim(),
        newSessionEnd: el.querySelector('#roEnd').value.trim(),
        promoteClasses: el.querySelector('#roPromote').checked
      });
      if (r.ok) toast('Session rolled over to ' + r.data.sessionLabel + ' (Promoted: ' + r.data.promotedStudents + ')', 'ok');
      else toast(r.error || 'Rollover failed.', 'err');
    });

    /* 6. Pre-Launch Factory Reset */
    el.querySelector('#btnFactoryReset').addEventListener('click', async () => {
      const ok = await confirmDialog(
        'Pre-Launch Factory Reset',
        'Saves a PreAction encrypted backup to Cloudflare R2 first, then wipes staging dummy rows in PostgreSQL gpn_central and resets IDs to 0001. Blocked if SYSTEM_LAUNCH_ENABLED = TRUE.',
        { requireText: 'RESET-FOR-LAUNCH', danger: true, okText: 'Execute Factory Reset' }
      );
      if (!ok) return;
      const btn = el.querySelector('#btnFactoryReset');
      btn.disabled = true;
      const r = await GPN.api('maintenance.factoryReset', {
        confirmText: 'RESET-FOR-LAUNCH',
        wipeProducts: el.querySelector('#frProd').checked,
        wipeCoupons: el.querySelector('#frCpn').checked,
        wipeAnnouncements: el.querySelector('#frAnn').checked,
        wipeStudyFiles: el.querySelector('#frFiles').checked,
        wipeOnlineMaterial: el.querySelector('#frMat').checked,
        wipeContacts: el.querySelector('#frCont').checked
      });
      btn.disabled = false;
      if (r.ok) {
        toast('Factory Reset Complete! Wiped ' + r.data.totalRowsWiped + ' rows. Backup: ' + r.data.backupFile, 'ok');
      } else {
        toast(r.error || 'Factory Reset blocked/failed.', 'err');
      }
    });
  }

  /* ==========================================================================
   * 04. EXPORT COMPANION NAMESPACE
   * ========================================================================== */
  global.GPN_ADMIN_OVERVIEW_MAINT = {
    svgIco,
    get OFFICE_HOURS() { return getOfficeHours('en'); },
    getOfficeHours,
    PRINT_PORTRAIT_CSS,
    getPrintLogo,
    fmtDateSafe,
    renderDiagnosticsResult,
    renderMaintenance
  };
})(window);
