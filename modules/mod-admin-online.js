/* ============================================================================
 * GPN CENTRAL SYSTEM 2026 — Online & Exams Command Module
 * Covers: Online-Only Student Isolation (#29, #30), Locked Nursery-Class 12
 * Dropdowns (#28), Programme-Targeted Scheduling & Alarm-Clock Time Picker
 * (#29), Embedded Exam Room & Drive Answer Sheet Links in Subjective Grading
 * (#27), Razorpay Primary Wallet + Admin Manual Fallback + Full Admin Wallet
 * Authority (CREDIT / DEBIT / ZERO_OUT / HOLD / RELEASE / REFUND + Immutable
 * Ledger #7, #8, #31), Single-Letter 4-Digit IDs (#41).
 * ============================================================================ */

(function () {
  'use strict';

  const { esc, formatINR, statusBadge, classOptions, toast, openModal, closeModal, loading, empty } = GPN.ui;

  const HOURS_12 = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
  const MINS_5 = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

  function renderClock24Picker(prefix, defH, defM, defAp) {
    return (
      '<div class="gpn-flex" style="gap:4px;flex-wrap:nowrap">' +
        '<select class="gpn-select" id="' + prefix + 'H" style="padding:6px 4px;min-width:56px">' +
          HOURS_12.map((h) => '<option value="' + h + '"' + (h === defH ? ' selected' : '') + '>' + h + '</option>').join('') +
        '</select>' +
        '<select class="gpn-select" id="' + prefix + 'M" style="padding:6px 4px;min-width:58px">' +
          MINS_5.map((m) => '<option value="' + m + '"' + (m === defM ? ' selected' : '') + '>' + m + '</option>').join('') +
        '</select>' +
        '<select class="gpn-select" id="' + prefix + 'AP" style="padding:6px 4px;min-width:60px">' +
          '<option value="AM"' + (defAp === 'AM' ? ' selected' : '') + '>AM</option>' +
          '<option value="PM"' + (defAp === 'PM' ? ' selected' : '') + '>PM</option>' +
        '</select>' +
      '</div>'
    );
  }

  function readClockAs24h(prefix) {
    let h = parseInt(document.getElementById(prefix + 'H').value, 10) || 12;
    const m = document.getElementById(prefix + 'M').value || '00';
    const ap = document.getElementById(prefix + 'AP').value || 'PM';
    if (ap === 'PM' && h < 12) h += 12;
    if (ap === 'AM' && h === 12) h = 0;
    return String(h).padStart(2, '0') + ':' + m;
  }

  async function render(container, user) {
    const isSuper = user && user.role === 'SUPER_ADMIN';
    const isAdmin = user && (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN');
    let activeTab = 'tests';

    container.innerHTML =
      '<div class="gpn-subtabs">' +
        '<button type="button" class="gpn-subtab active" data-tab="tests">Online Tests &amp; Form Builder</button>' +
        '<button type="button" class="gpn-subtab" data-tab="eval">Subjective Evaluation</button>' +
        '<button type="button" class="gpn-subtab" data-tab="prog">Programmes &amp; Schedule</button>' +
        (isAdmin ? '<button type="button" class="gpn-subtab" data-tab="wallet">Wallet Authority &amp; Ledger</button>' : '') +
      '</div>' +
      '<div id="onContent">' + loading('Loading...') + '</div>';

    const contentEl = container.querySelector('#onContent');

    container.querySelectorAll('.gpn-subtab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-subtab').forEach((b) => b.classList.toggle('active', b === btn));
        loadTab();
      });
    });

    function loadTab() {
      if (activeTab === 'tests') return renderTests(contentEl, isAdmin);
      if (activeTab === 'eval') return renderEvaluation(contentEl);
      if (activeTab === 'prog') return renderProgrammes(contentEl, isAdmin);
      if (activeTab === 'wallet' && isAdmin) return renderWallet(contentEl, isSuper);
    }

    loadTab();
  }

  /* ---- 1. ONLINE TESTS & AUTOMATED GOOGLE FORM BUILDER (#27, #28, #29) ---- */
  async function renderTests(el, isAdmin) {
    el.innerHTML = loading('Loading online tests & programmes...');
    const [res, pRes, stRes] = await Promise.all([
      GPN.api('online.tests.list'),
      GPN.api('online.programmes.list'),
      GPN.api('online.students.list')
    ]);
    if (!res.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }

    const tests = (res.data && res.data.tests) || [];
    const progs = (pRes.ok && pRes.data && pRes.data.programmes) || [];
    const onlineStudents = (stRes.ok && stRes.data && stRes.data.students) || [];
    const progMap = {};
    progs.forEach((p) => { progMap[p.Programme_ID] = p; });

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">Online-Only Tests (' + tests.length + ')</h3>' +
          (isAdmin
            ? '<div class="gpn-flex">' +
                '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnManSub">✍ Manual Override Score</button>' +
                '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewTest">+ Create Online Test</button>' +
              '</div>'
            : '') +
        '</div>' +
        '<div class="gpn-scroll-frame">' +
          '<table class="gpn-table"><thead><tr>' +
            '<th>ID</th><th>Title / Programme / Class</th><th>Mode / Marks / Fee</th><th>Form / Paper</th><th>Status</th><th>Actions</th>' +
          '</tr></thead><tbody>' +
          (tests.length
            ? tests.map((t) => {
                const prg = progMap[t.Programme_ID];
                return (
                  '<tr>' +
                    '<td><strong>' + esc(t.Test_ID) + '</strong></td>' +
                    '<td>' +
                      '<div><strong>' + esc(t.Title) + '</strong></div>' +
                      '<div class="gpn-muted">' + esc(t.Class || '-') + (prg ? (' • ' + esc(prg.Name)) : '') + ' • Gap: ' + esc(t.Gap_Hours || 3) + 'h</div>' +
                    '</td>' +
                    '<td>' +
                      '<div>' + statusBadge(t.Exam_Mode || 'GOOGLE_FORM') + '</div>' +
                      '<div class="gpn-muted">' + esc(t.Total_Marks || 0) + 'm • ' + esc(t.Duration_Min || 45) + ' min • ' + formatINR(t.Price) + '</div>' +
                    '</td>' +
                    '<td>' +
                      (t.Form_URL ? '<div><a href="' + esc(t.Form_URL) + '" target="_blank" rel="noopener">Google Form ↗</a></div>' : '') +
                      (t.Question_Paper_URL ? '<div><a href="' + esc(t.Question_Paper_URL) + '" target="_blank" rel="noopener">Question Paper ↗</a></div>' : '') +
                      (!t.Form_URL && !t.Question_Paper_URL ? '<span class="gpn-muted">Not linked</span>' : '') +
                    '</td>' +
                    '<td>' + statusBadge(t.Status) + '</td>' +
                    '<td><div class="gpn-flex" style="flex-wrap:nowrap">' +
                      (isAdmin && !t.Form_ID && String(t.Status).toUpperCase() === 'DRAFT'
                        ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm btnBuildForm" data-id="' + esc(t.Test_ID) + '" data-title="' + esc(t.Title) + '">Build Form</button>'
                        : '') +
                      (isAdmin
                        ? '<select class="gpn-select selTestSt" data-id="' + esc(t.Test_ID) + '" style="width:124px;min-height:34px;padding:4px 6px;font-size:0.78rem">' +
                            ['DRAFT', 'AVAILABLE', 'CLOSED', 'EVALUATED', 'PUBLISHED'].map((s) => '<option value="' + s + '"' + (String(t.Status).toUpperCase() === s ? ' selected' : '') + '>' + s + '</option>').join('') +
                          '</select>'
                        : '') +
                      (t.Form_ID ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm btnSyncForm" data-id="' + esc(t.Test_ID) + '">Sync</button>' : '') +
                      (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnPubTest" data-id="' + esc(t.Test_ID) + '">Publish</button>' : '') +
                    '</div></td>' +
                  '</tr>'
                );
              }).join('')
            : '<tr><td colspan="6">' + empty('No online tests created yet.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>';

    const newBtn = el.querySelector('#btnNewTest');
    if (newBtn) {
      newBtn.addEventListener('click', () => {
        const progOpts = '<option value="">Optional — Select Programme</option>' +
          progs.map((p) => '<option value="' + esc(p.Programme_ID) + '">' + esc(p.Programme_ID) + ' — ' + esc(p.Name) + ' (' + esc(p.Class) + ')</option>').join('');

        openModal('Create Online Test',
          '<form id="frmOnTest">' +
            '<div class="gpn-field"><label for="ntTitle">Test Title *</label><input class="gpn-input" id="ntTitle" required placeholder="e.g. Class 10 Science Ch 1 Test"></div>' +
            '<div class="gpn-form-row gpn-mt">' +
              '<div class="gpn-field"><label for="ntClass">Class (Nursery–Class 12) *</label><select class="gpn-select" id="ntClass" required>' + classOptions('', { placeholder: 'Select Class...' }) + '</select></div>' +
              '<div class="gpn-field"><label for="ntProg">Target Online Programme</label><select class="gpn-select" id="ntProg">' + progOpts + '</select></div>' +
            '</div>' +
            '<div class="gpn-form-row">' +
              '<div class="gpn-field"><label for="ntSub">Subject</label><input class="gpn-input" id="ntSub" placeholder="Mathematics / Science"></div>' +
              '<div class="gpn-field"><label for="ntMode">Exam Delivery Mode (#27)</label><select class="gpn-select" id="ntMode">' +
                '<option value="GOOGLE_FORM">GOOGLE_FORM (Auto Quiz + Optional Upload)</option>' +
                '<option value="EMBEDDED_UPLOAD">EMBEDDED_UPLOAD (PDF Paper + Drive Upload)</option>' +
                '<option value="HYBRID">HYBRID (Embedded Form + Drive Answer Upload)</option>' +
              '</select></div>' +
            '</div>' +
            '<div class="gpn-field"><label for="ntPaper">Question Paper PDF / Drive Preview URL (for Embedded Room #27)</label><input class="gpn-input" id="ntPaper" placeholder="https://files.guidedpathnoida.in/... or Drive preview URL (optional)"></div>' +
            '<div class="gpn-form-row gpn-mt">' +
              '<div class="gpn-field"><label for="ntMarks">Total Marks (0 = auto)</label><input class="gpn-input" type="number" min="0" id="ntMarks" value="0"></div>' +
              '<div class="gpn-field"><label for="ntDur">Duration (min)</label><input class="gpn-input" type="number" min="5" id="ntDur" value="45"></div>' +
              '<div class="gpn-field"><label for="ntPrice">Wallet Fee (₹)</label><input class="gpn-input" type="number" min="0" id="ntPrice" value="0"></div>' +
              '<div class="gpn-field"><label for="ntGap">Retest Gap (hrs)</label><input class="gpn-input" type="number" min="1" id="ntGap" value="3"></div>' +
            '</div>' +
            '<div class="gpn-flex gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold">Create Draft Test</button></div>' +
          '</form>',
          { wide: true }
        );

        document.getElementById('frmOnTest').addEventListener('submit', async (e) => {
          e.preventDefault();
          const r = await GPN.api('online.tests.create', {
            Title: document.getElementById('ntTitle').value.trim(),
            Class: document.getElementById('ntClass').value,
            Subject_ID: document.getElementById('ntSub').value.trim(),
            Programme_ID: document.getElementById('ntProg').value,
            Exam_Mode: document.getElementById('ntMode').value,
            Question_Paper_URL: document.getElementById('ntPaper').value.trim(),
            Total_Marks: Number(document.getElementById('ntMarks').value || 0),
            Duration_Min: Number(document.getElementById('ntDur').value || 45),
            Price: Number(document.getElementById('ntPrice').value || 0),
            Gap_Hours: Number(document.getElementById('ntGap').value || 3)
          });
          if (r.ok) { closeModal(true); toast('Test ' + r.data.Test_ID + ' created.', 'ok'); renderTests(el, isAdmin); }
          else toast(r.error, 'err');
        });
      });
    }

    const manBtn = el.querySelector('#btnManSub');
    if (manBtn) {
      manBtn.addEventListener('click', () => {
        if (!tests.length) { toast('Create an online test first.', 'warn'); return; }
        const stuOpts = onlineStudents.length
          ? '<option value="">Select Online Student...</option>' +
            onlineStudents.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_ID) + ' — ' + esc(s.Student_Name) + ' (' + esc(s.Class) + ')</option>').join('')
          : '<option value="">No Online/Both students enrolled yet</option>';

        openModal('Manual Score Override (Online Students Only)',
          '<div class="gpn-alert">Use only when an Online student submitted outside the automated Exam Room (e.g., WhatsApp PDF exception). Offline students are strictly excluded (#29).</div>' +
          '<form id="frmManSub">' +
            '<div class="gpn-form-row">' +
              '<div class="gpn-field"><label for="msTest">Online Test *</label><select class="gpn-select" id="msTest" required>' +
                tests.map((t) => '<option value="' + esc(t.Test_ID) + '">' + esc(t.Test_ID) + ' — ' + esc(t.Title) + '</option>').join('') +
              '</select></div>' +
              '<div class="gpn-field"><label for="msSid">Online Student *</label><select class="gpn-select" id="msSid" required>' + stuOpts + '</select></div>' +
            '</div>' +
            '<div class="gpn-form-row">' +
              '<div class="gpn-field"><label for="msObt">Marks Obtained *</label><input class="gpn-input" type="number" step="0.5" min="0" id="msObt" required></div>' +
              '<div class="gpn-field"><label for="msMax">Max Marks</label><input class="gpn-input" type="number" id="msMax" placeholder="Defaults to Test Max"></div>' +
              '<div class="gpn-field"><label for="msDate">Test Date</label><input class="gpn-input" type="date" id="msDate"></div>' +
            '</div>' +
            '<div class="gpn-field"><label for="msEv">Evidence Drive / Reference Link (optional)</label><input class="gpn-input" id="msEv" placeholder="Drive URL / note"></div>' +
            '<label class="gpn-check-inline gpn-mt"><input type="checkbox" id="msPub" checked> Publish result to student dashboard &amp; leaderboard immediately</label>' +
            '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold">Save Manual Score</button></div>' +
          '</form>'
        );

        document.getElementById('frmManSub').addEventListener('submit', async (e) => {
          e.preventDefault();
          const r = await GPN.api('online.tests.manualSubmit', {
            testId: document.getElementById('msTest').value,
            studentId: document.getElementById('msSid').value,
            marksObtained: Number(document.getElementById('msObt').value),
            maxMarks: document.getElementById('msMax').value ? Number(document.getElementById('msMax').value) : undefined,
            testDate: document.getElementById('msDate').value,
            evidenceUrl: document.getElementById('msEv').value.trim(),
            publishNow: document.getElementById('msPub').checked
          });
          if (r.ok) { closeModal(true); toast('Saved! Score: ' + r.data.Percentage + '%', 'ok'); }
          else toast(r.error, 'err');
        });
      });
    }

    el.querySelectorAll('.btnBuildForm').forEach((btn) => {
      btn.addEventListener('click', () => openFormBuilderModal(btn.dataset.id, btn.dataset.title, () => renderTests(el, isAdmin)));
    });

    el.querySelectorAll('.selTestSt').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const r = await GPN.api('online.tests.setStatus', { testId: sel.dataset.id, status: sel.value });
        if (r.ok) { toast(sel.dataset.id + ' → ' + sel.value, 'ok'); renderTests(el, isAdmin); }
        else { toast(r.error, 'err'); renderTests(el, isAdmin); }
      });
    });

    el.querySelectorAll('.btnSyncForm').forEach((btn) => {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        btn.textContent = 'Syncing...';
        const r = await GPN.api('online.tests.sync', { testId: btn.dataset.id });
        btn.disabled = false;
        btn.textContent = 'Sync';
        if (r.ok) toast('Synced! Processed: ' + r.data.processed + ', Rejected: ' + r.data.rejected, 'ok');
        else toast(r.error, 'err');
      });
    });

    el.querySelectorAll('.btnPubTest').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Publish all graded results for ' + btn.dataset.id + ' to students & public leaderboard?')) return;
        const r = await GPN.api('online.results.publish', { testId: btn.dataset.id });
        if (r.ok) { toast('Published ' + r.data.published + ' result(s).', 'ok'); renderTests(el, isAdmin); }
        else toast(r.error, 'err');
      });
    });
  }

  function openFormBuilderModal(testId, title, onDone) {
    openModal('Auto-Generate Google Form — ' + testId,
      '<div class="gpn-alert">Creates a Quiz Google Form inside <strong>GPN-TESTS-DB</strong> with mandatory Student ID (e.g. S0001) &amp; 6-char Submission Code block.</div>' +
      '<p class="gpn-muted" style="font-size:0.8rem"><strong>Syntax (1 question per line):</strong><br>' +
      '<code>MCQ | Question text | OptA; OptB; OptC; OptD | CorrectIndex(0-3) | Marks</code><br>' +
      '<code>CHECK | Question | OptA; OptB; OptC | 0,2 | Marks</code><br>' +
      '<code>TF | Statement | true | Marks</code><br>' +
      '<code>ONE | One-word question | Key | Marks</code><br>' +
      '<code>SHORT | Short answer question | Marks</code> or <code>LONG | Long answer | Marks</code></p>' +
      '<form id="frmBuildQuiz">' +
        '<div class="gpn-field"><label for="fbTitle">Form Title</label><input class="gpn-input" id="fbTitle" value="' + esc(title) + '"></div>' +
        '<div class="gpn-field gpn-mt"><label for="fbBlock">Questions Block *</label><textarea class="gpn-textarea" id="fbBlock" style="min-height:180px" required placeholder="MCQ | What is HCF(12,18)? | 2; 3; 6; 12 | 2 | 1\nSHORT | Explain Euclid division lemma. | 3"></textarea></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt" id="btnRunBuildForm">Generate Google Form</button>' +
      '</form>',
      { wide: true }
    );

    document.getElementById('frmBuildQuiz').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btnRunBuildForm');
      btn.disabled = true;
      btn.textContent = 'Building Google Form...';

      const r = await GPN.api('online.tests.createForm', {
        testId,
        title: document.getElementById('fbTitle').value.trim(),
        questionsBlock: document.getElementById('fbBlock').value
      });

      btn.disabled = false;
      btn.textContent = 'Generate Google Form';
      if (!r.ok) { toast(r.error, 'err'); return; }

      closeModal(true);
      openModal('Google Form Created & Linked',
        '<p><strong>Total Marks:</strong> ' + esc(r.data.grandMax) + ' (Auto: ' + esc(r.data.autoMax) + ', Manual: ' + esc(r.data.manualMax) + ')</p>' +
        '<div class="gpn-flex"><a class="gpn-btn gpn-btn-primary" href="' + esc(r.data.Form_URL) + '" target="_blank" rel="noopener">Student Form URL ↗</a>' +
        '<a class="gpn-btn gpn-btn-outline" href="' + esc(r.data.Edit_URL) + '" target="_blank" rel="noopener">Edit in Google Forms ↗</a></div>' +
        (r.data.warnings && r.data.warnings.length ? '<div class="gpn-alert gpn-alert-warn gpn-mt">' + r.data.warnings.map(esc).join('<br>') + '</div>' : '')
      );
      onDone();
    });
  }

  /* ---- 2. SUBJECTIVE EVALUATION (Direct Drive Answer Sheet Link #27) ---- */
  async function renderEvaluation(el) {
    el.innerHTML = loading('Loading pending subjective evaluations...');
    const res = await GPN.api('online.eval.pending');
    if (!res.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }
    const list = (res.data && res.data.pending) || [];

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header"><h3 class="gpn-card-title">Pending Subjective &amp; Drive Upload Evaluations (' + list.length + ')</h3></div>' +
        '<div class="gpn-scroll-frame">' +
          '<table class="gpn-table"><thead><tr><th>Attempt</th><th>Test</th><th>Student</th><th>Uploaded Answer Sheet (#27)</th><th>Submitted At</th><th>Action</th></tr></thead><tbody>' +
          (list.length
            ? list.map((a) =>
                '<tr>' +
                  '<td><strong>' + esc(a.Attempt_ID) + '</strong><div class="gpn-muted">' + esc(a.Submission_Type || '') + '</div></td>' +
                  '<td><strong>' + esc(a.Test_Title || a.Test_ID) + '</strong><div class="gpn-muted">' + esc(a.Test_ID) + '</div></td>' +
                  '<td><strong>' + esc(a.Student_Name || a.Student_ID) + '</strong><div class="gpn-muted">' + esc(a.Student_ID) + ' • ' + esc(a.Class || '') + '</div></td>' +
                  '<td>' + (a.Answer_Sheet_URL
                    ? '<a class="gpn-btn gpn-btn-primary gpn-btn-sm" href="' + esc(a.Answer_Sheet_URL) + '" target="_blank" rel="noopener">📎 Open Drive Sheet ↗</a>'
                    : '<span class="gpn-muted">Form text answers</span>') + '</td>' +
                  '<td class="gpn-muted">' + esc(a.Submitted_At) + '</td>' +
                  '<td><button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm btnGradeAtt" data-id="' + esc(a.Attempt_ID) + '">Grade Answers</button></td>' +
                '</tr>'
              ).join('')
            : '<tr><td colspan="6">' + empty('All submitted attempts are evaluated!') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>';

    el.querySelectorAll('.btnGradeAtt').forEach((btn) => {
      btn.addEventListener('click', () => openEvalModal(btn.dataset.id, () => renderEvaluation(el)));
    });
  }

  async function openEvalModal(attemptId, onDone) {
    openModal('Grade Attempt — ' + attemptId, loading('Loading student answers...'), { wide: true });
    const res = await GPN.api('online.eval.get', { attemptId });
    const body = document.getElementById('gpnModalBody');
    if (!res.ok) { body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }

    const attempt = (res.data && res.data.attempt) || {};
    const answers = (res.data && res.data.answers) || [];
    const manual = answers.filter((a) => a.Evaluation_Mode === 'MANUAL');
    const autoSum = answers.filter((a) => a.Evaluation_Mode === 'AUTO').reduce((s, a) => s + Number(a.Auto_Marks || 0), 0);

    body.innerHTML =
      '<div class="gpn-alert">' +
        '<div>Auto-graded MCQ score: <strong>' + autoSum + '</strong> • Subjective items: <strong>' + manual.length + '</strong></div>' +
        (attempt.Answer_Sheet_URL
          ? '<div class="gpn-mt"><a class="gpn-btn gpn-btn-primary gpn-btn-sm" href="' + esc(attempt.Answer_Sheet_URL) + '" target="_blank" rel="noopener">📎 Open Uploaded Answer Sheet (' + esc(attempt.Answer_Sheet_Name || 'Drive File') + ') ↗</a></div>'
          : '') +
      '</div>' +
      '<div class="gpn-scroll-frame compact">' +
      (manual.length
        ? manual.map((a) =>
            '<div class="gpn-card evRow" data-aid="' + esc(a.Answer_ID) + '" style="margin:8px">' +
              '<div><strong>' + esc(a.Question_Title) + '</strong> <span class="gpn-badge gpn-badge-gold">Max: ' + esc(a.Max_Points || '?') + '</span></div>' +
              '<div style="background:#081529;padding:10px;border-radius:8px;margin:8px 0;white-space:pre-wrap;word-break:break-word">' + esc(a.Student_Answer || '(Blank)') + '</div>' +
              '<div class="gpn-form-row">' +
                '<div class="gpn-field"><label>Marks Awarded</label><input class="gpn-input evMark" type="number" step="0.5" min="0" value="' + esc(a.Manual_Marks !== '' ? a.Manual_Marks : 0) + '"></div>' +
                '<div class="gpn-field"><label>Evaluator Remark</label><input class="gpn-input evRem" value="' + esc(a.Evaluator_Remark || '') + '" placeholder="Feedback"></div>' +
              '</div>' +
            '</div>'
          ).join('')
        : empty('No manual questions in this attempt.')) +
      '</div>' +
      '<div class="gpn-flex gpn-mt">' +
        '<button type="button" class="gpn-btn gpn-btn-gold" id="btnSaveEval">Save Marks</button>' +
        '<button type="button" class="gpn-btn gpn-btn-ok" id="btnSavePubEval">Save &amp; Publish Result</button>' +
      '</div>';

    async function saveEval(publishAfter) {
      const evaluations = Array.from(body.querySelectorAll('.evRow')).map((row) => ({
        answerId: row.dataset.aid,
        marks: Number(row.querySelector('.evMark').value || 0),
        remark: row.querySelector('.evRem').value.trim()
      }));
      const sv = await GPN.api('online.eval.submit', { attemptId, evaluations });
      if (!sv.ok) { toast(sv.error, 'err'); return; }
      if (publishAfter) {
        await GPN.api('online.results.publish', { attemptId });
        toast('Evaluated & Published! Total: ' + sv.data.totalObtained + '/' + sv.data.maxMarks, 'ok');
      } else {
        toast('Saved! Total: ' + sv.data.totalObtained + '/' + sv.data.maxMarks, 'ok');
      }
      closeModal(true);
      onDone();
    }

    document.getElementById('btnSaveEval').addEventListener('click', () => saveEval(false));
    document.getElementById('btnSavePubEval').addEventListener('click', () => saveEval(true));
  }

  /* ---- 3. PROGRAMMES, ONLINE-ONLY ENROLMENTS & PROGRAMME-TARGETED SCHEDULE (#28, #29, #30) ---- */
  async function renderProgrammes(el, isAdmin) {
    el.innerHTML = loading('Loading programmes, online students & schedule...');
    const [pRes, sRes, stRes, tRes] = await Promise.all([
      GPN.api('online.programmes.list'),
      GPN.api('online.sessions.list'),
      GPN.api('online.students.list'),
      GPN.api('online.tests.list')
    ]);
    const progs = (pRes.ok && pRes.data && pRes.data.programmes) || [];
    const sess = (sRes.ok && sRes.data && sRes.data.sessions) || [];
    const onlineStudents = (stRes.ok && stRes.data && stRes.data.students) || [];
    const tests = (tRes.ok && tRes.data && tRes.data.tests) || [];
    const progMap = {};
    progs.forEach((p) => { progMap[p.Programme_ID] = p; });

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">Online Programmes (' + progs.length + ') • Online-Only Students: ' + onlineStudents.length + '</h3>' +
          (isAdmin
            ? '<div class="gpn-flex">' +
                '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnEnrolSt">+ Enrol Online Student</button>' +
                '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewProg">+ Create Programme</button>' +
              '</div>'
            : '') +
        '</div>' +
        '<div class="gpn-scroll-frame compact">' +
          '<table class="gpn-table"><thead><tr><th>ID</th><th>Programme</th><th>Class / Board</th><th>Weeks</th><th>Status</th></tr></thead><tbody>' +
          (progs.length
            ? progs.map((p) => '<tr><td><strong>' + esc(p.Programme_ID) + '</strong></td><td><strong>' + esc(p.Name) + '</strong></td><td>' + esc(p.Class) + ' • ' + esc(p.Board) + '</td><td>' + esc(p.Num_Weeks) + 'w</td><td>' + statusBadge(p.Status) + '</td></tr>').join('')
            : '<tr><td colspan="5">' + empty('No programmes created yet.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>' +
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">Programme Classes, 1-on-1 &amp; Dual-Window Exam Schedule (' + sess.length + ')</h3>' +
          (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnNewSess">+ Schedule Session / Exam Window</button>' : '') +
        '</div>' +
        '<div class="gpn-scroll-frame compact">' +
          '<table class="gpn-table"><thead><tr><th>ID</th><th>Date &amp; Time</th><th>Type</th><th>Programme / Online Student / Test</th><th>Link</th><th>Status</th></tr></thead><tbody>' +
          (sess.length
            ? sess.map((s) => {
                const prg = progMap[s.Programme_ID];
                return (
                  '<tr>' +
                    '<td><strong>' + esc(s.Session_ID) + '</strong></td>' +
                    '<td style="white-space:nowrap"><strong>' + esc(s.Date) + '</strong> ' + esc(s.Start_Time) + '–' + esc(s.End_Time) + '</td>' +
                    '<td>' + statusBadge(s.Type) + '</td>' +
                    '<td>' +
                      (prg ? '<span class="gpn-badge gpn-badge-gold">' + esc(prg.Name) + '</span> ' : '') +
                      (s.Student_ID ? '<strong>' + esc(s.Student_ID) + '</strong>' : '<span class="gpn-muted">Programme Cohort</span>') +
                      (s.Ref_ID ? ' • Test: <code>' + esc(s.Ref_ID) + '</code>' : '') +
                    '</td>' +
                    '<td>' + (s.Meeting_Link ? '<a href="' + esc(s.Meeting_Link) + '" target="_blank" rel="noopener">Join ↗</a>' : '-') + '</td>' +
                    '<td>' + statusBadge(s.Status) + '</td>' +
                  '</tr>'
                );
              }).join('')
            : '<tr><td colspan="6">' + empty('No sessions scheduled yet.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>';

    if (!isAdmin) return;

    el.querySelector('#btnNewProg').addEventListener('click', () => {
      openModal('Create Online Programme',
        '<form id="frmProg">' +
          '<div class="gpn-field"><label for="prName">Programme Name *</label><input class="gpn-input" id="prName" required placeholder="e.g. Class 10 Board Booster Online"></div>' +
          '<div class="gpn-form-row gpn-mt">' +
            '<div class="gpn-field"><label for="prCls">Class (Nursery–Class 12) *</label><select class="gpn-select" id="prCls" required>' + classOptions('', { placeholder: 'Select Class...' }) + '</select></div>' +
            '<div class="gpn-field"><label for="prBrd">Board</label><select class="gpn-select" id="prBrd">' +
              ['CBSE', 'ICSE', 'UP Board', 'IB', 'Other'].map((b) => '<option value="' + b + '">' + b + '</option>').join('') +
            '</select></div>' +
            '<div class="gpn-field"><label for="prWks">Duration (Weeks)</label><input class="gpn-input" type="number" min="1" id="prWks" value="12"></div>' +
          '</div>' +
          '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold">Create Programme</button></div>' +
        '</form>'
      );
      document.getElementById('frmProg').addEventListener('submit', async (e) => {
        e.preventDefault();
        const r = await GPN.api('online.programmes.create', {
          Name: document.getElementById('prName').value.trim(),
          Class: document.getElementById('prCls').value,
          Board: document.getElementById('prBrd').value,
          Num_Weeks: Number(document.getElementById('prWks').value || 12)
        });
        if (r.ok) { closeModal(true); toast('Created ' + r.data.Programme_ID, 'ok'); renderProgrammes(el, isAdmin); }
        else toast(r.error, 'err');
      });
    });

    el.querySelector('#btnEnrolSt').addEventListener('click', () => {
      if (!progs.length) { toast('Create an Online Programme first.', 'warn'); return; }
      const stuOpts = onlineStudents.length
        ? '<option value="">Select Online / Both Student...</option>' +
          onlineStudents.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_ID) + ' — ' + esc(s.Student_Name) + ' (' + esc(s.Class) + ' • ' + esc(s.Mode) + ')</option>').join('')
        : '<option value="">No Online/Both students found (set Mode=ONLINE or BOTH in Students tab)</option>';

      openModal('Enrol Online Student in Programme (#30)',
        '<div class="gpn-alert">Strictly shows <strong>Online / Both</strong> mode students only — Offline-only students are isolated and excluded.</div>' +
        '<form id="frmEnr">' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="enSid">Online Student *</label><select class="gpn-select" id="enSid" required>' + stuOpts + '</select></div>' +
            '<div class="gpn-field"><label for="enPrg">Programme *</label><select class="gpn-select" id="enPrg" required>' +
              progs.map((p) => '<option value="' + esc(p.Programme_ID) + '">' + esc(p.Programme_ID) + ' — ' + esc(p.Name) + ' (' + esc(p.Class) + ')</option>').join('') +
            '</select></div>' +
          '</div>' +
          '<div class="gpn-field"><label for="enStart">Start Date (blank = today IST)</label><input class="gpn-input" type="date" id="enStart"></div>' +
          '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold">Enrol Student</button></div>' +
        '</form>'
      );
      document.getElementById('frmEnr').addEventListener('submit', async (e) => {
        e.preventDefault();
        const r = await GPN.api('online.enrolments.create', {
          Student_ID: document.getElementById('enSid').value,
          Programme_ID: document.getElementById('enPrg').value,
          Start_Date: document.getElementById('enStart').value
        });
        if (r.ok) { closeModal(true); toast('Enrolled ' + r.data.Enrolment_ID, 'ok'); renderProgrammes(el, isAdmin); }
        else toast(r.error, 'err');
      });
    });

    el.querySelector('#btnNewSess').addEventListener('click', () => {
      const todayIso = new Date().toISOString().slice(0, 10);
      const progOpts = '<option value="">Select Target Programme...</option>' +
        progs.map((p) => '<option value="' + esc(p.Programme_ID) + '">' + esc(p.Programme_ID) + ' — ' + esc(p.Name) + ' (' + esc(p.Class) + ')</option>').join('');
      const stuOpts = '<option value="">Whole Programme Cohort (No Single Student)</option>' +
        onlineStudents.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_ID) + ' — ' + esc(s.Student_Name) + ' (' + esc(s.Class) + ')</option>').join('');
      const testOpts = '<option value="">Select Online Test (for Type = Test)...</option>' +
        tests.map((t) => '<option value="' + esc(t.Test_ID) + '">' + esc(t.Test_ID) + ' — ' + esc(t.Title) + ' (' + esc(t.Class) + ')</option>').join('');

      openModal('Schedule Programme Session / Dual-Window Test (#29)',
        '<form id="frmSess">' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="scType">Session Type *</label><select class="gpn-select" id="scType"><option value="Class">Online Class</option><option value="1-on-1">1-on-1 Doubt Session</option><option value="Test">Test (Activates 3-hr Dual Window)</option><option value="Revision">Revision</option></select></div>' +
            '<div class="gpn-field"><label for="scDate">Date *</label><input class="gpn-input" type="date" id="scDate" value="' + todayIso + '" required></div>' +
          '</div>' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="scProg">Target Online Programme *</label><select class="gpn-select" id="scProg" required>' + progOpts + '</select></div>' +
            '<div class="gpn-field"><label for="scSid">Specific Online Student (1-on-1 only)</label><select class="gpn-select" id="scSid">' + stuOpts + '</select></div>' +
          '</div>' +
          '<div class="gpn-field"><label for="scRef">Linked Online Test (when Type = Test)</label><select class="gpn-select" id="scRef">' + testOpts + '</select></div>' +
          '<div class="gpn-field gpn-mt">' +
            '<label>Timing (Alarm-Clock Picker)</label>' +
            '<div class="gpn-time-picker">' +
              renderClock24Picker('scSt', '5', '00', 'PM') +
              '<span class="gpn-time-sep">to</span>' +
              renderClock24Picker('scEn', '6', '00', 'PM') +
            '</div>' +
          '</div>' +
          '<div class="gpn-field gpn-mt"><label for="scLink">Meeting Link (optional)</label><input class="gpn-input" id="scLink" placeholder="https://meet.google.com/..."></div>' +
          '<div class="gpn-field gpn-mt"><label for="scNotes">Notes</label><input class="gpn-input" id="scNotes"></div>' +
          '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold">Save Schedule</button></div>' +
        '</form>',
        { wide: true }
      );

      document.getElementById('frmSess').addEventListener('submit', async (e) => {
        e.preventDefault();
        const tp = document.getElementById('scType').value;
        const refId = document.getElementById('scRef').value;
        if (tp === 'Test' && !refId) { toast('Select a Linked Online Test when scheduling a Test window.', 'warn'); return; }

        const r = await GPN.api('online.sessions.create', {
          Type: tp,
          Date: document.getElementById('scDate').value,
          Start_Time: readClockAs24h('scSt'),
          End_Time: readClockAs24h('scEn'),
          Programme_ID: document.getElementById('scProg').value,
          Student_ID: document.getElementById('scSid').value,
          Ref_ID: refId,
          Meeting_Link: document.getElementById('scLink').value.trim(),
          Notes: document.getElementById('scNotes').value.trim()
        });
        if (r.ok) { closeModal(true); toast('Scheduled ' + r.data.Session_ID, 'ok'); renderProgrammes(el, isAdmin); }
        else toast(r.error, 'err');
      });
    });
  }

  /* ---- 4. FULL ADMIN WALLET AUTHORITY & LIVE AUDIT LEDGER (#7, #8, #31) ---- */
  async function renderWallet(el, isSuper) {
    el.innerHTML = loading('Loading online students & wallet ledger...');
    const [stRes, ledRes] = await Promise.all([
      GPN.api('online.students.list'),
      GPN.api('online.wallet.ledger', { limit: 100 })
    ]);
    const onlineStudents = (stRes.ok && stRes.data && stRes.data.students) || [];
    const entries = (ledRes.ok && ledRes.data && ledRes.data.entries) || [];

    const stuOpts = '<option value="">Select Online Student...</option>' +
      onlineStudents.map((s) =>
        '<option value="' + esc(s.Student_ID) + '" data-bal="' + esc(s.Wallet_Balance || 0) + '" data-status="' + esc(s.Wallet_Status || 'ACTIVE') + '">' +
          esc(s.Student_ID) + ' — ' + esc(s.Student_Name) + ' (' + esc(s.Class) + ') • Bal: ' + formatINR(s.Wallet_Balance || 0) +
          (s.Wallet_Status === 'HELD' ? ' [ON HOLD]' : '') +
        '</option>'
      ).join('');

    const actionOptions = isSuper
      ? '<option value="CREDIT">CREDIT — Manual Fallback Top-Up (Cash/UPI/Bank)</option>' +
        '<option value="DEBIT">DEBIT — Manual Deduction (Dispute / Adjustment)</option>' +
        '<option value="HOLD">HOLD / FREEZE — Block Wallet Spending</option>' +
        '<option value="RELEASE">RELEASE / UNHOLD — Re-enable Spending</option>' +
        '<option value="REFUND">REFUND — Wallet Credit / Bank Refund Audit</option>' +
        '<option value="ZERO_OUT">ZERO_OUT — Reset Balance to ₹0 (Settlement)</option>'
      : '<option value="CREDIT">CREDIT — Manual Fallback Top-Up (Cash/UPI/Bank)</option>';

    el.innerHTML =
      '<div class="gpn-alert">' +
        '<div><strong>Primary Flow (#7):</strong> Online students recharge their own wallet via <strong>Razorpay Checkout</strong> on the Student Portal (auto-credited by webhook; Cash is never shown to students).</div>' +
        '<div class="gpn-muted"><strong>Admin Authority (#8, #31):</strong> Use this panel strictly for audited office Manual Fallback top-ups (walk-in neighbor/UPI exceptions) and Super Admin (T0001) dispute controls (Debit, Hold/Freeze, Refund, Zero-Out).</div>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">Admin Wallet Control Desk (#31)</h3>' +
          '<span id="wlLiveChip" class="gpn-badge gpn-badge-info">Select a student</span>' +
        '</div>' +
        '<form id="frmWalletAdj">' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="wlSid">Online Student (S0001+) *</label><select class="gpn-select" id="wlSid" required>' + stuOpts + '</select></div>' +
            '<div class="gpn-field"><label for="wlAction">Wallet Operation *</label><select class="gpn-select" id="wlAction">' + actionOptions + '</select></div>' +
          '</div>' +
          '<div class="gpn-form-row" id="wlAmtRow">' +
            '<div class="gpn-field"><label for="wlAmt">Amount (₹) *</label><input class="gpn-input" type="number" min="1" step="1" id="wlAmt" placeholder="e.g. 500"></div>' +
            '<div class="gpn-field"><label for="wlMeth">Mode / Channel</label><select class="gpn-select" id="wlMeth"><option value="UPI">UPI</option><option value="CASH">CASH (Office Fallback)</option><option value="BANK">BANK TRANSFER</option><option value="RAZORPAY">RAZORPAY REFUND</option></select></div>' +
            '<div class="gpn-field gpn-hidden" id="wlRefModeWrap"><label for="wlRefMode">Refund Settlement</label><select class="gpn-select" id="wlRefMode"><option value="WALLET_CREDIT">Credit Back to Wallet (+₹)</option><option value="EXTERNAL_BANK">Paid Out via Bank/UPI (-₹)</option></select></div>' +
          '</div>' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="wlReason">Mandatory Audit Reason *</label><input class="gpn-input" id="wlReason" required minlength="3" placeholder="e.g. Office cash fallback / Dispute settlement / Refund ref"></div>' +
            '<div class="gpn-field"><label for="wlRef">UTR / Order / Ticket Reference</label><input class="gpn-input" id="wlRef" placeholder="Optional UTR or receipt ref"></div>' +
          '</div>' +
          '<div class="gpn-hidden gpn-mb" id="wlZeroConfirmWrap">' +
            '<label class="gpn-check-inline" style="color:var(--gpn-err);font-weight:700"><input type="checkbox" id="wlZeroConfirm"> I confirm resetting this student\'s entire wallet balance to ₹0 (audited, irreversible).</label>' +
          '</div>' +
          '<button type="submit" class="gpn-btn gpn-btn-gold" id="btnRunWlAdj">Execute Audited Wallet Action</button>' +
        '</form>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">Immutable Wallet Audit Ledger (Latest ' + entries.length + ')</h3>' +
          '<div class="gpn-flex">' +
            '<select class="gpn-select" id="wlFilterSid" style="max-width:200px;min-height:36px">' +
              '<option value="ALL">All Students</option>' +
              onlineStudents.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_ID) + ' — ' + esc(s.Student_Name) + '</option>').join('') +
            '</select>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnWlRefresh">↻ Refresh</button>' +
          '</div>' +
        '</div>' +
        '<div id="wlLedgerHost"></div>' +
      '</div>';

    const sidSel = el.querySelector('#wlSid');
    const actSel = el.querySelector('#wlAction');
    const amtRow = el.querySelector('#wlAmtRow');
    const amtInp = el.querySelector('#wlAmt');
    const refModeWrap = el.querySelector('#wlRefModeWrap');
    const zeroWrap = el.querySelector('#wlZeroConfirmWrap');
    const liveChip = el.querySelector('#wlLiveChip');

    function syncActionFields() {
      const a = actSel.value;
      const needsAmount = ['CREDIT', 'DEBIT', 'REFUND'].includes(a);
      amtRow.classList.toggle('gpn-hidden', !needsAmount);
      amtInp.required = needsAmount;
      refModeWrap.classList.toggle('gpn-hidden', a !== 'REFUND');
      zeroWrap.classList.toggle('gpn-hidden', a !== 'ZERO_OUT');
    }

    function syncSelectedStudentChip() {
      const opt = sidSel.options[sidSel.selectedIndex];
      if (!opt || !opt.value) {
        liveChip.className = 'gpn-badge gpn-badge-info';
        liveChip.textContent = 'Select a student';
        return;
      }
      const st = opt.dataset.status || 'ACTIVE';
      liveChip.className = 'gpn-badge ' + (st === 'HELD' ? 'gpn-badge-err' : 'gpn-badge-ok');
      liveChip.textContent = opt.value + ' • Bal: ' + formatINR(opt.dataset.bal || 0) + ' • ' + st;
    }

    actSel.addEventListener('change', syncActionFields);
    sidSel.addEventListener('change', syncSelectedStudentChip);
    syncActionFields();

    function drawLedgerTable(list) {
      const host = el.querySelector('#wlLedgerHost');
      if (!list.length) { host.innerHTML = empty('No wallet ledger transactions recorded yet.'); return; }
      host.innerHTML =
        '<div class="gpn-scroll-frame">' +
          '<table class="gpn-table"><thead><tr><th>Entry</th><th>Date (IST)</th><th>Student</th><th>Type</th><th>Delta</th><th>Before → After</th><th>Status</th><th>Method / Ref / Reason</th><th>Actor</th></tr></thead><tbody>' +
          list.map((w) => {
            const amt = Number(w.Amount || 0);
            const deltaColor = amt > 0 ? 'var(--gpn-ok)' : (amt < 0 ? 'var(--gpn-err)' : 'var(--gpn-muted)');
            return (
              '<tr>' +
                '<td><strong>' + esc(w.Entry_ID) + '</strong></td>' +
                '<td style="white-space:nowrap" class="gpn-muted">' + esc(w.Entry_Date) + '</td>' +
                '<td><strong>' + esc(w.Student_ID) + '</strong></td>' +
                '<td>' + statusBadge(w.Type) + '</td>' +
                '<td style="font-weight:700;color:' + deltaColor + '">' + (amt > 0 ? '+' : '') + formatINR(amt) + '</td>' +
                '<td style="white-space:nowrap">' + formatINR(w.Balance_Before || 0) + ' → <strong>' + formatINR(w.Balance_After || 0) + '</strong></td>' +
                '<td>' + statusBadge(w.Wallet_Status || 'ACTIVE') + '</td>' +
                '<td><div>' + esc(w.Reason || w.Notes || '-') + '</div><div class="gpn-muted">' + esc(w.Method || '') + (w.Reference ? (' • ' + esc(w.Reference)) : '') + '</div></td>' +
                '<td><strong>' + esc(w.Created_By || 'SYSTEM') + '</strong></td>' +
              '</tr>'
            );
          }).join('') +
          '</tbody></table>' +
        '</div>';
    }

    drawLedgerTable(entries);

    async function reloadLedgerOnly() {
      const sid = el.querySelector('#wlFilterSid').value;
      const r = await GPN.api('online.wallet.ledger', { studentId: sid, limit: 100 });
      if (r.ok) drawLedgerTable((r.data && r.data.entries) || []);
    }

    el.querySelector('#wlFilterSid').addEventListener('change', reloadLedgerOnly);
    el.querySelector('#btnWlRefresh').addEventListener('click', () => renderWallet(el, isSuper));

    el.querySelector('#frmWalletAdj').addEventListener('submit', async (e) => {
      e.preventDefault();
      const action = actSel.value;
      if (action === 'ZERO_OUT' && !el.querySelector('#wlZeroConfirm').checked) {
        toast('Please tick the Zero-Out double confirmation checkbox.', 'warn');
        return;
      }

      const btn = el.querySelector('#btnRunWlAdj');
      btn.disabled = true;
      btn.textContent = 'Processing...';

      const r = await GPN.api('online.wallet.adjust', {
        studentId: sidSel.value,
        action: action,
        amount: amtInp.value ? Number(amtInp.value) : 0,
        method: el.querySelector('#wlMeth').value,
        refundMode: el.querySelector('#wlRefMode').value,
        reason: el.querySelector('#wlReason').value.trim(),
        reference: el.querySelector('#wlRef').value.trim(),
        confirmZeroOut: el.querySelector('#wlZeroConfirm').checked
      });

      btn.disabled = false;
      btn.textContent = 'Execute Audited Wallet Action';

      if (r.ok) {
        toast(action + ' complete (' + r.data.Entry_ID + ') • New Bal: ' + formatINR(r.data.Balance_After) + ' [' + r.data.Wallet_Status + ']', 'ok');
        renderWallet(el, isSuper);
      } else {
        toast(r.error || 'Wallet adjustment failed.', 'err');
      }
    });
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-online'] = { render };
})();
