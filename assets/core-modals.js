/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/assets/core-modals.js
 * Role: Pass 2 (File 1 of 5) — First-Class Account & Support Modals:
 *       openProfileModal, openChangePasswordModal, openReportErrorModal.
 * Rules: Zero JS-injected stylesheets, zero visual inline attributes,
 *        4 honest button variants only (default, primary, ok, danger).
 * Requires: assets/core-urls.js, assets/core-i18n.js, assets/core-ui.js
 * Runtime:  window.GPN (auth, api, push, pwa) from assets/core-api.js
 * Exposes:  window.GPN_MODALS
 * ============================================================================ */

(function (global) {
  'use strict';

  const U = global.GPN_URLS || global.GPN_REGISTRY || {};
  const I18N = global.GPN_I18N || {};
  const UI_MOD = global.GPN_UI || {};
  const UI = UI_MOD.ui || {};
  const URLS = U.URLS || {};

  const $ = (id) => document.getElementById(id);
  const t = typeof I18N.t === 'function'
    ? I18N.t
    : ((k, fb) => (fb !== undefined ? fb : k));

  const esc = UI.esc || ((v) => String(v == null ? '' : v));
  const toast = UI.toast || (() => {});
  const openModal = UI.openModal || (() => null);
  const closeModal = UI.closeModal || (() => {});
  const statusBadge = UI.statusBadge || ((s) => esc(s));
  const classOptionsHtml = UI.classOptionsHtml || (() => '');
  const isValidPhone10 = UI.isValidPhone10 || (() => false);
  const cleanPhone10 = UI.cleanPhone10 || (() => '');
  const pwFieldHtml = UI.pwFieldHtml || (() => '');
  const helpIcon = UI.helpIcon || (() => '');
  const r2Icon = UI.r2Icon || (() => '');

  function getRuntime() {
    const g = global.GPN || {};
    return {
      api: typeof g.api === 'function' ? g.api : null,
      auth: g.auth || null,
      push: g.push || null,
      pwa: g.pwa || null
    };
  }

  /* ==========================================================================
   * 01. PERSIST FRESH JWT AFTER PASSWORD UPDATE (MUST-CHANGE-PW LOOP FIX)
   * ========================================================================== */
  function applyFreshPasswordSession(res) {
    const { auth } = getRuntime();
    if (!auth) return;
    const freshToken = (res && res.data && res.data.token)
      ? res.data.token
      : auth.getToken();
    const freshUser = (res && res.data && res.data.user)
      ? Object.assign({}, auth.getUser() || {}, res.data.user)
      : Object.assign({}, auth.getUser() || {});
    freshUser.mustChangePassword = false;
    freshUser.hasDirectPassword = true;
    auth.setSession(freshToken, freshUser);
  }

  /* ==========================================================================
   * 02. CHANGE PASSWORD MODAL (FORCED FIRST-LOGIN & SELF-SERVICE)
   * ========================================================================== */
  function openChangePasswordModal(forced, opts) {
    opts = opts || {};
    const { api, auth } = getRuntime();
    if (!api || !auth) {
      toast('Session services are still loading. Please try again.', 'warn');
      return;
    }

    const skipCurrent = Boolean(opts.skipCurrent);
    const noteHtml = forced
      ? '<div class="gpn-alert gpn-alert-warn">' +
          '<strong>First-Login Security Check:</strong> Please set your personal password (minimum 8 characters) to continue. Your temporary code will be permanently erased once updated.' +
        '</div>'
      : (skipCurrent
        ? '<p class="gpn-muted gpn-mt-0">Set a direct password (minimum 8 characters) so you can also sign in with your Student ID anytime.</p>'
        : '<p class="gpn-muted gpn-mt-0">Choose a strong personal password of at least 8 characters.</p>');

    const html =
      noteHtml +
      '<form id="gpnChangePwForm">' +
        (skipCurrent
          ? ''
          : pwFieldHtml('gpnCurPw', 'Current / Temporary Password', 'Enter current password', { autocomplete: 'current-password' })) +
        pwFieldHtml('gpnNewPw', 'New Password (min 8 chars)', 'Create a strong password', {
          mt: !skipCurrent,
          minlength: 8,
          autocomplete: 'new-password'
        }) +
        pwFieldHtml('gpnConfPw', 'Confirm New Password', 'Re-enter new password', {
          mt: true,
          minlength: 8,
          autocomplete: 'new-password'
        }) +
        '<div id="gpnPwErr" class="gpn-form-err gpn-mt-sm" role="alert"></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary" id="gpnPwSubmitBtn">' +
            esc(t('update_password', 'Update Password')) +
          '</button>' +
          (forced
            ? '<button type="button" class="gpn-btn gpn-btn-danger" id="gpnPwLogoutBtn">' +
                esc(t('logout', 'Logout')) +
              '</button>'
            : '') +
        '</div>' +
      '</form>';

    const titleText = forced ? 'Set New Password Required' : 'Change Password';
    openModal(titleText, html, {
      titleHtml: r2Icon(URLS.ICON_INFO_PRIVACY, 'info-privacy', 'gpn-r2-ico-sm') +
        '<span>' + esc(titleText) + '</span>',
      locked: Boolean(forced),
      size: 'sm'
    });

    const logoutBtn = $('gpnPwLogoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => auth.logout());
    }

    const form = $('gpnChangePwForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const curEl = $('gpnCurPw');
      const cur = curEl ? curEl.value : '';
      const nw = ($('gpnNewPw') || {}).value || '';
      const cf = ($('gpnConfPw') || {}).value || '';
      const errEl = $('gpnPwErr');
      if (errEl) errEl.textContent = '';

      if (nw.length < 8) {
        if (errEl) errEl.textContent = 'New password must be at least 8 characters.';
        return;
      }
      if (nw !== cf) {
        if (errEl) errEl.textContent = 'New password and confirmation do not match.';
        return;
      }

      const btn = $('gpnPwSubmitBtn');
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Updating...';
      }

      const res = await api('auth.password.change', { currentPassword: cur, newPassword: nw });

      if (btn) {
        btn.disabled = false;
        btn.textContent = t('update_password', 'Update Password');
      }

      if (!res || !res.ok) {
        if (errEl) errEl.textContent = (res && res.error) || 'Could not update password.';
        return;
      }

      applyFreshPasswordSession(res);
      closeModal(true);
      toast('Password updated successfully!', 'ok');
      if (typeof opts.onUpdated === 'function') {
        try { opts.onUpdated(res.data); } catch (cbErr) {}
      }
      if (forced) {
        global.location.reload();
      }
    });
  }

  /* ==========================================================================
   * 03. SELF-SERVICE PROFILE, SECURITY & PUSH ALERTS MODAL
   * ========================================================================== */
  function openProfileModal(opts) {
    opts = opts || {};
    const { api, auth, push, pwa } = getRuntime();
    const user = auth ? auth.getUser() : null;
    if (!user) {
      toast('Please sign in first.', 'warn');
      return;
    }

    const role = String(user.role || '').toUpperCase();
    const authMethod = String(user.authMethod || '').toUpperCase();
    const isGoogle = authMethod === 'GOOGLE' || authMethod === 'GOOGLE_LINKED_SWITCH';
    const isStudent = role === 'STUDENT';
    const isParent = role === 'PARENT';
    const isCustomer = role === 'CUSTOMER';
    const isStaff = ['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(role);
    const activeTab = opts.tab === 'password' ? 'password' : 'contact';
    const shownName = user.fullName || user.displayName || user.name || user.userId;

    const contactFields =
      '<div class="gpn-alert">' +
        '<strong>' + esc(shownName) + '</strong> (' + esc(user.userId) + ') &middot; ' +
        statusBadge(role) +
        (user.className
          ? ' &middot; <span class="gpn-badge gpn-badge-info">' + esc(user.className) + '</span>'
          : '') +
      '</div>' +
      (isStudent
        ? '<p class="gpn-muted gpn-mt-0">You can update your own Student Email. Parent Mobile stays protected and can be changed only via the Parent Portal or GPN Admin.</p>'
        : '') +
      '<form id="gpnProfContactForm">' +
        (isCustomer || isStaff
          ? '<div class="gpn-field">' +
              '<label for="gpnProfName">' + (isCustomer ? 'Full Name' : 'Display Name') + '</label>' +
              '<input class="gpn-input" id="gpnProfName" value="' + esc(shownName || '') + '" required>' +
            '</div>'
          : '') +
        (isCustomer
          ? '<div class="gpn-field gpn-mt-sm">' +
              '<label for="gpnProfClass">Class / Target</label>' +
              '<select class="gpn-select" id="gpnProfClass" required>' +
                classOptionsHtml(user.className || '', {
                  placeholder: 'Select Class or Parent / General',
                  includeParentGeneral: true
                }) +
              '</select>' +
            '</div>'
          : '') +
        '<div class="gpn-field gpn-mt-sm">' +
          '<label for="gpnProfEmail">' + (isStudent ? 'Student Email' : 'Email Address') + '</label>' +
          '<input class="gpn-input" type="email" id="gpnProfEmail" value="' + esc(user.email || '') + '" placeholder="name@example.com">' +
        '</div>' +
        ((isParent || isCustomer || isStaff)
          ? '<div class="gpn-field gpn-mt-sm">' +
              '<label for="gpnProfPhone">10-Digit Mobile Number</label>' +
              '<input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="gpnProfPhone" value="' + esc(user.phone || '') + '" placeholder="e.g. 9876543210"' + (isParent ? ' required' : '') + '>' +
            '</div>'
          : '') +
        (isParent && !isGoogle
          ? pwFieldHtml('gpnProfCurPw', 'Current Password (to confirm contact changes)', 'Enter current password', {
              mt: true,
              autocomplete: 'current-password'
            })
          : '') +
        '<div id="gpnProfErr" class="gpn-form-err gpn-mt-sm" role="alert"></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary" id="gpnProfSaveBtn">' +
            esc(t('save_changes', 'Save Changes')) +
          '</button>' +
        '</div>' +
      '</form>' +
      '<hr class="gpn-divider">' +
      '<div class="gpn-between">' +
        '<div class="gpn-minw-0 gpn-flex-1">' +
          '<div class="gpn-fw-700 gpn-text-cyan gpn-text-sm">Device Notifications &amp; App Icon Badge</div>' +
          '<div class="gpn-muted gpn-text-xs" id="gpnProfPushStatus">Checking status...</div>' +
        '</div>' +
        '<button type="button" class="gpn-btn gpn-btn-sm" id="gpnProfPushBtn">Enable Alerts</button>' +
      '</div>';

    const pwNoCurrent = isGoogle || user.hasDirectPassword === false;
    const pwPanel =
      '<form id="gpnProfPwForm">' +
        (pwNoCurrent
          ? '<div class="gpn-alert">Setting a direct password lets you sign in with your ID + Password anytime.</div>'
          : pwFieldHtml('gpnProfOldPw', 'Current Password', 'Enter current password', { autocomplete: 'current-password' })) +
        pwFieldHtml('gpnProfNewPw', 'New Password (min 8 chars)', 'At least 8 characters', {
          mt: !pwNoCurrent,
          minlength: 8,
          autocomplete: 'new-password'
        }) +
        pwFieldHtml('gpnProfConfPw', 'Confirm New Password', 'Re-enter new password', {
          mt: true,
          minlength: 8,
          autocomplete: 'new-password'
        }) +
        '<div id="gpnProfPwErr" class="gpn-form-err gpn-mt-sm" role="alert"></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary" id="gpnProfPwBtn">' +
            esc(t('update_password', 'Update Password')) +
          '</button>' +
        '</div>' +
      '</form>';

    const bodyHtml =
      '<div class="gpn-tabs">' +
        '<button type="button" class="gpn-tab-btn ' + (activeTab === 'contact' ? 'active' : '') + '" data-proftab="contact">' +
          r2Icon(URLS.ICON_PROFILE, 'icon-profile', 'gpn-r2-ico-xs') + ' ' +
          esc(t('tab_contact', 'Contact & Profile')) +
        '</button>' +
        '<button type="button" class="gpn-tab-btn ' + (activeTab === 'password' ? 'active' : '') + '" data-proftab="password">' +
          r2Icon(URLS.ICON_INFO_PRIVACY, 'info-privacy', 'gpn-r2-ico-xs') + ' ' +
          esc(t('tab_password', 'Change Password')) +
        '</button>' +
        helpIcon('profile') +
      '</div>' +
      '<div id="gpnProfTabContact" class="' + (activeTab === 'contact' ? '' : 'gpn-hidden') + '">' +
        contactFields +
      '</div>' +
      '<div id="gpnProfTabPassword" class="' + (activeTab === 'password' ? '' : 'gpn-hidden') + '">' +
        pwPanel +
      '</div>';

    const titleText = t('profile_title', 'My Profile & Security');
    openModal(titleText, bodyHtml, {
      titleHtml: r2Icon(URLS.ICON_PROFILE, 'icon-profile', 'gpn-r2-ico-sm') +
        '<span>' + esc(titleText) + '</span>',
      size: 'sm'
    });

    /* Push Notification Status & Toggle */
    const pStEl = $('gpnProfPushStatus');
    const pBtnEl = $('gpnProfPushBtn');

    async function refreshPushBox() {
      if (!pStEl || !pBtnEl) return;
      const iosNeedsInstall = Boolean(pwa && pwa.isIOS() && !pwa.isStandalone());
      if (!push || !push.isSupported()) {
        pStEl.textContent = iosNeedsInstall
          ? 'Install app to Home Screen first to enable iPhone/iPad alerts.'
          : 'Not supported on this browser.';
        pBtnEl.textContent = iosNeedsInstall ? 'How to Install' : 'Unavailable';
        pBtnEl.disabled = !iosNeedsInstall;
        return;
      }
      const subbed = await push.isSubscribed();
      if (subbed) {
        pStEl.innerHTML = '<span class="gpn-txt-ok">Active on this device</span>';
        pBtnEl.textContent = 'Turn Off';
        pBtnEl.disabled = false;
      } else if (push.permission() === 'denied') {
        pStEl.innerHTML = '<span class="gpn-txt-err">Blocked in browser Site Settings</span>';
        pBtnEl.textContent = 'Blocked';
        pBtnEl.disabled = true;
      } else {
        pStEl.textContent = 'Off — tap to receive live exam & result alerts.';
        pBtnEl.textContent = 'Enable Alerts';
        pBtnEl.disabled = false;
      }
    }

    refreshPushBox();
    if (pBtnEl) {
      pBtnEl.addEventListener('click', async () => {
        if (!push) return;
        pBtnEl.disabled = true;
        await push.toggle();
        pBtnEl.disabled = false;
        refreshPushBox();
      });
    }

    /* Profile Modal Tabs */
    document.querySelectorAll('[data-proftab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.proftab;
        document.querySelectorAll('[data-proftab]').forEach((b) => {
          b.classList.toggle('active', b.dataset.proftab === target);
        });
        const cTab = $('gpnProfTabContact');
        const pTab = $('gpnProfTabPassword');
        if (cTab) cTab.classList.toggle('gpn-hidden', target !== 'contact');
        if (pTab) pTab.classList.toggle('gpn-hidden', target !== 'password');
      });
    });

    /* Contact & Profile Form Submit (auth.profile.update) */
    const cForm = $('gpnProfContactForm');
    if (cForm) {
      cForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = $('gpnProfErr');
        if (errEl) errEl.textContent = '';

        const payload = {};
        const nameEl = $('gpnProfName');
        const clsEl = $('gpnProfClass');
        const emailEl = $('gpnProfEmail');
        const phoneEl = $('gpnProfPhone');
        const curPwEl = $('gpnProfCurPw');

        if (nameEl) {
          if (isCustomer) payload.fullName = nameEl.value.trim();
          else payload.displayName = nameEl.value.trim();
        }
        if (clsEl) payload.className = clsEl.value.trim();
        if (emailEl) payload.email = emailEl.value.trim();
        if (phoneEl) {
          const ph = phoneEl.value.trim();
          if (ph && !isValidPhone10(ph)) {
            if (errEl) errEl.textContent = 'Please enter a valid 10-digit Indian mobile number (starts with 6-9).';
            return;
          }
          if (ph) payload.phone = cleanPhone10(ph);
        }
        if (curPwEl) payload.currentPassword = curPwEl.value;

        const btn = $('gpnProfSaveBtn');
        if (btn) {
          btn.disabled = true;
          btn.textContent = 'Saving...';
        }

        const res = await api('auth.profile.update', payload);

        if (btn) {
          btn.disabled = false;
          btn.textContent = t('save_changes', 'Save Changes');
        }

        if (!res || !res.ok) {
          if (errEl) errEl.textContent = (res && res.error) || 'Could not update profile.';
          return;
        }

        const u = auth.getUser();
        if (u) {
          if (res.data && res.data.user) {
            Object.assign(u, res.data.user);
          } else if (res.data) {
            if (res.data.email !== undefined) u.email = res.data.email;
            if (res.data.phone !== undefined) u.phone = res.data.phone;
            if (res.data.className !== undefined) u.className = res.data.className;
            if (res.data.displayName) {
              u.displayName = res.data.displayName;
              u.fullName = res.data.displayName;
            }
          }
          auth.setSession(auth.getToken(), u);
        }

        toast('Profile updated successfully!', 'ok');
        closeModal(true);
        if (typeof opts.onUpdated === 'function') {
          try { opts.onUpdated(res.data); } catch (cbErr) {}
        }
      });
    }

    /* Change Password Tab Submit (auth.password.change) */
    const pForm = $('gpnProfPwForm');
    if (pForm) {
      pForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = $('gpnProfPwErr');
        if (errEl) errEl.textContent = '';

        const oldEl = $('gpnProfOldPw');
        const cur = oldEl ? oldEl.value : '';
        const nw = ($('gpnProfNewPw') || {}).value || '';
        const cf = ($('gpnProfConfPw') || {}).value || '';

        if (nw.length < 8) {
          if (errEl) errEl.textContent = 'New password must be at least 8 characters.';
          return;
        }
        if (nw !== cf) {
          if (errEl) errEl.textContent = 'Passwords do not match.';
          return;
        }

        const btn = $('gpnProfPwBtn');
        if (btn) {
          btn.disabled = true;
          btn.textContent = 'Updating...';
        }

        const res = await api('auth.password.change', { currentPassword: cur, newPassword: nw });

        if (btn) {
          btn.disabled = false;
          btn.textContent = t('update_password', 'Update Password');
        }

        if (!res || !res.ok) {
          if (errEl) errEl.textContent = (res && res.error) || 'Could not update password.';
          return;
        }

        applyFreshPasswordSession(res);
        toast('Password updated successfully!', 'ok');
        closeModal(true);
        if (typeof opts.onPasswordUpdated === 'function') {
          try { opts.onPasswordUpdated(res.data); } catch (cbErr) {}
        }
      });
    }
  }

  /* ==========================================================================
   * 04. REPORT AN ISSUE MODAL (report.error)
   * ========================================================================== */
  function openReportErrorModal(pageName, tabName) {
    const { api } = getRuntime();
    if (!api) {
      toast('Support service is still loading. Please try again.', 'warn');
      return;
    }

    const html =
      '<p class="gpn-muted gpn-mt-0">Facing a display issue, wrong data, or broken button? Send a quick note directly to Guided Path Noida support.</p>' +
      '<form id="gpnErrRepForm">' +
        '<div class="gpn-field">' +
          '<label for="gpnErrPage">Page / Section</label>' +
          '<input class="gpn-input" id="gpnErrPage" value="' + esc((pageName || document.title) + ' — ' + (tabName || 'General')) + '" readonly>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm">' +
          '<label for="gpnErrDesc">Describe what happened</label>' +
          '<textarea class="gpn-textarea" id="gpnErrDesc" required minlength="5" placeholder="Briefly describe what you tapped and what went wrong..."></textarea>' +
        '</div>' +
        '<div id="gpnErrInlineErr" class="gpn-form-err gpn-mt-sm" role="alert"></div>' +
        '<div class="gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary gpn-btn-block" id="gpnErrSendBtn">' +
            esc(t('submit_report', 'Submit Report')) +
          '</button>' +
        '</div>' +
      '</form>';

    const titleText = t('report_issue_title', 'Report an Issue');
    openModal(titleText, html, {
      titleHtml: r2Icon(URLS.ICON_ERROR_REPORTS, 'icon-error-reports', 'gpn-r2-ico-sm') +
        '<span>' + esc(titleText) + '</span>',
      size: 'sm',
      centeredZoom: true
    });

    const form = $('gpnErrRepForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const desc = (($('gpnErrDesc') || {}).value || '').trim();
      const errEl = $('gpnErrInlineErr');
      if (errEl) errEl.textContent = '';

      if (desc.length < 5) {
        if (errEl) errEl.textContent = 'Please enter at least 5 characters describing the issue.';
        return;
      }

      const btn = $('gpnErrSendBtn');
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Sending...';
      }

      const res = await api('report.error', {
        page: pageName || document.title,
        tab: tabName || 'General',
        description: desc,
        device: navigator.userAgent
      }, { silentAuthRedirect: true });

      if (btn) {
        btn.disabled = false;
        btn.textContent = t('submit_report', 'Submit Report');
      }

      if (res && res.ok) {
        closeModal(true);
        const rid = (res.data && res.data.reportId) ? (' ' + res.data.reportId) : '';
        toast('Report' + rid + ' logged for GPN Support.', 'ok');
      } else {
        const msg = (res && res.error) || 'Could not send report. Please retry.';
        if (errEl) errEl.textContent = msg;
        toast(msg, 'err');
      }
    });
  }

  /* ==========================================================================
   * 05. EXPORT window.GPN_MODALS
   * ========================================================================== */
  global.GPN_MODALS = {
    applyFreshPasswordSession,
    openProfileModal,
    openChangePasswordModal,
    openReportErrorModal
  };
})(window);
