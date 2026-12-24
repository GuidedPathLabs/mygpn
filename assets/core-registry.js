/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.19)
 * File: gpn-hub/assets/core-registry.js
 * Role: File 1 of 4 Static Core Split — Central Registry, R2_ICON_VER,
 *       r2Url() Helper, Complete 16 GPN Gaming Achievement Badges Master
 *       Registry, URLS, OFFICIAL_CHANNELS, FACULTY_PROFILES, CLASSES,
 *       SVG_META, HUMAN_LABEL_MAP & Policy/Storage Constants.
 * Exposes: window.GPN_REGISTRY
 * ============================================================================ */

(function (global) {
  'use strict';

  /* ==========================================================================
   * 01. VERSION, LIVE CONTABO VPS ORIGIN & CENTRAL R2 CACHE-BUST REGISTRY
   * ========================================================================== */
  const VERSION = '2026.5.19';
  const R2_ICON_VER = '2026.5.19';

  const API_ORIGIN = 'https://api.guidedpathnoida.in';
  const API_URL = API_ORIGIN + '/api';
  const R2_ASSET_ORIGIN = 'https://assets.guidedpathnoida.in';

  /**
   * Appends or normalizes ?v=${R2_ICON_VER} on any Cloudflare R2 asset path/URL.
   * Accepts either a full https://assets.guidedpathnoida.in/... URL or a
   * relative R2 object path (e.g. 'gpn/gpn-big-merge/student-portal.png').
   */
  function r2Url(pathOrUrl, verOverride) {
    const raw = String(pathOrUrl || '').trim();
    if (!raw) return '';
    if (/^(data:|blob:)/i.test(raw)) return raw;

    const ver = String(verOverride || R2_ICON_VER).trim();
    let full = raw;
    if (!/^https?:\/\//i.test(full)) {
      full = R2_ASSET_ORIGIN + '/' + full.replace(/^\/+/, '');
    }

    const hashIdx = full.indexOf('#');
    const hash = hashIdx >= 0 ? full.slice(hashIdx) : '';
    const noHash = hashIdx >= 0 ? full.slice(0, hashIdx) : full;

    const qIdx = noHash.indexOf('?');
    const base = qIdx >= 0 ? noHash.slice(0, qIdx) : noHash;
    const qsRaw = qIdx >= 0 ? noHash.slice(qIdx + 1) : '';

    const params = qsRaw
      ? qsRaw.split('&').filter((pair) => pair && !/^v=/i.test(pair))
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
   * 02. PRODUCTION URLS & R2 ICON REGISTRY (ALL R2 ICONS VERSIONED VIA r2Url)
   *     Branding Separation Guardrail:
   *     - hub-emblem.png (text-free emblem) -> PWA icons, topbar crests, drawer
   *     - gpn-logo1.jpg (original full logo) -> website & printed A4 documents
   * ========================================================================== */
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

    /* Strict Branding Separation */
    LOGO: 'https://my.guidedpathnoida.in/assets/icons/hub-emblem.png',
    HUB_EMBLEM: 'assets/icons/hub-emblem.png',
    INSTITUTE_LOGO: 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg',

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
   * 03. COMPLETE 16 GPN GAMING ACHIEVEMENT BADGES MASTER REGISTRY
   *     Source: 40B_GPN_16_Gaming_Achievement_Badges_Master_Reference.md
   *     All titles, filenames, animal totems, Hindi/English taglines, meanings,
   *     core qualities, messages, tiers & philosophy preserved verbatim.
   * ========================================================================== */
  const BADGE_TIERS = {
    RARE: {
      tier: 'RARE',
      title: 'Rare Badges — Electric Blue',
      shortLabel: 'Rare',
      colorName: 'Electric Blue',
      accent: '#38BDF8',
      border: 'rgba(56, 189, 248, 0.55)',
      glow: 'rgba(14, 165, 233, 0.28)',
      bg: 'rgba(14, 165, 233, 0.14)',
      couponEligible: false,
      isStudentAchievement: true,
      order: 1
    },
    MYTHIC: {
      tier: 'MYTHIC',
      title: 'Mythic Badges — Crimson Red',
      shortLabel: 'Mythic',
      colorName: 'Crimson Red',
      accent: '#F87171',
      border: 'rgba(239, 68, 68, 0.58)',
      glow: 'rgba(220, 38, 38, 0.30)',
      bg: 'rgba(220, 38, 38, 0.15)',
      couponEligible: false,
      isStudentAchievement: true,
      order: 2
    },
    LEGENDARY: {
      tier: 'LEGENDARY',
      title: 'Legendary Badges — Royal Gold',
      shortLabel: 'Legendary',
      colorName: 'Royal Gold',
      accent: '#FACC15',
      border: 'rgba(250, 204, 21, 0.62)',
      glow: 'rgba(234, 179, 8, 0.32)',
      bg: 'rgba(234, 179, 8, 0.15)',
      couponEligible: true,
      isStudentAchievement: true,
      order: 3
    },
    SPECIAL: {
      tier: 'SPECIAL',
      title: 'Special Badge — Emerald Green',
      shortLabel: 'Special',
      colorName: 'Emerald Green',
      accent: '#34D399',
      border: 'rgba(16, 185, 129, 0.60)',
      glow: 'rgba(5, 150, 105, 0.30)',
      bg: 'rgba(5, 150, 105, 0.16)',
      couponEligible: false,
      isStudentAchievement: false,
      note: 'This badge has a separate emerald-green identity and is distinct from the student achievement tiers.',
      order: 4
    },
    PODIUM: {
      tier: 'PODIUM',
      title: 'Podium Rank Badges',
      shortLabel: 'Podium',
      colorName: 'Gold / Silver / Bronze',
      accent: '#FBBF24',
      border: 'rgba(251, 191, 36, 0.55)',
      glow: 'rgba(251, 191, 36, 0.25)',
      bg: 'rgba(251, 191, 36, 0.12)',
      couponEligible: false,
      isStudentAchievement: false,
      note: 'These are leaderboard position indicators, not achievement-tier badges. They represent a student\'s ranking in the leaderboard.',
      order: 5
    }
  };

  const BADGE_PHILOSOPHY = {
    heading: 'GPN BADGE PHILOSOPHY',
    intro: 'Every badge represents an achievement, a habit, a quality or a milestone. Badges recognise students not just for academic performance, but also for consistency, determination, discipline, teamwork and improvement.',
    lead: 'At Guided Path Noida, achievement is not measured by marks alone. We recognise:',
    pillars: [
      'Consistency over time.',
      'Determination during difficult periods.',
      'The courage to make a comeback.',
      'Regular study habits.',
      'Academic progress and preparation.',
      'Accuracy and excellence.',
      'Teamwork and mutual support.',
      'Long-term dedication.'
    ],
    closing: 'Every badge tells a story of effort, growth and achievement.'
  };

  const BADGES_MASTER = [
    /* --- 1. RARE BADGES — ELECTRIC BLUE (1–4) --- */
    {
      num: 1,
      badge_key: 'RARE_CONSISTENT',
      aliases: ['RARE_CONSISTENT', 'CONSISTENT_LEARNER', 'CONSISTENT', 'UNSHAKABLE', 'badge-rare-consistent'],
      tier: 'RARE',
      tierColor: 'Electric Blue',
      title: 'UNSHAKABLE — अटल',
      shortTitle: 'UNSHAKABLE',
      filename: 'badge-rare-consistent.png',
      iconUrl: r2BadgeUrl('badge-rare-consistent.png'),
      animal: 'Eagle',
      tagline: 'I will be there.',
      meaning: 'Awarded to students who demonstrate consistency and reliability. This badge celebrates students who keep showing up, remain committed to their learning and maintain their academic efforts over time.',
      coreQuality: 'CONSISTENCY',
      message: 'You can count on me. I never give up on my commitment.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 2,
      badge_key: 'RARE_STREAK10',
      aliases: ['RARE_STREAK10', 'STREAK_10', 'ATTENDANCE_STREAK_10', 'STREAK10', 'JUST_DO_IT', 'badge-rare-streak10'],
      tier: 'RARE',
      tierColor: 'Electric Blue',
      title: 'JUST DO IT',
      shortTitle: 'JUST DO IT',
      filename: 'badge-rare-streak10.png',
      iconUrl: r2BadgeUrl('badge-rare-streak10.png'),
      animal: 'Ant',
      tagline: 'आँधी आए या तूफ़ान',
      meaning: 'Recognises students who demonstrate determination and maintain their study streak even when faced with difficulties or distractions.',
      coreQuality: 'DETERMINATION',
      message: 'No excuses. No stopping. Keep moving forward.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 3,
      badge_key: 'RARE_COMEBACK',
      aliases: ['RARE_COMEBACK', 'COMEBACK_KID', 'COMEBACK', 'I_AM_BACK', 'badge-rare-comeback'],
      tier: 'RARE',
      tierColor: 'Electric Blue',
      title: 'I AM BACK',
      shortTitle: 'I AM BACK',
      filename: 'badge-rare-comeback.png',
      iconUrl: r2BadgeUrl('badge-rare-comeback.png'),
      animal: 'Honey Badger',
      tagline: 'पिक्चर अभी बाकी है मेरे दोस्त।',
      meaning: 'Recognises students who make a comeback after a break, setback, poor performance or period of inactivity.',
      coreQuality: 'RESILIENCE',
      message: 'A setback is not the end. Your comeback matters.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 4,
      badge_key: 'RARE_NOTES',
      aliases: ['RARE_NOTES', 'NOTES_CHAMPION', 'NOTES', 'STUDY_NOTES', 'LIGHTNING_BOLT', 'badge-rare-notes'],
      tier: 'RARE',
      tierColor: 'Electric Blue',
      title: 'LIGHTNING BOLT',
      shortTitle: 'LIGHTNING BOLT',
      filename: 'badge-rare-notes.png',
      iconUrl: r2BadgeUrl('badge-rare-notes.png'),
      animal: 'Wolf',
      tagline: 'पढ़ाई रुकने न पाए',
      meaning: 'Recognises students who actively maintain their study notes and learning resources, showing responsibility towards regular study and revision.',
      coreQuality: 'STUDY DISCIPLINE',
      message: 'Keep your learning organised and your preparation moving.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: false
    },

    /* --- 2. MYTHIC BADGES — CRIMSON RED (5–8) --- */
    {
      num: 5,
      badge_key: 'MYTHIC_STREAK2',
      aliases: ['MYTHIC_STREAK2', 'STREAK_2', 'STREAK2', 'TOP_STREAK', 'UNSTOPPABLE', 'badge-mythic-streak2'],
      tier: 'MYTHIC',
      tierColor: 'Crimson Red',
      title: 'UNSTOPPABLE',
      shortTitle: 'UNSTOPPABLE',
      filename: 'badge-mythic-streak2.png',
      iconUrl: r2BadgeUrl('badge-mythic-streak2.png'),
      animal: 'Bull',
      tagline: 'दम है तो रोक लो',
      meaning: 'Recognises exceptional persistence and determination. Awarded to students who demonstrate an outstanding ability to continue working towards their goals without giving up.',
      coreQuality: 'PERSEVERANCE',
      message: 'Challenges cannot stop a determined learner.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 6,
      badge_key: 'MYTHIC_UDAAN',
      aliases: ['MYTHIC_UDAAN', 'UDAAN', 'MOST_IMPROVED', 'ROCKET', 'badge-mythic-udaan'],
      tier: 'MYTHIC',
      tierColor: 'Crimson Red',
      title: 'ROCKET',
      shortTitle: 'ROCKET',
      filename: 'badge-mythic-udaan.png',
      iconUrl: r2BadgeUrl('badge-mythic-udaan.png'),
      animal: 'Hawk',
      tagline: 'सोचना नहीं, बस चलते रहना',
      meaning: 'Recognises students who demonstrate remarkable progress, momentum and a willingness to move ahead with their preparation.',
      coreQuality: 'GROWTH',
      message: 'Keep progressing. Your next achievement is waiting.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 7,
      badge_key: 'MYTHIC_WARRIOR5',
      aliases: ['MYTHIC_WARRIOR5', 'WARRIOR_5', 'WARRIOR5', 'TEST_WARRIOR', 'FEARLESS', 'badge-mythic-warrior5'],
      tier: 'MYTHIC',
      tierColor: 'Crimson Red',
      title: 'FEARLESS',
      shortTitle: 'FEARLESS',
      filename: 'badge-mythic-warrior5.png',
      iconUrl: r2BadgeUrl('badge-mythic-warrior5.png'),
      animal: 'Wolf',
      tagline: 'हर टेस्ट के लिए तैयार',
      meaning: 'Recognises students who remain prepared and confident when facing tests, assessments and academic challenges.',
      coreQuality: 'PREPAREDNESS',
      message: 'Face every test with confidence and preparation.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 8,
      badge_key: 'MYTHIC_SENIOR',
      aliases: ['MYTHIC_SENIOR', 'SENIOR', 'SENIOR_MENTOR', 'BROTHERHOOD', 'badge-mythic-senior'],
      tier: 'MYTHIC',
      tierColor: 'Crimson Red',
      title: 'BROTHERHOOD',
      shortTitle: 'BROTHERHOOD',
      filename: 'badge-mythic-senior.png',
      iconUrl: r2BadgeUrl('badge-mythic-senior.png'),
      animal: 'Wolf Pack',
      tagline: 'साथ साथ आगे बढ़ें',
      meaning: 'Celebrates teamwork, mutual support and a positive learning environment. Recognises students who encourage their peers, cooperate and help others progress.',
      coreQuality: 'TEAMWORK',
      message: 'We grow stronger when we grow together.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: false
    },

    /* --- 3. LEGENDARY BADGES — ROYAL GOLD (9–12, SUPER-RARE COUPON ELIGIBLE) --- */
    {
      num: 9,
      badge_key: 'LEGEND_HATTRICK',
      aliases: ['LEGEND_HATTRICK', 'RANK1_HATTRICK', 'RANK_1_HATTRICK', 'HATTRICK', 'DOMINATOR', 'badge-legend-hattrick'],
      tier: 'LEGENDARY',
      tierColor: 'Royal Gold',
      title: 'DOMINATOR',
      shortTitle: 'DOMINATOR',
      filename: 'badge-legend-hattrick.png',
      iconUrl: r2BadgeUrl('badge-legend-hattrick.png'),
      animal: 'Lion',
      tagline: 'अरे यार, तारों के पार',
      meaning: 'Recognises exceptional academic dominance and outstanding performance across achievement milestones.',
      coreQuality: 'EXCELLENCE',
      message: 'Aim higher. Perform better. Set new standards.',
      couponEligible: true,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 10,
      badge_key: 'LEGEND_MAJOR',
      aliases: ['LEGEND_MAJOR', 'MAJOR_TOPPER', 'MAJOR_CHAMPION', 'MAJOR', 'ACE', 'badge-legend-major'],
      tier: 'LEGENDARY',
      tierColor: 'Royal Gold',
      title: 'ACE',
      shortTitle: 'ACE',
      filename: 'badge-legend-major.png',
      iconUrl: r2BadgeUrl('badge-legend-major.png'),
      animal: 'Golden Unicorn',
      tagline: 'पूरा महीना, अच्छे से तैयार',
      meaning: 'Recognises students who maintain excellent preparation and academic discipline throughout an entire month.',
      coreQuality: 'MONTHLY EXCELLENCE',
      message: 'Great preparation is built through daily effort.',
      couponEligible: true,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 11,
      badge_key: 'LEGEND_CENTURION',
      aliases: ['LEGEND_CENTURION', 'CENTURION', 'PERFECT_100', 'INVINCIBLE', 'badge-legend-centurion'],
      tier: 'LEGENDARY',
      tierColor: 'Royal Gold',
      title: 'INVINCIBLE',
      shortTitle: 'INVINCIBLE',
      filename: 'badge-legend-centurion.png',
      iconUrl: r2BadgeUrl('badge-legend-centurion.png'),
      animal: 'Dragon',
      tagline: 'कोई गलती नहीं',
      meaning: 'Recognises an exceptional record of accuracy and precision in academic work and assessments.',
      coreQuality: 'ACCURACY',
      message: 'Precision is the mark of mastery.',
      couponEligible: true,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 12,
      badge_key: 'LEGEND_VETERAN',
      aliases: ['LEGEND_VETERAN', 'VETERAN', 'GPN_VETERAN', 'badge-legend-veteran'],
      tier: 'LEGENDARY',
      tierColor: 'Royal Gold',
      title: 'VETERAN',
      shortTitle: 'VETERAN',
      filename: 'badge-legend-veteran.png',
      iconUrl: r2BadgeUrl('badge-legend-veteran.png'),
      animal: 'Elephant',
      tagline: 'हमेशा साथ-साथ, अंत तक।',
      meaning: 'Celebrates long-term commitment, loyalty and sustained association with the Guided Path Noida learning community.',
      coreQuality: 'LONG-TERM COMMITMENT',
      message: 'True dedication stands the test of time.',
      couponEligible: true,
      isPodium: false,
      isFacultySpecial: false
    },

    /* --- 4. SPECIAL BADGE — EMERALD GREEN (13) --- */
    {
      num: 13,
      badge_key: 'FACULTY_STAR',
      aliases: ['FACULTY_STAR', 'SPECIAL_FACULTY_STAR', 'FACULTY_PICK', 'badge-faculty-star'],
      tier: 'SPECIAL',
      tierColor: 'Emerald Green',
      title: 'FACULTY STAR',
      shortTitle: 'FACULTY STAR',
      filename: 'badge-faculty-star.png',
      iconUrl: r2BadgeUrl('badge-faculty-star.png'),
      animal: 'Five-pointed Emerald Star',
      subject: 'Five-pointed Emerald Star',
      tagline: '',
      taglineNote: 'Not applicable.',
      meaning: 'A special recognition badge reserved for faculty members who demonstrate teaching excellence, dedication, responsibility and a positive contribution to the academic community.',
      coreQuality: 'FACULTY EXCELLENCE',
      message: 'Inspiring minds. Building futures.',
      identityNote: 'This badge has a separate emerald-green identity and is distinct from the student achievement tiers.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: true
    },

    /* --- 5. PODIUM RANK BADGES (14–16) --- */
    {
      num: 14,
      badge_key: 'PODIUM_RANK_1',
      aliases: ['PODIUM_RANK_1', 'RANK_1', 'PODIUM_1', 'FIRST_PLACE', 'podium-rank-1'],
      tier: 'PODIUM',
      tierColor: 'Gold',
      rank: 1,
      title: 'FIRST PLACE — GOLD',
      shortTitle: 'FIRST PLACE',
      filename: 'podium-rank-1.png',
      iconUrl: r2BadgeUrl('podium-rank-1.png'),
      animal: '',
      tagline: '',
      meaning: 'Awarded to the student occupying Rank 1 on the leaderboard for the relevant ranking period.',
      coreQuality: 'TOP RANK',
      message: 'The number one performer.',
      couponEligible: false,
      isPodium: true,
      isFacultySpecial: false
    },
    {
      num: 15,
      badge_key: 'PODIUM_RANK_2',
      aliases: ['PODIUM_RANK_2', 'RANK_2', 'PODIUM_2', 'SECOND_PLACE', 'podium-rank-2'],
      tier: 'PODIUM',
      tierColor: 'Silver',
      rank: 2,
      title: 'SECOND PLACE — SILVER',
      shortTitle: 'SECOND PLACE',
      filename: 'podium-rank-2.png',
      iconUrl: r2BadgeUrl('podium-rank-2.png'),
      animal: '',
      tagline: '',
      meaning: 'Awarded to the student occupying Rank 2 on the leaderboard for the relevant ranking period.',
      coreQuality: 'SECOND RANK',
      message: 'An outstanding achievement.',
      couponEligible: false,
      isPodium: true,
      isFacultySpecial: false
    },
    {
      num: 16,
      badge_key: 'PODIUM_RANK_3',
      aliases: ['PODIUM_RANK_3', 'RANK_3', 'PODIUM_3', 'THIRD_PLACE', 'podium-rank-3'],
      tier: 'PODIUM',
      tierColor: 'Bronze',
      rank: 3,
      title: 'THIRD PLACE — BRONZE',
      shortTitle: 'THIRD PLACE',
      filename: 'podium-rank-3.png',
      iconUrl: r2BadgeUrl('podium-rank-3.png'),
      animal: '',
      tagline: '',
      meaning: 'Awarded to the student occupying Rank 3 on the leaderboard for the relevant ranking period.',
      coreQuality: 'THIRD RANK',
      message: 'A place among the top performers.',
      couponEligible: false,
      isPodium: true,
      isFacultySpecial: false
    }
  ];

  /* Fast Lookup Index by badge_key, aliases, filename, and filename stem */
  const BADGES_BY_KEY = {};
  const BADGES_BY_FILENAME = {};
  BADGES_MASTER.forEach((b) => {
    BADGES_BY_KEY[b.badge_key.toUpperCase()] = b;
    const fname = b.filename.toLowerCase();
    BADGES_BY_FILENAME[fname] = b;
    BADGES_BY_FILENAME[fname.replace(/\.png$/i, '')] = b;
    (b.aliases || []).forEach((al) => {
      BADGES_BY_KEY[String(al).toUpperCase()] = b;
    });
  });

  function extractBadgeFilename(raw) {
    const s = String(raw || '').split('?')[0].split('#')[0].trim().toLowerCase();
    if (!s) return '';
    const idx = s.lastIndexOf('/');
    return idx >= 0 ? s.slice(idx + 1) : s;
  }

  /**
   * Resolves any badge object, badge_key, legacy alias, or R2 icon URL/filename
   * to the authoritative frontend 16-badge master record.
   */
  function getBadgeMeta(input) {
    if (!input) return null;
    if (typeof input === 'object') {
      const byKey = getBadgeMeta(input.badge_key || input.badgeKey || input.key || input.id);
      if (byKey) return byKey;
      const byIcon = getBadgeMeta(input.filename || input.icon_url || input.iconUrl || input.icon);
      if (byIcon) return byIcon;
      return null;
    }
    const str = String(input).trim();
    if (!str) return null;
    const upper = str.toUpperCase();
    if (BADGES_BY_KEY[upper]) return BADGES_BY_KEY[upper];

    const fname = extractBadgeFilename(str);
    if (BADGES_BY_FILENAME[fname]) return BADGES_BY_FILENAME[fname];
    const stem = fname.replace(/\.png$/i, '');
    if (BADGES_BY_FILENAME[stem]) return BADGES_BY_FILENAME[stem];
    return null;
  }

  /**
   * Critical Backend Sync Fix (File 40 §4 Step 2):
   * Merges live server holder counts & reward coupon bindings from VPS
   * (offline.badges.catalog / patch-3p.js) ONTO the frontend 16-badge master
   * registry so upgraded gaming titles, taglines, animal totems, meanings,
   * core qualities, messages & r2Url() icons are NEVER overwritten by legacy
   * backend strings.
   */
  function mergeBadgeCatalog(serverCatalog, opts) {
    opts = opts || {};
    const includePodium = opts.includePodium !== false;
    const includeSpecial = opts.includeSpecial !== false;

    const serverArr = Array.isArray(serverCatalog)
      ? serverCatalog
      : (serverCatalog && Array.isArray(serverCatalog.badges) ? serverCatalog.badges : []);

    const serverMap = {};
    serverArr.forEach((srv) => {
      if (!srv) return;
      const master = getBadgeMeta(srv);
      if (master) {
        serverMap[master.badge_key] = srv;
      }
    });

    return BADGES_MASTER
      .filter((b) => (includePodium || !b.isPodium) && (includeSpecial || !b.isFacultySpecial))
      .map((b) => {
        const srv = serverMap[b.badge_key] || {};
        const holdersCount = Number(
          srv.holders_count ?? srv.holdersCount ?? srv.holder_count ?? srv.holderCount ?? srv.count ?? 0
        ) || 0;
        const rewardEnabled = Boolean(srv.reward_enabled ?? srv.rewardEnabled);
        return Object.assign({}, b, {
          iconUrl: r2BadgeUrl(b.filename),
          icon_url: r2BadgeUrl(b.filename),
          tierMeta: BADGE_TIERS[b.tier] || BADGE_TIERS.RARE,
          /* Preserve backend server_key so GRANT/REVOKE calls send exact VPS key */
          server_badge_key: String(srv.badge_key || srv.key || b.badge_key),
          holders_count: holdersCount,
          holdersCount: holdersCount,
          criteria: String(srv.criteria || srv.rule || srv.how_to_earn || '').trim(),
          reward_enabled: rewardEnabled,
          reward_label: String(srv.reward_label || srv.rewardLabel || '').trim(),
          reward_type: String(srv.reward_type || srv.rewardType || '').trim(),
          coupon_code: String(srv.coupon_code || srv.couponCode || '').trim()
        });
      });
  }

  /**
   * Normalizes a student's earned badge item (from offline.badges.liveBoard)
   * onto the authoritative frontend 16-badge master metadata while keeping
   * live earned timestamps, override flags, and claimable coupon fields.
   */
  function enrichEarnedBadge(srvBadge) {
    if (!srvBadge) return null;
    const master = getBadgeMeta(srvBadge);
    if (!master) {
      const rawUrl = srvBadge.icon_url || srvBadge.iconUrl || '';
      return Object.assign({}, srvBadge, {
        iconUrl: rawUrl ? r2Url(rawUrl) : '',
        icon_url: rawUrl ? r2Url(rawUrl) : ''
      });
    }
    return Object.assign({}, srvBadge, {
      badge_key: master.badge_key,
      server_badge_key: String(srvBadge.badge_key || srvBadge.key || master.badge_key),
      tier: master.tier,
      tierColor: master.tierColor,
      tierMeta: BADGE_TIERS[master.tier] || BADGE_TIERS.RARE,
      title: master.title,
      shortTitle: master.shortTitle,
      label: master.title,
      filename: master.filename,
      iconUrl: r2BadgeUrl(master.filename),
      icon_url: r2BadgeUrl(master.filename),
      animal: master.animal,
      tagline: master.tagline,
      meaning: master.meaning,
      coreQuality: master.coreQuality,
      message: master.message,
      couponEligible: master.couponEligible
    });
  }

  /* ==========================================================================
   * 04. OFFICIAL CHANNELS, FACULTY PROFILES, CLASSES, WIDGETS & STORAGE KEYS
   * ========================================================================== */
  const OFFICIAL_CHANNELS = [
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

  /* Locked Nursery–Class 12 Global Dropdown Standard */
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

  const STORAGE_KEYS = {
    SES_TOKEN_KEY: 'gpn_session_token',
    SES_USER_KEY: 'gpn_session_user',
    SES_CHILD_KEY: 'gpn_active_child_id',
    LANG_KEY: 'gpn_lang',
    BUNDLE_CACHE_KEY: 'gpn_public_bundle_v6',
    IOS_INSTALL_TAPPED_KEY: 'gpn_ios_install_tapped',
    PUSH_DISMISSED_KEY: 'gpn_push_prompt_dismissed'
  };

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* Option A Inline Password Toggle SVGs */
  const SVG_EYE_OPEN = '<svg class="gpn-svg-ico gpn-svg-ico-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  const SVG_EYE_OFF = '<svg class="gpn-svg-ico gpn-svg-ico-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

  /* ==========================================================================
   * 05. VECTOR SVG FALLBACK METADATA (Fallback ONLY if Custom R2 PNG Missing)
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

  /* ==========================================================================
   * 07. EXPORT GLOBAL GPN_REGISTRY NAMESPACE
   * ========================================================================== */
  global.GPN_REGISTRY = {
    VERSION,
    R2_ICON_VER,
    API_ORIGIN,
    API_URL,
    R2_ASSET_ORIGIN,
    r2Url,
    r2IconUrl,
    r2TopbarUrl,
    r2BadgeUrl,
    r2SocialUrl,
    r2AdminPhotoUrl,
    URLS,
    BADGE_TIERS,
    BADGE_PHILOSOPHY,
    BADGES_MASTER,
    BADGES_BY_KEY,
    BADGES_BY_FILENAME,
    getBadgeMeta,
    mergeBadgeCatalog,
    enrichEarnedBadge,
    OFFICIAL_CHANNELS,
    FACULTY_PROFILES,
    CLASSES,
    WIDGET_PAGES,
    WIDGET_ZONES,
    POLICY_MAP,
    STORAGE_KEYS,
    MONTHS_SHORT,
    SVG_EYE_OPEN,
    SVG_EYE_OFF,
    SVG_META,
    HUMAN_LABEL_MAP
  };
})(window);
