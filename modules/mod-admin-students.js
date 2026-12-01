/* ============================================================================
 * GPN CENTRAL SYSTEM 2026 — Unified Students, Decoupled Registration (#16),
 * Direct Batch Switch Dropdown (#17), Locked Nursery-Class 12 Dropdown (#11/#20),
 * Mandatory 10-Digit Mobile & Default Mobile Password (#14), Welcome Kit PDF
 * (#13), Parents & E-Store Customers U0001+ (#36), Forever Contact Directory
 * with Alumni Bulk Import (#19), and Single-Letter 4-Digit IDs (#41).
 * ============================================================================ */

(function () {
  'use strict';

  const { esc, formatINR, statusBadge, classOptions, toast, openModal, closeModal, printHtml, printWelcomeKit, loading, empty } = GPN.ui;

  async function render(container) {
    let activeTab = 'students';

    container.innerHTML =
      '<div class="gpn-subtabs">' +
        '<button type="button" class="gpn-subtab active" data-tab="students">Unified Students</button>' +
        '<button type="button" class="gpn-subtab" data-tab="bulk">Bulk Register</button>' +
        '<button type="button" class="gpn-subtab" data-tab="parents">Parents &amp; Customers</button>' +
        '<button type="button" class="gpn-subtab" data-tab="contacts">Permanent Contact Directory</button>' +
      '</div>' +
      '<div id="stContent">' + loading('Loading...') + '</div>';

    const contentEl = container.querySelector('#stContent');

    container.querySelectorAll('.gpn-subtab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-subtab').forEach((b) => b.classList.toggle('active', b === btn));
        loadTab();
      });
    });

    function loadTab() {
      if (activeTab === 'students') return renderStudents(contentEl);
      if (activeTab === 'bulk') return renderBulkRegister(contentEl);
      if (activeTab === 'parents') return renderParentsAndCustomers(contentEl);
      if (activeTab === 'contacts') return renderContacts(contentEl);
    }

    loadTab();
  }

  /* ---- 1. UNIFIED STUDENTS (With Direct Batch Switch Dropdown #17 & Welcome Kit #13) ---- */
  async function renderStudents(el) {
    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">Unified Students Directory</h3>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewStudent">+ Add Student</button>' +
        '</div>' +
        '<div class="gpn-toolbar">' +
          '<input class="gpn-input" id="fStSearch" placeholder="Search S0001, name, phone, email, school..." style="max-width:260px">' +
          '<select class="gpn-select" id="fStClass" style="max-width:140px">' + classOptions('ALL', { includeAll: true }) + '</select>' +
          '<select class="gpn-select" id="fStStatus" style="max-width:130px"><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="ALL">All Status</option></select>' +
          '<select class="gpn-select" id="fStMode" style="max-width:130px"><option value="ALL">All Modes</option><option value="OFFLINE">Offline</option><option value="ONLINE">Online</option><option value="BOTH">Both</option></select>' +
          '<select class="gpn-select" id="fStTeacher" style="max-width:130px"><option value="ALL">All Teachers</option><option value="T0001">T0001</option><option value="T0002">T0002</option></select>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnStFilter">Search</button>' +
        '</div>' +
        '<div id="stTableWrap">' + loading('Loading students...') + '</div>' +
      '</div>';

    el.querySelector('#btnNewStudent').addEventListener('click', () => openStudentModal(null, fetchList));
    el.querySelector('#btnStFilter').addEventListener('click', fetchList);
    el.querySelector('#fStSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') fetchList(); });
    ['#fStClass', '#fStStatus', '#fStMode', '#fStTeacher'].forEach((id) => {
      el.querySelector(id).addEventListener('change', fetchList);
    });

    async function fetchList() {
      const wrap = el.querySelector('#stTableWrap');
      wrap.innerHTML = loading('Fetching students & active batches...');
      const [res, batRes] = await Promise.all([
        GPN.api('master.students.list', {
          search: el.querySelector('#fStSearch').value.trim(),
          className: el.querySelector('#fStClass').value,
          status: el.querySelector('#fStStatus').value,
          mode: el.querySelector('#fStMode').value,
          teacherId: el.querySelector('#fStTeacher').value
        }),
        GPN.api('offline.batches.list', { status: 'ACTIVE' })
      ]);

      if (!res.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }

      const list = (res.data && res.data.students) || [];
      const batches = (batRes.ok && batRes.data && batRes.data.batches) || [];
      if (!list.length) { wrap.innerHTML = empty('No students found matching your filter.'); return; }

      wrap.innerHTML =
        '<div class="gpn-muted" style="margin-bottom:8px">Showing ' + list.length + ' student(s) • Change Batch directly in the dropdown below (#17).</div>' +
        '<div class="gpn-scroll-frame">' +
          '<table class="gpn-table"><thead><tr>' +
            '<th>ID</th><th>Student &amp; Parent</th><th>Class</th><th>Assign Batch (#17)</th><th>Mode / Teacher</th><th>Fee / DOJ</th><th>Status</th><th>Actions</th>' +
          '</tr></thead><tbody>' +
          list.map((s) => {
            const curBatch = String(s.Batch_Name || '').trim();
            const batOpts = '<option value="">— Unassigned —</option>' +
              batches.map((b) =>
                '<option value="' + esc(b.Batch_ID) + '"' + (b.Batch_Name === curBatch ? ' selected' : '') + '>' +
                  esc(b.Batch_Name) + ' (' + esc(b.Class) + ')' +
                '</option>'
              ).join('');
            return (
              '<tr>' +
                '<td><strong>' + esc(s.Student_ID) + '</strong></td>' +
                '<td>' +
                  '<div><strong>' + esc(s.Student_Name) + '</strong></div>' +
                  '<div class="gpn-muted">' + esc(s.Father_Name || '-') + ' • ' + esc(s.Parent_Phone || '') + '</div>' +
                  (s.Student_Email || s.Parent_Email ? '<div class="gpn-muted" style="font-size:0.75rem">✉ ' + esc(s.Student_Email || s.Parent_Email) + '</div>' : '') +
                '</td>' +
                '<td style="white-space:nowrap"><strong>' + esc(s.Class || '-') + '</strong></td>' +
                '<td>' +
                  '<select class="gpn-select selQuickBatch" data-sid="' + esc(s.Student_ID) + '" style="min-width:170px;min-height:36px;padding:5px 8px;font-size:0.82rem">' + batOpts + '</select>' +
                '</td>' +
                '<td><div>' + statusBadge(s.Mode) + '</div><div class="gpn-muted">' + esc(s.Teacher_ID || 'T0001') + '</div></td>' +
                '<td style="white-space:nowrap"><div>' + formatINR(s.Monthly_Fee) + '</div><div class="gpn-muted">' + esc(s.DOJ || '') + '</div></td>' +
                '<td>' + statusBadge(s.Student_Status) + '</td>' +
                '<td><div class="gpn-flex" style="flex-wrap:nowrap">' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdSt" data-id="' + esc(s.Student_ID) + '">Edit</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm btnWkSt" data-id="' + esc(s.Student_ID) + '" title="Welcome Kit PDF">Kit PDF</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnRpSt" data-id="' + esc(s.Student_ID) + '">Report</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnPwSt" data-id="' + esc(s.Student_ID) + '">Reset PW</button>' +
                '</div></td>' +
              '</tr>'
            );
          }).join('') +
          '</tbody></table>' +
        '</div>';

      // Direct Batch Switch Handler (#17)
      wrap.querySelectorAll('.selQuickBatch').forEach((sel) => {
        sel.addEventListener('change', async () => {
          sel.disabled = true;
          const r = await GPN.api('offline.batches.switchStudent', {
            studentId: sel.dataset.sid,
            batchId: sel.value
          });
          sel.disabled = false;
          if (r.ok) {
            toast(sel.dataset.sid + ' → ' + (r.data.Batch_Name || 'Unassigned'), 'ok');
          } else {
            toast(r.error || 'Batch switch failed.', 'err');
            fetchList();
          }
        });
      });

      wrap.querySelectorAll('.btnEdSt').forEach((b) => {
        b.addEventListener('click', () => {
          const st = list.find((x) => x.Student_ID === b.dataset.id);
          if (st) openStudentModal(st, fetchList);
        });
      });

      wrap.querySelectorAll('.btnWkSt').forEach((b) => {
        b.addEventListener('click', () => openWelcomeKitPdf(b.dataset.id));
      });

      wrap.querySelectorAll('.btnRpSt').forEach((b) => {
        b.addEventListener('click', () => printStudentReportCard(b.dataset.id));
      });

      wrap.querySelectorAll('.btnPwSt').forEach((b) => {
        b.addEventListener('click', () => resetUserPw('STUDENT', b.dataset.id));
      });
    }

    fetchList();
  }

  async function openWelcomeKitPdf(studentId) {
    toast('Generating Welcome Kit PDF...', 'info');
    const res = await GPN.api('reports.welcomeKit', { studentId });
    if (!res.ok) { toast(res.error || 'Could not load Welcome Kit.', 'err'); return; }
    printWelcomeKit(res.data);
  }

  function openStudentModal(st, onSaved) {
    const isEdit = Boolean(st);
    const s = st || {};

    openModal(isEdit ? 'Edit Student — ' + s.Student_ID : 'Register New Student (Decoupled from Batch)',
      '<div class="gpn-alert" style="margin-bottom:12px">' +
        '<strong>Mobile-as-Default Password (#14):</strong> Mandatory 10-digit Indian mobile becomes the initial password for both Student (Sxxxx) and Parent (Pxxxx). Assign Batches anytime from the student list or Batches tab (#16).' +
      '</div>' +
      '<form id="frmStudent">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="sName">Student Full Name *</label><input class="gpn-input" id="sName" value="' + esc(s.Student_Name || '') + '" required></div>' +
          '<div class="gpn-field"><label for="sFather">Father / Guardian Name</label><input class="gpn-input" id="sFather" value="' + esc(s.Father_Name || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="sPhone">Emergency / Parent Mobile (10-digit) *</label><input class="gpn-input" id="sPhone" inputmode="numeric" maxlength="14" value="' + esc(s.Parent_Phone || '') + '" required placeholder="98XXXXXXXX"></div>' +
          '<div class="gpn-field"><label for="sWa">Parent WhatsApp (10-digit)</label><input class="gpn-input" id="sWa" inputmode="numeric" maxlength="14" value="' + esc(s.Parent_WhatsApp || '') + '" placeholder="Same as mobile if blank"></div>' +
        '</div>' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="sClass">Class (Nursery–Class 12) *</label><select class="gpn-select" id="sClass" required>' + classOptions(s.Class || '', { placeholder: 'Select Class...' }) + '</select></div>' +
          '<div class="gpn-field"><label for="sBoard">Board</label><select class="gpn-select" id="sBoard">' +
            ['CBSE', 'ICSE', 'UP Board', 'IB', 'Other'].map((b) => '<option value="' + b + '"' + ((s.Board || 'CBSE') === b ? ' selected' : '') + '>' + b + '</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="sSchool">School Name</label><input class="gpn-input" id="sSchool" value="' + esc(s.School_Name || '') + '"></div>' +
          '<div class="gpn-field"><label for="sLoc">Sector / Locality</label><input class="gpn-input" id="sLoc" value="' + esc(s.Location || '') + '" placeholder="e.g. Sector 62, Noida"></div>' +
        '</div>' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="sMode">Coaching Mode</label><select class="gpn-select" id="sMode">' +
            ['OFFLINE', 'ONLINE', 'BOTH'].map((m) => '<option value="' + m + '"' + ((s.Mode || 'OFFLINE') === m ? ' selected' : '') + '>' + m + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label for="sTeacher">Mentor / Teacher</label><select class="gpn-select" id="sTeacher">' +
            '<option value="T0001"' + ((s.Teacher_ID === 'T0001' || s.Teacher_ID === 'T001' || !s.Teacher_ID) ? ' selected' : '') + '>T0001 — Super Admin</option>' +
            '<option value="T0002"' + ((s.Teacher_ID === 'T0002' || s.Teacher_ID === 'T002') ? ' selected' : '') + '>T0002 — Academic Head</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="sFee">Monthly Fee (₹)</label><input class="gpn-input" type="number" min="0" id="sFee" value="' + esc(s.Monthly_Fee != null ? s.Monthly_Fee : 0) + '"></div>' +
          '<div class="gpn-field"><label for="sDoj">DOJ (IST dd-MMM-yyyy)</label><input class="gpn-input" id="sDoj" value="' + esc(s.DOJ || GPN.utils.todayIST()) + '" placeholder="e.g. 01-Dec-2026"></div>' +
        '</div>' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="sStuEmail">Student Gmail (Google Sign-In #36)</label><input class="gpn-input" type="email" id="sStuEmail" value="' + esc(s.Student_Email || '') + '" placeholder="student@gmail.com (optional)"></div>' +
          '<div class="gpn-field"><label for="sParEmail">Parent Gmail (Google Sign-In #36)</label><input class="gpn-input" type="email" id="sParEmail" value="' + esc(s.Parent_Email || '') + '" placeholder="parent@gmail.com (optional)"></div>' +
        '</div>' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="sStatus">Student Status</label><select class="gpn-select" id="sStatus">' +
            '<option value="ACTIVE"' + (s.Student_Status !== 'INACTIVE' ? ' selected' : '') + '>ACTIVE</option>' +
            '<option value="INACTIVE"' + (s.Student_Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE (Contact Kept Forever)</option>' +
          '</select></div>' +
          '<div class="gpn-field"><label for="sNotes">Notes</label><input class="gpn-input" id="sNotes" value="' + esc(s.Notes || '') + '"></div>' +
        '</div>' +
        '<div id="stFormErr" class="gpn-alert gpn-alert-err gpn-hidden"></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-gold" id="btnSaveSt">' + (isEdit ? 'Save Changes' : 'Create Student & Auto-Link Parent') + '</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline" id="btnCancelSt">Cancel</button>' +
        '</div>' +
      '</form>',
      { wide: true }
    );

    document.getElementById('btnCancelSt').addEventListener('click', () => closeModal());

    document.getElementById('frmStudent').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('stFormErr');
      errBox.classList.add('gpn-hidden');

      const rawPhone = document.getElementById('sPhone').value.trim();
      const rawWa = document.getElementById('sWa').value.trim() || rawPhone;
      if (!GPN.utils.isValidIndianPhone10(rawPhone)) {
        errBox.textContent = 'Enter a valid 10-digit Indian mobile number (starting with 6–9).';
        errBox.classList.remove('gpn-hidden');
        return;
      }
      if (!GPN.utils.isValidIndianPhone10(rawWa)) {
        errBox.textContent = 'WhatsApp number must be a valid 10-digit Indian mobile number.';
        errBox.classList.remove('gpn-hidden');
        return;
      }

      const btn = document.getElementById('btnSaveSt');
      btn.disabled = true;
      btn.textContent = 'Saving...';

      const payload = {
        Student_Name: document.getElementById('sName').value.trim(),
        Father_Name: document.getElementById('sFather').value.trim(),
        Parent_Phone: GPN.utils.cleanPhone10(rawPhone),
        Parent_WhatsApp: GPN.utils.cleanPhone10(rawWa),
        Class: document.getElementById('sClass').value,
        Board: document.getElementById('sBoard').value,
        School_Name: document.getElementById('sSchool').value.trim(),
        Location: document.getElementById('sLoc').value.trim(),
        Mode: document.getElementById('sMode').value,
        Teacher_ID: document.getElementById('sTeacher').value,
        Monthly_Fee: Number(document.getElementById('sFee').value || 0),
        DOJ: document.getElementById('sDoj').value.trim(),
        Student_Email: document.getElementById('sStuEmail').value.trim(),
        Parent_Email: document.getElementById('sParEmail').value.trim(),
        Student_Status: document.getElementById('sStatus').value,
        Notes: document.getElementById('sNotes').value.trim()
      };

      const res = isEdit
        ? await GPN.api('master.students.update', { studentId: s.Student_ID, patch: payload })
        : await GPN.api('master.students.create', payload);

      btn.disabled = false;
      if (!res.ok) {
        errBox.textContent = res.error || 'Could not save student.';
        errBox.classList.remove('gpn-hidden');
        btn.textContent = isEdit ? 'Save Changes' : 'Create Student & Auto-Link Parent';
        return;
      }

      closeModal(true);
      if (!isEdit) {
        const sid = res.data.Student_ID;
        const pid = res.data.Parent ? res.data.Parent.parentId : '';
        const pw = res.data.Default_Password;
        const waMsg =
          'Welcome to Guided Path Noida!\n' +
          'Student: ' + payload.Student_Name + ' (' + sid + ')\n' +
          (pid ? ('Parent ID: ' + pid + '\n') : '') +
          'Portal: ' + GPN.URLS.PORTAL + '\n' +
          'Default Login Password: ' + pw + ' (Change on first login)\n' +
          'You can also sign in with Google if your Gmail is linked.';
        const waLink = 'https://wa.me/91' + payload.Parent_WhatsApp + '?text=' + encodeURIComponent(waMsg);

        openModal('Student Registered — ' + sid,
          '<div class="gpn-alert gpn-alert-ok"><strong>Account Created!</strong> Share the Welcome Kit PDF or tap WhatsApp below.</div>' +
          '<p><strong>Student ID:</strong> <code>' + esc(sid) + '</code><br>' +
          (pid ? '<strong>Parent ID:</strong> <code>' + esc(pid) + '</code><br>' : '') +
          '<strong>Default Password (10-digit mobile):</strong> <code>' + esc(pw) + '</code></p>' +
          '<div class="gpn-flex gpn-mt">' +
            '<button type="button" class="gpn-btn gpn-btn-gold" id="btnPostCreateKit">📄 Print Welcome Kit PDF</button>' +
            '<a class="gpn-btn gpn-btn-ok" target="_blank" rel="noopener" href="' + esc(waLink) + '">💬 Share on WhatsApp</a>' +
          '</div>'
        );
        const kitBtn = document.getElementById('btnPostCreateKit');
        if (kitBtn) kitBtn.addEventListener('click', () => openWelcomeKitPdf(sid));
      } else {
        toast('Student ' + s.Student_ID + ' updated.', 'ok');
      }
      if (onSaved) onSaved();
    });
  }

  async function resetUserPw(userType, userId) {
    if (!confirm('Reset password for ' + userType + ' ' + userId + ' back to their verified 10-digit mobile number?')) return;
    const res = await GPN.api('master.users.resetPassword', { userType, userId });
    if (!res.ok) { toast(res.error, 'err'); return; }
    openModal('Password Reset Complete',
      '<div class="gpn-alert gpn-alert-warn">User will be prompted to set a private password immediately on next login.</div>' +
      '<p><strong>User ID:</strong> <code>' + esc(res.data.userId) + '</code><br>' +
      '<strong>Reset Password:</strong> <code style="font-size:1.1rem">' + esc(res.data.temporaryPassword) + '</code>' +
      (res.data.resetToMobile ? ' <span class="gpn-badge gpn-badge-ok">Verified 10-Digit Mobile</span>' : '') + '</p>'
    );
  }

  async function printStudentReportCard(studentId) {
    toast('Generating report card...', 'info');
    const res = await GPN.api('reports.studentCard', { studentId });
    if (!res.ok) { toast(res.error, 'err'); return; }
    const d = res.data;
    const s = d.student || {};

    const scoreRows = (d.scores || []).map((sc) =>
      '<tr><td>' + esc(sc.Date) + '</td><td>' + esc(sc.Title) + '</td><td>' + esc(sc.Subject || '-') + '</td><td>' + esc(sc.Marks) + ' / ' + esc(sc.Max) + '</td><td>' + esc(sc.Pct) + '%</td></tr>'
    ).join('') || '<tr><td colspan="5">No published online tests recorded yet.</td></tr>';

    const feeRows = (d.fees || []).map((f) =>
      '<tr><td>' + esc(f.Cycle_Label) + '</td><td>' + esc(f.Due_Date) + '</td><td>' + formatINR(f.Cycle_Fee) + '</td><td>' + esc(f.Payment_Status) + '</td><td>' + esc(f.Receipt_No || '-') + '</td></tr>'
    ).join('') || '<tr><td colspan="5">No fee cycles recorded.</td></tr>';

    printHtml('Student Report — ' + s.Student_ID,
      '<div class="hdr"><div class="hdr-left"><img src="' + esc(d.brand.logo) + '"><div><h2>' + esc(d.brand.name) + ' — Student Report Card</h2><div class="meta">Session: ' + esc(d.brand.session) + ' • Generated: ' + esc(d.generatedAt) + '</div></div></div></div>' +
      '<table><tr><th>Student</th><td>' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ')</td><th>Class / Batch</th><td>' + esc(s.Class) + ' / ' + esc(s.Batch_Name || '-') + '</td></tr>' +
      '<tr><th>Parent</th><td>' + esc(s.Father_Name || '-') + ' (' + esc(s.Parent_Phone || '') + ')</td><th>Attendance</th><td>' + esc(d.attendance.present) + ' / ' + esc(d.attendance.total) + ' (' + esc(d.attendance.pct) + '%)</td></tr></table>' +
      '<h3>Published Online Test Performance</h3><table><thead><tr><th>Date</th><th>Test</th><th>Subject</th><th>Score</th><th>%</th></tr></thead><tbody>' + scoreRows + '</tbody></table>' +
      '<h3>Fee Ledger</h3><table><thead><tr><th>Cycle</th><th>Due Date</th><th>Fee</th><th>Status</th><th>Receipt</th></tr></thead><tbody>' + feeRows + '</tbody></table>'
    );
  }

  /* ---- 2. DECOUPLED BULK STUDENT REGISTRATION (#16 — No Batch Field, Locked Class) ---- */
  function renderBulkRegister(el) {
    const todayIso = new Date().toISOString().slice(0, 10);
    el.innerHTML =
      '<div class="gpn-card">' +
        '<h3 class="gpn-card-title">Bulk Student Registration (Up to 100 Students — Batch Free)</h3>' +
        '<p class="gpn-muted">Register students independently of batches (#16). Assign batches in bulk later inside <strong>Batches &amp; Offline</strong>. Verified 10-digit mobile becomes each student &amp; parent default password.</p>' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="bkClass">Default Class (if blank in row)</label><select class="gpn-select" id="bkClass">' + classOptions('Class 10') + '</select></div>' +
          '<div class="gpn-field"><label for="bkMode">Default Mode</label><select class="gpn-select" id="bkMode"><option value="OFFLINE">OFFLINE</option><option value="ONLINE">ONLINE</option><option value="BOTH">BOTH</option></select></div>' +
          '<div class="gpn-field"><label for="bkTeacher">Default Teacher</label><select class="gpn-select" id="bkTeacher"><option value="T0001">T0001</option><option value="T0002">T0002</option></select></div>' +
          '<div class="gpn-field"><label for="bkDoj">Default DOJ</label><input class="gpn-input" type="date" id="bkDoj" value="' + todayIso + '"></div>' +
        '</div>' +
        '<div class="gpn-field">' +
          '<label for="bkCsv">Paste One Student Per Line: <code>Name, Father Name, 10-digit Mobile, Class (Nursery–Class 12), School, Monthly Fee, DOJ, Parent Email</code></label>' +
          '<textarea class="gpn-textarea" id="bkCsv" style="min-height:170px" placeholder="Aarav Sharma, Rajesh Sharma, 9876543210, Class 10, DPS Noida, 2500, 01-Dec-2026, rajesh@gmail.com"></textarea>' +
        '</div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="button" class="gpn-btn gpn-btn-gold" id="btnBulkRun">Register Students Now</button>' +
          '<label class="gpn-btn gpn-btn-outline" style="cursor:pointer">📂 Load CSV File<input type="file" id="bkCsvFile" accept=".csv,.txt" style="display:none"></label>' +
        '</div>' +
        '<div id="bkResult" class="gpn-mt"></div>' +
      '</div>';

    el.querySelector('#bkCsvFile').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || '').replace(/^Student_Name,.*\r?\n/i, '');
        el.querySelector('#bkCsv').value = text.trim();
        toast('Loaded ' + f.name, 'ok');
      };
      reader.readAsText(f);
    });

    el.querySelector('#btnBulkRun').addEventListener('click', async (e) => {
      const lines = el.querySelector('#bkCsv').value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (!lines.length) { toast('Paste at least one student row.', 'warn'); return; }

      const defClass = el.querySelector('#bkClass').value;
      const defDoj = GPN.utils.formatDateIST(el.querySelector('#bkDoj').value) || GPN.utils.todayIST();

      const students = lines.map((line) => {
        const p = line.split(',').map((x) => x.trim());
        return {
          Student_Name: p[0] || '',
          Father_Name: p[1] || '',
          Parent_Phone: p[2] || '',
          Class: p[3] || defClass,
          School_Name: p[4] || '',
          Monthly_Fee: Number(p[5] || 0),
          DOJ: p[6] || defDoj,
          Parent_Email: p[7] || ''
        };
      });

      const btn = e.target;
      btn.disabled = true;
      btn.textContent = 'Registering ' + students.length + ' student(s)...';

      const res = await GPN.api('master.students.bulkRegister', {
        defaultMode: el.querySelector('#bkMode').value,
        defaultTeacher: el.querySelector('#bkTeacher').value,
        students
      });

      btn.disabled = false;
      btn.textContent = 'Register Students Now';

      const out = el.querySelector('#bkResult');
      if (!res.ok) { out.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }

      const d = res.data;
      out.innerHTML =
        '<div class="gpn-alert gpn-alert-ok">Created: <strong>' + d.createdCount + '</strong> • Failed: <strong>' + d.failedCount + '</strong></div>' +
        (d.created.length
          ? '<div class="gpn-scroll-frame compact"><table class="gpn-table"><thead><tr><th>Row</th><th>Student ID</th><th>Parent ID</th><th>Name</th><th>Default Password</th><th>Welcome Kit</th></tr></thead><tbody>' +
            d.created.map((c) =>
              '<tr><td>' + c.row + '</td><td><strong>' + esc(c.Student_ID) + '</strong></td><td>' + esc(c.Parent_ID || '-') + '</td><td>' + esc(c.Student_Name) + '</td><td><code>' + esc(c.Default_Password) + '</code></td><td><button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnBkKit" data-id="' + esc(c.Student_ID) + '">PDF</button></td></tr>'
            ).join('') +
            '</tbody></table></div>'
          : '') +
        (d.errors.length
          ? '<div class="gpn-alert gpn-alert-err gpn-mt">' + d.errors.map((er) => 'Row ' + er.row + ' (' + esc(er.Student_Name) + '): ' + esc(er.error)).join('<br>') + '</div>'
          : '');

      out.querySelectorAll('.btnBkKit').forEach((b) => b.addEventListener('click', () => openWelcomeKitPdf(b.dataset.id)));
    });
  }

  /* ---- 3. PARENTS (P0001+) & E-STORE CUSTOMERS (U0001+ #36) ---- */
  async function renderParentsAndCustomers(el) {
    el.innerHTML = loading('Loading parents & E-Store customers...');
    const [parRes, custRes] = await Promise.all([
      GPN.api('master.parents.list'),
      GPN.api('master.customers.list')
    ]);
    const parents = (parRes.ok && parRes.data && parRes.data.parents) || [];
    const customers = (custRes.ok && custRes.data && custRes.data.customers) || [];

    el.innerHTML =
      '<div class="gpn-card">' +
        '<h3 class="gpn-card-title">Auto-Linked Parent Accounts — P0001+ (' + parents.length + ')</h3>' +
        '<div class="gpn-scroll-frame compact gpn-mt">' +
          '<table class="gpn-table"><thead><tr><th>Parent ID</th><th>Name</th><th>Mobile / Email</th><th>Linked Students</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
          (parents.length
            ? parents.map((p) =>
                '<tr>' +
                  '<td><strong>' + esc(p.Parent_ID) + '</strong></td>' +
                  '<td>' + esc(p.Parent_Name) + '</td>' +
                  '<td><div>' + esc(p.Parent_Phone) + '</div><div class="gpn-muted">' + esc(p.Parent_Email || '') + '</div></td>' +
                  '<td>' + esc(p.Linked_Student_IDs) + '</td>' +
                  '<td>' + statusBadge(p.Parent_Status) + '</td>' +
                  '<td><button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnPwPar" data-id="' + esc(p.Parent_ID) + '">Reset PW</button></td>' +
                '</tr>'
              ).join('')
            : '<tr><td colspan="6">' + empty('No parent accounts yet.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>' +
      '<div class="gpn-card">' +
        '<h3 class="gpn-card-title">Non-Student E-Store Customers — U0001+ (' + customers.length + ')</h3>' +
        '<p class="gpn-muted" style="margin-top:4px">External public buyers who signed in via Google on the E-Store (#36). Strictly isolated from coaching batches, exams, and fees.</p>' +
        '<div class="gpn-scroll-frame compact">' +
          '<table class="gpn-table"><thead><tr><th>Customer ID</th><th>Full Name</th><th>Email</th><th>Mobile</th><th>Last Login</th><th>Status</th></tr></thead><tbody>' +
          (customers.length
            ? customers.map((c) =>
                '<tr>' +
                  '<td><strong>' + esc(c.Customer_ID) + '</strong></td>' +
                  '<td>' + esc(c.Full_Name || '-') + '</td>' +
                  '<td>' + esc(c.Email || '-') + '</td>' +
                  '<td>' + esc(c.Phone || '-') + '</td>' +
                  '<td class="gpn-muted">' + esc(c.Last_Login || '-') + '</td>' +
                  '<td>' + statusBadge(c.Status) + '</td>' +
                '</tr>'
              ).join('')
            : '<tr><td colspan="6">' + empty('No external E-Store customers yet.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>';

    el.querySelectorAll('.btnPwPar').forEach((b) => {
      b.addEventListener('click', () => resetUserPw('PARENT', b.dataset.id));
    });
  }

  /* ---- 4. FOREVER-PROTECTED CONTACT DIRECTORY + ALUMNI BULK IMPORT (#19, COR-15) ---- */
  async function renderContacts(el) {
    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">Permanent Contact Directory (Forever Protected — Zero Delete)</h3>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnBulkAlumni">📥 Bulk Alumni / Contact Import</button>' +
            '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddLead">+ Add Contact / Lead</button>' +
          '</div>' +
        '</div>' +
        '<div class="gpn-toolbar">' +
          '<input class="gpn-input" id="fCtSearch" placeholder="Search C0001, name, phone, email, school..." style="max-width:260px">' +
          '<select class="gpn-select" id="fCtClass" style="max-width:140px">' + classOptions('ALL', { includeAll: true }) + '</select>' +
          '<select class="gpn-select" id="fCtStatus" style="max-width:150px"><option value="ALL">All Status</option><option value="ACTIVE">ACTIVE</option><option value="ALUMNI">ALUMNI</option><option value="LEAD">LEAD</option><option value="CUSTOMER">CUSTOMER</option><option value="ARCHIVED">ARCHIVED</option></select>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnCtFilter">Filter</button>' +
        '</div>' +
        '<div id="ctTableWrap">' + loading('Loading directory...') + '</div>' +
      '</div>';

    async function loadContacts() {
      const wrap = el.querySelector('#ctTableWrap');
      const res = await GPN.api('master.contacts.list', {
        search: el.querySelector('#fCtSearch').value.trim(),
        className: el.querySelector('#fCtClass').value,
        status: el.querySelector('#fCtStatus').value
      });
      if (!res.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }
      const rows = (res.data && res.data.contacts) || [];
      if (!rows.length) { wrap.innerHTML = empty('No contacts found.'); return; }

      wrap.innerHTML =
        '<div class="gpn-muted" style="margin-bottom:8px">Total matching permanent contacts: ' + rows.length + '</div>' +
        '<div class="gpn-scroll-frame">' +
          '<table class="gpn-table"><thead><tr><th>ID</th><th>Name &amp; Parent</th><th>Phone / Email</th><th>Class / School</th><th>Source</th><th>Status</th></tr></thead><tbody>' +
          rows.map((c) =>
            '<tr>' +
              '<td><strong>' + esc(c.Contact_ID) + '</strong>' + (c.Student_ID ? '<div class="gpn-muted">' + esc(c.Student_ID) + '</div>' : '') + '</td>' +
              '<td><strong>' + esc(c.Student_Name) + '</strong><div class="gpn-muted">' + esc(c.Father_Name || '') + '</div></td>' +
              '<td><div>' + esc(c.Phone || '-') + '</div><div class="gpn-muted">' + esc(c.Email || '') + '</div></td>' +
              '<td>' + esc(c.Class || '-') + '<div class="gpn-muted">' + esc(c.School_Name || '') + '</div></td>' +
              '<td class="gpn-muted">' + esc(c.Source || '') + '</td>' +
              '<td>' + statusBadge(c.Status) + '</td>' +
            '</tr>'
          ).join('') +
          '</tbody></table>' +
        '</div>';
    }

    el.querySelector('#btnCtFilter').addEventListener('click', loadContacts);
    el.querySelector('#fCtSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') loadContacts(); });

    el.querySelector('#btnAddLead').addEventListener('click', () => {
      openModal('Add Contact / Inquiry Lead',
        '<form id="frmLead">' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="ldName">Student / Lead Name *</label><input class="gpn-input" id="ldName" required></div>' +
            '<div class="gpn-field"><label for="ldFather">Parent Name</label><input class="gpn-input" id="ldFather"></div>' +
          '</div>' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="ldPhone">10-Digit Mobile *</label><input class="gpn-input" id="ldPhone" inputmode="numeric" required placeholder="98XXXXXXXX"></div>' +
            '<div class="gpn-field"><label for="ldClass">Class</label><select class="gpn-select" id="ldClass">' + classOptions('', { includeAll: true, allValue: '', allLabel: 'Optional / Not Applicable' }) + '</select></div>' +
          '</div>' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="ldEmail">Email</label><input class="gpn-input" type="email" id="ldEmail"></div>' +
            '<div class="gpn-field"><label for="ldStatus">Tag / Status</label><select class="gpn-select" id="ldStatus"><option value="LEAD">LEAD</option><option value="ALUMNI">ALUMNI</option><option value="CUSTOMER">CUSTOMER</option></select></div>' +
          '</div>' +
          '<div class="gpn-field"><label for="ldSchool">School</label><input class="gpn-input" id="ldSchool"></div>' +
          '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold">Save to Permanent Directory</button></div>' +
        '</form>'
      );
      document.getElementById('frmLead').addEventListener('submit', async (e) => {
        e.preventDefault();
        const ph = document.getElementById('ldPhone').value.trim();
        if (!GPN.utils.isValidIndianPhone10(ph)) { toast('Enter a valid 10-digit Indian mobile number.', 'err'); return; }
        const r = await GPN.api('master.contacts.add', {
          Student_Name: document.getElementById('ldName').value.trim(),
          Father_Name: document.getElementById('ldFather').value.trim(),
          Phone: GPN.utils.cleanPhone10(ph),
          Class: document.getElementById('ldClass').value,
          Email: document.getElementById('ldEmail').value.trim(),
          Status: document.getElementById('ldStatus').value,
          School_Name: document.getElementById('ldSchool').value.trim()
        });
        if (r.ok) { closeModal(true); toast('Saved contact ' + r.data.Contact_ID, 'ok'); loadContacts(); }
        else toast(r.error, 'err');
      });
    });

    // Bulk Alumni / Historical Contact Import (#19)
    el.querySelector('#btnBulkAlumni').addEventListener('click', () => {
      openModal('Bulk Import Alumni & Historical Contacts (#19)',
        '<p class="gpn-muted" style="margin-top:0">Upload up to 300 past students, alumni, or inquiry leads at once with automatic phone deduplication.</p>' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="biStatus">Default Tag</label><select class="gpn-select" id="biStatus"><option value="ALUMNI">ALUMNI (Ex-Student)</option><option value="LEAD">LEAD</option><option value="CUSTOMER">CUSTOMER</option></select></div>' +
          '<div class="gpn-field"><label for="biSource">Source Label</label><input class="gpn-input" id="biSource" value="ALUMNI_BULK_IMPORT"></div>' +
        '</div>' +
        '<div class="gpn-field"><label for="biCsv">One Contact Per Line: <code>Name, Father Name, 10-Digit Phone, Class, School, Email</code></label>' +
        '<textarea class="gpn-textarea" id="biCsv" style="min-height:160px" placeholder="Rohan Verma, Suresh Verma, 9811223344, Class 12, Amity Noida, rohan@gmail.com"></textarea></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="button" class="gpn-btn gpn-btn-gold" id="btnRunAlumniImport">Import Now</button>' +
          '<label class="gpn-btn gpn-btn-outline" style="cursor:pointer">📂 Load CSV File<input type="file" id="biFile" accept=".csv,.txt" style="display:none"></label>' +
        '</div>' +
        '<div id="biOut" class="gpn-mt"></div>',
        { wide: true }
      );

      document.getElementById('biFile').addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          document.getElementById('biCsv').value = String(r.result || '').replace(/^Name,.*\r?\n/i, '').trim();
          toast('Loaded ' + f.name, 'ok');
        };
        r.readAsText(f);
      });

      document.getElementById('btnRunAlumniImport').addEventListener('click', async (e) => {
        const lines = document.getElementById('biCsv').value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        if (!lines.length) { toast('Paste at least one contact row.', 'warn'); return; }
        const contacts = lines.map((line) => {
          const p = line.split(',').map((x) => x.trim());
          return {
            Student_Name: p[0] || '',
            Father_Name: p[1] || '',
            Phone: p[2] || '',
            Class: p[3] || '',
            School_Name: p[4] || '',
            Email: p[5] || ''
          };
        });

        const btn = e.target;
        btn.disabled = true;
        btn.textContent = 'Importing ' + contacts.length + '...';
        const res = await GPN.api('master.contacts.bulkImport', {
          defaultStatus: document.getElementById('biStatus').value,
          source: document.getElementById('biSource').value.trim() || 'ALUMNI_BULK_IMPORT',
          contacts
        });
        btn.disabled = false;
        btn.textContent = 'Import Now';

        const out = document.getElementById('biOut');
        if (!res.ok) { out.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }
        out.innerHTML =
          '<div class="gpn-alert gpn-alert-ok">Imported / Updated: <strong>' + res.data.importedCount + '</strong> • Skipped / Errors: <strong>' + res.data.failedCount + '</strong></div>' +
          (res.data.errors && res.data.errors.length
            ? '<div class="gpn-alert gpn-alert-err">' + res.data.errors.slice(0, 15).map((x) => 'Row ' + x.row + ': ' + esc(x.error)).join('<br>') + '</div>'
            : '');
        loadContacts();
      });
    });

    loadContacts();
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-students'] = { render };
})();
