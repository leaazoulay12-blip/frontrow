/* FRONT ROW — motion: words rise on scroll, blocks fade in, ticker, progress bar, count-ups. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;
  var root = document.documentElement;
  root.classList.add('fr-motion');

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); if (e.target.hasAttribute('data-count')) countUp(e.target); }
    });
  }, { rootMargin: '0px 0px -24px 0px', threshold: 0.1 });

  /* 1. Split headlines into words (or letters) that rise from a mask */
  function split(el, letters) {
    if (el.closest('.fr-split') || el.closest('.fr-overlay')) return;
    el.classList.add('fr-split');
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = letters ? n.textContent.split('') : n.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var w = document.createElement('span'); w.className = 'fr-w';
            var inner = document.createElement('span'); inner.className = 'fr-wi';
            inner.style.setProperty('--i', i++);
            inner.textContent = p; w.appendChild(inner); frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && !/^(BR|SVG|BUTTON|INPUT)$/.test(n.tagName)) { walk(n); }
      });
    })(el);
    io.observe(el);
  }

  /* 2. Blocks that fade and slide up */
  var BLOCKS = [
    'main section > div > *', 'section > div > div > *', 'aside > *', '.body p', 'blockquote',
    '.fr-card', '.fr-story', '.fr-head', '.fr-tab', 'footer > div', 'footer form', '#analysis > div'
  ].join(',');

  function isBig(el) { return parseFloat(getComputedStyle(el).fontSize) >= 44; }

  function scan(scope) {
    scope = scope || document;
    // headlines
    scope.querySelectorAll('h1, h2, blockquote p, .anton, .wide').forEach(function (el) {
      if (el.closest('.fr-card, .fr-story, a, button, .fr-overlay')) return;
      if (el.tagName === 'H1' || el.tagName === 'H2' || el.closest('blockquote') || isBig(el)) {
        if (/^\d{1,3}$/.test(el.textContent.trim())) { prepCount(el); return; }
        var masthead = el.tagName === 'H1' && el.textContent.trim().length <= 10;
        split(el, masthead);
      }
    });
    // blocks
    var n = 0;
    scope.querySelectorAll(BLOCKS).forEach(function (el) {
      if (el.classList.contains('fr-rv') || el.classList.contains('fr-split') || el.closest('.fr-overlay')) return;
      if (el.querySelector('.fr-split') && !el.classList.contains('fr-card')) return; // the words already move
      el.classList.add('fr-rv');
      var sib = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
      el.style.setProperty('--d', Math.min(sib, 6) * 70 + 'ms');
      io.observe(el); n++;
    });
  }

  /* 3. Simple numbers count up (4, 8, 16…) */
  function prepCount(el) {
    if (el.hasAttribute('data-count')) return;
    el.setAttribute('data-count', el.textContent.trim());
    el.classList.add('fr-rv');
    io.observe(el);
  }
  function countUp(el) {
    var end = parseInt(el.getAttribute('data-count'), 10), t0 = null, dur = 900;
    if (!end) return;
    function f(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  }

  /* 4. Ticker band under the masthead (home page) */
  function ticker() {
    var nav = document.querySelector('header nav');
    if (!nav || !document.getElementById('latest-grid')) return;
    var words = ['Sport', 'Culture', 'Business', 'Fashion', 'Music', 'Moments', 'Game Analysis', 'Sports 101', 'Beyond the final whistle'];
    var row = words.map(function (w) { return '<span>' + w + '</span><i>●</i>'; }).join('');
    var band = document.createElement('div');
    band.className = 'fr-ticker'; band.setAttribute('aria-hidden', 'true');
    band.innerHTML = '<div class="fr-ticker-track">' + row + row + '</div>';
    nav.parentNode.insertBefore(band, nav.nextSibling);
  }

  /* 5. Reading progress bar (article pages) */
  function progress() {
    if (document.getElementById('latest-grid') || !document.querySelector('.body')) return;
    var bar = document.createElement('div'); bar.className = 'fr-progress'; document.body.appendChild(bar);
    var ticking = false;
    function upd() {
      var h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(scrollY / h, 1) : 0) + ')'; ticking = false;
    }
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  /* 6. Halftone dots drift slowly as you scroll */
  function drift() {
    var dots = document.querySelectorAll('.dots');
    if (!dots.length) return;
    var ticking = false;
    addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        dots.forEach(function (d) { d.style.backgroundPosition = '0 ' + (scrollY * 0.15) + 'px'; });
        ticking = false;
      });
    }, { passive: true });
  }

  function start() {
    ticker(); scan(); progress(); drift();
    // cards drawn later from articles.json, and tab changes
    ['latest-grid', 'explore-body', 'explore-tabs'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) new MutationObserver(function () { scan(el); }).observe(el, { childList: true });
    });
    // safety: never leave anything hidden
    setTimeout(function () {
      document.querySelectorAll('.fr-rv:not(.is-in), .fr-split:not(.is-in)').forEach(function (el) {
        var r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('is-in');
      });
    }, 2500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
