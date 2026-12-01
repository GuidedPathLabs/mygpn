/* ============================================================================
 * GPN CENTRAL SYSTEM 2026 — Blogger Student Discussion Widget (#42)
 * Hosted at: https://my.guidedpathnoida.in/assets/gpn-comments.js
 * API Edge:  https://comments.guidedpathnoida.in (Cloudflare Worker + D1)
 *
 * Security & Performance Guarantees:
 *  - Zero external dependencies, zero admin tokens, zero secrets
 *  - Strict ONE POST = ONE LABEL eligibility verification before rendering
 *  - All user-submitted text rendered strictly via textContent (XSS-proof)
 *  - Enforces server PENDING queue, honeypot, and client-side PII warning
 *  - Dynamically loads scoped gpn-comments.css ONLY when post is eligible
 * ============================================================================ */

(function () {
  'use strict';

  var root = document.getElementById('gpn-discussion-root');
  if (!root || root.dataset.gpncBooted === '1') return;
  root.dataset.gpncBooted = '1';

  var POST_ID = String(root.dataset.postId || '').trim();
  var POST_URL = String(root.dataset.postUrl || window.location.href).trim();
  var POST_TITLE = String(root.dataset.postTitle || document.title || '').trim();
  var POST_LABEL = String(root.dataset.postLabel || '').trim();
  var API_BASE = String(root.dataset.apiBase || 'https://comments.guidedpathnoida.in').replace(/\/+$/, '');
  var CSS_URL = String(root.dataset.cssUrl || 'https://my.guidedpathnoida.in/assets/gpn-comments.css?v=2026.2.0');

  if (!POST_ID || !POST_LABEL) {
    root.style.display = 'none';
    return;
  }

  var LOCKED_CLASSES = [
    'Nursery', 'LKG', 'UKG',
    'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
    'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
    'Class 11', 'Class 12'
  ];

  var LIKED_KEY = 'gpnc_liked_ids_v1';
  var CLIENT_TOK_KEY = 'gpnc_client_tok_v1';

  var state = {
    page: 1,
    pageSize: 15,
    totalPages: 1,
    total: 0,
    maxDepth: 1,
    items: [],
    cssLoaded: false,
    replyOpenFor: null
  };

  /* ---- Safe Storage & Utility Helpers ---- */
  function getClientToken() {
    try {
      var tok = localStorage.getItem(CLIENT_TOK_KEY);
      if (!tok) {
        tok = 'gpn_' + Math.random().toString(36).slice(2) + '_' + Date.now().toString(36);
        localStorage.setItem(CLIENT_TOK_KEY, tok);
      }
      return tok;
    } catch (e) {
      return 'gpn_session_' + Date.now().toString(36);
    }
  }

  function getLikedSet() {
    try {
      var arr = JSON.parse(localStorage.getItem(LIKED_KEY) || '[]');
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (e) {
      return new Set();
    }
  }

  function markLikedLocal(id) {
    try {
      var set = getLikedSet();
      set.add(id);
      localStorage.setItem(LIKED_KEY, JSON.stringify(Array.from(set).slice(-300)));
    } catch (e) {}
  }

  function deriveClassFromLabel(label) {
    var lower = String(label || '').toLowerCase();
    for (var i = 0; i < LOCKED_CLASSES.length; i++) {
      if (lower.indexOf(LOCKED_CLASSES[i].toLowerCase()) >= 0) return LOCKED_CLASSES[i];
    }
    return '';
  }

  function containsMinorPii(text) {
    var s = String(text || '');
    if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(s)) return true;
    if (/(?:\+?91[\s-]?)?[6-9]\d{9}\b/.test(s)) return true;
    return false;
  }

  function injectStylesheet() {
    if (state.cssLoaded) return;
    state.cssLoaded = true;
    if (document.getElementById('gpnc-widget-css')) return;
    var link = document.createElement('link');
    link.id = 'gpnc-widget-css';
    link.rel = 'stylesheet';
    link.href = CSS_URL;
    document.head.appendChild(link);
  }

  /* ---- DOM Element Builder (Strict textContent — Zero innerHTML for User Data) ---- */
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function buildClassSelect(preselected) {
    var sel = el('select', 'gpnc-select');
    sel.setAttribute('aria-label', 'Select Class');
    var defOpt = el('option', '', 'Class (Optional)');
    defOpt.value = '';
    sel.appendChild(defOpt);
    LOCKED_CLASSES.forEach(function (cls) {
      var opt = el('option', '', cls);
      opt.value = cls;
      if (cls === preselected) opt.selected = true;
      sel.appendChild(opt);
    });
    return sel;
  }

  /* ---- API Transport ---- */
  function fetchComments(page) {
    var url =
      API_BASE + '/api/public/comments' +
      '?postId=' + encodeURIComponent(POST_ID) +
      '&label=' + encodeURIComponent(POST_LABEL) +
      '&page=' + encodeURIComponent(String(page || 1));

    return fetch(url, { method: 'GET', mode: 'cors' })
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false, error: 'Unable to connect to GPN Discussions right now.' }; });
  }

  function postComment(payload) {
    return fetch(API_BASE + '/api/public/comments', {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false, error: 'Network error while submitting your question. Please retry.' }; });
  }

  function postLike(commentId) {
    return fetch(API_BASE + '/api/public/like', {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ commentId: commentId, clientToken: getClientToken() })
    })
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false }; });
  }

  /* ---- Submission Form Builder (Used for Root Questions & Inline Replies) ---- */
  function buildSubmissionForm(parentId, onCancel) {
    var isReply = Boolean(parentId);
    var form = el('form', isReply ? 'gpnc-form gpnc-reply-form' : 'gpnc-form');

    var row = el('div', 'gpnc-form-row');

    var nameInput = el('input', 'gpnc-input');
    nameInput.type = 'text';
    nameInput.required = true;
    nameInput.minLength = 2;
    nameInput.maxLength = 60;
    nameInput.placeholder = 'Your Display Name (e.g. Aarav S.) *';
    nameInput.setAttribute('aria-label', 'Display Name');
    row.appendChild(nameInput);

    var classSelect = null;
    if (!isReply) {
      classSelect = buildClassSelect(deriveClassFromLabel(POST_LABEL));
      row.appendChild(classSelect);
    }
    form.appendChild(row);

    // Hidden Honeypot (Never visible to real students)
    var hp = el('input', 'gpnc-hp');
    hp.type = 'text';
    hp.name = 'website';
    hp.tabIndex = -1;
    hp.autocomplete = 'off';
    hp.setAttribute('aria-hidden', 'true');
    form.appendChild(hp);

    var textarea = el('textarea', 'gpnc-textarea');
    textarea.required = true;
    textarea.minLength = 5;
    textarea.maxLength = 1500;
    textarea.rows = isReply ? 3 : 4;
    textarea.placeholder = isReply
      ? 'Write a helpful reply... (no phone numbers or emails)'
      : 'Ask a doubt or share a question about this lesson... (no phone numbers or emails)';
    textarea.setAttribute('aria-label', isReply ? 'Reply' : 'Question or Comment');
    form.appendChild(textarea);

    var metaRow = el('div', 'gpnc-form-footer');
    var charNote = el('span', 'gpnc-char-count', '0 / 1500 • Moderated by GPN Teachers');
    textarea.addEventListener('input', function () {
      charNote.textContent = textarea.value.length + ' / 1500 • Moderated by GPN Teachers';
    });
    metaRow.appendChild(charNote);

    var btnGroup = el('div', 'gpnc-btn-group');
    if (isReply && typeof onCancel === 'function') {
      var cancelBtn = el('button', 'gpnc-btn gpnc-btn-ghost', 'Cancel');
      cancelBtn.type = 'button';
      cancelBtn.addEventListener('click', onCancel);
      btnGroup.appendChild(cancelBtn);
    }
    var submitBtn = el('button', 'gpnc-btn gpnc-btn-gold', isReply ? 'Submit Reply' : 'Post Question / Comment');
    submitBtn.type = 'submit';
    btnGroup.appendChild(submitBtn);
    metaRow.appendChild(btnGroup);
    form.appendChild(metaRow);

    var feedback = el('div', 'gpnc-feedback gpnc-hidden');
    form.appendChild(feedback);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      feedback.className = 'gpnc-feedback gpnc-hidden';
      feedback.textContent = '';

      var author = nameInput.value.trim();
      var text = textarea.value.trim();

      if (author.length < 2) {
        feedback.className = 'gpnc-feedback gpnc-err';
        feedback.textContent = 'Please enter your display name (at least 2 characters).';
        return;
      }
      if (text.length < 5) {
        feedback.className = 'gpnc-feedback gpnc-err';
        feedback.textContent = 'Please write at least 5 characters.';
        return;
      }
      if (containsMinorPii(author) || containsMinorPii(text)) {
        feedback.className = 'gpnc-feedback gpnc-err';
        feedback.textContent = 'For student safety, please do not include phone numbers or email addresses.';
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting...';

      postComment({
        post_id: POST_ID,
        post_url: POST_URL,
        post_title: POST_TITLE,
        post_label: POST_LABEL,
        class_name: classSelect ? classSelect.value : deriveClassFromLabel(POST_LABEL),
        parent_id: parentId || null,
        author_name: author,
        content_text: text,
        website: hp.value
      }).then(function (res) {
        submitBtn.disabled = false;
        submitBtn.textContent = isReply ? 'Submit Reply' : 'Post Question / Comment';

        if (!res || !res.ok) {
          feedback.className = 'gpnc-feedback gpnc-err';
          feedback.textContent = (res && res.error) ? res.error : 'Could not submit right now. Please retry.';
          return;
        }

        nameInput.value = '';
        textarea.value = '';
        charNote.textContent = '0 / 1500 • Moderated by GPN Teachers';
        feedback.className = 'gpnc-feedback gpnc-ok';
        feedback.textContent = (res.data && res.data.message)
          ? res.data.message
          : 'Thank you! Your question/comment has been submitted for teacher review and will appear once approved.';
      });
    });

    return form;
  }

  /* ---- Render Single Comment / Official Teacher Reply Card ---- */
  function buildCommentNode(item, isReply, likedSet) {
    var isOfficial = Number(item.is_official_teacher_answer) === 1;
    var isPinned = Number(item.is_pinned) === 1;

    var cardClass = 'gpnc-item';
    if (isReply) cardClass += ' gpnc-is-reply';
    if (isOfficial) cardClass += ' gpnc-is-official';
    if (isPinned && !isReply) cardClass += ' gpnc-is-pinned';

    var card = el('article', cardClass);

    var head = el('div', 'gpnc-item-head');
    var authorBlock = el('div', 'gpnc-author-block');

    var avatarText = String(item.author_name || 'S').trim().charAt(0).toUpperCase() || 'S';
    var avatar = el('span', isOfficial ? 'gpnc-avatar gpnc-avatar-gold' : 'gpnc-avatar', isOfficial ? '★' : avatarText);
    authorBlock.appendChild(avatar);

    var nameWrap = el('div', 'gpnc-author-meta');
    var nameLine = el('div', 'gpnc-author-line');
    nameLine.appendChild(el('strong', 'gpnc-author-name', item.author_name || 'Student'));

    if (isOfficial) {
      nameLine.appendChild(el('span', 'gpnc-badge gpnc-badge-official', '★ Official Teacher Answer'));
    } else if (item.class_name) {
      nameLine.appendChild(el('span', 'gpnc-badge gpnc-badge-class', item.class_name));
    }

    if (isPinned && !isReply) {
      nameLine.appendChild(el('span', 'gpnc-badge gpnc-badge-pin', '📌 Pinned'));
    }

    nameWrap.appendChild(nameLine);
    nameWrap.appendChild(el('div', 'gpnc-date', item.created_at_ist || ''));
    authorBlock.appendChild(nameWrap);
    head.appendChild(authorBlock);
    card.appendChild(head);

    // Strictly textContent — XSS immune
    var bodyText = el('div', 'gpnc-content', item.content_text || '');
    card.appendChild(bodyText);

    // Footer Actions: Like + Reply Count / Reply Button
    var actions = el('div', 'gpnc-actions');

    var alreadyLiked = likedSet.has(item.id);
    var likeBtn = el('button', alreadyLiked ? 'gpnc-act-btn gpnc-liked' : 'gpnc-act-btn');
    likeBtn.type = 'button';
    var likeCountNum = Number(item.like_count || 0);
    likeBtn.textContent = '👍 Helpful (' + likeCountNum + ')';
    likeBtn.disabled = alreadyLiked;
    likeBtn.addEventListener('click', function () {
      likeBtn.disabled = true;
      postLike(item.id).then(function (r) {
        if (r && r.ok && r.data) {
          markLikedLocal(item.id);
          likeBtn.className = 'gpnc-act-btn gpnc-liked';
          likeBtn.textContent = '👍 Helpful (' + Number(r.data.like_count || likeCountNum + 1) + ')';
        } else {
          likeBtn.disabled = false;
        }
      });
    });
    actions.appendChild(likeBtn);

    if (!isReply) {
      var repCount = Number(item.reply_count || (item.replies ? item.replies.length : 0));
      actions.appendChild(el('span', 'gpnc-reply-count', '💬 ' + repCount + (repCount === 1 ? ' reply' : ' replies')));

      if (state.maxDepth >= 1) {
        var replyBtn = el('button', 'gpnc-act-btn', state.replyOpenFor === item.id ? 'Close Reply' : '↩ Reply');
        replyBtn.type = 'button';
        replyBtn.addEventListener('click', function () {
          state.replyOpenFor = (state.replyOpenFor === item.id) ? null : item.id;
          renderWidget();
        });
        actions.appendChild(replyBtn);
      }
    }

    card.appendChild(actions);

    // Inline Reply Form for this root thread
    if (!isReply && state.replyOpenFor === item.id) {
      var replyBox = el('div', 'gpnc-reply-slot');
      replyBox.appendChild(buildSubmissionForm(item.id, function () {
        state.replyOpenFor = null;
        renderWidget();
      }));
      card.appendChild(replyBox);
    }

    // Nested Approved Replies (Depth 1)
    if (!isReply && Array.isArray(item.replies) && item.replies.length) {
      var repList = el('div', 'gpnc-replies-list');
      item.replies.forEach(function (rep) {
        repList.appendChild(buildCommentNode(rep, true, likedSet));
      });
      card.appendChild(repList);
    }

    return card;
  }

  /* ---- Main Widget Renderer ---- */
  function renderWidget() {
    root.textContent = '';
    var shell = el('section', 'gpnc-shell');
    shell.setAttribute('aria-label', 'Guided Path Noida Student Discussions');

    var header = el('div', 'gpnc-header');
    var titleWrap = el('div', 'gpnc-header-left');
    titleWrap.appendChild(el('h3', 'gpnc-title', '💬 Student Doubts & Discussion'));
    titleWrap.appendChild(el('span', 'gpnc-badge gpnc-badge-label', POST_LABEL));
    header.appendChild(titleWrap);
    header.appendChild(el('span', 'gpnc-count', state.total + (state.total === 1 ? ' discussion' : ' discussions')));
    shell.appendChild(header);

    // Root Question Form
    shell.appendChild(buildSubmissionForm(null, null));

    // Approved Threads List
    var listWrap = el('div', 'gpnc-list');
    var likedSet = getLikedSet();
    if (!state.items.length) {
      listWrap.appendChild(el('div', 'gpnc-empty', 'No questions yet on this lesson. Ask the first doubt above — our GPN teachers will answer!'));
    } else {
      state.items.forEach(function (item) {
        listWrap.appendChild(buildCommentNode(item, false, likedSet));
      });
    }
    shell.appendChild(listWrap);

    // Pagination Controls
    if (state.totalPages > 1) {
      var pager = el('div', 'gpnc-pager');
      var prevBtn = el('button', 'gpnc-btn gpnc-btn-ghost', '← Previous');
      prevBtn.type = 'button';
      prevBtn.disabled = state.page <= 1;
      prevBtn.addEventListener('click', function () {
        if (state.page > 1) loadPage(state.page - 1);
      });

      var pageInfo = el('span', 'gpnc-page-info', 'Page ' + state.page + ' of ' + state.totalPages);

      var nextBtn = el('button', 'gpnc-btn gpnc-btn-ghost', 'Next →');
      nextBtn.type = 'button';
      nextBtn.disabled = state.page >= state.totalPages;
      nextBtn.addEventListener('click', function () {
        if (state.page < state.totalPages) loadPage(state.page + 1);
      });

      pager.appendChild(prevBtn);
      pager.appendChild(pageInfo);
      pager.appendChild(nextBtn);
      shell.appendChild(pager);
    }

    var powered = el('div', 'gpnc-foot', 'Guided Path Noida • Moderated Student Learning Community');
    shell.appendChild(powered);

    root.appendChild(shell);
  }

  function loadPage(pageNum) {
    fetchComments(pageNum).then(function (res) {
      if (!res || !res.ok || !res.data || res.data.eligible !== true) {
        // Post's single label is not eligible or comments disabled: hide cleanly with zero empty box
        root.style.display = 'none';
        return;
      }

      injectStylesheet();
      root.style.display = 'block';
      state.page = Number(res.data.page || pageNum || 1);
      state.pageSize = Number(res.data.page_size || 15);
      state.total = Number(res.data.total || 0);
      state.totalPages = Number(res.data.total_pages || 1);
      state.maxDepth = Number(res.data.max_depth !== undefined ? res.data.max_depth : 1);
      state.items = Array.isArray(res.data.items) ? res.data.items : [];
      state.replyOpenFor = null;
      renderWidget();
    });
  }

  loadPage(1);
})();
