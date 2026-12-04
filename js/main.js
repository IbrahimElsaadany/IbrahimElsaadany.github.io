/* =========================================================================
   Ibrahim Elsaadany — portfolio
   Small amount of JavaScript for the things the Flutter app needed a state
   manager for: theme toggle, language menu, mobile navigation, the contact
   form, and copy-to-clipboard on the contact tiles.
   ========================================================================= */
(function () {
  'use strict';

  var root = document.documentElement;
  var STORE_LANG = 'lang';
  var STORE_THEME = 'theme';

  var T = {
    en: {
      title: 'Ibrahim Elsaadany — Flutter Developer',
      copied: '{field} copied',
      sent: 'Sent successfully',
      failed: 'An error occurred during sending',
      sending: 'Sending…',
      send: 'Send',
      toggleTheme: 'Toggle theme',
      language: 'Language',
      menu: 'Open navigation',
      fields: { email: 'Email', telegram: 'Telegram', phone: 'Phone Number' }
    },
    ar: {
      title: 'إبراهيم السعدني — مطور Flutter',
      copied: 'تم نسخ {field}',
      sent: 'تم الإرسال بنجاح',
      failed: 'حدث خطأ أثناء الإرسال',
      sending: 'جارٍ الإرسال…',
      send: 'إرسال',
      toggleTheme: 'تغيير المظهر',
      language: 'اللغة',
      menu: 'فتح القائمة',
      fields: { email: 'البريد الإلكتروني', telegram: 'تيليجرام', phone: 'رقم الهاتف' }
    }
  };

  function lang() { return root.lang === 'en' ? 'en' : 'ar'; }
  function t() { return T[lang()]; }

  function store(key, value) {
    try { localStorage.setItem(key, value); } catch (e) {}
  }

  /* ----------------------------- snackbar ----------------------------- */
  var snackbarEl = document.getElementById('snackbar');
  var snackbarTimer = null;

  function snackbar(message, isError) {
    if (!snackbarEl) return;
    snackbarEl.textContent = message;
    snackbarEl.classList.toggle('is-error', !!isError);
    snackbarEl.classList.add('is-visible');
    clearTimeout(snackbarTimer);
    snackbarTimer = setTimeout(function () {
      snackbarEl.classList.remove('is-visible');
    }, 4000);
  }

  /* ----------------------------- theme -------------------------------- */
  var themeButton = document.getElementById('themeToggle');

  function applyTheme(mode) {
    root.setAttribute('data-theme', mode === 'dark' ? 'dark' : 'light');
    store(STORE_THEME, mode === 'dark' ? 'dark' : 'light');
    if (themeButton) themeButton.setAttribute('aria-label', t().toggleTheme);
  }

  if (themeButton) {
    themeButton.addEventListener('click', function () {
      applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  }

  /* ----------------------------- menus -------------------------------- */
  function closeMenus(except) {
    document.querySelectorAll('.menu').forEach(function (menu) {
      if (menu === except) return;
      menu.hidden = true;
      var button = menu.parentElement.querySelector('[aria-haspopup]');
      if (button) button.setAttribute('aria-expanded', 'false');
    });
  }

  function wireMenu(buttonId, menuId) {
    var button = document.getElementById(buttonId);
    var menu = document.getElementById(menuId);
    if (!button || !menu) return null;

    button.addEventListener('click', function (event) {
      event.stopPropagation();
      var willOpen = menu.hidden;
      closeMenus();
      menu.hidden = !willOpen;
      button.setAttribute('aria-expanded', String(willOpen));
    });

    menu.addEventListener('click', function () { closeMenus(); });
    return menu;
  }

  wireMenu('langButton', 'langMenu');
  wireMenu('navButton', 'navMenu');

  document.addEventListener('click', function () { closeMenus(); });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeMenus();
  });

  /* ----------------------------- language ----------------------------- */
  var langMenu = document.getElementById('langMenu');

  function refreshPlaceholders() {
    var l = lang();
    document.querySelectorAll('[data-hint-' + l + ']').forEach(function (el) {
      el.setAttribute('placeholder', el.getAttribute('data-hint-' + l));
    });
    var sendLabel = document.querySelector('#sendButton [data-lang="' + l + '"]');
    if (sendLabel) sendLabel.textContent = t().send;
    if (themeButton) themeButton.setAttribute('aria-label', t().toggleTheme);
  }

  function applyLang(code) {
    var next = code === 'en' ? 'en' : 'ar';
    root.lang = next;
    root.dir = next === 'ar' ? 'rtl' : 'ltr';
    document.title = T[next].title;
    store(STORE_LANG, next);
    if (langMenu) {
      langMenu.querySelectorAll('[data-lang-value]').forEach(function (item) {
        item.setAttribute('aria-checked', String(item.getAttribute('data-lang-value') === next));
      });
    }
    refreshPlaceholders();
    // any open field error is now in the wrong language: re-validate quietly
    document.querySelectorAll('.field.has-error').forEach(function (field) {
      var input = field.querySelector('.field__input');
      if (input) validate(input);
    });
  }

  if (langMenu) {
    langMenu.querySelectorAll('[data-lang-value]').forEach(function (item) {
      item.addEventListener('click', function () {
        applyLang(item.getAttribute('data-lang-value'));
      });
    });
  }

  /* ----------------------------- active tab --------------------------- */
  var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab, .menu__item--check'));

  function setActive(id) {
    tabs.forEach(function (tab) {
      var target = tab.getAttribute('href');
      tab.classList.toggle('is-active', target === '#' + id);
    });
  }

  if ('IntersectionObserver' in window && sections.length) {
    var visible = {};
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        visible[entry.target.id] = entry.isIntersecting ? entry.intersectionRatio : 0;
      });
      var best = null;
      Object.keys(visible).forEach(function (id) {
        if (visible[id] > 0 && (!best || visible[id] > visible[best])) best = id;
      });
      if (best) setActive(best);
    }, { rootMargin: '-45% 0px -45% 0px', threshold: [0, 0.01, 0.5, 1] });

    sections.forEach(function (section) { observer.observe(section); });
  }

  /* ----------------------------- copy tiles --------------------------- */
  var COPY_LABELS = { 'ibrahimelsaadany44@gmail.com': 'email', 'https://t.me/IbrahimElsaadany': 'telegram', '+201148415306': 'phone' };

  document.querySelectorAll('[data-copy]').forEach(function (tile) {
    tile.addEventListener('click', function () {
      var value = tile.getAttribute('data-copy');
      var fieldKey = COPY_LABELS[value] || 'email';
      var message = t().copied.replace('{field}', t().fields[fieldKey]);

      function done() { snackbar(message); }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done, function () { fallbackCopy(value, done); });
      } else {
        fallbackCopy(value, done);
      }
    });
  });

  function fallbackCopy(value, done) {
    var area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try { document.execCommand('copy'); done(); } catch (e) {}
    document.body.removeChild(area);
  }

  /* ----------------------------- contact form ------------------------- */
  var form = document.getElementById('messageForm');
  var sendButton = document.getElementById('sendButton');
  var EMAIL_RE = /^[\w\-\.]+@([\w\-]+\.)+[\w\-]{2,4}$/;

  function errorNode(input) { return document.querySelector('[data-error-for="' + input.id + '"]'); }

  function validate(input) {
    var l = lang();
    var value = (input.value || '').trim();
    var field = input.closest('.field');
    var node = errorNode(input);
    var message = '';

    if (!value) {
      message = input.getAttribute('data-req-' + l) || '';
    } else if (input.type === 'email' && !EMAIL_RE.test(value)) {
      message = input.getAttribute('data-inv-' + l) || '';
    }

    if (field) field.classList.toggle('has-error', !!message);
    if (node) node.textContent = message;
    return !message;
  }

  if (form) {
    form.querySelectorAll('.field__input').forEach(function (input) {
      input.addEventListener('blur', function () { validate(input); });
      input.addEventListener('input', function () {
        if (input.closest('.field').classList.contains('has-error')) validate(input);
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var inputs = Array.prototype.slice.call(form.querySelectorAll('.field__input'));
      var valid = inputs.map(validate).every(Boolean);
      if (!valid) {
        var firstBad = form.querySelector('.field.has-error .field__input');
        if (firstBad) firstBad.focus();
        return;
      }

      var payload = {
        service_id: 'service_kwh4ndu',
        template_id: 'template_lrbtamn',
        user_id: 'ZvAO_8fXcWrQLrTKv',
        template_params: {
          name: form.elements.name.value.trim(),
          email: form.elements.email.value.trim(),
          subject: form.elements.subject.value.trim(),
          message: form.elements.message.value.trim()
        }
      };

      var idleLabel = sendButton.querySelector('[data-lang="' + lang() + '"]').textContent;
      sendButton.disabled = true;
      sendButton.querySelector('[data-lang="' + lang() + '"]').textContent = t().sending;

      fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        form.reset();
        inputs.forEach(function (input) {
          input.closest('.field').classList.remove('has-error');
          var node = errorNode(input);
          if (node) node.textContent = '';
        });
        snackbar(t().sent);
      }).catch(function () {
        snackbar(t().failed, true);
      }).then(function () {
        sendButton.disabled = false;
        sendButton.querySelector('[data-lang="' + lang() + '"]').textContent = idleLabel;
      });
    });
  }

  /* ----------------------------- scroll reveal ------------------------- */
  /* Content fades in and rises as it enters the viewport. Nothing is hidden
     unless this runs: the class .reveal-ready is added here, so with
     JavaScript off (or reduced motion on) every block stays visible. */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (revealItems.length && 'IntersectionObserver' in window && !reduceMotion) {
    // stagger the children of a group so a row does not pop in all at once
    document.querySelectorAll('[data-reveal-group]').forEach(function (group) {
      Array.prototype.forEach.call(group.children, function (child, index) {
        if (child.hasAttribute('data-reveal')) {
          child.setAttribute('data-reveal-delay', String((index % 3) * 90));
        }
      });
    });

    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var item = entry.target;
        var delay = parseInt(item.getAttribute('data-reveal-delay') || '0', 10);
        revealObserver.unobserve(item);
        setTimeout(function () { item.classList.add('is-revealed'); }, delay);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    root.classList.add('reveal-ready');
    revealItems.forEach(function (item) { revealObserver.observe(item); });

    // anything already on screen when the page opens reveals immediately
    window.requestAnimationFrame(function () {
      revealItems.forEach(function (item) {
        var box = item.getBoundingClientRect();
        if (box.top < window.innerHeight * 0.94 && box.bottom > 0) {
          revealObserver.unobserve(item);
          item.classList.add('is-revealed');
        }
      });
    });
  }

  /* ----------------------------- init --------------------------------- */
  applyLang(lang());
  applyTheme(root.getAttribute('data-theme') || 'light');
  setActive('home');
})();
