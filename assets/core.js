/* ============================================================================
 * GPN CENTRAL SYSTEM 2026 — Shared Core Engine (v2.0.0)
 * API Client, Session Auth, Google Sign-In (GIS #36), Razorpay Checkout (#7),
 * Locked Nursery-Class 12 Helpers (#11), IST Date Helpers, Welcome Kit PDF
 * (#13), Slide-Over Drawer (COR-01), Modals (COR-02), Dynamic Social Icons
 * (#39), Admin Error-Button Guard (#40).
 * Strictly ZERO secrets & ZERO public phone exposure.
 * ============================================================================ */

(function (global) {
  'use strict';

  const API_URL = 'https://script.google.com/macros/s/AKfycbye5oa2t3zqUPMURBvDcuOXwoexdSKrtz7RMiK9WDVzFwYCWXKmNoHxza4i4i77Sf3g/exec';

  const URLS = {
    WEBSITE: 'https://www.guidedpathnoida.in',
    PORTAL: 'https://my.guidedpathnoida.in/',
    ABOUT: 'https://www.guidedpathnoida.in/about',
    FEES: 'https://www.guidedpathnoida.in/fees',
    REFUNDS: 'https://www.guidedpathnoida.in/refunds',
    CONTACT: 'https://www.guidedpathnoida.in/contact',
    LOGO: 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg',
    FILES_BASE: 'https://files.guidedpathnoida.in/',
    DOWNLOAD_BASE: 'https://download.guidedpathnoida.in/'
  };

  // Canonical Locked Class List (COR-05 / #11)
  const CLASSES = [
    'Nursery', 'LKG', 'UKG',
    'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
    'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
    'Class 11', 'Class 12'
  ];

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const SES_TOKEN_KEY = 'gpn_session_token';
  const SES_USER_KEY = 'gpn_session_user';
  let _bootstrapPromise = null;
  let _gisScriptPromise = null;
  let _rzpScriptPromise = null;

  /* ---- Built-in SVG Social Icons (#39) ---- */
  const SOCIAL_SVGS = {
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1.1.4 2.2.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.9c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1.1.4-2.2.4-1.3.1-1.6.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.2-2.2-.4a3.9 3.9 0 0 1-1.4-.9 3.9 3.9 0 0 1-.9-1.4c-.2-.4-.4-1.1-.4-2.2-.1-1.3-.1-1.6-.1-4.9s0-3.6.1-4.9c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1.1-.4 2.2-.4 1.3-.1 1.6-.1 4.9-.1zm0 3.6a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4zm0 10.2a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.8a1.4 1.4 0 1 0 0 2.9 1.4 1.4 0 0 0 0-2.9z"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.57 14.85L2 22l5.3-1.4A9.9 9.9 0 1 0 12.04 2zm5.8 14.02c-.25.7-1.45 1.34-2 1.42-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.3-5-4.37-5.15-4.57-.15-.2-1.23-1.63-1.23-3.11 0-1.48.77-2.21 1.05-2.51.28-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.52.25.6.86 2.1.94 2.25.08.15.13.33.02.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.32-.13.62.18.3.8 1.32 1.72 2.13 1.18 1.05 2.18 1.38 2.48 1.53.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.35.08.13.08.73-.17 1.43z"/></svg>',
    telegram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.9 4.2 18.6 19.8c-.25 1.1-.9 1.37-1.82.85l-5.04-3.71-2.43 2.34c-.27.27-.5.5-1.02.5l.36-5.14 9.36-8.46c.41-.36-.09-.56-.63-.2L5.8 13.45.82 11.9c-1.08-.34-1.1-1.08.23-1.6L20.5 2.8c.9-.33 1.69.21 1.4 1.4z"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.5-3.89 3.78-3.89 1.1 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.24 2.25h3.31l-7.23 8.26L22.82 21.75h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64z"/></svg>',
    email: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z"/></svg>',
    website: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.93 6h-2.95a15.7 15.7 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14a8.1 8.1 0 0 1 0-4h3.38a16.5 16.5 0 0 0-.14 2c0 .68.05 1.35.14 2H4.26zm.81 2h2.95c.32 1.25.78 2.45 1.38 3.56A8.03 8.03 0 0 1 5.07 16zm2.95-8H5.07a8.03 8.03 0 0 1 4.33-3.56A15.7 15.7 0 0 0 8.02 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66a14.6 14.6 0 0 1-.16-2c0-.68.06-1.35.16-2h4.68c.1.65.16 1.32.16 2s-.06 1.35-.16 2zm.26 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14c.09-.65.14-1.32.14-2s-.05-1.35-.14-2h3.38a8.1 8.1 0 0 1 0 4h-3.38z"/></svg>'
  };

  /* ---- XSS-Safe & Formatting Utilities ---- */
  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatINR(num) {
    const n = Number(num || 0);
    return '₹' + (isNaN(n) ? '0' : n.toLocaleString('en-IN'));
  }

  function cleanPhone10(val) {
    let d = String(val || '').replace(/\D/g, '');
    if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
    if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
    return d.slice(-10);
  }

  function isValidIndianPhone10(val) {
    return /^[6-9]\d{9}$/.test(cleanPhone10(val));
  }

  function formatDateIST(val) {
    if (!val) return '';
    const s = String(val).trim();
    if (/^\d{2}-[A-Za-z]{3}-\d{4}/.test(s)) return s.slice(0, 11);
    const d = new Date(s);
    if (isNaN(d.getTime())) return s;
    const ist = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const dd = String(ist.getDate()).padStart(2, '0');
    const mmm = MONTHS_SHORT[ist.getMonth()];
    return dd + '-' + mmm + '-' + ist.getFullYear();
  }

  function todayIST() {
    return formatDateIST(new Date());
  }

  function classOptions(selectedVal, opts) {
    opts = opts || {};
    const sel = String(selectedVal || '').trim();
    let html = '';
    if (opts.includeAll) {
      const allVal = opts.allValue !== undefined ? opts.allValue : 'ALL';
      const allLbl = opts.allLabel || 'All Classes';
      html += '<option value="' + esc(allVal) + '"' + (sel === allVal || (!sel && allVal === '') ? ' selected' : '') + '>' + esc(allLbl) + '</option>';
    } else if (opts.placeholder) {
      html += '<option value=""' + (!sel ? ' selected' : '') + '>' + esc(opts.placeholder) + '</option>';
    }
    html += CLASSES.map((c) =>
      '<option value="' + esc(c) + '"' + (sel === c ? ' selected' : '') + '>' + esc(c) + '</option>'
    ).join('');
    return html;
  }

  function statusBadge(status) {
    const s = String(status || '').toUpperCase();
    let cls = 'gpn-badge-info';
    if (['PAID', 'ACTIVE', 'PRESENT', 'PUBLISHED', 'OPEN', 'EVALUATED', 'SENT', 'COMPLETED', 'APPROVED', 'AUTO', 'AUTO_RAZORPAY', 'VALID'].includes(s)) {
      cls = 'gpn-badge-ok';
    } else if (['UNPAID', 'PENDING', 'LATE', 'DRAFT', 'IN_PROGRESS', 'PENDING_EVAL', 'MANUAL', 'MANUAL_ADMIN', 'ALUMNI', 'CUSTOMER'].includes(s)) {
      cls = 'gpn-badge-warn';
    } else if (['OVERDUE', 'ABSENT', 'INACTIVE', 'FAILED', 'EXPIRED', 'REVERSED', 'CLOSED', 'HELD', 'REJECTED', 'SPAM', 'DELETED', 'ARCHIVED'].includes(s)) {
      cls = 'gpn-badge-err';
    }
    return '<span class="gpn-badge ' + cls + '">' + esc(s || '-') + '</span>';
  }

  function isStaffRole(role) {
    return ['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(String(role || '').toUpperCase());
  }

  function roleAllowedClient(userRole, allowedRoles) {
    if (!allowedRoles || !allowedRoles.length) return true;
    const r = String(userRole || '').toUpperCase();
    if (allowedRoles.includes(r)) return true;
    if (r === 'SUPER_ADMIN' && (allowedRoles.includes('ADMIN') || allowedRoles.includes('TEACHER'))) return true;
    if (r === 'ADMIN' && allowedRoles.includes('TEACHER')) return true;
    return false;
  }

  function getRoleHomeUrl(role) {
    return isStaffRole(role) ? './admin.html' : './portal.html';
  }

  /* ---- Toast System (COR-17: Clean Dismissible Toasts) ---- */
  function getToastWrap() {
    let wrap = document.getElementById('gpnToastWrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'gpnToastWrap';
      wrap.className = 'gpn-toast-wrap';
      document.body.appendChild(wrap);
    }
    return wrap;
  }

  function toast(message, type) {
    const wrap = getToastWrap();
    const el = document.createElement('div');
    el.className = 'gpn-toast ' + (type || '');
    const span = document.createElement('span');
    span.textContent = String(message || '');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gpn-toast-dismiss';
    btn.setAttribute('aria-label', 'Dismiss');
    btn.textContent = '✕';
    btn.addEventListener('click', () => el.remove());
    el.appendChild(span);
    el.appendChild(btn);
    wrap.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 4500);
  }

  /* ---- Modal System (COR-02: Body Scroll Lock, Escape Close, Sticky Foot) ---- */
  function closeModal(force) {
    const bd = document.getElementById('gpnModalBackdrop');
    if (!bd) return;
    if (bd.dataset.locked === 'true' && !force) return;
    bd.remove();
    document.body.classList.remove('gpn-modal-open');
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const bd = document.getElementById('gpnModalBackdrop');
      if (bd && bd.dataset.locked !== 'true') closeModal();
    }
  });

  function openModal(title, bodyHtml, opts) {
    opts = opts || {};
    closeModal(true);
    const bd = document.createElement('div');
    bd.id = 'gpnModalBackdrop';
    bd.className = 'gpn-modal-backdrop' + (opts.confirmLayer ? ' confirm-layer' : '');
    bd.dataset.locked = opts.locked ? 'true' : 'false';

    bd.innerHTML =
      '<div class="gpn-modal' + (opts.wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' +
        '<div class="gpn-modal-head">' +
          '<h3 class="gpn-card-title">' + esc(title) + '</h3>' +
          (opts.locked ? '' : '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="gpnModalCloseBtn" aria-label="Close">✕</button>') +
        '</div>' +
        '<div class="gpn-modal-body" id="gpnModalBody">' + bodyHtml + '</div>' +
        (opts.footerHtml ? '<div class="gpn-modal-foot" id="gpnModalFoot">' + opts.footerHtml + '</div>' : '') +
      '</div>';

    document.body.appendChild(bd);
    document.body.classList.add('gpn-modal-open');

    if (!opts.locked) {
      bd.addEventListener('click', (e) => { if (e.target === bd) closeModal(); });
      const btn = document.getElementById('gpnModalCloseBtn');
      if (btn) btn.addEventListener('click', () => closeModal());
    }
    return bd;
  }

  /* ---- Responsive Slide-Over Drawer Controller (COR-01) ---- */
  function bindDrawer(toggleBtnId, sidebarId) {
    const toggleBtn = document.getElementById(toggleBtnId);
    const sidebar = document.getElementById(sidebarId);
    if (!toggleBtn || !sidebar) return { close: () => {} };

    let backdrop = document.getElementById('gpnDrawerBackdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'gpnDrawerBackdrop';
      backdrop.className = 'gpn-drawer-backdrop gpn-no-print';
      document.body.appendChild(backdrop);
    }

    function open() {
      sidebar.classList.add('open');
      backdrop.classList.add('open');
      document.body.classList.add('gpn-drawer-open');
      toggleBtn.setAttribute('aria-expanded', 'true');
    }

    function close() {
      sidebar.classList.remove('open');
      backdrop.classList.remove('open');
      document.body.classList.remove('gpn-drawer-open');
      toggleBtn.setAttribute('aria-expanded', 'false');
    }

    toggleBtn.addEventListener('click', () => {
      if (sidebar.classList.contains('open')) close();
      else open();
    });
    backdrop.addEventListener('click', close);

    const closeBtn = sidebar.querySelector('[data-drawer-close]');
    if (closeBtn) closeBtn.addEventListener('click', close);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && sidebar.classList.contains('open')) close();
    });

    return { open, close };
  }

  /* ---- Session Storage Auth (Never localStorage) ---- */
  const auth = {
    getToken() { return sessionStorage.getItem(SES_TOKEN_KEY) || ''; },
    getUser() {
      try { return JSON.parse(sessionStorage.getItem(SES_USER_KEY) || 'null'); }
      catch (e) { return null; }
    },
    setSession(token, user) {
      sessionStorage.setItem(SES_TOKEN_KEY, token || '');
      sessionStorage.setItem(SES_USER_KEY, JSON.stringify(user || null));
    },
    clearSession() {
      sessionStorage.removeItem(SES_TOKEN_KEY);
      sessionStorage.removeItem(SES_USER_KEY);
    },
    async logout() {
      try { await api('auth.logout', {}, { silentAuthRedirect: true }); } catch (e) {}
      auth.clearSession();
      window.location.href = './index.html';
    },
    async requireAuth(allowedRoles) {
      const token = auth.getToken();
      if (!token) {
        window.location.href = './index.html';
        return null;
      }
      const res = await api('auth.me', {}, { silentAuthRedirect: true });
      if (!res.ok) {
        auth.clearSession();
        window.location.href = './index.html';
        return null;
      }
      const user = res.data;
      auth.setSession(token, user);

      if (allowedRoles && allowedRoles.length && !roleAllowedClient(user.role, allowedRoles)) {
        toast('Access denied for your account role.', 'err');
        window.location.href = getRoleHomeUrl(user.role);
        return null;
      }
      if (user.mustChangePassword) {
        openChangePasswordModal(true);
      }
      return user;
    }
  };

  /* ---- CORS-Safe Apps Script API Client ---- */
  async function api(action, payload, opts) {
    opts = opts || {};
    const body = {
      action: action,
      token: auth.getToken(),
      payload: payload || {}
    };

    try {
      const resp = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(body)
      });
      const json = await resp.json();

      if (!json.ok) {
        if (json.code === 'UNAUTHORIZED' && !opts.silentAuthRedirect) {
          auth.clearSession();
          toast('Session expired. Please sign in again.', 'warn');
          setTimeout(() => { window.location.href = './index.html'; }, 900);
        } else if (json.code === 'MUST_CHANGE_PASSWORD') {
          openChangePasswordModal(true);
        }
      }
      return json;
    } catch (err) {
      return { ok: false, code: 'NETWORK_ERROR', error: 'Network error. Please check your connection and retry.' };
    }
  }

  /* ---- Public PII-Free Bootstrap Loader ---- */
  function getBootstrap() {
    if (!_bootstrapPromise) {
      _bootstrapPromise = api('config.public.bootstrap', {}, { silentAuthRedirect: true })
        .then((res) => (res && res.ok ? res.data : {}))
        .catch(() => ({}));
    }
    return _bootstrapPromise;
  }

  /* ---- Zero-Cost Google Sign-In (GIS OAuth 2.0 #36) ---- */
  function loadGisScript() {
    if (_gisScriptPromise) return _gisScriptPromise;
    _gisScriptPromise = new Promise((resolve, reject) => {
      if (global.google && global.google.accounts && global.google.accounts.id) {
        resolve();
        return;
      }
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Google Sign-In library failed to load.'));
      document.head.appendChild(s);
    });
    return _gisScriptPromise;
  }

  const googleAuth = {
    async initButton(containerId, opts) {
      opts = opts || {};
      const container = document.getElementById(containerId);
      if (!container) return;

      const boot = await getBootstrap();
      const clientId = String(boot.googleClientId || '').trim();
      if (!clientId) {
        container.innerHTML =
          '<div class="gpn-muted" style="text-align:center;font-size:0.8rem">' +
          'Google Sign-In ready once Admin adds Google OAuth Client ID in Settings.' +
          '</div>';
        return;
      }

      try {
        await loadGisScript();
        global.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response || !response.credential) {
              toast('Google Sign-In cancelled.', 'warn');
              return;
            }
            const intent = typeof opts.getIntent === 'function' ? opts.getIntent() : (opts.intent || 'PORTAL');
            toast('Verifying Google account...', 'info');
            const res = await api('auth.google.login', {
              idToken: response.credential,
              intent: intent
            }, { silentAuthRedirect: true });

            if (!res.ok) {
              if (typeof opts.onError === 'function') opts.onError(res.error || 'Google Sign-In failed.');
              else toast(res.error || 'Google Sign-In failed.', 'err');
              return;
            }

            auth.setSession(res.data.token, res.data.user);
            if (typeof opts.onSuccess === 'function') {
              opts.onSuccess(res.data);
              return;
            }
            window.location.href = getRoleHomeUrl(res.data.user.role);
          }
        });

        container.innerHTML = '';
        global.google.accounts.id.renderButton(container, {
          theme: 'filled_blue',
          size: 'large',
          type: 'standard',
          shape: 'pill',
          text: opts.buttonText || 'continue_with',
          width: Math.min(320, Math.max(240, container.clientWidth || 300))
        });
      } catch (err) {
        container.innerHTML = '<div class="gpn-muted" style="font-size:0.8rem">Unable to load Google Sign-In right now. Use ID &amp; Password below.</div>';
      }
    }
  };

  /* ---- Razorpay Checkout Loader & Launcher (#7, #34) ---- */
  function loadRazorpayScript() {
    if (_rzpScriptPromise) return _rzpScriptPromise;
    _rzpScriptPromise = new Promise((resolve, reject) => {
      if (global.Razorpay) { resolve(); return; }
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Razorpay Checkout script failed to load.'));
      document.head.appendChild(s);
    });
    return _rzpScriptPromise;
  }

  const razorpay = {
    async openCheckout(opts) {
      opts = opts || {};
      const boot = await getBootstrap();
      const key = String(opts.key || boot.razorpayKeyId || '').trim();
      if (!key) {
        toast('Online Razorpay Checkout is not configured yet. Please contact GPN Office.', 'warn');
        return false;
      }
      try {
        await loadRazorpayScript();
      } catch (err) {
        toast(err.message, 'err');
        return false;
      }

      const rzp = new global.Razorpay({
        key: key,
        amount: Math.round(Number(opts.amountPaise || (Number(opts.amountInr || 0) * 100))),
        currency: 'INR',
        name: 'Guided Path Noida',
        description: opts.description || 'GPN Central Payment',
        image: URLS.LOGO,
        notes: opts.notes || {},
        prefill: opts.prefill || {},
        theme: { color: '#0A192F' },
        handler: function (response) {
          toast('Payment received! Confirming with GPN server...', 'ok');
          if (typeof opts.onSuccess === 'function') opts.onSuccess(response);
        },
        modal: {
          ondismiss: function () {
            if (typeof opts.onDismiss === 'function') opts.onDismiss();
          }
        }
      });
      rzp.open();
      return true;
    }
  };

  /* ---- Forced & Voluntary Change Password Modal ---- */
  function openChangePasswordModal(forced) {
    const note = forced
      ? '<div class="gpn-alert gpn-alert-warn"><strong>First-Login Security Check:</strong> Set a new private password (minimum 8 characters) before accessing your dashboard.</div>'
      : '<p class="gpn-muted" style="margin-top:0">Choose a strong password of at least 8 characters.</p>';

    const html =
      note +
      '<form id="gpnChangePwForm">' +
        '<div class="gpn-field"><label for="gpnCurPw">Current Password</label><input class="gpn-input" type="password" id="gpnCurPw" required autocomplete="current-password"></div>' +
        '<div class="gpn-field gpn-mt"><label for="gpnNewPw">New Password (min 8 chars)</label><input class="gpn-input" type="password" id="gpnNewPw" required minlength="8" autocomplete="new-password"></div>' +
        '<div class="gpn-field gpn-mt"><label for="gpnConfPw">Confirm New Password</label><input class="gpn-input" type="password" id="gpnConfPw" required minlength="8" autocomplete="new-password"></div>' +
        '<div id="gpnPwErr" class="gpn-muted gpn-mt" style="color:var(--gpn-err)"></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-gold" id="gpnPwSubmitBtn">Update Password</button>' +
          (forced ? '<button type="button" class="gpn-btn gpn-btn-outline" id="gpnPwLogoutBtn">Logout</button>' : '') +
        '</div>' +
      '</form>';

    openModal(forced ? 'Set New Password Required' : 'Change Password', html, { locked: Boolean(forced) });

    const logoutBtn = document.getElementById('gpnPwLogoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', () => auth.logout());

    document.getElementById('gpnChangePwForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const cur = document.getElementById('gpnCurPw').value;
      const nw = document.getElementById('gpnNewPw').value;
      const cf = document.getElementById('gpnConfPw').value;
      const errEl = document.getElementById('gpnPwErr');
      errEl.textContent = '';

      if (nw.length < 8) { errEl.textContent = 'New password must be at least 8 characters.'; return; }
      if (nw !== cf) { errEl.textContent = 'New password and confirmation do not match.'; return; }

      const btn = document.getElementById('gpnPwSubmitBtn');
      btn.disabled = true;
      btn.textContent = 'Updating...';

      const res = await api('auth.changePassword', { currentPassword: cur, newPassword: nw });
      btn.disabled = false;
      btn.textContent = 'Update Password';

      if (!res.ok) {
        errEl.textContent = res.error || 'Could not update password.';
        return;
      }

      const u = auth.getUser();
      if (u) { u.mustChangePassword = false; auth.setSession(auth.getToken(), u); }
      closeModal(true);
      toast('Password updated successfully!', 'ok');
      if (forced) window.location.reload();
    });
  }

  /* ---- Global Report Error Modal (Blocked on Admin Dashboard per #40) ---- */
  function openReportErrorModal(pageName, tabName) {
    const user = auth.getUser();
    if (user && isStaffRole(user.role) && window.location.pathname.indexOf('admin.html') >= 0) {
      toast('Admins manage incoming user reports inside Overview → Error Reports.', 'info');
      return;
    }

    const html =
      '<p class="gpn-muted" style="margin-top:0">Found a bug or wrong data? Send a quick report directly to Guided Path Noida support.</p>' +
      '<form id="gpnErrRepForm">' +
        '<div class="gpn-field"><label for="gpnErrPage">Page / Section</label><input class="gpn-input" id="gpnErrPage" value="' + esc(pageName || document.title) + ' — ' + esc(tabName || 'General') + '" readonly></div>' +
        '<div class="gpn-field gpn-mt"><label for="gpnErrDesc">Describe the issue</label><textarea class="gpn-textarea" id="gpnErrDesc" required minlength="5" placeholder="What happened and what did you tap?"></textarea></div>' +
        '<div id="gpnErrMsg" class="gpn-muted gpn-mt" style="color:var(--gpn-err)"></div>' +
        '<div class="gpn-flex gpn-mt"><button type="submit" class="gpn-btn gpn-btn-primary" id="gpnErrSendBtn">Submit Error Report</button><button type="button" class="gpn-btn gpn-btn-outline" id="gpnErrCancelBtn">Cancel</button></div>' +
      '</form>';

    openModal('Report an Error', html);

    const cancelBtn = document.getElementById('gpnErrCancelBtn');
    if (cancelBtn) cancelBtn.addEventListener('click', () => closeModal());

    document.getElementById('gpnErrRepForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const desc = document.getElementById('gpnErrDesc').value.trim();
      const errMsg = document.getElementById('gpnErrMsg');
      errMsg.textContent = '';
      if (desc.length < 5) { errMsg.textContent = 'Please enter at least 5 characters.'; return; }

      const btn = document.getElementById('gpnErrSendBtn');
      btn.disabled = true;
      btn.textContent = 'Sending...';

      const res = await api('report.error', {
        page: pageName || document.title,
        tab: tabName || 'General',
        description: desc,
        device: navigator.userAgent
      }, { silentAuthRedirect: true });

      btn.disabled = false;
      btn.textContent = 'Submit Error Report';
      if (res.ok) {
        closeModal(true);
        toast('Report ' + (res.data.reportId || '') + ' sent to GPN Support.', 'ok');
      } else {
        errMsg.textContent = res.error || 'Failed to send report.';
      }
    });
  }

  /* ---- Post-Login ONLY WhatsApp Support Widget (Student / Parent / Customer) ---- */
  async function initSupportWidget() {
    if (!auth.getToken()) return;
    const res = await api('auth.supportContacts', {}, { silentAuthRedirect: true });
    if (!res.ok || !res.data || !Array.isArray(res.data.contacts)) return;

    const existing = document.getElementById('gpnWaFab');
    if (existing) existing.remove();

    const btn = document.createElement('button');
    btn.id = 'gpnWaFab';
    btn.className = 'gpn-wa-fab gpn-no-print';
    btn.type = 'button';
    btn.textContent = '💬 WhatsApp Support';
    btn.addEventListener('click', () => {
      const items = res.data.contacts.map((c) =>
        '<div class="gpn-card" style="margin-bottom:10px">' +
          '<div><strong>' + esc(c.displayName) + '</strong> (' + esc(c.adminId) + ')</div>' +
          '<div class="gpn-muted" style="margin:4px 0">' + esc(c.email || '') + '</div>' +
          '<div class="gpn-flex gpn-mt">' +
            '<a class="gpn-btn gpn-btn-ok gpn-btn-sm" target="_blank" rel="noopener" href="' + esc(c.whatsappUrl) + '">Chat on WhatsApp</a>' +
            '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" target="_blank" rel="noopener" href="' + esc(c.aboutUrl || URLS.ABOUT) + '">About Profile</a>' +
          '</div>' +
        '</div>'
      ).join('');
      openModal('GPN Support Contacts', items);
    });
    document.body.appendChild(btn);
  }

  /* ---- Dynamic Social Icon Renderer & Footer Loader (#39, COR-18) ---- */
  function renderSocialChip(s) {
    const iconType = String(s.Icon_Type || s.Platform || '').trim().toLowerCase();
    const label = s.Label || s.Platform || 'Link';
    const url = s.URL || '#';
    let inner = '';
    if (s.Icon_URL && String(s.Icon_URL).trim()) {
      inner = '<img src="' + esc(s.Icon_URL) + '" alt="' + esc(label) + '" loading="lazy" decoding="async">';
    } else if (SOCIAL_SVGS[iconType]) {
      inner = SOCIAL_SVGS[iconType];
    } else if (iconType.indexOf('twitter') >= 0) {
      inner = SOCIAL_SVGS.x;
    } else if (iconType.indexOf('mail') >= 0) {
      inner = SOCIAL_SVGS.email;
    } else {
      inner = SOCIAL_SVGS.website;
    }
    return '<a class="gpn-social-chip" href="' + esc(url) + '" target="_blank" rel="noopener" title="' + esc(label) + '" aria-label="' + esc(label) + '">' + inner + '</a>';
  }

  async function initFooter(targetId) {
    const el = document.getElementById(targetId || 'gpnFooter');
    if (!el) return;

    let brand = 'Guided Path Noida';
    let tagline = 'Learn • Practice • Grow | Sector 62, Noida';
    let copyright = '© 2026 Guided Path Noida. All rights reserved.';
    let links = [
      { label: 'Home', url: URLS.WEBSITE },
      { label: 'About Us', url: URLS.ABOUT },
      { label: 'Fees', url: URLS.FEES },
      { label: 'Refund Policy', url: URLS.REFUNDS },
      { label: 'Contact', url: URLS.CONTACT }
    ];
    let socials = [];

    try {
      const res = await api('promos.public.bundle', {}, { silentAuthRedirect: true });
      if (res.ok && res.data && res.data.footer) {
        const fc = res.data.footer;
        if (fc.brandTitle) brand = fc.brandTitle;
        if (fc.tagline) tagline = fc.tagline;
        if (fc.copyright) copyright = fc.copyright;
        if (Array.isArray(fc.links) && fc.links.length) links = fc.links;
        if (Array.isArray(fc.socials)) socials = fc.socials;
      }
    } catch (e) {}

    el.innerHTML =
      '<div style="font-weight:700;color:var(--gpn-gold)">' + esc(brand) + '</div>' +
      '<div class="gpn-muted">' + esc(tagline) + '</div>' +
      '<div class="gpn-footer-links">' +
        links.map((l) => '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>').join('') +
      '</div>' +
      (socials.length
        ? '<div class="gpn-footer-socials">' + socials.map(renderSocialChip).join('') + '</div>'
        : '') +
      '<div style="font-size:0.78rem;margin-top:8px">' + esc(copyright) + '</div>';
  }

  /* ---- Printable / Save-as-PDF Helper & Welcome Kit PDF (#13) ---- */
  function printHtml(title, bodyHtml) {
    const win = window.open('', '_blank', 'width=860,height=920');
    if (!win) { toast('Please allow popups to print or save as PDF.', 'warn'); return; }
    win.document.write(
      '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc(title) + '</title>' +
      '<style>@page{size:A4;margin:14mm}body{font-family:Segoe UI,Arial,sans-serif;color:#0f172a;padding:20px;max-width:790px;margin:auto;line-height:1.45}h1,h2,h3{color:#0A192F;margin:0 0 8px}table{width:100%;border-collapse:collapse;margin:10px 0 14px;font-size:13px}th,td{border:1px solid #cbd5e1;padding:7px 9px;text-align:left}th{background:#0A192F;color:#FFD54F;-webkit-print-color-adjust:exact;print-color-adjust:exact}.hdr{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:3px solid #0A192F;padding-bottom:10px;margin-bottom:14px}.hdr-left{display:flex;align-items:center;gap:12px}.hdr img{width:56px;height:56px;border-radius:50%;border:2px solid #FFD54F}.meta{font-size:12px;color:#475569}.box{border:1px solid #cbd5e1;border-left:4px solid #0A192F;border-radius:6px;padding:10px 12px;margin:10px 0;background:#f8fafc}.pill{display:inline-block;padding:2px 8px;border-radius:999px;background:#0A192F;color:#FFD54F;font-weight:700;font-size:12px}@media print{.no-print{display:none}body{padding:0}}</style>' +
      '</head><body>' +
      '<div class="no-print" style="text-align:right;margin-bottom:12px"><button onclick="window.print()" style="padding:9px 18px;background:#0A192F;color:#FFD54F;border:none;border-radius:6px;cursor:pointer;font-weight:700">🖨 Print / Save as PDF</button></div>' +
      bodyHtml +
      '</body></html>'
    );
    win.document.close();
  }

  function printWelcomeKit(data) {
    if (!data || !data.student) { toast('Welcome Kit data unavailable.', 'err'); return; }
    const b = data.brand || {};
    const s = data.student || {};
    const p = data.parent || null;
    const lg = data.loginGuide || {};
    const pol = data.policies || {};
    const batches = Array.isArray(data.batches) ? data.batches : [];
    const contacts = Array.isArray(data.supportContacts) ? data.supportContacts : [];

    const batchHtml = batches.length
      ? '<table><thead><tr><th>Batch ID</th><th>Batch Name</th><th>Subject</th><th>Days</th><th>Timing</th></tr></thead><tbody>' +
        batches.map((x) => '<tr><td>' + esc(x.Batch_ID) + '</td><td>' + esc(x.Batch_Name) + '</td><td>' + esc(x.Subject) + '</td><td>' + esc(x.Days_Schedule) + '</td><td>' + esc(x.Timing) + '</td></tr>').join('') +
        '</tbody></table>'
      : '<p class="meta">Batch assignment will be updated shortly by Guided Path Noida Administration.</p>';

    const html =
      '<div class="hdr">' +
        '<div class="hdr-left">' +
          '<img src="' + esc(b.logo || URLS.LOGO) + '" alt="GPN Logo">' +
          '<div><h2>' + esc(b.name || 'Guided Path Noida') + '</h2><div class="meta">Official Student &amp; Parent Welcome Kit • Session ' + esc(b.session || '2026-27') + '</div></div>' +
        '</div>' +
        '<div class="meta" style="text-align:right"><strong>Issued:</strong> ' + esc(b.issuedDate || todayIST()) + '<br>' + esc(b.address || 'Sector 62, Noida') + '</div>' +
      '</div>' +

      '<h3>1. Student Profile</h3>' +
      '<table><tbody>' +
        '<tr><th style="width:24%">Student ID</th><td><span class="pill">' + esc(s.Student_ID) + '</span></td><th style="width:24%">Full Name</th><td><strong>' + esc(s.Student_Name) + '</strong></td></tr>' +
        '<tr><th>Class &amp; Board</th><td>' + esc(s.Class) + ' (' + esc(s.Board || 'CBSE') + ')</td><th>Date of Joining</th><td><strong>' + esc(s.DOJ) + '</strong></td></tr>' +
        '<tr><th>Mode</th><td>' + esc(s.Mode) + '</td><th>Monthly Fee</th><td>' + formatINR(s.Monthly_Fee) + '</td></tr>' +
        '<tr><th>School</th><td>' + esc(s.School_Name || '-') + '</td><th>Student Email</th><td>' + esc(s.Student_Email || '-') + '</td></tr>' +
      '</tbody></table>' +

      '<h3>2. Linked Parent / Guardian Account</h3>' +
      '<table><tbody>' +
        '<tr><th style="width:24%">Parent ID</th><td><span class="pill">' + esc(p ? p.Parent_ID : 'Pending') + '</span></td><th style="width:24%">Parent Name</th><td><strong>' + esc((p && p.Parent_Name) || s.Father_Name || '-') + '</strong></td></tr>' +
        '<tr><th>Verified Mobile</th><td><strong>' + esc(s.Parent_Phone) + '</strong></td><th>Parent Email</th><td>' + esc((p && p.Parent_Email) || s.Parent_Email || '-') + '</td></tr>' +
      '</tbody></table>' +

      '<h3>3. Assigned Batch Schedule</h3>' +
      batchHtml +

      '<h3>4. Portal Login Guide</h3>' +
      '<div class="box">' +
        '<div><strong>Portal URL:</strong> ' + esc(lg.portalUrl || URLS.PORTAL) + '</div>' +
        '<div><strong>Option 1 — Mobile / ID Login:</strong> Enter Student ID (<strong>' + esc(lg.studentId) + '</strong>), Parent ID (<strong>' + esc(lg.parentId || '-') + '</strong>), or 10-digit mobile (<strong>' + esc(lg.verifiedMobile) + '</strong>).</div>' +
        '<div style="margin-top:4px">' + esc(lg.initialPasswordNote || '') + '</div>' +
        '<div style="margin-top:4px"><strong>Option 2 — Google Sign-In:</strong> ' + esc(lg.googleSignInNote || '') + '</div>' +
      '</div>' +

      '<h3>5. Core Institutional Policies</h3>' +
      '<div class="box">' +
        '<div><strong>Monthly Fees:</strong> ' + esc(pol.feePolicy || '') + '</div>' +
        '<div style="margin-top:6px"><strong>Online Exams:</strong> ' + esc(pol.examPolicy || '') + '</div>' +
      '</div>' +

      '<h3>6. Official Support Contacts</h3>' +
      '<table><thead><tr><th>ID</th><th>Role</th><th>Name</th><th>Email</th></tr></thead><tbody>' +
        contacts.map((c) => '<tr><td>' + esc(c.adminId) + '</td><td>' + esc(c.displayName) + '</td><td>' + esc(c.fullName || '') + '</td><td>' + esc(c.email) + '</td></tr>').join('') +
      '</tbody></table>' +
      '<div class="meta" style="margin-top:12px;text-align:center">Website: ' + esc(b.website || URLS.WEBSITE) + ' • Generated ' + esc(data.generatedAt || todayIST()) + ' IST</div>';

    printHtml('GPN Welcome Kit — ' + s.Student_ID + ' ' + s.Student_Name, html);
  }

  /* ---- PWA Registration ---- */
  function registerSW() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  global.GPN = {
    API_URL,
    URLS,
    CLASSES,
    SOCIAL_SVGS,
    api,
    auth,
    getBootstrap,
    googleAuth,
    razorpay,
    utils: {
      cleanPhone10,
      isValidIndianPhone10,
      formatDateIST,
      todayIST,
      isStaffRole,
      roleAllowedClient,
      getRoleHomeUrl
    },
    ui: {
      esc,
      formatINR,
      statusBadge,
      classOptions,
      toast,
      openModal,
      closeModal,
      bindDrawer,
      renderSocialChip,
      printHtml,
      printWelcomeKit,
      empty: (msg) => '<div class="gpn-center gpn-muted">' + esc(msg || 'No records found.') + '</div>',
      loading: (msg) => '<div class="gpn-center gpn-muted">' + esc(msg || 'Loading...') + '</div>'
    },
    openChangePasswordModal,
    openReportErrorModal,
    initSupportWidget,
    initFooter,
    registerSW
  };
})(window);
