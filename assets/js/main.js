/* =========================================================
   Lilli Beauty Salon — scroll & interface engine
   ========================================================= */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) {
    if (a === undefined) a = 0;
    if (b === undefined) b = 1;
    return Math.min(b, Math.max(a, v));
  };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;

  /* ---------------------------------------------------------
     1. Split paragraphs into words for scroll illumination
     --------------------------------------------------------- */
  $$('[data-words]').forEach(function (el) {
    var text = el.textContent.replace(/\s+/g, ' ').trim();
    var words = text.split(' ');
    el.textContent = '';
    var frag = document.createDocumentFragment();
    words.forEach(function (w, i) {
      var span = document.createElement('span');
      span.className = 'word';
      span.textContent = w;
      frag.appendChild(span);
      if (i < words.length - 1) frag.appendChild(document.createTextNode(' '));
    });
    el.appendChild(frag);
    el._words = $$('.word', el);
    if (reduce) el._words.forEach(function (w) { w.style.opacity = '1'; });
  });

  /* ---------------------------------------------------------
     2. Hero entrance
     --------------------------------------------------------- */
  function ready() { document.body.classList.add('ready'); }
  if (document.readyState === 'complete') { ready(); }
  else { window.addEventListener('load', ready); }
  setTimeout(ready, 1500);

  /* ---------------------------------------------------------
     3. Reveal on view
     --------------------------------------------------------- */
  var revealEls = $$('[data-reveal]');
  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -5% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------------------------------------------------------
     4. Counters
     --------------------------------------------------------- */
  function formatCount(value, decimals) {
    if (decimals > 0) return value.toFixed(decimals);
    return Math.round(value).toLocaleString('en-US');
  }

  function runCounter(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
    if (reduce || isNaN(target)) { el.textContent = formatCount(target || 0, dec); return; }
    var start = null;
    var dur = 1600;
    function step(now) {
      if (start === null) start = now;
      var p = clamp((now - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatCount(target * eased, dec);
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  var counters = $$('[data-count]');
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { runCounter(entry.target); cio.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(runCounter);
  }

  /* ---------------------------------------------------------
     5. SVG line drawing
     --------------------------------------------------------- */
  var draws = [];
  $$('[data-draw]').forEach(function (svg) {
    var path = svg.querySelector('path');
    if (!path || !path.getTotalLength) return;
    var len = path.getTotalLength();
    path.style.strokeDasharray = len + ' ' + len;
    path.style.strokeDashoffset = reduce ? 0 : len;
    draws.push({ el: svg, path: path, len: len });
  });

  /* ---------------------------------------------------------
     6. Menu
     --------------------------------------------------------- */
  var burger = $('#burger');
  var menu = $('#menu');

  function setMenu(open, opts) {
    opts = opts || {};
    document.body.classList.toggle('menu-open', open);
    if (burger) {
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    if (menu) {
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', String(!open));
    }
    if (open) {
      var first = $('.menu__nav a', menu);
      if (first) window.setTimeout(function () { first.focus({ preventScroll: true }); }, 460);
    } else if (burger && !opts.silent) {
      burger.focus({ preventScroll: true });
    }
  }

  if (burger && menu) {
    burger.addEventListener('click', function () {
      setMenu(!document.body.classList.contains('menu-open'));
    });

    $$('a', menu).forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false, { silent: true }); });
    });

    document.addEventListener('keydown', function (e) {
      if (!document.body.classList.contains('menu-open')) return;
      if (e.key === 'Escape') { setMenu(false); return; }
      if (e.key === 'Tab') {
        var focusables = $$('a[href], button', menu).filter(function (el) {
          return el.offsetParent !== null;
        });
        if (burger) focusables.push(burger);
        if (!focusables.length) return;
        var firstEl = focusables[0];
        var lastEl = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
        else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
      }
    });
  }

  /* ---------------------------------------------------------
     7. Custom cursor
     --------------------------------------------------------- */
  if (fine && !reduce) {
    var cursor = $('#cursor');
    var dot = $('#cursorDot');
    var label = $('.cursor__label');
    if (cursor && dot) {
      var pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      var ring = { x: pointer.x, y: pointer.y };
      var dotPos = { x: pointer.x, y: pointer.y };

      window.addEventListener('mousemove', function (e) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        document.body.classList.add('cursor-ready');
      }, { passive: true });

      document.addEventListener('mouseover', function (e) {
        var t = e.target.closest('a[href], button, .look, .svc');
        if (!t) return;
        cursor.classList.add('is-active');
        var text = t.getAttribute('data-cursor');
        if (label) label.textContent = text || '';
      });

      document.addEventListener('mouseout', function (e) {
        var t = e.target.closest('a[href], button, .look, .svc');
        if (!t) return;
        if (e.relatedTarget && t.contains(e.relatedTarget)) return;
        cursor.classList.remove('is-active');
        if (label) label.textContent = '';
      });

      (function cursorLoop() {
        ring.x += (pointer.x - ring.x) * 0.16;
        ring.y += (pointer.y - ring.y) * 0.16;
        dotPos.x += (pointer.x - dotPos.x) * 0.55;
        dotPos.y += (pointer.y - dotPos.y) * 0.55;
        cursor.style.transform = 'translate3d(' + ring.x + 'px,' + ring.y + 'px,0) translate(-50%,-50%)';
        dot.style.transform = 'translate3d(' + dotPos.x + 'px,' + dotPos.y + 'px,0) translate(-50%,-50%)';
        window.requestAnimationFrame(cursorLoop);
      })();
    }
  }

  /* ---------------------------------------------------------
     8. Scroll engine
     --------------------------------------------------------- */
  var nav = $('#nav');
  var progress = $('#scrollProgress');
  var hero = $('[data-hero]');
  var heroFrame = $('.hero__frame');
  var heroImg = $('.hero__frame img');
  var heroCopy = $('.hero__copy');
  var tickerShift = $('.ticker__shift');
  var ticker = $('.ticker');
  var wordsEls = $$('[data-words]');
  var parallaxEls = $$('[data-parallax]');
  var pins = $$('[data-pin]');
  var cards = $$('.svc');

  var vh = window.innerHeight;
  var vw = window.innerWidth;
  var lastY = window.scrollY;
  var smoothVel = 0;

  function layoutPins() {
    vh = window.innerHeight;
    vw = window.innerWidth;
    pins.forEach(function (pin) {
      var track = $('.hscroll__track', pin);
      if (!track) return;
      if (vw <= 900) {
        pin.style.height = '';
        pin._dist = 0;
        track.style.transform = '';
        return;
      }
      var dist = Math.max(0, track.offsetWidth - vw);
      pin._dist = dist;
      pin.style.height = Math.round(vh + dist) + 'px';
    });
  }

  function setPins() {
    pins.forEach(function (pin) {
      var track = $('.hscroll__track', pin);
      if (!track || vw <= 900) return;
      var rect = pin.getBoundingClientRect();
      var total = pin.offsetHeight - vh;
      if (total <= 0) return;
      var p = clamp(-rect.top / total);
      track.style.transform = 'translate3d(' + (-p * (pin._dist || 0)).toFixed(2) + 'px,0,0)';

      var meter = $('.pin-meter span', pin);
      if (meter) meter.style.transform = 'scaleX(' + p.toFixed(4) + ')';

      var indexEl = $('[data-pin-index]', pin);
      if (indexEl) {
        var count = track.children.length;
        var idx = Math.min(count, Math.round(p * (count - 1)) + 1);
        indexEl.textContent = ('0' + idx).slice(-2);
      }
    });
  }

  function frame() {
    var y = window.scrollY;
    var docH = document.documentElement.scrollHeight - vh;
    var delta = y - lastY;

    if (progress) progress.style.transform = 'scaleX(' + (docH > 0 ? clamp(y / docH) : 0).toFixed(4) + ')';

    if (nav) {
      nav.classList.toggle('nav--solid', y > 40);
      if (!document.body.classList.contains('menu-open')) {
        if (y > vh * 0.85 && delta > 6) nav.classList.add('nav--hidden');
        else if (delta < -6 || y < 120) nav.classList.remove('nav--hidden');
      }
    }

    if (!reduce) {
      /* hero parallax */
      if (hero && y < vh * 1.4) {
        var hp = clamp(y / vh);
        if (heroFrame) heroFrame.style.transform = 'translate3d(0,' + (hp * 76).toFixed(2) + 'px,0) scale(' + (1 - hp * 0.055).toFixed(3) + ')';
        if (heroImg) heroImg.style.transform = 'translate3d(0,' + (-hp * 7).toFixed(2) + '%,0) scale(' + (1.16 + hp * 0.09).toFixed(3) + ')';
        if (heroCopy) {
          heroCopy.style.transform = 'translate3d(0,' + (-hp * 52).toFixed(2) + 'px,0)';
          heroCopy.style.opacity = String(clamp(1 - hp * 1.25));
        }
      }

      /* ticker velocity skew */
      smoothVel += (delta - smoothVel) * 0.12;
      if (tickerShift) {
        var skew = clamp(smoothVel * 0.16, -4, 4);
        tickerShift.style.transform = 'skewX(' + skew.toFixed(2) + 'deg)';
      }

      /* word illumination */
      wordsEls.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.bottom < -80 || rect.top > vh + 80) return;
        var p = clamp((vh * 0.86 - rect.top) / (vh * 0.52));
        var words = el._words || [];
        var upto = p * (words.length + 3);
        for (var i = 0; i < words.length; i++) {
          var k = clamp(upto - i);
          var w = words[i];
          w.style.opacity = (0.14 + 0.86 * k).toFixed(3);
          w.style.transform = 'translate3d(0,' + ((1 - k) * 5).toFixed(2) + 'px,0)';
        }
      });

      /* image parallax */
      parallaxEls.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.bottom < -100 || rect.top > vh + 100) return;
        var speed = parseFloat(el.getAttribute('data-parallax')) || 0.1;
        var p = (vh - rect.top) / (vh + rect.height);
        var shift = (p - 0.5) * speed * 100;
        el.style.transform = 'translate3d(0,' + shift.toFixed(2) + '%,0) scale(1.12)';
      });

      /* pinned horizontals */
      setPins();

      /* stacked service cards */
      cards.forEach(function (card, i) {
        var next = cards[i + 1];
        if (!next) return;
        var rect = next.getBoundingClientRect();
        var p = clamp((vh * 0.82 - rect.top) / (vh * 0.55));
        card.style.transform = 'scale(' + (1 - p * 0.045).toFixed(4) + ')';
        card.style.setProperty('--dim', p.toFixed(3));
      });

      /* svg draw */
      draws.forEach(function (d) {
        var rect = d.el.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > vh) return;
        var p = clamp((vh * 0.92 - rect.top) / (vh * 0.75));
        d.path.style.strokeDashoffset = (d.len * (1 - p)).toFixed(1);
      });
    }

    lastY = y;
    window.requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------
     9. Open / closed status (salon hours 9:00 – 21:00)
     --------------------------------------------------------- */
  function setOpenState() {
    var now = new Date();
    var hours = now.getHours() + now.getMinutes() / 60;
    var open = hours >= 9 && hours < 21;
    var label = open ? 'Open now · closes 9 PM' : 'Closed · opens 9 AM';
    var a = $('#openState');
    var b = $('#openState2');
    var pill = $('#hoursPill');
    if (a) a.textContent = label;
    if (b) b.textContent = open ? 'Open now' : 'Closed now';
    if (pill) pill.classList.toggle('is-open', open);
  }

  /* ---------------------------------------------------------
     10. Init
     --------------------------------------------------------- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
  setOpenState();

  layoutPins();
  window.addEventListener('resize', layoutPins);
  window.addEventListener('load', layoutPins);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(layoutPins);
  }

  window.requestAnimationFrame(frame);
})();
