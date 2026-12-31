/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/pages/page-login.js
 * Role: Student & Parent Login Page Controller
 *       - Role tab switching (STUDENT / PARENT) + ?role= & ?register=online
 *       - Credential sign-in (auth.login) with PENDING_APPROVAL & INACTIVE_90D
 *         reactivation flow
 *       - Clean 2-line bilingual Register Free CTA copy:
 *         "Register Now for Free" / "(No Credit Card Required)"
 *       - Live Office Hours sync from bootstrap/public bundle in Parent guidance
 *       - Bilingual EN/HI copy sync, contextual policy links & portal switcher
 *       - Coordinates pages/page-login-claim.js, pages/page-login-register.js &
 *         pages/page-login-gis.js
 *       - Strictly 4 honest button variants & zero visual inline styling
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN) +
 *           pages/page-login-claim.js + pages/page-login-register.js +
 *           pages/page-login-gis.js
 * ============================================================================ */

(function (global) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };
  const setText = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };
  const setHtml = (id, html) => { const el = $(id); if (el) el.innerHTML = html; };
  const toggleHidden = (id, hidden) => { const el = $(id); if (el) el.classList.toggle('gpn-hidden', hidden); };

  const getGpn = () => global.GPN || {};
  const getReg = () => global.GPN_LOGIN_REG || {};
  const getGis = () => global.GPN_LOGIN_GIS || {};
  const isHiLang = () => Boolean(getGpn().i18n && getGpn().i18n.getLang() === 'hi');

  const params = new URLSearchParams(global.location.search);
  const isEmbed = typeof getGpn().isEmbedMode === 'function' ? getGpn().isEmbedMode() : (params.get('embed') === '1');
  const initialRole = String(params.get('role') || 'student').toUpperCase() === 'PARENT' ? 'PARENT' : 'STUDENT';
  const startInReg = params.get('register') === 'online';

  let currentRole = initialRole;
  let selfRegEnabled = true;
  let inRegisterView = false;
  let inPromoteConfirmView = false;
  let booted = false;

  function showStatus(html, type) {
    const box = $('loginStatusBox');
    if (!box) return;
    box.className = 'gpn-mt gpn-alert' + (type ? ' gpn-alert-' + type : '');
    box.innerHTML = html;
  }

  function completeSessionRedirect(token, user) {
    const GPN = getGpn();
    if (isEmbed) {
      const breakoutUrl = 'https://my.guidedpathnoida.in/portal.html#gpn_token=' + encodeURIComponent(token);
      try {
        global.top.location.href = breakoutUrl;
      } catch (err) {
        global.open(breakoutUrl, '_top') || (global.location.href = breakoutUrl);
      }
      return;
    }
    GPN.auth.setSession(token, user);
    global.location.replace('./portal.html');
  }

  function syncTopbarHelpTopic(topic) {
    document.querySelectorAll('#gpnTopbarSlot [data-gpn-help]').forEach((el) => {
      el.setAttribute('data-gpn-help', topic);
    });
  }

  function getLiveOfficeHours(GPN, isHi) {
    if (GPN.ui && typeof GPN.ui.getOfficeHours === 'function') {
      return GPN.ui.getOfficeHours(isHi ? 'hi' : 'en');
    }
    return isHi
      ? (GPN.OFFICE_HOURS_HI || 'सोम–शनि: सुबह 8:00 – रात 10:00 | रवि: सुबह 10:00 – रात 8:00')
      : (GPN.OFFICE_HOURS || 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM');
  }

  function applyLoginLanguageCopy() {
    const GPN = getGpn();
    const { esc } = GPN.ui;
    const isHi = isHiLang();
    const isStu = currentRole === 'STUDENT';
    const liveHours = getLiveOfficeHours(GPN, isHi);

    setText('tabStudentLbl', isHi ? 'छात्र (Student)' : 'Student');
    setText('tabParentLbl', isHi ? 'अभिभावक (Parent)' : 'Parent');
    setHtml(
      'promoRegText',
      isHi
        ? '<span class="gpn-promo-title">अभी निःशुल्क रजिस्टर करें</span><span class="gpn-promo-sub">(कोई क्रेडिट कार्ड आवश्यक नहीं)</span>'
        : '<span class="gpn-promo-title">Register Now for Free</span><span class="gpn-promo-sub">(No Credit Card Required)</span>'
    );
    setText('stuGoogleOrSep', isStu ? (isHi ? 'या छात्र GOOGLE लॉगिन' : 'OR STUDENT GOOGLE SIGN IN') : (isHi ? 'या अभिभावक GOOGLE लॉगिन' : 'OR PARENT GOOGLE SIGN IN'));
    setText('stuGoogleLoginHint', isStu
      ? (isHi ? 'सक्रिय GPN छात्रों के लिए जिनका Gmail खाते से जुड़ा है (साझा परिवार ईमेल पर निजी पासवर्ड आवश्यक)।' : 'For active GPN Students with a linked Gmail (shared family emails prompt for your personal password).')
      : (isHi ? 'सक्रिय अभिभावक खातों के लिए — Google ईमेल सत्यापन के बाद Parent पासवर्ड अनिवार्य है।' : 'For active Parent accounts — requires your Parent personal password after Google verification.'));

    setText('lblQuickOtherPortal', isStu ? (isHi ? 'अभिभावक पोर्टल' : 'Parent Portal') : (isHi ? 'छात्र पोर्टल' : 'Student Portal'));
    const otherIco = $('icoQuickOtherPortal');
    if (otherIco && typeof GPN.r2IconUrl === 'function') {
      otherIco.src = GPN.r2IconUrl(isStu ? 'parent-portal.png' : 'student-portal.png');
      otherIco.setAttribute('data-fallback-key', isStu ? 'parent-portal' : 'student-portal');
    }
    setText('lblQuickStaffPortal', isHi ? 'स्टाफ / एडमिन' : 'Staff / Admin');
    setHtml('loginPolicyLinks', GPN.ui.contextualPolicyLinks(['courses', 'privacy', 'exam-rules', 'contact']));

    const loginId = $('loginId');
    const loginPw = $('loginPw');
    if (isStu) {
      setText('loginHeading', GPN.t('student_login_title', 'Student Portal Login'));
      setText('loginSubtext', isHi ? 'अपने आधिकारिक Student ID और पासवर्ड से लॉगिन करें' : 'Enter your official Student ID and password');
      setText('idLabel', GPN.t('student_id', 'Student ID'));
      if (loginId) loginId.placeholder = isHi ? 'अपनी Student ID दर्ज करें' : 'Enter your Student ID';
    } else {
      setText('loginHeading', GPN.t('parent_login_title', 'Parent Portal Login'));
      setText('loginSubtext', isHi ? 'अपनी Parent ID या पंजीकृत 10 अंकों के मोबाइल से लॉगिन करें' : 'Sign in with your Parent ID or registered 10-digit mobile');
      setText('idLabel', GPN.t('parent_id_or_mobile', 'Parent ID or 10-Digit Mobile'));
      if (loginId) loginId.placeholder = isHi ? 'Parent ID या 10 अंकों का मोबाइल दर्ज करें' : 'Enter Parent ID or 10-digit mobile';
    }
    if (loginPw) loginPw.placeholder = isHi ? 'अपना पासवर्ड दर्ज करें' : 'Enter your password';
    setHtml('loginSubmitBtn', '<span>' + esc(GPN.t('sign_in', 'Sign In \u00BB')) + '</span>');

    setText('infoOnlineTitleTxt', isHi ? 'ऑनलाइन छात्र (निःशुल्क खाता रजिस्ट्रेशन)' : 'Online Students (Free Account Registration)');
    setHtml('infoOnlineList', isHi
      ? '<li><strong>100% निःशुल्क रजिस्ट्रेशन:</strong> Google या WhatsApp से ऑनलाइन छात्र खाता बनाने के लिए कोई क्रेडिट या डेबिट कार्ड आवश्यक नहीं है — इससे आपका Online Dashboard और <a href="./resources.html">Resources Hub</a> खुलता है।</li>' +
        '<li><strong>वैकल्पिक सशुल्क सेवाएँ:</strong> पेड ऑनलाइन टेस्ट, टेस्ट पैक और <a href="./estore.html">GPN E-Store</a> की बुकलेट वैकल्पिक सशुल्क खरीदारी हैं जिन्हें आप कभी भी चुन सकते हैं।</li>' +
        '<li><strong>त्वरित सत्यापन:</strong> गाइडेड पाथ नोएडा टीम 24 घंटे के भीतर आपका खाता सक्रिय कर देती है। <a href="#register" id="inlineOpenRegLink">अभी निःशुल्क रजिस्टर करें &raquo;</a></li>'
      : '<li><strong>100% Free Registration:</strong> Create your Online Student account free with Google or WhatsApp (no credit/debit card required) to unlock your Online Dashboard &amp; <a href="./resources.html">Resources Hub</a>.</li>' +
        '<li><strong>Optional Paid Upgrades:</strong> Paid Online Exams, Test Packs, and <a href="./estore.html">GPN E-Store</a> study booklets are optional paid purchases you can choose anytime.</li>' +
        '<li><strong>Quick Activation:</strong> Verified &amp; activated by the Guided Path Noida team within 24 hours. <a href="#register" id="inlineOpenRegLink">Register Now for Free &raquo;</a></li>');

    setText('infoOfflineTitleTxt', isHi ? 'ऑफ़लाइन केंद्र के छात्र (सेक्टर 62, नोएडा)' : 'Offline Center Students (Sector 62, Noida)');
    setHtml('infoOfflineList', isHi
      ? '<li><strong>केंद्र द्वारा जारी लॉगिन:</strong> एडमिशन फॉर्म व अभिभावक सहमति के बाद आपकी ID व पासवर्ड सेक्टर 62 केंद्र पर दिए जाते हैं — ऑफ़लाइन डैशबोर्ड के लिए अलग रजिस्ट्रेशन की ज़रूरत नहीं है। नए प्रवेश हेतु <a href="./digital/#courses">कोर्स व फीस</a> या <a href="./digital/#contact">संपर्क करें</a> देखें।</li>' +
        '<li><strong>ऑनलाइन सुविधा भी चाहिए?</strong> मौजूदा ऑफ़लाइन छात्र ऊपर <a href="#register" id="inlineUpgradeLink">निःशुल्क रजिस्टर करें</a> में अपने Google खाते से सत्यापन करें — मोबाइल व मौजूदा पासवर्ड पुष्टि करते ही उसी ID पर <strong>Offline + Online मास्टर डैशबोर्ड तुरंत सक्रिय</strong> हो जाएगा।</li>'
      : '<li><strong>Center-Issued Login:</strong> Your Student ID &amp; Password are issued at the Sector 62 center after admission &amp; parent consent — no self-registration is needed for your Offline dashboard. See <a href="./digital/#courses">Courses &amp; Fees</a> or <a href="./digital/#locate">Locate Us</a> for center admissions.</li>' +
        '<li><strong>Want Online Access Too?</strong> Existing Offline students can open <a href="#register" id="inlineUpgradeLink">Register Now for Free</a> and tap <strong>Register with Google</strong> — after verifying your phone &amp; existing password, your same ID is <strong>instantly upgraded</strong> to the unified <strong>Offline + Online Master Dashboard</strong>.</li>');

    setText('infoParentTitleTxt', isHi ? 'अभिभावक पोर्टल (Parent Portal)' : 'Parent Portal Access');
    setHtml('infoParentList', isHi
      ? '<li>अपनी आधिकारिक <strong>Parent ID</strong>, पंजीकृत <strong>10 अंकों के मोबाइल नंबर</strong>, या <strong>Continue with Google + Parent पासवर्ड</strong> से लॉगिन करें।</li>' +
        '<li>एक ही खाते से अपने सभी बच्चों की उपस्थिति, लाइव शेड्यूल, मासिक 5-टेस्ट प्रगति, ऑनलाइन टेस्ट परिणाम, <a href="./digital/#fees">GPN Center Fees</a> (Razorpay भुगतान) और <a href="./estore.html">E-Store</a> कार्ट देखें।</li>' +
        '<li>सहायता हेतु <a href="./digital/#contact">संपर्क करें</a> (कार्यालय समय: ' + esc(liveHours) + ')।</li>'
      : '<li>Sign in with your official <strong>Parent ID</strong>, registered <strong>10-digit mobile number</strong>, or <strong>Continue with Google + Parent password</strong>.</li>' +
        '<li>Track all linked children from one account — daily attendance, live schedules, Monthly 5-Test progress, online test results, <a href="./digital/#fees">GPN Center Fees</a> (secure Razorpay payment), and child <a href="./estore.html">E-Store</a> cart approvals.</li>' +
        '<li>Need help? Visit <a href="./digital/#contact">Contact Us</a> (Office Hours: ' + esc(liveHours) + ').</li>');

    ['inlineOpenRegLink', 'inlineUpgradeLink'].forEach((lid) => {
      on(lid, 'click', (ev) => { ev.preventDefault(); showRegisterMode(); });
    });

    setText('regHeadingTxt', isHi ? 'ऑनलाइन छात्र रजिस्ट्रेशन' : 'Online Student Registration');
    setText('btnBackToLogin', GPN.t('back_login', '\u00AB Back to Login'));
    setText('gRegBadge', isHi ? 'सबसे तेज़ · Google से रजिस्टर करें' : 'Fastest · Register with Google');
    setText('gRegSub', isHi ? 'अपने सत्यापित Gmail से रजिस्टर करें — मौजूदा छात्रों को बिना कोई निजी डेटा दिखाए सुरक्षित रूप से अपग्रेड किया जाता है।' : 'Uses your verified Gmail — existing Offline/Online students are detected securely with zero data exposure.');
    setText('regOrSep', isHi ? 'या WHATSAPP OTP से रजिस्टर करें' : 'OR REGISTER WITH WHATSAPP OTP');
    setText('promoteHeading', isHi ? 'खाता स्वामित्व की पुष्टि करें' : 'Confirm Account Ownership');
    setText('promoteHintTitle', isHi ? 'मौजूदा खाता मिला — अंतिम सत्यापन' : 'Existing Account Matched — Final Verification');
    setText('promoteHintDesc', isHi ? '100% स्वामित्व पुष्टि के लिए नीचे अपना मौजूदा गाइडेड पाथ नोएडा पासवर्ड दर्ज करें। आपकी वही Student ID और पासवर्ड बने रहेंगे तथा आपका खाता स्वतः Offline + Online मास्टर डैशबोर्ड में अपग्रेड होकर लॉगिन हो जाएगा।' : 'Enter your existing Guided Path Noida account password below to verify 100% ownership. Your same Student ID and password will remain unchanged, and your account will automatically be promoted to Unified Master Access (Offline + Online) and signed in.');
    setText('lblPromotePw', isHi ? 'मौजूदा खाता पासवर्ड' : 'Existing Account Password');
  }

  function applyRoleUI() {
    if (inPromoteConfirmView) return;
    const isStu = currentRole === 'STUDENT';
    const tabS = $('tabStudent');
    const tabP = $('tabParent');
    if (tabS) { tabS.classList.toggle('active', isStu); tabS.setAttribute('aria-selected', isStu ? 'true' : 'false'); }
    if (tabP) { tabP.classList.toggle('active', !isStu); tabP.setAttribute('aria-selected', !isStu ? 'true' : 'false'); }

    const gis = getGis();
    if (typeof gis.clearGooglePwGate === 'function') gis.clearGooglePwGate();
    syncTopbarHelpTopic(isStu ? 'student-login' : 'parent-login');
    applyLoginLanguageCopy();

    if (!inRegisterView) {
      toggleHidden('btnOpenSelfReg', !(isStu && selfRegEnabled));
      toggleHidden('studentGoogleLoginWrap', false);
      toggleHidden('studentInfoCards', !isStu);
      toggleHidden('parentInfoCard', isStu);
      if (typeof gis.mountLoginButton === 'function') gis.mountLoginButton();
    }
  }

  function showLoginMode(preserveStatus) {
    inRegisterView = false;
    inPromoteConfirmView = false;
    toggleHidden('promoteConfirmCard', true);
    toggleHidden('registerCard', true);
    toggleHidden('loginCard', false);
    const zm = $('gpnZoneMiddle');
    if (zm && !isEmbed && zm.innerHTML.trim()) zm.classList.remove('gpn-hidden');
    if (!preserveStatus) { toggleHidden('loginStatusBox', true); setHtml('loginStatusBox', ''); }
    applyRoleUI();
  }

  function showRegisterMode() {
    inRegisterView = true;
    inPromoteConfirmView = false;
    const gis = getGis();
    if (typeof gis.clearGooglePwGate === 'function') gis.clearGooglePwGate();
    ['promoteConfirmCard', 'btnOpenSelfReg', 'loginCard', 'studentInfoCards', 'parentInfoCard', 'gpnZoneMiddle']
      .forEach((id) => toggleHidden(id, true));
    toggleHidden('registerCard', false);
    toggleHidden('regDisabledBox', selfRegEnabled);
    toggleHidden('regFormWrap', !selfRegEnabled);
    syncTopbarHelpTopic('student-login');
    if (selfRegEnabled && typeof gis.mountRegisterButton === 'function') gis.mountRegisterButton();
    global.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function enterPromoteConfirmMode() {
    inPromoteConfirmView = true;
    inRegisterView = false;
    const gis = getGis();
    if (typeof gis.clearGooglePwGate === 'function') gis.clearGooglePwGate();
    ['btnOpenSelfReg', 'loginCard', 'registerCard', 'studentInfoCards', 'parentInfoCard', 'gpnZoneMiddle']
      .forEach((id) => toggleHidden(id, true));
    toggleHidden('promoteConfirmCard', false);
    global.setTimeout(() => { try { const p = $('promotePw'); if (p) p.focus(); } catch (e) {} }, 80);
  }

  function bindLoginEvents() {
    const GPN = getGpn();
    const { esc, toast } = GPN.ui;

    on('tabStudent', 'click', () => { currentRole = 'STUDENT'; toggleHidden('loginStatusBox', true); applyRoleUI(); });
    on('tabParent', 'click', () => { currentRole = 'PARENT'; toggleHidden('loginStatusBox', true); applyRoleUI(); });
    on('btnQuickOtherPortal', 'click', () => {
      currentRole = currentRole === 'STUDENT' ? 'PARENT' : 'STUDENT';
      toggleHidden('loginStatusBox', true);
      applyRoleUI();
      global.scrollTo({ top: 0, behavior: 'smooth' });
    });
    on('btnOpenSelfReg', 'click', showRegisterMode);
    on('btnBackToLogin', 'click', () => {
      const reg = getReg();
      if (typeof reg.resetGoogleRegState === 'function') reg.resetGoogleRegState();
      showLoginMode(false);
    });

    const loginForm = $('loginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const gis = getGis();
        if (typeof gis.clearGooglePwGate === 'function') gis.clearGooglePwGate();
        toggleHidden('loginStatusBox', true);
        const idInp = $('loginId');
        const pwInp = $('loginPw');
        const identifier = idInp ? idInp.value.trim() : '';
        const password = pwInp ? pwInp.value : '';
        if (!identifier || !password) return;

        const btn = $('loginSubmitBtn');
        if (btn) { btn.disabled = true; btn.textContent = GPN.t('signing_in', 'Signing in...'); }

        const res = await GPN.api('auth.login', { portal: currentRole, identifier, password }, { silentAuthRedirect: true });
        if (btn) { btn.disabled = false; btn.innerHTML = '<span>' + esc(GPN.t('sign_in', 'Sign In \u00BB')) + '</span>'; }

        if (!res || !res.ok) {
          if (res && res.code === 'PENDING_APPROVAL') {
            return showStatus('<strong>Verification Pending:</strong> ' + esc(res.error || 'Your online registration is awaiting Guided Path Noida Admin approval (typically within 24 hours).'), 'warn');
          }
          if (res && res.code === 'INACTIVE_90D') {
            const sid = (res.extra && res.extra.studentId) || identifier.toUpperCase();
            const already = Boolean(res.extra && res.extra.reactivationRequestedAt);
            showStatus(
              '<div><strong>Account Paused (90-Day Inactivity):</strong> ' + esc(res.error) + '</div>' +
              (already
                ? '<div class="gpn-mt-sm">Reactivation request already logged on ' + esc(res.extra.reactivationRequestedAt) + '.</div>'
                : '<div class="gpn-mt-sm"><button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnReqReactivate">' + esc(GPN.t('request_reactivation', 'Request Reactivation')) + '</button></div>'),
              'warn'
            );
            on('btnReqReactivate', 'click', async () => {
              const rBtn = $('btnReqReactivate');
              if (rBtn) { rBtn.disabled = true; rBtn.textContent = 'Sending request...'; }
              const rr = await GPN.api('auth.requestReactivation', { studentId: sid }, { silentAuthRedirect: true });
              if (rr && rr.ok) showStatus(esc((rr.data && rr.data.message) || 'Reactivation request sent to Guided Path Noida Admin.'), 'ok');
              else {
                if (rBtn) { rBtn.disabled = false; rBtn.textContent = GPN.t('request_reactivation', 'Request Reactivation'); }
                toast((rr && rr.error) || 'Could not send request.', 'err');
              }
            });
            return;
          }
          return showStatus(esc((res && res.error) || 'Invalid credentials. Please check and try again.'), 'err');
        }
        completeSessionRedirect(res.data.token, res.data.user);
      });
    }
  }

  async function boot() {
    if (booted) return;
    booted = true;

    const GPN = getGpn();
    if (isEmbed) {
      document.body.classList.add('is-embed');
    } else {
      GPN.renderTopbar('gpnTopbarSlot', { helpTopic: initialRole === 'PARENT' ? 'parent-login' : 'student-login' });
      GPN.initWidgets('LOGIN');
      GPN.initMarquee('gpnMarqueeBar');
      GPN.initFooter('gpnFooter');
    }
    GPN.registerSW();

    const existingUser = GPN.auth && GPN.auth.getUser ? GPN.auth.getUser() : null;
    const reg = getReg();
    const gis = getGis();
    const hasPendingPromote = Boolean(typeof reg.readPendingPromote === 'function' && reg.readPendingPromote());
    if (!isEmbed && !hasPendingPromote && GPN.auth && GPN.auth.getToken() && existingUser && existingUser.role) {
      if (['STUDENT', 'PARENT'].includes(existingUser.role)) {
        global.location.replace('./portal.html');
        return;
      }
    }

    const clsOpts = GPN.ui.classOptionsHtml('', { placeholder: 'Select Class' });
    setHtml('regClass', clsOpts);
    setHtml('gRegClass', clsOpts);

    if (typeof gis.init === 'function') {
      gis.init({
        getRole: () => currentRole,
        isRegisterView: () => inRegisterView,
        isSelfRegEnabled: () => selfRegEnabled,
        showStatus,
        showRegisterMode,
        completeSessionRedirect
      });
    }

    if (typeof reg.init === 'function') {
      reg.init({
        isEmbed,
        completeSessionRedirect,
        showLoginMode,
        showStatus,
        setCurrentRole: (r) => { currentRole = r; },
        setLoginId: (v) => { const el = $('loginId'); if (el) el.value = v; },
        clearLoginPw: () => { const el = $('loginPw'); if (el) el.value = ''; },
        focusLoginId: () => { try { const el = $('loginId'); if (el) el.focus(); } catch (e) {} },
        focusLoginPw: () => { try { const el = $('loginPw'); if (el) el.focus(); } catch (e) {} },
        onPromoteCancelled: () => showLoginMode(false)
      });
    }

    bindLoginEvents();

    if (hasPendingPromote) {
      applyLoginLanguageCopy();
      enterPromoteConfirmMode();
    } else if (startInReg) {
      applyLoginLanguageCopy();
      showRegisterMode();
    } else {
      applyRoleUI();
    }

    GPN.getBootstrap().then((bootCfg) => {
      if (bootCfg) {
        if (GPN.ui && typeof GPN.ui.setOfficeHours === 'function') {
          GPN.ui.setOfficeHours(bootCfg);
        }
        selfRegEnabled = bootCfg.onlineSelfRegEnabled !== false;
        const cid = bootCfg.googleClientId || bootCfg.googleOAuthClientId || bootCfg.GOOGLE_OAUTH_CLIENT_ID || '';
        if (cid && typeof gis.setClientId === 'function') gis.setClientId(cid);
      }
      if (inPromoteConfirmView) return;
      if (inRegisterView || startInReg) showRegisterMode();
      else applyRoleUI();
    });

    global.addEventListener('gpn:langchange', applyLoginLanguageCopy);
    global.addEventListener('gpn:officehours', applyLoginLanguageCopy);
    if (GPN.ui && typeof GPN.ui.sweepBrokenImages === 'function') GPN.ui.sweepBrokenImages(document);
  }

  if (typeof global.GPN_READY === 'function') {
    global.GPN_READY(boot);
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
