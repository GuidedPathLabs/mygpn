/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.2 — Step E Final)
 * Module: admin-offline (gpn-hub/modules/mod-admin-offline.js)
 * Offline Coaching:
 *   1. Batches & Roster (Locked Batch 01–20, Bright Tagline, Quick Switch,
 *      Bulk Assign OFFLINE+BOTH, Decoupled Archive, Delete)
 *   2. Daily Attendance (IST Default-Present 1-Tap, Delete Date+Batch, Leaves)
 *   3. Monthly 5-Tests (4 Minor + 1 Major, Roster + 3-Value Bulk Paste Scores)
 *   4. Badges & Board 1 Pure-Mark Offline Leaderboard
 *   5. Public R2 Study Files + View vs. Download Tracking (file_views)
 *   6. Live Calendars (Plug-and-Play Google Calendar ID -> Today-Only IST Cards)
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, todayISTStr, classOptionsHtml, statusBadge, toast,
    openModal, closeModal, confirm: confirmDialog, loading, empty, skeletonCards
  } = GPN.ui;

  const DAYS_LIST = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const LOCKED_BATCH_SLOTS = Array.from({ length: 20 }, (_, i) => 'Batch ' + String(i + 1).padStart(2, '0'));
  const SCHEDULE_EMBED_URL = 'https://my.guidedpathnoida.in/schedule.html?embed=1';

  function cleanR2Client(val) {
    return String(val || '').trim().replace(/^https?:\/\/[^/]+\//i, '').replace(/^\/+/, '');
  }

  function format12h(hhmm) {
    const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return hhmm || '';
    let h = parseInt(m[1], 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return h + ':' + m[2] + ' ' + ampm;
  }

  function isOfflineEligibleMode(mode) {
    const u = String(mode || '').trim().toUpperCase();
    return u === 'OFFLINE' || u === 'BOTH';
  }

  async function loadSharedLookups() {
    const [admRes, batRes] = await Promise.all([
      GPN.api('master.admins.list'),
      GPN.api('offline.batches.list', { status: 'ALL' })
    ]);
    const admins = ((admRes.ok && admRes.data && admRes.data.admins) || [])
      .filter((a) => String(a.Admin_Status || a.status || '').toUpperCase() === 'ACTIVE');
    const batches = (batRes.ok && batRes.data && batRes.data.batches) || [];
    return { admins, batches };
  }

  async function loadActiveOfflineStudents() {
    const r = await GPN.api('master.students.list', { status: 'ACTIVE' });
    const list = (r.ok && r.data && r.data.students) || [];
    return list.filter((s) => isOfflineEligibleMode(s.Mode || s.mode));
  }

  /* ==========================================================================
   * MODULE ENTRY POINT
   * ========================================================================== */
  async function render(container, user) {
    const isAdmin = Boolean(user && (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN'));
    const isStaff = Boolean(isAdmin || (user && user.role === 'TEACHER'));
    let activeTab = 'batches';

    container.innerHTML =
      '<div class="gpn-tabs">' +
        '<button type="button" class="gpn-tab-btn active" data-tab="batches">🏫 Batches &amp; Roster</button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="attendance">✅ Attendance &amp; Leaves</button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="tests">📝 Monthly 5-Tests</button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="badges">🏆 Badges &amp; Board 1</button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="files">📚 Study Files (R2)</button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="calendars">📅 Live Calendars</button>' +
      '</div>' +
      '<div id="offBody">' + skeletonCards(3) + '</div>';

    const bodyEl = container.querySelector('#offBody');

    container.querySelectorAll('.gpn-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        loadTab();
      });
    });

    function loadTab() {
      if (activeTab === 'batches') return renderBatchesTab(bodyEl, isAdmin, isStaff);
      if (activeTab === 'attendance') return renderAttendanceTab(bodyEl, isAdmin);
      if (activeTab === 'tests') return renderOfflineTestsTab(bodyEl, isAdmin);
      if (activeTab === 'badges') return renderBadgesAndBoardTab(bodyEl);
      if (activeTab === 'files') return renderStudyFilesTab(bodyEl, isAdmin);
      if (activeTab === 'calendars') return renderCalendarsTab(bodyEl, isAdmin);
    }

    loadTab();
  }

  /* ==========================================================================
   * TAB 1: BATCHES & ROSTER (LOCKED BATCH 01–20 + BRIGHT TAGLINE + QUICK SWITCH)
   * ========================================================================== */
  async function renderBatchesTab(el, isAdmin, isStaff) {
    el.innerHTML = skeletonCards(3);
    const { admins, batches } = await loadSharedLookups();
    const tMap = {};
    admins.forEach((a) => { tMap[a.Admin_ID] = a.Display_Name; });
    const usedSlots = new Set(batches.map((b) => String(b.Batch_Name || '').trim()));

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">🏫 Offline Batches (' + batches.length + ' / 20)</h3>' +
          '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
            '<select class="gpn-select" id="fBatSt" style="max-width:125px">' +
              '<option value="ACTIVE">Active</option>' +
              '<option value="ARCHIVED">Archived</option>' +
              '<option value="ALL">All Status</option>' +
            '</select>' +
            '<select class="gpn-select" id="fBatCls" style="max-width:135px">' + classOptionsHtml('ALL', { includeAll: true }) + '</select>' +
            (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnQuickSwitch">🔁 Quick Switch</button>' : '') +
            (isStaff ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewBatch">+ Add Batch</button>' : '') +
          '</div>' +
        '</div>' +
        '<p class="gpn-muted" style="margin-top:0;font-size:0.8rem">Standardized slots <strong>Batch 01 – Batch 20</strong>. Add a clear, bright <strong>Tagline</strong> so students immediately recognize their batch on the Student Dashboard.</p>' +
        '<div id="batCardsWrap"></div>' +
      '</div>';

    function drawCards() {
      const stF = el.querySelector('#fBatSt').value;
      const clsF = el.querySelector('#fBatCls').value;
      const list = batches.filter((b) => {
        if (stF !== 'ALL' && String(b.Status).toUpperCase() !== stF) return false;
        if (clsF !== 'ALL' && String(b.Class) !== clsF) return false;
        return true;
      });
      const wrap = el.querySelector('#batCardsWrap');
      if (!list.length) {
        wrap.innerHTML = empty('No offline batches match your filter.');
        return;
      }

      wrap.innerHTML =
        '<div class="gpn-grid gpn-grid-2">' +
        list.map((b) => {
          const isArch = String(b.Status).toUpperCase() !== 'ACTIVE';
          const teacherLabel = tMap[b.Teacher_ID] || b.Teacher_Name || b.Teacher_ID || 'Unassigned';
          return (
            '<div class="gpn-card" style="padding:14px;margin:0">' +
              '<div class="gpn-between" style="align-items:flex-start">' +
                '<div>' +
                  '<div style="font-weight:800;font-size:1.02rem;color:#FFF">' + esc(b.Batch_Name) + ' <span class="gpn-badge gpn-badge-gold">' + esc(b.Batch_ID) + '</span></div>' +
                  (b.Tagline
                    ? '<div style="margin:5px 0 4px;font-weight:700;font-size:0.9rem;color:#38BDF8;letter-spacing:0.01em">✦ ' + esc(b.Tagline) + '</div>'
                    : '<div style="margin:4px 0;font-size:0.78rem;color:#FBBF24">No tagline set — edit batch to add student-facing identifier</div>') +
                  '<div class="gpn-muted" style="font-size:0.8rem">' + esc(b.Class) + ' • ' + esc(b.Subject || 'All Subjects') + ' • ' + esc(teacherLabel) + '</div>' +
                '</div>' +
                '<div style="text-align:right">' + statusBadge(b.Status) +
                  '<div style="margin-top:4px"><span class="gpn-badge gpn-badge-info">' + esc(b.Student_Count || 0) + ' Students</span></div>' +
                '</div>' +
              '</div>' +
              '<div style="margin:8px 0;font-size:0.85rem;color:#E2E8F0">' +
                '<div>🗓 ' + esc(b.Days_Schedule || '-') + (b.Timing ? ' • ⏰ <strong>' + esc(b.Timing) + '</strong>' : '') + '</div>' +
                (b.Description ? '<div class="gpn-muted" style="font-size:0.78rem;margin-top:3px">' + esc(b.Description) + '</div>' : '') +
              '</div>' +
              '<div class="gpn-flex" style="margin-top:8px">' +
                '<select class="gpn-select batActSel" data-id="' + esc(b.Batch_ID) + '" style="flex:1;min-width:150px">' +
                  '<option value="roster">👥 View Roster' + (isAdmin ? ' &amp; Remove' : '') + '</option>' +
                  (isAdmin && !isArch ? '<option value="assign">➕ Bulk Assign Students</option>' : '') +
                  (isStaff ? '<option value="edit">✏️ Edit Batch &amp; Tagline</option>' : '') +
                  (isAdmin ? '<option value="toggle">' + (isArch ? '♻️ Restore Active' : '📦 Archive Batch (Decoupled)') + '</option>' : '') +
                  (isAdmin ? '<option value="delete">🗑 Delete Batch</option>' : '') +
                '</select>' +
                '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm btnBatGo" data-id="' + esc(b.Batch_ID) + '">Go</button>' +
              '</div>' +
            '</div>'
          );
        }).join('') +
        '</div>';

      wrap.querySelectorAll('.btnBatGo').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const bid = btn.dataset.id;
          const b = batches.find((x) => x.Batch_ID === bid);
          const act = wrap.querySelector('.batActSel[data-id="' + bid + '"]').value;
          if (!b) return;
          if (act === 'roster') return openBatchRosterModal(b, isAdmin, () => renderBatchesTab(el, isAdmin, isStaff));
          if (act === 'assign') return openBulkAssignModal(b, () => renderBatchesTab(el, isAdmin, isStaff));
          if (act === 'edit') return openBatchModal(b, admins, usedSlots, () => renderBatchesTab(el, isAdmin, isStaff));
          if (act === 'toggle') {
            const nextSt = String(b.Status).toUpperCase() === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE';
            const r = await GPN.api('offline.batches.update', { batchId: bid, patch: { Status: nextSt } });
            if (r.ok) {
              toast(b.Batch_Name + ' set to ' + nextSt + ' (student profiles & fees untouched).', 'ok');
              renderBatchesTab(el, isAdmin, isStaff);
            } else {
              toast(r.error || 'Update failed.', 'err');
            }
            return;
          }
          if (act === 'delete') {
            const ok = await confirmDialog(
              'Delete ' + b.Batch_Name + '?',
              'Removes this batch slot and unlinks students from it. Student profiles, GPN Center Fees, and test scores stay completely safe.',
              { requireText: 'DELETE', danger: true }
            );
            if (!ok) return;
            const r = await GPN.api('offline.batches.delete', { batchId: bid });
            if (r.ok) {
              toast('Batch deleted.', 'ok');
              renderBatchesTab(el, isAdmin, isStaff);
            } else {
              toast(r.error || 'Delete failed.', 'err');
            }
          }
        });
      });
    }

    el.querySelector('#fBatSt').addEventListener('change', drawCards);
    el.querySelector('#fBatCls').addEventListener('change', drawCards);
    const newBtn = el.querySelector('#btnNewBatch');
    if (newBtn) {
      newBtn.addEventListener('click', () => {
        if (usedSlots.size >= LOCKED_BATCH_SLOTS.length) {
          toast('All 20 batch slots (Batch 01 – Batch 20) are configured. Edit or archive an existing slot.', 'warn');
          return;
        }
        openBatchModal(null, admins, usedSlots, () => renderBatchesTab(el, isAdmin, isStaff));
      });
    }
    const swBtn = el.querySelector('#btnQuickSwitch');
    if (swBtn) swBtn.addEventListener('click', () => openQuickSwitchModal(batches, () => renderBatchesTab(el, isAdmin, isStaff)));
    drawCards();
  }

  function openBatchModal(batch, admins, usedSlots, onSaved) {
    const isEdit = Boolean(batch);
    const b = batch || {};
    const curDays = String(b.Days_Schedule || 'Mon, Wed, Fri').split(',').map((x) => x.trim().toLowerCase());
    const defaultSlot = isEdit
      ? b.Batch_Name
      : (LOCKED_BATCH_SLOTS.find((slot) => !usedSlots.has(slot)) || 'Batch 01');

    const slotOptionsHtml = LOCKED_BATCH_SLOTS.map((slot) => {
      const takenByOther = usedSlots.has(slot) && slot !== b.Batch_Name;
      return '<option value="' + esc(slot) + '"' +
        (slot === defaultSlot ? ' selected' : '') +
        (takenByOther ? ' disabled' : '') + '>' +
        esc(slot) + (takenByOther ? ' (In Use)' : '') +
      '</option>';
    }).join('');

    openModal(
      isEdit ? 'Edit ' + b.Batch_Name + ' (' + b.Batch_ID + ')' : 'Configure Batch Slot (Batch 01 – Batch 20)',
      '<form id="frmBat">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Batch Slot (Locked) *</label><select class="gpn-select" id="btName" required>' + slotOptionsHtml + '</select></div>' +
          '<div class="gpn-field"><label>Class (Locked) *</label><select class="gpn-select" id="btClass" required>' + classOptionsHtml(b.Class || 'Class 10') + '</select></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm">' +
          '<label>Bright Batch Tagline (Student Identifier) *</label>' +
          '<input class="gpn-input" id="btTagline" maxlength="90" value="' + esc(b.Tagline || '') + '" placeholder="e.g. Class 10 CBSE Maths & Science — Evening Foundation" required>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Subject</label><input class="gpn-input" id="btSub" value="' + esc(b.Subject || 'All Subjects') + '"></div>' +
          '<div class="gpn-field"><label>Faculty *</label><select class="gpn-select" id="btTeacher">' +
            admins.map((a) => '<option value="' + esc(a.Admin_ID) + '"' + ((b.Teacher_ID || 'T0001') === a.Admin_ID ? ' selected' : '') + '>' + esc(a.Display_Name) + ' (' + esc(a.Admin_ID) + ')</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Class Days (Tap to Toggle)</label>' +
          '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
            DAYS_LIST.map((d) => {
              const checked = curDays.some((x) => x.startsWith(d.toLowerCase()));
              return '<label style="display:inline-flex;align-items:center;gap:5px;padding:6px 11px;border-radius:999px;background:rgba(255,255,255,0.08);border:1px solid var(--gpn-border-soft);cursor:pointer;font-size:0.84rem"><input type="checkbox" class="btDayChk" value="' + d + '"' + (checked ? ' checked' : '') + '> ' + d + '</label>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Start Time (Optional Picker)</label><input class="gpn-input" type="time" id="btStartT" value="' + esc(b.Start_Time || '') + '"></div>' +
          '<div class="gpn-field"><label>End Time (Optional Picker)</label><input class="gpn-input" type="time" id="btEndT" value="' + esc(b.End_Time || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Timing Display Label (Shown on Student Dashboard)</label><input class="gpn-input" id="btTiming" value="' + esc(b.Timing || '') + '" placeholder="e.g. 5:00 PM - 6:00 PM"></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Internal Room / Syllabus Note (Optional)</label><textarea class="gpn-textarea" id="btDesc" rows="2" placeholder="Optional internal note">' + esc(b.Description || '') + '</textarea></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt" id="btnBtSave">' + (isEdit ? 'Save Batch Changes' : 'Create Batch Slot') + '</button>' +
      '</form>',
      { size: 'md' }
    );

    const syncTiming = () => {
      const s = document.getElementById('btStartT').value;
      const e = document.getElementById('btEndT').value;
      if (s && e) document.getElementById('btTiming').value = format12h(s) + ' - ' + format12h(e);
      else if (s) document.getElementById('btTiming').value = format12h(s);
    };
    document.getElementById('btStartT').addEventListener('change', syncTiming);
    document.getElementById('btEndT').addEventListener('change', syncTiming);

    document.getElementById('frmBat').addEventListener('submit', async (e) => {
      e.preventDefault();
      const days = Array.from(document.querySelectorAll('.btDayChk:checked')).map((c) => c.value);
      const data = {
        Batch_Name: document.getElementById('btName').value,
        Tagline: document.getElementById('btTagline').value.trim(),
        Class: document.getElementById('btClass').value,
        Subject: document.getElementById('btSub').value.trim(),
        Teacher_ID: document.getElementById('btTeacher').value,
        Days_Schedule: days.length ? days : ['Mon', 'Wed', 'Fri'],
        Start_Time: document.getElementById('btStartT').value,
        End_Time: document.getElementById('btEndT').value,
        Timing: document.getElementById('btTiming').value.trim(),
        Description: document.getElementById('btDesc').value.trim()
      };
      const btn = document.getElementById('btnBtSave');
      btn.disabled = true;
      const r = isEdit
        ? await GPN.api('offline.batches.update', { batchId: b.Batch_ID, patch: data })
        : await GPN.api('offline.batches.create', data);
      btn.disabled = false;
      if (r.ok) {
        closeModal(true);
        toast('Batch saved.', 'ok');
        if (onSaved) onSaved();
      } else {
        toast(r.error || 'Save failed.', 'err');
      }
    });
  }

  async function openQuickSwitchModal(batches, onChanged) {
    const activeBatches = batches.filter((b) => String(b.Status).toUpperCase() === 'ACTIVE');
    openModal('🔁 Quick Switch Student Batch', loading('Loading active offline students...'), { size: 'sm' });
    const allStu = await loadActiveOfflineStudents();
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!allStu.length) {
      body.innerHTML = empty('No active OFFLINE / BOTH students found.');
      return;
    }

    body.innerHTML =
      '<form id="frmQuickSw">' +
        '<div class="gpn-field"><label>Select Student *</label>' +
          '<select class="gpn-select" id="qswSid" required>' +
            allStu.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ' • ' + esc(s.Class) + (s.Batch_Name ? ' • Now: ' + esc(s.Batch_Name) : '') + ')</option>').join('') +
          '</select>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Target Active Batch</label>' +
          '<select class="gpn-select" id="qswBid">' +
            '<option value="">-- Remove from All Batches --</option>' +
            activeBatches.map((b) => '<option value="' + esc(b.Batch_ID) + '">' + esc(b.Batch_Name) + (b.Tagline ? ' — ' + esc(b.Tagline) : '') + ' (' + esc(b.Class) + ')</option>').join('') +
          '</select>' +
        '</div>' +
        '<p class="gpn-muted" style="font-size:0.78rem;margin-top:6px">Replaces the student\'s current batch mapping immediately without altering fees, attendance history, or scores.</p>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mt" id="btnRunQsw">Switch Batch Now</button>' +
      '</form>';

    body.querySelector('#frmQuickSw').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = body.querySelector('#btnRunQsw');
      btn.disabled = true;
      const r = await GPN.api('offline.batches.switchStudent', {
        studentId: body.querySelector('#qswSid').value,
        batchId: body.querySelector('#qswBid').value
      });
      btn.disabled = false;
      if (r.ok) {
        toast(r.data.batchName ? 'Switched to ' + r.data.batchName : 'Removed from batch.', 'ok');
        closeModal(true);
        if (onChanged) onChanged();
      } else {
        toast(r.error || 'Switch failed.', 'err');
      }
    });
  }

  async function openBatchRosterModal(batch, isAdmin, onChanged) {
    openModal('👥 Batch Roster — ' + batch.Batch_Name, loading('Loading batch roster...'), { size: 'md' });
    const r = await GPN.api('offline.batches.roster', { batchId: batch.Batch_ID });
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!r.ok) {
      body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>';
      return;
    }
    const roster = (r.data && r.data.roster) || [];
    if (!roster.length) {
      body.innerHTML = empty('No active students assigned to this batch yet.');
      return;
    }

    body.innerHTML =
      '<div class="gpn-between gpn-mb">' +
        '<div><strong>' + roster.length + '</strong> student(s) in ' + esc(batch.Batch_Name) +
          (batch.Tagline ? '<div style="font-size:0.82rem;color:#38BDF8;font-weight:700">' + esc(batch.Tagline) + '</div>' : '') +
        '</div>' +
        (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="btnRemBulk">Remove Selected</button>' : '') +
      '</div>' +
      '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr>' +
        (isAdmin ? '<th><input type="checkbox" id="rosAll"></th>' : '') +
        '<th>Student ID</th><th>Name</th><th>Class</th><th>Joined</th></tr></thead><tbody>' +
        roster.map((s) =>
          '<tr>' + (isAdmin ? '<td><input type="checkbox" class="rosChk" value="' + esc(s.Student_ID) + '"></td>' : '') +
          '<td><strong>' + esc(s.Student_ID) + '</strong></td><td>' + esc(s.Student_Name) + '</td><td>' + esc(s.Class || '-') + '</td><td>' + esc(s.Joined_On || '-') + '</td></tr>'
        ).join('') +
      '</tbody></table></div>';

    if (isAdmin) {
      body.querySelector('#rosAll').addEventListener('change', (e) => {
        body.querySelectorAll('.rosChk').forEach((c) => { c.checked = e.target.checked; });
      });
      body.querySelector('#btnRemBulk').addEventListener('click', async () => {
        const ids = Array.from(body.querySelectorAll('.rosChk:checked')).map((c) => c.value);
        if (!ids.length) { toast('Select at least one student to remove.', 'warn'); return; }
        const rr = await GPN.api('offline.batches.bulkRemoveMembers', { batchId: batch.Batch_ID, studentIds: ids });
        if (rr.ok) {
          toast('Removed ' + rr.data.removedCount + ' student(s) from batch.', 'ok');
          closeModal(true);
          if (onChanged) onChanged();
        } else {
          toast(rr.error || 'Remove failed.', 'err');
        }
      });
    }
  }

  async function openBulkAssignModal(batch, onChanged) {
    openModal('➕ Bulk Assign — ' + batch.Batch_Name, loading('Loading offline-eligible students...'), { size: 'md' });
    const allStu = await loadActiveOfflineStudents();
    const body = document.getElementById('gpnModalBody');
    if (!body) return;

    body.innerHTML =
      (batch.Tagline ? '<div style="margin-bottom:8px;font-weight:700;color:#38BDF8;font-size:0.86rem">✦ ' + esc(batch.Tagline) + '</div>' : '') +
      '<div class="gpn-filter-bar gpn-mb">' +
        '<input class="gpn-input" id="baSearch" placeholder="Search name or ID..." style="max-width:190px">' +
        '<select class="gpn-select" id="baClass" style="max-width:140px">' + classOptionsHtml(batch.Class || 'ALL', { includeAll: true }) + '</select>' +
        '<label class="gpn-flex" style="font-size:0.8rem"><input type="checkbox" id="baReplace"> Replace old batch</label>' +
      '</div>' +
      '<div id="baListWrap" style="max-height:300px;overflow:auto"></div>' +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mt" id="btnRunBa">Assign Selected Students</button>';

    const chosen = new Set();
    function drawList() {
      const q = body.querySelector('#baSearch').value.toLowerCase().trim();
      const cls = body.querySelector('#baClass').value;
      const list = allStu.filter((s) => {
        if (cls !== 'ALL' && String(s.Class) !== cls) return false;
        if (q && !(s.Student_ID + ' ' + s.Student_Name).toLowerCase().includes(q)) return false;
        return true;
      });
      const wrap = body.querySelector('#baListWrap');
      if (!list.length) {
        wrap.innerHTML = empty('No matching OFFLINE / BOTH students.');
        return;
      }

      wrap.innerHTML =
        '<table class="gpn-table"><thead><tr><th style="width:40px">Pick</th><th>Student</th><th>Current Batch</th></tr></thead><tbody>' +
        list.map((s) =>
          '<tr><td><input type="checkbox" class="baChk" value="' + esc(s.Student_ID) + '"' + (chosen.has(s.Student_ID) ? ' checked' : '') + '></td>' +
          '<td><strong>' + esc(s.Student_Name) + '</strong><div class="gpn-muted" style="font-size:0.75rem">' + esc(s.Student_ID) + ' • ' + esc(s.Class) + ' • ' + esc(s.Mode) + '</div></td>' +
          '<td class="gpn-muted" style="font-size:0.8rem">' + esc(s.Batch_Name || 'None') + '</td></tr>'
        ).join('') +
        '</tbody></table>';

      wrap.querySelectorAll('.baChk').forEach((c) => {
        c.addEventListener('change', () => {
          if (c.checked) chosen.add(c.value); else chosen.delete(c.value);
        });
      });
    }

    body.querySelector('#baSearch').addEventListener('input', drawList);
    body.querySelector('#baClass').addEventListener('change', drawList);
    drawList();

    body.querySelector('#btnRunBa').addEventListener('click', async () => {
      const ids = Array.from(chosen);
      if (!ids.length) { toast('Select at least one student.', 'warn'); return; }
      const btn = body.querySelector('#btnRunBa');
      btn.disabled = true;
      const ar = await GPN.api('offline.batches.assign', {
        batchId: batch.Batch_ID,
        studentIds: ids,
        replaceExisting: body.querySelector('#baReplace').checked
      });
      btn.disabled = false;
      if (ar.ok) {
        toast('Assigned ' + ar.data.assigned + ' student(s) (skipped ' + ar.data.skipped + ' duplicate).', 'ok');
        closeModal(true);
        if (onChanged) onChanged();
      } else {
        toast(ar.error || 'Assign failed.', 'err');
      }
    });
  }

  /* ==========================================================================
   * TAB 2: DAILY ATTENDANCE (IST DEFAULT-PRESENT + DELETE DATE+BATCH) & LEAVES
   * ========================================================================== */
  async function renderAttendanceTab(el, isAdmin) {
    el.innerHTML = skeletonCards(2);
    const [bRes, lvRes] = await Promise.all([
      GPN.api('offline.batches.list', { status: 'ACTIVE' }),
      GPN.api('offline.leaves.list', { status: 'ALL' })
    ]);
    const batches = (bRes.ok && bRes.data && bRes.data.batches) || [];
    const leaves = (lvRes.ok && lvRes.data && lvRes.data.leaves) || [];

    el.innerHTML =
      '<div class="gpn-card gpn-mb">' +
        '<div class="gpn-card-header"><h3 class="gpn-card-title">✅ Daily Attendance Marker (IST)</h3><span class="gpn-badge gpn-badge-info">Default-Present 1-Tap</span></div>' +
        '<div class="gpn-filter-bar gpn-mb">' +
          '<select class="gpn-select" id="attBatch" style="max-width:280px">' +
            (batches.length ? batches.map((b) => '<option value="' + esc(b.Batch_ID) + '">' + esc(b.Batch_Name) + (b.Tagline ? ' — ' + esc(b.Tagline) : '') + ' (' + esc(b.Class) + ')</option>').join('') : '<option value="">No active batches</option>') +
          '</select>' +
          '<input class="gpn-input" id="attDate" value="' + esc(todayISTStr()) + '" placeholder="dd-MMM-yyyy" style="max-width:150px">' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnLoadAtt">Load Roster</button>' +
          '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="btnDelAtt">🗑 Delete Date+Batch</button>' +
        '</div>' +
        '<div id="attWorkWrap">' + empty('Choose a batch & date, then click "Load Roster".') + '</div>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<div class="gpn-card-header"><h3 class="gpn-card-title">📨 Student / Parent Leave Notices (' + leaves.length + ')</h3></div>' +
        '<div class="gpn-table-wrap">' +
          (leaves.length
            ? '<table class="gpn-table"><thead><tr><th>Leave ID</th><th>Student</th><th>Dates</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
              leaves.slice(0, 50).map((lv) =>
                '<tr><td><strong>' + esc(lv.Leave_ID) + '</strong></td>' +
                '<td><strong>' + esc(lv.Student_Name) + '</strong><div class="gpn-muted" style="font-size:0.75rem">' + esc(lv.Student_ID) + ' • ' + esc(lv.Class) + '</div></td>' +
                '<td style="white-space:nowrap">' + esc(lv.From_Date) + (lv.To_Date && lv.To_Date !== lv.From_Date ? ' → ' + esc(lv.To_Date) : '') + '</td>' +
                '<td>' + esc(lv.Reason) + '</td>' +
                '<td>' + statusBadge(lv.Status) + '</td>' +
                '<td><div class="gpn-flex">' +
                  (String(lv.Status).toUpperCase() === 'PENDING' ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnAckLv" data-id="' + esc(lv.Leave_ID) + '">✓ Ack</button>' : '') +
                  (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelLv" data-id="' + esc(lv.Leave_ID) + '">🗑</button>' : '') +
                '</div></td></tr>'
              ).join('') +
              '</tbody></table>'
            : empty('No leave requests submitted yet.')) +
        '</div>' +
      '</div>';

    async function loadRosterForAttendance() {
      const bid = el.querySelector('#attBatch').value;
      const dt = el.querySelector('#attDate').value.trim() || todayISTStr();
      const wrap = el.querySelector('#attWorkWrap');
      if (!bid) { toast('Create an active batch first.', 'warn'); return; }
      wrap.innerHTML = loading('Loading batch roster & existing attendance...');

      const [rRes, aRes] = await Promise.all([
        GPN.api('offline.batches.roster', { batchId: bid }),
        GPN.api('offline.attendance.list', { batchId: bid, date: dt })
      ]);
      const roster = (rRes.ok && rRes.data && rRes.data.roster) || [];
      const existing = (aRes.ok && aRes.data && aRes.data.attendance) || [];
      const exMap = {};
      existing.forEach((a) => { exMap[a.Student_ID] = a; });

      if (!roster.length) {
        wrap.innerHTML = empty('This batch has no assigned students yet.');
        return;
      }

      const states = {};
      roster.forEach((s) => {
        const ex = exMap[s.Student_ID];
        states[s.Student_ID] = { status: ex ? ex.Status : 'PRESENT', remarks: ex ? (ex.Remarks || '') : '' };
      });

      const cycle = ['PRESENT', 'ABSENT', 'LATE', 'LEAVE'];
      const btnCls = { PRESENT: 'gpn-btn-ok', ABSENT: 'gpn-btn-danger', LATE: 'gpn-btn-warn', LEAVE: 'gpn-btn-primary' };

      function drawAttList() {
        wrap.innerHTML =
          (existing.length ? '<div class="gpn-alert">Showing saved attendance for <strong>' + esc(dt) + '</strong> (' + existing.length + ' entries). Tap any status pill to edit.</div>' : '') +
          '<div class="gpn-grid gpn-grid-2">' +
          roster.map((s) => {
            const st = states[s.Student_ID];
            return (
              '<div class="gpn-card" style="padding:10px 12px;margin:0">' +
                '<div class="gpn-between">' +
                  '<div><strong>' + esc(s.Student_Name) + '</strong> <span class="gpn-muted">(' + esc(s.Student_ID) + ')</span></div>' +
                  '<button type="button" class="gpn-btn gpn-btn-sm ' + (btnCls[st.status] || 'gpn-btn-ok') + ' btnAttTog" data-sid="' + esc(s.Student_ID) + '">' + esc(st.status) + '</button>' +
                '</div>' +
                '<input class="gpn-input attRemInp gpn-mt-sm" data-sid="' + esc(s.Student_ID) + '" value="' + esc(st.remarks) + '" placeholder="Optional remark" style="padding:6px 8px;min-height:34px;font-size:0.82rem">' +
              '</div>'
            );
          }).join('') +
          '</div>' +
          '<div class="gpn-flex gpn-mt">' +
            '<button type="button" class="gpn-btn gpn-btn-gold" id="btnSaveAtt">💾 Save Attendance (' + roster.length + ')</button>' +
          '</div>';

        wrap.querySelectorAll('.btnAttTog').forEach((b) => {
          b.addEventListener('click', () => {
            const sid = b.dataset.sid;
            const idx = cycle.indexOf(states[sid].status);
            states[sid].status = cycle[(idx + 1) % cycle.length];
            drawAttList();
          });
        });
        wrap.querySelectorAll('.attRemInp').forEach((inp) => {
          inp.addEventListener('input', () => { states[inp.dataset.sid].remarks = inp.value; });
        });
        wrap.querySelector('#btnSaveAtt').addEventListener('click', async () => {
          const entries = roster.map((s) => ({
            studentId: s.Student_ID,
            status: states[s.Student_ID].status,
            remarks: states[s.Student_ID].remarks
          }));
          const btn = wrap.querySelector('#btnSaveAtt');
          btn.disabled = true;
          const r = await GPN.api('offline.attendance.mark', { batchId: bid, date: dt, entries });
          btn.disabled = false;
          if (!r.ok) { toast(r.error || 'Save failed.', 'err'); return; }
          const pCnt = entries.filter((x) => x.status === 'PRESENT').length;
          const aCnt = entries.filter((x) => x.status === 'ABSENT').length;
          wrap.innerHTML =
            '<div class="gpn-alert gpn-alert-ok">' +
              '<strong>✅ Attendance Saved for ' + esc(r.data.date) + '</strong> — Present: ' + pCnt + ' • Absent: ' + aCnt + ' • Other: ' + (entries.length - pCnt - aCnt) +
              '<div class="gpn-flex gpn-mt-sm">' +
                '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnReEditAtt">✏ Edit Attendance</button>' +
                '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="btnPostDelAtt">🗑 Delete Attendance (Date + Batch)</button>' +
              '</div>' +
            '</div>';
          wrap.querySelector('#btnReEditAtt').addEventListener('click', loadRosterForAttendance);
          wrap.querySelector('#btnPostDelAtt').addEventListener('click', () => deleteAtt(bid, dt));
        });
      }
      drawAttList();
    }

    async function deleteAtt(bid, dt) {
      if (!bid || !dt) { toast('Select a batch and date first.', 'warn'); return; }
      const ok = await confirmDialog('Delete Attendance Record?', 'Delete all saved attendance entries for batch ' + bid + ' on ' + dt + '?', { danger: true, okText: 'Delete Record' });
      if (!ok) return;
      const r = await GPN.api('offline.attendance.delete', { batchId: bid, date: dt });
      if (r.ok) {
        toast('Deleted ' + r.data.deleted + ' attendance row(s).', 'ok');
        el.querySelector('#attWorkWrap').innerHTML = empty('Attendance deleted for ' + dt + '.');
      } else {
        toast(r.error || 'Delete failed.', 'err');
      }
    }

    el.querySelector('#btnLoadAtt').addEventListener('click', loadRosterForAttendance);
    el.querySelector('#btnDelAtt').addEventListener('click', () => deleteAtt(el.querySelector('#attBatch').value, el.querySelector('#attDate').value.trim()));

    el.querySelectorAll('.btnAckLv').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('offline.leaves.acknowledge', { leaveId: b.dataset.id });
        if (r.ok) { toast('Leave acknowledged.', 'ok'); renderAttendanceTab(el, isAdmin); }
        else toast(r.error || 'Failed.', 'err');
      });
    });
    el.querySelectorAll('.btnDelLv').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Leave Request?', 'Delete ' + b.dataset.id + '?', { danger: true });
        if (!ok) return;
        const r = await GPN.api('offline.leaves.delete', { leaveId: b.dataset.id });
        if (r.ok) { toast('Leave deleted.', 'ok'); renderAttendanceTab(el, isAdmin); }
        else toast(r.error || 'Delete failed.', 'err');
      });
    });
  }

  /* ==========================================================================
   * TAB 3: OFFLINE MONTHLY 5-TEST ENGINE (4 MINOR + 1 MAJOR, BULK SCORES)
   * ========================================================================== */
  async function renderOfflineTestsTab(el, isAdmin) {
    el.innerHTML = skeletonCards(3);
    const [bRes, tRes] = await Promise.all([
      GPN.api('offline.batches.list', { status: 'ACTIVE' }),
      GPN.api('offline.tests.list', {})
    ]);
    const batches = (bRes.ok && bRes.data && bRes.data.batches) || [];
    const tests = (tRes.ok && tRes.data && tRes.data.tests) || [];
    const bMap = {};
    batches.forEach((b) => { bMap[b.Batch_ID] = b.Batch_Name + (b.Tagline ? ' — ' + b.Tagline : ''); });

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">📝 Offline Monthly 5-Test Engine (' + tests.length + ')</h3>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewOffTest">+ Create Test Slot</button>' +
        '</div>' +
        '<p class="gpn-muted" style="margin-top:0">4 Minor Tests (Slots 1–4) + 1 Major Test (Slot 5). Feeds Board 1 Offline Center Leaderboard automatically.</p>' +
        (tests.length
          ? '<div class="gpn-grid gpn-grid-2">' +
            tests.map((t) =>
              '<div class="gpn-card" style="padding:13px;margin:0">' +
                '<div class="gpn-between" style="align-items:flex-start">' +
                  '<div>' +
                    '<div style="font-weight:800;color:#FFF">' + esc(t.Title) + ' <span class="gpn-badge gpn-badge-gold">' + esc(t.Test_ID) + '</span></div>' +
                    '<div class="gpn-muted" style="font-size:0.8rem">' + esc(t.Class) + ' • ' + esc(t.Subject || 'All') + ' • ' + esc(t.Month_Label) + ' (Slot ' + esc(t.Slot_Number) + ')</div>' +
                  '</div>' +
                  '<div style="text-align:right">' + statusBadge(t.Test_Type) + ' ' + statusBadge(t.Status) + '</div>' +
                '</div>' +
                '<div class="gpn-muted" style="font-size:0.82rem;margin:6px 0">🗓 ' + esc(t.Test_Date) + ' • Max: <strong>' + esc(t.Max_Marks) + '</strong> • Batch: ' + esc(bMap[t.Batch_ID] || t.Batch_Name || t.Batch_ID || 'Class-Wide') + ' • Scores: <strong>' + esc(t.Score_Count || 0) + '</strong></div>' +
                '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
                  '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm btnEnterSc" data-id="' + esc(t.Test_ID) + '">✍ Enter / Edit Scores</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdSlot" data-id="' + esc(t.Test_ID) + '">✏ Edit</button>' +
                  (String(t.Status).toUpperCase() !== 'CARRIED_FORWARD'
                    ? '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-sm btnSkipSlot" data-id="' + esc(t.Test_ID) + '">⏭ Skip / Carry Fwd</button>'
                    : '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnRestoreSlot" data-id="' + esc(t.Test_ID) + '">♻ Restore Active</button>') +
                  (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelSlot" data-id="' + esc(t.Test_ID) + '">🗑</button>' : '') +
                '</div>' +
              '</div>'
            ).join('') +
            '</div>'
          : empty('No offline monthly test slots created yet.')) +
      '</div>';

    el.querySelector('#btnNewOffTest').addEventListener('click', () => openOfflineTestModal(null, batches, () => renderOfflineTestsTab(el, isAdmin)));
    el.querySelectorAll('.btnEdSlot').forEach((b) => {
      b.addEventListener('click', () => {
        const t = tests.find((x) => x.Test_ID === b.dataset.id);
        if (t) openOfflineTestModal(t, batches, () => renderOfflineTestsTab(el, isAdmin));
      });
    });
    el.querySelectorAll('.btnSkipSlot').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('offline.tests.update', { testId: b.dataset.id, patch: { Status: 'CARRIED_FORWARD' } });
        if (r.ok) { toast('Slot marked CARRIED_FORWARD.', 'ok'); renderOfflineTestsTab(el, isAdmin); }
        else toast(r.error || 'Failed.', 'err');
      });
    });
    el.querySelectorAll('.btnRestoreSlot').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('offline.tests.update', { testId: b.dataset.id, patch: { Status: 'ACTIVE' } });
        if (r.ok) { toast('Slot restored to ACTIVE.', 'ok'); renderOfflineTestsTab(el, isAdmin); }
        else toast(r.error || 'Failed.', 'err');
      });
    });
    el.querySelectorAll('.btnDelSlot').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Offline Test Slot?', 'Deletes test ' + b.dataset.id + ' AND all its saved scores, then refreshes Board 1 leaderboard.', { requireText: 'DELETE', danger: true });
        if (!ok) return;
        const r = await GPN.api('offline.tests.delete', { testId: b.dataset.id });
        if (r.ok) { toast('Deleted test slot & ' + r.data.deletedScores + ' score(s).', 'ok'); renderOfflineTestsTab(el, isAdmin); }
        else toast(r.error || 'Delete failed.', 'err');
      });
    });
    el.querySelectorAll('.btnEnterSc').forEach((b) => {
      b.addEventListener('click', () => {
        const t = tests.find((x) => x.Test_ID === b.dataset.id);
        if (t) openOfflineScoresModal(t, () => renderOfflineTestsTab(el, isAdmin));
      });
    });
  }

  function openOfflineTestModal(test, batches, onSaved) {
    const isEdit = Boolean(test);
    const t = test || {};
    const curMonth = todayISTStr().slice(3).replace('-', ' ');
    openModal(
      isEdit ? 'Edit Offline Test — ' + t.Test_ID : 'Create Offline Monthly Test Slot',
      '<form id="frmOffT">' +
        '<div class="gpn-field"><label>Test Title *</label><input class="gpn-input" id="otTitle" value="' + esc(t.Title || '') + '" placeholder="e.g. Dec Minor Test 1 — Quadratic Equations" required></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Class (Locked) *</label><select class="gpn-select" id="otCls">' + classOptionsHtml(t.Class || 'Class 10') + '</select></div>' +
          '<div class="gpn-field"><label>Batch (Optional)</label><select class="gpn-select" id="otBat"><option value="">-- Class-Wide --</option>' +
            batches.map((b) => '<option value="' + esc(b.Batch_ID) + '"' + (t.Batch_ID === b.Batch_ID ? ' selected' : '') + '>' + esc(b.Batch_Name) + (b.Tagline ? ' — ' + esc(b.Tagline) : '') + ' (' + esc(b.Class) + ')</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Slot Number (1–4 Minor, 5 Major)</label><select class="gpn-select" id="otSlot">' +
            [1, 2, 3, 4, 5].map((n) => '<option value="' + n + '"' + (Number(t.Slot_Number || 1) === n ? ' selected' : '') + '>Slot ' + n + (n === 5 ? ' (Major)' : ' (Minor)') + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Test Type</label><select class="gpn-select" id="otType">' +
            '<option value="MINOR"' + ((t.Test_Type || 'MINOR') === 'MINOR' ? ' selected' : '') + '>MINOR</option>' +
            '<option value="MAJOR"' + (t.Test_Type === 'MAJOR' ? ' selected' : '') + '>MAJOR</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Subject</label><input class="gpn-input" id="otSub" value="' + esc(t.Subject || 'Maths') + '"></div>' +
          '<div class="gpn-field"><label>Max Marks *</label><input class="gpn-input" type="number" min="1" id="otMax" value="' + esc(t.Max_Marks || 20) + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Test Date (dd-MMM-yyyy)</label><input class="gpn-input" id="otDate" value="' + esc(t.Test_Date || todayISTStr()) + '"></div>' +
          '<div class="gpn-field"><label>Month Label</label><input class="gpn-input" id="otMonth" value="' + esc(t.Month_Label || curMonth) + '" placeholder="Dec 2026"></div>' +
        '</div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt" id="btnSaveOffT">Save Test Slot</button>' +
      '</form>',
      { size: 'md' }
    );

    document.getElementById('otSlot').addEventListener('change', (e) => {
      document.getElementById('otType').value = Number(e.target.value) === 5 ? 'MAJOR' : 'MINOR';
    });

    document.getElementById('frmOffT').addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {
        Title: document.getElementById('otTitle').value.trim(),
        Class: document.getElementById('otCls').value,
        Batch_ID: document.getElementById('otBat').value,
        Slot_Number: Number(document.getElementById('otSlot').value),
        Test_Type: document.getElementById('otType').value,
        Subject: document.getElementById('otSub').value.trim(),
        Max_Marks: Number(document.getElementById('otMax').value),
        Test_Date: document.getElementById('otDate').value.trim(),
        Month_Label: document.getElementById('otMonth').value.trim()
      };
      const btn = document.getElementById('btnSaveOffT');
      btn.disabled = true;
      const r = isEdit
        ? await GPN.api('offline.tests.update', { testId: t.Test_ID, patch: data })
        : await GPN.api('offline.tests.create', data);
      btn.disabled = false;
      if (r.ok) { closeModal(true); toast('Offline test saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  async function openOfflineScoresModal(test, onSaved) {
    openModal('✍ Scores — ' + test.Title + ' (Max ' + test.Max_Marks + ')', loading('Loading roster & saved scores...'), { size: 'lg' });
    const [scRes, stuRes] = await Promise.all([
      GPN.api('offline.scores.list', { testId: test.Test_ID }),
      test.Batch_ID
        ? GPN.api('offline.batches.roster', { batchId: test.Batch_ID })
        : GPN.api('master.students.list', { status: 'ACTIVE', className: test.Class })
    ]);
    const body = document.getElementById('gpnModalBody');
    if (!body) return;

    const saved = (scRes.ok && scRes.data && scRes.data.scores) || [];
    const roster = test.Batch_ID
      ? ((stuRes.ok && stuRes.data && stuRes.data.roster) || [])
      : ((stuRes.ok && stuRes.data && stuRes.data.students) || []).filter((s) => isOfflineEligibleMode(s.Mode || s.mode));
    const scBySid = {};
    saved.forEach((s) => { scBySid[s.Student_ID] = s; });

    body.innerHTML =
      '<div class="gpn-alert">Default Max Marks: <strong>' + esc(test.Max_Marks) + '</strong>. Fill the roster below OR paste 3-value bulk lines (<code>Student_ID, Obtained, Total</code>).</div>' +

      (roster.length
        ? '<div class="gpn-table-wrap gpn-mb"><table class="gpn-table"><thead><tr><th>Student</th><th>Obtained</th><th>Total</th><th>Absent</th><th>Remark</th><th>Del</th></tr></thead><tbody>' +
          roster.map((st) => {
            const ex = scBySid[st.Student_ID];
            const isAbs = ex && String(ex.Absent_Flag).toUpperCase() === 'TRUE';
            return (
              '<tr data-sid="' + esc(st.Student_ID) + '">' +
                '<td><strong>' + esc(st.Student_Name) + '</strong><div class="gpn-muted" style="font-size:0.74rem">' + esc(st.Student_ID) + '</div></td>' +
                '<td><input class="gpn-input scObt" type="number" step="0.5" min="0" value="' + esc(ex ? ex.Marks_Obtained : '') + '" style="width:78px;padding:5px"></td>' +
                '<td><input class="gpn-input scTot" type="number" step="0.5" min="1" value="' + esc(ex ? ex.Max_Marks : test.Max_Marks) + '" style="width:78px;padding:5px"></td>' +
                '<td><input type="checkbox" class="scAbs"' + (isAbs ? ' checked' : '') + '></td>' +
                '<td><input class="gpn-input scRem" value="' + esc(ex ? (ex.Remarks || '') : '') + '" style="min-width:110px;padding:5px"></td>' +
                '<td>' + (ex ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelOneSc" data-scid="' + esc(ex.Score_ID) + '">🗑</button>' : '<span class="gpn-muted">—</span>') + '</td>' +
              '</tr>'
            );
          }).join('') +
          '</tbody></table></div>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-mb" id="btnSaveRosterSc">💾 Save Roster Scores</button>'
        : empty('No eligible students found in this batch/class. Use Bulk Paste below if needed.')) +

      '<details class="gpn-mt-sm"><summary style="cursor:pointer;font-weight:700;color:var(--gpn-cyan)">📋 Quick 3-Value Bulk Paste (Student_ID, Obtained, Total)</summary>' +
        '<textarea class="gpn-textarea gpn-mt-sm" id="scBulkPaste" rows="4" placeholder="S0001, 18, 20&#10;S0002, 15.5, 20"></textarea>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm gpn-mt-sm" id="btnSavePasteSc">Save Pasted Scores</button>' +
      '</details>';

    const btnRoster = body.querySelector('#btnSaveRosterSc');
    if (btnRoster) {
      btnRoster.addEventListener('click', async () => {
        const entries = [];
        body.querySelectorAll('tr[data-sid]').forEach((tr) => {
          const obt = tr.querySelector('.scObt').value;
          const abs = tr.querySelector('.scAbs').checked;
          if (obt === '' && !abs) return;
          entries.push({
            studentId: tr.dataset.sid,
            obtained: abs ? 0 : Number(obt),
            total: Number(tr.querySelector('.scTot').value || test.Max_Marks),
            absent: abs,
            remarks: tr.querySelector('.scRem').value.trim()
          });
        });
        if (!entries.length) { toast('Enter marks (or Absent) for at least one student.', 'warn'); return; }
        btnRoster.disabled = true;
        const r = await GPN.api('offline.scores.saveBulk', { testId: test.Test_ID, scores: entries });
        btnRoster.disabled = false;
        if (r.ok) {
          toast('Saved ' + (r.data.inserted + r.data.updated) + ' score(s).', 'ok');
          closeModal(true);
          if (onSaved) onSaved();
        } else {
          toast(r.error || 'Save failed.', 'err');
        }
      });
    }

    body.querySelector('#btnSavePasteSc').addEventListener('click', async () => {
      const lines = body.querySelector('#scBulkPaste').value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const scores = lines.map((ln) => {
        const p = ln.split(/[\t,]+/).map((x) => x.trim());
        return { studentId: p[0], obtained: p[1], total: p[2] || test.Max_Marks };
      }).filter((x) => x.studentId && x.obtained !== undefined);
      if (!scores.length) { toast('Paste valid Student_ID, Obtained, Total rows.', 'warn'); return; }
      const r = await GPN.api('offline.scores.saveBulk', { testId: test.Test_ID, scores });
      if (r.ok) {
        const inv = (r.data.invalidIds && r.data.invalidIds.length) ? ' (Ignored unknown IDs: ' + r.data.invalidIds.join(', ') + ')' : '';
        toast('Saved ' + (r.data.inserted + r.data.updated) + ' pasted score(s)' + inv, 'ok');
        closeModal(true);
        if (onSaved) onSaved();
      } else {
        toast(r.error || 'Save failed.', 'err');
      }
    });

    body.querySelectorAll('.btnDelOneSc').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Score?', 'Remove score ' + b.dataset.scid + '?', { danger: true });
        if (!ok) return;
        const r = await GPN.api('offline.scores.delete', { scoreId: b.dataset.scid });
        if (r.ok) { toast('Score deleted.', 'ok'); openOfflineScoresModal(test, onSaved); }
        else toast(r.error || 'Delete failed.', 'err');
      });
    });
  }

  /* ==========================================================================
   * TAB 4: BADGES & REMARKS CRUD + BOARD 1 PURE-MARK OFFLINE LEADERBOARD
   * ========================================================================== */
  async function renderBadgesAndBoardTab(el) {
    el.innerHTML =
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
        '<div class="gpn-card-header"><h3 class="gpn-card-title">🏆 Board 1 — Offline Center Leaderboard (Pure Marks)</h3></div>' +
        '<div class="gpn-filter-bar gpn-mb">' +
          '<select class="gpn-select" id="lbOffView" style="max-width:160px"><option value="CURRENT_TEST">Current Test</option><option value="MONTHLY">Monthly Avg</option><option value="GROSS">Gross Session</option><option value="CLASS_WISE">Class-Wise</option></select>' +
          '<select class="gpn-select" id="lbOffCls" style="max-width:140px">' + classOptionsHtml('ALL', { includeAll: true }) + '</select>' +
          '<select class="gpn-select" id="lbOffType" style="max-width:130px"><option value="ALL">Minor &amp; Major</option><option value="MINOR">Minor Only</option><option value="MAJOR">Major Only</option></select>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnLbOffLoad">Refresh Board</button>' +
        '</div>' +
        '<div id="lbOffWrap">' + loading('Loading Offline Center Board...') + '</div>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<div class="gpn-card-header"><h3 class="gpn-card-title">🎖️ Faculty Badges &amp; Remarks</h3>' +
        '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewBadge">+ Award Badge / Remark</button></div>' +
        '<div id="bdgWrap">' + loading('Loading badges...') + '</div>' +
      '</div>';

    async function loadBoard() {
      const wrap = el.querySelector('#lbOffWrap');
      const r = await GPN.api('offline.leaderboard', {
        view: el.querySelector('#lbOffView').value,
        className: el.querySelector('#lbOffCls').value,
        testType: el.querySelector('#lbOffType').value
      });
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const rows = (r.data && r.data.leaderboard) || [];
      if (!rows.length) { wrap.innerHTML = empty((r.data && r.data.emptyMessage) || 'Upcoming Test Results'); return; }

      wrap.innerHTML =
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Rank</th><th>Student</th><th>Class / Batch</th><th>Tests</th><th>Avg %</th><th>Auto-Badges</th></tr></thead><tbody>' +
        rows.map((x) =>
          '<tr><td><span class="gpn-badge gpn-badge-gold">Rank ' + esc(x.Rank) + '</span></td>' +
          '<td><strong>' + esc(x.Student_Name) + '</strong> <span class="gpn-muted">(' + esc(x.Student_ID) + ')</span></td>' +
          '<td>' + esc(x.Class) + (x.Batch_Name ? ' • ' + esc(x.Batch_Name) : '') + '</td>' +
          '<td>' + esc(x.Tests_Count) + '</td>' +
          '<td><strong style="color:var(--gpn-gold)">' + esc(x.Avg_Percentage) + '%</strong></td>' +
          '<td>' + (x.Auto_Badges || []).map((b) => '<span class="gpn-badge gpn-badge-info" style="margin:2px">' + esc(b) + '</span>').join('') + '</td></tr>'
        ).join('') +
        '</tbody></table></div>';
    }

    async function loadBadges() {
      const wrap = el.querySelector('#bdgWrap');
      const r = await GPN.api('offline.badges.list', {});
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const list = (r.data && r.data.badges) || [];
      if (!list.length) { wrap.innerHTML = empty('No badges or remarks awarded yet.'); return; }

      wrap.innerHTML =
        '<div class="gpn-grid gpn-grid-2">' +
        list.slice(0, 60).map((b) =>
          '<div class="gpn-card" style="padding:12px;margin:0">' +
            '<div class="gpn-between"><div><strong>' + esc(b.Title) + '</strong> ' + statusBadge(b.Type) + '</div><span class="gpn-muted" style="font-size:0.76rem">' + esc(b.Student_Name ? (b.Student_Name + ' (' + b.Student_ID + ')') : b.Student_ID) + '</span></div>' +
            '<p style="margin:6px 0;font-size:0.85rem">' + esc(b.Message || '-') + '</p>' +
            '<div class="gpn-between"><span class="gpn-muted" style="font-size:0.75rem">' + esc(b.Awarded_By) + ' • ' + esc(b.Awarded_At) + '</span>' +
              '<div class="gpn-flex">' +
                '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdBdg" data-id="' + esc(b.Entry_ID) + '">Edit</button>' +
                '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelBdg" data-id="' + esc(b.Entry_ID) + '">🗑</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        ).join('') +
        '</div>';

      wrap.querySelectorAll('.btnEdBdg').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = list.find((x) => x.Entry_ID === btn.dataset.id);
          if (item) openBadgeModal(item, loadBadges);
        });
      });
      wrap.querySelectorAll('.btnDelBdg').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Badge / Remark?', 'Delete entry ' + btn.dataset.id + '?', { danger: true });
          if (!ok) return;
          const dr = await GPN.api('offline.badges.delete', { entryId: btn.dataset.id });
          if (dr.ok) { toast('Deleted.', 'ok'); loadBadges(); }
          else toast(dr.error || 'Delete failed.', 'err');
        });
      });
    }

    el.querySelector('#btnLbOffLoad').addEventListener('click', loadBoard);
    el.querySelector('#btnNewBadge').addEventListener('click', () => openBadgeModal(null, loadBadges));
    loadBoard();
    loadBadges();
  }

  async function openBadgeModal(item, onSaved) {
    const isEdit = Boolean(item);
    const b = item || {};
    let stuHtml = '';
    if (!isEdit) {
      openModal('Award Badge / Remark', loading('Loading active students...'), { size: 'sm' });
      const stuList = await loadActiveOfflineStudents();
      stuHtml = stuList.length
        ? '<div class="gpn-field"><label>Student *</label><select class="gpn-select" id="bgSid" required>' +
            stuList.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ' • ' + esc(s.Class) + ')</option>').join('') +
          '</select></div>'
        : '<div class="gpn-field"><label>Student ID *</label><input class="gpn-input" id="bgSid" placeholder="S0001" required></div>';
    } else {
      openModal('Edit Badge / Remark — ' + b.Entry_ID, '', { size: 'sm' });
    }

    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    body.innerHTML =
      '<form id="frmBdg">' +
        stuHtml +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Type</label><select class="gpn-select" id="bgType">' +
            ['BADGE', 'REMARK', 'REWARD'].map((tp) => '<option value="' + tp + '"' + ((b.Type || 'BADGE') === tp ? ' selected' : '') + '>' + tp + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Title *</label><input class="gpn-input" id="bgTitle" value="' + esc(b.Title || '') + '" placeholder="Star Performer" required></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Message</label><textarea class="gpn-textarea" id="bgMsg" rows="3">' + esc(b.Message || '') + '</textarea></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt" id="btnSaveBdg">Save</button>' +
      '</form>';

    document.getElementById('frmBdg').addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {
        Type: document.getElementById('bgType').value,
        Title: document.getElementById('bgTitle').value.trim(),
        Message: document.getElementById('bgMsg').value.trim()
      };
      const btn = document.getElementById('btnSaveBdg');
      btn.disabled = true;
      let r;
      if (isEdit) {
        r = await GPN.api('offline.badges.update', { entryId: b.Entry_ID, patch: data });
      } else {
        data.Student_ID = document.getElementById('bgSid').value.trim().toUpperCase();
        r = await GPN.api('offline.badges.add', data);
      }
      btn.disabled = false;
      if (r.ok) { closeModal(true); toast('Saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 5: PUBLIC R2 STUDY FILES + VIEW VS. DOWNLOAD TRACKING (file_views)
   * ========================================================================== */
  async function renderStudyFilesTab(el, isAdmin) {
    el.innerHTML = skeletonCards(2);
    const r = await GPN.api('offline.files.list', {});
    const list = (r.ok && r.data && r.data.files) || [];

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">📚 GPN Public Study Files (' + list.length + ')</h3>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddFile">+ Add Study File</button>' +
        '</div>' +
        '<p class="gpn-muted" style="margin-top:0">Public R2 files open via <code>files.guidedpathnoida.in</code> and force-download via <code>download.guidedpathnoida.in</code>. Tap <strong>Stats</strong> to inspect student View vs. Download engagement.</p>' +
        '<div class="gpn-table-wrap">' +
          (list.length
            ? '<table class="gpn-table"><thead><tr><th>ID</th><th>Title &amp; Subject</th><th>Class / Category</th><th>R2 Path &amp; Links</th><th>Student Tracking</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
              list.map((f) =>
                '<tr><td><strong>' + esc(f.File_ID) + '</strong></td>' +
                '<td><strong>' + esc(f.Title) + '</strong><div class="gpn-muted" style="font-size:0.75rem">' + esc(f.Subject || '') + '</div></td>' +
                '<td>' + esc(f.Class || 'All Classes') + ' • ' + esc(f.Category) + '</td>' +
                '<td><code style="font-size:0.78rem">' + esc(f.R2_Path) + '</code>' +
                  '<div class="gpn-flex gpn-mt-sm" style="gap:10px">' +
                    '<a href="' + esc(f.View_URL) + '" target="_blank" rel="noopener noreferrer" style="font-size:0.78rem;color:var(--gpn-cyan)">Open</a>' +
                    '<a href="' + esc(f.Download_URL) + '" target="_blank" rel="noopener noreferrer" style="font-size:0.78rem;color:var(--gpn-gold)">Download ⬇</a>' +
                  '</div>' +
                '</td>' +
                '<td>' +
                  '<div class="gpn-flex" style="flex-wrap:wrap;gap:4px">' +
                    '<span class="gpn-badge gpn-badge-info">👁 ' + esc(f.View_Students || 0) + ' Viewed</span>' +
                    '<span class="gpn-badge gpn-badge-gold">⬇ ' + esc(f.Download_Students || 0) + ' Downloaded</span>' +
                  '</div>' +
                '</td>' +
                '<td>' + statusBadge(f.Status) + '</td>' +
                '<td><div class="gpn-flex" style="gap:5px">' +
                  '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm btnSfStats" data-id="' + esc(f.File_ID) + '">📊 Stats</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdSf" data-id="' + esc(f.File_ID) + '">Edit</button>' +
                  (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelSf" data-id="' + esc(f.File_ID) + '">🗑</button>' : '') +
                '</div></td></tr>'
              ).join('') +
              '</tbody></table>'
            : empty('No public study files added yet.')) +
        '</div>' +
      '</div>';

    el.querySelector('#btnAddFile').addEventListener('click', () => openStudyFileModal(null, () => renderStudyFilesTab(el, isAdmin)));
    el.querySelectorAll('.btnSfStats').forEach((b) => {
      b.addEventListener('click', () => openFileStatsModal(b.dataset.id));
    });
    el.querySelectorAll('.btnEdSf').forEach((b) => {
      b.addEventListener('click', () => {
        const f = list.find((x) => x.File_ID === b.dataset.id);
        if (f) openStudyFileModal(f, () => renderStudyFilesTab(el, isAdmin));
      });
    });
    el.querySelectorAll('.btnDelSf').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Study File?', 'Remove ' + b.dataset.id + ' from portal list?', { danger: true });
        if (!ok) return;
        const dr = await GPN.api('offline.files.delete', { fileId: b.dataset.id });
        if (dr.ok) { toast('Deleted.', 'ok'); renderStudyFilesTab(el, isAdmin); }
        else toast(dr.error || 'Delete failed.', 'err');
      });
    });
  }

  async function openFileStatsModal(fileId) {
    openModal('📊 Student View vs. Download Tracking — ' + fileId, loading('Loading student engagement...'), { size: 'lg' });
    const r = await GPN.api('offline.files.stats', { fileId });
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!r.ok) {
      body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>';
      return;
    }
    const { file, activity, notOpened, summary } = r.data;
    body.innerHTML =
      '<div class="gpn-mb">' +
        '<div style="font-weight:800;font-size:1rem;color:#FFF">' + esc(file.Title) + '</div>' +
        '<div class="gpn-muted" style="font-size:0.8rem">' + esc(file.Class || 'All Classes') + ' • ' + esc(file.Subject || 'General') + ' • <code>' + esc(file.R2_Path) + '</code></div>' +
      '</div>' +
      '<div class="gpn-flex gpn-mb" style="flex-wrap:wrap;gap:8px">' +
        '<span class="gpn-badge gpn-badge-info">👁 Opened by ' + esc(summary.openedCount) + '</span>' +
        '<span class="gpn-badge gpn-badge-gold">⬇ Downloaded by ' + esc(summary.downloadedCount) + '</span>' +
        '<span class="gpn-badge gpn-badge-warn">⏳ Not Yet Opened: ' + esc(summary.notOpenedCount) + '</span>' +
      '</div>' +

      '<h4 style="margin:12px 0 6px;color:var(--gpn-cyan)">Engaged Students (' + activity.length + ')</h4>' +
      (activity.length
        ? '<div class="gpn-table-wrap gpn-mb"><table class="gpn-table"><thead><tr><th>Student</th><th>Class</th><th>Views</th><th>Last Viewed (IST)</th><th>Downloads</th><th>Last Downloaded (IST)</th></tr></thead><tbody>' +
          activity.map((a) =>
            '<tr><td><strong>' + esc(a.Student_Name) + '</strong> <span class="gpn-muted">(' + esc(a.Student_ID) + ')</span></td>' +
            '<td>' + esc(a.Class) + '</td>' +
            '<td><span class="gpn-badge gpn-badge-info">' + esc(a.View_Count) + '</span></td>' +
            '<td style="font-size:0.78rem">' + esc(a.Viewed_At || '—') + '</td>' +
            '<td><span class="gpn-badge gpn-badge-gold">' + esc(a.Download_Count) + '</span></td>' +
            '<td style="font-size:0.78rem">' + esc(a.Downloaded_At || '—') + '</td></tr>'
          ).join('') +
          '</tbody></table></div>'
        : empty('No student has opened or downloaded this file yet.')) +

      '<h4 style="margin:12px 0 6px;color:var(--gpn-gold)">Not Yet Opened (' + notOpened.length + ')</h4>' +
      (notOpened.length
        ? '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
          notOpened.map((s) => '<span class="gpn-badge" style="background:rgba(255,255,255,0.08)">' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ' • ' + esc(s.Class) + ')</span>').join('') +
          '</div>'
        : '<div class="gpn-alert gpn-alert-ok">Every eligible student has accessed this file.</div>');
  }

  function openStudyFileModal(file, onSaved) {
    const isEdit = Boolean(file);
    const f = file || {};
    openModal(
      isEdit ? 'Edit Study File — ' + f.File_ID : 'Add Public Study File (R2)',
      '<form id="frmSf">' +
        '<div class="gpn-field"><label>File Title *</label><input class="gpn-input" id="sfTitle" value="' + esc(f.Title || '') + '" required></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Class</label><select class="gpn-select" id="sfCls">' + classOptionsHtml(f.Class || '', { placeholder: 'All Classes' }) + '</select></div>' +
          '<div class="gpn-field"><label>Category</label><select class="gpn-select" id="sfCat">' +
            ['NOTES', 'WORKSHEET', 'PYQ', 'FORMULA', 'SYLLABUS', 'OTHER'].map((c) => '<option value="' + c + '"' + ((f.Category || 'NOTES') === c ? ' selected' : '') + '>' + c + '</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Subject</label><input class="gpn-input" id="sfSub" value="' + esc(f.Subject || '') + '" placeholder="Mathematics"></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Relative R2 Path * (domain auto-stripped)</label><input class="gpn-input" id="sfPath" value="' + esc(f.R2_Path || '') + '" placeholder="class-10/maths/ch1-notes.pdf" required></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Description</label><textarea class="gpn-textarea" id="sfDesc" rows="2">' + esc(f.Description || '') + '</textarea></div>' +
        (isEdit
          ? '<div class="gpn-field gpn-mt-sm"><label>Status</label><select class="gpn-select" id="sfSt"><option value="ACTIVE"' + (f.Status === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (f.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select></div>'
          : '') +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt" id="btnSaveSf">Save Study File</button>' +
      '</form>',
      { size: 'sm' }
    );

    document.getElementById('frmSf').addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {
        Title: document.getElementById('sfTitle').value.trim(),
        Class: document.getElementById('sfCls').value,
        Category: document.getElementById('sfCat').value,
        Subject: document.getElementById('sfSub').value.trim(),
        R2_Path: cleanR2Client(document.getElementById('sfPath').value),
        Description: document.getElementById('sfDesc').value.trim()
      };
      if (isEdit) data.Status = document.getElementById('sfSt').value;
      const btn = document.getElementById('btnSaveSf');
      btn.disabled = true;
      const r = isEdit
        ? await GPN.api('offline.files.update', { fileId: f.File_ID, patch: data })
        : await GPN.api('offline.files.create', data);
      btn.disabled = false;
      if (r.ok) { closeModal(true); toast('Study file saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 6: PLUG-AND-PLAY LIVE GOOGLE CALENDARS (TODAY-ONLY IST CARDS)
   * ========================================================================== */
  async function renderCalendarsTab(el, isAdmin) {
    el.innerHTML = skeletonCards(2);
    const [calRes, todayRes, admRes] = await Promise.all([
      GPN.api('offline.calendars.list', {}),
      GPN.api('offline.calendars.today', {}),
      GPN.api('master.admins.list')
    ]);
    const cals = (calRes.ok && calRes.data && calRes.data.calendars) || [];
    const liveCards = (todayRes.ok && todayRes.data && todayRes.data.calendars) || [];
    const todayFullLabel = (todayRes.ok && todayRes.data && todayRes.data.todayFullLabel) || todayISTStr();
    const admins = ((admRes.ok && admRes.data && admRes.data.admins) || [])
      .filter((a) => String(a.Admin_Status || a.status || '').toUpperCase() === 'ACTIVE');

    el.innerHTML =
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
        '<div class="gpn-card-header">' +
          '<div>' +
            '<div style="font-size:0.74rem;letter-spacing:0.08em;text-transform:uppercase;color:var(--gpn-muted)">📅 TODAY\'S LIVE SCHEDULE (IST)</div>' +
            '<h3 class="gpn-card-title" style="margin:2px 0 0;color:#38BDF8">' + esc(todayFullLabel) + '</h3>' +
          '</div>' +
          '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnCalRefresh">↻ Refresh Live</button>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnCopyCalEmbed">📋 Copy Embed URL</button>' +
            (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddCal">+ Connect Calendar ID</button>' : '') +
          '</div>' +
        '</div>' +
        '<p class="gpn-muted" style="margin-top:0;font-size:0.8rem">Enter any public Google Calendar ID (or .ics link) and teacher display title. Events remain managed directly inside Google Calendar — strictly current-day IST classes appear live here and on the Blogger embed page (<code>schedule.html</code>).</p>' +
        (liveCards.length
          ? '<div class="gpn-grid gpn-grid-2">' +
            liveCards.map((card) => {
              const accent = card.Embed_Color || '#0891B2';
              return (
                '<div class="gpn-card" style="padding:14px;margin:0;border-top:3px solid ' + esc(accent) + '">' +
                  '<div class="gpn-between" style="align-items:center;margin-bottom:10px">' +
                    '<div>' +
                      '<div style="font-weight:800;font-size:1rem;color:#FFF">' + esc(card.Title) + '</div>' +
                      '<div class="gpn-muted" style="font-size:0.76rem">' + esc(card.Subtitle || 'Today\'s schedule — live from calendar') + '</div>' +
                    '</div>' +
                    '<span style="width:10px;height:10px;border-radius:50%;display:inline-block;background:' + esc(accent) + '"></span>' +
                  '</div>' +
                  (card.error
                    ? '<div class="gpn-alert gpn-alert-err" style="font-size:0.8rem;margin:0">' + esc(card.error) + '</div>'
                    : (card.events && card.events.length
                        ? '<div style="display:flex;flex-direction:column;gap:8px">' +
                          card.events.map((ev) =>
                            '<div style="padding:9px 11px;border-radius:8px;background:rgba(255,255,255,0.05);border-left:3px solid ' + esc(accent) + '">' +
                              '<div style="font-weight:700;color:#FFF;font-size:0.9rem">' + esc(ev.title) + '</div>' +
                              '<div style="font-size:0.8rem;color:#38BDF8;font-weight:600;margin-top:2px">⏰ ' + esc(ev.timeLabel) + '</div>' +
                              (ev.location ? '<div class="gpn-muted" style="font-size:0.76rem;margin-top:2px">📍 ' + esc(ev.location) + '</div>' : '') +
                            '</div>'
                          ).join('') +
                          '</div>'
                        : '<div style="padding:18px 10px;text-align:center;border-radius:8px;background:rgba(255,255,255,0.03);color:#94A3B8;font-size:0.88rem">🎉 No classes scheduled today</div>')) +
                '</div>'
              );
            }).join('') +
            '</div>'
          : empty('No Google Calendars connected yet. Click "+ Connect Calendar ID" to add faculty calendars.')) +
      '</div>' +

      '<div class="gpn-card">' +
        '<div class="gpn-card-header"><h3 class="gpn-card-title">🔗 Connected Faculty Calendars (' + cals.length + ')</h3></div>' +
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>ID</th><th>Card Title</th><th>Google Calendar ID / ICS</th><th>Order</th><th>Status</th>' + (isAdmin ? '<th>Actions</th>' : '') + '</tr></thead><tbody>' +
          (cals.length
            ? cals.map((c) =>
                '<tr><td><span class="gpn-badge" style="background:' + esc(c.Embed_Color || '#0891B2') + ';color:#FFF">' + esc(c.Calendar_ID) + '</span></td>' +
                '<td><strong>' + esc(c.Title) + '</strong><div class="gpn-muted" style="font-size:0.75rem">' + esc(c.Subtitle || '') + '</div></td>' +
                '<td style="font-size:0.78rem;word-break:break-all">' + esc(c.Calendar_Email_Or_ID || c.ICS_URL || '-') + '</td>' +
                '<td>' + esc(c.Display_Order || 10) + '</td>' +
                '<td>' + statusBadge(c.Status) + '</td>' +
                (isAdmin
                  ? '<td><div class="gpn-flex">' +
                      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdCal" data-id="' + esc(c.Calendar_ID) + '">Edit</button>' +
                      '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelCal" data-id="' + esc(c.Calendar_ID) + '">🗑</button>' +
                    '</div></td>'
                  : '') +
                '</tr>'
              ).join('')
            : '<tr><td colspan="' + (isAdmin ? 6 : 5) + '">' + empty('No connected calendars yet.') + '</td></tr>') +
        '</tbody></table></div>' +
      '</div>';

    el.querySelector('#btnCalRefresh').addEventListener('click', async () => {
      const btn = el.querySelector('#btnCalRefresh');
      btn.disabled = true;
      await GPN.api('offline.calendars.today', { forceRefresh: true });
      btn.disabled = false;
      toast('Live Google Calendar feed refreshed.', 'ok');
      renderCalendarsTab(el, isAdmin);
    });

    el.querySelector('#btnCopyCalEmbed').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(SCHEDULE_EMBED_URL);
        toast('Copied Blogger embed URL: ' + SCHEDULE_EMBED_URL, 'ok');
      } catch {
        toast('Embed URL: ' + SCHEDULE_EMBED_URL, 'info');
      }
    });

    if (!isAdmin) return;
    el.querySelector('#btnAddCal').addEventListener('click', () => openCalModal(null, admins, () => renderCalendarsTab(el, isAdmin)));
    el.querySelectorAll('.btnEdCal').forEach((b) => {
      b.addEventListener('click', () => {
        const c = cals.find((x) => x.Calendar_ID === b.dataset.id);
        if (c) openCalModal(c, admins, () => renderCalendarsTab(el, isAdmin));
      });
    });
    el.querySelectorAll('.btnDelCal').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Remove Calendar?', 'Disconnect ' + b.dataset.id + ' from live schedule?', { danger: true });
        if (!ok) return;
        const r = await GPN.api('offline.calendars.delete', { calendarId: b.dataset.id });
        if (r.ok) { toast('Calendar removed.', 'ok'); renderCalendarsTab(el, isAdmin); }
        else toast(r.error || 'Delete failed.', 'err');
      });
    });
  }

  function openCalModal(cal, admins, onSaved) {
    const isEdit = Boolean(cal);
    const c = cal || {};
    openModal(
      isEdit ? 'Edit Connected Calendar — ' + c.Calendar_ID : 'Connect Faculty Google Calendar',
      '<form id="frmCal">' +
        '<div class="gpn-field">' +
          '<label>Teacher / Card Display Title *</label>' +
          '<input class="gpn-input" id="clTitle" value="' + esc(c.Title || '') + '" placeholder="e.g. Rishu Mam Classes or Dr. Abhishek Tripathi Sir Classes" required>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm">' +
          '<label>Google Calendar ID (or Public .ics URL) *</label>' +
          '<input class="gpn-input" id="clEmail" value="' + esc(c.Calendar_Email_Or_ID || c.ICS_URL || '') + '" placeholder="e.g. abc123@group.calendar.google.com or email@gmail.com" required>' +
          '<div class="gpn-muted" style="font-size:0.74rem;margin-top:4px">Ensure "Make available to public" is checked in Google Calendar settings. Current-day IST events will go live automatically.</div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm">' +
          '<label>Card Subtitle</label>' +
          '<input class="gpn-input" id="clSub" value="' + esc(c.Subtitle || "Today's schedule — live from calendar") + '">' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Linked Faculty (Optional)</label><select class="gpn-select" id="clTid"><option value="">-- Optional --</option>' +
            admins.map((a) => '<option value="' + esc(a.Admin_ID) + '"' + (c.Teacher_ID === a.Admin_ID ? ' selected' : '') + '>' + esc(a.Display_Name) + ' (' + esc(a.Admin_ID) + ')</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Accent Color</label><input class="gpn-input" type="color" id="clClr" value="' + esc(c.Embed_Color || '#0891B2') + '" style="height:40px;padding:4px"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Display Order</label><input class="gpn-input" type="number" id="clOrd" value="' + esc(c.Display_Order || 10) + '"></div>' +
          (isEdit ? '<div class="gpn-field"><label>Status</label><select class="gpn-select" id="clSt"><option value="ACTIVE"' + (c.Status === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (c.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select></div>' : '') +
        '</div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mt" id="btnSaveCal">' + (isEdit ? 'Save & Sync Live' : 'Submit & Go Live') + '</button>' +
      '</form>',
      { size: 'sm' }
    );

    document.getElementById('frmCal').addEventListener('submit', async (e) => {
      e.preventDefault();
      const tid = document.getElementById('clTid').value;
      const admObj = admins.find((a) => a.Admin_ID === tid);
      const rawIdOrUrl = document.getElementById('clEmail').value.trim();
      const btn = document.getElementById('btnSaveCal');
      btn.disabled = true;
      const r = await GPN.api('offline.calendars.save', {
        Calendar_ID: isEdit ? c.Calendar_ID : '',
        Title: document.getElementById('clTitle').value.trim(),
        Subtitle: document.getElementById('clSub').value.trim(),
        Teacher_ID: tid,
        Teacher_Name: admObj ? admObj.Display_Name : '',
        Calendar_Email_Or_ID: rawIdOrUrl,
        Embed_Color: document.getElementById('clClr').value,
        Display_Order: Number(document.getElementById('clOrd').value || 10),
        Status: isEdit ? document.getElementById('clSt').value : 'ACTIVE'
      });
      btn.disabled = false;
      if (r.ok) {
        closeModal(true);
        if (r.data && r.data.feedError) {
          toast('Saved, but calendar feed check warned: ' + r.data.feedError, 'warn');
        } else {
          toast('Calendar live! ' + ((r.data && r.data.todayCount) || 0) + ' class(es) found for today.', 'ok');
        }
        if (onSaved) onSaved();
      } else {
        toast(r.error || 'Save failed.', 'err');
      }
    });
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-offline'] = { render };
})();
