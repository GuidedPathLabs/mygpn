/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/assets/core-ui.js
 * Role: Interactive UI Layer — Toasts, Modals, Confirm Dialog, Faculty Popover,
 *       In-Page Policy & Public Page Popup Modals (Close + top-right X only,
 *       stripped redundant standalone header bars),
 *       Dashboard Internal-Link Popup Interceptor, Live Office Hours Help Sync,
 *       Password Form Helper, Delegated Clicks, and Full window.GPN_UI Export.
 * Requires: assets/core-urls.js, assets/core-i18n.js, assets/core-ui-utils.js
 * Exposes: window.GPN_UI
 * ============================================================================ */

(function (global) {
  'use strict';

  const MAN = global.GPN_MANIFEST || {};
  const U = global.GPN_URLS || global.GPN_REGISTRY || {};
  const I18N = global.GPN_I18N || {};
  const UT = global.GPN_UI_UTILS || {};

  const URLS = U.URLS || {};
  const FACULTY = U.FACULTY_PROFILES || {};
  const PMAP = U.POLICY_MAP || {};
  const EYE_O = U.SVG_EYE_OPEN || '';
  const EYE_X = U.SVG_EYE_OFF || '';

  const DEFAULT_OH_EN = 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM';
  const DEFAULT_OH_HI = 'सोम–शनि: सुबह 8:00 – रात 10:00 | रवि: सुबह 10:00 – रात 8:00';

  const $ = (id) => document.getElementById(id);
  const t = typeof I18N.t === 'function' ? I18N.t : ((k, fb) => (fb !== undefined ? fb : k));
  const getLang = typeof I18N.getLang === 'function' ? I18N.getLang : (() => 'en');
  const applyI18n = typeof I18N.applyI18nToDom === 'function' ? I18N.applyI18nToDom : (() => {});
  const buildHelp = typeof I18N.buildHelpTopics === 'function' ? I18N.buildHelpTopics : (() => ({}));

  const isInSubfolder = U.isInSubfolder || (() => /\/digital(\/|$)/i.test(String(global.location.pathname || '')));
  const resolveAsset = U.resolveAsset || ((p) => String(p || ''));
  const resolvePage = U.resolvePage || ((p) => String(p || './index.html'));
  const isEmbedMode = U.isEmbedMode || (() => false);
  const isHomePage = U.isHomePage || (() => false);
  const homeHref = U.homeHref || (() => resolvePage('index.html'));
  const hydrateAssets = U.hydrateAssets || (() => {});

  const esc = UT.esc || ((v) => String(v == null ? '' : v));
  const imgWithFallback = UT.imgWithFallback || (() => '');
  const r2Icon = UT.r2Icon || (() => '');
  const sweepBrokenImages = UT.sweepBrokenImages || (() => {});
  const initDatePickers = UT.initDatePickers || (() => {});
  const getOfficeHours = UT.getOfficeHours || ((lang) => (lang === 'hi' ? DEFAULT_OH_HI : DEFAULT_OH_EN));
  const setOfficeHours = UT.setOfficeHours || (() => ({ en: DEFAULT_OH_EN, hi: DEFAULT_OH_HI }));
  const formatOfficeHoursParts = UT.formatOfficeHoursParts || ((s) => String(s || '').split('|').map((x) => x.trim()).filter(Boolean));
  const hydrateOfficeHours = UT.hydrateOfficeHours || (() => {});

  /* ==========================================================================
   * 01. TOASTS (AUTO-DISMISS UNTOUCHED) & BODY SCROLL LOCK
   * ========================================================================== */
  function getToastWrap() {
    let w = $('gpnToastWrap');
    if (!w) {
      w = document.createElement('div');
      w.id = 'gpnToastWrap';
      w.className = 'gpn-toast-wrap';
      document.body.appendChild(w);
    }
    return w;
  }

  function toast(msg, type) {
    const el = document.createElement('div');
    el.className = 'gpn-toast ' + (type || '');
    el.textContent = String(msg || '');
    getToastWrap().appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  function syncBodyScrollLock() {
    document.body.classList.toggle(
      'gpn-modal-open',
      Boolean(
        $('gpnModalBackdrop') ||
        $('gpnConfirmBackdrop') ||
        $('gpnTeacherPopBackdrop') ||
        $('gpnExitGuardBackdrop') ||
        document.querySelector('.gpn-drawer.open')
      )
    );
  }

  function closeOpenDrawerIfAny() {
    const dr = document.querySelector('.gpn-drawer.open');
    if (dr) dr.classList.remove('open');
    const db = document.querySelector('.gpn-drawer-backdrop.open');
    if (db) db.classList.remove('open');
  }

  /* ==========================================================================
   * 02. FACULTY PROFILE POPOVER
   * ========================================================================== */
  function closeTeacherPopover() {
    const p = $('gpnTeacherPopBackdrop');
    if (p) {
      p.remove();
      syncBodyScrollLock();
    }
  }

  function openTeacherPopover(tk) {
    const k = String(tk || '').toLowerCase().trim();
    const prof = FACULTY[k] || (k.includes('rishu') ? FACULTY.rishu : FACULTY.abhishek);
    if (!prof) return;
    closeTeacherPopover();

    const hi = getLang() === 'hi';
    const nm = hi ? prof.nameHi : prof.nameEn;
    const bd = document.createElement('div');
    bd.id = 'gpnTeacherPopBackdrop';
    bd.className = 'gpn-teacher-pop-backdrop gpn-no-print';
    bd.innerHTML =
      `<div class="gpn-teacher-pop" role="dialog" aria-modal="true" aria-label="${esc(nm)}">` +
        '<button type="button" class="gpn-teacher-pop-close" id="gpnTeacherPopClose" aria-label="Close">✕</button>' +
        '<div class="gpn-teacher-pop-head">' +
          imgWithFallback(prof.photo, prof.fallbackKey, nm, 'gpn-teacher-pop-photo') +
          '<div class="gpn-minw-0">' +
            `<div class="dh-faculty-name">${esc(nm)}</div>` +
            `<div class="dh-faculty-role gpn-mt-xs gpn-mb-0">${esc(hi ? prof.roleHi : prof.roleEn)}</div>` +
          '</div>' +
        '</div>' +
        '<div class="dh-faculty-creds">' +
          `<span class="gpn-badge gpn-badge-info">${esc(prof.qualification)}</span>` +
          '<span class="gpn-row-dot">&middot;</span>' +
          `<span class="gpn-badge gpn-badge-ok">${esc(hi ? prof.experienceHi : prof.experienceEn)}</span>` +
        '</div>' +
        `<p class="gpn-teacher-pop-intro">${esc(hi ? prof.introHi : prof.introEn)}</p>` +
        '<div class="gpn-between">' +
          `<a href="${esc(resolvePage('digital/#about'))}" data-gpn-policy="about" onclick="GPN.ui.closeTeacherPopover()">${hi ? 'पूरा परिचय देखें »' : 'View Full Profile »'}</a>` +
          `<a href="${esc(prof.profileUrl)}" target="_blank" rel="noopener noreferrer">${hi ? 'वेबसाइट पर पढ़ें' : 'Read on Website'}</a>` +
        '</div>' +
      '</div>';

    document.body.appendChild(bd);
    sweepBrokenImages(bd);
    syncBodyScrollLock();

    bd.addEventListener('click', (e) => { if (e.target === bd) closeTeacherPopover(); });
    if ($('gpnTeacherPopClose')) $('gpnTeacherPopClose').addEventListener('click', closeTeacherPopover);
  }

  /* ==========================================================================
   * 03. MODAL & CONFIRM DIALOG ENGINE
   * ========================================================================== */
  function closeModal(force) {
    const bd = $('gpnModalBackdrop');
    if (!bd || (bd.dataset.locked === 'true' && !force)) return;
    bd.remove();
    syncBodyScrollLock();
  }

  function openModal(title, bodyHtml, opts = {}) {
    closeModal(true);
    const bd = document.createElement('div');
    bd.id = 'gpnModalBackdrop';
    bd.className = 'gpn-modal-backdrop' + (opts.centeredZoom ? ' is-centered-zoom' : '');
    bd.dataset.locked = opts.locked ? 'true' : 'false';
    const sz = opts.size === 'lg' ? ' gpn-modal-lg' : (opts.size === 'sm' ? ' gpn-modal-sm' : '');

    bd.innerHTML =
      `<div class="gpn-modal${sz}" role="dialog" aria-modal="true">` +
        '<div class="gpn-modal-head">' +
          `<h3 class="gpn-card-title">${opts.titleHtml || esc(title)}</h3>` +
          (opts.locked ? '' : '<button type="button" class="gpn-btn gpn-btn-sm" id="gpnModalCloseBtn" aria-label="Close">✕</button>') +
        '</div>' +
        `<div class="gpn-modal-body" id="gpnModalBody">${bodyHtml}</div>` +
        (opts.footerHtml ? `<div class="gpn-modal-foot">${opts.footerHtml}</div>` : '') +
      '</div>';

    document.body.appendChild(bd);
    sweepBrokenImages(bd);
    initDatePickers(bd);
    hydrateOfficeHours(bd);
    syncBodyScrollLock();

    if (!opts.locked) {
      bd.addEventListener('click', (e) => { if (e.target === bd) closeModal(); });
      if ($('gpnModalCloseBtn')) $('gpnModalCloseBtn').addEventListener('click', () => closeModal());
    }
    return bd;
  }

  function confirmDialog(title, msg, opts = {}) {
    return new Promise((resolve) => {
      if ($('gpnConfirmBackdrop')) $('gpnConfirmBackdrop').remove();
      const bd = document.createElement('div');
      bd.id = 'gpnConfirmBackdrop';
      bd.className = 'gpn-modal-backdrop gpn-confirm-backdrop is-centered-zoom';
      const req = opts.requireText ? String(opts.requireText) : '';
      const bCls = opts.danger ? 'gpn-btn-danger' : 'gpn-btn-primary';

      bd.innerHTML =
        '<div class="gpn-modal gpn-modal-sm" role="alertdialog" aria-modal="true">' +
          '<div class="gpn-modal-head">' +
            `<h3 class="gpn-card-title">${esc(title || 'Confirm Action')}</h3>` +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="gpnConfClose" aria-label="Close">✕</button>' +
          '</div>' +
          '<div class="gpn-modal-body">' +
            `<p class="gpn-mt-0 gpn-mb">${esc(msg || 'Are you sure?')}</p>` +
            (req
              ? `<div class="gpn-field gpn-mt"><label for="gpnConfInput">Type <strong>${esc(req)}</strong> to confirm:</label><input class="gpn-input" id="gpnConfInput" autocomplete="off" placeholder="${esc(req)}"></div>`
              : '') +
          '</div>' +
          '<div class="gpn-modal-foot">' +
            `<button type="button" class="gpn-btn gpn-btn-sm" id="gpnConfCancel">${esc(opts.cancelText || 'Cancel')}</button>` +
            `<button type="button" class="gpn-btn ${bCls} gpn-btn-sm" id="gpnConfOk"${req ? ' disabled' : ''}>${esc(opts.okText || 'Confirm')}</button>` +
          '</div>' +
        '</div>';

      document.body.appendChild(bd);
      syncBodyScrollLock();

      const ok = $('gpnConfOk');
      const inp = $('gpnConfInput');
      if (inp && req) {
        inp.addEventListener('input', () => { ok.disabled = inp.value.trim() !== req; });
        setTimeout(() => inp.focus(), 40);
      }

      const done = (val) => {
        bd.remove();
        syncBodyScrollLock();
        resolve(val);
      };

      $('gpnConfClose').addEventListener('click', () => done(false));
      $('gpnConfCancel').addEventListener('click', () => done(false));
      ok.addEventListener('click', () => done(true));
      bd.addEventListener('click', (e) => { if (e.target === bd) done(false); });
    });
  }

  /* ==========================================================================
   * 04. IN-PAGE POLICY & PUBLIC PAGE POPUP MODALS (CLOSE + TOP-RIGHT X ONLY)
   * ========================================================================== */
  const _policyCache = {};

  const CHANNEL_ALIAS_MAP = {
    'about': 'about',
    'courses': 'courses',
    'fees': 'fees',
    'exam-rules': 'exam-rules',
    'refunds': 'refunds',
    'privacy': 'privacy',
    'disclaimer': 'disclaimer',
    'contact': 'contact',
    'locate': 'locate',
    'online-channels': 'online-channels',
    'online-presence': 'online-channels',
    'channels': 'online-channels'
  };

  const CHANNEL_FALLBACK_META = {
    'about': { label: 'About Guided Path Noida', labelHi: 'गाइडेड पाथ नोएडा के बारे में', file: 'digital/about.html' },
    'courses': { label: 'Courses & Fee Structure', labelHi: 'कोर्स और फीस विवरण', file: 'digital/courses.html' },
    'fees': { label: 'Fee Payment Guide', labelHi: 'फीस भुगतान गाइड', file: 'digital/fees.html' },
    'exam-rules': { label: 'Online Exam Rules', labelHi: 'ऑनलाइन परीक्षा नियम', file: 'digital/exam-rules.html' },
    'refunds': { label: 'Refund & Cancellation Policy', labelHi: 'रिफंड और रद्दीकरण नीति', file: 'digital/refunds.html' },
    'privacy': { label: 'Privacy Policy', labelHi: 'गोपनीयता नीति', file: 'digital/privacy.html' },
    'disclaimer': { label: 'Disclaimer', labelHi: 'अस्वीकरण', file: 'digital/disclaimer.html' },
    'contact': { label: 'Contact Us', labelHi: 'संपर्क करें', file: 'digital/contact.html' },
    'locate': { label: 'Locate Us', labelHi: 'लोकेशन और पता', file: 'digital/locate.html' },
    'online-channels': { label: 'Online Channels', labelHi: 'ऑनलाइन चैनल', file: 'digital/online-presence.html' }
  };

  function contextualPolicyLinks(keys) {
    const hi = getLang() === 'hi';
    const items = (Array.isArray(keys) ? keys : ['privacy', 'refunds']).map((k) => {
      const nk = CHANNEL_ALIAS_MAP[String(k || '').trim().toLowerCase()] || k;
      const p = PMAP[nk] || CHANNEL_FALLBACK_META[nk];
      return p
        ? `<a href="${esc(resolvePage(p.hash || ('digital/#' + nk)))}" data-gpn-policy="${esc(nk)}">${esc(hi ? (p.labelHi || p.label) : p.label)}</a>`
        : '';
    }).filter(Boolean);
    return '<div class="gpn-policy-inline">' + items.join('<span>•</span>') + '</div>';
  }

  function syncInlineOfficeHoursText(root) {
    if (!root) return;
    hydrateOfficeHours(root);

    const liveEn = getOfficeHours('en');
    const liveHi = getOfficeHours('hi');
    const enParts = formatOfficeHoursParts(liveEn, 'en');
    const hiParts = formatOfficeHoursParts(liveHi, 'hi');

    /* Update any static 2-item Office Hours arrow lists inside digital/*.html */
    root.querySelectorAll('ul.gpn-arrow-list').forEach((ul) => {
      if (ul.hasAttribute('data-gpn-office-hours')) return;
      const txt = String(ul.textContent || '');
      const isEnOh = /Mon[–\-]Sat:/i.test(txt) && /Sun(?:day)?:/i.test(txt) && ul.children.length <= 3;
      const isHiOh = /सोम[–\-]शनि:/i.test(txt) && /रवि(?:वार)?:/i.test(txt) && ul.children.length <= 3;
      if (isEnOh && enParts.length) {
        ul.innerHTML = enParts.map((p) => {
          const idx = p.indexOf(':');
          return idx > 0
            ? `<li><strong>${esc(p.slice(0, idx + 1))}</strong> ${esc(p.slice(idx + 1).trim())}</li>`
            : `<li>${esc(p)}</li>`;
        }).join('');
      } else if (isHiOh && hiParts.length) {
        ul.innerHTML = hiParts.map((p) => {
          const idx = p.indexOf(':');
          return idx > 0
            ? `<li><strong>${esc(p.slice(0, idx + 1))}</strong> ${esc(p.slice(idx + 1).trim())}</li>`
            : `<li>${esc(p)}</li>`;
        }).join('');
      }
    });
  }

  function wirePopupContactForm(scope) {
    if (!scope) return;
    const form = scope.querySelector('#gpnContactForm, form[data-gpn-contact-form]');
    if (!form || form.dataset.gpnWired === '1') return;
    form.dataset.gpnWired = '1';

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const apiFn = global.GPN && global.GPN.api;
      if (typeof apiFn !== 'function') {
        toast('Connection is still loading. Please try again.', 'warn');
        return;
      }

      const pick = (sel) => {
        const el = form.querySelector(sel);
        return el ? String(el.value || '').trim() : '';
      };

      const name = pick('#cntName, [name="name"], [name="senderName"]');
      const phone = pick('#cntPhone, [name="phone"], [name="senderPhone"]');
      const email = pick('#cntEmail, [name="email"], [name="senderEmail"]');
      const department = pick('#cntDept, [name="department"], [name="departmentEmail"]');
      const subject = pick('#cntSubject, [name="subject"]');
      const message = pick('#cntMsg, #cntMessage, [name="message"]');
      const statusBox = form.querySelector('#cntStatus, #cntFeedback, .gpn-form-status');
      const submitBtn = form.querySelector('#btnCntSubmit, button[type="submit"]');

      if (!name || (!phone && !email) || !message) {
        const errText = 'Please enter your name, a mobile number or email, and your message.';
        if (statusBox) statusBox.innerHTML = `<div class="gpn-alert gpn-alert-err">${esc(errText)}</div>`;
        toast(errText, 'warn');
        return;
      }

      const origLabel = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }

      const res = await apiFn('public.contact.submit', {
        name,
        senderName: name,
        phone,
        senderPhone: phone,
        email,
        senderEmail: email,
        department,
        departmentEmail: department,
        subject,
        message
      }, { silentAuthRedirect: true });

      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origLabel;
      }

      if (res && res.ok) {
        const okMsg = (res.data && res.data.message) || 'Your enquiry has been sent to Guided Path Noida.';
        if (statusBox) statusBox.innerHTML = `<div class="gpn-alert gpn-alert-ok">${esc(okMsg)}</div>`;
        toast(okMsg, 'ok');
        form.reset();
      } else {
        const errMsg = (res && res.error) || 'Could not send enquiry right now. Please try again.';
        if (statusBox) statusBox.innerHTML = `<div class="gpn-alert gpn-alert-err">${esc(errMsg)}</div>`;
        toast(errMsg, 'err');
      }
    });
  }

  async function openPolicyModal(channelKey) {
    closeOpenDrawerIfAny();
    const rk = String(channelKey || 'privacy').trim().toLowerCase().replace(/^#/, '');
    const key = CHANNEL_ALIAS_MAP[rk] || (PMAP[rk] ? rk : 'privacy');
    const entry = PMAP[key] || CHANNEL_FALLBACK_META[key] || {
      label: 'Policy & Guide',
      labelHi: 'नीति एवं गाइड',
      hash: 'digital/#' + key,
      file: 'digital/' + key + '.html'
    };
    const hi = getLang() === 'hi';
    const title = hi ? (entry.labelHi || entry.label) : entry.label;
    const fp = entry.file || `digital/${key === 'online-channels' ? 'online-presence' : key}.html`;
    const ver = String(MAN.APP_VERSION || U.VERSION || '2026.6.0');

    openModal(
      title,
      `<div class="gpn-center gpn-muted">${hi ? 'जानकारी लोड हो रही है...' : 'Loading guide...'}</div>`,
      {
        size: 'lg',
        centeredZoom: true,
        footerHtml:
          `<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" onclick="GPN.ui.closeModal()">${hi ? 'बंद करें' : 'Close'}</button>`
      }
    );

    const bodyEl = $('gpnModalBody');
    if (!bodyEl) return;

    try {
      let clean = _policyCache[fp];
      if (!clean) {
        const resp = await fetch(resolveAsset(fp) + '?v=' + encodeURIComponent(ver));
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        const doc = new DOMParser().parseFromString(await resp.text(), 'text/html');
        const root = doc.querySelector('#gpnDigitalContent, main.gpn-digital-article, main, .dh-article, .gpn-main, .gpn-container, article') || doc.body;
        root.querySelectorAll(
          'script,style,header,footer,nav,.gpn-topbar-wrap,.gpn-topbar,.gpn-install-tray,' +
          '.gpn-back-bar,.gpn-standalone-backbar,.dh-back-row,.dh-stage-head,.dh-stage-actions,.dh-stage-foot'
        ).forEach((n) => n.remove());

        /* Strip any stray Back-to-Hub / View-on-Website standalone header links */
        root.querySelectorAll('a[data-i18n="back_hub"], a[data-i18n="back_home"]').forEach((a) => {
          const parent = a.parentElement;
          a.remove();
          if (parent && parent.children.length === 0 && !String(parent.textContent || '').trim()) {
            parent.remove();
          }
        });

        clean = _policyCache[fp] = root.innerHTML;
      }
      bodyEl.innerHTML = `<div class="gpn-policy-modal-content">${clean}</div>`;
      hydrateAssets(bodyEl);
      applyI18n(bodyEl);
      syncInlineOfficeHoursText(bodyEl);
      sweepBrokenImages(bodyEl);
      wirePopupContactForm(bodyEl);
      if (global.GPN && global.GPN.hydrateDynamicSocials) global.GPN.hydrateDynamicSocials(bodyEl);
    } catch (err) {
      bodyEl.innerHTML = `<div class="gpn-alert gpn-alert-warn">${hi ? 'यह गाइड अभी लोड नहीं हो सका। कृपया बंद करके पुनः प्रयास करें।' : 'Could not load this guide right now. Please close and try again.'}</div>`;
    }
  }

  function buildEmbedPopupUrl(rawHref) {
    try {
      const parsed = new URL(rawHref, global.location.href);
      parsed.searchParams.set('embed', '1');
      return parsed.pathname + parsed.search + parsed.hash;
    } catch (e) {
      const parts = String(rawHref || '').split('#');
      const base = parts[0];
      const hash = parts[1] ? ('#' + parts[1]) : '';
      const sep = base.indexOf('?') >= 0 ? '&' : '?';
      return base + (/[?&]embed=1(?:&|$)/.test(base) ? '' : (sep + 'embed=1')) + hash;
    }
  }

  function openPagePopupModal(url, title) {
    closeOpenDrawerIfAny();
    const hi = getLang() === 'hi';
    const embedSrc = buildEmbedPopupUrl(url);
    const label = String(title || (hi ? 'जानकारी' : 'Preview')).trim();

    openModal(
      label,
      `<div class="gpn-popup-frame-wrap">` +
        `<iframe class="gpn-popup-frame" src="${esc(embedSrc)}" title="${esc(label)}" width="100%" height="540" frameborder="0" loading="eager"></iframe>` +
      '</div>',
      {
        size: 'lg',
        centeredZoom: true,
        footerHtml:
          `<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" onclick="GPN.ui.closeModal()">${hi ? 'बंद करें' : 'Close'}</button>`
      }
    );
  }

  const helpIcon = (k) => (
    `<button type="button" class="gpn-help-btn gpn-no-print" data-gpn-help="${esc(k)}" aria-label="Quick Help" title="Quick Help">!</button>`
  );

  let _activeHelp = null;

  function applyLiveOfficeHoursToHelpItems(items, hi) {
    const liveEn = getOfficeHours('en');
    const liveHi = getOfficeHours('hi');
    return items.map((line) => {
      let s = String(line || '');
      if (liveEn && liveEn !== DEFAULT_OH_EN) {
        s = s.split(DEFAULT_OH_EN).join(esc(liveEn));
      }
      if (liveHi && liveHi !== DEFAULT_OH_HI) {
        s = s.split(DEFAULT_OH_HI).join(esc(liveHi));
      }
      return s;
    });
  }

  function openHelp(tk) {
    closeOpenDrawerIfAny();
    _activeHelp = tk || 'home';
    const topics = buildHelp();
    const topic = topics[_activeHelp] || topics.home || { titleEn: 'Quick Help', en: [] };
    const hi = getLang() === 'hi';
    const title = hi ? (topic.titleHi || topic.titleEn) : topic.titleEn;
    const rawItems = hi ? (topic.hi || topic.en || []) : (topic.en || []);
    const items = applyLiveOfficeHoursToHelpItems(rawItems, hi);

    const links = ['about', 'courses', 'contact', 'locate'].map((k) => {
      const lbl = hi ? ((PMAP[k] && PMAP[k].labelHi) || k) : ((PMAP[k] && PMAP[k].label) || k);
      return `<a href="${esc(resolvePage('digital/#' + k))}" data-gpn-policy="${k}">${esc(lbl)}</a>`;
    }).join('<span>•</span>');

    const html =
      `<ul class="gpn-arrow-list gpn-text-sm">${items.map((l) => `<li>${l}</li>`).join('')}</ul>` +
      '<div class="gpn-policy-inline gpn-policy-inline-sep gpn-mt">' +
        `${links}<span>•</span>` +
        `<a href="${esc(URLS.WEBSITE)}" target="_blank" rel="noopener noreferrer">${esc(URLS.WEBSITE_LABEL)}</a>` +
      '</div>';

    const bd = openModal(title, html, {
      titleHtml: r2Icon(URLS.NAV_HELP, 'nav-help', 'gpn-r2-ico-sm') + `<span>${esc(title)}</span>`,
      size: 'sm',
      centeredZoom: true,
      footerHtml: `<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" onclick="GPN.ui.closeModal()">${hi ? 'बंद करें' : 'Got It'}</button>`
    });
    if (bd) bd.dataset.gpnHelpModal = _activeHelp;
  }

  global.addEventListener('gpn:langchange', () => {
    const bd = $('gpnModalBackdrop');
    if (bd && bd.dataset.gpnHelpModal) openHelp(bd.dataset.gpnHelpModal);
  });

  global.addEventListener('gpn:officehours', () => {
    const bd = $('gpnModalBackdrop');
    if (bd && bd.dataset.gpnHelpModal) openHelp(bd.dataset.gpnHelpModal);
    else if (bd) syncInlineOfficeHoursText(bd);
  });

  /* ==========================================================================
   * 05. DASHBOARD IN-APP POPUP INTERCEPTOR (ZERO SESSION-BREAKING TAB LEAKS)
   *     Catches internal public links on admin.html, portal.html, estore.html,
   *     and inside open modals — even when target="_blank" is set — while
   *     leaving external websites, WhatsApp, Maps, Calendar, and PDFs intact.
   * ========================================================================== */
  function getCurrentPageKey() {
    const attr = (document.body && document.body.getAttribute('data-gpn-page')) || '';
    if (attr) return attr.trim().toLowerCase();
    const p = String((global.location && global.location.pathname) || '').toLowerCase();
    if (/\/admin\.html$/i.test(p)) return 'admin';
    if (/\/portal\.html$/i.test(p)) return 'portal';
    if (/\/estore\.html$/i.test(p)) return 'estore';
    return '';
  }

  function resolveDashboardPopupTarget(anchor) {
    if (!anchor || anchor.hasAttribute('download') || anchor.getAttribute('data-gpn-no-popup') === '1') {
      return null;
    }

    const rawHref = String(anchor.getAttribute('href') || '').trim();
    if (!rawHref || rawHref.startsWith('#') || /^(mailto:|tel:|javascript:)/i.test(rawHref)) {
      return null;
    }

    let url;
    try {
      url = new URL(rawHref, global.location.href);
    } catch (e) {
      return null;
    }

    /* Leave all real external links (www.GuidedPathNoida.in, YouTube, WhatsApp, Maps, PDFs, etc.) untouched */
    if (url.origin !== global.location.origin) return null;

    const pageKey = getCurrentPageKey();
    const inDashboard = pageKey === 'admin' || pageKey === 'portal' || pageKey === 'estore';
    const inModal = Boolean(anchor.closest('#gpnModalBackdrop'));
    if (!inDashboard && !inModal) return null;

    const path = url.pathname.toLowerCase();
    const hashKey = String(url.hash || '').replace(/^#/, '').trim().toLowerCase();

    /* Digital Info & Policy Hub channels -> open clean in-page policy modal */
    const digSub = path.match(/\/digital\/([a-z0-9_-]+)\.html$/i);
    if (digSub) {
      const slug = digSub[1];
      if (slug === 'index') {
        if (hashKey && CHANNEL_ALIAS_MAP[hashKey]) {
          return { mode: 'policy', channel: CHANNEL_ALIAS_MAP[hashKey] };
        }
        return { mode: 'iframe', url: url.href, title: 'GPN Info & Policy Hub' };
      }
      if (CHANNEL_ALIAS_MAP[slug]) {
        return { mode: 'policy', channel: CHANNEL_ALIAS_MAP[slug] };
      }
    }

    if (/\/digital\/?$/i.test(path)) {
      if (hashKey && CHANNEL_ALIAS_MAP[hashKey]) {
        return { mode: 'policy', channel: CHANNEL_ALIAS_MAP[hashKey] };
      }
      return { mode: 'iframe', url: url.href, title: 'GPN Info & Policy Hub' };
    }

    /* Public interactive pages -> open embedded zero-chrome popup modal */
    const PUBLIC_POPUP_TITLES = {
      'resources.html': 'Free Study Resources Hub',
      'schedule.html': 'Live Class Schedule',
      'leaderboard.html': 'Hall of Excellence',
      'admission.html': 'GPN Offline Admission Form'
    };

    const file = path.split('/').pop() || '';
    if (Object.prototype.hasOwnProperty.call(PUBLIC_POPUP_TITLES, file)) {
      return { mode: 'iframe', url: url.href, title: PUBLIC_POPUP_TITLES[file] };
    }

    /* E-Store from Admin Command Center -> open inside popup so Admin tab stays intact */
    if (file === 'estore.html' && pageKey === 'admin') {
      return { mode: 'iframe', url: url.href, title: 'GPN Study E-Store' };
    }

    return null;
  }

  /* ==========================================================================
   * 06. PASSWORD SUBMIT HELPER & DELEGATED CLICKS + ESCAPE KEY
   * ========================================================================== */
  function wirePasswordForm(fId, curId, newId, confId, errId, btnId, reload) {
    const f = $(fId);
    if (!f) return;
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = $(errId);
      const cEl = curId ? $(curId) : null;
      const nw = $(newId).value;
      const cf = $(confId).value;
      if (err) err.textContent = '';

      if (nw.length < 8) {
        if (err) err.textContent = 'New password must be at least 8 characters.';
        return;
      }
      if (nw !== cf) {
        if (err) err.textContent = 'Passwords do not match.';
        return;
      }

      const btn = $(btnId);
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Updating...';
      }

      const res = await global.GPN.api('auth.password.change', {
        currentPassword: cEl ? cEl.value : '',
        newPassword: nw
      });

      if (btn) {
        btn.disabled = false;
        btn.textContent = t('update_password', 'Update Password');
      }

      if (!res || !res.ok) {
        if (err) err.textContent = (res && res.error) || 'Could not update password.';
        return;
      }

      if (global.GPN_MODALS && typeof global.GPN_MODALS.applyFreshPasswordSession === 'function') {
        global.GPN_MODALS.applyFreshPasswordSession(res);
      } else if (global.GPN && global.GPN.auth) {
        const auth = global.GPN.auth;
        auth.setSession(
          (res.data && res.data.token) || auth.getToken(),
          Object.assign({}, auth.getUser() || {}, (res.data && res.data.user) || {}, {
            mustChangePassword: false,
            hasDirectPassword: true
          })
        );
      }

      closeModal(true);
      toast('Password updated successfully!', 'ok');
      if (reload) global.location.reload();
    });
  }

  document.addEventListener('click', (e) => {
    const tBtn = e.target.closest('[data-gpn-teacher]');
    if (tBtn) {
      e.preventDefault();
      e.stopPropagation();
      openTeacherPopover(tBtn.getAttribute('data-gpn-teacher'));
      return;
    }

    const pBtn = e.target.closest('[data-gpn-policy]');
    if (pBtn && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      openPolicyModal(pBtn.getAttribute('data-gpn-policy'));
      return;
    }

    const hBtn = e.target.closest('[data-gpn-help]');
    if (hBtn) {
      e.preventDefault();
      e.stopPropagation();
      openHelp(hBtn.getAttribute('data-gpn-help'));
      return;
    }

    const pwBtn = e.target.closest('[data-pw-toggle]');
    if (pwBtn) {
      const inp = $(pwBtn.getAttribute('data-pw-toggle'));
      if (inp) {
        const isP = inp.type === 'password';
        inp.type = isP ? 'text' : 'password';
        pwBtn.innerHTML = isP ? EYE_X : EYE_O;
      }
      return;
    }

    const repTrigger = e.target.closest('[data-gpn-report-trigger]');
    if (repTrigger) {
      e.preventDefault();
      e.stopPropagation();
      const ctx = repTrigger.getAttribute('data-gpn-report-trigger') || document.title;
      callModal('openReportErrorModal', ctx);
      return;
    }

    const anchor = e.target.closest('a[href]');
    if (anchor && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      const popupTarget = resolveDashboardPopupTarget(anchor);
      if (popupTarget) {
        e.preventDefault();
        e.stopPropagation();
        if (popupTarget.mode === 'policy') {
          openPolicyModal(popupTarget.channel);
        } else {
          openPagePopupModal(popupTarget.url, popupTarget.title);
        }
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if ($('gpnTeacherPopBackdrop')) {
      closeTeacherPopover();
      return;
    }
    const confCancel = $('gpnConfCancel');
    if (confCancel) {
      confCancel.click();
      return;
    }
    if ($('gpnModalBackdrop')) {
      closeModal(false);
    }
  });

  /* ==========================================================================
   * 07. FULL BACKWARDS-COMPATIBLE window.GPN_UI EXPORT
   * ========================================================================== */
  const callModal = (fn, a, b) => {
    if (global.GPN_MODALS && typeof global.GPN_MODALS[fn] === 'function') {
      return global.GPN_MODALS[fn](a, b);
    }
    if (global.GPN_SHELL && typeof global.GPN_SHELL[fn] === 'function') {
      return global.GPN_SHELL[fn](a, b);
    }
    return undefined;
  };

  const uiMethods = {
    esc,
    humanLabel: UT.humanLabel,
    formatINR: UT.formatINR,
    formatDateIST: UT.formatDateIST,
    todayISTStr: UT.todayISTStr,
    istToIsoDate: UT.istToIsoDate,
    isoToIstDate: UT.isoToIstDate,
    enhanceDateInput: UT.enhanceDateInput,
    initDatePickers,
    computeDailyRangeValue: UT.computeDailyRangeValue,
    resolveCounterValue: UT.resolveCounterValue,
    getOfficeHours,
    setOfficeHours,
    formatOfficeHoursParts,
    hydrateOfficeHours,
    isValidPhone10: UT.isValidPhone10,
    cleanPhone10: UT.cleanPhone10,
    classOptionsHtml: UT.classOptionsHtml,
    statusBadge: UT.statusBadge,
    sanitizeRichHtml: UT.sanitizeRichHtml,
    sanitizeFooterHtml: UT.sanitizeFooterHtml,
    toast,
    openModal,
    closeModal,
    openPolicyModal,
    openPagePopupModal,
    openTeacherPopover,
    closeTeacherPopover,
    confirm: confirmDialog,
    helpIcon,
    openHelp,
    pwFieldHtml: UT.pwFieldHtml,
    imgWithFallback,
    r2Icon,
    svgFallback: UT.svgFallback,
    sweepBrokenImages,
    contextualPolicyLinks,
    renderAppShell: (cfg) => (global.GPN_SHELL && global.GPN_SHELL.renderAppShell)
      ? global.GPN_SHELL.renderAppShell(cfg)
      : null,
    renderSvgTrendChart: UT.renderSvgTrendChart,
    printPureWhitePdf: UT.printPureWhitePdf,
    printHtml: UT.printPureWhitePdf,
    skeletonCards: (n) => (
      '<div class="gpn-grid gpn-grid-3">' +
      Array.from({ length: n || 3 }).map(() => '<div class="gpn-skeleton gpn-skeleton-card"></div>').join('') +
      '</div>'
    ),
    skeletonRows: (n) => (
      '<div>' +
      Array.from({ length: n || 4 }).map(() => '<div class="gpn-skeleton gpn-skeleton-line"></div>').join('') +
      '</div>'
    ),
    empty: (msg) => '<div class="gpn-center gpn-muted">' + esc(msg || 'No records found.') + '</div>',
    loading: (msg) => '<div class="gpn-center gpn-muted">' + esc(msg || 'Loading...') + '</div>'
  };

  global.GPN_UI = {
    isInSubfolder,
    resolveAsset,
    resolvePage,
    isEmbedMode,
    isHomePage,
    homeHref,
    parseISTDateMs: UT.parseISTDateMs,
    isWithinISTWindow: UT.isWithinISTWindow,
    getToastWrap,
    syncBodyScrollLock,
    initDatePickers,
    enhanceDateInput: UT.enhanceDateInput,
    getOfficeHours,
    setOfficeHours,
    hydrateOfficeHours,
    wirePasswordForm,
    openProfileModal: (o) => callModal('openProfileModal', o),
    openChangePasswordModal: (f, o) => callModal('openChangePasswordModal', f, o),
    openReportErrorModal: (p, tb) => callModal('openReportErrorModal', p, tb),
    ui: uiMethods
  };
})(window);
