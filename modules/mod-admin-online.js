/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.3.2 — Phase 4)
 * Module: admin-online (mod-admin-online.js)
 * Online Tests & 0.1ms Auto-Prefill Form Builder, Subjective Evaluation (0-Mark
 * Safe) + Board 2 Online Leaderboard, Programmes (PAY_PER_TEST | PREPAID_BUNDLE)
 * & Dual-Window Exam Schedule (EWxxxx), Private R2 Online Study Material (SMxxxx),
 * Full Admin Wallet Authority (T0001), Self-Reg Approvals & Programme Requests.
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, todayISTStr, classOptionsHtml, statusBadge, toast,
    openModal, closeModal, confirm: confirmDialog, loading, empty, skeletonCards
  } = GPN.ui;

  function cleanR2Client(val) {
    return String(val || '').trim().replace(/^https?:\/\/[^/]+\//i, '').replace(/^\/+/, '');
  }

  /* ==========================================================================
   * MODULE ENTRY POINT
   * ========================================================================== */
  async function render(container, user) {
    const isSuper = user && user.role === 'SUPER_ADMIN';
    const isAdmin = isSuper || (user && user.role === 'ADMIN');
    let activeTab = 'tests';

    container.innerHTML =
      '<div class="gpn-tabs">' +
      '<button type="button" class="gpn-tab-btn active" data-tab="tests">💻 Tests &amp; Forms</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="eval">✍️ Eval &amp; Board 2</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="prog">📅 Programmes &amp; Windows</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="material">🔐 Study Material</button>' +
      (isAdmin ? '<button type="button" class="gpn-tab-btn" data-tab="wallet">👛 Wallet Authority</button>' : '') +
      '<button type="button" class="gpn-tab-btn" data-tab="approvals">⏳ Approvals &amp; Requests</button>' +
      '</div>' +
      '<div id="onBody">' + skeletonCards(3) + '</div>';

    const bodyEl = container.querySelector('#onBody');

    container.querySelectorAll('.gpn-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        loadTab();
      });
    });

    function loadTab() {
      if (activeTab === 'tests') return renderTestsTab(bodyEl, isAdmin);
      if (activeTab === 'eval') return renderEvalAndBoardTab(bodyEl);
      if (activeTab === 'prog') return renderProgrammesAndWindowsTab(bodyEl, isAdmin);
      if (activeTab === 'material') return renderMaterialTab(bodyEl, isAdmin);
      if (activeTab === 'wallet' && isAdmin) return renderWalletTab(bodyEl, isSuper);
      if (activeTab === 'approvals') return renderApprovalsAndRequestsTab(bodyEl, isAdmin);
    }

    loadTab();
  }

  /* ==========================================================================
   * TAB 1: ONLINE TESTS & 0.1ms FORM BUILDER (3D CARDS + ACTION PICKER)
   * ========================================================================== */
  async function renderTestsTab(el, isAdmin) {
    el.innerHTML = skeletonCards(3);
    const [tRes, pRes, stRes] = await Promise.all([
      GPN.api('online.tests.list'),
      GPN.api('online.programmes.list'),
      GPN.api('online.students.list', {})
    ]);
    const tests = (tRes.ok && tRes.data && tRes.data.tests) || [];
    const progs = (pRes.ok && pRes.data && pRes.data.programmes) || [];
    const onStudents = (stRes.ok && stRes.data && stRes.data.students) || [];
    const pMap = {};
    progs.forEach((p) => { pMap[p.Programme_ID] = p.Name; });

    el.innerHTML =
      '<div class="gpn-card">' +
      '<div class="gpn-card-header">' +
      '<h3 class="gpn-card-title">💻 Online Assessments (' + tests.length + ')</h3>' +
      '<div class="gpn-flex">' +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnManSub">✍ Manual Score Entry</button>' +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewOnTest">+ Create Online Test</button>' +
      '</div></div>' +

      (tests.length
        ? '<div class="gpn-grid gpn-grid-2">' +
          tests.map((t) => {
            const hasForm = Boolean(t.Form_ID);
            const hasPrefill = Boolean(t.Form_Prefill_Template_URL);
            return (
              '<div class="gpn-card" style="padding:14px;margin:0">' +
              '<div class="gpn-between" style="align-items:flex-start">' +
              '<div>' +
              '<div style="font-weight:800;color:#FFF">' + esc(t.Title) + ' <span class="gpn-badge gpn-badge-gold">' + esc(t.Test_ID) + '</span></div>' +
              '<div class="gpn-muted" style="font-size:0.8rem">' + esc(t.Class) + ' • ' + esc(t.Test_Type || 'MINOR') + ' • ' + esc(t.Exam_Mode || 'GOOGLE_FORM') + '</div>' +
              '</div>' +
              statusBadge(t.Status) +
              '</div>' +
              '<div style="font-size:0.82rem;margin:8px 0">' +
              '<div>🎯 Max: <strong>' + esc(t.Total_Marks || 0) + '</strong> • ⏱ ' + esc(t.Duration_Min || 45) + ' min • 💰 ' + formatINR(t.Price || 0) + ' • Gap: ' + esc(t.Gap_Hours || 3) + 'h</div>' +
              '<div class="gpn-muted" style="font-size:0.78rem">Programme: ' + esc(t.Programme_ID ? (pMap[t.Programme_ID] || t.Programme_ID) : 'Open Class Test') + '</div>' +
              '<div class="gpn-flex gpn-mt-sm">' +
              (t.Form_URL ? '<a class="gpn-badge gpn-badge-ok" href="' + esc(t.Form_URL) + '" target="_blank" rel="noopener noreferrer">Google Form ↗</a>' : '<span class="gpn-badge gpn-badge-warn">No Form Yet</span>') +
              (hasPrefill ? '<span class="gpn-badge gpn-badge-info">⚡ 0.1ms Auto-Prefill Ready</span>' : '') +
              (t.Question_Paper_URL ? '<a class="gpn-badge gpn-badge-info" href="' + esc(t.Question_Paper_URL) + '" target="_blank" rel="noopener noreferrer">Question Paper ↗</a>' : '') +
              '</div></div>' +
              '<div class="gpn-flex" style="margin-top:8px">' +
              '<select class="gpn-select onTAct" data-id="' + esc(t.Test_ID) + '" style="flex:1;min-width:150px">' +
              (!hasForm && String(t.Status).toUpperCase() === 'DRAFT' ? '<option value="buildForm">⚡ Auto-Build Google Form</option>' : '') +
              '<option value="status">🔄 Change Status (DRAFT/AVAILABLE/...)</option>' +
              (hasForm ? '<option value="sync">↻ Sync Form Submissions</option>' : '') +
              '<option value="publish">📢 Publish Evaluated Results</option>' +
              '<option value="edit">✏ Edit Test Details</option>' +
              (isAdmin ? '<option value="delete">🗑 Delete Test</option>' : '') +
              '</select>' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm btnOnTGo" data-id="' + esc(t.Test_ID) + '">Go</button>' +
              '</div></div>'
            );
          }).join('') +
          '</div>'
        : empty('No online tests created yet.')) +
      '</div>';

    el.querySelector('#btnNewOnTest').addEventListener('click', () => openOnlineTestModal(null, progs, () => renderTestsTab(el, isAdmin)));
    el.querySelector('#btnManSub').addEventListener('click', () => openManualScoreModal(tests, onStudents));

    el.querySelectorAll('.btnOnTGo').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const tid = btn.dataset.id;
        const t = tests.find((x) => x.Test_ID === tid);
        const act = el.querySelector('.onTAct[data-id="' + tid + '"]').value;
        if (!t) return;
        if (act === 'buildForm') return openBuildFormModal(t, () => renderTestsTab(el, isAdmin));
        if (act === 'edit') return openOnlineTestModal(t, progs, () => renderTestsTab(el, isAdmin));
        if (act === 'sync') {
          btn.disabled = true;
          const r = await GPN.api('online.tests.sync', { testId: tid });
          btn.disabled = false;
          if (r.ok) toast('Synced: ' + r.data.processed + ' processed, ' + r.data.rejected + ' rejected.', 'ok');
          else toast(r.error || 'Sync failed.', 'err');
          return;
        }
        if (act === 'publish') {
          const ok = await confirmDialog('Publish Results for ' + t.Title + '?', 'Makes all evaluated scores visible in Student/Parent Portals and refreshes Board 2 Leaderboard.');
          if (!ok) return;
          const r = await GPN.api('online.results.publish', { testId: tid });
          if (r.ok) { toast('Published ' + r.data.published + ' result(s)!', 'ok'); renderTestsTab(el, isAdmin); }
          else toast(r.error || 'Publish failed.', 'err');
          return;
        }
        if (act === 'status') {
          openModal('Update Status — ' + tid,
            '<div class="gpn-field"><label>Select Status</label><select class="gpn-select" id="selNewTSt">' +
            ['DRAFT', 'AVAILABLE', 'CLOSED', 'EVALUATED', 'PUBLISHED'].map((s) => '<option value="' + s + '"' + (t.Status === s ? ' selected' : '') + '>' + s + '</option>').join('') +
            '</select></div><button type="button" class="gpn-btn gpn-btn-gold gpn-mt" id="btnSaveTSt">Update Status</button>',
            { size: 'sm' }
          );
          document.getElementById('btnSaveTSt').addEventListener('click', async () => {
            const r = await GPN.api('online.tests.setStatus', { testId: tid, status: document.getElementById('selNewTSt').value });
            if (r.ok) { closeModal(true); toast('Status -> ' + r.data.Status, 'ok'); renderTestsTab(el, isAdmin); }
            else toast(r.error || 'Failed.', 'err');
          });
          return;
        }
        if (act === 'delete') {
          const ok = await confirmDialog('Delete Online Test ' + tid + '?', 'Removes test, attempts, answers, results, and scheduled windows cleanly.', { requireText: 'DELETE', danger: true });
          if (!ok) return;
          const r = await GPN.api('online.tests.delete', { testId: tid });
          if (r.ok) { toast('Deleted ' + tid + '.', 'ok'); renderTestsTab(el, isAdmin); }
          else toast(r.error || 'Delete failed.', 'err');
        }
      });
    });
  }

  function openOnlineTestModal(test, progs, onSaved) {
    const isEdit = Boolean(test);
    const t = test || {};
    openModal(isEdit ? 'Edit Online Test — ' + t.Test_ID : 'Create Online Test',
      '<form id="frmOnT">' +
      '<div class="gpn-field"><label>Test Title *</label><input class="gpn-input" id="ontTitle" value="' + esc(t.Title || '') + '" required placeholder="e.g. Class 10 Science Ch 1 Test"></div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Class (Locked) *</label><select class="gpn-select" id="ontCls">' + classOptionsHtml(t.Class || 'Class 10') + '</select></div>' +
      '<div class="gpn-field"><label>Programme (Optional)</label><select class="gpn-select" id="ontProg"><option value="">-- Open Class Test --</option>' +
      progs.map((p) => '<option value="' + esc(p.Programme_ID) + '"' + (t.Programme_ID === p.Programme_ID ? ' selected' : '') + '>' + esc(p.Name) + ' (' + esc(p.Billing_Type || 'PAY_PER_TEST') + ')</option>').join('') +
      '</select></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Test Type</label><select class="gpn-select" id="ontType"><option value="MINOR"' + (t.Test_Type === 'MINOR' ? ' selected' : '') + '>MINOR</option><option value="MAJOR"' + (t.Test_Type === 'MAJOR' ? ' selected' : '') + '>MAJOR</option></select></div>' +
      '<div class="gpn-field"><label>Exam Mode</label><select class="gpn-select" id="ontMode">' +
      ['GOOGLE_FORM', 'EMBEDDED_UPLOAD', 'HYBRID'].map((m) => '<option value="' + m + '"' + ((t.Exam_Mode || 'GOOGLE_FORM') === m ? ' selected' : '') + '>' + m + '</option>').join('') +
      '</select></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Total Marks</label><input class="gpn-input" type="number" min="0" id="ontMarks" value="' + esc(t.Total_Marks || 20) + '"></div>' +
      '<div class="gpn-field"><label>Duration (Min)</label><input class="gpn-input" type="number" min="5" id="ontDur" value="' + esc(t.Duration_Min || 45) + '"></div>' +
      '<div class="gpn-field"><label>Fee (₹, ₹0 if Prepaid)</label><input class="gpn-input" type="number" min="0" id="ontPrice" value="' + esc(t.Price || 0) + '"></div>' +
      '<div class="gpn-field"><label>Retest Gap (Hrs)</label><input class="gpn-input" type="number" min="1" id="ontGap" value="' + esc(t.Gap_Hours || 3) + '"></div>' +
      '</div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Question Paper URL (Required for EMBEDDED_UPLOAD / HYBRID)</label><input class="gpn-input" type="url" id="ontQp" value="' + esc(t.Question_Paper_URL || '') + '" placeholder="https://files.guidedpathnoida.in/..."></div>' +
      '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Online Test</button>' +
      '</form>',
      { size: 'md' }
    );

    document.getElementById('frmOnT').addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {
        Title: document.getElementById('ontTitle').value.trim(),
        Class: document.getElementById('ontCls').value,
        Programme_ID: document.getElementById('ontProg').value,
        Test_Type: document.getElementById('ontType').value,
        Exam_Mode: document.getElementById('ontMode').value,
        Total_Marks: Number(document.getElementById('ontMarks').value || 0),
        Duration_Min: Number(document.getElementById('ontDur').value || 45),
        Price: Number(document.getElementById('ontPrice').value || 0),
        Gap_Hours: Number(document.getElementById('ontGap').value || 3),
        Question_Paper_URL: document.getElementById('ontQp').value.trim()
      };
      const r = isEdit
        ? await GPN.api('online.tests.update', { testId: t.Test_ID, patch: data })
        : await GPN.api('online.tests.create', data);
      if (r.ok) { closeModal(true); toast('Online test saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  function openBuildFormModal(test, onSaved) {
    openModal('⚡ Auto-Build Google Form — ' + test.Test_ID,
      '<p class="gpn-muted" style="margin-top:0">Creates a Quiz Form in <code>GPN-TESTS-DB</code> with auto-prefilled Page 1 identity fields (<code>0.1ms</code> exam-day load). Format 1 question per line:</p>' +
      '<pre style="font-size:0.75rem;background:rgba(0,0,0,0.3);padding:8px;border-radius:8px;overflow:auto">MCQ | Question text | OptA; OptB; OptC; OptD | 1 | 2\nCHECK | Multi select | A; B; C | 0,2 | 2\nTF | Earth is flat | false | 1\nSHORT | Explain Ohm Law | 3\nLONG | Derive quadratic formula | 5</pre>' +
      '<textarea class="gpn-textarea" id="fbQuestions" rows="8" placeholder="Paste questions block here..."></textarea>' +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-mt" id="btnBuildFormGo">⚡ Generate Google Form</button>',
      { size: 'lg' }
    );
    document.getElementById('btnBuildFormGo').addEventListener('click', async () => {
      const btn = document.getElementById('btnBuildFormGo');
      btn.disabled = true;
      btn.textContent = 'Building Form in Drive...';
      const r = await GPN.api('online.tests.createForm', {
        testId: test.Test_ID,
        title: test.Title,
        questionsBlock: document.getElementById('fbQuestions').value
      });
      btn.disabled = false;
      btn.textContent = '⚡ Generate Google Form';
      if (!r.ok) { toast(r.error || 'Form creation failed.', 'err'); return; }
      closeModal(true);
      toast('Google Form created! Max Marks: ' + r.data.grandMax, 'ok');
      if (onSaved) onSaved();
    });
  }

  function openManualScoreModal(tests, students) {
    openModal('✍ Manual Online Score Entry',
      '<form id="frmManSc">' +
      '<div class="gpn-field"><label>Online Test *</label><select class="gpn-select" id="msTest" required>' +
      tests.map((t) => '<option value="' + esc(t.Test_ID) + '">' + esc(t.Test_ID) + ' — ' + esc(t.Title) + ' (Max ' + esc(t.Total_Marks) + ')</option>').join('') +
      '</select></div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Online-Eligible Student *</label><select class="gpn-select" id="msStu" required>' +
      students.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_ID) + ' — ' + esc(s.Student_Name) + ' (' + esc(s.Class) + ')</option>').join('') +
      '</select></div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Marks Obtained *</label><input class="gpn-input" type="number" step="0.5" min="0" id="msObt" required></div>' +
      '<div class="gpn-field"><label>Max Marks (Optional override)</label><input class="gpn-input" type="number" step="0.5" min="1" id="msMax"></div>' +
      '</div>' +
      '<label class="gpn-flex gpn-mt-sm"><input type="checkbox" id="msPub" checked> Publish result immediately</label>' +
      '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Score</button>' +
      '</form>',
      { size: 'sm' }
    );
    document.getElementById('frmManSc').addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = await GPN.api('online.tests.manualSubmit', {
        testId: document.getElementById('msTest').value,
        studentId: document.getElementById('msStu').value,
        marksObtained: Number(document.getElementById('msObt').value),
        maxMarks: document.getElementById('msMax').value ? Number(document.getElementById('msMax').value) : undefined,
        publishNow: document.getElementById('msPub').checked
      });
      if (r.ok) { closeModal(true); toast('Score recorded (' + r.data.Percentage + '%).', 'ok'); }
      else toast(r.error || 'Failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 2: SUBJECTIVE EVALUATION (0-MARK SAFE) & BOARD 2 LEADERBOARD
   * ========================================================================== */
  async function renderEvalAndBoardTab(el) {
    el.innerHTML =
      '<div class="gpn-card gpn-mb">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">✍️ Pending Subjective Evaluations</h3>' +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnEvalRef">↻ Refresh</button></div>' +
      '<div id="evalQWrap">' + loading('Loading pending attempts...') + '</div>' +
      '</div>' +

      '<div class="gpn-card gpn-card-gold">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">🏆 Board 2 — Online Exams Leaderboard (Pure Marks)</h3></div>' +
      '<div class="gpn-filter-bar gpn-mb">' +
      '<select class="gpn-select" id="lbOnView" style="max-width:160px"><option value="BY_PROGRAMME">By Programme</option><option value="SINGLE_TEST">Single Test</option><option value="CLASS_WISE">Class-Wise (Min Tests)</option></select>' +
      '<select class="gpn-select" id="lbOnCls" style="max-width:140px">' + classOptionsHtml('ALL', { includeAll: true }) + '</select>' +
      '<select class="gpn-select" id="lbOnType" style="max-width:130px"><option value="ALL">Minor &amp; Major</option><option value="MINOR">Minor Only</option><option value="MAJOR">Major Only</option></select>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnLbOnLoad">Refresh Board</button>' +
      '</div>' +
      '<div id="lbOnWrap">' + loading('Loading Online Leaderboard...') + '</div>' +
      '</div>';

    async function loadPending() {
      const wrap = el.querySelector('#evalQWrap');
      const r = await GPN.api('online.eval.pending');
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const list = (r.data && r.data.pending) || [];
      if (!list.length) { wrap.innerHTML = empty('All submitted online attempts have been evaluated.'); return; }

      wrap.innerHTML =
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Attempt</th><th>Student</th><th>Test</th><th>Submitted</th><th>Upload</th><th>Action</th></tr></thead><tbody>' +
        list.map((a) =>
          '<tr><td><strong>' + esc(a.Attempt_ID) + '</strong></td>' +
          '<td><strong>' + esc(a.Student_Name) + '</strong><div class="gpn-muted" style="font-size:0.75rem">' + esc(a.Student_ID) + ' • ' + esc(a.Class) + '</div></td>' +
          '<td>' + esc(a.Test_Title) + '</td>' +
          '<td style="font-size:0.8rem">' + esc(a.Submitted_At) + '</td>' +
          '<td>' + (a.Answer_Sheet_URL ? '<a href="' + esc(a.Answer_Sheet_URL) + '" target="_blank" rel="noopener noreferrer">📄 Open Sheet ↗</a>' : '<span class="gpn-muted">Form</span>') + '</td>' +
          '<td><button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm btnOpenEval" data-id="' + esc(a.Attempt_ID) + '">Evaluate</button></td></tr>'
        ).join('') +
        '</tbody></table></div>';

      wrap.querySelectorAll('.btnOpenEval').forEach((b) => b.addEventListener('click', () => openEvaluateModal(b.dataset.id, loadPending)));
    }

    async function loadBoard2() {
      const wrap = el.querySelector('#lbOnWrap');
      const r = await GPN.api('online.leaderboard', {
        view: el.querySelector('#lbOnView').value,
        className: el.querySelector('#lbOnCls').value,
        testType: el.querySelector('#lbOnType').value
      });
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const rows = (r.data && r.data.leaderboard) || [];
      if (!rows.length) { wrap.innerHTML = empty((r.data && r.data.emptyMessage) || 'Upcoming Test Results'); return; }

      wrap.innerHTML =
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Rank</th><th>Student</th><th>Class</th><th>Tests</th><th>Avg %</th><th>Latest Exam</th></tr></thead><tbody>' +
        rows.map((x) =>
          '<tr><td><span class="gpn-badge gpn-badge-gold">#' + esc(x.Rank) + '</span></td>' +
          '<td><strong>' + esc(x.Student_Name) + '</strong> <span class="gpn-muted">(' + esc(x.Student_ID) + ')</span></td>' +
          '<td>' + esc(x.Class) + '</td><td>' + esc(x.Tests_Count) + '</td>' +
          '<td><strong style="color:var(--gpn-gold)">' + esc(x.Avg_Percentage) + '%</strong></td>' +
          '<td class="gpn-muted" style="font-size:0.8rem">' + esc(x.Latest_Exam_Title) + '</td></tr>'
        ).join('') +
        '</tbody></table></div>';
    }

    el.querySelector('#btnEvalRef').addEventListener('click', loadPending);
    el.querySelector('#btnLbOnLoad').addEventListener('click', loadBoard2);
    loadPending();
    loadBoard2();
  }

  async function openEvaluateModal(attemptId, onDone) {
    openModal('✍️ Evaluate Attempt — ' + attemptId, loading('Loading answers...'), { size: 'lg' });
    const r = await GPN.api('online.eval.get', { attemptId });
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!r.ok) { body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }

    const att = r.data.attempt || {};
    const test = r.data.test || {};
    const answers = r.data.answers || [];

    body.innerHTML =
      '<div class="gpn-alert gpn-between">' +
      '<span><strong>' + esc(test.Title || att.Test_ID) + '</strong> • Student: <strong>' + esc(att.Student_ID) + '</strong> (Max: ' + esc(test.Total_Marks) + ')</span>' +
      (att.Answer_Sheet_URL ? '<a class="gpn-btn gpn-btn-primary gpn-btn-sm" href="' + esc(att.Answer_Sheet_URL) + '" target="_blank" rel="noopener noreferrer">📄 Open Drive Answer Sheet ↗</a>' : '') +
      '</div>' +
      answers.map((ans) => {
        const curM = (ans.Final_Marks !== '' && ans.Final_Marks !== null && ans.Final_Marks !== undefined) ? ans.Final_Marks : (ans.Auto_Marks || 0);
        return (
          '<div class="gpn-card gpn-mb" style="padding:12px" data-ansid="' + esc(ans.Answer_ID) + '">' +
          '<div class="gpn-between"><strong>' + esc(ans.Question_Title) + '</strong>' + statusBadge(ans.Evaluation_Mode) + '</div>' +
          '<div style="background:rgba(0,0,0,0.25);padding:8px;border-radius:8px;margin:6px 0;font-size:0.85rem;white-space:pre-wrap">' + esc(ans.Student_Answer || '(blank)') + '</div>' +
          '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Final Marks (0 allowed; Max ' + esc(ans.Max_Points || test.Total_Marks || '-') + ')</label><input class="gpn-input evMarks" type="number" step="0.5" min="0" value="' + esc(curM) + '"></div>' +
          '<div class="gpn-field"><label>Teacher Remark</label><input class="gpn-input evRem" value="' + esc(ans.Evaluator_Remark || '') + '" placeholder="Feedback"></div>' +
          '</div></div>'
        );
      }).join('') +
      '<div class="gpn-flex">' +
      '<button type="button" class="gpn-btn gpn-btn-gold" id="btnSubEval">💾 Save Evaluation</button>' +
      '<button type="button" class="gpn-btn gpn-btn-ok" id="btnSubAndPub">📢 Save &amp; Publish Result</button>' +
      '</div>';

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
      const sr = await GPN.api('online.eval.submit', { attemptId, evaluations });
      if (!sr.ok) { toast(sr.error || 'Save failed.', 'err'); return; }
      if (publishAfter) {
        await GPN.api('online.results.publish', { attemptId });
        toast('Evaluated & Published (' + sr.data.totalObtained + '/' + sr.data.maxMarks + ')!', 'ok');
      } else {
        toast('Evaluation saved (' + sr.data.totalObtained + '/' + sr.data.maxMarks + ').', 'ok');
      }
      closeModal(true);
      if (onDone) onDone();
    }

    body.querySelector('#btnSubEval').addEventListener('click', () => saveEval(false));
    body.querySelector('#btnSubAndPub').addEventListener('click', () => saveEval(true));
  }

  /* ==========================================================================
   * TAB 3: PROGRAMMES (Billing_Type), ENROLMENTS & EXAM WINDOWS (EWxxxx)
   * ========================================================================== */
  async function renderProgrammesAndWindowsTab(el, isAdmin) {
    el.innerHTML = skeletonCards(3);
    const [pRes, eRes, wRes, tRes, sRes] = await Promise.all([
      GPN.api('online.programmes.list'),
      GPN.api('online.enrolments.list'),
      GPN.api('online.windows.list', {}),
      GPN.api('online.tests.list'),
      GPN.api('master.students.list', { status: 'ACTIVE' })
    ]);
    const progs = (pRes.ok && pRes.data && pRes.data.programmes) || [];
    const enrols = (eRes.ok && eRes.data && eRes.data.enrolments) || [];
    const windows = (wRes.ok && wRes.data && wRes.data.windows) || [];
    const tests = (tRes.ok && tRes.data && tRes.data.tests) || [];
    const students = (sRes.ok && sRes.data && sRes.data.students) || [];

    el.innerHTML =
      '<div class="gpn-card gpn-mb">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">📦 Online Programmes (' + progs.length + ')</h3>' +
      '<div class="gpn-flex">' +
      (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnNewEnr">+ Enrol Student</button>' : '') +
      (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewProg">+ Add Programme</button>' : '') +
      '</div></div>' +
      '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>ID</th><th>Programme</th><th>Class / Duration</th><th>Billing Type</th><th>Status</th>' + (isAdmin ? '<th>Actions</th>' : '') + '</tr></thead><tbody>' +
      (progs.length
        ? progs.map((p) =>
            '<tr><td><strong>' + esc(p.Programme_ID) + '</strong></td>' +
            '<td><strong>' + esc(p.Name) + '</strong><div class="gpn-muted" style="font-size:0.75rem">' + esc(p.Description || '') + '</div></td>' +
            '<td>' + esc(p.Class) + ' • ' + esc(p.Num_Weeks || 12) + ' wks (' + esc(p.Tests_Per_Week || 1) + '/wk)</td>' +
            '<td><span class="gpn-badge ' + (p.Billing_Type === 'PREPAID_BUNDLE' ? 'gpn-badge-ok' : 'gpn-badge-info') + '">' + esc(p.Billing_Type || 'PAY_PER_TEST') + '</span></td>' +
            '<td>' + statusBadge(p.Status) + '</td>' +
            (isAdmin
              ? '<td><div class="gpn-flex">' +
                '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdProg" data-id="' + esc(p.Programme_ID) + '">Edit</button>' +
                '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelProg" data-id="' + esc(p.Programme_ID) + '">🗑</button>' +
                '</div></td>'
              : '') +
            '</tr>'
          ).join('')
        : '<tr><td colspan="6">' + empty('No programmes created yet.') + '</td></tr>') +
      '</tbody></table></div>' +

      (enrols.length
        ? '<details class="gpn-mt"><summary style="cursor:pointer;font-weight:700;color:var(--gpn-cyan)">Active Enrolments (' + enrols.length + ')</summary>' +
          '<div class="gpn-table-wrap gpn-mt-sm"><table class="gpn-table"><thead><tr><th>Enrolment ID</th><th>Student</th><th>Programme</th><th>Validity</th><th>Action</th></tr></thead><tbody>' +
          enrols.slice(0, 80).map((en) =>
            '<tr><td>' + esc(en.Enrolment_ID) + '</td><td><strong>' + esc(en.Student_ID) + '</strong></td><td>' + esc(en.Programme_ID) + '</td><td>' + esc(en.Start_Date) + ' → ' + esc(en.End_Date) + '</td>' +
            '<td>' + (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnRemEnr" data-id="' + esc(en.Enrolment_ID) + '">Remove</button>' : '-') + '</td></tr>'
          ).join('') +
          '</tbody></table></div></details>'
        : '') +
      '</div>' +

      '<div class="gpn-card">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">🗓 Dual-Window Exam Schedule (' + windows.length + ')</h3>' +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewWin">+ Schedule Exam Window</button></div>' +
      '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Window ID</th><th>Exam / Scope</th><th>Date &amp; Window 1 (IST)</th><th>Gap</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
      (windows.length
        ? windows.map((w) =>
            '<tr><td><strong>' + esc(w.Window_ID) + '</strong></td>' +
            '<td><strong>' + esc(w.Title) + '</strong><div class="gpn-muted" style="font-size:0.76rem">Test: ' + esc(w.Test_ID) + (w.Programme_ID ? ' • Prog: ' + esc(w.Programme_ID) : '') + (w.Student_ID ? ' • Student: ' + esc(w.Student_ID) : '') + '</div></td>' +
            '<td>' + esc(w.Date) + '<div class="gpn-muted" style="font-size:0.78rem">' + esc(w.Start_Time) + ' – ' + esc(w.End_Time) + '</div></td>' +
            '<td>' + esc(w.Gap_Hours || 3) + 'h</td>' +
            '<td>' + statusBadge(w.Status) + '</td>' +
            '<td><div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdWin" data-id="' + esc(w.Window_ID) + '">Edit</button>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm btnMailWin" data-id="' + esc(w.Window_ID) + '">✉ Email</button>' +
            '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnWaWin" data-id="' + esc(w.Window_ID) + '">💬 WA</button>' +
            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelWin" data-id="' + esc(w.Window_ID) + '">🗑</button>' +
            '</div></td></tr>'
          ).join('')
        : '<tr><td colspan="6">' + empty('No exam windows scheduled yet.') + '</td></tr>') +
      '</tbody></table></div></div>';

    if (isAdmin) {
      el.querySelector('#btnNewProg').addEventListener('click', () => openProgModal(null, () => renderProgrammesAndWindowsTab(el, isAdmin)));
      el.querySelectorAll('.btnEdProg').forEach((b) => {
        b.addEventListener('click', () => {
          const p = progs.find((x) => x.Programme_ID === b.dataset.id);
          if (p) openProgModal(p, () => renderProgrammesAndWindowsTab(el, isAdmin));
        });
      });
      el.querySelectorAll('.btnDelProg').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Programme ' + b.dataset.id + '?', 'Deletes programme, linked enrolments, and scheduled exam windows.', { requireText: 'DELETE', danger: true });
          if (!ok) return;
          const r = await GPN.api('online.programmes.delete', { programmeId: b.dataset.id });
          if (r.ok) { toast('Programme deleted.', 'ok'); renderProgrammesAndWindowsTab(el, isAdmin); }
          else toast(r.error || 'Delete failed.', 'err');
        });
      });
      el.querySelector('#btnNewEnr').addEventListener('click', () => {
        openModal('➕ Enrol Student in Online Programme',
          '<form id="frmEnr">' +
          '<div class="gpn-field"><label>Student *</label><select class="gpn-select" id="enStu" required>' +
          students.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_ID) + ' — ' + esc(s.Student_Name) + ' (' + esc(s.Class) + ' • ' + esc(s.Mode) + ')</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field gpn-mt-sm"><label>Programme *</label><select class="gpn-select" id="enProg" required>' +
          progs.map((p) => '<option value="' + esc(p.Programme_ID) + '">' + esc(p.Programme_ID) + ' — ' + esc(p.Name) + ' (' + esc(p.Billing_Type) + ')</option>').join('') +
          '</select></div>' +
          '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Enrol Student</button></form>',
          { size: 'sm' }
        );
        document.getElementById('frmEnr').addEventListener('submit', async (e) => {
          e.preventDefault();
          const r = await GPN.api('online.enrolments.create', {
            Student_ID: document.getElementById('enStu').value,
            Programme_ID: document.getElementById('enProg').value
          });
          if (r.ok) { closeModal(true); toast(r.data.alreadyEnrolled ? 'Already enrolled.' : 'Enrolled cleanly!', 'ok'); renderProgrammesAndWindowsTab(el, isAdmin); }
          else toast(r.error || 'Enrolment failed.', 'err');
        });
      });
      el.querySelectorAll('.btnRemEnr').forEach((b) => {
        b.addEventListener('click', async () => {
          const r = await GPN.api('online.enrolments.remove', { enrolmentId: b.dataset.id });
          if (r.ok) { toast('Enrolment removed.', 'ok'); renderProgrammesAndWindowsTab(el, isAdmin); }
          else toast(r.error || 'Failed.', 'err');
        });
      });
    }

    el.querySelector('#btnNewWin').addEventListener('click', () => openWindowModal(null, tests, progs, () => renderProgrammesAndWindowsTab(el, isAdmin)));
    el.querySelectorAll('.btnEdWin').forEach((b) => {
      b.addEventListener('click', () => {
        const w = windows.find((x) => x.Window_ID === b.dataset.id);
        if (w) openWindowModal(w, tests, progs, () => renderProgrammesAndWindowsTab(el, isAdmin));
      });
    });
    el.querySelectorAll('.btnDelWin').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Exam Window?', 'Cancel & remove window ' + b.dataset.id + '?', { danger: true });
        if (!ok) return;
        const r = await GPN.api('online.windows.delete', { windowId: b.dataset.id });
        if (r.ok) { toast('Exam window deleted.', 'ok'); renderProgrammesAndWindowsTab(el, isAdmin); }
        else toast(r.error || 'Delete failed.', 'err');
      });
    });
    el.querySelectorAll('.btnMailWin').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('online.windows.notify', { windowId: b.dataset.id, channel: 'EMAIL' });
        if (r.ok) toast('Emailed ' + r.data.sent + ' of ' + r.data.totalTargets + ' student(s).', 'ok');
        else toast(r.error || 'Email failed.', 'err');
      });
    });
    el.querySelectorAll('.btnWaWin').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('online.windows.notify', { windowId: b.dataset.id, channel: 'WHATSAPP' });
        if (r.ok) toast(r.data.status === 'DRY_RUN_SUPPRESSED' ? 'Dry-run suppressed (Launch Kill-Switch is FALSE).' : 'WhatsApp alert dispatched to ' + r.data.totalTargets + ' student(s).', 'ok');
        else toast(r.error || 'WhatsApp dispatch failed.', 'err');
      });
    });
  }

  function openProgModal(prog, onSaved) {
    const isEdit = Boolean(prog);
    const p = prog || {};
    openModal(isEdit ? 'Edit Programme — ' + p.Programme_ID : 'Create Online Programme',
      '<form id="frmProg">' +
      '<div class="gpn-field"><label>Programme Name *</label><input class="gpn-input" id="pgName" value="' + esc(p.Name || '') + '" required placeholder="e.g. Programme 01 — Class 10 Board Series"></div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Class (Locked) *</label><select class="gpn-select" id="pgCls">' + classOptionsHtml(p.Class || 'Class 10') + '</select></div>' +
      '<div class="gpn-field"><label>Billing Type *</label><select class="gpn-select" id="pgBill"><option value="PAY_PER_TEST"' + (p.Billing_Type === 'PAY_PER_TEST' ? ' selected' : '') + '>PAY_PER_TEST (Wallet deducted per test)</option><option value="PREPAID_BUNDLE"' + (p.Billing_Type === 'PREPAID_BUNDLE' ? ' selected' : '') + '>PREPAID_BUNDLE (₹0 per test)</option></select></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Weeks</label><input class="gpn-input" type="number" min="1" id="pgWks" value="' + esc(p.Num_Weeks || 12) + '"></div>' +
      '<div class="gpn-field"><label>Tests / Week</label><input class="gpn-input" type="number" min="1" id="pgTpw" value="' + esc(p.Tests_Per_Week || 1) + '"></div>' +
      '</div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Description</label><textarea class="gpn-textarea" id="pgDesc" rows="2">' + esc(p.Description || '') + '</textarea></div>' +
      '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Programme</button></form>',
      { size: 'sm' }
    );
    document.getElementById('frmProg').addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {
        Name: document.getElementById('pgName').value.trim(),
        Class: document.getElementById('pgCls').value,
        Billing_Type: document.getElementById('pgBill').value,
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
      '<div class="gpn-field"><label>Gap (Hrs)</label><input class="gpn-input" type="number" id="wnGap" value="' + esc(w.Gap_Hours || 3) + '"></div>' +
      '</div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Notes</label><input class="gpn-input" id="wnNote" value="' + esc(w.Notes || '') + '"></div>' +
      '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Window</button></form>',
      { size: 'md' }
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
  async function renderMaterialTab(el, isAdmin) {
    el.innerHTML = skeletonCards(2);
    const [mRes, pRes] = await Promise.all([
      GPN.api('online.material.list', {}),
      GPN.api('online.programmes.list')
    ]);
    const list = (mRes.ok && mRes.data && mRes.data.materials) || [];
    const progs = (pRes.ok && pRes.data && pRes.data.programmes) || [];

    el.innerHTML =
      '<div class="gpn-card">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">🔐 Online Study Material — Private R2 (' + list.length + ')</h3>' +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddMat">+ Add Material</button></div>' +
      '<p class="gpn-muted" style="margin-top:0">Stored in Private R2 (<code>gpn-estore-private</code>) with signed 10-min download links for enrolled online students + optional free Public R2 demo.</p>' +
      '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>ID</th><th>Title &amp; Class</th><th>Programmes</th><th>Private R2 Key / Demo</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
      (list.length
        ? list.map((m) =>
            '<tr><td><strong>' + esc(m.Material_ID) + '</strong></td>' +
            '<td><strong>' + esc(m.Title) + '</strong><div class="gpn-muted" style="font-size:0.75rem">' + esc(m.Class || 'All') + ' • ' + esc(m.Subject || m.Category) + '</div></td>' +
            '<td><code>' + esc(m.Programme_IDs || 'All Enrolled') + '</code></td>' +
            '<td style="font-size:0.78rem">' + (m.R2_Key ? '<div>🔐 <code>' + esc(m.R2_Key) + '</code></div>' : '') + (m.Demo_View_URL ? '<a href="' + esc(m.Demo_View_URL) + '" target="_blank" rel="noopener noreferrer">Public Demo ↗</a>' : '') + '</td>' +
            '<td>' + statusBadge(m.Status) + '</td>' +
            '<td><div class="gpn-flex">' +
            (m.Has_Private_File ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm btnTestSign" data-id="' + esc(m.Material_ID) + '">🔗 Test Link</button>' : '') +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdMat" data-id="' + esc(m.Material_ID) + '">Edit</button>' +
            (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelMat" data-id="' + esc(m.Material_ID) + '">🗑</button>' : '') +
            '</div></td></tr>'
          ).join('')
        : '<tr><td colspan="6">' + empty('No online study material added yet.') + '</td></tr>') +
      '</tbody></table></div></div>';

    el.querySelector('#btnAddMat').addEventListener('click', () => openMaterialModal(null, progs, () => renderMaterialTab(el, isAdmin)));
    el.querySelectorAll('.btnEdMat').forEach((b) => {
      b.addEventListener('click', () => {
        const m = list.find((x) => x.Material_ID === b.dataset.id);
        if (m) openMaterialModal(m, progs, () => renderMaterialTab(el, isAdmin));
      });
    });
    el.querySelectorAll('.btnTestSign').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('online.material.signUrl', { materialId: b.dataset.id });
        if (r.ok && r.data.url) { window.open(r.data.url, '_blank', 'noopener'); toast('Signed link minted (expires in ' + r.data.expiresInSeconds + 's).', 'ok'); }
        else toast(r.error || 'Sign failed.', 'err');
      });
    });
    el.querySelectorAll('.btnDelMat').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Material?', 'Remove ' + b.dataset.id + '?', { danger: true });
        if (!ok) return;
        const r = await GPN.api('online.material.delete', { materialId: b.dataset.id });
        if (r.ok) { toast('Deleted.', 'ok'); renderMaterialTab(el, isAdmin); }
        else toast(r.error || 'Delete failed.', 'err');
      });
    });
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
      '<div class="gpn-field gpn-mt-sm"><label>Optional Free Public Demo Path (files.)</label><input class="gpn-input" id="mtDemo" value="' + esc(m.Demo_Public_R2_Path || '') + '" placeholder="demos/sample.pdf"></div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Restrict to Programmes (Leave all unchecked = all online students)</label>' +
      '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
      progs.map((p) => '<label style="font-size:0.82rem;padding:5px 9px;border-radius:8px;background:rgba(255,255,255,0.06)"><input type="checkbox" class="mtPChk" value="' + esc(p.Programme_ID) + '"' + (curProgs.includes(p.Programme_ID) ? ' checked' : '') + '> ' + esc(p.Name) + '</label>').join('') +
      '</div></div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Description</label><textarea class="gpn-textarea" id="mtDesc" rows="2">' + esc(m.Description || '') + '</textarea></div>' +
      '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Material</button></form>',
      { size: 'md' }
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
      if (r.ok) { closeModal(true); toast('Material saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 5: FULL ADMIN WALLET AUTHORITY (CREDIT/DEBIT/ZERO/HOLD/REFUND/CORRECTION)
   * ========================================================================== */
  async function renderWalletTab(el, isSuper) {
    el.innerHTML = skeletonCards(2);
    const stRes = await GPN.api('online.students.list', {});
    const students = (stRes.ok && stRes.data && stRes.data.students) || [];

    el.innerHTML =
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">👛 Full Admin Wallet Authority (Manual Fallback &amp; Audit)</h3>' +
      '<span class="gpn-badge gpn-badge-info">Self-Service = Razorpay Only</span></div>' +
      '<p class="gpn-muted" style="margin-top:0">Students top up via Razorpay. Use this console for manual fallback credits or T0001 audited adjustments.</p>' +

      '<form id="frmWalAdj">' +
      '<div class="gpn-form-row">' +
      '<div class="gpn-field"><label>Select Online-Eligible Student *</label><select class="gpn-select" id="wlStu" required>' +
      (students.length
        ? students.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_ID) + ' — ' + esc(s.Student_Name) + ' (Bal: ' + formatINR(s.Wallet_Balance) + ' • ' + esc(s.Wallet_Status) + ')</option>').join('')
        : '<option value="">No online students yet</option>') +
      '</select></div>' +
      '<div class="gpn-field"><label>Operation *</label><select class="gpn-select" id="wlAct">' +
      '<option value="CREDIT">CREDIT (Manual Fallback Top-Up)</option>' +
      (isSuper ? '<option value="DEBIT">DEBIT (Super Admin)</option><option value="CORRECTION">CORRECTION (+ / - Signed)</option><option value="REFUND">REFUND (Wallet or Bank)</option><option value="HOLD">HOLD / FREEZE Wallet</option><option value="RELEASE">RELEASE Hold</option><option value="ZERO_OUT">ZERO_OUT Balance</option>' : '') +
      '</select></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Amount (₹) <span class="gpn-muted">(0 for Hold/Release/Zero)</span></label><input class="gpn-input" type="number" step="0.01" id="wlAmt" value="0"></div>' +
      '<div class="gpn-field"><label>Method / Reference</label><input class="gpn-input" id="wlRef" placeholder="UPI / Cash / Bank Ref" value="UPI"></div>' +
      '<div class="gpn-field"><label>Mandatory Audit Reason *</label><input class="gpn-input" id="wlReason" required minlength="3" placeholder="e.g. Manual UPI top-up verified"></div>' +
      '</div>' +
      '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt" id="btnWlGo">Execute Wallet Operation</button>' +
      '</form></div>' +

      '<div class="gpn-card">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">📜 Immutable Wallet Audit Ledger</h3>' +
      '<div class="gpn-flex">' +
      '<select class="gpn-select" id="wlFilterStu" style="max-width:210px"><option value="ALL">All Students</option>' +
      students.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_ID) + ' — ' + esc(s.Student_Name) + '</option>').join('') +
      '</select>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnWlLoad">Load</button>' +
      '</div></div>' +
      '<div id="wlLedWrap">' + loading('Loading wallet ledger...') + '</div>' +
      '</div>';

    async function loadLedger() {
      const wrap = el.querySelector('#wlLedWrap');
      const r = await GPN.api('online.wallet.ledger', { studentId: el.querySelector('#wlFilterStu').value, limit: 100 });
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const list = (r.data && r.data.entries) || [];
      if (!list.length) { wrap.innerHTML = empty('No wallet transactions yet.'); return; }

      wrap.innerHTML =
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Entry ID</th><th>Date (IST)</th><th>Student</th><th>Type</th><th>Amount</th><th>After</th><th>Reason / Ref</th>' + (isSuper ? '<th>T0001</th>' : '') + '</tr></thead><tbody>' +
        list.map((w) =>
          '<tr><td><strong>' + esc(w.Entry_ID) + '</strong></td>' +
          '<td style="font-size:0.78rem;white-space:nowrap">' + esc(w.Entry_Date) + '</td>' +
          '<td><strong>' + esc(w.Student_ID) + '</strong></td>' +
          '<td>' + statusBadge(w.Type) + '</td>' +
          '<td style="font-weight:800;color:' + (Number(w.Amount) >= 0 ? 'var(--gpn-ok)' : 'var(--gpn-err)') + '">' + (Number(w.Amount) >= 0 ? '+' : '') + formatINR(w.Amount) + '</td>' +
          '<td><strong>' + formatINR(w.Balance_After) + '</strong></td>' +
          '<td style="font-size:0.8rem">' + esc(w.Reason || w.Notes || '-') + '<div class="gpn-muted" style="font-size:0.74rem">' + esc(w.Method) + ' • ' + esc(w.Reference) + '</div></td>' +
          (isSuper
            ? '<td><div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnEdWl" data-id="' + esc(w.Entry_ID) + '">Edit</button>' +
              '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelWl" data-id="' + esc(w.Entry_ID) + '">🗑</button>' +
              '</div></td>'
            : '') +
          '</tr>'
        ).join('') +
        '</tbody></table></div>';

      if (isSuper) {
        wrap.querySelectorAll('.btnEdWl').forEach((b) => {
          b.addEventListener('click', () => {
            const w = list.find((x) => x.Entry_ID === b.dataset.id);
            if (!w) return;
            openModal('Edit Wallet Metadata — ' + w.Entry_ID,
              '<form id="frmEdWl">' +
              '<div class="gpn-field"><label>Reference</label><input class="gpn-input" id="ewRef" value="' + esc(w.Reference || '') + '"></div>' +
              '<div class="gpn-field gpn-mt-sm"><label>Method</label><input class="gpn-input" id="ewMet" value="' + esc(w.Method || '') + '"></div>' +
              '<div class="gpn-field gpn-mt-sm"><label>Reason</label><input class="gpn-input" id="ewRea" value="' + esc(w.Reason || '') + '"></div>' +
              '<div class="gpn-field gpn-mt-sm"><label>Notes</label><input class="gpn-input" id="ewNot" value="' + esc(w.Notes || '') + '"></div>' +
              '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Metadata</button></form>',
              { size: 'sm' }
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
            const ok = await confirmDialog('Pre-Launch Delete Wallet Row?', 'Strictly blocked in Live Mode. Removes test row ' + b.dataset.id + ' and recalculates running balance.', { requireText: 'DELETE', danger: true });
            if (!ok) return;
            const dr = await GPN.api('online.wallet.deletePreLaunch', { entryId: b.dataset.id, confirmText: 'DELETE' });
            if (dr.ok) { toast('Deleted. New balance: ' + formatINR(dr.data.newBalance), 'ok'); renderWalletTab(el, isSuper); }
            else toast(dr.error || 'Delete blocked/failed.', 'err');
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
        const ok = await confirmDialog('Zero-Out Student Wallet?', 'Sets ' + sid + ' balance to ₹0 with an immutable settlement ledger row.', { requireText: 'ZERO', danger: true });
        if (!ok) return;
        confirmZeroOut = true;
      }
      const r = await GPN.api('online.wallet.adjust', {
        studentId: sid,
        action,
        amount: Number(el.querySelector('#wlAmt').value || 0),
        reference: el.querySelector('#wlRef').value.trim(),
        method: el.querySelector('#wlRef').value.trim().toUpperCase().slice(0, 20) || 'UPI',
        reason: el.querySelector('#wlReason').value.trim(),
        confirmZeroOut
      });
      if (r.ok) {
        toast('Wallet updated! New balance: ' + formatINR(r.data.Balance_After) + ' [' + r.data.Wallet_Status + ']', 'ok');
        renderWalletTab(el, isSuper);
      } else {
        toast(r.error || 'Operation failed.', 'err');
      }
    });

    el.querySelector('#btnWlLoad').addEventListener('click', loadLedger);
    loadLedger();
  }

  /* ==========================================================================
   * TAB 6: PENDING SELF-REG APPROVALS, 90-DAY REACTIVATIONS & REQUESTS (PRxxxx)
   * ========================================================================== */
  async function renderApprovalsAndRequestsTab(el, isAdmin) {
    el.innerHTML = skeletonCards(2);
    const [pendRes, reqRes, progRes] = await Promise.all([
      isAdmin ? GPN.api('online.selfRegister.pendingList') : Promise.resolve({ ok: true, data: { pendingApprovals: [], reactivationRequests: [] } }),
      GPN.api('online.requests.list', { status: 'ALL' }),
      GPN.api('online.programmes.list')
    ]);
    const pending = (pendRes.ok && pendRes.data && pendRes.data.pendingApprovals) || [];
    const reacts = (pendRes.ok && pendRes.data && pendRes.data.reactivationRequests) || [];
    const requests = (reqRes.ok && reqRes.data && reqRes.data.requests) || [];
    const progs = (progRes.ok && progRes.data && progRes.data.programmes) || [];

    el.innerHTML =
      (isAdmin
        ? '<div class="gpn-card gpn-card-gold gpn-mb">' +
          '<h3 class="gpn-card-title" style="margin-bottom:10px">⏳ Pending Online Self-Registrations (' + pending.length + ')</h3>' +
          (pending.length
            ? '<div class="gpn-grid gpn-grid-2">' +
              pending.map((s) =>
                '<div class="gpn-card" style="padding:12px;margin:0">' +
                '<div class="gpn-between"><strong>' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ')</strong>' + statusBadge('PENDING_APPROVAL') + '</div>' +
                '<div class="gpn-muted" style="font-size:0.8rem;margin:4px 0">' + esc(s.Class) + ' • 📞 ' + esc(s.Parent_Phone) + ' • ✉ ' + esc(s.Student_Email) + '</div>' +
                '<div class="gpn-flex gpn-mt-sm">' +
                '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnAppReg" data-id="' + esc(s.Student_ID) + '" data-name="' + esc(s.Student_Name) + '">✓ Approve</button>' +
                '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnRejReg" data-id="' + esc(s.Student_ID) + '">✕ Reject &amp; Delete</button>' +
                '</div></div>'
              ).join('') +
              '</div>'
            : empty('No pending online self-registrations.')) +
          (reacts.length
            ? '<hr class="gpn-divider"><h4 style="margin:0 0 8px;color:var(--gpn-cyan)">🔄 90-Day Inactivity Reactivation Requests (' + reacts.length + ')</h4>' +
              reacts.map((s) =>
                '<div class="gpn-between" style="padding:8px 0;border-bottom:1px solid var(--gpn-border-soft)">' +
                '<span><strong>' + esc(s.Student_Name) + '</strong> (' + esc(s.Student_ID) + ' • ' + esc(s.Class) + ') — Requested: ' + esc(s.Reactivation_Requested_At) + '</span>' +
                '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm btnReactStu" data-id="' + esc(s.Student_ID) + '">🔄 Reactivate</button>' +
                '</div>'
              ).join('')
            : '') +
          '</div>'
        : '') +

      '<div class="gpn-card">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">📬 Student Programme / Material Requests (' + requests.length + ')</h3></div>' +
      '<div class="gpn-table-wrap">' +
      (requests.length
        ? '<table class="gpn-table"><thead><tr><th>ID</th><th>Student</th><th>Type / Subject</th><th>Message</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
          requests.map((q) =>
            '<tr><td><strong>' + esc(q.Request_ID) + '</strong><div class="gpn-muted" style="font-size:0.74rem">' + esc(q.Created_At) + '</div></td>' +
            '<td><strong>' + esc(q.Student_Name) + '</strong><div class="gpn-muted" style="font-size:0.74rem">' + esc(q.Student_ID) + ' • ' + esc(q.Class) + '</div></td>' +
            '<td>' + statusBadge(q.Request_Type) + '<div class="gpn-muted" style="font-size:0.76rem">' + esc(q.Subject || q.Programme_ID || '') + '</div></td>' +
            '<td style="max-width:240px">' + esc(q.Message) + (q.Admin_Note ? '<div class="gpn-muted" style="font-size:0.75rem">Note: ' + esc(q.Admin_Note) + '</div>' : '') + '</td>' +
            '<td>' + statusBadge(q.Status) + '</td>' +
            '<td><div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs btnReqSt" data-id="' + esc(q.Request_ID) + '" data-st="FULFILLED">Fulfill</button>' +
            '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-xs btnReqSt" data-id="' + esc(q.Request_ID) + '" data-st="DISMISSED">Dismiss</button>' +
            (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnReqDel" data-id="' + esc(q.Request_ID) + '">🗑</button>' : '') +
            '</div></td></tr>'
          ).join('') +
          '</tbody></table>'
        : empty('No programme or material requests yet.')) +
      '</div></div>';

    el.querySelectorAll('.btnAppReg').forEach((b) => {
      b.addEventListener('click', () => {
        const sid = b.dataset.id, sname = b.dataset.name;
        openModal('✓ Approve Online Student — ' + sid,
          '<div class="gpn-field"><label>Auto-Enrol in Programme (Optional)</label><select class="gpn-select" id="appProg"><option value="">-- Enrol Later --</option>' +
          progs.map((p) => '<option value="' + esc(p.Programme_ID) + '">' + esc(p.Name) + ' (' + esc(p.Class) + ')</option>').join('') +
          '</select></div>' +
          '<label class="gpn-flex gpn-mt-sm"><input type="checkbox" id="appPar"> Also create linked Parent login</label>' +
          '<button type="button" class="gpn-btn gpn-btn-ok gpn-mt" id="btnDoApprove">Approve &amp; Activate ' + esc(sid) + '</button>',
          { size: 'sm' }
        );
        document.getElementById('btnDoApprove').addEventListener('click', async () => {
          const r = await GPN.api('online.selfRegister.approve', {
            studentId: sid,
            programmeId: document.getElementById('appProg').value,
            enableParentLogin: document.getElementById('appPar').checked
          });
          if (r.ok) {
            closeModal(true);
            toast(sid + ' approved & activated!', 'ok');
            renderApprovalsAndRequestsTab(el, isAdmin);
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
        if (r.ok) { toast('Rejected & deleted.', 'ok'); renderApprovalsAndRequestsTab(el, isAdmin); }
        else toast(r.error || 'Failed.', 'err');
      });
    });

    el.querySelectorAll('.btnReactStu').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('online.selfRegister.approve', { studentId: b.dataset.id });
        if (r.ok) { toast(b.dataset.id + ' reactivated!', 'ok'); renderApprovalsAndRequestsTab(el, isAdmin); }
        else toast(r.error || 'Reactivation failed.', 'err');
      });
    });

    el.querySelectorAll('.btnReqSt').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('online.requests.updateStatus', { requestId: b.dataset.id, status: b.dataset.st });
        if (r.ok) { toast('Request -> ' + b.dataset.st, 'ok'); renderApprovalsAndRequestsTab(el, isAdmin); }
        else toast(r.error || 'Failed.', 'err');
      });
    });

    el.querySelectorAll('.btnReqDel').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('online.requests.delete', { requestId: b.dataset.id });
        if (r.ok) { toast('Request deleted.', 'ok'); renderApprovalsAndRequestsTab(el, isAdmin); }
        else toast(r.error || 'Failed.', 'err');
      });
    });
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-online'] = { render };
})();
