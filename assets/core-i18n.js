/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.19)
 * File: gpn-hub/assets/core-i18n.js
 * Role: File 2 of 4 Static Core Split — Bilingual EN | हिन्दी Dictionary,
 *       All 13 Bilingual Arrow-List Help Topics, DOM i18n Engine, Language
 *       Switcher & Async Language Pack Loader.
 * Requires: assets/core-registry.js (window.GPN_REGISTRY)
 * Exposes:  window.GPN_I18N
 * ============================================================================ */

(function (global) {
  'use strict';

  const REG = global.GPN_REGISTRY || {};
  const URLS = REG.URLS || {};
  const LANG_KEY = (REG.STORAGE_KEYS && REG.STORAGE_KEYS.LANG_KEY) || 'gpn_lang';

  /* Lightweight local helpers so core-i18n.js is self-sufficient */
  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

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

  /* ==========================================================================
   * 01. BILINGUAL EN | हिन्दी DICTIONARY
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

  /* ==========================================================================
   * 02. ALL 13 BILINGUAL ARROW-LIST HELP TOPICS (»)
   *     Permanent Office Hours: Mon–Sat 8:00 AM – 10:00 PM | Sun 10:00 AM – 8:00 PM
   *     Zero personal staff phone numbers or staff IDs in public Help.
   * ========================================================================== */
  function hLink(pageOrUrl, label, external) {
    const href = external ? pageOrUrl : resolvePage(pageOrUrl);
    return '<a href="' + esc(href) + '"' + (external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(label) + '</a>';
  }

  function buildHelpTopics() {
    const siteUrl = URLS.WEBSITE || 'https://www.guidedpathnoida.in';
    const siteLbl = URLS.WEBSITE_LABEL || 'www.GuidedPathNoida.in';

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
          'Use the category filter buttons to jump quickly to any subject hub, then tap any card to open the full study material on ' + hLink(siteUrl, siteLbl, true) + '.',
          'Looking for structured offline coaching or premium exam booklets? Explore ' + hLink('digital/#courses', 'Courses & Fees') + ' or visit ' + hLink('estore.html', 'GPN E-Store') + '.',
          'Office Hours: Mon–Sat 8:00 AM – 10:00 PM | Sun 10:00 AM – 8:00 PM.'
        ],
        hi: [
          'गाइडेड पाथ नोएडा द्वारा तैयार निःशुल्क CBSE/NCERT नोट्स, समाधान, हिंदी व अंग्रेज़ी व्याकरण हब, अभ्यास टेस्ट और वर्कशीट यहाँ पढ़ें।',
          'विषय फ़िल्टर से अपना हब चुनें और किसी भी कार्ड पर टैप करके ' + hLink(siteUrl, siteLbl, true) + ' पर पूरी अध्ययन सामग्री खोलें।',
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
          'Tap <strong>Print / Save PDF</strong> inside any article header for a pure-white A4 copy, or tap <strong>View on Official Website</strong> for the full descriptive version on ' + hLink(siteUrl, siteLbl, true) + '.',
          'Office Hours (Sector 62, Noida): Mon–Sat 8:00 AM – 10:00 PM | Sun 10:00 AM – 8:00 PM.'
        ],
        hi: [
          'मोबाइल पर ऊपर की पट्टी या डेस्कटॉप पर बाएँ मेनू से ' + hLink('digital/#courses', 'कोर्स व फीस') + ', ' + hLink('digital/#fees', 'फीस गाइड') + ', ' + hLink('digital/#exam-rules', 'ऑनलाइन परीक्षा नियम') + ', ' + hLink('digital/#refunds', 'रिफंड नीति') + ', ' + hLink('digital/#contact', 'संपर्क करें') + ', ' + hLink('digital/#locate', 'लोकेशन') + ' और ' + hLink('digital/#online-channels', 'ऑनलाइन चैनल') + ' पढ़ें।',
          'किसी भी पेज के ऊपर <strong>Print / Save PDF</strong> से प्रिंट कॉपी बनाएं या <strong>View on Official Website</strong> से ' + hLink(siteUrl, siteLbl, true) + ' पर विस्तृत लेख पढ़ें।',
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

  /* ==========================================================================
   * 03. LANGUAGE STATE, DOM HYDRATOR & PLUGGABLE PACK LOADER
   * ========================================================================== */
  let currentLang = 'en';
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'hi' || saved === 'en') currentLang = saved;
  } catch (e) {}

  function getLang() {
    return currentLang;
  }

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
   * 04. EXPORT GLOBAL GPN_I18N NAMESPACE
   * ========================================================================== */
  global.GPN_I18N = {
    I18N_DICT,
    getLang,
    setLang,
    t,
    apply: applyI18nToDom,
    applyI18nToDom,
    switchHtml: renderLangSwitchHtml,
    renderLangSwitchHtml,
    loadPack: loadLangPack,
    loadLangPack,
    buildHelpTopics
  };
})(window);
