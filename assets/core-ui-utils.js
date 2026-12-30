/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/assets/core-ui-utils.js
 * Role: Core UI Utilities — Formatters, IST Date Engine, Live Office Hours
 *       Helper (EN + HI), HTML Sanitizers, Broken-Image Fallbacks,
 *       Full-Scale Pure-White A4 PDF Printer, SVG Trend Chart with visible %
 *       value labels & unclipped X-axis dates, and IST Date Picker.
 * Exposes: window.GPN_UI_UTILS
 * ============================================================================ */

(function (global) {
  'use strict';

  const U = global.GPN_URLS || global.GPN_REGISTRY || {};
  const CLASSES = U.CLASSES || [];
  const MONTHS = U.MONTHS_SHORT || [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];
  const SVG_META = U.SVG_META || {};
  const HMAP = U.HUMAN_LABEL_MAP || {};
  const EYE_O = U.SVG_EYE_OPEN || '';
  const resolveAsset = U.resolveAsset || ((p) => String(p || ''));

  const DEFAULT_OFFICE_HOURS_EN = U.OFFICE_HOURS || 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM';
  const DEFAULT_OFFICE_HOURS_HI = U.OFFICE_HOURS_HI || 'सोम–शनि: सुबह 8:00 – रात 10:00 | रवि: सुबह 10:00 – रात 8:00';
  const OFFICE_HOURS_STORAGE_KEY = 'gpn_office_hours_v1';

  /* ==========================================================================
   * 01. TEXT, CURRENCY, PHONE & IST DATE FORMATTERS
   * ========================================================================== */
  const esc = (v) => String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const humanLabel = (raw) => {
    const s = String(raw || '').trim();
    if (!s) return '-';
    const u = s.toUpperCase();
    if (HMAP[u]) return HMAP[u];
    return (s.includes('_') || (s === u && s.length > 3))
      ? s.toLowerCase().replace(/_/g, ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase())
      : s;
  };

  const formatINR = (n) => {
    const num = Number(n || 0);
    return '₹' + (isNaN(num) ? '0' : num.toLocaleString('en-IN'));
  };

  const cleanPhone10 = (v) => {
    const d = String(v || '').replace(/\D/g, '');
    const c = (d.length === 12 && d.startsWith('91'))
      ? d.slice(2)
      : ((d.length === 11 && d.startsWith('0')) ? d.slice(1) : d);
    return /^[6-9]\d{9}$/.test(c) ? c : '';
  };

  const isValidPhone10 = (v) => Boolean(cleanPhone10(v));
  const toIst = (d) => new Date(d.getTime() + (330 + d.getTimezoneOffset()) * 60000);
  const pad2 = (n) => String(n).padStart(2, '0');
  const moIdx = (m) => MONTHS.findIndex((x) => x.toLowerCase() === String(m || '').toLowerCase());

  function formatDateIST(val) {
    if (!val) return '';
    const s = String(val).trim();
    if (/^\d{2}-[A-Za-z]{3}-\d{4}/.test(s)) return s.slice(0, 11);
    const d = (val instanceof Date) ? val : new Date(val);
    if (isNaN(d.getTime())) return s;
    const i = toIst(d);
    return `${pad2(i.getDate())}-${MONTHS[i.getMonth()]}-${i.getFullYear()}`;
  }

  const todayISTStr = () => formatDateIST(new Date());

  function istToIsoDate(val) {
    const s = String(val || '').trim();
    if (!s) return '';
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return iso[0];
    const m = s.match(/^(\d{1,2})[-\/\s]([A-Za-z]{3})[-\/\s](\d{4})$/);
    if (m) {
      const mi = moIdx(m[2]);
      if (mi >= 0) return `${m[3]}-${pad2(mi + 1)}-${pad2(parseInt(m[1], 10))}`;
    }
    const d = new Date(s);
    if (!isNaN(d.getTime())) {
      const i = toIst(d);
      return `${i.getFullYear()}-${pad2(i.getMonth() + 1)}-${pad2(i.getDate())}`;
    }
    return '';
  }

  function isoToIstDate(val) {
    const s = String(val || '').trim();
    if (!s) return '';
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) {
      const mo = parseInt(m[2], 10) - 1;
      if (mo >= 0 && mo < 12) return `${m[3]}-${MONTHS[mo]}-${m[1]}`;
    }
    return formatDateIST(s);
  }

  function parseISTDateMs(str) {
    const s = String(str || '').trim();
    if (!s) return NaN;
    const m = s.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
    if (m) {
      const mi = moIdx(m[2]);
      if (mi >= 0) return Date.UTC(parseInt(m[3], 10), mi, parseInt(m[1], 10));
    }
    const d = new Date(s);
    return isNaN(d.getTime()) ? NaN : d.getTime();
  }

  function isWithinISTWindow(startStr, endStr) {
    const now = parseISTDateMs(todayISTStr());
    if (startStr) {
      const s = parseISTDateMs(startStr);
      if (!isNaN(s) && now < s) return false;
    }
    if (endStr) {
      const e = parseISTDateMs(endStr);
      if (!isNaN(e) && now > e) return false;
    }
    return true;
  }

  function computeDailyRangeValue(cid, manualVal, istDate) {
    const raw = String(manualVal || '').trim();
    const m = raw.match(/^\s*([\d,]+)\s*[-–—]\s*([\d,]+)\s*(.*)$/);
    if (!m) return raw || '0';
    let a = parseInt(m[1].replace(/,/g, ''), 10);
    let b = parseInt(m[2].replace(/,/g, ''), 10);
    if (isNaN(a) || isNaN(b)) return raw || '0';
    if (b < a) {
      const tmp = a;
      a = b;
      b = tmp;
    }
    const seed = `${istDate || todayISTStr()}:${cid || ''}`;
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    const v = a + (h % ((b - a) + 1));
    return (v >= 1000 ? v.toLocaleString('en-IN') : String(v)) + String(m[3] || '').trim();
  }

  function resolveCounterValue(c) {
    if (!c) return '0';
    const mode = String(c.Mode || 'LIVE_AUTO').trim().toUpperCase();
    if (mode === 'DAILY_RANGE') {
      return computeDailyRangeValue(c.Counter_ID, c.Manual_Value || c.Value, todayISTStr());
    }
    if (mode === 'MANUAL' || mode === 'MANUAL_OVERRIDE') {
      return String(c.Manual_Value || c.Value || '0');
    }
    return String((c.Value !== undefined && c.Value !== '') ? c.Value : (c.Manual_Value || '0'));
  }

  /* ==========================================================================
   * 01B. LIVE ADMIN-EDITABLE OFFICE HOURS ENGINE (EN + HI)
   *      Reads live values from bootstrap / public bundle / settings cache
   *      and falls back seamlessly to permanent institutional timings.
   * ========================================================================== */
  let _officeHoursState = {
    en: DEFAULT_OFFICE_HOURS_EN,
    hi: DEFAULT_OFFICE_HOURS_HI
  };

  (function loadCachedOfficeHours() {
    try {
      const raw = localStorage.getItem(OFFICE_HOURS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (String(parsed.en || '').trim()) _officeHoursState.en = String(parsed.en).trim();
        if (String(parsed.hi || '').trim()) _officeHoursState.hi = String(parsed.hi).trim();
      }
    } catch (e) {}
  })();

  function extractOfficeHoursFromPayload(src) {
    if (!src || typeof src !== 'object') return null;
    const nested = (src.officeHours && typeof src.officeHours === 'object') ? src.officeHours : null;
    const settings = (src.settings && typeof src.settings === 'object') ? src.settings : null;

    const enCandidates = [
      src.officeHoursEn,
      src.OFFICE_HOURS_EN,
      typeof src.officeHours === 'string' ? src.officeHours : '',
      nested && (nested.en || nested.EN || nested.officeHoursEn),
      settings && (settings.OFFICE_HOURS_EN || settings.officeHoursEn)
    ];
    const hiCandidates = [
      src.officeHoursHi,
      src.OFFICE_HOURS_HI,
      nested && (nested.hi || nested.HI || nested.officeHoursHi),
      settings && (settings.OFFICE_HOURS_HI || settings.officeHoursHi)
    ];

    const enVal = enCandidates.map((x) => String(x || '').trim()).find(Boolean) || '';
    const hiVal = hiCandidates.map((x) => String(x || '').trim()).find(Boolean) || '';
    if (!enVal && !hiVal) return null;
    return { en: enVal, hi: hiVal };
  }

  function getActiveLangCode() {
    try {
      if (global.GPN_I18N && typeof global.GPN_I18N.getLang === 'function') {
        return global.GPN_I18N.getLang() === 'hi' ? 'hi' : 'en';
      }
    } catch (e) {}
    return 'en';
  }

  function getOfficeHours(lang) {
    const mode = String(lang || '').trim().toLowerCase();
    const en = _officeHoursState.en || DEFAULT_OFFICE_HOURS_EN;
    const hi = _officeHoursState.hi || DEFAULT_OFFICE_HOURS_HI;
    if (mode === 'both' || mode === 'all' || mode === 'object') {
      return { en, hi };
    }
    if (mode === 'hi') return hi;
    if (mode === 'en') return en;
    return getActiveLangCode() === 'hi' ? hi : en;
  }

  function formatOfficeHoursParts(rawStr, lang) {
    const str = String(rawStr || getOfficeHours(lang) || '').trim();
    if (!str) return [];
    return str.split(/\s*\|\s*|\r?\n/).map((part) => part.trim()).filter(Boolean);
  }

  function hydrateOfficeHours(root) {
    try {
      const scope = root || document;
      if (!scope || !scope.querySelectorAll) return;
      const nodes = scope.querySelectorAll('[data-gpn-office-hours]');
      const activeLang = getActiveLangCode();

      nodes.forEach((el) => {
        const attr = String(el.getAttribute('data-gpn-office-hours') || 'auto').trim().toLowerCase();
        const isList = attr === 'list' || attr === 'list-en' || attr === 'list-hi' || el.tagName === 'UL' || el.tagName === 'OL';
        const targetLang = (attr === 'hi' || attr === 'list-hi')
          ? 'hi'
          : ((attr === 'en' || attr === 'list-en') ? 'en' : activeLang);
        const text = getOfficeHours(targetLang);

        if (isList) {
          const parts = formatOfficeHoursParts(text, targetLang);
          el.innerHTML = parts.map((p) => `<li>${esc(p)}</li>`).join('');
        } else {
          el.textContent = text;
        }
      });
    } catch (e) {}
  }

  function setOfficeHours(enOrPayload, hiMaybe) {
    let nextEn = '';
    let nextHi = '';

    if (enOrPayload && typeof enOrPayload === 'object') {
      const extracted = extractOfficeHoursFromPayload(enOrPayload);
      if (!extracted) return { en: _officeHoursState.en, hi: _officeHoursState.hi };
      nextEn = extracted.en;
      nextHi = extracted.hi;
    } else {
      nextEn = String(enOrPayload || '').trim();
      nextHi = String(hiMaybe || '').trim();
    }

    let changed = false;
    if (nextEn && nextEn !== _officeHoursState.en) {
      _officeHoursState.en = nextEn;
      changed = true;
    }
    if (nextHi && nextHi !== _officeHoursState.hi) {
      _officeHoursState.hi = nextHi;
      changed = true;
    }

    try {
      if (global.GPN_URLS) {
        global.GPN_URLS.OFFICE_HOURS = _officeHoursState.en;
        global.GPN_URLS.OFFICE_HOURS_HI = _officeHoursState.hi;
      }
      if (global.GPN_REGISTRY) {
        global.GPN_REGISTRY.OFFICE_HOURS = _officeHoursState.en;
        global.GPN_REGISTRY.OFFICE_HOURS_HI = _officeHoursState.hi;
      }
      if (global.GPN) {
        global.GPN.OFFICE_HOURS = _officeHoursState.en;
        global.GPN.OFFICE_HOURS_HI = _officeHoursState.hi;
      }
    } catch (e) {}

    if (changed) {
      try {
        localStorage.setItem(OFFICE_HOURS_STORAGE_KEY, JSON.stringify(_officeHoursState));
      } catch (e) {}
      try {
        global.dispatchEvent(new CustomEvent('gpn:officehours', {
          detail: { en: _officeHoursState.en, hi: _officeHoursState.hi }
        }));
      } catch (e) {}
    }

    hydrateOfficeHours(document);
    return { en: _officeHoursState.en, hi: _officeHoursState.hi };
  }

  global.addEventListener('gpn:langchange', () => hydrateOfficeHours(document));
  global.addEventListener('gpn:bundleupdated', (ev) => {
    const b = ev && ev.detail && ev.detail.bundle;
    if (b) setOfficeHours(b);
  });

  /* ==========================================================================
   * 02. FORM HELPERS, STATUS BADGES & SAFE HTML SANITIZER
   * ========================================================================== */
  function classOptionsHtml(sel, opts = {}) {
    let h = opts.includeAll
      ? `<option value="ALL"${sel === 'ALL' || !sel ? ' selected' : ''}>${esc(opts.allLabel || 'All Classes')}</option>`
      : (opts.placeholder ? `<option value="">${esc(opts.placeholder)}</option>` : '');
    CLASSES.forEach((c) => {
      h += `<option value="${esc(c)}"${sel === c ? ' selected' : ''}>${esc(c)}</option>`;
    });
    if (opts.includeParentGeneral) {
      h += `<option value="Parent / General"${sel === 'Parent / General' ? ' selected' : ''}>Parent / General</option>`;
    }
    return h;
  }

  function statusBadge(st) {
    const s = String(st || '').toUpperCase();
    const cls = /^(PAID|ACTIVE|PRESENT|PUBLISHED|LIVE|OPEN|EVALUATED|SENT|COMPLETED|DELIVERED|APPROVED|FULFILLED|ISSUED_10|ENROLLED)$/.test(s)
      ? 'gpn-badge-ok'
      : /^(UNPAID|PENDING|PENDING_APPROVAL|LATE|DRAFT|IN_PROGRESS|PENDING_EVAL|PENDING_EVALUATION|SUBMITTED|DISPATCHED|HOLD|FROZEN|ISSUED_5|ARCHIVED)$/.test(s)
        ? 'gpn-badge-warn'
        : /^(OVERDUE|ABSENT|INACTIVE|FAILED|EXPIRED|REVERSED|CLOSED|REJECTED|SPAM|CANCELLED|AUTO_INACTIVE_90D_NO_TEST)$/.test(s)
          ? 'gpn-badge-err'
          : 'gpn-badge-info';
    return `<span class="gpn-badge ${cls}">${esc(humanLabel(st))}</span>`;
  }

  function sanitizeHtml(raw, tags, cssSet, mailto) {
    const str = String(raw || '').trim();
    if (!str) return '';
    if (!/<[a-z][\s\S]*>/i.test(str)) return esc(str).replace(/\n/g, '<br>');
    try {
      const doc = new DOMParser().parseFromString('<div>' + str + '</div>', 'text/html');
      const blocked = new Set([
        'SCRIPT', 'IFRAME', 'SVG', 'STYLE', 'OBJECT', 'EMBED',
        'FORM', 'INPUT', 'BUTTON', 'TEXTAREA', 'META', 'LINK'
      ]);
      const walk = (node) => {
        Array.from(node.childNodes).forEach((ch) => {
          if (ch.nodeType === 3) return;
          if (ch.nodeType !== 1) {
            ch.remove();
            return;
          }
          const tg = ch.tagName.toUpperCase();
          if (!tags.has(tg)) {
            if (blocked.has(tg)) {
              ch.remove();
            } else {
              while (ch.firstChild) node.insertBefore(ch.firstChild, ch);
              ch.remove();
            }
            return;
          }
          Array.from(ch.attributes).forEach((a) => {
            const nm = a.name.toLowerCase();
            const val = String(a.value || '').trim();
            if (nm.startsWith('on')) {
              ch.removeAttribute(a.name);
              return;
            }
            if (nm === 'class') {
              const ok = val.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim();
              if (ok) ch.setAttribute('class', ok);
              else ch.removeAttribute('class');
              return;
            }
            if (nm === 'href' && tg === 'A') {
              if (/^https:\/\//i.test(val)) {
                ch.setAttribute('target', '_blank');
                ch.setAttribute('rel', 'noopener noreferrer');
              } else if (!(mailto && /^mailto:/i.test(val))) {
                ch.removeAttribute('href');
              }
              return;
            }
            if (nm === 'title' && tg === 'A') return;
            if (nm === 'src' && tg === 'IMG') {
              if (!/^https:\/\//i.test(val)) {
                ch.remove();
              } else {
                ch.setAttribute('loading', 'lazy');
                ch.setAttribute('decoding', 'async');
              }
              return;
            }
            if ((nm === 'alt' || nm === 'width' || nm === 'height') && tg === 'IMG') {
              if ((nm === 'width' || nm === 'height') && !/^\d+$/.test(val)) {
                ch.removeAttribute(a.name);
              }
              return;
            }
            if (nm === 'style') {
              const okCss = val.split(';').map((decl) => {
                const idx = decl.indexOf(':');
                if (idx < 0) return '';
                const prop = decl.slice(0, idx).trim().toLowerCase();
                const pv = decl.slice(idx + 1).trim();
                return cssSet.has(prop) && !/url\s*\(|expression\s*\(|javascript:|data:/i.test(pv)
                  ? prop + ':' + pv
                  : '';
              }).filter(Boolean);
              if (okCss.length) ch.setAttribute('style', okCss.join(';'));
              else ch.removeAttribute('style');
              return;
            }
            ch.removeAttribute(a.name);
          });
          if (ch.parentNode) walk(ch);
        });
      };
      const root = doc.body.firstChild;
      walk(root);
      return root.innerHTML;
    } catch (e) {
      return esc(str);
    }
  }

  const BASE_TAGS = new Set([
    'DIV', 'SPAN', 'P', 'BR', 'B', 'STRONG',
    'I', 'EM', 'U', 'UL', 'OL', 'LI', 'A', 'IMG'
  ]);
  const BASE_CSS = new Set([
    'color', 'background', 'background-color', 'font-weight', 'font-size',
    'padding', 'margin', 'border', 'border-radius', 'text-align', 'max-width'
  ]);
  const sanitizeRichHtml = (h) => sanitizeHtml(h, BASE_TAGS, BASE_CSS, false);
  const sanitizeFooterHtml = (h) => sanitizeHtml(
    h,
    new Set([...BASE_TAGS, 'HR']),
    new Set([
      ...BASE_CSS, 'display', 'flex', 'flex-wrap', 'justify-content',
      'align-items', 'gap', 'width', 'height', 'object-fit'
    ]),
    true
  );

  function pwFieldHtml(id, lbl, ph, opts = {}) {
    return (
      `<div class="gpn-field${opts.mt ? ' gpn-mt' : ''}">` +
        `<label for="${esc(id)}">${esc(lbl)}</label>` +
        '<div class="gpn-pw-wrap">' +
          `<input class="gpn-input" type="password" id="${esc(id)}"` +
            (ph ? ` placeholder="${esc(ph)}"` : '') +
            (opts.required !== false ? ' required' : '') +
            (opts.minlength ? ` minlength="${esc(opts.minlength)}"` : '') +
            (opts.autocomplete ? ` autocomplete="${esc(opts.autocomplete)}"` : '') +
          '>' +
          `<button type="button" class="gpn-pw-toggle" data-pw-toggle="${esc(id)}" aria-label="Show or hide password">${EYE_O}</button>` +
        '</div>' +
      '</div>'
    );
  }

  /* ==========================================================================
   * 03. SVG FALLBACKS & BROKEN-IMAGE RECOVERY
   * ========================================================================== */
  function svgFallback(key) {
    const raw = String(key || 'logo').split('?')[0].toLowerCase().replace(/^.*\/|\.[^.]+$/g, '');
    if (raw === 'instal' || raw === 'nav-install') {
      return 'data:image/svg+xml;utf8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">' +
          '<rect x="4" y="4" width="88" height="88" rx="18" fill="#0B2342" stroke="#38BDF8" stroke-width="3.5"/>' +
          '<path d="M48 22v34M33 43l15 15 15-15M26 68h44" fill="none" stroke="#67E8F9" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>'
      );
    }
    const m = SVG_META[raw] || SVG_META.logo || { bg: '#0A192F', fg: '#FBBF24', label: 'GPN' };
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">` +
        `<rect width="96" height="96" rx="8" fill="${m.bg}"/>` +
        `<rect x="3" y="3" width="90" height="90" rx="6" fill="none" stroke="#38BDF8" stroke-opacity="0.72" stroke-width="2.5"/>` +
        `<text x="48" y="57" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="800" font-size="25" fill="${m.fg}">${m.label}</text>` +
      '</svg>'
    );
  }

  function applyImageFallback(img) {
    if (!img || img.tagName !== 'IMG' || img.dataset.gpnFbApplied === '1') return;
    img.dataset.gpnFbApplied = '1';
    img.onerror = null;
    img.src = svgFallback(img.dataset.fallbackKey || img.getAttribute('src') || img.getAttribute('alt') || 'logo');
  }

  function sweepBrokenImages(root) {
    try {
      (root || document).querySelectorAll('img').forEach((img) => {
        if (img.dataset.gpnFbApplied === '1') return;
        const s = String(img.getAttribute('src') || '').trim();
        if (!s || (img.complete && img.naturalWidth === 0)) applyImageFallback(img);
      });
    } catch (e) {}
  }

  global.addEventListener('error', (e) => {
    if (e.target && e.target.tagName === 'IMG' && e.target.dataset.gpnFbApplied !== '1') {
      applyImageFallback(e.target);
    }
  }, true);

  function imgWithFallback(src, fbKey, alt, cls, extra) {
    const k = String(fbKey || src || 'logo');
    const fb = svgFallback(k);
    return (
      `<img src="${esc(src ? resolveAsset(src) : fb)}" alt="${esc(alt || '')}"` +
      (cls ? ` class="${esc(cls)}"` : '') +
      ` data-fallback-key="${esc(k)}" loading="lazy" decoding="async"` +
      (extra ? ' ' + extra : '') +
      ` onerror="this.onerror=null;this.dataset.gpnFbApplied='1';this.src='${fb}'">`
    );
  }

  const r2Icon = (url, fbKey, sz, alt) => (
    imgWithFallback(url, fbKey || 'logo', alt || '', 'gpn-r2-ico ' + (sz || 'gpn-r2-ico-sm'))
  );

  /* ==========================================================================
   * 04. FULL-SCALE PURE-WHITE A4 PDF ENGINE & OFFLINE TREND GRAPH
   *     - Eliminates 25% corner print shrink on mobile/tablet/desktop
   *     - Renders visible % value labels above every plotted point
   *     - Eliminates clipped X-axis dates across both Portal & Report Card
   * ========================================================================== */
  function printPureWhitePdf(title, bodyHtml, opts = {}) {
    const win = global.open('', '_blank');
    if (!win) {
      if (global.GPN_UI && global.GPN_UI.ui && global.GPN_UI.ui.toast) {
        global.GPN_UI.ui.toast('Please allow popups in your browser to print or save as PDF.', 'warn');
      }
      return;
    }

    const printCss =
      "@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap');" +
      "@page{size:A4 portrait;margin:12mm}" +
      "*{box-sizing:border-box}" +
      "html,body{width:100%;min-width:100%;margin:0;padding:0;background:#FFF!important;color:#111827;font-family:'Segoe UI',Roboto,'Noto Sans Devanagari',Arial,sans-serif;font-size:13.5px;line-height:1.5;-webkit-text-size-adjust:100%;text-size-adjust:100%;print-color-adjust:exact;-webkit-print-color-adjust:exact}" +
      ".wrap{width:100%;max-width:820px;margin:0 auto;padding:18px 20px 28px;background:#FFF}" +
      "h1,h2,h3,h4{color:#0A192F;margin:0 0 8px;font-weight:800}" +
      "a{color:#0A192F}" +
      "img{max-width:100%;height:auto}" +
      ".hdr{display:flex;align-items:center;justify-content:space-between;gap:14px;border-bottom:2px solid #0A192F;padding-bottom:10px;margin-bottom:14px}" +
      ".hdr-left{display:flex;align-items:center;gap:12px}" +
      ".hdr img{width:54px;height:54px;border-radius:50%;border:2px solid #0A192F;object-fit:cover;flex-shrink:0}" +
      ".box{border:1px solid #CBD5E1;border-radius:4px;padding:10px 12px;margin-bottom:12px;background:#FFF;break-inside:avoid;page-break-inside:avoid}" +
      ".meta{font-size:11.5px;color:#334155}" +
      "table{width:100%;border-collapse:collapse;margin:10px 0;font-size:12.5px;background:#FFF}" +
      "th,td{border:1px solid #CBD5E1;padding:7px 9px;text-align:left;background:#FFF;color:#111827;vertical-align:top}" +
      "thead th{background:#FFF!important;color:#0A192F!important;font-weight:800;border-bottom:2px solid #0A192F!important}" +
      ".gpn-chart-wrap{width:100%;overflow:visible}" +
      ".gpn-chart-svg{width:100%;height:auto;display:block;overflow:visible}" +
      ".gpn-chart-legend{display:flex;gap:14px;justify-content:center;font-size:11.5px;color:#111827;margin-top:4px}" +
      ".gpn-chart-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:4px;vertical-align:middle}" +
      ".gpn-chart-dot-minor{background:#0369A1}" +
      ".gpn-chart-dot-major{background:#B45309}" +
      ".no-print{position:sticky;top:0;z-index:10;display:flex;justify-content:flex-end;align-items:center;gap:8px;padding:10px 16px;border-bottom:1px solid #E2E8F0;background:#F8FAFC}" +
      ".pbtn{padding:8px 16px;border-radius:4px;border:1px solid #0A192F;background:#FFF;color:#0A192F;font-weight:700;cursor:pointer;font-size:13px}" +
      ".pbtn-main{background:#0A192F;color:#FFF}" +
      "@media print{" +
        "html,body{width:100%!important;min-width:0!important;zoom:1!important;transform:none!important;font-size:12.5px!important;background:#FFF!important}" +
        ".no-print{display:none!important}" +
        ".wrap{width:100%!important;max-width:100%!important;margin:0!important;padding:0!important}" +
      "}";

    win.document.open();
    win.document.write(
      '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=2">' +
      `<title>${esc(title || 'Guided Path Noida Document')}</title>` +
      `<style>${printCss}${opts.extraCss || ''}</style></head><body>` +
      '<div class="no-print">' +
        '<button type="button" class="pbtn pbtn-main" onclick="window.print()">Print / Save as PDF</button>' +
        '<button type="button" class="pbtn" onclick="window.close()">✕ Close</button>' +
      '</div>' +
      `<div class="wrap">${bodyHtml}</div>` +
      '</body></html>'
    );
    win.document.close();
    try { win.focus(); } catch (e) {}
  }

  function fmtChartX(raw, showFullYear) {
    const s = String(raw || '').trim();
    if (!s) return '';

    const iso = s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (iso) {
      const mo = parseInt(iso[2], 10) - 1;
      if (mo >= 0 && mo < 12) {
        return showFullYear
          ? `${iso[3]}-${MONTHS[mo]}-${iso[1]}`
          : `${iso[3]}-${MONTHS[mo]}`;
      }
    }

    const ist = s.match(/(\d{1,2})[-\/\s]([A-Za-z]{3})(?:[-\/\s](\d{4}))?/);
    if (ist) {
      const mon = ist[2][0].toUpperCase() + ist[2].slice(1, 3).toLowerCase();
      const day = pad2(parseInt(ist[1], 10));
      return (showFullYear && ist[3]) ? `${day}-${mon}-${ist[3]}` : `${day}-${mon}`;
    }

    return s.length > 14 ? (s.slice(0, 13) + '…') : s;
  }

  function formatPctLabel(val) {
    const n = Math.max(0, Math.min(100, Number(val) || 0));
    const rounded = Math.round(n * 10) / 10;
    return (Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)) + '%';
  }

  function renderSvgTrendChart(points, opts = {}) {
    const data = Array.isArray(points) ? points : [];
    if (!data.length) {
      return '<div class="gpn-center gpn-muted">No test scores available yet for trend graph.</div>';
    }

    const pm = Boolean(opts.printMode);
    const W = 580;
    const H = 224;
    const padL = 46;
    const padR = 34;
    const padT = 32;
    const padB = 40;
    const pW = W - padL - padR;
    const pH = H - padT - padB;

    const aC = pm ? '#475569' : '#94A3B8';
    const gC = pm ? '#E2E8F0' : 'rgba(56,189,248,0.16)';
    const tC = pm ? '#111827' : '#CBD5E1';
    const haloC = pm ? '#FFFFFF' : '#0A192F';
    const minC = pm ? '#0369A1' : '#38BDF8';
    const minLblC = pm ? '#0369A1' : '#7DD3FC';
    const majC = pm ? '#B45309' : '#FBBF24';

    const xAt = (i) => padL + (data.length === 1 ? pW / 2 : (i / (data.length - 1)) * pW);
    const yAt = (p) => padT + pH - (Math.max(0, Math.min(100, Number(p) || 0)) / 100) * pH;

    let grid = '';
    let singleGuide = '';
    let dots = '';
    let valLbls = '';
    let xLbls = '';
    let lastXLabelPos = -999;
    let prevValX = -999;
    let prevValY = -999;

    [0, 25, 50, 75, 100].forEach((v) => {
      const y = yAt(v).toFixed(1);
      grid +=
        `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${gC}" stroke-width="1"/>` +
        `<text x="${padL - 8}" y="${Number(y) + 3.5}" text-anchor="end" font-size="10" fill="${aC}">${v}%</text>`;
    });

    const showFullYear = data.length <= 4;
    const majPts = [];
    const lastX = xAt(data.length - 1);
    const minXGap = showFullYear ? 86 : 62;

    if (data.length === 1) {
      const sy = yAt(data[0].pct).toFixed(1);
      const isSingleMaj = String(data[0].type || '').toUpperCase() === 'MAJOR';
      singleGuide = `<line x1="${padL}" y1="${sy}" x2="${W - padR}" y2="${sy}" stroke="${isSingleMaj ? majC : minC}" stroke-opacity="0.32" stroke-width="1.5" stroke-dasharray="4,4"/>`;
    }

    data.forEach((pt, idx) => {
      const x = xAt(idx);
      const y = yAt(pt.pct);
      const isMaj = String(pt.type || '').toUpperCase() === 'MAJOR';
      if (isMaj) majPts.push(`${x.toFixed(1)},${y.toFixed(1)}`);

      const pctTxt = formatPctLabel(pt.pct);
      const lbl = fmtChartX(pt.date || pt.label || ('T' + (idx + 1)), showFullYear);
      const dotR = data.length === 1 ? 6 : (isMaj ? 5.5 : 4.5);

      dots +=
        `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${dotR}" fill="${isMaj ? majC : minC}" stroke="${haloC}" stroke-width="1.8">` +
          `<title>${esc((pt.label || lbl) + ': ' + pctTxt + ' (' + (isMaj ? 'Major' : 'Minor') + ')')}</title>` +
        '</circle>';

      /* Visible % value label above each plotted point (anti-overlap aware) */
      let ly = y - 10;
      if ((x - prevValX) < 38 && Math.abs(ly - prevValY) < 15) {
        ly = (y + 17 <= padT + pH + 2) ? (y + 17) : Math.max(14, y - 18);
      }
      if (ly < 13) ly = 13;

      const vAnc = (data.length > 1 && idx === 0)
        ? 'start'
        : ((data.length > 1 && idx === data.length - 1) ? 'end' : 'middle');
      const vx = (vAnc === 'start')
        ? (x - 2)
        : ((vAnc === 'end') ? (x + 2) : x);

      valLbls +=
        `<text x="${vx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${vAnc}" font-size="11" font-weight="700" fill="${isMaj ? majC : minLblC}" stroke="${haloC}" stroke-width="3" paint-order="stroke" stroke-linejoin="round">${esc(pctTxt)}</text>`;

      prevValX = x;
      prevValY = ly;

      const isLast = idx === data.length - 1;
      const fits = (x - lastXLabelPos) >= minXGap;
      const room = isLast || ((lastX - x) >= minXGap);
      if (idx === 0 || (isLast && fits) || (fits && room)) {
        const anc = (idx === 0 && data.length > 1)
          ? 'start'
          : ((isLast && data.length > 1) ? 'end' : 'middle');
        xLbls += `<text x="${x.toFixed(1)}" y="${H - 12}" text-anchor="${anc}" font-size="10" fill="${tC}">${esc(lbl)}</text>`;
        lastXLabelPos = x;
      }
    });

    const allLine = data.length > 1
      ? `<polyline fill="none" stroke="${minC}" stroke-opacity="0.56" stroke-width="2" points="${data.map((pt, i) => `${xAt(i).toFixed(1)},${yAt(pt.pct).toFixed(1)}`).join(' ')}"/>`
      : '';
    const majLine = majPts.length > 1
      ? `<polyline fill="none" stroke="${majC}" stroke-width="2.5" stroke-dasharray="5,3" points="${majPts.join(' ')}"/>`
      : '';

    return (
      '<div class="gpn-chart-wrap">' +
        `<svg class="gpn-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Minor and Major Test Performance Chart">` +
          grid +
          singleGuide +
          allLine +
          majLine +
          dots +
          valLbls +
          xLbls +
        '</svg>' +
        '<div class="gpn-chart-legend">' +
          '<span><span class="gpn-chart-dot gpn-chart-dot-minor"></span>Minor Tests</span>' +
          '<span><span class="gpn-chart-dot gpn-chart-dot-major"></span>Major Tests</span>' +
        '</div>' +
      '</div>'
    );
  }

  /* ==========================================================================
   * 05. IST CALENDAR DATE PICKER (CSS IN 02-controls.css §08)
   * ========================================================================== */
  const CAL_ICO =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="3" y="4" width="18" height="18" rx="2"/>' +
      '<line x1="16" y1="2" x2="16" y2="6"/>' +
      '<line x1="8" y1="2" x2="8" y2="6"/>' +
      '<line x1="3" y1="10" x2="21" y2="10"/>' +
    '</svg>';

  const DATE_RX = /(?:^|[^a-z])(attDate|otDate|plFrom|plTo|lvFrom|lvTo|doj|dob|startDate|endDate|fromDate|toDate|dueDate|paidDate|validFrom|validUntil|expiryDate|testDate|examDate|dateOfJoining|dateOfBirth)(?:$|[^a-z])/i;

  function isIstDateInput(inp) {
    if (!inp || inp.tagName !== 'INPUT' || inp.dataset.gpnDateEnhanced === '1' || inp.dataset.gpnNoDatepicker === '1' || inp.classList.contains('gpn-date-native')) {
      return false;
    }
    const rt = String(inp.getAttribute('type') || 'text').toLowerCase();
    if ((rt !== 'text' && rt !== '') || inp.readOnly || inp.disabled) return false;
    if (inp.hasAttribute('data-gpn-date') || inp.classList.contains('gpn-date-input')) return true;
    if (/dd[-\s/]?mmm[-\s/]?yyyy/i.test(String(inp.getAttribute('placeholder') || '')) || /^\d{1,2}-[A-Za-z]{3}-\d{4}$/.test(String(inp.value || '').trim())) {
      return true;
    }
    const lbl = (inp.id && document.querySelector('label[for="' + CSS.escape(inp.id) + '"]')) ||
      (inp.closest('.gpn-field') && inp.closest('.gpn-field').querySelector('label'));
    if (lbl && /dd[-\s/]?mmm[-\s/]?yyyy/i.test(String(lbl.textContent || ''))) return true;
    return DATE_RX.test(String(inp.id || '') + ' ' + String(inp.name || ''));
  }

  function enhanceDateInput(inp) {
    if (!inp || inp.dataset.gpnDateEnhanced === '1' || !inp.parentNode) return null;
    inp.dataset.gpnDateEnhanced = '1';
    if (!inp.getAttribute('placeholder')) inp.setAttribute('placeholder', 'dd-MMM-yyyy');

    const wrap = document.createElement('div');
    wrap.className = 'gpn-date-wrap' + (inp.classList.contains('gpn-flex-1') ? ' gpn-flex-1' : '');
    inp.parentNode.insertBefore(wrap, inp);
    wrap.appendChild(inp);

    const tr = document.createElement('span');
    tr.className = 'gpn-date-trigger';
    tr.title = 'Choose date from calendar';
    tr.innerHTML = CAL_ICO;

    const nat = document.createElement('input');
    nat.type = 'date';
    nat.className = 'gpn-date-native';
    nat.tabIndex = -1;
    nat.setAttribute('aria-label', inp.getAttribute('aria-label') || 'Choose date from calendar');

    const sync = () => {
      nat.value = istToIsoDate(inp.value) || istToIsoDate(todayISTStr());
    };
    sync();

    nat.addEventListener('pointerdown', sync, { passive: true });
    nat.addEventListener('focus', sync);
    nat.addEventListener('click', () => {
      sync();
      try { if (nat.showPicker) nat.showPicker(); } catch (e) {}
    });
    nat.addEventListener('change', () => {
      if (!nat.value) return;
      const f = isoToIstDate(nat.value);
      if (f) {
        inp.value = f;
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });

    inp.addEventListener('change', sync);
    inp.addEventListener('blur', () => {
      const v = String(inp.value || '').trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(v)) inp.value = isoToIstDate(v);
      sync();
    });

    tr.appendChild(nat);
    wrap.appendChild(tr);
    return wrap;
  }

  function initDatePickers(root) {
    try {
      const sc = root || document.body;
      if (sc && sc.querySelectorAll) {
        sc.querySelectorAll('input').forEach((i) => {
          if (isIstDateInput(i)) enhanceDateInput(i);
        });
      }
    } catch (e) {}
  }

  let _dpMo = null;
  let _dpRaf = null;

  function startDpObs() {
    if (!document.body) return;
    initDatePickers(document.body);
    hydrateOfficeHours(document.body);
    if (_dpMo || typeof MutationObserver !== 'function') return;
    _dpMo = new MutationObserver(() => {
      if (_dpRaf) return;
      _dpRaf = requestAnimationFrame(() => {
        _dpRaf = null;
        initDatePickers(document.body);
      });
    });
    _dpMo.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startDpObs, { once: true });
  } else {
    startDpObs();
  }

  /* ==========================================================================
   * 06. EXPORT window.GPN_UI_UTILS
   * ========================================================================== */
  global.GPN_UI_UTILS = {
    esc,
    humanLabel,
    formatINR,
    cleanPhone10,
    isValidPhone10,
    formatDateIST,
    todayISTStr,
    istToIsoDate,
    isoToIstDate,
    parseISTDateMs,
    isWithinISTWindow,
    computeDailyRangeValue,
    resolveCounterValue,
    getOfficeHours,
    setOfficeHours,
    formatOfficeHoursParts,
    hydrateOfficeHours,
    extractOfficeHoursFromPayload,
    classOptionsHtml,
    statusBadge,
    sanitizeRichHtml,
    sanitizeFooterHtml,
    pwFieldHtml,
    svgFallback,
    applyImageFallback,
    sweepBrokenImages,
    imgWithFallback,
    r2Icon,
    printPureWhitePdf,
    renderSvgTrendChart,
    enhanceDateInput,
    initDatePickers
  };
})(window);
