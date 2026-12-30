/* "Come and build with us": the sea arrives cut into strips that slide into one picture as you scroll.
   The waves keep moving inside every strip. Once the last one is home this sheet steps aside and
   the plain video shows, so nothing is drawn while you read. Stop part way, or arrive by a link, and
   the strips finish by themselves. It starts afresh the next time the sea comes into view.
   The still picture is all anyone gets who asks for less motion, or whose browser cannot do this. */
(function () {
  var sea = document.querySelector('.finale .sea');
  if (!sea || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var c = document.createElement('canvas'), pen = c.getContext('2d', { alpha: false });
  if (!pen) return;
  c.className = 'sea sea-cut'; c.setAttribute('aria-hidden', 'true'); sea.after(c);
  var still = new Image(); still.src = sea.poster;

  var W = 0, H = 0, pos = [0, .5], strips = [], now = 0, last = 0, frame = 0, seen = false, whole = false, moved = 0;
  // one copy of the video's current frame, so the strips do not each have to read the video
  var copy = document.createElement('canvas'), ink = copy.getContext('2d', { alpha: false }), shown = -1;
  function measure() {
    var w = c.clientWidth, h = c.clientHeight, k = Math.min(window.devicePixelRatio || 1, 2, 1700 / Math.max(w, 1));
    if (!w || !h) return;
    W = c.width = Math.round(w * k); H = c.height = Math.round(h * k);
    pos = getComputedStyle(sea).objectPosition.split(' ').map(function (p) { return parseFloat(p) / 100; });
    var n = Math.max(7, Math.min(16, Math.round(w / 100))), beside = w > 760;
    strips = [];
    for (var i = 0; i < n; i++) {
      var along = i / (n - 1);
      // beside the words the cuts start small, so the headline stays easy to read
      var far = beside ? .012 + .175 * Math.pow(Math.max(0, (along - .12) / .88), .8) : .09 + .07 * along;
      strips.push({ x: Math.round(W * i / n), end: Math.round(W * (i + 1) / n), off: far * (i % 2 ? 1 : -1) * (i % 3 ? 1 : .7), wait: along * .45 });
    }
  }
  // 0 as the picture comes into view, 1 once most of it is on screen
  function goal() {
    var top = c.getBoundingClientRect().top, vh = innerHeight, from = vh * .8, to = vh - Math.min(c.clientHeight, vh) * .97;
    return Math.max(0, Math.min(1, (from - top) / (from - to)));
  }
  function paint() {
    var pic = sea.readyState > 1 && sea.videoWidth ? sea : still, w = pic.videoWidth || pic.naturalWidth, h = pic.videoHeight || pic.naturalHeight;
    if (!w || !W) return;
    if (pic === sea) {
      if (copy.width !== w) { copy.width = w; copy.height = h; shown = -1; }
      if (shown !== sea.currentTime) { ink.drawImage(sea, 0, 0, w, h); shown = sea.currentTime; }
      pic = copy;
    }
    var most = 0;
    strips.forEach(function (s) {
      var t = Math.max(0, Math.min(1, (now - s.wait) / .55));
      s.left = 1 - t * t * (3 - 2 * t); s.gap = s.off * s.left; most = Math.max(most, Math.abs(s.gap));
    });
    // just enough zoom that no strip runs out of picture; it eases back to the video's own framing
    var z = Math.max(W / w, H / h) * (1 + 2 * most + (most ? .004 : 0)), dw = w * z, dh = h * z, x = (W - dw) * pos[0], y = (H - dh) * pos[1];
    strips.forEach(function (s) {
      var wide = s.end - s.x;
      pen.drawImage(pic, (s.x - x) / z, 0, wide / z, h, s.x, y + s.gap * H, wide, dh);
      if (s.left > .002) { pen.fillStyle = 'rgba(8,18,30,' + (s.off > 0 ? .2 : .04) * s.left + ')'; pen.fillRect(s.x, 0, wide, H); }
    });
  }
  function tick(time) {
    var dt = Math.min(time - last, 60), to = goal(), rest = time - moved > 450 && to > .2; last = time;
    if (rest) now = Math.min(1, now + dt / 1300); else now += (Math.max(to, now) - now) * (1 - Math.exp(-dt / 170));
    if (rest) to = 1;
    if (Math.abs(to - now) < .0008) now = to;
    whole = now === 1;
    if (!whole) paint();
    c.style.visibility = whole ? 'hidden' : 'visible';
    frame = seen && !whole ? requestAnimationFrame(tick) : 0;
  }
  function wake() { moved = performance.now(); if (seen && !whole && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); } }
  measure(); new ResizeObserver(function () { measure(); if (now < 1) paint(); }).observe(c);
  still.onload = wake;
  addEventListener('scroll', wake, { passive: true });
  new IntersectionObserver(function (es) {
    var was = seen; seen = es[es.length - 1].isIntersecting;
    if (seen && !was) { now = goal(); whole = false; wake(); }
  }, { rootMargin: '120px' }).observe(c);
})();
