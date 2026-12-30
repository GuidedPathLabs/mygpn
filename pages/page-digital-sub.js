/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-digital-sub.js
 * Role: Standalone Digital Subpage Controller
 *   Shared zero-inline-JS controller for all 11 static digital/*.html pages:
 *   about, courses, fees, exam-rules, refunds, privacy, disclaimer, contact,
 *   locate, online-presence, and _template (data-gpn-page="digital-sub").
 *   - Mounts 2-row sticky topbar & 2-line footer (suppressed in ?embed=1)
 *   - Hydrates declarative data-gpn-* R2 assets, dynamic socials & broken imgs
 *   - Live EN/HI [data-lang-block] & data-i18n switching
 *   - Live Admin-Editable Center Office Hours (EN + HI) synced into Contact,
 *     Locate, and all static subpage Office Hours lists automatically
 *   - Full-page Admin custom HTML/CSS/JS override on online-presence.html
 *   - Normalized #gpnContactForm VPS submission aligned with patch-3u.js
 *   - Pure-White A4 PDF print helper (gpn-logo1.jpg) for standalone view
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN)
 * Rules: Zero injected stylesheets, zero inline styling, 4 honest button
 *        variants only, strictly < 25 KB.
 * ============================================================================ */

(function (global) {
  'use strict';

  const GPN = global.GPN;
  if (!GPN || !GPN.ui) return;

  const {
    esc,
    toast,
    cleanPhone10,
    sweepBrokenImages,
    printPureWhitePdf
  } = GPN.ui;

  const U = GPN.URLS || {};
  const $ = (id) => document.getElementById(id);
  const isEmbed = typeof GPN.isEmbedMode === 'function' ? GPN.isEmbedMode() : false;
  const getLang = () => (GPN.i18n && typeof GPN.i18n.getLang === 'function' ? GPN.i18n.getLang() : 'en');
  const isHi = () => getLang() === 'hi';

  const DEFAULT_OH_EN = 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM';
  const DEFAULT_OH_HI = 'सोम–शनि: सुबह 8:00 – रात 10:00 | रवि: सुबह 10:00 – रात 8:00';

  /* ==========================================================================
   * 01. STANDALONE CHROME & EMBED PROTECTION
   * ========================================================================== */
  function syncTopbarMetrics() {
    if (isEmbed) return;
    if (typeof GPN.syncTopbarHeightVar === 'function') GPN.syncTopbarHeightVar();
    if (typeof GPN.syncTopbarActiveState === 'function') GPN.syncTopbarActiveState();
  }

  if (isEmbed) {
    document.body.classList.add('is-embed');
    document.querySelectorAll('.dh-stage-head, .dh-stage-actions, .dh-stage-foot').forEach((el) => {
      el.classList.add('gpn-hidden');
    });
  } else {
    GPN.renderTopbar('gpnTopbarSlot', { helpTopic: 'digital-hub' });
    GPN.initFooter('gpnFooter');
    syncTopbarMetrics();
  }
  if (typeof GPN.registerSW === 'function') GPN.registerSW();

  /* ==========================================================================
   * 02. LIVE OFFICE HOURS, BILINGUAL EN / HI SYNC & ASSET HYDRATION
   * ========================================================================== */
  function getLiveOfficeHours(lang) {
    if (GPN.ui && typeof GPN.ui.getOfficeHours === 'function') {
      return GPN.ui.getOfficeHours(lang);
    }
    const wantHi = lang ? (lang === 'hi') : isHi();
    return wantHi
      ? (GPN.OFFICE_HOURS_HI || DEFAULT_OH_HI)
      : (GPN.OFFICE_HOURS || DEFAULT_OH_EN);
  }

  function splitOfficeHours(raw) {
    if (GPN.ui && typeof GPN.ui.formatOfficeHoursParts === 'function') {
      return GPN.ui.formatOfficeHoursParts(raw);
    }
    return String(raw || '').split(/\s*\|\s*|\r?\n/).map((x) => x.trim()).filter(Boolean);
  }

  function renderOfficeHoursItems(parts) {
    return parts.map((part) => {
      const idx = part.indexOf(':');
      return idx > 0
        ? '<li><strong>' + esc(part.slice(0, idx + 1)) + '</strong> ' + esc(part.slice(idx + 1).trim()) + '</li>'
        : '<li>' + esc(part) + '</li>';
    }).join('');
  }

  function syncPageOfficeHours(root) {
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    if (GPN.ui && typeof GPN.ui.hydrateOfficeHours === 'function') {
      GPN.ui.hydrateOfficeHours(scope);
    }

    const enParts = splitOfficeHours(getLiveOfficeHours('en'));
    const hiParts = splitOfficeHours(getLiveOfficeHours('hi'));

    scope.querySelectorAll('ul.gpn-arrow-list').forEach((ul) => {
      if (ul.hasAttribute('data-gpn-office-hours')) return;
      const txt = String(ul.textContent || '');
      const isEnOh = /Mon[–\-]Sat:/i.test(txt) && /Sun(?:day)?:/i.test(txt) && ul.children.length <= 3;
      const isHiOh = /सोम[–\-]शनि:/i.test(txt) && /रवि(?:वार)?:/i.test(txt) && ul.children.length <= 3;
      if (isEnOh && enParts.length) {
        ul.innerHTML = renderOfficeHoursItems(enParts);
      } else if (isHiOh && hiParts.length) {
        ul.innerHTML = renderOfficeHoursItems(hiParts);
      }
    });
  }

  function syncLang(root) {
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    const lang = getLang();
    scope.querySelectorAll('[data-lang-block]').forEach((el) => {
      const blk = el.getAttribute('data-lang-block');
      if (blk) el.classList.toggle('gpn-hidden', blk !== lang);
    });
    if (GPN.i18n && typeof GPN.i18n.applyI18nToDom === 'function') {
      GPN.i18n.applyI18nToDom(scope);
    }
    syncPageOfficeHours(scope);
  }

  function hydratePageAssets(root) {
    const scope = root || document;
    if (typeof GPN.hydrateAssets === 'function') GPN.hydrateAssets(scope);
    if (typeof sweepBrokenImages === 'function') sweepBrokenImages(scope);
  }

  /* ==========================================================================
   * 03. ONLINE CHANNELS FULL-PAGE ADMIN OVERRIDE (online-presence.html)
   * ========================================================================== */
  function applyOnlineChannelsOverride(bundle) {
    const slot = $('onlineChannelsCustomSlot');
    if (!slot) return false;

    const customHtml = String(
      (bundle && bundle.onlineChannelsCustomHtml) ||
      (bundle && bundle.footer && bundle.footer.onlineChannelsCustomHtml) ||
      ''
    ).trim();
    if (!customHtml) return false;

    const defView = $('onlineChannelsDefaultView');
    if (defView) defView.classList.add('gpn-hidden');
    slot.classList.remove('gpn-hidden');

    if (typeof GPN.injectHtmlWithScripts === 'function') {
      GPN.injectHtmlWithScripts(slot, customHtml);
    } else {
      slot.innerHTML = customHtml;
    }
    hydratePageAssets(slot);
    syncLang(slot);
    return true;
  }

  function initOnlineChannelsAndSocials() {
    const cached = typeof GPN.getCachedPublicBundle === 'function' ? GPN.getCachedPublicBundle() : null;
    if (cached && GPN.ui && typeof GPN.ui.setOfficeHours === 'function') {
      GPN.ui.setOfficeHours(cached);
    }

    const customSlot = $('onlineChannelsCustomSlot');
    if (customSlot) {
      const overridden = applyOnlineChannelsOverride(cached);
      if (!overridden && typeof GPN.hydrateDynamicSocials === 'function') {
        GPN.hydrateDynamicSocials(document);
      }
      if (typeof GPN.getPublicBundle === 'function') {
        GPN.getPublicBundle({
          onFresh: (fresh) => {
            if (fresh && GPN.ui && typeof GPN.ui.setOfficeHours === 'function') {
              GPN.ui.setOfficeHours(fresh);
            }
            if (!document.contains(customSlot)) return;
            const freshOverridden = applyOnlineChannelsOverride(fresh);
            if (!freshOverridden && typeof GPN.hydrateDynamicSocials === 'function') {
              GPN.hydrateDynamicSocials(document);
            }
          }
        });
      }
      return;
    }

    if (typeof GPN.hydrateDynamicSocials === 'function') {
      GPN.hydrateDynamicSocials(document);
    }
    if (typeof GPN.getPublicBundle === 'function') {
      GPN.getPublicBundle({
        onFresh: (fresh) => {
          if (fresh && GPN.ui && typeof GPN.ui.setOfficeHours === 'function') {
            GPN.ui.setOfficeHours(fresh);
          }
          syncPageOfficeHours(document);
        }
      });
    }
  }

  /* ==========================================================================
   * 04. DEPARTMENT-ROUTED QUICK ENQUIRY FORM (contact.html)
   * ========================================================================== */
  function wireContactForm() {
    const form = $('gpnContactForm');
    if (!form || form.dataset.gpnWired === '1') return;

    form.dataset.gpnWired = '1';
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();

      const deptEl = $('cntDept');
      const nameEl = $('cntName');
      const phoneEl = $('cntPhone');
      const emailEl = $('cntEmail');
      const subjEl = $('cntSubject');
      const msgEl = $('cntMessage') || $('cntMsg');
      const statusEl = $('cntStatus');
      const btn = $('btnCntSubmit');
      if (!statusEl || !btn) return;

      const hi = isHi();
      const dept = deptEl ? String(deptEl.value || '').trim() : 'admin@guidedpathnoida.in';
      const deptLabel = (deptEl && deptEl.selectedOptions && deptEl.selectedOptions[0])
        ? String(deptEl.selectedOptions[0].textContent || '').trim()
        : dept;
      const name = nameEl ? nameEl.value.trim() : '';
      const phoneRaw = phoneEl ? phoneEl.value.trim() : '';
      const phone = phoneRaw ? cleanPhone10(phoneRaw) : '';
      const email = emailEl ? emailEl.value.trim() : '';
      const subject = subjEl ? subjEl.value.trim() : '';
      const message = msgEl ? msgEl.value.trim() : '';

      const showErr = (enMsg, hiMsg) => {
        statusEl.className = 'gpn-alert gpn-alert-err gpn-mt-sm';
        statusEl.textContent = hi ? hiMsg : enMsg;
      };

      if (name.length < 2) {
        return showErr('Please enter your full name.', 'कृपया अपना पूरा नाम दर्ज करें।');
      }
      if (phoneRaw && !phone) {
        return showErr(
          'Please enter a valid 10-digit Indian mobile number.',
          'कृपया सही 10-अंकों का भारतीय मोबाइल नंबर दर्ज करें।'
        );
      }
      if (!phone && !email) {
        return showErr(
          'Please provide at least a 10-digit mobile number or email address so we can reply.',
          'उत्तर प्राप्त करने के लिए कृपया मोबाइल नंबर या ईमेल पता दर्ज करें।'
        );
      }
      if (message.length < 8) {
        return showErr(
          'Please enter a short message (at least 8 characters).',
          'कृपया कम से कम 8 अक्षरों का संदेश लिखें।'
        );
      }

      btn.disabled = true;
      const origHtml = btn.innerHTML;
      btn.textContent = hi ? 'संदेश भेजा जा रहा है...' : 'Sending Enquiry...';
      statusEl.classList.add('gpn-hidden');

      const res = await GPN.api('public.contact.submit', {
        name,
        phone,
        email,
        department: dept,
        departmentEmail: dept,
        departmentLabel: deptLabel,
        senderName: name,
        senderPhone: phone,
        senderEmail: email,
        subject,
        message
      }, { silentAuthRedirect: true });

      btn.disabled = false;
      btn.innerHTML = origHtml;
      hydratePageAssets(btn);
      syncLang(btn);

      if (res && res.ok) {
        form.reset();
        const hours = getLiveOfficeHours(hi ? 'hi' : 'en');
        const fallbackOk = hi
          ? ('आपका संदेश सीधे ' + dept + ' को भेजा गया है। कार्यालय समय (' + hours + ') में शीघ्र उत्तर दिया जाएगा।')
          : ('Routed directly to ' + dept + '. We will respond during Office Hours (' + hours + ').');
        statusEl.className = 'gpn-alert gpn-alert-ok gpn-mt-sm';
        statusEl.innerHTML =
          '<strong>' + (hi ? 'संदेश भेजा गया!' : 'Enquiry Sent!') + '</strong> ' +
          esc((res.data && res.data.message) || fallbackOk);
        toast((hi ? 'संदेश भेजा गया: ' : 'Enquiry sent to ') + dept + '!', 'ok');
      } else {
        const mailHref = 'mailto:' + encodeURIComponent(dept) +
          '?subject=' + encodeURIComponent('GPN Enquiry from ' + name) +
          '&body=' + encodeURIComponent(
            'Name: ' + name + '\nPhone: ' + (phone || '-') + '\nEmail: ' + (email || '-') + '\n\n' + message
          );
        statusEl.className = 'gpn-alert gpn-alert-warn gpn-mt-sm';
        statusEl.innerHTML =
          esc((res && res.error) || (hi ? 'अभी संदेश नहीं भेजा जा सका।' : 'Could not send directly right now.')) +
          ' <a href="' + esc(mailHref) + '">' + (hi ? 'ईमेल ऐप में खोलें &raquo;' : 'Open in Email App &raquo;') + '</a>';
      }
    });
  }

  /* ==========================================================================
   * 05. PURE-WHITE A4 PRINT HOOK (OPTIONAL STANDALONE PRINT TRIGGER)
   * ========================================================================== */
  function printStandaloneArticle() {
    const article = $('gpnDigitalContent');
    if (!article || typeof printPureWhitePdf !== 'function') return;

    const h1 = document.querySelector('.dh-stage-head h1');
    const title = (h1 && h1.textContent.trim()) || document.title.replace(/\s*—.*$/, '').trim() || 'Guided Path Noida';
    const printLogo = U.INSTITUTE_LOGO || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg';

    const clone = article.cloneNode(true);
    clone.querySelectorAll('.gpn-hidden, .gpn-no-print, script, style').forEach((n) => n.remove());

    const body =
      '<div class="hdr"><div class="hdr-left">' +
        '<img src="' + esc(printLogo) + '" alt="Guided Path Noida">' +
        '<div><h2>Guided Path Noida</h2><div class="meta">' + esc(title) + ' &middot; Sector 62, Noida</div></div>' +
      '</div><div class="meta">Official GPN Central HUB Declaration<br>www.GuidedPathNoida.in</div></div>' +
      clone.innerHTML;

    printPureWhitePdf(title + ' — Guided Path Noida', body);
  }

  function wirePrintButtons() {
    document.querySelectorAll('#btnPrintSubpage, [data-gpn-print-sub]').forEach((btn) => {
      if (btn.dataset.gpnPrintWired === '1') return;
      btn.dataset.gpnPrintWired = '1';
      btn.addEventListener('click', printStandaloneArticle);
    });
  }

  /* ==========================================================================
   * 06. BOOTSTRAP & LIVE EVENTS
   * ========================================================================== */
  global.addEventListener('gpn:langchange', () => {
    syncLang(document);
  });

  global.addEventListener('gpn:officehours', () => {
    syncPageOfficeHours(document);
  });

  global.addEventListener('resize', syncTopbarMetrics, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(syncTopbarMetrics).catch(() => {});
  }

  hydratePageAssets(document);
  syncLang(document);
  initOnlineChannelsAndSocials();
  wireContactForm();
  wirePrintButtons();
  syncTopbarMetrics();
})(window);
