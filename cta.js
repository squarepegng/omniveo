/* Buttons: printed dots gather at the far end. Point at one (or reach it by keyboard)
   and the dots roll across until the whole button has turned over. Everything is drawn
   in "difference", so dark buttons turn light and light ones turn dark by themselves. */
(function () {
  var GAP = 5.5, FULL = GAP * .76, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function hash(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }

  document.querySelectorAll('.cta').forEach(function (b) {
    var c = document.createElement('canvas'), g = c.getContext('2d'), host = b.closest('a') || b;
    c.className = 'cta-dots'; c.setAttribute('aria-hidden', 'true'); b.prepend(c);
    var w = 0, h = 0, p = 0, goal = 0, last = 0, frame = 0;

    function draw() {
      var tail = h * 1.12, soft = 56, front = p * (w + soft + 16);
      g.clearRect(0, 0, w, h); g.save();
      // The dots are cut to the pill here: Safari on iPhone does not clip blended layers to round corners.
      g.beginPath(); g.arc(h / 2, h / 2, h / 2, Math.PI / 2, Math.PI * 1.5); g.arc(w - h / 2, h / 2, h / 2, -Math.PI / 2, Math.PI / 2); g.closePath(); g.clip();
      g.fillStyle = '#fff'; g.beginPath();
      for (var j = 0, y = h / 2 - Math.ceil(h / 2 / GAP) * GAP; y < h + GAP; y += GAP, j++) {
        for (var i = 0, x = w - GAP / 2; x > -GAP; x -= GAP, i++) {
          var far = w - x, rest = Math.max(0, 1 - far / tail);
          var r = Math.max(rest * .58, Math.min(1, (front - far + (hash(i, j) - .5) * 16) / soft)) * FULL;
          if (r > .35) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.2832); }
        }
      }
      g.fill(); g.restore();
    }
    function tick(now) {
      var dt = Math.min(now - last, 40) / 1000; last = now;
      p += (goal - p) * (1 - Math.exp(-dt * 7.5));
      if (Math.abs(goal - p) < .003) p = goal;
      draw(); frame = p === goal ? 0 : requestAnimationFrame(tick);
    }
    function go(to) {
      goal = to;
      if (calm) { p = to; draw(); } else if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    }
    new ResizeObserver(function () {
      var k = Math.min(devicePixelRatio || 1, 2);
      w = b.clientWidth; h = b.clientHeight; c.width = w * k; c.height = h * k; g.setTransform(k, 0, 0, k, 0, 0); draw();
    }).observe(b);
    b.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') go(1); });
    b.addEventListener('pointerleave', function () { go(0); });
    b.addEventListener('pointerdown', function () { go(1); });
    b.addEventListener('pointercancel', function () { go(0); });
    host.addEventListener('focus', function () { if (host.matches(':focus-visible')) go(1); });
    host.addEventListener('blur', function () { go(0); });
  });
})();
