/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/modules/mod-admin-overview-settings.js
 * Role: Pass 3 (File 13) — Settings & Staff Companion for mod-admin-overview.js
 *   - Tab 3: Core System Controls (PostgreSQL gpn_central toggles & operational
 *     values incl. E-Store Welcome Reward Caps & Advanced Keys drawer)
 *   - Staff & Teachers Directory (T0001 CRUD: Add, Edit, Reset PW, Toggle, Delete)
 * Wave 2 Fixes Applied:
 *   - DEF-05: Live stack copy (PostgreSQL gpn_central / Contabo VPS API)
 *   - DEF-04: Nowrap table action buttons (.gpn-table-actions)
 *   - OBS-21 [P0]: 4 honest button variants only; zero gold borders/orange ledges
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes.
 * Exposes: window.GPN_ADMIN_OVERVIEW_SETTINGS
 * ============================================================================ */

(function (global) {
  'use strict';

  const {
    esc, statusBadge, toast, openModal, closeModal,
    confirm: confirmDialog, skeletonCards
  } = GPN.ui;

  function svgIco(name, cls) {
    const M = global.GPN_ADMIN_OVERVIEW_MAINT;
    return (M && typeof M.svgIco === 'function') ? M.svgIco(name, cls) : '';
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
   * 02. TAB 3: CLEAN SETTINGS CARDS & STAFF MANAGER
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
    const curatedKeys = new Set(CURATED_TOGGLES.map((x) => x.key).concat(CURATED_INPUTS.map((x) => x.key)));
    const devSettings = allSettings.filter((s) => !curatedKeys.has(s.Setting_Key));

    el.innerHTML =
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
              return (
                '<tr>' +
                  '<td><strong>' + esc(a.Admin_ID) + '</strong></td>' +
                  '<td><strong>' + esc(a.Display_Name) + '</strong><div class="gpn-muted gpn-text-xs">' + esc(a.Full_Name || '') + '</div></td>' +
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
            (s.Admin_ID === 'T0001' ? '<option value="SUPER_ADMIN" selected>SUPER_ADMIN</option>' : '') +
            '<option value="TEACHER"' + (s.Role === 'TEACHER' || !isEdit ? ' selected' : '') + '>TEACHER (Offline, Online, Discussions)</option>' +
            '<option value="ADMIN"' + (s.Role === 'ADMIN' ? ' selected' : '') + '>ADMIN (Full Operations)</option>' +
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
