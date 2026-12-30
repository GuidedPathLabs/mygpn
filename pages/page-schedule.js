/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-schedule.js
 * Role: Live Class Schedule (Today IST) Controller (schedule.html)
 *   - Live IST clock & Today-only faculty calendars (offline.calendars.today
 *     + offline.calendars.publicList) with multi-key deduplication
 *   - Live Admin-Editable Center Office Hours (EN + HI) synced automatically
 *     into the reminder guide on load, gpn:officehours & gpn:langchange
 *   - 1-Tap Add to My Google Calendar (?cid=) & Apple/Outlook (.ics)
 *   - 1-Tap Share Schedule (Web Share API + WhatsApp / Copy Link modal)
 *   - Slim 3-button bottom navigation label sync (Student, Parent, Toppers)
 *   - Full ?embed=1 chrome-free compatibility & bilingual EN/HI live switching
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN)
 * Rules: Zero injected stylesheets, zero inline styling, 4 honest button
 *        variants only, strictly < 25 KB.
 * ============================================================================ */

(function (global) {
  'use strict';

  const GPN = global.GPN;
  if (!GPN || !GPN.ui) return;

  const { esc, todayISTStr, toast, openModal, imgWithFallback, sweepBrokenImages, empty } = GPN.ui;
  const $ = (id) => document.getElementById(id);

  const isEmbed = typeof GPN.isEmbedMode === 'function' ? GPN.isEmbedMode() : false;
  const PUBLIC_URL = (GPN.URLS && GPN.URLS.SCHEDULE_PAGE) || 'https://my.guidedpathnoida.in/schedule.html';
  const R2_CAL_ICO = (GPN.URLS && GPN.URLS.ICON_CLASS_SCHEDULES) ||
    (typeof GPN.r2IconUrl === 'function' ? GPN.r2IconUrl('icon-class-schedules.png') : '');
  const R2_WA_ICO = typeof GPN.r2SocialUrl === 'function'
    ? GPN.r2SocialUrl('whatsapp.png')
    : 'https://assets.guidedpathnoida.in/social/whatsapp.png';

  const DEFAULT_OH_EN = 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM';
  const DEFAULT_OH_HI = 'सोम–शनि: सुबह 8:00 – रात 10:00 | रवि: सुबह 10:00 – रात 8:00';

  if (isEmbed) {
    document.body.classList.add('is-embed');
    const embBar = $('schEmbedBar');
    if (embBar) embBar.classList.remove('gpn-hidden');
  } else {
    GPN.renderTopbar('gpnTopbarSlot', { helpTopic: 'home' });
    GPN.initWidgets('HOMEPAGE');
    GPN.initMarquee('gpnMarqueeBar');
    GPN.initFooter('gpnFooter');
  }
  if (typeof GPN.registerSW === 'function') GPN.registerSW();

  let cachedCards = [];
  let cachedTodayLabel = todayISTStr();
  let loadSeq = 0;

  const isHi = () => Boolean(GPN.i18n && GPN.i18n.getLang() === 'hi');

  function getLiveOfficeHours(hi) {
    if (GPN.ui && typeof GPN.ui.getOfficeHours === 'function') {
      return GPN.ui.getOfficeHours(hi ? 'hi' : 'en');
    }
    return hi
      ? (GPN.OFFICE_HOURS_HI || DEFAULT_OH_HI)
      : (GPN.OFFICE_HOURS || DEFAULT_OH_EN);
  }

  /* ==========================================================================
   * 01. LIVE IST CLOCK & BILINGUAL COPY + LIVE OFFICE HOURS SYNC
   * ========================================================================== */
  function updateIstClock() {
    const el = $('schIstClock');
    if (!el) return;
    try {
      const timeStr = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }).format(new Date());
      el.textContent = timeStr + ' IST';
    } catch (e) {
      el.textContent = 'IST';
    }
  }

  function applyPageCopy() {
    const hi = isHi();
    const setTxt = (id, v) => { const n = $(id); if (n) n.textContent = v; };
    const liveHours = getLiveOfficeHours(hi);

    setTxt('schPageTitle', hi ? 'आज की लाइव क्लास समय-सारणी (IST)' : "Today's Live Class Schedule (IST)");
    setTxt('schHeroSub', hi
      ? 'गाइडेड पाथ नोएडा के शिक्षकों के Google Calendar से सीधे लाइव समय। अपने फ़ोन पर ऑटोमैटिक रिमाइंडर पाने के लिए 1-टैप में कैलेंडर जोड़ें।'
      : 'Live timings directly from Guided Path Noida faculty calendars. Subscribe once in 1 tap to get automatic reminders on your phone.');
    setTxt('schRefreshLbl', hi ? 'रिफ्रेश करें' : 'Refresh Live');
    setTxt('schShareLbl', hi ? 'शेड्यूल शेयर करें' : 'Share Schedule');

    const guideTitle = $('schGuideTitle');
    if (guideTitle) {
      const span = guideTitle.querySelector('span');
      if (span) {
        span.textContent = hi
          ? '1-टैप कैलेंडर रिमाइंडर कैसे काम करता है (निःशुल्क)'
          : 'How 1-Tap Calendar Reminders Work (Free)';
      }
    }

    const guideList = $('schGuideList');
    if (guideList) {
      guideList.innerHTML = hi
        ? '<li>ऊपर अपने शिक्षक के कार्ड पर <strong>Google Calendar में जोड़ें</strong> पर टैप करें — Google Calendar एक टैप में जुड़ जाएगा।</li>' +
          '<li>iPhone, iPad या Outlook का उपयोग कर रहे हैं? डिवाइस में सीधे जोड़ने के लिए <strong>Apple / Outlook (.ics)</strong> पर टैप करें।</li>' +
          '<li>जब भी कक्षा के समय में बदलाव, अवकाश या अतिरिक्त कक्षा घोषित होगी, आपका कैलेंडर अपने आप अपडेट होकर रिमाइंडर देगा।</li>' +
          '<li><strong>केंद्र कार्यालय समय (सेक्टर 62, नोएडा):</strong> <span data-gpn-office-hours="hi">' + esc(liveHours) + '</span>।</li>'
        : '<li>Tap <strong>Add to My Google Calendar</strong> on your teacher\'s card above — Google Calendar opens with a single confirmation prompt.</li>' +
          '<li>Using iPhone, iPad, or Outlook? Tap <strong>Apple / Outlook (.ics)</strong> to subscribe natively on your device.</li>' +
          '<li>Whenever a class timing is updated or a holiday/extra class is announced by faculty, your calendar updates automatically with reminders.</li>' +
          '<li><strong>Center Office Hours (Sector 62, Noida):</strong> <span data-gpn-office-hours="en">' + esc(liveHours) + '</span>.</li>';
    }

    const navLabels = hi
      ? { student: 'छात्र पोर्टल', parent: 'अभिभावक पोर्टल', board: 'टॉपर्स बोर्ड' }
      : { student: 'Student Portal', parent: 'Parent Portal', board: 'Toppers Board' };
    Object.keys(navLabels).forEach((k) => {
      const node = document.querySelector('[data-nav-lbl="' + k + '"]');
      if (node) node.textContent = navLabels[k];
    });
  }

  /* ==========================================================================
   * 02. MULTI-KEY DEDUPLICATING CALENDAR MERGE (STRICTLY 1 CARD PER FACULTY)
   * ========================================================================== */
  function normTitle(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[\u2013\u2014\-_|()]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractCalId(obj) {
    if (!obj) return '';
    return String(obj.calendar_id || obj.Calendar_ID || obj.calendarId || obj.cal_id || obj.calId || obj.id || '').trim();
  }

  function extractEmailFromUrl(url) {
    const s = String(url || '');
    const mCid = s.match(/[?&]cid=([^&]+)/i);
    if (mCid) {
      try { return decodeURIComponent(mCid[1]).trim(); } catch (e) { return mCid[1].trim(); }
    }
    const mIcs = s.match(/\/calendar\/ical\/([^/]+)\//i);
    if (mIcs) {
      try { return decodeURIComponent(mIcs[1]).trim(); } catch (e) { return mIcs[1].trim(); }
    }
    return '';
  }

  function extractEmailOrId(obj) {
    if (!obj) return '';
    const direct =
      obj.calendar_email_or_id ||
      obj.Calendar_Email_Or_ID ||
      obj.calendarEmailOrId ||
      obj.googleCalendarId ||
      obj.google_calendar_id ||
      obj.calendar_email ||
      obj.calendarEmail ||
      obj.email ||
      '';
    if (direct) return String(direct).trim();
    return extractEmailFromUrl(
      obj.googleSubscribeUrl || obj.google_subscribe_url || obj.Google_Subscribe_URL ||
      obj.icsUrl || obj.ics_url || obj.ICS_URL
    );
  }

  function pickNonEmpty() {
    for (let i = 0; i < arguments.length; i++) {
      const v = arguments[i];
      if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
    }
    return '';
  }

  function pickOrder(obj, fallback) {
    if (!obj) return fallback;
    const v = obj.display_order ?? obj.Display_Order ?? obj.displayOrder ?? obj.sortOrder ?? obj.sort_order;
    const num = Number(v);
    return Number.isFinite(num) ? num : fallback;
  }

  function resolveTeacherKey(card) {
    const id = String(card.calendarId || '').toUpperCase();
    const hay = (String(card.title || '') + ' ' + String(card.teacherName || '')).toLowerCase();
    if (id === 'CL0001' || hay.includes('rishu')) return 'RISHU';
    if (id === 'CL0002' || hay.includes('abhishek')) return 'ABHISHEK';
    return '';
  }

  function buildFallbackGoogleSub(calIdOrEmail) {
    const raw = String(calIdOrEmail || '').trim();
    if (!raw || /^https?:\/\//i.test(raw)) return '';
    return 'https://calendar.google.com/calendar/u/0/r?cid=' + encodeURIComponent(raw);
  }

  function buildFallbackIcs(calIdOrEmail, explicitIcs) {
    if (explicitIcs && /^https?:\/\//i.test(explicitIcs)) return explicitIcs;
    const raw = String(calIdOrEmail || '').trim();
    if (!raw) return '';
    if (/^https?:\/\//i.test(raw)) return raw;
    return 'https://calendar.google.com/calendar/ical/' + encodeURIComponent(raw) + '/public/basic.ics';
  }

  function normalizeRawCalendar(src, idx) {
    const calendarId = extractCalId(src);
    const emailOrId = extractEmailOrId(src);
    const rawGoogle = pickNonEmpty(src.googleSubscribeUrl, src.google_subscribe_url, src.Google_Subscribe_URL, src.subscribeUrl);
    const rawIcs = pickNonEmpty(src.icsUrl, src.ics_url, src.ICS_URL);
    return {
      calendarId,
      emailOrId,
      title: pickNonEmpty(src.title, src.Title, src.name, 'Faculty Class Schedule'),
      subtitle: pickNonEmpty(src.subtitle, src.Subtitle, src.description, "Today's schedule — live from calendar"),
      teacherName: pickNonEmpty(src.teacher_name, src.Teacher_Name, src.teacherName, src.facultyName),
      displayOrder: pickOrder(src, (idx + 1) * 10),
      googleSubscribeUrl: rawGoogle || buildFallbackGoogleSub(emailOrId),
      icsUrl: rawIcs || buildFallbackIcs(emailOrId, rawIcs),
      events: Array.isArray(src.events) ? src.events : [],
      error: src.error ? String(src.error) : ''
    };
  }

  function dedupeEvents(listA, listB) {
    const seen = new Set();
    const out = [];
    (Array.isArray(listA) ? listA : []).concat(Array.isArray(listB) ? listB : []).forEach((ev) => {
      if (!ev) return;
      const k = normTitle(ev.title) + '|' + normTitle(ev.timeLabel) + '|' + normTitle(ev.location);
      if (seen.has(k)) return;
      seen.add(k);
      out.push(ev);
    });
    return out;
  }

  function mergeEntryInto(target, incoming) {
    if (!target.calendarId && incoming.calendarId) target.calendarId = incoming.calendarId;
    if (!target.emailOrId && incoming.emailOrId) target.emailOrId = incoming.emailOrId;
    if (incoming.title && (incoming.title !== 'Faculty Class Schedule' || !target.title)) {
      target.title = incoming.title;
    }
    if (incoming.subtitle && (incoming.subtitle !== "Today's schedule — live from calendar" || !target.subtitle)) {
      target.subtitle = incoming.subtitle;
    }
    target.teacherName = pickNonEmpty(target.teacherName, incoming.teacherName);
    if (Number.isFinite(incoming.displayOrder) && incoming.displayOrder < target.displayOrder) {
      target.displayOrder = incoming.displayOrder;
    }
    target.googleSubscribeUrl = pickNonEmpty(target.googleSubscribeUrl, incoming.googleSubscribeUrl, buildFallbackGoogleSub(target.emailOrId));
    target.icsUrl = pickNonEmpty(target.icsUrl, incoming.icsUrl, buildFallbackIcs(target.emailOrId, ''));
    if (Array.isArray(incoming.events) && incoming.events.length) {
      target.events = target.events.length ? dedupeEvents(target.events, incoming.events) : incoming.events;
    }
    if (!target.error && incoming.error) target.error = incoming.error;
    if (target.events.length) target.error = '';
  }

  function findMatch(list, candidate) {
    const cid = String(candidate.calendarId || '').toUpperCase();
    if (cid) {
      const hitId = list.find((item) => item.calendarId && item.calendarId.toUpperCase() === cid);
      if (hitId) return hitId;
    }
    const em = String(candidate.emailOrId || '').toLowerCase();
    if (em) {
      const hitEm = list.find((item) => item.emailOrId && item.emailOrId.toLowerCase() === em);
      if (hitEm) return hitEm;
    }
    const nt = normTitle(candidate.title);
    if (nt && nt !== 'faculty class schedule') {
      const hitTitle = list.find((item) => normTitle(item.title) === nt);
      if (hitTitle) return hitTitle;
    }
    const tk = resolveTeacherKey(candidate);
    if (tk) {
      const matches = list.filter((item) => resolveTeacherKey(item) === tk);
      if (matches.length === 1) return matches[0];
    }
    return null;
  }

  function mergeCalendars(todayList, publicList) {
    const merged = [];
    const allSources = []
      .concat(Array.isArray(publicList) ? publicList : [])
      .concat(Array.isArray(todayList) ? todayList : []);

    allSources.forEach((raw, idx) => {
      if (!raw || typeof raw !== 'object') return;
      const norm = normalizeRawCalendar(raw, idx);
      const existing = findMatch(merged, norm);
      if (existing) mergeEntryInto(existing, norm);
      else merged.push(norm);
    });

    const finalOut = [];
    merged.forEach((entry) => {
      const dup = findMatch(finalOut, entry);
      if (dup) mergeEntryInto(dup, entry);
      else finalOut.push(entry);
    });

    return finalOut.sort((a, b) => a.displayOrder - b.displayOrder);
  }

  /* ==========================================================================
   * 03. CARD RENDERER & LIVE FETCHER
   * ========================================================================== */
  const ICS_SVG =
    '<svg class="gpn-svg-ico gpn-svg-ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>' +
      '<line x1="16" y1="2" x2="16" y2="6"/>' +
      '<line x1="8" y1="2" x2="8" y2="6"/>' +
      '<line x1="3" y1="10" x2="21" y2="10"/>' +
      '<path d="M12 14v4M10 16l2 2 2-2"/>' +
    '</svg>';

  function drawCards() {
    const wrap = $('schCardsWrap');
    const dateEl = $('schTodayLabel');
    const hi = isHi();
    if (dateEl) dateEl.textContent = cachedTodayLabel || todayISTStr();
    if (!wrap) return;

    if (!cachedCards.length) {
      wrap.innerHTML =
        '<div class="gpn-card">' +
          empty(hi ? 'अभी कोई लाइव फैकल्टी कैलेंडर कनेक्ट नहीं है।' : 'No live faculty calendars are published right now.') +
        '</div>';
      return;
    }

    wrap.innerHTML =
      '<div class="sch-grid">' +
        cachedCards.map((card) => {
          const events = Array.isArray(card.events) ? card.events : [];

          const eventsHtml = card.error
            ? '<div class="gpn-alert gpn-alert-warn gpn-m-0 gpn-text-sm">' + esc(card.error) + '</div>'
            : (events.length
                ? '<div class="gpn-row-list">' +
                    events.map((ev) => (
                      '<div class="gpn-cal-slot">' +
                        '<div class="gpn-cal-slot-title">' + esc(ev.title || 'Scheduled Class') + '</div>' +
                        '<div class="gpn-cal-slot-time">' + esc(ev.timeLabel || '') + '</div>' +
                        (ev.location ? '<div class="gpn-muted gpn-text-xs gpn-mt-xs">' + esc(ev.location) + '</div>' : '') +
                      '</div>'
                    )).join('') +
                  '</div>'
                : '<div class="sch-empty-day">' +
                    (hi ? 'आज इस कैलेंडर में कोई क्लास शेड्यूल नहीं है।' : 'No classes scheduled for today on this calendar.') +
                  '</div>');

          const subButtons =
            (card.googleSubscribeUrl
              ? '<a class="gpn-btn gpn-btn-primary gpn-btn-sm" href="' + esc(card.googleSubscribeUrl) + '" target="_blank" rel="noopener noreferrer">' +
                  imgWithFallback(R2_CAL_ICO, 'icon-class-schedules', '', 'gpn-r2-ico gpn-r2-ico-sm sch-ico-btn') +
                  '<span>' + (hi ? 'Google Calendar में जोड़ें' : 'Add to My Google Calendar') + '</span>' +
                '</a>'
              : '') +
            (card.icsUrl
              ? '<a class="gpn-btn gpn-btn-sm" href="' + esc(card.icsUrl) + '" target="_blank" rel="noopener noreferrer">' +
                  ICS_SVG +
                  '<span>Apple / Outlook (.ics)</span>' +
                '</a>'
              : '');

          return (
            '<article class="sch-card">' +
              '<div class="sch-card-head">' +
                '<div class="gpn-minw-0">' +
                  '<h2 class="sch-card-title">' + esc(card.title) + '</h2>' +
                  '<div class="sch-card-sub">' + esc(card.subtitle) + '</div>' +
                '</div>' +
                '<span class="sch-live-pill">' +
                  '<span class="gpn-live-dot"></span>' +
                  '<span>' + esc(events.length) + ' ' + (hi ? 'आज' : 'Today') + '</span>' +
                '</span>' +
              '</div>' +
              '<div class="sch-events-body">' + eventsHtml + '</div>' +
              (subButtons
                ? '<div class="sch-sub-foot">' +
                    '<div class="sch-sub-hint">' +
                      (hi ? '1-टैप में सब्सक्राइब करें और सभी क्लास बदलावों के ऑटो-रिमाइंडर पाएं:' : 'Subscribe once in 1 tap for automatic phone/email class reminders:') +
                    '</div>' +
                    '<div class="sch-sub-actions">' + subButtons + '</div>' +
                  '</div>'
                : '') +
            '</article>'
          );
        }).join('') +
      '</div>';

    sweepBrokenImages(wrap);
  }

  async function loadSchedule(forceRefresh) {
    const tok = ++loadSeq;
    const wrap = $('schCardsWrap');
    const btn = $('btnSchRefresh');
    if (btn) btn.disabled = true;

    if (!cachedCards.length && wrap) {
      wrap.innerHTML =
        '<div class="sch-grid">' +
          '<div class="gpn-skeleton gpn-skeleton-card sch-skeleton-tall"></div>' +
          '<div class="gpn-skeleton gpn-skeleton-card sch-skeleton-tall"></div>' +
        '</div>';
    }

    const [todayRes, pubRes] = await Promise.all([
      GPN.api('offline.calendars.today', forceRefresh ? { forceRefresh: true } : {}, { silentAuthRedirect: true }),
      GPN.api('offline.calendars.publicList', {}, { silentAuthRedirect: true })
    ]);

    if (tok !== loadSeq) return;
    if (btn) btn.disabled = false;

    const todayData = (todayRes && todayRes.ok && todayRes.data) ? todayRes.data : {};
    const pubData = (pubRes && pubRes.ok && pubRes.data) ? pubRes.data : {};

    cachedTodayLabel = todayData.todayFullLabel || todayISTStr();
    const todayArr = todayData.calendars || todayData.items || todayData.list || (Array.isArray(todayData) ? todayData : []);
    const pubArr = pubData.calendars || pubData.items || pubData.list || (Array.isArray(pubData) ? pubData : []);
    cachedCards = mergeCalendars(todayArr, pubArr);

    if (!cachedCards.length && todayRes && !todayRes.ok && pubRes && !pubRes.ok) {
      if (wrap) {
        wrap.innerHTML =
          '<div class="gpn-alert gpn-alert-err">' +
            esc(todayRes.error || pubRes.error || 'Could not load live schedule. Please check your connection and tap Refresh Live.') +
          '</div>';
      }
      return;
    }

    drawCards();
    if (forceRefresh) toast(isHi() ? 'लाइव शेड्यूल अपडेट हो गया।' : 'Live schedule refreshed.', 'ok');
  }

  /* ==========================================================================
   * 04. 1-TAP SHARE MODAL & EVENT WIRING
   * ========================================================================== */
  function openShareModal() {
    const hi = isHi();
    const waText = (hi
      ? 'गाइडेड पाथ नोएडा की आज की लाइव क्लास समय-सारणी (IST) देखें और 1-टैप में Google Calendar जोड़ें: '
      : "Check Guided Path Noida's Live Class Schedule (Today IST) & Add to Your Google Calendar in 1 tap: ") + PUBLIC_URL;
    const waHref = 'https://wa.me/?text=' + encodeURIComponent(waText);
    const html =
      '<div class="gpn-act-summary">' +
        '<div class="gpn-row-title">' + (hi ? 'लाइव क्लास शेड्यूल लिंक' : 'Live Class Schedule Link') + '</div>' +
        '<div class="gpn-muted gpn-mt-sm gpn-break gpn-text-sm"><code>' + esc(PUBLIC_URL) + '</code></div>' +
      '</div>' +
      '<div class="gpn-act-grid">' +
        '<a class="gpn-btn gpn-btn-ok gpn-btn-sm" href="' + esc(waHref) + '" target="_blank" rel="noopener noreferrer">' +
          imgWithFallback(R2_WA_ICO, 'whatsapp', '', 'gpn-r2-ico gpn-r2-ico-sm sch-ico-btn') +
          '<span>WhatsApp</span>' +
        '</a>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnCopySchUrl">' + (hi ? 'लिंक कॉपी करें' : 'Copy Link') + '</button>' +
      '</div>';

    openModal(hi ? 'शेड्यूल शेयर करें' : 'Share Live Schedule', html, {
      size: 'sm',
      centeredZoom: true,
      footerHtml: '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" onclick="GPN.ui.closeModal()">' + (hi ? 'बंद करें' : 'Close') + '</button>'
    });
    sweepBrokenImages($('gpnModalBody'));
    const cpBtn = $('btnCopySchUrl');
    if (cpBtn) {
      cpBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(PUBLIC_URL);
          toast(hi ? 'लिंक कॉपी हो गया।' : 'Schedule link copied.', 'ok');
        } catch (e) {
          toast(PUBLIC_URL, 'info');
        }
      });
    }
  }

  const refBtn = $('btnSchRefresh');
  if (refBtn) refBtn.addEventListener('click', () => loadSchedule(true));

  const shareBtn = $('btnSchShare');
  if (shareBtn) {
    shareBtn.addEventListener('click', async () => {
      if (navigator.share) {
        try {
          await navigator.share({
            title: 'Guided Path Noida — Live Class Schedule (IST)',
            text: "Check today's live IST classes at Guided Path Noida & add your teacher's calendar in 1 tap:",
            url: PUBLIC_URL
          });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      openShareModal();
    });
  }

  global.addEventListener('gpn:langchange', () => {
    applyPageCopy();
    drawCards();
  });

  global.addEventListener('gpn:officehours', applyPageCopy);

  applyPageCopy();
  updateIstClock();
  global.setInterval(updateIstClock, 30000);
  loadSchedule(false);
})(window);
