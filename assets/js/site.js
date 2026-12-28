// Starfield hero, mobile menu, and section highlighting in the nav. No dependencies.
(function () {
  // ---------------------------------------------------------------- Starfield
  // Three layers of stars drift at different speeds as the cursor moves, with an occasional meteor.
  // A tap drops a BFPaper-style tap circle whose ring lights up the stars it passes.
  // Runs only while the hero is on screen; with "reduce motion" it draws one still frame.
  var canvas = document.querySelector('.hero-canvas');
  if (canvas && canvas.getContext) (function () {
    var hero = canvas.parentElement, ctx = canvas.getContext('2d');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ACCENT = (getComputedStyle(document.documentElement).getPropertyValue('--accent') || '#939bff').trim();
    var AC = [0, 2, 4].map(function (i) { return parseInt(ACCENT.replace('#', '').substr(i, 2), 16); });
    // recolour ripples and meteors when the visitor picks another theme
    document.addEventListener('themechange', function () {
      var hx = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
      if (/^#[0-9a-f]{6}$/i.test(hx)) AC = [0, 2, 4].map(function (i) { return parseInt(hx.substr(i + 1, 2), 16); });
    });
    function rgba(a) { return 'rgba(' + AC[0] + ',' + AC[1] + ',' + AC[2] + ',' + a + ')'; }

    var SPEED = 260, LIFE = 2.6;
    var w = 0, h = 0, stars = [], ripples = [], meteors = [], taps = [];
    var tx = 0, ty = 0, px = 0, py = 0, nextMeteor = 1.2, nextAuto = 1;
    var visible = true, running = false, t0 = performance.now();

    // Match the canvas to the hero's real size whenever it changes (window resize, a phone's
    // address bar, a side pane opening), so the drawing is never stretched. Stars keep
    // fractional positions, so a resize spreads them out instead of reshuffling them.
    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var nw = hero.clientWidth, nh = hero.clientHeight;
      if (!nw || !nh) return;
      w = nw; h = nh;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(500, w * h / 3800));          // same density as the demo, at any size
      while (stars.length < n) {
        var z = Math.random() < 0.6 ? 0.3 : (Math.random() < 0.7 ? 0.65 : 1);
        stars.push({ fx: Math.random(), fy: Math.random(), z: z,
          r: (0.5 + Math.random() * 0.6) * (0.6 + z * 0.7), a: 0.3 + Math.random() * 0.6,
          tw: Math.random() * 6.3, tws: 0.6 + Math.random() * 1.4 });
      }
      stars.length = n;
      draw((performance.now() - t0) / 1000);
    }

    // One clock that never runs backwards: frame timestamps can trail performance.now(),
    // and a ripple must never be drawn before it started.
    var lastT = 0;
    function draw(t) {
      t = Math.max(t, lastT); lastT = t;
      ctx.clearRect(0, 0, w, h);
      px += (tx - px) * 0.06; py += (ty - py) * 0.06;
      while (taps.length) { var tp = taps.shift(); ripples.push({ x: tp.x, y: tp.y, t: t }); nextAuto = t + 6; }
      if (!reduce && t > nextAuto) { nextAuto = t + 5; ripples.push({ x: w * (0.2 + Math.random() * 0.6), y: h * (0.25 + Math.random() * 0.5), t: t }); }
      ripples = ripples.filter(function (r) { return t - r.t < LIFE; });

      ctx.fillStyle = '#fff';
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i], x = s.fx * w - px * 22 * s.z, y = s.fy * h - py * 14 * s.z;
        var tw = reduce ? 1 : 0.75 + 0.25 * Math.sin(s.tw + t * s.tws), b = 0;
        for (var j = 0; j < ripples.length; j++) {
          var rp = ripples[j], age = t - rp.t, d = Math.abs(Math.hypot(x - rp.x, y - rp.y) - age * SPEED);
          if (d < 30) b = Math.max(b, (1 - d / 30) * (1 - age / LIFE));
        }
        ctx.globalAlpha = Math.min(1, s.a * tw + b);
        ctx.beginPath(); ctx.arc(x, y, s.r + b * 1.4, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (var k = 0; k < ripples.length; k++) {
        var r = ripples[k], a2 = t - r.t, rad = a2 * SPEED, f = 1 - a2 / LIFE;
        ctx.beginPath(); ctx.arc(r.x, r.y, Math.min(rad, 46), 0, 6.283); ctx.fillStyle = rgba(0.16 * f * f); ctx.fill();
        ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, 6.283); ctx.strokeStyle = rgba(0.55 * f); ctx.lineWidth = 1.5; ctx.stroke();
      }

      if (!reduce && t > nextMeteor) {
        nextMeteor = t + 2.2 + Math.random() * 3;
        meteors.push({ x: w * (0.35 + Math.random() * 0.7), y: -10 + Math.random() * h * 0.25, ang: Math.PI * (0.14 + Math.random() * 0.12), t: t, z: Math.random() < 0.5 ? 0.65 : 1 });
      }
      meteors = meteors.filter(function (m) { return t - m.t < 1.1; });
      for (var m = 0; m < meteors.length; m++) {
        var me = meteors[m], age2 = t - me.t, dist = age2 * 640, len = 150 * me.z, fade = 1 - age2 / 1.1;
        var hx = me.x - Math.cos(me.ang) * dist - px * 22 * me.z, hy = me.y + Math.sin(me.ang) * dist - py * 14 * me.z;
        var ex = hx + Math.cos(me.ang) * len, ey = hy - Math.sin(me.ang) * len;
        var g = ctx.createLinearGradient(hx, hy, ex, ey);
        g.addColorStop(0, 'rgba(255,255,255,' + 0.9 * fade + ')'); g.addColorStop(0.3, rgba(0.45 * fade)); g.addColorStop(1, rgba(0));
        ctx.strokeStyle = g; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex, ey); ctx.stroke();
      }
    }

    function loop(now) {
      if (!visible) { running = false; return; }
      draw((now - t0) / 1000);
      requestAnimationFrame(loop);
    }
    function start() { if (!running && !reduce) { running = true; requestAnimationFrame(loop); } }

    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    hero.addEventListener('pointerleave', function () { tx = ty = 0; });
    hero.addEventListener('pointerdown', function (e) {
      if (e.target.closest('a, button')) return;   // links and buttons keep their normal job
      var r = hero.getBoundingClientRect();
      taps.push({ x: e.clientX - r.left, y: e.clientY - r.top });
      if (reduce) draw((performance.now() - t0) / 1000);
    });
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(hero);
    else window.addEventListener('resize', resize);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) start(); }).observe(hero);
    }
    resize(); start();
  })();

  // ---------------------------------------------------------------- Theme picker
  // The choice is stored in this browser (localStorage) and applied before first paint by a
  // small script in <head>, so it carries across pages and visits.
  var picker = document.querySelector('.theme-picker');
  if (picker) (function () {
    var toggleBtn = picker.querySelector('.theme-toggle'), menu = picker.querySelector('.theme-menu');
    var items = Array.prototype.slice.call(menu.querySelectorAll('[data-theme-id]'));
    var current = document.documentElement.getAttribute('data-theme') || items[0].dataset.themeId;
    function mark(id) { items.forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.themeId === id)); }); }
    function open(o) {
      menu.hidden = !o; toggleBtn.setAttribute('aria-expanded', String(o));
      if (o) (items.filter(function (b) { return b.getAttribute('aria-checked') === 'true'; })[0] || items[0]).focus();
    }
    mark(current);
    toggleBtn.addEventListener('click', function () { open(menu.hidden); });
    items.forEach(function (b, i) {
      b.addEventListener('click', function () {
        current = b.dataset.themeId;
        document.documentElement.setAttribute('data-theme', current);
        try { localStorage.setItem('theme', current); } catch (e) {}
        mark(current); open(false); toggleBtn.focus();
        document.dispatchEvent(new CustomEvent('themechange'));
      });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus();
        }
      });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { open(false); toggleBtn.focus(); } });
    document.addEventListener('click', function (e) { if (!menu.hidden && !picker.contains(e.target)) open(false); });
  })();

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
