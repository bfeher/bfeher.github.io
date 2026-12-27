// Tachometer hero, mobile menu, and section highlighting in the nav. No dependencies.
(function () {
  // ---------------------------------------------------------------- Tachometer
  // An analog tach drawn on a canvas. Moving the pointer over the hero revs it, a click blips the
  // throttle, and it blips on its own when left alone. The needle is sprung, shift lights come on
  // as it climbs, and it bounces off the limiter. On wide screens it sits beside the name; on narrow
  // ones it fades back behind the text (CSS). Runs only while the hero is on screen; with
  // "reduce motion" it draws one still frame at idle.
  var canvas = document.querySelector('.hero-canvas');
  if (canvas && canvas.getContext) (function () {
    var hero = canvas.parentElement, inner = hero.querySelector('.hero-inner'), ctx = canvas.getContext('2d');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var css = getComputedStyle(document.documentElement);
    var ACCENT = (css.getPropertyValue('--accent') || '#939bff').trim();
    var STRONG = (css.getPropertyValue('--accent-strong') || '#5b5fe8').trim();
    var TEXT = '#e6e9ef', LINE = 'rgba(167,175,191,0.55)', FAINT = 'rgba(167,175,191,0.22)', MUTED = '#7d879a';
    var RED = 'rgba(242,97,122,', MONO = '"Source Code Pro", ui-monospace, monospace', TAU = Math.PI * 2;

    var w = 0, h = 0, t = 0, thr = 0, target = 0, idle = 0, nextAuto = 1.2, blip = 0, auto = 0, autoAmt = 0;
    var rpm = 900, needle = 900, vel = 0, prev = null, visible = true, running = false, last = 0;

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var nw = hero.clientWidth, nh = hero.clientHeight;
      if (!nw || !nh) return;
      w = nw; h = nh;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(0);
    }

    // Beside the text when there is room, otherwise centred behind it
    function place() {
      var hr = hero.getBoundingClientRect(), ir = inner.getBoundingClientRect();
      var cy = ir.top - hr.top + ir.height / 2;
      if (w >= 900) {
        var R = Math.min(ir.width * 0.21, h * 0.34, 260);
        return { x: ir.left - hr.left + ir.width - R * 1.08, y: cy, R: R };
      }
      return { x: w / 2, y: cy, R: Math.min(w * 0.46, h * 0.4) };
    }

    function step(dt) {
      t += dt; idle += dt;
      if (blip > 0) { blip -= dt; target = 1; }
      if (idle > 3 && t > nextAuto) { nextAuto = t + 3 + Math.random() * 2.5; auto = 0.3 + Math.random() * 0.4; autoAmt = 0.55 + Math.random() * 0.45; }
      if (auto > 0) { auto -= dt; target = Math.max(target, autoAmt); }
      target *= Math.exp(-dt * 1.6);
      thr += (target - thr) * Math.min(1, dt * (target > thr ? 6 : 2.2));
      var goal = 850 + thr * 7900;
      rpm += (goal - rpm) * Math.min(1, dt * (goal > rpm ? 5 : 2.2));
      if (rpm > 8000) rpm = 7650 - Math.random() * 200;               // the limiter cuts fuel
      vel += ((rpm - needle) * 220 - vel * 24) * dt; needle += vel * dt;
    }

    function draw(dt) {
      if (dt) step(dt);
      ctx.clearRect(0, 0, w, h);
      var v = place(), R = v.R, x = v.x, y = v.y;
      function A(k) { return Math.PI * 0.75 + Math.max(-0.2, Math.min(9.3, k)) / 9 * Math.PI * 1.5; }

      ctx.lineWidth = 1.2; ctx.strokeStyle = FAINT; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke();
      ctx.strokeStyle = RED + '0.75)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, R * 0.93, A(7.5), A(9)); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (var k = 0; k <= 36; k++) {
        var val = k / 4, a = A(val), major = k % 4 === 0, len = major ? 0.13 : k % 2 === 0 ? 0.08 : 0.045;
        ctx.strokeStyle = val >= 7.5 ? RED + '0.8)' : major ? TEXT : LINE; ctx.lineWidth = major ? 2 : 1.2;
        ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * R * (0.89 - len), y + Math.sin(a) * R * (0.89 - len)); ctx.lineTo(x + Math.cos(a) * R * 0.89, y + Math.sin(a) * R * 0.89); ctx.stroke();
        if (major) { ctx.fillStyle = val >= 7.5 ? RED + '0.9)' : TEXT; ctx.font = '500 ' + Math.round(R * 0.09) + 'px ' + MONO; ctx.fillText(String(val), x + Math.cos(a) * R * 0.64, y + Math.sin(a) * R * 0.64); }
      }
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = MUTED; ctx.font = Math.max(11, Math.round(R * 0.045)) + 'px ' + MONO; ctx.fillText('×1000 r/min', x, y + R * 0.3);
      ctx.fillStyle = TEXT; ctx.font = '500 ' + Math.round(R * 0.1) + 'px ' + MONO; ctx.fillText(String(Math.round(Math.max(0, rpm) / 10) * 10), x, y + R * 0.5);
      ctx.textAlign = 'start';

      // shift lights
      var flash = rpm > 7500 && Math.floor(t * 12) % 2 === 0;
      [5500, 6000, 6500, 7000, 7500].forEach(function (th, i) {
        ctx.fillStyle = flash ? '#ffffff' : rpm >= th ? (i < 4 ? ACCENT : RED + '0.95)') : 'rgba(167,175,191,0.12)';
        ctx.beginPath(); ctx.arc(x + (i - 2) * R * 0.12, y - R * 0.36, R * 0.03, 0, TAU); ctx.fill();
      });

      // needle
      var na = A(needle / 1000);
      ctx.strokeStyle = STRONG; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - Math.cos(na) * R * 0.12, y - Math.sin(na) * R * 0.12); ctx.lineTo(x + Math.cos(na) * R * 0.84, y + Math.sin(na) * R * 0.84); ctx.stroke();
      ctx.lineCap = 'butt'; ctx.fillStyle = '#0b1120'; ctx.strokeStyle = LINE; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x, y, R * 0.06, 0, TAU); ctx.fill(); ctx.stroke();
    }

    function loop(now) {
      if (!visible) { running = false; return; }
      draw(Math.min(0.033, (now - last) / 1000)); last = now;
      requestAnimationFrame(loop);
    }
    function start() { if (!running && !reduce) { running = true; last = performance.now(); requestAnimationFrame(loop); } }

    hero.addEventListener('pointermove', function (e) {
      var m = { x: e.clientX, y: e.clientY };
      if (prev) target = Math.min(1, target + Math.hypot(m.x - prev.x, m.y - prev.y) * 0.004);
      prev = m; idle = 0;
    });
    hero.addEventListener('pointerleave', function () { prev = null; });
    hero.addEventListener('pointerdown', function (e) {
      if (e.target.closest('a, button')) return;   // links and buttons keep their normal job
      blip = 0.35; idle = 0;
    });
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(hero);
    else window.addEventListener('resize', resize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { draw(0); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) start(); }).observe(hero);
    }
    resize(); start();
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
