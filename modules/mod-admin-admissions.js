/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-admin-admissions.js
 * Role: Offline Admissions Queue & Approve/Enroll Modal
 * Companion: modules/mod-admin-admissions-modals.js (GPN_ADMIN_ADMISSIONS_MODALS)
 * Chat B Fixes: Batch Tier & Session Matrix / Quoted Monthly Fee badges in
 * queue, auto-filled Monthly Center Fee in Approve & Enroll (with live matrix
 * sync & manual concession override), and batchTier persistence on approval.
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes,
 * 4 honest button variants only (.gpn-btn / -primary / -ok / -danger).
 * ============================================================================ */

(function (global) {
  'use strict';

  const NS = global.GPN_ADMIN_STUDENTS = global.GPN_ADMIN_STUDENTS || {};
  NS.tabs = NS.tabs || {};

  const {
    esc, formatINR, todayISTStr, isValidPhone10, cleanPhone10,
    classOptionsHtml, statusBadge, toast, openModal, closeModal,
    confirm: confirmDialog, loading, empty, skeletonCards
  } = GPN.ui;

  const FORM_PUBLIC_URL = 'https://my.guidedpathnoida.in/admission.html';

  function sweep(node) {
    if (node && typeof GPN.ui.sweepBrokenImages === 'function') GPN.ui.sweepBrokenImages(node);
  }

  /* 01. DEFENSIVE COMPANION LOADER & FEE MATRIX HELPERS */
  let _admModalsPromise = null;
  async function ensureAdmModals() {
    if (global.GPN_ADMIN_ADMISSIONS_MODALS) return global.GPN_ADMIN_ADMISSIONS_MODALS;
    if (NS.admModals) return NS.admModals;
    if (!_admModalsPromise) {
      const rel = 'modules/mod-admin-admissions-modals.js';
      if (global.GPN_BOOT && typeof global.GPN_BOOT.loadScript === 'function') {
        _admModalsPromise = global.GPN_BOOT.loadScript(rel);
      } else {
        _admModalsPromise = new Promise((resolve, reject) => {
          const s = document.createElement('script');
          const ver = (global.GPN && global.GPN.VERSION) || '2026.6.1';
          const base = (global.GPN && typeof global.GPN.resolveAsset === 'function')
            ? global.GPN.resolveAsset(rel) : ('./' + rel);
          s.src = base + '?v=' + encodeURIComponent(ver);
          s.async = false;
          s.onload = () => resolve();
          s.onerror = () => reject(new Error('Could not load mod-admin-admissions-modals.js'));
          (document.head || document.documentElement).appendChild(s);
        });
      }
      _admModalsPromise = _admModalsPromise.catch((err) => { _admModalsPromise = null; throw err; });
    }
    await _admModalsPromise;
    return global.GPN_ADMIN_ADMISSIONS_MODALS || NS.admModals || null;
  }

  function isUpgrade(a) {
    return Boolean(a && (a.is_online_upgrade === true || a.isOnlineUpgrade === true || String(a.is_online_upgrade || '').toUpperCase() === 'TRUE'));
  }

  function normTier(raw) {
    const v = (raw && typeof raw === 'object') ? (raw.batch_tier || raw.batchTier || raw.Batch_Tier || 'STANDARD') : (raw || 'STANDARD');
    return String(v).trim().toUpperCase() === 'PREMIUM' ? 'PREMIUM' : 'STANDARD';
  }

  function tierLabel(tier) {
    return normTier(tier) === 'PREMIUM' ? 'Premium (Max 12)' : 'Standard (20–25)';
  }

  function getAppFeeInfo(a, MODALS) {
    if (MODALS && typeof MODALS.resolveApplicationFeeInfo === 'function') return MODALS.resolveApplicationFeeInfo(a);
    const tier = normTier(a);
    const mFee = Number((a && (a.matrix_fee ?? a.matrixFee)) || 0);
    const qFee = Number((a && (a.quoted_monthly_fee ?? a.quotedMonthlyFee)) || 0);
    const amount = mFee > 0 ? Math.round(mFee) : (qFee > 0 ? Math.round(qFee) : 0);
    return { tier, tierLabel: tierLabel(tier), amount, source: mFee > 0 ? 'matrix' : (qFee > 0 ? 'quoted' : 'none') };
  }

  function lookupMatrixFee(rows, board, className, tier) {
    if (!Array.isArray(rows) || !rows.length) return 0;
    const bLow = String(board || 'CBSE').trim().toLowerCase();
    const cLow = String(className || '').trim().toLowerCase();
    const tUp = normTier(tier);
    const hit = rows.find((r) =>
      String(r.board || r.Board || '').trim().toLowerCase() === bLow &&
      String(r.class_name || r.className || r.Class || '').trim().toLowerCase() === cLow &&
      normTier(r.batch_tier || r.batchTier) === tUp
    );
    const fee = Number(hit && (hit.monthly_fee ?? hit.monthlyFee ?? hit.fee));
    return Number.isFinite(fee) && fee > 0 ? Math.round(fee) : 0;
  }

  /* 02. TAB 2: OFFLINE ADMISSION APPLICATIONS QUEUE */
  async function renderAdmissionsTab(el, ctx) {
    const isSuper = Boolean(ctx && ctx.isSuper);
    const lookups = (ctx && ctx.lookups) || { admins: [], batches: [] };
    const onCountUpdated = ctx && ctx.updateAdmTabBadge;
    const ICO = NS.ICO || {};
    const iconHtml = NS.iconHtml || (() => '');

    const MODALS = await ensureAdmModals();
    if (!MODALS) {
      el.innerHTML = '<div class="gpn-alert gpn-alert-err">Admissions modal helper could not be loaded. Please refresh.</div>';
      return;
    }

    let statusFilter = 'PENDING';
    let lastApps = [];
    let lastCounts = { pending: 0, enrolled: 0, rejected: 0, total: 0 };

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header gpn-mb-sm">' +
          '<h3 class="gpn-card-title">' + iconHtml(ICO.admissions, 'icon-admission-form', 'gpn-r2-ico-sm') + '<span>Offline Admission Applications</span></h3>' +
          '<div class="gpn-flex gpn-gap-xs">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs" id="btnAdmConfig">Form Settings</button>' +
            '<button type="button" class="gpn-btn gpn-btn-xs" id="btnAdmCopyUrl">Copy Form Link</button>' +
            '<a class="gpn-btn gpn-btn-xs" href="./admission.html">Open Form</a>' +
            '<button type="button" class="gpn-btn gpn-btn-xs" id="btnAdmRefresh">Refresh</button>' +
          '</div>' +
        '</div>' +
        '<div class="gpn-adm-subbar">' +
          '<div class="gpn-adm-pills" id="admStatusPills">' +
            '<button type="button" class="gpn-adm-pillbtn active" data-st="PENDING">Pending (<span id="admCntPend">0</span>)</button>' +
            '<button type="button" class="gpn-adm-pillbtn" data-st="ENROLLED">Enrolled (<span id="admCntEnr">0</span>)</button>' +
            '<button type="button" class="gpn-adm-pillbtn" data-st="REJECTED">Rejected (<span id="admCntRej">0</span>)</button>' +
            '<button type="button" class="gpn-adm-pillbtn" data-st="ALL">All (<span id="admCntAll">0</span>)</button>' +
          '</div>' +
          '<input class="gpn-input gpn-maxw-sm" id="fAdmSearch" placeholder="Search AD-ID, student, father, phone, school...">' +
        '</div>' +
        '<div id="admListWrap">' + skeletonCards(2) + '</div>' +
      '</div>';

    sweep(el);
    const wrap = el.querySelector('#admListWrap');

    function updateCountsUI(c) {
      lastCounts = c || { pending: 0, enrolled: 0, rejected: 0, total: 0 };
      const setTxt = (id, v) => { const n = el.querySelector('#' + id); if (n) n.textContent = String(Number(v || 0)); };
      setTxt('admCntPend', lastCounts.pending);
      setTxt('admCntEnr', lastCounts.enrolled);
      setTxt('admCntRej', lastCounts.rejected);
      setTxt('admCntAll', lastCounts.total);
      if (typeof onCountUpdated === 'function') onCountUpdated(lastCounts.pending);
    }

    async function loadAdmissions() {
      wrap.innerHTML = skeletonCards(2);
      const q = el.querySelector('#fAdmSearch').value.trim();
      const r = await GPN.api('admissions.list', { status: statusFilter, search: q });
      if (!r.ok) {
        wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error || 'Could not load admission applications.') + '</div>';
        return;
      }
      const d = r.data || {};
      lastApps = Array.isArray(d.applications) ? d.applications : [];
      if (d.counts) updateCountsUI(d.counts);

      if (!lastApps.length) {
        wrap.innerHTML = empty(statusFilter === 'PENDING' ? 'No pending offline admission applications right now.' : 'No admission applications match the selected filter.');
        return;
      }

      wrap.innerHTML = lastApps.map((a) => {
        const st = String(a.status || 'PENDING').toUpperCase();
        const stCls = st === 'ENROLLED' ? 'st-enrolled' : (st === 'REJECTED' ? 'st-rejected' : 'st-pending');
        const wa = typeof NS.waHref === 'function' ? NS.waHref(a.parent_whatsapp || a.parent_phone) : '';
        const upg = isUpgrade(a);
        const feeInfo = getAppFeeInfo(a, MODALS);
        const flags = [];

        if (upg) flags.push('<span class="gpn-adm-flag is-warn">Online Student Upgrade &rarr; BOTH' + (a.matchedStudentId ? (' (' + esc(a.matchedStudentId) + ')') : '') + '</span>');
        if (st === 'PENDING' && a.matchedParent) flags.push('<span class="gpn-adm-flag is-sib">Sibling Match: ' + esc(a.matchedParent.parentId) + ' (' + esc(a.matchedParent.fullName) + ')' + (a.matchedParent.linkedList ? (' &middot; Linked: ' + esc(a.matchedParent.linkedList)) : '') + '</span>');
        if (st === 'PENDING' && a.is_sibling_claim) flags.push('<span class="gpn-adm-flag is-info">Parent Marked Sibling</span>');
        if (st === 'PENDING' && a.emailMismatch && a.matchedParent) flags.push('<span class="gpn-adm-flag is-warn">Email Differs: Form (' + esc(a.parent_email) + ') vs ' + esc(a.matchedParent.parentId) + ' (' + esc(a.matchedParent.email) + ')</span>');
        if (st === 'PENDING' && a.duplicateStudent) flags.push('<span class="gpn-adm-flag is-dup">Possible Duplicate: ' + esc(a.duplicateStudent.studentId) + ' (' + esc(a.duplicateStudent.className) + ' &middot; ' + esc(a.duplicateStudent.mode) + ')</span>');
        if (st === 'PENDING' && a.matchedCustomer) flags.push('<span class="gpn-adm-flag is-info">E-Store Customer: ' + esc(a.matchedCustomer.customerId) + '</span>');
        if (st === 'ENROLLED' && a.enrolled_student_id) flags.push('<span class="gpn-adm-flag is-sib">Enrolled &rarr; ' + esc(a.enrolled_student_id) + (a.enrolled_parent_id ? (' &middot; Parent ' + esc(a.enrolled_parent_id)) : '') + (upg ? ' (BOTH)' : '') + '</span>');
        if (st === 'REJECTED' && a.rejection_reason) flags.push('<span class="gpn-adm-flag is-dup">Rejected: ' + esc(a.rejection_reason) + '</span>');

        return (
          '<div class="gpn-adm-card ' + stCls + '">' +
            '<div class="gpn-sc-top">' +
              '<div class="gpn-sc-title">' +
                '<span class="gpn-sc-id">' + esc(a.application_id) + '</span>' +
                '<span class="gpn-sc-name">' + esc(a.student_name) + '</span>' +
                statusBadge(st) +
                '<span class="gpn-badge ' + (feeInfo.tier === 'PREMIUM' ? 'gpn-badge-gold' : 'gpn-badge-info') + '">' + esc(tierLabel(feeInfo.tier)) + '</span>' +
                (feeInfo.amount > 0 ? '<span class="gpn-badge gpn-badge-ok">' + esc(formatINR(feeInfo.amount)) + '/mo</span>' : '') +
                (upg ? '<span class="gpn-badge gpn-badge-gold">Online Upgrade</span>' : '') +
              '</div>' +
              '<div class="gpn-sc-right"><span class="gpn-muted gpn-text-xs gpn-nowrap">' + esc(a.session_label || '') + ' &middot; ' + esc(a.submitted_display || '') + '</span></div>' +
            '</div>' +
            '<div class="gpn-sc-meta">' +
              '<span><strong>' + esc(a.class_name) + '</strong> (' + esc(a.board) + ')</span><span class="sep">&middot;</span>' +
              '<span>' + esc(a.gender) + ' &middot; DOB: ' + esc(a.dob_display || '-') + '</span><span class="sep">&middot;</span>' +
              '<span>' + esc(a.language_pref || 'English') + '</span><span class="sep">&middot;</span>' +
              '<span>' + esc(a.school_name) + '</span>' +
            '</div>' +
            '<div class="gpn-sc-meta gpn-mt-xs">' +
              '<span>Father: <strong class="gpn-text-strong">' + esc(a.father_name) + '</strong> &middot; Mother: ' + esc(a.mother_name) + '</span><span class="sep">&middot;</span>' +
              '<span class="phone-num">' + esc(a.parent_phone) + '</span>' +
              (wa ? '<a class="gpn-sc-pill gpn-sc-pill-wa" href="' + esc(wa) + '" target="_blank" rel="noopener noreferrer">WA</a>' : '') +
              (a.parent_email ? '<span class="sep">&middot;</span><span>' + esc(a.parent_email) + '</span>' : '') +
            '</div>' +
            (a.queries ? '<div class="gpn-act-summary gpn-mt-sm gpn-mb-0 gpn-text-xs"><strong>Parent Query:</strong> ' + esc(a.queries) + '</div>' : '') +
            (flags.length ? '<div class="gpn-adm-flags">' + flags.join('') + '</div>' : '') +
            '<div class="gpn-sc-actions">' +
              (st === 'PENDING'
                ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs btnAdmApprove" data-id="' + esc(a.application_id) + '">' + (upg ? 'Upgrade &amp; Enroll' : 'Approve &amp; Enroll') + '</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnAdmEdit" data-id="' + esc(a.application_id) + '">Edit Form</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-xs btnAdmView" data-id="' + esc(a.application_id) + '">Full Details</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnAdmReject" data-id="' + esc(a.application_id) + '">Reject</button>'
                : '') +
              (st === 'ENROLLED'
                ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnAdmWk" data-sid="' + esc(a.enrolled_student_id) + '" data-name="' + esc(a.student_name) + '">' + iconHtml(ICO.print, 'icon-print') + '<span>Welcome Kit PDF</span></button>' +
                  '<button type="button" class="gpn-btn gpn-btn-xs btnAdm360" data-sid="' + esc(a.enrolled_student_id) + '">360° Profile</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-xs btnAdmView" data-id="' + esc(a.application_id) + '">Application Slip</button>'
                : '') +
              (st === 'REJECTED' ? '<button type="button" class="gpn-btn gpn-btn-xs btnAdmView" data-id="' + esc(a.application_id) + '">Full Details</button>' : '') +
              (isSuper && st !== 'ENROLLED' ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnAdmDel" data-id="' + esc(a.application_id) + '" title="Delete spam/test entry">Delete</button>' : '') +
            '</div>' +
          '</div>'
        );
      }).join('');

      sweep(wrap);

      wrap.querySelectorAll('.btnAdmApprove').forEach((b) => b.addEventListener('click', () => {
        const app = lastApps.find((x) => x.application_id === b.dataset.id);
        if (app) openApproveAdmissionModal(app, lookups, loadAdmissions, MODALS);
      }));
      wrap.querySelectorAll('.btnAdmEdit').forEach((b) => b.addEventListener('click', () => {
        const app = lastApps.find((x) => x.application_id === b.dataset.id);
        if (app) MODALS.openEditAdmissionModal(app, loadAdmissions);
      }));
      wrap.querySelectorAll('.btnAdmView').forEach((b) => b.addEventListener('click', () => {
        const app = lastApps.find((x) => x.application_id === b.dataset.id);
        if (app) MODALS.openAdmissionDetailsModal(app, loadAdmissions);
      }));
      wrap.querySelectorAll('.btnAdmReject').forEach((b) => b.addEventListener('click', () => {
        const app = lastApps.find((x) => x.application_id === b.dataset.id);
        if (app) MODALS.openRejectAdmissionModal(app, loadAdmissions);
      }));
      wrap.querySelectorAll('.btnAdmWk').forEach((b) => b.addEventListener('click', () => {
        if (b.dataset.sid && typeof NS.openWelcomeKitLocal === 'function') NS.openWelcomeKitLocal(b.dataset.sid, b.dataset.name || b.dataset.sid);
      }));
      wrap.querySelectorAll('.btnAdm360').forEach((b) => b.addEventListener('click', () => {
        if (b.dataset.sid && typeof NS.openStudent360Modal === 'function') NS.openStudent360Modal(b.dataset.sid);
      }));
      wrap.querySelectorAll('.btnAdmDel').forEach((b) => b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Application ' + b.dataset.id + '?', 'Permanently removes this non-enrolled admission entry (spam/test cleanup).', { requireText: 'DELETE', danger: true });
        if (!ok) return;
        const dr = await GPN.api('admissions.delete', { applicationId: b.dataset.id, confirmText: 'DELETE' });
        if (dr.ok) { toast('Application ' + b.dataset.id + ' deleted.', 'ok'); loadAdmissions(); }
        else toast(dr.error || 'Delete failed.', 'err');
      }));
    }

    el.querySelectorAll('#admStatusPills .gpn-adm-pillbtn').forEach((btn) => {
      btn.addEventListener('click', () => {
        statusFilter = btn.dataset.st;
        el.querySelectorAll('#admStatusPills .gpn-adm-pillbtn').forEach((b) => b.classList.toggle('active', b === btn));
        loadAdmissions();
      });
    });

    let admSearchT = null;
    el.querySelector('#fAdmSearch').addEventListener('input', () => { clearTimeout(admSearchT); admSearchT = setTimeout(loadAdmissions, 220); });
    el.querySelector('#btnAdmRefresh').addEventListener('click', loadAdmissions);
    el.querySelector('#btnAdmConfig').addEventListener('click', () => MODALS.openAdmissionConfigModal());
    el.querySelector('#btnAdmCopyUrl').addEventListener('click', async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(FORM_PUBLIC_URL);
          toast('Copied: ' + FORM_PUBLIC_URL, 'ok');
          return;
        }
      } catch (e) {}
      global.prompt('Copy Admission Form URL:', FORM_PUBLIC_URL);
    });

    loadAdmissions();
  }

  /* 03. APPROVE & ENROLL MODAL (MATRIX FEE AUTO-FILL + BATCH TIER + UPGRADE) */
  async function openApproveAdmissionModal(app, lookups, onEnrolled, MODALS) {
    const ICO = NS.ICO || {};
    const iconHtml = NS.iconHtml || (() => '');
    const a = app || {};
    const upg = isUpgrade(a);
    const defaultMode = upg ? 'BOTH' : 'OFFLINE';
    const feeInfo = getAppFeeInfo(a, MODALS);

    openModal('Approve & Enroll — ' + a.application_id + ' (' + a.student_name + ')', loading('Loading enrollment form, fee matrix & parents directory...'), { size: 'lg' });

    const [parentsList, matRes] = await Promise.all([
      MODALS.loadParentsCacheForAdmissions(),
      GPN.api('fees.matrix.get', { sessionLabel: a.session_label || '' }, { silentAuthRedirect: true })
    ]);
    const body = document.getElementById('gpnModalBody');
    if (!body) return;

    const matrixRows = (matRes && matRes.ok && matRes.data && Array.isArray(matRes.data.rows || matRes.data.matrix))
      ? (matRes.data.rows || matRes.data.matrix) : [];
    const liveMatrixMatch = lookupMatrixFee(matrixRows, a.board || 'CBSE', a.class_name || 'Class 10', feeInfo.tier);
    const initialFee = feeInfo.amount > 0 ? feeInfo.amount : liveMatrixMatch;
    const initialFeeSource = feeInfo.source === 'matrix' || (feeInfo.amount === 0 && liveMatrixMatch > 0)
      ? 'Session Fee Matrix'
      : (feeInfo.source === 'quoted' ? 'Quoted on Admission Form' : 'Manual Entry');

    const dobIso = String(a.dob_iso || (a.dob ? String(a.dob).slice(0, 10) : '')).slice(0, 10);
    const matchedPid = (a.matchedParent && a.matchedParent.parentId) ? a.matchedParent.parentId : '';
    const parentOpts = '<option value="">-- New Parent / Auto-Match by Mobile --</option>' +
      parentsList.map((pr) => '<option value="' + esc(pr.parentId) + '"' + (pr.parentId === matchedPid ? ' selected' : '') + '>' + esc(pr.parentId) + ' — ' + esc(pr.fullName) + ' (' + esc(pr.phone) + (pr.email ? (' &middot; ' + esc(pr.email)) : '') + ')</option>').join('');

    const batchOpts = '<option value="">-- Decoupled / Assign Later --</option>' +
      (lookups.batches || []).map((b) => {
        const bId = b.Batch_ID || b.batch_id || '';
        const bName = b.Batch_Name || b.batch_name || '';
        const bCls = b.Class || b.class_name || '';
        return '<option value="' + esc(bName) + '" data-bid="' + esc(bId) + '">' + esc(bName) + (bCls ? ' (' + esc(bCls) + ')' : '') + '</option>';
      }).join('');

    const teacherOpts = (lookups.admins || []).map((ad) =>
      '<option value="' + esc(ad.Admin_ID) + '"' + (ad.Admin_ID === 'T0001' ? ' selected' : '') + '>' + esc(ad.Display_Name) + ' (' + esc(ad.Admin_ID) + ')</option>'
    ).join('');

    body.innerHTML =
      (upg ? '<div class="gpn-alert gpn-alert-warn gpn-mt-0 gpn-text-sm"><strong>Online Student Upgrade Request:</strong> Applicant requested an upgrade from an existing Online Student account to <strong>Offline + Online (BOTH)</strong>. Mode is pre-selected to <strong>BOTH</strong>.</div>' : '') +
      '<div id="aaParentBannerWrap"></div>' +
      (a.duplicateStudent
        ? '<div class="gpn-alert gpn-alert-err gpn-mt-0 gpn-text-sm"><strong>Possible Duplicate Student:</strong> <strong>' + esc(a.duplicateStudent.studentId) + '</strong> (' + esc(a.duplicateStudent.fullName) + ' &middot; ' + esc(a.duplicateStudent.className) + ' &middot; ' + esc(a.duplicateStudent.mode) + ' &middot; ' + esc(a.duplicateStudent.status) + ').' +
          '<label class="gpn-flex gpn-mt-sm gpn-fw-700"><input type="checkbox" id="admAllowDup"> Confirm enrolling / upgrading anyway</label></div>'
        : '') +

      '<form id="frmAdmApprove">' +
        '<div class="gpn-field gpn-mb"><label for="aaLinkParent">Link to Existing Parent Account (Selecting auto-syncs permanent Phone &amp; Email)</label><select class="gpn-select" id="aaLinkParent">' + parentOpts + '</select></div>' +
        '<div id="aaEmailMismatchBox" class="gpn-hidden"></div>' +

        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="aaName">Student Full Name *</label><input class="gpn-input" id="aaName" value="' + esc(a.student_name || '') + '" required></div>' +
          '<div class="gpn-field"><label for="aaFather">Father / Guardian Name *</label><input class="gpn-input" id="aaFather" value="' + esc(a.father_name || '') + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="aaPhone">Parent 10-Digit Mobile *</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="aaPhone" value="' + esc(a.parent_phone || '') + '" required></div>' +
          '<div class="gpn-field"><label for="aaEmail">Parent Email *</label><input class="gpn-input" type="email" id="aaEmail" value="' + esc(a.parent_email || '') + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="aaClass">Class (Locked) *</label><select class="gpn-select" id="aaClass" required>' + classOptionsHtml(a.class_name || 'Class 10') + '</select></div>' +
          '<div class="gpn-field"><label for="aaBoard">Board *</label><select class="gpn-select" id="aaBoard">' + ['CBSE', 'UP Board', 'ICSE', 'NIOS'].map((bd) => '<option value="' + bd + '"' + ((a.board || 'CBSE') === bd ? ' selected' : '') + '>' + bd + '</option>').join('') + '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="aaTier">Batch Tier *</label><select class="gpn-select" id="aaTier">' +
            '<option value="STANDARD"' + (feeInfo.tier === 'STANDARD' ? ' selected' : '') + '>Standard Batch (20–25 students)</option>' +
            '<option value="PREMIUM"' + (feeInfo.tier === 'PREMIUM' ? ' selected' : '') + '>Premium Batch (Max 12 students)</option>' +
          '</select></div>' +
          '<div class="gpn-field"><label for="aaMode">Coaching Mode *</label><select class="gpn-select" id="aaMode">' +
            '<option value="OFFLINE"' + (defaultMode === 'OFFLINE' ? ' selected' : '') + '>OFFLINE</option>' +
            '<option value="BOTH"' + (defaultMode === 'BOTH' ? ' selected' : '') + '>BOTH (Offline + Online)</option>' +
            '<option value="ONLINE">ONLINE (₹0)</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="aaFee">Monthly GPN Center Fee (₹) *</label><input class="gpn-input" type="number" min="0" id="aaFee" value="' + esc(defaultMode === 'ONLINE' ? 0 : initialFee) + '" required placeholder="e.g. 2500"><div id="aaFeeHint" class="gpn-muted gpn-text-xs gpn-mt-xs"></div></div>' +
          '<div class="gpn-field"><label for="aaDoj">Date of Joining (dd-MMM-yyyy) *</label><input class="gpn-input" id="aaDoj" data-gpn-date="1" value="' + esc(todayISTStr()) + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="aaTeacher">Assigned Faculty *</label><select class="gpn-select" id="aaTeacher">' + teacherOpts + '</select></div>' +
          '<div class="gpn-field"><label for="aaBatch">Assign Batch (Optional)</label><select class="gpn-select" id="aaBatch">' + batchOpts + '</select></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label for="aaSchool">School Name *</label><input class="gpn-input" id="aaSchool" value="' + esc(a.school_name || '') + '" required></div>' +

        '<details class="gpn-act-summary gpn-mt-sm gpn-mb-0">' +
          '<summary class="gpn-fw-700 gpn-text-cyan gpn-text-sm">Fix Personal &amp; Address Details (DOB: ' + esc(a.dob_display || dobIso || '-') + ' &middot; ' + esc(a.gender || '-') + ' &middot; Mother: ' + esc(a.mother_name || '-') + ')</summary>' +
          '<div class="gpn-form-row gpn-mt-sm">' +
            '<div class="gpn-field"><label for="aaDob">Date of Birth *</label><input class="gpn-input" type="date" id="aaDob" min="1995-01-01" max="2025-12-31" value="' + esc(dobIso) + '" required></div>' +
            '<div class="gpn-field"><label for="aaGender">Sex *</label><select class="gpn-select" id="aaGender">' + ['Boy', 'Girl'].map((g) => '<option value="' + g + '"' + (a.gender === g ? ' selected' : '') + '>' + g + '</option>').join('') + '</select></div>' +
          '</div>' +
          '<div class="gpn-form-row gpn-mt-sm">' +
            '<div class="gpn-field"><label for="aaMother">Mother Name *</label><input class="gpn-input" id="aaMother" value="' + esc(a.mother_name || '') + '" required></div>' +
            '<div class="gpn-field"><label for="aaOcc">Father Occupation</label><input class="gpn-input" id="aaOcc" value="' + esc(a.father_occupation || '') + '"></div>' +
          '</div>' +
          '<div class="gpn-form-row gpn-mt-sm">' +
            '<div class="gpn-field"><label for="aaLang">Language Preference</label><select class="gpn-select" id="aaLang">' + ['English', 'हिंदी'].map((lg) => '<option value="' + lg + '"' + ((a.language_pref || 'English') === lg ? ' selected' : '') + '>' + lg + '</option>').join('') + '</select></div>' +
            '<div class="gpn-field"><label for="aaWa">Alternate WhatsApp</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="aaWa" value="' + esc(a.parent_whatsapp || a.parent_phone || '') + '"></div>' +
          '</div>' +
          '<div class="gpn-field gpn-mt-sm"><label for="aaAddr">Current Address *</label><textarea class="gpn-textarea" id="aaAddr" rows="2" required>' + esc(a.current_address || '') + '</textarea></div>' +
        '</details>' +

        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="aaPaidTill">Paid Till Month (Optional Migration)</label><input class="gpn-input" id="aaPaidTill" placeholder="e.g. Nov-2026"></div>' +
          '<div class="gpn-field"><label for="aaNotes">Admin Notes</label><input class="gpn-input" id="aaNotes" value="' + esc(a.admin_notes || '') + '" placeholder="Optional enrollment notes"></div>' +
        '</div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-ok" id="btnAaSubmit">Confirm Approve &amp; Enroll Student</button>' +
          '<button type="button" class="gpn-btn" id="btnAaCancel">Cancel</button>' +
        '</div>' +
      '</form>';

    if (typeof GPN.initDatePickers === 'function') GPN.initDatePickers(body);

    const parSel = body.querySelector('#aaLinkParent');
    const parBanner = body.querySelector('#aaParentBannerWrap');
    const mismatchBox = body.querySelector('#aaEmailMismatchBox');
    const phInp = body.querySelector('#aaPhone');
    const emInp = body.querySelector('#aaEmail');
    const waInp = body.querySelector('#aaWa');
    const formOriginalEmail = String(a.parent_email || '').trim().toLowerCase();

    function syncSelectedParent(userChanged) {
      const pid = parSel.value;
      const pr = parentsList.find((x) => x.parentId === pid) || null;
      if (!pr) {
        parBanner.innerHTML = '';
        mismatchBox.className = 'gpn-hidden';
        mismatchBox.innerHTML = '';
        return;
      }
      parBanner.innerHTML =
        '<div class="gpn-alert gpn-alert-ok gpn-mt-0 gpn-text-sm">' +
          '<strong>Linked Family Account:</strong> <strong>' + esc(pr.parentId) + ' (' + esc(pr.fullName) + ')</strong> &middot; Mobile <code>' + esc(pr.phone) + '</code>' +
          (pr.email ? (' &middot; Permanent Email: <code>' + esc(pr.email) + '</code>') : '') +
          (pr.linkedStudents ? (' &middot; Linked: ' + esc(pr.linkedStudents)) : '') +
        '</div>';
      if (pr.phone) phInp.value = pr.phone;
      if (waInp && (pr.whatsapp || pr.phone)) waInp.value = pr.whatsapp || pr.phone;
      if (pr.email) emInp.value = pr.email;

      if (pr.email && formOriginalEmail && pr.email !== formOriginalEmail) {
        mismatchBox.className = 'gpn-alert gpn-alert-warn gpn-mt-0 gpn-text-sm';
        mismatchBox.innerHTML =
          '<strong>Email Auto-Synced to Permanent Parent Email:</strong><br>' +
          'Permanent ' + esc(pr.parentId) + ' email: <code>' + esc(pr.email) + '</code> (active below)<br>' +
          'Submitted form email: <code>' + esc(formOriginalEmail) + '</code>' +
          '<div class="gpn-field gpn-mt-sm gpn-mb-0"><label for="admEmailPolicy" class="gpn-text-xs">Parent Email Action:</label>' +
            '<select class="gpn-select" id="admEmailPolicy">' +
              '<option value="KEEP_EXISTING" selected>Keep Permanent Parent Email (' + esc(pr.email) + ') — Recommended</option>' +
              '<option value="UPDATE_PARENT">Overwrite ' + esc(pr.parentId) + ' Email with Form Email (' + esc(formOriginalEmail) + ')</option>' +
            '</select></div>';
        const polSel = mismatchBox.querySelector('#admEmailPolicy');
        if (polSel) polSel.addEventListener('change', () => { emInp.value = polSel.value === 'UPDATE_PARENT' ? formOriginalEmail : pr.email; });
      } else {
        mismatchBox.className = 'gpn-hidden';
        mismatchBox.innerHTML = '';
      }
      if (userChanged) toast('Synced permanent mobile & email from ' + pr.parentId, 'ok');
    }

    parSel.addEventListener('change', () => syncSelectedParent(true));
    syncSelectedParent(false);

    const modeSel = body.querySelector('#aaMode');
    const clsSel = body.querySelector('#aaClass');
    const brdSel = body.querySelector('#aaBoard');
    const tierSel = body.querySelector('#aaTier');
    const feeInp = body.querySelector('#aaFee');
    const feeHint = body.querySelector('#aaFeeHint');

    let feeManuallyEdited = false;
    let lastNonOnlineFee = initialFee;

    function refreshFeeHint(sourceNote) {
      if (!feeHint) return;
      if (modeSel.value === 'ONLINE') { feeHint.textContent = 'Online coaching mode uses ₹0 monthly center fee.'; return; }
      const liveMat = lookupMatrixFee(matrixRows, brdSel.value, clsSel.value, tierSel.value);
      const refAmt = liveMat > 0 ? liveMat : initialFee;
      if (feeManuallyEdited) {
        feeHint.textContent = 'Custom Admin override / concession active.' + (refAmt > 0 ? (' Matrix fee: ' + formatINR(refAmt) + '/mo.') : '');
      } else if (refAmt > 0) {
        feeHint.textContent = 'Auto-filled from ' + (sourceNote || initialFeeSource) + ' (' + tierLabel(tierSel.value) + '). Edit freely for any concession.';
      } else {
        feeHint.textContent = 'No published matrix fee for this combination yet — enter monthly center fee manually.';
      }
    }

    function syncModeAndMatrix(fromSelectorChange) {
      const isOn = modeSel.value === 'ONLINE';
      if (isOn) {
        if (Number(feeInp.value) > 0) lastNonOnlineFee = Number(feeInp.value);
        feeInp.value = '0';
        feeInp.readOnly = true;
        refreshFeeHint();
        return;
      }
      feeInp.readOnly = false;
      if (fromSelectorChange && !feeManuallyEdited) {
        const liveMat = lookupMatrixFee(matrixRows, brdSel.value, clsSel.value, tierSel.value);
        if (liveMat > 0) {
          feeInp.value = String(liveMat);
          lastNonOnlineFee = liveMat;
          refreshFeeHint('Session Fee Matrix');
          return;
        }
      }
      if (Number(feeInp.value || 0) === 0 && lastNonOnlineFee > 0 && !feeManuallyEdited) {
        feeInp.value = String(lastNonOnlineFee);
      }
      refreshFeeHint();
    }

    feeInp.addEventListener('input', () => {
      feeManuallyEdited = true;
      if (modeSel.value !== 'ONLINE') lastNonOnlineFee = Number(feeInp.value || 0);
      refreshFeeHint();
    });
    modeSel.addEventListener('change', () => syncModeAndMatrix(false));
    clsSel.addEventListener('change', () => syncModeAndMatrix(true));
    brdSel.addEventListener('change', () => syncModeAndMatrix(true));
    tierSel.addEventListener('change', () => syncModeAndMatrix(true));
    syncModeAndMatrix(false);

    body.querySelector('#btnAaCancel').addEventListener('click', () => closeModal(true));

    body.querySelector('#frmAdmApprove').addEventListener('submit', async (e) => {
      e.preventDefault();
      const ph = phInp.value.trim();
      const em = emInp.value.trim().toLowerCase();
      if (!isValidPhone10(ph)) { toast('Enter a valid 10-digit Indian mobile number.', 'err'); return; }
      if (typeof NS.isLikelyEmail === 'function' && !NS.isLikelyEmail(em)) { toast('Enter a valid parent email address.', 'err'); return; }
      const feeVal = modeSel.value === 'ONLINE' ? 0 : Number(feeInp.value || 0);
      if (modeSel.value !== 'ONLINE' && feeVal <= 0) {
        const okZero = await confirmDialog('Monthly Fee is ₹0?', 'You are enrolling an ' + modeSel.value + ' student with ₹0 Monthly GPN Center Fee. Continue anyway?');
        if (!okZero) { feeInp.focus(); feeInp.select(); return; }
      }
      const dupChk = body.querySelector('#admAllowDup');
      if (a.duplicateStudent && dupChk && !dupChk.checked) { toast('Tick the duplicate confirmation box to continue.', 'warn'); return; }

      const btn = body.querySelector('#btnAaSubmit');
      btn.disabled = true;
      btn.textContent = 'Enrolling Student...';

      const batchSel = body.querySelector('#aaBatch');
      const selOpt = batchSel && batchSel.options[batchSel.selectedIndex];
      const batchId = selOpt ? String(selOpt.getAttribute('data-bid') || '') : '';
      const policySel = body.querySelector('#admEmailPolicy');
      const selectedTier = normTier(tierSel.value);

      const payload = {
        applicationId: a.application_id,
        linkedParentId: parSel.value || '',
        isOnlineUpgrade: upg,
        Student_Name: body.querySelector('#aaName').value.trim(),
        Father_Name: body.querySelector('#aaFather').value.trim(),
        Mother_Name: body.querySelector('#aaMother').value.trim(),
        Father_Occupation: body.querySelector('#aaOcc').value.trim(),
        Gender: body.querySelector('#aaGender').value,
        DOB: body.querySelector('#aaDob').value.trim(),
        Language_Pref: body.querySelector('#aaLang').value,
        Address: body.querySelector('#aaAddr').value.trim(),
        Parent_Phone: cleanPhone10(ph),
        Parent_WhatsApp: waInp.value.trim() ? cleanPhone10(waInp.value.trim()) : cleanPhone10(ph),
        Parent_Email: em,
        Class: clsSel.value,
        Board: brdSel.value,
        Batch_Tier: selectedTier,
        batchTier: selectedTier,
        batch_tier: selectedTier,
        School_Name: body.querySelector('#aaSchool').value.trim(),
        Mode: modeSel.value,
        Monthly_Fee: feeVal,
        monthlyFee: feeVal,
        Teacher_ID: body.querySelector('#aaTeacher').value,
        DOJ: body.querySelector('#aaDoj').value.trim(),
        Batch_Name: batchSel ? batchSel.value : '',
        Batch_ID: batchId,
        Notes: body.querySelector('#aaNotes').value.trim(),
        adminNotes: body.querySelector('#aaNotes').value.trim(),
        emailPolicy: policySel ? policySel.value : 'KEEP_EXISTING',
        allowDuplicate: Boolean(dupChk && dupChk.checked)
      };
      const pt = typeof NS.normalizePaidTillMonth === 'function'
        ? NS.normalizePaidTillMonth(body.querySelector('#aaPaidTill').value)
        : body.querySelector('#aaPaidTill').value.trim();
      if (pt) payload.Paid_Till_Month = pt;

      const r = await GPN.api('admissions.approveAndEnroll', payload);
      btn.disabled = false;
      btn.textContent = 'Confirm Approve & Enroll Student';

      if (!r.ok) { toast(r.error || 'Enrollment failed.', 'err'); return; }
      const cr = r.data || {};
      closeModal(true);
      toast('Approved ' + a.application_id + ' -> Student ' + (cr.Student_ID || cr.enrolledStudentId) + '!', 'ok');
      if (onEnrolled) onEnrolled();

      const sid = cr.Student_ID || cr.enrolledStudentId || '';
      openModal('Admission Approved & Enrolled — ' + sid,
        '<div class="gpn-alert gpn-alert-ok gpn-mt-0"><strong>' + esc(payload.Student_Name) + '</strong> enrolled cleanly from <code>' + esc(a.application_id) + '</code>!</div>' +
        '<div class="gpn-table-wrap"><table class="gpn-table"><tbody>' +
          '<tr><th>Student ID</th><td><strong>' + esc(sid) + '</strong></td></tr>' +
          '<tr><th>Batch Tier &amp; Fee</th><td><strong>' + esc(tierLabel(selectedTier)) + '</strong> &middot; ' + esc(formatINR(feeVal)) + '/month</td></tr>' +
          '<tr><th>Student One-Time Code</th><td><strong>' + esc(cr.Onboarding_Temp_PW || cr.Default_Password || '-') + '</strong></td></tr>' +
          (cr.Parent ? '<tr><th>Parent ID</th><td><strong>' + esc(cr.Parent.parentId) + '</strong>' + (cr.Parent.created ? ' (New Parent Account)' : ' (Linked Existing Parent)') + '</td></tr>' : '') +
          (cr.Parent && cr.Parent.tempPassword ? '<tr><th>Parent One-Time Code</th><td><strong>' + esc(cr.Parent.tempPassword) + '</strong></td></tr>' : '') +
          (cr.parentEmailUpdated ? '<tr><th>Parent Email Updated</th><td><code>' + esc(cr.updatedParentEmail) + '</code></td></tr>' : '') +
        '</tbody></table></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="button" class="gpn-btn gpn-btn-primary" id="btnEnrWk">' + iconHtml(ICO.print, 'icon-print') + '<span>Print 3-Way Welcome Kit PDF</span></button>' +
          '<button type="button" class="gpn-btn" id="btnEnrDone">Done</button>' +
        '</div>',
        { size: 'sm' }
      );
      sweep(document.getElementById('gpnModalBody'));
      const wkBtn = document.getElementById('btnEnrWk');
      if (wkBtn && typeof NS.openWelcomeKitLocal === 'function') wkBtn.addEventListener('click', () => NS.openWelcomeKitLocal(sid, payload.Student_Name));
      const doneBtn = document.getElementById('btnEnrDone');
      if (doneBtn) doneBtn.addEventListener('click', () => closeModal(true));
    });
  }

  NS.tabs.admissions = renderAdmissionsTab;
})(window);
