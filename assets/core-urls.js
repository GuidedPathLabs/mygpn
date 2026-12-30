/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/assets/core-urls.js
 * Role: Single-Source URL, Central Cloudflare R2 Versioning & Constant Registry
 * - Reads APP_VERSION & R2_ICON_VER centrally from window.GPN_MANIFEST
 * - Normalizes EVERY Cloudflare R2 asset (gpn-big-merge/, app-top-bar-icons/,
 *   app-badges/, social/, admin/, gpn-logo1.jpg, gpn-yt.jpg, and static
 *   <img> tags in digital/*.html / pages.json) to ?v=${R2_ICON_VER}
 * - Central source for API_ORIGIN/API_URL, URLS, OFFICE_HOURS defaults,
 *   OFFICIAL_CHANNELS, FACULTY_PROFILES, CLASSES (Nursery–Class 12),
 *   WIDGET_PAGES/ZONES, POLICY_MAP, STORAGE_KEYS, MONTHS_SHORT, SVG_META,
 *   HUMAN_LABEL_MAP, path resolvers, syncR2Images(), and hydrateAssets().
 * Requires: assets/gpn-manifest.js (fallback 2026.6.1)
 * Exposes: window.GPN_URLS & merges into window.GPN_REGISTRY
 * ============================================================================ */

(function (global) {
  'use strict';

  /* ==========================================================================
   * 01. VERSION, LIVE CONTABO VPS ORIGIN & CENTRAL R2 CACHE-BUST REGISTRY
   * ========================================================================== */
  var MAN = global.GPN_MANIFEST || {};
  var VERSION = String(MAN.APP_VERSION || MAN.VERSION || '2026.6.1');
  var R2_ICON_VER = String(MAN.R2_ICON_VER || VERSION);

  var API_ORIGIN = 'https://api.guidedpathnoida.in';
  var API_URL = API_ORIGIN + '/api';
  var R2_ASSET_ORIGIN = 'https://assets.guidedpathnoida.in';

  /* Default Office Hours Fallback (Live Admin-editable values override at runtime) */
  var OFFICE_HOURS = 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM';
  var OFFICE_HOURS_HI = 'सोम–शनि: सुबह 8:00 – रात 10:00 | रवि: सुबह 10:00 – रात 8:00';

  /**
   * Appends or normalizes ?v=${R2_ICON_VER} on any Cloudflare R2 asset path/URL.
   * Accepts either a full https://assets.guidedpathnoida.in/... URL or a
   * relative R2 object path (e.g. 'gpn/gpn-big-merge/student-portal.png').
   */
  function r2Url(pathOrUrl, verOverride) {
    var raw = String(pathOrUrl || '').trim();
    if (!raw) return '';
    if (/^(data:|blob:)/i.test(raw)) return raw;

    var ver = String(verOverride || R2_ICON_VER).trim();
    var full = raw;
    if (/^assets\.guidedpathnoida\.in\//i.test(full)) {
      full = 'https://' + full;
    } else if (!/^https?:\/\//i.test(full)) {
      full = R2_ASSET_ORIGIN + '/' + full.replace(/^\/+/, '');
    }

    var hashIdx = full.indexOf('#');
    var hash = hashIdx >= 0 ? full.slice(hashIdx) : '';
    var noHash = hashIdx >= 0 ? full.slice(0, hashIdx) : full;

    var qIdx = noHash.indexOf('?');
    var base = qIdx >= 0 ? noHash.slice(0, qIdx) : noHash;
    var qsRaw = qIdx >= 0 ? noHash.slice(qIdx + 1) : '';

    var params = qsRaw
      ? qsRaw.split('&').filter(function (pair) { return pair && !/^v=/i.test(pair); })
      : [];
    params.push('v=' + encodeURIComponent(ver));
    return base + '?' + params.join('&') + hash;
  }

  function r2IconUrl(filename, verOverride) {
    return r2Url('gpn/gpn-big-merge/' + String(filename || '').replace(/^\/+/, ''), verOverride);
  }

  function r2TopbarUrl(filename, verOverride) {
    return r2Url('gpn/app-top-bar-icons/' + String(filename || '').replace(/^\/+/, ''), verOverride);
  }

  function r2BadgeUrl(filename, verOverride) {
    return r2Url('gpn/app-badges/' + String(filename || '').replace(/^\/+/, ''), verOverride);
  }

  function r2SocialUrl(filename, verOverride) {
    return r2Url('social/' + String(filename || '').replace(/^\/+/, ''), verOverride);
  }

  function r2AdminPhotoUrl(filename, verOverride) {
    return r2Url('admin/' + String(filename || '').replace(/^\/+/, ''), verOverride);
  }

  /* ==========================================================================
   * 02. SUBFOLDER-SAFE PATH RESOLVERS (/ vs /digital/) & EMBED DETECTION
   * ========================================================================== */
  function isInSubfolder() {
    var p = String((global.location && global.location.pathname) || '');
    return /\/digital(\/|$)/i.test(p);
  }

  function resolveAsset(relPath) {
    var raw = String(relPath || '').trim();
    if (!raw) return '';
    if (/^(https?:|data:|blob:|\/)/i.test(raw)) return raw;
    var clean = raw.replace(/^\.?\//, '');
    return (isInSubfolder() ? '../' : './') + clean;
  }

  function resolvePage(pagePath) {
    var raw = String(pagePath || '').trim();
    if (!raw) return isInSubfolder() ? '../index.html' : './index.html';
    if (/^(https?:|mailto:|tel:|#)/i.test(raw)) return raw;
    var clean = raw.replace(/^\.?\//, '');
    return (isInSubfolder() ? '../' : './') + clean;
  }

  function isEmbedMode() {
    try {
      return new URLSearchParams(global.location.search).get('embed') === '1';
    } catch (e) {
      return false;
    }
  }

  function isHomePage() {
    if (isInSubfolder()) return false;
    var p = String((global.location && global.location.pathname) || '').replace(/\/+$/, '');
    return p === '' || p === '/index.html' || /\/mygpn(\/index\.html)?$/i.test(p);
  }

  function homeHref() {
    return resolvePage(isEmbedMode() ? 'index.html?embed=1' : 'index.html');
  }

  /* ==========================================================================
   * 03. PRODUCTION URLS & R2 ICON REGISTRY (ALL R2 ASSETS VERSIONED VIA r2Url)
   * Branding Separation Guardrail:
   * - hub-emblem.png (text-free emblem) -> PWA icons, topbar crests, drawer
   * - gpn-logo1.jpg (original full logo) -> website & printed A4 documents
   * ========================================================================== */
  var URLS = {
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
    ADMISSION_PAGE: 'https://my.guidedpathnoida.in/admission.html',
    ESTORE_PAGE: 'https://my.guidedpathnoida.in/estore.html',
    LOGIN_PAGE: 'https://my.guidedpathnoida.in/login.html',
    STAFF_PAGE: 'https://my.guidedpathnoida.in/staff.html',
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

    /* Strict Branding Separation (R2 Institute Logo versioned via r2Url) */
    LOGO: 'https://my.guidedpathnoida.in/assets/icons/hub-emblem.png',
    HUB_EMBLEM: 'assets/icons/hub-emblem.png',
    INSTITUTE_LOGO: r2Url('gpn/gpn-logo1.jpg'),

    /* R2 Base Paths */
    ICON_BASE: R2_ASSET_ORIGIN + '/gpn/gpn-big-merge/',
    TOPBAR_ICON_BASE: R2_ASSET_ORIGIN + '/gpn/app-top-bar-icons/',
    BADGE_ICON_BASE: R2_ASSET_ORIGIN + '/gpn/app-badges/',
    SOCIAL_ICON_BASE: R2_ASSET_ORIGIN + '/social/',

    /* Topbar Icons (3 Assets) */
    NAV_HELP: r2TopbarUrl('nav-help.png'),
    NAV_WEBSITE: r2TopbarUrl('nav-website.png'),
    NAV_HOME: r2TopbarUrl('nav-home.png'),

    /* Core Hub, Portal, Command & Info Icons (39 Verified Assets) */
    NAV_ABOUT: r2IconUrl('about-us.png'),
    NAV_CONTACT: r2IconUrl('contact-us.png'),
    NAV_LOCATE: r2IconUrl('locate-us.png'),
    NAV_INSTALL: r2IconUrl('instal.png'),
    ICON_STUDENT_PORTAL: r2IconUrl('student-portal.png'),
    ICON_PARENT_PORTAL: r2IconUrl('parent-portal.png'),
    ICON_ESTORE: r2IconUrl('estore-shop.png'),
    ICON_ADMIN_STAFF: r2IconUrl('admin-staff.png'),
    ICON_SUPER_ADMIN: r2IconUrl('icon-super-admin.png'),
    ICON_ACADEMIC_HEAD: r2IconUrl('icon-academic-head.png'),
    ICON_ADMISSION_FORM: r2IconUrl('icon-admission-form.png'),
    ICON_CLASS_SCHEDULES: r2IconUrl('icon-class-schedules.png'),
    ICON_ERROR_REPORTS: r2IconUrl('icon-error-reports.png'),
    ICON_FINANCE: r2IconUrl('icon-finance.png'),
    ICON_PROFILE: r2IconUrl('icon-profile.png'),
    ICON_TOPPERS: r2IconUrl('icon-toppers-leaderboard.png'),
    ICON_BATCHES: r2IconUrl('icon-batches.png'),
    ICON_ATTENDANCE: r2IconUrl('icon-attendance.png'),
    ICON_MONTHLY_TESTS: r2IconUrl('icon-monthly-tests.png'),
    ICON_STUDY_FILES: r2IconUrl('icon-study-files.png'),
    ICON_SHARE: r2IconUrl('icon-share.png'),
    ICON_OFFLINE_BOARD: r2IconUrl('icon-offline-board.png'),
    ICON_ONLINE_BOARD: r2IconUrl('icon-online-board.png'),
    ICON_ANNOUNCEMENTS: r2IconUrl('icon-announcements.png'),
    ICON_LOGOUT: r2IconUrl('icon-logout.png'),
    ICON_CART: r2IconUrl('icon-cart.png'),
    ICON_DISCUSSIONS: r2IconUrl('icon-discussions.png'),
    ICON_PRINT: r2IconUrl('icon-print.png'),
    ICON_PURCHASES: r2IconUrl('icon-purchases.png'),
    ICON_VAULT: r2IconUrl('icon-vault.png'),
    ICON_INFO_ABOUT: r2IconUrl('info-about.png'),
    ICON_INFO_CHANNELS: r2IconUrl('info-channels.png'),
    ICON_INFO_CONTACT: r2IconUrl('info-contact.png'),
    ICON_INFO_DISCLAIMER: r2IconUrl('info-disclaimer.png'),
    ICON_INFO_EXAM_RULES: r2IconUrl('info-exam-rules.png'),
    ICON_INFO_FEES: r2IconUrl('info-fees.png'),
    ICON_INFO_PRIVACY: r2IconUrl('info-privacy.png'),
    ICON_INFO_REFUNDS: r2IconUrl('info-refunds.png'),

    /* Podium & Special Faculty Star Direct URLs */
    PODIUM_RANK_1: r2BadgeUrl('podium-rank-1.png'),
    PODIUM_RANK_2: r2BadgeUrl('podium-rank-2.png'),
    PODIUM_RANK_3: r2BadgeUrl('podium-rank-3.png'),
    BADGE_FACULTY_STAR: r2BadgeUrl('badge-faculty-star.png'),

    /* Faculty Photos & Media */
    PHOTO_ADMIN: r2AdminPhotoUrl('admin.webp'),
    PHOTO_ACADEMIC_HEAD: r2AdminPhotoUrl('academic_head.webp'),
    ESTORE_DEFAULT_IMG: r2IconUrl('estore-default.png'),
    YT_BANNER: r2Url('gpn/gpn-yt.jpg'),

    /* Worker & Storage Endpoints */
    FILES_BASE: 'https://files.guidedpathnoida.in/',
    DOWNLOAD_BASE: 'https://download.guidedpathnoida.in/',
    SECURE_DL_BASE: 'https://secure-dl.guidedpathnoida.in',
    COMMENTS_API_BASE: 'https://comments.guidedpathnoida.in'
  };

  /* ==========================================================================
   * 04. OFFICIAL CHANNELS, FACULTY PROFILES, CLASSES, WIDGETS & STORAGE KEYS
   * ========================================================================== */
  var OFFICIAL_CHANNELS = [
    { Label: 'YouTube — GPNPathshala', Platform: 'YouTube', URL: 'https://youtube.com/@GPNPathshala', Icon_Type: 'youtube', Icon_URL: r2SocialUrl('youtube.png') },
    { Label: 'WhatsApp Helpdesk', Platform: 'WhatsApp Direct Chat', URL: 'https://wa.me/guidedpathnoida', Icon_Type: 'whatsapp', Icon_URL: r2SocialUrl('whatsapp.png') },
    { Label: 'WhatsApp Official Channel', Platform: 'Study Alerts & Notices', URL: 'https://whatsapp.com/channel/0029VbC8KYkJ3jv2lSWsM434', Icon_Type: 'whatsapp-channel', Icon_URL: r2SocialUrl('whatsapp-channel.png') },
    { Label: 'WhatsApp Course & Fee Catalogue', Platform: 'Offline Batches & Plans', URL: 'https://wa.me/c/919599411511', Icon_Type: 'whatsapp-catalogue', Icon_URL: r2SocialUrl('whatsapp.png') },
    { Label: 'Instagram Page', Platform: 'Instagram', URL: 'https://www.instagram.com/GuidedPathNoida/', Icon_Type: 'instagram', Icon_URL: r2SocialUrl('instagram.png') },
    { Label: 'Instagram DM', Platform: 'Direct Message', URL: 'https://ig.me/m/GuidedPathNoida', Icon_Type: 'instagram-dm', Icon_URL: r2SocialUrl('instagram-messenger.png') },
    { Label: 'Facebook Page', Platform: 'Facebook', URL: 'https://www.facebook.com/GuidedPathNoida', Icon_Type: 'facebook', Icon_URL: r2SocialUrl('facebook.png') },
    { Label: 'Facebook Group', Platform: 'Student Community', URL: 'https://www.facebook.com/share/g/1DtRC5rRKk/', Icon_Type: 'facebook-group', Icon_URL: r2SocialUrl('facebook-group.png') },
    { Label: 'Facebook Messenger', Platform: 'Messenger Chat', URL: 'https://m.me/GuidedPathNoida', Icon_Type: 'messenger', Icon_URL: r2SocialUrl('facebook-messenger.png') },
    { Label: 'Threads', Platform: '@guidedpathnoida', URL: 'https://www.threads.com/@guidedpathnoida', Icon_Type: 'threads', Icon_URL: r2SocialUrl('threads.png') },
    { Label: 'X (Twitter)', Platform: '@GuidedPathNoida', URL: 'https://x.com/GuidedPathNoida', Icon_Type: 'x', Icon_URL: r2SocialUrl('x.png') },
    { Label: 'Pinterest', Platform: 'Study Visuals', URL: 'https://www.pinterest.com/guidedpathnoida', Icon_Type: 'pinterest', Icon_URL: r2SocialUrl('pinterest.png') },
    { Label: 'Google Business Profile', Platform: 'Official Profile', URL: 'https://share.google/C3RqTNRv2CsBG7jLc', Icon_Type: 'google-business', Icon_URL: r2SocialUrl('google-business-profile.png') },
    { Label: 'Read Google Reviews', Platform: 'Parent Feedback', URL: 'https://maps.app.goo.gl/nMpWsMqiAxBPkzoH8', Icon_Type: 'google-reviews', Icon_URL: r2SocialUrl('google-reviews.png') },
    { Label: 'Write a Google Review', Platform: 'Rate Guided Path Noida', URL: 'https://g.page/r/CbA8pKQuca8nEAE/review', Icon_Type: 'google-reviews', Icon_URL: r2SocialUrl('google-reviews.png') },
    { Label: 'Google Maps Directions', Platform: 'Sector 62, Noida', URL: 'https://www.google.com/maps/dir/?api=1&destination=28.6195391,77.3673361', Icon_Type: 'google-maps', Icon_URL: r2SocialUrl('google-maps.png') }
  ];

  var FACULTY_PROFILES = {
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

  /* Locked Nursery–Class 12 Global Dropdown Standard */
  var CLASSES = [
    'Nursery', 'LKG', 'UKG',
    'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
    'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
    'Class 11', 'Class 12'
  ];

  var WIDGET_PAGES = [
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
  var WIDGET_ZONES = ['TOP', 'MIDDLE', 'BOTTOM'];

  var POLICY_MAP = {
    courses: { label: 'Courses & Fees', labelHi: 'कोर्स और फीस', hash: 'digital/#courses', file: 'digital/courses.html' },
    fees: { label: 'Fee Payment Guide', labelHi: 'फीस भुगतान गाइड', hash: 'digital/#fees', file: 'digital/fees.html' },
    refunds: { label: 'Refund Policy', labelHi: 'रिफंड नीति', hash: 'digital/#refunds', file: 'digital/refunds.html' },
    'exam-rules': { label: 'Online Exam Rules', labelHi: 'ऑनलाइन परीक्षा नियम', hash: 'digital/#exam-rules', file: 'digital/exam-rules.html' },
    privacy: { label: 'Privacy Policy', labelHi: 'गोपनीयता नीति', hash: 'digital/#privacy', file: 'digital/privacy.html' },
    disclaimer: { label: 'Disclaimer', labelHi: 'अस्वीकरण', hash: 'digital/#disclaimer', file: 'digital/disclaimer.html' },
    about: { label: 'About GPN', labelHi: 'हमारे बारे में', hash: 'digital/#about', file: 'digital/about.html' },
    contact: { label: 'Contact Us', labelHi: 'संपर्क करें', hash: 'digital/#contact', file: 'digital/contact.html' },
    locate: { label: 'Locate Us', labelHi: 'लोकेशन', hash: 'digital/#locate', file: 'digital/locate.html' },
    'online-channels': { label: 'Online Channels', labelHi: 'ऑनलाइन चैनल', hash: 'digital/#online-channels', file: 'digital/online-presence.html' },
    'online-presence': { label: 'Online Channels', labelHi: 'ऑनलाइन चैनल', hash: 'digital/#online-channels', file: 'digital/online-presence.html' }
  };

  var STORAGE_KEYS = {
    SES_TOKEN_KEY: 'gpn_session_token',
    SES_USER_KEY: 'gpn_session_user',
    SES_CHILD_KEY: 'gpn_active_child_id',
    LANG_KEY: 'gpn_lang',
    BUNDLE_CACHE_KEY: 'gpn_public_bundle_v6',
    IOS_INSTALL_TAPPED_KEY: 'gpn_ios_install_tapped',
    PUSH_DISMISSED_KEY: 'gpn_push_prompt_dismissed'
  };

  var MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* Inline Password Toggle SVGs */
  var SVG_EYE_OPEN = '<svg class="gpn-svg-ico gpn-svg-ico-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  var SVG_EYE_OFF = '<svg class="gpn-svg-ico gpn-svg-ico-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

  /* ==========================================================================
   * 05. VECTOR SVG FALLBACK METADATA (Fallback ONLY if Custom R2 PNG Missing)
   * ========================================================================== */
  var SVG_META = {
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
    'icon-cart': { bg: '#B45309', fg: '#FEF08A', label: 'CRT' },
    'icon-discussions': { bg: '#0E4A6F', fg: '#67E8F9', label: 'Q&A' },
    'icon-print': { bg: '#1E3A5F', fg: '#BAE6FD', label: 'PDF' },
    'icon-purchases': { bg: '#065F46', fg: '#FDE047', label: 'ORD' },
    'icon-vault': { bg: '#1E3A5F', fg: '#FBBF24', label: 'VLT' },

    /* 16 Gaming Achievement & Podium Badge Fallbacks */
    'badge-rare-consistent': { bg: '#0369A1', fg: '#38BDF8', label: 'UNS' },
    'badge-rare-streak10': { bg: '#0369A1', fg: '#38BDF8', label: 'JDI' },
    'badge-rare-comeback': { bg: '#0369A1', fg: '#38BDF8', label: 'BCK' },
    'badge-rare-notes': { bg: '#0369A1', fg: '#38BDF8', label: 'BLT' },
    'badge-mythic-streak2': { bg: '#991B1B', fg: '#FCA5A5', label: 'UST' },
    'badge-mythic-udaan': { bg: '#991B1B', fg: '#FCA5A5', label: 'RKT' },
    'badge-mythic-warrior5': { bg: '#991B1B', fg: '#FCA5A5', label: 'FLS' },
    'badge-mythic-senior': { bg: '#991B1B', fg: '#FCA5A5', label: 'BRO' },
    'badge-legend-hattrick': { bg: '#92400E', fg: '#FACC15', label: 'DOM' },
    'badge-legend-major': { bg: '#92400E', fg: '#FACC15', label: 'ACE' },
    'badge-legend-centurion': { bg: '#92400E', fg: '#FACC15', label: 'INV' },
    'badge-legend-veteran': { bg: '#92400E', fg: '#FACC15', label: 'VET' },
    'badge-faculty-star': { bg: '#065F46', fg: '#34D399', label: '★' },
    'podium-rank-1': { bg: '#92400E', fg: '#FDE047', label: '#1' },
    'podium-rank-2': { bg: '#334155', fg: '#F8FAFC', label: '#2' },
    'podium-rank-3': { bg: '#7C2D12', fg: '#FDBA74', label: '#3' },

    /* Topbar & Info Navigation Fallbacks */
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

    /* Social Channels */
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

  /* ==========================================================================
   * 06. PLAIN-ENGLISH ENUM LABEL MAP (Zero Raw Underscores in Visible UI)
   * ========================================================================== */
  var HUMAN_LABEL_MAP = {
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
    STANDARD: 'Standard Batch',
    PREMIUM: 'Premium Batch',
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

  /* ==========================================================================
   * 07. DECLARATIVE ASSET, R2 VERSION NORMALIZER & LINK HYDRATOR
   * Automatically upgrades ALL assets.guidedpathnoida.in <img> tags across
   * root HTML shells, digital/*.html subpages, and pages.json to ?v=R2_ICON_VER
   * so one bump in assets/gpn-manifest.js busts every Cloudflare R2 image.
   * ========================================================================== */
  function resolveIconToken(token) {
    var key = String(token || '').trim();
    if (!key) return '';
    if (URLS[key]) return URLS[key];
    var upper = key.toUpperCase();
    if (URLS[upper]) return URLS[upper];
    if (URLS['ICON_' + upper]) return URLS['ICON_' + upper];
    if (URLS['NAV_' + upper]) return URLS['NAV_' + upper];
    if (/^https?:\/\//i.test(key)) return r2Url(key);
    if (/\.(png|jpg|jpeg|webp|svg|gif)$/i.test(key)) return r2IconUrl(key);
    return r2IconUrl(key + '.png');
  }

  function syncR2Images(root) {
    var scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    if (!scope || typeof scope.querySelectorAll !== 'function') return;

    scope.querySelectorAll('img[src]').forEach(function (img) {
      var rawSrc = String(img.getAttribute('src') || '').trim();
      if (!rawSrc || rawSrc.indexOf('assets.guidedpathnoida.in') < 0) return;
      var nextSrc = r2Url(rawSrc);
      if (nextSrc && rawSrc !== nextSrc) {
        img.setAttribute('src', nextSrc);
      }
    });
  }

  function hydrateAssets(root) {
    var scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    if (!scope || typeof scope.querySelectorAll !== 'function') return;

    scope.querySelectorAll('[data-gpn-icon]').forEach(function (el) {
      var url = resolveIconToken(el.getAttribute('data-gpn-icon'));
      if (!url) return;
      if (el.tagName === 'IMG') {
        if (el.getAttribute('src') !== url) el.setAttribute('src', url);
      } else {
        el.style.backgroundImage = 'url("' + url.replace(/"/g, '%22') + '")';
      }
    });

    scope.querySelectorAll('[data-gpn-badge]').forEach(function (el) {
      var raw = String(el.getAttribute('data-gpn-badge') || '').trim();
      if (!raw) return;
      var url = URLS[raw] || URLS[raw.toUpperCase()] || r2BadgeUrl(raw);
      if (el.tagName === 'IMG' && url && el.getAttribute('src') !== url) el.setAttribute('src', url);
    });

    scope.querySelectorAll('[data-gpn-social]').forEach(function (el) {
      var raw = String(el.getAttribute('data-gpn-social') || '').trim();
      if (!raw) return;
      var url = r2SocialUrl(raw);
      if (el.tagName === 'IMG' && url && el.getAttribute('src') !== url) el.setAttribute('src', url);
    });

    scope.querySelectorAll('[data-gpn-topbar]').forEach(function (el) {
      var raw = String(el.getAttribute('data-gpn-topbar') || '').trim();
      if (!raw) return;
      var url = URLS[raw] || r2TopbarUrl(raw);
      if (el.tagName === 'IMG' && url && el.getAttribute('src') !== url) el.setAttribute('src', url);
    });

    scope.querySelectorAll('[data-gpn-asset]').forEach(function (el) {
      var raw = String(el.getAttribute('data-gpn-asset') || '').trim();
      if (!raw) return;
      var url = resolveAsset(raw);
      if (el.tagName === 'IMG') el.setAttribute('src', url);
      else if (el.tagName === 'A' || el.tagName === 'LINK') el.setAttribute('href', url);
    });

    scope.querySelectorAll('[data-gpn-url]').forEach(function (el) {
      var raw = String(el.getAttribute('data-gpn-url') || '').trim();
      if (!raw) return;
      var href = URLS[raw] || URLS[raw.toUpperCase()] || resolvePage(raw);
      if (href && (el.tagName === 'A' || el.tagName === 'AREA')) {
        el.setAttribute('href', href);
      }
    });

    /* Normalize every remaining hardcoded R2 <img> (digital/*.html, pages.json, etc.) */
    syncR2Images(scope);

    var liveGetOh = (global.GPN_UI_UTILS && typeof global.GPN_UI_UTILS.getOfficeHours === 'function')
      ? global.GPN_UI_UTILS.getOfficeHours
      : null;

    scope.querySelectorAll('[data-gpn-office-hours]').forEach(function (el) {
      var lang = el.getAttribute('data-gpn-office-hours') === 'hi' ? 'hi' : 'en';
      el.textContent = liveGetOh ? liveGetOh(lang) : (lang === 'hi' ? OFFICE_HOURS_HI : OFFICE_HOURS);
    });

    scope.querySelectorAll('[data-gpn-version]').forEach(function (el) {
      el.textContent = 'v' + VERSION;
    });
  }

  /* Auto-normalize any static R2 <img> tags present in the initial HTML shell */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function onSyncR2() {
      document.removeEventListener('DOMContentLoaded', onSyncR2);
      syncR2Images(document);
    });
  } else {
    syncR2Images(document);
  }

  /* ==========================================================================
   * 08. EXPORT GPN_URLS & POPULATE BACKWARDS-COMPATIBLE GPN_REGISTRY
   * ========================================================================== */
  var exportsObj = {
    VERSION: VERSION,
    R2_ICON_VER: R2_ICON_VER,
    API_ORIGIN: API_ORIGIN,
    API_URL: API_URL,
    R2_ASSET_ORIGIN: R2_ASSET_ORIGIN,
    OFFICE_HOURS: OFFICE_HOURS,
    OFFICE_HOURS_HI: OFFICE_HOURS_HI,
    r2Url: r2Url,
    r2IconUrl: r2IconUrl,
    r2TopbarUrl: r2TopbarUrl,
    r2BadgeUrl: r2BadgeUrl,
    r2SocialUrl: r2SocialUrl,
    r2AdminPhotoUrl: r2AdminPhotoUrl,
    isInSubfolder: isInSubfolder,
    resolveAsset: resolveAsset,
    resolvePage: resolvePage,
    isEmbedMode: isEmbedMode,
    isHomePage: isHomePage,
    homeHref: homeHref,
    syncR2Images: syncR2Images,
    hydrateAssets: hydrateAssets,
    URLS: URLS,
    OFFICIAL_CHANNELS: OFFICIAL_CHANNELS,
    FACULTY_PROFILES: FACULTY_PROFILES,
    CLASSES: CLASSES,
    WIDGET_PAGES: WIDGET_PAGES,
    WIDGET_ZONES: WIDGET_ZONES,
    POLICY_MAP: POLICY_MAP,
    STORAGE_KEYS: STORAGE_KEYS,
    MONTHS_SHORT: MONTHS_SHORT,
    SVG_EYE_OPEN: SVG_EYE_OPEN,
    SVG_EYE_OFF: SVG_EYE_OFF,
    SVG_META: SVG_META,
    HUMAN_LABEL_MAP: HUMAN_LABEL_MAP
  };

  global.GPN_URLS = exportsObj;
  global.GPN_REGISTRY = Object.assign(global.GPN_REGISTRY || {}, exportsObj);
})(window);
