// 3D starfield hero, mobile menu, and section highlighting in the nav. No dependencies.
(function () {
  // ---------------------------------------------------------------- 3D starfield
  // A perspective starfield drawn on a canvas. The camera drifts slowly forward and tilts toward
  // the cursor; meteors fly through the depth; a tap sends a spherical shockwave through the stars.
  // Runs only while the hero is on screen; with "reduce motion" it draws one still frame.
  var canvas = document.querySelector('.hero-canvas');
  if (canvas && canvas.getContext) (function () {
    var hero = canvas.parentElement, ctx = canvas.getContext('2d');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ACCENT = (getComputedStyle(document.documentElement).getPropertyValue('--accent') || '#939bff').trim();
    var AC = [0, 2, 4].map(function (i) { return parseInt(ACCENT.replace('#', '').substr(i, 2), 16); });
    function rgba(a) { return 'rgba(' + AC[0] + ',' + AC[1] + ',' + AC[2] + ',' + a + ')'; }
    function rand(a, b) { return a + Math.random() * (b - a); }

    var NEAR = 0.08, FAR = 1.6, SPREAD = 1.4, DRIFT = 0.025, WSPEED = 0.55, WLIFE = 2.8;
    var w = 0, h = 0, stars = [], waves = [], meteors = [], taps = [];
    var tx = 0, ty = 0, px = 0, py = 0, yaw = 0, pitch = 0;
    var nextMeteor = 1, nextAuto = 1.2, last = 0, visible = true, running = false, t0 = performance.now();

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = hero.clientWidth; h = hero.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(520, w * h / 1700));
      stars = [];
      for (var i = 0; i < n; i++) stars.push({ x: rand(-SPREAD, SPREAD), y: rand(-SPREAD, SPREAD) * 0.75, z: rand(NEAR, FAR), a: rand(0.4, 1), tw: rand(0, 6.3), tws: rand(0.6, 2) });
      if (reduce) draw(0);
    }
    function f() { return Math.min(w, h) * 0.55; }
    // rotate a world point around the scene centre by camera yaw/pitch, then perspective-project
    function project(x, y, z) {
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      var x1 = x * cy - (z - 0.5) * sy, z1 = x * sy + (z - 0.5) * cy + 0.5;
      var y1 = y * cp - (z1 - 0.5) * sp, z2 = y * sp + (z1 - 0.5) * cp + 0.5;
      if (z2 < NEAR * 0.5) return null;
      return { x: w / 2 + x1 / z2 * f(), y: h / 2 + y1 / z2 * f(), z: z2 };
    }

    function draw(t) {
      var dt = Math.min(0.05, t - last); last = t;
      ctx.clearRect(0, 0, w, h);
      px += (tx - px) * 0.05; py += (ty - py) * 0.05;
      yaw = px * 0.12; pitch = -py * 0.08;

      while (taps.length) {
        var tp = taps.shift(), zc = 0.55;
        waves.push({ x: (tp.x - w / 2) * zc / f(), y: (tp.y - h / 2) * zc / f(), z: zc, t: t }); nextAuto = t + 6;
      }
      if (!reduce && t > nextAuto) { nextAuto = t + 5.5; waves.push({ x: rand(-0.35, 0.35), y: rand(-0.2, 0.2), z: rand(0.45, 0.8), t: t }); }
      waves = waves.filter(function (wv) { return t - wv.t < WLIFE; });

      // stars drift toward the camera and wrap to the back
      ctx.fillStyle = '#fff';
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        if (!reduce) { s.z -= DRIFT * dt; if (s.z < NEAR) { s.z = FAR; s.x = rand(-SPREAD, SPREAD); s.y = rand(-SPREAD, SPREAD) * 0.75; } }
        var b = 0, ox = 0, oy = 0, oz = 0;
        for (var j = 0; j < waves.length; j++) {
          var wv = waves[j], age = t - wv.t, dx = s.x - wv.x, dy = s.y - wv.y, dz = s.z - wv.z;
          var d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, off = Math.abs(d - age * WSPEED);
          if (off < 0.08) {
            var k = (1 - off / 0.08) * (1 - age / WLIFE);
            if (k > b) b = k;
            var push = k * 0.03; ox += dx / d * push; oy += dy / d * push; oz += dz / d * push;
          }
        }
        var p = project(s.x + ox, s.y + oy, s.z + oz);
        if (!p || p.x < -20 || p.x > w + 20 || p.y < -20 || p.y > h + 20) continue;
        var depth = Math.max(0, 1 - (p.z - NEAR) / (FAR - NEAR));
        var tw = reduce ? 1 : 0.8 + 0.2 * Math.sin(s.tw + t * s.tws);
        var fadeIn = Math.min(1, (FAR - s.z) / 0.25);
        var r = 0.35 + depth * depth * 1.9 + b * 1.6;
        ctx.globalAlpha = Math.min(1, (0.25 + depth * 0.75) * s.a * tw * fadeIn + b);
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.fill();
        if (b > 0.25) {
          ctx.globalAlpha = b * 0.35; ctx.fillStyle = ACCENT;
          ctx.beginPath(); ctx.arc(p.x, p.y, r + 4, 0, 6.283); ctx.fill(); ctx.fillStyle = '#fff';
        }
      }
      ctx.globalAlpha = 1;

      // the shockwave's silhouette: a ring around its projected centre
      for (var m = 0; m < waves.length; m++) {
        var wa = waves[m], ag = t - wa.t, fd = 1 - ag / WLIFE, c = project(wa.x, wa.y, wa.z); if (!c) continue;
        var rad = ag * WSPEED / c.z * f();
        ctx.beginPath(); ctx.arc(c.x, c.y, Math.min(rad, 40), 0, 6.283); ctx.fillStyle = rgba(0.14 * fd * fd); ctx.fill();
        ctx.beginPath(); ctx.arc(c.x, c.y, rad, 0, 6.283); ctx.strokeStyle = rgba(0.4 * fd); ctx.lineWidth = 1.2; ctx.stroke();
      }

      // meteors fly across and toward the camera
      if (!reduce && t > nextMeteor) {
        nextMeteor = t + 2 + Math.random() * 3;
        var dir = Math.random() < 0.5 ? -1 : 1;
        meteors.push({ x: -dir * rand(0.6, 1.1), y: rand(-0.6, -0.2), z: rand(0.7, 1.3), vx: dir * rand(0.9, 1.4), vy: rand(0.25, 0.5), vz: -rand(0.2, 0.5), t: t });
      }
      meteors = meteors.filter(function (me) { return t - me.t < 1.4; });
      for (var n = 0; n < meteors.length; n++) {
        var me = meteors[n], a = t - me.t, fade = Math.sin(Math.PI * Math.min(1, a / 1.4));
        var hx = me.x + me.vx * a, hy = me.y + me.vy * a, hz = me.z + me.vz * a;
        var head = project(hx, hy, hz), tail = project(hx - me.vx * 0.18, hy - me.vy * 0.18, hz - me.vz * 0.18);
        if (!head || !tail) continue;
        var g = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
        g.addColorStop(0, 'rgba(255,255,255,' + 0.95 * fade + ')'); g.addColorStop(0.35, rgba(0.45 * fade)); g.addColorStop(1, rgba(0));
        ctx.strokeStyle = g; ctx.lineWidth = Math.max(1, 1.1 / head.z); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(head.x, head.y); ctx.lineTo(tail.x, tail.y); ctx.stroke();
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
    window.addEventListener('resize', resize);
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
