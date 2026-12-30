/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-admin-fees-matrix.js
 * Role: Full Session Fee Matrix Companion for mod-admin-fees.js
 * - SUPER_ADMIN (T0001) configures monthly offline GPN Center Fees by:
 *   Session x Board (CBSE | UP Board | ICSE | NIOS) x Class (Nursery–Class 12)
 *   x Batch Tier (STANDARD: 20–25 students | PREMIUM: Max 12 students)
 * - Wired to fees.matrix.get, fees.matrix.save (Save Draft), and
 *   fees.matrix.publish (Publish Live / Unpublish)
 * - Includes Board Copy helper & Pure-White A4 Fee Schedule Print (gpn-logo1.jpg
 *   + live Admin-editable Office Hours)
 * - ADMIN (T0002) gets clean read-only inspection & Print Fee Chart PDF
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes,
 * 4 honest button variants only (.gpn-btn / -primary / -ok / -danger).
 * Exposes: window.GPN_ADMIN_FEES_MATRIX
 * ============================================================================ */

(function (global) {
  'use strict';

  const {
    esc, formatINR, todayISTStr, statusBadge, toast,
    confirm: confirmDialog, printPureWhitePdf, skeletonCards
  } = GPN.ui;

  const U = GPN.URLS || {};
  const FALLBACK_OFFICE_HOURS = 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM';

  const BOARDS = ['CBSE', 'UP Board', 'ICSE', 'NIOS'];
  const TIERS = ['STANDARD', 'PREMIUM'];
  const LOCKED_CLASSES = (Array.isArray(GPN.CLASSES) && GPN.CLASSES.length)
    ? GPN.CLASSES.slice()
    : [
        'Nursery', 'LKG', 'UKG',
        'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6',
        'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'
      ];

  const SVG_PATHS = {
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
    globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>'
  };

  function svgIco(name, cls) {
    const p = SVG_PATHS[name] || SVG_PATHS.grid;
    return '<svg class="gpn-svg-ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  function getLiveOfficeHours() {
    if (GPN.ui && typeof GPN.ui.getOfficeHours === 'function') {
      return GPN.ui.getOfficeHours('en');
    }
    return GPN.OFFICE_HOURS || FALLBACK_OFFICE_HOURS;
  }

  function getPrintLogo() {
    return U.INSTITUTE_LOGO || U.LOGO || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg';
  }

  function normBoard(raw) {
    const s = String(raw || 'CBSE').trim();
    const match = BOARDS.find((b) => b.toLowerCase() === s.toLowerCase());
    return match || s || 'CBSE';
  }

  function normTier(raw) {
    return String(raw || 'STANDARD').trim().toUpperCase() === 'PREMIUM' ? 'PREMIUM' : 'STANDARD';
  }

  function makeCellKey(board, className, tier) {
    return normBoard(board).toLowerCase() + '|' + String(className || '').trim().toLowerCase() + '|' + normTier(tier);
  }

  function extractMatrixRows(data) {
    if (!data || typeof data !== 'object') return [];
    const list = Array.isArray(data.rows)
      ? data.rows
      : (Array.isArray(data.matrix) ? data.matrix : (Array.isArray(data.entries) ? data.entries : []));
    return list.map((r) => ({
      session_label: String(r.session_label || r.sessionLabel || data.sessionLabel || data.session || '2026-27').trim(),
      board: normBoard(r.board || r.Board || 'CBSE'),
      class_name: String(r.class_name || r.className || r.Class || '').trim(),
      batch_tier: normTier(r.batch_tier || r.batchTier || r.tier || 'STANDARD'),
      monthly_fee: Math.max(0, Math.round(Number(r.monthly_fee ?? r.monthlyFee ?? r.fee ?? 0) || 0)),
      is_published: r.is_published === true || r.isPublished === true || String(r.is_published || r.isPublished || '').toUpperCase() === 'TRUE'
    })).filter((r) => Boolean(r.class_name));
  }

  function buildMatrixPrintHtml(sessionLabel, board, rowsForBoard) {
    const logoUrl = getPrintLogo();
    const refundsUrl = U.REFUNDS || 'https://my.guidedpathnoida.in/digital/#refunds';
    const liveHours = getLiveOfficeHours();
    const byClass = Object.create(null);

    rowsForBoard.forEach((r) => {
      if (!byClass[r.class_name]) byClass[r.class_name] = { STANDARD: 0, PREMIUM: 0 };
      byClass[r.class_name][r.batch_tier] = r.monthly_fee;
    });

    const tableRows = LOCKED_CLASSES.map((cls) => {
      const pair = byClass[cls] || { STANDARD: 0, PREMIUM: 0 };
      return (
        '<tr>' +
          '<td><strong>' + esc(cls) + '</strong></td>' +
          '<td>' + (pair.STANDARD > 0 ? formatINR(pair.STANDARD) + ' / month' : '-') + '</td>' +
          '<td>' + (pair.PREMIUM > 0 ? formatINR(pair.PREMIUM) + ' / month' : '-') + '</td>' +
        '</tr>'
      );
    }).join('');

    return (
      '<div class="hdr"><div class="hdr-left"><img src="' + esc(logoUrl) + '" alt="Guided Path Noida">' +
        '<div><h2>Guided Path Noida — Official GPN Center Fee Matrix</h2>' +
        '<div class="meta">Session ' + esc(sessionLabel) + ' &middot; Board: <strong>' + esc(board) + '</strong> &middot; Generated (IST): ' + esc(todayISTStr()) + '</div>' +
      '</div></div></div>' +
      '<div class="box">' +
        '<strong>Batch Tiers:</strong> Standard Batch (20–25 students/batch) &nbsp;|&nbsp; Premium Batch (Max 12 students/batch, regular printouts, coloured diagram sheets &amp; online material discounts).' +
      '</div>' +
      '<table><thead><tr><th>Class</th><th>Standard Batch (20–25)</th><th>Premium Batch (Max 12)</th></tr></thead><tbody>' +
        tableRows +
      '</tbody></table>' +
      '<div class="box">' +
        '<div class="meta"><strong>Center Address:</strong> Sector 62, Nawada (Near Govt. School), Noida 201301 &middot; <strong>Office Hours:</strong> ' + esc(liveHours) + '</div>' +
        '<div class="meta"><strong>Official Refund Policy:</strong> <a href="' + esc(refundsUrl) + '">' + esc(refundsUrl) + '</a> &middot; www.GuidedPathNoida.in</div>' +
      '</div>'
    );
  }

  /* ==========================================================================
   * MAIN TAB RENDERER: SESSION FEE MATRIX (STANDARD VS PREMIUM)
   * ========================================================================== */
  async function renderFeeMatrixTab(el, isSuper, opts) {
    opts = opts || {};
    const canEdit = Boolean(isSuper);

    let activeSession = String(opts.sessionLabel || '').trim();
    let activeBoard = 'CBSE';
    let availableSessions = [];
    let allRows = [];
    let cellMap = Object.create(null);
    let hasUnsaved = false;

    function rebuildCellMap() {
      cellMap = Object.create(null);
      allRows.forEach((r) => {
        cellMap[makeCellKey(r.board, r.class_name, r.batch_tier)] = {
          monthly_fee: r.monthly_fee,
          is_published: r.is_published
        };
      });
    }

    function getCell(board, cls, tier) {
      return cellMap[makeCellKey(board, cls, tier)] || { monthly_fee: 0, is_published: false };
    }

    function boardStats(board) {
      let configured = 0;
      let published = 0;
      LOCKED_CLASSES.forEach((cls) => {
        TIERS.forEach((tier) => {
          const c = getCell(board, cls, tier);
          if (c.monthly_fee > 0) {
            configured++;
            if (c.is_published) published++;
          }
        });
      });
      return { configured, published, totalSlots: LOCKED_CLASSES.length * 2 };
    }

    function overallStats() {
      let configured = 0;
      let published = 0;
      allRows.forEach((r) => {
        if (r.monthly_fee > 0) {
          configured++;
          if (r.is_published) published++;
        }
      });
      return { configured, published };
    }

    function collectCurrentBoardEntries() {
      const entries = [];
      LOCKED_CLASSES.forEach((cls) => {
        const stdInp = el.querySelector('.fmFeeInp[data-cls="' + cls + '"][data-tier="STANDARD"]');
        const preInp = el.querySelector('.fmFeeInp[data-cls="' + cls + '"][data-tier="PREMIUM"]');
        const stdFee = Math.max(0, Math.round(Number(stdInp ? stdInp.value : 0) || 0));
        const preFee = Math.max(0, Math.round(Number(preInp ? preInp.value : 0) || 0));
        const stdPrev = getCell(activeBoard, cls, 'STANDARD');
        const prePrev = getCell(activeBoard, cls, 'PREMIUM');

        [
          { tier: 'STANDARD', fee: stdFee, pub: stdPrev.is_published },
          { tier: 'PREMIUM', fee: preFee, pub: prePrev.is_published }
        ].forEach((item) => {
          entries.push({
            session_label: activeSession,
            sessionLabel: activeSession,
            board: activeBoard,
            class_name: cls,
            className: cls,
            batch_tier: item.tier,
            batchTier: item.tier,
            monthly_fee: item.fee,
            monthlyFee: item.fee,
            is_published: Boolean(item.pub),
            isPublished: Boolean(item.pub)
          });
        });
      });
      return entries;
    }

    function updateRowDiff(cls) {
      const stdInp = el.querySelector('.fmFeeInp[data-cls="' + cls + '"][data-tier="STANDARD"]');
      const preInp = el.querySelector('.fmFeeInp[data-cls="' + cls + '"][data-tier="PREMIUM"]');
      const diffEl = el.querySelector('.fmRowDiff[data-cls="' + cls + '"]');
      if (!diffEl) return;
      const sVal = Math.max(0, Math.round(Number(stdInp ? stdInp.value : 0) || 0));
      const pVal = Math.max(0, Math.round(Number(preInp ? preInp.value : 0) || 0));
      if (sVal > 0 && pVal > 0) {
        const diff = pVal - sVal;
        diffEl.textContent = (diff >= 0 ? '+' : '') + formatINR(diff);
      } else {
        diffEl.textContent = '-';
      }
    }

    function syncDirtyBanner() {
      const b = el.querySelector('#fmUnsavedBadge');
      if (b) b.classList.toggle('gpn-hidden', !hasUnsaved);
    }

    function paint() {
      const stBoard = boardStats(activeBoard);
      const stAll = overallStats();
      const boardIsLive = stBoard.configured > 0 && stBoard.published >= stBoard.configured;
      const boardHasDrafts = stBoard.configured > 0 && stBoard.published < stBoard.configured;

      const sessionOpts = availableSessions.map((s) =>
        '<option value="' + esc(s) + '"' + (s === activeSession ? ' selected' : '') + '>' + esc(s) + '</option>'
      ).join('');

      const otherBoards = BOARDS.filter((b) => b !== activeBoard);

      el.innerHTML =
        '<div class="gpn-grid gpn-grid-3 gpn-mb">' +
          '<div class="gpn-kpi">' +
            '<div class="gpn-kpi-label">Active Session Matrix</div>' +
            '<div class="gpn-kpi-value gpn-text-cyan">' + esc(activeSession || '2026-27') + '</div>' +
            '<div class="gpn-kpi-sub">' + esc(stAll.configured) + ' rate(s) configured across boards</div>' +
          '</div>' +
          '<div class="gpn-kpi">' +
            '<div class="gpn-kpi-label">' + esc(activeBoard) + ' Configured</div>' +
            '<div class="gpn-kpi-value">' + esc(stBoard.configured) + ' / ' + esc(stBoard.totalSlots) + '</div>' +
            '<div class="gpn-kpi-sub">Standard &amp; Premium class slots</div>' +
          '</div>' +
          '<div class="gpn-kpi">' +
            '<div class="gpn-kpi-label">' + esc(activeBoard) + ' Live Status</div>' +
            '<div class="gpn-kpi-value ' + (boardIsLive ? 'gpn-text-ok' : 'gpn-text-gold') + '">' +
              (boardIsLive ? 'LIVE' : (boardHasDrafts ? 'DRAFT' : 'EMPTY')) +
            '</div>' +
            '<div class="gpn-kpi-sub">' + esc(stBoard.published) + ' published on admission.html</div>' +
          '</div>' +
        '</div>' +

        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('grid') + '<span>Session Fee Matrix (Standard vs. Premium)</span></h3>' +
            '<div class="gpn-flex gpn-gap-sm">' +
              '<span id="fmUnsavedBadge" class="gpn-badge gpn-badge-warn' + (hasUnsaved ? '' : ' gpn-hidden') + '">Unsaved Edits</span>' +
              (canEdit
                ? '<span class="gpn-badge gpn-badge-gold">Super Admin Editable</span>'
                : '<span class="gpn-badge gpn-badge-info">Read-Only (T0001 Edits)</span>') +
            '</div>' +
          '</div>' +

          '<p class="gpn-muted gpn-mt-0 gpn-text-sm">' +
            'Set monthly offline GPN Center Fees for <strong>Standard (20–25 students)</strong> and <strong>Premium (Max 12 students)</strong> batches. ' +
            'Published rates appear live on the Admission Form transparency box and auto-fill the Approve &amp; Enroll fee field (manual concessions remain allowed).' +
          '</p>' +

          '<div class="gpn-filter-bar gpn-mb">' +
            '<select class="gpn-select" id="fmSessionSel" aria-label="Academic Session">' + sessionOpts + '</select>' +
            (canEdit ? '<button type="button" class="gpn-btn gpn-btn-sm" id="btnFmAddSession">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>New Session</span></button>' : '') +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="btnFmRefresh">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Reload</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="btnFmPrint">' + svgIco('printer', 'gpn-svg-ico-xs') + '<span>Print A4 Chart</span></button>' +
          '</div>' +

          '<div class="gpn-tabs gpn-mb-sm" id="fmBoardTabs">' +
            BOARDS.map((b) =>
              '<button type="button" class="gpn-tab-btn' + (b === activeBoard ? ' active' : '') + '" data-board="' + esc(b) + '">' + esc(b) + '</button>'
            ).join('') +
          '</div>' +

          (canEdit
            ? '<div class="gpn-between gpn-mb-sm gpn-gap-sm">' +
                '<div class="gpn-flex gpn-gap-sm">' +
                  '<select class="gpn-select" id="fmCopyFromBoard" aria-label="Copy fees from board">' +
                    '<option value="">Copy rates from another board...</option>' +
                    otherBoards.map((b) => '<option value="' + esc(b) + '">Copy from ' + esc(b) + '</option>').join('') +
                  '</select>' +
                  '<button type="button" class="gpn-btn gpn-btn-xs" id="btnFmCopyBoard">' + svgIco('copy', 'gpn-svg-ico-xs') + '<span>Apply Copy</span></button>' +
                '</div>' +
                '<div class="gpn-flex gpn-gap-sm">' +
                  '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnFmSaveDraft">' + svgIco('save', 'gpn-svg-ico-xs') + '<span>Save Draft</span></button>' +
                  '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="btnFmPublishLive">' + svgIco('globe', 'gpn-svg-ico-xs') + '<span>Publish Live</span></button>' +
                  (stBoard.published > 0
                    ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="btnFmUnpublish">Unpublish</button>'
                    : '') +
                '</div>' +
              '</div>'
            : '') +

          '<div class="gpn-table-wrap">' +
            '<table class="gpn-table">' +
              '<thead><tr>' +
                '<th>Class (Locked)</th>' +
                '<th>Standard Batch (20–25) ₹/mo</th>' +
                '<th>Premium Batch (Max 12) ₹/mo</th>' +
                '<th>Premium Diff</th>' +
                '<th>Status</th>' +
              '</tr></thead>' +
              '<tbody>' +
                LOCKED_CLASSES.map((cls) => {
                  const sCell = getCell(activeBoard, cls, 'STANDARD');
                  const pCell = getCell(activeBoard, cls, 'PREMIUM');
                  const sVal = sCell.monthly_fee;
                  const pVal = pCell.monthly_fee;
                  const diffTxt = (sVal > 0 && pVal > 0) ? ((pVal - sVal >= 0 ? '+' : '') + formatINR(pVal - sVal)) : '-';
                  const rowStatus = (sVal === 0 && pVal === 0)
                    ? '<span class="gpn-badge gpn-badge-info">Unset</span>'
                    : (((sVal === 0 || sCell.is_published) && (pVal === 0 || pCell.is_published))
                      ? statusBadge('LIVE')
                      : statusBadge('DRAFT'));

                  return (
                    '<tr>' +
                      '<td><strong>' + esc(cls) + '</strong></td>' +
                      '<td>' +
                        (canEdit
                          ? '<input class="gpn-input fmFeeInp" type="number" min="0" step="50" data-cls="' + esc(cls) + '" data-tier="STANDARD" value="' + esc(sVal > 0 ? sVal : '') + '" placeholder="0">'
                          : (sVal > 0 ? '<strong>' + formatINR(sVal) + '</strong>' : '<span class="gpn-muted">-</span>')) +
                      '</td>' +
                      '<td>' +
                        (canEdit
                          ? '<input class="gpn-input fmFeeInp" type="number" min="0" step="50" data-cls="' + esc(cls) + '" data-tier="PREMIUM" value="' + esc(pVal > 0 ? pVal : '') + '" placeholder="0">'
                          : (pVal > 0 ? '<strong>' + formatINR(pVal) + '</strong>' : '<span class="gpn-muted">-</span>')) +
                      '</td>' +
                      '<td class="gpn-muted fmRowDiff" data-cls="' + esc(cls) + '">' + esc(diffTxt) + '</td>' +
                      '<td>' + rowStatus + '</td>' +
                    '</tr>'
                  );
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>' +

          (canEdit
            ? '<div class="gpn-between gpn-mt gpn-gap-sm">' +
                '<span class="gpn-muted gpn-text-xs">Tip: Leave a cell blank or 0 if that class/tier is not offered for ' + esc(activeBoard) + '.</span>' +
                '<div class="gpn-flex gpn-gap-sm">' +
                  '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnFmSaveDraftBottom">' + svgIco('save', 'gpn-svg-ico-xs') + '<span>Save Draft</span></button>' +
                  '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="btnFmPublishLiveBottom">' + svgIco('globe', 'gpn-svg-ico-xs') + '<span>Publish Live</span></button>' +
                '</div>' +
              '</div>'
            : '') +
        '</div>';

      /* Wire Session & Board Controls */
      const sessSel = el.querySelector('#fmSessionSel');
      if (sessSel) {
        sessSel.addEventListener('change', async () => {
          if (hasUnsaved) {
            const ok = await confirmDialog('Discard Unsaved Fee Changes?', 'You have unsaved edits for ' + activeBoard + '. Switch session without saving?');
            if (!ok) { sessSel.value = activeSession; return; }
          }
          activeSession = sessSel.value;
          hasUnsaved = false;
          loadMatrix(activeSession);
        });
      }

      const addSessBtn = el.querySelector('#btnFmAddSession');
      if (addSessBtn) {
        addSessBtn.addEventListener('click', () => {
          const entered = global.prompt('Enter new Academic Session label (e.g. 2027-28):', '2027-28');
          const clean = String(entered || '').trim();
          if (!clean) return;
          if (!availableSessions.includes(clean)) availableSessions.unshift(clean);
          activeSession = clean;
          hasUnsaved = false;
          loadMatrix(activeSession);
        });
      }

      el.querySelector('#btnFmRefresh').addEventListener('click', () => {
        hasUnsaved = false;
        loadMatrix(activeSession);
      });

      el.querySelector('#btnFmPrint').addEventListener('click', () => {
        const currentRows = canEdit
          ? collectCurrentBoardEntries().map((x) => ({
              class_name: x.class_name,
              batch_tier: x.batch_tier,
              monthly_fee: x.monthly_fee
            }))
          : allRows.filter((r) => r.board === activeBoard);
        printPureWhitePdf(
          'GPN Center Fee Matrix — ' + activeSession + ' (' + activeBoard + ')',
          buildMatrixPrintHtml(activeSession, activeBoard, currentRows)
        );
      });

      el.querySelectorAll('#fmBoardTabs [data-board]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const nextBoard = btn.dataset.board;
          if (nextBoard === activeBoard) return;
          if (hasUnsaved) {
            const ok = await confirmDialog('Discard Unsaved Fee Changes?', 'You have unsaved edits for ' + activeBoard + '. Switch to ' + nextBoard + ' without saving?');
            if (!ok) return;
          }
          activeBoard = nextBoard;
          hasUnsaved = false;
          paint();
        });
      });

      if (!canEdit) return;

      el.querySelectorAll('.fmFeeInp').forEach((inp) => {
        inp.addEventListener('input', () => {
          hasUnsaved = true;
          syncDirtyBanner();
          updateRowDiff(inp.dataset.cls);
        });
      });

      const copyBtn = el.querySelector('#btnFmCopyBoard');
      if (copyBtn) {
        copyBtn.addEventListener('click', () => {
          const srcBoard = el.querySelector('#fmCopyFromBoard').value;
          if (!srcBoard) { toast('Choose a source board to copy from.', 'warn'); return; }
          let copied = 0;
          LOCKED_CLASSES.forEach((cls) => {
            TIERS.forEach((tier) => {
              const src = getCell(srcBoard, cls, tier);
              const inp = el.querySelector('.fmFeeInp[data-cls="' + cls + '"][data-tier="' + tier + '"]');
              if (inp && src.monthly_fee > 0) {
                inp.value = String(src.monthly_fee);
                copied++;
              }
            });
            updateRowDiff(cls);
          });
          if (copied > 0) {
            hasUnsaved = true;
            syncDirtyBanner();
            toast('Copied ' + copied + ' rate(s) from ' + srcBoard + '. Tap Save Draft or Publish Live to persist.', 'ok');
          } else {
            toast('No configured fees found in ' + srcBoard + ' for session ' + activeSession + '.', 'warn');
          }
        });
      }

      async function saveDraft(silentOk) {
        const entries = collectCurrentBoardEntries();
        const saveBtns = [el.querySelector('#btnFmSaveDraft'), el.querySelector('#btnFmSaveDraftBottom')].filter(Boolean);
        saveBtns.forEach((b) => { b.disabled = true; });

        const r = await GPN.api('fees.matrix.save', {
          sessionLabel: activeSession,
          session_label: activeSession,
          board: activeBoard,
          entries,
          rows: entries,
          matrix: entries,
          isPublished: false,
          publish: false
        });

        saveBtns.forEach((b) => { b.disabled = false; });
        if (!r.ok) {
          toast(r.error || 'Could not save Fee Matrix draft.', 'err');
          return false;
        }
        hasUnsaved = false;
        syncDirtyBanner();
        if (!silentOk) {
          toast('Saved ' + activeBoard + ' Fee Matrix draft for ' + activeSession + '.', 'ok');
          await loadMatrix(activeSession);
        }
        return true;
      }

      async function publishBoard(publishFlag) {
        if (publishFlag && hasUnsaved) {
          const saved = await saveDraft(true);
          if (!saved) return;
        }
        const ok = await confirmDialog(
          publishFlag ? ('Publish ' + activeBoard + ' Fee Matrix Live?') : ('Unpublish ' + activeBoard + ' Fee Matrix?'),
          publishFlag
            ? ('Makes ' + activeBoard + ' Standard & Premium monthly fees for session ' + activeSession + ' live on the public Admission Form and Admissions auto-fill immediately.')
            : ('Hides ' + activeBoard + ' fees for session ' + activeSession + ' from the public Admission Form back to Draft mode.'),
          { okText: publishFlag ? 'Publish Live' : 'Unpublish', danger: !publishFlag }
        );
        if (!ok) return;

        const pubBtns = [el.querySelector('#btnFmPublishLive'), el.querySelector('#btnFmPublishLiveBottom'), el.querySelector('#btnFmUnpublish')].filter(Boolean);
        pubBtns.forEach((b) => { b.disabled = true; });

        const r = await GPN.api('fees.matrix.publish', {
          sessionLabel: activeSession,
          session_label: activeSession,
          board: activeBoard,
          publish: publishFlag,
          isPublished: publishFlag,
          is_published: publishFlag
        });

        pubBtns.forEach((b) => { b.disabled = false; });
        if (!r.ok) {
          toast(r.error || 'Publish action failed.', 'err');
          return;
        }
        toast(publishFlag
          ? (activeBoard + ' Fee Matrix (' + activeSession + ') is now LIVE!')
          : (activeBoard + ' Fee Matrix (' + activeSession + ') moved back to Draft.'), 'ok');
        await loadMatrix(activeSession);
      }

      ['btnFmSaveDraft', 'btnFmSaveDraftBottom'].forEach((id) => {
        const b = el.querySelector('#' + id);
        if (b) b.addEventListener('click', () => saveDraft(false));
      });
      ['btnFmPublishLive', 'btnFmPublishLiveBottom'].forEach((id) => {
        const b = el.querySelector('#' + id);
        if (b) b.addEventListener('click', () => publishBoard(true));
      });
      const unpubBtn = el.querySelector('#btnFmUnpublish');
      if (unpubBtn) unpubBtn.addEventListener('click', () => publishBoard(false));
    }

    async function loadMatrix(sessionParam) {
      el.innerHTML = skeletonCards(3);
      const r = await GPN.api('fees.matrix.get', sessionParam ? { sessionLabel: sessionParam } : {});
      if (opts.getToken && opts.tok !== opts.getToken()) return;
      if (!r.ok) {
        el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error || 'Could not load Session Fee Matrix.') + '</div>';
        return;
      }
      const d = r.data || {};
      activeSession = String(sessionParam || d.sessionLabel || d.session || '2026-27').trim() || '2026-27';
      allRows = extractMatrixRows(d);
      const sessSet = new Set([activeSession]);
      (Array.isArray(d.sessions) ? d.sessions : []).forEach((s) => { if (s) sessSet.add(String(s).trim()); });
      allRows.forEach((row) => { if (row.session_label) sessSet.add(row.session_label); });
      availableSessions = Array.from(sessSet).filter(Boolean).sort().reverse();
      rebuildCellMap();
      hasUnsaved = false;
      paint();
    }

    loadMatrix(activeSession);
  }

  global.GPN_ADMIN_FEES_MATRIX = {
    BOARDS,
    TIERS,
    LOCKED_CLASSES,
    renderFeeMatrixTab
  };
})(window);
