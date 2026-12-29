/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/modules/mod-admin-students-bulk.js
 * Role: Pass 3 (File 15) — 3-Layer Intelligent Bulk Student Registration
 *   - 20 rows / call chunked registration (safe for large batches)
 *   - 10-column CSV/TSV parser (optional 10th Teacher_ID column with fallback)
 *   - Locked Nursery–Class 12 & 10-digit Indian mobile validation
 *   - Live Patch 3P pre-flight check (master.students.bulkValidate):
 *       NEW_STUDENT | SIBLING_AUTO_PAIR | ELEVATE_TO_BOTH | DUPLICATE_BLOCKED
 *   - Credentials CSV download + Super-Admin Undo This Batch (newly created only)
 * Pass 3 Cleanup Applied:
 *   - Stripped JS-injected #gpnBulkStyles (all .bk-* rules live in 07-pages-app.css)
 *   - Zero visual inline style attributes; 4 honest button variants only (OBS-21)
 * ============================================================================ */

(function (global) {
  'use strict';

  const NS = global.GPN_ADMIN_STUDENTS = global.GPN_ADMIN_STUDENTS || {};
  NS.tabs = NS.tabs || {};

  const {
    esc, formatINR, todayISTStr, isValidPhone10, cleanPhone10,
    toast, confirm: confirmDialog, loading, empty
  } = GPN.ui;

  function sweep(node) {
    if (node && typeof GPN.ui.sweepBrokenImages === 'function') {
      GPN.ui.sweepBrokenImages(node);
    }
  }

  function normNameClient(v) {
    return String(v || '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function normEmailClient(v) {
    return String(v || '').trim().toLowerCase();
  }

  function svgIco(paths) {
    return '<svg class="gpn-svg-ico gpn-svg-ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  }

  const SVG_CHECK = svgIco('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>');
  const SVG_RUN = svgIco('<polygon points="5 3 19 12 5 21 5 3"/>');
  const SVG_DL = svgIco('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>');
  const SVG_UNDO = svgIco('<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>');

  /* ==========================================================================
   * TAB 3: 3-LAYER INTELLIGENT BULK REGISTER
   * ========================================================================== */
  function renderBulkTab(el, ctx) {
    const isSuper = Boolean(ctx && ctx.isSuper);
    const lookups = (ctx && ctx.lookups) || { admins: [], batches: [] };
    const ICO = NS.ICO || {};
    const iconHtml = NS.iconHtml || (() => '');

    let lastCreatedBatch = [];
    let validatedItems = [];
    let validatedMode = '';
    let validatedAutoElevate = true;

    const validTeacherIds = new Set(
      (lookups.admins || []).map((a) => String(a.Admin_ID || a.admin_id || '').trim().toUpperCase()).filter(Boolean)
    );
    const teacherNameMap = {};
    (lookups.admins || []).forEach((a) => {
      const id = String(a.Admin_ID || a.admin_id || '').trim().toUpperCase();
      if (id) teacherNameMap[id] = a.Display_Name || a.display_name || id;
    });

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + iconHtml(ICO.bulk, 'icon-study-files', 'gpn-r2-ico-md') + '<span>3-Layer Intelligent Bulk Registration</span></h3>' +
          '<span class="gpn-badge gpn-badge-info">Duplicate Guard &middot; 20/call</span>' +
        '</div>' +
        '<p class="gpn-muted gpn-mt-0 gpn-text-sm">' +
          'Paste comma or tab-separated rows from Excel/CSV. Columns (10th column optional): ' +
          '<code>Student_Name, Father_Name, Parent_Phone, Class, Monthly_Fee, DOJ, Parent_Email, Paid_Till_Month, Unpaid_Months, Teacher_ID</code>. ' +
          'Blank <code>Teacher_ID</code> automatically uses the Default Faculty below. Step 1 checks live records for ' +
          '<strong>exact duplicates</strong>, <strong>sibling auto-pairing</strong>, and <strong>Offline &harr; Online BOTH upgrades</strong>.' +
        '</p>' +

        '<div class="gpn-form-row gpn-mb">' +
          '<div class="gpn-field">' +
            '<label for="bkMode">Default Mode</label>' +
            '<select class="gpn-select" id="bkMode">' +
              '<option value="OFFLINE">OFFLINE</option>' +
              '<option value="ONLINE">ONLINE (Fee forced ₹0)</option>' +
              '<option value="BOTH">BOTH</option>' +
            '</select>' +
          '</div>' +
          '<div class="gpn-field">' +
            '<label for="bkTeacher">Default Faculty (Fallback)</label>' +
            '<select class="gpn-select" id="bkTeacher">' +
              (lookups.admins || []).map((a) => {
                const aid = a.Admin_ID || a.admin_id || '';
                const dname = a.Display_Name || a.display_name || aid;
                return '<option value="' + esc(aid) + '">' + esc(dname) + ' (' + esc(aid) + ')</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="gpn-field">' +
            '<label for="bkBatch">Default Batch (Optional)</label>' +
            '<select class="gpn-select" id="bkBatch">' +
              '<option value="">-- Assign Later --</option>' +
              (lookups.batches || []).map((b) => {
                const bname = b.Batch_Name || b.batch_name || '';
                return '<option value="' + esc(bname) + '">' + esc(bname) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
        '</div>' +

        '<div class="gpn-field">' +
          '<label for="bkRaw">Paste Student Rows (1 student per line)</label>' +
          '<textarea class="gpn-textarea" id="bkRaw" rows="8" placeholder="Aarav Sharma, Rajesh Sharma, 9876543210, Class 10, 2500, 05-Apr-2026, rajesh@example.com, Oct-2026, 0, T0001"></textarea>' +
        '</div>' +

        '<label class="bk-opt-row" for="bkAutoElevate">' +
          '<input type="checkbox" id="bkAutoElevate" checked>' +
          '<span><strong>Auto-elevate existing OFFLINE &harr; ONLINE matches to BOTH</strong> (same Student ID &amp; password, unified Master Dashboard, zero duplicate created)</span>' +
        '</label>' +

        '<div class="bk-actions">' +
          '<button type="button" class="gpn-btn" id="btnBkValidate">' + SVG_CHECK + '<span>1. Validate Preview</span></button>' +
          '<button type="button" class="gpn-btn gpn-btn-primary" id="btnBkRun" disabled>' + SVG_RUN + '<span>2. Run Chunked Register</span></button>' +
        '</div>' +

        '<div id="bkStaleHint" class="bk-hint-stale gpn-hidden">Inputs changed since last validation — tap <strong>1. Validate Preview</strong> again before running.</div>' +
        '<div id="bkOut" class="gpn-mt"></div>' +
      '</div>';

    sweep(el);

    const out = el.querySelector('#bkOut');
    const modeSel = el.querySelector('#bkMode');
    const teacherSel = el.querySelector('#bkTeacher');
    const batchSel = el.querySelector('#bkBatch');
    const rawInp = el.querySelector('#bkRaw');
    const autoElChk = el.querySelector('#bkAutoElevate');
    const runBtn = el.querySelector('#btnBkRun');
    const staleHint = el.querySelector('#bkStaleHint');

    function markPreviewStale() {
      if (validatedItems.length) {
        runBtn.disabled = true;
        staleHint.classList.remove('gpn-hidden');
      }
    }

    modeSel.addEventListener('change', markPreviewStale);
    rawInp.addEventListener('input', markPreviewStale);
    autoElChk.addEventListener('change', () => {
      if (!validatedItems.length) return;
      validatedAutoElevate = autoElChk.checked;
      drawPreview(validatedItems, [], false);
    });

    function statusMeta(st) {
      const u = String(st || 'NEW_STUDENT').toUpperCase();
      if (u === 'DUPLICATE_BLOCKED') {
        return { accent: 'is-err', badgeCls: 'gpn-badge-err', label: 'Duplicate Blocked', reasonCls: 'is-err' };
      }
      if (u === 'ELEVATE_TO_BOTH') {
        return validatedAutoElevate
          ? { accent: 'is-cyan', badgeCls: 'gpn-badge-gold', label: 'Upgrade -> BOTH', reasonCls: 'is-accent' }
          : { accent: 'is-warn', badgeCls: 'gpn-badge-warn', label: 'Existing (Skip)', reasonCls: 'is-accent' };
      }
      if (u === 'SIBLING_AUTO_PAIR') {
        return { accent: 'is-ok', badgeCls: 'gpn-badge-ok', label: 'Sibling Auto-Pair', reasonCls: 'is-ok' };
      }
      return { accent: 'is-cyan', badgeCls: 'gpn-badge-info', label: 'New Student', reasonCls: '' };
    }

    function getActionableRows(items) {
      return (items || []).filter((item) => {
        if (item.intelStatus === 'DUPLICATE_BLOCKED') return false;
        if (item.intelStatus === 'ELEVATE_TO_BOTH' && !autoElChk.checked) return false;
        return true;
      });
    }

    function drawPreview(items, syntaxErrs, usedFallback) {
      let cNew = 0;
      let cSib = 0;
      let cElev = 0;
      let cBlk = 0;

      items.forEach((it) => {
        if (it.intelStatus === 'DUPLICATE_BLOCKED') cBlk++;
        else if (it.intelStatus === 'ELEVATE_TO_BOTH') cElev++;
        else if (it.intelStatus === 'SIBLING_AUTO_PAIR') cSib++;
        else cNew++;
      });

      const actionable = getActionableRows(items);
      runBtn.disabled = actionable.length === 0;
      staleHint.classList.add('gpn-hidden');

      const summaryAlertCls = (syntaxErrs.length || cBlk || usedFallback) ? 'gpn-alert-warn' : 'gpn-alert-ok';
      const paidTillTxt = (v) => (v.Paid_Till_Month || '-') + (v.Unpaid_Months !== '' ? (' / ' + v.Unpaid_Months) : '');

      out.innerHTML =
        '<div class="gpn-alert ' + summaryAlertCls + '">' +
          'Preview complete: <strong>' + actionable.length + ' actionable row(s)</strong>' +
          (cBlk ? ' &middot; <strong>' + cBlk + ' duplicate(s) blocked</strong>' : '') +
          (syntaxErrs.length ? ' &middot; <strong>' + syntaxErrs.length + ' invalid line(s)</strong>' : '') +
          (usedFallback ? '<div class="gpn-text-xs gpn-text-warn gpn-mt-sm">Server pre-check unavailable right now; Step 2 will still enforce duplicate &amp; upgrade rules on the server.</div>' : '') +
        '</div>' +

        '<div class="bk-summary-grid">' +
          '<div class="bk-stat"><div class="bk-stat-val">' + cNew + '</div><div class="bk-stat-lbl">New Students</div></div>' +
          '<div class="bk-stat is-ok"><div class="bk-stat-val">' + cSib + '</div><div class="bk-stat-lbl">Sibling Auto-Pair</div></div>' +
          '<div class="bk-stat is-elev"><div class="bk-stat-val">' + cElev + '</div><div class="bk-stat-lbl">Upgrade &rarr; BOTH</div></div>' +
          '<div class="bk-stat is-err"><div class="bk-stat-val">' + cBlk + '</div><div class="bk-stat-lbl">Duplicates Blocked</div></div>' +
        '</div>' +

        (syntaxErrs.length
          ? '<div class="gpn-alert gpn-alert-err gpn-text-sm"><strong>Invalid / Skipped Lines:</strong>' +
              '<ul class="gpn-arrow-list gpn-mt-sm">' + syntaxErrs.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
            '</div>'
          : '') +

        (items.length
          ? '<div class="bk-scroll"><div class="gpn-row-list">' +
              items.map((it, i) => {
                const v = it.row;
                const meta = statusMeta(it.intelStatus);
                const isBlocked = it.intelStatus === 'DUPLICATE_BLOCKED' || (it.intelStatus === 'ELEVATE_TO_BOTH' && !autoElChk.checked);
                const feeDisplay = (it.intelStatus === 'ELEVATE_TO_BOTH' && it.existingMode === 'OFFLINE' && validatedMode === 'ONLINE')
                  ? 'Keep Offline Fee'
                  : formatINR(v.Monthly_Fee);
                const facultyLbl = v.Teacher_ID + (teacherNameMap[v.Teacher_ID] ? (' &middot; ' + teacherNameMap[v.Teacher_ID]) : '');

                return (
                  '<div class="gpn-row ' + meta.accent + (isBlocked ? ' bk-row-blocked' : '') + '">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-head">' +
                          '<span class="gpn-row-id">#' + (i + 1) + '</span>' +
                          '<span class="gpn-row-title">' + esc(v.Student_Name) + '</span>' +
                          '<span class="gpn-badge ' + meta.badgeCls + '">' + esc(meta.label) + '</span>' +
                        '</div>' +
                        '<div class="gpn-row-meta">' +
                          '<span>Guardian: <strong>' + esc(v.Father_Name || '-') + '</strong></span>' +
                          (v.Parent_Email ? '<span class="gpn-row-dot">&middot;</span><span class="gpn-break">' + esc(v.Parent_Email) + '</span>' : '') +
                        '</div>' +
                        '<div class="bk-chips">' +
                          '<span class="bk-chip">Class: <strong>' + esc(v.Class) + '</strong></span>' +
                          '<span class="bk-chip is-mono">Mobile: <strong>' + esc(v.Parent_Phone) + '</strong></span>' +
                          '<span class="bk-chip' + (v.Monthly_Fee > 0 ? ' is-accent' : '') + '">GPN Center Fee: <strong>' + esc(feeDisplay) + '</strong></span>' +
                          '<span class="bk-chip">DOJ: <strong>' + esc(v.DOJ) + '</strong></span>' +
                          '<span class="bk-chip">Paid Till / Unpaid: <strong>' + esc(paidTillTxt(v)) + '</strong></span>' +
                          '<span class="bk-chip">Faculty: <strong>' + facultyLbl + '</strong></span>' +
                        '</div>' +
                        (it.reason ? '<div class="bk-reason ' + meta.reasonCls + '">' + esc(it.reason) + '</div>' : '') +
                      '</div>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div></div>'
          : '');
    }

    /* STEP 1: Client Syntax Validation + Live Server Duplicate/Sibling/BOTH Check */
    el.querySelector('#btnBkValidate').addEventListener('click', async () => {
      const raw = NS.parseDelimitedRows(rawInp.value);
      if (!raw.length) {
        toast('Paste at least one student row.', 'warn');
        return;
      }

      const defMode = modeSel.value;
      const defTeacher = String(teacherSel.value || 'T0001').trim().toUpperCase();
      validatedMode = defMode;
      validatedAutoElevate = autoElChk.checked;

      const valid = [];
      const syntaxErrs = [];

      raw.forEach((cols, idx) => {
        const name = String(cols[0] || '').trim();
        const father = String(cols[1] || '').trim();
        const phone = String(cols[2] || '').trim();
        const cls = String(cols[3] || '').trim();
        const feeRaw = String(cols[4] || '').replace(/[₹,\s]/g, '');
        const fee = defMode === 'ONLINE' ? 0 : Number(feeRaw || 0);
        const doj = String(cols[5] || '').trim() || todayISTStr();
        const email = String(cols[6] || '').trim();
        const paidTill = NS.normalizePaidTillMonth(cols[7] || '');
        const rawUnpaid = cols[8] !== undefined ? String(cols[8]).trim() : '';
        const unpaidM = rawUnpaid === '' ? '' : (/^\d+$/.test(rawUnpaid) ? Number(rawUnpaid) : rawUnpaid);
        const rawTeacher = String(cols[9] || '').trim().toUpperCase();
        const resolvedTeacher = rawTeacher || defTeacher;

        if (idx === 0 && name.toLowerCase().includes('student_name')) return;
        if (!name) { syntaxErrs.push('Row ' + (idx + 1) + ': Missing Student Name'); return; }
        if (!isValidPhone10(phone)) { syntaxErrs.push('Row ' + (idx + 1) + ' (' + name + '): Invalid 10-digit Indian mobile "' + phone + '"'); return; }
        if (!GPN.CLASSES.includes(cls)) { syntaxErrs.push('Row ' + (idx + 1) + ' (' + name + '): Class "' + cls + '" not in locked Nursery–Class 12 list'); return; }
        if (defMode !== 'ONLINE' && (!Number.isFinite(fee) || fee < 0)) {
          syntaxErrs.push('Row ' + (idx + 1) + ' (' + name + '): Invalid Monthly Fee "' + (cols[4] || '') + '"');
          return;
        }
        if (rawTeacher && validTeacherIds.size && !validTeacherIds.has(rawTeacher)) {
          syntaxErrs.push('Row ' + (idx + 1) + ' (' + name + '): Unknown Teacher_ID "' + rawTeacher + '" (active: ' + Array.from(validTeacherIds).join(', ') + ')');
          return;
        }

        valid.push({
          Student_Name: name,
          Father_Name: father,
          Parent_Phone: cleanPhone10(phone),
          Class: cls,
          Monthly_Fee: fee,
          DOJ: doj,
          Parent_Email: email,
          Paid_Till_Month: paidTill,
          Unpaid_Months: unpaidM,
          Teacher_ID: resolvedTeacher,
          Mode: defMode
        });
      });

      if (!valid.length) {
        validatedItems = [];
        runBtn.disabled = true;
        out.innerHTML =
          '<div class="gpn-alert gpn-alert-err"><strong>0 valid rows found.</strong>' +
            '<ul class="gpn-arrow-list gpn-mt-sm">' + syntaxErrs.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
          '</div>';
        return;
      }

      const valBtn = el.querySelector('#btnBkValidate');
      valBtn.disabled = true;
      runBtn.disabled = true;
      out.innerHTML = loading('Checking live records for duplicates, siblings & Offline <-> Online matches...');

      let usedFallback = false;
      const items = valid.map((row) => ({
        row,
        intelStatus: 'NEW_STUDENT',
        reason: 'Ready to register',
        existingStudentId: '',
        existingMode: '',
        existingParentId: ''
      }));

      /* Call live Patch 3P intelligent validator */
      try {
        const vRes = await GPN.api('master.students.bulkValidate', {
          students: valid,
          defaultMode: defMode
        });
        if (vRes && vRes.ok && vRes.data && Array.isArray(vRes.data.rows)) {
          vRes.data.rows.forEach((srvRow) => {
            const idx = Number(srvRow.index);
            if (items[idx]) {
              items[idx].intelStatus = srvRow.status || 'NEW_STUDENT';
              items[idx].reason = srvRow.reason || '';
              items[idx].existingStudentId = srvRow.existingStudentId || '';
              items[idx].existingMode = srvRow.existingMode || '';
              items[idx].existingParentId = srvRow.existingParentId || '';
            }
          });
        } else {
          usedFallback = true;
        }
      } catch (e) {
        usedFallback = true;
      }

      /* Always enforce local intra-batch duplicate safety net as well */
      if (usedFallback) {
        const seen = new Set();
        items.forEach((it) => {
          const k = normNameClient(it.row.Student_Name) + '|' + (it.row.Parent_Phone || normEmailClient(it.row.Parent_Email));
          if (seen.has(k)) {
            it.intelStatus = 'DUPLICATE_BLOCKED';
            it.reason = 'Duplicate row inside this pasted batch itself';
          } else {
            seen.add(k);
          }
        });
      }

      valBtn.disabled = false;
      validatedItems = items;
      drawPreview(items, syntaxErrs, usedFallback);
    });

    /* STEP 2: Chunked Registration (20 rows/call) — Skips Blocked Duplicates Safely */
    runBtn.addEventListener('click', async () => {
      const actionableItems = getActionableRows(validatedItems);
      const clientSkipped = validatedItems.filter((it) => !actionableItems.includes(it));

      if (!actionableItems.length) {
        toast('No actionable rows left to register (all rows blocked or skipped).', 'warn');
        return;
      }

      runBtn.disabled = true;
      const valBtn = el.querySelector('#btnBkValidate');
      valBtn.disabled = true;

      lastCreatedBatch = [];
      const elevatedBatch = [];
      const allSkipped = clientSkipped.map((it) => ({
        row: validatedItems.indexOf(it) + 1,
        name: it.row.Student_Name,
        existingStudentId: it.existingStudentId || '',
        existingMode: it.existingMode || '',
        error: it.intelStatus === 'ELEVATE_TO_BOTH'
          ? 'Skipped existing student (auto-elevate unchecked)'
          : (it.reason || 'Duplicate blocked')
      }));
      const allErrors = [];

      const rowsToSend = actionableItems.map((it) => it.row);
      const CHUNK = 20;
      const totalChunks = Math.ceil(rowsToSend.length / CHUNK);

      for (let i = 0; i < rowsToSend.length; i += CHUNK) {
        const chunk = rowsToSend.slice(i, i + CHUNK);
        out.innerHTML = loading('Processing chunk ' + (Math.floor(i / CHUNK) + 1) + ' of ' + totalChunks + ' (' + chunk.length + ' student(s))...');
        const r = await GPN.api('master.students.bulkRegister', {
          students: chunk,
          defaultMode: modeSel.value,
          defaultTeacher: teacherSel.value,
          defaultBatch: batchSel.value,
          autoElevateExisting: autoElChk.checked,
          sendWelcomeWebhook: false
        });

        if (r && r.ok && r.data) {
          const chunkCreated = (r.data.created || []).map((c, ci) => {
            const src = chunk.find((x) => x.Student_Name === c.Student_Name) || chunk[ci] || {};
            return Object.assign({}, c, {
              Teacher_ID: c.Teacher_ID || src.Teacher_ID || teacherSel.value || 'T0001'
            });
          });
          lastCreatedBatch = lastCreatedBatch.concat(chunkCreated);

          (r.data.elevated || []).forEach((ev) => elevatedBatch.push(ev));
          (r.data.skippedDuplicates || []).forEach((sk) => allSkipped.push(sk));
          (r.data.errors || []).forEach((er) => {
            if (er && er.code === 'DUPLICATE_BLOCKED') return;
            if (er && er.code === 'EXISTING_STUDENT') return;
            allErrors.push(er);
          });
        } else {
          allErrors.push({ row: i + 1, error: (r && r.error) || 'Chunk failed' });
        }
      }

      valBtn.disabled = false;
      validatedItems = [];
      staleHint.classList.add('gpn-hidden');

      const hasWarn = allErrors.length > 0 || allSkipped.length > 0;
      const alertCls = (lastCreatedBatch.length === 0 && elevatedBatch.length === 0 && hasWarn)
        ? 'gpn-alert-err'
        : (hasWarn ? 'gpn-alert-warn' : 'gpn-alert-ok');

      out.innerHTML =
        '<div class="gpn-alert ' + alertCls + '">' +
          '<div class="gpn-between">' +
            '<span>' +
              'Created: <strong>' + lastCreatedBatch.length + '</strong>' +
              ' &middot; Elevated to BOTH: <strong>' + elevatedBatch.length + '</strong>' +
              ' &middot; Blocked/Skipped: <strong>' + allSkipped.length + '</strong>' +
              (allErrors.length ? ' &middot; Failed: <strong>' + allErrors.length + '</strong>' : '') +
            '</span>' +
            '<div class="gpn-flex">' +
              (lastCreatedBatch.length
                ? '<button type="button" class="gpn-btn gpn-btn-sm" id="btnBkCsv">' + SVG_DL + '<span>Credentials CSV</span></button>'
                : '') +
              (isSuper && lastCreatedBatch.length
                ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="btnBkUndo">' + SVG_UNDO + '<span>Undo New (' + lastCreatedBatch.length + ')</span></button>'
                : '') +
            '</div>' +
          '</div>' +
        '</div>' +

        (elevatedBatch.length
          ? '<div class="bk-res-head is-accent">Elevated to Unified BOTH Master Dashboard (' + elevatedBatch.length + ')</div>' +
            '<div class="gpn-row-list">' +
              elevatedBatch.map((ev) =>
                '<div class="gpn-row is-cyan">' +
                  '<div class="gpn-row-main"><div class="gpn-row-body">' +
                    '<div class="gpn-row-head">' +
                      '<span class="gpn-row-id">' + esc(ev.Student_ID) + '</span>' +
                      '<span class="gpn-row-title">' + esc(ev.Student_Name) + '</span>' +
                      '<span class="gpn-badge gpn-badge-gold">' + esc(ev.Previous_Mode || 'SINGLE') + ' &rarr; BOTH</span>' +
                    '</div>' +
                    '<div class="bk-chips">' +
                      '<span class="bk-chip">Same ID &amp; Password Preserved</span>' +
                      (ev.Parent_ID ? '<span class="bk-chip is-mono">Parent: <strong>' + esc(ev.Parent_ID) + '</strong></span>' : '') +
                      '<span class="bk-chip is-mono">Faculty: <strong>' + esc(ev.Teacher_ID || '-') + '</strong></span>' +
                    '</div>' +
                  '</div></div>' +
                '</div>'
              ).join('') +
            '</div>'
          : '') +

        (lastCreatedBatch.length
          ? '<div class="bk-res-head">Newly Registered Students (' + lastCreatedBatch.length + ')</div>' +
            '<div class="bk-scroll"><div class="gpn-row-list">' +
              lastCreatedBatch.map((c) =>
                '<div class="gpn-row is-ok">' +
                  '<div class="gpn-row-main"><div class="gpn-row-body">' +
                    '<div class="gpn-row-head">' +
                      '<span class="gpn-row-id">' + esc(c.Student_ID) + '</span>' +
                      '<span class="gpn-row-title">' + esc(c.Student_Name) + '</span>' +
                      '<span class="gpn-badge gpn-badge-ok">Created</span>' +
                    '</div>' +
                    '<div class="bk-chips">' +
                      '<span class="bk-chip is-mono">Faculty: <strong>' + esc(c.Teacher_ID || '-') + '</strong></span>' +
                      '<span class="bk-chip is-mono is-accent">Student Code: <strong>' + esc(c.Onboarding_Temp_PW || '-') + '</strong></span>' +
                      '<span class="bk-chip is-mono">Parent ID: <strong>' + esc(c.Parent_ID || '-') + '</strong></span>' +
                      '<span class="bk-chip is-mono">Parent Code: <strong>' + esc(c.Parent_Temp_PW || 'Linked existing') + '</strong></span>' +
                    '</div>' +
                  '</div></div>' +
                '</div>'
              ).join('') +
            '</div></div>'
          : '') +

        (allSkipped.length
          ? '<div class="bk-res-head is-err">Duplicates Blocked / Skipped (' + allSkipped.length + ')</div>' +
            '<div class="gpn-row-list">' +
              allSkipped.map((sk) =>
                '<div class="gpn-row is-err">' +
                  '<div class="gpn-row-main"><div class="gpn-row-body">' +
                    '<div class="gpn-row-head">' +
                      (sk.existingStudentId ? '<span class="gpn-row-id">' + esc(sk.existingStudentId) + '</span>' : '') +
                      '<span class="gpn-row-title">' + esc(sk.name || ('Row ' + (sk.row || '?'))) + '</span>' +
                      '<span class="gpn-badge gpn-badge-err">Blocked</span>' +
                    '</div>' +
                    '<div class="bk-reason is-err">' + esc(sk.error || 'Duplicate record skipped') + '</div>' +
                  '</div></div>' +
                '</div>'
              ).join('') +
            '</div>'
          : '') +

        (allErrors.length
          ? '<div class="gpn-alert gpn-alert-err gpn-mt gpn-text-sm"><strong>Processing Errors:</strong>' +
              '<ul class="gpn-arrow-list gpn-mt-sm">' +
                allErrors.map((er) => '<li>Row ' + esc(er.row || '?') + (er.name ? (' (' + esc(er.name) + ')') : '') + ': ' + esc(er.error || 'Failed') + '</li>').join('') +
              '</ul>' +
            '</div>'
          : '');

      const csvBtn = out.querySelector('#btnBkCsv');
      if (csvBtn) {
        csvBtn.addEventListener('click', () => {
          NS.downloadCsv(
            'GPN_Bulk_Onboarding_' + todayISTStr() + '.csv',
            ['Student_ID', 'Student_Name', 'Teacher_ID', 'Student_Temp_PW', 'Parent_ID', 'Parent_Temp_PW'],
            lastCreatedBatch.map((c) => [c.Student_ID, c.Student_Name, c.Teacher_ID || '', c.Onboarding_Temp_PW || '', c.Parent_ID || '', c.Parent_Temp_PW || ''])
          );
        });
      }

      const undoBtn = out.querySelector('#btnBkUndo');
      if (undoBtn) {
        undoBtn.addEventListener('click', async () => {
          const ok = await confirmDialog(
            'Undo Newly Created Students?',
            'Hard-deletes ONLY the ' + lastCreatedBatch.length + ' newly created student(s) from this batch. Existing students elevated to BOTH are left safely untouched.',
            { requireText: 'DELETE', danger: true }
          );
          if (!ok) return;
          const ids = lastCreatedBatch.map((x) => x.Student_ID);
          for (let j = 0; j < ids.length; j += 20) {
            await GPN.api('maintenance.hardDelete.bulk', { studentIds: ids.slice(j, j + 20), confirmText: 'DELETE' });
          }
          toast('Batch undone (' + ids.length + ' newly created removed; elevated students untouched).', 'ok');
          lastCreatedBatch = [];
          out.innerHTML = empty('Newly created batch undone cleanly.');
        });
      }
    });
  }

  NS.tabs.bulk = renderBulkTab;
})(window);
