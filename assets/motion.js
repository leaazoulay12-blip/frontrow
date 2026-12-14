/* FRONT ROW — motion.
   Opening title: colour band. Then: smooth scroll (desktop), big titles that drift with the scroll,
   big italic lines whose words light up as you scroll, cards that rise like a curtain,
   count-ups, reading bar, blue cursor. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  var root = document.documentElement;
  root.classList.add('fr-motion');
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var vh = innerHeight;
  addEventListener('resize', function () { vh = innerHeight; });

  var pending = [];   // elements waiting to be revealed
  var drifts = [];    // big titles that move with the scroll
  var scrubs = [];    // lines whose words light up

  function skip(el) { return el.closest('.fr-overlay, .fr-card, .fr-story, a, button, .fr-done'); }
  function big(el) { return parseFloat(getComputedStyle(el).fontSize) >= 44; }

  /* 1. The first big title only: the colour band (on load) */
  function opening() {
    var h = document.querySelector('h1');
    if (!h) return;
    h.classList.add('fr-wipe', 'fr-done');
    requestAnimationFrame(function () { requestAnimationFrame(function () { h.classList.add('is-in'); }); });
  }

  /* 2. Other big titles: slow horizontal drift tied to the scroll */
  function prepDrift(el) {
    el.classList.add('fr-done', 'fr-drift');
    drifts.push({ el: el, dir: drifts.length % 2 ? 1 : -1 });
  }

  /* 3. Big italic lines: words go from faint to full as they cross the screen */
  function prepScrub(el) {
    el.classList.add('fr-done', 'fr-scrub');
    var words = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var s = document.createElement('span'); s.className = 'fr-sw'; s.textContent = p;
            frag.appendChild(s); words.push(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    })(el);
    scrubs.push({ el: el, words: words, last: -1 });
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
      if (el.tagName === 'H2' || big(el)) prepDrift(el);
    });
    scope.querySelectorAll('.serif, blockquote p').forEach(function (el) {
      if (skip(el) || el.querySelector('.fr-done') || el.closest('.fr-scrub')) return;
      if (parseFloat(getComputedStyle(el).fontSize) >= 22 && el.textContent.trim().split(/\s+/).length >= 6) prepScrub(el);
    });
    scope.querySelectorAll('.fr-card, .fr-story').forEach(function (el, i) {
      if (el.classList.contains('fr-curtain')) return;
      el.classList.add('fr-curtain');
      el.style.setProperty('--d', (i % 3) * 90 + 'ms');
      pending.push(el);
    });
    scope.querySelectorAll(BLOCKS).forEach(function (el) {
      if (el.classList.contains('fr-rv') || el.classList.contains('fr-curtain') || el.closest('.fr-overlay') || el.querySelector('.fr-curtain')) return;
      if (el.classList.contains('fr-done') || el.querySelector('.fr-done')) return;
      el.classList.add('fr-rv');
      var sib = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
      el.style.setProperty('--d', Math.min(sib, 5) * 60 + 'ms');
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
      drifts = drifts.filter(function (d) { return d.el.isConnected; });
      drifts.forEach(function (d) {
        var r = d.el.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var p = (r.top + r.height / 2) / vh - 0.5; // -0.5 … 0.5
        d.el.style.transform = 'translate3d(' + (p * 60 * d.dir).toFixed(1) + 'px,0,0)';
      });
      scrubs.forEach(function (s) {
        var r = s.el.getBoundingClientRect();
        var p = (vh * 0.9 - r.top) / (vh * 0.55);
        p = Math.max(0, Math.min(1, p));
        var lit = Math.round(p * s.words.length);
        if (lit === s.last) return;
        s.last = lit;
        s.words.forEach(function (w, i) { w.classList.toggle('on', i < lit); });
      });
      if (bar) {
        var h = root.scrollHeight - vh;
        bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(scrollY / h, 1) : 0) + ')';
      }
    });
  }
  addEventListener('scroll', function () { tick(); }, { passive: true });
  addEventListener('resize', function () { tick(); });

  /* 5. Smooth, weighted scroll on desktop (mouse wheel / trackpad) */
  function smooth() {
    if (!fine) return;
    var target = scrollY, cur = scrollY, running = false;
    function max() { return root.scrollHeight - innerHeight; }
    addEventListener('wheel', function (e) {
      if (e.ctrlKey || e.defaultPrevented || (e.target.closest && e.target.closest('.fr-overlay, textarea, select'))) return;
      if (document.querySelector('.fr-overlay:not([hidden])')) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      var dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
      if (!running) { target = cur = scrollY; }
      target = Math.max(0, Math.min(max(), target + dy));
      if (!running) { running = true; requestAnimationFrame(step); }
    }, { passive: false });
    function step() {
      cur += (target - cur) * 0.1;
      if (Math.abs(target - cur) < 0.5) { cur = target; running = false; }
      scrollTo(0, cur);
      if (running) requestAnimationFrame(step);
    }
  }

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
    scan(); smooth(); cursor();
    ['latest-grid', 'explore-body', 'explore-tabs'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) new MutationObserver(function () { scan(el); }).observe(el, { childList: true });
    });
    setTimeout(function () { tick(true); }, 300);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
