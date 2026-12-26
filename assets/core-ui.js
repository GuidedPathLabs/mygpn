/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.20)
 * File: gpn-hub/assets/core-ui.js
 * Role: File 3 of 4 Static Core Split — Path Resolvers, SVG Fallback Engine,
 *       XSS/IST/Formatting Utilities, Topbar, App Shell/Drawer, Modals,
 *       Help & Teacher Popovers, 3-Zone Widgets & Marquee, Dynamic Socials,
 *       2-Line Footer Anchor, Pure-White A4 PDF Engine, SVG Trend Chart,
 *       Paint-Ready Domino + IntersectionObserver Scroll-Reveal, Ripple,
 *       Diagonal Arrow Guard, PWA Back-Guard, and App-Wide IST Calendar
 *       Date Picker (OBS-16).
 * Requires: assets/core-registry.js (window.GPN_REGISTRY)
 *           assets/core-i18n.js (window.GPN_I18N)
 * Exposes: window.GPN_UI
 * ============================================================================ */

(function (global) {
  'use strict';

  const REG = global.GPN_REGISTRY || {};
  const I18N = global.GPN_I18N || {};

  const VERSION = REG.VERSION || '2026.5.19';
  const URLS = REG.URLS || {};
  const OFFICIAL_CHANNELS = REG.OFFICIAL_CHANNELS || [];
  const FACULTY_PROFILES = REG.FACULTY_PROFILES || {};
  const CLASSES = REG.CLASSES || [];
  const WIDGET_ZONES = REG.WIDGET_ZONES || ['TOP', 'MIDDLE', 'BOTTOM'];
  const POLICY_MAP = REG.POLICY_MAP || {};
  const MONTHS_SHORT = REG.MONTHS_SHORT || ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const SVG_META = REG.SVG_META || {};
  const HUMAN_LABEL_MAP = REG.HUMAN_LABEL_MAP || {};
  const SVG_EYE_OPEN = REG.SVG_EYE_OPEN || '';
  const SVG_EYE_OFF = REG.SVG_EYE_OFF || '';
  const IOS_INSTALL_TAPPED_KEY = (REG.STORAGE_KEYS && REG.STORAGE_KEYS.IOS_INSTALL_TAPPED_KEY) || 'gpn_ios_install_tapped';

  const t = typeof I18N.t === 'function' ? I18N.t : ((k, fb) => (fb !== undefined ? fb : k));
  const getLang = typeof I18N.getLang === 'function' ? I18N.getLang : (() => 'en');
  const setLang = typeof I18N.setLang === 'function' ? I18N.setLang : (() => {});
  const applyI18nToDom = typeof I18N.applyI18nToDom === 'function' ? I18N.applyI18nToDom : (() => {});
  const renderLangSwitchHtml = typeof I18N.renderLangSwitchHtml === 'function' ? I18N.renderLangSwitchHtml : (() => '');
  const buildHelpTopics = typeof I18N.buildHelpTopics === 'function' ? I18N.buildHelpTopics : (() => ({}));

  /* ==========================================================================
   * 01. SUBFOLDER-SAFE PATH RESOLVER (/ vs /digital/) & HOME NAVIGATION
   * ========================================================================== */
  function isInSubfolder() {
    const p = String(window.location.pathname || '');
    return /\/digital(\/|$)/i.test(p);
  }

  function resolveAsset(relPath) {
    const raw = String(relPath || '').trim();
    if (!raw) return '';
    if (/^(https?:|data:|blob:|\/)/i.test(raw)) return raw;
    const clean = raw.replace(/^\.?\//, '');
    return (isInSubfolder() ? '../' : './') + clean;
  }

  function resolvePage(pagePath) {
    const raw = String(pagePath || '').trim();
    if (!raw) return isInSubfolder() ? '../index.html' : './index.html';
    if (/^(https?:|mailto:|tel:|#)/i.test(raw)) return raw;
    const clean = raw.replace(/^\.?\//, '');
    return (isInSubfolder() ? '../' : './') + clean;
  }

  function isEmbedMode() {
    try { return new URLSearchParams(window.location.search).get('embed') === '1'; }
    catch (e) { return false; }
  }

  function isHomePage() {
    if (isInSubfolder()) return false;
    const p = String(window.location.pathname || '').replace(/\/+$/, '');
    return p === '' || p === '/index.html' || /\/mygpn(\/index\.html)?$/i.test(p);
  }

  function homeHref() {
    return resolvePage(isEmbedMode() ? 'index.html?embed=1' : 'index.html');
  }

  function wireGlobalHomeNavigation() {
    if (isHomePage()) return;
    const targetHome = homeHref();
    const isEmb = isEmbedMode();

    document.querySelectorAll('.gpn-topbar .gpn-brand').forEach((brand) => {
      if (brand.dataset.gpnHomeWired === '1') return;
      brand.dataset.gpnHomeWired = '1';
      brand.classList.add('gpn-brand-home');
      brand.setAttribute('role', 'link');
      brand.setAttribute('tabindex', '0');
      brand.setAttribute('title', 'Go to GPN Central HUB Home');
      const goHome = (ev) => {
        if (ev && ev.target && ev.target.closest('a, button')) return;
        if (document.body.classList.contains('exam-room-active')) return;
        window.location.href = targetHome;
      };
      brand.addEventListener('click', goHome);
      brand.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          goHome(ev);
        }
      });
    });

    if (!isEmb) {
      const topbar = document.querySelector('.gpn-topbar');
      if (topbar && !topbar.classList.contains('gpn-topbar-2row')) {
        const actions = topbar.querySelector('.gpn-topbar-actions');
        if (actions && !actions.querySelector('a[href*="index.html"]')) {
          const homeBtn = document.createElement('a');
          homeBtn.className = 'gpn-btn gpn-btn-special gpn-btn-sm';
          homeBtn.href = targetHome;
          homeBtn.title = 'Back to GPN App Home';
          homeBtn.innerHTML = r2Icon(URLS.NAV_HOME, 'nav-home', 'gpn-r2-ico-xs') + ' <span class="gpn-hide-xs">Home</span>';
          actions.insertBefore(homeBtn, actions.firstChild);
        }
      }
    }
  }

  /* ==========================================================================
   * 02. XSS-SAFE UTILITIES, PLAIN-ENGLISH LABELS, IST FORMATTERS & SANITIZERS
   * ========================================================================== */
  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function humanLabel(raw) {
    const s = String(raw || '').trim();
    if (!s) return '-';
    const u = s.toUpperCase();
    if (HUMAN_LABEL_MAP[u]) return HUMAN_LABEL_MAP[u];
    if (s.indexOf('_') >= 0 || (s === u && s.length > 3)) {
      return s.toLowerCase().replace(/_/g, ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase());
    }
    return s;
  }

  function formatINR(num) {
    const n = Number(num || 0);
    return '₹' + (isNaN(n) ? '0' : n.toLocaleString('en-IN'));
  }

  function isValidPhone10(val) {
    const digits = String(val || '').replace(/\D/g, '');
    const clean = (digits.length === 12 && digits.startsWith('91')) ? digits.slice(2)
      : (digits.length === 11 && digits.startsWith('0')) ? digits.slice(1)
      : digits;
    return /^[6-9]\d{9}$/.test(clean);
  }

  function cleanPhone10(val) {
    const digits = String(val || '').replace(/\D/g, '');
    const clean = (digits.length === 12 && digits.startsWith('91')) ? digits.slice(2)
      : (digits.length === 11 && digits.startsWith('0')) ? digits.slice(1)
      : digits;
    return /^[6-9]\d{9}$/.test(clean) ? clean : '';
  }

  function formatDateIST(val) {
    if (!val) return '';
    if (typeof val === 'string' && /^\d{2}-[A-Za-z]{3}-\d{4}/.test(val.trim())) {
      return val.trim().slice(0, 11);
    }
    const d = (val instanceof Date) ? val : new Date(val);
    if (isNaN(d.getTime())) return String(val);
    const ist = new Date(d.getTime() + (330 + d.getTimezoneOffset()) * 60000);
    const dd = String(ist.getDate()).padStart(2, '0');
    const mmm = MONTHS_SHORT[ist.getMonth()];
    const yyyy = ist.getFullYear();
    return dd + '-' + mmm + '-' + yyyy;
  }

  function todayISTStr() {
    return formatDateIST(new Date());
  }

  function istToIsoDate(val) {
    const s = String(val || '').trim();
    if (!s) return '';
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return iso[1] + '-' + iso[2] + '-' + iso[3];
    const m = s.match(/^(\d{1,2})[-/\s]([A-Za-z]{3})[-/\s](\d{4})$/);
    if (m) {
      const mi = MONTHS_SHORT.findIndex((x) => x.toLowerCase() === m[2].toLowerCase());
      if (mi >= 0) {
        return m[3] + '-' + String(mi + 1).padStart(2, '0') + '-' + String(parseInt(m[1], 10)).padStart(2, '0');
      }
    }
    const d = new Date(s);
    if (!isNaN(d.getTime())) {
      const ist = new Date(d.getTime() + (330 + d.getTimezoneOffset()) * 60000);
      return ist.getFullYear() + '-' + String(ist.getMonth() + 1).padStart(2, '0') + '-' + String(ist.getDate()).padStart(2, '0');
    }
    return '';
  }

  function isoToIstDate(val) {
    const s = String(val || '').trim();
    if (!s) return '';
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) {
      const moIdx = parseInt(m[2], 10) - 1;
      if (moIdx >= 0 && moIdx < 12) {
        return m[3] + '-' + MONTHS_SHORT[moIdx] + '-' + m[1];
      }
    }
    return formatDateIST(s);
  }

  function parseISTDateMs(str) {
    const s = String(str || '').trim();
    if (!s) return NaN;
    const m = s.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
    if (m) {
      const mi = MONTHS_SHORT.findIndex((x) => x.toLowerCase() === m[2].toLowerCase());
      if (mi >= 0) return Date.UTC(parseInt(m[3], 10), mi, parseInt(m[1], 10));
    }
    const d = new Date(s);
    return isNaN(d.getTime()) ? NaN : d.getTime();
  }

  function isWithinISTWindow(startStr, endStr) {
    const todayMs = parseISTDateMs(todayISTStr());
    if (startStr) {
      const sMs = parseISTDateMs(startStr);
      if (!isNaN(sMs) && todayMs < sMs) return false;
    }
    if (endStr) {
      const eMs = parseISTDateMs(endStr);
      if (!isNaN(eMs) && todayMs > eMs) return false;
    }
    return true;
  }

  function computeDailyRangeValue(counterId, manualValue, istDateStr) {
    const raw = String(manualValue || '').trim();
    const m = raw.match(/^\s*([\d,]+)\s*[-–—]\s*([\d,]+)\s*(.*)$/);
    if (!m) return raw || '0';

    let minVal = parseInt(m[1].replace(/,/g, ''), 10);
    let maxVal = parseInt(m[2].replace(/,/g, ''), 10);
    const suffix = String(m[3] || '').trim();
    if (isNaN(minVal) || isNaN(maxVal)) return raw || '0';
    if (maxVal < minVal) { const tmp = minVal; minVal = maxVal; maxVal = tmp; }

    const seed = String(istDateStr || todayISTStr()) + ':' + String(counterId || '');
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    const span = (maxVal - minVal) + 1;
    const chosen = minVal + (h % span);
    const formatted = chosen >= 1000 ? chosen.toLocaleString('en-IN') : String(chosen);
    return formatted + suffix;
  }

  function resolveCounterValue(counter) {
    if (!counter) return '0';
    const mode = String(counter.Mode || 'LIVE_AUTO').trim().toUpperCase();
    if (mode === 'DAILY_RANGE') {
      return computeDailyRangeValue(counter.Counter_ID, counter.Manual_Value || counter.Value, todayISTStr());
    }
    if (mode === 'MANUAL' || mode === 'MANUAL_OVERRIDE') {
      return String(counter.Manual_Value || counter.Value || '0');
    }
    const val = (counter.Value !== undefined && counter.Value !== '') ? counter.Value : (counter.Manual_Value || '0');
    return String(val);
  }

  function classOptionsHtml(selected, opts) {
    opts = opts || {};
    let html = '';
    if (opts.includeAll) {
      html += '<option value="ALL"' + (selected === 'ALL' || !selected ? ' selected' : '') + '>' + esc(opts.allLabel || 'All Classes') + '</option>';
    } else if (opts.placeholder) {
      html += '<option value="">' + esc(opts.placeholder) + '</option>';
    }
    CLASSES.forEach((c) => {
      html += '<option value="' + esc(c) + '"' + (selected === c ? ' selected' : '') + '>' + esc(c) + '</option>';
    });
    if (opts.includeParentGeneral) {
      html += '<option value="Parent / General"' + (selected === 'Parent / General' ? ' selected' : '') + '>Parent / General</option>';
    }
    return html;
  }

  function statusBadge(status) {
    const s = String(status || '').toUpperCase();
    let cls = 'gpn-badge-info';
    if (['PAID', 'ACTIVE', 'PRESENT', 'PUBLISHED', 'LIVE', 'OPEN', 'EVALUATED', 'SENT', 'COMPLETED', 'DELIVERED', 'APPROVED', 'FULFILLED', 'ISSUED_10', 'ENROLLED'].includes(s)) cls = 'gpn-badge-ok';
    else if (['UNPAID', 'PENDING', 'PENDING_APPROVAL', 'LATE', 'DRAFT', 'IN_PROGRESS', 'PENDING_EVAL', 'PENDING_EVALUATION', 'SUBMITTED', 'DISPATCHED', 'HOLD', 'FROZEN', 'ISSUED_5', 'ARCHIVED'].includes(s)) cls = 'gpn-badge-warn';
    else if (['OVERDUE', 'ABSENT', 'INACTIVE', 'FAILED', 'EXPIRED', 'REVERSED', 'CLOSED', 'REJECTED', 'SPAM', 'CANCELLED', 'AUTO_INACTIVE_90D_NO_TEST'].includes(s)) cls = 'gpn-badge-err';
    return '<span class="gpn-badge ' + cls + '">' + esc(humanLabel(status)) + '</span>';
  }

  function sanitizeHtmlByPolicy(rawHtml, allowedTags, allowedCss, allowMailto, allowClasses) {
    const str = String(rawHtml || '').trim();
    if (!str) return '';
    if (!/<[a-z][\s\S]*>/i.test(str)) return esc(str).replace(/\n/g, '<br>');
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString('<div>' + str + '</div>', 'text/html');
      const blocked = new Set(['SCRIPT', 'IFRAME', 'SVG', 'STYLE', 'OBJECT', 'EMBED', 'FORM', 'INPUT', 'BUTTON', 'TEXTAREA', 'META', 'LINK']);

      function cleanNode(node) {
        const children = Array.from(node.childNodes);
        children.forEach((child) => {
          if (child.nodeType === 3) return;
          if (child.nodeType !== 1) { child.remove(); return; }
          const tag = child.tagName.toUpperCase();
          if (!allowedTags.has(tag)) {
            if (blocked.has(tag)) {
              child.remove();
            } else {
              while (child.firstChild) node.insertBefore(child.firstChild, child);
              child.remove();
            }
            return;
          }
          Array.from(child.attributes).forEach((attr) => {
            const name = attr.name.toLowerCase();
            const val = String(attr.value || '').trim();
            if (name.startsWith('on')) { child.removeAttribute(attr.name); return; }
            if (name === 'class' && allowClasses) {
              const safeCls = val.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim();
              if (safeCls) child.setAttribute('class', safeCls);
              else child.removeAttribute('class');
              return;
            }
            if (name === 'href' && tag === 'A') {
              const okHref = /^https:\/\//i.test(val) || (allowMailto && /^mailto:/i.test(val));
              if (!okHref) child.removeAttribute('href');
              else if (/^https:\/\//i.test(val)) {
                child.setAttribute('target', '_blank');
                child.setAttribute('rel', 'noopener noreferrer');
              }
              return;
            }
            if (name === 'title' && tag === 'A') return;
            if (name === 'src' && tag === 'IMG') {
              if (!/^https:\/\//i.test(val)) { child.remove(); return; }
              child.setAttribute('loading', 'lazy');
              child.setAttribute('decoding', 'async');
              return;
            }
            if ((name === 'alt' || name === 'width' || name === 'height') && tag === 'IMG') {
              if ((name === 'width' || name === 'height') && !/^\d+$/.test(val)) {
                child.removeAttribute(attr.name);
              }
              return;
            }
            if (name === 'style') {
              const safeParts = val.split(';').map((decl) => {
                const idx = decl.indexOf(':');
                if (idx < 0) return '';
                const prop = decl.slice(0, idx).trim().toLowerCase();
                const pval = decl.slice(idx + 1).trim();
                if (!allowedCss.has(prop) || /url\s*\(|expression\s*\(|javascript:|data:/i.test(pval)) return '';
                return prop + ':' + pval;
              }).filter(Boolean);
              if (safeParts.length) child.setAttribute('style', safeParts.join(';'));
              else child.removeAttribute('style');
              return;
            }
            child.removeAttribute(attr.name);
          });
          if (child.parentNode) cleanNode(child);
        });
      }
      const root = doc.body.firstChild;
      cleanNode(root);
      return root.innerHTML;
    } catch (e) {
      return esc(str);
    }
  }

  function sanitizeRichHtml(rawHtml) {
    const allowedTags = new Set(['DIV', 'SPAN', 'P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'UL', 'OL', 'LI', 'A', 'IMG']);
    const allowedCss = new Set(['color', 'background', 'background-color', 'font-weight', 'font-size', 'padding', 'margin', 'border', 'border-radius', 'text-align', 'max-width']);
    return sanitizeHtmlByPolicy(rawHtml, allowedTags, allowedCss, false, true);
  }

  function sanitizeFooterHtml(rawHtml) {
    const allowedTags = new Set(['DIV', 'SPAN', 'P', 'BR', 'HR', 'B', 'STRONG', 'I', 'EM', 'U', 'UL', 'OL', 'LI', 'A', 'IMG']);
    const allowedCss = new Set([
      'display', 'flex', 'flex-wrap', 'justify-content', 'align-items', 'gap',
      'color', 'background', 'background-color', 'font-weight', 'font-size',
      'padding', 'margin', 'border', 'border-radius', 'text-align',
      'width', 'height', 'max-width', 'object-fit'
    ]);
    return sanitizeHtmlByPolicy(rawHtml, allowedTags, allowedCss, true, true);
  }

  function pwFieldHtml(id, label, placeholder, opts) {
    opts = opts || {};
    return (
      '<div class="gpn-field' + (opts.mt ? ' gpn-mt' : '') + '">' +
        '<label for="' + esc(id) + '">' + esc(label) + '</label>' +
        '<div class="gpn-pw-wrap">' +
          '<input class="gpn-input" type="password" id="' + esc(id) + '"' +
            (placeholder ? ' placeholder="' + esc(placeholder) + '"' : '') +
            (opts.required !== false ? ' required' : '') +
            (opts.minlength ? ' minlength="' + esc(opts.minlength) + '"' : '') +
            (opts.autocomplete ? ' autocomplete="' + esc(opts.autocomplete) + '"' : '') +
          '>' +
          '<button type="button" class="gpn-pw-toggle" data-pw-toggle="' + esc(id) + '" aria-label="Show or hide password" title="Show/Hide Password">' + SVG_EYE_OPEN + '</button>' +
        '</div>' +
      '</div>'
    );
  }

  /* ==========================================================================
   * 03. RACE-PROOF VECTOR SVG FALLBACKS & IMAGE HELPERS
   * ========================================================================== */
  function svgFallback(key) {
    const raw = String(key || 'logo').split('?')[0].toLowerCase().replace(/^.*\/|\.[^.]+$/g, '');
    if (raw === 'instal' || raw === 'nav-install') {
      const instSvg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">' +
        '<defs><linearGradient id="ig" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#153B66"/><stop offset="100%" stop-color="#071529"/>' +
        '</linearGradient></defs>' +
        '<rect x="4" y="4" width="88" height="88" rx="18" fill="url(#ig)" stroke="#FBBF24" stroke-width="3.5"/>' +
        '<path d="M48 22v34M33 43l15 15 15-15M26 68h44" fill="none" stroke="#FBBF24" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>';
      return 'data:image/svg+xml;utf8,' + encodeURIComponent(instSvg);
    }
    const m = SVG_META[raw] || SVG_META.logo || { bg: '#0A192F', fg: '#FBBF24', label: 'GPN' };
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="' + m.bg + '"/><stop offset="100%" stop-color="#071324"/>' +
      '</linearGradient></defs>' +
      '<rect width="96" height="96" rx="8" fill="url(#g)"/>' +
      '<rect x="3" y="3" width="90" height="90" rx="6" fill="none" stroke="#38BDF8" stroke-opacity="0.72" stroke-width="2.5"/>' +
      '<text x="48" y="57" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="800" font-size="25" fill="' + m.fg + '">' + m.label + '</text>' +
      '</svg>';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  }

  function applyImageFallback(img) {
    if (!img || img.tagName !== 'IMG' || img.dataset.gpnFbApplied === '1') return;
    img.dataset.gpnFbApplied = '1';
    const key = img.dataset.fallbackKey || img.getAttribute('src') || img.getAttribute('alt') || 'logo';
    img.onerror = null;
    img.src = svgFallback(key);
  }

  function sweepBrokenImages(root) {
    try {
      const scope = root || document;
      scope.querySelectorAll('img').forEach((img) => {
        if (img.dataset.gpnFbApplied === '1') return;
        const src = String(img.getAttribute('src') || '').trim();
        if (!src || (img.complete && img.naturalWidth === 0)) {
          applyImageFallback(img);
        }
      });
    } catch (e) {}
  }

  window.addEventListener('error', (e) => {
    const tEl = e.target;
    if (tEl && tEl.tagName === 'IMG' && tEl.dataset.gpnFbApplied !== '1') {
      applyImageFallback(tEl);
    }
  }, true);

  function imgWithFallback(src, fallbackKey, alt, cls, extraAttrs) {
    const fbKey = String(fallbackKey || src || 'logo');
    const resolved = src ? resolveAsset(src) : svgFallback(fbKey);
    const fb = svgFallback(fbKey);
    return '<img src="' + esc(resolved) + '" alt="' + esc(alt || '') + '"' +
      (cls ? ' class="' + esc(cls) + '"' : '') +
      ' data-fallback-key="' + esc(fbKey) + '"' +
      ' loading="lazy" decoding="async"' +
      (extraAttrs ? ' ' + extraAttrs : '') +
      ' onerror="this.onerror=null;this.dataset.gpnFbApplied=\'1\';this.src=\'' + fb + '\'">';
  }

  function r2Icon(url, fallbackKey, sizeCls, alt) {
    const cls = 'gpn-r2-ico ' + (sizeCls || 'gpn-r2-ico-sm');
    return imgWithFallback(url, fallbackKey || 'logo', alt || '', cls);
  }

  /* ==========================================================================
   * 04. TOAST, MODAL, CONFIRM, HELP & FLOATING TEACHER PROFILE POPOVER
   * ========================================================================== */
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
    el.textContent = String(message || '');
    wrap.appendChild(el);
    setTimeout(() => { el.remove(); }, 4200);
  }

  function syncBodyScrollLock() {
    const hasModal = Boolean(
      document.getElementById('gpnModalBackdrop') ||
      document.getElementById('gpnConfirmBackdrop') ||
      document.getElementById('gpnTeacherPopBackdrop') ||
      document.getElementById('gpnExitGuardBackdrop')
    );
    const hasDrawer = Boolean(document.querySelector('.gpn-drawer.open'));
    document.body.classList.toggle('gpn-modal-open', hasModal || hasDrawer);
  }

  function closeTeacherPopover() {
    const pop = document.getElementById('gpnTeacherPopBackdrop');
    if (!pop) return;
    pop.remove();
    syncBodyScrollLock();
  }

  function openTeacherPopover(teacherKey) {
    const key = String(teacherKey || '').toLowerCase().trim();
    const prof = FACULTY_PROFILES[key] || (key.indexOf('rishu') >= 0 ? FACULTY_PROFILES.rishu : FACULTY_PROFILES.abhishek);
    if (!prof) return;
    closeTeacherPopover();

    const isHi = getLang() === 'hi';
    const name = isHi ? prof.nameHi : prof.nameEn;
    const role = isHi ? prof.roleHi : prof.roleEn;
    const exp = isHi ? prof.experienceHi : prof.experienceEn;
    const intro = isHi ? prof.introHi : prof.introEn;
    const aboutHref = resolvePage('digital/#about');

    const bd = document.createElement('div');
    bd.id = 'gpnTeacherPopBackdrop';
    bd.className = 'gpn-teacher-pop-backdrop gpn-no-print';
    bd.innerHTML =
      '<div class="gpn-teacher-pop" role="dialog" aria-modal="true" aria-label="' + esc(name) + '">' +
        '<button type="button" class="gpn-teacher-pop-close" id="gpnTeacherPopClose" aria-label="Close">✕</button>' +
        '<div class="gpn-teacher-pop-head">' +
          imgWithFallback(prof.photo, prof.fallbackKey, name, 'gpn-teacher-pop-photo') +
          '<div style="min-width:0">' +
            '<div class="dh-faculty-name">' + esc(name) + '</div>' +
            '<div class="dh-faculty-role" style="margin:2px 0 0">' + esc(role) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="dh-faculty-creds">' +
          '<span class="gpn-badge gpn-badge-info">' + esc(prof.qualification) + '</span>' +
          '<span class="gpn-row-dot">&middot;</span>' +
          '<span class="gpn-badge gpn-badge-ok">' + esc(exp) + '</span>' +
        '</div>' +
        '<p style="margin:0 0 12px;font-size:0.86rem;line-height:1.58;color:var(--gpn-text)">' + esc(intro) + '</p>' +
        '<div class="gpn-flex" style="justify-content:space-between">' +
          '<a href="' + esc(aboutHref) + '" onclick="GPN.ui.closeTeacherPopover()">' + (isHi ? 'पूरा परिचय देखें »' : 'View Full Profile »') + '</a>' +
          '<a href="' + esc(prof.profileUrl) + '" target="_blank" rel="noopener noreferrer">' + (isHi ? 'वेबसाइट पर पढ़ें' : 'Read on Website') + '</a>' +
        '</div>' +
      '</div>';

    document.body.appendChild(bd);
    sweepBrokenImages(bd);
    syncBodyScrollLock();

    bd.addEventListener('click', (e) => { if (e.target === bd) closeTeacherPopover(); });
    const clsBtn = document.getElementById('gpnTeacherPopClose');
    if (clsBtn) clsBtn.addEventListener('click', closeTeacherPopover);
  }

  function closeModal(force) {
    const bd = document.getElementById('gpnModalBackdrop');
    if (!bd) return;
    if (bd.dataset.locked === 'true' && !force) return;
    bd.remove();
    syncBodyScrollLock();
  }

  function openModal(title, bodyHtml, opts) {
    opts = opts || {};
    closeModal(true);
    const bd = document.createElement('div');
    bd.id = 'gpnModalBackdrop';
    bd.className = 'gpn-modal-backdrop' + (opts.centeredZoom ? ' is-centered-zoom' : '');
    bd.dataset.locked = opts.locked ? 'true' : 'false';

    const sizeCls = opts.size === 'lg' ? ' gpn-modal-lg' : opts.size === 'sm' ? ' gpn-modal-sm' : '';
    const footHtml = opts.footerHtml ? '<div class="gpn-modal-foot">' + opts.footerHtml + '</div>' : '';
    const titleHtml = opts.titleHtml ? opts.titleHtml : esc(title);

    bd.innerHTML =
      '<div class="gpn-modal' + sizeCls + '" role="dialog" aria-modal="true">' +
        '<div class="gpn-modal-head">' +
          '<h3 class="gpn-card-title">' + titleHtml + '</h3>' +
          (opts.locked ? '' : '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="gpnModalCloseBtn" aria-label="Close">✕</button>') +
        '</div>' +
        '<div class="gpn-modal-body" id="gpnModalBody">' + bodyHtml + '</div>' +
        footHtml +
      '</div>';

    document.body.appendChild(bd);
    sweepBrokenImages(bd);
    initDatePickers(bd);
    syncBodyScrollLock();

    if (!opts.locked) {
      bd.addEventListener('click', (e) => { if (e.target === bd) closeModal(); });
      const btn = document.getElementById('gpnModalCloseBtn');
      if (btn) btn.addEventListener('click', () => closeModal());
    }
    return bd;
  }

  function confirmDialog(title, message, opts) {
    opts = opts || {};
    return new Promise((resolve) => {
      const old = document.getElementById('gpnConfirmBackdrop');
      if (old) old.remove();

      const bd = document.createElement('div');
      bd.id = 'gpnConfirmBackdrop';
      bd.className = 'gpn-modal-backdrop gpn-confirm-backdrop is-centered-zoom';

      const needType = opts.requireText ? String(opts.requireText) : '';
      const dangerCls = opts.danger ? 'gpn-btn-danger' : 'gpn-btn-primary';

      bd.innerHTML =
        '<div class="gpn-modal gpn-modal-sm" role="alertdialog" aria-modal="true">' +
          '<div class="gpn-modal-head">' +
            '<h3 class="gpn-card-title">' + esc(title || 'Confirm Action') + '</h3>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="gpnConfClose">✕</button>' +
          '</div>' +
          '<div class="gpn-modal-body">' +
            '<p style="margin:0 0 10px">' + esc(message || 'Are you sure?') + '</p>' +
            (needType
              ? '<div class="gpn-field gpn-mt"><label>Type <strong>' + esc(needType) + '</strong> to confirm:</label>' +
                '<input class="gpn-input" id="gpnConfInput" autocomplete="off" placeholder="' + esc(needType) + '"></div>'
              : '') +
          '</div>' +
          '<div class="gpn-modal-foot">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="gpnConfCancel">' + esc(opts.cancelText || 'Cancel') + '</button>' +
            '<button type="button" class="gpn-btn ' + dangerCls + ' gpn-btn-sm" id="gpnConfOk"' + (needType ? ' disabled' : '') + '>' + esc(opts.okText || 'Confirm') + '</button>' +
          '</div>' +
        '</div>';

      document.body.appendChild(bd);
      syncBodyScrollLock();

      const okBtn = document.getElementById('gpnConfOk');
      const inp = document.getElementById('gpnConfInput');
      if (inp && needType) {
        inp.addEventListener('input', () => { okBtn.disabled = inp.value.trim() !== needType; });
        setTimeout(() => inp.focus(), 40);
      }

      function done(val) {
        bd.remove();
        syncBodyScrollLock();
        resolve(val);
      }
      document.getElementById('gpnConfClose').addEventListener('click', () => done(false));
      document.getElementById('gpnConfCancel').addEventListener('click', () => done(false));
      okBtn.addEventListener('click', () => done(true));
      bd.addEventListener('click', (e) => { if (e.target === bd) done(false); });
    });
  }

  function helpIcon(topicKey) {
    return '<button type="button" class="gpn-help-btn gpn-no-print" data-gpn-help="' + esc(topicKey) + '" aria-label="Quick Help" title="Quick Help">!</button>';
  }

  let _activeHelpTopic = null;

  function openHelp(topicKey) {
    _activeHelpTopic = topicKey || 'home';
    const topics = buildHelpTopics();
    const topic = topics[_activeHelpTopic] || topics.home;
    const isHi = getLang() === 'hi';
    const title = isHi ? (topic.titleHi || topic.titleEn) : topic.titleEn;
    const items = isHi ? (topic.hi || topic.en) : topic.en;
    const html =
      '<ul class="gpn-arrow-list" style="font-size:0.88rem">' +
      items.map((line) => '<li>' + line + '</li>').join('') +
      '</ul>' +
      '<div class="gpn-policy-inline gpn-mt" style="padding-top:11px;border-top:1px solid rgba(56,189,248,0.2)">' +
        '<a href="' + esc(resolvePage('digital/#about')) + '">' + (isHi ? 'हमारे बारे में' : 'About GPN') + '</a>' +
        '<span>•</span>' +
        '<a href="' + esc(resolvePage('digital/#courses')) + '">' + (isHi ? 'कोर्स व फीस' : 'Courses') + '</a>' +
        '<span>•</span>' +
        '<a href="' + esc(resolvePage('digital/#contact')) + '">' + (isHi ? 'संपर्क करें' : 'Contact Us') + '</a>' +
        '<span>•</span>' +
        '<a href="' + esc(resolvePage('digital/#locate')) + '">' + (isHi ? 'लोकेशन' : 'Locate Us') + '</a>' +
        '<span>•</span>' +
        '<a href="' + esc(URLS.WEBSITE) + '" target="_blank" rel="noopener noreferrer">' + esc(URLS.WEBSITE_LABEL) + '</a>' +
      '</div>';
    const bd = openModal(title, html, {
      titleHtml: r2Icon(URLS.NAV_HELP, 'nav-help', 'gpn-r2-ico-sm') + '<span>' + esc(title) + '</span>',
      size: 'sm',
      centeredZoom: true,
      footerHtml: '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" onclick="GPN.ui.closeModal()">' + (isHi ? 'बंद करें' : 'Got It') + '</button>'
    });
    if (bd) bd.dataset.gpnHelpModal = _activeHelpTopic;
  }

  window.addEventListener('gpn:langchange', () => {
    const bd = document.getElementById('gpnModalBackdrop');
    if (bd && bd.dataset.gpnHelpModal) {
      openHelp(bd.dataset.gpnHelpModal);
    }
  });

  function openIosInstallGuideModal() {
    const isHi = getLang() === 'hi';
    const title = isHi ? 'GPN Central HUB ऐप इंस्टॉल करें' : 'Install GPN Central HUB App';
    const html = isHi
      ? '<p class="gpn-muted" style="margin-top:0">iPhone और iPad में ब्राउज़र का ऑटो-इंस्टॉल पॉपअप नहीं आता। नीचे दिए 3 आसान चरणों से इसे फुल-स्क्रीन ऐप की तरह जोड़ें:</p>' +
        '<ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:10px;color:var(--gpn-text);font-size:0.89rem">' +
          '<li>ब्राउज़र बार में <strong>Share आइकन (□↑)</strong> पर टैप करें <em>(iPad में ऊपर दाईं ओर / iPhone Safari में नीचे)</em>।</li>' +
          '<li>यदि विकल्प तुरंत न दिखे, तो <strong>"More"</strong> पर टैप करें और नीचे स्क्रॉल करके <strong>"Add to Home Screen"</strong> चुनें।</li>' +
          '<li>ऊपर दाईं ओर <strong>"Add"</strong> पर टैप करें — अब <strong>GPN Central HUB</strong> आपकी होम स्क्रीन पर ऐप की तरह खुलेगा।</li>' +
        '</ol>'
      : '<p class="gpn-muted" style="margin-top:0">iPhone and iPad do not show an automatic install popup. Add GPN Central HUB to your Home Screen in 3 quick taps for the full-screen app experience:</p>' +
        '<ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:10px;color:var(--gpn-text);font-size:0.89rem">' +
          '<li>Tap the <strong>Share icon (□↑)</strong> in your browser bar <em>(top-right on iPad / bottom bar on iPhone Safari)</em>.</li>' +
          '<li>Tap <strong>"More"</strong> (if hidden), scroll down, and tap <strong>"Add to Home Screen"</strong>.</li>' +
          '<li>Tap <strong>"Add"</strong> in the top-right corner — <strong>GPN Central HUB</strong> will now launch full-screen from your Home Screen.</li>' +
        '</ol>';
    const foot = '<button type="button" class="gpn-btn gpn-btn-special gpn-btn-sm" onclick="GPN.ui.closeModal()">' + (isHi ? 'समझ गया' : 'Got It') + '</button>';
    openModal(title, html, {
      titleHtml: r2Icon(URLS.NAV_INSTALL, 'instal', 'gpn-r2-ico-sm') + '<span>' + esc(title) + '</span>',
      size: 'sm',
      centeredZoom: true,
      footerHtml: foot
    });
  }

  /* ==========================================================================
   * 05. UNIFIED 2-ROW FRAMELESS 3D STICKY TOPBAR ENGINE
   * ========================================================================== */
  let _topbarResizeObserver = null;

  function syncTopbarHeightVar() {
    const el = document.querySelector('.gpn-topbar-wrap') || document.querySelector('.gpn-topbar');
    if (!el) return;
    const h = Math.ceil(el.getBoundingClientRect().height || 0);
    if (h > 40) {
      document.documentElement.style.setProperty('--gpn-topbar-h', (h + 6) + 'px');
    }
  }

  function observeTopbarHeight(el) {
    syncTopbarHeightVar();
    if (!el || typeof ResizeObserver !== 'function') return;
    if (_topbarResizeObserver) {
      try { _topbarResizeObserver.disconnect(); } catch (e) {}
    }
    _topbarResizeObserver = new ResizeObserver(() => syncTopbarHeightVar());
    _topbarResizeObserver.observe(el);
  }

  function hasIosInstallTapped() {
    try { return localStorage.getItem(IOS_INSTALL_TAPPED_KEY) === '1'; }
    catch (e) { return false; }
  }

  function markIosInstallTapped() {
    try { localStorage.setItem(IOS_INSTALL_TAPPED_KEY, '1'); } catch (e) {}
  }

  function syncTopbarActiveState() {
    const hash = String(window.location.hash || '').replace(/^#/, '').toLowerCase();
    const inDigital = isInSubfolder();
    const isHome = isHomePage();
    document.querySelectorAll('.gpn-nav-ico-btn[data-nav-key]').forEach((el) => {
      const k = el.dataset.navKey;
      const active =
        (k === 'home' && isHome) ||
        (inDigital && ((k === 'about' && hash === 'about') || (k === 'contact' && hash === 'contact') || (k === 'locate' && hash === 'locate')));
      el.classList.toggle('is-active', active);
    });
  }

  function syncTopbarInstallState() {
    const pwa = global.GPN && global.GPN.pwa;
    const isStandalone = pwa ? pwa.isStandalone() : (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);
    const isIos = pwa ? pwa.isIOS() : false;
    const hasNative = pwa ? pwa.hasNativePrompt() : false;

    const blocked = isEmbedMode() || document.body.classList.contains('exam-room-active') || isStandalone;
    const iosTapped = hasIosInstallTapped();

    const showLongTray = !blocked && (
      (!isIos && hasNative) ||
      (isIos && !iosTapped)
    );
    const showRow2IosInstall = !blocked && isIos && iosTapped;

    document.querySelectorAll('.gpn-install-tray').forEach((tray) => {
      tray.classList.toggle('gpn-hidden', !showLongTray);
    });
    document.querySelectorAll('.gpn-nav-ico-btn.is-ios-install').forEach((btn) => {
      btn.classList.toggle('gpn-hidden', !showRow2IosInstall);
    });
    requestAnimationFrame(syncTopbarHeightVar);
  }

  function renderTopbar(targetId, opts) {
    opts = opts || {};
    const host = (typeof targetId === 'string') ? document.getElementById(targetId) : targetId;
    if (!host) return null;

    const helpTopic = opts.helpTopic || 'home';
    const isEmb = isEmbedMode();
    const isHome = isHomePage();
    const homeUrl = isHome ? '#top' : homeHref();
    const aboutUrl = resolvePage('digital/#about');
    const contactUrl = resolvePage('digital/#contact');
    const locateUrl = resolvePage('digital/#locate');

    host.classList.add('gpn-topbar-wrap', 'gpn-no-print');
    host.innerHTML =
      '<header class="gpn-topbar gpn-topbar-2row">' +
        '<div class="gpn-tb-row1">' +
          '<a class="gpn-brand' + (isHome ? '' : ' gpn-brand-home') + '" href="' + esc(homeUrl) + '" title="GPN Central HUB">' +
            '<img src="' + esc(resolveAsset(URLS.HUB_EMBLEM || 'assets/icons/hub-emblem.png')) + '" alt="GPN Central HUB" class="gpn-logo-circle" data-fallback-key="logo" loading="eager" decoding="sync" fetchpriority="high" onerror="this.onerror=null;this.dataset.gpnFbApplied=\'1\';this.src=\'' + svgFallback('logo') + '\'">' +
            '<div class="gpn-brand-text">' +
              '<div class="gpn-brand-title" data-i18n="app_name">' + esc(t('app_name', 'GPN Central HUB')) + '</div>' +
              '<div class="gpn-brand-sub" data-i18n="app_sub">' + esc(t('app_sub', '(Guided Path Noida - Serving since 2019)')) + '</div>' +
            '</div>' +
          '</a>' +
          '<div class="gpn-tb-r1-right">' +
            '<button type="button" class="gpn-nav-ico-btn with-lbl is-r1-help" data-gpn-help="' + esc(helpTopic) + '" title="Quick Help" aria-label="Help">' +
              imgWithFallback(URLS.NAV_HELP, 'nav-help', 'Help') +
              '<span class="gpn-nav-ico-lbl" data-i18n="tb_help">' + esc(t('tb_help', 'Help')) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="gpn-tb-row2" id="gpnTopbarRow2">' +
          '<div class="gpn-tb-r2-left">' +
            renderLangSwitchHtml() +
            '<span class="gpn-tb-divider" aria-hidden="true"></span>' +
          '</div>' +
          '<div class="gpn-tb-r2-right">' +
            '<a class="gpn-nav-ico-btn with-lbl" href="' + esc(URLS.WEBSITE) + '" target="_blank" rel="noopener noreferrer" title="www.GuidedPathNoida.in" aria-label="Website">' +
              imgWithFallback(URLS.NAV_WEBSITE, 'nav-website', 'Website') +
              '<span class="gpn-nav-ico-lbl" data-i18n="tb_website">' + esc(t('tb_website', 'Website')) + '</span>' +
            '</a>' +
            '<a class="gpn-nav-ico-btn with-lbl" data-nav-key="about" href="' + esc(aboutUrl) + '"' + (isEmb ? ' target="_blank" rel="noopener noreferrer"' : '') + ' title="About Us" aria-label="About Us">' +
              imgWithFallback(URLS.NAV_ABOUT, 'about-us', 'About Us') +
              '<span class="gpn-nav-ico-lbl" data-i18n="tb_about">' + esc(t('tb_about', 'About')) + '</span>' +
            '</a>' +
            '<a class="gpn-nav-ico-btn with-lbl" data-nav-key="contact" href="' + esc(contactUrl) + '"' + (isEmb ? ' target="_blank" rel="noopener noreferrer"' : '') + ' title="Contact Us" aria-label="Contact Us">' +
              imgWithFallback(URLS.NAV_CONTACT, 'contact-us', 'Contact Us') +
              '<span class="gpn-nav-ico-lbl" data-i18n="tb_contact">' + esc(t('tb_contact', 'Contact')) + '</span>' +
            '</a>' +
            '<a class="gpn-nav-ico-btn with-lbl" data-nav-key="locate" href="' + esc(locateUrl) + '"' + (isEmb ? ' target="_blank" rel="noopener noreferrer"' : '') + ' title="Locate Us" aria-label="Locate Us">' +
              imgWithFallback(URLS.NAV_LOCATE, 'locate-us', 'Locate Us') +
              '<span class="gpn-nav-ico-lbl" data-i18n="tb_locate">' + esc(t('tb_locate', 'Locate')) + '</span>' +
            '</a>' +
            '<span class="gpn-tb-divider" aria-hidden="true"></span>' +
            '<a class="gpn-nav-ico-btn with-lbl is-home" data-nav-key="home" href="' + esc(homeUrl) + '" title="GPN Central HUB Home" aria-label="Home">' +
              imgWithFallback(URLS.NAV_HOME, 'nav-home', 'Home') +
              '<span class="gpn-nav-ico-lbl" data-i18n="tb_home">' + esc(t('tb_home', 'Home')) + '</span>' +
            '</a>' +
            '<button type="button" class="gpn-nav-ico-btn with-lbl is-ios-install gpn-hidden" data-gpn-install-trigger="1" title="Install GPN Central HUB App" aria-label="Install App">' +
              imgWithFallback(URLS.NAV_INSTALL, 'instal', 'Install App') +
              '<span class="gpn-nav-ico-lbl" data-i18n="tb_install">' + esc(t('tb_install', 'Install')) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</header>' +
      '<div class="gpn-install-tray gpn-hidden" id="gpnInstallTray">' +
        '<button type="button" class="gpn-install-btn" id="btnInstallApp" data-gpn-install-trigger="1">' +
          imgWithFallback(URLS.NAV_INSTALL, 'instal', 'Install App', 'gpn-install-ico') +
          '<span class="gpn-install-sep" aria-hidden="true"></span>' +
          '<span class="gpn-install-copy">' +
            '<span class="gpn-install-title" data-i18n="install_app">' + esc(t('install_app', 'Install GPN Central HUB App')) + '</span>' +
            '<span class="gpn-install-sub" data-i18n="install_auto_hide">' + esc(t('install_auto_hide', 'Disappears automatically once installed')) + '</span>' +
          '</span>' +
        '</button>' +
      '</div>';

    sweepBrokenImages(host);
    applyI18nToDom(host);
    syncTopbarActiveState();
    syncTopbarInstallState();
    observeTopbarHeight(host);
    return host;
  }

  window.addEventListener('hashchange', syncTopbarActiveState);
  window.addEventListener('resize', syncTopbarHeightVar, { passive: true });

  /* ==========================================================================
   * 06. BLOGGER-STYLE 3-ZONE CUSTOM HTML/CSS/JS WIDGET ENGINE & MARQUEE
   * ========================================================================== */
  function parseJsonArraySafe(raw) {
    if (Array.isArray(raw)) return raw;
    const s = String(raw || '').trim();
    if (!s) return [];
    if (s.startsWith('[')) {
      try {
        const arr = JSON.parse(s);
        return Array.isArray(arr) ? arr : [];
      } catch (e) {}
    }
    return s.split(',').map((x) => x.trim()).filter(Boolean);
  }

  function injectHtmlWithScripts(container, htmlCode) {
    container.innerHTML = htmlCode;
    const scripts = Array.from(container.querySelectorAll('script'));
    scripts.forEach((oldScript) => {
      const newScript = document.createElement('script');
      Array.from(oldScript.attributes).forEach((attr) => {
        newScript.setAttribute(attr.name, attr.value);
      });
      if (oldScript.textContent) newScript.textContent = oldScript.textContent;
      oldScript.parentNode.replaceChild(newScript, oldScript);
    });
    sweepBrokenImages(container);
  }

  function extractWidgetsForPageAndZone(bundle, pageKey, zoneName) {
    const rawList = (bundle && Array.isArray(bundle.widgets) && bundle.widgets.length)
      ? bundle.widgets
      : ((bundle && Array.isArray(bundle.banners)) ? bundle.banners : []);

    const pKey = String(pageKey || 'HOMEPAGE').trim().toUpperCase();
    const zKey = String(zoneName || 'TOP').trim().toUpperCase();

    return rawList.filter((w) => {
      if (!w) return false;
      const status = String(w.Status || w.status || 'ACTIVE').trim().toUpperCase();
      if (status !== 'ACTIVE') return false;
      if (!isWithinISTWindow(w.Start_Date || w.startDate, w.End_Date || w.endDate)) return false;

      const html = String(w.HTML_Code || w.Custom_HTML || w.Content_HTML || w.html || '').trim();
      if (!html) return false;

      const pages = parseJsonArraySafe(w.Target_Pages_JSON || w.Target_Pages || w.pages).map((x) => String(x).toUpperCase());
      const zones = parseJsonArraySafe(w.Target_Zones_JSON || w.Target_Zones || w.Zone || w.zone).map((x) => String(x).toUpperCase());

      const pageMatch = pages.includes('ALL') || pages.includes(pKey);
      const zoneMatch = zones.includes(zKey);
      return pageMatch && zoneMatch;
    }).sort((a, b) => (Number(a.Display_Order ?? a.Sort_Order ?? a.sortOrder ?? 50) - Number(b.Display_Order ?? b.Sort_Order ?? b.sortOrder ?? 50)));
  }

  function renderWidgetZoneDom(el, bundle, pageKey, zoneName) {
    if (!el) return;
    const items = extractWidgetsForPageAndZone(bundle, pageKey, zoneName);
    if (!items.length) {
      el.innerHTML = '';
      el.classList.add('gpn-hidden');
      return;
    }

    el.innerHTML = '';
    el.classList.remove('gpn-hidden');

    items.forEach((w) => {
      const mode = String(w.Render_Mode || w.Display_Mode || w.mode || 'RAW_HTML').trim().toUpperCase();
      const rawCode = String(w.HTML_Code || w.Custom_HTML || w.Content_HTML || w.html || '').trim();
      const block = document.createElement('div');
      block.className = 'gpn-widget-block';
      block.dataset.widgetId = String(w.Banner_ID || w.Widget_ID || w.id || '');

      if (mode === 'MARQUEE') {
        const plainLen = rawCode.replace(/<[^>]+>/g, '').length;
        const durSec = Math.max(18, Math.min(55, Math.round((plainLen + 20) * 0.24)));
        block.innerHTML =
          '<div class="gpn-marquee-bar" style="--gpn-marquee-dur:' + durSec + 's">' +
            '<div class="gpn-marquee-track"><span class="gpn-marquee-item">' + rawCode + '</span></div>' +
          '</div>';
        sweepBrokenImages(block);
      } else {
        injectHtmlWithScripts(block, rawCode);
      }
      el.appendChild(block);
    });
  }

  function initWidgets(pageKey, opts) {
    opts = opts || {};
    const zones = {
      TOP: document.getElementById(opts.topId || 'gpnZoneTop'),
      MIDDLE: document.getElementById(opts.middleId || 'gpnZoneMiddle'),
      BOTTOM: document.getElementById(opts.bottomId || 'gpnZoneBottom')
    };

    const paintAll = (bundle) => {
      WIDGET_ZONES.forEach((z) => {
        if (zones[z]) renderWidgetZoneDom(zones[z], bundle, pageKey, z);
      });
    };

    if (global.GPN && typeof global.GPN.getCachedPublicBundle === 'function') {
      paintAll(global.GPN.getCachedPublicBundle());
    }
    if (global.GPN && typeof global.GPN.getPublicBundle === 'function') {
      global.GPN.getPublicBundle({
        onFresh: (fresh, changed) => {
          if (changed) paintAll(fresh);
        }
      });
    }
  }

  function extractMarqueeAnnouncements(bundle) {
    const anns = (bundle && Array.isArray(bundle.announcements)) ? bundle.announcements : [];
    return anns.filter((a) => {
      const mode = String(a.Display_Mode || '').trim().toUpperCase();
      if (mode === 'MARQUEE') return true;
      const surfaces = parseJsonArraySafe(a.Target_Surfaces_JSON);
      return surfaces.some((s) => String(s || '').trim().toUpperCase() === 'TOP_MARQUEE');
    });
  }

  function renderMarqueeDom(barEl, bundle) {
    if (!barEl) return;
    const items = extractMarqueeAnnouncements(bundle);
    if (!items.length) {
      barEl.classList.add('gpn-hidden');
      barEl.innerHTML = '';
      return;
    }

    let approxChars = 0;
    const chunks = items.map((a) => {
      const title = String(a.Title || '').trim();
      const msgHtml = sanitizeRichHtml(a.Message || '');
      const ctaUrl = String(a.CTA_URL || '').trim();
      const ctaLabel = String(a.CTA_Label || '').trim();
      const prio = String(a.Priority || '').trim().toUpperCase();
      const badgeHtml = (a.Is_Pinned === true || String(a.Is_Pinned || '').toUpperCase() === 'TRUE')
        ? '<span class="gpn-marquee-badge">PINNED</span>'
        : ((prio === 'URGENT' || prio === 'HIGH') ? '<span class="gpn-marquee-badge">' + esc(prio) + '</span>' : '');
      const ctaHtml = (ctaUrl && /^https:\/\//i.test(ctaUrl) && ctaLabel)
        ? ' <a href="' + esc(ctaUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(ctaLabel) + '</a>'
        : '';
      approxChars += title.length + String(a.Message || '').replace(/<[^>]+>/g, '').length + ctaLabel.length + 12;
      return (
        '<span class="gpn-marquee-item">' +
          badgeHtml +
          (title ? '<strong>' + esc(title) + ':</strong> ' : '') +
          '<span>' + msgHtml + '</span>' +
          ctaHtml +
        '</span>'
      );
    });

    const durSec = Math.max(18, Math.min(55, Math.round(approxChars * 0.24)));
    barEl.style.setProperty('--gpn-marquee-dur', durSec + 's');
    barEl.innerHTML = '<div class="gpn-marquee-track">' + chunks.join('<span class="gpn-marquee-sep">✦</span>') + '</div>';
    barEl.classList.remove('gpn-hidden');
  }

  function initMarquee(targetId, opts) {
    opts = opts || {};
    if (opts.disabled) return;
    let barEl = targetId ? document.getElementById(targetId) : document.getElementById('gpnMarqueeBar');
    if (!barEl) {
      const anchor = document.querySelector('.gpn-topbar-wrap') || document.querySelector('.gpn-topbar');
      if (!anchor || !anchor.parentNode) return;
      barEl = document.createElement('div');
      barEl.id = 'gpnMarqueeBar';
      barEl.className = 'gpn-marquee-bar gpn-no-print gpn-hidden';
      barEl.setAttribute('role', 'region');
      barEl.setAttribute('aria-label', 'Important Announcements');
      anchor.parentNode.insertBefore(barEl, anchor.nextSibling);
    }

    if (global.GPN && typeof global.GPN.getCachedPublicBundle === 'function') {
      renderMarqueeDom(barEl, global.GPN.getCachedPublicBundle());
    }
    if (global.GPN && typeof global.GPN.getPublicBundle === 'function') {
      global.GPN.getPublicBundle({
        onFresh: (fresh, changed) => {
          if (changed || !barEl.innerHTML) renderMarqueeDom(barEl, fresh);
        }
      });
    }
  }

  /* ==========================================================================
   * 07. DYNAMIC SOCIALS HYDRATOR, POLICY LINKS & STRICT 2-LINE FIXED ANCHOR
   * ========================================================================== */
  function resolveSocialLogoUrl(pKey, customIconUrl) {
    const custom = String(customIconUrl || '').trim();
    if (custom && /^https:\/\/assets\.guidedpathnoida\.in/i.test(custom)) {
      return typeof REG.r2Url === 'function' ? REG.r2Url(custom) : custom;
    }
    const map = {
      youtube: 'youtube.png',
      whatsapp: 'whatsapp.png',
      'whatsapp-channel': 'whatsapp-channel.png',
      'whatsapp-catalogue': 'whatsapp.png',
      instagram: 'instagram.png',
      'instagram-dm': 'instagram-messenger.png',
      facebook: 'facebook.png',
      'facebook-group': 'facebook-group.png',
      messenger: 'facebook-messenger.png',
      threads: 'threads.png',
      x: 'x.png',
      pinterest: 'pinterest.png',
      'google-business': 'google-business-profile.png',
      'google-reviews': 'google-reviews.png',
      'google-maps': 'google-maps.png'
    };
    if (!map[pKey]) return '';
    return typeof REG.r2SocialUrl === 'function'
      ? REG.r2SocialUrl(map[pKey])
      : ((URLS.SOCIAL_ICON_BASE || '') + map[pKey]);
  }

  function renderSocialsIntoContainer(el, socials) {
    const mode = String(el.getAttribute('data-gpn-dynamic-socials') || 'cards').trim().toLowerCase();
    const useOfficialFallback = el.getAttribute('data-gpn-official-fallback') === '1';

    let list = Array.isArray(socials)
      ? socials.filter((s) => s && String(s.Status || 'ACTIVE').toUpperCase() === 'ACTIVE' && s.URL)
      : [];

    if (useOfficialFallback) {
      const looksLikeLegacySeed = list.length <= 4 && list.every((s) => /^LK000[1-4]$/i.test(String(s.Social_ID || '')));
      if (!list.length || looksLikeLegacySeed) {
        list = OFFICIAL_CHANNELS;
      }
    }

    if (!list.length) {
      el.innerHTML = '';
      el.classList.add('gpn-hidden');
      return;
    }

    el.classList.remove('gpn-hidden');
    if (mode === 'cards') {
      el.innerHTML =
        '<div class="gpn-social-card-grid">' +
        list.map((s) => {
          const pKey = String(s.Icon_Type || s.Platform || 'website').toLowerCase().replace(/\s+/g, '-');
          const iconSrc = resolveSocialLogoUrl(pKey, s.Icon_URL);
          const imgHtml = iconSrc
            ? imgWithFallback(iconSrc, pKey, s.Label || s.Platform || 'Channel')
            : '<img src="' + svgFallback(pKey) + '" alt="' + esc(s.Label || s.Platform || 'Channel') + '" loading="lazy" decoding="async">';
          return (
            '<a class="gpn-social-card" href="' + esc(s.URL) + '" target="_blank" rel="noopener noreferrer">' +
              imgHtml +
              '<div style="min-width:0">' +
                '<span class="gpn-social-card-title">' + esc(s.Label || s.Platform) + '</span>' +
                '<span class="gpn-social-card-desc">' + esc(s.Platform || 'Official Channel') + '</span>' +
              '</div>' +
            '</a>'
          );
        }).join('') +
        '</div>';
    } else {
      el.innerHTML =
        '<div class="gpn-social-strip">' +
        list.map((s) => {
          const pKey = String(s.Icon_Type || s.Platform || 'website').toLowerCase().replace(/\s+/g, '-');
          const iconSrc = resolveSocialLogoUrl(pKey, s.Icon_URL);
          const imgHtml = iconSrc
            ? imgWithFallback(iconSrc, pKey, s.Platform || 'Social')
            : '<img src="' + svgFallback(pKey) + '" alt="' + esc(s.Platform || 'Social') + '" loading="lazy" decoding="async">';
          return (
            '<a class="gpn-social-pill" href="' + esc(s.URL) + '" target="_blank" rel="noopener noreferrer" title="' + esc(s.Label || s.Platform) + '">' +
              imgHtml +
              '<span>' + esc(s.Label || s.Platform) + '</span>' +
            '</a>'
          );
        }).join('') +
        '</div>';
    }
    sweepBrokenImages(el);
  }

  function hydrateDynamicSocials(root) {
    const scope = root || document;
    const targets = Array.from(scope.querySelectorAll('[data-gpn-dynamic-socials]'));
    if (!targets.length) return;

    if (global.GPN && typeof global.GPN.getCachedPublicBundle === 'function') {
      const cached = global.GPN.getCachedPublicBundle();
      const cachedSocials = (cached && cached.footer && Array.isArray(cached.footer.socials)) ? cached.footer.socials : [];
      targets.forEach((el) => renderSocialsIntoContainer(el, cachedSocials));
    }

    if (global.GPN && typeof global.GPN.getPublicBundle === 'function') {
      global.GPN.getPublicBundle({
        onFresh: (fresh) => {
          const liveSocials = (fresh && fresh.footer && Array.isArray(fresh.footer.socials)) ? fresh.footer.socials : [];
          targets.forEach((el) => {
            if (document.contains(el)) renderSocialsIntoContainer(el, liveSocials);
          });
        }
      });
    }
  }

  function contextualPolicyLinks(keys) {
    const list = Array.isArray(keys) ? keys : ['privacy', 'refunds'];
    const isHi = getLang() === 'hi';
    return (
      '<div class="gpn-policy-inline">' +
      list.map((k) => {
        const p = POLICY_MAP[k];
        if (!p) return '';
        return '<a href="' + esc(resolvePage(p.hash)) + '">' + esc(isHi ? p.labelHi : p.label) + '</a>';
      }).filter(Boolean).join('<span>•</span>') +
      '</div>'
    );
  }

  function renderFooterDom(el, opts) {
    if (!el) return;
    opts = opts || {};
    const showReport = opts.hideReport !== true;

    el.innerHTML =
      '<div class="gpn-fixed-footer-anchor">' +
        (showReport
          ? '<div class="gpn-report-strip">' +
              '<button type="button" class="gpn-report-link" data-gpn-report-trigger="Footer">' +
                r2Icon(URLS.ICON_ERROR_REPORTS, 'icon-error-reports', 'gpn-r2-ico-xs') +
                '<span data-i18n="menu_report">' + esc(t('menu_report', 'Having trouble? Report an issue')) + '</span>' +
              '</button>' +
            '</div>'
          : '') +
        '<div class="gpn-serving-line">' +
          '<a href="' + esc(URLS.WEBSITE) + '" target="_blank" rel="noopener noreferrer">Guided Path Noida</a>, serving since 2019' +
        '</div>' +
      '</div>';
    sweepBrokenImages(el);
  }

  function initFooter(targetId, opts) {
    opts = opts || {};
    const el = document.getElementById(targetId || 'gpnFooter');
    if (!el) return;
    renderFooterDom(el, opts);
  }

  /* ==========================================================================
   * 08. UNIFIED PWA APP SHELL (BOTTOM NAV, LEFT RAIL & SLIDE-OUT DRAWER)
   * ========================================================================== */
  function renderAppShellIcon(it) {
    if (it && it.iconUrl) {
      return r2Icon(it.iconUrl, it.fallbackKey || it.id || 'logo', 'gpn-r2-ico-sm');
    }
    return '<span>' + esc((it && it.icon) || '•') + '</span>';
  }

  function renderAppShell(cfg) {
    cfg = cfg || {};
    const authRef = global.GPN && global.GPN.auth;
    const pushRef = global.GPN && global.GPN.push;
    const user = cfg.user || (authRef && authRef.getUser()) || {};
    const items = Array.isArray(cfg.items) ? cfg.items : [];
    const drawerExtras = Array.isArray(cfg.drawerItems) ? cfg.drawerItems : [];
    const onSelect = typeof cfg.onSelect === 'function' ? cfg.onSelect : () => {};

    document.body.classList.add('gpn-has-bottom-nav');

    ['gpnBottomNav', 'gpnDrawerBackdrop', 'gpnMenuDrawer'].forEach((id) => {
      const old = document.getElementById(id);
      if (old) old.remove();
    });

    const railEl = cfg.railId ? document.getElementById(cfg.railId) : null;
    if (railEl) {
      let railHtml = '<div class="gpn-rail-section">' + esc(cfg.railTitle || 'Navigation') + '</div>';
      items.forEach((it) => {
        if (it.href) {
          railHtml +=
            '<a class="gpn-nav-btn" href="' + esc(it.href) + '"' + (it.external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
              renderAppShellIcon(it) + '<span>' + esc(it.label) + '</span>' +
            '</a>';
        } else {
          railHtml +=
            '<button type="button" class="gpn-nav-btn" data-shell-id="' + esc(it.id) + '">' +
              renderAppShellIcon(it) + '<span>' + esc(it.label) + '</span>' +
              (it.badge ? '<span class="gpn-nav-badge" data-badge-for="' + esc(it.id) + '">' + esc(it.badge) + '</span>' : '') +
            '</button>';
        }
      });
      if (drawerExtras.length) {
        railHtml += '<div class="gpn-rail-section">Quick Links</div>';
        drawerExtras.forEach((ex) => {
          if (ex.href) {
            railHtml +=
              '<a class="gpn-nav-btn" href="' + esc(ex.href) + '"' + (ex.external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
                renderAppShellIcon(ex) + '<span>' + esc(ex.label) + '</span>' +
              '</a>';
          } else if (ex.id) {
            railHtml +=
              '<button type="button" class="gpn-nav-btn" data-shell-id="' + esc(ex.id) + '">' +
                renderAppShellIcon(ex) + '<span>' + esc(ex.label) + '</span>' +
              '</button>';
          }
        });
      }
      railEl.innerHTML = railHtml;
      sweepBrokenImages(railEl);
    }

    const bottomItems = Array.isArray(cfg.bottomItems) && cfg.bottomItems.length
      ? cfg.bottomItems.slice(0, 4)
      : items.slice(0, 4);

    const bnav = document.createElement('nav');
    bnav.id = 'gpnBottomNav';
    bnav.className = 'gpn-bottom-nav gpn-no-print';
    bnav.setAttribute('aria-label', 'App Navigation');

    let bHtml = bottomItems.map((it) => {
      const icoHtml = it.iconUrl
        ? r2Icon(it.iconUrl, it.fallbackKey || it.id || 'logo', 'gpn-r2-ico-sm')
        : '<span class="gpn-bnav-ico">' + esc(it.icon || '•') + '</span>';
      if (it.href) {
        return (
          '<a class="gpn-bnav-btn" href="' + esc(it.href) + '"' + (it.external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
            icoHtml +
            '<span class="gpn-bnav-lbl">' + esc(it.shortLabel || it.label) + '</span>' +
          '</a>'
        );
      }
      return (
        '<button type="button" class="gpn-bnav-btn" data-shell-id="' + esc(it.id) + '">' +
          icoHtml +
          '<span class="gpn-bnav-lbl">' + esc(it.shortLabel || it.label) + '</span>' +
          (it.badge ? '<span class="gpn-bnav-badge" data-badge-for="' + esc(it.id) + '">' + esc(it.badge) + '</span>' : '') +
        '</button>'
      );
    }).join('');

    const fifthLabel = cfg.moreLabel || t('nav_menu', 'Menu');
    bHtml +=
      '<button type="button" class="gpn-bnav-btn" id="gpnOpenMenuBtn">' +
        '<span class="gpn-bnav-ico">☰</span>' +
        '<span class="gpn-bnav-lbl">' + esc(fifthLabel) + '</span>' +
      '</button>';
    bnav.innerHTML = bHtml;
    document.body.appendChild(bnav);
    sweepBrokenImages(bnav);

    const backdrop = document.createElement('div');
    backdrop.id = 'gpnDrawerBackdrop';
    backdrop.className = 'gpn-drawer-backdrop gpn-no-print';

    const drawer = document.createElement('aside');
    drawer.id = 'gpnMenuDrawer';
    drawer.className = 'gpn-drawer gpn-no-print';
    drawer.setAttribute('aria-label', 'Menu Drawer');

    const overflowItems = items.slice(4);
    const isStaff = ['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(String(user.role || '').toUpperCase());

    let dItemsHtml = '';
    if (overflowItems.length) {
      dItemsHtml += overflowItems.map((it) =>
        '<button type="button" class="gpn-drawer-item" data-shell-id="' + esc(it.id) + '">' +
          renderAppShellIcon(it) + '<span>' + esc(it.label) + '</span>' +
        '</button>'
      ).join('');
      dItemsHtml += '<hr class="gpn-divider">';
    }

    drawerExtras.forEach((ex) => {
      if (ex.href) {
        dItemsHtml +=
          '<a class="gpn-drawer-item" href="' + esc(ex.href) + '"' + (ex.external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
            renderAppShellIcon(ex) + '<span>' + esc(ex.label) + '</span>' +
          '</a>';
      } else if (ex.id) {
        dItemsHtml +=
          '<button type="button" class="gpn-drawer-item" data-shell-id="' + esc(ex.id) + '">' +
            renderAppShellIcon(ex) + '<span>' + esc(ex.label) + '</span>' +
          '</button>';
      }
    });

    const existingNavPool = items.concat(drawerExtras).filter(Boolean);
    const hasDrawerMatch = (hrefNeedle, idSet, labelNeedle) => existingNavPool.some((ex) => {
      const h = String(ex.href || '').toLowerCase();
      const id = String(ex.id || '').toLowerCase();
      const lbl = String(ex.label || '').toLowerCase();
      if (hrefNeedle && h.indexOf(hrefNeedle) >= 0 && (hrefNeedle !== 'index.html' || h.indexOf('digital') < 0)) return true;
      if (idSet && idSet.includes(id)) return true;
      if (labelNeedle && lbl.indexOf(labelNeedle) >= 0) return true;
      return false;
    });
    const hasHomeExtra = hasDrawerMatch('index.html', [], '');
    const hasResourcesExtra = hasDrawerMatch('resources.html', ['hubs', 'resources'], 'resources hub');
    const hasScheduleExtra = hasDrawerMatch('schedule.html', ['schedule'], 'class schedule');
    const hasDigitalExtra = hasDrawerMatch('digital/', ['digital'], 'rules & info');

    dItemsHtml +=
      (!hasHomeExtra
        ? '<a class="gpn-drawer-item" href="' + esc(homeHref()) + '">' + r2Icon(URLS.NAV_HOME, 'nav-home', 'gpn-r2-ico-sm') + '<span>' + esc(t('nav_home', 'App Home')) + '</span></a>'
        : '') +
      (!hasResourcesExtra
        ? '<a class="gpn-drawer-item" href="' + esc(resolvePage('resources.html')) + '">' + r2Icon(URLS.ICON_STUDY_FILES, 'icon-study-files', 'gpn-r2-ico-sm') + '<span>' + esc(t('menu_hubs', 'Resources Hub')) + '</span></a>'
        : '') +
      (!hasScheduleExtra
        ? '<a class="gpn-drawer-item" href="' + esc(resolvePage('schedule.html')) + '">' + r2Icon(URLS.ICON_CLASS_SCHEDULES, 'icon-class-schedules', 'gpn-r2-ico-sm') + '<span>Live Class Schedule</span></a>'
        : '') +
      (!hasDigitalExtra
        ? '<a class="gpn-drawer-item" href="' + esc(resolvePage('digital/index.html')) + '">' + r2Icon(URLS.ICON_INFO_ABOUT, 'info-about', 'gpn-r2-ico-sm') + '<span>' + esc(t('menu_digital', 'Rules & Info Hub')) + '</span></a>'
        : '') +
      '<a class="gpn-drawer-item" href="' + esc(URLS.WEBSITE) + '" target="_blank" rel="noopener noreferrer">' + r2Icon(URLS.NAV_WEBSITE, 'nav-website', 'gpn-r2-ico-sm') + '<span>' + esc(URLS.WEBSITE_LABEL) + '</span></a>' +
      (user && user.userId
        ? '<button type="button" class="gpn-drawer-item" id="gpnDrawerPushBtn">' +
            r2Icon(URLS.ICON_ANNOUNCEMENTS, 'icon-announcements', 'gpn-r2-ico-sm') +
            '<span style="flex:1">' + esc(t('menu_alerts', 'App Notifications')) + '</span>' +
            '<span id="gpnDrawerPushTag" class="gpn-txt-muted" style="font-size:0.74rem;font-weight:700">...</span>' +
          '</button>' +
          '<button type="button" class="gpn-drawer-item" id="gpnDrawerProfileBtn">' + r2Icon(URLS.ICON_PROFILE, 'icon-profile', 'gpn-r2-ico-sm') + '<span>' + esc(t('menu_profile', 'My Profile & Password')) + '</span></button>'
        : '') +
      '<div class="gpn-between" style="padding:6px 2px">' +
        '<span class="gpn-muted" style="font-weight:600">Language / भाषा</span>' +
        renderLangSwitchHtml() +
      '</div>' +
      '<button type="button" class="gpn-drawer-item" id="gpnDrawerHelpBtn">' + r2Icon(URLS.NAV_HELP, 'nav-help', 'gpn-r2-ico-sm') + '<span>' + esc(t('menu_help', 'Quick Help Guide')) + '</span></button>' +
      (!isStaff
        ? '<button type="button" class="gpn-drawer-item" id="gpnDrawerReportBtn">' + r2Icon(URLS.ICON_ERROR_REPORTS, 'icon-error-reports', 'gpn-r2-ico-sm') + '<span>' + esc(t('menu_report', 'Having trouble? Report an issue')) + '</span></button>'
        : '') +
      (user && user.userId
        ? '<button type="button" class="gpn-drawer-item danger" id="gpnDrawerLogoutBtn">' + r2Icon(URLS.ICON_LOGOUT, 'icon-logout', 'gpn-r2-ico-sm') + '<span>' + esc(t('logout', 'Logout')) + '</span></button>'
        : '');

    drawer.innerHTML =
      '<div class="gpn-drawer-head">' +
        '<a class="gpn-brand gpn-brand-home" href="' + esc(homeHref()) + '" style="text-decoration:none">' +
          '<img src="' + esc(resolveAsset(URLS.HUB_EMBLEM || 'assets/icons/hub-emblem.png')) + '" alt="GPN Central HUB" data-fallback-key="logo">' +
          '<div class="gpn-brand-text"><div class="gpn-brand-title">GPN Central HUB</div><div class="gpn-brand-sub">v' + esc(VERSION) + '</div></div>' +
        '</a>' +
        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="gpnDrawerCloseBtn" aria-label="Close menu">✕</button>' +
      '</div>' +
      '<div class="gpn-drawer-body">' +
        (user && user.userId
          ? '<div class="gpn-drawer-profile">' +
              '<div style="font-weight:700;color:var(--gpn-cyan-bright);font-size:1rem">' + esc(user.fullName || user.displayName || user.name || user.userId) + '</div>' +
              '<div class="gpn-muted" style="font-size:0.8rem;margin-top:2px">' + esc(user.userId) + ' &middot; ' + esc(humanLabel(user.role)) + (user.className ? ' &middot; ' + esc(user.className) : '') + '</div>' +
            '</div>'
          : '') +
        dItemsHtml +
      '</div>';

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);
    sweepBrokenImages(drawer);

    async function syncDrawerPushTag() {
      const tag = document.getElementById('gpnDrawerPushTag');
      if (!tag || !pushRef) return;
      const on = await pushRef.isSubscribed();
      tag.textContent = on ? 'ON' : 'OFF';
      tag.className = on ? 'gpn-txt-ok' : 'gpn-txt-muted';
    }

    function openDrawer() {
      backdrop.classList.add('open');
      drawer.classList.add('open');
      syncBodyScrollLock();
      syncDrawerPushTag();
    }
    function closeDrawer() {
      backdrop.classList.remove('open');
      drawer.classList.remove('open');
      syncBodyScrollLock();
    }

    document.getElementById('gpnOpenMenuBtn').addEventListener('click', openDrawer);
    document.getElementById('gpnDrawerCloseBtn').addEventListener('click', closeDrawer);
    backdrop.addEventListener('click', closeDrawer);

    const pushBtn = document.getElementById('gpnDrawerPushBtn');
    if (pushBtn && pushRef) {
      pushBtn.addEventListener('click', async () => {
        pushBtn.disabled = true;
        await pushRef.toggle();
        pushBtn.disabled = false;
        syncDrawerPushTag();
      });
    }

    const profBtn = document.getElementById('gpnDrawerProfileBtn');
    if (profBtn) profBtn.addEventListener('click', () => { closeDrawer(); if (global.GPN && global.GPN.openProfileModal) global.GPN.openProfileModal(); });

    const helpBtn = document.getElementById('gpnDrawerHelpBtn');
    if (helpBtn) helpBtn.addEventListener('click', () => { closeDrawer(); openHelp(cfg.helpTopic || 'home'); });

    const repBtn = document.getElementById('gpnDrawerReportBtn');
    if (repBtn) repBtn.addEventListener('click', () => { closeDrawer(); if (global.GPN && global.GPN.openReportErrorModal) global.GPN.openReportErrorModal(cfg.pageName || document.title, 'Menu'); });

    const outBtn = document.getElementById('gpnDrawerLogoutBtn');
    if (outBtn) outBtn.addEventListener('click', () => { closeDrawer(); if (global.GPN && global.GPN.auth) global.GPN.auth.logout(); });

    function setActive(id) {
      document.querySelectorAll('[data-shell-id]').forEach((el) => {
        el.classList.toggle('active', el.dataset.shellId === id);
      });
    }

    function wireClicks(rootEl) {
      if (!rootEl) return;
      rootEl.querySelectorAll('[data-shell-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.shellId;
          closeDrawer();
          setActive(id);
          onSelect(id);
        });
      });
    }
    wireClicks(railEl);
    wireClicks(bnav);
    wireClicks(drawer);

    return {
      openDrawer,
      closeDrawer,
      setActive,
      updateBadge(id, count) {
        document.querySelectorAll('[data-badge-for="' + id + '"]').forEach((b) => {
          b.textContent = count > 0 ? String(count) : '';
          b.style.display = count > 0 ? 'inline-flex' : 'none';
        });
      }
    };
  }

  /* ==========================================================================
   * 09. PURE-WHITE A4 PDF ENGINE, SVG CHART & PAINT-READY / SCROLL-REVEAL
   * ========================================================================== */
  function printPureWhitePdf(title, bodyHtml, opts) {
    opts = opts || {};
    const win = window.open('', '_blank', 'width=860,height=920');
    if (!win) {
      toast('Please allow popups in your browser to print or save as PDF.', 'warn');
      return;
    }
    const css =
      "@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap');" +
      '@page{size:A4;margin:14mm}' +
      '*{box-sizing:border-box}' +
      'html,body{margin:0;padding:0;background:#FFFFFF !important;color:#111827;font-family:"Segoe UI",Roboto,"Noto Sans Devanagari",Arial,sans-serif;font-size:13px;line-height:1.48}' +
      '.wrap{max-width:790px;margin:0 auto;padding:18px 20px;background:#FFFFFF}' +
      'h1,h2,h3,h4{color:#0A192F;margin:0 0 8px;font-weight:800}' +
      'a{color:#0A192F;text-decoration:underline}' +
      '.hdr{display:flex;align-items:center;justify-content:space-between;gap:14px;border-bottom:2px solid #0A192F;padding-bottom:10px;margin-bottom:14px}' +
      '.hdr-left{display:flex;align-items:center;gap:12px}' +
      '.hdr img{width:54px;height:54px;border-radius:50%;border:2px solid #0A192F;object-fit:cover}' +
      '.box{border:1px solid #CBD5E1;border-radius:4px;padding:10px 12px;margin-bottom:12px;background:#FFFFFF;break-inside:avoid}' +
      '.meta{font-size:11.5px;color:#334155}' +
      'table{width:100%;border-collapse:collapse;margin:10px 0;font-size:12.5px;background:#FFFFFF}' +
      'th,td{border:1px solid #CBD5E1;padding:7px 9px;text-align:left;background:#FFFFFF;color:#111827;vertical-align:top}' +
      'thead th{background:#FFFFFF !important;color:#0A192F !important;font-weight:800;border-bottom:2px solid #0A192F !important}' +
      '.no-print{display:flex;justify-content:flex-end;gap:8px;padding:10px 20px;border-bottom:1px solid #E2E8F0;background:#F8FAFC}' +
      '.pbtn{padding:8px 16px;border-radius:4px;border:1px solid #0A192F;background:#FFFFFF;color:#0A192F;font-weight:700;cursor:pointer}' +
      '.pbtn-main{background:#0A192F;color:#FFFFFF}' +
      '@media print{.no-print{display:none !important}.wrap{padding:0}}';

    win.document.open();
    win.document.write(
      '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>' + esc(title || 'Guided Path Noida Document') + '</title>' +
      '<style>' + css + (opts.extraCss || '') + '</style></head><body>' +
      '<div class="no-print">' +
        '<button class="pbtn pbtn-main" onclick="window.print()">Print / Save as PDF</button>' +
        '<button class="pbtn" onclick="window.close()">✕ Close</button>' +
      '</div>' +
      '<div class="wrap">' + bodyHtml + '</div>' +
      '</body></html>'
    );
    win.document.close();
  }

  function renderSvgTrendChart(points, opts) {
    opts = opts || {};
    const data = Array.isArray(points) ? points : [];
    if (!data.length) {
      return '<div class="gpn-center gpn-muted">No test scores available yet for trend graph.</div>';
    }
    const printMode = Boolean(opts.printMode);
    const W = 560, H = 200, padL = 38, padR = 16, padT = 18, padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const axisClr = printMode ? '#475569' : '#64748B';
    const gridClr = printMode ? '#E2E8F0' : 'rgba(56,189,248,0.16)';
    const textClr = printMode ? '#111827' : '#CBD5E1';
    const minorClr = printMode ? '#0369A1' : '#38BDF8';
    const majorClr = printMode ? '#B45309' : '#FBBF24';

    const xAt = (i) => padL + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
    const yAt = (pct) => padT + plotH - (Math.max(0, Math.min(100, Number(pct) || 0)) / 100) * plotH;

    let grid = '';
    [0, 25, 50, 75, 100].forEach((v) => {
      const y = yAt(v).toFixed(1);
      grid += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="' + gridClr + '" stroke-width="1"/>';
      grid += '<text x="' + (padL - 6) + '" y="' + (Number(y) + 4) + '" text-anchor="end" font-size="10" fill="' + axisClr + '">' + v + '%</text>';
    });

    const majorPts = [];
    let dots = '';
    let xLabels = '';
    const step = Math.max(1, Math.ceil(data.length / 7));

    data.forEach((pt, idx) => {
      const x = xAt(idx);
      const y = yAt(pt.pct);
      const isMajor = String(pt.type || '').toUpperCase() === 'MAJOR';
      if (isMajor) majorPts.push(x.toFixed(1) + ',' + y.toFixed(1));

      const fill = isMajor ? majorClr : minorClr;
      dots += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (isMajor ? '5.5' : '4') + '" fill="' + fill + '" stroke="' + (printMode ? '#FFF' : '#0A192F') + '" stroke-width="1.5">' +
        '<title>' + esc((pt.label || '') + ': ' + Math.round(Number(pt.pct) || 0) + '% (' + (isMajor ? 'Major' : 'Minor') + ')') + '</title></circle>';

      if (idx % step === 0 || idx === data.length - 1) {
        const lbl = String(pt.label || '').slice(0, 10);
        xLabels += '<text x="' + x.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="9.5" fill="' + textClr + '">' + esc(lbl) + '</text>';
      }
    });

    const allLine = data.map((pt, i) => xAt(i).toFixed(1) + ',' + yAt(pt.pct).toFixed(1)).join(' ');

    return (
      '<div style="width:100%;overflow:hidden">' +
        '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block" role="img" aria-label="Minor and Major Test Performance Chart">' +
          grid +
          '<polyline fill="none" stroke="' + minorClr + '" stroke-opacity="0.45" stroke-width="2" points="' + allLine + '"/>' +
          (majorPts.length > 1 ? '<polyline fill="none" stroke="' + majorClr + '" stroke-width="2.5" stroke-dasharray="5,3" points="' + majorPts.join(' ') + '"/>' : '') +
          dots + xLabels +
        '</svg>' +
        '<div style="display:flex;gap:14px;justify-content:center;font-size:0.78rem;color:' + textClr + ';margin-top:4px">' +
          '<span><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + minorClr + ';margin-right:4px"></span>Minor Tests</span>' +
          '<span><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + majorClr + ';margin-right:4px"></span>Major Tests</span>' +
        '</div>' +
      '</div>'
    );
  }

  let _animTriggered = false;
  function triggerPaintReadyAnimations() {
    if (_animTriggered) return;
    _animTriggered = true;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.documentElement.classList.add('gpn-anim-ready');
      });
    });
  }

  function schedulePaintReadyAnimations() {
    const dominoImgs = Array.from(document.querySelectorAll('.gpn-domino:not(.gpn-scroll-reveal) img')).slice(0, 6);
    if (!dominoImgs.length) {
      triggerPaintReadyAnimations();
      return;
    }

    const failsafe = setTimeout(triggerPaintReadyAnimations, 1200);
    const waiters = dominoImgs.map((img) => {
      if (img.complete) {
        return typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve();
      }
      return new Promise((resolve) => {
        const done = () => {
          if (typeof img.decode === 'function') {
            img.decode().catch(() => {}).finally(resolve);
          } else {
            resolve();
          }
        };
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', resolve, { once: true });
      });
    });

    Promise.all(waiters).then(() => {
      clearTimeout(failsafe);
      triggerPaintReadyAnimations();
    });
  }

  let _scrollRevealArmed = false;
  function initScrollReveal(root) {
    const targets = Array.from((root || document).querySelectorAll('.gpn-domino.gpn-scroll-reveal:not(.is-inview)'));
    if (!targets.length) return;

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver !== 'function') {
      document.documentElement.classList.add('gpn-reveal-fallback');
      targets.forEach((el) => el.classList.add('is-inview'));
      return;
    }

    function startObserving() {
      const obs = new IntersectionObserver((entries) => {
        let batchIdx = 0;
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          if (!el.classList.contains('is-inview')) {
            el.style.setProperty('--reveal-i', String(batchIdx));
            batchIdx++;
            el.classList.add('is-inview');
          }
          obs.unobserve(el);
        });
      }, {
        root: null,
        rootMargin: '0px 0px -24px 0px',
        threshold: 0.06
      });

      targets.forEach((el) => obs.observe(el));

      /* Safety sweep if an element is already above viewport bottom after layout shift */
      setTimeout(() => {
        const vh = window.innerHeight || document.documentElement.clientHeight || 800;
        let bi = 0;
        targets.forEach((el) => {
          if (el.classList.contains('is-inview')) return;
          const r = el.getBoundingClientRect();
          if (r.top < vh - 20) {
            el.style.setProperty('--reveal-i', String(bi++));
            el.classList.add('is-inview');
            obs.unobserve(el);
          }
        });
      }, 350);
    }

    if (document.documentElement.classList.contains('gpn-splash-active') && !_scrollRevealArmed) {
      _scrollRevealArmed = true;
      const mo = new MutationObserver(() => {
        if (!document.documentElement.classList.contains('gpn-splash-active')) {
          mo.disconnect();
          requestAnimationFrame(startObserving);
        }
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      setTimeout(() => {
        try { mo.disconnect(); } catch (e) {}
        if (!document.documentElement.classList.contains('gpn-splash-active')) startObserving();
      }, 6800);
      return;
    }
    startObserving();
  }

  /* ==========================================================================
   * 10. GLOBAL DELEGATED LISTENERS (140ms .is-pressed, Ripple, Teacher, Lang)
   * ========================================================================== */
  const PRESS_SELECTOR = [
    '.gpn-btn', '.gpn-portal-card', '.gpn-qlink-card', '.gpn-resource-card',
    '.gpn-promo-strip', '.gpn-yt-bar', '.gpn-nav-ico-btn', '.gpn-tb-ios-install',
    '.gpn-install-btn', '.gpn-glance-pill', '.gpn-tab-btn', '.gpn-cat-btn',
    '.gpn-channel-btn', '.gpn-social-card', '.gpn-social-pill', '.gpn-bnav-btn',
    '.gpn-nav-btn', '.gpn-drawer-item', '.gpn-help-btn', '.gpn-resume-pill',
    '.gpn-role-tab', '.gpn-day-pill', '.gpn-check-pill', '.gpn-wa-fab',
    '.gpn-lang-btn', '.gpn-row.is-clickable', '.board-btn', '.dh-dept-card',
    '.gpn-report-link', '.gpn-launcher-card'
  ].join(', ');

  const RIPPLE_SELECTOR = '.gpn-btn, .gpn-portal-card, .gpn-qlink-card, .gpn-resource-card, .gpn-promo-strip, .gpn-yt-bar, .gpn-install-btn, .gpn-glance-pill, .gpn-channel-btn, .gpn-cat-btn, .board-btn';

  function spawnTouchRipple(target, ev) {
    if (!target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height, 44);
    const dot = document.createElement('span');
    dot.className = 'gpn-ripple-dot';
    dot.style.width = size + 'px';
    dot.style.height = size + 'px';
    const x = (ev.clientX ? ev.clientX - rect.left : rect.width / 2) - size / 2;
    const y = (ev.clientY ? ev.clientY - rect.top : rect.height / 2) - size / 2;
    dot.style.left = x + 'px';
    dot.style.top = y + 'px';
    target.appendChild(dot);
    setTimeout(() => dot.remove(), 540);
  }

  document.addEventListener('pointerdown', (e) => {
    const pressTarget = e.target.closest(PRESS_SELECTOR);
    if (pressTarget && !pressTarget.disabled) {
      pressTarget.classList.add('is-pressed');
      if (pressTarget._gpnPressTimer) clearTimeout(pressTarget._gpnPressTimer);
      pressTarget._gpnPressTimer = setTimeout(() => {
        pressTarget.classList.remove('is-pressed');
        pressTarget._gpnPressTimer = null;
      }, 140);
    }

    const ripTarget = e.target.closest(RIPPLE_SELECTOR);
    if (ripTarget && !ripTarget.disabled) {
      spawnTouchRipple(ripTarget, e);
    }
  }, { passive: true });

  document.addEventListener('click', (e) => {
    const langBtn = e.target.closest('.gpn-lang-btn');
    if (langBtn && langBtn.dataset.lang) {
      setLang(langBtn.dataset.lang);
      return;
    }

    const teacherBtn = e.target.closest('[data-gpn-teacher]');
    if (teacherBtn) {
      e.preventDefault();
      e.stopPropagation();
      openTeacherPopover(teacherBtn.getAttribute('data-gpn-teacher'));
      return;
    }

    const instBtn = e.target.closest('[data-gpn-install-trigger]');
    if (instBtn) {
      e.preventDefault();
      if (global.GPN && global.GPN.pwa) global.GPN.pwa.promptInstall();
      return;
    }

    const helpBtn = e.target.closest('[data-gpn-help]');
    if (helpBtn) {
      e.preventDefault();
      e.stopPropagation();
      openHelp(helpBtn.getAttribute('data-gpn-help'));
      return;
    }

    const pwBtn = e.target.closest('[data-pw-toggle]');
    if (pwBtn) {
      const targetId = pwBtn.getAttribute('data-pw-toggle');
      const inp = document.getElementById(targetId);
      if (inp) {
        const isPw = inp.type === 'password';
        inp.type = isPw ? 'text' : 'password';
        pwBtn.innerHTML = isPw ? SVG_EYE_OFF : SVG_EYE_OPEN;
      }
      return;
    }

    const repBtn = e.target.closest('[data-gpn-report-trigger]');
    if (repBtn) {
      e.preventDefault();
      if (global.GPN && global.GPN.openReportErrorModal) {
        global.GPN.openReportErrorModal(document.title, repBtn.getAttribute('data-gpn-report-trigger') || 'General');
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const exitBd = document.getElementById('gpnExitGuardBackdrop');
      if (exitBd) {
        const stayBtn = document.getElementById('gpnExitStayBtn');
        if (stayBtn) stayBtn.click();
        return;
      }
      if (document.getElementById('gpnTeacherPopBackdrop')) {
        closeTeacherPopover();
        return;
      }
      const conf = document.getElementById('gpnConfirmBackdrop');
      if (conf) {
        const cancel = document.getElementById('gpnConfCancel');
        if (cancel) cancel.click();
        return;
      }
      const modal = document.getElementById('gpnModalBackdrop');
      if (modal && modal.dataset.locked !== 'true') {
        closeModal();
        return;
      }
      const drawer = document.querySelector('.gpn-drawer.open');
      if (drawer) {
        drawer.classList.remove('open');
        const bd = document.getElementById('gpnDrawerBackdrop');
        if (bd) bd.classList.remove('open');
        syncBodyScrollLock();
      }
    }
  });

  function stripDiagonalArrows(root) {
    try {
      const scope = root || document.body;
      if (!scope) return;
      scope.querySelectorAll('.res-card-ext').forEach((el) => {
        if (el.textContent && el.textContent.indexOf('\u2197') >= 0) {
          el.textContent = '\u203A';
        }
      });
      const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        const val = node.nodeValue;
        if (!val || val.indexOf('\u2197') < 0) continue;
        const p = node.parentElement;
        if (!p || p.closest('script, style, textarea, input, code, pre')) continue;
        node.nodeValue = val.replace(/\s*\u2197/g, '');
      }
    } catch (e) {}
  }

  let _arrowRaf = null;
  function initDiagonalArrowGuard() {
    stripDiagonalArrows(document.body);
    if (typeof MutationObserver !== 'function' || !document.body) return;
    const mo = new MutationObserver(() => {
      if (_arrowRaf) return;
      _arrowRaf = requestAnimationFrame(() => {
        _arrowRaf = null;
        stripDiagonalArrows(document.body);
      });
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  window.addEventListener('gpn:langchange', () => {
    requestAnimationFrame(() => stripDiagonalArrows(document.body));
  });

  /* ==========================================================================
   * 11. GLOBAL PWA & MOBILE BACK-BUTTON EXIT CONFIRMATION GUARD (v2026.5.4)
   * ========================================================================== */
  const backGuard = (() => {
    let initialized = false;
    let enabled = true;
    let sentinelArmed = false;
    let gestureActivated = false;
    let allowRealExit = false;
    let rearmCooldownTimer = null;
    let lastHash = String(window.location.hash || '');

    function armSentinel(fromGesture) {
      if (!enabled || isEmbedMode() || allowRealExit) return;
      try {
        const st = window.history.state;
        if (st && st.gpnBackGuard === true) {
          if (fromGesture && !gestureActivated) {
            gestureActivated = true;
            window.history.replaceState({ gpnBase: true, activated: true }, document.title, window.location.href);
            window.history.pushState({ gpnBackGuard: true, activated: true, ts: Date.now() }, document.title, window.location.href);
          }
          sentinelArmed = true;
          return;
        }
        if (fromGesture) gestureActivated = true;
        window.history.pushState(
          { gpnBackGuard: true, activated: Boolean(gestureActivated), ts: Date.now() },
          document.title,
          window.location.href
        );
        sentinelArmed = true;
      } catch (e) {}
    }

    function closeOpenOverlayFirst() {
      if (document.getElementById('gpnTeacherPopBackdrop')) {
        closeTeacherPopover();
        return true;
      }
      const conf = document.getElementById('gpnConfirmBackdrop');
      if (conf) {
        const cancel = document.getElementById('gpnConfCancel');
        if (cancel) cancel.click();
        return true;
      }
      const modal = document.getElementById('gpnModalBackdrop');
      if (modal) {
        if (modal.dataset.locked !== 'true') closeModal();
        return true;
      }
      const drawer = document.querySelector('.gpn-drawer.open');
      if (drawer) {
        drawer.classList.remove('open');
        const bd = document.getElementById('gpnDrawerBackdrop');
        if (bd) bd.classList.remove('open');
        syncBodyScrollLock();
        return true;
      }
      return false;
    }

    function closeExitConfirmPopup() {
      const old = document.getElementById('gpnExitGuardBackdrop');
      if (old) old.remove();
      syncBodyScrollLock();
    }

    function openExitConfirmPopup() {
      if (document.getElementById('gpnExitGuardBackdrop')) return;
      const isHi = getLang() === 'hi';
      const inExam = document.body.classList.contains('exam-room-active');
      const onHome = isHomePage();
      const onAdmission = /admission\.html/i.test(String(window.location.pathname || ''));

      let title = isHi ? 'GPN Central HUB से बाहर निकलें?' : 'Exit GPN Central HUB?';
      let msg = isHi
        ? 'क्या आप वाकई ऐप से बाहर निकलना चाहते हैं?'
        : 'Are you sure you want to exit the app?';
      let exitLabel = isHi ? 'ऐप बंद करें' : 'Exit App';
      const stayLabel = isHi ? 'यहीं रहें' : 'Stay in App';
      const homeLabel = isHi ? 'होम पर जाएं' : 'Go to Home';

      if (inExam) {
        title = isHi ? 'परीक्षा चल रही है — बाहर निकलें?' : 'Exam in Progress — Leave?';
        msg = isHi
          ? 'आपकी ऑनलाइन परीक्षा अभी चल रही है। बाहर निकलने पर आपका टाइमर चलता रहेगा।'
          : 'Your timed Online Exam is currently active. Leaving now may cause you to lose progress.';
        exitLabel = isHi ? 'फिर भी बाहर निकलें' : 'Leave Anyway';
      } else if (onAdmission) {
        title = isHi ? 'एडमिशन फॉर्म छोड़ें?' : 'Leave Admission Form?';
        msg = isHi
          ? 'क्या आप वाकई इस फॉर्म से बाहर निकलना चाहते हैं? बिना सबमिट किए गए विवरण हट सकते हैं।'
          : 'Are you sure you want to leave the admission form? Any unsaved entries may be lost.';
        exitLabel = isHi ? 'बाहर निकलें' : 'Leave Page';
      } else if (!onHome) {
        title = isHi ? 'ऐप से बाहर निकलें?' : 'Leave This Screen?';
        msg = isHi
          ? 'क्या आप वाकई इस पेज से वापस जाना चाहते हैं, या ऐप के होम पेज पर जाना चाहते हैं?'
          : 'Would you like to go back, or return to GPN Central HUB Home?';
        exitLabel = isHi ? 'वापस / बाहर जाएं' : 'Exit / Back';
      }

      const bd = document.createElement('div');
      bd.id = 'gpnExitGuardBackdrop';
      bd.className = 'gpn-modal-backdrop gpn-confirm-backdrop is-centered-zoom gpn-no-print';
      bd.innerHTML =
        '<div class="gpn-modal gpn-modal-sm" role="alertdialog" aria-modal="true" aria-label="' + esc(title) + '">' +
          '<div class="gpn-modal-head">' +
            '<h3 class="gpn-card-title">' + r2Icon(URLS.ICON_ERROR_REPORTS, 'icon-error-reports', 'gpn-r2-ico-sm') + '<span>' + esc(title) + '</span></h3>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="gpnExitCloseX" aria-label="Close">✕</button>' +
          '</div>' +
          '<div class="gpn-modal-body">' +
            '<p style="margin:0;font-size:0.9rem;line-height:1.52">' + esc(msg) + '</p>' +
          '</div>' +
          '<div class="gpn-modal-foot" style="flex-wrap:wrap;gap:7px">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="gpnExitStayBtn">' + esc(stayLabel) + '</button>' +
            (!onHome && !inExam
              ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="gpnExitHomeBtn">' + r2Icon(URLS.NAV_HOME, 'nav-home', 'gpn-r2-ico-xs') + '<span>' + esc(homeLabel) + '</span></button>'
              : '') +
            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="gpnExitLeaveBtn">' + esc(exitLabel) + '</button>' +
          '</div>' +
        '</div>';

      document.body.appendChild(bd);
      sweepBrokenImages(bd);
      syncBodyScrollLock();

      function stayHere() {
        closeExitConfirmPopup();
        allowRealExit = false;
        armSentinel(true);
      }

      function exitNow() {
        allowRealExit = true;
        sentinelArmed = false;
        closeExitConfirmPopup();

        const beforeHref = window.location.href;
        let unloaded = false;
        const onUnload = () => { unloaded = true; };
        window.addEventListener('pagehide', onUnload, { once: true });
        window.addEventListener('beforeunload', onUnload, { once: true });

        try { window.history.back(); } catch (e) {}

        setTimeout(() => {
          if (unloaded || window.location.href !== beforeHref) return;
          try { window.close(); } catch (e) {}

          setTimeout(() => {
            if (unloaded || window.location.href !== beforeHref || document.visibilityState === 'hidden') return;
            toast(
              isHi ? 'ऐप बंद करने के लिए एक बार और Back दबाएँ' : 'Press Back once more to close GPN Central HUB',
              'warn'
            );

            if (rearmCooldownTimer) clearTimeout(rearmCooldownTimer);
            rearmCooldownTimer = setTimeout(() => {
              rearmCooldownTimer = null;
              if (document.visibilityState === 'visible') {
                allowRealExit = false;
                armSentinel(true);
              }
            }, 5000);
          }, 120);
        }, 220);
      }

      document.getElementById('gpnExitStayBtn').addEventListener('click', stayHere);
      document.getElementById('gpnExitCloseX').addEventListener('click', stayHere);
      document.getElementById('gpnExitLeaveBtn').addEventListener('click', exitNow);
      const homeBtn = document.getElementById('gpnExitHomeBtn');
      if (homeBtn) {
        homeBtn.addEventListener('click', () => {
          allowRealExit = true;
          closeExitConfirmPopup();
          window.location.href = homeHref();
        });
      }
      bd.addEventListener('click', (e) => { if (e.target === bd) stayHere(); });
    }

    function init() {
      if (initialized || isEmbedMode()) return;
      initialized = true;
      lastHash = String(window.location.hash || '');

      try {
        if (!window.history.state || (!window.history.state.gpnBase && !window.history.state.gpnBackGuard)) {
          window.history.replaceState({ gpnBase: true }, document.title, window.location.href);
        }
      } catch (e) {}

      armSentinel(false);

      const armOnFirstGesture = () => {
        if (enabled && !allowRealExit && !gestureActivated) {
          armSentinel(true);
        }
      };
      window.addEventListener('pointerdown', armOnFirstGesture, { capture: true, passive: true, once: true });
      window.addEventListener('touchstart', armOnFirstGesture, { capture: true, passive: true, once: true });
      window.addEventListener('keydown', armOnFirstGesture, { capture: true, passive: true, once: true });

      window.addEventListener('hashchange', () => {
        lastHash = String(window.location.hash || '');
      });

      window.addEventListener('popstate', () => {
        if (!enabled || allowRealExit || isEmbedMode()) return;

        const curHash = String(window.location.hash || '');
        if (curHash !== lastHash) {
          lastHash = curHash;
          return;
        }

        sentinelArmed = false;

        if (closeOpenOverlayFirst()) {
          armSentinel(true);
          return;
        }

        if (document.getElementById('gpnExitGuardBackdrop')) {
          allowRealExit = true;
          closeExitConfirmPopup();
          try { window.history.back(); } catch (e) {}
          return;
        }

        openExitConfirmPopup();
      });
    }

    return {
      init,
      rearm: () => armSentinel(true),
      disable() { enabled = false; },
      enable() { enabled = true; allowRealExit = false; armSentinel(true); },
      isArmed: () => sentinelArmed
    };
  })();

  /* ==========================================================================
   * 11B. APP-WIDE IST CALENDAR DATE PICKER ENGINE (OBS-16)
   * Auto-enhances every dd-MMM-yyyy date input across static pages, dynamic
   * admin/portal tabs, and modals using an iPad/Android-native overlaid
   * <input type="date"> picker while keeping strict IST dd-MMM-yyyy values.
   * ========================================================================== */
  const SVG_CALENDAR_ICO =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>' +
      '<line x1="16" y1="2" x2="16" y2="6"/>' +
      '<line x1="8" y1="2" x2="8" y2="6"/>' +
      '<line x1="3" y1="10" x2="21" y2="10"/>' +
    '</svg>';

  const DATE_ID_REGEX = /(?:^|[^a-z])(attDate|otDate|plFrom|plTo|lvFrom|lvTo|doj|dob|startDate|endDate|fromDate|toDate|dueDate|paidDate|validFrom|validUntil|expiryDate|testDate|examDate|dateOfJoining|dateOfBirth)(?:$|[^a-z])/i;

  function injectDatePickerStyles() {
    if (document.getElementById('gpnDatePickerStyles')) return;
    const st = document.createElement('style');
    st.id = 'gpnDatePickerStyles';
    st.textContent =
      '.gpn-date-wrap{position:relative;display:flex;align-items:center;width:100%;min-width:0}' +
      '.gpn-date-wrap>.gpn-input,.gpn-date-wrap>input{width:100%;padding-right:42px !important}' +
      '.gpn-date-trigger{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:34px;height:34px;border-radius:6px;border:1px solid rgba(56,189,248,0.42);background:linear-gradient(180deg,#122B4F 0%,#09182E 100%);color:var(--gpn-cyan-bright,#38BDF8);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;overflow:hidden;flex-shrink:0;transition:border-color 0.15s ease,color 0.15s ease}' +
      '.gpn-date-trigger:hover,.gpn-date-trigger:focus-within{border-color:var(--gpn-amber-bright,#FBBF24);color:var(--gpn-amber-bright,#FBBF24)}' +
      '.gpn-date-trigger svg{width:17px;height:17px;pointer-events:none}' +
      '.gpn-date-native{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;border:0;margin:0;padding:0;font-size:16px;-webkit-appearance:none;appearance:none}' +
      '.gpn-date-native::-webkit-calendar-picker-indicator{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;opacity:0;cursor:pointer}';
    (document.head || document.documentElement).appendChild(st);
  }

  function getAssociatedLabelText(inp) {
    if (!inp) return '';
    if (inp.id) {
      const byFor = document.querySelector('label[for="' + CSS.escape(inp.id) + '"]');
      if (byFor) return String(byFor.textContent || '');
    }
    const field = inp.closest('.gpn-field');
    if (field) {
      const lbl = field.querySelector('label');
      if (lbl) return String(lbl.textContent || '');
    }
    return '';
  }

  function isIstDateInput(inp) {
    if (!inp || inp.tagName !== 'INPUT') return false;
    if (inp.dataset.gpnDateEnhanced === '1' || inp.dataset.gpnNoDatepicker === '1') return false;
    if (inp.classList.contains('gpn-date-native')) return false;
    const rawType = String(inp.getAttribute('type') || 'text').toLowerCase();
    if (rawType !== 'text' && rawType !== '') return false;
    if (inp.readOnly || inp.disabled) return false;

    if (inp.hasAttribute('data-gpn-date') || inp.classList.contains('gpn-date-input')) return true;

    const ph = String(inp.getAttribute('placeholder') || '');
    if (/dd[-\s/]?mmm[-\s/]?yyyy/i.test(ph)) return true;

    const val = String(inp.value || '').trim();
    if (/^\d{1,2}-[A-Za-z]{3}-\d{4}$/.test(val)) return true;

    const lbl = getAssociatedLabelText(inp);
    if (/dd[-\s/]?mmm[-\s/]?yyyy/i.test(lbl)) return true;

    const idAndName = String(inp.id || '') + ' ' + String(inp.name || '');
    if (DATE_ID_REGEX.test(idAndName)) return true;

    return false;
  }

  function enhanceDateInput(inp) {
    if (!inp || inp.dataset.gpnDateEnhanced === '1') return null;
    if (!inp.parentNode) return null;
    injectDatePickerStyles();

    inp.dataset.gpnDateEnhanced = '1';
    if (!inp.getAttribute('placeholder')) inp.setAttribute('placeholder', 'dd-MMM-yyyy');

    const wrap = document.createElement('div');
    wrap.className = 'gpn-date-wrap';
    if (inp.style && inp.style.flex) {
      wrap.style.flex = inp.style.flex;
    }
    inp.parentNode.insertBefore(wrap, inp);
    wrap.appendChild(inp);

    const trigger = document.createElement('span');
    trigger.className = 'gpn-date-trigger';
    trigger.title = 'Choose date from calendar';
    trigger.innerHTML = SVG_CALENDAR_ICO;

    const nativeInp = document.createElement('input');
    nativeInp.type = 'date';
    nativeInp.className = 'gpn-date-native';
    nativeInp.tabIndex = -1;
    nativeInp.setAttribute('aria-label', (inp.getAttribute('aria-label') || 'Choose date from calendar'));

    const syncNativeFromText = () => {
      const iso = istToIsoDate(inp.value);
      nativeInp.value = iso || istToIsoDate(todayISTStr());
    };
    syncNativeFromText();

    nativeInp.addEventListener('pointerdown', syncNativeFromText, { passive: true });
    nativeInp.addEventListener('focus', syncNativeFromText);
    nativeInp.addEventListener('click', () => {
      syncNativeFromText();
      try {
        if (typeof nativeInp.showPicker === 'function') nativeInp.showPicker();
      } catch (e) {}
    });

    nativeInp.addEventListener('change', () => {
      if (!nativeInp.value) return;
      const formatted = isoToIstDate(nativeInp.value);
      if (formatted) {
        inp.value = formatted;
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });

    inp.addEventListener('change', syncNativeFromText);
    inp.addEventListener('blur', () => {
      const v = String(inp.value || '').trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
        inp.value = isoToIstDate(v);
      }
      syncNativeFromText();
    });

    trigger.appendChild(nativeInp);
    wrap.appendChild(trigger);
    return wrap;
  }

  function initDatePickers(root) {
    try {
      const scope = root || document.body;
      if (!scope || !scope.querySelectorAll) return;
      scope.querySelectorAll('input').forEach((inp) => {
        if (isIstDateInput(inp)) enhanceDateInput(inp);
      });
    } catch (e) {}
  }

  let _datePickerMo = null;
  let _datePickerRaf = null;
  function startDatePickerObserver() {
    if (!document.body) return;
    initDatePickers(document.body);
    if (_datePickerMo || typeof MutationObserver !== 'function') return;
    _datePickerMo = new MutationObserver(() => {
      if (_datePickerRaf) return;
      _datePickerRaf = requestAnimationFrame(() => {
        _datePickerRaf = null;
        initDatePickers(document.body);
      });
    });
    _datePickerMo.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startDatePickerObserver, { once: true });
  } else {
    startDatePickerObserver();
  }

  /* ==========================================================================
   * 12. EXPORT GLOBAL GPN_UI NAMESPACE
   * ========================================================================== */
  const uiMethods = {
    esc,
    humanLabel,
    formatINR,
    formatDateIST,
    todayISTStr,
    istToIsoDate,
    isoToIstDate,
    enhanceDateInput,
    initDatePickers,
    computeDailyRangeValue,
    resolveCounterValue,
    isValidPhone10,
    cleanPhone10,
    classOptionsHtml,
    statusBadge,
    sanitizeRichHtml,
    sanitizeFooterHtml,
    toast,
    openModal,
    closeModal,
    openTeacherPopover,
    closeTeacherPopover,
    confirm: confirmDialog,
    helpIcon,
    openHelp,
    pwFieldHtml,
    imgWithFallback,
    r2Icon,
    svgFallback,
    sweepBrokenImages,
    contextualPolicyLinks,
    renderAppShell,
    renderSvgTrendChart,
    printPureWhitePdf,
    printHtml: printPureWhitePdf,
    skeletonCards: (n) =>
      '<div class="gpn-grid gpn-grid-3">' +
      Array.from({ length: n || 3 }).map(() => '<div class="gpn-skeleton gpn-skeleton-card"></div>').join('') +
      '</div>',
    skeletonRows: (n) =>
      '<div>' +
      Array.from({ length: n || 4 }).map(() => '<div class="gpn-skeleton gpn-skeleton-line"></div>').join('') +
      '</div>',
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
    wireGlobalHomeNavigation,
    getToastWrap,
    syncBodyScrollLock,
    openIosInstallGuideModal,
    hasIosInstallTapped,
    markIosInstallTapped,
    renderTopbar,
    syncTopbarActiveState,
    syncTopbarInstallState,
    syncTopbarHeightVar,
    initWidgets,
    injectHtmlWithScripts,
    initMarquee,
    initFooter,
    hydrateDynamicSocials,
    triggerPaintReadyAnimations,
    schedulePaintReadyAnimations,
    initScrollReveal,
    initDiagonalArrowGuard,
    initDatePickers,
    enhanceDateInput,
    backGuard,
    ui: uiMethods
  };
})(window);
