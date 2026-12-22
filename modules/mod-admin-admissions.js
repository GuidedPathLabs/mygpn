/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.11 — Step E-7 Modular Split)
 * File: gpn-hub/modules/mod-admin-admissions.js
 * Sub-Module of admin-students:
 *   - Tab 2: Offline Admission Applications Queue (PENDING / ENROLLED / REJECTED / ALL)
 *   - Full 14-Field Admin Edit Modal with Permanent Parent Contact Sync
 *   - Manual Approve & Enroll Modal (Live Parent Picker, Email Policy Guard,
 *     Duplicate Student Guard, Mid-Season Migration, 3-Way Welcome Kit PDF)
 *   - Application Full Details & Pure-White A4 Slip PDF
 *   - Reject Application Modal (with LEAD Contact Directory Auto-Save)
 *   - Live admission.html Form Settings Modal (OPEN/PAUSED, Session, Bilingual Copy)
 * ============================================================================ */

(function () {
  'use strict';

  const NS = window.GPN_ADMIN_STUDENTS = window.GPN_ADMIN_STUDENTS || {};
  NS.tabs = NS.tabs || {};

  const {
    esc, todayISTStr, isValidPhone10, cleanPhone10,
    classOptionsHtml, statusBadge, toast, openModal, closeModal,
    confirm: confirmDialog, printPureWhitePdf, loading, empty, skeletonCards
  } = GPN.ui;

  function sweep(node) {
    if (node && typeof GPN.ui.sweepBrokenImages === 'function') {
      GPN.ui.sweepBrokenImages(node);
    }
  }

  /* ==========================================================================
   * HELPER: LOAD EXISTING PARENTS DIRECTORY FOR LIVE CONTACT SYNC
   * ========================================================================== */
  async function loadParentsCacheForAdmissions() {
    const res = await GPN.api('master.parents.list', {}, { silentAuthRedirect: true });
    const rows = (res && res.ok && res.data && Array.isArray(res.data.parents)) ? res.data.parents : [];
    return rows.map((p) => ({
      parentId: p.Parent_ID || p.parent_id || '',
      fullName: p.Parent_Name || p.full_name || '',
      phone: cleanPhone10(p.Parent_Phone || p.parent_phone || ''),
      whatsapp: cleanPhone10(p.Parent_WhatsApp || p.parent_whatsapp || p.Parent_Phone || p.parent_phone || ''),
      email: String(p.Parent_Email || p.email || '').trim().toLowerCase(),
      linkedStudents: p.Linked_Student_IDs || '',
      status: String(p.Parent_Status || p.status || 'ACTIVE').toUpperCase()
    })).filter((p) => p.parentId);
  }

  /* ==========================================================================
   * TAB 2: OFFLINE ADMISSION APPLICATIONS QUEUE
   * ========================================================================== */
  async function renderAdmissionsTab(el, ctx) {
    const isSuper = Boolean(ctx && ctx.isSuper);
    const lookups = (ctx && ctx.lookups) || { admins: [], batches: [] };
    const onCountUpdated = ctx && ctx.updateAdmTabBadge;
    const ICO = NS.ICO || {};
    const iconHtml = NS.iconHtml || (() => '');

    let statusFilter = 'PENDING';
    let lastApps = [];
    let lastCounts = { pending: 0, enrolled: 0, rejected: 0, total: 0 };
    const FORM_PUBLIC_URL = 'https://my.guidedpathnoida.in/admission.html';

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header" style="margin-bottom:10px">' +
          '<h3 class="gpn-card-title">' + iconHtml(ICO.admissions, 'icon-admission-form', 'gpn-r2-ico-sm') + '<span>Offline Admission Applications</span></h3>' +
          '<div class="gpn-flex" style="gap:6px;flex-wrap:wrap">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs" id="btnAdmConfig">Form Settings</button>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs" id="btnAdmCopyUrl">Copy Form Link</button>' +
            '<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="./admission.html" target="_blank" rel="noopener noreferrer">Open Form</a>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs" id="btnAdmRefresh">Refresh</button>' +
          '</div></div>' +

        '<div class="gpn-adm-subbar">' +
          '<div class="gpn-adm-pills" id="admStatusPills">' +
            '<button type="button" class="gpn-adm-pillbtn active" data-st="PENDING">Pending (<span id="admCntPend">0</span>)</button>' +
            '<button type="button" class="gpn-adm-pillbtn" data-st="ENROLLED">Enrolled (<span id="admCntEnr">0</span>)</button>' +
            '<button type="button" class="gpn-adm-pillbtn" data-st="REJECTED">Rejected (<span id="admCntRej">0</span>)</button>' +
            '<button type="button" class="gpn-adm-pillbtn" data-st="ALL">All (<span id="admCntAll">0</span>)</button>' +
          '</div>' +
          '<input class="gpn-input" id="fAdmSearch" placeholder="Search AD-ID, student, father, phone, school..." style="max-width:270px">' +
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
        wrap.innerHTML = empty(
          statusFilter === 'PENDING'
            ? 'No pending offline admission applications right now.'
            : 'No admission applications match the selected filter.'
        );
        return;
      }

      wrap.innerHTML = lastApps.map((a) => {
        const st = String(a.status || 'PENDING').toUpperCase();
        const stCls = st === 'ENROLLED' ? 'st-enrolled' : (st === 'REJECTED' ? 'st-rejected' : 'st-pending');
        const wa = NS.waHref(a.parent_whatsapp || a.parent_phone);
        const flags = [];

        if (st === 'PENDING' && a.matchedParent) {
          flags.push(
            '<span class="gpn-adm-flag is-sib">Sibling Match: ' + esc(a.matchedParent.parentId) + ' (' + esc(a.matchedParent.fullName) + ')' +
            (a.matchedParent.linkedList ? (' · Linked: ' + esc(a.matchedParent.linkedList)) : '') + '</span>'
          );
        }
        if (st === 'PENDING' && a.is_sibling_claim) {
          flags.push('<span class="gpn-adm-flag is-info">Parent Marked Sibling</span>');
        }
        if (st === 'PENDING' && a.emailMismatch && a.matchedParent) {
          flags.push(
            '<span class="gpn-adm-flag is-warn">Email Differs: Form (' + esc(a.parent_email) + ') vs ' + esc(a.matchedParent.parentId) + ' (' + esc(a.matchedParent.email) + ')</span>'
          );
        }
        if (st === 'PENDING' && a.duplicateStudent) {
          flags.push(
            '<span class="gpn-adm-flag is-dup">Possible Duplicate: ' + esc(a.duplicateStudent.studentId) + ' (' + esc(a.duplicateStudent.className) + ' · ' + esc(a.duplicateStudent.mode) + ')</span>'
          );
        }
        if (st === 'PENDING' && a.matchedCustomer) {
          flags.push(
            '<span class="gpn-adm-flag is-info">E-Store Customer: ' + esc(a.matchedCustomer.customerId) + '</span>'
          );
        }
        if (st === 'ENROLLED' && a.enrolled_student_id) {
          flags.push(
            '<span class="gpn-adm-flag is-sib">Enrolled → ' + esc(a.enrolled_student_id) + (a.enrolled_parent_id ? (' · Parent ' + esc(a.enrolled_parent_id)) : '') + '</span>'
          );
        }
        if (st === 'REJECTED' && a.rejection_reason) {
          flags.push(
            '<span class="gpn-adm-flag is-dup">Rejected: ' + esc(a.rejection_reason) + '</span>'
          );
        }

        return (
          '<div class="gpn-adm-card ' + stCls + '">' +
            '<div class="gpn-sc-top">' +
              '<div class="gpn-sc-title">' +
                '<span class="gpn-sc-id">' + esc(a.application_id) + '</span>' +
                '<span class="gpn-sc-name">' + esc(a.student_name) + '</span>' +
                statusBadge(st) +
              '</div>' +
              '<div class="gpn-sc-right">' +
                '<span class="gpn-muted" style="font-size:0.75rem;white-space:nowrap">' + esc(a.session_label || '') + ' · ' + esc(a.submitted_display || '') + '</span>' +
              '</div>' +
            '</div>' +

            '<div class="gpn-sc-meta">' +
              '<span><strong>' + esc(a.class_name) + '</strong> (' + esc(a.board) + ')</span>' +
              '<span class="sep">·</span>' +
              '<span>' + esc(a.gender) + ' · DOB: ' + esc(a.dob_display || '-') + '</span>' +
              '<span class="sep">·</span>' +
              '<span>' + esc(a.language_pref || 'English') + '</span>' +
              '<span class="sep">·</span>' +
              '<span>' + esc(a.school_name) + '</span>' +
            '</div>' +

            '<div class="gpn-sc-meta" style="margin-top:4px">' +
              '<span>Father: <strong style="color:#E2E8F0">' + esc(a.father_name) + '</strong> · Mother: ' + esc(a.mother_name) + '</span>' +
              '<span class="sep">·</span>' +
              '<span class="phone-num">' + esc(a.parent_phone) + '</span>' +
              (wa ? '<a class="gpn-sc-pill gpn-sc-pill-wa" style="padding:2px 7px;min-height:22px;font-size:0.71rem" href="' + esc(wa) + '" target="_blank" rel="noopener noreferrer">WA</a>' : '') +
              (a.parent_email ? '<span class="sep">·</span><span>' + esc(a.parent_email) + '</span>' : '') +
            '</div>' +

            (a.queries
              ? '<div class="gpn-muted" style="font-size:0.78rem;margin-top:6px;padding:6px 9px;border-radius:4px;background:rgba(5,15,32,0.72);border-left:2px solid #38BDF8"><strong>Parent Query:</strong> ' + esc(a.queries) + '</div>'
              : '') +

            (flags.length ? '<div class="gpn-adm-flags">' + flags.join('') + '</div>' : '') +

            '<div class="gpn-sc-actions">' +
              (st === 'PENDING'
                ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs btnAdmApprove" data-id="' + esc(a.application_id) + '">Approve &amp; Enroll</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnAdmEdit" data-id="' + esc(a.application_id) + '">Edit Form</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnAdmView" data-id="' + esc(a.application_id) + '">Full Details</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnAdmReject" data-id="' + esc(a.application_id) + '">Reject</button>'
                : '') +
              (st === 'ENROLLED'
                ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnAdmWk" data-sid="' + esc(a.enrolled_student_id) + '" data-name="' + esc(a.student_name) + '">' + iconHtml(ICO.print, 'icon-print') + '<span>Welcome Kit PDF</span></button>' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnAdm360" data-sid="' + esc(a.enrolled_student_id) + '">360° Profile</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnAdmView" data-id="' + esc(a.application_id) + '">Application Slip</button>'
                : '') +
              (st === 'REJECTED'
                ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnAdmView" data-id="' + esc(a.application_id) + '">Full Details</button>'
                : '') +
              (isSuper && st !== 'ENROLLED'
                ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnAdmDel" data-id="' + esc(a.application_id) + '" title="Delete spam/test entry">Delete</button>'
                : '') +
            '</div>' +
          '</div>'
        );
      }).join('');

      sweep(wrap);

      wrap.querySelectorAll('.btnAdmApprove').forEach((b) => {
        b.addEventListener('click', () => {
          const app = lastApps.find((x) => x.application_id === b.dataset.id);
          if (app) openApproveAdmissionModal(app, lookups, loadAdmissions);
        });
      });

      wrap.querySelectorAll('.btnAdmEdit').forEach((b) => {
        b.addEventListener('click', () => {
          const app = lastApps.find((x) => x.application_id === b.dataset.id);
          if (app) openEditAdmissionModal(app, loadAdmissions);
        });
      });

      wrap.querySelectorAll('.btnAdmView').forEach((b) => {
        b.addEventListener('click', () => {
          const app = lastApps.find((x) => x.application_id === b.dataset.id);
          if (app) openAdmissionDetailsModal(app, loadAdmissions);
        });
      });

      wrap.querySelectorAll('.btnAdmReject').forEach((b) => {
        b.addEventListener('click', () => {
          const app = lastApps.find((x) => x.application_id === b.dataset.id);
          if (app) openRejectAdmissionModal(app, loadAdmissions);
        });
      });

      wrap.querySelectorAll('.btnAdmWk').forEach((b) => {
        b.addEventListener('click', () => {
          if (b.dataset.sid) NS.openWelcomeKitLocal(b.dataset.sid, b.dataset.name || b.dataset.sid);
        });
      });

      wrap.querySelectorAll('.btnAdm360').forEach((b) => {
        b.addEventListener('click', () => {
          if (b.dataset.sid) NS.openStudent360Modal(b.dataset.sid);
        });
      });

      wrap.querySelectorAll('.btnAdmDel').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Application ' + b.dataset.id + '?', 'Permanently removes this non-enrolled admission entry (spam/test cleanup).', { requireText: 'DELETE', danger: true });
          if (!ok) return;
          const dr = await GPN.api('admissions.delete', { applicationId: b.dataset.id, confirmText: 'DELETE' });
          if (dr.ok) { toast('Application ' + b.dataset.id + ' deleted.', 'ok'); loadAdmissions(); }
          else toast(dr.error || 'Delete failed.', 'err');
        });
      });
    }

    el.querySelectorAll('#admStatusPills .gpn-adm-pillbtn').forEach((btn) => {
      btn.addEventListener('click', () => {
        statusFilter = btn.dataset.st;
        el.querySelectorAll('#admStatusPills .gpn-adm-pillbtn').forEach((b) => b.classList.toggle('active', b === btn));
        loadAdmissions();
      });
    });

    let admSearchT = null;
    el.querySelector('#fAdmSearch').addEventListener('input', () => {
      clearTimeout(admSearchT);
      admSearchT = setTimeout(loadAdmissions, 220);
    });
    el.querySelector('#btnAdmRefresh').addEventListener('click', loadAdmissions);
    el.querySelector('#btnAdmConfig').addEventListener('click', openAdmissionConfigModal);
    el.querySelector('#btnAdmCopyUrl').addEventListener('click', async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(FORM_PUBLIC_URL);
          toast('Copied: ' + FORM_PUBLIC_URL, 'ok');
          return;
        }
      } catch (e) {}
      window.prompt('Copy Admission Form URL:', FORM_PUBLIC_URL);
    });

    loadAdmissions();
  }

  /* ==========================================================================
   * MODAL 1: APPLICATION FULL DETAILS & PURE-WHITE A4 SLIP PDF
   * ========================================================================== */
  function openAdmissionDetailsModal(app, onUpdated) {
    const ICO = NS.ICO || {};
    const iconHtml = NS.iconHtml || (() => '');
    const a = app || {};
    const wa = NS.waHref(a.parent_whatsapp || a.parent_phone);
    const isPending = String(a.status || '').toUpperCase() === 'PENDING';

    openModal('Admission Application — ' + a.application_id,
      '<div class="gpn-between gpn-mb" style="gap:8px;flex-wrap:wrap">' +
        '<div class="gpn-flex" style="gap:6px;flex-wrap:wrap">' +
          statusBadge(a.status) +
          '<span class="gpn-badge gpn-badge-info">Session ' + esc(a.session_label || '-') + '</span>' +
          '<span class="gpn-badge gpn-badge-info">Submitted ' + esc(a.submitted_display || '-') + '</span>' +
          (a.enrolled_student_id ? '<span class="gpn-badge gpn-badge-ok">Student ' + esc(a.enrolled_student_id) + '</span>' : '') +
        '</div>' +
        '<div class="gpn-flex" style="gap:6px">' +
          (isPending ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnDetEditAdm">Edit Fields</button>' : '') +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnPrintAdmDetailPdf">' + iconHtml(ICO.print, 'icon-print') + '<span>Print Slip PDF</span></button>' +
        '</div>' +
      '</div>' +

      '<div class="gpn-stu-detail-grid">' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">1. Student Name</div><div class="gpn-stu-kv-v">' + esc(a.student_name) + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">5 &amp; 6. Sex &amp; DOB</div><div class="gpn-stu-kv-v">' + esc(a.gender) + ' · ' + esc(a.dob_display || '-') + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">2. Father / Guardian</div><div class="gpn-stu-kv-v">' + esc(a.father_name) + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">3. Mother Name</div><div class="gpn-stu-kv-v">' + esc(a.mother_name) + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">4. Father Occupation</div><div class="gpn-stu-kv-v">' + esc(a.father_occupation || '-') + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">7. School Name</div><div class="gpn-stu-kv-v">' + esc(a.school_name) + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">8 &amp; 9. Class &amp; Board</div><div class="gpn-stu-kv-v">' + esc(a.class_name) + ' (' + esc(a.board) + ')</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">10. Language Preference</div><div class="gpn-stu-kv-v">' + esc(a.language_pref || 'English') + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">11. Mobile / WhatsApp</div><div class="gpn-stu-kv-v">' + esc(a.parent_phone) + (a.parent_whatsapp && a.parent_whatsapp !== a.parent_phone ? (' · WA: ' + esc(a.parent_whatsapp)) : '') + (wa ? ' <a class="gpn-sc-pill gpn-sc-pill-wa" style="padding:2px 6px;min-height:20px;font-size:0.7rem" href="' + esc(wa) + '" target="_blank" rel="noopener noreferrer">WA</a>' : '') + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">12. Email</div><div class="gpn-stu-kv-v" style="font-size:0.8rem">' + esc(a.parent_email || '-') + '</div></div>' +
        '<div class="gpn-stu-kv" style="grid-column:1/-1"><div class="gpn-stu-kv-k">13. Current Address</div><div class="gpn-stu-kv-v" style="font-size:0.84rem">' + esc(a.current_address || '-') + '</div></div>' +
        '<div class="gpn-stu-kv" style="grid-column:1/-1"><div class="gpn-stu-kv-k">14. Other Queries</div><div class="gpn-stu-kv-v" style="font-size:0.84rem">' + esc(a.queries || 'None') + '</div></div>' +
      '</div>' +
      (a.admin_notes ? '<div class="gpn-muted" style="font-size:0.8rem"><strong>Admin Notes:</strong> ' + esc(a.admin_notes) + '</div>' : '') +
      (a.rejection_reason ? '<div class="gpn-alert gpn-alert-err" style="font-size:0.8rem"><strong>Rejection Reason:</strong> ' + esc(a.rejection_reason) + ' (' + esc(a.reviewed_by || '') + ' · ' + esc(a.reviewed_display || '') + ')</div>' : ''),
      { size: 'lg' }
    );

    sweep(document.getElementById('gpnModalBody'));

    const btnEd = document.getElementById('btnDetEditAdm');
    if (btnEd) {
      btnEd.addEventListener('click', () => {
        closeModal(true);
        openEditAdmissionModal(a, onUpdated);
      });
    }

    const btnPdf = document.getElementById('btnPrintAdmDetailPdf');
    if (btnPdf) {
      btnPdf.addEventListener('click', () => {
        const html =
          '<div class="hdr"><div class="hdr-left"><img src="' + esc(GPN.URLS.LOGO) + '" alt="GPN"><div><h2>Guided Path Noida — Admission Application Record</h2>' +
          '<div class="meta">Application ID: <strong>' + esc(a.application_id) + '</strong> • Session ' + esc(a.session_label || '') + ' • Submitted: ' + esc(a.submitted_display || '') + ' • Status: ' + esc(a.status) + '</div></div></div></div>' +
          '<div class="box"><h3>Personal &amp; Academic Details</h3><table><tbody>' +
            '<tr><th>Student Name</th><td><strong>' + esc(a.student_name) + '</strong></td><th>Sex / DOB</th><td>' + esc(a.gender) + ' · ' + esc(a.dob_display || '-') + '</td></tr>' +
            '<tr><th>Father / Guardian</th><td>' + esc(a.father_name) + '</td><th>Mother Name</th><td>' + esc(a.mother_name) + '</td></tr>' +
            '<tr><th>Father Occupation</th><td>' + esc(a.father_occupation || '-') + '</td><th>School</th><td>' + esc(a.school_name) + '</td></tr>' +
            '<tr><th>Class / Board</th><td>' + esc(a.class_name) + ' (' + esc(a.board) + ')</td><th>Language</th><td>' + esc(a.language_pref || 'English') + '</td></tr>' +
            '<tr><th>Mobile / WhatsApp</th><td>' + esc(a.parent_phone) + (a.parent_whatsapp && a.parent_whatsapp !== a.parent_phone ? (' / WA ' + esc(a.parent_whatsapp)) : '') + '</td><th>Email</th><td>' + esc(a.parent_email || '-') + '</td></tr>' +
            '<tr><th>Address</th><td colspan="3">' + esc(a.current_address || '-') + '</td></tr>' +
            (a.queries ? '<tr><th>Queries</th><td colspan="3">' + esc(a.queries) + '</td></tr>' : '') +
          '</tbody></table></div>' +
          '<div class="box" style="font-size:11.5px;color:#475569"><strong>Guided Path Noida (GPN Education Center)</strong> — Sector 62, Nawada (Near Govt. School), Noida 201301 • Office Hours: Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM</div>';
        printPureWhitePdf('Admission Application — ' + a.application_id, html);
      });
    }
  }

  /* ==========================================================================
   * MODAL 2: FULL 14-FIELD ADMIN EDIT FOR PENDING ADMISSION APPLICATIONS
   * ========================================================================== */
  async function openEditAdmissionModal(app, onSaved) {
    const a = app || {};
    openModal('Edit Admission Form — ' + a.application_id, loading('Loading application editor & existing parents...'), { size: 'lg' });
    const parentsList = await loadParentsCacheForAdmissions();
    const body = document.getElementById('gpnModalBody');
    if (!body) return;

    const dobIso = String(a.dob_iso || (a.dob ? String(a.dob).slice(0, 10) : '')).slice(0, 10);
    const matchedPid = (a.matchedParent && a.matchedParent.parentId) ? a.matchedParent.parentId : '';
    const parentOpts = '<option value="">-- Do Not Sync / Keep Typed Contact Details --</option>' +
      parentsList.map((pr) =>
        '<option value="' + esc(pr.parentId) + '"' + (pr.parentId === matchedPid ? ' selected' : '') + '>' +
          esc(pr.parentId) + ' — ' + esc(pr.fullName) + ' (' + esc(pr.phone) + (pr.email ? (' · ' + esc(pr.email)) : '') + ')' +
        '</option>'
      ).join('');

    body.innerHTML =
      '<div class="gpn-alert gpn-alert-info" style="margin-top:0;font-size:0.82rem">' +
        'Fix typos (e.g. missing spaces in names, wrong Date of Birth, or alternate parent email) before approving. Selecting an existing Parent ID below automatically syncs their permanent Mobile, WhatsApp &amp; Email.' +
      '</div>' +

      '<form id="frmAdmEdit">' +
        '<div class="gpn-field gpn-mb">' +
          '<label>Sync Permanent Contact from Existing Parent ID (Optional)</label>' +
          '<div class="gpn-flex" style="gap:8px;flex-wrap:wrap">' +
            '<select class="gpn-select" id="aeLinkParent" style="flex:1 1 260px">' + parentOpts + '</select>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnAeSyncParent">Sync Permanent Email &amp; Phone</button>' +
          '</div>' +
          '<div id="aeSyncNote" class="gpn-muted" style="font-size:0.75rem;margin-top:4px"></div>' +
        '</div>' +

        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>1. Student Full Name *</label><input class="gpn-input" id="aeName" value="' + esc(a.student_name || '') + '" required></div>' +
          '<div class="gpn-field"><label>2. Father / Guardian Name *</label><input class="gpn-input" id="aeFather" value="' + esc(a.father_name || '') + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>3. Mother Name *</label><input class="gpn-input" id="aeMother" value="' + esc(a.mother_name || '') + '" required></div>' +
          '<div class="gpn-field"><label>4. Father Occupation</label><input class="gpn-input" id="aeOcc" value="' + esc(a.father_occupation || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>5. Sex *</label><select class="gpn-select" id="aeGender" required>' +
            ['Boy', 'Girl'].map((g) => '<option value="' + g + '"' + (a.gender === g ? ' selected' : '') + '>' + g + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>6. Date of Birth *</label><input class="gpn-input" type="date" id="aeDob" min="1995-01-01" max="2025-12-31" value="' + esc(dobIso) + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>7. School Name *</label><input class="gpn-input" id="aeSchool" value="' + esc(a.school_name || '') + '" required></div>' +
          '<div class="gpn-field"><label>8. Class (Locked) *</label><select class="gpn-select" id="aeClass" required>' + classOptionsHtml(a.class_name || 'Class 10') + '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>9. Board *</label><select class="gpn-select" id="aeBoard" required>' +
            ['CBSE', 'UP Board', 'ICSE', 'NIOS'].map((bd) => '<option value="' + bd + '"' + ((a.board || 'CBSE') === bd ? ' selected' : '') + '>' + bd + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>10. Language Preference *</label><select class="gpn-select" id="aeLang" required>' +
            ['English', 'हिंदी'].map((lg) => '<option value="' + lg + '"' + ((a.language_pref || 'English') === lg ? ' selected' : '') + '>' + lg + '</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>11. Parent 10-Digit Mobile *</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="aePhone" value="' + esc(a.parent_phone || '') + '" required></div>' +
          '<div class="gpn-field"><label>Alternate WhatsApp (10-Digit)</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="aeWa" value="' + esc(a.parent_whatsapp || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>12. Parent Email *</label><input class="gpn-input" type="email" id="aeEmail" value="' + esc(a.parent_email || '') + '" required></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>13. Current Address *</label><textarea class="gpn-textarea" id="aeAddr" rows="2" required>' + esc(a.current_address || '') + '</textarea></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>14. Parent Queries</label><input class="gpn-input" id="aeQueries" value="' + esc(a.queries || '') + '"></div>' +
          '<div class="gpn-field"><label>Admin Notes</label><input class="gpn-input" id="aeNotes" value="' + esc(a.admin_notes || '') + '"></div>' +
        '</div>' +

        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary" id="btnAeSave">Save Corrected Form</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline" id="btnAeCancel">Cancel</button>' +
        '</div>' +
      '</form>';

    const parSel = body.querySelector('#aeLinkParent');
    const syncNote = body.querySelector('#aeSyncNote');
    function applyParentContactSync(explicit) {
      const pid = parSel.value;
      const pr = parentsList.find((x) => x.parentId === pid);
      if (!pr) {
        if (syncNote) syncNote.textContent = '';
        return;
      }
      if (pr.phone) body.querySelector('#aePhone').value = pr.phone;
      if (pr.whatsapp || pr.phone) body.querySelector('#aeWa').value = pr.whatsapp || pr.phone;
      if (pr.email) body.querySelector('#aeEmail').value = pr.email;
      if (explicit && pr.fullName) body.querySelector('#aeFather').value = pr.fullName;
      if (syncNote) {
        syncNote.innerHTML = 'Synced permanent contact from <strong>' + esc(pr.parentId) + ' (' + esc(pr.fullName) + ')</strong>: ' +
          esc(pr.phone) + (pr.email ? (' · <code>' + esc(pr.email) + '</code>') : '') +
          (pr.linkedStudents ? (' · Linked: ' + esc(pr.linkedStudents)) : '');
      }
      if (explicit) toast('Synced permanent phone, email & father name from ' + pr.parentId, 'ok');
    }

    parSel.addEventListener('change', () => applyParentContactSync(false));
    body.querySelector('#btnAeSyncParent').addEventListener('click', () => applyParentContactSync(true));
    body.querySelector('#btnAeCancel').addEventListener('click', () => closeModal(true));

    body.querySelector('#frmAdmEdit').addEventListener('submit', async (e) => {
      e.preventDefault();
      const ph = body.querySelector('#aePhone').value.trim();
      const wa = body.querySelector('#aeWa').value.trim();
      const em = body.querySelector('#aeEmail').value.trim().toLowerCase();
      if (!isValidPhone10(ph)) { toast('Enter a valid 10-digit Indian mobile number.', 'err'); return; }
      if (wa && !isValidPhone10(wa)) { toast('Enter a valid 10-digit WhatsApp number or leave blank.', 'err'); return; }
      if (!NS.isLikelyEmail(em)) { toast('Enter a valid email address.', 'err'); return; }

      const btn = body.querySelector('#btnAeSave');
      btn.disabled = true;
      btn.textContent = 'Saving...';

      const r = await GPN.api('admissions.update', {
        applicationId: a.application_id,
        studentName: body.querySelector('#aeName').value.trim(),
        fatherName: body.querySelector('#aeFather').value.trim(),
        motherName: body.querySelector('#aeMother').value.trim(),
        fatherOccupation: body.querySelector('#aeOcc').value.trim(),
        gender: body.querySelector('#aeGender').value,
        dob: body.querySelector('#aeDob').value.trim(),
        schoolName: body.querySelector('#aeSchool').value.trim(),
        className: body.querySelector('#aeClass').value,
        board: body.querySelector('#aeBoard').value,
        languagePref: body.querySelector('#aeLang').value,
        parentPhone: cleanPhone10(ph),
        parentWhatsapp: wa ? cleanPhone10(wa) : cleanPhone10(ph),
        parentEmail: em,
        currentAddress: body.querySelector('#aeAddr').value.trim(),
        queries: body.querySelector('#aeQueries').value.trim(),
        adminNotes: body.querySelector('#aeNotes').value.trim()
      });

      btn.disabled = false;
      btn.textContent = 'Save Corrected Form';

      if (!r.ok) { toast(r.error || 'Could not save changes.', 'err'); return; }
      closeModal(true);
      toast('Application ' + a.application_id + ' updated cleanly!', 'ok');
      if (onSaved) onSaved();
    });
  }

  /* ==========================================================================
   * MODAL 3: MANUAL APPROVE & ENROLL (LIVE PARENT PICKER + FULL-FIELD FIX)
   * ========================================================================== */
  async function openApproveAdmissionModal(app, lookups, onEnrolled) {
    const ICO = NS.ICO || {};
    const iconHtml = NS.iconHtml || (() => '');
    const a = app || {};
    openModal('Approve & Enroll — ' + a.application_id + ' (' + a.student_name + ')', loading('Loading enrollment form & parents directory...'), { size: 'lg' });
    const parentsList = await loadParentsCacheForAdmissions();
    const body = document.getElementById('gpnModalBody');
    if (!body) return;

    const dobIso = String(a.dob_iso || (a.dob ? String(a.dob).slice(0, 10) : '')).slice(0, 10);
    const matchedPid = (a.matchedParent && a.matchedParent.parentId) ? a.matchedParent.parentId : '';
    const parentOpts = '<option value="">-- New Parent / Auto-Match by Mobile --</option>' +
      parentsList.map((pr) =>
        '<option value="' + esc(pr.parentId) + '"' + (pr.parentId === matchedPid ? ' selected' : '') + '>' +
          esc(pr.parentId) + ' — ' + esc(pr.fullName) + ' (' + esc(pr.phone) + (pr.email ? (' · ' + esc(pr.email)) : '') + ')' +
        '</option>'
      ).join('');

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
      '<div id="aaParentBannerWrap"></div>' +

      (a.duplicateStudent
        ? '<div class="gpn-alert gpn-alert-err" style="margin-top:0;font-size:0.83rem">' +
            '<strong>Possible Duplicate Student:</strong> <strong>' + esc(a.duplicateStudent.studentId) + '</strong> (' + esc(a.duplicateStudent.fullName) + ' · ' + esc(a.duplicateStudent.className) + ' · ' + esc(a.duplicateStudent.mode) + ' · ' + esc(a.duplicateStudent.status) + ').' +
            '<label class="gpn-flex gpn-mt-sm" style="cursor:pointer;font-weight:700"><input type="checkbox" id="admAllowDup"> Confirm enrolling anyway (not a duplicate)</label>' +
          '</div>'
        : '') +

      '<form id="frmAdmApprove">' +
        '<div class="gpn-field gpn-mb">' +
          '<label>Link to Existing Parent Account (Selecting auto-syncs permanent Phone &amp; Email)</label>' +
          '<select class="gpn-select" id="aaLinkParent">' + parentOpts + '</select>' +
        '</div>' +

        '<div id="aaEmailMismatchBox" class="gpn-hidden"></div>' +

        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Student Full Name *</label><input class="gpn-input" id="aaName" value="' + esc(a.student_name || '') + '" required></div>' +
          '<div class="gpn-field"><label>Father / Guardian Name *</label><input class="gpn-input" id="aaFather" value="' + esc(a.father_name || '') + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Parent 10-Digit Mobile *</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="aaPhone" value="' + esc(a.parent_phone || '') + '" required></div>' +
          '<div class="gpn-field"><label>Parent Email *</label><input class="gpn-input" type="email" id="aaEmail" value="' + esc(a.parent_email || '') + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Class (Locked) *</label><select class="gpn-select" id="aaClass" required>' + classOptionsHtml(a.class_name || 'Class 10') + '</select></div>' +
          '<div class="gpn-field"><label>Board *</label><select class="gpn-select" id="aaBoard">' +
            ['CBSE', 'UP Board', 'ICSE', 'NIOS'].map((bd) => '<option value="' + bd + '"' + ((a.board || 'CBSE') === bd ? ' selected' : '') + '>' + bd + '</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Coaching Mode *</label><select class="gpn-select" id="aaMode"><option value="OFFLINE" selected>OFFLINE</option><option value="BOTH">BOTH</option><option value="ONLINE">ONLINE (₹0)</option></select></div>' +
          '<div class="gpn-field"><label>Monthly GPN Center Fee (₹) *</label><input class="gpn-input" type="number" min="0" id="aaFee" value="0" required placeholder="e.g. 2500"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Assigned Faculty *</label><select class="gpn-select" id="aaTeacher">' + teacherOpts + '</select></div>' +
          '<div class="gpn-field"><label>Date of Joining (dd-MMM-yyyy) *</label><input class="gpn-input" id="aaDoj" value="' + esc(todayISTStr()) + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Assign Batch (Optional)</label><select class="gpn-select" id="aaBatch">' + batchOpts + '</select></div>' +
          '<div class="gpn-field"><label>School Name *</label><input class="gpn-input" id="aaSchool" value="' + esc(a.school_name || '') + '" required></div>' +
        '</div>' +

        '<details class="gpn-mt-sm" style="padding:10px 12px;border-radius:4px;border:1px solid rgba(56,189,248,0.28);background:rgba(5,15,32,0.55)">' +
          '<summary style="cursor:pointer;font-weight:700;color:#7DD3FC;font-size:0.84rem">Fix Personal &amp; Address Details (DOB: ' + esc(a.dob_display || dobIso || '-') + ' · ' + esc(a.gender || '-') + ' · Mother: ' + esc(a.mother_name || '-') + ')</summary>' +
          '<div class="gpn-form-row gpn-mt-sm">' +
            '<div class="gpn-field"><label>Date of Birth *</label><input class="gpn-input" type="date" id="aaDob" min="1995-01-01" max="2025-12-31" value="' + esc(dobIso) + '" required></div>' +
            '<div class="gpn-field"><label>Sex *</label><select class="gpn-select" id="aaGender">' +
              ['Boy', 'Girl'].map((g) => '<option value="' + g + '"' + (a.gender === g ? ' selected' : '') + '>' + g + '</option>').join('') +
            '</select></div>' +
          '</div>' +
          '<div class="gpn-form-row gpn-mt-sm">' +
            '<div class="gpn-field"><label>Mother Name *</label><input class="gpn-input" id="aaMother" value="' + esc(a.mother_name || '') + '" required></div>' +
            '<div class="gpn-field"><label>Father Occupation</label><input class="gpn-input" id="aaOcc" value="' + esc(a.father_occupation || '') + '"></div>' +
          '</div>' +
          '<div class="gpn-form-row gpn-mt-sm">' +
            '<div class="gpn-field"><label>Language Preference</label><select class="gpn-select" id="aaLang">' +
              ['English', 'हिंदी'].map((lg) => '<option value="' + lg + '"' + ((a.language_pref || 'English') === lg ? ' selected' : '') + '>' + lg + '</option>').join('') +
            '</select></div>' +
            '<div class="gpn-field"><label>Alternate WhatsApp</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="aaWa" value="' + esc(a.parent_whatsapp || a.parent_phone || '') + '"></div>' +
          '</div>' +
          '<div class="gpn-field gpn-mt-sm"><label>Current Address *</label><textarea class="gpn-textarea" id="aaAddr" rows="2" required>' + esc(a.current_address || '') + '</textarea></div>' +
        '</details>' +

        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Paid Till Month (Optional Migration)</label><input class="gpn-input" id="aaPaidTill" placeholder="e.g. Nov-2026"></div>' +
          '<div class="gpn-field"><label>Admin Notes</label><input class="gpn-input" id="aaNotes" value="' + esc(a.admin_notes || '') + '" placeholder="Optional enrollment notes"></div>' +
        '</div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-ok" id="btnAaSubmit">Confirm Approve &amp; Enroll Student</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline" id="btnAaCancel">Cancel</button>' +
        '</div>' +
      '</form>';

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
        '<div class="gpn-alert gpn-alert-ok" style="margin-top:0;font-size:0.83rem">' +
          '<strong>Linked Family Account:</strong> <strong>' + esc(pr.parentId) + ' (' + esc(pr.fullName) + ')</strong> · Mobile <code>' + esc(pr.phone) + '</code>' +
          (pr.email ? (' · Permanent Email: <code>' + esc(pr.email) + '</code>') : '') +
          (pr.linkedStudents ? (' · Linked: ' + esc(pr.linkedStudents)) : '') +
        '</div>';

      if (pr.phone) phInp.value = pr.phone;
      if (waInp && (pr.whatsapp || pr.phone)) waInp.value = pr.whatsapp || pr.phone;
      if (pr.email) emInp.value = pr.email;

      if (pr.email && formOriginalEmail && pr.email !== formOriginalEmail) {
        mismatchBox.className = 'gpn-alert gpn-alert-warn';
        mismatchBox.style.marginTop = '0';
        mismatchBox.style.fontSize = '0.82rem';
        mismatchBox.innerHTML =
          '<strong>Email Auto-Synced to Permanent Parent Email:</strong><br>' +
          'Permanent ' + esc(pr.parentId) + ' email: <code>' + esc(pr.email) + '</code> (active in field below)<br>' +
          'Submitted form email: <code>' + esc(formOriginalEmail) + '</code>' +
          '<div class="gpn-field gpn-mt-sm" style="margin-bottom:0"><label style="font-size:0.78rem">Parent Email Action:</label>' +
            '<select class="gpn-select" id="admEmailPolicy">' +
              '<option value="KEEP_EXISTING" selected>Keep Permanent Parent Email (' + esc(pr.email) + ') — Recommended</option>' +
              '<option value="UPDATE_PARENT">Overwrite ' + esc(pr.parentId) + ' Email with Form Email (' + esc(formOriginalEmail) + ')</option>' +
            '</select></div>';
        const polSel = mismatchBox.querySelector('#admEmailPolicy');
        if (polSel) {
          polSel.addEventListener('change', () => {
            emInp.value = polSel.value === 'UPDATE_PARENT' ? formOriginalEmail : pr.email;
          });
        }
      } else {
        mismatchBox.className = 'gpn-hidden';
        mismatchBox.innerHTML = '';
      }

      if (userChanged) {
        toast('Synced permanent mobile & email from ' + pr.parentId, 'ok');
      }
    }

    parSel.addEventListener('change', () => syncSelectedParent(true));
    syncSelectedParent(false);

    const modeSel = body.querySelector('#aaMode');
    const feeInp = body.querySelector('#aaFee');
    const syncFee = () => {
      const isOn = modeSel.value === 'ONLINE';
      if (isOn) feeInp.value = '0';
      feeInp.readOnly = isOn;
    };
    modeSel.addEventListener('change', syncFee);
    syncFee();
    setTimeout(() => { feeInp.focus(); feeInp.select(); }, 80);

    body.querySelector('#btnAaCancel').addEventListener('click', () => closeModal(true));

    body.querySelector('#frmAdmApprove').addEventListener('submit', async (e) => {
      e.preventDefault();
      const ph = phInp.value.trim();
      const em = emInp.value.trim().toLowerCase();
      if (!isValidPhone10(ph)) { toast('Enter a valid 10-digit Indian mobile number.', 'err'); return; }
      if (!NS.isLikelyEmail(em)) { toast('Enter a valid parent email address.', 'err'); return; }
      const feeVal = modeSel.value === 'ONLINE' ? 0 : Number(feeInp.value || 0);
      if (modeSel.value !== 'ONLINE' && feeVal <= 0) {
        const okZero = await confirmDialog('Monthly Fee is ₹0?', 'You are enrolling an ' + modeSel.value + ' student with ₹0 Monthly GPN Center Fee. Continue anyway?');
        if (!okZero) { feeInp.focus(); feeInp.select(); return; }
      }
      const dupChk = body.querySelector('#admAllowDup');
      if (a.duplicateStudent && dupChk && !dupChk.checked) {
        toast('Tick the duplicate confirmation box to enroll anyway.', 'warn');
        return;
      }

      const btn = body.querySelector('#btnAaSubmit');
      btn.disabled = true;
      btn.textContent = 'Enrolling Student...';

      const batchSel = body.querySelector('#aaBatch');
      const selOpt = batchSel && batchSel.options[batchSel.selectedIndex];
      const batchId = selOpt ? String(selOpt.getAttribute('data-bid') || '') : '';
      const policySel = body.querySelector('#admEmailPolicy');

      const payload = {
        applicationId: a.application_id,
        linkedParentId: parSel.value || '',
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
        Class: body.querySelector('#aaClass').value,
        Board: body.querySelector('#aaBoard').value,
        School_Name: body.querySelector('#aaSchool').value.trim(),
        Mode: modeSel.value,
        Monthly_Fee: feeVal,
        Teacher_ID: body.querySelector('#aaTeacher').value,
        DOJ: body.querySelector('#aaDoj').value.trim(),
        Batch_Name: batchSel ? batchSel.value : '',
        Batch_ID: batchId,
        Notes: body.querySelector('#aaNotes').value.trim(),
        adminNotes: body.querySelector('#aaNotes').value.trim(),
        emailPolicy: policySel ? policySel.value : 'KEEP_EXISTING',
        allowDuplicate: Boolean(dupChk && dupChk.checked)
      };
      const pt = NS.normalizePaidTillMonth(body.querySelector('#aaPaidTill').value);
      if (pt) payload.Paid_Till_Month = pt;

      const r = await GPN.api('admissions.approveAndEnroll', payload);
      btn.disabled = false;
      btn.textContent = 'Confirm Approve & Enroll Student';

      if (!r.ok) { toast(r.error || 'Enrollment failed.', 'err'); return; }
      const cr = r.data || {};
      closeModal(true);
      toast('Approved ' + a.application_id + ' → Student ' + (cr.Student_ID || cr.enrolledStudentId) + '!', 'ok');
      if (onEnrolled) onEnrolled();

      const sid = cr.Student_ID || cr.enrolledStudentId || '';
      openModal('Admission Approved & Enrolled — ' + sid,
        '<div class="gpn-alert gpn-alert-ok" style="margin-top:0"><strong>' + esc(payload.Student_Name) + '</strong> enrolled cleanly from <code>' + esc(a.application_id) + '</code>!</div>' +
        '<div class="gpn-table-wrap"><table class="gpn-table"><tbody>' +
          '<tr><th>Student ID</th><td><strong>' + esc(sid) + '</strong></td></tr>' +
          '<tr><th>Student One-Time Code</th><td><strong>' + esc(cr.Onboarding_Temp_PW || cr.Default_Password || '-') + '</strong></td></tr>' +
          (cr.Parent ? '<tr><th>Parent ID</th><td><strong>' + esc(cr.Parent.parentId) + '</strong>' + (cr.Parent.created ? ' (New Parent Account)' : ' (Linked Existing Parent)') + '</td></tr>' : '') +
          (cr.Parent && cr.Parent.tempPassword ? '<tr><th>Parent One-Time Code</th><td><strong>' + esc(cr.Parent.tempPassword) + '</strong></td></tr>' : '') +
          (cr.parentEmailUpdated ? '<tr><th>Parent Email Updated</th><td><code>' + esc(cr.updatedParentEmail) + '</code></td></tr>' : '') +
        '</tbody></table></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="button" class="gpn-btn gpn-btn-primary" id="btnEnrWk">' + iconHtml(ICO.print, 'icon-print') + '<span>Print 3-Way Welcome Kit PDF</span></button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline" id="btnEnrDone">Done</button>' +
        '</div>',
        { size: 'sm' }
      );
      sweep(document.getElementById('gpnModalBody'));
      document.getElementById('btnEnrWk').addEventListener('click', () => NS.openWelcomeKitLocal(sid, payload.Student_Name));
      document.getElementById('btnEnrDone').addEventListener('click', () => closeModal(true));
    });
  }

  /* ==========================================================================
   * MODAL 4: REJECT APPLICATION (+ OPTIONAL LEAD SAVE TO CONTACT DIRECTORY)
   * ========================================================================== */
  function openRejectAdmissionModal(app, onRejected) {
    const a = app || {};
    openModal('Reject Application — ' + a.application_id,
      '<div class="gpn-alert gpn-alert-warn" style="margin-top:0"><strong>' + esc(a.student_name) + '</strong> (' + esc(a.class_name) + ' · ' + esc(a.parent_phone) + ')</div>' +
      '<form id="frmAdmRej">' +
        '<div class="gpn-field"><label>Rejection Reason *</label>' +
          '<input class="gpn-input" id="arReason" required minlength="3" placeholder="e.g. Duplicate submission / Batch full / Inquiry only">' +
          '<div class="gpn-reason-chips">' +
            '<button type="button" class="gpn-reason-chip" data-r="Duplicate application">Duplicate</button>' +
            '<button type="button" class="gpn-reason-chip" data-r="Parent did not complete center verification">Not verified</button>' +
            '<button type="button" class="gpn-reason-chip" data-r="Test / Spam submission">Spam / Test</button>' +
          '</div></div>' +
        '<label class="gpn-flex gpn-mt-sm" style="cursor:pointer;font-size:0.84rem">' +
          '<input type="checkbox" id="arSaveLead" checked> Save family contact to Forever-Protected Contact Directory as <strong>LEAD</strong>' +
        '</label>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-danger" id="btnArGo">Confirm Reject</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline" id="btnArCancel">Cancel</button>' +
        '</div>' +
      '</form>',
      { size: 'sm' }
    );
    const inp = document.getElementById('arReason');
    document.querySelectorAll('#frmAdmRej .gpn-reason-chip').forEach((ch) => {
      ch.addEventListener('click', () => { inp.value = ch.dataset.r; inp.focus(); });
    });
    document.getElementById('btnArCancel').addEventListener('click', () => closeModal(true));
    document.getElementById('frmAdmRej').addEventListener('submit', async (e) => {
      e.preventDefault();
      const reason = inp.value.trim();
      if (reason.length < 3) { toast('Enter a short reason (min 3 characters).', 'warn'); return; }
      const btn = document.getElementById('btnArGo');
      btn.disabled = true;
      const r = await GPN.api('admissions.reject', {
        applicationId: a.application_id,
        reason,
        saveToContacts: document.getElementById('arSaveLead').checked
      });
      btn.disabled = false;
      if (r.ok) {
        closeModal(true);
        toast('Application ' + a.application_id + ' rejected' + (r.data && r.data.savedLead ? ' (saved as LEAD).' : '.'), 'ok');
        if (onRejected) onRejected();
      } else {
        toast(r.error || 'Reject failed.', 'err');
      }
    });
  }

  /* ==========================================================================
   * MODAL 5: LIVE ADMISSION FORM SETTINGS (OPEN/PAUSED, SESSION, BILINGUAL)
   * ========================================================================== */
  async function openAdmissionConfigModal() {
    openModal('Live Admission Form Settings', loading('Loading live admission.html configuration...'), { size: 'md' });
    const res = await GPN.api('public.admissions.config', {});
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!res.ok) { body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error || 'Could not load config.') + '</div>'; return; }
    const cfg = res.data || {};
    body.innerHTML =
      '<form id="frmAdmCfg">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Form Status *</label><select class="gpn-select" id="acOpen">' +
            '<option value="TRUE"' + (cfg.isOpen !== false ? ' selected' : '') + '>OPEN (Accepting Submissions)</option>' +
            '<option value="FALSE"' + (cfg.isOpen === false ? ' selected' : '') + '>PAUSED (Show Closed Notice)</option>' +
          '</select></div>' +
          '<div class="gpn-field"><label>Academic Session Label *</label><input class="gpn-input" id="acSess" value="' + esc(cfg.sessionLabel || '2026-27') + '" required placeholder="e.g. 2026-27"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Form Heading Title</label><input class="gpn-input" id="acTitle" value="' + esc(cfg.title || 'GPN Offline Admission Form') + '"></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Subtitle (English)</label><input class="gpn-input" id="acSubEn" value="' + esc(cfg.subtitleEn || '') + '"></div>' +
          '<div class="gpn-field"><label>Subtitle (हिंदी)</label><input class="gpn-input" id="acSubHi" value="' + esc(cfg.subtitleHi || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Paused / Closed Notice Message</label><textarea class="gpn-textarea" id="acClosed" rows="2">' + esc(cfg.closedMessage || '') + '</textarea></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Courses Link</label><input class="gpn-input" id="acCourses" value="' + esc(cfg.coursesUrl || './digital/#courses') + '"></div>' +
          '<div class="gpn-field"><label>Fee Guide Link</label><input class="gpn-input" id="acFees" value="' + esc(cfg.feesUrl || './digital/#fees') + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>WhatsApp Fee Catalogue URL</label><input class="gpn-input" id="acCat" value="' + esc(cfg.catalogueUrl || 'https://wa.me/c/919599411511') + '"></div>' +
        '<p class="gpn-muted" style="font-size:0.76rem;margin:8px 0 0">Tip: Keep Courses &amp; Fee Guide as <code>./digital/#courses</code> and <code>./digital/#fees</code> so they open inside an in-page modal without leaving the form.</p>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary" id="btnAcSave">Save Live Form Settings</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline" id="btnAcCancel">Cancel</button>' +
        '</div>' +
      '</form>';

    document.getElementById('btnAcCancel').addEventListener('click', () => closeModal(true));
    document.getElementById('frmAdmCfg').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btnAcSave');
      btn.disabled = true;
      const sr = await GPN.api('admissions.config.save', {
        isOpen: document.getElementById('acOpen').value === 'TRUE',
        sessionLabel: document.getElementById('acSess').value.trim(),
        title: document.getElementById('acTitle').value.trim(),
        subtitleEn: document.getElementById('acSubEn').value.trim(),
        subtitleHi: document.getElementById('acSubHi').value.trim(),
        closedMessage: document.getElementById('acClosed').value.trim(),
        coursesUrl: document.getElementById('acCourses').value.trim(),
        feesUrl: document.getElementById('acFees').value.trim(),
        catalogueUrl: document.getElementById('acCat').value.trim()
      });
      btn.disabled = false;
      if (sr.ok) {
        closeModal(true);
        toast('Admission form settings updated live!', 'ok');
      } else {
        toast(sr.error || 'Could not save settings.', 'err');
      }
    });
  }

  NS.tabs.admissions = renderAdmissionsTab;
})();
