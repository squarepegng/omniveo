/* Product cards: a field of printed dots lies over each painting. It drifts while you
   point at a card (or reach it with the keyboard) and rests the remainder of the time. */
(function () {
  var GAP = 9, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function hash(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
  function noise(x, y) {
    var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    var a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  document.querySelectorAll('.card').forEach(function (card, n) {
    var c = document.createElement('canvas'), g = c.getContext('2d');
    c.className = 'card-dots'; c.setAttribute('aria-hidden', 'true');
    card.querySelector('img').after(c);
    var w = 0, h = 0, clock = n * 40, last = 0, frame = 0, stopAt = 0, active = false;

    function draw() {
      g.clearRect(0, 0, w, h); g.fillStyle = '#fff';
      for (var y = GAP / 2; y < h; y += GAP) for (var x = GAP / 2; x < w; x += GAP) {
        var f = noise(x / 105 + clock * .22, y / 80 - clock * .13) * .7 + noise(x / 38 - clock * .16, y / 38 + 9) * .3;
        var step = f > .66 ? 1 : f > .56 ? .6 : f > .47 ? .28 : 0; // print has steps, not fades
        if (!step) continue;
        g.globalAlpha = step; g.beginPath(); g.arc(x, y, 1.7, 0, 6.2832); g.fill();
      }
    }
    function tick(now) {
      frame = active || now < stopAt ? requestAnimationFrame(tick) : 0;
      if (now - last < 32) return;
      clock += Math.min(now - last, 60) / 1000; last = now; draw();
    }
    function start() { active = true; if (!calm && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); } }
    function stop() { active = card.matches(':hover, :focus-visible'); stopAt = performance.now() + 500; }

    new ResizeObserver(function () {
      var k = Math.min(devicePixelRatio || 1, 2);
      w = card.clientWidth; h = card.clientHeight; c.width = w * k; c.height = h * k; g.setTransform(k, 0, 0, k, 0, 0); draw();
    }).observe(card);
    card.addEventListener('pointerenter', start); card.addEventListener('pointerleave', stop);
    card.addEventListener('focus', start); card.addEventListener('blur', stop);
  });
})();

/* The two videos: each plays only while it is on screen, and never on its own for people who ask for less motion. */
[].slice.call(document.querySelectorAll('.clip')).forEach(function (clip) {
  var v = clip.querySelector('video'), seen = false;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function apply() {
    if (seen && !still) v.play().catch(function () {}); else v.pause();
  }
  new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; apply(); }, { rootMargin: '150px' }).observe(clip);
});
