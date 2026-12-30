/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-admin-overview-settings.js
 * Role: Settings & Staff Companion for mod-admin-overview.js
 * - Tab 3: Core System Controls (PostgreSQL gpn_central toggles & operational
 *   values incl. E-Store Welcome Reward Caps & Advanced Keys drawer)
 * - Dedicated Editable Center Office Hours (EN + HI) card (SUPER_ADMIN) wired
 *   to master.officeHours.save with instant GPN.ui.setOfficeHours() sync
 * - Staff & Teachers Directory (T0001 CRUD: Add, Edit, Reset PW, Toggle,
 *   Delete) with deduplicated Display Name / Full Name display
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes,
 * 4 honest button variants only (.gpn-btn / -primary / -ok / -danger).
 * Exposes: window.GPN_ADMIN_OVERVIEW_SETTINGS
 * ============================================================================ */

(function (global) {
  'use strict';

  const {
    esc, statusBadge, toast, openModal, closeModal,
    confirm: confirmDialog, skeletonCards
  } = GPN.ui;

  const DEFAULT_OFFICE_HOURS_EN = 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM';
  const DEFAULT_OFFICE_HOURS_HI = 'सोम–शनि: सुबह 8:00 – रात 10:00 | रवि: सुबह 10:00 – रात 8:00';

  function svgIco(name, cls) {
    const M = global.GPN_ADMIN_OVERVIEW_MAINT;
    return (M && typeof M.svgIco === 'function') ? M.svgIco(name, cls) : '';
  }

  function normTextKey(val) {
    return String(val || '').replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function resolveInitialOfficeHours(sMap) {
    const fallbackEn = (typeof GPN.ui.getOfficeHours === 'function' ? GPN.ui.getOfficeHours('en') : '') || GPN.OFFICE_HOURS || DEFAULT_OFFICE_HOURS_EN;
    const fallbackHi = (typeof GPN.ui.getOfficeHours === 'function' ? GPN.ui.getOfficeHours('hi') : '') || GPN.OFFICE_HOURS_HI || DEFAULT_OFFICE_HOURS_HI;
    const en = String((sMap && sMap.OFFICE_HOURS_EN) || '').trim() || fallbackEn;
    const hi = String((sMap && sMap.OFFICE_HOURS_HI) || '').trim() || fallbackHi;
    return { en, hi };
  }

  /* ==========================================================================
   * 01. CURATED SETTINGS DEFINITIONS (PostgreSQL gpn_central)
   * ========================================================================== */
  const CURATED_TOGGLES = [
    { key: 'SYSTEM_LAUNCH_ENABLED', label: 'Master Launch Kill-Switch', hint: 'Keep FALSE during staging. Flip TRUE only at Go-Live.', dangerOnTrue: true },
    { key: 'LEADERBOARD_PUBLIC_ENABLED', label: 'Public Merit Leaderboards', hint: 'Enables PII-free Offline & Online leaderboards.' },
    { key: 'COMMENTS_ENABLED', label: 'Student Discussions (Blogger)', hint: 'Global toggle for post-only Student Discussions.' },
    { key: 'ESTORE_ENABLED', label: 'GPN Study E-Store', hint: 'Controls public storefront availability.' },
    { key: 'ONLINE_SELF_REG_ENABLED', label: 'Online Student Self-Registration', hint: 'Allows new online students to register with WhatsApp OTP.' }
  ];

  const CURATED_INPUTS = [
    { key: 'ESTORE_WELCOME_5_CAP', label: 'E-Store 5% Welcome Cap (₹)', type: 'number', hint: 'Max discount cap in INR for 50% profile coupon (GPN5-Uxxxx).' },
    { key: 'ESTORE_WELCOME_10_CAP', label: 'E-Store 10% Welcome Cap (₹)', type: 'number', hint: 'Max discount cap in INR for 100% WhatsApp-verified coupon (GPN10-Uxxxx).' },
    { key: 'REFUND_POLICY_URL', label: 'Official Refund Policy URL', type: 'url', hint: 'Keep pointed to https://my.guidedpathnoida.in/digital/#refunds.' },
    { key: 'R2_LINK_TTL_SECONDS', label: 'Private R2 Link Expiry (Seconds)', type: 'number', hint: 'Default 600s (10 minutes) for paid downloads.' },
    { key: 'ONLINE_LB_MIN_TESTS', label: 'Online Leaderboard Min Tests', type: 'number', hint: 'Minimum published online tests required to rank (default 2).' },
    { key: 'ADMIN_EMAIL_TO', label: 'Admin Digest & Alert Email', type: 'email', hint: 'Receives overdue fee digests and payment alerts.' },
    { key: 'TEST_ADMIN_WHATSAPP', label: 'Staging Whitelist WhatsApp (10-Digit)', type: 'tel', hint: 'Only number allowed real OTPs while Launch Kill-Switch is FALSE.' }
  ];

  /* ==========================================================================
   * 02. TAB 3: CLEAN SETTINGS CARDS, OFFICE HOURS & STAFF MANAGER
   * ========================================================================== */
  async function renderSettingsAndStaff(el, isSuper) {
    el.innerHTML = skeletonCards(3);
    const res = await GPN.api('master.settings.get');
    if (!res.ok) {
      el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>';
      return;
    }

    const sMap = (res.data && res.data.settingsMap) || {};
    const allSettings = (res.data && res.data.settings) || [];
    const admins = (res.data && res.data.admins) || [];
    const curatedKeys = new Set(
      CURATED_TOGGLES.map((x) => x.key)
        .concat(CURATED_INPUTS.map((x) => x.key))
        .concat(['OFFICE_HOURS_EN', 'OFFICE_HOURS_HI'])
    );
    const devSettings = allSettings.filter((s) => !curatedKeys.has(s.Setting_Key));
    const hrs = resolveInitialOfficeHours(sMap);

    if (typeof GPN.ui.setOfficeHours === 'function' && (sMap.OFFICE_HOURS_EN || sMap.OFFICE_HOURS_HI)) {
      GPN.ui.setOfficeHours(hrs.en, hrs.hi);
    }

    el.innerHTML =
      '<div class="gpn-card gpn-mb">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + svgIco('clock') + '<span>Center Office Hours (English + हिन्दी)</span></h3>' +
          (isSuper ? '<span class="gpn-badge gpn-badge-gold">Live App-Wide Sync</span>' : '<span class="gpn-badge gpn-badge-info">Read-Only (T0001 Edits)</span>') +
        '</div>' +
        '<p class="gpn-muted gpn-mt-0 gpn-text-sm">Controls official Guided Path Noida timings displayed across the Public Website, Contact &amp; Locate pages, Admission Form, Quick Help, and Pure-White A4 PDFs (Welcome Kits, Receipts &amp; Report Cards).</p>' +
        '<form id="frmOfficeHours">' +
          '<div class="gpn-grid gpn-grid-2">' +
            '<div class="gpn-field">' +
              '<label for="ohEnInp">Office Hours — English *</label>' +
              '<input class="gpn-input" type="text" id="ohEnInp" value="' + esc(hrs.en) + '" placeholder="' + esc(DEFAULT_OFFICE_HOURS_EN) + '" required' + (isSuper ? '' : ' readonly') + '>' +
              '<small class="gpn-muted">Separate weekday &amp; Sunday timings with a pipe (|) for clean multi-line lists.</small>' +
            '</div>' +
            '<div class="gpn-field">' +
              '<label for="ohHiInp">कार्यालय समय — हिन्दी *</label>' +
              '<input class="gpn-input" type="text" id="ohHiInp" value="' + esc(hrs.hi) + '" placeholder="' + esc(DEFAULT_OFFICE_HOURS_HI) + '" required' + (isSuper ? '' : ' readonly') + '>' +
              '<small class="gpn-muted">हिन्दी पोर्टल, संपर्क पृष्ठ और द्विभाषी वेलकम किट PDF में तुरंत अपडेट होगा।</small>' +
            '</div>' +
          '</div>' +
          (isSuper
            ? '<div class="gpn-flex gpn-mt">' +
                '<button type="submit" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnSaveOfficeHours">Save Office Hours</button>' +
                '<button type="button" class="gpn-btn gpn-btn-sm" id="btnResetOfficeHours">Restore Default Hours</button>' +
              '</div>'
            : '') +
        '</form>' +
      '</div>' +

      '<div class="gpn-card gpn-mb">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + svgIco('settings') + '<span>Core System Controls (PostgreSQL gpn_central)</span></h3>' +
          (isSuper ? '<span class="gpn-badge gpn-badge-gold">Super Admin Editable</span>' : '<span class="gpn-badge gpn-badge-info">Read-Only (T0001 Edits)</span>') +
        '</div>' +
        '<div class="gpn-grid gpn-grid-2">' +
          CURATED_TOGGLES.map((t) => {
            const isOn = String(sMap[t.key] || 'FALSE').toUpperCase() === 'TRUE';
            return (
              '<div class="gpn-card gpn-p-sm gpn-m-0">' +
                '<div class="gpn-between">' +
                  '<div class="gpn-flex-1 gpn-minw-0"><strong>' + esc(t.label) + '</strong><div class="gpn-muted gpn-text-xs">' + esc(t.hint) + '</div></div>' +
                  '<button type="button" class="gpn-btn gpn-btn-sm ' + (isOn ? (t.dangerOnTrue ? 'gpn-btn-ok' : 'gpn-btn-primary') : '') + ' btnToggleSet" data-key="' + esc(t.key) + '" data-val="' + (isOn ? 'TRUE' : 'FALSE') + '" data-danger="' + (t.dangerOnTrue ? '1' : '0') + '"' + (isSuper ? '' : ' disabled') + '>' + (isOn ? 'ON (TRUE)' : 'OFF (FALSE)') + '</button>' +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>' +

        '<hr class="gpn-divider">' +
        '<h4 class="gpn-mt-0 gpn-mb-sm gpn-text-cyan">Policy, E-Store Welcome Caps &amp; Operational Values</h4>' +
        '<div class="gpn-grid gpn-grid-2">' +
          CURATED_INPUTS.map((inp) =>
            '<div class="gpn-field">' +
              '<label for="setInp_' + esc(inp.key) + '">' + esc(inp.label) + '</label>' +
              '<div class="gpn-flex">' +
                '<input class="gpn-input gpn-flex-1" type="' + esc(inp.type) + '" id="setInp_' + esc(inp.key) + '" value="' + esc(sMap[inp.key] ?? '') + '"' + (isSuper ? '' : ' readonly') + '>' +
                (isSuper ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm btnSaveSet" data-key="' + esc(inp.key) + '">Save</button>' : '') +
              '</div>' +
              '<small class="gpn-muted">' + esc(inp.hint) + '</small>' +
            '</div>'
          ).join('') +
        '</div>' +

        '<details class="gpn-mt">' +
          '<summary class="gpn-inline-flex gpn-fw-700 gpn-text-cyan">' + svgIco('sliders', 'gpn-svg-ico-xs') + '<span>Advanced System Keys (' + devSettings.length + ' keys)</span></summary>' +
          '<div class="gpn-table-wrap gpn-mt-sm">' +
            '<table class="gpn-table"><thead><tr><th>Setting_Key</th><th>Setting_Value</th><th>Description</th>' + (isSuper ? '<th class="gpn-col-actions">Action</th>' : '') + '</tr></thead><tbody>' +
            devSettings.map((s) =>
              '<tr>' +
                '<td><code>' + esc(s.Setting_Key) + '</code></td>' +
                '<td>' + (isSuper ? '<input class="gpn-input devSetVal" data-key="' + esc(s.Setting_Key) + '" value="' + esc(s.Setting_Value) + '">' : esc(s.Setting_Value)) + '</td>' +
                '<td class="gpn-muted gpn-text-xs">' + esc(s.Description || '-') + '</td>' +
                (isSuper ? '<td class="gpn-col-actions"><button type="button" class="gpn-btn gpn-btn-xs btnSaveDevSet" data-key="' + esc(s.Setting_Key) + '">Save</button></td>' : '') +
              '</tr>'
            ).join('') +
            '</tbody></table>' +
          '</div>' +
        '</details>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + svgIco('users') + '<span>Staff &amp; Teachers Directory (' + admins.length + ')</span></h3>' +
          (isSuper ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAddStaff">+ Add Staff / Teacher</button>' : '') +
        '</div>' +
        '<p class="gpn-muted gpn-mt-0">Teachers (T0003+) automatically see only Offline Coaching, Online &amp; Exams, and Student Discussions.</p>' +
        '<div class="gpn-table-wrap">' +
          '<table class="gpn-table"><thead><tr><th>Staff ID</th><th>Name</th><th>Role</th><th>Email &amp; Phone</th><th>Status</th>' + (isSuper ? '<th class="gpn-col-actions">Actions</th>' : '') + '</tr></thead><tbody>' +
          admins.map((a) => {
            const isCore = a.Admin_ID === 'T0001' || a.Admin_ID === 'T0002';
            const dispName = String(a.Display_Name || '').trim();
            const fullName = String(a.Full_Name || '').trim();
            const showFullSub = Boolean(fullName && normTextKey(fullName) !== normTextKey(dispName));
            return (
              '<tr>' +
                '<td><strong>' + esc(a.Admin_ID) + '</strong></td>' +
                '<td><strong>' + esc(dispName || fullName || a.Admin_ID) + '</strong>' + (showFullSub ? '<div class="gpn-muted gpn-text-xs">' + esc(fullName) + '</div>' : '') + '</td>' +
                '<td>' + statusBadge(a.Role) + '</td>' +
                '<td><div>' + esc(a.Email || '-') + '</div><div class="gpn-muted gpn-text-xs">' + esc(a.Phone || '-') + '</div></td>' +
                '<td>' + statusBadge(a.Admin_Status) + '</td>' +
                (isSuper
                  ? '<td class="gpn-col-actions"><div class="gpn-table-actions">' +
                      '<button type="button" class="gpn-btn gpn-btn-xs btnEdStaff" data-id="' + esc(a.Admin_ID) + '">Edit</button>' +
                      '<button type="button" class="gpn-btn gpn-btn-xs btnRstStaff" data-id="' + esc(a.Admin_ID) + '">' + svgIco('key', 'gpn-svg-ico-xs') + '<span>Reset PW</span></button>' +
                      (a.Admin_ID !== 'T0001' ? '<button type="button" class="gpn-btn gpn-btn-xs btnTogStaff" data-id="' + esc(a.Admin_ID) + '">' + (String(a.Admin_Status).toUpperCase() === 'ACTIVE' ? 'Deactivate' : 'Activate') + '</button>' : '') +
                      (!isCore ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelStaff" data-id="' + esc(a.Admin_ID) + '">Delete</button>' : '') +
                    '</div></td>'
                  : '') +
              '</tr>'
            );
          }).join('') +
          '</tbody></table>' +
        '</div>' +
      '</div>';

    if (!isSuper) return;

    const ohForm = el.querySelector('#frmOfficeHours');
    const ohEnInp = el.querySelector('#ohEnInp');
    const ohHiInp = el.querySelector('#ohHiInp');
    const ohSaveBtn = el.querySelector('#btnSaveOfficeHours');
    const ohResetBtn = el.querySelector('#btnResetOfficeHours');

    if (ohResetBtn && ohEnInp && ohHiInp) {
      ohResetBtn.addEventListener('click', () => {
        ohEnInp.value = DEFAULT_OFFICE_HOURS_EN;
        ohHiInp.value = DEFAULT_OFFICE_HOURS_HI;
      });
    }

    if (ohForm && ohEnInp && ohHiInp) {
      ohForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const nextEn = ohEnInp.value.trim();
        const nextHi = ohHiInp.value.trim();
        if (!nextEn || !nextHi) {
          toast('Please fill both English and Hindi Office Hours.', 'warn');
          return;
        }
        if (ohSaveBtn) {
          ohSaveBtn.disabled = true;
          ohSaveBtn.textContent = 'Saving...';
        }
        const r = await GPN.api('master.officeHours.save', {
          officeHoursEn: nextEn,
          officeHoursHi: nextHi,
          OFFICE_HOURS_EN: nextEn,
          OFFICE_HOURS_HI: nextHi
        });
        if (ohSaveBtn) {
          ohSaveBtn.disabled = false;
          ohSaveBtn.textContent = 'Save Office Hours';
        }
        if (r.ok) {
          const savedEn = (r.data && (r.data.officeHoursEn || r.data.OFFICE_HOURS_EN)) || nextEn;
          const savedHi = (r.data && (r.data.officeHoursHi || r.data.OFFICE_HOURS_HI)) || nextHi;
          ohEnInp.value = savedEn;
          ohHiInp.value = savedHi;
          if (typeof GPN.ui.setOfficeHours === 'function') {
            GPN.ui.setOfficeHours(savedEn, savedHi);
          }
          toast('Office Hours saved and synced live across the app!', 'ok');
        } else {
          toast(r.error || 'Could not save Office Hours.', 'err');
        }
      });
    }

    el.querySelectorAll('.btnToggleSet').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.key;
        const nextVal = btn.dataset.val === 'TRUE' ? 'FALSE' : 'TRUE';
        if (btn.dataset.danger === '1' && nextVal === 'TRUE') {
          const ok = await confirmDialog(
            'Enable Live Production Automation?',
            'Flipping SYSTEM_LAUNCH_ENABLED to TRUE activates real WhatsApp templates, emails, and blocks Pre-Launch Factory Reset. Confirm only after passing Go-Live gates.',
            { requireText: 'GO-LIVE', okText: 'Enable Live Mode', danger: true }
          );
          if (!ok) return;
        }
        btn.disabled = true;
        const r = await GPN.api('master.settings.update', { Setting_Key: key, Setting_Value: nextVal });
        if (r.ok) {
          toast(key + ' updated to ' + nextVal, 'ok');
          renderSettingsAndStaff(el, isSuper);
        } else {
          btn.disabled = false;
          toast(r.error || 'Update failed.', 'err');
        }
      });
    });

    el.querySelectorAll('.btnSaveSet').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.key;
        const val = el.querySelector('#setInp_' + key).value.trim();
        btn.disabled = true;
        const r = await GPN.api('master.settings.update', { Setting_Key: key, Setting_Value: val });
        btn.disabled = false;
        if (r.ok) toast('Saved ' + key, 'ok');
        else toast(r.error || 'Save failed.', 'err');
      });
    });

    el.querySelectorAll('.btnSaveDevSet').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.key;
        const inp = el.querySelector('.devSetVal[data-key="' + key + '"]');
        const r = await GPN.api('master.settings.update', { Setting_Key: key, Setting_Value: inp ? inp.value.trim() : '' });
        if (r.ok) toast('Saved ' + key, 'ok');
        else toast(r.error || 'Save failed.', 'err');
      });
    });

    el.querySelector('#btnAddStaff').addEventListener('click', () => openStaffModal(null, () => renderSettingsAndStaff(el, isSuper)));

    el.querySelectorAll('.btnEdStaff').forEach((b) => {
      b.addEventListener('click', () => {
        const stf = admins.find((x) => x.Admin_ID === b.dataset.id);
        if (stf) openStaffModal(stf, () => renderSettingsAndStaff(el, isSuper));
      });
    });

    el.querySelectorAll('.btnRstStaff').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Reset Staff Password?', 'Generate a fresh one-time login password for ' + b.dataset.id + '?');
        if (!ok) return;
        const r = await GPN.api('master.users.resetPassword', { userType: 'ADMIN', userId: b.dataset.id });
        if (!r.ok) { toast(r.error || 'Reset failed.', 'err'); return; }
        openModal('Temporary Staff Password',
          '<p>Share this one-time password securely with <strong>' + esc(b.dataset.id) + '</strong>:</p>' +
          '<div class="gpn-alert gpn-alert-ok gpn-ta-center gpn-text-lg gpn-fw-700 gpn-mono">' + esc(r.data.temporaryPassword) + '</div>' +
          '<p class="gpn-muted">They will be prompted to set a personal password on next sign-in.</p>',
          { size: 'sm' }
        );
      });
    });

    el.querySelectorAll('.btnTogStaff').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('master.admins.toggleStatus', { adminId: b.dataset.id });
        if (r.ok) { toast(b.dataset.id + ' -> ' + r.data.Admin_Status, 'ok'); renderSettingsAndStaff(el, isSuper); }
        else toast(r.error || 'Status update failed.', 'err');
      });
    });

    el.querySelectorAll('.btnDelStaff').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Staff Member?', 'Permanently delete ' + b.dataset.id + '? Blocked automatically if active students or batches are still assigned.', { requireText: 'DELETE', danger: true, okText: 'Delete Staff' });
        if (!ok) return;
        const r = await GPN.api('master.admins.delete', { adminId: b.dataset.id, confirmText: 'DELETE' });
        if (r.ok) { toast('Staff ' + b.dataset.id + ' deleted.', 'ok'); renderSettingsAndStaff(el, isSuper); }
        else toast(r.error || 'Could not delete staff.', 'err');
      });
    });
  }

  /* ==========================================================================
   * 03. ADD / EDIT STAFF MODAL (T0001 ONLY)
   * ========================================================================== */
  function openStaffModal(staff, onSaved) {
    const isEdit = Boolean(staff);
    const s = staff || {};
    openModal(isEdit ? 'Edit Staff — ' + s.Admin_ID : 'Add Staff / Teacher',
      '<form id="frmStaff">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="stfDisp">Display Name *</label><input class="gpn-input" id="stfDisp" value="' + esc(s.Display_Name || '') + '" placeholder="e.g. Mr. Verma Sir" required></div>' +
          '<div class="gpn-field"><label for="stfFull">Full Name *</label><input class="gpn-input" id="stfFull" value="' + esc(s.Full_Name || '') + '" placeholder="Full official name" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="stfRole">Role *</label><select class="gpn-select" id="stfRole"' + (s.Admin_ID === 'T0001' ? ' disabled' : '') + '>' +
            (s.Admin_ID === 'T0001' ? '<option value="SUPER_ADMIN" selected>Super Admin</option>' : '') +
            '<option value="TEACHER"' + (s.Role === 'TEACHER' || !isEdit ? ' selected' : '') + '>Teacher (Offline, Online, Discussions)</option>' +
            '<option value="ADMIN"' + (s.Role === 'ADMIN' ? ' selected' : '') + '>Admin (Full Operations)</option>' +
          '</select></div>' +
          '<div class="gpn-field"><label for="stfPhone">10-Digit Mobile</label><input class="gpn-input" type="tel" maxlength="10" id="stfPhone" value="' + esc(s.Phone || '') + '" placeholder="9876543210"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label for="stfEmail">Official Gmail / Email (Used for Google Sign-In) *</label><input class="gpn-input" type="email" id="stfEmail" value="' + esc(s.Email || '') + '" required></div>' +
        '<div class="gpn-flex gpn-mt"><button type="submit" class="gpn-btn gpn-btn-primary" id="btnStfSave">' + (isEdit ? 'Update Staff' : 'Create Staff Account') + '</button></div>' +
      '</form>',
      { size: 'sm' }
    );

    document.getElementById('frmStaff').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btnStfSave');
      btn.disabled = true;
      const r = await GPN.api('master.admins.save', {
        Admin_ID: isEdit ? s.Admin_ID : '',
        Display_Name: document.getElementById('stfDisp').value.trim(),
        Full_Name: document.getElementById('stfFull').value.trim(),
        Role: s.Admin_ID === 'T0001' ? 'SUPER_ADMIN' : document.getElementById('stfRole').value,
        Email: document.getElementById('stfEmail').value.trim(),
        Phone: document.getElementById('stfPhone').value.trim()
      });
      btn.disabled = false;
      if (!r.ok) { toast(r.error || 'Failed to save staff.', 'err'); return; }
      closeModal(true);
      if (r.data && r.data.temporaryPassword) {
        openModal('Staff Created — ' + r.data.Admin_ID,
          '<p>Account <strong>' + esc(r.data.Admin_ID) + '</strong> is active. They can sign in via Google Sign-In or with this one-time password:</p>' +
          '<div class="gpn-alert gpn-alert-ok gpn-ta-center gpn-text-lg gpn-fw-700 gpn-mono">' + esc(r.data.temporaryPassword) + '</div>',
          { size: 'sm' }
        );
      } else {
        toast('Staff updated.', 'ok');
      }
      if (onSaved) onSaved();
    });
  }

  global.GPN_ADMIN_OVERVIEW_SETTINGS = {
    renderSettingsAndStaff,
    openStaffModal
  };
})(window);
