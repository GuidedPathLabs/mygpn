/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/assets/core-shell-fx.js
 * Role: Pass 2 (Split Companion to core-shell.js) — 3-Zone Widgets, Marquee,
 *       Dynamic Socials, 2-Line Footer, Domino & Scroll-Reveal Animations,
 *       Tactile Press/Ripple, Diagonal Arrow Guard, and Back-Guard Dialog.
 * Requires: assets/core-urls.js, assets/core-i18n.js, assets/core-ui.js
 * Exposes:  window.GPN_SHELL_FX
 * ============================================================================ */

(function (global) {
  'use strict';

  const U = global.GPN_URLS || global.GPN_REGISTRY || {};
  const I18N = global.GPN_I18N || {};
  const UIM = global.GPN_UI || {};
  const UI = UIM.ui || {};

  const URLS = U.URLS || {};
  const CHANNELS = U.OFFICIAL_CHANNELS || [];
  const ZONES = U.WIDGET_ZONES || ['TOP', 'MIDDLE', 'BOTTOM'];

  const $ = (id) => document.getElementById(id);
  const Q = (s, r) => (r || document).querySelector(s);
  const QA = (s, r) => (r || document).querySelectorAll(s);
  const noop = () => {};
  const on = (el, ev, fn, o) => el && el.addEventListener(ev, fn, o);

  const t = I18N.t || ((k, fb) => (fb !== undefined ? fb : k));
  const getLang = I18N.getLang || (() => 'en');
  const setLang = I18N.setLang || noop;

  const esc = UI.esc || ((v) => String(v == null ? '' : v));
  const toast = UI.toast || noop;
  const closeModal = UI.closeModal || noop;
  const r2Ico = UI.r2Icon || (() => '');
  const imgFb = UI.imgWithFallback || (() => '');
  const svgFb = UI.svgFallback || (() => '');
  const sweepImg = UI.sweepBrokenImages || noop;
  const cleanRich = UI.sanitizeRichHtml || ((h) => esc(h));

  const syncLock = UIM.syncBodyScrollLock || noop;
  const inWin = UIM.isWithinISTWindow || (() => true);
  const isEmbed = U.isEmbedMode || (() => false);
  const isHome = U.isHomePage || (() => false);
  const homeHref = U.homeHref || (() => (U.resolvePage ? U.resolvePage('index.html') : './index.html'));

  const extA = ' target="_blank" rel="noopener noreferrer"';
  const mk = (tg, id, cls) => {
    const e = document.createElement(tg);
    if (id) e.id = id;
    if (cls) e.className = cls;
    return e;
  };
  const btn = (cls, id, html, ex = '') => (
    `<button type="button" class="gpn-btn ${cls}"${id ? ` id="${id}"` : ''}${ex ? ' ' + ex : ''}>${html}</button>`
  );

  function callAcct(fn, a, b) {
    const m = global.GPN_MODALS || {};
    if (typeof m[fn] === 'function') return m[fn](a, b);
    toast('Loading account dialog...', 'info');
    return undefined;
  }

  /* ==========================================================================
   * 01. 3-ZONE WIDGETS, MARQUEE, DYNAMIC SOCIALS & 2-LINE FOOTER
   * ========================================================================== */
  function parseArr(raw) {
    if (Array.isArray(raw)) return raw;
    const s = String(raw || '').trim();
    if (!s) return [];
    if (s.startsWith('[')) {
      try {
        const a = JSON.parse(s);
        return Array.isArray(a) ? a : [];
      } catch (e) {}
    }
    return s.split(',').map((x) => x.trim()).filter(Boolean);
  }

  function injectHtmlWithScripts(box, html) {
    box.innerHTML = html;
    Array.from(QA('script', box)).forEach((os) => {
      const ns = mk('script');
      Array.from(os.attributes).forEach((a) => ns.setAttribute(a.name, a.value));
      if (os.textContent) ns.textContent = os.textContent;
      os.parentNode.replaceChild(ns, os);
    });
    sweepImg(box);
  }

  function renderWidgetZone(el, bundle, pKey, zKey) {
    if (!el) return;
    const list = (bundle && Array.isArray(bundle.widgets) && bundle.widgets.length)
      ? bundle.widgets
      : ((bundle && Array.isArray(bundle.banners)) ? bundle.banners : []);
    const pk = String(pKey || 'HOMEPAGE').trim().toUpperCase();
    const zk = String(zKey || 'TOP').trim().toUpperCase();

    const items = list.filter((w) => {
      if (!w || String(w.Status || w.status || 'ACTIVE').trim().toUpperCase() !== 'ACTIVE') return false;
      if (!inWin(w.Start_Date || w.startDate, w.End_Date || w.endDate)) return false;
      if (!String(w.HTML_Code || w.Custom_HTML || w.Content_HTML || w.html || '').trim()) return false;
      const ps = parseArr(w.Target_Pages_JSON || w.Target_Pages || w.pages).map((x) => String(x).toUpperCase());
      const zs = parseArr(w.Target_Zones_JSON || w.Target_Zones || w.Zone || w.zone).map((x) => String(x).toUpperCase());
      return (ps.includes('ALL') || ps.includes(pk)) && zs.includes(zk);
    }).sort((x, y) => (
      Number(x.Display_Order ?? x.Sort_Order ?? x.sortOrder ?? 50) -
      Number(y.Display_Order ?? y.Sort_Order ?? y.sortOrder ?? 50)
    ));

    if (!items.length) {
      el.innerHTML = '';
      el.classList.add('gpn-hidden');
      return;
    }

    el.innerHTML = '';
    el.classList.remove('gpn-hidden');

    items.forEach((w) => {
      const mode = String(w.Render_Mode || w.Display_Mode || w.mode || 'RAW_HTML').trim().toUpperCase();
      const code = String(w.HTML_Code || w.Custom_HTML || w.Content_HTML || w.html || '').trim();
      const blk = mk('div', '', 'gpn-widget-block');
      blk.dataset.widgetId = String(w.Banner_ID || w.Widget_ID || w.id || '');
      if (mode === 'MARQUEE') {
        const dur = Math.max(18, Math.min(55, Math.round((code.replace(/<[^>]+>/g, '').length + 20) * 0.24)));
        blk.innerHTML =
          `<div class="gpn-marquee-bar" style="--gpn-marquee-dur:${dur}s">` +
            `<div class="gpn-marquee-track"><span class="gpn-marquee-item">${code}</span></div>` +
          '</div>';
        sweepImg(blk);
      } else {
        injectHtmlWithScripts(blk, code);
      }
      el.appendChild(blk);
    });
  }

  function initWidgets(pKey, opts = {}) {
    if (isEmbed()) return;
    const z = {
      TOP: $(opts.topId || 'gpnZoneTop'),
      MIDDLE: $(opts.middleId || 'gpnZoneMiddle'),
      BOTTOM: $(opts.bottomId || 'gpnZoneBottom')
    };
    const paint = (b) => ZONES.forEach((k) => z[k] && renderWidgetZone(z[k], b, pKey, k));
    if (global.GPN && global.GPN.getCachedPublicBundle) paint(global.GPN.getCachedPublicBundle());
    if (global.GPN && global.GPN.getPublicBundle) {
      global.GPN.getPublicBundle({ onFresh: (f, ch) => ch && paint(f) });
    }
  }

  function renderMarquee(bar, bundle) {
    if (!bar) return;
    const items = ((bundle && Array.isArray(bundle.announcements)) ? bundle.announcements : []).filter((a) => (
      String(a.Display_Mode || '').trim().toUpperCase() === 'MARQUEE' ||
      parseArr(a.Target_Surfaces_JSON).some((s) => String(s || '').trim().toUpperCase() === 'TOP_MARQUEE')
    ));
    if (!items.length) {
      bar.classList.add('gpn-hidden');
      bar.innerHTML = '';
      return;
    }

    let chars = 0;
    const parts = items.map((a) => {
      const ttl = String(a.Title || '').trim();
      const msg = cleanRich(a.Message || '');
      const cu = String(a.CTA_URL || '').trim();
      const cl = String(a.CTA_Label || '').trim();
      const pr = String(a.Priority || '').trim().toUpperCase();
      const isPin = a.Is_Pinned === true || String(a.Is_Pinned || '').toUpperCase() === 'TRUE';
      const bdg = isPin
        ? '<span class="gpn-marquee-badge">PINNED</span>'
        : ((pr === 'URGENT' || pr === 'HIGH') ? `<span class="gpn-marquee-badge">${esc(pr)}</span>` : '');
      chars += ttl.length + String(a.Message || '').replace(/<[^>]+>/g, '').length + cl.length + 12;
      return (
        `<span class="gpn-marquee-item">${bdg}` +
          (ttl ? `<strong>${esc(ttl)}:</strong> ` : '') +
          `<span>${msg}</span>` +
          ((cu && /^https:\/\//i.test(cu) && cl) ? ` <a href="${esc(cu)}"${extA}>${esc(cl)}</a>` : '') +
        '</span>'
      );
    });

    bar.style.setProperty('--gpn-marquee-dur', Math.max(18, Math.min(55, Math.round(chars * 0.24))) + 's');
    bar.innerHTML = '<div class="gpn-marquee-track">' + parts.join('<span class="gpn-marquee-sep">✦</span>') + '</div>';
    bar.classList.remove('gpn-hidden');
  }

  function initMarquee(targetId, opts = {}) {
    if (opts.disabled || isEmbed()) return;
    let bar = targetId ? $(targetId) : $('gpnMarqueeBar');
    if (!bar) {
      const anc = Q('.gpn-topbar-wrap,.gpn-topbar');
      if (!anc || !anc.parentNode) return;
      bar = mk('div', 'gpnMarqueeBar', 'gpn-marquee-bar gpn-no-print gpn-hidden');
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'Important Announcements');
      anc.parentNode.insertBefore(bar, anc.nextSibling);
    }
    if (global.GPN && global.GPN.getCachedPublicBundle) renderMarquee(bar, global.GPN.getCachedPublicBundle());
    if (global.GPN && global.GPN.getPublicBundle) {
      global.GPN.getPublicBundle({ onFresh: (f, ch) => (ch || !bar.innerHTML) && renderMarquee(bar, f) });
    }
  }

  const SOC_MAP = {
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

  function renderSocials(el, socials) {
    const mode = String(el.getAttribute('data-gpn-dynamic-socials') || 'cards').trim().toLowerCase();
    const fb = el.getAttribute('data-gpn-official-fallback') === '1';
    let list = Array.isArray(socials)
      ? socials.filter((s) => s && String(s.Status || 'ACTIVE').toUpperCase() === 'ACTIVE' && s.URL)
      : [];
    if (fb && (!list.length || (list.length <= 4 && list.every((s) => /^LK000[1-4]$/i.test(String(s.Social_ID || '')))))) {
      list = CHANNELS;
    }
    if (!list.length) {
      el.innerHTML = '';
      el.classList.add('gpn-hidden');
      return;
    }

    el.classList.remove('gpn-hidden');
    el.innerHTML =
      `<div class="${mode === 'cards' ? 'gpn-social-card-grid' : 'gpn-social-strip'}">` +
      list.map((s) => {
        const pk = String(s.Icon_Type || s.Platform || 'website').toLowerCase().replace(/\s+/g, '-');
        const c = String(s.Icon_URL || '').trim();
        const src = (c && /^https:\/\/assets\.guidedpathnoida\.in/i.test(c))
          ? (U.r2Url ? U.r2Url(c) : c)
          : (SOC_MAP[pk]
            ? (U.r2SocialUrl ? U.r2SocialUrl(SOC_MAP[pk]) : ((URLS.SOCIAL_ICON_BASE || '') + SOC_MAP[pk]))
            : '');
        const img = src
          ? imgFb(src, pk, s.Label || s.Platform || 'Channel')
          : `<img src="${svgFb(pk)}" alt="${esc(s.Label || s.Platform || 'Channel')}" loading="lazy" decoding="async">`;

        if (mode === 'cards') {
          return (
            `<a class="gpn-social-card" href="${esc(s.URL)}"${extA}>` +
              img +
              '<div class="gpn-minw-0">' +
                `<span class="gpn-social-card-title">${esc(s.Label || s.Platform)}</span>` +
                `<span class="gpn-social-card-desc">${esc(s.Platform || 'Official Channel')}</span>` +
              '</div>' +
            '</a>'
          );
        }
        return (
          `<a class="gpn-social-pill" href="${esc(s.URL)}"${extA} title="${esc(s.Label || s.Platform)}">` +
            `${img}<span>${esc(s.Label || s.Platform)}</span>` +
          '</a>'
        );
      }).join('') +
      '</div>';
    sweepImg(el);
  }

  function hydrateDynamicSocials(root) {
    const tgts = Array.from(QA('[data-gpn-dynamic-socials]', root));
    if (!tgts.length) return;
    if (global.GPN && global.GPN.getCachedPublicBundle) {
      const cs = ((global.GPN.getCachedPublicBundle() || {}).footer || {}).socials || [];
      tgts.forEach((e) => renderSocials(e, cs));
    }
    if (global.GPN && global.GPN.getPublicBundle) {
      global.GPN.getPublicBundle({
        onFresh: (f) => {
          const ls = ((f || {}).footer || {}).socials || [];
          tgts.forEach((e) => document.contains(e) && renderSocials(e, ls));
        }
      });
    }
  }

  function initFooter(targetId, opts = {}) {
    const el = $(targetId || 'gpnFooter');
    if (!el) return;
    if (isEmbed()) {
      el.innerHTML = '';
      el.classList.add('gpn-hidden');
      return;
    }
    el.innerHTML =
      '<div class="gpn-fixed-footer-anchor">' +
        (opts.hideReport !== true
          ? '<div class="gpn-report-strip">' +
              '<button type="button" class="gpn-report-link" data-gpn-report-trigger="Footer">' +
                r2Ico(URLS.ICON_ERROR_REPORTS, 'icon-error-reports', 'gpn-r2-ico-xs') +
                `<span data-i18n="menu_report">${esc(t('menu_report', 'Having trouble? Report an issue'))}</span>` +
              '</button>' +
            '</div>'
          : '') +
        `<div class="gpn-serving-line"><a href="${esc(URLS.WEBSITE)}"${extA}>Guided Path Noida</a>, serving since 2019</div>` +
      '</div>';
    sweepImg(el);
  }

  /* ==========================================================================
   * 02. DOMINO, SCROLL-REVEAL, PRESS/RIPPLE, ESCAPE & DIAGONAL ARROW GUARD
   * ========================================================================== */
  let _animRan = false;
  let _srArmed = false;

  function triggerPaintReadyAnimations() {
    if (_animRan) return;
    _animRan = true;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => document.documentElement.classList.add('gpn-anim-ready'));
    });
  }

  function schedulePaintReadyAnimations() {
    const imgs = Array.from(QA('.gpn-domino:not(.gpn-scroll-reveal) img')).slice(0, 6);
    if (!imgs.length) return triggerPaintReadyAnimations();
    const fs = setTimeout(triggerPaintReadyAnimations, 1200);
    Promise.all(imgs.map((img) => (
      img.complete
        ? (img.decode ? img.decode().catch(noop) : Promise.resolve())
        : new Promise((r) => {
            const done = () => (img.decode ? img.decode().catch(noop).finally(r) : r());
            on(img, 'load', done, { once: true });
            on(img, 'error', r, { once: true });
          })
    ))).then(() => {
      clearTimeout(fs);
      triggerPaintReadyAnimations();
    });
  }

  function initScrollReveal(root) {
    const tgts = Array.from(QA('.gpn-domino.gpn-scroll-reveal:not(.is-inview)', root));
    if (!tgts.length) return;
    if ((global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) || typeof IntersectionObserver !== 'function') {
      document.documentElement.classList.add('gpn-reveal-fallback');
      tgts.forEach((e) => e.classList.add('is-inview'));
      return;
    }

    const start = () => {
      const obs = new IntersectionObserver((ents) => {
        let i = 0;
        ents.forEach((en) => {
          if (en.isIntersecting) {
            const e = en.target;
            if (!e.classList.contains('is-inview')) {
              e.style.setProperty('--reveal-i', String(i++));
              e.classList.add('is-inview');
            }
            obs.unobserve(e);
          }
        });
      }, { rootMargin: '0px 0px -24px 0px', threshold: 0.06 });

      tgts.forEach((e) => obs.observe(e));

      setTimeout(() => {
        const vh = global.innerHeight || document.documentElement.clientHeight || 800;
        let i = 0;
        tgts.forEach((e) => {
          if (!e.classList.contains('is-inview') && e.getBoundingClientRect().top < vh - 20) {
            e.style.setProperty('--reveal-i', String(i++));
            e.classList.add('is-inview');
            obs.unobserve(e);
          }
        });
      }, 350);
    };

    if (document.documentElement.classList.contains('gpn-splash-active') && !_srArmed) {
      _srArmed = true;
      const mo = new MutationObserver(() => {
        if (!document.documentElement.classList.contains('gpn-splash-active')) {
          mo.disconnect();
          requestAnimationFrame(start);
        }
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      setTimeout(() => {
        try { mo.disconnect(); } catch (e) {}
        if (!document.documentElement.classList.contains('gpn-splash-active')) start();
      }, 6800);
      return;
    }
    start();
  }

  const PSEL = '.gpn-btn,.gpn-portal-card,.gpn-qlink-card,.gpn-resource-card,.gpn-promo-strip,.gpn-yt-bar,.gpn-nav-ico-btn,.gpn-install-btn,.gpn-glance-pill,.gpn-tab-btn,.gpn-cat-btn,.gpn-channel-btn,.gpn-social-card,.gpn-social-pill,.gpn-bnav-btn,.gpn-nav-btn,.gpn-drawer-item,.gpn-help-btn,.gpn-resume-pill,.gpn-role-tab,.gpn-day-pill,.gpn-check-pill,.gpn-lang-btn,.gpn-row.is-clickable,.board-btn,.dh-dept-card,.gpn-report-link,.gpn-launcher-card';
  const RSEL = '.gpn-btn,.gpn-portal-card,.gpn-qlink-card,.gpn-resource-card,.gpn-promo-strip,.gpn-yt-bar,.gpn-install-btn,.gpn-glance-pill,.gpn-channel-btn,.gpn-cat-btn,.board-btn';

  on(document, 'pointerdown', (e) => {
    const pt = e.target.closest(PSEL);
    if (pt && !pt.disabled) {
      pt.classList.add('is-pressed');
      clearTimeout(pt._t);
      pt._t = setTimeout(() => {
        pt.classList.remove('is-pressed');
        pt._t = null;
      }, 140);
    }

    const rt = e.target.closest(RSEL);
    if (rt && !rt.disabled && !(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      const r = rt.getBoundingClientRect();
      const sz = Math.max(r.width, r.height, 44);
      const d = mk('span', '', 'gpn-ripple-dot');
      const left = (e.clientX ? e.clientX - r.left : r.width / 2) - sz / 2;
      const top = (e.clientY ? e.clientY - r.top : r.height / 2) - sz / 2;
      d.style.cssText = `width:${sz}px;height:${sz}px;left:${left}px;top:${top}px`;
      rt.appendChild(d);
      setTimeout(() => d.remove(), 540);
    }
  }, { passive: true });

  on(document, 'click', (e) => {
    const lb = e.target.closest('.gpn-lang-btn');
    if (lb && lb.dataset.lang) return setLang(lb.dataset.lang);

    const ib = e.target.closest('[data-gpn-install-trigger]');
    if (ib) {
      e.preventDefault();
      if (global.GPN && global.GPN.pwa) global.GPN.pwa.promptInstall();
      return;
    }

    const rb = e.target.closest('[data-gpn-report-trigger]');
    if (rb) {
      e.preventDefault();
      callAcct('openReportErrorModal', document.title, rb.getAttribute('data-gpn-report-trigger') || 'General');
    }
  });

  on(document, 'keydown', (e) => {
    if (e.key !== 'Escape') return;
    if ($('gpnExitGuardBackdrop')) return $('gpnExitStayBtn') && $('gpnExitStayBtn').click();
    if ($('gpnTeacherPopBackdrop')) return UI.closeTeacherPopover && UI.closeTeacherPopover();
    if ($('gpnConfirmBackdrop')) return $('gpnConfCancel') && $('gpnConfCancel').click();
    const m = $('gpnModalBackdrop');
    if (m && m.dataset.locked !== 'true') return closeModal();
    const d = Q('.gpn-drawer.open');
    if (d) {
      d.classList.remove('open');
      if ($('gpnDrawerBackdrop')) $('gpnDrawerBackdrop').classList.remove('open');
      syncLock();
    }
  });

  function stripArrows(root) {
    try {
      const sc = root || document.body;
      if (!sc) return;
      QA('.res-card-ext', sc).forEach((e) => {
        if (e.textContent && e.textContent.includes('\u2197')) e.textContent = '\u203A';
      });
      const w = document.createTreeWalker(sc, NodeFilter.SHOW_TEXT, null);
      let n;
      while ((n = w.nextNode())) {
        if (n.nodeValue && n.nodeValue.includes('\u2197')) {
          const p = n.parentElement;
          if (p && !p.closest('script,style,textarea,input,code,pre')) {
            n.nodeValue = n.nodeValue.replace(/\s*\u2197/g, '');
          }
        }
      }
    } catch (e) {}
  }

  let _aRaf = null;
  function initDiagonalArrowGuard() {
    stripArrows(document.body);
    if (typeof MutationObserver === 'function' && document.body) {
      new MutationObserver(() => {
        if (_aRaf) return;
        _aRaf = requestAnimationFrame(() => {
          _aRaf = null;
          stripArrows(document.body);
        });
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }
  on(global, 'gpn:langchange', () => requestAnimationFrame(() => stripArrows(document.body)));

  /* ==========================================================================
   * 03. HARDWARE BACK-BUTTON EXIT GUARD
   * ========================================================================== */
  const backGuard = (() => {
    let initd = false;
    let enabled = true;
    let armed = false;
    let gest = false;
    let allowExit = false;
    let cool = null;
    let lastH = '';

    function arm(fg) {
      if (!enabled || isEmbed() || allowExit) return;
      try {
        const st = global.history.state;
        if (st && st.gpnBackGuard === true) {
          if (fg && !gest) {
            gest = true;
            global.history.replaceState({ gpnBase: true, activated: true }, document.title, global.location.href);
            global.history.pushState({ gpnBackGuard: true, activated: true, ts: Date.now() }, document.title, global.location.href);
          }
          armed = true;
          return;
        }
        if (fg) gest = true;
        global.history.pushState({ gpnBackGuard: true, activated: Boolean(gest), ts: Date.now() }, document.title, global.location.href);
        armed = true;
      } catch (e) {}
    }

    function closeOv() {
      if ($('gpnTeacherPopBackdrop')) {
        if (UI.closeTeacherPopover) UI.closeTeacherPopover();
        return true;
      }
      if ($('gpnConfirmBackdrop')) {
        if ($('gpnConfCancel')) $('gpnConfCancel').click();
        return true;
      }
      const m = $('gpnModalBackdrop');
      if (m) {
        if (m.dataset.locked !== 'true') closeModal();
        return true;
      }
      const d = Q('.gpn-drawer.open');
      if (d) {
        d.classList.remove('open');
        if ($('gpnDrawerBackdrop')) $('gpnDrawerBackdrop').classList.remove('open');
        syncLock();
        return true;
      }
      return false;
    }

    function closeEx() {
      if ($('gpnExitGuardBackdrop')) $('gpnExitGuardBackdrop').remove();
      syncLock();
    }

    function openEx() {
      if ($('gpnExitGuardBackdrop')) return;
      const hi = getLang() === 'hi';
      const inEx = document.body.classList.contains('exam-room-active');
      const hm = isHome();
      const ad = /admission\.html/i.test(String(global.location.pathname || ''));

      const [ttl, msg, exLbl] = inEx
        ? [
            hi ? 'परीक्षा चल रही है — बाहर निकलें?' : 'Exam in Progress — Leave?',
            hi ? 'आपकी ऑनलाइन परीक्षा चल रही है।' : 'Timed Online Exam is active. Leaving may lose progress.',
            hi ? 'फिर भी बाहर निकलें' : 'Leave Anyway'
          ]
        : ad
          ? [
              hi ? 'एडमिशन फॉर्म छोड़ें?' : 'Leave Admission Form?',
              hi ? 'बिना सबमिट किए विवरण हट सकते हैं।' : 'Unsaved entries may be lost.',
              hi ? 'बाहर निकलें' : 'Leave Page'
            ]
          : hm
            ? [
                hi ? 'GPN Central HUB से बाहर निकलें?' : 'Exit GPN Central HUB?',
                hi ? 'क्या आप ऐप से बाहर निकलना चाहते हैं?' : 'Are you sure you want to exit the app?',
                hi ? 'ऐप बंद करें' : 'Exit App'
              ]
            : [
                hi ? 'ऐप से बाहर निकलें?' : 'Leave This Screen?',
                hi ? 'वापस जाएं या होम पेज पर लौटें?' : 'Go back, or return to GPN Central HUB Home?',
                hi ? 'वापस / बाहर जाएं' : 'Exit / Back'
              ];

      const bd = mk('div', 'gpnExitGuardBackdrop', 'gpn-modal-backdrop gpn-confirm-backdrop is-centered-zoom gpn-no-print');
      bd.innerHTML =
        `<div class="gpn-modal gpn-modal-sm" role="alertdialog" aria-modal="true" aria-label="${esc(ttl)}">` +
          '<div class="gpn-modal-head">' +
            `<h3 class="gpn-card-title">${r2Ico(URLS.ICON_ERROR_REPORTS, 'icon-error-reports', 'gpn-r2-ico-sm')}<span>${esc(ttl)}</span></h3>` +
            btn('gpn-btn-sm', 'gpnExitCloseX', '✕', 'aria-label="Close"') +
          '</div>' +
          `<div class="gpn-modal-body"><p class="gpn-m-0 gpn-text-base">${esc(msg)}</p></div>` +
          '<div class="gpn-modal-foot">' +
            btn('gpn-btn-primary gpn-btn-sm', 'gpnExitStayBtn', esc(hi ? 'यहीं रहें' : 'Stay in App')) +
            (!hm && !inEx
              ? btn('gpn-btn-sm', 'gpnExitHomeBtn', r2Ico(URLS.NAV_HOME, 'nav-home', 'gpn-r2-ico-xs') + `<span>${esc(hi ? 'होम पर जाएं' : 'Go to Home')}</span>`)
              : '') +
            btn('gpn-btn-danger gpn-btn-sm', 'gpnExitLeaveBtn', esc(exLbl)) +
          '</div>' +
        '</div>';

      document.body.appendChild(bd);
      sweepImg(bd);
      syncLock();

      const stay = () => {
        closeEx();
        allowExit = false;
        arm(true);
      };

      const leave = () => {
        allowExit = true;
        armed = false;
        closeEx();
        const prev = global.location.href;
        let unl = false;
        const onU = () => { unl = true; };
        on(global, 'pagehide', onU, { once: true });
        on(global, 'beforeunload', onU, { once: true });
        try { global.history.back(); } catch (e) {}
        setTimeout(() => {
          if (unl || global.location.href !== prev) return;
          try { global.close(); } catch (e) {}
          setTimeout(() => {
            if (unl || global.location.href !== prev || document.visibilityState === 'hidden') return;
            toast(hi ? 'ऐप बंद करने के लिए एक बार और Back दबाएँ' : 'Press Back once more to close GPN Central HUB', 'warn');
            clearTimeout(cool);
            cool = setTimeout(() => {
              cool = null;
              if (document.visibilityState === 'visible') {
                allowExit = false;
                arm(true);
              }
            }, 5000);
          }, 120);
        }, 220);
      };

      on($('gpnExitStayBtn'), 'click', stay);
      on($('gpnExitCloseX'), 'click', stay);
      on($('gpnExitLeaveBtn'), 'click', leave);
      on($('gpnExitHomeBtn'), 'click', () => {
        allowExit = true;
        closeEx();
        global.location.href = homeHref();
      });
      on(bd, 'click', (e) => e.target === bd && stay());
    }

    return {
      init() {
        if (initd || isEmbed()) return;
        initd = true;
        lastH = String(global.location.hash || '');
        try {
          if (!global.history.state || (!global.history.state.gpnBase && !global.history.state.gpnBackGuard)) {
            global.history.replaceState({ gpnBase: true }, document.title, global.location.href);
          }
        } catch (e) {}
        arm(false);
        const onG = () => enabled && !allowExit && !gest && arm(true);
        ['pointerdown', 'touchstart', 'keydown'].forEach((ev) => on(global, ev, onG, { capture: true, passive: true, once: true }));
        on(global, 'hashchange', () => { lastH = String(global.location.hash || ''); });
        on(global, 'popstate', () => {
          if (!enabled || allowExit || isEmbed()) return;
          const ch = String(global.location.hash || '');
          if (ch !== lastH) {
            lastH = ch;
            return;
          }
          armed = false;
          if (closeOv()) return arm(true);
          if ($('gpnExitGuardBackdrop')) {
            allowExit = true;
            closeEx();
            try { global.history.back(); } catch (e) {}
            return;
          }
          openEx();
        });
      },
      rearm: () => arm(true),
      disable() { enabled = false; },
      enable() {
        enabled = true;
        allowExit = false;
        arm(true);
      },
      isArmed: () => armed
    };
  })();

  /* ==========================================================================
   * 04. EXPORT window.GPN_SHELL_FX
   * ========================================================================== */
  global.GPN_SHELL_FX = {
    initWidgets,
    injectHtmlWithScripts,
    initMarquee,
    initFooter,
    hydrateDynamicSocials,
    triggerPaintReadyAnimations,
    schedulePaintReadyAnimations,
    initScrollReveal,
    initDiagonalArrowGuard,
    backGuard
  };
})(window);
