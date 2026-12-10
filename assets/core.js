/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.3.2 — Phase 3.5 Lock-In)
 * Shared Core Engine: API, 0ms localStorage Public Bundle Cache & Deduplicator,
 * Global Admin Scrolling Marquee, Custom HTML Footer Sanitizer, IST DAILY_RANGE
 * Counter Engine, Dynamic Socials Hydrator, Race-Proof SVG Image Fallbacks,
 * Strict R2 Icon Hosting, Auth, Sync #gpn_token= Handoff, Google Sign-In,
 * 7-Layer Razorpay Checkout, Bilingual EN | हिन्दी, 3D (!) Help Sheets,
 * Pure-White PDF Engine, Unified PWA App Shell & Profile Modal.
 * Strictly Zero Secrets & Zero Public Phone Exposure.
 * ============================================================================ */

(function (global) {
  'use strict';

  /* ---- PRESERVED LIVE APPS SCRIPT /exec URL (DO NOT CHANGE) ---- */
  const API_URL = 'https://script.google.com/macros/s/AKfycbye5oa2t3zqUPMURBvDcuOXwoexdSKrtz7RMiK9WDVzFwYCWXKmNoHxza4i4i77Sf3g/exec';

  const VERSION = '2026.3.2';

  /* ---- Official Production URLs (In-App Links Strictly /digital/#..., Icons on R2) ---- */
  const URLS = {
    WEBSITE: 'https://www.guidedpathnoida.in',
    YOUTUBE: 'https://www.youtube.com/@GPNPathshala',
    PORTAL: 'https://my.guidedpathnoida.in/',
    DIGITAL_HUB: 'https://my.guidedpathnoida.in/digital/',
    ABOUT: 'https://my.guidedpathnoida.in/digital/#about',
    PRIVACY: 'https://my.guidedpathnoida.in/digital/#privacy',
    REFUNDS: 'https://my.guidedpathnoida.in/digital/#refunds',
    DISCLAIMER: 'https://my.guidedpathnoida.in/digital/#disclaimer',
    FEES: 'https://my.guidedpathnoida.in/digital/#fees',
    EXAM_RULES: 'https://my.guidedpathnoida.in/digital/#exam-rules',
    CONTACT: 'https://my.guidedpathnoida.in/digital/#contact',
    ONLINE_PRESENCE: 'https://my.guidedpathnoida.in/digital/#online-presence',
    LOGO: 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg',
    ICON_BASE: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/',
    ESTORE_DEFAULT_IMG: 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/estore-default.png',
    YT_BANNER: 'https://assets.guidedpathnoida.in/gpn/gpn-yt.jpg',
    FILES_BASE: 'https://files.guidedpathnoida.in/',
    DOWNLOAD_BASE: 'https://download.guidedpathnoida.in/',
    SECURE_DL_BASE: 'https://secure-dl.guidedpathnoida.in',
    COMMENTS_API_BASE: 'https://comments.guidedpathnoida.in',
    DEFAULT_WHATSAPP: 'https://wa.me/919599411511'
  };

  /* ---- Locked Global Class List (Nursery through Class 12) ---- */
  const CLASSES = [
    'Nursery', 'LKG', 'UKG',
    'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
    'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
    'Class 11', 'Class 12'
  ];

  const SES_TOKEN_KEY = 'gpn_session_token';
  const SES_USER_KEY = 'gpn_session_user';
  const SES_CHILD_KEY = 'gpn_active_child_id';
  const LANG_KEY = 'gpn_lang';
  const BUNDLE_CACHE_KEY = 'gpn_public_bundle_v3';

  /* ==========================================================================
   * SYNCHRONOUS #gpn_token= CROSS-ORIGIN HANDOFF (Runs BEFORE requireAuth)
   * Used when Blogger /gpn-hub (?embed=1) logs in and breaks out to top-level.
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
   * SUBFOLDER-SAFE PATH & ASSET RESOLVER (Root / vs /digital/)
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

  function isHomePage() {
    if (isInSubfolder()) return false;
    const p = String(window.location.pathname || '').replace(/\/+$/, '');
    return p === '' || p === '/index.html' || /\/mygpn(\/index\.html)?$/i.test(p);
  }

  function homeHref() {
    try {
      const isEmb = new URLSearchParams(window.location.search).get('embed') === '1';
      return resolvePage(isEmb ? 'index.html?embed=1' : 'index.html');
    } catch (e) {
      return resolvePage('index.html');
    }
  }

  /* Universal Home Navigation (Zero Dead-Ends in Standalone PWA / iPad / Mobile) */
  function wireGlobalHomeNavigation() {
    if (isHomePage()) return;
    const targetHome = homeHref();
    const isEmb = (() => {
      try { return new URLSearchParams(window.location.search).get('embed') === '1'; }
      catch (e) { return false; }
    })();

    // 1. Make top-left .gpn-brand logo + title clickable to App Home on every sub-page
    document.querySelectorAll('.gpn-topbar .gpn-brand').forEach((brand) => {
      if (brand.dataset.gpnHomeWired === '1') return;
      brand.dataset.gpnHomeWired = '1';
      brand.classList.add('gpn-brand-home');
      brand.setAttribute('role', 'link');
      brand.setAttribute('tabindex', '0');
      brand.setAttribute('title', 'Go to GPN App Home');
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

    // 2. Guarantee a visible 🏠 Home button in .gpn-topbar-actions on every sub-page that lacks one
    if (!isEmb) {
      const actions = document.querySelector('.gpn-topbar .gpn-topbar-actions');
      if (actions && !actions.querySelector('a[href*="index.html"]')) {
        const homeBtn = document.createElement('a');
        homeBtn.className = 'gpn-btn gpn-btn-outline gpn-btn-sm';
        homeBtn.href = targetHome;
        homeBtn.title = 'Back to GPN App Home';
        homeBtn.innerHTML = '🏠 <span class="gpn-hide-xs">Home</span>';
        actions.insertBefore(homeBtn, actions.firstChild);
      }

      // 3. Also place a crisp 🏠 Home button at the start of Digital Info Hub quick bar
      const dhBar = document.querySelector('.dh-quick-bar .gpn-flex');
      if (dhBar && !dhBar.querySelector('a[href*="index.html"]')) {
        const dhHome = document.createElement('a');
        dhHome.className = 'gpn-btn gpn-btn-gold gpn-btn-sm';
        dhHome.href = targetHome;
        dhHome.textContent = '🏠 Home';
        dhBar.insertBefore(dhHome, dhBar.firstChild);
      }
    }
  }

  /* ==========================================================================
   * RACE-PROOF VECTOR SVG FALLBACKS (Zero Broken Thumbnails Anywhere)
   * ========================================================================== */
  const SVG_META = {
    student: { bg: '#0E7490', fg: '#FACC15', label: 'ST' },
    'student-portal': { bg: '#0E7490', fg: '#FACC15', label: 'ST' },
    parent: { bg: '#059669', fg: '#FFFFFF', label: 'PR' },
    'parent-portal': { bg: '#059669', fg: '#FFFFFF', label: 'PR' },
    estore: { bg: '#CA8A04', fg: '#061325', label: 'ES' },
    'estore-shop': { bg: '#CA8A04', fg: '#061325', label: 'ES' },
    admin: { bg: '#1E3A5F', fg: '#FACC15', label: 'AD' },
    'admin-staff': { bg: '#1E3A5F', fg: '#FACC15', label: 'AD' },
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
    contact: { bg: '#0F766E', fg: '#FFFFFF', label: 'LOC' },
    'info-contact': { bg: '#0F766E', fg: '#FFFFFF', label: 'LOC' },
    'online-presence': { bg: '#1D4ED8', fg: '#FFFFFF', label: 'WEB' },
    'info-channels': { bg: '#1D4ED8', fg: '#FFFFFF', label: 'WEB' },
    youtube: { bg: '#DC2626', fg: '#FFFFFF', label: 'YT' },
    instagram: { bg: '#C026D3', fg: '#FFFFFF', label: 'IG' },
    facebook: { bg: '#1D4ED8', fg: '#FFFFFF', label: 'FB' },
    whatsapp: { bg: '#16A34A', fg: '#FFFFFF', label: 'WA' },
    'whatsapp-channel': { bg: '#15803D', fg: '#FDE047', label: 'WC' },
    telegram: { bg: '#0284C7', fg: '#FFFFFF', label: 'TG' },
    pinterest: { bg: '#BE123C', fg: '#FFFFFF', label: 'PIN' },
    x: { bg: '#0F172A', fg: '#FFFFFF', label: 'X' },
    'google-maps': { bg: '#0D9488', fg: '#FDE047', label: 'MAP' },
    website: { bg: '#1D4ED8', fg: '#FFFFFF', label: 'WEB' },
    logo: { bg: '#0A192F', fg: '#FACC15', label: 'GPN' },
    product: { bg: '#172E52', fg: '#FACC15', label: 'GPN' },
    'estore-default': { bg: '#172E52', fg: '#FACC15', label: 'GPN' }
  };

  function svgFallback(key) {
    const raw = String(key || 'logo').split('?')[0].toLowerCase().replace(/^.*\/|\.[^.]+$/g, '');
    const m = SVG_META[raw] || SVG_META.logo;
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="' + m.bg + '"/><stop offset="100%" stop-color="#0A192F"/>' +
      '</linearGradient></defs>' +
      '<rect width="96" height="96" rx="20" fill="url(#g)"/>' +
      '<rect x="3" y="3" width="90" height="90" rx="17" fill="none" stroke="#FACC15" stroke-opacity="0.45" stroke-width="2"/>' +
      '<text x="48" y="56" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="800" font-size="25" fill="' + m.fg + '">' + m.label + '</text>' +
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

  /* ==========================================================================
   * BILINGUAL EN | हिन्दी DICTIONARY & HELP SHEETS
   * ========================================================================== */
  const I18N_DICT = {
    en: {
      app_name: 'Guided Path Noida',
      app_sub: 'GPN Central Hub • 2026–27',
      visit_website: 'Visit GPN Website ↗',
      website_short: 'Website ↗',
      install_app: 'Install GPN App',
      continue_as: 'Continue as',
      back_home: '← Back to Home',
      back_hub: '← Back to Info Hub',
      home_headline: 'Welcome to Guided Path Noida',
      home_tagline: 'Learn • Practice • Grow — Select your portal below',
      card_student: 'Student',
      card_student_sub: 'Classes, Attendance, Notes & Online Tests',
      card_parent: 'Parent',
      card_parent_sub: 'Progress, GPN Center Fees & Child Cart',
      card_estore: 'E-Store',
      card_estore_sub: 'Booklets, Test Packs & Study Materials',
      card_admin: 'Admin',
      card_admin_sub: 'Staff & Faculty Command Center',
      student_login_title: 'Student Portal Login',
      parent_login_title: 'Parent Portal Login',
      staff_login_title: 'Staff & Faculty Login',
      student_id: 'Student ID',
      parent_id_or_mobile: 'Parent ID or 10-Digit Mobile',
      staff_id: 'Staff ID or Email',
      password: 'Password',
      sign_in: 'Sign In',
      signing_in: 'Signing in...',
      new_online_student: 'New Online Student? Register Free',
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
      menu_hubs: 'GPN Hubs & Channels',
      menu_vault: 'Receipts & Report Vault',
      menu_digital: 'Rules & Info Hub',
      menu_profile: 'My Profile & Password',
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
      connect_us: 'Connect with Guided Path Noida',
      info_links: 'Rules, Policies & Guides',
      estore_title: 'GPN Study E-Store',
      estore_sub: 'Booklets • Test Packs • Study Materials',
      leaderboard_title: 'GPN Hall of Excellence',
      leaderboard_sub: 'Verified Merit Leaderboards • Guided Path Noida',
      digital_title: 'GPN Info & Policy Hub',
      digital_sub: 'Rules • Fee Guide • Contact • Official Channels'
    },
    hi: {
      app_name: 'गाइडेड पाथ नोएडा',
      app_sub: 'GPN सेंट्रल हब • 2026–27',
      visit_website: 'GPN वेबसाइट देखें ↗',
      website_short: 'वेबसाइट ↗',
      install_app: 'GPN ऐप इंस्टॉल करें',
      continue_as: 'जारी रखें:',
      back_home: '← होम पर वापस जाएं',
      back_hub: '← जानकारी हब पर वापस',
      home_headline: 'गाइडेड पाथ नोएडा में आपका स्वागत है',
      home_tagline: 'सीखें • अभ्यास करें • आगे बढ़ें — अपना पोर्टल चुनें',
      card_student: 'छात्र (Student)',
      card_student_sub: 'क्लास, उपस्थिति, नोट्स व ऑनलाइन टेस्ट',
      card_parent: 'अभिभावक (Parent)',
      card_parent_sub: 'प्रगति रिपोर्ट, GPN Center Fees व कार्ट',
      card_estore: 'ई-स्टोर (E-Store)',
      card_estore_sub: 'बुकलेट, टेस्ट पैक व स्टडी मटेरियल',
      card_admin: 'एडमिन (Admin)',
      card_admin_sub: 'स्टाफ और शिक्षक कमांड सेंटर',
      student_login_title: 'Student पोर्टल Login',
      parent_login_title: 'Parent पोर्टल Login',
      staff_login_title: 'स्टाफ व शिक्षक Login',
      student_id: 'Student ID',
      parent_id_or_mobile: 'Parent ID या 10 अंकों का मोबाइल नंबर',
      staff_id: 'Staff ID या ईमेल',
      password: 'पासवर्ड (Password)',
      sign_in: 'Login करें',
      signing_in: 'Login हो रहा है...',
      new_online_student: 'नए ऑनलाइन छात्र हैं? निःशुल्क रजिस्टर करें',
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
      menu_hubs: 'GPN हब और चैनल',
      menu_vault: 'रसीद और रिपोर्ट वॉल्ट',
      menu_digital: 'नियम व जानकारी हब',
      menu_profile: 'मेरी प्रोफ़ाइल व पासवर्ड',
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
      connect_us: 'गाइडेड पाथ नोएडा से जुड़ें',
      info_links: 'नियम, नीतियाँ और गाइड',
      estore_title: 'GPN स्टडी ई-स्टोर',
      estore_sub: 'बुकलेट • टेस्ट पैक • स्टडी मटेरियल',
      leaderboard_title: 'GPN मेरिट लीडरबोर्ड',
      leaderboard_sub: 'सत्यापित टॉपर्स सूची • गाइडेड पाथ नोएडा',
      digital_title: 'GPN नियम व जानकारी हब',
      digital_sub: 'नियम • फीस गाइड • संपर्क • आधिकारिक चैनल'
    }
  };

  const HELP_TOPICS = {
    home: {
      titleEn: 'Using GPN Central App',
      titleHi: 'GPN सेंट्रल ऐप का उपयोग',
      en: [
        'Choose Student or Parent to open your personal portal with your ID and password.',
        'Browse Study Booklets and Online Test Packs freely in the GPN E-Store.',
        'Tap "Install GPN App" to save Guided Path Noida to your phone home screen.',
        'Switch between English and हिन्दी anytime using the top toggle.'
      ],
      hi: [
        'अपनी ID और पासवर्ड से लॉगिन करने के लिए Student या Parent चुनें।',
        'GPN E-Store में स्टडी बुकलेट और ऑनलाइन टेस्ट पैक बिना लॉगिन के देखें।',
        'ऐप की तरह चलाने के लिए "GPN ऐप इंस्टॉल करें" पर टैप करें।',
        'ऊपर दिए गए बटन से कभी भी English और हिन्दी भाषा बदलें।'
      ]
    },
    'student-login': {
      titleEn: 'Student Login Guide',
      titleHi: 'छात्र लॉगिन सहायता',
      en: [
        'Enter your official Student ID (printed on your Welcome Kit) and password.',
        'First-time users will be asked to set a personal 8+ character password immediately.',
        'New online-only students can register free via WhatsApp OTP verification.',
        'Forgot password? Contact Guided Path Noida administration for a quick reset.'
      ],
      hi: [
        'अपनी आधिकारिक Student ID (वेलकम किट पर दी गई) और पासवर्ड दर्ज करें।',
        'पहली बार लॉगिन करने पर आपको कम से कम 8 अक्षरों का नया पासवर्ड बनाना होगा।',
        'नए ऑनलाइन छात्र WhatsApp OTP से निःशुल्क रजिस्टर कर सकते हैं।',
        'पासवर्ड भूल जाने पर गाइडेड पाथ नोएडा एडमिन से संपर्क करें।'
      ]
    },
    'parent-login': {
      titleEn: 'Parent Login Guide',
      titleHi: 'अभिभावक लॉगिन सहायता',
      en: [
        'Sign in with your Parent ID or your registered 10-digit mobile number.',
        'View all linked children from one account, track attendance, marks, and pay GPN Center Fees.',
        'You can also approve and pay for E-Store items saved by your child.',
        'Need help resetting your password? Reach out to Guided Path Noida office.'
      ],
      hi: [
        'अपनी Parent ID या पंजीकृत 10 अंकों के मोबाइल नंबर से लॉगिन करें।',
        'एक ही खाते से अपने सभी बच्चों की उपस्थिति, अंक और GPN Center Fees देखें।',
        'अपने बच्चे द्वारा सेव किए गए ई-स्टोर कार्ट का भुगतान सीधे यहाँ से करें।',
        'पासवर्ड रीसेट के लिए गाइडेड पाथ नोएडा कार्यालय से संपर्क करें।'
      ]
    },
    'staff-login': {
      titleEn: 'Staff & Faculty Sign-In',
      titleHi: 'स्टाफ व शिक्षक लॉगिन',
      en: [
        'Use your Staff ID / official email + password, or tap Continue with Google.',
        'Google Sign-In on this screen strictly allows active faculty accounts only.',
        'Teachers automatically see only their authorized academic and discussion modules.'
      ],
      hi: [
        'अपनी Staff ID / ईमेल और पासवर्ड से लॉगिन करें या Google साइन-इन चुनें।',
        'इस पेज पर Google साइन-इन केवल अधिकृत सक्रिय शिक्षकों के लिए है।',
        'शिक्षकों को केवल उनके अधिकृत शैक्षणिक मॉड्यूल ही दिखाई देते हैं।'
      ]
    },
    estore: {
      titleEn: 'GPN E-Store, Welcome Perks & Downloads',
      titleHi: 'GPN ई-स्टोर, वेलकम कूपन और सुरक्षित डाउनलोड',
      en: [
        'Browse freely! Sign in via Google OR Register Now (Email OTP + Password) to buy.',
        'Complete Name + Class (50%) for 5% Off, and verify WhatsApp mobile (100%) to upgrade to 10% Off!',
        'Digital PDFs unlock instant expiring secure download links in My Purchases.',
        'Students can tap "Save for Parent to Pay" so parents can pay from their portal.'
      ],
      hi: [
        'सभी बुकलेट और टेस्ट पैक आराम से देखें; खरीदने के लिए Google या Email OTP से जुड़ें।',
        'नाम + क्लास (50%) पर 5% छूट और WhatsApp सत्यापन (100%) पर 10% छूट कूपन पाएं।',
        'डिजिटल PDF खरीदने के तुरंत बाद My Purchases में सुरक्षित डाउनलोड लिंक मिलता है।',
        'छात्र "अभिभावक के भुगतान हेतु सेव करें" विकल्प का उपयोग कर सकते हैं।'
      ]
    },
    'estore-stars': {
      titleEn: 'GPN Faculty Star Rating',
      titleHi: 'GPN शिक्षक स्टार रेटिंग',
      en: [
        'Curated rating by Guided Path Noida faculty based on syllabus alignment and exam value.',
        'Zero fake public reviews — every Teacher Pick note is written directly by GPN faculty.'
      ],
      hi: [
        'यह रेटिंग गाइडेड पाथ नोएडा के शिक्षकों द्वारा सिलेबस और परीक्षा उपयोगिता के आधार पर दी गई है।',
        'यहाँ कोई नकली रिव्यू नहीं है — हर सुझाव सीधे GPN शिक्षकों द्वारा लिखा गया है।'
      ]
    },
    leaderboard: {
      titleEn: 'Two Independent Merit Leaderboards',
      titleHi: 'दो स्वतंत्र मेरिट लीडरबोर्ड',
      en: [
        'Offline Center Board ranks students purely on Monthly 5-Test percentages.',
        'Online Exams Board ranks students with at least the minimum completed online tests.',
        'Dense ranking applies on ties (1, 1, 2) and zero phone numbers or private data are shown.'
      ],
      hi: [
        'ऑफ़लाइन सेंटर बोर्ड में रैंकिंग केवल मासिक 5-टेस्ट के प्रतिशत पर आधारित होती है।',
        'ऑनलाइन परीक्षा बोर्ड में न्यूनतम टेस्ट पूरे करने वाले छात्रों की शुद्ध मेरिट दिखती है।',
        'समान अंकों पर समान रैंक (1, 1, 2) मिलती है और कोई निजी जानकारी प्रदर्शित नहीं होती।'
      ]
    },
    'digital-hub': {
      titleEn: 'GPN Digital Info Hub',
      titleHi: 'GPN जानकारी और नीति हब',
      en: [
        'Switch channels using the top strip (mobile) or left rail (tablet/desktop).',
        'Read Fee Payment Guide, Refund Policy, Online Exam Rules, and Contact details inside the app.',
        'Use "Visit GPN Website ↗" anytime to open free study notes and blog posts.'
      ],
      hi: [
        'मोबाइल पर ऊपर की पट्टी या डेस्कटॉप पर बाएँ मेनू से चैनल बदलें।',
        'फीस गाइड, रिफंड नीति, ऑनलाइन परीक्षा नियम और संपर्क विवरण सीधे ऐप में पढ़ें।',
        'निःशुल्क स्टडी नोट्स के लिए कभी भी "GPN वेबसाइट देखें ↗" पर जाएं।'
      ]
    },
    profile: {
      titleEn: 'Profile & Password Security',
      titleHi: 'प्रोफ़ाइल और पासवर्ड सुरक्षा',
      en: [
        'Students can update their own email and password; Parent Mobile stays protected.',
        'Parents and E-Store Customers can update their email, 10-digit mobile, and password.',
        'Use at least 8 characters for a strong personal password.'
      ],
      hi: [
        'छात्र अपना ईमेल और पासवर्ड बदल सकते हैं; अभिभावक का मोबाइल सुरक्षित रहता है।',
        'अभिभावक और ई-स्टोर ग्राहक अपना ईमेल, 10 अंकों का मोबाइल और पासवर्ड अपडेट कर सकते हैं।',
        'सुरक्षित पासवर्ड के लिए कम से कम 8 अक्षरों का उपयोग करें।'
      ]
    },
    fees: {
      titleEn: 'GPN Center Fees Policy',
      titleHi: 'GPN Center Fees नियम',
      en: [
        'Monthly fee cycles are anchored to the student Date of Joining (DOJ).',
        'Full cycle payment is required — partial fee installments are not accepted.',
        'Online payments settle instantly with a printable Pure-White official receipt.'
      ],
      hi: [
        'मासिक फीस चक्र छात्र के Date of Joining (DOJ) से जुड़ा होता है।',
        'पूरे माह की पूर्ण फीस जमा करना आवश्यक है (आंशिक भुगतान स्वीकार्य नहीं है)।',
        'ऑनलाइन भुगतान के तुरंत बाद आधिकारिक प्रिंट-योग्य रसीद उपलब्ध होती है।'
      ]
    },
    wallet: {
      titleEn: 'Online Exam Wallet',
      titleHi: 'ऑनलाइन परीक्षा वॉलेट',
      en: [
        'Top up your Exam Wallet securely via Razorpay UPI / Cards / NetBanking.',
        'Prepaid Bundle programmes automatically deduct ₹0 per scheduled test.',
        'Expired or missed dual-window exam tokens are non-refundable.'
      ],
      hi: [
        'Razorpay (UPI / कार्ड / नेटबैंकिंग) से अपना परीक्षा वॉलेट सुरक्षित रूप से रिचार्ज करें।',
        'Prepaid Bundle प्रोग्राम में शामिल टेस्ट के लिए ₹0 कटते हैं।',
        'समय सीमा समाप्त या छूटे हुए परीक्षा टोकन पर कोई ऑटो-रिफंड नहीं मिलता।'
      ]
    }
  };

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
   * XSS-SAFE UTILITIES, FORMATTERS, IST DAILY_RANGE & HTML SANITIZERS
   * ========================================================================== */
  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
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

  /* Feature 3: Deterministic IST Date-Seeded DAILY_RANGE Counter Engine (0ms local rollover) */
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
    if (['PAID', 'ACTIVE', 'PRESENT', 'PUBLISHED', 'OPEN', 'EVALUATED', 'SENT', 'COMPLETED', 'DELIVERED', 'APPROVED', 'FULFILLED', 'ISSUED_10'].includes(s)) cls = 'gpn-badge-ok';
    else if (['UNPAID', 'PENDING', 'PENDING_APPROVAL', 'LATE', 'DRAFT', 'IN_PROGRESS', 'PENDING_EVAL', 'DISPATCHED', 'HOLD', 'FROZEN', 'ISSUED_5'].includes(s)) cls = 'gpn-badge-warn';
    else if (['OVERDUE', 'ABSENT', 'INACTIVE', 'FAILED', 'EXPIRED', 'REVERSED', 'CLOSED', 'REJECTED', 'SPAM', 'CANCELLED', 'AUTO_INACTIVE_90D_NO_TEST'].includes(s)) cls = 'gpn-badge-err';
    return '<span class="gpn-badge ' + cls + '">' + esc(s || '-') + '</span>';
  }

  function sanitizeHtmlByPolicy(rawHtml, allowedTags, allowedCss, allowMailto) {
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
              if (!/^https:\/\//i.test(val)) {
                child.remove();
                return;
              }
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

  /* Defense-in-depth Rich Safe HTML Sanitizer for Admin Announcements */
  function sanitizeRichHtml(rawHtml) {
    const allowedTags = new Set(['DIV', 'SPAN', 'P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'UL', 'OL', 'LI', 'A', 'IMG']);
    const allowedCss = new Set(['color', 'background', 'background-color', 'font-weight', 'font-size', 'padding', 'margin', 'border', 'border-radius', 'text-align', 'max-width']);
    return sanitizeHtmlByPolicy(rawHtml, allowedTags, allowedCss, false);
  }

  /* Feature 2: Extended Safe-HTML Sanitizer for Admin Custom Footer Textarea */
  function sanitizeFooterHtml(rawHtml) {
    const allowedTags = new Set(['DIV', 'SPAN', 'P', 'BR', 'HR', 'B', 'STRONG', 'I', 'EM', 'U', 'UL', 'OL', 'LI', 'A', 'IMG']);
    const allowedCss = new Set([
      'display', 'flex', 'flex-wrap', 'justify-content', 'align-items', 'gap',
      'color', 'background', 'background-color', 'font-weight', 'font-size',
      'padding', 'margin', 'border', 'border-radius', 'text-align',
      'width', 'height', 'max-width', 'object-fit'
    ]);
    return sanitizeHtmlByPolicy(rawHtml, allowedTags, allowedCss, true);
  }

  /* ==========================================================================
   * TOAST, MODAL, CONFIRM & HELP SHEET SYSTEMS (Mounted on document.body)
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
    const hasModal = Boolean(document.getElementById('gpnModalBackdrop') || document.getElementById('gpnConfirmBackdrop'));
    const hasDrawer = Boolean(document.querySelector('.gpn-drawer.open'));
    document.body.classList.toggle('gpn-modal-open', hasModal || hasDrawer);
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
    bd.className = 'gpn-modal-backdrop';
    bd.dataset.locked = opts.locked ? 'true' : 'false';

    const sizeCls = opts.size === 'lg' ? ' gpn-modal-lg' : opts.size === 'sm' ? ' gpn-modal-sm' : '';
    const footHtml = opts.footerHtml ? '<div class="gpn-modal-foot">' + opts.footerHtml + '</div>' : '';

    bd.innerHTML =
      '<div class="gpn-modal' + sizeCls + '" role="dialog" aria-modal="true">' +
      '<div class="gpn-modal-head">' +
      '<h3 class="gpn-card-title">' + esc(title) + '</h3>' +
      (opts.locked ? '' : '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="gpnModalCloseBtn" aria-label="Close">✕</button>') +
      '</div>' +
      '<div class="gpn-modal-body" id="gpnModalBody">' + bodyHtml + '</div>' +
      footHtml +
      '</div>';

    document.body.appendChild(bd);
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
      bd.className = 'gpn-modal-backdrop gpn-confirm-backdrop';

      const needType = opts.requireText ? String(opts.requireText) : '';
      const dangerCls = opts.danger ? 'gpn-btn-danger' : 'gpn-btn-gold';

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
        inp.addEventListener('input', () => {
          okBtn.disabled = inp.value.trim() !== needType;
        });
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

  function openHelp(topicKey) {
    const topic = HELP_TOPICS[topicKey] || HELP_TOPICS.home;
    const isHi = currentLang === 'hi';
    const title = isHi ? (topic.titleHi || topic.titleEn) : topic.titleEn;
    const items = isHi ? (topic.hi || topic.en) : topic.en;
    const html =
      '<ul style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:8px">' +
      items.map((line) => '<li>' + esc(line) + '</li>').join('') +
      '</ul>' +
      '<div class="gpn-policy-inline gpn-mt">' +
      '<a href="' + esc(resolvePage('digital/#about')) + '">About GPN</a> • ' +
      '<a href="' + esc(resolvePage('digital/#contact')) + '">Contact & Locate Us</a>' +
      '</div>';
    openModal('💡 ' + title, html, { size: 'sm' });
  }

  /* ==========================================================================
   * SESSION STORAGE & AUTH ENGINE (Strict SessionStorage + Scoped Wipe)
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
      const user = res.data;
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

  /* ---- Session-Scoped E-Store Cart Helper (gpn_cart_<userId>) ---- */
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
   * CORS-SAFE APPS SCRIPT API CLIENT, BOOTSTRAP & 0ms PUBLIC BUNDLE CACHE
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

  let _bootstrapPromise = null;
  function getBootstrap(force) {
    if (!_bootstrapPromise || force) {
      _bootstrapPromise = api('config.public.bootstrap', {}, { silentAuthRedirect: true })
        .then((res) => (res && res.ok && res.data ? res.data : {}))
        .catch(() => ({}));
    }
    return _bootstrapPromise;
  }

  /* Rectification C: 0ms Instant Load Public Bundle Cache (PII-Free UI Config ONLY) */
  const DEFAULT_PUBLIC_BUNDLE = {
    announcements: [],
    banners: [],
    counters: [],
    hubs: [],
    footer: {
      brandTitle: 'Guided Path Noida',
      tagline: 'Learn • Practice • Grow | Sector 62, Noida',
      copyright: '© 2026 Guided Path Noida. All rights reserved.',
      customHtml: '',
      links: [
        { label: 'About Us', url: URLS.ABOUT },
        { label: 'Fee Payment Guide', url: URLS.FEES },
        { label: 'Online Exam Rules', url: URLS.EXAM_RULES },
        { label: 'Refund Policy', url: URLS.REFUNDS },
        { label: 'Privacy Policy', url: URLS.PRIVACY },
        { label: 'Disclaimer', url: URLS.DISCLAIMER },
        { label: 'Contact & Locate', url: URLS.CONTACT },
        { label: 'Online Presence', url: URLS.ONLINE_PRESENCE },
        { label: '🌐 Visit GPN Website ↗', url: URLS.WEBSITE, external: true }
      ],
      socials: []
    }
  };

  function getCachedPublicBundle() {
    try {
      const raw = localStorage.getItem(BUNDLE_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.footer) return parsed;
      }
    } catch (e) {}
    return DEFAULT_PUBLIC_BUNDLE;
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
   * GOOGLE IDENTITY SERVICES (GIS) — STRICT INTENT GATE (STAFF / ESTORE ONLY)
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
    if (intent !== 'STAFF' && intent !== 'ESTORE') {
      throw new Error('Google Sign-In intent must be STAFF or ESTORE.');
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
          auth.setSession(res.data.token, res.data.user);
          if (opts.onSuccess) opts.onSuccess(res.data);
        }
      });
      global.google.accounts.id.renderButton(el, {
        theme: opts.theme || 'filled_blue',
        size: opts.size || 'large',
        shape: 'pill',
        text: opts.text || 'continue_with',
        width: Math.min(340, Math.max(240, el.clientWidth || 300))
      });
      return { ok: true };
    } catch (err) {
      el.innerHTML = '<div class="gpn-alert gpn-alert-err" style="margin:0;font-size:0.82rem">' + esc(err.message) + '</div>';
      return { ok: false };
    }
  }

  /* ==========================================================================
   * UNIFIED 7-LAYER RAZORPAY CHECKOUT ENGINE (FEE / WALLET / ESTORE)
   * 1-Step Server-Computed Order + Instant Cryptographic Verify & Fulfill
   * ========================================================================== */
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
   * PASSWORD INPUT HELPER & FORCED / VOLUNTARY PASSWORD MODAL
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
      '<button type="button" class="gpn-pw-toggle" data-pw-toggle="' + esc(id) + '" aria-label="Show or hide password" title="Show/Hide Password">👁</button>' +
      '</div>' +
      '</div>'
    );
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
      '<div id="gpnPwErr" class="gpn-muted gpn-mt-sm" style="color:#FCA5A5;font-weight:700"></div>' +
      '<div class="gpn-flex gpn-mt">' +
      '<button type="submit" class="gpn-btn gpn-btn-gold" id="gpnPwSubmitBtn">' + esc(t('update_password', 'Update Password')) + '</button>' +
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

      const u = auth.getUser();
      if (u) {
        u.mustChangePassword = false;
        u.hasDirectPassword = true;
        auth.setSession(auth.getToken(), u);
      }
      closeModal(true);
      toast('Password updated successfully!', 'ok');
      if (forced) window.location.reload();
    });
  }

  /* ==========================================================================
   * SELF-SERVICE 👤 PROFILE MODAL (Two Tabs: Contact & Profile + Change Password)
   * ========================================================================== */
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
      '<strong>' + esc(user.displayName) + '</strong> (' + esc(user.userId) + ') • ' + statusBadge(role) +
      (user.className ? ' • <span class="gpn-badge gpn-badge-gold">' + esc(user.className) + '</span>' : '') +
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
      '<div id="gpnProfErr" class="gpn-muted gpn-mt-sm" style="color:#FCA5A5;font-weight:700"></div>' +
      '<div class="gpn-flex gpn-mt">' +
      '<button type="submit" class="gpn-btn gpn-btn-primary" id="gpnProfSaveBtn">' + esc(t('save_changes', 'Save Changes')) + '</button>' +
      '</div>' +
      '</form>';

    const pwNoCurrent = isGoogle || user.hasDirectPassword === false;
    const pwPanel =
      '<form id="gpnProfPwForm">' +
      (pwNoCurrent
        ? '<div class="gpn-alert">Setting a direct password lets you sign in with your ID + Password anytime.</div>'
        : pwFieldHtml('gpnProfOldPw', 'Current Password', 'Enter current password', { autocomplete: 'current-password' })) +
      pwFieldHtml('gpnProfNewPw', 'New Password (min 8 chars)', 'At least 8 characters', { mt: !pwNoCurrent, minlength: 8, autocomplete: 'new-password' }) +
      pwFieldHtml('gpnProfConfPw', 'Confirm New Password', 'Re-enter new password', { mt: true, minlength: 8, autocomplete: 'new-password' }) +
      '<div id="gpnProfPwErr" class="gpn-muted gpn-mt-sm" style="color:#FCA5A5;font-weight:700"></div>' +
      '<div class="gpn-flex gpn-mt">' +
      '<button type="submit" class="gpn-btn gpn-btn-gold" id="gpnProfPwBtn">' + esc(t('update_password', 'Update Password')) + '</button>' +
      '</div>' +
      '</form>';

    const body =
      '<div class="gpn-tabs">' +
      '<button type="button" class="gpn-tab-btn ' + (activeTab === 'contact' ? 'active' : '') + '" data-proftab="contact">👤 ' + esc(t('tab_contact', 'Contact & Profile')) + '</button>' +
      '<button type="button" class="gpn-tab-btn ' + (activeTab === 'password' ? 'active' : '') + '" data-proftab="password">🔑 ' + esc(t('tab_password', 'Change Password')) + '</button>' +
      helpIcon('profile') +
      '</div>' +
      '<div id="gpnProfTabContact" class="' + (activeTab === 'contact' ? '' : 'gpn-hidden') + '">' + contactFields + '</div>' +
      '<div id="gpnProfTabPassword" class="' + (activeTab === 'password' ? '' : 'gpn-hidden') + '">' + pwPanel + '</div>';

    openModal('👤 ' + t('profile_title', 'My Profile & Security'), body, { size: 'sm' });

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
        const u = auth.getUser();
        if (u) {
          u.mustChangePassword = false;
          u.hasDirectPassword = true;
          auth.setSession(auth.getToken(), u);
        }
        toast('Password updated successfully!', 'ok');
        closeModal(true);
      });
    }
  }

  /* ==========================================================================
   * GLOBAL REPORT ISSUE MODAL
   * ========================================================================== */
  function openReportErrorModal(pageName, tabName) {
    const html =
      '<p class="gpn-muted" style="margin-top:0">Facing a display issue, wrong data, or broken button? Send a quick note directly to Guided Path Noida support.</p>' +
      '<form id="gpnErrRepForm">' +
      '<div class="gpn-field"><label>Page / Section</label><input class="gpn-input" id="gpnErrPage" value="' + esc((pageName || document.title) + ' — ' + (tabName || 'General')) + '" readonly></div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Describe what happened</label><textarea class="gpn-textarea" id="gpnErrDesc" required minlength="5" placeholder="Briefly describe what you tapped and what went wrong..."></textarea></div>' +
      '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-primary" id="gpnErrSendBtn">' + esc(t('submit_report', 'Submit Report')) + '</button></div>' +
      '</form>';

    openModal('⚠ ' + t('report_issue_title', 'Report an Issue'), html, { size: 'sm' });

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

  /* ==========================================================================
   * UNIFIED NATIVE PWA APP SHELL (Bottom Nav <1024px + Left Rail + Slide Drawer)
   * ========================================================================== */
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
            '<span>' + esc(it.icon || '•') + '</span><span>' + esc(it.label) + '</span>' +
            '</a>';
        } else {
          railHtml +=
            '<button type="button" class="gpn-nav-btn" data-shell-id="' + esc(it.id) + '">' +
            '<span>' + esc(it.icon || '•') + '</span><span>' + esc(it.label) + '</span>' +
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
              '<span>' + esc(ex.icon || '•') + '</span><span>' + esc(ex.label) + '</span>' +
              '</a>';
          } else if (ex.id) {
            railHtml +=
              '<button type="button" class="gpn-nav-btn" data-shell-id="' + esc(ex.id) + '">' +
              '<span>' + esc(ex.icon || '•') + '</span><span>' + esc(ex.label) + '</span>' +
              '</button>';
          }
        });
      }
      railEl.innerHTML = railHtml;
    }

    const bottomItems = Array.isArray(cfg.bottomItems) && cfg.bottomItems.length
      ? cfg.bottomItems.slice(0, 4)
      : items.slice(0, 4);

    const bnav = document.createElement('nav');
    bnav.id = 'gpnBottomNav';
    bnav.className = 'gpn-bottom-nav gpn-no-print';
    bnav.setAttribute('aria-label', 'App Navigation');

    let bHtml = bottomItems.map((it) => {
      if (it.href) {
        return (
          '<a class="gpn-bnav-btn" href="' + esc(it.href) + '"' + (it.external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
          '<span class="gpn-bnav-ico">' + esc(it.icon || '•') + '</span>' +
          '<span class="gpn-bnav-lbl">' + esc(it.shortLabel || it.label) + '</span>' +
          '</a>'
        );
      }
      return (
        '<button type="button" class="gpn-bnav-btn" data-shell-id="' + esc(it.id) + '">' +
        '<span class="gpn-bnav-ico">' + esc(it.icon || '•') + '</span>' +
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
        '<span>' + esc(it.icon || '•') + '</span><span>' + esc(it.label) + '</span>' +
        '</button>'
      ).join('');
      dItemsHtml += '<hr class="gpn-divider">';
    }

    drawerExtras.forEach((ex) => {
      if (ex.href) {
        dItemsHtml +=
          '<a class="gpn-drawer-item" href="' + esc(ex.href) + '"' + (ex.external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
          '<span>' + esc(ex.icon || '•') + '</span><span>' + esc(ex.label) + '</span>' +
          '</a>';
      } else if (ex.id) {
        dItemsHtml +=
          '<button type="button" class="gpn-drawer-item" data-shell-id="' + esc(ex.id) + '">' +
          '<span>' + esc(ex.icon || '•') + '</span><span>' + esc(ex.label) + '</span>' +
          '</button>';
      }
    });

    const hasHomeExtra = drawerExtras.some((ex) => ex && ex.href && String(ex.href).indexOf('index.html') >= 0 && String(ex.href).indexOf('digital') < 0);
    dItemsHtml +=
      (!hasHomeExtra
        ? '<a class="gpn-drawer-item" href="' + esc(homeHref()) + '">🏠 ' + esc(t('nav_home', 'App Home')) + '</a>'
        : '') +
      '<a class="gpn-drawer-item" href="' + esc(resolvePage('digital/index.html')) + '">🏛️ ' + esc(t('menu_digital', 'Rules & Info Hub')) + '</a>' +
      '<a class="gpn-drawer-item" href="' + esc(URLS.WEBSITE) + '" target="_blank" rel="noopener noreferrer">🌐 ' + esc(t('visit_website', 'Visit GPN Website ↗')) + '</a>' +
      (user && user.userId
        ? '<button type="button" class="gpn-drawer-item" id="gpnDrawerProfileBtn">👤 ' + esc(t('menu_profile', 'My Profile & Password')) + '</button>'
        : '') +
      '<div class="gpn-between" style="padding:6px 2px">' +
      '<span class="gpn-muted" style="font-weight:700">Language / भाषा</span>' +
      renderLangSwitchHtml() +
      '</div>' +
      '<button type="button" class="gpn-drawer-item" id="gpnDrawerHelpBtn">💡 ' + esc(t('menu_help', 'Quick Help Guide')) + '</button>' +
      (!isStaff
        ? '<button type="button" class="gpn-drawer-item" id="gpnDrawerReportBtn">⚠ ' + esc(t('menu_report', 'Having trouble? Report an issue')) + '</button>'
        : '') +
      (user && user.userId
        ? '<button type="button" class="gpn-drawer-item danger" id="gpnDrawerLogoutBtn">🚪 ' + esc(t('logout', 'Logout')) + '</button>'
        : '');

    drawer.innerHTML =
      '<div class="gpn-drawer-head">' +
      '<a class="gpn-brand gpn-brand-home" href="' + esc(homeHref()) + '" style="text-decoration:none">' +
      '<img src="' + esc(URLS.LOGO) + '" alt="GPN" data-fallback-key="logo">' +
      '<div class="gpn-brand-text"><div class="gpn-brand-title">Guided Path Noida</div><div class="gpn-brand-sub">v' + esc(VERSION) + '</div></div>' +
      '</a>' +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="gpnDrawerCloseBtn" aria-label="Close menu">✕</button>' +
      '</div>' +
      '<div class="gpn-drawer-body">' +
      (user && user.userId
        ? '<div class="gpn-drawer-profile">' +
          '<div style="font-weight:800;color:var(--gpn-gold);font-size:1rem">' + esc(user.displayName || user.userId) + '</div>' +
          '<div class="gpn-muted" style="font-size:0.8rem;margin-top:2px">' + esc(user.userId) + ' • ' + esc(user.role) + (user.className ? ' • ' + esc(user.className) : '') + '</div>' +
          '</div>'
        : '') +
      dItemsHtml +
      '</div>';

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);
    sweepBrokenImages(drawer);

    function openDrawer() {
      backdrop.classList.add('open');
      drawer.classList.add('open');
      syncBodyScrollLock();
    }
    function closeDrawer() {
      backdrop.classList.remove('open');
      drawer.classList.remove('open');
      syncBodyScrollLock();
    }

    document.getElementById('gpnOpenMenuBtn').addEventListener('click', openDrawer);
    document.getElementById('gpnDrawerCloseBtn').addEventListener('click', closeDrawer);
    backdrop.addEventListener('click', closeDrawer);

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

  /* ==========================================================================
   * POST-LOGIN WHATSAPP SUPPORT WIDGET (Student / Parent Only)
   * ========================================================================== */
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
    btn.innerHTML = '💬 <span>WhatsApp Support</span>';
    btn.addEventListener('click', () => {
      const items = res.data.contacts.map((c) =>
        '<div class="gpn-card" style="margin-bottom:10px">' +
        '<div style="font-weight:800;color:var(--gpn-gold)">' + esc(c.fullName || c.displayName) + '</div>' +
        '<div class="gpn-muted" style="font-size:0.8rem">' + esc(c.displayName) + ' • ' + esc(c.email || '') + '</div>' +
        '<div class="gpn-flex gpn-mt-sm">' +
        '<a class="gpn-btn gpn-btn-ok gpn-btn-sm" target="_blank" rel="noopener noreferrer" href="' + esc(c.whatsappUrl) + '">💬 Chat on WhatsApp</a>' +
        '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="' + esc(resolvePage('digital/#about')) + '">About Faculty</a>' +
        '</div>' +
        '</div>'
      ).join('');
      openModal('💬 Guided Path Noida Support', items, { size: 'sm' });
    });
    document.body.appendChild(btn);
  }

  /* ==========================================================================
   * FEATURE 1: GLOBAL ADMIN-CONTROLLED SCROLLING HEADER MARQUEE (0ms Cache)
   * ========================================================================== */
  function extractMarqueeAnnouncements(bundle) {
    const anns = (bundle && Array.isArray(bundle.announcements)) ? bundle.announcements : [];
    return anns.filter((a) => {
      const mode = String(a.Display_Mode || '').trim().toUpperCase();
      if (mode === 'MARQUEE') return true;
      let surfaces = [];
      try {
        surfaces = Array.isArray(a.Target_Surfaces_JSON)
          ? a.Target_Surfaces_JSON
          : JSON.parse(String(a.Target_Surfaces_JSON || '[]'));
      } catch (e) {}
      return Array.isArray(surfaces) && surfaces.some((s) => String(s || '').trim().toUpperCase() === 'TOP_MARQUEE');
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
      const badge = (a.Is_Pinned === true || String(a.Is_Pinned || '').toUpperCase() === 'TRUE')
        ? '<span class="gpn-marquee-badge">PINNED</span>'
        : ((prio === 'URGENT' || prio === 'HIGH') ? '<span class="gpn-marquee-badge">' + esc(prio) + '</span>' : '');
      const ctaHtml = (ctaUrl && /^https:\/\//i.test(ctaUrl) && ctaLabel)
        ? ' <a href="' + esc(ctaUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(ctaLabel) + ' ↗</a>'
        : '';
      approxChars += title.length + String(a.Message || '').replace(/<[^>]+>/g, '').length + ctaLabel.length + 12;
      return (
        '<span class="gpn-marquee-item">' +
        badge +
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
      const topbar = document.querySelector('.gpn-topbar');
      if (!topbar || !topbar.parentNode) return;
      barEl = document.createElement('div');
      barEl.id = 'gpnMarqueeBar';
      barEl.className = 'gpn-marquee-bar gpn-no-print gpn-hidden';
      barEl.setAttribute('role', 'region');
      barEl.setAttribute('aria-label', 'Important Announcements');
      topbar.parentNode.insertBefore(barEl, topbar.nextSibling);
    }

    // 0ms Instant Paint from localStorage cache
    renderMarqueeDom(barEl, getCachedPublicBundle());

    // Single deduplicated background refresh
    getPublicBundle({
      onFresh: (fresh, changed) => {
        if (changed || !barEl.innerHTML) renderMarqueeDom(barEl, fresh);
      }
    });
  }

  /* ==========================================================================
   * RECTIFICATION D: DYNAMIC SOCIALS HYDRATOR (Zero Hardcoded Social Icons)
   * ========================================================================== */
  function renderSocialsIntoContainer(el, socials) {
    const mode = String(el.getAttribute('data-gpn-dynamic-socials') || 'pills').trim().toLowerCase();
    const list = Array.isArray(socials) ? socials.filter((s) => String(s.Status || 'ACTIVE').toUpperCase() === 'ACTIVE' && s.URL) : [];

    if (!list.length) {
      if (mode === 'cards') {
        el.innerHTML = '<p class="gpn-muted" style="margin:8px 0">Official social channels are managed directly from the GPN Admin Dashboard and will appear here automatically once added.</p>';
      } else {
        el.innerHTML = '';
        el.classList.add('gpn-hidden');
      }
      return;
    }

    el.classList.remove('gpn-hidden');
    if (mode === 'cards') {
      el.innerHTML =
        '<div class="gpn-social-card-grid">' +
        list.map((s) => {
          const pKey = String(s.Icon_Type || s.Platform || 'website').toLowerCase().replace(/\s+/g, '-');
          const iconSrc = String(s.Icon_URL || '').trim();
          return (
            '<a class="gpn-social-card" href="' + esc(s.URL) + '" target="_blank" rel="noopener noreferrer">' +
            imgWithFallback(iconSrc, pKey, s.Platform || s.Label || 'Channel') +
            '<div style="min-width:0">' +
            '<div style="font-weight:800;color:#FFFFFF;line-height:1.2">' + esc(s.Label || s.Platform) + '</div>' +
            '<div class="gpn-muted" style="font-size:0.76rem">' + esc(s.Platform || 'Official Link') + ' ↗</div>' +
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
          const iconSrc = String(s.Icon_URL || '').trim();
          return (
            '<a class="gpn-social-pill" href="' + esc(s.URL) + '" target="_blank" rel="noopener noreferrer" title="' + esc(s.Label || s.Platform) + '">' +
            imgWithFallback(iconSrc, pKey, s.Platform || 'Social') +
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

  /* ==========================================================================
   * CONTEXTUAL PLAIN POLICY LINKS & DYNAMIC / CUSTOM-HTML FOOTER (0ms Cache)
   * ========================================================================== */
  const POLICY_MAP = {
    fees: { label: 'Fee Payment Guide', labelHi: 'फीस भुगतान गाइड', hash: 'digital/#fees' },
    refunds: { label: 'Refund Policy', labelHi: 'रिफंड नीति', hash: 'digital/#refunds' },
    'exam-rules': { label: 'Online Exam Rules', labelHi: 'ऑनलाइन परीक्षा नियम', hash: 'digital/#exam-rules' },
    privacy: { label: 'Privacy Policy', labelHi: 'गोपनीयता नीति', hash: 'digital/#privacy' },
    disclaimer: { label: 'Disclaimer', labelHi: 'अस्वीकरण', hash: 'digital/#disclaimer' },
    about: { label: 'About GPN', labelHi: 'हमारे बारे में', hash: 'digital/#about' },
    contact: { label: 'Contact & Locate Us', labelHi: 'संपर्क और पता', hash: 'digital/#contact' },
    'online-presence': { label: 'Online Presence', labelHi: 'आधिकारिक चैनल', hash: 'digital/#online-presence' }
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

  function renderFooterDom(el, bundle, opts) {
    if (!el) return;
    const fc = (bundle && bundle.footer) ? bundle.footer : DEFAULT_PUBLIC_BUNDLE.footer;
    const brand = fc.brandTitle || 'Guided Path Noida';
    const tagline = fc.tagline || 'Learn • Practice • Grow | Sector 62, Noida';
    const copyright = fc.copyright || '© 2026 Guided Path Noida. All rights reserved.';
    const customHtml = String(fc.customHtml || '').trim();
    const showReport = opts.hideReport !== true;

    const reportStripHtml = showReport
      ? '<div class="gpn-report-strip">' +
        '<button type="button" class="gpn-report-link" data-gpn-report-trigger="Footer">⚠ ' + esc(t('menu_report', 'Having trouble? Report an issue')) + '</button>' +
        '</div>'
      : '';

    const copyrightHtml = '<div class="gpn-muted" style="font-size:0.76rem;margin-top:8px">' + esc(copyright) + '</div>';

    // Feature 2: Admin Custom HTML Footer takes priority when non-empty
    if (customHtml) {
      el.innerHTML =
        '<div class="gpn-footer-custom">' + sanitizeFooterHtml(customHtml) + '</div>' +
        reportStripHtml +
        copyrightHtml;
      sweepBrokenImages(el);
      return;
    }

    const links = (Array.isArray(fc.links) && fc.links.length)
      ? fc.links.slice()
      : DEFAULT_PUBLIC_BUNDLE.footer.links.slice();

    if (!links.some((l) => String(l.url || '').indexOf('www.guidedpathnoida.in') >= 0)) {
      links.push({ label: '🌐 Visit GPN Website ↗', url: URLS.WEBSITE, external: true });
    }

    const socials = Array.isArray(fc.socials) ? fc.socials : [];

    el.innerHTML =
      '<div style="font-weight:800;color:var(--gpn-gold);font-size:1rem">' + esc(brand) + '</div>' +
      '<div class="gpn-muted" style="margin-top:2px">' + esc(tagline) + '</div>' +
      '<div class="gpn-footer-links">' +
      links.map((l) => {
        const isExt = l.external || /^https:\/\/www\.guidedpathnoida\.in/i.test(String(l.url || ''));
        return '<a href="' + esc(l.url) + '"' + (isExt ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(l.label) + '</a>';
      }).join('') +
      '</div>' +
      (socials.length
        ? '<div class="gpn-footer-socials">' +
          socials.map((s) => {
            const pKey = String(s.Icon_Type || s.Platform || 'website').toLowerCase().replace(/\s+/g, '-');
            const iconSrc = String(s.Icon_URL || '').trim();
            return (
              '<a class="gpn-social-pill" href="' + esc(s.URL) + '" target="_blank" rel="noopener noreferrer" title="' + esc(s.Label || s.Platform) + '">' +
              imgWithFallback(iconSrc, pKey, s.Platform || 'Social') +
              '<span>' + esc(s.Label || s.Platform) + '</span>' +
              '</a>'
            );
          }).join('') +
          '</div>'
        : '') +
      reportStripHtml +
      copyrightHtml;

    sweepBrokenImages(el);
  }

  function initFooter(targetId, opts) {
    opts = opts || {};
    const el = document.getElementById(targetId || 'gpnFooter');
    if (!el) return;

    // 0ms Instant Paint from localStorage cache (zero cold-start lag)
    renderFooterDom(el, getCachedPublicBundle(), opts);

    // Single deduplicated silent background refresh
    getPublicBundle({
      onFresh: (fresh, changed) => {
        if (changed) renderFooterDom(el, fresh, opts);
      }
    });
  }

  /* ==========================================================================
   * OFFICIAL PURE-WHITE PDF STANDARD (A4 — ZERO Dark #0A192F Header Fills)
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
      '.box{border:1px solid #CBD5E1;border-radius:8px;padding:10px 12px;margin-bottom:12px;background:#FFFFFF;break-inside:avoid}' +
      '.meta{font-size:11.5px;color:#334155}' +
      'table{width:100%;border-collapse:collapse;margin:10px 0;font-size:12.5px;background:#FFFFFF}' +
      'th,td{border:1px solid #CBD5E1;padding:7px 9px;text-align:left;background:#FFFFFF;color:#111827;vertical-align:top}' +
      'thead th{background:#FFFFFF !important;color:#0A192F !important;font-weight:800;border-bottom:2px solid #0A192F !important}' +
      '.no-print{display:flex;justify-content:flex-end;gap:8px;padding:10px 20px;border-bottom:1px solid #E2E8F0;background:#F8FAFC}' +
      '.pbtn{padding:8px 16px;border-radius:8px;border:1px solid #0A192F;background:#FFFFFF;color:#0A192F;font-weight:700;cursor:pointer}' +
      '.pbtn-main{background:#0A192F;color:#FFFFFF}' +
      '@media print{.no-print{display:none !important}.wrap{padding:0}}';

    win.document.open();
    win.document.write(
      '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>' + esc(title || 'Guided Path Noida Document') + '</title>' +
      '<style>' + css + (opts.extraCss || '') + '</style></head><body>' +
      '<div class="no-print">' +
      '<button class="pbtn pbtn-main" onclick="window.print()">🖨️ Print / Save as PDF</button>' +
      '<button class="pbtn" onclick="window.close()">✕ Close</button>' +
      '</div>' +
      '<div class="wrap">' + bodyHtml + '</div>' +
      '</body></html>'
    );
    win.document.close();
  }

  /* ==========================================================================
   * PURE-SVG MINOR vs MAJOR PERFORMANCE TREND CHART (Zero External Libraries)
   * ========================================================================== */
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
    const gridClr = printMode ? '#E2E8F0' : 'rgba(148,184,230,0.16)';
    const textClr = printMode ? '#111827' : '#CBD5E1';
    const minorClr = printMode ? '#0369A1' : '#22D3EE';
    const majorClr = printMode ? '#B45309' : '#FACC15';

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

  /* ==========================================================================
   * PWA INSTALL PROMPT & ROOT-SCOPE SERVICE WORKER REGISTRATION (/sw.js)
   * ========================================================================== */
  let _deferredInstallPrompt = null;

  function isAppleTouchDevice() {
    try {
      const ua = String(navigator.userAgent || '');
      if (/iPad|iPhone|iPod/i.test(ua) && !window.MSStream) return true;
      // Modern iPadOS 13+ reports Macintosh in UA with multi-touch points
      if (navigator.platform === 'MacIntel' && Number(navigator.maxTouchPoints || 0) > 1) return true;
    } catch (e) {}
    return false;
  }

  function openIosInstallGuideModal() {
    const isHi = currentLang === 'hi';
    const title = isHi ? '📲 Guided Path Noida ऐप इंस्टॉल करें' : '📲 Install Guided Path Noida App';
    const html = isHi
      ? '<p class="gpn-muted" style="margin-top:0">iPhone और iPad में ब्राउज़र का ऑटो-इंस्टॉल पॉपअप नहीं आता। एक बार Share मेनू से जोड़ने पर यह बिना एड्रेस बार के फुल-स्क्रीन ऐप की तरह खुलेगा:</p>' +
        '<ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:10px">' +
        '<li>ब्राउज़र बार में <strong>Share आइकन (□↑)</strong> पर टैप करें <em>(iPad में ऊपर दाईं ओर / iPhone Safari में नीचे)</em>।</li>' +
        '<li>नीचे स्क्रॉल करके <strong>"Add to Home Screen"</strong> चुनें और फिर <strong>"Add"</strong> पर टैप करें।</li>' +
        '</ol>'
      : '<p class="gpn-muted" style="margin-top:0">iPhone and iPad do not show an automatic install popup. Adding it once from your browser Share menu installs it as a full-screen standalone app:</p>' +
        '<ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:10px">' +
        '<li>Tap the <strong>Share icon (□↑)</strong> in your browser bar <em>(top-right on iPad / bottom bar on iPhone Safari)</em>.</li>' +
        '<li>Scroll down, tap <strong>"Add to Home Screen"</strong>, and then tap <strong>"Add"</strong>.</li>' +
        '</ol>';
    const foot = '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" onclick="GPN.ui.closeModal()">' + (isHi ? 'समझ गया' : 'Got It') + '</button>';
    openModal(title, html, { size: 'sm', footerHtml: foot });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    _deferredInstallPrompt = e;
    window.dispatchEvent(new CustomEvent('gpn:installready'));
  });

  window.addEventListener('appinstalled', () => {
    _deferredInstallPrompt = null;
    const btn = document.getElementById('btnInstallApp');
    if (btn) btn.classList.add('gpn-hidden');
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
      // Native browser install prompt (Android/Desktop Chrome/Edge) always takes priority
      if (_deferredInstallPrompt) return true;
      // Guided 2-step install modal ONLY for iPhone/iPad where Apple blocks beforeinstallprompt
      return isAppleTouchDevice();
    },
    async promptInstall() {
      if (_deferredInstallPrompt) {
        _deferredInstallPrompt.prompt();
        const choice = await _deferredInstallPrompt.userChoice;
        _deferredInstallPrompt = null;
        return Boolean(choice && choice.outcome === 'accepted');
      }
      if (isAppleTouchDevice() && !pwa.isStandalone()) {
        openIosInstallGuideModal();
        return false;
      }
      toast('Use your browser menu → "Add to Home Screen" to install the GPN App.', 'info');
      return false;
    }
  };

  function registerSW() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    }
  }

  /* ==========================================================================
   * GLOBAL DELEGATED EVENT LISTENERS (Lang, Help (!), Password 👁, Esc, Report)
   * ========================================================================== */
  document.addEventListener('click', (e) => {
    const langBtn = e.target.closest('.gpn-lang-btn');
    if (langBtn && langBtn.dataset.lang) {
      setLang(langBtn.dataset.lang);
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
        pwBtn.textContent = isPw ? '🙈' : '👁';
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

  document.addEventListener('DOMContentLoaded', () => {
    applyI18nToDom(document);
    sweepBrokenImages(document);
    wireGlobalHomeNavigation();
  });

  window.addEventListener('load', () => {
    sweepBrokenImages(document);
  });

  /* ==========================================================================
   * EXPORT GLOBAL GPN NAMESPACE
   * ========================================================================== */
  global.GPN = {
    VERSION,
    API_URL,
    URLS,
    CLASSES,
    api,
    getBootstrap,
    getPublicBundle,
    getCachedPublicBundle,
    auth,
    cart,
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
    resolveAsset,
    resolvePage,
    ui: {
      esc,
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
      confirm: confirmDialog,
      helpIcon,
      openHelp,
      pwFieldHtml,
      imgWithFallback,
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
    registerSW
  };
})(window);
