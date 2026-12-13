(function () {
  // Colors per section: [background, text, accent]
  var THEME = {
    'Game Analysis': ['#F6F2EA', '#141210', '#C8136F', 'border:3px solid #141210'],
    'Analysis': ['#F6F2EA', '#141210', '#C8136F', 'border:3px solid #141210'],
    'News': ['#141210', '#F6F2EA', '#F2C14E'],
    'Performance': ['#E3262B', '#F6F2EA', '#141210'],
    'Moments': ['#141210', '#F6F2EA', '#F59AB9'],
    'Business & Strategy': ['#F2711C', '#141210', '#141210'],
    'Sport × Culture': ['#C8136F', '#F6F2EA', '#141210'],
    'The Agenda': ['#1D3FBF', '#F6F2EA', '#F59AB9'],
    'Sports 101': ['#1F7A3A', '#F6F2EA', '#F6F2EA']
  };
  var TABS = [
    ['cult', 'Sport × Culture', '#C8136F', '#F6F2EA', 'Fashion, music, merch — everything around the game.'],
    ['biz', 'Business & Strategy', '#E3262B', '#F6F2EA', 'How the money, the brands and the clubs really work.'],
    ['mom', 'Moments', '#141210', '#EDE8DE', "It's not only the race. It's what you felt."],
    ['ana', 'Analysis', '#1D3FBF', '#F6F2EA', 'Big games, read closely.'],
    ['s101', 'Sports 101', '#1F7A3A', '#F6F2EA', 'New here? Start with the basics. No judgment.']
  ];
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  fetch('/data/articles.json').then(function (r) { return r.json(); }).then(function (A) {
    // newest first (articles with a date first, by date)
    A = A.slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    buildMenu(A);
    buildLatest(A);
    buildExplore(A);
  });

  function buildLatest(A) {
    var g = document.getElementById('latest-grid');
    if (!g) return;
    var L = A.filter(function (a) { return a.latest; }).slice(0, 6);
    g.innerHTML = L.map(function (a) {
      var t = THEME[a.section] || THEME['News'];
      return '<a class="fr-card" href="/' + a.slug + '" style="background:' + t[0] + ';color:' + t[1] + ';' + (t[3] || '') + '">' +
        '<span class="k" style="color:' + t[2] + '">' + esc(a.section) + ' — ' + esc(a.sport) + '</span>' +
        '<span class="t">' + esc(a.title) + '</span><span class="d">' + esc(a.deck) + '</span></a>';
    }).join('');
  }

  function buildExplore(A) {
    var tabs = document.getElementById('explore-tabs'), body = document.getElementById('explore-body');
    if (!tabs || !body) return;
    var cur = 'cult';
    function render() {
      tabs.innerHTML = TABS.map(function (t) {
        var on = t[0] === cur;
        return '<button type="button" class="fr-tab" data-k="' + t[0] + '" aria-pressed="' + on + '" style="' + (on ? 'background:' + t[2] + ';border-color:' + t[2] + ';color:' + t[3] : '') + '">' + esc(t[1]) + '</button>';
      }).join('');
      var t = TABS.filter(function (x) { return x[0] === cur; })[0];
      var list = A.filter(function (a) { return a.tab === cur && !a.latest; });
      if (!list.length) list = A.filter(function (a) { return a.tab === cur; });
      body.innerHTML = '<div class="fr-head" style="background:' + t[2] + ';color:' + t[3] + '"><span class="n">' + esc(t[1]) + '</span><span class="d">' + esc(t[4]) + '</span></div>' +
        '<div class="fr-list">' + list.map(function (a) {
          return '<a class="fr-story" href="/' + a.slug + '" style="border-color:' + t[2] + '"><span class="t">' + esc(a.title) + '</span><span class="d">' + esc(a.deck) + '</span><span class="k">Read the story →</span></a>';
        }).join('') + '</div>';
    }
    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-k]');
      if (b) { cur = b.getAttribute('data-k'); render(); }
    });
    render();
  }

  function buildMenu(A) {
    var ov = document.createElement('div');
    ov.className = 'fr-overlay'; ov.hidden = true;
    ov.innerHTML = '<div class="fr-panel" role="dialog" aria-label="Menu">' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><a class="logo" href="/">Front Row</a><button type="button" class="fr-close" aria-label="Close menu">✕</button></div>' +
      '<label class="fr-label" style="display:flex;flex-direction:column;gap:8px">Search<input class="fr-search" type="search" placeholder="Mbappé, Super Bowl, F1…"></label>' +
      '<div style="display:flex;flex-direction:column;gap:10px"><span class="fr-label">Sections</span><div class="fr-chips" data-g="s"></div></div>' +
      '<div style="display:flex;flex-direction:column;gap:10px"><span class="fr-label">By sport</span><div class="fr-chips" data-g="p"></div></div>' +
      '<div style="border-top:3px solid #141210"><span class="fr-label fr-count" style="display:block;padding:10px 0"></span><div class="fr-results"></div></div>' +
      '</div><button type="button" class="fr-scrim" aria-label="Close menu"></button>';
    document.body.appendChild(ov);
    var secs = ['All', 'Game Analysis', 'News', 'Performance', 'Business & Strategy', 'Sport × Culture', 'Moments', 'Analysis', 'The Agenda', 'Sports 101'];
    var sports = ['Football', 'F1', 'NBA', 'NFL', 'Tennis', 'MotoGP', 'Boxing'];
    var tag = 'All', q = '';
    function chips() {
      ov.querySelector('[data-g="s"]').innerHTML = secs.map(function (s) { return '<button type="button" class="fr-chip" data-t="' + esc(s) + '" aria-pressed="' + (tag === s) + '">' + esc(s) + '</button>'; }).join('');
      ov.querySelector('[data-g="p"]').innerHTML = sports.map(function (s) { return '<button type="button" class="fr-chip" data-t="' + esc(s) + '" aria-pressed="' + (tag === s) + '">' + esc(s) + '</button>'; }).join('');
    }
    function results() {
      var R = A.filter(function (a) {
        return (tag === 'All' || a.section === tag || a.sport === tag) &&
          (!q || (a.title + ' ' + a.section + ' ' + a.sport + ' ' + a.deck).toLowerCase().indexOf(q) > -1);
      });
      ov.querySelector('.fr-count').textContent = R.length ? R.length + (R.length > 1 ? ' stories' : ' story') : 'No story yet — more coming soon';
      ov.querySelector('.fr-results').innerHTML = R.map(function (a) {
        return '<a class="fr-result" href="/' + a.slug + '"><span class="k">' + esc(a.section) + ' — ' + esc(a.sport) + '</span><span class="t">' + esc(a.title) + '</span></a>';
      }).join('');
    }
    chips(); results();
    ov.addEventListener('click', function (e) {
      var c = e.target.closest('.fr-chip');
      if (c) { var t = c.getAttribute('data-t'); tag = (tag === t ? 'All' : t); chips(); results(); }
      if (e.target.closest('.fr-close') || e.target.classList.contains('fr-scrim')) ov.hidden = true;
    });
    ov.querySelector('.fr-search').addEventListener('input', function (e) { q = e.target.value.toLowerCase().trim(); results(); });
    document.querySelectorAll('.fr-menu-btn').forEach(function (b) {
      b.addEventListener('click', function () { ov.hidden = false; ov.querySelector('.fr-search').focus(); });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') ov.hidden = true; });
  }
})();
