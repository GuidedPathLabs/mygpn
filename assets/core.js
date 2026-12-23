/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.18 — Dedicated Hub Brand
 * Emblem, Scroll-Reveal Card Cascade, Web Push Alerts & App Icon Badge)
 * File: gpn-hub/assets/core.js
 *
 * UPDATES v2026.5.18:
 * - Switched topbar & app brand mark (URLS.LOGO) to dedicated GPN Central HUB
 *   emblem (assets/icons/hub-emblem.png), while preserving original website
 *   logo at URLS.INSTITUTE_LOGO (gpn-logo1.jpg) untouched so www.GuidedPathNoida.in
 *   and institute printouts never break.
 * - Added splash-synced IntersectionObserver Scroll-Reveal engine (initScrollReveal)
 *   so At a Glance and all 8 Quick Link cards below YouTube slide in uniformly
 *   from left/right with diagonal sheen sweep as they enter the viewport.
 * - Scoped paint-ready image wait to above-the-fold .gpn-domino cards only.
 *
 * UPDATES v2026.5.17:
 * - Fixed Password-Update Loop: auth.password.change now persists the freshly
 *   signed JWT (res.data.token) and refreshed user object (res.data.user)
 *   returned by Contabo VPS instead of keeping the old mustChangePassword JWT.
 * - Enabled 1-Tap Verified Student Google Sign-In (intent: 'STUDENT') alongside
 *   STAFF and ESTORE, with sibling disambiguation pass-through.
 * - Added GPN.push (Native PWA Web Push subscription manager) and GPN.badge
 *   (App Icon Bubble via Badging API navigator.setAppBadge / clearAppBadge),
 *   plus 1-tap Push Alerts toggle in Slide-Out Menu Drawer & Profile Modal,
 *   and automatic push unsubscribe on Logout (shared family phone safety).
 * - Added GPN.ui.humanLabel() and upgraded statusBadge() to replace raw DB
 *   enum underscores (PAY_PER_TEST, EMBEDDED_UPLOAD, PENDING_EVAL, etc.) with
 *   clean plain English across the entire app.
 * - Added GPN.examApi (XHR binary upload with live 0%->100% progress + secure
 *   answer download / paper stream URL builders for 6/12/18/24 MB exams).
 * - Replaced mojibake password-toggle emojis with crisp Option A inline SVGs.
 * - Preserves 100% of live VPS API_URL, 2-row sticky topbar, ResizeObserver,
 *   44+ R2 icons, 3-zone widgets, bilingual EN|हिन्दी, Razorpay, Pure-White A4
 *   PDF engine, SVG chart, Paint-Ready Domino animations & v2026.5.4 backGuard.
 * ============================================================================ */

