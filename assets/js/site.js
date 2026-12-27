// Starfield, mobile menu, and section highlighting in the nav. No dependencies.
(function () {
  // Starfield: scatter stars into every .stars layer. A few twinkle (CSS handles reduced motion).
  document.querySelectorAll('.stars').forEach(function (layer) {
    var count = Math.round(Math.min(160, (layer.offsetWidth * layer.offsetHeight) / 9000));
    var frag = document.createDocumentFragment();
    for (var i = 0; i < count; i++) {
      var s = document.createElement('span');
      var size = Math.random() < 0.85 ? 1 : 2;
      s.style.left = (Math.random() * 100).toFixed(2) + '%';
      s.style.top = (Math.random() * 100).toFixed(2) + '%';
      s.style.width = s.style.height = size + 'px';
      s.style.opacity = (0.35 + Math.random() * 0.6).toFixed(2);
      if (Math.random() < 0.3) {
        s.className = 'twinkle';
        s.style.animationDelay = (Math.random() * 6).toFixed(2) + 's';
        s.style.animationDuration = (3 + Math.random() * 4).toFixed(2) + 's';
      }
      frag.appendChild(s);
    }
    layer.appendChild(frag);
  });

  // Mobile menu
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('open', !open);
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { toggle.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); }
    });
  }

  // Highlight the section in view (home page only)
  if (!document.body.classList.contains('home') || !('IntersectionObserver' in window)) return;
  var links = {};
  document.querySelectorAll('.site-nav a[data-section]').forEach(function (a) { links[a.dataset.section] = a; });
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      Object.keys(links).forEach(function (id) { links[id].removeAttribute('aria-current'); });
      var link = links[entry.target.id];
      if (link) link.setAttribute('aria-current', 'page');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  Object.keys(links).forEach(function (id) {
    var section = document.getElementById(id);
    if (section) observer.observe(section);
  });
})();
