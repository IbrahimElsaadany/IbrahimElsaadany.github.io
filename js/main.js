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
      openImage: 'Open {name} larger',
      closeImage: 'Close image',
      preview: 'Image preview',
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
      openImage: 'تكبير صورة {name}',
      closeImage: 'إغلاق الصورة',
      preview: 'معاينة الصورة',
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
    refreshZoomLabels();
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

  /* ----------------------------- hero photo --------------------------- */
  /* The hero entrance is armed in the <head>. It only starts when the photo
     is decoded, so on a cold visit the frame never draws itself around an
     empty square; if the photo never arrives, everything is simply shown. */
  var heroPortrait = document.getElementById('homePortrait');

  if (heroPortrait) {
    var heroImg = heroPortrait.querySelector('img');
    var heroStarted = false;

    function heroFrame() {
      if (heroPortrait.classList.contains('is-frame')) return;
      heroPortrait.classList.add('is-frame');
    }

    function heroReady() {
      if (heroStarted) return;
      heroStarted = true;
      heroPortrait.classList.add('is-ready');
      /* Second beat: the outline only starts once the photo's own entrance has
         finished. It is chained to the animation rather than to a timer, so a
         slow phone that stretches the entrance delays the outline too. */
      heroPortrait.addEventListener('animationend', function (e) {
        if (e.animationName === 'portrait-in') heroFrame();
      });
      // backstop, in case the entrance never reports an end: it still refuses
      // to release the outline while the photo is visibly still animating
      function heroWaitFrame() {
        var grows = heroPortrait.querySelectorAll('.portrait__grow');
        var busy = false;
        for (var i = 0; i < grows.length; i++) {
          if (!grows[i].getAnimations) continue;
          grows[i].getAnimations().forEach(function (a) {
            if (a.animationName === 'portrait-in' && a.playState !== 'finished') busy = true;
          });
        }
        if (busy) { setTimeout(heroWaitFrame, 120); return; }
        heroFrame();
      }
      setTimeout(heroWaitFrame, 1200);
    }

    function heroStatic() {
      if (heroStarted) return;
      heroStarted = true;
      root.classList.remove('hero-anim');
      heroPortrait.classList.add('is-ready');
    }

    /* Every hero photo, not just the first one: the desktop and the phone use
       two separate <img> elements for the same file, and only one of them is
       on screen. Waiting for the visible one is what keeps the entrance from
       playing over an empty circle while the photo is still arriving. */
    var heroImgs = heroPortrait.querySelectorAll('img');

    function heroDecode() {
      var list = Array.prototype.slice.call(heroImgs);
      if (!list.length) { heroStatic(); return; }
      if (!list[0].decode) { heroReady(); return; }
      Promise.all(list.map(function (im) {
        return im.decode().then(function () { return true; }, function () { return false; });
      })).then(function () {
        var shown = list[0];
        for (var i = 0; i < list.length; i++) {
          if (list[i].getClientRects().length) { shown = list[i]; break; }
        }
        /* animate only when the photo that is actually on screen has pixels */
        if (shown && shown.naturalWidth) heroReady(); else heroStatic();
      });
    }

    if (!heroImg) {
      heroStatic();
    } else {
      heroDecode();
      // a stalled download should not keep the hero blank for ever
      setTimeout(function () { if (!heroStarted) heroStatic(); }, 6000);
    }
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

  /* ----------------------------- lightbox ----------------------------- */
  /* A project screenshot opens full size over the page. It grows out of its
     own place in the grid and travels to the middle of the screen while the
     dark layer fades in; closing runs the same movement back into the card.
     It closes with the close button, a click on the dark area around the
     picture, or Escape. The picture keeps its own resolution, so it stays
     sharp. */
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  var lightboxCaption = document.getElementById('lightboxCaption');
  var lightboxClose = document.getElementById('lightboxClose');
  var zoomButtons = Array.prototype.slice.call(document.querySelectorAll('[data-zoom]'));
  var lightboxReturnFocus = null;
  var lightboxTimer = null;
  var lightboxBusy = false;
  var lightboxReduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var OPEN_MS = 420;
  var CLOSE_MS = 340;

  function cardTitleFor(button) {
    var card = button.closest ? button.closest('.card') : null;
    var title = card ? card.querySelector('.card__title') : null;
    return title ? (title.innerText || title.textContent || '').trim() : '';
  }

  function refreshZoomLabels() {
    zoomButtons.forEach(function (button) {
      var name = cardTitleFor(button);
      var label = t().openImage;
      button.setAttribute('aria-label', name ? label.replace('{name}', name) : label.replace('{name}', '').trim());
    });
    if (lightboxClose) lightboxClose.setAttribute('aria-label', t().closeImage);
    if (lightbox) lightbox.setAttribute('aria-label', t().preview);
  }

  function lightboxOpen() { return !!(lightbox && !lightbox.hidden); }

  /* Locking the page takes the scrollbar away; where the scrollbar takes up
     room (Windows, Linux), the space it leaves is given back as padding on
     the same side, so nothing moves when the picture opens or closes. */
  var scrollPadSide = null;

  function lockScroll() {
    var gap = window.innerWidth - document.documentElement.clientWidth;
    var rtl = getComputedStyle(root).direction === 'rtl';
    scrollPadSide = rtl ? 'paddingLeft' : 'paddingRight';
    if (gap > 0) root.style[scrollPadSide] = gap + 'px';
    root.classList.add('is-lightbox-open');
  }

  function unlockScroll() {
    root.classList.remove('is-lightbox-open');
    if (scrollPadSide) { root.style[scrollPadSide] = ''; scrollPadSide = null; }
  }

  /* where the picture sits in the grid right now: the flight starts and ends
     there, so it works for whichever card was tapped */
  function sourceRect(button) {
    var img = button ? button.querySelector('img') : null;
    return img ? img.getBoundingClientRect() : null;
  }

  function resetLightboxImg() {
    if (!lightboxImg) return;
    lightboxImg.style.transition = 'none';
    lightboxImg.style.transform = '';
    lightboxImg.style.opacity = '';
  }

  function openLightbox(button) {
    if (!lightbox || !lightboxImg) return;
    var source = button.querySelector('img');
    if (!source) return;
    clearTimeout(lightboxTimer);
    lightboxBusy = false;

    var from = sourceRect(button);

    lightboxImg.src = source.currentSrc || source.src;
    lightboxImg.alt = source.alt || '';
    if (lightboxCaption) lightboxCaption.textContent = cardTitleFor(button);

    resetLightboxImg();
    lightbox.hidden = false;
    lightbox.classList.add('is-open');
    lockScroll();
    lightboxReturnFocus = button;
    if (lightboxClose) lightboxClose.focus();

    if (lightboxReduce || !from || !from.width) return;

    // sit invisibly in the card's place, then fly to the resting size
    lightboxImg.style.opacity = '0';
    var flown = false;

    function fly() {
      if (flown) return;
      flown = true;
      if (!lightbox.classList.contains('is-open') || !lightboxImg.src) return;
      var to = lightboxImg.getBoundingClientRect();
      if (!to.width || !to.height) { lightboxImg.style.opacity = ''; return; }
      lightboxImg.style.transition = 'none';
      lightboxImg.style.transformOrigin = 'top left';
      lightboxImg.style.transform =
        'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px) ' +
        'scale(' + (from.width / to.width) + ',' + (from.height / to.height) + ')';
      lightboxImg.style.opacity = '1';
      void lightboxImg.offsetWidth; // make sure the start frame is the one painted
      window.requestAnimationFrame(function () {
        lightboxImg.style.transition =
          'transform ' + OPEN_MS + 'ms cubic-bezier(.22, .61, .36, 1), opacity 140ms linear';
        lightboxImg.style.transform = 'none';
      });
    }

    if (lightboxImg.decode) {
      lightboxImg.decode().then(fly, fly);
    } else {
      fly();
    }
    // a slow file must not keep the picture invisible
    lightboxTimer = setTimeout(fly, 600);
  }

  function closeLightbox() {
    if (!lightboxOpen() || lightboxBusy) return;
    clearTimeout(lightboxTimer);

    var button = lightboxReturnFocus;
    var from = sourceRect(button);

    function finish() {
      lightboxBusy = false;
      lightbox.hidden = true;
      lightbox.classList.remove('is-open');
      resetLightboxImg();
      unlockScroll();
      if (button && button.focus) button.focus();
      lightboxReturnFocus = null;
    }

    // nothing animated yet (or motion is off): just put it away
    if (lightboxReduce || !from || !from.width || lightboxImg.style.opacity === '0') {
      finish();
      return;
    }

    var to = lightboxImg.getBoundingClientRect();
    if (!to.width || !to.height) { finish(); return; }

    lightboxBusy = true;
    lightbox.classList.remove('is-open'); // the dim layer and the button fade out
    lightboxImg.style.transition = 'none';
    lightboxImg.style.transformOrigin = 'top left';
    lightboxImg.style.transform = 'none';
    void lightboxImg.offsetWidth;
    lightboxImg.style.transition =
      'transform ' + CLOSE_MS + 'ms cubic-bezier(.4, 0, .2, 1)';
    lightboxImg.style.transform =
      'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px) ' +
      'scale(' + (from.width / to.width) + ',' + (from.height / to.height) + ')';

    lightboxTimer = setTimeout(finish, CLOSE_MS + 30);
  }

  zoomButtons.forEach(function (button) {
    button.addEventListener('click', function () { openLightbox(button); });
  });

  if (lightbox) {
    lightbox.addEventListener('click', function (event) {
      // the picture itself keeps the overlay open; anything else closes it
      if (event.target.closest && event.target.closest('.lightbox__img')) return;
      closeLightbox();
    });

    // the close button is the only stop in the dialog, so Tab stays on it
    lightbox.addEventListener('keydown', function (event) {
      if (event.key !== 'Tab') return;
      event.preventDefault();
      if (lightboxClose) lightboxClose.focus();
    });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && lightboxOpen()) closeLightbox();
  });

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