(function (global) {
  'use strict';

  /* ==========================================================================
   * 01. LIVE CONTABO VPS BACKEND API URL & PRODUCTION R2 REGISTRY
   * ========================================================================== */
  const API_ORIGIN = 'https://api.guidedpathnoida.in';
  const API_URL = API_ORIGIN + '/api';

  const VERSION = '2026.5.18';

  const URLS = {
    WEBSITE: 'https://www.guidedpathnoida.in',
    WEBSITE_LABEL: 'www.GuidedPathNoida.in',
    WEBSITE_ABOUT: 'https://www.guidedpathnoida.in/about',
    WEBSITE_PROFILE: 'https://www.guidedpathnoida.in/profile',
    WEBSITE_COURSES: 'https://www.guidedpathnoida.in/courses',
    WEBSITE_CONTACT: 'https://www.guidedpathnoida.in/contact',
    WEBSITE_LOCATE: 'https://www.guidedpathnoida.in/locate',
    WEBSITE_RESOURCES: 'https://www.guidedpathnoida.in/resources',
    WEBSITE_TIMINGS: 'https://www.guidedpathnoida.in/timings',
    WEBSITE_YOUTUBE: 'https://www.guidedpathnoida.in/youtube',
    WEBSITE_SOCIAL: 'https://www.guidedpathnoida.in/social',
    WEBSITE_PRIVACY: 'https://www.guidedpathnoida.in/privacy',
    WEBSITE_DISCLAIMER: 'https://www.guidedpathnoida.in/disclaimer',
    WEBSITE_REFUNDS: 'https://www.guidedpathnoida.in/refunds',

    RESOURCES_HUB: 'https://my.guidedpathnoida.in/resources.html',
    SCHEDULE_PAGE: 'https://my.guidedpathnoida.in/schedule.html',
    LEADERBOARD_PAGE: 'https://my.guidedpathnoida.in/leaderboard.html',
    YOUTUBE: 'https://youtube.com/@GPNPathshala',
    PORTAL: 'https://my.guidedpathnoida.in/',
    DIGITAL_HUB: 'https://my.guidedpathnoida.in/digital/',
    ABOUT: 'https://my.guidedpathnoida.in/digital/#about',
    COURSES: 'https://my.guidedpathnoida.in/digital/#courses',
    PRIVACY: 'https://my.guidedpathnoida.in/digital/#privacy',
    REFUNDS: 'https://my.guidedpathnoida.in/digital/#refunds',
    DISCLAIMER: 'https://my.guidedpathnoida.in/digital/#disclaimer',
    FEES: 'https://my.guidedpathnoida.in/digital/#fees',
    EXAM_RULES: 'https://my.guidedpathnoida.in/digital/#exam-rules',
    CONTACT: 'https://my.guidedpathnoida.in/digital/#contact',
    LOCATE: 'https://my.guidedpathnoida.in/digital/#locate',
    ONLINE_CHANNELS: 'https://my.guidedpathnoida.in/digital/#online-channels',
    ONLINE_PRESENCE: 'https://my.guidedpathnoida.in/digital/#online-channels',

    DEFAULT_WHATSAPP: 'https://wa.me/guidedpathnoida',
    WHATSAPP_CHANNEL: 'https://whatsapp.com/channel/0029VbC8KYkJ3jv2lSWsM434',
    WHATSAPP_CATALOGUE: 'https://wa.me/c/919599411511',
    GOOGLE_REVIEWS_READ: 'https://maps.app.goo.gl/nMpWsMqiAxBPkzoH8',
    GOOGLE_REVIEWS_WRITE: 'https://g.page/r/CbA8pKQuca8nEAE/review',
    GOOGLE_MAPS_DIRECTIONS: 'https://www.google.com/maps/dir/?api=1&destination=28.6195391,77.3673361',
    GOOGLE_MAPS_LARGER: 'https://www.google.com/maps/place/Guided+Path+Noida/@28.6195391,77.3673361,17z/data=!3m1!4b1!4m6!3m5!1s0x390ce5be092ebbcd:0x27af712ea4a43cb0!8m2!3d28.6195391!4d77.3673361!16s%2Fg%2F11s3llhdsh',
    GOOGLE_BUSINESS_PROFILE: 'https://share.google/C3RqTNRv2CsBG7jLc',

    LOGO: 'https://my.guidedpathnoida.in/assets/icons/hub-emblem.png',
    HUB_EMBLEM: 'assets/icons/hub-emblem.png',
    INSTITUTE_LOGO: 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg',
    ICON_BASE: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/',
    TOPBAR_ICON_BASE: 'https://assets.guidedpathnoida.in/gpn/app-top-bar-icons/',
    BADGE_ICON_BASE: 'https://assets.guidedpathnoida.in/gpn/app-badges/',
    SOCIAL_ICON_BASE: 'https://assets.guidedpathnoida.in/social/',

    NAV_HELP: 'https://assets.guidedpathnoida.in/gpn/app-top-bar-icons/nav-help.png',
    NAV_WEBSITE: 'https://assets.guidedpathnoida.in/gpn/app-top-bar-icons/nav-website.png',
    NAV_HOME: 'https://assets.guidedpathnoida.in/gpn/app-top-bar-icons/nav-home.png?v=3',

    NAV_ABOUT: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/about-us.png?v=2',
    NAV_CONTACT: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/contact-us.png?v=2',
    NAV_LOCATE: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/locate-us.png?v=2',
    NAV_INSTALL: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/instal.png?v=2',
    ICON_STUDENT_PORTAL: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/student-portal.png',
    ICON_PARENT_PORTAL: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/parent-portal.png',
    ICON_ESTORE: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/estore-shop.png',
    ICON_ADMIN_STAFF: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/admin-staff.png',
    ICON_SUPER_ADMIN: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/icon-super-admin.png',
    ICON_ACADEMIC_HEAD: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/icon-academic-head.png',
    ICON_ADMISSION_FORM: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/icon-admission-form.png',
    ICON_CLASS_SCHEDULES: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/icon-class-schedules.png',
    ICON_ERROR_REPORTS: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/icon-error-reports.png',
    ICON_FINANCE: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/icon-finance.png',
    ICON_PROFILE: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/icon-profile.png',
    ICON_TOPPERS: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/icon-toppers-leaderboard.png',
    ICON_BATCHES: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/icon-batches.png',
    ICON_ATTENDANCE: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/icon-attendance.png',
    ICON_MONTHLY_TESTS: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/icon-monthly-tests.png',
    ICON_STUDY_FILES: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/icon-study-files.png',
    ICON_SHARE: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/icon-share.png',
    ICON_OFFLINE_BOARD: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/icon-offline-board.png',
    ICON_ONLINE_BOARD: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/icon-online-board.png',
    ICON_ANNOUNCEMENTS: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/icon-announcements.png',
    ICON_LOGOUT: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/icon-logout.png',
    ICON_INFO_ABOUT: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/info-about.png',
    ICON_INFO_CHANNELS: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/info-channels.png',
    ICON_INFO_CONTACT: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/info-contact.png',
    ICON_INFO_DISCLAIMER: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/info-disclaimer.png',
    ICON_INFO_EXAM_RULES: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/info-exam-rules.png',
    ICON_INFO_FEES: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/info-fees.png',
    ICON_INFO_PRIVACY: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/info-privacy.png',
    ICON_INFO_REFUNDS: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/info-refunds.png',

    PHOTO_ADMIN: 'https://assets.guidedpathnoida.in/admin/admin.webp',
    PHOTO_ACADEMIC_HEAD: 'https://assets.guidedpathnoida.in/admin/academic_head.webp',
    ESTORE_DEFAULT_IMG: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/estore-default.png',
    YT_BANNER: 'https://assets.guidedpathnoida.in/gpn/gpn-yt.jpg',

    FILES_BASE: 'https://files.guidedpathnoida.in/',
    DOWNLOAD_BASE: 'https://download.guidedpathnoida.in/',
    SECURE_DL_BASE: 'https://secure-dl.guidedpathnoida.in',
    COMMENTS_API_BASE: 'https://comments.guidedpathnoida.in'
  };

  const OFFICIAL_CHANNELS = [
    { Label: 'YouTube — GPNPathshala', Platform: 'YouTube', URL: 'https://youtube.com/@GPNPathshala', Icon_Type: 'youtube', Icon_URL: URLS.SOCIAL_ICON_BASE + 'youtube.png' },
    { Label: 'WhatsApp Helpdesk', Platform: 'WhatsApp Direct Chat', URL: 'https://wa.me/guidedpathnoida', Icon_Type: 'whatsapp', Icon_URL: URLS.SOCIAL_ICON_BASE + 'whatsapp.png' },
    { Label: 'WhatsApp Official Channel', Platform: 'Study Alerts & Notices', URL: 'https://whatsapp.com/channel/0029VbC8KYkJ3jv2lSWsM434', Icon_Type: 'whatsapp-channel', Icon_URL: URLS.SOCIAL_ICON_BASE + 'whatsapp-channel.png' },
    { Label: 'WhatsApp Course & Fee Catalogue', Platform: 'Offline Batches & Plans', URL: 'https://wa.me/c/919599411511', Icon_Type: 'whatsapp-catalogue', Icon_URL: URLS.SOCIAL_ICON_BASE + 'whatsapp.png' },
    { Label: 'Instagram Page', Platform: 'Instagram', URL: 'https://www.instagram.com/GuidedPathNoida/', Icon_Type: 'instagram', Icon_URL: URLS.SOCIAL_ICON_BASE + 'instagram.png' },
    { Label: 'Instagram DM', Platform: 'Direct Message', URL: 'https://ig.me/m/GuidedPathNoida', Icon_Type: 'instagram-dm', Icon_URL: URLS.SOCIAL_ICON_BASE + 'instagram-messenger.png' },
    { Label: 'Facebook Page', Platform: 'Facebook', URL: 'https://www.facebook.com/GuidedPathNoida', Icon_Type: 'facebook', Icon_URL: URLS.SOCIAL_ICON_BASE + 'facebook.png' },
    { Label: 'Facebook Group', Platform: 'Student Community', URL: 'https://www.facebook.com/share/g/1DtRC5rRKk/', Icon_Type: 'facebook-group', Icon_URL: URLS.SOCIAL_ICON_BASE + 'facebook-group.png' },
    { Label: 'Facebook Messenger', Platform: 'Messenger Chat', URL: 'https://m.me/GuidedPathNoida', Icon_Type: 'messenger', Icon_URL: URLS.SOCIAL_ICON_BASE + 'facebook-messenger.png' },
    { Label: 'Threads', Platform: '@guidedpathnoida', URL: 'https://www.threads.com/@guidedpathnoida', Icon_Type: 'threads', Icon_URL: URLS.SOCIAL_ICON_BASE + 'threads.png' },
    { Label: 'X (Twitter)', Platform: '@GuidedPathNoida', URL: 'https://x.com/GuidedPathNoida', Icon_Type: 'x', Icon_URL: URLS.SOCIAL_ICON_BASE + 'x.png' },
    { Label: 'Pinterest', Platform: 'Study Visuals', URL: 'https://www.pinterest.com/guidedpathnoida', Icon_Type: 'pinterest', Icon_URL: URLS.SOCIAL_ICON_BASE + 'pinterest.png' },
    { Label: 'Google Business Profile', Platform: 'Official Profile', URL: 'https://share.google/C3RqTNRv2CsBG7jLc', Icon_Type: 'google-business', Icon_URL: URLS.SOCIAL_ICON_BASE + 'google-business-profile.png' },
    { Label: 'Read Google Reviews', Platform: 'Parent Feedback', URL: 'https://maps.app.goo.gl/nMpWsMqiAxBPkzoH8', Icon_Type: 'google-reviews', Icon_URL: URLS.SOCIAL_ICON_BASE + 'google-reviews.png' },
    { Label: 'Write a Google Review', Platform: 'Rate Guided Path Noida', URL: 'https://g.page/r/CbA8pKQuca8nEAE/review', Icon_Type: 'google-reviews', Icon_URL: URLS.SOCIAL_ICON_BASE + 'google-reviews.png' },
    { Label: 'Google Maps Directions', Platform: 'Sector 62, Noida', URL: 'https://www.google.com/maps/dir/?api=1&destination=28.6195391,77.3673361', Icon_Type: 'google-maps', Icon_URL: URLS.SOCIAL_ICON_BASE + 'google-maps.png' }
  ];

  const FACULTY_PROFILES = {
    abhishek: {
      id: 'abhishek',
      nameEn: 'Dr. Abhishek Tripathi',
      nameHi: 'डॉ. अभिषेक त्रिपाठी',
      roleEn: 'Founder, Principal Mentor & Director',
      roleHi: 'संस्थापक, मुख्य मार्गदर्शक एवं निदेशक',
      qualification: 'BDS (MIDA)',
      experienceEn: '12+ Years Teaching',
      experienceHi: '12+ वर्ष शिक्षण अनुभव',
      photo: URLS.PHOTO_ADMIN,
      fallbackKey: 'admin',
      introEn: 'Dental Surgeon & Founder of Guided Path Noida. Simplifies senior-class Mathematics, Science & NEET concepts using precision, real-life analogies, and structured Monthly 5-Test strategy.',
      introHi: 'दंत चिकित्सक एवं गाइडेड पाथ नोएडा के संस्थापक। सटीक उदाहरणों, रणनीतिक शिक्षण और मासिक 5-टेस्ट प्रणाली से कठिन गणित व विज्ञान विषयों को सरल बनाते हैं।',
      profileUrl: URLS.WEBSITE_ABOUT
    },
    rishu: {
      id: 'rishu',
      nameEn: 'Mrs. Rishu Tripathi',
      nameHi: 'श्रीमती ऋषु त्रिपाठी',
      roleEn: 'Co-Founder & Academic Head',
      roleHi: 'सह-संस्थापक एवं शैक्षणिक प्रमुख',
      qualification: 'B.A., M.A., B.Ed.',
      experienceEn: '14+ Years Teaching',
      experienceHi: '14+ वर्ष शिक्षण अनुभव',
      photo: URLS.PHOTO_ACADEMIC_HEAD,
      fallbackKey: 'academic_head',
      introEn: 'Co-Founder and foundation pillar of Guided Path Noida. Known for clarity, patience, and disciplined yet nurturing guidance across foundational, middle-school, and Humanities batches.',
      introHi: 'गाइडेड पाथ नोएडा की सह-संस्थापक एवं आधार स्तंभ। अनुशासित, स्पष्ट और स्नेहपूर्ण मार्गदर्शन से प्रत्येक छात्र की निरंतर शैक्षणिक प्रगति सुनिश्चित करती हैं।',
      profileUrl: URLS.WEBSITE_ABOUT
    }
  };

  const CLASSES = [
    'Nursery', 'LKG', 'UKG',
    'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
    'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
    'Class 11', 'Class 12'
  ];

  const WIDGET_PAGES = [
    { key: 'HOMEPAGE', label: 'Homepage' },
    { key: 'OFFLINE_STUDENT', label: 'Offline Student Portal' },
    { key: 'ONLINE_STUDENT', label: 'Online Student Portal' },
    { key: 'PARENT_PORTAL', label: 'Parent Portal' },
    { key: 'ESTORE', label: 'E-Store' },
    { key: 'RESOURCES_HUB', label: 'Resources Hub' },
    { key: 'DIGITAL_HUB', label: 'Digital Info Hub' },
    { key: 'LOGIN', label: 'Login Page' },
    { key: 'TOPPERS_BOARD', label: 'Toppers Board' }
  ];
  const WIDGET_ZONES = ['TOP', 'MIDDLE', 'BOTTOM'];

  const SES_TOKEN_KEY = 'gpn_session_token';
  const SES_USER_KEY = 'gpn_session_user';
  const SES_CHILD_KEY = 'gpn_active_child_id';
  const LANG_KEY = 'gpn_lang';
  const BUNDLE_CACHE_KEY = 'gpn_public_bundle_v6';
  const IOS_INSTALL_TAPPED_KEY = 'gpn_ios_install_tapped';
  const PUSH_DISMISSED_KEY = 'gpn_push_prompt_dismissed';

  const SVG_EYE_OPEN = '<svg class="gpn-svg-ico gpn-svg-ico-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  const SVG_EYE_OFF = '<svg class="gpn-svg-ico gpn-svg-ico-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

  /* ==========================================================================
   * 02. SYNCHRONOUS #gpn_token= CROSS-ORIGIN HANDOFF (Runs BEFORE requireAuth)
   * ========================================================================== */
  (function consumeEmbedTokenHashSync() {
    try {
      const h = String(window.location.hash || '');
      if (h.indexOf('gpn_token=') >= 0) {
        const match = h.match(/gpn_token=([^&]+)/);
        if (match && match[1]) {
          const incomingToken = decodeURIComponent(match[1]).trim();
          if (incomingToken) {
            wipeAllScopedData();
            sessionStorage.setItem(SES_TOKEN_KEY, incomingToken);
          }
        }
        const cleanedHash = h.replace(/(^#|&)gpn_token=[^&]*/g, '').replace(/^&/, '#');
        const nextUrl = window.location.pathname + window.location.search + (cleanedHash && cleanedHash !== '#' ? cleanedHash : '');
        window.history.replaceState(null, '', nextUrl);
      }
    } catch (e) {}
  })();

  function wipeAllScopedData() {
    try {
      sessionStorage.removeItem(SES_CHILD_KEY);
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const k = sessionStorage.key(i);
        if (k && (k.indexOf('gpn_cart_') === 0 || k.indexOf('gpn_cache_') === 0)) {
          sessionStorage.removeItem(k);
        }
      }
      for (let j = localStorage.length - 1; j >= 0; j--) {
        const lk = localStorage.key(j);
        if (lk && (lk.indexOf('gpn_cart_') === 0 || lk === SES_CHILD_KEY)) {
          localStorage.removeItem(lk);
        }
      }
    } catch (e) {}
  }

  /* ==========================================================================
   * 03. SUBFOLDER-SAFE PATH RESOLVER (/ vs /digital/) & HOME NAVIGATION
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
   * 04. RACE-PROOF VECTOR SVG FALLBACKS (Fallback ONLY if Custom R2 PNG Missing)
   * ========================================================================== */
  const SVG_META = {
    student: { bg: '#0E7490', fg: '#FBBF24', label: 'ST' },
    'student-portal': { bg: '#0E7490', fg: '#FBBF24', label: 'ST' },
    parent: { bg: '#059669', fg: '#FFFFFF', label: 'PR' },
    'parent-portal': { bg: '#059669', fg: '#FFFFFF', label: 'PR' },
    estore: { bg: '#B45309', fg: '#FEF08A', label: 'ES' },
    'estore-shop': { bg: '#B45309', fg: '#FEF08A', label: 'ES' },
    'resources-hub': { bg: '#0369A1', fg: '#67E8F9', label: 'LIB' },
    courses: { bg: '#0F766E', fg: '#FDE047', label: 'CRS' },
    admin: { bg: '#1E3A5F', fg: '#FBBF24', label: 'AD' },
    'admin-staff': { bg: '#1E3A5F', fg: '#FBBF24', label: 'AD' },
    academic_head: { bg: '#1E3A5F', fg: '#67E8F9', label: 'AH' },
    'icon-academic-head': { bg: '#1E3A5F', fg: '#67E8F9', label: 'AH' },
    'icon-super-admin': { bg: '#1E3A5F', fg: '#FBBF24', label: 'SA' },
    'icon-admission-form': { bg: '#0E7490', fg: '#FDE047', label: 'ADM' },
    'icon-class-schedules': { bg: '#0E4A6F', fg: '#67E8F9', label: 'CAL' },
    'icon-error-reports': { bg: '#7F1D1D', fg: '#FCA5A5', label: '!' },
    'icon-finance': { bg: '#065F46', fg: '#FBBF24', label: '₹' },
    'icon-profile': { bg: '#0E4A6F', fg: '#67E8F9', label: 'ME' },
    'icon-toppers-leaderboard': { bg: '#92400E', fg: '#FDE047', label: 'TOP' },
    'icon-batches': { bg: '#0E4A6F', fg: '#67E8F9', label: 'BAT' },
    'icon-attendance': { bg: '#065F46', fg: '#6EE7B7', label: 'ATT' },
    'icon-monthly-tests': { bg: '#1E3A5F', fg: '#FBBF24', label: 'TST' },
    'icon-study-files': { bg: '#0369A1', fg: '#BAE6FD', label: 'PDF' },
    'icon-share': { bg: '#0E4A6F', fg: '#FBBF24', label: 'SHR' },
    'icon-offline-board': { bg: '#0E4A6F', fg: '#FBBF24', label: 'OFF' },
    'icon-online-board': { bg: '#0369A1', fg: '#67E8F9', label: 'ONL' },
    'icon-announcements': { bg: '#0E4A6F', fg: '#FBBF24', label: 'ALT' },
    'icon-logout': { bg: '#7F1D1D', fg: '#FCA5A5', label: 'OUT' },
    'podium-rank-1': { bg: '#92400E', fg: '#FDE047', label: '#1' },
    'podium-rank-2': { bg: '#334155', fg: '#F8FAFC', label: '#2' },
    'podium-rank-3': { bg: '#7C2D12', fg: '#FDBA74', label: '#3' },
    'badge-faculty-star': { bg: '#1E3A5F', fg: '#FBBF24', label: '★' },
    'nav-help': { bg: '#0E4A6F', fg: '#67E8F9', label: '?' },
    'nav-website': { bg: '#0E4A6F', fg: '#67E8F9', label: 'WEB' },
    'nav-home': { bg: '#163056', fg: '#FBBF24', label: 'HM' },
    'nav-install': { bg: '#163056', fg: '#FBBF24', label: '↓' },
    instal: { bg: '#163056', fg: '#FBBF24', label: '↓' },
    'about-us': { bg: '#0E4A6F', fg: '#67E8F9', label: 'ABT' },
    'contact-us': { bg: '#0F5C58', fg: '#6EE7B7', label: 'CNT' },
    'locate-us': { bg: '#0F5C58', fg: '#FBBF24', label: 'MAP' },
    about: { bg: '#0E7490', fg: '#FFFFFF', label: 'GPN' },
    'info-about': { bg: '#0E7490', fg: '#FFFFFF', label: 'GPN' },
    privacy: { bg: '#1E3A5F', fg: '#67E8F9', label: 'PRV' },
    'info-privacy': { bg: '#1E3A5F', fg: '#67E8F9', label: 'PRV' },
    refunds: { bg: '#B45309', fg: '#FFFFFF', label: 'REF' },
    'info-refunds': { bg: '#B45309', fg: '#FFFFFF', label: 'REF' },
    disclaimer: { bg: '#475569', fg: '#FDE047', label: 'DSC' },
    'info-disclaimer': { bg: '#475569', fg: '#FDE047', label: 'DSC' },
    fees: { bg: '#059669', fg: '#FFFFFF', label: '₹' },
    'info-fees': { bg: '#059669', fg: '#FFFFFF', label: '₹' },
    'exam-rules': { bg: '#0369A1', fg: '#FDE047', label: 'EXM' },
    'info-exam-rules': { bg: '#0369A1', fg: '#FDE047', label: 'EXM' },
    contact: { bg: '#0F766E', fg: '#FFFFFF', label: 'CNT' },
    'info-contact': { bg: '#0F766E', fg: '#FFFFFF', label: 'CNT' },
    locate: { bg: '#0D9488', fg: '#FDE047', label: 'MAP' },
    'online-presence': { bg: '#1D4ED8', fg: '#FFFFFF', label: 'NET' },
    'online-channels': { bg: '#1D4ED8', fg: '#FFFFFF', label: 'NET' },
    'info-channels': { bg: '#1D4ED8', fg: '#FFFFFF', label: 'NET' },
    youtube: { bg: '#B91C1C', fg: '#FFFFFF', label: 'YT' },
    instagram: { bg: '#C026D3', fg: '#FFFFFF', label: 'IG' },
    'instagram-dm': { bg: '#A21CAF', fg: '#FFFFFF', label: 'DM' },
    'instagram-messenger': { bg: '#A21CAF', fg: '#FFFFFF', label: 'DM' },
    facebook: { bg: '#1D4ED8', fg: '#FFFFFF', label: 'FB' },
    'facebook-group': { bg: '#1E40AF', fg: '#93C5FD', label: 'GRP' },
    'facebook-messenger': { bg: '#0284C7', fg: '#FFFFFF', label: 'MSG' },
    messenger: { bg: '#0284C7', fg: '#FFFFFF', label: 'MSG' },
    threads: { bg: '#1E293B', fg: '#FFFFFF', label: '@' },
    'threads-messenger': { bg: '#1E293B', fg: '#67E8F9', label: '@DM' },
    whatsapp: { bg: '#15803D', fg: '#FFFFFF', label: 'WA' },
    'whatsapp-channel': { bg: '#166534', fg: '#FDE047', label: 'WC' },
    'whatsapp-catalogue': { bg: '#0F766E', fg: '#6EE7B7', label: 'CAT' },
    telegram: { bg: '#0284C7', fg: '#FFFFFF', label: 'TG' },
    pinterest: { bg: '#BE123C', fg: '#FFFFFF', label: 'PIN' },
    x: { bg: '#0F172A', fg: '#FFFFFF', label: 'X' },
    'x-messenger': { bg: '#0F172A', fg: '#67E8F9', label: 'XDM' },
    'google-maps': { bg: '#0D9488', fg: '#FDE047', label: 'MAP' },
    'google-reviews': { bg: '#B45309', fg: '#FEF08A', label: '★' },
    'google-business': { bg: '#1D4ED8', fg: '#FDE047', label: 'GBP' },
    'google-business-profile': { bg: '#1D4ED8', fg: '#FDE047', label: 'GBP' },
    website: { bg: '#1D4ED8', fg: '#FFFFFF', label: 'WEB' },
    logo: { bg: '#0A192F', fg: '#FBBF24', label: 'GPN' },
    product: { bg: '#172E52', fg: '#FBBF24', label: 'GPN' },
    'estore-default': { bg: '#172E52', fg: '#FBBF24', label: 'GPN' }
  };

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
    const m = SVG_META[raw] || SVG_META.logo;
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
   * 05. BILINGUAL EN | हिन्दी DICTIONARY & 12 ARROW-LIST HELP TOPICS (»)
   * ========================================================================== */
  const I18N_DICT = {
    en: {
      app_name: 'GPN Central HUB',
      app_sub: '(Guided Path Noida - Serving since 2019)',
      visit_website: 'www.GuidedPathNoida.in',
      website_short: 'Website',
      install_app: 'Install GPN Central HUB App',
      install_app_compact: 'Install',
      install_auto_hide: 'Disappears automatically once installed',
      tb_help: 'Help',
      tb_website: 'Website',
      tb_about: 'About',
      tb_contact: 'Contact',
      tb_locate: 'Locate',
      tb_home: 'Home',
      tb_install: 'Install',
      continue_as: 'Continue as',
      back_home: '« Back to Home',
      back_hub: '« Back to Info Hub',
      back_login: '« Back to Login',
      home_headline: 'Welcome to Guided Path Noida',
      home_tagline: 'Learn • Practice • Grow — Select your portal below',
      sec_portals: 'Portals',
      sec_study_store: 'Study, Courses & Store',
      sec_quick_links: 'Quick Links',
      card_student: 'Student Portal',
      card_student_sub: 'Classes, Attendance, Online Tests & Notes',
      card_parent: 'Parent Portal',
      card_parent_sub: 'Progress, GPN Center Fees & Child Cart',
      card_resources: 'Resources Hub',
      card_resources_sub: 'Free NCERT Notes, Grammar & Worksheets',
      card_estore: 'GPN E-Store',
      card_estore_sub: 'Booklets, Test Packs & Study Materials',
      card_admin: 'Staff / Admin Login',
      card_admin_sub: 'Faculty & Management Command Center',
      qlink_courses: 'Courses & Fee Structure',
      qlink_courses_sub: 'Offline Batches (Nursery–Class 12), Subjects & Fee Overview',
      qlink_about: 'About Us',
      qlink_about_sub: 'Faculty, Mission & Sector 62 Center',
      qlink_contact: 'Contact Us',
      qlink_contact_sub: 'Enquiry Form, Office Hours & WhatsApp Helpdesk',
      qlink_locate: 'Locate Us',
      qlink_locate_sub: 'Sector 62 Address, Landmarks & Google Maps',
      qlink_channels: 'Online Channels',
      qlink_channels_sub: 'YouTube, WhatsApp Channel, Instagram & Official Links',
      student_login_title: 'Student Portal Login',
      parent_login_title: 'Parent Portal Login',
      staff_login_title: 'Staff & Faculty Login',
      student_id: 'Student ID',
      parent_id_or_mobile: 'Parent ID or 10-Digit Mobile',
      staff_id: 'Staff ID or Email',
      password: 'Password',
      sign_in: 'Sign In »',
      signing_in: 'Signing in...',
      new_online_student: 'Register Now for Free • No Credit Card Required »',
      request_reactivation: 'Request Reactivation',
      continue_google: 'Continue with Google',
      register_now: 'Register Now',
      or_divider: 'OR',
      nav_home: 'Home',
      nav_coaching: 'Coaching',
      nav_fees_cart: 'Fees & Cart',
      nav_toppers: 'Toppers',
      nav_estore: 'E-Store',
      nav_menu: 'Menu',
      nav_overview: 'Overview',
      nav_students: 'Students',
      nav_offline: 'Offline',
      nav_online: 'Online',
      nav_more: 'More',
      nav_store: 'Store',
      nav_cart: 'Cart',
      nav_purchases: 'Purchases',
      nav_info_hub: 'Info Hub',
      nav_profile: 'Profile',
      menu_hubs: 'Resources Hub',
      menu_vault: 'Receipts & Report Vault',
      menu_digital: 'Rules & Info Hub',
      menu_profile: 'My Profile & Password',
      menu_alerts: 'App Notifications',
      menu_help: 'Quick Help Guide',
      menu_report: 'Having trouble? Report an issue',
      logout: 'Logout',
      profile_title: 'My Profile & Security',
      tab_contact: 'Contact & Profile',
      tab_password: 'Change Password',
      save_changes: 'Save Changes',
      update_password: 'Update Password',
      report_issue_title: 'Report an Issue',
      submit_report: 'Submit Report',
      announcements: 'Latest Announcements',
      highlights: 'Guided Path Noida at a Glance',
      toppers_board: 'Toppers Board',
      google_reviews: 'Google Reviews',
      connect_us: 'Connect with Guided Path Noida',
      info_links: 'Rules, Policies & Guides',
      estore_title: 'GPN Study E-Store',
      estore_sub: 'Booklets • Test Packs • Study Materials',
      resources_title: 'GPN Free Resources Hub',
      resources_sub: 'CBSE/NCERT Notes • Grammar • Worksheets • Solutions',
      leaderboard_title: 'GPN Hall of Excellence',
      leaderboard_sub: 'Verified Merit Leaderboards • Guided Path Noida',
      digital_title: 'GPN Info & Policy Hub',
      digital_sub: 'Courses • Rules • Fee Guide • Contact • Locate • Channels',
      digital_online_channels: 'Online Channels'
    },
    hi: {
      app_name: 'GPN Central HUB',
      app_sub: '(गाइडेड पाथ नोएडा - 2019 से सेवारत)',
      visit_website: 'www.GuidedPathNoida.in',
      website_short: 'वेबसाइट',
      install_app: 'GPN Central HUB ऐप इंस्टॉल करें',
      install_app_compact: 'इंस्टॉल',
      install_auto_hide: 'ऐप इंस्टॉल करते ही यह बटन अपने आप हट जाएगा',
      tb_help: 'मदद',
      tb_website: 'वेबसाइट',
      tb_about: 'परिचय',
      tb_contact: 'संपर्क',
      tb_locate: 'लोकेशन',
      tb_home: 'होम',
      tb_install: 'इंस्टॉल',
      continue_as: 'जारी रखें:',
      back_home: '« होम पर वापस',
      back_hub: '« जानकारी हब पर वापस',
      back_login: '« लॉगिन पर वापस',
      home_headline: 'गाइडेड पाथ नोएडा में आपका स्वागत है',
      home_tagline: 'सीखें • अभ्यास करें • आगे बढ़ें — अपना पोर्टल चुनें',
      sec_portals: 'पोर्टल्स',
      sec_study_store: 'स्टडी, कोर्स व ई-स्टोर',
      sec_quick_links: 'त्वरित लिंक',
      card_student: 'छात्र पोर्टल (Student)',
      card_student_sub: 'क्लास, उपस्थिति, ऑनलाइन टेस्ट व नोट्स',
      card_parent: 'अभिभावक पोर्टल (Parent)',
      card_parent_sub: 'प्रगति रिपोर्ट, GPN Center Fees व कार्ट',
      card_resources: 'रिसोर्स हब (निःशुल्क)',
      card_resources_sub: 'NCERT नोट्स, व्याकरण व वर्कशीट',
      card_estore: 'GPN ई-स्टोर',
      card_estore_sub: 'बुकलेट, टेस्ट पैक व स्टडी मटेरियल',
      card_admin: 'स्टाफ / एडमिन लॉगिन',
      card_admin_sub: 'शिक्षक और प्रबंधन कमांड सेंटर',
      qlink_courses: 'कोर्स और फीस विवरण',
      qlink_courses_sub: 'ऑफ़लाइन बैच (Nursery–Class 12), विषय व फीस जानकारी',
      qlink_about: 'हमारे बारे में',
      qlink_about_sub: 'शिक्षक, उद्देश्य व सेक्टर 62 केंद्र',
      qlink_contact: 'संपर्क करें',
      qlink_contact_sub: 'संपर्क फॉर्म, कार्यालय समय व WhatsApp हेल्पडेस्क',
      qlink_locate: 'लोकेशन और पता',
      qlink_locate_sub: 'सेक्टर 62 पता, लैंडमार्क व Google Maps',
      qlink_channels: 'ऑनलाइन चैनल',
      qlink_channels_sub: 'YouTube, WhatsApp चैनल, Instagram व आधिकारिक लिंक',
      student_login_title: 'Student पोर्टल Login',
      parent_login_title: 'Parent पोर्टल Login',
      staff_login_title: 'स्टाफ व शिक्षक Login',
      student_id: 'Student ID',
      parent_id_or_mobile: 'Parent ID या 10 अंकों का मोबाइल नंबर',
      staff_id: 'Staff ID या ईमेल',
      password: 'पासवर्ड (Password)',
      sign_in: 'Login करें »',
      signing_in: 'Login हो रहा है...',
      new_online_student: 'निःशुल्क रजिस्टर करें • कोई कार्ड आवश्यक नहीं »',
      request_reactivation: 'खाता पुनः सक्रिय करने का अनुरोध करें',
      continue_google: 'Google के साथ जारी रखें',
      register_now: 'निःशुल्क रजिस्टर करें',
      or_divider: 'या',
      nav_home: 'होम',
      nav_coaching: 'कोचिंग',
      nav_fees_cart: 'फीस व कार्ट',
      nav_toppers: 'टॉपर्स',
      nav_estore: 'ई-स्टोर',
      nav_menu: 'मेनू',
      nav_overview: 'ओवरव्यू',
      nav_students: 'छात्र',
      nav_offline: 'ऑफ़लाइन',
      nav_online: 'ऑनलाइन',
      nav_more: 'अधिक',
      nav_store: 'स्टोर',
      nav_cart: 'कार्ट',
      nav_purchases: 'खरीदारी',
      nav_info_hub: 'जानकारी हब',
      nav_profile: 'प्रोफ़ाइल',
      menu_hubs: 'रिसोर्स हब',
      menu_vault: 'रसीद और रिपोर्ट वॉल्ट',
      menu_digital: 'नियम व जानकारी हब',
      menu_profile: 'मेरी प्रोफ़ाइल व पासवर्ड',
      menu_alerts: 'ऐप नोटिफिकेशन अलर्ट',
      menu_help: 'त्वरित सहायता गाइड',
      menu_report: 'कोई समस्या है? रिपोर्ट करें',
      logout: 'लॉगआउट',
      profile_title: 'मेरी प्रोफ़ाइल और सुरक्षा',
      tab_contact: 'संपर्क और प्रोफ़ाइल',
      tab_password: 'पासवर्ड बदलें',
      save_changes: 'परिवर्तन सहेजें',
      update_password: 'पासवर्ड अपडेट करें',
      report_issue_title: 'समस्या की रिपोर्ट करें',
      submit_report: 'रिपोर्ट भेजें',
      announcements: 'नवीनतम घोषणाएँ',
      highlights: 'गाइडेड पाथ नोएडा एक नज़र में',
      toppers_board: 'टॉपर्स बोर्ड',
      google_reviews: 'गूगल रिव्यू',
      connect_us: 'गाइडेड पाथ नोएडा से जुड़ें',
      info_links: 'नियम, नीतियाँ और गाइड',
      estore_title: 'GPN स्टडी ई-स्टोर',
      estore_sub: 'बुकलेट • टेस्ट पैक • स्टडी मटेरियल',
      resources_title: 'GPN निःशुल्क रिसोर्स हब',
      resources_sub: 'CBSE/NCERT नोट्स • व्याकरण • वर्कशीट • समाधान',
      leaderboard_title: 'GPN मेरिट लीडरबोर्ड',
      leaderboard_sub: 'सत्यापित टॉपर्स सूची • गाइडेड पाथ नोएडा',
      digital_title: 'GPN नियम व जानकारी हब',
      digital_sub: 'कोर्स • नियम • फीस गाइड • संपर्क • पता • ऑनलाइन चैनल',
      digital_online_channels: 'ऑनलाइन चैनल'
    }
  };

  function hLink(pageOrUrl, label, external) {
    const href = external ? pageOrUrl : resolvePage(pageOrUrl);
    return '<a href="' + esc(href) + '"' + (external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(label) + '</a>';
  }

  function buildHelpTopics() {
    return {
      home: {
        titleEn: 'Using GPN Central HUB',
        titleHi: 'GPN Central HUB का उपयोग कैसे करें',
        en: [
          'Open ' + hLink('login.html?role=student', 'Student Portal') + ' or ' + hLink('login.html?role=parent', 'Parent Portal') + ' for classes, attendance, live schedules, online exams, reports, and GPN Center Fees.',
          'Browse free CBSE/NCERT chapter notes and grammar guides in ' + hLink('resources.html', 'Resources Hub') + ', explore ' + hLink('digital/#courses', 'Courses & Fee Structure') + ', check ' + hLink('schedule.html', 'Live Class Schedule') + ', or shop booklets and test packs in ' + hLink('estore.html', 'GPN E-Store') + '.',
          'Install GPN Central HUB on your home screen for a fast full-screen app experience — tap Install App on Android/Desktop, or Share (□↑) → More → Add to Home Screen on iPhone/iPad.',
          'Office Hours (Sector 62, Noida): Mon–Sat 8:00 AM – 10:00 PM | Sun 10:00 AM – 8:00 PM. Need directions? Open ' + hLink('digital/#locate', 'Locate Us') + ' or ' + hLink('digital/#contact', 'Contact Us') + '.',
          'Switch seamlessly between English and हिन्दी anytime using the top bar toggle.'
        ],
        hi: [
          'क्लास, उपस्थिति, लाइव टाइमटेबल, ऑनलाइन टेस्ट, रिपोर्ट और GPN Center Fees के लिए ' + hLink('login.html?role=student', 'Student Portal') + ' या ' + hLink('login.html?role=parent', 'Parent Portal') + ' खोलें।',
          hLink('resources.html', 'Resources Hub') + ' में निःशुल्क NCERT नोट्स व व्याकरण पढ़ें, ' + hLink('digital/#courses', 'कोर्स व फीस विवरण') + ' या ' + hLink('schedule.html', 'लाइव शेड्यूल') + ' देखें, या ' + hLink('estore.html', 'GPN E-Store') + ' से बुकलेट व टेस्ट पैक लें।',
          'फुल-स्क्रीन ऐप अनुभव के लिए Android/Desktop पर Install App दबाएं, या iPhone/iPad पर Share (□↑) → More → Add to Home Screen चुनें।',
          'कार्यालय समय (सेक्टर 62, नोएडा): सोम–शनि सुबह 8:00 – रात 10:00 | रवि सुबह 10:00 – रात 8:00। अधिक जानकारी के लिए ' + hLink('digital/#contact', 'संपर्क करें') + ' या ' + hLink('digital/#locate', 'लोकेशन') + ' देखें।',
          'ऊपर दिए गए EN | हिन्दी बटन से कभी भी भाषा बदलें।'
        ]
      },
      'student-login': {
        titleEn: 'Student & Parent Login Guide',
        titleHi: 'छात्र व अभिभावक लॉगिन सहायता',
        en: [
          '<strong>Offline Center Students (Sector 62, Noida):</strong> Your Student ID & Password are issued at the center after admission & parent consent. No self-registration is needed for your Offline dashboard.',
          '<strong>Existing Offline Student wanting Online access?</strong> Tap "Register Now for Free" and enter your same Name, 10-Digit Mobile & Email — verify once via your Offline Password or WhatsApp OTP to instantly activate one unified Offline + Online Master Dashboard.',
          '<strong>New Online Students:</strong> Account registration is 100% free (no credit/debit card required) and is activated by the GPN team within 24 hours — unlocking your Online Dashboard and free resources. Paid online exams, test packs, and ' + hLink('estore.html', 'GPN E-Store') + ' booklets are optional paid purchases.',
          '<strong>Parents:</strong> Switch to the Parent tab and sign in with your Parent ID or registered 10-digit mobile number to track all linked children and pay GPN Center Fees via Razorpay.',
          'Office Hours: Mon–Sat 8:00 AM – 10:00 PM | Sun 10:00 AM – 8:00 PM. See ' + hLink('digital/#contact', 'Contact Us') + ' for desk support.'
        ],
        hi: [
          '<strong>ऑफ़लाइन केंद्र के छात्र (सेक्टर 62, नोएडा):</strong> प्रवेश व अभिभावक सहमति के बाद आपकी Student ID व पासवर्ड केंद्र पर दिए जाते हैं। ऑफ़लाइन डैशबोर्ड के लिए अलग रजिस्ट्रेशन आवश्यक नहीं है।',
          '<strong>मौजूदा ऑफ़लाइन छात्र ऑनलाइन सुविधा जोड़ना चाहते हैं?</strong> "निःशुल्क रजिस्टर करें" में अपना वही नाम, 10 अंकों का मोबाइल और ईमेल दर्ज करें — ऑफ़लाइन पासवर्ड या WhatsApp OTP से सत्यापन करते ही एकीकृत Offline + Online डैशबोर्ड तुरंत सक्रिय हो जाएगा।',
          '<strong>नए ऑनलाइन छात्र:</strong> खाता बनाना 100% निःशुल्क है (कोई कार्ड नहीं चाहिए) और GPN टीम 24 घंटे में सक्रिय कर देती है — जिससे आपका डैशबोर्ड व निःशुल्क संसाधन खुलते हैं। ऑनलाइन टेस्ट, टेस्ट पैक व ' + hLink('estore.html', 'GPN E-Store') + ' बुकलेट वैकल्पिक सशुल्क सेवाएँ हैं।',
          '<strong>अभिभावक:</strong> Parent टैब में अपनी Parent ID या पंजीकृत 10 अंकों के मोबाइल से लॉगिन करें।',
          'कार्यालय समय: सोम–शनि सुबह 8:00 – रात 10:00 | रवि सुबह 10:00 – रात 8:00। सहायता हेतु ' + hLink('digital/#contact', 'संपर्क करें') + '।'
        ]
      },
      'parent-login': {
        titleEn: 'Parent Login Guide',
        titleHi: 'अभिभावक लॉगिन सहायता',
        en: [
          'Sign in with your official Parent ID or registered 10-digit mobile number and password.',
          'Track all linked children from one dashboard: daily attendance, live class schedules, Monthly 5-Test progress, online test results, and ' + hLink('digital/#fees', 'GPN Center Fees') + '.',
          'Pay monthly GPN Center Fees securely via Razorpay with instant printable receipts, and approve/pay for ' + hLink('estore.html', 'GPN E-Store') + ' items saved by your child.',
          'Office Hours (Sector 62, Noida): Mon–Sat 8:00 AM – 10:00 PM | Sun 10:00 AM – 8:00 PM.'
        ],
        hi: [
          'अपनी आधिकारिक Parent ID या पंजीकृत 10 अंकों के मोबाइल नंबर और पासवर्ड से लॉगिन करें।',
          'एक ही खाते से अपने सभी बच्चों की उपस्थिति, लाइव शेड्यूल, मासिक 5-टेस्ट प्रगति, ऑनलाइन टेस्ट और ' + hLink('digital/#fees', 'GPN Center Fees') + ' देखें।',
          'Razorpay द्वारा सुरक्षित ऑनलाइन फीस जमा करके तुरंत रसीद पाएं, और बच्चे द्वारा सेव किए गए ' + hLink('estore.html', 'GPN E-Store') + ' कार्ट का भुगतान करें।',
          'कार्यालय समय (सेक्टर 62, नोएडा): सोम–शनि सुबह 8:00 – रात 10:00 | रवि सुबह 10:00 – रात 8:00।'
        ]
      },
      'staff-login': {
        titleEn: 'Staff & Faculty Sign-In',
        titleHi: 'स्टाफ व शिक्षक लॉगिन',
        en: [
          'Use your Staff ID / official @guidedpathnoida.in email + password, or tap Continue with Google.',
          'Google Sign-In on this screen strictly authorizes active Guided Path Noida faculty accounts only.',
          'Teachers automatically see only their authorized academic, attendance, and discussion modules.'
        ],
        hi: [
          'अपनी Staff ID / आधिकारिक ईमेल और पासवर्ड से लॉगिन करें या Google साइन-इन चुनें।',
          'इस पेज पर Google साइन-इन केवल अधिकृत सक्रिय GPN शिक्षकों के लिए है।',
          'शिक्षकों को केवल उनके अधिकृत शैक्षणिक व मॉडरेशन मॉड्यूल दिखाई देते हैं।'
        ]
      },
      resources: {
        titleEn: 'Using GPN Free Resources Hub',
        titleHi: 'GPN निःशुल्क रिसोर्स हब गाइड',
        en: [
          'Browse free CBSE/NCERT chapter notes, solutions, English & Hindi grammar hubs, practice tests, and worksheets curated by Guided Path Noida.',
          'Use the category filter buttons to jump quickly to any subject hub, then tap any card to open the full study material on ' + hLink(URLS.WEBSITE, URLS.WEBSITE_LABEL, true) + '.',
          'Looking for structured offline coaching or premium exam booklets? Explore ' + hLink('digital/#courses', 'Courses & Fees') + ' or visit ' + hLink('estore.html', 'GPN E-Store') + '.',
          'Office Hours: Mon–Sat 8:00 AM – 10:00 PM | Sun 10:00 AM – 8:00 PM.'
        ],
        hi: [
          'गाइडेड पाथ नोएडा द्वारा तैयार निःशुल्क CBSE/NCERT नोट्स, समाधान, हिंदी व अंग्रेज़ी व्याकरण हब, अभ्यास टेस्ट और वर्कशीट यहाँ पढ़ें।',
          'विषय फ़िल्टर से अपना हब चुनें और किसी भी कार्ड पर टैप करके ' + hLink(URLS.WEBSITE, URLS.WEBSITE_LABEL, true) + ' पर पूरी अध्ययन सामग्री खोलें।',
          'ऑफ़लाइन बैच या प्रीमियम बुकलेट के लिए ' + hLink('digital/#courses', 'कोर्स व फीस') + ' या ' + hLink('estore.html', 'GPN E-Store') + ' देखें।',
          'कार्यालय समय: सोम–शनि सुबह 8:00 – रात 10:00 | रवि सुबह 10:00 – रात 8:00।'
        ]
      },
      estore: {
        titleEn: 'GPN E-Store, Welcome Perks & Downloads',
        titleHi: 'GPN ई-स्टोर, वेलकम कूपन और सुरक्षित डाउनलोड',
        en: [
          'Browse all booklets, revision packs, and test series freely. Sign in via Google, Student/Parent Portal, or Register Now (Email OTP) to buy.',
          'Complete Name + Class (50%) to unlock 5% Off, and verify your WhatsApp mobile (100%) to upgrade to 10% Off!',
          'Digital PDFs unlock instant expiring secure download links in My Purchases. Read our ' + hLink('digital/#refunds', 'Refund Policy') + ' and ' + hLink('digital/#exam-rules', 'Online Exam Rules') + ' before ordering.',
          'Students can tap "Save for Parent to Pay" so parents can review and complete Razorpay payment from their ' + hLink('login.html?role=parent', 'Parent Portal') + '.'
        ],
        hi: [
          'सभी बुकलेट, रिवीज़न पैक और टेस्ट सीरीज़ आराम से देखें; खरीदने के लिए Google, पोर्टल या Email OTP से जुड़ें।',
          'नाम + क्लास (50%) पर 5% छूट और WhatsApp सत्यापन (100%) पर 10% छूट कूपन अनलॉक करें।',
          'डिजिटल PDF खरीदने के तुरंत बाद My Purchases में सुरक्षित डाउनलोड लिंक मिलता है। खरीदने से पहले ' + hLink('digital/#refunds', 'रिफंड नीति') + ' और ' + hLink('digital/#exam-rules', 'ऑनलाइन परीक्षा नियम') + ' पढ़ें।',
          'छात्र "अभिभावक के भुगतान हेतु सेव करें" चुन सकते हैं ताकि अभिभावक अपने ' + hLink('login.html?role=parent', 'Parent Portal') + ' से Razorpay भुगतान कर सकें।'
        ]
      },
      'estore-stars': {
        titleEn: 'GPN Faculty Star Rating',
        titleHi: 'GPN शिक्षक स्टार रेटिंग',
        en: [
          'Curated rating by Guided Path Noida faculty based on NCERT/CBSE syllabus alignment and real exam value.',
          'Zero fake public reviews — every Teacher Pick note is written directly by GPN faculty.'
        ],
        hi: [
          'यह रेटिंग गाइडेड पाथ नोएडा के शिक्षकों द्वारा NCERT/CBSE सिलेबस और परीक्षा उपयोगिता के आधार पर दी गई है।',
          'यहाँ कोई नकली रिव्यू नहीं है — हर सुझाव सीधे GPN शिक्षकों द्वारा लिखा गया है।'
        ]
      },
      leaderboard: {
        titleEn: 'Two Independent Merit Leaderboards',
        titleHi: 'दो स्वतंत्र मेरिट लीडरबोर्ड',
        en: [
          '<strong>Offline Center Board:</strong> Ranks Sector 62 center students purely on Monthly 5-Test percentages with live 3D Achievement Badges.',
          '<strong>Online Exams Board:</strong> Ranks online students who complete at least the minimum qualifying tests.',
          'Dense ranking applies on ties (1, 1, 2) — badges never distort mark ranks, and zero phone numbers, IDs, or private details are ever displayed.'
        ],
        hi: [
          '<strong>ऑफ़लाइन सेंटर बोर्ड:</strong> सेक्टर 62 केंद्र के छात्रों की रैंकिंग शुद्ध मासिक 5-टेस्ट प्रतिशत पर आधारित है और 3D बैज अलग से प्रदर्शित होते हैं।',
          '<strong>ऑनलाइन परीक्षा बोर्ड:</strong> न्यूनतम ऑनलाइन टेस्ट पूरे करने वाले छात्रों की शुद्ध मेरिट प्रदर्शित होती है।',
          'समान अंकों पर समान रैंक (1, 1, 2) मिलती है, बैज रैंक नहीं बदलते और कोई निजी जानकारी प्रदर्शित नहीं होती।'
        ]
      },
      'digital-hub': {
        titleEn: 'GPN Digital Info & Policy Hub',
        titleHi: 'GPN जानकारी और नीति हब',
        en: [
          'Switch tabs using the horizontal strip (mobile/tablet) or left rail (desktop) to read ' + hLink('digital/#courses', 'Courses & Fees') + ', ' + hLink('digital/#fees', 'Fee Payment Guide') + ', ' + hLink('digital/#exam-rules', 'Online Exam Rules') + ', ' + hLink('digital/#refunds', 'Refund Policy') + ', ' + hLink('digital/#contact', 'Contact Us') + ', ' + hLink('digital/#locate', 'Locate Us') + ', and ' + hLink('digital/#online-channels', 'Online Channels') + '.',
          'Tap <strong>Print / Save PDF</strong> inside any article header for a pure-white A4 copy, or tap <strong>View on Official Website</strong> for the full descriptive version on ' + hLink(URLS.WEBSITE, URLS.WEBSITE_LABEL, true) + '.',
          'Office Hours (Sector 62, Noida): Mon–Sat 8:00 AM – 10:00 PM | Sun 10:00 AM – 8:00 PM.'
        ],
        hi: [
          'मोबाइल पर ऊपर की पट्टी या डेस्कटॉप पर बाएँ मेनू से ' + hLink('digital/#courses', 'कोर्स व फीस') + ', ' + hLink('digital/#fees', 'फीस गाइड') + ', ' + hLink('digital/#exam-rules', 'ऑनलाइन परीक्षा नियम') + ', ' + hLink('digital/#refunds', 'रिफंड नीति') + ', ' + hLink('digital/#contact', 'संपर्क करें') + ', ' + hLink('digital/#locate', 'लोकेशन') + ' और ' + hLink('digital/#online-channels', 'ऑनलाइन चैनल') + ' पढ़ें।',
          'किसी भी पेज के ऊपर <strong>Print / Save PDF</strong> से प्रिंट कॉपी बनाएं या <strong>View on Official Website</strong> से ' + hLink(URLS.WEBSITE, URLS.WEBSITE_LABEL, true) + ' पर विस्तृत लेख पढ़ें।',
          'कार्यालय समय (सेक्टर 62, नोएडा): सोम–शनि सुबह 8:00 – रात 10:00 | रवि सुबह 10:00 – रात 8:00।'
        ]
      },
      admission: {
        titleEn: 'Offline Center Admission Form Help',
        titleHi: 'ऑफ़लाइन प्रवेश फॉर्म सहायता',
        en: [
          'This form is strictly for <strong>Offline Classroom Coaching</strong> at our Sector 62, Noida center (Nursery to Class 12).',
          'Already have a GPN family account? Enter your registered 10-digit mobile and email so siblings link cleanly under one Parent Portal login.',
          'Looking for Online Tests or Digital Study Booklets instead? Open ' + hLink('login.html', 'Online Portal') + ' or ' + hLink('estore.html', 'GPN E-Store') + '.',
          'Office Hours: Mon–Sat 8:00 AM – 10:00 PM | Sun 10:00 AM – 8:00 PM.'
        ],
        hi: [
          'यह फॉर्म केवल सेक्टर 62, नोएडा केंद्र की <strong>ऑफ़लाइन क्लासरूम कोचिंग</strong> (Nursery से Class 12) के लिए है।',
          'यदि आपका पहले से GPN परिवार खाता है, तो अपना पंजीकृत 10 अंकों का मोबाइल और ईमेल दर्ज करें ताकि भाई-बहन एक ही Parent Portal से जुड़ सकें।',
          'ऑनलाइन टेस्ट या ई-स्टोर बुकलेट के लिए ' + hLink('login.html', 'Online Portal') + ' या ' + hLink('estore.html', 'GPN E-Store') + ' खोलें।',
          'कार्यालय समय: सोम–शनि सुबह 8:00 – रात 10:00 | रवि सुबह 10:00 – रात 8:00।'
        ]
      },
      profile: {
        titleEn: 'Profile & Password Security',
        titleHi: 'प्रोफ़ाइल और पासवर्ड सुरक्षा',
        en: [
          'Students can update their own email and password; Parent Mobile stays locked and protected.',
          'Parents and E-Store Customers can update their email, 10-digit mobile, and password anytime.',
          'Enable App Notifications to receive instant exam schedules, results, and notices directly on your device.'
        ],
        hi: [
          'छात्र अपना ईमेल और पासवर्ड बदल सकते हैं; अभिभावक का मोबाइल सुरक्षित रहता है।',
          'अभिभावक और ई-स्टोर ग्राहक अपना ईमेल, 10 अंकों का मोबाइल और पासवर्ड कभी भी अपडेट कर सकते हैं।',
          'परीक्षा शेड्यूल, परिणाम और सूचनाएं सीधे अपने डिवाइस पर पाने के लिए ऐप नोटिफिकेशन चालू करें।'
        ]
      },
      fees: {
        titleEn: 'GPN Center Fees & Razorpay Guide',
        titleHi: 'GPN Center Fees व Razorpay नियम',
        en: [
          'Monthly GPN Center Fees are anchored to the student Date of Joining (DOJ) and settled securely via Razorpay after login (or at the Sector 62 desk).',
          'Full cycle payment is required — partial fee installments are not accepted.',
          'Online Razorpay payments mark PAID instantly with a Pure-White printable official receipt. See ' + hLink('digital/#fees', 'Fee Payment Guide') + ' & ' + hLink('digital/#refunds', 'Refund Policy') + '.'
        ],
        hi: [
          'मासिक GPN Center Fees छात्र के Date of Joining (DOJ) से जुड़ी होती है और लॉगिन के बाद Razorpay (या सेक्टर 62 कार्यालय) द्वारा जमा की जाती है।',
          'पूरे माह की पूर्ण फीस जमा करना आवश्यक है (आंशिक भुगतान स्वीकार्य नहीं है)।',
          'ऑनलाइन भुगतान के तुरंत बाद आधिकारिक प्रिंट-योग्य रसीद मिलती है। विस्तृत जानकारी हेतु ' + hLink('digital/#fees', 'फीस गाइड') + ' व ' + hLink('digital/#refunds', 'रिफंड नीति') + ' देखें।'
        ]
      },
      wallet: {
        titleEn: 'Online Exam Wallet',
        titleHi: 'ऑनलाइन परीक्षा वॉलेट',
        en: [
          'Top up your Exam Wallet securely via Razorpay UPI / Cards / NetBanking inside your portal.',
          'Prepaid Bundle programmes automatically deduct ₹0 per scheduled test.',
          'Expired or missed dual-window exam tokens are strictly non-refundable. Read full ' + hLink('digital/#exam-rules', 'Online Exam Rules') + ' & ' + hLink('digital/#refunds', 'Refund Policy') + '.'
        ],
        hi: [
          'अपने पोर्टल से Razorpay (UPI / कार्ड / नेटबैंकिंग) द्वारा परीक्षा वॉलेट सुरक्षित रूप से रिचार्ज करें।',
          'Prepaid Bundle प्रोग्राम में शामिल टेस्ट के लिए ₹0 कटते हैं।',
          'समय सीमा समाप्त या छूटे हुए परीक्षा टोकन पर कोई ऑटो-रिफंड नहीं मिलता। पूर्ण नियम ' + hLink('digital/#exam-rules', 'ऑनलाइन परीक्षा नियम') + ' में पढ़ें।'
        ]
      }
    };
  }

  let currentLang = 'en';
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'hi' || saved === 'en') currentLang = saved;
  } catch (e) {}

  function t(key, fallback) {
    const pack = I18N_DICT[currentLang] || I18N_DICT.en;
    if (pack[key] !== undefined) return pack[key];
    if (I18N_DICT.en[key] !== undefined) return I18N_DICT.en[key];
    return fallback !== undefined ? fallback : key;
  }

  function applyI18nToDom(root) {
    const scope = root || document;
    document.documentElement.lang = currentLang === 'hi' ? 'hi' : 'en';
    scope.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      if (k) el.textContent = t(k, el.textContent);
    });
    scope.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const k = el.getAttribute('data-i18n-placeholder');
      if (k) el.setAttribute('placeholder', t(k, el.getAttribute('placeholder') || ''));
    });
    document.querySelectorAll('.gpn-lang-switch').forEach((sw) => {
      sw.querySelectorAll('.gpn-lang-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.lang === currentLang);
      });
    });
  }

  function setLang(lang) {
    currentLang = (lang === 'hi') ? 'hi' : 'en';
    try { localStorage.setItem(LANG_KEY, currentLang); } catch (e) {}
    applyI18nToDom(document);
    window.dispatchEvent(new CustomEvent('gpn:langchange', { detail: { lang: currentLang } }));
  }

  function renderLangSwitchHtml() {
    return (
      '<div class="gpn-lang-switch" role="group" aria-label="Language">' +
        '<button type="button" class="gpn-lang-btn ' + (currentLang === 'en' ? 'active' : '') + '" data-lang="en">EN</button>' +
        '<button type="button" class="gpn-lang-btn ' + (currentLang === 'hi' ? 'active' : '') + '" data-lang="hi">हिन्दी</button>' +
      '</div>'
    );
  }

  async function loadLangPack(code) {
    const c = String(code || '').toLowerCase().trim();
    if (!c || I18N_DICT[c]) return I18N_DICT[c] || I18N_DICT.en;
    try {
      const r = await fetch(resolveAsset('assets/lang/' + c + '.json'));
      if (r.ok) {
        I18N_DICT[c] = await r.json();
        return I18N_DICT[c];
      }
    } catch (e) {}
    return I18N_DICT.en;
  }

  /* ==========================================================================
   * 06. XSS-SAFE UTILITIES, PLAIN-ENGLISH LABELS, IST FORMATTERS & SANITIZERS
   * ========================================================================== */
  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const HUMAN_LABEL_MAP = {
    SUPER_ADMIN: 'Super Admin',
    ADMIN: 'Admin',
    TEACHER: 'Faculty',
    STUDENT: 'Student',
    PARENT: 'Parent',
    CUSTOMER: 'E-Store User',
    PAY_PER_TEST: 'Pay Per Test',
    PREPAID_BUNDLE: 'Prepaid Bundle',
    FREE: 'Free',
    CUSTOM_FIELDS: 'Interactive Fields',
    PDF_BOOK_UPLOAD: 'R2 PDF Paper',
    EMBEDDED_UPLOAD: 'R2 PDF Paper',
    GOOGLE_FORM: 'Google Form',
    HYBRID: 'Hybrid',
    PENDING_EVAL: 'Pending Evaluation',
    PENDING_EVALUATION: 'Pending Evaluation',
    PENDING_APPROVAL: 'Pending Approval',
    IN_PROGRESS: 'In Progress',
    AUTO_INACTIVE_90D_NO_TEST: 'Inactive (90d)',
    ISSUED_5: '5% Issued',
    ISSUED_10: '10% Issued',
    VPS: 'VPS Storage',
    R2: 'Cloudflare R2',
    GDRIVE: 'Google Drive',
    OFFLINE: 'Offline',
    ONLINE: 'Online',
    BOTH: 'Both',
    MINOR: 'Minor',
    MAJOR: 'Major',
    DRAFT: 'Draft',
    ACTIVE: 'Active',
    PUBLISHED: 'Live',
    LIVE: 'Live',
    ARCHIVED: 'Archived',
    SUBMITTED: 'Submitted',
    EVALUATED: 'Evaluated',
    PAID: 'Paid',
    UNPAID: 'Unpaid',
    OVERDUE: 'Overdue',
    PRESENT: 'Present',
    ABSENT: 'Absent',
    LATE: 'Late',
    ON_LEAVE: 'On Leave',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
    OPEN: 'Open',
    CLOSED: 'Closed',
    CANCELLED: 'Cancelled',
    EXPIRED: 'Expired',
    FROZEN: 'Frozen',
    HOLD: 'On Hold',
    REVERSED: 'Reversed',
    DELIVERED: 'Delivered',
    DISPATCHED: 'Dispatched',
    FULFILLED: 'Fulfilled',
    COMPLETED: 'Completed',
    ENROLLED: 'Enrolled',
    ISSUED: 'Issued',
    UNLOCKED: 'Unlocked'
  };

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

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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

  /* ==========================================================================
   * 07. TOAST, MODAL, CONFIRM, HELP & FLOATING TEACHER PROFILE POPOVER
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

    const isHi = currentLang === 'hi';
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
    const isHi = currentLang === 'hi';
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

  /* ==========================================================================
   * 08. SESSION STORAGE AUTH ENGINE & SESSION-SCOPED E-STORE CART
   * ========================================================================== */
  const auth = {
    getToken() { return sessionStorage.getItem(SES_TOKEN_KEY) || ''; },
    getUser() {
      try { return JSON.parse(sessionStorage.getItem(SES_USER_KEY) || 'null'); }
      catch (e) { return null; }
    },
    setSession(token, user) {
      const prev = auth.getUser();
      if (prev && user && prev.userId && user.userId && prev.userId !== user.userId) {
        wipeAllScopedData();
      }
      sessionStorage.setItem(SES_TOKEN_KEY, token || '');
      sessionStorage.setItem(SES_USER_KEY, JSON.stringify(user || null));
    },
    clearSession() {
      sessionStorage.removeItem(SES_TOKEN_KEY);
      sessionStorage.removeItem(SES_USER_KEY);
      wipeAllScopedData();
    },
    getActiveChildId() {
      return sessionStorage.getItem(SES_CHILD_KEY) || '';
    },
    setActiveChildId(sid) {
      if (sid) sessionStorage.setItem(SES_CHILD_KEY, String(sid));
      else sessionStorage.removeItem(SES_CHILD_KEY);
    },
    async logout(redirectTo) {
      try { await push.unsubscribe({ silent: true }); } catch (e) {}
      try { await badge.clear(); } catch (e) {}
      try { await api('auth.logout', {}, { silentAuthRedirect: true }); } catch (e) {}
      auth.clearSession();
      window.location.href = resolvePage(redirectTo || 'index.html');
    },
    async requireAuth(allowedRoles, opts) {
      opts = opts || {};
      const token = auth.getToken();
      if (!token) {
        window.location.href = resolvePage(opts.loginUrl || 'index.html');
        return null;
      }
      const res = await api('auth.me', {}, { silentAuthRedirect: true });
      if (!res.ok) {
        auth.clearSession();
        window.location.href = resolvePage(opts.loginUrl || 'index.html');
        return null;
      }
      const user = (res.data && res.data.user) ? res.data.user : res.data;
      auth.setSession(token, user);

      if (allowedRoles && allowedRoles.length && !allowedRoles.includes(user.role)) {
        toast('Access restricted for your account role.', 'err');
        if (user.role === 'CUSTOMER') {
          window.location.replace(resolvePage('estore.html#purchases'));
        } else if (['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(user.role)) {
          window.location.replace(resolvePage('admin.html'));
        } else {
          window.location.replace(resolvePage('portal.html'));
        }
        return null;
      }
      if (user.mustChangePassword) {
        openChangePasswordModal(true);
      }
      return user;
    }
  };

  const cart = {
    _key() {
      const u = auth.getUser();
      return 'gpn_cart_' + (u && u.userId ? u.userId : 'guest');
    },
    get() {
      try {
        const arr = JSON.parse(sessionStorage.getItem(cart._key()) || '[]');
        return Array.isArray(arr) ? arr : [];
      } catch (e) { return []; }
    },
    set(items) {
      sessionStorage.setItem(cart._key(), JSON.stringify(Array.isArray(items) ? items : []));
      window.dispatchEvent(new CustomEvent('gpn:cartchange', { detail: { count: cart.count() } }));
    },
    add(product, qty) {
      const list = cart.get();
      const pid = String(product.Product_ID || product.productId || '');
      if (!pid) return list;
      const pType = String(product.Product_Type || 'DIGITAL').toUpperCase();
      if (pType === 'AFFILIATE') {
        toast('Partner items open directly on the partner website.', 'warn');
        return list;
      }
      const lockQty1 = pType !== 'PHYSICAL';
      const existing = list.find((x) => x.productId === pid);
      if (existing) {
        existing.qty = lockQty1 ? 1 : Math.min(20, (Number(existing.qty) || 1) + (Number(qty) || 1));
      } else {
        list.push({
          productId: pid,
          name: product.Name || product.name || pid,
          category: product.Category || '',
          productType: pType,
          price: Number(product.Final_Price ?? product.Price ?? 0),
          mrp: Number(product.Price ?? product.Final_Price ?? 0),
          imageUrl: product.Image_URL || URLS.ESTORE_DEFAULT_IMG,
          qty: lockQty1 ? 1 : Math.max(1, Number(qty) || 1)
        });
      }
      cart.set(list);
      return list;
    },
    remove(productId) {
      const list = cart.get().filter((x) => x.productId !== String(productId));
      cart.set(list);
      return list;
    },
    updateQty(productId, qty) {
      const list = cart.get();
      const item = list.find((x) => x.productId === String(productId));
      if (!item) return list;
      if (item.productType !== 'PHYSICAL') { item.qty = 1; }
      else {
        const q = parseInt(qty, 10) || 0;
        if (q <= 0) return cart.remove(productId);
        item.qty = Math.min(20, q);
      }
      cart.set(list);
      return list;
    },
    clear() {
      sessionStorage.removeItem(cart._key());
      window.dispatchEvent(new CustomEvent('gpn:cartchange', { detail: { count: 0 } }));
    },
    count() {
      return cart.get().reduce((sum, x) => sum + (Number(x.qty) || 1), 0);
    },
    subtotal() {
      return cart.get().reduce((sum, x) => sum + ((Number(x.price) || 0) * (Number(x.qty) || 1)), 0);
    }
  };

  /* ==========================================================================
   * 09. CORS-SAFE VPS API CLIENT, BINARY EXAM STREAMING & 0ms PUBLIC BUNDLE
   * ========================================================================== */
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
          setTimeout(() => { window.location.href = resolvePage('index.html'); }, 900);
        } else if (json.code === 'MUST_CHANGE_PASSWORD') {
          openChangePasswordModal(true);
        }
      }
      return json;
    } catch (err) {
      return {
        ok: false,
        code: 'NETWORK_ERROR',
        error: 'Network error. Please check your internet connection and retry.'
      };
    }
  }

  /* Binary Streaming Exam Upload (6 / 12 / 18 / 24 MB) with Live Progress */
  const examApi = {
    uploadBinary(blob, opts) {
      opts = opts || {};
      return new Promise((resolve) => {
        const tok = auth.getToken();
        if (!tok) { resolve({ ok: false, error: 'Sign in required.' }); return; }
        const qs = new URLSearchParams();
        if (opts.attemptId) qs.set('attemptId', opts.attemptId);
        if (opts.questionNo) qs.set('questionNo', String(opts.questionNo));
        if (opts.fileName) qs.set('fileName', opts.fileName);

        const xhr = new XMLHttpRequest();
        xhr.open('POST', API_ORIGIN + '/api/exam/upload?' + qs.toString(), true);
        xhr.setRequestHeader('Authorization', 'Bearer ' + tok);
        xhr.setRequestHeader('Content-Type', (blob && blob.type) || 'application/octet-stream');

        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable && typeof opts.onProgress === 'function') {
            const pct = Math.min(100, Math.round((ev.loaded / ev.total) * 100));
            try { opts.onProgress(pct, ev.loaded, ev.total); } catch (e) {}
          }
        };
        xhr.onload = () => {
          try {
            const parsed = JSON.parse(xhr.responseText || '{}');
            resolve(parsed);
          } catch (e) {
            resolve({ ok: false, error: 'Invalid upload response from server.' });
          }
        };
        xhr.onerror = () => {
          resolve({ ok: false, error: 'Upload failed due to network interruption. Please retry.' });
        };
        xhr.send(blob);
      });
    },
    downloadUrl(attemptId, questionNo) {
      const qs = new URLSearchParams({
        attemptId: String(attemptId || ''),
        token: auth.getToken()
      });
      if (questionNo) qs.set('questionNo', String(questionNo));
      return API_ORIGIN + '/api/exam/download?' + qs.toString();
    },
    paperUrl(testId) {
      const qs = new URLSearchParams({
        testId: String(testId || ''),
        token: auth.getToken()
      });
      return API_ORIGIN + '/api/exam/paper?' + qs.toString();
    }
  };

  let _bootstrapPromise = null;
  function getBootstrap(force) {
    if (!_bootstrapPromise || force) {
      _bootstrapPromise = api('config.public.bootstrap', {}, { silentAuthRedirect: true })
        .then((res) => (res && res.ok && res.data ? res.data : {}))
        .catch(() => ({}));
    }
    return _bootstrapPromise;
  }

  const EMPTY_PUBLIC_BUNDLE = {
    announcements: [],
    banners: [],
    widgets: [],
    counters: [],
    hubs: [],
    onlineChannelsCustomHtml: '',
    footer: {
      brandTitle: '',
      tagline: '',
      copyright: '',
      customHtml: '',
      links: [],
      socials: []
    }
  };

  function getCachedPublicBundle() {
    try {
      const raw = localStorage.getItem(BUNDLE_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {}
    return EMPTY_PUBLIC_BUNDLE;
  }

  let _publicBundlePromise = null;
  let _publicBundleFresh = null;

  function getPublicBundle(opts) {
    opts = opts || {};
    const force = Boolean(opts.force);

    if (_publicBundleFresh && !force) {
      if (typeof opts.onFresh === 'function') {
        try { opts.onFresh(_publicBundleFresh, false); } catch (e) {}
      }
      return Promise.resolve(_publicBundleFresh);
    }

    if (!_publicBundlePromise || force) {
      const prevRaw = (() => {
        try { return localStorage.getItem(BUNDLE_CACHE_KEY) || ''; } catch (e) { return ''; }
      })();

      _publicBundlePromise = api('promos.public.bundle', {}, { silentAuthRedirect: true })
        .then((res) => {
          if (res && res.ok && res.data && typeof res.data === 'object') {
            const fresh = res.data;
            _publicBundleFresh = fresh;
            let nextRaw = '';
            try {
              nextRaw = JSON.stringify(fresh);
              localStorage.setItem(BUNDLE_CACHE_KEY, nextRaw);
            } catch (e) {}
            const changed = nextRaw !== prevRaw;
            if (changed) {
              window.dispatchEvent(new CustomEvent('gpn:bundleupdated', { detail: { bundle: fresh } }));
            }
            return { bundle: fresh, changed };
          }
          return { bundle: getCachedPublicBundle(), changed: false };
        })
        .catch(() => ({ bundle: getCachedPublicBundle(), changed: false }));
    }

    return _publicBundlePromise.then((res) => {
      if (typeof opts.onFresh === 'function') {
        try { opts.onFresh(res.bundle, res.changed); } catch (e) {}
      }
      return res.bundle;
    });
  }

  /* ==========================================================================
   * 09B. APP ICON BUBBLE (BADGING API) & NATIVE WEB PUSH NOTIFICATION ENGINE
   * ========================================================================== */
  const badge = {
    isSupported() {
      return typeof navigator !== 'undefined' && typeof navigator.setAppBadge === 'function';
    },
    async set(count) {
      const n = Math.max(0, parseInt(count, 10) || 0);
      try {
        if (n > 0 && typeof navigator.setAppBadge === 'function') {
          await navigator.setAppBadge(n);
        } else if (n === 0 && typeof navigator.clearAppBadge === 'function') {
          await navigator.clearAppBadge();
        }
      } catch (e) {}
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: 'SET_BADGE', count: n });
        }
      } catch (e) {}
      return n;
    },
    async clear() {
      try {
        if (typeof navigator.clearAppBadge === 'function') {
          await navigator.clearAppBadge();
        }
      } catch (e) {}
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_BADGE' });
        }
      } catch (e) {}
    }
  };

  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = window.atob(base64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  const push = {
    isSupported() {
      return Boolean(
        typeof window !== 'undefined' &&
        'Notification' in window &&
        'serviceWorker' in navigator &&
        'PushManager' in window
      );
    },
    permission() {
      if (!push.isSupported()) return 'unsupported';
      return Notification.permission || 'default';
    },
    async getSubscription() {
      if (!push.isSupported()) return null;
      try {
        const reg = await navigator.serviceWorker.ready;
        return await reg.pushManager.getSubscription();
      } catch (e) {
        return null;
      }
    },
    async isSubscribed() {
      const sub = await push.getSubscription();
      return Boolean(sub && push.permission() === 'granted');
    },
    async subscribe(opts) {
      opts = opts || {};
      const isHi = currentLang === 'hi';

      if (pwa.isIOS() && !pwa.isStandalone()) {
        if (!opts.silent) {
          toast(
            isHi
              ? 'iPhone/iPad पर नोटिफिकेशन के लिए पहले ऐप को Home Screen पर इंस्टॉल करें।'
              : 'On iPhone/iPad, install GPN Central HUB to your Home Screen first to enable notifications.',
            'warn'
          );
          openIosInstallGuideModal();
        }
        return { ok: false, code: 'IOS_INSTALL_REQUIRED' };
      }

      if (!push.isSupported()) {
        if (!opts.silent) toast('Notifications are not supported on this browser.', 'warn');
        return { ok: false, code: 'UNSUPPORTED' };
      }

      if (!auth.getToken()) {
        if (!opts.silent) toast('Please sign in first to enable alerts.', 'warn');
        return { ok: false, code: 'UNAUTHORIZED' };
      }

      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        if (!opts.silent) {
          toast(
            perm === 'denied'
              ? 'Notifications are blocked in browser settings. Enable them in Site Settings to receive alerts.'
              : 'Notification permission was not granted.',
            'warn'
          );
        }
        return { ok: false, code: 'PERMISSION_' + String(perm).toUpperCase() };
      }

      let vapidKey = '';
      try {
        const boot = await getBootstrap();
        vapidKey = String((boot && boot.vapidPublicKey) || '').trim();
        if (!vapidKey) {
          const cfg = await api('push.config', {}, { silentAuthRedirect: true });
          if (cfg && cfg.ok && cfg.data && cfg.data.vapidPublicKey) {
            vapidKey = String(cfg.data.vapidPublicKey).trim();
          }
        }
      } catch (e) {}

      if (!vapidKey) {
        if (!opts.silent) {
          toast('Push server key is being finalized. Permission is saved — alerts will activate automatically once enabled on server.', 'info');
        }
        return { ok: false, code: 'VAPID_PENDING' };
      }

      try {
        const reg = await navigator.serviceWorker.ready;
        let sub = await reg.pushManager.getSubscription();
        if (!sub) {
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(vapidKey)
          });
        }
        const subJson = typeof sub.toJSON === 'function' ? sub.toJSON() : JSON.parse(JSON.stringify(sub));
        const res = await api('push.subscribe', {
          subscription: subJson,
          standalone: pwa.isStandalone(),
          device: String(navigator.userAgent || '').slice(0, 220)
        }, { silentAuthRedirect: true });

        if (!res || !res.ok) {
          if (!opts.silent) toast((res && res.error) || 'Could not register device for alerts.', 'err');
          return { ok: false, error: (res && res.error) || 'Register failed' };
        }

        if (!opts.silent) {
          toast(
            isHi ? 'ऐप नोटिफिकेशन चालू हो गए हैं!' : 'App notifications & icon badges enabled!',
            'ok'
          );
        }
        window.dispatchEvent(new CustomEvent('gpn:pushchange', { detail: { subscribed: true } }));
        return { ok: true, subscription: subJson };
      } catch (err) {
        if (!opts.silent) toast('Could not activate notifications: ' + err.message, 'err');
        return { ok: false, error: err.message };
      }
    },
    async unsubscribe(opts) {
      opts = opts || {};
      try {
        const sub = await push.getSubscription();
        if (sub) {
          const ep = sub.endpoint;
          if (auth.getToken() && ep) {
            await api('push.unsubscribe', { endpoint: ep }, { silentAuthRedirect: true });
          }
          await sub.unsubscribe();
        }
        if (!opts.silent) toast('App notifications paused on this device.', 'info');
        window.dispatchEvent(new CustomEvent('gpn:pushchange', { detail: { subscribed: false } }));
        return { ok: true };
      } catch (e) {
        return { ok: false };
      }
    },
    async toggle() {
      const active = await push.isSubscribed();
      if (active) return push.unsubscribe();
      return push.subscribe();
    },
    async renderPromptBar(hostEl) {
      if (!hostEl || !auth.getToken() || !push.isSupported()) return;
      if (push.permission() === 'denied') return;
      try { if (localStorage.getItem(PUSH_DISMISSED_KEY) === '1') return; } catch (e) {}
      if (await push.isSubscribed()) return;

      const isHi = currentLang === 'hi';
      hostEl.innerHTML =
        '<div class="gpn-alert gpn-between" id="gpnPushPromptBar" style="margin-bottom:12px">' +
          '<div style="display:flex;align-items:center;gap:9px;min-width:0">' +
            r2Icon(URLS.ICON_ANNOUNCEMENTS, 'icon-announcements', 'gpn-r2-ico-xs') +
            '<span style="font-size:0.84rem">' +
              (isHi
                ? '<strong>परीक्षा व परिणाम अलर्ट चालू करें</strong> — लाइव टेस्ट, रिज़ल्ट और नोटिस सीधे मोबाइल पर पाएं।'
                : '<strong>Turn on Exam & Result Alerts</strong> — get live exam windows, results & notices on your device.') +
            '</span>' +
          '</div>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-special gpn-btn-xs" id="btnGpnEnablePush">' + (isHi ? 'चालू करें' : 'Allow Alerts') + '</button>' +
            '<button type="button" class="gpn-btn gpn-btn-ghost gpn-btn-xs" id="btnGpnDismissPush" aria-label="Dismiss">✕</button>' +
          '</div>' +
        '</div>';
      sweepBrokenImages(hostEl);

      const enBtn = hostEl.querySelector('#btnGpnEnablePush');
      const disBtn = hostEl.querySelector('#btnGpnDismissPush');
      if (enBtn) {
        enBtn.addEventListener('click', async () => {
          enBtn.disabled = true;
          const r = await push.subscribe();
          if (r && r.ok) hostEl.innerHTML = '';
          else enBtn.disabled = false;
        });
      }
      if (disBtn) {
        disBtn.addEventListener('click', () => {
          try { localStorage.setItem(PUSH_DISMISSED_KEY, '1'); } catch (e) {}
          hostEl.innerHTML = '';
        });
      }
    }
  };

  /* ==========================================================================
   * 10. UNIFIED 2-ROW FRAMELESS 3D STICKY TOPBAR ENGINE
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
    const blocked = isEmbedMode() || document.body.classList.contains('exam-room-active') || pwa.isStandalone();
    const isIos = pwa.isIOS();
    const iosTapped = hasIosInstallTapped();

    const showLongTray = !blocked && (
      (!isIos && pwa.hasNativePrompt()) ||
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
            '<img src="' + esc(resolveAsset(URLS.HUB_EMBLEM)) + '" alt="GPN Central HUB" class="gpn-logo-circle" data-fallback-key="logo" loading="eager" decoding="sync" fetchpriority="high" onerror="this.onerror=null;this.dataset.gpnFbApplied=\'1\';this.src=\'' + svgFallback('logo') + '\'">' +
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
   * 11. BLOGGER-STYLE 3-ZONE CUSTOM HTML/CSS/JS WIDGET ENGINE & MARQUEE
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

    paintAll(getCachedPublicBundle());
    getPublicBundle({
      onFresh: (fresh, changed) => {
        if (changed) paintAll(fresh);
      }
    });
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

    renderMarqueeDom(barEl, getCachedPublicBundle());
    getPublicBundle({
      onFresh: (fresh, changed) => {
        if (changed || !barEl.innerHTML) renderMarqueeDom(barEl, fresh);
      }
    });
  }

  /* ==========================================================================
   * 12. DYNAMIC SOCIALS HYDRATOR, POLICY LINKS & STRICT 2-LINE FIXED ANCHOR
   * ========================================================================== */
  function resolveSocialLogoUrl(pKey, customIconUrl) {
    const custom = String(customIconUrl || '').trim();
    if (custom && /^https:\/\/assets\.guidedpathnoida\.in/i.test(custom)) return custom;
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
    return map[pKey] ? (URLS.SOCIAL_ICON_BASE + map[pKey]) : '';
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

    const cached = getCachedPublicBundle();
    const cachedSocials = (cached && cached.footer && Array.isArray(cached.footer.socials)) ? cached.footer.socials : [];
    targets.forEach((el) => renderSocialsIntoContainer(el, cachedSocials));

    getPublicBundle({
      onFresh: (fresh) => {
        const liveSocials = (fresh && fresh.footer && Array.isArray(fresh.footer.socials)) ? fresh.footer.socials : [];
        targets.forEach((el) => {
          if (document.contains(el)) renderSocialsIntoContainer(el, liveSocials);
        });
      }
    });
  }

  const POLICY_MAP = {
    courses: { label: 'Courses & Fees', labelHi: 'कोर्स और फीस', hash: 'digital/#courses' },
    fees: { label: 'Fee Payment Guide', labelHi: 'फीस भुगतान गाइड', hash: 'digital/#fees' },
    refunds: { label: 'Refund Policy', labelHi: 'रिफंड नीति', hash: 'digital/#refunds' },
    'exam-rules': { label: 'Online Exam Rules', labelHi: 'ऑनलाइन परीक्षा नियम', hash: 'digital/#exam-rules' },
    privacy: { label: 'Privacy Policy', labelHi: 'गोपनीयता नीति', hash: 'digital/#privacy' },
    disclaimer: { label: 'Disclaimer', labelHi: 'अस्वीकरण', hash: 'digital/#disclaimer' },
    about: { label: 'About GPN', labelHi: 'हमारे बारे में', hash: 'digital/#about' },
    contact: { label: 'Contact Us', labelHi: 'संपर्क करें', hash: 'digital/#contact' },
    locate: { label: 'Locate Us', labelHi: 'लोकेशन', hash: 'digital/#locate' },
    'online-channels': { label: 'Online Channels', labelHi: 'ऑनलाइन चैनल', hash: 'digital/#online-channels' },
    'online-presence': { label: 'Online Channels', labelHi: 'ऑनलाइन चैनल', hash: 'digital/#online-channels' }
  };

  function contextualPolicyLinks(keys) {
    const list = Array.isArray(keys) ? keys : ['privacy', 'refunds'];
    const isHi = currentLang === 'hi';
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
   * 13. GOOGLE IDENTITY SERVICES (STAFF / ESTORE / STUDENT) & RAZORPAY ENGINE
   * ========================================================================== */
  let _gisLoadPromise = null;
  function loadGisScript() {
    if (global.google && global.google.accounts && global.google.accounts.id) {
      return Promise.resolve(true);
    }
    if (!_gisLoadPromise) {
      _gisLoadPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://accounts.google.com/gsi/client';
        s.async = true;
        s.defer = true;
        s.onload = () => resolve(true);
        s.onerror = () => reject(new Error('Could not load Google Sign-In script.'));
        document.head.appendChild(s);
      });
    }
    return _gisLoadPromise;
  }

  async function renderGoogleButton(container, opts) {
    opts = opts || {};
    const intent = String(opts.intent || '').toUpperCase();
    if (intent !== 'STAFF' && intent !== 'ESTORE' && intent !== 'STUDENT') {
      throw new Error('Google Sign-In intent must be STAFF, ESTORE, or STUDENT.');
    }
    const el = (typeof container === 'string') ? document.getElementById(container) : container;
    if (!el) return { ok: false };

    const boot = await getBootstrap();
    const clientId = String(boot.googleClientId || '').trim();
    if (!clientId) {
      el.innerHTML =
        '<div class="gpn-alert gpn-alert-warn" style="margin:0;font-size:0.82rem">' +
        'Google Sign-In is not configured yet (missing GOOGLE_OAUTH_CLIENT_ID in backend).</div>';
      return { ok: false, reason: 'MISSING_CLIENT_ID' };
    }

    try {
      await loadGisScript();
      el.innerHTML = '';
      global.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          if (!response || !response.credential) {
            if (opts.onError) opts.onError('Google sign-in was cancelled.');
            return;
          }
          if (opts.onStart) opts.onStart();
          const res = await api('auth.google.login', {
            idToken: response.credential,
            intent: intent,
            phone: opts.phone || ''
          }, { silentAuthRedirect: true });

          if (!res.ok) {
            if (opts.onError) opts.onError(res.error || 'Google Sign-In failed.', res);
            else toast(res.error || 'Google Sign-In failed.', 'err');
            return;
          }
          if (res.data && res.data.needsDisambiguation) {
            if (opts.onSuccess) opts.onSuccess(res.data);
            return;
          }
          auth.setSession(res.data.token, res.data.user);
          if (opts.onSuccess) opts.onSuccess(res.data);
        }
      });
      global.google.accounts.id.renderButton(el, {
        theme: opts.theme || 'filled_blue',
        size: opts.size || 'large',
        shape: 'rectangular',
        text: opts.text || 'continue_with',
        width: Math.min(340, Math.max(240, el.clientWidth || 300))
      });
      return { ok: true };
    } catch (err) {
      el.innerHTML = '<div class="gpn-alert gpn-alert-err" style="margin:0;font-size:0.82rem">' + esc(err.message) + '</div>';
      return { ok: false };
    }
  }

  let _rzpLoadPromise = null;
  function loadRazorpayScript() {
    if (typeof global.Razorpay === 'function') return Promise.resolve(true);
    if (!_rzpLoadPromise) {
      _rzpLoadPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://checkout.razorpay.com/v1/checkout.js';
        s.async = true;
        s.onload = () => resolve(true);
        s.onerror = () => reject(new Error('Could not load Razorpay Checkout. Please check your connection.'));
        document.head.appendChild(s);
      });
    }
    return _rzpLoadPromise;
  }

  async function startRazorpayCheckout(orderPayload, callbacks) {
    callbacks = callbacks || {};
    const user = auth.getUser();
    if (!auth.getToken() || !user) {
      toast('Please sign in before making a payment.', 'warn');
      return { ok: false, code: 'UNAUTHORIZED' };
    }

    if (callbacks.onStatus) callbacks.onStatus('Creating secure server order...');
    const createRes = await api('payments.razorpay.createOrder', orderPayload);
    if (!createRes.ok) {
      toast(createRes.error || 'Could not initialize payment order.', 'err');
      if (callbacks.onError) callbacks.onError(createRes);
      return createRes;
    }

    const od = createRes.data || {};
    const keyId = od.razorpayKeyId || od.keyId || (await getBootstrap()).razorpayKeyId;
    if (!keyId || !od.razorpayOrderId) {
      const errObj = { ok: false, error: 'Payment gateway order details incomplete.' };
      toast(errObj.error, 'err');
      if (callbacks.onError) callbacks.onError(errObj);
      return errObj;
    }

    try {
      await loadRazorpayScript();
    } catch (e) {
      toast(e.message, 'err');
      if (callbacks.onError) callbacks.onError({ ok: false, error: e.message });
      return { ok: false, error: e.message };
    }

    return new Promise((resolve) => {
      const rzp = new global.Razorpay({
        key: keyId,
        amount: Number(od.amountPaise || Math.round(Number(od.amountInr || 0) * 100)),
        currency: 'INR',
        name: 'Guided Path Noida',
        description: od.description || ('GPN ' + String(orderPayload.flow || 'Payment')),
        image: URLS.LOGO,
        order_id: od.razorpayOrderId,
        prefill: {
          name: user.displayName || '',
          email: user.email || '',
          contact: user.phone || ''
        },
        theme: { color: '#0A192F' },
        modal: {
          ondismiss: () => {
            if (callbacks.onDismiss) callbacks.onDismiss(od);
            resolve({ ok: false, cancelled: true });
          }
        },
        handler: async (rzpResp) => {
          if (callbacks.onStatus) callbacks.onStatus('Verifying payment cryptographically...');
          const verRes = await api('payments.razorpay.verifyAndFulfill', {
            razorpay_order_id: rzpResp.razorpay_order_id,
            razorpay_payment_id: rzpResp.razorpay_payment_id,
            razorpay_signature: rzpResp.razorpay_signature,
            flow: orderPayload.flow,
            referenceId: od.referenceId || od.orderId || orderPayload.cycleId || ''
          });
          if (verRes.ok) {
            toast('Payment verified & confirmed!', 'ok');
            if (callbacks.onSuccess) callbacks.onSuccess(verRes.data, od);
          } else {
            toast(verRes.error || 'Payment verification pending. Please check receipts shortly.', 'warn');
            if (callbacks.onError) callbacks.onError(verRes);
          }
          resolve(verRes);
        }
      });
      rzp.on('payment.failed', (failEvt) => {
        const msg = (failEvt && failEvt.error && failEvt.error.description) || 'Payment failed.';
        toast(msg, 'err');
        if (callbacks.onError) callbacks.onError({ ok: false, error: msg });
        resolve({ ok: false, error: msg });
      });
      rzp.open();
    });
  }

  /* ==========================================================================
   * 14. PASSWORD (LOOP-FIXED), PROFILE, REPORT MODALS & UNIFIED PWA APP SHELL
   * ========================================================================== */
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

  function applyFreshPasswordSession(res) {
    const freshToken = (res && res.data && res.data.token) ? res.data.token : auth.getToken();
    const freshUser = (res && res.data && res.data.user)
      ? Object.assign({}, auth.getUser() || {}, res.data.user)
      : Object.assign({}, auth.getUser() || {});
    freshUser.mustChangePassword = false;
    freshUser.hasDirectPassword = true;
    auth.setSession(freshToken, freshUser);
  }

  function openChangePasswordModal(forced, opts) {
    opts = opts || {};
    const skipCurrent = Boolean(opts.skipCurrent);
    const note = forced
      ? '<div class="gpn-alert gpn-alert-warn"><strong>First-Login Security Check:</strong> Please set your personal password (minimum 8 characters) to continue. Your temporary code will be permanently erased once updated.</div>'
      : (skipCurrent
        ? '<p class="gpn-muted">Set a direct password (minimum 8 characters) so you can also sign in with your Student ID anytime.</p>'
        : '<p class="gpn-muted">Choose a strong personal password of at least 8 characters.</p>');

    const html =
      note +
      '<form id="gpnChangePwForm">' +
        (skipCurrent ? '' : pwFieldHtml('gpnCurPw', 'Current / Temporary Password', 'Enter current password', { autocomplete: 'current-password' })) +
        pwFieldHtml('gpnNewPw', 'New Password (min 8 chars)', 'Create a strong password', { mt: !skipCurrent, minlength: 8, autocomplete: 'new-password' }) +
        pwFieldHtml('gpnConfPw', 'Confirm New Password', 'Re-enter new password', { mt: true, minlength: 8, autocomplete: 'new-password' }) +
        '<div id="gpnPwErr" class="gpn-muted gpn-mt-sm" style="color:#FCA5A5;font-weight:600"></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary" id="gpnPwSubmitBtn">' + esc(t('update_password', 'Update Password')) + '</button>' +
          (forced ? '<button type="button" class="gpn-btn gpn-btn-danger" id="gpnPwLogoutBtn">' + esc(t('logout', 'Logout')) + '</button>' : '') +
        '</div>' +
      '</form>';

    openModal(forced ? 'Set New Password Required' : 'Change Password', html, { locked: Boolean(forced), size: 'sm' });

    const logoutBtn = document.getElementById('gpnPwLogoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', () => auth.logout());

    document.getElementById('gpnChangePwForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const curEl = document.getElementById('gpnCurPw');
      const cur = curEl ? curEl.value : '';
      const nw = document.getElementById('gpnNewPw').value;
      const cf = document.getElementById('gpnConfPw').value;
      const errEl = document.getElementById('gpnPwErr');
      errEl.textContent = '';

      if (nw.length < 8) { errEl.textContent = 'New password must be at least 8 characters.'; return; }
      if (nw !== cf) { errEl.textContent = 'New password and confirmation do not match.'; return; }

      const btn = document.getElementById('gpnPwSubmitBtn');
      btn.disabled = true;
      btn.textContent = 'Updating...';

      const res = await api('auth.password.change', { currentPassword: cur, newPassword: nw });
      btn.disabled = false;
      btn.textContent = t('update_password', 'Update Password');

      if (!res.ok) {
        errEl.textContent = res.error || 'Could not update password.';
        return;
      }

      /* CRITICAL FIX: Persist fresh JWT (mustChangePassword: false) returned by VPS */
      applyFreshPasswordSession(res);
      closeModal(true);
      toast('Password updated successfully!', 'ok');
      if (forced) window.location.reload();
    });
  }

  function openProfileModal(opts) {
    opts = opts || {};
    const user = auth.getUser();
    if (!user) { toast('Please sign in first.', 'warn'); return; }

    const role = String(user.role || '').toUpperCase();
    const isGoogle = String(user.authMethod || '').toUpperCase() === 'GOOGLE' || String(user.authMethod || '').toUpperCase() === 'GOOGLE_LINKED_SWITCH';
    const isStudent = role === 'STUDENT';
    const isParent = role === 'PARENT';
    const isCustomer = role === 'CUSTOMER';
    const isStaff = ['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(role);
    const activeTab = opts.tab === 'password' ? 'password' : 'contact';

    const contactFields =
      '<div class="gpn-alert" style="margin-bottom:12px">' +
        '<strong>' + esc(user.displayName) + '</strong> (' + esc(user.userId) + ') &middot; ' + statusBadge(role) +
        (user.className ? ' &middot; <span class="gpn-badge gpn-badge-info">' + esc(user.className) + '</span>' : '') +
      '</div>' +
      (isStudent
        ? '<p class="gpn-muted" style="margin-top:0">You can update your own Student Email. Parent Mobile stays protected and can be changed only via the Parent Portal or GPN Admin.</p>'
        : '') +
      '<form id="gpnProfContactForm">' +
        (isCustomer || isStaff
          ? '<div class="gpn-field"><label>' + (isCustomer ? 'Full Name' : 'Display Name') + '</label><input class="gpn-input" id="gpnProfName" value="' + esc(user.displayName || '') + '" required></div>'
          : '') +
        (isCustomer
          ? '<div class="gpn-field gpn-mt-sm"><label>Class / Target</label><select class="gpn-select" id="gpnProfClass" required>' +
              classOptionsHtml(user.className || '', { placeholder: 'Select Class or Parent / General', includeParentGeneral: true }) +
            '</select></div>'
          : '') +
        '<div class="gpn-field gpn-mt-sm"><label>' + (isStudent ? 'Student Email' : 'Email Address') + '</label>' +
          '<input class="gpn-input" type="email" id="gpnProfEmail" value="' + esc(user.email || '') + '" placeholder="name@example.com"></div>' +
        ((isParent || isCustomer || isStaff)
          ? '<div class="gpn-field gpn-mt-sm"><label>10-Digit Mobile Number</label>' +
            '<input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="gpnProfPhone" value="' + esc(user.phone || '') + '" placeholder="e.g. 9876543210"' + (isParent ? ' required' : '') + '></div>'
          : '') +
        (isParent && !isGoogle
          ? pwFieldHtml('gpnProfCurPw', 'Current Password (to confirm contact changes)', 'Enter current password', { mt: true, autocomplete: 'current-password' })
          : '') +
        '<div id="gpnProfErr" class="gpn-muted gpn-mt-sm" style="color:#FCA5A5;font-weight:600"></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary" id="gpnProfSaveBtn">' + esc(t('save_changes', 'Save Changes')) + '</button>' +
        '</div>' +
      '</form>' +
      '<hr class="gpn-divider">' +
      '<div class="gpn-between">' +
        '<div>' +
          '<div style="font-weight:700;color:var(--gpn-cyan-bright);font-size:0.88rem">Device Notifications &amp; App Icon Badge</div>' +
          '<div class="gpn-muted" id="gpnProfPushStatus" style="font-size:0.79rem">Checking status...</div>' +
        '</div>' +
        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="gpnProfPushBtn">Enable Alerts</button>' +
      '</div>';

    const pwNoCurrent = isGoogle || user.hasDirectPassword === false;
    const pwPanel =
      '<form id="gpnProfPwForm">' +
        (pwNoCurrent
          ? '<div class="gpn-alert">Setting a direct password lets you sign in with your ID + Password anytime.</div>'
          : pwFieldHtml('gpnProfOldPw', 'Current Password', 'Enter current password', { autocomplete: 'current-password' })) +
        pwFieldHtml('gpnProfNewPw', 'New Password (min 8 chars)', 'At least 8 characters', { mt: !pwNoCurrent, minlength: 8, autocomplete: 'new-password' }) +
        pwFieldHtml('gpnProfConfPw', 'Confirm New Password', 'Re-enter new password', { mt: true, minlength: 8, autocomplete: 'new-password' }) +
        '<div id="gpnProfPwErr" class="gpn-muted gpn-mt-sm" style="color:#FCA5A5;font-weight:600"></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary" id="gpnProfPwBtn">' + esc(t('update_password', 'Update Password')) + '</button>' +
        '</div>' +
      '</form>';

    const body =
      '<div class="gpn-tabs">' +
        '<button type="button" class="gpn-tab-btn ' + (activeTab === 'contact' ? 'active' : '') + '" data-proftab="contact">' + r2Icon(URLS.ICON_PROFILE, 'icon-profile', 'gpn-r2-ico-xs') + ' ' + esc(t('tab_contact', 'Contact & Profile')) + '</button>' +
        '<button type="button" class="gpn-tab-btn ' + (activeTab === 'password' ? 'active' : '') + '" data-proftab="password">' + r2Icon(URLS.ICON_INFO_PRIVACY, 'info-privacy', 'gpn-r2-ico-xs') + ' ' + esc(t('tab_password', 'Change Password')) + '</button>' +
        helpIcon('profile') +
      '</div>' +
      '<div id="gpnProfTabContact" class="' + (activeTab === 'contact' ? '' : 'gpn-hidden') + '">' + contactFields + '</div>' +
      '<div id="gpnProfTabPassword" class="' + (activeTab === 'password' ? '' : 'gpn-hidden') + '">' + pwPanel + '</div>';

    const titleText = t('profile_title', 'My Profile & Security');
    openModal(titleText, body, {
      titleHtml: r2Icon(URLS.ICON_PROFILE, 'icon-profile', 'gpn-r2-ico-sm') + '<span>' + esc(titleText) + '</span>',
      size: 'sm'
    });

    const pStEl = document.getElementById('gpnProfPushStatus');
    const pBtnEl = document.getElementById('gpnProfPushBtn');
    async function refreshPushBox() {
      if (!pStEl || !pBtnEl) return;
      if (!push.isSupported()) {
        pStEl.textContent = pwa.isIOS() && !pwa.isStandalone()
          ? 'Install app to Home Screen first to enable iPhone/iPad alerts.'
          : 'Not supported on this browser.';
        pBtnEl.textContent = pwa.isIOS() && !pwa.isStandalone() ? 'How to Install' : 'Unavailable';
        pBtnEl.disabled = !(pwa.isIOS() && !pwa.isStandalone());
        return;
      }
      const subbed = await push.isSubscribed();
      if (subbed) {
        pStEl.innerHTML = '<span class="gpn-txt-ok">Active on this device</span>';
        pBtnEl.textContent = 'Turn Off';
      } else if (push.permission() === 'denied') {
        pStEl.innerHTML = '<span class="gpn-txt-err">Blocked in browser Site Settings</span>';
        pBtnEl.textContent = 'Blocked';
        pBtnEl.disabled = true;
      } else {
        pStEl.textContent = 'Off — tap to receive live exam & result alerts.';
        pBtnEl.textContent = 'Enable Alerts';
      }
    }
    refreshPushBox();
    if (pBtnEl) {
      pBtnEl.addEventListener('click', async () => {
        pBtnEl.disabled = true;
        await push.toggle();
        pBtnEl.disabled = false;
        refreshPushBox();
      });
    }

    document.querySelectorAll('[data-proftab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.proftab;
        document.querySelectorAll('[data-proftab]').forEach((b) => b.classList.toggle('active', b.dataset.proftab === target));
        document.getElementById('gpnProfTabContact').classList.toggle('gpn-hidden', target !== 'contact');
        document.getElementById('gpnProfTabPassword').classList.toggle('gpn-hidden', target !== 'password');
      });
    });

    const cForm = document.getElementById('gpnProfContactForm');
    if (cForm) {
      cForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = document.getElementById('gpnProfErr');
        errEl.textContent = '';

        const payload = {};
        const nameEl = document.getElementById('gpnProfName');
        const clsEl = document.getElementById('gpnProfClass');
        const emailEl = document.getElementById('gpnProfEmail');
        const phoneEl = document.getElementById('gpnProfPhone');
        const curPwEl = document.getElementById('gpnProfCurPw');

        if (nameEl) {
          if (isCustomer) payload.fullName = nameEl.value.trim();
          else payload.displayName = nameEl.value.trim();
        }
        if (clsEl) payload.className = clsEl.value.trim();
        if (emailEl) payload.email = emailEl.value.trim();
        if (phoneEl) {
          const ph = phoneEl.value.trim();
          if (ph && !isValidPhone10(ph)) {
            errEl.textContent = 'Please enter a valid 10-digit Indian mobile number (starts with 6-9).';
            return;
          }
          if (ph) payload.phone = cleanPhone10(ph);
        }
        if (curPwEl) payload.currentPassword = curPwEl.value;

        const btn = document.getElementById('gpnProfSaveBtn');
        btn.disabled = true;
        btn.textContent = 'Saving...';
        const res = await api('auth.profile.update', payload);
        btn.disabled = false;
        btn.textContent = t('save_changes', 'Save Changes');

        if (!res.ok) {
          errEl.textContent = res.error || 'Could not update profile.';
          return;
        }
        const u = auth.getUser();
        if (u) {
          if (res.data && res.data.user) {
            Object.assign(u, res.data.user);
          } else {
            if (res.data.email !== undefined) u.email = res.data.email;
            if (res.data.phone !== undefined) u.phone = res.data.phone;
            if (res.data.displayName) u.displayName = res.data.displayName;
          }
          auth.setSession(auth.getToken(), u);
        }
        toast('Profile updated successfully!', 'ok');
        closeModal(true);
        if (opts.onUpdated) opts.onUpdated(res.data);
      });
    }

    const pForm = document.getElementById('gpnProfPwForm');
    if (pForm) {
      pForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = document.getElementById('gpnProfPwErr');
        errEl.textContent = '';
        const oldEl = document.getElementById('gpnProfOldPw');
        const cur = oldEl ? oldEl.value : '';
        const nw = document.getElementById('gpnProfNewPw').value;
        const cf = document.getElementById('gpnProfConfPw').value;

        if (nw.length < 8) { errEl.textContent = 'New password must be at least 8 characters.'; return; }
        if (nw !== cf) { errEl.textContent = 'Passwords do not match.'; return; }

        const btn = document.getElementById('gpnProfPwBtn');
        btn.disabled = true;
        btn.textContent = 'Updating...';
        const res = await api('auth.password.change', { currentPassword: cur, newPassword: nw });
        btn.disabled = false;
        btn.textContent = t('update_password', 'Update Password');

        if (!res.ok) {
          errEl.textContent = res.error || 'Could not update password.';
          return;
        }
        applyFreshPasswordSession(res);
        toast('Password updated successfully!', 'ok');
        closeModal(true);
      });
    }
  }

  function openReportErrorModal(pageName, tabName) {
    const html =
      '<p class="gpn-muted" style="margin-top:0">Facing a display issue, wrong data, or broken button? Send a quick note directly to Guided Path Noida support.</p>' +
      '<form id="gpnErrRepForm">' +
        '<div class="gpn-field"><label>Page / Section</label><input class="gpn-input" id="gpnErrPage" value="' + esc((pageName || document.title) + ' — ' + (tabName || 'General')) + '" readonly></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Describe what happened</label><textarea class="gpn-textarea" id="gpnErrDesc" required minlength="5" placeholder="Briefly describe what you tapped and what went wrong..."></textarea></div>' +
        '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-primary gpn-btn-block" id="gpnErrSendBtn">' + esc(t('submit_report', 'Submit Report')) + '</button></div>' +
      '</form>';

    const titleText = t('report_issue_title', 'Report an Issue');
    openModal(titleText, html, {
      titleHtml: r2Icon(URLS.ICON_ERROR_REPORTS, 'icon-error-reports', 'gpn-r2-ico-sm') + '<span>' + esc(titleText) + '</span>',
      size: 'sm',
      centeredZoom: true
    });

    document.getElementById('gpnErrRepForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const desc = document.getElementById('gpnErrDesc').value.trim();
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
      btn.textContent = t('submit_report', 'Submit Report');
      if (res.ok) {
        closeModal(true);
        toast('Report ' + (res.data.reportId || '') + ' logged for GPN Support.', 'ok');
      } else {
        toast(res.error || 'Could not send report. Please retry.', 'err');
      }
    });
  }

  function renderAppShellIcon(it) {
    if (it && it.iconUrl) {
      return r2Icon(it.iconUrl, it.fallbackKey || it.id || 'logo', 'gpn-r2-ico-sm');
    }
    return '<span>' + esc((it && it.icon) || '•') + '</span>';
  }

  function renderAppShell(cfg) {
    cfg = cfg || {};
    const user = cfg.user || auth.getUser() || {};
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
          '<img src="' + esc(resolveAsset(URLS.HUB_EMBLEM)) + '" alt="GPN Central HUB" data-fallback-key="logo">' +
          '<div class="gpn-brand-text"><div class="gpn-brand-title">GPN Central HUB</div><div class="gpn-brand-sub">v' + esc(VERSION) + '</div></div>' +
        '</a>' +
        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="gpnDrawerCloseBtn" aria-label="Close menu">✕</button>' +
      '</div>' +
      '<div class="gpn-drawer-body">' +
        (user && user.userId
          ? '<div class="gpn-drawer-profile">' +
              '<div style="font-weight:700;color:var(--gpn-cyan-bright);font-size:1rem">' + esc(user.displayName || user.userId) + '</div>' +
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
      if (!tag) return;
      const on = await push.isSubscribed();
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
    if (pushBtn) {
      pushBtn.addEventListener('click', async () => {
        pushBtn.disabled = true;
        await push.toggle();
        pushBtn.disabled = false;
        syncDrawerPushTag();
      });
    }

    const profBtn = document.getElementById('gpnDrawerProfileBtn');
    if (profBtn) profBtn.addEventListener('click', () => { closeDrawer(); openProfileModal(); });

    const helpBtn = document.getElementById('gpnDrawerHelpBtn');
    if (helpBtn) helpBtn.addEventListener('click', () => { closeDrawer(); openHelp(cfg.helpTopic || 'home'); });

    const repBtn = document.getElementById('gpnDrawerReportBtn');
    if (repBtn) repBtn.addEventListener('click', () => { closeDrawer(); openReportErrorModal(cfg.pageName || document.title, 'Menu'); });

    const outBtn = document.getElementById('gpnDrawerLogoutBtn');
    if (outBtn) outBtn.addEventListener('click', () => { closeDrawer(); auth.logout(); });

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
    btn.innerHTML = imgWithFallback(URLS.SOCIAL_ICON_BASE + 'whatsapp.png', 'whatsapp', 'WhatsApp', 'gpn-btn-ico-img') + '<span>WhatsApp Support</span>';
    btn.addEventListener('click', () => {
      const items = res.data.contacts.map((c) =>
        '<div class="gpn-card" style="margin-bottom:10px">' +
          '<div style="font-weight:700;color:var(--gpn-cyan-bright)">' + esc(c.fullName || c.displayName) + '</div>' +
          '<div class="gpn-muted" style="font-size:0.8rem">' + esc(c.displayName) + ' &middot; ' + esc(c.email || '') + '</div>' +
          '<div class="gpn-btn-pair gpn-mt-sm">' +
            '<a class="gpn-btn gpn-btn-ok gpn-btn-sm" target="_blank" rel="noopener noreferrer" href="' + esc(c.whatsappUrl) + '">Chat on WhatsApp</a>' +
            '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="' + esc(resolvePage('digital/#about')) + '">About Faculty</a>' +
          '</div>' +
        '</div>'
      ).join('');
      openModal('Guided Path Noida Support', items, { size: 'sm', centeredZoom: true });
    });
    document.body.appendChild(btn);
    sweepBrokenImages(btn);
  }

  /* ==========================================================================
   * 15. PURE-WHITE A4 PDF ENGINE, SVG CHART, PAINT-READY ANIMATIONS & PWA / SW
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

  let _deferredInstallPrompt = null;

  function isAppleTouchDevice() {
    try {
      const ua = String(navigator.userAgent || '');
      if (/iPad|iPhone|iPod/i.test(ua) && !window.MSStream) return true;
      if (navigator.platform === 'MacIntel' && Number(navigator.maxTouchPoints || 0) > 1) return true;
    } catch (e) {}
    return false;
  }

  function openIosInstallGuideModal() {
    const isHi = currentLang === 'hi';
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

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    _deferredInstallPrompt = e;
    syncTopbarInstallState();
    window.dispatchEvent(new CustomEvent('gpn:installready'));
  });

  window.addEventListener('appinstalled', () => {
    _deferredInstallPrompt = null;
    syncTopbarInstallState();
    window.dispatchEvent(new CustomEvent('gpn:appinstalled'));
  });

  const pwa = {
    isStandalone() {
      return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    },
    isIOS() {
      return isAppleTouchDevice();
    },
    hasNativePrompt() {
      return Boolean(_deferredInstallPrompt);
    },
    canInstall() {
      if (pwa.isStandalone()) return false;
      if (_deferredInstallPrompt) return true;
      return isAppleTouchDevice();
    },
    syncUI: syncTopbarInstallState,
    async promptInstall() {
      if (_deferredInstallPrompt) {
        _deferredInstallPrompt.prompt();
        const choice = await _deferredInstallPrompt.userChoice;
        _deferredInstallPrompt = null;
        syncTopbarInstallState();
        return Boolean(choice && choice.outcome === 'accepted');
      }
      if (isAppleTouchDevice() && !pwa.isStandalone()) {
        markIosInstallTapped();
        syncTopbarInstallState();
        openIosInstallGuideModal();
        return false;
      }
      toast('Use your browser menu → "Add to Home Screen" to install GPN Central HUB.', 'info');
      return false;
    }
  };

  let _swRegistered = false;
  function registerSW() {
    if (_swRegistered || !('serviceWorker' in navigator)) return;
    _swRegistered = true;
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            const wrap = getToastWrap();
            const el = document.createElement('div');
            el.className = 'gpn-toast ok';
            el.style.cursor = 'pointer';
            el.textContent = 'New GPN Central HUB update ready — Tap to refresh';
            el.addEventListener('click', () => {
              try { nw.postMessage({ type: 'SKIP_WAITING' }); } catch (e) {}
              window.location.reload();
            });
            wrap.appendChild(el);
          }
        });
      });
    }).catch(() => {});
  }

  /* ==========================================================================
   * 16. GLOBAL DELEGATED LISTENERS (140ms .is-pressed, Ripple, Teacher, Lang)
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
      pwa.promptInstall();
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
      openReportErrorModal(document.title, repBtn.getAttribute('data-gpn-report-trigger') || 'General');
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
   * 17. GLOBAL PWA & MOBILE BACK-BUTTON EXIT CONFIRMATION GUARD (v2026.5.4)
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
      const isHi = currentLang === 'hi';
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

  document.addEventListener('DOMContentLoaded', () => {
    applyI18nToDom(document);
    initDiagonalArrowGuard();
    sweepBrokenImages(document);
    wireGlobalHomeNavigation();
    syncTopbarActiveState();
    syncTopbarInstallState();
    syncTopbarHeightVar();
    schedulePaintReadyAnimations();
    initScrollReveal(document);
    backGuard.init();
    badge.clear();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      badge.clear();
    }
  });

  window.addEventListener('load', () => {
    sweepBrokenImages(document);
    syncTopbarInstallState();
    syncTopbarHeightVar();
    triggerPaintReadyAnimations();
    registerSW();
  });

  /* ==========================================================================
   * EXPORT GLOBAL GPN NAMESPACE
   * ========================================================================== */
  global.GPN = {
    VERSION,
    API_ORIGIN,
    API_URL,
    URLS,
    OFFICIAL_CHANNELS,
    FACULTY_PROFILES,
    CLASSES,
    WIDGET_PAGES,
    WIDGET_ZONES,
    api,
    examApi,
    getBootstrap,
    getPublicBundle,
    getCachedPublicBundle,
    auth,
    cart,
    push,
    badge,
    google: { renderButton: renderGoogleButton },
    payments: { startCheckout: startRazorpayCheckout },
    i18n: {
      getLang: () => currentLang,
      setLang,
      t,
      apply: applyI18nToDom,
      switchHtml: renderLangSwitchHtml,
      loadPack: loadLangPack
    },
    t,
    pwa,
    backGuard,
    isEmbedMode,
    resolveAsset,
    resolvePage,
    renderTopbar,
    syncTopbarHeightVar,
    initWidgets,
    injectHtmlWithScripts,
    ui: {
      esc,
      humanLabel,
      formatINR,
      formatDateIST,
      todayISTStr,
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
    },
    openProfileModal,
    openChangePasswordModal,
    openReportErrorModal,
    initSupportWidget,
    initMarquee,
    initFooter,
    hydrateDynamicSocials,
    initScrollReveal,
    registerSW
  };
})(window);
