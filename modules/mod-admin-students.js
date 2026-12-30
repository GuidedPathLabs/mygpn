/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-admin-students.js
 * Module: admin-students (7-Tab Shell + Shared Helpers + On-Demand Loader)
 *
 * Modular Architecture:
 * - mod-welcome-kit.js         : 3-Way Language Selector + Pure-White A4 Welcome Kit PDF
 * - mod-admin-students-list.js : Tab 1 — All Students Cards, 360° Popup, Multi-Cycle Pay/Reverse, Add/Edit + Fee Matrix Auto-Fill & Flow 3
 * - mod-admin-admissions.js    : Tab 2 — Offline Admissions Queue, Batch Tier + Fee Matrix Auto-Fill, Parent Sync & Config
 * - mod-admin-students-bulk.js : Tab 3 — 3-Layer Bulk Register (20 rows/call, 10th Teacher_ID, Undo Batch)
 * - mod-admin-parents.js       : Tab 4 — Linked Parents Directory & Bilingual Note Presets (NPxxxx)
 * - mod-admin-directory.js     : Tabs 5–7 — E-Store Customers (U), Contact Directory (C) & Annual Promotion Roster
 * ============================================================================ */

(function (global) {
  'use strict';

  const {
    esc, formatINR, formatDateIST, todayISTStr, cleanPhone10,
    statusBadge, toast, openModal, closeModal,
    confirm: confirmDialog, printPureWhitePdf, loading, empty, skeletonCards
  } = GPN.ui;

  const U = GPN.URLS || {};
  const MODULE_VER = String((GPN && GPN.VERSION) || '2026.6.1');
  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const FALLBACK_OFFICE_HOURS = 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM';
  const SYNTHETIC_RCP_RE = /^(prior|migrated|pre[-_ ]?app|legacy|none|n\/a|-+)$/i;
  const PRIOR_METHODS = new Set(['PRIOR', 'MIGRATED', 'PRE_APP', 'PRE-APP', 'LEGACY']);

  const r2Core = (fn) => (
    typeof GPN.r2IconUrl === 'function'
      ? GPN.r2IconUrl(fn)
      : ('https://assets.guidedpathnoida.in/gpn/gpn-big-merge/' + fn + '?v=' + encodeURIComponent(GPN.R2_ICON_VER || MODULE_VER))
  );

  const ICO = {
    students: U.ICON_STUDENT_PORTAL || r2Core('student-portal.png'),
    admissions: U.ICON_ADMISSION_FORM || r2Core('icon-admission-form.png'),
    bulk: U.ICON_STUDY_FILES || r2Core('icon-study-files.png'),
    parents: U.ICON_PARENT_PORTAL || r2Core('parent-portal.png'),
    customers: U.ICON_ESTORE || r2Core('estore-shop.png'),
    contacts: U.ICON_PROFILE || r2Core('icon-profile.png'),
    promote: U.ICON_TOPPERS || r2Core('icon-toppers-leaderboard.png'),
    finance: U.ICON_FINANCE || r2Core('icon-finance.png'),
    print: U.ICON_PRINT || r2Core('icon-print.png'),
    batches: U.ICON_BATCHES || r2Core('icon-batches.png')
  };

  function iconHtml(url, fallbackKey, cls) {
    if (typeof GPN.ui.r2Icon === 'function') {
      return GPN.ui.r2Icon(url, fallbackKey, cls || 'gpn-r2-ico-xs');
    }
    return '<img class="gpn-r2-ico ' + esc(cls || 'gpn-r2-ico-xs') + '" src="' + esc(url) + '" alt="">';
  }

  function getPrintLogo(brandLogo) {
    return brandLogo || U.INSTITUTE_LOGO || (typeof GPN.r2Url === 'function' ? GPN.r2Url('gpn/gpn-logo1.jpg') : 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg');
  }

  function getLiveOfficeHours(lang) {
    if (GPN.ui && typeof GPN.ui.getOfficeHours === 'function') {
      return GPN.ui.getOfficeHours(lang || 'en');
    }
    return GPN.OFFICE_HOURS || FALLBACK_OFFICE_HOURS;
  }

  function normalizeBatchTier(raw) {
    const val = (raw && typeof raw === 'object')
      ? (raw.Batch_Tier || raw.batch_tier || raw.batchTier || 'STANDARD')
      : (raw || 'STANDARD');
    return String(val).trim().toUpperCase() === 'PREMIUM' ? 'PREMIUM' : 'STANDARD';
  }

  function batchTierLabel(tier) {
    return normalizeBatchTier(tier) === 'PREMIUM' ? 'Premium Batch (Max 12)' : 'Standard Batch (20–25)';
  }

  function isSyntheticReceipt(rcpNo, paymentMode) {
    const m = String(paymentMode || '').trim().toUpperCase();
    if (PRIOR_METHODS.has(m)) return true;
    const r = String(rcpNo || '').trim();
    if (!r) return true;
    return SYNTHETIC_RCP_RE.test(r);
  }

  function scrollAdminTopInstant() {
    try {
      const main = document.getElementById('adminMain') || document.querySelector('main');
      if (main && typeof main.scrollTo === 'function') main.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      global.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    } catch (e) {}
  }

  /* ==========================================================================
   * SHARED SESSION FEE MATRIX CACHE (Used by Add/Edit Student & Admissions)
   * ========================================================================== */
  let _feeMatrixCache = null;
  let _feeMatrixTs = 0;
  const FEE_MATRIX_TTL_MS = 90000;

  async function loadFeeMatrixCached(force) {
    if (!force && _feeMatrixCache && (Date.now() - _feeMatrixTs) < FEE_MATRIX_TTL_MS) {
      return _feeMatrixCache;
    }
    let rows = [];
    try {
      let res = await GPN.api('fees.matrix.get', {}, { silentAuthRedirect: true });
      if (!res || !res.ok) {
        res = await GPN.api('public.fees.matrix', {}, { silentAuthRedirect: true });
      }
      if (res && res.ok && res.data) {
        const raw = Array.isArray(res.data.rows)
          ? res.data.rows
          : (Array.isArray(res.data.matrix) ? res.data.matrix : (Array.isArray(res.data.entries) ? res.data.entries : []));
        rows = raw.map((r) => ({
          session_label: String(r.session_label || r.sessionLabel || res.data.sessionLabel || '').trim(),
          board: String(r.board || r.Board || 'CBSE').trim(),
          class_name: String(r.class_name || r.className || r.Class || '').trim(),
          batch_tier: normalizeBatchTier(r.batch_tier || r.batchTier || r.tier || 'STANDARD'),
          monthly_fee: Math.max(0, Math.round(Number(r.monthly_fee ?? r.monthlyFee ?? r.fee ?? 0) || 0)),
          is_published: r.is_published === true || r.isPublished === true || String(r.is_published || r.isPublished || '').toUpperCase() === 'TRUE'
        })).filter((r) => r.class_name && r.monthly_fee > 0);
      }
    } catch (e) {}
    _feeMatrixCache = rows;
    _feeMatrixTs = Date.now();
    return rows;
  }

  function lookupMatrixFee(rows, board, className, tier) {
    if (!Array.isArray(rows) || !rows.length) return 0;
    const bLow = String(board || 'CBSE').trim().toLowerCase();
    const cLow = String(className || '').trim().toLowerCase();
    const tUp = normalizeBatchTier(tier);
    const exact = rows.find((r) =>
      String(r.board || '').trim().toLowerCase() === bLow &&
      String(r.class_name || '').trim().toLowerCase() === cLow &&
      normalizeBatchTier(r.batch_tier) === tUp &&
      Number(r.monthly_fee) > 0
    );
    if (exact) return Math.round(Number(exact.monthly_fee));
    return 0;
  }

  /* ==========================================================================
   * STRICT IST dd-MMM-yyyy RECEIPT DATE & LATE-DAY COMPUTATION HELPERS
   * ========================================================================== */
  function fmtIstStrict(val) {
    if (!val || val === '-') return '-';
    const raw = String(val).trim();
    if (!raw || raw === '-') return '-';

    const mIst = raw.match(/^(\d{1,2})[-/\s]([A-Za-z]{3})[-/\s](\d{4})/);
    if (mIst) {
      const dd = String(parseInt(mIst[1], 10)).padStart(2, '0');
      const mon = mIst[2].charAt(0).toUpperCase() + mIst[2].slice(1).toLowerCase();
      return dd + '-' + mon + '-' + mIst[3];
    }

    const mIso = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T|\s)/);
    if (mIso && raw.indexOf('T') < 0) {
      const mi = parseInt(mIso[2], 10) - 1;
      if (mi >= 0 && mi < 12) return mIso[3] + '-' + MONTHS_SHORT[mi] + '-' + mIso[1];
    }

    const mJs = raw.match(/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+([A-Za-z]{3})\s+(\d{1,2})(?:\s+(\d{4}))?/i);
    if (mJs) {
      const dd = String(parseInt(mJs[2], 10)).padStart(2, '0');
      const mon = mJs[1].charAt(0).toUpperCase() + mJs[1].slice(1).toLowerCase();
      const yr = mJs[3] || String(new Date().getFullYear());
      return dd + '-' + mon + '-' + yr;
    }

    if (typeof formatDateIST === 'function') {
      const f = formatDateIST(raw);
      if (f && /^\d{2}-[A-Za-z]{3}-\d{4}/.test(f)) return f.slice(0, 11);
    }

    const d = new Date(raw);
    if (!isNaN(d.getTime())) {
      const ist = new Date(d.getTime() + (330 + d.getTimezoneOffset()) * 60000);
      return String(ist.getDate()).padStart(2, '0') + '-' + MONTHS_SHORT[ist.getMonth()] + '-' + ist.getFullYear();
    }
    return raw;
  }

  function parseIstDayUtcMs(dateStr) {
    const strict = fmtIstStrict(dateStr);
    const m = strict.match(/^(\d{2})-([A-Za-z]{3})-(\d{4})$/);
    if (!m) return NaN;
    const mi = MONTHS_SHORT.findIndex((x) => x.toLowerCase() === m[2].toLowerCase());
    if (mi < 0) return NaN;
    return Date.UTC(parseInt(m[3], 10), mi, parseInt(m[1], 10));
  }

  function computeCycleLateDays(cycle, paidAtFallback) {
    if (!cycle) return 0;
    const explicit = Number(cycle.Days_Late ?? cycle.days_late ?? cycle.daysLate ?? NaN);
    if (Number.isFinite(explicit) && explicit > 0) return Math.round(explicit);
    const dueMs = parseIstDayUtcMs(cycle.Due_Date || cycle.due_date || '');
    const paidMs = parseIstDayUtcMs(cycle.Paid_At || cycle.paid_at || paidAtFallback || '');
    if (!isNaN(dueMs) && !isNaN(paidMs) && paidMs > dueMs) {
      return Math.round((paidMs - dueMs) / 86400000);
    }
    return 0;
  }

  /* ==========================================================================
   * ON-DEMAND SUB-MODULE LOADER (Deduplicated + Uses Central GPN_BOOT / VERSION)
   * ========================================================================== */
  const loadedScripts = {};

  function loadSubScript(filename) {
    const rel = 'modules/' + String(filename || '').replace(/^\/?modules\//, '');
    if (loadedScripts[rel]) return loadedScripts[rel];
    if (global.GPN_BOOT && typeof global.GPN_BOOT.loadScript === 'function') {
      loadedScripts[rel] = global.GPN_BOOT.loadScript(rel).catch((err) => {
        delete loadedScripts[rel];
        throw err;
      });
      return loadedScripts[rel];
    }
    loadedScripts[rel] = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      const v = (GPN && GPN.VERSION) || MODULE_VER;
      s.src = './' + rel + '?v=' + encodeURIComponent(v);
      s.async = false;
      s.onload = () => resolve();
      s.onerror = () => {
        delete loadedScripts[rel];
        reject(new Error('Failed to load sub-module: ' + filename));
      };
      document.body.appendChild(s);
    });
    return loadedScripts[rel];
  }

  /* ==========================================================================
   * SCOPED STUDENT CARD & UNIFIED 360° POPUP CSS (Injected Once)
   * ========================================================================== */
  function injectStudentsStyles() {
    if (document.getElementById('gpnAdminStudentsCss')) return;
    const style = document.createElement('style');
    style.id = 'gpnAdminStudentsCss';
    style.textContent = [
      '.gpn-sc-income{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 15px;margin-bottom:10px;border-radius:4px;background:linear-gradient(180deg,#0E2344 0%,#08162C 100%);border:1px solid rgba(56,189,248,0.38);box-shadow:0 4px 0 #040B16;}',
      '.gpn-sc-income-lbl{display:flex;align-items:center;gap:8px;font-size:0.78rem;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#B8CBE3;}',
      '.gpn-sc-income-val{font-family:var(--gpn-font-display,inherit);font-size:1.25rem;font-weight:800;color:#22D3EE;font-variant-numeric:tabular-nums;white-space:nowrap;}',
      '.gpn-sc-stats{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:9px 14px;margin-bottom:10px;border-radius:4px;background:rgba(7,18,36,0.88);border:1px solid rgba(56,189,248,0.26);font-size:0.84rem;font-weight:700;color:#38BDF8;}',
      '.gpn-sc-stats-right{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}',
      '.gpn-sc-search-row{display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:nowrap;}',
      '.gpn-sc-search-row .gpn-input{flex:1 1 auto;min-width:0;}',
      '.gpn-sc-search-row .gpn-btn{flex-shrink:0;white-space:nowrap;}',
      '.gpn-sc-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px;padding:10px;margin-bottom:12px;border-radius:4px;background:rgba(6,16,33,0.85);border:1px solid rgba(56,189,248,0.24);}',
      '.gpn-sc-list{display:flex;flex-direction:column;gap:9px;}',
      '.gpn-sc-card{position:relative;padding:12px 14px;border-radius:4px;background:linear-gradient(180deg,#0E203C 0%,#081428 100%);border:1px solid rgba(56,189,248,0.28);box-shadow:0 3px 0 #040B16;cursor:pointer;transition:border-color 0.15s ease,transform 0.12s ease,background 0.15s ease;}',
      '@media (hover:hover){.gpn-sc-card:hover{border-color:rgba(56,189,248,0.72);background:linear-gradient(180deg,#12294D 0%,#0A1931 100%);transform:translateY(-1px);}}',
      '.gpn-sc-card:active{transform:translateY(1px);}',
      '.gpn-sc-card.is-overdue{border-left:3px solid #EF4444;}',
      '.gpn-sc-card.is-unpaid{border-left:3px solid #F59E0B;}',
      '.gpn-sc-card.is-paid{border-left:3px solid #10B981;}',
      '.gpn-sc-card.is-online{border-left:3px solid #38BDF8;}',
      '.gpn-sc-top{display:flex;align-items:baseline;justify-content:space-between;gap:10px;}',
      '.gpn-sc-title{display:flex;align-items:baseline;gap:8px;min-width:0;flex:1 1 auto;flex-wrap:wrap;}',
      '.gpn-sc-id{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:0.86rem;font-weight:700;color:#22D3EE;white-space:nowrap;}',
      '.gpn-sc-name{font-size:0.98rem;font-weight:800;color:#F8FAFC;line-height:1.25;overflow-wrap:anywhere;}',
      '.gpn-sc-right{display:flex;align-items:center;gap:8px;flex-shrink:0;}',
      '.gpn-sc-idx{font-size:0.82rem;font-weight:800;color:#F59E0B;font-variant-numeric:tabular-nums;white-space:nowrap;}',
      '.gpn-sc-meta{margin-top:5px;font-size:0.81rem;color:#94A3B8;line-height:1.4;display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;}',
      '.gpn-sc-meta .sep{opacity:0.55;}',
      '.gpn-sc-meta .phone-num{color:#CBD5E1;font-variant-numeric:tabular-nums;}',
      '.gpn-sc-actions{margin-top:9px;display:flex;align-items:center;flex-wrap:wrap;gap:7px;}',
      '.gpn-sc-pill{display:inline-flex;align-items:center;gap:5px;padding:5px 11px;min-height:30px;border-radius:4px;font-size:0.78rem;font-weight:700;line-height:1;white-space:nowrap;border:1px solid transparent;background:transparent;cursor:default;}',
      'button.gpn-sc-pill,a.gpn-sc-pill{cursor:pointer;text-decoration:none;transition:transform 0.12s ease,filter 0.15s ease;}',
      'button.gpn-sc-pill:active,a.gpn-sc-pill:active{transform:translateY(1px);}',
      '.gpn-sc-pill-due{background:rgba(245,158,11,0.14);border-color:rgba(245,158,11,0.52);color:#FBBF24;}',
      '.gpn-sc-pill-late{background:rgba(239,68,68,0.16);border-color:rgba(239,68,68,0.58);color:#FCA5A5;}',
      '.gpn-sc-pill-paid{background:rgba(16,185,129,0.15);border-color:rgba(16,185,129,0.52);color:#6EE7B7;}',
      '.gpn-sc-pill-online{background:rgba(56,189,248,0.14);border-color:rgba(56,189,248,0.48);color:#7DD3FC;}',
      '.gpn-sc-pill-pay{background:rgba(14,116,144,0.22);border-color:rgba(56,189,248,0.62);color:#38BDF8;}',
      '.gpn-sc-pill-wa{background:rgba(16,185,129,0.12);border-color:rgba(16,185,129,0.44);color:#6EE7B7;}',
      '.gpn-sc-pill-del{background:rgba(153,27,27,0.2);border-color:rgba(239,68,68,0.46);color:#F87171;}',
      '.gpn-sc-pager{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:12px;padding-top:10px;border-top:1px solid rgba(56,189,248,0.2);}',
      '.gpn-s360-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;}',
      '.gpn-s360-tab{padding:7px 11px;border-radius:4px;border:1px solid rgba(56,189,248,0.34);background:rgba(8,21,41,0.9);color:#CBD5E1;font-size:0.8rem;font-weight:700;cursor:pointer;white-space:nowrap;}',
      '.gpn-s360-tab.active{border-color:#38BDF8;background:rgba(14,116,144,0.28);color:#FBBF24;box-shadow:0 0 10px rgba(56,189,248,0.22);}',
      '.gpn-stu-detail-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:12px;}',
      '.gpn-stu-kv{padding:9px 11px;border-radius:4px;background:rgba(7,19,36,0.78);border:1px solid rgba(56,189,248,0.22);}',
      '.gpn-stu-kv-k{font-size:0.69rem;text-transform:uppercase;letter-spacing:0.05em;color:#7DD3FC;font-weight:700;}',
      '.gpn-stu-kv-v{font-size:0.86rem;color:#F8FAFC;font-weight:700;margin-top:2px;overflow-wrap:anywhere;}',
      '.gpn-stu-kv-sub{font-size:0.74rem;color:#94A3B8;margin-top:2px;}',
      '.gpn-stu-detail-actions{display:flex;flex-wrap:wrap;gap:8px;padding-top:10px;border-top:1px solid rgba(56,189,248,0.22);}',
      '.gpn-stu-detail-actions .gpn-btn{white-space:nowrap;}',
      '.gpn-badge-row{padding:9px 11px;border-radius:4px;background:rgba(8,22,42,0.82);border:1px solid rgba(56,189,248,0.24);margin-bottom:7px;}',
      '.gpn-reason-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;}',
      '.gpn-reason-chip{padding:4px 9px;border-radius:4px;border:1px solid rgba(56,189,248,0.34);background:rgba(14,35,68,0.8);color:#CBD5E1;font-size:0.74rem;cursor:pointer;}',
      '.gpn-reason-chip:hover{border-color:#38BDF8;color:#7DD3FC;}',
      '.gpn-mc-list{display:flex;flex-direction:column;gap:7px;margin:10px 0;}',
      '.gpn-mc-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;border-radius:4px;background:rgba(7,19,36,0.86);border:1px solid rgba(56,189,248,0.28);cursor:pointer;transition:border-color 0.15s ease,background 0.15s ease;}',
      '.gpn-mc-row:hover{border-color:rgba(56,189,248,0.65);background:rgba(12,30,58,0.92);}',
      '.gpn-mc-row input[type=checkbox]{width:17px;height:17px;accent-color:#22D3EE;flex-shrink:0;}',
      '.gpn-mc-left{display:flex;align-items:center;gap:9px;min-width:0;flex:1 1 auto;}',
      '.gpn-mc-amt{font-weight:800;color:#22D3EE;font-variant-numeric:tabular-nums;white-space:nowrap;}',
      '.gpn-mc-total{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;margin-top:8px;border-radius:4px;background:linear-gradient(180deg,#0E2344 0%,#08162C 100%);border:1px solid rgba(34,211,238,0.52);font-weight:800;color:#F8FAFC;}',
      '.gpn-mc-total-val{font-size:1.08rem;color:#22D3EE;font-variant-numeric:tabular-nums;white-space:nowrap;}',
      '.gpn-adm-card{padding:13px 14px;border-radius:4px;background:linear-gradient(180deg,#0E203C 0%,#081428 100%);border:1px solid rgba(56,189,248,0.34);box-shadow:0 3px 0 #040B16;margin-bottom:10px;}',
      '.gpn-adm-card.st-pending{border-left:3px solid #F59E0B;}',
      '.gpn-adm-card.st-enrolled{border-left:3px solid #10B981;}',
      '.gpn-adm-card.st-rejected{border-left:3px solid #EF4444;}',
      '.gpn-adm-flags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;}',
      '.gpn-adm-flag{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:4px;font-size:0.75rem;font-weight:700;line-height:1.3;}',
      '.gpn-adm-flag.is-sib{background:rgba(16,185,129,0.14);border:1px solid rgba(52,211,153,0.48);color:#6EE7B7;}',
      '.gpn-adm-flag.is-warn{background:rgba(245,158,11,0.14);border:1px solid rgba(251,191,36,0.52);color:#FDE68A;}',
      '.gpn-adm-flag.is-dup{background:rgba(239,68,68,0.16);border:1px solid rgba(248,113,113,0.55);color:#FCA5A5;}',
      '.gpn-adm-flag.is-info{background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.46);color:#7DD3FC;}',
      '.gpn-adm-subbar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:12px;}',
      '.gpn-adm-pills{display:flex;align-items:center;flex-wrap:wrap;gap:6px;}',
      '.gpn-adm-pillbtn{padding:6px 11px;border-radius:4px;border:1px solid rgba(56,189,248,0.34);background:rgba(7,19,36,0.88);color:#CBD5E1;font-size:0.79rem;font-weight:700;cursor:pointer;white-space:nowrap;}',
      '.gpn-adm-pillbtn.active{border-color:#38BDF8;background:rgba(14,116,144,0.3);color:#FBBF24;box-shadow:0 0 10px rgba(56,189,248,0.22);}',
      '#stModBody .gpn-table td .gpn-btn,#gpnModalBody .gpn-table td .gpn-btn{white-space:nowrap;flex-shrink:0;}',
      '#stModBody .gpn-table td .gpn-flex,#gpnModalBody .gpn-table td .gpn-flex{flex-wrap:nowrap;gap:6px;align-items:center;}',
      '@media (max-width:600px){',
      '  .gpn-sc-search-row{flex-wrap:wrap;}',
      '  .gpn-sc-search-row .gpn-input{flex:1 1 180px;}',
      '  .gpn-stu-detail-grid{grid-template-columns:minmax(0,1fr);}',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  /* ==========================================================================
   * SHARED UTILITIES (Reused by All 5 Sub-Modules)
   * ========================================================================== */
  function waHref(phone10) {
    const p = cleanPhone10(phone10);
    return p ? ('https://wa.me/91' + p) : '';
  }

  function downloadCsv(filename, headers, rows) {
    const clean = (v) => {
      const s = String(v == null ? '' : v).replace(/"/g, '""');
      const needsQuote = s.includes('"') || s.includes(',') || s.includes('\n') || s.includes('\r');
      return needsQuote ? ('"' + s + '"') : s;
    };
    const lines = [headers.map(clean).join(',')].concat(rows.map((r) => r.map(clean).join(',')));
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 300);
  }

  function parseDelimitedRows(rawText) {
    const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    return lines.map((line) => {
      const sep = line.includes('\t') ? '\t' : ',';
      return line.split(sep).map((cell) => cell.trim().replace(/^"|"$/g, ''));
    });
  }

  function isLikelyEmail(val) {
    const s = String(val || '').trim().toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
  }

  function normalizePaidTillMonth(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    const full = s.match(/^\d{1,2}[\s\-/]+([A-Za-z]{3,9})[\s\-/]+(\d{2,4})$/);
    if (full) {
      const mon = full[1].slice(0, 3);
      const capMon = mon.charAt(0).toUpperCase() + mon.slice(1).toLowerCase();
      let yr = full[2];
      if (yr.length === 2) yr = '20' + yr;
      return capMon + '-' + yr;
    }
    return s;
  }

  function getStudentFeeMeta(s) {
    const mode = String(s.Mode || 'OFFLINE').toUpperCase();
    const monthlyAmt = Number(s.Monthly_Fee || 0);
    if (mode === 'ONLINE') {
      return {
        key: 'ONLINE',
        rowClass: 'is-online',
        pillClass: 'gpn-sc-pill-online',
        pillText: 'Online',
        cycleNote: 'Online Mode (Per-Test / Bundle)',
        isPaid: false,
        isWaived: false,
        isOnline: true,
        amount: 0,
        daysElapsed: 0,
        daysLate: 0
      };
    }
    const st = String(s.Fee_Status || 'UNPAID').toUpperCase();
    const daysElapsed = Math.max(0, Number(s.Days_Elapsed || 0));
    const daysLate = Math.max(0, Number(s.Days_Late || 0));
    const amt = Number(s.Fee_Amount != null && s.Fee_Amount > 0 ? s.Fee_Amount : monthlyAmt);
    const dueStr = fmtIstStrict(s.Fee_Due_Date || '');
    const monthStr = s.Fee_Month || '';

    if (st === 'PAID') {
      const realRcp = !isSyntheticReceipt(s.Fee_Receipt_ID, s.Fee_Payment_Mode);
      const note = [
        monthStr || 'Current cycle',
        realRcp ? ('Receipt ' + s.Fee_Receipt_ID) : 'Paid (Prior)',
        realRcp && s.Fee_Payment_Mode ? s.Fee_Payment_Mode : ''
      ].filter(Boolean).join(' • ');
      return {
        key: 'PAID',
        rowClass: 'is-paid',
        pillClass: 'gpn-sc-pill-paid',
        pillText: realRcp ? '✓ Paid' : '✓ Paid (Prior)',
        cycleNote: note,
        isPaid: true,
        isWaived: false,
        isOnline: false,
        hasRealReceipt: realRcp,
        amount: amt,
        daysElapsed: 0,
        daysLate: 0
      };
    }
    if (st === 'WAIVED') {
      return {
        key: 'PAID',
        rowClass: 'is-paid',
        pillClass: 'gpn-sc-pill-paid',
        pillText: '✓ Waived',
        cycleNote: (monthStr ? monthStr + ' • ' : '') + 'Waived by Admin',
        isPaid: true,
        isWaived: true,
        isOnline: false,
        hasRealReceipt: false,
        amount: amt,
        daysElapsed: 0,
        daysLate: 0
      };
    }
    if (st === 'OVERDUE' || daysLate > 0) {
      const note = 'Late by ' + daysLate + ' day' + (daysLate === 1 ? '' : 's') + (dueStr && dueStr !== '-' ? (' • Due ' + dueStr) : '');
      return {
        key: 'OVERDUE',
        rowClass: 'is-overdue',
        pillClass: 'gpn-sc-pill-late',
        pillText: 'Late: ' + daysLate + 'd',
        cycleNote: note,
        isPaid: false,
        isWaived: false,
        isOnline: false,
        hasRealReceipt: false,
        amount: amt,
        daysElapsed: daysElapsed,
        daysLate: daysLate
      };
    }
    const note = dueStr && dueStr !== '-'
      ? ((monthStr ? monthStr + ' • ' : '') + 'Due ' + dueStr)
      : (monthStr ? (monthStr + ' • Unpaid') : 'Current cycle unpaid');
    return {
      key: 'UNPAID',
      rowClass: 'is-unpaid',
      pillClass: 'gpn-sc-pill-due',
      pillText: 'Due: ' + daysElapsed + 'd',
      cycleNote: note,
      isPaid: false,
      isWaived: false,
      isOnline: false,
      hasRealReceipt: false,
      amount: amt,
      daysElapsed: daysElapsed,
      daysLate: 0
    };
  }

  function sortUnpaidCyclesAsc(list) {
    const MON_IDX = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
    const score = (c) => {
      const lbl = String(c.Cycle_Label || c.month_label || '').trim();
      const m = lbl.match(/^([A-Za-z]{3})-(\d{4})$/);
      if (m && MON_IDX[m[1].toLowerCase()] !== undefined) return Number(m[2]) * 12 + MON_IDX[m[1].toLowerCase()];
      const ms = parseIstDayUtcMs(c.Cycle_Start || c.Due_Date || c.due_date || '');
      if (!isNaN(ms)) return Math.floor(ms / 86400000);
      return 99999999;
    };
    return (Array.isArray(list) ? list : [])
      .map((c) => ({
        Fee_Cycle_ID: c.Fee_Cycle_ID || c.fee_cycle_id || c.Cycle_ID || '',
        Cycle_Label: c.Cycle_Label || c.month_label || '-',
        Cycle_Start: c.Cycle_Start || (c.cycle_start ? fmtIstStrict(c.cycle_start) : ''),
        Due_Date: fmtIstStrict(c.Due_Date || c.due_date || '-'),
        Cycle_Fee: Number(c.Cycle_Fee ?? c.amount ?? (c.Monthly_Fee || c.monthly_fee || 0)),
        Payment_Status: String(c.Payment_Status || c.status || 'UNPAID').toUpperCase()
      }))
      .filter((c) => c.Fee_Cycle_ID && (c.Payment_Status === 'UNPAID' || c.Payment_Status === 'OVERDUE'))
      .sort((a, b) => score(a) - score(b));
  }

  /* ==========================================================================
   * PURE-WHITE A4 OFFICIAL GPN CENTER FEE RECEIPT PDF
   * Strictly uses GPN.URLS.INSTITUTE_LOGO (gpn-logo1.jpg) & Live Office Hours
   * ========================================================================== */
  const RECEIPT_EXTRA_CSS =
    '.badge-late{display:inline-block;padding:2px 7px;border-radius:3px;background:#DC2626;color:#FFFFFF;font-size:10.5px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;white-space:nowrap}' +
    '.badge-ontime{display:inline-block;padding:2px 7px;border-radius:3px;background:#047857;color:#FFFFFF;font-size:10.5px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;white-space:nowrap}' +
    '.box-pending{border:1.5px solid #DC2626;background:#FEF2F2 !important}' +
    '.box-clear{border:1px solid #059669;background:#ECFDF5 !important}' +
    '.amt-col{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.doc-right{text-align:right;font-size:12px}' +
    '.doc-row-flex{display:flex;justify-content:space-between;align-items:center;gap:10px}' +
    '.doc-ok-txt{color:#065F46}' +
    '.doc-err-txt{color:#991B1B}' +
    '.doc-err-amt{color:#B91C1C;font-size:14px}' +
    '.doc-paid-txt{color:#047857;font-weight:800}' +
    '.doc-foot{font-size:11.5px;color:#475569}' +
    '.doc-note{margin-top:6px;font-style:italic}' +
    '.doc-nw{white-space:nowrap}';

  function renderRemainingBalanceBoxHtml(opts) {
    if (!opts) return '';
    const remCycles = Array.isArray(opts.remainingCycles) ? opts.remainingCycles : null;
    const remBalRaw = opts.remainingBalance;
    if (remCycles === null && remBalRaw == null) return '';

    const list = remCycles || [];
    const totalPending = Number(remBalRaw != null
      ? remBalRaw
      : list.reduce((a, c) => a + Number(c.Cycle_Fee ?? c.amount ?? 0), 0));

    if (totalPending <= 0 && !list.length) {
      return (
        '<div class="box box-clear">' +
          '<div class="doc-row-flex">' +
            '<strong class="doc-ok-txt">Account Balance Status: All Current Fee Cycles Settled</strong>' +
            '<strong class="doc-ok-txt">Remaining Pending: ₹0</strong>' +
          '</div>' +
        '</div>'
      );
    }

    return (
      '<div class="box box-pending">' +
        '<div class="doc-row-flex">' +
          '<h3 class="doc-err-txt">Remaining Pending Balance (' + (list.length || 1) + ' Unpaid Cycle' + (list.length === 1 ? '' : 's') + ')</h3>' +
          '<strong class="doc-err-amt">Pending Due: ' + formatINR(totalPending) + '</strong>' +
        '</div>' +
        (list.length
          ? '<table><thead><tr><th>Unpaid Billing Cycle</th><th>Due Date (IST)</th><th>Status</th><th class="amt-col">Pending Amount</th></tr></thead><tbody>' +
            list.map((rc) => {
              const dueIst = fmtIstStrict(rc.Due_Date || rc.due_date || '-');
              const lateNow = computeCycleLateDays({ Due_Date: dueIst }, todayISTStr());
              return (
                '<tr>' +
                  '<td><strong>' + esc(rc.Cycle_Label || rc.month_label || '-') + '</strong></td>' +
                  '<td>' + esc(dueIst) + '</td>' +
                  '<td>' + (lateNow > 0 ? '<span class="badge-late">OVERDUE (+' + lateNow + 'd)</span>' : '<strong>UNPAID</strong>') + '</td>' +
                  '<td class="amt-col"><strong>' + formatINR(rc.Cycle_Fee ?? rc.amount ?? 0) + '</strong></td>' +
                '</tr>'
              );
            }).join('') +
            '<tr><th colspan="3" class="amt-col">Total Remaining Pending Balance</th><th class="amt-col doc-err-amt">' + formatINR(totalPending) + '</th></tr>' +
            '</tbody></table>'
          : '<div class="doc-err-txt">Please settle the remaining pending balance of <strong>' + formatINR(totalPending) + '</strong> at your earliest convenience.</div>') +
      '</div>'
    );
  }

  function renderFeeReceiptDocument(student, rawItems, opts) {
    opts = opts || {};
    const s = student || {};
    const list = Array.isArray(rawItems) ? rawItems : [];
    if (!list.length) return;

    const isCombined = list.length > 1;
    const refundUrl = U.REFUNDS || 'https://my.guidedpathnoida.in/digital/#refunds';
    const portalUrl = U.PORTAL || 'https://my.guidedpathnoida.in/';
    const logoUrl = getPrintLogo();
    const liveHours = getLiveOfficeHours('en');
    const fallbackPaidAt = fmtIstStrict(opts.paidAt || todayISTStr());
    const fallbackMode = String(opts.paymentMode || 'OFFICE').toUpperCase();

    const rows = list.map((c) => {
      const rcpNo = c.Receipt_No || c.receipt_id || s.Fee_Receipt_ID || 'RECEIPT';
      const label = c.Cycle_Label || c.month_label || s.Fee_Month || 'Current Cycle';
      const dueIst = fmtIstStrict(c.Due_Date || c.due_date || s.Fee_Due_Date || '-');
      const paidIst = fmtIstStrict(c.Paid_At || c.paid_at || fallbackPaidAt);
      const mode = String(c.Payment_Mode || c.payment_mode || fallbackMode).toUpperCase();
      const amt = Number(c.Cycle_Fee ?? c.amount ?? s.Fee_Amount ?? s.Monthly_Fee ?? 0);
      const lateDays = computeCycleLateDays({ Due_Date: dueIst, Paid_At: paidIst, Days_Late: c.Days_Late ?? c.days_late }, paidIst);
      return { rcpNo, label, dueIst, paidIst, mode, amt, lateDays };
    });

    const totalPaid = Number(opts.totalAmount != null
      ? opts.totalAmount
      : rows.reduce((a, x) => a + x.amt, 0));
    const anyLate = rows.some((x) => x.lateDays > 0);
    const receiptNoList = rows.map((x) => x.rcpNo).filter(Boolean).join(', ') || 'RECEIPT';
    const headerPaidDate = rows[0] ? rows[0].paidIst : fallbackPaidAt;
    const remainingHtml = renderRemainingBalanceBoxHtml(opts);

    const html =
      '<div class="hdr">' +
        '<div class="hdr-left">' +
          '<img src="' + esc(logoUrl) + '" alt="Guided Path Noida">' +
          '<div>' +
            '<h2>Guided Path Noida</h2>' +
            '<div class="meta">Sector 62, Noida, Uttar Pradesh &bull; ' + (isCombined ? 'Official Combined GPN Center Fee Receipt' : 'Official GPN Center Fee Receipt') + '</div>' +
            '<div class="meta">Receipt' + (isCombined ? 's' : ' No') + ': <strong>' + esc(receiptNoList) + '</strong> &nbsp;&bull;&nbsp; Receipt Date (IST): <strong>' + esc(headerPaidDate) + '</strong></div>' +
          '</div></div>' +
        '<div class="doc-right">' +
          '<div><strong>Status:</strong> <span class="doc-paid-txt">' + (isCombined ? ('PAID (' + rows.length + ' CYCLES)') : 'PAID') + '</span>' + (anyLate ? ' &nbsp;<span class="badge-late">LATE PAID</span>' : '') + '</div>' +
          '<div><strong>Portal:</strong> ' + esc(portalUrl) + '</div>' +
        '</div></div>' +

      '<div class="box">' +
        '<h3>Student &amp; Admission Details</h3>' +
        '<table><tbody>' +
          '<tr><th>Student ID</th><td><strong>' + esc(s.Student_ID || '-') + '</strong></td><th>Student Name</th><td><strong>' + esc(s.Student_Name || '-') + '</strong></td></tr>' +
          '<tr><th>Class / Board</th><td>' + esc(s.Class || '-') + ' (' + esc(s.Board || 'CBSE') + ')</td><th>Mode / Batch Tier</th><td>' + esc(s.Mode || 'OFFLINE') + ' &middot; ' + esc(batchTierLabel(s.Batch_Tier || s.batch_tier)) + '</td></tr>' +
          '<tr><th>Father / Guardian</th><td>' + esc(s.Father_Name || '-') + (s.Parent_ID ? ' (' + esc(s.Parent_ID) + ')' : '') + '</td><th>Parent Mobile</th><td>' + esc(s.Parent_Phone || '-') + '</td></tr>' +
          '<tr><th>Date of Joining (IST)</th><td>' + esc(fmtIstStrict(s.DOJ || '-')) + '</td><th>School</th><td>' + esc(s.School_Name || '-') + '</td></tr>' +
        '</tbody></table></div>' +

      '<div class="box">' +
        '<h3>' + (isCombined ? ('Combined GPN Center Fee Ledger Breakdown (' + rows.length + ' Full Cycles)') : 'GPN Center Fee Payment Breakdown') + '</h3>' +
        '<table>' +
          '<thead><tr>' +
            '<th>Receipt No.</th><th>Billing Cycle</th><th>Due Date (IST)</th><th>Payment Date (IST)</th><th>Channel</th><th>Timeliness</th><th class="amt-col">Amount Paid</th>' +
          '</tr></thead><tbody>' +
          rows.map((r) =>
            '<tr>' +
              '<td><strong>' + esc(r.rcpNo) + '</strong></td>' +
              '<td><strong>' + esc(r.label) + '</strong></td>' +
              '<td class="doc-nw">' + esc(r.dueIst) + '</td>' +
              '<td class="doc-nw"><strong>' + esc(r.paidIst) + '</strong></td>' +
              '<td>' + esc(r.mode) + '</td>' +
              '<td>' + (r.lateDays > 0 ? '<span class="badge-late">LATE (+' + r.lateDays + 'd)</span>' : '<span class="badge-ontime">ON TIME</span>') + '</td>' +
              '<td class="amt-col"><strong>' + formatINR(r.amt) + '</strong></td>' +
            '</tr>'
          ).join('') +
          '<tr>' +
            '<th colspan="6" class="amt-col">Total Settled (' + rows.length + ' Full Cycle' + (rows.length > 1 ? 's' : '') + ')</th>' +
            '<th class="amt-col">' + formatINR(totalPaid) + '</th>' +
          '</tr>' +
        '</tbody></table>' +
        '<div class="meta"><strong>Settlement Type:</strong> Full monthly GPN Center Fee cycle settlement (no partial installments).</div>' +
      '</div>' +

      remainingHtml +

      '<div class="box doc-foot">' +
        '<div><strong>Office Hours:</strong> ' + esc(liveHours) + '</div>' +
        '<div><strong>Fee &amp; Refund Policy:</strong> <a href="' + esc(refundUrl) + '">' + esc(refundUrl) + '</a></div>' +
        '<div class="doc-note">This is a computer-generated official receipt from Guided Path Noida Central System 2026 and does not require a physical signature.</div>' +
      '</div>';

    const docTitle = isCombined
      ? ('GPN Combined Fee Receipt — ' + (s.Student_ID || '') + ' (' + rows.length + ' Cycles)')
      : ('GPN Fee Receipt — ' + rows[0].rcpNo + ' (' + (s.Student_ID || '') + ')');
    printPureWhitePdf(docTitle, html, { extraCss: RECEIPT_EXTRA_CSS });
  }

  function printFeeReceiptPdf(student, cycle, opts) {
    const s = student || {};
    const c = cycle || {
      Receipt_No: s.Fee_Receipt_ID || 'RECEIPT',
      Cycle_Label: s.Fee_Month || 'Current Cycle',
      Due_Date: s.Fee_Due_Date || '-',
      Paid_At: s.Fee_Paid_At || todayISTStr(),
      Payment_Mode: s.Fee_Payment_Mode || 'OFFICE',
      Cycle_Fee: s.Fee_Amount ?? s.Monthly_Fee ?? 0,
      Days_Late: s.Days_Late || 0
    };
    renderFeeReceiptDocument(s, [c], Object.assign({
      paidAt: c.Paid_At || s.Fee_Paid_At || todayISTStr(),
      paymentMode: c.Payment_Mode || s.Fee_Payment_Mode || 'OFFICE'
    }, opts || {}));
  }

  function printCombinedFeeReceiptPdf(student, items, totalAmount, paymentMode, paidAt, opts) {
    const s = student || {};
    const list = Array.isArray(items) ? items : [];
    if (!list.length) return;
    renderFeeReceiptDocument(s, list, Object.assign({ totalAmount, paymentMode, paidAt }, opts || {}));
  }

  /* ==========================================================================
   * SHARED 360° PAYLOAD NORMALIZER
   * ========================================================================== */
  function normalizeSummary360(raw, fallbackStudent) {
    const d = raw || {};
    const sRaw = d.student || fallbackStudent || {};
    const prRaw = d.parent || null;

    const student = Object.assign({}, fallbackStudent || {}, sRaw, {
      Student_ID: sRaw.Student_ID || sRaw.student_id || (fallbackStudent && fallbackStudent.Student_ID) || '',
      Student_Name: sRaw.Student_Name || sRaw.full_name || (fallbackStudent && fallbackStudent.Student_Name) || '',
      Father_Name: sRaw.Father_Name || (prRaw && (prRaw.Parent_Name || prRaw.full_name)) || (fallbackStudent && fallbackStudent.Father_Name) || '',
      Parent_ID: sRaw.Parent_ID || sRaw.parent_id || (prRaw && (prRaw.Parent_ID || prRaw.parent_id)) || (fallbackStudent && fallbackStudent.Parent_ID) || '',
      Parent_Phone: sRaw.Parent_Phone || (prRaw && (prRaw.Parent_Phone || prRaw.parent_phone)) || (fallbackStudent && fallbackStudent.Parent_Phone) || '',
      Parent_WhatsApp: sRaw.Parent_WhatsApp || (prRaw && (prRaw.Parent_WhatsApp || prRaw.parent_whatsapp || prRaw.parent_phone)) || (fallbackStudent && fallbackStudent.Parent_WhatsApp) || '',
      Parent_Email: sRaw.Parent_Email || (prRaw && (prRaw.Parent_Email || prRaw.email)) || (fallbackStudent && fallbackStudent.Parent_Email) || '',
      Student_Email: sRaw.Student_Email || sRaw.student_email || (fallbackStudent && fallbackStudent.Student_Email) || '',
      Class: sRaw.Class || sRaw.class_name || (fallbackStudent && fallbackStudent.Class) || '',
      Board: sRaw.Board || sRaw.board || (fallbackStudent && fallbackStudent.Board) || 'CBSE',
      Mode: sRaw.Mode || sRaw.mode || (fallbackStudent && fallbackStudent.Mode) || 'OFFLINE',
      Batch_Tier: normalizeBatchTier(sRaw.Batch_Tier || sRaw.batch_tier || sRaw.batchTier || (fallbackStudent && (fallbackStudent.Batch_Tier || fallbackStudent.batch_tier)) || 'STANDARD'),
      Monthly_Fee: Number(sRaw.Monthly_Fee ?? sRaw.monthly_fee ?? (fallbackStudent && fallbackStudent.Monthly_Fee) ?? 0),
      Teacher_ID: sRaw.Teacher_ID || sRaw.assigned_teacher_id || (fallbackStudent && fallbackStudent.Teacher_ID) || 'T0001',
      DOJ: fmtIstStrict(sRaw.DOJ || sRaw.doj || (fallbackStudent && fallbackStudent.DOJ) || ''),
      Batch_Name: sRaw.Batch_Name || (fallbackStudent && fallbackStudent.Batch_Name) || '',
      School_Name: sRaw.School_Name || sRaw.school_name || (fallbackStudent && fallbackStudent.School_Name) || '',
      Notes: sRaw.Notes || sRaw.notes || (fallbackStudent && fallbackStudent.Notes) || '',
      Mother_Name: sRaw.Mother_Name || sRaw.mother_name || (fallbackStudent && fallbackStudent.Mother_Name) || '',
      Father_Occupation: sRaw.Father_Occupation || sRaw.father_occupation || (fallbackStudent && fallbackStudent.Father_Occupation) || '',
      Gender: sRaw.Gender || sRaw.gender || (fallbackStudent && fallbackStudent.Gender) || '',
      DOB: sRaw.DOB || sRaw.dob ? fmtIstStrict(sRaw.DOB || sRaw.dob) : ((fallbackStudent && fallbackStudent.DOB) || ''),
      Language_Pref: sRaw.Language_Pref || sRaw.language_pref || (fallbackStudent && fallbackStudent.Language_Pref) || '',
      Address: sRaw.Address || sRaw.address || (fallbackStudent && fallbackStudent.Address) || '',
      Admission_App_ID: sRaw.Admission_App_ID || sRaw.admission_app_id || (fallbackStudent && fallbackStudent.Admission_App_ID) || '',
      Student_Status: sRaw.Student_Status || sRaw.status || (fallbackStudent && fallbackStudent.Student_Status) || 'ACTIVE'
    });

    const parent = prRaw ? Object.assign({}, prRaw, {
      Parent_ID: prRaw.Parent_ID || prRaw.parent_id || '',
      Parent_Name: prRaw.Parent_Name || prRaw.full_name || '',
      Parent_Phone: prRaw.Parent_Phone || prRaw.parent_phone || '',
      Parent_Email: prRaw.Parent_Email || prRaw.email || ''
    }) : null;

    let attObj = { presentDays: 0, totalDays: 0, absentDays: 0, lateDays: 0, leaveDays: 0, percentage: 0 };
    if (Array.isArray(d.attendance)) {
      d.attendance.forEach((row) => {
        const st = String(row.status || row.Status || '').toUpperCase();
        const cnt = Number(row.cnt ?? row.count ?? 1);
        attObj.totalDays += cnt;
        if (st === 'PRESENT' || st === 'P') attObj.presentDays += cnt;
        else if (st === 'LATE' || st === 'L') { attObj.presentDays += cnt; attObj.lateDays += cnt; }
        else if (st === 'ABSENT' || st === 'A') attObj.absentDays += cnt;
        else if (st === 'LEAVE') attObj.leaveDays += cnt;
      });
      attObj.percentage = attObj.totalDays > 0 ? Math.round((attObj.presentDays / attObj.totalDays) * 100) : 0;
    } else if (d.attendance && typeof d.attendance === 'object') {
      const a = d.attendance;
      attObj.presentDays = Number(a.presentDays ?? a.present ?? 0);
      attObj.totalDays = Number(a.totalDays ?? a.total ?? 0);
      attObj.absentDays = Number(a.absentDays ?? a.absent ?? 0);
      attObj.lateDays = Number(a.lateDays ?? a.late ?? 0);
      attObj.leaveDays = Number(a.leaveDays ?? a.leave ?? 0);
      attObj.percentage = Number(a.percentage ?? a.pct ?? (attObj.totalDays > 0 ? Math.round((attObj.presentDays / attObj.totalDays) * 100) : 0));
    }

    const rawCycles = (d.fees && Array.isArray(d.fees.cycles))
      ? d.fees.cycles
      : (Array.isArray(d.feeCycles) ? d.feeCycles : (Array.isArray(d.fees) ? d.fees : []));
    const cycles = rawCycles.map((c) => ({
      Fee_Cycle_ID: c.Fee_Cycle_ID || c.fee_cycle_id || c.Cycle_ID || '',
      Cycle_Label: c.Cycle_Label || c.month_label || '-',
      Cycle_Start: c.Cycle_Start || (c.cycle_start ? fmtIstStrict(c.cycle_start) : ''),
      Due_Date: fmtIstStrict(c.Due_Date || c.due_date || '-'),
      Cycle_Fee: Number(c.Cycle_Fee ?? c.amount ?? 0),
      Payment_Status: String(c.Payment_Status || c.status || 'UNPAID').toUpperCase(),
      Receipt_No: c.Receipt_No || c.receipt_id || '',
      Paid_At: c.Paid_At || c.paid_at ? fmtIstStrict(c.Paid_At || c.paid_at) : '',
      Payment_Mode: c.Payment_Mode || c.payment_mode || '',
      Days_Late: Number(c.Days_Late ?? c.days_late ?? 0)
    }));
    let paidTotal = Number((d.fees && d.fees.paidTotal) || 0);
    let pendingTotal = Number((d.fees && d.fees.pendingTotal) || 0);
    if (!paidTotal && !pendingTotal && cycles.length) {
      cycles.forEach((c) => {
        if (c.Payment_Status === 'PAID') paidTotal += c.Cycle_Fee;
        else if (c.Payment_Status === 'UNPAID' || c.Payment_Status === 'OVERDUE') pendingTotal += c.Cycle_Fee;
      });
    }

    const normScore = (x, modeLabel) => {
      const marks = x.Marks_Obtained ?? x.marks_obtained ?? x.marks ?? (x.is_absent ? 'AB' : 0);
      const max = Number(x.Max_Marks ?? x.max_marks ?? x.max ?? 0);
      const pct = x.Percentage ?? x.pct ?? (max > 0 && !isNaN(Number(marks)) ? Math.round((Number(marks) / max) * 100) : 0);
      return {
        Mode: modeLabel,
        Test_Title: x.Test_Title || x.title || x.Title || 'Test',
        Subject: x.Subject || x.subject || '',
        Test_Type: x.Test_Type || x.slot_type || x.test_type || (modeLabel === 'Offline' ? 'MINOR' : 'ONLINE'),
        Date: x.Date || x.test_date || x.created_at ? fmtIstStrict(x.Date || x.test_date || x.created_at) : '',
        Marks_Obtained: marks,
        Max_Marks: max,
        Percentage: pct,
        Remarks: x.Remarks || x.remarks || ''
      };
    };
    const offlineScores = (d.offlineScores || d.offline_scores || []).map((x) => normScore(x, 'Offline'));
    const onlineResults = (d.onlineResults || d.onlineScores || d.online_results || []).map((x) => normScore(x, 'Online'));

    const rawBadges = d.badges || d.remarks || d.badgesRemarks || d.badges_remarks || [];
    const badges = (Array.isArray(rawBadges) ? rawBadges : []).map((b) => ({
      Title: b.Title || b.title || b.badge_name || 'Badge',
      Type: b.Type || b.type || b.entry_type || 'BADGE',
      Message: b.Message || b.message || b.remarks || '',
      Date: b.Date || b.awarded_at || b.created_at ? fmtIstStrict(b.Date || b.awarded_at || b.created_at) : '',
      Awarded_By: b.Awarded_By || b.awarded_by || ''
    }));

    const rawOrders = d.orders || d.estoreOrders || d.estore_orders || [];
    const orders = (Array.isArray(rawOrders) ? rawOrders : []).map((o) => ({
      Order_ID: o.Order_ID || o.order_id || '',
      Order_Date: fmtIstStrict(o.Order_Date || o.created_at || '-'),
      Product_Name: o.Product_Name || o.product_name || o.items_summary || 'E-Store Order',
      Amount_Paid: Number(o.Amount_Paid ?? o.final_amount ?? o.amount_paid ?? o.total_amount ?? 0),
      Status: String(o.Status || o.payment_status || o.status || 'PAID').toUpperCase(),
      Method: o.Method || o.payment_mode || o.order_source || ''
    }));

    const wRaw = d.wallet || {};
    const wallet = {
      balance: Number(wRaw.balance ?? sRaw.wallet_balance ?? 0),
      status: String(wRaw.status || sRaw.wallet_status || 'ACTIVE').toUpperCase(),
      ledger: Array.isArray(d.walletLedger || wRaw.ledger) ? (d.walletLedger || wRaw.ledger) : []
    };

    return {
      student,
      parent,
      linkedCustomerId: d.linkedCustomerId || d.linked_customer_id || '',
      availableSessions: Array.isArray(d.availableSessions) ? d.availableSessions : [],
      sessionFilter: d.sessionFilter || 'ALL',
      generatedAt: fmtIstStrict(d.generatedAt || todayISTStr()),
      attendance: attObj,
      fees: { paidTotal, pendingTotal, cycles },
      offlineScores,
      onlineResults,
      onlineTestsTotal: Number(d.onlineTestsTotal ?? d.onlineTestsAssigned ?? onlineResults.length),
      badges,
      orders,
      wallet
    };
  }

  /* ==========================================================================
   * SHARED MODALS (Welcome Kit, Reset PW, Standalone 360°, Hard Delete)
   * ========================================================================== */
  async function openWelcomeKitLocal(studentId, studentName) {
    try {
      if (!global.GPN_WELCOME_KIT || typeof global.GPN_WELCOME_KIT.openWelcomeKitModal !== 'function') {
        await loadSubScript('mod-welcome-kit.js');
      }
      if (global.GPN_WELCOME_KIT && typeof global.GPN_WELCOME_KIT.openWelcomeKitModal === 'function') {
        return global.GPN_WELCOME_KIT.openWelcomeKitModal(studentId, studentName);
      }
    } catch (e) {}
    if (global.GPN_ADMIN_PDF && typeof global.GPN_ADMIN_PDF.openWelcomeKitModal === 'function') {
      return global.GPN_ADMIN_PDF.openWelcomeKitModal(studentId, studentName);
    }
    toast('Could not open Welcome Kit modal. Please refresh and try again.', 'err');
  }

  async function resetAccountPassword(userType, userId) {
    const ok = await confirmDialog('Reset ' + userType + ' Password?', 'Generates a fresh one-time code for ' + userId + ' and enforces password change on next login.');
    if (!ok) return;
    const r = await GPN.api('master.users.resetPassword', { userType, userId });
    if (!r.ok) { toast(r.error || 'Password reset failed.', 'err'); return; }
    openModal('New One-Time Password — ' + userId,
      '<p>Share this one-time code securely with <strong>' + esc(userId) + '</strong>:</p>' +
      '<div class="gpn-alert gpn-alert-ok gpn-ta-center gpn-fw-700 gpn-text-lg">' + esc(r.data.temporaryPassword) + '</div>' +
      '<p class="gpn-muted">This code is automatically erased as soon as the user sets their personal 8+ character password.</p>',
      { size: 'sm' }
    );
  }

  async function openStudent360Modal(studentId, sessionLabel) {
    openModal('Student 360° Profile — ' + studentId, loading('Loading complete 360° history...'), { size: 'lg' });
    const res = await GPN.api('master.students.summary360', { studentId, sessionLabel: sessionLabel || 'ALL' });
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!res.ok) { body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }

    const d = normalizeSummary360(res.data, { Student_ID: studentId });
    const s = d.student;
    const pr = d.parent;
    const modeUp = String(s.Mode || 'OFFLINE').toUpperCase();
    const isOnlineOnly = modeUp === 'ONLINE';
    const isOfflineOnly = modeUp === 'OFFLINE';
    const hasOffline = !isOnlineOnly;
    const unpaidCycles = sortUnpaidCyclesAsc(d.fees.cycles);
    const unpaidSum = unpaidCycles.reduce((acc, x) => acc + Number(x.Cycle_Fee || 0), 0);

    const onlineDone = d.onlineResults.length;
    const onlineTotal = Number(d.onlineTestsTotal || onlineDone);
    const kpiHtml = isOnlineOnly
      ? ('<div class="gpn-grid gpn-grid-3 gpn-mb">' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Test Attendance</div><div class="gpn-kpi-value">' + esc(onlineDone) + '/' + esc(onlineTotal) + '</div><div class="gpn-kpi-sub">Online exams</div></div>' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Exam Wallet</div><div class="gpn-kpi-value">' + formatINR(d.wallet.balance) + '</div><div class="gpn-kpi-sub">' + esc(d.wallet.status) + '</div></div>' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Online Tests &amp; Orders</div><div class="gpn-kpi-value">' + esc(onlineDone) + '</div><div class="gpn-kpi-sub">Orders: ' + d.orders.length + '</div></div>' +
        '</div>')
      : (isOfflineOnly
        ? ('<div class="gpn-grid gpn-grid-4 gpn-mb">' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">Attendance</div><div class="gpn-kpi-value">' + esc(d.attendance.percentage) + '%</div><div class="gpn-kpi-sub">' + d.attendance.presentDays + '/' + d.attendance.totalDays + ' days</div></div>' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">GPN Center Fees</div><div class="gpn-kpi-value">' + formatINR(d.fees.paidTotal) + '</div><div class="gpn-kpi-sub">Pending: ' + formatINR(d.fees.pendingTotal) + '</div></div>' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">Monthly 5-Tests</div><div class="gpn-kpi-value">' + esc(d.offlineScores.length) + '</div><div class="gpn-kpi-sub">Offline scores</div></div>' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">3D Badges &amp; Orders</div><div class="gpn-kpi-value">' + esc(d.badges.length) + '</div><div class="gpn-kpi-sub">Orders: ' + d.orders.length + '</div></div>' +
          '</div>')
        : ('<div class="gpn-grid gpn-grid-4 gpn-mb">' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">Attendance</div><div class="gpn-kpi-value">' + esc(d.attendance.percentage) + '%</div><div class="gpn-kpi-sub">' + d.attendance.presentDays + '/' + d.attendance.totalDays + ' days</div></div>' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">GPN Center Fees</div><div class="gpn-kpi-value">' + formatINR(d.fees.paidTotal) + '</div><div class="gpn-kpi-sub">Pending: ' + formatINR(d.fees.pendingTotal) + '</div></div>' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">Exam Wallet</div><div class="gpn-kpi-value">' + formatINR(d.wallet.balance) + '</div><div class="gpn-kpi-sub">' + esc(d.wallet.status) + '</div></div>' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">Tests &amp; Orders</div><div class="gpn-kpi-value">' + (d.offlineScores.length + d.onlineResults.length) + '</div><div class="gpn-kpi-sub">Badges: ' + d.badges.length + ' • Orders: ' + d.orders.length + '</div></div>' +
          '</div>'));

    const shownScores = isOnlineOnly ? d.onlineResults : (isOfflineOnly ? d.offlineScores : d.offlineScores.concat(d.onlineResults));

    body.innerHTML =
      '<div class="gpn-between gpn-mb gpn-gap-sm">' +
        '<div><strong class="gpn-text-lg gpn-text-cyan">' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ')</strong>' +
          (d.linkedCustomerId ? ' <span class="gpn-badge gpn-badge-info">Linked E-Store: ' + esc(d.linkedCustomerId) + '</span>' : '') +
          '<div class="gpn-muted gpn-text-sm">' + esc(s.Class) + ' • ' + esc(s.Mode) + (hasOffline ? (' • ' + esc(batchTierLabel(s.Batch_Tier))) : '') + ' • DOJ: ' + esc(s.DOJ || '-') + ' • Parent: ' + esc(pr ? (pr.Parent_Name + ' (' + pr.Parent_ID + ')') : (s.Father_Name || '-')) + '</div></div>' +
        '<div class="gpn-flex gpn-gap-sm">' +
          '<select class="gpn-select" id="s360Sess"><option value="ALL">All Sessions</option>' +
            d.availableSessions.map((ss) => '<option value="' + esc(ss) + '"' + (d.sessionFilter === ss ? ' selected' : '') + '>' + esc(ss) + '</option>').join('') +
          '</select>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btn360Print">' + iconHtml(ICO.print, 'icon-print') + '<span>Print 360° PDF</span></button>' +
        '</div></div>' +

      kpiHtml +

      '<div class="gpn-card gpn-mb"><strong>' + (isOnlineOnly ? ('Online Exams (' + d.onlineResults.length + ')') : (isOfflineOnly ? ('Offline Monthly Tests (' + d.offlineScores.length + ')') : ('Offline Tests (' + d.offlineScores.length + ') &amp; Online Exams (' + d.onlineResults.length + ')'))) + '</strong>' +
        '<div class="gpn-table-wrap gpn-mt-sm"><table class="gpn-table"><thead><tr><th>Mode</th><th>Test</th><th>Type</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
        (shownScores.length
          ? shownScores.map((x) => '<tr><td>' + esc(x.Mode) + '</td><td>' + esc(x.Test_Title) + '</td><td>' + esc(x.Test_Type) + '</td><td>' + esc(x.Marks_Obtained) + '/' + esc(x.Max_Marks) + '</td><td><strong>' + esc(x.Percentage) + '%</strong></td></tr>').join('')
          : '<tr><td colspan="5">No test scores recorded yet.</td></tr>') +
        '</tbody></table></div></div>' +

      (hasOffline
        ? '<div class="gpn-card"><strong>Fee Cycles (' + d.fees.cycles.length + ')</strong>' +
          '<div class="gpn-table-wrap gpn-mt-sm"><table class="gpn-table"><thead><tr><th>Cycle</th><th>Due Date (IST)</th><th>Fee</th><th>Status</th><th>Receipt</th></tr></thead><tbody>' +
          d.fees.cycles.map((c, idx) => {
            const isPaid = c.Payment_Status === 'PAID';
            const realRcp = isPaid && !isSyntheticReceipt(c.Receipt_No, c.Payment_Mode);
            const rcpCell = realRcp
              ? '<div class="gpn-flex"><code>' + esc(c.Receipt_No) + '</code><button type="button" class="gpn-btn gpn-btn-xs btnSt360Rcpt" data-cidx="' + idx + '">Receipt</button></div>'
              : (isPaid ? '<span class="gpn-badge gpn-badge-ok">Paid (Prior)</span>' : '-');
            return '<tr><td>' + esc(c.Cycle_Label) + '</td><td>' + esc(fmtIstStrict(c.Due_Date)) + '</td><td>' + formatINR(c.Cycle_Fee) + '</td><td>' + statusBadge(c.Payment_Status) + '</td><td>' + rcpCell + '</td></tr>';
          }).join('') +
          '</tbody></table></div></div>'
        : '');

    if (typeof GPN.ui.sweepBrokenImages === 'function') GPN.ui.sweepBrokenImages(body);

    body.querySelectorAll('.btnSt360Rcpt').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cyc = d.fees.cycles[Number(btn.dataset.cidx)];
        if (cyc) printFeeReceiptPdf(s, cyc, { remainingCycles: unpaidCycles, remainingBalance: unpaidSum });
      });
    });
    body.querySelector('#s360Sess').addEventListener('change', (e) => openStudent360Modal(studentId, e.target.value));
    body.querySelector('#btn360Print').addEventListener('click', () => {
      const pdfParts = isOnlineOnly
        ? ['<strong>Test Attendance:</strong> ' + onlineDone + '/' + onlineTotal, '<strong>Exam Wallet:</strong> ' + formatINR(d.wallet.balance)]
        : (isOfflineOnly
          ? ['<strong>Attendance:</strong> ' + d.attendance.presentDays + '/' + d.attendance.totalDays + ' (' + d.attendance.percentage + '%)', '<strong>GPN Center Fees Paid:</strong> ' + formatINR(d.fees.paidTotal) + ' (Pending: ' + formatINR(d.fees.pendingTotal) + ')']
          : ['<strong>Attendance:</strong> ' + d.attendance.presentDays + '/' + d.attendance.totalDays + ' (' + d.attendance.percentage + '%)', '<strong>GPN Center Fees Paid:</strong> ' + formatINR(d.fees.paidTotal) + ' (Pending: ' + formatINR(d.fees.pendingTotal) + ')', '<strong>Exam Wallet:</strong> ' + formatINR(d.wallet.balance)]);
      const html =
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(getPrintLogo()) + '" alt="Guided Path Noida"><div><h2>Guided Path Noida — Student 360° Summary</h2><div class="meta">' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ') • ' + esc(s.Class) + ' • ' + esc(s.Mode) + ' • Session: ' + esc(d.sessionFilter) + ' • ' + esc(d.generatedAt) + '</div></div></div></div>' +
        '<div class="box">' + pdfParts.join(' &nbsp;|&nbsp; ') + '</div>' +
        '<div class="box"><h3>Academic Scores</h3><table><thead><tr><th>Mode</th><th>Test</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
        (shownScores.length
          ? shownScores.map((x) => '<tr><td>' + esc(x.Mode) + '</td><td>' + esc(x.Test_Title) + '</td><td>' + esc(x.Marks_Obtained) + '/' + esc(x.Max_Marks) + '</td><td>' + esc(x.Percentage) + '%</td></tr>').join('')
          : '<tr><td colspan="4">No scores recorded yet.</td></tr>') +
        '</tbody></table></div>' +
        '<div class="box"><div class="meta"><strong>Office Hours:</strong> ' + esc(getLiveOfficeHours('en')) + ' &middot; www.GuidedPathNoida.in</div></div>';
      printPureWhitePdf('Student 360 — ' + s.Student_ID, html);
    });
  }

  async function openHardDeleteModal(studentId, onDeleted) {
    openModal('Hard Delete Preview — ' + studentId, loading('Calculating impact across database tables...'), { size: 'sm' });
    const prev = await GPN.api('maintenance.hardDelete.preview', { studentId });
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!prev.ok) { body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(prev.error) + '</div>'; return; }

    const p = prev.data || {};
    const wd = p.willDelete || {};
    body.innerHTML =
      '<div class="gpn-alert gpn-alert-warn">' + esc(p.notice || 'A JSON archive is saved before permanent deletion.') + '</div>' +
      '<div class="gpn-act-summary gpn-att-scroll">' +
        Object.keys(wd).map((k) => '<div class="gpn-between"><span>' + esc(k) + '</span><strong>' + esc(wd[k]) + '</strong></div>').join('') +
      '</div>' +
      '<div class="gpn-field gpn-mt"><label for="hdConfirmInp">Type <strong>DELETE</strong> to confirm permanent removal:</label><input class="gpn-input" id="hdConfirmInp" placeholder="DELETE" autocomplete="off"></div>' +
      '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-block gpn-mt" id="btnExecHd" disabled>Permanently Delete ' + esc(studentId) + '</button>';

    const inp = body.querySelector('#hdConfirmInp');
    const btn = body.querySelector('#btnExecHd');
    inp.addEventListener('input', () => {
      const v = inp.value.trim().toUpperCase();
      btn.disabled = !(v === 'DELETE' || v === ('DELETE-' + studentId).toUpperCase());
    });
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.textContent = 'Archiving & Deleting...';
      const r = await GPN.api('maintenance.hardDelete.execute', { studentId, confirmText: inp.value.trim().toUpperCase() });
      if (r.ok) {
        closeModal(true);
        toast('Deleted ' + studentId + (r.data && r.data.archiveFile ? ' (Archive: ' + r.data.archiveFile + ')' : ''), 'ok');
        if (onDeleted) onDeleted();
      } else {
        btn.disabled = false;
        btn.textContent = 'Permanently Delete ' + studentId;
        toast(r.error || 'Hard delete failed.', 'err');
      }
    });
  }

  async function openStudentFormModalLazy(student, lookups, onSaved, preselectedUpgradeMatch) {
    try {
      if (!NS.modals || typeof NS.modals.openStudentFormModal !== 'function') {
        await loadSubScript('mod-admin-students-list.js');
      }
      if (NS.modals && typeof NS.modals.openStudentFormModal === 'function') {
        return NS.modals.openStudentFormModal(student, lookups, onSaved, preselectedUpgradeMatch);
      }
      toast('Student editor sub-module did not register cleanly.', 'err');
    } catch (err) {
      toast((err && err.message) || 'Could not load student form module.', 'err');
    }
  }

  /* ==========================================================================
   * SHARED LOOKUPS (Active Faculty & Offline Batches)
   * ========================================================================== */
  async function loadLookups() {
    const [admRes, batRes] = await Promise.all([
      GPN.api('master.admins.list'),
      GPN.api('offline.batches.list', { status: 'ACTIVE' })
    ]);
    const admins = ((admRes.ok && admRes.data && admRes.data.admins) || [])
      .filter((a) => String(a.Admin_Status || a.status || '').toUpperCase() === 'ACTIVE');
    const batches = (batRes.ok && batRes.data && batRes.data.batches) || [];
    return { admins, batches };
  }

  /* ==========================================================================
   * SHARED NAMESPACE EXPORT FOR SUB-MODULES
   * ========================================================================== */
  const NS = global.GPN_ADMIN_STUDENTS = global.GPN_ADMIN_STUDENTS || {};
  NS.tabs = NS.tabs || {};
  NS.modals = NS.modals || {};
  Object.assign(NS, {
    ICO,
    iconHtml,
    getPrintLogo,
    getLiveOfficeHours,
    normalizeBatchTier,
    batchTierLabel,
    isSyntheticReceipt,
    loadFeeMatrixCached,
    lookupMatrixFee,
    loadSubScript,
    fmtIstStrict,
    waHref,
    downloadCsv,
    parseDelimitedRows,
    isLikelyEmail,
    normalizePaidTillMonth,
    getStudentFeeMeta,
    sortUnpaidCyclesAsc,
    printFeeReceiptPdf,
    printCombinedFeeReceiptPdf,
    normalizeSummary360,
    openWelcomeKitLocal,
    resetAccountPassword,
    openStudent360Modal,
    openHardDeleteModal,
    openStudentFormModal: openStudentFormModalLazy
  });

  /* ==========================================================================
   * TAB REGISTRY (Maps Each Tab to Its Sub-Module)
   * ========================================================================== */
  const TAB_SCRIPTS = {
    students: 'mod-admin-students-list.js',
    admissions: 'mod-admin-admissions.js',
    bulk: 'mod-admin-students-bulk.js',
    parents: 'mod-admin-parents.js',
    customers: 'mod-admin-directory.js',
    contacts: 'mod-admin-directory.js',
    promote: 'mod-admin-directory.js'
  };

  /* ==========================================================================
   * MODULE ENTRY POINT
   * ========================================================================== */
  async function render(container, user) {
    injectStudentsStyles();
    const isSuper = Boolean(user && user.role === 'SUPER_ADMIN');
    let activeTab = 'students';
    let renderSeq = 0;
    const lookups = await loadLookups();

    container.innerHTML =
      '<div class="gpn-tabs">' +
        '<button type="button" class="gpn-tab-btn active" data-tab="students">' + iconHtml(ICO.students, 'student-portal') + '<span>Students</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="admissions">' + iconHtml(ICO.admissions, 'icon-admission-form') + '<span>Admissions</span> <span id="admTabBadge" class="gpn-badge gpn-badge-warn gpn-hidden"></span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="bulk">' + iconHtml(ICO.bulk, 'icon-study-files') + '<span>Bulk Register</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="parents">' + iconHtml(ICO.parents, 'parent-portal') + '<span>Parents &amp; Presets</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="customers">' + iconHtml(ICO.customers, 'estore-shop') + '<span>Customers (U)</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="contacts">' + iconHtml(ICO.contacts, 'icon-profile') + '<span>Contact Directory</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="promote">' + iconHtml(ICO.promote, 'icon-toppers-leaderboard') + '<span>Promotion Roster</span></button>' +
      '</div>' +
      '<div id="stModBody">' + skeletonCards(3) + '</div>';

    if (typeof GPN.ui.sweepBrokenImages === 'function') GPN.ui.sweepBrokenImages(container);

    function updateAdmTabBadge(pendingCnt) {
      const b = container.querySelector('#admTabBadge');
      if (!b) return;
      const n = Number(pendingCnt || 0);
      b.textContent = n > 0 ? String(n) : '';
      b.classList.toggle('gpn-hidden', n <= 0);
    }

    /* Warm background prefetch: pending admissions count, Welcome Kit & Fee Matrix */
    GPN.api('admissions.list', { status: 'PENDING', search: '' }, { silentAuthRedirect: true })
      .then((r) => { if (r && r.ok && r.data && r.data.counts) updateAdmTabBadge(r.data.counts.pending); })
      .catch(() => {});
    loadSubScript('mod-welcome-kit.js').catch(() => {});
    loadFeeMatrixCached(false).catch(() => {});

    const bodyEl = container.querySelector('#stModBody');

    async function loadTab() {
      const tabKey = activeTab;
      const mySeq = ++renderSeq;
      const scriptFile = TAB_SCRIPTS[tabKey];
      if (!scriptFile) {
        bodyEl.innerHTML = empty('Unknown tab requested.');
        return;
      }

      if (typeof NS.tabs[tabKey] !== 'function') {
        bodyEl.innerHTML = skeletonCards(3);
        try {
          await loadSubScript(scriptFile);
        } catch (err) {
          if (mySeq !== renderSeq) return;
          bodyEl.innerHTML =
            '<div class="gpn-alert gpn-alert-err">' +
              esc((err && err.message) || ('Failed to load ' + scriptFile)) +
              '<div class="gpn-mt-sm"><button type="button" class="gpn-btn gpn-btn-sm" id="btnRetrySubTab">Retry</button></div>' +
            '</div>';
          const retryBtn = bodyEl.querySelector('#btnRetrySubTab');
          if (retryBtn) retryBtn.addEventListener('click', loadTab);
          return;
        }
      }

      if (mySeq !== renderSeq) return;
      const handler = NS.tabs[tabKey];
      if (typeof handler !== 'function') {
        bodyEl.innerHTML = '<div class="gpn-alert gpn-alert-err">Sub-module <strong>' + esc(scriptFile) + '</strong> did not register tab handler "' + esc(tabKey) + '".</div>';
        return;
      }

      return handler(bodyEl, {
        isSuper,
        user,
        lookups,
        updateAdmTabBadge
      });
    }

    container.querySelectorAll('.gpn-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (activeTab === btn.dataset.tab) return;
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        scrollAdminTopInstant();
        loadTab();
      });
    });

    loadTab();
  }

  global.GPN_MODULES = global.GPN_MODULES || {};
  global.GPN_MODULES['admin-students'] = { render };
})(window);
