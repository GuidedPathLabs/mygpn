/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-digital.js
 * Role: Digital Info Hub Controller (digital/index.html)
 *   - Topbar height sync for clipped sticky channel rail, horizontal active
 *     pill centering, and clean scroll-to-top on channel switch
 *   - Clean DOMParser #gpnDigitalContent extraction (zero duplicate chrome)
 *   - Live Admin-Editable Office Hours sync (EN + HI) across Contact, Locate
 *     & all Info Hub articles + live gpn:officehours listener
 *   - Normalized #gpnContactForm payload aligned with VPS public.contact.submit
 *     (sends both canonical & legacy keys + live Office Hours confirmation)
 *   - Slim bottom navigation strip without duplicate Home / Contact / Locate
 *   - Online Channels Admin HTML override, Pure-White A4 print export
 *     (gpn-logo1.jpg), stale-response race guard & chrome-free ?embed=1 mode
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN)
 * Rules: Zero injected stylesheets, zero inline styling, 4 honest button
 *        variants only, strictly < 38 KB.
 * ============================================================================ */

(function (global) {
  'use strict';

  const GPN = global.GPN;
  if (!GPN || !GPN.ui) return;

  const {
    esc,
    toast,
    cleanPhone10,
    r2Icon,
    sweepBrokenImages,
    svgFallback,
    printPureWhitePdf
  } = GPN.ui;

  const U = GPN.URLS || {};
  const $ = (id) => document.getElementById(id);
  const isEmbed = typeof GPN.isEmbedMode === 'function' ? GPN.isEmbedMode() : false;
  const isHi = () => Boolean(GPN.i18n && GPN.i18n.getLang() === 'hi');

  const r2Ico = (file) => (
    typeof GPN.r2IconUrl === 'function'
      ? GPN.r2IconUrl(file)
      : 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/' + file
  );
  const r2Top = (file) => (
    typeof GPN.r2TopbarUrl === 'function'
      ? GPN.r2TopbarUrl(file)
      : 'https://assets.guidedpathnoida.in/gpn/app-top-bar-icons/' + file
  );

  /* Verified R2 Icons from core-urls.js */
  const R2_PRINT_ICO = U.ICON_PRINT || r2Ico('icon-print.png');
  const R2_WEB_ICO = U.NAV_WEBSITE || r2Top('nav-website.png');
  const R2_HOME_ICO = U.NAV_HOME || r2Top('nav-home.png');
  const R2_SCHEDULE_ICO = U.ICON_CLASS_SCHEDULES || r2Ico('icon-class-schedules.png');
  const R2_FILES_ICO = U.ICON_STUDY_FILES || r2Ico('icon-study-files.png');
  const R2_ESTORE_ICO = U.ICON_ESTORE || r2Ico('estore-shop.png');
  const R2_CONTACT_ICO = U.NAV_CONTACT || U.ICON_INFO_CONTACT || r2Ico('contact-us.png');
  const R2_LOCATE_ICO = U.NAV_LOCATE || r2Ico('locate-us.png');
  const R2_ABOUT_ICO = U.NAV_ABOUT || U.ICON_INFO_ABOUT || r2Ico('about-us.png');

  /* Official Website Links for "View on Website" */
  const OFFICIAL_WEBSITE_MAP = {
    about: U.WEBSITE_ABOUT || 'https://www.guidedpathnoida.in/about',
    courses: U.WEBSITE_COURSES || 'https://www.guidedpathnoida.in/courses',
    fees: U.WEBSITE_COURSES || 'https://www.guidedpathnoida.in/courses',
    'exam-rules': U.WEBSITE_RESOURCES || 'https://www.guidedpathnoida.in/resources',
    refunds: U.WEBSITE_REFUNDS || 'https://www.guidedpathnoida.in/refunds',
    privacy: U.WEBSITE_PRIVACY || 'https://www.guidedpathnoida.in/privacy',
    disclaimer: U.WEBSITE_DISCLAIMER || 'https://www.guidedpathnoida.in/disclaimer',
    contact: U.WEBSITE_CONTACT || 'https://www.guidedpathnoida.in/contact',
    locate: U.WEBSITE_LOCATE || 'https://www.guidedpathnoida.in/locate',
    'online-channels': U.WEBSITE_SOCIAL || 'https://www.guidedpathnoida.in/social',
    'online-presence': U.WEBSITE_SOCIAL || 'https://www.guidedpathnoida.in/social'
  };

  /* Verified Channel Icon Fallback Map (if any pages.json entry omits icon) */
  const CHANNEL_ICON_MAP = {
    about: U.ICON_INFO_ABOUT || r2Ico('info-about.png'),
    courses: U.ICON_INFO_FEES || r2Ico('info-fees.png'),
    fees: U.ICON_INFO_FEES || r2Ico('info-fees.png'),
    'exam-rules': U.ICON_INFO_EXAM_RULES || r2Ico('info-exam-rules.png'),
    refunds: U.ICON_INFO_REFUNDS || r2Ico('info-refunds.png'),
    privacy: U.ICON_INFO_PRIVACY || r2Ico('info-privacy.png'),
    disclaimer: U.ICON_INFO_DISCLAIMER || r2Ico('info-disclaimer.png'),
    contact: R2_CONTACT_ICO,
    locate: R2_LOCATE_ICO,
    'online-channels': U.ICON_INFO_CHANNELS || r2Ico('info-channels.png'),
    'online-presence': U.ICON_INFO_CHANNELS || r2Ico('info-channels.png')
  };

  /* Inline Emoji-to-R2 Normalizer for Headings & Buttons Inside Channel Articles */
  const INLINE_EMOJI_TO_R2 = [
    { re: /^\s*(?:\u{1F4DE}|\u260E\uFE0F?|\u2709\uFE0F?|\u{1F4E7})\s*/u, url: R2_CONTACT_ICO, key: 'contact-us' },
    { re: /^\s*(?:\u{1F4CD}|\u{1F5FA}\uFE0F?)\s*/u, url: R2_LOCATE_ICO, key: 'locate-us' },
    { re: /^\s*(?:\u2139\uFE0F?|\u{1F3DB}\uFE0F?)\s*/u, url: R2_ABOUT_ICO, key: 'about-us' },
    { re: /^\s*(?:\u{1F3E0})\s*/u, url: R2_HOME_ICO, key: 'nav-home' },
    { re: /^\s*(?:\u{1F310})\s*/u, url: R2_WEB_ICO, key: 'nav-website' },
    { re: /^\s*(?:\u{1F4DA}|\u{1F4D6})\s*/u, url: R2_FILES_ICO, key: 'icon-study-files' },
    { re: /^\s*(?:\u{1F6D2})\s*/u, url: R2_ESTORE_ICO, key: 'estore-shop' },
    { re: /^\s*(?:\u{1F3C6})\s*/u, url: U.ICON_TOPPERS || r2Ico('icon-toppers-leaderboard.png'), key: 'icon-toppers-leaderboard' },
    { re: /^\s*(?:\u{1F4C5}|\u{1F5D3}\uFE0F?)\s*/u, url: R2_SCHEDULE_ICO, key: 'icon-class-schedules' },
    { re: /^\s*(?:\u{1F393})\s*/u, url: U.ICON_STUDENT_PORTAL || r2Ico('student-portal.png'), key: 'student-portal' },
    { re: /^\s*(?:\u{1F468}\u200D\u{1F469}\u200D\u{1F467}|\u{1F46A})\s*/u, url: U.ICON_PARENT_PORTAL || r2Ico('parent-portal.png'), key: 'parent-portal' },
    { re: /^\s*(?:\u{1F4B0}|\u{1F4B3})\s*/u, url: U.ICON_FINANCE || r2Ico('icon-finance.png'), key: 'icon-finance' },
    { re: /^\s*(?:\u{1F5A8}\uFE0F?)\s*/u, url: R2_PRINT_ICO, key: 'icon-print' },
    { re: /^\s*(?:\u26A0\uFE0F?)\s*/u, url: U.ICON_ERROR_REPORTS || r2Ico('icon-error-reports.png'), key: 'icon-error-reports' }
  ];

  let pages = [];
  let activeId = 'about';
  let loadSeq = 0;
  const htmlCache = {};

  /* ==========================================================================
   * 01. SHELL CHROME & STICKY OFFSET SYNC (?embed=1 PROTECTED)
   * ========================================================================== */
  function syncStickyMetrics() {
    if (isEmbed) return;
    if (typeof GPN.syncTopbarHeightVar === 'function') GPN.syncTopbarHeightVar();
    if (typeof GPN.syncTopbarActiveState === 'function') GPN.syncTopbarActiveState();
  }

  function getLiveOfficeHours(lang) {
    if (GPN.ui && typeof GPN.ui.getOfficeHours === 'function') {
      return GPN.ui.getOfficeHours(lang);
    }
    const wantHi = lang ? (lang === 'hi') : isHi();
    return wantHi
      ? (GPN.OFFICE_HOURS_HI || 'सोम–शनि: सुबह 8:00 – रात 10:00 | रवि: सुबह 10:00 – रात 8:00')
      : (GPN.OFFICE_HOURS || 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM');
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

  function syncArticleOfficeHours(root) {
    const scope = root || $('activeChannelArticle');
    if (!scope) return;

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

  if (isEmbed) {
    document.body.classList.add('is-embed');
  } else {
    GPN.renderTopbar('gpnTopbarSlot', { helpTopic: 'digital-hub' });
    GPN.initWidgets('DIGITAL_HUB');
    GPN.initMarquee('gpnMarqueeBar');
    GPN.initFooter('gpnFooter');
    syncStickyMetrics();
  }
  if (typeof GPN.registerSW === 'function') GPN.registerSW();

  /* ==========================================================================
   * 02. CHANNEL LOOKUP, ASSET RESOLUTION & RAIL CENTERING
   * ========================================================================== */
  function normalizeChannelId(raw) {
    const clean = String(raw || '').replace(/^#\/?/, '').trim().toLowerCase();
    if (!clean) return 'about';
    if (clean === 'online-presence') return 'online-channels';
    return clean;
  }

  function getRequestedChannelId() {
    const hashRaw = String(global.location.hash || '').trim();
    if (hashRaw && hashRaw !== '#') return normalizeChannelId(hashRaw);
    try {
      const qPage = new URLSearchParams(global.location.search).get('page');
      if (qPage) return normalizeChannelId(qPage);
    } catch (e) {}
    return 'about';
  }

  function findPageById(id) {
    const target = normalizeChannelId(id);
    let found = pages.find((p) => String(p.id || '').toLowerCase() === target);
    if (!found && target === 'online-channels') {
      found = pages.find((p) => String(p.id || '').toLowerCase() === 'online-presence');
    }
    return found || pages[0] || null;
  }

  function isOnlineChannelsPage(page) {
    if (!page) return false;
    const pid = String(page.id || '').toLowerCase();
    return pid === 'online-channels' || pid === 'online-presence';
  }

  function resolveChannelIcon(page) {
    const pid = String((page && page.id) || 'about').toLowerCase();
    if (page && page.icon) {
      const versioned = typeof GPN.r2Url === 'function' ? GPN.r2Url(page.icon) : page.icon;
      return typeof GPN.resolveAsset === 'function' ? GPN.resolveAsset(versioned) : versioned;
    }
    if (CHANNEL_ICON_MAP[pid]) return CHANNEL_ICON_MAP[pid];
    return typeof svgFallback === 'function' ? svgFallback(pid) : '';
  }

  function resolveOfficialWebsiteUrl(page) {
    if (page && page.websiteUrl && /^https:\/\//i.test(page.websiteUrl)) {
      return page.websiteUrl;
    }
    const pid = String((page && page.id) || '').toLowerCase();
    return OFFICIAL_WEBSITE_MAP[pid] || U.WEBSITE || 'https://www.guidedpathnoida.in';
  }

  function sanitizeLocalFile(rawFile) {
    const clean = String(rawFile || '').trim().replace(/^\.?\//, '');
    return /^[a-z0-9._-]+\.html$/i.test(clean) ? clean : '';
  }

  /* Center Active Channel Pill Inside Mobile/Tablet Sticky Rail Without Vertical Jump */
  function centerActiveChannelBtn(instant) {
    const rail = $('channelRail');
    if (!rail || global.innerWidth >= 960) return;
    const activeBtn = rail.querySelector('.gpn-channel-btn.active');
    if (!activeBtn) return;

    const doScroll = () => {
      const targetLeft = Math.max(
        0,
        activeBtn.offsetLeft - Math.round((rail.clientWidth - activeBtn.offsetWidth) / 2)
      );
      try {
        rail.scrollTo({ left: targetLeft, behavior: instant ? 'auto' : 'smooth' });
      } catch (e) {
        rail.scrollLeft = targetLeft;
      }
    };

    requestAnimationFrame(() => requestAnimationFrame(doScroll));
  }

  function renderChannelRail() {
    const rail = $('channelRail');
    if (!rail) return;

    const hi = isHi();
    let lastGroup = '';
    let html = '';

    pages.forEach((p) => {
      const grp = hi ? (p.groupHi || p.group || '') : (p.group || '');
      if (grp && grp !== lastGroup) {
        lastGroup = grp;
        html += '<div class="dh-group-lbl">' + esc(grp) + '</div>';
      }
      const title = hi ? (p.titleHi || p.title) : p.title;
      const iconSrc = resolveChannelIcon(p);
      const isAct = String(p.id || '').toLowerCase() === String(activeId || '').toLowerCase();
      html +=
        '<button type="button" class="gpn-channel-btn' + (isAct ? ' active' : '') + '"' +
        ' data-ch-id="' + esc(p.id) + '"' +
        (isAct ? ' aria-current="page"' : '') + '>' +
          '<img src="' + esc(iconSrc) + '" alt="' + esc(title) + '" data-fallback-key="' + esc(p.id) + '" loading="eager" decoding="async">' +
          '<span>' + esc(title) + '</span>' +
        '</button>';
    });

    rail.innerHTML = html;
    if (typeof sweepBrokenImages === 'function') sweepBrokenImages(rail);

    rail.querySelectorAll('[data-ch-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextId = btn.dataset.chId;
        if (normalizeChannelId(global.location.hash) !== normalizeChannelId(nextId)) {
          global.location.hash = '#' + nextId;
        } else {
          loadChannel(nextId, { instant: false, scrollTop: true });
        }
      });
    });

    centerActiveChannelBtn(true);
    syncStickyMetrics();
  }

  /* ==========================================================================
   * 03. ARTICLE HYDRATION, CONTACT FORM, EMOJI UPGRADE & PURE-WHITE PRINT
   * ========================================================================== */
  function upgradeInlineChannelIcons(root) {
    if (!root) return;
    root.querySelectorAll('.gpn-btn, h2, h3, h4').forEach((el) => {
      if (el.querySelector('img')) return;
      const first = el.firstChild;
      if (!first || first.nodeType !== 3) return;
      const txt = first.nodeValue || '';
      for (let i = 0; i < INLINE_EMOJI_TO_R2.length; i++) {
        const rule = INLINE_EMOJI_TO_R2[i];
        if (rule.re.test(txt)) {
          first.nodeValue = txt.replace(rule.re, '');
          const tmp = document.createElement('span');
          tmp.innerHTML = r2Icon(
            rule.url,
            rule.key,
            el.classList.contains('gpn-btn') ? 'gpn-r2-ico-sm' : 'gpn-r2-ico-md'
          );
          const imgNode = tmp.firstChild;
          if (imgNode) el.insertBefore(imgNode, first);
          break;
        }
      }
    });
  }

  function applyOnlineChannelsAdminOverride(articleEl, bundle) {
    if (!articleEl) return false;
    const customHtml = String(
      (bundle && bundle.onlineChannelsCustomHtml) ||
      (bundle && bundle.footer && bundle.footer.onlineChannelsCustomHtml) ||
      ''
    ).trim();
    if (!customHtml) return false;

    const slot = articleEl.querySelector('#onlineChannelsCustomSlot') || articleEl;
    const defaultView = articleEl.querySelector('#onlineChannelsDefaultView');
    if (defaultView && slot !== articleEl) {
      defaultView.classList.add('gpn-hidden');
    }
    slot.classList.remove('gpn-hidden');
    if (typeof GPN.injectHtmlWithScripts === 'function') {
      GPN.injectHtmlWithScripts(slot, customHtml);
    } else {
      slot.innerHTML = customHtml;
    }
    return true;
  }

  function wireChannelInteractiveElements(stage) {
    if (!stage) return;
    const contactForm = stage.querySelector('#gpnContactForm');
    if (!contactForm || contactForm.dataset.gpnWired === '1') return;

    contactForm.dataset.gpnWired = '1';
    contactForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const deptEl = contactForm.querySelector('#cntDept');
      const nameEl = contactForm.querySelector('#cntName');
      const phoneEl = contactForm.querySelector('#cntPhone');
      const emailEl = contactForm.querySelector('#cntEmail');
      const subjEl = contactForm.querySelector('#cntSubject');
      const msgEl = contactForm.querySelector('#cntMessage, #cntMsg');
      const statusEl = contactForm.querySelector('#cntStatus');
      const submitBtn = contactForm.querySelector('#btnCntSubmit');
      if (!statusEl || !submitBtn) return;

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

      const showErr = (txt) => {
        statusEl.className = 'gpn-alert gpn-alert-err gpn-mt-sm';
        statusEl.textContent = txt;
      };

      if (name.length < 2) return showErr('Please enter your full name.');
      if (phoneRaw && !phone) return showErr('Please enter a valid 10-digit Indian mobile number.');
      if (!phone && !email) {
        return showErr('Please provide at least a 10-digit mobile number or email address so we can reply.');
      }
      if (message.length < 8) return showErr('Please enter a short message (at least 8 characters).');

      submitBtn.disabled = true;
      const origHtml = submitBtn.innerHTML;
      submitBtn.textContent = isHi() ? 'संदेश भेजा जा रहा है...' : 'Sending Enquiry...';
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

      submitBtn.disabled = false;
      submitBtn.innerHTML = origHtml;

      if (res && res.ok) {
        contactForm.reset();
        const hi = isHi();
        const hours = getLiveOfficeHours(hi ? 'hi' : 'en');
        statusEl.className = 'gpn-alert gpn-alert-ok gpn-mt-sm';
        statusEl.innerHTML =
          '<strong>' + (hi ? 'संदेश भेज दिया गया!' : 'Enquiry Sent!') + '</strong> ' +
          esc((res.data && res.data.message) || (
            hi
              ? ('आपका संदेश सीधे ' + dept + ' को भेजा गया है। कार्यालय समय (' + hours + ') में शीघ्र उत्तर दिया जाएगा।')
              : ('Routed directly to ' + dept + '. We will respond during Office Hours (' + hours + ').')
          ));
        toast((hi ? 'संदेश भेज दिया गया: ' : 'Enquiry sent to ') + dept, 'ok');
      } else {
        const mailHref = 'mailto:' + encodeURIComponent(dept) +
          '?subject=' + encodeURIComponent('GPN Enquiry from ' + name) +
          '&body=' + encodeURIComponent(
            'Name: ' + name + '\nPhone: ' + (phone || '-') + '\nEmail: ' + (email || '-') + '\n\n' + message
          );
        statusEl.className = 'gpn-alert gpn-alert-warn gpn-mt-sm';
        statusEl.innerHTML =
          esc((res && res.error) || 'Could not send directly right now.') +
          ' <a href="' + esc(mailHref) + '">Open in Email App &raquo;</a>';
      }
    });
  }

  function applyArticleLang() {
    const lang = (GPN.i18n && GPN.i18n.getLang()) || 'en';
    document.querySelectorAll('#activeChannelArticle [data-lang-block]').forEach((el) => {
      const blk = el.getAttribute('data-lang-block');
      el.classList.toggle('gpn-hidden', blk !== lang);
    });
  }

  function printActiveChannel(page) {
    const article = $('activeChannelArticle');
    if (!article || typeof printPureWhitePdf !== 'function') return;

    const hi = isHi();
    const title = page ? (hi ? (page.titleHi || page.title) : page.title) : 'Guided Path Noida Information';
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

  /* ==========================================================================
   * 04. MAIN CHANNEL LOADER (DOMParser #gpnDigitalContent + Race Guard)
   * ========================================================================== */
  async function loadChannel(id, opts) {
    opts = opts || {};
    if (!pages.length) return;
    const page = findPageById(id);
    if (!page) return;

    const seq = ++loadSeq;
    activeId = page.id;

    document.querySelectorAll('#channelRail [data-ch-id]').forEach((b) => {
      const match = String(b.dataset.chId || '').toLowerCase() === String(activeId).toLowerCase();
      b.classList.toggle('active', match);
      if (match) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    centerActiveChannelBtn(Boolean(opts.instant));
    syncStickyMetrics();

    if (opts.scrollTop && global.scrollY > 0) {
      try {
        global.scrollTo({ top: 0, behavior: opts.instant ? 'auto' : 'smooth' });
      } catch (e) {
        global.scrollTo(0, 0);
      }
    }

    const hi = isHi();
    const displayTitle = hi ? (page.titleHi || page.title) : page.title;
    const displayGroup = hi ? (page.groupHi || page.group || 'Information') : (page.group || 'Information');
    document.title = displayTitle + ' — GPN Central HUB | Guided Path Noida';

    const stage = $('channelStage');
    if (!stage) return;

    stage.innerHTML =
      '<div class="gpn-skeleton gpn-skeleton-line"></div>' +
      '<div class="gpn-skeleton gpn-skeleton-card"></div>';

    try {
      const safeFile = sanitizeLocalFile(page.file);
      if (!safeFile) throw new Error('Invalid channel file reference.');

      let extractedHtml = htmlCache[safeFile];
      if (!extractedHtml) {
        const ver = encodeURIComponent(GPN.VERSION || '2026.6.0');
        const resp = await fetch('./' + safeFile + '?v=' + ver);
        if (!resp.ok) throw new Error('Channel page could not be loaded (HTTP ' + resp.status + ').');
        const rawHtml = await resp.text();

        /* Zero Duplicate Chrome Rule: Parse with DOMParser and extract ONLY #gpnDigitalContent */
        const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
        const mainNode = doc.querySelector('#gpnDigitalContent');
        if (!mainNode) {
          throw new Error('Channel file "' + safeFile + '" is missing required #gpnDigitalContent wrapper.');
        }
        mainNode.querySelectorAll('script, style').forEach((n) => n.remove());
        extractedHtml = mainNode.innerHTML;
        htmlCache[safeFile] = extractedHtml;
      }

      if (seq !== loadSeq) return;

      const iconSrc = resolveChannelIcon(page);
      const websiteUrl = resolveOfficialWebsiteUrl(page);

      /* Clean Stage Header + Slim Non-Duplicate Bottom Strip (Zero Repeated Home / Contact / Locate) */
      stage.innerHTML =
        '<div class="dh-stage-head">' +
          '<div class="dh-stage-title-wrap">' +
            '<img class="dh-stage-icon" src="' + esc(iconSrc) + '" alt="' + esc(displayTitle) + '" data-fallback-key="' + esc(page.id) + '" loading="eager" decoding="async">' +
            '<div class="dh-stage-title-copy">' +
              '<h1 class="gpn-card-title dh-stage-title">' + esc(displayTitle) + '</h1>' +
              '<div class="dh-stage-meta">' + esc(displayGroup) + ' &middot; Guided Path Noida</div>' +
            '</div>' +
          '</div>' +
          '<div class="dh-stage-actions gpn-no-print">' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="btnPrintChannel">' +
              r2Icon(R2_PRINT_ICO, 'icon-print', 'gpn-r2-ico-sm') +
              '<span>' + (hi ? 'प्रिंट / PDF' : 'Print / Save PDF') + '</span>' +
            '</button>' +
            '<a class="gpn-btn gpn-btn-primary gpn-btn-sm" href="' + esc(websiteUrl) + '" target="_blank" rel="noopener noreferrer">' +
              r2Icon(R2_WEB_ICO, 'nav-website', 'gpn-r2-ico-sm') +
              '<span>' + (hi ? 'वेबसाइट पर देखें' : 'View on Website') + '</span>' +
            '</a>' +
          '</div>' +
        '</div>' +
        '<article class="gpn-digital-article" id="activeChannelArticle">' + extractedHtml + '</article>' +
        '<nav class="dh-stage-foot gpn-no-print embed-hide" aria-label="Explore More">' +
          '<a class="gpn-btn gpn-btn-sm" href="../schedule.html">' +
            r2Icon(R2_SCHEDULE_ICO, 'icon-class-schedules', 'gpn-r2-ico-sm') +
            '<span>' + (hi ? 'लाइव शेड्यूल' : 'Live Schedule') + '</span>' +
          '</a>' +
          '<a class="gpn-btn gpn-btn-sm" href="../resources.html">' +
            r2Icon(R2_FILES_ICO, 'icon-study-files', 'gpn-r2-ico-sm') +
            '<span>' + (hi ? 'रिसोर्स हब' : 'Resources Hub') + '</span>' +
          '</a>' +
          '<a class="gpn-btn gpn-btn-sm" href="../estore.html">' +
            r2Icon(R2_ESTORE_ICO, 'estore-shop', 'gpn-r2-ico-sm') +
            '<span>' + (hi ? 'GPN ई-स्टोर' : 'GPN E-Store') + '</span>' +
          '</a>' +
        '</nav>';

      const printBtn = $('btnPrintChannel');
      if (printBtn) printBtn.addEventListener('click', () => printActiveChannel(page));

      const articleEl = $('activeChannelArticle');

      if (typeof GPN.hydrateAssets === 'function') GPN.hydrateAssets(stage);

      const cached = typeof GPN.getCachedPublicBundle === 'function' ? GPN.getCachedPublicBundle() : null;
      if (cached && GPN.ui && typeof GPN.ui.setOfficeHours === 'function') {
        GPN.ui.setOfficeHours(cached);
      }

      if (isOnlineChannelsPage(page)) {
        const overridden = applyOnlineChannelsAdminOverride(articleEl, cached);
        if (!overridden && typeof GPN.hydrateDynamicSocials === 'function') {
          GPN.hydrateDynamicSocials(stage);
        }
        if (typeof GPN.getPublicBundle === 'function') {
          GPN.getPublicBundle({
            onFresh: (fresh) => {
              if (fresh && GPN.ui && typeof GPN.ui.setOfficeHours === 'function') {
                GPN.ui.setOfficeHours(fresh);
              }
              if (seq === loadSeq && isOnlineChannelsPage(findPageById(activeId)) && document.contains(articleEl)) {
                const freshOverridden = applyOnlineChannelsAdminOverride(articleEl, fresh);
                if (!freshOverridden && typeof GPN.hydrateDynamicSocials === 'function') {
                  GPN.hydrateDynamicSocials(stage);
                }
              }
            }
          });
        }
      } else if (typeof GPN.hydrateDynamicSocials === 'function') {
        GPN.hydrateDynamicSocials(stage);
      }

      wireChannelInteractiveElements(stage);
      upgradeInlineChannelIcons(articleEl);
      if (GPN.i18n && typeof GPN.i18n.applyI18nToDom === 'function') {
        GPN.i18n.applyI18nToDom(stage);
      }
      applyArticleLang();
      syncArticleOfficeHours(articleEl);
      if (typeof sweepBrokenImages === 'function') sweepBrokenImages(stage);
      syncStickyMetrics();
    } catch (err) {
      if (seq !== loadSeq) return;
      stage.innerHTML =
        '<div class="gpn-alert gpn-alert-err">' +
          esc((err && err.message) || 'Unable to load channel content.') +
        '</div>';
    }
  }

  /* ==========================================================================
   * 05. EVENT LISTENERS & BOOTSTRAP
   * ========================================================================== */
  global.addEventListener('hashchange', () => {
    loadChannel(getRequestedChannelId(), { instant: false, scrollTop: true });
  });

  global.addEventListener('gpn:langchange', () => {
    renderChannelRail();
    loadChannel(activeId, { instant: true, scrollTop: false });
  });

  global.addEventListener('gpn:officehours', () => {
    syncArticleOfficeHours($('activeChannelArticle'));
  });

  global.addEventListener('resize', () => {
    syncStickyMetrics();
    centerActiveChannelBtn(true);
  }, { passive: true });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(syncStickyMetrics).catch(() => {});
  }

  (async function boot() {
    try {
      const ver = encodeURIComponent(GPN.VERSION || '2026.6.0');
      const r = await fetch('./pages.json?v=' + ver);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const data = await r.json();
      pages = Array.isArray(data) ? data : [];
    } catch (e) {
      const stage = $('channelStage');
      if (stage) {
        stage.innerHTML =
          '<div class="gpn-alert gpn-alert-err">Could not load ./pages.json channel registry.</div>';
      }
      return;
    }

    if (!pages.length) {
      const stage = $('channelStage');
      if (stage) {
        stage.innerHTML = '<div class="gpn-alert gpn-alert-warn">No information channels configured.</div>';
      }
      return;
    }

    const initialPage = findPageById(getRequestedChannelId());
    if (initialPage) activeId = initialPage.id;
    renderChannelRail();
    loadChannel(activeId, { instant: true, scrollTop: true });
  })();
})(window);
