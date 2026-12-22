/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.11 — Step E-7 Modular Split)
 * File: gpn-hub/modules/mod-admin-students-bulk.js
 * Sub-Module of admin-students:
 *   - Tab 3: 3-Layer Bulk Student Registration
 *     * 20 rows / call chunked registration (safe for large batches)
 *     * 10-column CSV/TSV parser (optional 10th Teacher_ID column with fallback)
 *     * Locked Nursery–Class 12 & 10-digit Indian mobile validation preview
 *     * Mid-Season Migration support (Paid_Till_Month / Unpaid_Months)
 *     * Credentials CSV download + Super-Admin Undo This Batch (20/call)
 * ============================================================================ */

(function () {
  'use strict';

  const NS = window.GPN_ADMIN_STUDENTS = window.GPN_ADMIN_STUDENTS || {};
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

  /* ==========================================================================
   * TAB 3: 3-LAYER BULK REGISTER (20 ROWS/CALL + OPTIONAL 10TH TEACHER_ID + UNDO)
   * ========================================================================== */
  function renderBulkTab(el, ctx) {
    const isSuper = Boolean(ctx && ctx.isSuper);
    const lookups = (ctx && ctx.lookups) || { admins: [], batches: [] };
    const ICO = NS.ICO || {};
    const iconHtml = NS.iconHtml || (() => '');

    let lastCreatedBatch = [];
    const validTeacherIds = new Set(
      (lookups.admins || []).map((a) => String(a.Admin_ID || '').trim().toUpperCase()).filter(Boolean)
    );
    const teacherNameMap = {};
    (lookups.admins || []).forEach((a) => {
      const id = String(a.Admin_ID || '').trim().toUpperCase();
      if (id) teacherNameMap[id] = a.Display_Name || id;
    });

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + iconHtml(ICO.bulk, 'icon-study-files', 'gpn-r2-ico-sm') + '<span>3-Layer Bulk Student Registration</span></h3>' +
          '<span class="gpn-badge gpn-badge-info">20 rows / call chunked</span>' +
        '</div>' +
        '<p class="gpn-muted" style="margin-top:0">Paste comma or tab-separated rows from Excel/CSV. Columns (10th column optional): <code>Student_Name, Father_Name, Parent_Phone, Class, Monthly_Fee, DOJ, Parent_Email, Paid_Till_Month, Unpaid_Months, Teacher_ID</code>. Blank <code>Teacher_ID</code> automatically uses the Default Faculty selected below.</p>' +

        '<div class="gpn-form-row gpn-mb">' +
          '<div class="gpn-field"><label>Default Mode</label><select class="gpn-select" id="bkMode"><option value="OFFLINE">OFFLINE</option><option value="ONLINE">ONLINE (Fee forced ₹0)</option><option value="BOTH">BOTH</option></select></div>' +
          '<div class="gpn-field"><label>Default Faculty (Fallback)</label><select class="gpn-select" id="bkTeacher">' +
            (lookups.admins || []).map((a) => '<option value="' + esc(a.Admin_ID) + '">' + esc(a.Display_Name) + ' (' + esc(a.Admin_ID) + ')</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Default Batch (Optional)</label><select class="gpn-select" id="bkBatch"><option value="">-- Assign Later --</option>' +
            (lookups.batches || []).map((b) => '<option value="' + esc(b.Batch_Name || b.batch_name) + '">' + esc(b.Batch_Name || b.batch_name) + '</option>').join('') +
          '</select></div>' +
        '</div>' +

        '<div class="gpn-field"><label>Paste Student Rows (1 student per line)</label>' +
        '<textarea class="gpn-textarea" id="bkRaw" rows="8" placeholder="Aarav Sharma, Rajesh Sharma, 9876543210, Class 10, 2500, 05-Apr-2026, rajesh@example.com, Oct-2026, 0, T0001"></textarea></div>' +

        '<div class="gpn-flex gpn-mt">' +
          '<button type="button" class="gpn-btn gpn-btn-outline" id="btnBkValidate">1. Validate Preview</button>' +
          '<button type="button" class="gpn-btn gpn-btn-primary" id="btnBkRun" disabled>2. Run Chunked Register</button>' +
        '</div>' +
        '<div id="bkOut" class="gpn-mt"></div>' +
      '</div>';

    sweep(el);

    let validatedRows = [];
    const out = el.querySelector('#bkOut');
    const runBtn = el.querySelector('#btnBkRun');

    el.querySelector('#btnBkValidate').addEventListener('click', () => {
      const raw = NS.parseDelimitedRows(el.querySelector('#bkRaw').value);
      if (!raw.length) { toast('Paste at least one row.', 'warn'); return; }
      const defMode = el.querySelector('#bkMode').value;
      const defTeacher = String(el.querySelector('#bkTeacher').value || 'T0001').trim().toUpperCase();
      const valid = [];
      const errs = [];

      raw.forEach((cols, idx) => {
        const name = cols[0] || '';
        const father = cols[1] || '';
        const phone = cols[2] || '';
        const cls = cols[3] || '';
        const fee = defMode === 'ONLINE' ? 0 : Number(cols[4] || 0);
        const doj = cols[5] || todayISTStr();
        const email = cols[6] || '';
        const paidTill = NS.normalizePaidTillMonth(cols[7] || '');
        const rawUnpaid = cols[8] !== undefined ? String(cols[8]).trim() : '';
        const unpaidM = rawUnpaid === '' ? '' : (/^\d+$/.test(rawUnpaid) ? Number(rawUnpaid) : rawUnpaid);
        const rawTeacher = String(cols[9] || '').trim().toUpperCase();
        const resolvedTeacher = rawTeacher || defTeacher;

        if (idx === 0 && name.toLowerCase().includes('student_name')) return;
        if (!name) { errs.push('Row ' + (idx + 1) + ': Missing Student Name'); return; }
        if (!isValidPhone10(phone)) { errs.push('Row ' + (idx + 1) + ' (' + name + '): Invalid 10-digit Indian mobile "' + phone + '"'); return; }
        if (!GPN.CLASSES.includes(cls)) { errs.push('Row ' + (idx + 1) + ' (' + name + '): Class "' + cls + '" not in locked Nursery–Class 12 list'); return; }
        if (rawTeacher && validTeacherIds.size && !validTeacherIds.has(rawTeacher)) {
          errs.push('Row ' + (idx + 1) + ' (' + name + '): Unknown Teacher_ID "' + rawTeacher + '" (active: ' + Array.from(validTeacherIds).join(', ') + ')');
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
          Teacher_ID: resolvedTeacher
        });
      });

      validatedRows = valid;
      runBtn.disabled = !valid.length;

      out.innerHTML =
        '<div class="gpn-alert ' + (errs.length ? 'gpn-alert-warn' : 'gpn-alert-ok') + '">' +
          'Validated: <strong>' + valid.length + ' ready</strong>' + (errs.length ? ' • <strong>' + errs.length + ' skipped/invalid</strong>' : '') +
        '</div>' +
        (errs.length ? '<ul style="font-size:0.8rem;color:#FCA5A5;margin:0 0 10px 18px">' + errs.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
        (valid.length
          ? '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>S.No</th><th>Student &amp; Guardian</th><th>Class</th><th>Mobile</th><th>GPN Center Fee</th><th>DOJ</th><th>Paid Till / Unpaid</th><th>Faculty</th></tr></thead><tbody>' +
            valid.map((v, i) =>
              '<tr><td>' + (i + 1) + '</td>' +
              '<td><strong>' + esc(v.Student_Name) + '</strong><div class="gpn-muted" style="font-size:0.75rem">' + esc(v.Father_Name || '-') + '</div></td>' +
              '<td>' + esc(v.Class) + '</td>' +
              '<td><code>' + esc(v.Parent_Phone) + '</code></td>' +
              '<td>' + formatINR(v.Monthly_Fee) + '</td>' +
              '<td>' + esc(v.DOJ) + '</td>' +
              '<td style="font-size:0.78rem">' + esc(v.Paid_Till_Month || '-') + (v.Unpaid_Months !== '' ? (' / ' + esc(v.Unpaid_Months)) : '') + '</td>' +
              '<td><code>' + esc(v.Teacher_ID) + '</code>' + (teacherNameMap[v.Teacher_ID] ? '<div class="gpn-muted" style="font-size:0.72rem">' + esc(teacherNameMap[v.Teacher_ID]) + '</div>' : '') + '</td></tr>'
            ).join('') +
            '</tbody></table></div>'
          : '');
    });

    runBtn.addEventListener('click', async () => {
      if (!validatedRows.length) return;
      runBtn.disabled = true;
      lastCreatedBatch = [];
      const allErrors = [];
      const CHUNK = 20;

      for (let i = 0; i < validatedRows.length; i += CHUNK) {
        const chunk = validatedRows.slice(i, i + CHUNK);
        out.innerHTML = loading('Registering chunk ' + (Math.floor(i / CHUNK) + 1) + ' of ' + Math.ceil(validatedRows.length / CHUNK) + ' (' + chunk.length + ' students)...');
        const r = await GPN.api('master.students.bulkRegister', {
          students: chunk,
          defaultMode: el.querySelector('#bkMode').value,
          defaultTeacher: el.querySelector('#bkTeacher').value,
          defaultBatch: el.querySelector('#bkBatch').value,
          sendWelcomeWebhook: false
        });
        if (r.ok && r.data) {
          const chunkCreated = (r.data.created || []).map((c, ci) => {
            const src = chunk.find((x) => x.Student_Name === c.Student_Name) || chunk[ci] || {};
            return Object.assign({}, c, { Teacher_ID: c.Teacher_ID || src.Teacher_ID || el.querySelector('#bkTeacher').value || 'T0001' });
          });
          lastCreatedBatch = lastCreatedBatch.concat(chunkCreated);
          (r.data.errors || []).forEach((er) => allErrors.push(er));
        } else {
          allErrors.push({ row: i + 1, error: r.error || 'Chunk failed' });
        }
      }

      out.innerHTML =
        '<div class="gpn-alert ' + (allErrors.length ? 'gpn-alert-warn' : 'gpn-alert-ok') + ' gpn-between" style="flex-wrap:wrap;gap:8px">' +
          '<span>Registered <strong>' + lastCreatedBatch.length + '</strong> student(s)' + (allErrors.length ? ' • <strong>' + allErrors.length + ' failed</strong>' : '') + '.</span>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnBkCsv">Download Credentials CSV</button>' +
            (isSuper && lastCreatedBatch.length ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="btnBkUndo">Undo This Batch</button>' : '') +
          '</div></div>' +
        (allErrors.length
          ? '<ul style="font-size:0.8rem;color:#FCA5A5;margin:0 0 10px 18px">' +
            allErrors.map((er) => '<li>Row ' + esc(er.row || '?') + (er.name ? (' (' + esc(er.name) + ')') : '') + ': ' + esc(er.error || 'Failed') + '</li>').join('') +
            '</ul>'
          : '') +
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Student ID</th><th>Name</th><th>Faculty</th><th>Student Code</th><th>Parent ID</th><th>Parent Code</th></tr></thead><tbody>' +
          lastCreatedBatch.map((c) => '<tr><td><strong>' + esc(c.Student_ID) + '</strong></td><td>' + esc(c.Student_Name) + '</td><td><code>' + esc(c.Teacher_ID || '-') + '</code></td><td><code>' + esc(c.Onboarding_Temp_PW) + '</code></td><td>' + esc(c.Parent_ID || '-') + '</td><td><code>' + esc(c.Parent_Temp_PW || '-') + '</code></td></tr>').join('') +
        '</tbody></table></div>';

      out.querySelector('#btnBkCsv').addEventListener('click', () => {
        NS.downloadCsv('GPN_Bulk_Onboarding_' + todayISTStr() + '.csv',
          ['Student_ID', 'Student_Name', 'Teacher_ID', 'Student_Temp_PW', 'Parent_ID', 'Parent_Temp_PW'],
          lastCreatedBatch.map((c) => [c.Student_ID, c.Student_Name, c.Teacher_ID || '', c.Onboarding_Temp_PW, c.Parent_ID, c.Parent_Temp_PW])
        );
      });

      const undoBtn = out.querySelector('#btnBkUndo');
      if (undoBtn) {
        undoBtn.addEventListener('click', async () => {
          const ok = await confirmDialog('Undo This Bulk Batch?', 'Hard-deletes all ' + lastCreatedBatch.length + ' newly created students from this batch.', { requireText: 'DELETE', danger: true });
          if (!ok) return;
          const ids = lastCreatedBatch.map((x) => x.Student_ID);
          for (let j = 0; j < ids.length; j += 20) {
            await GPN.api('maintenance.hardDelete.bulk', { studentIds: ids.slice(j, j + 20), confirmText: 'DELETE' });
          }
          toast('Batch undone (' + ids.length + ' removed).', 'ok');
          out.innerHTML = empty('Batch undone cleanly.');
        });
      }
    });
  }

  NS.tabs.bulk = renderBulkTab;
})();
