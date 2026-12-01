/* ============================================================================
 * GPN CENTRAL SYSTEM 2026 — Batches & Offline Ops
 * Decoupled Batches (No Batch Fee #23), Tappable Day Pills (#21), Alarm-Clock
 * Time Picker (#22), Bounded 10-Row Bulk-Assign Student Table Sorted by Class
 * (#18), Default-Present One-Tap Attendance (#10), Mirrored Podium Leaderboard
 * (#25), R2 Study Files with Locked Class Dropdown (#26).
 * Offline Tests & Offline Scores PERMANENTLY REMOVED (#24 / COR-11).
 * ============================================================================ */

(function () {
  'use strict';

  const { esc, statusBadge, classOptions, toast, openModal, closeModal, loading, empty } = GPN.ui;

  const DAYS_LIST = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const HOURS_12 = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
  const MINS_5 = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

  async function render(container) {
    let activeTab = 'batches';

    container.innerHTML =
      '<div class="gpn-subtabs">' +
        '<button type="button" class="gpn-subtab active" data-tab="batches">Batches &amp; Bulk Assign</button>' +
        '<button type="button" class="gpn-subtab" data-tab="attendance">Daily Attendance</button>' +
        '<button type="button" class="gpn-subtab" data-tab="leaderboard">Badges &amp; Leaderboard</button>' +
        '<button type="button" class="gpn-subtab" data-tab="files">GPN Study Files (R2)</button>' +
      '</div>' +
      '<div id="offContent">' + loading('Loading...') + '</div>';

    const contentEl = container.querySelector('#offContent');

    container.querySelectorAll('.gpn-subtab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-subtab').forEach((b) => b.classList.toggle('active', b === btn));
        loadTab();
      });
    });

    function loadTab() {
      if (activeTab === 'batches') return renderBatches(contentEl);
      if (activeTab === 'attendance') return renderAttendance(contentEl);
      if (activeTab === 'leaderboard') return renderLeaderboard(contentEl);
      if (activeTab === 'files') return renderFiles(contentEl);
    }

    loadTab();
  }

  /* ---- Alarm-Clock Time Picker Helper (#22) ---- */
  function parseTimePart(str, fallbackH, fallbackM, fallbackAp) {
    const m = String(str || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!m) return { h: fallbackH, m: fallbackM, ap: fallbackAp };
    return { h: String(parseInt(m[1], 10)), m: m[2], ap: m[3].toUpperCase() };
  }

  function renderClockSelects(prefix, parsed) {
    return (
      '<div class="gpn-flex" style="gap:4px;flex-wrap:nowrap">' +
        '<select class="gpn-select" id="' + prefix + 'H" style="padding:6px 4px;min-width:56px">' +
          HOURS_12.map((h) => '<option value="' + h + '"' + (parsed.h === h ? ' selected' : '') + '>' + h + '</option>').join('') +
        '</select>' +
        '<select class="gpn-select" id="' + prefix + 'M" style="padding:6px 4px;min-width:58px">' +
          MINS_5.map((m) => '<option value="' + m + '"' + (parsed.m === m ? ' selected' : '') + '>' + m + '</option>').join('') +
        '</select>' +
        '<select class="gpn-select" id="' + prefix + 'AP" style="padding:6px 4px;min-width:60px">' +
          '<option value="AM"' + (parsed.ap === 'AM' ? ' selected' : '') + '>AM</option>' +
          '<option value="PM"' + (parsed.ap === 'PM' ? ' selected' : '') + '>PM</option>' +
        '</select>' +
      '</div>'
    );
  }

  function readClockRange() {
    const s = document.getElementById('tmStartH').value + ':' + document.getElementById('tmStartM').value + ' ' + document.getElementById('tmStartAP').value;
    const e = document.getElementById('tmEndH').value + ':' + document.getElementById('tmEndM').value + ' ' + document.getElementById('tmEndAP').value;
    return s + ' - ' + e;
  }

  function classSortIndex(cls) {
    const idx = GPN.CLASSES.indexOf(String(cls || '').trim());
    return idx >= 0 ? idx : 999;
  }

  /* ---- 1. DEDICATED BATCHES + BOUNDED 10-ROW BULK-ASSIGN STUDENT TABLE (#18, #21, #22, #23) ---- */
  async function renderBatches(el) {
    el.innerHTML = loading('Loading batches & active students...');
    const [bRes, sRes] = await Promise.all([
      GPN.api('offline.batches.list'),
      GPN.api('master.students.list', { status: 'ACTIVE' })
    ]);
    if (!bRes.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(bRes.error) + '</div>'; return; }

    const batches = (bRes.data && bRes.data.batches) || [];
    const activeBatches = batches.filter((b) => String(b.Status).toUpperCase() === 'ACTIVE');
    const allStudents = ((sRes.ok && sRes.data && sRes.data.students) || []).slice().sort((a, b) => {
      const diff = classSortIndex(a.Class) - classSortIndex(b.Class);
      if (diff !== 0) return diff;
      return String(a.Student_Name || '').localeCompare(String(b.Student_Name || ''));
    });

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">Coaching Batches (' + batches.length + ')</h3>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewBatch">+ Create Batch</button>' +
        '</div>' +
        '<div class="gpn-scroll-frame compact">' +
          '<table class="gpn-table"><thead><tr><th>ID</th><th>Batch Name</th><th>Class / Subject</th><th>Days &amp; Timing</th><th>Teacher</th><th>Students</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
          (batches.length
            ? batches.map((b) =>
                '<tr>' +
                  '<td><strong>' + esc(b.Batch_ID) + '</strong></td>' +
                  '<td><strong>' + esc(b.Batch_Name) + '</strong></td>' +
                  '<td>' + esc(b.Class) + ' • ' + esc(b.Subject || 'All') + '</td>' +
                  '<td><div>' + esc(b.Days_Schedule || '-') + '</div><div class="gpn-muted">' + esc(b.Timing || '-') + '</div></td>' +
                  '<td>' + esc(b.Teacher_ID || 'T0001') + '</td>' +
                  '<td><span class="gpn-badge gpn-badge-gold">' + esc(b.Student_Count || 0) + '</span></td>' +
                  '<td>' + statusBadge(b.Status) + '</td>' +
                  '<td><div class="gpn-flex" style="flex-wrap:nowrap">' +
                    '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdBat" data-id="' + esc(b.Batch_ID) + '">Edit</button>' +
                    '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnRosBat" data-id="' + esc(b.Batch_ID) + '" data-name="' + esc(b.Batch_Name) + '">Roster</button>' +
                  '</div></td>' +
                '</tr>'
              ).join('')
            : '<tr><td colspan="8">' + empty('No batches created yet. Create a batch above to begin assigning students.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>' +

      // Dedicated Bounded Scrollable Bulk-Assign Student Table (#18 — 10 rows visible, sorted by Class)
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">Bulk Assign Students to Batch (Sorted by Class)</h3>' +
          '<span class="gpn-badge gpn-badge-info" id="bulkSelCount">0 selected</span>' +
        '</div>' +
        '<div class="gpn-toolbar">' +
          '<select class="gpn-select" id="baTargetBatch" style="max-width:250px">' +
            (activeBatches.length
              ? activeBatches.map((b) => '<option value="' + esc(b.Batch_ID) + '">' + esc(b.Batch_Name) + ' (' + esc(b.Class) + ')</option>').join('')
              : '<option value="">Create an Active Batch first</option>') +
          '</select>' +
          '<select class="gpn-select" id="baFilterClass" style="max-width:150px">' + classOptions('ALL', { includeAll: true }) + '</select>' +
          '<input class="gpn-input" id="baSearch" placeholder="Filter student name or S0001..." style="max-width:220px">' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnBaAll">Select Visible</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnBaClear">Clear</button>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnBaAssign">Assign Checked →</button>' +
        '</div>' +
        '<div class="gpn-scroll-frame ten-rows" id="baTableHost"></div>' +
      '</div>';

    el.querySelector('#btnNewBatch').addEventListener('click', () => openBatchModal(null, () => renderBatches(el)));
    el.querySelectorAll('.btnEdBat').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = batches.find((x) => x.Batch_ID === btn.dataset.id);
        if (b) openBatchModal(b, () => renderBatches(el));
      });
    });
    el.querySelectorAll('.btnRosBat').forEach((btn) => {
      btn.addEventListener('click', () => openRosterModal(btn.dataset.id, btn.dataset.name, () => renderBatches(el)));
    });

    // Bulk Assign Interactive Table
    const selectedIds = new Set();
    const host = el.querySelector('#baTableHost');
    const countBadge = el.querySelector('#bulkSelCount');
    const clsFilter = el.querySelector('#baFilterClass');
    const srchInput = el.querySelector('#baSearch');

    function updateSelBadge() {
      countBadge.textContent = selectedIds.size + ' selected';
    }

    function getFilteredStudents() {
      const cls = clsFilter.value;
      const q = srchInput.value.trim().toLowerCase();
      return allStudents.filter((s) => {
        if (cls !== 'ALL' && String(s.Class) !== cls) return false;
        if (q) {
          const hay = (s.Student_ID + ' ' + s.Student_Name + ' ' + s.Class + ' ' + (s.Batch_Name || '')).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    function drawBulkTable() {
      const rows = getFilteredStudents();
      if (!rows.length) { host.innerHTML = empty('No active students match this filter.'); return; }
      host.innerHTML =
        '<table class="gpn-table"><thead><tr>' +
          '<th style="width:42px">Pick</th><th>ID</th><th>Student Name</th><th>Class</th><th>Mode</th><th>Current Batch</th>' +
        '</tr></thead><tbody>' +
        rows.map((s) => {
          const chk = selectedIds.has(s.Student_ID);
          return (
            '<tr>' +
              '<td><input type="checkbox" class="chkBulkSt" value="' + esc(s.Student_ID) + '"' + (chk ? ' checked' : '') + ' style="width:18px;height:18px;accent-color:var(--gpn-gold);cursor:pointer"></td>' +
              '<td><strong>' + esc(s.Student_ID) + '</strong></td>' +
              '<td>' + esc(s.Student_Name) + '</td>' +
              '<td><span class="gpn-badge gpn-badge-gold">' + esc(s.Class) + '</span></td>' +
              '<td>' + statusBadge(s.Mode) + '</td>' +
              '<td class="gpn-muted">' + esc(s.Batch_Name || 'Unassigned') + '</td>' +
            '</tr>'
          );
        }).join('') +
        '</tbody></table>';

      host.querySelectorAll('.chkBulkSt').forEach((cb) => {
        cb.addEventListener('change', () => {
          if (cb.checked) selectedIds.add(cb.value);
          else selectedIds.delete(cb.value);
          updateSelBadge();
        });
      });
    }

    clsFilter.addEventListener('change', drawBulkTable);
    srchInput.addEventListener('input', drawBulkTable);
    el.querySelector('#btnBaAll').addEventListener('click', () => {
      getFilteredStudents().forEach((s) => selectedIds.add(s.Student_ID));
      updateSelBadge();
      drawBulkTable();
    });
    el.querySelector('#btnBaClear').addEventListener('click', () => {
      selectedIds.clear();
      updateSelBadge();
      drawBulkTable();
    });

    el.querySelector('#btnBaAssign').addEventListener('click', async (e) => {
      const targetBatchId = el.querySelector('#baTargetBatch').value;
      if (!targetBatchId) { toast('Create and select an active batch first.', 'warn'); return; }
      const ids = Array.from(selectedIds);
      if (!ids.length) { toast('Check at least one student to assign.', 'warn'); return; }

      const btn = e.target;
      btn.disabled = true;
      btn.textContent = 'Assigning...';
      const r = await GPN.api('offline.batches.assign', { batchId: targetBatchId, studentIds: ids });
      btn.disabled = false;
      btn.textContent = 'Assign Checked →';

      if (r.ok) {
        toast('Assigned ' + r.data.assigned + ' student(s)' + (r.data.skipped ? (' (' + r.data.skipped + ' already in batch)') : '') + '.', 'ok');
        renderBatches(el);
      } else {
        toast(r.error || 'Assignment failed.', 'err');
      }
    });

    drawBulkTable();
  }

  function openBatchModal(batch, onDone) {
    const isEdit = Boolean(batch);
    const b = batch || {};
    const activeDays = new Set(String(b.Days_Schedule || 'Mon, Wed, Fri').split(/[,\s]+/).map((x) => x.trim()).filter(Boolean));
    const timingParts = String(b.Timing || '5:00 PM - 6:00 PM').split('-');
    const tStart = parseTimePart(timingParts[0], '5', '00', 'PM');
    const tEnd = parseTimePart(timingParts[1], '6', '00', 'PM');

    openModal(isEdit ? 'Edit Batch — ' + b.Batch_ID : 'Create Coaching Batch',
      '<form id="frmBatch">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="bName">Batch Name *</label><input class="gpn-input" id="bName" value="' + esc(b.Batch_Name || '') + '" required placeholder="e.g. Class 10 Maths 5PM"></div>' +
          '<div class="gpn-field"><label for="bClass">Class (Nursery–Class 12) *</label><select class="gpn-select" id="bClass" required>' + classOptions(b.Class || '', { placeholder: 'Select Class...' }) + '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="bSub">Subject</label><input class="gpn-input" id="bSub" value="' + esc(b.Subject || 'All Subjects') + '"></div>' +
          '<div class="gpn-field"><label for="bTeacher">Teacher</label><select class="gpn-select" id="bTeacher">' +
            '<option value="T0001"' + ((b.Teacher_ID === 'T0001' || b.Teacher_ID === 'T001' || !b.Teacher_ID) ? ' selected' : '') + '>T0001 — Super Admin</option>' +
            '<option value="T0002"' + ((b.Teacher_ID === 'T0002' || b.Teacher_ID === 'T002') ? ' selected' : '') + '>T0002 — Academic Head</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt">' +
          '<label>Class Days (Tap to toggle #21)</label>' +
          '<div class="gpn-day-pills" id="bDayPills">' +
            DAYS_LIST.map((d) =>
              '<label class="gpn-day-pill' + (activeDays.has(d) ? ' selected' : '') + '">' +
                '<input type="checkbox" value="' + d + '"' + (activeDays.has(d) ? ' checked' : '') + '>' + d +
              '</label>'
            ).join('') +
          '</div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt">' +
          '<label>Batch Timing (Alarm-Clock Picker #22)</label>' +
          '<div class="gpn-time-picker">' +
            renderClockSelects('tmStart', tStart) +
            '<span class="gpn-time-sep">to</span>' +
            renderClockSelects('tmEnd', tEnd) +
          '</div>' +
        '</div>' +
        (isEdit
          ? '<div class="gpn-field gpn-mt"><label for="bStatus">Batch Status (Archiving never deletes students)</label><select class="gpn-select" id="bStatus">' +
              ['ACTIVE', 'ARCHIVED', 'INACTIVE'].map((st) => '<option value="' + st + '"' + (String(b.Status).toUpperCase() === st ? ' selected' : '') + '>' + st + '</option>').join('') +
            '</select></div>'
          : '') +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-gold">' + (isEdit ? 'Save Batch Changes' : 'Create Batch') + '</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline" id="btnCancelBat">Cancel</button>' +
        '</div>' +
      '</form>'
    );

    document.getElementById('btnCancelBat').addEventListener('click', () => closeModal());
    document.querySelectorAll('#bDayPills .gpn-day-pill').forEach((pill) => {
      const cb = pill.querySelector('input');
      cb.addEventListener('change', () => pill.classList.toggle('selected', cb.checked));
    });

    document.getElementById('frmBatch').addEventListener('submit', async (e) => {
      e.preventDefault();
      const days = Array.from(document.querySelectorAll('#bDayPills input:checked')).map((c) => c.value);
      if (!days.length) { toast('Select at least one class day.', 'warn'); return; }

      const payload = {
        Batch_Name: document.getElementById('bName').value.trim(),
        Class: document.getElementById('bClass').value,
        Subject: document.getElementById('bSub').value.trim() || 'All Subjects',
        Teacher_ID: document.getElementById('bTeacher').value,
        Days_Schedule: days.join(', '),
        Timing: readClockRange()
      };
      if (isEdit) payload.Status = document.getElementById('bStatus').value;

      const r = isEdit
        ? await GPN.api('offline.batches.update', { batchId: b.Batch_ID, patch: payload })
        : await GPN.api('offline.batches.create', payload);

      if (r.ok) {
        closeModal(true);
        toast(isEdit ? 'Batch updated.' : ('Batch ' + r.data.Batch_ID + ' created.'), 'ok');
        if (onDone) onDone();
      } else {
        toast(r.error || 'Could not save batch.', 'err');
      }
    });
  }

  async function openRosterModal(batchId, batchName, onDone) {
    openModal('Roster — ' + batchName + ' (' + batchId + ')', loading('Loading roster...'));
    const res = await GPN.api('offline.batches.roster', { batchId });
    const body = document.getElementById('gpnModalBody');
    if (!res.ok) { body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }
    const roster = (res.data && res.data.roster) || [];
    if (!roster.length) { body.innerHTML = empty('No students assigned to this batch yet.'); return; }

    body.innerHTML =
      '<div class="gpn-scroll-frame compact">' +
        '<table class="gpn-table"><thead><tr><th>ID</th><th>Name</th><th>Class</th><th>Joined</th><th>Action</th></tr></thead><tbody>' +
        roster.map((s) =>
          '<tr><td><strong>' + esc(s.Student_ID) + '</strong></td><td>' + esc(s.Student_Name) + '</td><td>' + esc(s.Class || '-') + '</td><td class="gpn-muted">' + esc(s.Joined_On || '-') + '</td>' +
          '<td><button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnRemMem" data-sid="' + esc(s.Student_ID) + '">Remove</button></td></tr>'
        ).join('') +
        '</tbody></table>' +
      '</div>';

    body.querySelectorAll('.btnRemMem').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!confirm('Remove ' + b.dataset.sid + ' from ' + batchName + '?')) return;
        const r = await GPN.api('offline.batches.removeMember', { batchId, studentId: b.dataset.sid });
        if (r.ok) { toast('Removed from batch.', 'ok'); openRosterModal(batchId, batchName, onDone); if (onDone) onDone(); }
        else toast(r.error, 'err');
      });
    });
  }

  /* ---- 2. DEFAULT-PRESENT ONE-TAP DAILY ATTENDANCE (#10) ---- */
  async function renderAttendance(el) {
    el.innerHTML = loading('Loading batches...');
    const res = await GPN.api('offline.batches.list', { status: 'ACTIVE' });
    const batches = (res.ok && res.data && res.data.batches) || [];
    const todayIso = new Date().toISOString().slice(0, 10);

    el.innerHTML =
      '<div class="gpn-card">' +
        '<h3 class="gpn-card-title">One-Tap Daily Attendance (Default Present #10)</h3>' +
        '<p class="gpn-muted" style="margin-top:4px">All students start as <strong>PRESENT</strong>. Tap any student\'s green button once to flip them to <strong>ABSENT</strong>.</p>' +
        '<div class="gpn-toolbar">' +
          '<select class="gpn-select" id="attBatch" style="max-width:260px">' +
            batches.map((b) => '<option value="' + esc(b.Batch_ID) + '">' + esc(b.Batch_Name) + ' (' + esc(b.Batch_ID) + ')</option>').join('') +
          '</select>' +
          '<input class="gpn-input" type="date" id="attDate" value="' + todayIso + '" style="max-width:170px">' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnLoadAtt">Load Roster</button>' +
        '</div>' +
        '<div id="attRosterWrap">' + (batches.length ? '<p class="gpn-muted">Select a batch and tap Load Roster.</p>' : empty('Create an active batch first.')) + '</div>' +
      '</div>';

    el.querySelector('#btnLoadAtt').addEventListener('click', async () => {
      const batchId = el.querySelector('#attBatch').value;
      const date = el.querySelector('#attDate').value;
      if (!batchId) return;

      const wrap = el.querySelector('#attRosterWrap');
      wrap.innerHTML = loading('Loading batch roster...');
      const [rosRes, exRes] = await Promise.all([
        GPN.api('offline.batches.roster', { batchId }),
        GPN.api('offline.attendance.list', { batchId, date })
      ]);
      const roster = (rosRes.ok && rosRes.data && rosRes.data.roster) || [];
      if (!roster.length) { wrap.innerHTML = empty('No students assigned to this batch yet.'); return; }

      const exMap = {};
      ((exRes.ok && exRes.data && exRes.data.attendance) || []).forEach((a) => { exMap[a.Student_ID] = a; });

      const stateMap = {};
      roster.forEach((s) => {
        stateMap[s.Student_ID] = (exMap[s.Student_ID] && exMap[s.Student_ID].Status) || 'PRESENT';
      });

      function renderSummaryStrip() {
        const vals = Object.values(stateMap);
        const p = vals.filter((x) => x === 'PRESENT').length;
        const a = vals.filter((x) => x === 'ABSENT').length;
        const o = vals.length - p - a;
        const sumEl = wrap.querySelector('#attSummaryStrip');
        if (sumEl) {
          sumEl.innerHTML =
            '<span class="gpn-badge gpn-badge-ok">Present: ' + p + '</span>' +
            '<span class="gpn-badge gpn-badge-err">Absent: ' + a + '</span>' +
            (o ? '<span class="gpn-badge gpn-badge-warn">Late/Leave: ' + o + '</span>' : '');
        }
      }

      wrap.innerHTML =
        '<div class="gpn-between gpn-mb">' +
          '<div class="gpn-flex" id="attSummaryStrip"></div>' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnAllPresent">Reset All Present</button>' +
        '</div>' +
        '<div class="gpn-scroll-frame">' +
          '<table class="gpn-table"><thead><tr><th>Student</th><th>1-Tap Toggle</th><th>Late / Leave</th><th>Remarks</th></tr></thead><tbody>' +
          roster.map((s) => {
            const st = stateMap[s.Student_ID];
            const rem = (exMap[s.Student_ID] && exMap[s.Student_ID].Remarks) || '';
            const btnCls = st === 'ABSENT' ? 'gpn-btn-danger' : (st === 'PRESENT' ? 'gpn-btn-ok' : 'gpn-btn-warn');
            return (
              '<tr data-sid="' + esc(s.Student_ID) + '">' +
                '<td><strong>' + esc(s.Student_Name) + '</strong> <span class="gpn-muted">(' + esc(s.Student_ID) + ')</span></td>' +
                '<td><button type="button" class="gpn-btn gpn-btn-sm ' + btnCls + ' btnAttToggle" style="min-width:105px">' + esc(st) + '</button></td>' +
                '<td><div class="gpn-flex" style="flex-wrap:nowrap">' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnAttAlt" data-st="LATE">Late</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnAttAlt" data-st="LEAVE">Leave</button>' +
                '</div></td>' +
                '<td><input class="gpn-input attRem" value="' + esc(rem) + '" placeholder="Optional note" style="min-height:36px"></td>' +
              '</tr>'
            );
          }).join('') +
          '</tbody></table>' +
        '</div>' +
        '<button type="button" class="gpn-btn gpn-btn-gold gpn-mt" id="btnSaveAtt">💾 Save Attendance (' + esc(GPN.utils.formatDateIST(date)) + ')</button>';

      function syncRowBtn(tr, st) {
        const sid = tr.dataset.sid;
        stateMap[sid] = st;
        const btn = tr.querySelector('.btnAttToggle');
        btn.textContent = st;
        btn.classList.remove('gpn-btn-ok', 'gpn-btn-danger', 'gpn-btn-warn');
        btn.classList.add(st === 'ABSENT' ? 'gpn-btn-danger' : (st === 'PRESENT' ? 'gpn-btn-ok' : 'gpn-btn-warn'));
        renderSummaryStrip();
      }

      wrap.querySelectorAll('tbody tr').forEach((tr) => {
        tr.querySelector('.btnAttToggle').addEventListener('click', () => {
          const cur = stateMap[tr.dataset.sid];
          syncRowBtn(tr, cur === 'PRESENT' ? 'ABSENT' : 'PRESENT');
        });
        tr.querySelectorAll('.btnAttAlt').forEach((ab) => {
          ab.addEventListener('click', () => syncRowBtn(tr, ab.dataset.st));
        });
      });

      wrap.querySelector('#btnAllPresent').addEventListener('click', () => {
        wrap.querySelectorAll('tbody tr').forEach((tr) => syncRowBtn(tr, 'PRESENT'));
      });

      renderSummaryStrip();

      wrap.querySelector('#btnSaveAtt').addEventListener('click', async (e) => {
        const entries = Array.from(wrap.querySelectorAll('tbody tr')).map((tr) => ({
          studentId: tr.dataset.sid,
          status: stateMap[tr.dataset.sid] || 'PRESENT',
          remarks: tr.querySelector('.attRem').value.trim()
        }));
        e.target.disabled = true;
        const sv = await GPN.api('offline.attendance.mark', { date, batchId, entries });
        e.target.disabled = false;
        if (sv.ok) toast('Attendance saved! New: ' + sv.data.inserted + ', Updated: ' + sv.data.updated, 'ok');
        else toast(sv.error, 'err');
      });
    });
  }

  /* ---- 3. BADGES & MIRRORED PODIUM LEADERBOARD (#25) ---- */
  async function renderLeaderboard(el) {
    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">🏆 Live Leaderboard &amp; Badges (Online Results + Rewards)</h3>' +
          '<div class="gpn-flex">' +
            '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="./leaderboard.html" target="_blank" rel="noopener">🌐 Public Iframe View ↗</a>' +
            '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddBadge">+ Award Badge / Remark</button>' +
          '</div>' +
        '</div>' +
        '<div class="gpn-toolbar">' +
          '<select class="gpn-select" id="lbClass" style="max-width:160px">' + classOptions('ALL', { includeAll: true }) + '</select>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnLbRefresh">Refresh</button>' +
        '</div>' +
        '<div id="lbHost">' + loading('Loading leaderboard...') + '</div>' +
      '</div>';

    async function loadBoard() {
      const host = el.querySelector('#lbHost');
      host.innerHTML = loading('Calculating rankings...');
      const res = await GPN.api('offline.leaderboard', { className: el.querySelector('#lbClass').value, limit: 50 });
      const board = (res.ok && res.data && res.data.leaderboard) || [];
      if (!board.length) { host.innerHTML = empty('No active students ranked yet.'); return; }

      const top3 = board.slice(0, 3);
      const medals = ['🥇', '🥈', '🥉'];
      const podiumHtml = top3.length
        ? '<div class="gpn-podium">' +
            top3.map((r, idx) =>
              '<div class="gpn-podium-card rank-' + (idx + 1) + '">' +
                '<div class="gpn-podium-medal">' + medals[idx] + '</div>' +
                '<div class="gpn-badge gpn-badge-gold">Rank #' + (idx + 1) + '</div>' +
                '<div class="gpn-podium-name gpn-mt">' + esc(r.Student_Name) + '</div>' +
                '<div class="gpn-muted">' + esc(r.Student_ID) + ' • ' + esc(r.Class) + '</div>' +
                '<div class="gpn-podium-score">' + esc(r.Leaderboard_Score) + ' pts</div>' +
                '<div class="gpn-muted">Avg ' + esc(r.Avg_Percentage) + '% • Badges +' + esc(r.Badge_Points) + '</div>' +
              '</div>'
            ).join('') +
          '</div>'
        : '';

      host.innerHTML =
        podiumHtml +
        '<div class="gpn-scroll-frame">' +
          '<table class="gpn-table"><thead><tr><th>Rank</th><th>Student</th><th>Class / Batch</th><th>Online Tests</th><th>Avg %</th><th>Badge Pts</th><th>Total Score</th></tr></thead><tbody>' +
          board.map((r) =>
            '<tr>' +
              '<td><strong>#' + esc(r.Rank) + '</strong></td>' +
              '<td><strong>' + esc(r.Student_Name) + '</strong> <span class="gpn-muted">(' + esc(r.Student_ID) + ')</span></td>' +
              '<td>' + esc(r.Class) + ' • ' + esc(r.Batch_Name || '-') + '</td>' +
              '<td>' + esc(r.Tests_Taken) + '</td>' +
              '<td>' + esc(r.Avg_Percentage) + '%</td>' +
              '<td>+' + esc(r.Badge_Points) + '</td>' +
              '<td><span class="gpn-badge gpn-badge-gold">' + esc(r.Leaderboard_Score) + '</span></td>' +
            '</tr>'
          ).join('') +
          '</tbody></table>' +
        '</div>';
    }

    el.querySelector('#lbClass').addEventListener('change', loadBoard);
    el.querySelector('#btnLbRefresh').addEventListener('click', loadBoard);

    el.querySelector('#btnAddBadge').addEventListener('click', async () => {
      const stRes = await GPN.api('master.students.list', { status: 'ACTIVE' });
      const students = (stRes.ok && stRes.data && stRes.data.students) || [];
      const stuOpts = '<option value="">Select Student...</option>' +
        students.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_ID) + ' — ' + esc(s.Student_Name) + ' (' + esc(s.Class) + ')</option>').join('');

      openModal('Award Badge / Teacher Remark',
        '<form id="frmBdg">' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="bgSid">Student *</label><select class="gpn-select" id="bgSid" required>' + stuOpts + '</select></div>' +
            '<div class="gpn-field"><label for="bgType">Type</label><select class="gpn-select" id="bgType"><option value="BADGE">BADGE</option><option value="REWARD">REWARD</option><option value="REMARK">REMARK</option></select></div>' +
          '</div>' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="bgTitle">Badge / Remark Title *</label><input class="gpn-input" id="bgTitle" required placeholder="e.g. Top Performer / Consistent Star"></div>' +
            '<div class="gpn-field"><label for="bgPts">Bonus Points</label><input class="gpn-input" type="number" id="bgPts" value="5"></div>' +
          '</div>' +
          '<div class="gpn-field"><label for="bgMsg">Message</label><textarea class="gpn-textarea" id="bgMsg" placeholder="Keep up the great work!"></textarea></div>' +
          '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold">Award Now</button></div>' +
        '</form>'
      );
      document.getElementById('frmBdg').addEventListener('submit', async (e) => {
        e.preventDefault();
        const r = await GPN.api('offline.badges.add', {
          Student_ID: document.getElementById('bgSid').value,
          Type: document.getElementById('bgType').value,
          Title: document.getElementById('bgTitle').value.trim(),
          Points: Number(document.getElementById('bgPts').value || 0),
          Message: document.getElementById('bgMsg').value.trim()
        });
        if (r.ok) { closeModal(true); toast('Awarded ' + r.data.Entry_ID + '!', 'ok'); loadBoard(); }
        else toast(r.error, 'err');
      });
    });

    loadBoard();
  }

  /* ---- 4. ORIGINAL GPN STUDY FILES (R2 — Locked Class Dropdown #26) ---- */
  async function renderFiles(el) {
    el.innerHTML = loading('Loading study files...');
    const res = await GPN.api('offline.files.list', {});
    const files = (res.ok && res.data && res.data.files) || [];

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">Original GPN Study Files (files.guidedpathnoida.in)</h3>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddFile">+ Link R2 Study File</button>' +
        '</div>' +
        '<div class="gpn-scroll-frame">' +
          '<table class="gpn-table"><thead><tr><th>ID</th><th>Title</th><th>Category / Class</th><th>R2 Path</th><th>Links</th></tr></thead><tbody>' +
          (files.length
            ? files.map((f) =>
                '<tr>' +
                  '<td><strong>' + esc(f.File_ID) + '</strong></td>' +
                  '<td><strong>' + esc(f.Title) + '</strong><div class="gpn-muted">' + esc(f.Subject || '') + '</div></td>' +
                  '<td>' + statusBadge(f.Category) + ' ' + esc(f.Class || 'All Classes') + '</td>' +
                  '<td><code>' + esc(f.R2_Path) + '</code></td>' +
                  '<td><div class="gpn-flex" style="flex-wrap:nowrap">' +
                    '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="' + esc(f.View_URL) + '" target="_blank" rel="noopener">View</a>' +
                    '<a class="gpn-btn gpn-btn-primary gpn-btn-sm" href="' + esc(f.Download_URL) + '" target="_blank" rel="noopener">Download</a>' +
                  '</div></td>' +
                '</tr>'
              ).join('')
            : '<tr><td colspan="5">' + empty('No study files linked yet.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>';

    el.querySelector('#btnAddFile').addEventListener('click', () => {
      openModal('Link Original GPN R2 Study File',
        '<form id="frmFile">' +
          '<div class="gpn-field"><label for="flTitle">Title *</label><input class="gpn-input" id="flTitle" required placeholder="e.g. Class 10 Ch 1 Real Numbers Notes"></div>' +
          '<div class="gpn-form-row gpn-mt">' +
            '<div class="gpn-field"><label for="flCat">Category</label><select class="gpn-select" id="flCat"><option value="NOTES">NOTES</option><option value="SOLUTIONS">SOLUTIONS</option><option value="WORKSHEET">WORKSHEET</option><option value="BOOKLET">BOOKLET</option></select></div>' +
            '<div class="gpn-field"><label for="flClass">Class (Nursery–Class 12 #26)</label><select class="gpn-select" id="flClass">' + classOptions('', { includeAll: true, allValue: '', allLabel: 'All / General' }) + '</select></div>' +
            '<div class="gpn-field"><label for="flSub">Subject</label><input class="gpn-input" id="flSub" placeholder="Mathematics"></div>' +
          '</div>' +
          '<div class="gpn-field"><label for="flPath">Public R2 Path * (never ncert-books/ or paid E-Store files)</label><input class="gpn-input" id="flPath" required placeholder="notes/class-10/maths-ch01.pdf"></div>' +
          '<div class="gpn-field gpn-mt"><label for="flDesc">Description</label><input class="gpn-input" id="flDesc"></div>' +
          '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold">Save Study File</button></div>' +
        '</form>'
      );
      document.getElementById('frmFile').addEventListener('submit', async (e) => {
        e.preventDefault();
        const r = await GPN.api('offline.files.create', {
          Title: document.getElementById('flTitle').value.trim(),
          Category: document.getElementById('flCat').value,
          Class: document.getElementById('flClass').value,
          Subject: document.getElementById('flSub').value.trim(),
          R2_Path: document.getElementById('flPath').value.trim(),
          Description: document.getElementById('flDesc').value.trim()
        });
        if (r.ok) { closeModal(true); toast('Study file ' + r.data.File_ID + ' linked.', 'ok'); renderFiles(el); }
        else toast(r.error, 'err');
      });
    });
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-offline'] = { render };
})();
