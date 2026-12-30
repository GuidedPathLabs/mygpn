/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-admin-admissions-modals.js
 * Role: Companion Modals for mod-admin-admissions.js
 * - Shared Parents Directory Cache Loader & Batch Tier / Fee Matrix Helpers
 * - Modal 1: Full Application Details & Pure-White A4 Slip PDF (gpn-logo1.jpg,
 *   live Office Hours, Batch Tier & Quoted/Matrix Monthly Center Fee)
 * - Modal 2: Full Admin Edit with Batch Tier, Quoted Fee & Permanent Parent
 *   Contact Sync
 * - Modal 4: Reject Application Modal (with LEAD Contact Auto-Save)
 * - Modal 5: Live admission.html Form Settings Modal
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes,
 * 4 honest button variants only (.gpn-btn / -primary / -ok / -danger).
 * Exposes: window.GPN_ADMIN_ADMISSIONS_MODALS & GPN_ADMIN_STUDENTS.admModals
 * ============================================================================ */

(function (global) {
  'use strict';

  const NS = global.GPN_ADMIN_STUDENTS = global.GPN_ADMIN_STUDENTS || {};
  const {
    esc, formatINR, isValidPhone10, cleanPhone10,
    classOptionsHtml, statusBadge, toast, openModal, closeModal,
    printPureWhitePdf, loading
  } = GPN.ui;

  const U = GPN.URLS || {};
  const FALLBACK_OFFICE_HOURS = 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM';

  function getLiveOfficeHours() {
    if (GPN.ui && typeof GPN.ui.getOfficeHours === 'function') {
      return GPN.ui.getOfficeHours('en');
    }
    return GPN.OFFICE_HOURS || FALLBACK_OFFICE_HOURS;
  }

  function sweep(node) {
    if (node && typeof GPN.ui.sweepBrokenImages === 'function') {
      GPN.ui.sweepBrokenImages(node);
    }
  }

  function isUpgradeFlag(a) {
    return Boolean(a && (a.is_online_upgrade === true || a.isOnlineUpgrade === true || String(a.is_online_upgrade || '').toUpperCase() === 'TRUE'));
  }

  function normalizeBatchTier(raw) {
    const val = (raw && typeof raw === 'object')
      ? (raw.batch_tier || raw.batchTier || raw.Batch_Tier || 'STANDARD')
      : (raw || 'STANDARD');
    return String(val).trim().toUpperCase() === 'PREMIUM' ? 'PREMIUM' : 'STANDARD';
  }

  function batchTierLabel(tier) {
    return normalizeBatchTier(tier) === 'PREMIUM'
      ? 'Premium Batch (Max 12)'
      : 'Standard Batch (20–25)';
  }

  function resolveApplicationFeeInfo(a) {
    const tier = normalizeBatchTier(a);
    const matrixFee = Number((a && (a.matrix_fee ?? a.matrixFee)) || 0);
    const quotedFee = Number((a && (a.quoted_monthly_fee ?? a.quotedMonthlyFee)) || 0);
    if (Number.isFinite(matrixFee) && matrixFee > 0) {
      return {
        tier,
        tierLabel: batchTierLabel(tier),
        amount: Math.round(matrixFee),
        matrixFee: Math.round(matrixFee),
        quotedFee: Number.isFinite(quotedFee) && quotedFee > 0 ? Math.round(quotedFee) : 0,
        source: 'matrix'
      };
    }
    if (Number.isFinite(quotedFee) && quotedFee > 0) {
      return {
        tier,
        tierLabel: batchTierLabel(tier),
        amount: Math.round(quotedFee),
        matrixFee: 0,
        quotedFee: Math.round(quotedFee),
        source: 'quoted'
      };
    }
    return {
      tier,
      tierLabel: batchTierLabel(tier),
      amount: 0,
      matrixFee: 0,
      quotedFee: 0,
      source: 'none'
    };
  }

  /* ==========================================================================
   * 01. LOAD EXISTING PARENTS DIRECTORY FOR LIVE CONTACT SYNC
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
   * 02. MODAL 1: APPLICATION FULL DETAILS & PURE-WHITE A4 SLIP PDF
   * ========================================================================== */
  function openAdmissionDetailsModal(app, onUpdated) {
    const ICO = NS.ICO || {};
    const iconHtml = NS.iconHtml || (() => '');
    const a = app || {};
    const wa = typeof NS.waHref === 'function' ? NS.waHref(a.parent_whatsapp || a.parent_phone) : '';
    const isPending = String(a.status || '').toUpperCase() === 'PENDING';
    const isUpgrade = isUpgradeFlag(a);
    const feeInfo = resolveApplicationFeeInfo(a);
    const feeDisplay = feeInfo.amount > 0
      ? (formatINR(feeInfo.amount) + ' / month' + (feeInfo.source === 'matrix' ? ' (Session Matrix)' : ' (Quoted on Form)'))
      : 'To be set at enrollment';

    openModal('Admission Application — ' + a.application_id,
      '<div class="gpn-between gpn-mb">' +
        '<div class="gpn-flex gpn-gap-sm">' +
          statusBadge(a.status) +
          '<span class="gpn-badge ' + (feeInfo.tier === 'PREMIUM' ? 'gpn-badge-gold' : 'gpn-badge-info') + '">' + esc(feeInfo.tierLabel) + '</span>' +
          (feeInfo.amount > 0 ? '<span class="gpn-badge gpn-badge-ok">' + esc(formatINR(feeInfo.amount)) + '/mo</span>' : '') +
          (isUpgrade ? '<span class="gpn-badge gpn-badge-gold">Online Upgrade &rarr; BOTH</span>' : '') +
          '<span class="gpn-badge gpn-badge-info">Session ' + esc(a.session_label || '-') + '</span>' +
          '<span class="gpn-badge gpn-badge-info">Submitted ' + esc(a.submitted_display || '-') + '</span>' +
          (a.enrolled_student_id ? '<span class="gpn-badge gpn-badge-ok">Student ' + esc(a.enrolled_student_id) + '</span>' : '') +
        '</div>' +
        '<div class="gpn-flex gpn-gap-sm">' +
          (isPending ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnDetEditAdm">Edit Fields</button>' : '') +
          '<button type="button" class="gpn-btn gpn-btn-sm" id="btnPrintAdmDetailPdf">' + iconHtml(ICO.print, 'icon-print') + '<span>Print Slip PDF</span></button>' +
        '</div>' +
      '</div>' +

      '<div class="gpn-stu-detail-grid">' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">1. Student Name</div><div class="gpn-stu-kv-v">' + esc(a.student_name) + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">5 &amp; 6. Sex &amp; DOB</div><div class="gpn-stu-kv-v">' + esc(a.gender) + ' &middot; ' + esc(a.dob_display || '-') + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">2. Father / Guardian</div><div class="gpn-stu-kv-v">' + esc(a.father_name) + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">3. Mother Name</div><div class="gpn-stu-kv-v">' + esc(a.mother_name) + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">4. Father Occupation</div><div class="gpn-stu-kv-v">' + esc(a.father_occupation || '-') + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">7. School Name</div><div class="gpn-stu-kv-v">' + esc(a.school_name) + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">8 &amp; 9. Class &amp; Board</div><div class="gpn-stu-kv-v">' + esc(a.class_name) + ' (' + esc(a.board) + ')</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Batch Tier &amp; Center Fee</div><div class="gpn-stu-kv-v">' + esc(feeInfo.tierLabel) + ' &middot; ' + esc(feeDisplay) + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Language Preference</div><div class="gpn-stu-kv-v">' + esc(a.language_pref || 'English') + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Mobile / WhatsApp</div><div class="gpn-stu-kv-v">' +
          esc(a.parent_phone) +
          (a.parent_whatsapp && a.parent_whatsapp !== a.parent_phone ? (' &middot; WA: ' + esc(a.parent_whatsapp)) : '') +
          (wa ? ' <a href="' + esc(wa) + '" target="_blank" rel="noopener noreferrer">WhatsApp</a>' : '') +
        '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Parent Email</div><div class="gpn-stu-kv-v gpn-text-sm gpn-break">' + esc(a.parent_email || '-') + '</div></div>' +
      '</div>' +
      '<div class="gpn-stack-sm gpn-mt-sm">' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Current Address</div><div class="gpn-stu-kv-v gpn-text-sm">' + esc(a.current_address || '-') + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Other Queries</div><div class="gpn-stu-kv-v gpn-text-sm">' + esc(a.queries || 'None') + '</div></div>' +
      '</div>' +
      (a.admin_notes ? '<div class="gpn-muted gpn-text-sm gpn-mt-sm"><strong>Admin Notes:</strong> ' + esc(a.admin_notes) + '</div>' : '') +
      (a.rejection_reason ? '<div class="gpn-alert gpn-alert-err gpn-text-sm gpn-mt-sm"><strong>Rejection Reason:</strong> ' + esc(a.rejection_reason) + ' (' + esc(a.reviewed_by || '') + ' &middot; ' + esc(a.reviewed_display || '') + ')</div>' : ''),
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
        const printLogo = U.INSTITUTE_LOGO || U.LOGO || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg';
        const html =
          '<div class="hdr"><div class="hdr-left"><img src="' + esc(printLogo) + '" alt="Guided Path Noida"><div>' +
            '<h2>Guided Path Noida — Admission Application Record</h2>' +
            '<div class="meta">Application ID: <strong>' + esc(a.application_id) + '</strong> &middot; Session ' + esc(a.session_label || '') + ' &middot; Submitted (IST): ' + esc(a.submitted_display || '') + ' &middot; Status: ' + esc(a.status) + (isUpgrade ? ' &middot; Online Upgrade' : '') + '</div>' +
          '</div></div></div>' +
          '<div class="box"><h3>Personal &amp; Academic Details</h3><table><tbody>' +
            '<tr><th>Student Name</th><td><strong>' + esc(a.student_name) + '</strong></td><th>Sex / DOB</th><td>' + esc(a.gender) + ' &middot; ' + esc(a.dob_display || '-') + '</td></tr>' +
            '<tr><th>Father / Guardian</th><td>' + esc(a.father_name) + '</td><th>Mother Name</th><td>' + esc(a.mother_name) + '</td></tr>' +
            '<tr><th>Father Occupation</th><td>' + esc(a.father_occupation || '-') + '</td><th>School</th><td>' + esc(a.school_name) + '</td></tr>' +
            '<tr><th>Class / Board</th><td>' + esc(a.class_name) + ' (' + esc(a.board) + ')</td><th>Language</th><td>' + esc(a.language_pref || 'English') + '</td></tr>' +
            '<tr><th>Batch Tier</th><td><strong>' + esc(feeInfo.tierLabel) + '</strong></td><th>Monthly GPN Center Fee</th><td><strong>' + esc(feeDisplay) + '</strong></td></tr>' +
            '<tr><th>Mobile / WhatsApp</th><td>' + esc(a.parent_phone) + (a.parent_whatsapp && a.parent_whatsapp !== a.parent_phone ? (' / WA ' + esc(a.parent_whatsapp)) : '') + '</td><th>Email</th><td>' + esc(a.parent_email || '-') + '</td></tr>' +
            '<tr><th>Address</th><td colspan="3">' + esc(a.current_address || '-') + '</td></tr>' +
            (a.queries ? '<tr><th>Queries</th><td colspan="3">' + esc(a.queries) + '</td></tr>' : '') +
          '</tbody></table></div>' +
          '<div class="box"><div class="meta"><strong>Guided Path Noida (GPN Education Center)</strong> — Sector 62, Nawada (Near Govt. School), Noida 201301 &middot; Office Hours: ' + esc(getLiveOfficeHours()) + '</div></div>';
        printPureWhitePdf('Admission Application — ' + a.application_id, html);
      });
    }
  }

  /* ==========================================================================
   * 03. MODAL 2: FULL ADMIN EDIT FOR PENDING ADMISSIONS (WITH BATCH TIER)
   * ========================================================================== */
  async function openEditAdmissionModal(app, onSaved) {
    const a = app || {};
    const feeInfo = resolveApplicationFeeInfo(a);
    openModal('Edit Admission Form — ' + a.application_id, loading('Loading application editor & existing parents...'), { size: 'lg' });
    const parentsList = await loadParentsCacheForAdmissions();
    const body = document.getElementById('gpnModalBody');
    if (!body) return;

    const dobIso = String(a.dob_iso || (a.dob ? String(a.dob).slice(0, 10) : '')).slice(0, 10);
    const matchedPid = (a.matchedParent && a.matchedParent.parentId) ? a.matchedParent.parentId : '';
    const parentOpts = '<option value="">-- Do Not Sync / Keep Typed Contact Details --</option>' +
      parentsList.map((pr) =>
        '<option value="' + esc(pr.parentId) + '"' + (pr.parentId === matchedPid ? ' selected' : '') + '>' +
          esc(pr.parentId) + ' — ' + esc(pr.fullName) + ' (' + esc(pr.phone) + (pr.email ? (' &middot; ' + esc(pr.email)) : '') + ')' +
        '</option>'
      ).join('');

    body.innerHTML =
      '<div class="gpn-alert gpn-mt-0 gpn-text-sm">' +
        'Fix typos (e.g. missing spaces in names, wrong Date of Birth, batch tier, or alternate parent email) before approving. Selecting an existing Parent ID below automatically syncs their permanent Mobile, WhatsApp &amp; Email.' +
      '</div>' +

      '<form id="frmAdmEdit">' +
        '<div class="gpn-field gpn-mb">' +
          '<label for="aeLinkParent">Sync Permanent Contact from Existing Parent ID (Optional)</label>' +
          '<div class="gpn-flex">' +
            '<select class="gpn-select gpn-flex-1" id="aeLinkParent">' + parentOpts + '</select>' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="btnAeSyncParent">Sync Permanent Email &amp; Phone</button>' +
          '</div>' +
          '<div id="aeSyncNote" class="gpn-muted gpn-text-xs gpn-mt-xs"></div>' +
        '</div>' +

        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="aeName">1. Student Full Name *</label><input class="gpn-input" id="aeName" value="' + esc(a.student_name || '') + '" required></div>' +
          '<div class="gpn-field"><label for="aeFather">2. Father / Guardian Name *</label><input class="gpn-input" id="aeFather" value="' + esc(a.father_name || '') + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="aeMother">3. Mother Name *</label><input class="gpn-input" id="aeMother" value="' + esc(a.mother_name || '') + '" required></div>' +
          '<div class="gpn-field"><label for="aeOcc">4. Father Occupation</label><input class="gpn-input" id="aeOcc" value="' + esc(a.father_occupation || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="aeGender">5. Sex *</label><select class="gpn-select" id="aeGender" required>' +
            ['Boy', 'Girl'].map((g) => '<option value="' + g + '"' + (a.gender === g ? ' selected' : '') + '>' + g + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label for="aeDob">6. Date of Birth *</label><input class="gpn-input" type="date" id="aeDob" min="1995-01-01" max="2025-12-31" value="' + esc(dobIso) + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="aeSchool">7. School Name *</label><input class="gpn-input" id="aeSchool" value="' + esc(a.school_name || '') + '" required></div>' +
          '<div class="gpn-field"><label for="aeClass">8. Class (Locked) *</label><select class="gpn-select" id="aeClass" required>' + classOptionsHtml(a.class_name || 'Class 10') + '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="aeBoard">9. Board *</label><select class="gpn-select" id="aeBoard" required>' +
            ['CBSE', 'UP Board', 'ICSE', 'NIOS'].map((bd) => '<option value="' + bd + '"' + ((a.board || 'CBSE') === bd ? ' selected' : '') + '>' + bd + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label for="aeTier">10. Batch Tier *</label><select class="gpn-select" id="aeTier" required>' +
            '<option value="STANDARD"' + (feeInfo.tier === 'STANDARD' ? ' selected' : '') + '>Standard Batch (20–25 students)</option>' +
            '<option value="PREMIUM"' + (feeInfo.tier === 'PREMIUM' ? ' selected' : '') + '>Premium Batch (Max 12 students)</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="aeLang">Language Preference *</label><select class="gpn-select" id="aeLang" required>' +
            ['English', 'हिंदी'].map((lg) => '<option value="' + lg + '"' + ((a.language_pref || 'English') === lg ? ' selected' : '') + '>' + lg + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label for="aeQuotedFee">Quoted Monthly Center Fee (₹)</label><input class="gpn-input" type="number" min="0" id="aeQuotedFee" value="' + esc(feeInfo.amount > 0 ? feeInfo.amount : '') + '" placeholder="Auto from Session Fee Matrix"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="aePhone">Parent 10-Digit Mobile *</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="aePhone" value="' + esc(a.parent_phone || '') + '" required></div>' +
          '<div class="gpn-field"><label for="aeWa">Alternate WhatsApp (10-Digit)</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="aeWa" value="' + esc(a.parent_whatsapp || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label for="aeEmail">Parent Email *</label><input class="gpn-input" type="email" id="aeEmail" value="' + esc(a.parent_email || '') + '" required></div>' +
        '<div class="gpn-field gpn-mt-sm"><label for="aeAddr">Current Address *</label><textarea class="gpn-textarea" id="aeAddr" rows="2" required>' + esc(a.current_address || '') + '</textarea></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="aeQueries">Parent Queries</label><input class="gpn-input" id="aeQueries" value="' + esc(a.queries || '') + '"></div>' +
          '<div class="gpn-field"><label for="aeNotes">Admin Notes</label><input class="gpn-input" id="aeNotes" value="' + esc(a.admin_notes || '') + '"></div>' +
        '</div>' +

        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary" id="btnAeSave">Save Corrected Form</button>' +
          '<button type="button" class="gpn-btn" id="btnAeCancel">Cancel</button>' +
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
          esc(pr.phone) + (pr.email ? (' &middot; <code>' + esc(pr.email) + '</code>') : '') +
          (pr.linkedStudents ? (' &middot; Linked: ' + esc(pr.linkedStudents)) : '');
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
      if (typeof NS.isLikelyEmail === 'function' && !NS.isLikelyEmail(em)) { toast('Enter a valid email address.', 'err'); return; }

      const tierVal = normalizeBatchTier(body.querySelector('#aeTier').value);
      const qFeeRaw = body.querySelector('#aeQuotedFee').value.trim();
      const qFeeNum = qFeeRaw === '' ? 0 : Math.max(0, Number(qFeeRaw) || 0);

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
        batchTier: tierVal,
        batch_tier: tierVal,
        quotedMonthlyFee: qFeeNum,
        quoted_monthly_fee: qFeeNum,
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
   * 04. MODAL 4: REJECT APPLICATION & MODAL 5: LIVE FORM SETTINGS
   * ========================================================================== */
  function openRejectAdmissionModal(app, onRejected) {
    const a = app || {};
    openModal('Reject Application — ' + a.application_id,
      '<div class="gpn-alert gpn-alert-warn gpn-mt-0"><strong>' + esc(a.student_name) + '</strong> (' + esc(a.class_name) + ' &middot; ' + esc(a.parent_phone) + ')</div>' +
      '<form id="frmAdmRej">' +
        '<div class="gpn-field"><label for="arReason">Rejection Reason *</label>' +
          '<input class="gpn-input" id="arReason" required minlength="3" placeholder="e.g. Duplicate submission / Batch full / Inquiry only">' +
          '<div class="gpn-reason-chips">' +
            '<button type="button" class="gpn-reason-chip" data-r="Duplicate application">Duplicate</button>' +
            '<button type="button" class="gpn-reason-chip" data-r="Parent did not complete center verification">Not verified</button>' +
            '<button type="button" class="gpn-reason-chip" data-r="Test / Spam submission">Spam / Test</button>' +
          '</div>' +
        '</div>' +
        '<label class="gpn-flex gpn-mt-sm gpn-text-sm"><input type="checkbox" id="arSaveLead" checked> Save family contact to Forever-Protected Contact Directory as <strong>LEAD</strong></label>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-danger" id="btnArGo">Confirm Reject</button>' +
          '<button type="button" class="gpn-btn" id="btnArCancel">Cancel</button>' +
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
          '<div class="gpn-field"><label for="acOpen">Form Status *</label><select class="gpn-select" id="acOpen">' +
            '<option value="TRUE"' + (cfg.isOpen !== false ? ' selected' : '') + '>OPEN (Accepting Submissions)</option>' +
            '<option value="FALSE"' + (cfg.isOpen === false ? ' selected' : '') + '>PAUSED (Show Closed Notice)</option>' +
          '</select></div>' +
          '<div class="gpn-field"><label for="acSess">Academic Session Label *</label><input class="gpn-input" id="acSess" value="' + esc(cfg.sessionLabel || '2026-27') + '" required placeholder="e.g. 2026-27"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label for="acTitle">Form Heading Title</label><input class="gpn-input" id="acTitle" value="' + esc(cfg.title || 'GPN Offline Admission Form') + '"></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="acSubEn">Subtitle (English)</label><input class="gpn-input" id="acSubEn" value="' + esc(cfg.subtitleEn || '') + '"></div>' +
          '<div class="gpn-field"><label for="acSubHi">Subtitle (हिंदी)</label><input class="gpn-input" id="acSubHi" value="' + esc(cfg.subtitleHi || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label for="acClosed">Paused / Closed Notice Message</label><textarea class="gpn-textarea" id="acClosed" rows="2">' + esc(cfg.closedMessage || '') + '</textarea></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="acCourses">Courses Link</label><input class="gpn-input" id="acCourses" value="' + esc(cfg.coursesUrl || './digital/#courses') + '"></div>' +
          '<div class="gpn-field"><label for="acFees">Fee Guide Link</label><input class="gpn-input" id="acFees" value="' + esc(cfg.feesUrl || './digital/#fees') + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label for="acCat">WhatsApp Fee Catalogue URL</label><input class="gpn-input" id="acCat" value="' + esc(cfg.catalogueUrl || 'https://wa.me/c/919599411511') + '"></div>' +
        '<p class="gpn-muted gpn-text-xs gpn-mt-sm gpn-mb-0">Tip: Keep Courses &amp; Fee Guide as <code>./digital/#courses</code> and <code>./digital/#fees</code> so they open inside an in-page modal without leaving the form.</p>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary" id="btnAcSave">Save Live Form Settings</button>' +
          '<button type="button" class="gpn-btn" id="btnAcCancel">Cancel</button>' +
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

  /* ==========================================================================
   * 05. EXPORT COMPANION NAMESPACE
   * ========================================================================== */
  const exported = {
    isUpgradeFlag,
    normalizeBatchTier,
    batchTierLabel,
    resolveApplicationFeeInfo,
    loadParentsCacheForAdmissions,
    openAdmissionDetailsModal,
    openEditAdmissionModal,
    openRejectAdmissionModal,
    openAdmissionConfigModal
  };

  NS.admModals = exported;
  global.GPN_ADMIN_ADMISSIONS_MODALS = exported;
})(window);
