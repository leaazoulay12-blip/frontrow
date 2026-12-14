/* FRONT ROW — motion: colour-wipe headlines, soft block reveals, hover states, cursor, progress bar, count-ups. */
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

  /* 1. Headlines: a band of colour sweeps across, then the title appears under it */
  function wipe(el) {
    if (el.closest('.fr-wipe') || el.closest('.fr-overlay')) return;
    el.classList.add('fr-wipe');
    var prev = 0, sib = el.previousElementSibling;
    while (sib) { if (sib.classList.contains('fr-wipe')) prev++; sib = sib.previousElementSibling; }
    el.style.setProperty('--d', Math.min(prev, 3) * 120 + 'ms');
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
        wipe(el);
      }
    });
    // blocks
    var n = 0;
    scope.querySelectorAll(BLOCKS).forEach(function (el) {
      if (el.classList.contains('fr-rv') || el.classList.contains('fr-wipe') || el.closest('.fr-overlay')) return;
      if (el.querySelector('.fr-wipe') && !el.classList.contains('fr-card')) return; // the words already move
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

  /* 7. Desktop cursor: a small dot that becomes a "Read" disc over stories */
  function cursor() {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var c = document.createElement('div'); c.className = 'fr-cursor'; c.innerHTML = '<span>Read</span>';
    document.body.appendChild(c); root.classList.add('fr-has-cursor');
    var x = -100, y = -100, cx = x, cy = y;
    addEventListener('mousemove', function (e) { x = e.clientX; y = e.clientY; c.classList.add('on'); }, { passive: true });
    document.addEventListener('mouseleave', function () { c.classList.remove('on'); });
    document.addEventListener('mouseover', function (e) {
      var t = e.target.closest('a, button, input, label');
      c.classList.toggle('read', !!(t && t.matches('.fr-card, .fr-story, .fr-result')));
      c.classList.toggle('link', !!t && !c.classList.contains('read'));
    });
    (function loop() { cx += (x - cx) * 0.22; cy += (y - cy) * 0.22; c.style.transform = 'translate(' + cx + 'px,' + cy + 'px)'; requestAnimationFrame(loop); })();
  }

  function start() {
    scan(); cursor(); progress(); drift();
    // cards drawn later from articles.json, and tab changes
    ['latest-grid', 'explore-body', 'explore-tabs'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) new MutationObserver(function () { scan(el); }).observe(el, { childList: true });
    });
    // safety: never leave anything hidden
    setTimeout(function () {
      document.querySelectorAll('.fr-rv:not(.is-in), .fr-wipe:not(.is-in)').forEach(function (el) {
        var r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('is-in');
      });
    }, 2500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
