/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.15 — Step F Online)
 * File: gpn-hub/modules/mod-admin-online.js
 * Module: admin-online
 * Online Assessments & 0.1ms Auto-Prefill Form Links, 0-Mark-Safe Subjective
 * Evaluation + Board 2 Online Leaderboard, Programmes (PAY_PER_TEST |
 * PREPAID_BUNDLE) & Dual-Window Exam Schedule (EWxxxx), Private R2 Study
 * Material (SMxxxx), Full Admin Wallet Authority (T0001), Self-Reg Approvals
 * & Student Requests (PRxxxx).
 * - Option A 2px-stroke inline SVGs & sleek full-width rows (zero emojis/arrows)
 * - In-memory Stale-While-Revalidate tab cache (instant switch + auto-invalidate)
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, todayISTStr, classOptionsHtml, statusBadge, toast,
    openModal, closeModal, confirm: confirmDialog, loading, empty, skeletonCards, skeletonRows
  } = GPN.ui;

  /* Option A: Crisp 2px-Stroke Inline Vector Icons */
  const SVG_PATHS = {
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    wallet: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>'
  };

  function svgIco(name, cls) {
    const p = SVG_PATHS[name] || SVG_PATHS.monitor;
    return '<svg class="gpn-svg-ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  /* Strip full URLs or bare domains (files./download.) cleanly */
  function cleanR2Client(val) {
    return String(val || '')
      .trim()
      .replace(/^https?:\/\/[^/]+\//i, '')
      .replace(/^(?:files|download|assets|secure-dl)\.guidedpathnoida\.in\/+/i, '')
      .replace(/^\/+/, '');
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

  /* Open base64 uploaded subjective answer sheet in a new browser tab */
  function openBase64Blob(base64Data, mimeType, fileName) {
    try {
      const bin = atob(base64Data);
      const len = bin.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], { type: mimeType || 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const w = window.open(url, '_blank', 'noopener');
      if (!w) {
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName || 'answer-sheet.pdf';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 60000);
    } catch (err) {
      toast('Could not open answer sheet file.', 'err');
    }
  }

  /* ==========================================================================
   * MODULE ENTRY POINT
   * ========================================================================== */
  async function render(container, user) {
    const role = user && user.role ? String(user.role).toUpperCase() : 'TEACHER';
    const isSuper = role === 'SUPER_ADMIN';
    const isAdmin = isSuper || role === 'ADMIN';
    let activeTab = 'tests';
    let renderToken = 0;

    container.innerHTML =
      '<div class="gpn-tabs">' +
        '<button type="button" class="gpn-tab-btn active" data-tab="tests">' + svgIco('monitor') + '<span>Tests &amp; Forms</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="eval">' + svgIco('edit') + '<span>Eval &amp; Board 2</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="prog">' + svgIco('calendar') + '<span>Programmes &amp; Windows</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="material">' + svgIco('lock') + '<span>Study Material</span></button>' +
        (isAdmin ? '<button type="button" class="gpn-tab-btn" data-tab="wallet">' + svgIco('wallet') + '<span>Wallet Authority</span></button>' : '') +
        '<button type="button" class="gpn-tab-btn" data-tab="approvals">' + svgIco('clock') + '<span>Approvals &amp; Requests</span></button>' +
      '</div>' +
      '<div id="onBody">' + skeletonCards(3) + '</div>';

    const bodyEl = container.querySelector('#onBody');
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
      if (activeTab === 'tests') return renderTestsTab(bodyEl, isAdmin, { forceRefresh, tok, getToken });
      if (activeTab === 'eval') return renderEvalAndBoardTab(bodyEl, { forceRefresh, tok, getToken });
      if (activeTab === 'prog') return renderProgrammesAndWindowsTab(bodyEl, isAdmin, { forceRefresh, tok, getToken });
      if (activeTab === 'material') return renderMaterialTab(bodyEl, isAdmin, { forceRefresh, tok, getToken });
      if (activeTab === 'wallet' && isAdmin) return renderWalletTab(bodyEl, isSuper, { forceRefresh, tok, getToken });
      if (activeTab === 'approvals') return renderApprovalsAndRequestsTab(bodyEl, isAdmin, { forceRefresh, tok, getToken });
    }

    loadTab(false);
  }

  /* ==========================================================================
   * TAB 1: ONLINE TESTS & 0.1ms FORM LINKS (SLEEK ROWS + ACTION POPUP)
   * ========================================================================== */
  async function renderTestsTab(el, isAdmin, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('tests') : null;

    function paint(data) {
      const tests = data.tests || [];
      const progs = data.progs || [];
      const onStudents = data.onStudents || [];
      const pMap = {};
      progs.forEach((p) => { pMap[p.Programme_ID] = p.Name; });

      el.innerHTML =
        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('monitor') + '<span>Online Assessments (' + tests.length + ')</span></h3>' +
            '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnRefOnTests">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnManSub">' + svgIco('edit', 'gpn-svg-ico-xs') + '<span>Manual Score</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewOnTest">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Create Test</span></button>' +
            '</div>' +
          '</div>' +

          (tests.length
            ? '<div class="gpn-row-list">' +
              tests.map((t) => {
                const st = String(t.Status || 'DRAFT').toUpperCase();
                const accent = st === 'AVAILABLE' ? 'is-gold' : (st === 'PUBLISHED' ? 'is-ok' : 'is-cyan');
                const hasForm = Boolean(t.Form_URL);
                const hasPrefill = Boolean(t.Form_Prefill_Template_URL);
                return (
                  '<div class="gpn-row ' + accent + ' is-clickable onTestRow" data-id="' + esc(t.Test_ID) + '">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-head">' +
                          '<span class="gpn-row-title">' + esc(t.Title) + '</span>' +
                          '<span class="gpn-badge gpn-badge-gold">' + esc(t.Test_ID) + '</span>' +
                          statusBadge(st) +
                        '</div>' +
                        '<div class="gpn-row-meta">' +
                          '<span>' + esc(t.Class) + '</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>' + esc(t.Test_Type || 'MINOR') + '</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>' + esc(t.Exam_Mode || 'GOOGLE_FORM') + '</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>Max <strong>' + esc(t.Total_Marks || 0) + '</strong></span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>' + esc(t.Duration_Min || 45) + ' min</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>' + formatINR(t.Price || 0) + '</span>' +
                        '</div>' +
                        '<div class="gpn-row-meta" style="margin-top:3px">' +
                          '<span>Programme: ' + esc(t.Programme_ID ? (pMap[t.Programme_ID] || t.Programme_ID) : 'Open Class Test') + '</span>' +
                          '<span class="gpn-row-dot">&middot;</span>' +
                          '<span>Attempts: ' + esc(t.Attempts_Count || 0) + '</span>' +
                          (hasForm ? '<span class="gpn-row-dot">&middot;</span><span style="color:var(--gpn-ok)">Form Linked</span>' : '') +
                          (hasPrefill ? '<span class="gpn-row-dot">&middot;</span><span style="color:var(--gpn-cyan-bright)">0.1ms Auto-Prefill</span>' : '') +
                        '</div>' +
                      '</div>' +
                      '<div class="gpn-row-right">' +
                        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnOpenTestAct" data-id="' + esc(t.Test_ID) + '">Manage</button>' +
                      '</div>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
              '</div>'
            : empty('No online tests created yet. Tap Create Test to add your first assessment.')) +
        '</div>';

      el.querySelector('#btnRefOnTests').addEventListener('click', () => {
        invalidateCache('tests');
        renderTestsTab(el, isAdmin, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
      });
      el.querySelector('#btnNewOnTest').addEventListener('click', () => {
        openOnlineTestModal(null, progs, () => {
          invalidateCache(['tests', 'prog']);
          renderTestsTab(el, isAdmin, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
        });
      });
      el.querySelector('#btnManSub').addEventListener('click', () => {
        openManualScoreModal(tests, onStudents, () => { invalidateCache(['eval']); });
      });

      const openPicker = (tid) => {
        const t = tests.find((x) => x.Test_ID === tid);
        if (!t) return;
        openTestActionsModal(t, progs, isAdmin, () => {
          invalidateCache(['tests', 'eval', 'prog']);
          renderTestsTab(el, isAdmin, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
        });
      };

      el.querySelectorAll('.onTestRow').forEach((row) => {
        row.addEventListener('click', (e) => {
          if (e.target.closest('button, a')) return;
          openPicker(row.dataset.id);
        });
      });
      el.querySelectorAll('.btnOpenTestAct').forEach((b) => {
        b.addEventListener('click', () => openPicker(b.dataset.id));
      });
    }

    if (cached) {
      paint(cached);
    } else {
      el.innerHTML = skeletonRows(4);
    }

    const [tRes, pRes, stRes] = await Promise.all([
      GPN.api('online.tests.list'),
      GPN.api('online.programmes.list'),
      GPN.api('online.students.list', {})
    ]);
    if (opts.getToken && opts.tok !== opts.getToken()) return;

    const fresh = {
      tests: (tRes.ok && tRes.data && tRes.data.tests) || [],
      progs: (pRes.ok && pRes.data && pRes.data.programmes) || [],
      onStudents: (stRes.ok && stRes.data && stRes.data.students) || []
    };
    setCached('tests', fresh);
    paint(fresh);
  }

  function openTestActionsModal(t, progs, isAdmin, onChanged) {
    const linksHtml = [];
    if (t.Form_URL) {
      linksHtml.push('<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="' + esc(t.Form_URL) + '" target="_blank" rel="noopener noreferrer">' + svgIco('link', 'gpn-svg-ico-xs') + '<span>Open Google Form</span></a>');
    }
    if (t.Question_Paper_URL) {
      linksHtml.push('<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="' + esc(t.Question_Paper_URL) + '" target="_blank" rel="noopener noreferrer">' + svgIco('file', 'gpn-svg-ico-xs') + '<span>Question Paper</span></a>');
    }

    openModal('Manage Online Test — ' + t.Test_ID,
      '<div class="gpn-act-summary gpn-mb">' +
        '<div style="font-weight:800;color:#FFF;font-size:0.95rem">' + esc(t.Title) + '</div>' +
        '<div class="gpn-muted" style="font-size:0.8rem;margin-top:3px">' +
          esc(t.Class) + ' &middot; ' + esc(t.Test_Type) + ' &middot; ' + esc(t.Exam_Mode) +
          ' &middot; Max ' + esc(t.Total_Marks) + ' &middot; ' + esc(t.Duration_Min) + ' min &middot; ' + formatINR(t.Price || 0) +
        '</div>' +
        (linksHtml.length ? '<div class="gpn-flex gpn-mt-sm">' + linksHtml.join('') + '</div>' : '') +
      '</div>' +
      '<div class="gpn-act-grid">' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="actEditTest">' + svgIco('edit', 'gpn-svg-ico-xs') + '<span>Edit Details &amp; Form</span></button>' +
        '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="actStatusTest">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Change Status</span></button>' +
        '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="actPubTest">' + svgIco('send', 'gpn-svg-ico-xs') + '<span>Publish Results</span></button>' +
        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="actSyncTest">' + svgIco('check', 'gpn-svg-ico-xs') + '<span>Check Attempts</span></button>' +
        (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" style="grid-column:1/-1" id="actDelTest">' + svgIco('trash', 'gpn-svg-ico-xs') + '<span>Delete Online Test</span></button>' : '') +
      '</div>',
      { titleHtml: svgIco('monitor', 'gpn-svg-ico-sm') + '<span>' + esc(t.Test_ID) + ' Actions</span>', size: 'sm', centeredZoom: true }
    );

    document.getElementById('actEditTest').addEventListener('click', () => {
      closeModal(true);
      openOnlineTestModal(t, progs, onChanged);
    });

    document.getElementById('actStatusTest').addEventListener('click', () => {
      closeModal(true);
      openModal('Update Status — ' + t.Test_ID,
        '<div class="gpn-field"><label>Select Status</label><select class="gpn-select" id="selNewTSt">' +
          ['DRAFT', 'AVAILABLE', 'CLOSED', 'EVALUATED', 'PUBLISHED'].map((s) => '<option value="' + s + '"' + (t.Status === s ? ' selected' : '') + '>' + s + '</option>').join('') +
        '</select></div>' +
        '<p class="gpn-muted" style="font-size:0.78rem;margin:8px 0 0">Set <strong>AVAILABLE</strong> so eligible students can unlock this test in their Portal Exam Room.</p>' +
        '<button type="button" class="gpn-btn gpn-btn-gold gpn-mt" id="btnSaveTSt">Update Status</button>',
        { size: 'sm', centeredZoom: true }
      );
      document.getElementById('btnSaveTSt').addEventListener('click', async () => {
        const r = await GPN.api('online.tests.setStatus', { testId: t.Test_ID, status: document.getElementById('selNewTSt').value });
        if (r.ok) { closeModal(true); toast('Status updated to ' + r.data.Status, 'ok'); onChanged(); }
        else toast(r.error || 'Status update failed.', 'err');
      });
    });

    document.getElementById('actPubTest').addEventListener('click', async () => {
      closeModal(true);
      const ok = await confirmDialog('Publish Results for ' + t.Title + '?', 'Makes all evaluated scores visible in Student/Parent Portals and refreshes Board 2 Leaderboard.');
      if (!ok) return;
      const r = await GPN.api('online.results.publish', { testId: t.Test_ID });
      if (r.ok) { toast('Published ' + r.data.published + ' result(s)!', 'ok'); onChanged(); }
      else toast(r.error || 'Publish failed.', 'err');
    });

    document.getElementById('actSyncTest').addEventListener('click', async () => {
      const btn = document.getElementById('actSyncTest');
      btn.disabled = true;
      const r = await GPN.api('online.tests.sync', { testId: t.Test_ID });
      btn.disabled = false;
      if (r.ok) toast('Submitted/Evaluated: ' + r.data.processed + ' | Expired: ' + r.data.rejected, 'ok');
      else toast(r.error || 'Check failed.', 'err');
    });

    const delBtn = document.getElementById('actDelTest');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        closeModal(true);
        const ok = await confirmDialog('Delete Online Test ' + t.Test_ID + '?', 'Removes test, attempts, answers, results, and scheduled windows permanently.', { requireText: 'DELETE', danger: true });
        if (!ok) return;
        const r = await GPN.api('online.tests.delete', { testId: t.Test_ID });
        if (r.ok) { toast('Deleted ' + t.Test_ID + '.', 'ok'); onChanged(); }
        else toast(r.error || 'Delete failed.', 'err');
      });
    }
  }

  function openOnlineTestModal(test, progs, onSaved) {
    const isEdit = Boolean(test);
    const t = test || {};
    openModal(isEdit ? 'Edit Online Test — ' + t.Test_ID : 'Create Online Test',
      '<form id="frmOnT">' +
        '<div class="gpn-field"><label>Test Title *</label><input class="gpn-input" id="ontTitle" value="' + esc(t.Title || '') + '" required placeholder="e.g. Class 10 Maths Ch 1 Real Numbers"></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Class (Locked) *</label><select class="gpn-select" id="ontCls">' + classOptionsHtml(t.Class || 'Class 10') + '</select></div>' +
          '<div class="gpn-field"><label>Subject</label><input class="gpn-input" id="ontSub" value="' + esc(t.Subject || '') + '" placeholder="e.g. Mathematics / Science"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Programme (Optional)</label><select class="gpn-select" id="ontProg"><option value="">-- Open Class Test --</option>' +
            progs.map((p) => '<option value="' + esc(p.Programme_ID) + '"' + (t.Programme_ID === p.Programme_ID ? ' selected' : '') + '>' + esc(p.Name) + ' (' + esc(p.Billing_Type || 'PAY_PER_TEST') + ')</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Status</label><select class="gpn-select" id="ontSt">' +
            ['DRAFT', 'AVAILABLE', 'CLOSED', 'EVALUATED', 'PUBLISHED'].map((s) => '<option value="' + s + '"' + ((t.Status || 'DRAFT') === s ? ' selected' : '') + '>' + s + '</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Test Type</label><select class="gpn-select" id="ontType"><option value="MINOR"' + (t.Test_Type === 'MINOR' ? ' selected' : '') + '>MINOR</option><option value="MAJOR"' + (t.Test_Type === 'MAJOR' ? ' selected' : '') + '>MAJOR</option></select></div>' +
          '<div class="gpn-field"><label>Exam Mode</label><select class="gpn-select" id="ontMode">' +
            ['GOOGLE_FORM', 'EMBEDDED_UPLOAD', 'HYBRID'].map((m) => '<option value="' + m + '"' + ((t.Exam_Mode || 'GOOGLE_FORM') === m ? ' selected' : '') + '>' + m + '</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Total Marks</label><input class="gpn-input" type="number" min="0" id="ontMarks" value="' + esc(t.Total_Marks ?? 20) + '"></div>' +
          '<div class="gpn-field"><label>Duration (Min)</label><input class="gpn-input" type="number" min="5" id="ontDur" value="' + esc(t.Duration_Min || 45) + '"></div>' +
          '<div class="gpn-field"><label>Fee (INR, 0 if Prepaid)</label><input class="gpn-input" type="number" min="0" id="ontPrice" value="' + esc(t.Price || 0) + '"></div>' +
          '<div class="gpn-field"><label>Retest Gap (Hrs)</label><input class="gpn-input" type="number" min="1" id="ontGap" value="' + esc(t.Gap_Hours || 3) + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Google Form URL (For GOOGLE_FORM / HYBRID)</label><input class="gpn-input" type="url" id="ontFormUrl" value="' + esc(t.Form_URL || '') + '" placeholder="https://docs.google.com/forms/d/e/.../viewform"></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>0.1ms Auto-Prefill Template URL (Optional)</label><input class="gpn-input" type="url" id="ontPrefillUrl" value="' + esc(t.Form_Prefill_Template_URL || '') + '" placeholder="Use {{STUDENT_NAME}}, {{STUDENT_ID}}, {{TOKEN}}, {{CLASS}}"></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Question Paper URL (For EMBEDDED_UPLOAD / HYBRID)</label><input class="gpn-input" type="url" id="ontQp" value="' + esc(t.Question_Paper_URL || '') + '" placeholder="https://files.guidedpathnoida.in/..."></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt" id="btnSaveOnT">Save Online Test</button>' +
      '</form>',
      { titleHtml: svgIco('monitor', 'gpn-svg-ico-sm') + '<span>' + (isEdit ? 'Edit Online Test — ' + esc(t.Test_ID) : 'Create Online Test') + '</span>', size: 'md' }
    );

    document.getElementById('frmOnT').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btnSaveOnT');
      btn.disabled = true;
      const data = {
        Title: document.getElementById('ontTitle').value.trim(),
        Class: document.getElementById('ontCls').value,
        Subject: document.getElementById('ontSub').value.trim(),
        Programme_ID: document.getElementById('ontProg').value,
        Status: document.getElementById('ontSt').value,
        Test_Type: document.getElementById('ontType').value,
        Exam_Mode: document.getElementById('ontMode').value,
        Total_Marks: Number(document.getElementById('ontMarks').value || 0),
        Duration_Min: Number(document.getElementById('ontDur').value || 45),
        Price: Number(document.getElementById('ontPrice').value || 0),
        Gap_Hours: Number(document.getElementById('ontGap').value || 3),
        Form_URL: document.getElementById('ontFormUrl').value.trim(),
        Form_Prefill_Template_URL: document.getElementById('ontPrefillUrl').value.trim(),
        Question_Paper_URL: document.getElementById('ontQp').value.trim()
      };
      const r = isEdit
        ? await GPN.api('online.tests.update', { testId: t.Test_ID, patch: data })
        : await GPN.api('online.tests.create', data);
      btn.disabled = false;
      if (r.ok) { closeModal(true); toast('Online test saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  function openManualScoreModal(tests, students, onSaved) {
    if (!tests.length) { toast('Create an online test first.', 'warn'); return; }
    if (!students.length) { toast('No active ONLINE or BOTH students available yet.', 'warn'); return; }
    openModal('Manual Online Score Entry',
      '<form id="frmManSc">' +
        '<div class="gpn-field"><label>Online Test *</label><select class="gpn-select" id="msTest" required>' +
          tests.map((t) => '<option value="' + esc(t.Test_ID) + '">' + esc(t.Test_ID) + ' — ' + esc(t.Title) + ' (Max ' + esc(t.Total_Marks) + ')</option>').join('') +
        '</select></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Online-Eligible Student *</label><select class="gpn-select" id="msStu" required>' +
          students.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_ID) + ' — ' + esc(s.Student_Name) + ' (' + esc(s.Class) + ')</option>').join('') +
        '</select></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Marks Obtained (0 allowed) *</label><input class="gpn-input" type="number" step="0.5" min="0" id="msObt" required></div>' +
          '<div class="gpn-field"><label>Max Marks (Optional)</label><input class="gpn-input" type="number" step="0.5" min="1" id="msMax"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Faculty Remark (Optional)</label><input class="gpn-input" id="msRem" placeholder="e.g. Good step presentation"></div>' +
        '<label class="gpn-flex gpn-mt-sm" style="cursor:pointer"><input type="checkbox" id="msPub" checked> Publish result immediately to Portal &amp; Board 2</label>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt" id="btnMsSave">Save Score</button>' +
      '</form>',
      { titleHtml: svgIco('edit', 'gpn-svg-ico-sm') + '<span>Manual Online Score Entry</span>', size: 'sm', centeredZoom: true }
    );
    document.getElementById('frmManSc').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btnMsSave');
      btn.disabled = true;
      const r = await GPN.api('online.tests.manualSubmit', {
        testId: document.getElementById('msTest').value,
        studentId: document.getElementById('msStu').value,
        marksObtained: Number(document.getElementById('msObt').value),
        maxMarks: document.getElementById('msMax').value ? Number(document.getElementById('msMax').value) : undefined,
        remarks: document.getElementById('msRem').value.trim(),
        publishNow: document.getElementById('msPub').checked
      });
      btn.disabled = false;
      if (r.ok) { closeModal(true); toast('Score recorded (' + r.data.Percentage + '%).', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Failed to record score.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 2: SUBJECTIVE EVALUATION (0-MARK SAFE) & BOARD 2 LEADERBOARD
   * ========================================================================== */
  async function renderEvalAndBoardTab(el, opts) {
    opts = opts || {};
    let evalScope = 'PENDING';

    el.innerHTML =
      '<div class="gpn-card gpn-mb">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + svgIco('edit') + '<span>Subjective Evaluations</span></h3>' +
          '<div class="gpn-flex">' +
            '<select class="gpn-select" id="selEvalScope" style="max-width:155px">' +
              '<option value="PENDING">Pending (Submitted)</option>' +
              '<option value="EVALUATED">Evaluated Attempts</option>' +
              '<option value="ALL">All Attempts</option>' +
            '</select>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnEvalRef">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
          '</div>' +
        '</div>' +
        '<div id="evalQWrap">' + skeletonRows(3) + '</div>' +
      '</div>' +

      '<div class="gpn-card gpn-card-gold">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + svgIco('trophy') + '<span>Board 2 — Online Exams Leaderboard (Pure Marks)</span></h3>' +
        '</div>' +
        '<div class="gpn-filter-bar gpn-mb">' +
          '<select class="gpn-select" id="lbOnView" style="max-width:165px"><option value="CLASS_WISE">Class-Wise</option><option value="BY_PROGRAMME">By Programme</option><option value="SINGLE_TEST">Single Test</option></select>' +
          '<select class="gpn-select" id="lbOnCls" style="max-width:140px">' + classOptionsHtml('ALL', { includeAll: true }) + '</select>' +
          '<select class="gpn-select" id="lbOnType" style="max-width:135px"><option value="ALL">Minor &amp; Major</option><option value="MINOR">Minor Only</option><option value="MAJOR">Major Only</option></select>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnLbOnLoad">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh Board</span></button>' +
        '</div>' +
        '<div id="lbOnWrap">' + skeletonRows(3) + '</div>' +
      '</div>';

    function paintEvalList(list) {
      const wrap = el.querySelector('#evalQWrap');
      if (!wrap) return;
      if (!list.length) {
        wrap.innerHTML = empty(evalScope === 'PENDING' ? 'All submitted online attempts have been evaluated.' : 'No online attempts found.');
        return;
      }
      wrap.innerHTML =
        '<div class="gpn-row-list">' +
        list.map((a) => {
          const isEval = String(a.Raw_Status || a.Status).toUpperCase() === 'EVALUATED';
          return (
            '<div class="gpn-row ' + (isEval ? 'is-ok' : 'is-gold') + '">' +
              '<div class="gpn-row-main">' +
                '<div class="gpn-row-body">' +
                  '<div class="gpn-row-head">' +
                    '<span class="gpn-row-title">' + esc(a.Student_Name) + '</span>' +
                    '<span class="gpn-badge gpn-badge-info">' + esc(a.Attempt_ID) + '</span>' +
                    statusBadge(a.Raw_Status || a.Status) +
                  '</div>' +
                  '<div class="gpn-row-meta">' +
                    '<span>' + esc(a.Student_ID) + '</span><span class="gpn-row-dot">&middot;</span>' +
                    '<span>' + esc(a.Class) + '</span><span class="gpn-row-dot">&middot;</span>' +
                    '<span>' + esc(a.Test_Title) + '</span>' +
                    (a.Submitted_At ? '<span class="gpn-row-dot">&middot;</span><span>Submitted ' + esc(a.Submitted_At) + '</span>' : '') +
                    (a.Has_Answer_File ? '<span class="gpn-row-dot">&middot;</span><span style="color:var(--gpn-cyan-bright)">PDF Attached</span>' : '') +
                  '</div>' +
                '</div>' +
                '<div class="gpn-row-right">' +
                  (a.Percentage !== null && a.Percentage !== undefined
                    ? '<span class="gpn-row-metric" style="margin-right:6px">' + esc(a.Percentage) + '%</span>'
                    : '') +
                  '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-xs btnOpenEval" data-id="' + esc(a.Attempt_ID) + '">' + (isEval ? 'Review' : 'Evaluate') + '</button>' +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('') +
        '</div>';

      wrap.querySelectorAll('.btnOpenEval').forEach((b) => {
        b.addEventListener('click', () => openEvaluateModal(b.dataset.id, () => {
          invalidateCache('eval');
          loadPending(true);
          loadBoard2();
        }));
      });
    }

    async function loadPending(force) {
      const cacheKey = 'eval_' + evalScope;
      const c = !force ? getCached(cacheKey) : null;
      if (c) paintEvalList(c);
      const r = evalScope === 'PENDING'
        ? await GPN.api('online.eval.pending')
        : await GPN.api('online.eval.list', { status: evalScope === 'ALL' ? '' : evalScope });
      if (opts.getToken && opts.tok !== opts.getToken()) return;
      const wrap = el.querySelector('#evalQWrap');
      if (!r.ok) { if (wrap) wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const list = (r.data && (r.data.pending || r.data.attempts)) || [];
      setCached(cacheKey, list);
      paintEvalList(list);
    }

    async function loadBoard2() {
      const wrap = el.querySelector('#lbOnWrap');
      const r = await GPN.api('online.leaderboard', {
        view: el.querySelector('#lbOnView').value,
        className: el.querySelector('#lbOnCls').value,
        testType: el.querySelector('#lbOnType').value
      });
      if (opts.getToken && opts.tok !== opts.getToken()) return;
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const rows = (r.data && r.data.leaderboard) || [];
      if (!rows.length) { wrap.innerHTML = empty((r.data && r.data.emptyMessage) || 'Upcoming Online Exam Results'); return; }

      wrap.innerHTML =
        '<div class="gpn-row-list">' +
        rows.map((x) =>
          '<div class="gpn-row ' + (Number(x.Rank) === 1 ? 'is-gold' : 'is-cyan') + '">' +
            '<div class="gpn-row-main">' +
              '<div class="gpn-row-body">' +
                '<div class="gpn-row-head">' +
                  '<span class="gpn-badge ' + (Number(x.Rank) === 1 ? 'gpn-badge-gold' : 'gpn-badge-info') + '">#' + esc(x.Rank) + '</span>' +
                  '<span class="gpn-row-title">' + esc(x.Student_Name) + '</span>' +
                  '<span class="gpn-muted" style="font-size:0.78rem">(' + esc(x.Student_ID) + ')</span>' +
                '</div>' +
                '<div class="gpn-row-meta">' +
                  '<span>' + esc(x.Class) + '</span><span class="gpn-row-dot">&middot;</span>' +
                  '<span>' + esc(x.Tests_Count) + ' Test(s)</span>' +
                  (x.Latest_Exam_Title ? '<span class="gpn-row-dot">&middot;</span><span>Latest: ' + esc(x.Latest_Exam_Title) + '</span>' : '') +
                '</div>' +
              '</div>' +
              '<div class="gpn-row-right"><span class="gpn-row-metric">' + esc(x.Avg_Percentage) + '%</span></div>' +
            '</div>' +
          '</div>'
        ).join('') +
        '</div>';
    }

    el.querySelector('#selEvalScope').addEventListener('change', (e) => {
      evalScope = e.target.value;
      loadPending(false);
    });
    el.querySelector('#btnEvalRef').addEventListener('click', () => loadPending(true));
    el.querySelector('#btnLbOnLoad').addEventListener('click', loadBoard2);
    loadPending(Boolean(opts.forceRefresh));
    loadBoard2();
  }

  async function openEvaluateModal(attemptId, onDone) {
    openModal('Evaluate Attempt — ' + attemptId, loading('Loading attempt & answer sheet...'), {
      titleHtml: svgIco('edit', 'gpn-svg-ico-sm') + '<span>Evaluate Attempt — ' + esc(attemptId) + '</span>',
      size: 'lg'
    });
    const r = await GPN.api('online.eval.get', { attemptId });
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!r.ok) { body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }

    const att = r.data.attempt || {};
    const test = r.data.test || {};
    const answers = r.data.answers || [];
    const hasFile = Boolean(r.data.hasAnswerFile);
    const af = r.data.answerFile || null;

    body.innerHTML =
      '<div class="gpn-act-summary gpn-mb">' +
        '<div class="gpn-between" style="flex-wrap:wrap;gap:8px">' +
          '<div>' +
            '<div style="font-weight:800;color:#FFF">' + esc(test.Title || att.Test_ID) + '</div>' +
            '<div class="gpn-muted" style="font-size:0.8rem">Student: <strong>' + esc(att.Student_Name || att.Student_ID) + '</strong> (' + esc(att.Student_ID) + ') &middot; Max Marks: ' + esc(test.Total_Marks) + '</div>' +
          '</div>' +
          (hasFile
            ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnViewAnsPdf">' + svgIco('file', 'gpn-svg-ico-xs') + '<span>Open Answer Sheet' + (af ? ' (' + Math.round((af.sizeBytes || 0) / 1024) + ' KB)' : '') + '</span></button>'
            : (att.Answer_Sheet_URL
              ? '<a class="gpn-btn gpn-btn-primary gpn-btn-sm" href="' + esc(att.Answer_Sheet_URL) + '" target="_blank" rel="noopener noreferrer">' + svgIco('file', 'gpn-svg-ico-xs') + '<span>Open Answer Sheet</span></a>'
              : '')) +
        '</div>' +
      '</div>' +
      answers.map((ans) => {
        const curM = (ans.Final_Marks !== '' && ans.Final_Marks !== null && ans.Final_Marks !== undefined) ? ans.Final_Marks : (ans.Auto_Marks || 0);
        return (
          '<div class="gpn-card gpn-mb" style="padding:12px" data-ansid="' + esc(ans.Answer_ID) + '">' +
            '<div class="gpn-between"><strong>' + esc(ans.Question_Title) + '</strong>' + statusBadge(ans.Evaluation_Mode) + '</div>' +
            '<div style="background:rgba(4,12,25,0.68);border:1px solid rgba(56,189,248,0.16);padding:9px;border-radius:4px;margin:7px 0;font-size:0.85rem;white-space:pre-wrap">' + esc(ans.Student_Answer || '(blank)') + '</div>' +
            '<div class="gpn-form-row">' +
              '<div class="gpn-field"><label>Final Marks (0 allowed; Max ' + esc(ans.Max_Points || test.Total_Marks || '-') + ')</label><input class="gpn-input evMarks" type="number" step="0.5" min="0" value="' + esc(curM) + '"></div>' +
              '<div class="gpn-field"><label>Teacher Remark</label><input class="gpn-input evRem" value="' + esc(ans.Evaluator_Remark || '') + '" placeholder="Constructive feedback"></div>' +
            '</div>' +
          '</div>'
        );
      }).join('') +
      '<div class="gpn-flex">' +
        '<button type="button" class="gpn-btn gpn-btn-gold" id="btnSubEval">' + svgIco('check', 'gpn-svg-ico-xs') + '<span>Save Evaluation</span></button>' +
        '<button type="button" class="gpn-btn gpn-btn-ok" id="btnSubAndPub">' + svgIco('send', 'gpn-svg-ico-xs') + '<span>Save &amp; Publish Result</span></button>' +
      '</div>';

    const viewPdfBtn = body.querySelector('#btnViewAnsPdf');
    if (viewPdfBtn) {
      viewPdfBtn.addEventListener('click', async () => {
        viewPdfBtn.disabled = true;
        const fr = await GPN.api('online.eval.getAnswerFile', { attemptId });
        viewPdfBtn.disabled = false;
        if (fr.ok && fr.data && fr.data.base64Data) {
          openBase64Blob(fr.data.base64Data, fr.data.mimeType, fr.data.fileName);
        } else {
          toast(fr.error || 'Could not load answer sheet file.', 'err');
        }
      });
    }

    async function saveEval(publishAfter) {
      const evaluations = [];
      body.querySelectorAll('[data-ansid]').forEach((box) => {
        const raw = box.querySelector('.evMarks').value;
        evaluations.push({
          answerId: box.dataset.ansid,
          marks: raw === '' ? 0 : Number(raw),
          remark: box.querySelector('.evRem').value.trim()
        });
      });
      const sr = await GPN.api('online.eval.submit', { attemptId, evaluations, publish: publishAfter });
      if (!sr.ok) { toast(sr.error || 'Save failed.', 'err'); return; }
      toast(
        (publishAfter ? 'Evaluated & Published (' : 'Evaluation saved (') + sr.data.totalObtained + '/' + sr.data.maxMarks + ')',
        'ok'
      );
      closeModal(true);
      if (onDone) onDone();
    }

    body.querySelector('#btnSubEval').addEventListener('click', () => saveEval(false));
    body.querySelector('#btnSubAndPub').addEventListener('click', () => saveEval(true));
  }

  /* ==========================================================================
   * TAB 3: PROGRAMMES (Billing_Type), ENROLMENTS & DUAL-WINDOW SCHEDULE (EWxxxx)
   * ========================================================================== */
  async function renderProgrammesAndWindowsTab(el, isAdmin, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('prog') : null;

    function paint(data) {
      const progs = data.progs || [];
      const enrols = data.enrols || [];
      const windows = data.windows || [];
      const tests = data.tests || [];
      const students = data.students || [];

      el.innerHTML =
        '<div class="gpn-card gpn-mb">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('layers') + '<span>Online Programmes (' + progs.length + ')</span></h3>' +
            '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnRefProg">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
              (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnNewEnr">' + svgIco('users', 'gpn-svg-ico-xs') + '<span>Enrol Student</span></button>' : '') +
              (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewProg">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Add Programme</span></button>' : '') +
            '</div>' +
          '</div>' +

          (progs.length
            ? '<div class="gpn-row-list">' +
              progs.map((p) => {
                const isPrepaid = p.Billing_Type === 'PREPAID_BUNDLE';
                return (
                  '<div class="gpn-row ' + (isPrepaid ? 'is-ok' : 'is-cyan') + '">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-head">' +
                          '<span class="gpn-row-title">' + esc(p.Name) + '</span>' +
                          '<span class="gpn-badge gpn-badge-gold">' + esc(p.Programme_ID) + '</span>' +
                          '<span class="gpn-badge ' + (isPrepaid ? 'gpn-badge-ok' : 'gpn-badge-info') + '">' + esc(p.Billing_Type || 'PAY_PER_TEST') + '</span>' +
                          statusBadge(p.Status) +
                        '</div>' +
                        '<div class="gpn-row-meta">' +
                          '<span>' + esc(p.Class) + '</span><span class="gpn-row-dot">&middot;</span>' +
                          (p.Subject ? '<span>' + esc(p.Subject) + '</span><span class="gpn-row-dot">&middot;</span>' : '') +
                          '<span>' + esc(p.Num_Weeks || 12) + ' wks (' + esc(p.Tests_Per_Week || 1) + '/wk)</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>Price: ' + formatINR(p.Price || 0) + '</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>Enrolled: <strong>' + esc(p.Enrolled_Count || 0) + '</strong></span>' +
                        '</div>' +
                      '</div>' +
                      (isAdmin
                        ? '<div class="gpn-row-right">' +
                            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdProg" data-id="' + esc(p.Programme_ID) + '">Edit</button>' +
                            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelProg" data-id="' + esc(p.Programme_ID) + '">' + svgIco('trash', 'gpn-svg-ico-xs') + '</button>' +
                          '</div>'
                        : '') +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
              '</div>'
            : empty('No online programmes created yet.')) +

          (enrols.length
            ? '<details class="gpn-mt"><summary style="cursor:pointer;font-weight:700;color:var(--gpn-cyan-bright)">Active Student Enrolments (' + enrols.length + ')</summary>' +
              '<div class="gpn-row-list gpn-mt-sm">' +
              enrols.slice(0, 100).map((en) =>
                '<div class="gpn-row is-cyan">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(en.Student_Name || en.Student_ID) + '</span><span class="gpn-badge gpn-badge-info">' + esc(en.Student_ID) + '</span></div>' +
                      '<div class="gpn-row-meta"><span>' + esc(en.Programme_Name || en.Programme_ID) + '</span><span class="gpn-row-dot">&middot;</span><span>Enrolled ' + esc(en.Start_Date) + '</span></div>' +
                    '</div>' +
                    (isAdmin ? '<div class="gpn-row-right"><button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnRemEnr" data-id="' + esc(en.Enrolment_ID) + '">Remove</button></div>' : '') +
                  '</div>' +
                '</div>'
              ).join('') +
              '</div></details>'
            : '') +
        '</div>' +

        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('calendar') + '<span>Dual-Window Exam Schedule (' + windows.length + ')</span></h3>' +
            '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewWin">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Schedule Window</span></button>' +
          '</div>' +
          (windows.length
            ? '<div class="gpn-row-list">' +
              windows.map((w) =>
                '<div class="gpn-row is-gold is-clickable onWinRow" data-id="' + esc(w.Window_ID) + '">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-head">' +
                        '<span class="gpn-row-title">' + esc(w.Title) + '</span>' +
                        '<span class="gpn-badge gpn-badge-gold">' + esc(w.Window_ID) + '</span>' +
                        statusBadge(w.Status) +
                      '</div>' +
                      '<div class="gpn-row-meta">' +
                        '<span>' + esc(w.Date) + ' (' + esc(w.Start_Time) + ' – ' + esc(w.End_Time) + ' IST)</span><span class="gpn-row-dot">&middot;</span>' +
                        '<span>Gap: ' + esc(w.Gap_Hours || 3) + 'h</span><span class="gpn-row-dot">&middot;</span>' +
                        '<span>Test: ' + esc(w.Test_ID) + '</span>' +
                        (w.Programme_ID ? '<span class="gpn-row-dot">&middot;</span><span>Prog: ' + esc(w.Programme_ID) + '</span>' : '') +
                        (w.Student_ID ? '<span class="gpn-row-dot">&middot;</span><span>Student: ' + esc(w.Student_ID) + '</span>' : '') +
                      '</div>' +
                    '</div>' +
                    '<div class="gpn-row-right">' +
                      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnWinAct" data-id="' + esc(w.Window_ID) + '">Manage</button>' +
                    '</div>' +
                  '</div>' +
                '</div>'
              ).join('') +
              '</div>'
            : empty('No dual-window exam schedules added yet.')) +
        '</div>';

      const reload = () => {
        invalidateCache(['prog', 'tests']);
        renderProgrammesAndWindowsTab(el, isAdmin, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
      };

      el.querySelector('#btnRefProg').addEventListener('click', reload);

      if (isAdmin) {
        el.querySelector('#btnNewProg').addEventListener('click', () => openProgModal(null, reload));
        el.querySelectorAll('.btnEdProg').forEach((b) => {
          b.addEventListener('click', () => {
            const p = progs.find((x) => x.Programme_ID === b.dataset.id);
            if (p) openProgModal(p, reload);
          });
        });
        el.querySelectorAll('.btnDelProg').forEach((b) => {
          b.addEventListener('click', async () => {
            const ok = await confirmDialog('Delete Programme ' + b.dataset.id + '?', 'Deletes programme, linked enrolments, and scheduled exam windows.', { requireText: 'DELETE', danger: true });
            if (!ok) return;
            const r = await GPN.api('online.programmes.delete', { programmeId: b.dataset.id });
            if (r.ok) { toast('Programme deleted.', 'ok'); reload(); }
            else toast(r.error || 'Delete failed.', 'err');
          });
        });
        el.querySelector('#btnNewEnr').addEventListener('click', () => {
          if (!progs.length) { toast('Create an online programme first.', 'warn'); return; }
          openModal('Enrol Student in Online Programme',
            '<form id="frmEnr">' +
              '<div class="gpn-field"><label>Student *</label><select class="gpn-select" id="enStu" required>' +
                students.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_ID) + ' — ' + esc(s.Student_Name) + ' (' + esc(s.Class) + ' &middot; ' + esc(s.Mode) + ')</option>').join('') +
              '</select></div>' +
              '<div class="gpn-field gpn-mt-sm"><label>Programme *</label><select class="gpn-select" id="enProg" required>' +
                progs.map((p) => '<option value="' + esc(p.Programme_ID) + '">' + esc(p.Programme_ID) + ' — ' + esc(p.Name) + ' (' + esc(p.Billing_Type) + ')</option>').join('') +
              '</select></div>' +
              '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Enrol Student</button>' +
            '</form>',
            { titleHtml: svgIco('users', 'gpn-svg-ico-sm') + '<span>Enrol Student</span>', size: 'sm', centeredZoom: true }
          );
          document.getElementById('frmEnr').addEventListener('submit', async (e) => {
            e.preventDefault();
            const r = await GPN.api('online.enrolments.create', {
              Student_ID: document.getElementById('enStu').value,
              Programme_ID: document.getElementById('enProg').value
            });
            if (r.ok) { closeModal(true); toast(r.data.alreadyEnrolled ? 'Already enrolled.' : 'Student enrolled cleanly!', 'ok'); reload(); }
            else toast(r.error || 'Enrolment failed.', 'err');
          });
        });
        el.querySelectorAll('.btnRemEnr').forEach((b) => {
          b.addEventListener('click', async () => {
            const r = await GPN.api('online.enrolments.remove', { enrolmentId: b.dataset.id });
            if (r.ok) { toast('Enrolment removed.', 'ok'); reload(); }
            else toast(r.error || 'Failed.', 'err');
          });
        });
      }

      el.querySelector('#btnNewWin').addEventListener('click', () => {
        if (!tests.length) { toast('Create an online test first.', 'warn'); return; }
        openWindowModal(null, tests, progs, reload);
      });

      const openWinPopup = (wid) => {
        const w = windows.find((x) => x.Window_ID === wid);
        if (!w) return;
        openModal('Manage Exam Window — ' + w.Window_ID,
          '<div class="gpn-act-summary gpn-mb">' +
            '<div style="font-weight:800;color:#FFF">' + esc(w.Title) + '</div>' +
            '<div class="gpn-muted" style="font-size:0.8rem;margin-top:3px">' + esc(w.Date) + ' &middot; ' + esc(w.Start_Time) + ' – ' + esc(w.End_Time) + ' IST &middot; Gap ' + esc(w.Gap_Hours || 3) + 'h</div>' +
            (w.Submission_End ? '<div class="gpn-muted" style="font-size:0.76rem">Closes: ' + esc(w.Submission_End) + '</div>' : '') +
          '</div>' +
          '<div class="gpn-act-grid">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="waEdit">' + svgIco('edit', 'gpn-svg-ico-xs') + '<span>Edit Window</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="waMail">' + svgIco('mail', 'gpn-svg-ico-xs') + '<span>Send Email</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="waSend">' + svgIco('send', 'gpn-svg-ico-xs') + '<span>WhatsApp Alert</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="waDel">' + svgIco('trash', 'gpn-svg-ico-xs') + '<span>Delete</span></button>' +
          '</div>',
          { titleHtml: svgIco('calendar', 'gpn-svg-ico-sm') + '<span>' + esc(w.Window_ID) + ' Actions</span>', size: 'sm', centeredZoom: true }
        );
        document.getElementById('waEdit').addEventListener('click', () => { closeModal(true); openWindowModal(w, tests, progs, reload); });
        document.getElementById('waMail').addEventListener('click', async () => {
          const btn = document.getElementById('waMail');
          btn.disabled = true;
          const r = await GPN.api('online.windows.notify', { windowId: w.Window_ID, channel: 'EMAIL' });
          btn.disabled = false;
          if (r.ok) { closeModal(true); toast('Emailed ' + r.data.sent + ' of ' + r.data.totalTargets + ' student(s).', 'ok'); }
          else toast(r.error || 'Email dispatch failed.', 'err');
        });
        document.getElementById('waSend').addEventListener('click', async () => {
          const btn = document.getElementById('waSend');
          btn.disabled = true;
          const r = await GPN.api('online.windows.notify', { windowId: w.Window_ID, channel: 'WHATSAPP' });
          btn.disabled = false;
          if (r.ok) {
            closeModal(true);
            toast(r.data.status === 'DRY_RUN_SUPPRESSED' ? 'Dry-run suppressed (Launch Kill-Switch is FALSE).' : 'WhatsApp alert dispatched to ' + r.data.totalTargets + ' student(s).', 'ok');
          } else toast(r.error || 'WhatsApp dispatch failed.', 'err');
        });
        document.getElementById('waDel').addEventListener('click', async () => {
          closeModal(true);
          const ok = await confirmDialog('Delete Exam Window?', 'Cancel and remove window ' + w.Window_ID + '?', { danger: true });
          if (!ok) return;
          const r = await GPN.api('online.windows.delete', { windowId: w.Window_ID });
          if (r.ok) { toast('Exam window deleted.', 'ok'); reload(); }
          else toast(r.error || 'Delete failed.', 'err');
        });
      };

      el.querySelectorAll('.onWinRow').forEach((row) => {
        row.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          openWinPopup(row.dataset.id);
        });
      });
      el.querySelectorAll('.btnWinAct').forEach((b) => b.addEventListener('click', () => openWinPopup(b.dataset.id)));
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonRows(4);

    const [pRes, eRes, wRes, tRes, sRes] = await Promise.all([
      GPN.api('online.programmes.list'),
      GPN.api('online.enrolments.list'),
      GPN.api('online.windows.list', {}),
      GPN.api('online.tests.list'),
      GPN.api('master.students.list', { status: 'ACTIVE' })
    ]);
    if (opts.getToken && opts.tok !== opts.getToken()) return;

    const fresh = {
      progs: (pRes.ok && pRes.data && pRes.data.programmes) || [],
      enrols: (eRes.ok && eRes.data && eRes.data.enrolments) || [],
      windows: (wRes.ok && wRes.data && wRes.data.windows) || [],
      tests: (tRes.ok && tRes.data && tRes.data.tests) || [],
      students: (sRes.ok && sRes.data && sRes.data.students) || []
    };
    setCached('prog', fresh);
    paint(fresh);
  }

  function openProgModal(prog, onSaved) {
    const isEdit = Boolean(prog);
    const p = prog || {};
    openModal(isEdit ? 'Edit Programme — ' + p.Programme_ID : 'Create Online Programme',
      '<form id="frmProg">' +
        '<div class="gpn-field"><label>Programme Name *</label><input class="gpn-input" id="pgName" value="' + esc(p.Name || '') + '" required placeholder="e.g. Programme 01 — Class 10 Board Series"></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Class (Locked) *</label><select class="gpn-select" id="pgCls">' + classOptionsHtml(p.Class || 'Class 10') + '</select></div>' +
          '<div class="gpn-field"><label>Subject</label><input class="gpn-input" id="pgSub" value="' + esc(p.Subject || '') + '" placeholder="e.g. Mathematics &amp; Science"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Billing Type *</label><select class="gpn-select" id="pgBill">' +
            '<option value="PAY_PER_TEST"' + (p.Billing_Type === 'PAY_PER_TEST' ? ' selected' : '') + '>PAY_PER_TEST (Wallet per test)</option>' +
            '<option value="PREPAID_BUNDLE"' + (p.Billing_Type === 'PREPAID_BUNDLE' ? ' selected' : '') + '>PREPAID_BUNDLE (0 per test)</option>' +
          '</select></div>' +
          '<div class="gpn-field"><label>Bundle Price (INR)</label><input class="gpn-input" type="number" min="0" id="pgPrice" value="' + esc(p.Price || 0) + '"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Weeks</label><input class="gpn-input" type="number" min="1" id="pgWks" value="' + esc(p.Num_Weeks || 12) + '"></div>' +
          '<div class="gpn-field"><label>Tests / Week</label><input class="gpn-input" type="number" min="1" id="pgTpw" value="' + esc(p.Tests_Per_Week || 1) + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Description</label><textarea class="gpn-textarea" id="pgDesc" rows="2">' + esc(p.Description || '') + '</textarea></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Programme</button>' +
      '</form>',
      { titleHtml: svgIco('layers', 'gpn-svg-ico-sm') + '<span>' + (isEdit ? 'Edit Programme — ' + esc(p.Programme_ID) : 'Create Online Programme') + '</span>', size: 'sm', centeredZoom: true }
    );
    document.getElementById('frmProg').addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {
        Name: document.getElementById('pgName').value.trim(),
        Class: document.getElementById('pgCls').value,
        Subject: document.getElementById('pgSub').value.trim(),
        Billing_Type: document.getElementById('pgBill').value,
        Price: Number(document.getElementById('pgPrice').value || 0),
        Num_Weeks: Number(document.getElementById('pgWks').value || 12),
        Tests_Per_Week: Number(document.getElementById('pgTpw').value || 1),
        Description: document.getElementById('pgDesc').value.trim()
      };
      const r = isEdit
        ? await GPN.api('online.programmes.update', { programmeId: p.Programme_ID, patch: data })
        : await GPN.api('online.programmes.create', data);
      if (r.ok) { closeModal(true); toast('Programme saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  function openWindowModal(win, tests, progs, onSaved) {
    const isEdit = Boolean(win);
    const w = win || {};
    openModal(isEdit ? 'Edit Exam Window — ' + w.Window_ID : 'Schedule Dual-Window Exam',
      '<form id="frmWin">' +
        '<div class="gpn-field"><label>Online Test *</label><select class="gpn-select" id="wnTest" required>' +
          tests.map((t) => '<option value="' + esc(t.Test_ID) + '"' + (w.Test_ID === t.Test_ID ? ' selected' : '') + '>' + esc(t.Test_ID) + ' — ' + esc(t.Title) + '</option>').join('') +
        '</select></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Programme Scope (Optional)</label><select class="gpn-select" id="wnProg"><option value="">-- Match Test Programme --</option>' +
            progs.map((p) => '<option value="' + esc(p.Programme_ID) + '"' + (w.Programme_ID === p.Programme_ID ? ' selected' : '') + '>' + esc(p.Name) + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Specific Student ID (Optional)</label><input class="gpn-input" id="wnStu" value="' + esc(w.Student_ID || '') + '" placeholder="Leave blank for all"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Date (dd-MMM-yyyy) *</label><input class="gpn-input" id="wnDate" value="' + esc(w.Date || todayISTStr()) + '" required></div>' +
          '<div class="gpn-field"><label>Start (HH:mm 24h) *</label><input class="gpn-input" id="wnStart" value="' + esc(w.Start_Time || '17:00') + '" required></div>' +
          '<div class="gpn-field"><label>End (HH:mm 24h) *</label><input class="gpn-input" id="wnEnd" value="' + esc(w.End_Time || '18:00') + '" required></div>' +
          '<div class="gpn-field"><label>Gap (Hrs)</label><input class="gpn-input" type="number" min="1" id="wnGap" value="' + esc(w.Gap_Hours || 3) + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Notes</label><input class="gpn-input" id="wnNote" value="' + esc(w.Notes || '') + '"></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Exam Window</button>' +
      '</form>',
      { titleHtml: svgIco('calendar', 'gpn-svg-ico-sm') + '<span>' + (isEdit ? 'Edit Exam Window — ' + esc(w.Window_ID) : 'Schedule Dual-Window Exam') + '</span>', size: 'md', centeredZoom: true }
    );
    document.getElementById('frmWin').addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {
        Test_ID: document.getElementById('wnTest').value,
        Programme_ID: document.getElementById('wnProg').value,
        Student_ID: document.getElementById('wnStu').value.trim().toUpperCase(),
        Date: document.getElementById('wnDate').value.trim(),
        Start_Time: document.getElementById('wnStart').value.trim(),
        End_Time: document.getElementById('wnEnd').value.trim(),
        Gap_Hours: Number(document.getElementById('wnGap').value || 3),
        Notes: document.getElementById('wnNote').value.trim()
      };
      const r = isEdit
        ? await GPN.api('online.windows.update', { windowId: w.Window_ID, patch: data })
        : await GPN.api('online.windows.create', data);
      if (r.ok) { closeModal(true); toast('Exam window saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 4: ONLINE STUDY MATERIAL (SMxxxx — PRIVATE R2 gpn-estore-private)
   * ========================================================================== */
  async function renderMaterialTab(el, isAdmin, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('material') : null;

    function paint(data) {
      const list = data.materials || [];
      const progs = data.progs || [];

      el.innerHTML =
        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('lock') + '<span>Online Study Material — Private R2 (' + list.length + ')</span></h3>' +
            '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnRefMat">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddMat">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Add Material</span></button>' +
            '</div>' +
          '</div>' +
          '<p class="gpn-muted" style="margin-top:0">Stored in Private R2 (<code>gpn-estore-private</code>) with 10-minute signed links for enrolled online students plus optional free Public R2 demo.</p>' +

          (list.length
            ? '<div class="gpn-row-list">' +
              list.map((m) =>
                '<div class="gpn-row is-cyan">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-head">' +
                        '<span class="gpn-row-title">' + esc(m.Title) + '</span>' +
                        '<span class="gpn-badge gpn-badge-gold">' + esc(m.Material_ID) + '</span>' +
                        statusBadge(m.Status) +
                      '</div>' +
                      '<div class="gpn-row-meta">' +
                        '<span>' + esc(m.Class || 'All Classes') + '</span><span class="gpn-row-dot">&middot;</span>' +
                        '<span>' + esc(m.Subject || m.Category) + '</span><span class="gpn-row-dot">&middot;</span>' +
                        '<span>Scope: <code>' + esc(m.Programme_IDs || 'All Online') + '</code></span>' +
                      '</div>' +
                      '<div class="gpn-row-meta" style="margin-top:3px">' +
                        (m.R2_Key ? '<span>Private Key: <code>' + esc(m.R2_Key) + '</code></span>' : '') +
                        (m.Demo_View_URL ? '<span class="gpn-row-dot">&middot;</span><a href="' + esc(m.Demo_View_URL) + '" target="_blank" rel="noopener noreferrer">Public Demo</a>' : '') +
                      '</div>' +
                    '</div>' +
                    '<div class="gpn-row-right">' +
                      (m.Has_Private_File ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnTestSign" data-id="' + esc(m.Material_ID) + '">Test Link</button>' : '') +
                      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdMat" data-id="' + esc(m.Material_ID) + '">Edit</button>' +
                      (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelMat" data-id="' + esc(m.Material_ID) + '">' + svgIco('trash', 'gpn-svg-ico-xs') + '</button>' : '') +
                    '</div>' +
                  '</div>' +
                '</div>'
              ).join('') +
              '</div>'
            : empty('No online study material added yet.')) +
        '</div>';

      const reload = () => {
        invalidateCache('material');
        renderMaterialTab(el, isAdmin, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
      };

      el.querySelector('#btnRefMat').addEventListener('click', reload);
      el.querySelector('#btnAddMat').addEventListener('click', () => openMaterialModal(null, progs, reload));
      el.querySelectorAll('.btnEdMat').forEach((b) => {
        b.addEventListener('click', () => {
          const m = list.find((x) => x.Material_ID === b.dataset.id);
          if (m) openMaterialModal(m, progs, reload);
        });
      });
      el.querySelectorAll('.btnTestSign').forEach((b) => {
        b.addEventListener('click', async () => {
          b.disabled = true;
          const r = await GPN.api('online.material.signUrl', { materialId: b.dataset.id });
          b.disabled = false;
          if (r.ok && r.data && r.data.url) {
            window.open(r.data.url, '_blank', 'noopener');
            toast('Signed link minted (expires in ' + (r.data.expiresInSeconds || r.data.ttlSeconds || 600) + 's).', 'ok');
          } else toast(r.error || 'Sign failed.', 'err');
        });
      });
      el.querySelectorAll('.btnDelMat').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Material?', 'Remove ' + b.dataset.id + '?', { danger: true });
          if (!ok) return;
          const r = await GPN.api('online.material.delete', { materialId: b.dataset.id });
          if (r.ok) { toast('Deleted.', 'ok'); reload(); }
          else toast(r.error || 'Delete failed.', 'err');
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonRows(3);

    const [mRes, pRes] = await Promise.all([
      GPN.api('online.material.list', {}),
      GPN.api('online.programmes.list')
    ]);
    if (opts.getToken && opts.tok !== opts.getToken()) return;

    const fresh = {
      materials: (mRes.ok && mRes.data && mRes.data.materials) || [],
      progs: (pRes.ok && pRes.data && pRes.data.programmes) || []
    };
    setCached('material', fresh);
    paint(fresh);
  }

  function openMaterialModal(mat, progs, onSaved) {
    const isEdit = Boolean(mat);
    const m = mat || {};
    const curProgs = String(m.Programme_IDs || '').split(',').map((x) => x.trim()).filter(Boolean);

    openModal(isEdit ? 'Edit Material — ' + m.Material_ID : 'Add Online Study Material (Private R2)',
      '<form id="frmMat">' +
        '<div class="gpn-field"><label>Title *</label><input class="gpn-input" id="mtTitle" value="' + esc(m.Title || '') + '" required></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Class</label><select class="gpn-select" id="mtCls">' + classOptionsHtml(m.Class || '', { placeholder: 'All Classes' }) + '</select></div>' +
          '<div class="gpn-field"><label>Subject</label><input class="gpn-input" id="mtSub" value="' + esc(m.Subject || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Private R2 Key (inside gpn-estore-private)</label><input class="gpn-input" id="mtR2" value="' + esc(m.R2_Key || '') + '" placeholder="online-material/class10/pack1.pdf"></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Optional Free Public Demo Path (files.guidedpathnoida.in)</label><input class="gpn-input" id="mtDemo" value="' + esc(m.Demo_Public_R2_Path || '') + '" placeholder="demos/sample.pdf"></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Restrict to Programmes (Leave all unchecked = all online students)</label>' +
          '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
            (progs.length
              ? progs.map((p) => '<label style="font-size:0.82rem;padding:5px 9px;border-radius:4px;border:1px solid rgba(56,189,248,0.28);background:rgba(6,18,36,0.9);cursor:pointer"><input type="checkbox" class="mtPChk" value="' + esc(p.Programme_ID) + '"' + (curProgs.includes(p.Programme_ID) ? ' checked' : '') + '> ' + esc(p.Name) + '</label>').join('')
              : '<span class="gpn-muted" style="font-size:0.8rem">No programmes created yet.</span>') +
          '</div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Description</label><textarea class="gpn-textarea" id="mtDesc" rows="2">' + esc(m.Description || '') + '</textarea></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Material</button>' +
      '</form>',
      { titleHtml: svgIco('lock', 'gpn-svg-ico-sm') + '<span>' + (isEdit ? 'Edit Material — ' + esc(m.Material_ID) : 'Add Online Study Material') + '</span>', size: 'md', centeredZoom: true }
    );
    document.getElementById('frmMat').addEventListener('submit', async (e) => {
      e.preventDefault();
      const pids = Array.from(document.querySelectorAll('.mtPChk:checked')).map((c) => c.value);
      const r = await GPN.api('online.material.save', {
        Material_ID: isEdit ? m.Material_ID : '',
        Title: document.getElementById('mtTitle').value.trim(),
        Class: document.getElementById('mtCls').value,
        Subject: document.getElementById('mtSub').value.trim(),
        R2_Key: cleanR2Client(document.getElementById('mtR2').value),
        Demo_Public_R2_Path: cleanR2Client(document.getElementById('mtDemo').value),
        Programme_IDs: pids,
        Description: document.getElementById('mtDesc').value.trim()
      });
      if (r.ok) { closeModal(true); toast('Study material saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 5: FULL ADMIN WALLET AUTHORITY (CREDIT/DEBIT/ZERO/HOLD/REFUND/CORRECTION)
   * ========================================================================== */
  async function renderWalletTab(el, isSuper, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('wallet') : null;

    function paintShell(students) {
      el.innerHTML =
        '<div class="gpn-card gpn-card-gold gpn-mb">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('wallet') + '<span>Full Admin Wallet Authority (Manual Fallback &amp; Audit)</span></h3>' +
            '<span class="gpn-badge gpn-badge-info">Self-Service = Razorpay Only</span>' +
          '</div>' +
          '<p class="gpn-muted" style="margin-top:0">Students top up via Razorpay. Use this audited console for manual fallback credits' + (isSuper ? ' and Super Admin adjustments.' : '.') + '</p>' +

          '<form id="frmWalAdj">' +
            '<div class="gpn-form-row">' +
              '<div class="gpn-field"><label>Select Online-Eligible Student *</label><select class="gpn-select" id="wlStu" required>' +
                (students.length
                  ? students.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_ID) + ' — ' + esc(s.Student_Name) + ' (Bal: ' + formatINR(s.Wallet_Balance) + ' &middot; ' + esc(s.Wallet_Status) + ')</option>').join('')
                  : '<option value="">No online students yet</option>') +
              '</select></div>' +
              '<div class="gpn-field"><label>Operation *</label><select class="gpn-select" id="wlAct">' +
                '<option value="CREDIT">CREDIT (Manual Fallback Top-Up)</option>' +
                (isSuper
                  ? '<option value="DEBIT">DEBIT (Super Admin)</option>' +
                    '<option value="CORRECTION">CORRECTION (+ / - Signed)</option>' +
                    '<option value="REFUND">REFUND (Wallet Credit)</option>' +
                    '<option value="HOLD">HOLD / FREEZE Wallet</option>' +
                    '<option value="RELEASE">RELEASE Hold</option>' +
                    '<option value="ZERO_OUT">ZERO_OUT Balance</option>'
                  : '') +
              '</select></div>' +
            '</div>' +
            '<div class="gpn-form-row gpn-mt-sm">' +
              '<div class="gpn-field"><label>Amount (INR) <span class="gpn-muted">(0 for Hold/Release/Zero)</span></label><input class="gpn-input" type="number" step="0.01" id="wlAmt" value="0"></div>' +
              '<div class="gpn-field"><label>Method / Reference</label><input class="gpn-input" id="wlRef" placeholder="UPI / Cash / Bank Ref" value="UPI"></div>' +
              '<div class="gpn-field"><label>Mandatory Audit Reason *</label><input class="gpn-input" id="wlReason" required minlength="3" placeholder="e.g. Manual UPI top-up verified"></div>' +
            '</div>' +
            '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt" id="btnWlGo">' + svgIco('shield', 'gpn-svg-ico-xs') + '<span>Execute Wallet Operation</span></button>' +
          '</form>' +
        '</div>' +

        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('file') + '<span>Immutable Wallet Audit Ledger</span></h3>' +
            '<div class="gpn-flex">' +
              '<select class="gpn-select" id="wlFilterStu" style="max-width:210px"><option value="ALL">All Students</option>' +
                students.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_ID) + ' — ' + esc(s.Student_Name) + '</option>').join('') +
              '</select>' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnWlLoad">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Load</span></button>' +
            '</div>' +
          '</div>' +
          '<div id="wlLedWrap">' + skeletonRows(3) + '</div>' +
        '</div>';

      async function loadLedger() {
        const wrap = el.querySelector('#wlLedWrap');
        const r = await GPN.api('online.wallet.ledger', { studentId: el.querySelector('#wlFilterStu').value, limit: 120 });
        if (opts.getToken && opts.tok !== opts.getToken()) return;
        if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
        const list = (r.data && r.data.entries) || [];
        if (!list.length) { wrap.innerHTML = empty('No wallet transactions yet.'); return; }

        wrap.innerHTML =
          '<div class="gpn-row-list">' +
          list.map((w) => {
            const amt = Number(w.Amount || 0);
            const isPos = amt >= 0;
            return (
              '<div class="gpn-row ' + (isPos ? 'is-ok' : 'is-err') + '">' +
                '<div class="gpn-row-main">' +
                  '<div class="gpn-row-body">' +
                    '<div class="gpn-row-head">' +
                      '<span class="gpn-row-title">' + esc(w.Student_Name ? (w.Student_Name + ' (' + w.Student_ID + ')') : w.Student_ID) + '</span>' +
                      '<span class="gpn-badge gpn-badge-info">' + esc(w.Entry_ID) + '</span>' +
                      statusBadge(w.Type) +
                    '</div>' +
                    '<div class="gpn-row-meta">' +
                      '<span>' + esc(w.Entry_Date) + '</span><span class="gpn-row-dot">&middot;</span>' +
                      '<span>After: <strong>' + formatINR(w.Balance_After) + '</strong></span><span class="gpn-row-dot">&middot;</span>' +
                      '<span>' + esc(w.Method) + (w.Reference ? ' (' + esc(w.Reference) + ')' : '') + '</span>' +
                    '</div>' +
                    '<div class="gpn-row-meta" style="margin-top:2px"><span>' + esc(w.Reason || w.Notes || '-') + '</span></div>' +
                  '</div>' +
                  '<div class="gpn-row-right">' +
                    '<span class="gpn-row-metric" style="color:' + (isPos ? 'var(--gpn-ok)' : 'var(--gpn-err)') + '">' + (isPos ? '+' : '') + formatINR(amt) + '</span>' +
                    (isSuper
                      ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdWl" data-id="' + esc(w.Entry_ID) + '">Edit</button>' +
                        '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelWl" data-id="' + esc(w.Entry_ID) + '">' + svgIco('trash', 'gpn-svg-ico-xs') + '</button>'
                      : '') +
                  '</div>' +
                '</div>' +
              '</div>'
            );
          }).join('') +
          '</div>';

        if (isSuper) {
          wrap.querySelectorAll('.btnEdWl').forEach((b) => {
            b.addEventListener('click', () => {
              const w = list.find((x) => x.Entry_ID === b.dataset.id);
              if (!w) return;
              openModal('Edit Wallet Metadata — ' + w.Entry_ID,
                '<form id="frmEdWl">' +
                  '<div class="gpn-field"><label>Reference</label><input class="gpn-input" id="ewRef" value="' + esc(w.Reference || '') + '"></div>' +
                  '<div class="gpn-field gpn-mt-sm"><label>Method</label><input class="gpn-input" id="ewMet" value="' + esc(w.Method || '') + '"></div>' +
                  '<div class="gpn-field gpn-mt-sm"><label>Reason *</label><input class="gpn-input" id="ewRea" required minlength="3" value="' + esc(w.Reason || '') + '"></div>' +
                  '<div class="gpn-field gpn-mt-sm"><label>Notes</label><input class="gpn-input" id="ewNot" value="' + esc(w.Notes || '') + '"></div>' +
                  '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Metadata</button>' +
                '</form>',
                { size: 'sm', centeredZoom: true }
              );
              document.getElementById('frmEdWl').addEventListener('submit', async (ev) => {
                ev.preventDefault();
                const ur = await GPN.api('online.wallet.editMeta', {
                  entryId: w.Entry_ID,
                  Reference: document.getElementById('ewRef').value.trim(),
                  Method: document.getElementById('ewMet').value.trim(),
                  Reason: document.getElementById('ewRea').value.trim(),
                  Notes: document.getElementById('ewNot').value.trim()
                });
                if (ur.ok) { closeModal(true); toast('Metadata updated.', 'ok'); loadLedger(); }
                else toast(ur.error || 'Failed.', 'err');
              });
            });
          });

          wrap.querySelectorAll('.btnDelWl').forEach((b) => {
            b.addEventListener('click', async () => {
              const ok = await confirmDialog('Pre-Launch Delete Wallet Row?', 'Strictly blocked when Launch = TRUE. Removes test row ' + b.dataset.id + ' and recalculates running balance.', { requireText: 'DELETE', danger: true });
              if (!ok) return;
              const dr = await GPN.api('online.wallet.deletePreLaunch', { entryId: b.dataset.id, confirmText: 'DELETE' });
              if (dr.ok) {
                toast('Deleted. Recalculated balance: ' + formatINR(dr.data.newBalance), 'ok');
                invalidateCache('wallet');
                renderWalletTab(el, isSuper, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
              } else toast(dr.error || 'Delete blocked/failed.', 'err');
            });
          });
        }
      }

      el.querySelector('#frmWalAdj').addEventListener('submit', async (e) => {
        e.preventDefault();
        const sid = el.querySelector('#wlStu').value;
        const action = el.querySelector('#wlAct').value;
        if (!sid) { toast('Select a student first.', 'warn'); return; }
        let confirmZeroOut = false;
        if (action === 'ZERO_OUT') {
          const ok = await confirmDialog('Zero-Out Student Wallet?', 'Sets ' + sid + ' balance to 0 with an immutable settlement ledger row.', { requireText: 'ZERO', danger: true });
          if (!ok) return;
          confirmZeroOut = true;
        }
        const btn = el.querySelector('#btnWlGo');
        btn.disabled = true;
        const refRaw = el.querySelector('#wlRef').value.trim();
        const r = await GPN.api('online.wallet.adjust', {
          studentId: sid,
          action,
          amount: Number(el.querySelector('#wlAmt').value || 0),
          reference: refRaw,
          method: refRaw.toUpperCase().slice(0, 20) || 'UPI',
          reason: el.querySelector('#wlReason').value.trim(),
          confirmZeroOut
        });
        btn.disabled = false;
        if (r.ok) {
          toast('Wallet updated! Balance: ' + formatINR(r.data.Balance_After) + ' [' + r.data.Wallet_Status + ']', 'ok');
          invalidateCache('wallet');
          renderWalletTab(el, isSuper, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
        } else {
          toast(r.error || 'Wallet operation failed.', 'err');
        }
      });

      el.querySelector('#btnWlLoad').addEventListener('click', loadLedger);
      loadLedger();
    }

    if (cached) paintShell(cached.students || []);
    else el.innerHTML = skeletonCards(2);

    const stRes = await GPN.api('online.students.list', {});
    if (opts.getToken && opts.tok !== opts.getToken()) return;
    const students = (stRes.ok && stRes.data && stRes.data.students) || [];
    setCached('wallet', { students });
    paintShell(students);
  }

  /* ==========================================================================
   * TAB 6: PENDING SELF-REG APPROVALS, 90-DAY REACTIVATIONS & REQUESTS (PRxxxx)
   * ========================================================================== */
  async function renderApprovalsAndRequestsTab(el, isAdmin, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('approvals') : null;

    function paint(data) {
      const pending = data.pending || [];
      const reacts = data.reacts || [];
      const requests = data.requests || [];
      const progs = data.progs || [];

      el.innerHTML =
        (isAdmin
          ? '<div class="gpn-card gpn-card-gold gpn-mb">' +
              '<div class="gpn-card-header">' +
                '<h3 class="gpn-card-title">' + svgIco('clock') + '<span>Pending Online Self-Registrations (' + pending.length + ')</span></h3>' +
                '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnRefApp">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
              '</div>' +
              (pending.length
                ? '<div class="gpn-row-list">' +
                  pending.map((s) =>
                    '<div class="gpn-row is-gold">' +
                      '<div class="gpn-row-main">' +
                        '<div class="gpn-row-body">' +
                          '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(s.Student_Name) + '</span><span class="gpn-badge gpn-badge-gold">' + esc(s.Student_ID) + '</span>' + statusBadge('PENDING_APPROVAL') + '</div>' +
                          '<div class="gpn-row-meta"><span>' + esc(s.Class) + '</span><span class="gpn-row-dot">&middot;</span><span>Mobile: ' + esc(s.Parent_Phone || s.Student_Phone) + '</span>' + (s.Student_Email ? '<span class="gpn-row-dot">&middot;</span><span>' + esc(s.Student_Email) + '</span>' : '') + '</div>' +
                        '</div>' +
                        '<div class="gpn-row-right">' +
                          '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs btnAppReg" data-id="' + esc(s.Student_ID) + '" data-name="' + esc(s.Student_Name) + '">Approve</button>' +
                          '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnRejReg" data-id="' + esc(s.Student_ID) + '">Reject</button>' +
                        '</div>' +
                      '</div>' +
                    '</div>'
                  ).join('') +
                  '</div>'
                : empty('No pending online self-registrations.')) +
              (reacts.length
                ? '<hr class="gpn-divider"><h4 style="margin:0 0 8px;color:var(--gpn-cyan-bright)">90-Day Inactivity Reactivation Requests (' + reacts.length + ')</h4>' +
                  '<div class="gpn-row-list">' +
                  reacts.map((s) =>
                    '<div class="gpn-row is-cyan">' +
                      '<div class="gpn-row-main">' +
                        '<div class="gpn-row-body">' +
                          '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(s.Student_Name) + '</span><span class="gpn-badge gpn-badge-info">' + esc(s.Student_ID) + '</span></div>' +
                          '<div class="gpn-row-meta"><span>' + esc(s.Class) + '</span><span class="gpn-row-dot">&middot;</span><span>Requested: ' + esc(s.Reactivation_Requested_At) + '</span></div>' +
                        '</div>' +
                        '<div class="gpn-row-right"><button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnReactStu" data-id="' + esc(s.Student_ID) + '">Reactivate</button></div>' +
                      '</div>' +
                    '</div>'
                  ).join('') +
                  '</div>'
                : '') +
            '</div>'
          : '') +

        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('inbox') + '<span>Student Programme &amp; Material Requests (' + requests.length + ')</span></h3>' +
            (!isAdmin ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnRefApp">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' : '') +
          '</div>' +
          (requests.length
            ? '<div class="gpn-row-list">' +
              requests.map((q) =>
                '<div class="gpn-row ' + (q.Status === 'PENDING' ? 'is-gold' : (q.Status === 'FULFILLED' ? 'is-ok' : 'is-cyan')) + '">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-head">' +
                        '<span class="gpn-row-title">' + esc(q.Student_Name || q.Student_ID) + '</span>' +
                        '<span class="gpn-badge gpn-badge-info">' + esc(q.Request_ID) + '</span>' +
                        statusBadge(q.Request_Type) +
                        statusBadge(q.Status) +
                      '</div>' +
                      '<div class="gpn-row-meta">' +
                        '<span>' + esc(q.Student_ID) + '</span><span class="gpn-row-dot">&middot;</span>' +
                        '<span>' + esc(q.Class) + '</span><span class="gpn-row-dot">&middot;</span>' +
                        '<span>' + esc(q.Created_At) + '</span>' +
                        (q.Subject || q.Programme_Title ? '<span class="gpn-row-dot">&middot;</span><span>' + esc(q.Subject || q.Programme_Title) + '</span>' : '') +
                      '</div>' +
                      '<div style="font-size:0.84rem;margin-top:5px;color:#E2EEFF">' + esc(q.Message) + '</div>' +
                      (q.Admin_Note ? '<div class="gpn-muted" style="font-size:0.75rem;margin-top:2px">Admin Note: ' + esc(q.Admin_Note) + '</div>' : '') +
                    '</div>' +
                    '<div class="gpn-row-right">' +
                      (q.Status !== 'FULFILLED' ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs btnReqSt" data-id="' + esc(q.Request_ID) + '" data-st="FULFILLED">Fulfill</button>' : '') +
                      (q.Status !== 'DISMISSED' ? '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-xs btnReqSt" data-id="' + esc(q.Request_ID) + '" data-st="DISMISSED">Dismiss</button>' : '') +
                      (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnReqDel" data-id="' + esc(q.Request_ID) + '">' + svgIco('trash', 'gpn-svg-ico-xs') + '</button>' : '') +
                    '</div>' +
                  '</div>' +
                '</div>'
              ).join('') +
              '</div>'
            : empty('No programme or study material requests yet.')) +
        '</div>';

      const reload = () => {
        invalidateCache(['approvals', 'wallet', 'tests', 'prog']);
        renderApprovalsAndRequestsTab(el, isAdmin, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
      };

      const refBtn = el.querySelector('#btnRefApp');
      if (refBtn) refBtn.addEventListener('click', reload);

      el.querySelectorAll('.btnAppReg').forEach((b) => {
        b.addEventListener('click', () => {
          const sid = b.dataset.id;
          const sname = b.dataset.name;
          openModal('Approve Online Student — ' + sid,
            '<div class="gpn-field"><label>Auto-Enrol in Programme (Optional)</label><select class="gpn-select" id="appProg"><option value="">-- Enrol Later --</option>' +
              progs.map((p) => '<option value="' + esc(p.Programme_ID) + '">' + esc(p.Name) + ' (' + esc(p.Class) + ')</option>').join('') +
            '</select></div>' +
            '<label class="gpn-flex gpn-mt-sm" style="cursor:pointer"><input type="checkbox" id="appPar"> Also activate linked Parent login</label>' +
            '<button type="button" class="gpn-btn gpn-btn-ok gpn-mt" id="btnDoApprove">Approve &amp; Activate ' + esc(sid) + '</button>',
            { titleHtml: svgIco('check', 'gpn-svg-ico-sm') + '<span>Approve ' + esc(sid) + '</span>', size: 'sm', centeredZoom: true }
          );
          document.getElementById('btnDoApprove').addEventListener('click', async () => {
            const btn = document.getElementById('btnDoApprove');
            btn.disabled = true;
            const r = await GPN.api('online.selfRegister.approve', {
              studentId: sid,
              programmeId: document.getElementById('appProg').value,
              enableParentLogin: document.getElementById('appPar').checked
            });
            btn.disabled = false;
            if (r.ok) {
              closeModal(true);
              toast(sid + ' approved & activated!', 'ok');
              reload();
              if (window.GPN_ADMIN_PDF && typeof window.GPN_ADMIN_PDF.openWelcomeKitModal === 'function') {
                window.GPN_ADMIN_PDF.openWelcomeKitModal(sid, sname);
              }
            } else {
              toast(r.error || 'Approval failed.', 'err');
            }
          });
        });
      });

      el.querySelectorAll('.btnRejReg').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Reject & Delete Pending Registration?', 'Cleanly removes unapproved row ' + b.dataset.id + ' without polluting Contact Directory.', { danger: true });
          if (!ok) return;
          const r = await GPN.api('online.selfRegister.rejectDelete', { studentId: b.dataset.id });
          if (r.ok) { toast('Rejected & deleted cleanly.', 'ok'); reload(); }
          else toast(r.error || 'Failed.', 'err');
        });
      });

      el.querySelectorAll('.btnReactStu').forEach((b) => {
        b.addEventListener('click', async () => {
          const r = await GPN.api('online.selfRegister.approve', { studentId: b.dataset.id });
          if (r.ok) { toast(b.dataset.id + ' reactivated!', 'ok'); reload(); }
          else toast(r.error || 'Reactivation failed.', 'err');
        });
      });

      el.querySelectorAll('.btnReqSt').forEach((b) => {
        b.addEventListener('click', async () => {
          const r = await GPN.api('online.requests.updateStatus', { requestId: b.dataset.id, status: b.dataset.st });
          if (r.ok) { toast('Request marked ' + b.dataset.st + '.', 'ok'); reload(); }
          else toast(r.error || 'Failed.', 'err');
        });
      });

      el.querySelectorAll('.btnReqDel').forEach((b) => {
        b.addEventListener('click', async () => {
          const r = await GPN.api('online.requests.delete', { requestId: b.dataset.id });
          if (r.ok) { toast('Request deleted.', 'ok'); reload(); }
          else toast(r.error || 'Failed.', 'err');
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonRows(3);

    const [pendRes, reqRes, progRes] = await Promise.all([
      isAdmin ? GPN.api('online.selfRegister.pendingList') : Promise.resolve({ ok: true, data: { pendingApprovals: [], reactivationRequests: [] } }),
      GPN.api('online.requests.list', { status: 'ALL' }),
      GPN.api('online.programmes.list')
    ]);
    if (opts.getToken && opts.tok !== opts.getToken()) return;

    const fresh = {
      pending: (pendRes.ok && pendRes.data && pendRes.data.pendingApprovals) || [],
      reacts: (pendRes.ok && pendRes.data && pendRes.data.reactivationRequests) || [],
      requests: (reqRes.ok && reqRes.data && reqRes.data.requests) || [],
      progs: (progRes.ok && progRes.data && progRes.data.programmes) || []
    };
    setCached('approvals', fresh);
    paint(fresh);
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-online'] = { render };
})();
