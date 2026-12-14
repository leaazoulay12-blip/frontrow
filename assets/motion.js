/* FRONT ROW — light motion: colour band on the first title, quick fades, count-ups, reading bar, blue cursor. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  var root = document.documentElement;
  root.classList.add('fr-motion');
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var vh = innerHeight;
  addEventListener('resize', function () { vh = innerHeight; });

  var pending = [];   // elements waiting to be revealed

  function skip(el) { return el.closest('.fr-overlay, .fr-card, .fr-story, a, button, .fr-done'); }

  /* 1. The first big title only: the colour band (on load) */
  function opening() {
    var h = document.querySelector('h1');
    if (!h) return;
    h.classList.add('fr-wipe', 'fr-done');
    requestAnimationFrame(function () { requestAnimationFrame(function () { h.classList.add('is-in'); }); });
  }

  /* 4. Simple numbers count up */
  function countUp(el) {
    var end = parseInt(el.getAttribute('data-count'), 10), t0 = null;
    if (!end) return;
    el.textContent = '0';
    requestAnimationFrame(function f(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / 1000, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(f);
    });
  }

  var BLOCKS = 'section > div > *, section > div > div > *, aside > *, .body p, blockquote, .fr-head, .fr-tab, footer > div, footer form';

  function scan(scope) {
    scope = scope || document;
    scope.querySelectorAll('h2, .anton, .wide').forEach(function (el) {
      if (skip(el) || el.querySelector('.fr-done')) return;
      var txt = el.textContent.trim();
      if (/^\d{1,3}$/.test(txt)) { el.setAttribute('data-count', txt); el.classList.add('fr-done', 'fr-rv'); pending.push(el); return; }
    });
    scope.querySelectorAll('.fr-card, .fr-story').forEach(function (el, i) {
      if (el.classList.contains('fr-rv')) return;
      el.classList.add('fr-rv');
      el.style.setProperty('--d', (i % 3) * 50 + 'ms');
      pending.push(el);
    });
    scope.querySelectorAll(BLOCKS).forEach(function (el) {
      if (el.classList.contains('fr-rv') || el.closest('.fr-overlay') || el.querySelector('.fr-rv')) return;
      if (el.classList.contains('fr-done') || el.querySelector('.fr-done')) return;
      el.classList.add('fr-rv');
      var sib = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
      el.style.setProperty('--d', Math.min(sib, 4) * 40 + 'ms');
      pending.push(el);
    });
    tick(true);
  }

  /* one loop for everything that follows the scroll */
  var bar = null, queued = false;
  function tick(now) {
    if (queued && now !== true) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      var atEnd = scrollY >= root.scrollHeight - vh - 4;
      pending = pending.filter(function (el) {
        if (!el.isConnected) return false;
        var r = el.getBoundingClientRect();
        if ((r.top < vh * 0.92 || (atEnd && r.top < vh)) && r.bottom > 0) {
          el.classList.add('is-in');
          if (el.hasAttribute('data-count')) countUp(el);
          return false;
        }
        return true;
      });
      if (bar) {
        var h = root.scrollHeight - vh;
        bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(scrollY / h, 1) : 0) + ')';
      }
    });
  }
  addEventListener('scroll', function () { tick(); }, { passive: true });
  addEventListener('resize', function () { tick(); });

  /* 6. Blue cursor that becomes a "Read" disc over stories */
  function cursor() {
    if (!fine) return;
    var c = document.createElement('div'); c.className = 'fr-cursor'; c.innerHTML = '<span>Read</span>';
    document.body.appendChild(c); root.classList.add('fr-has-cursor');
    var x = -100, y = -100, cx = x, cy = y;
    addEventListener('mousemove', function (e) { x = e.clientX; y = e.clientY; c.classList.add('on'); }, { passive: true });
    document.addEventListener('mouseleave', function () { c.classList.remove('on'); });
    document.addEventListener('mouseover', function (e) {
      var t = e.target.closest && e.target.closest('a, button, input, label');
      var read = !!(t && t.matches('.fr-card, .fr-story, .fr-result'));
      c.classList.toggle('read', read);
      c.classList.toggle('link', !!t && !read);
    });
    (function loop() { cx += (x - cx) * 0.22; cy += (y - cy) * 0.22; c.style.transform = 'translate(' + cx + 'px,' + cy + 'px)'; requestAnimationFrame(loop); })();
  }

  function start() {
    opening();
    if (!document.getElementById('latest-grid') && document.querySelector('.body')) {
      bar = document.createElement('div'); bar.className = 'fr-progress'; document.body.appendChild(bar);
    }
    scan(); cursor();
    ['latest-grid', 'explore-body', 'explore-tabs'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) new MutationObserver(function () { scan(el); }).observe(el, { childList: true });
    });
    setTimeout(function () { tick(true); }, 300);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
