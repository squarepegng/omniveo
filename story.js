/* The story is told in one place. The screen holds still while you scroll, and the view pulls
   back at one steady pace: three groups of paintings, each keeping its own arrangement, come in
   past the edges and settle towards the words. On the last part they fade and leave the founders
   alone. The plain page, picture above text, stays for people who ask for less motion, for very
   short screens, and for browsers without scripts. */
(function () {
  var story = document.querySelector('.story'), pin = story.querySelector('.story-pin'), flock = story.querySelector('.flock');
  var beats = [story.querySelector('h2')].concat([].slice.call(story.querySelectorAll('.chapter')));
  var srcs = [].slice.call(story.querySelectorAll('.chapter figure img')).map(function (i) { return i.getAttribute('src'); });
  var W = 895, H = 1120, BIG = 1.6, END = beats.length - .5, LEAVE = beats.length - 2.05;

  /* Each group is a flat sheet of pictures the view starts right against, at step "from".
     wide and tall: where a picture is at the end, from the middle (% of screen width, % of height), and its width. */
  srcs = srcs.concat(flock.dataset.more.split(' '));
  var birds = [
    { pic: 0, from: -1.7, wide: [-32, -19, 13],   tall: [-26, -31, 27] },  // phone
    { pic: 4, from: -1.7, wide: [31, -24, 9.5],   tall: [27, -35, 21] },   // pocket watch
    { pic: 6, from: -1.7, wide: [-11, 34, 7.5] },                          // lemon
    { pic: 1, from: -.7,  wide: [35, 16, 14.5],   tall: [27, 32, 28] },    // laurel wreath
    { pic: 5, from: -.7,  wide: [-34, 24, 10.5],  tall: [-28, 35, 22] },   // fallen king
    { pic: 2, from: -.7,  wide: [-8, -33, 7],     tall: [1, -36, 16] },    // sewing
    { pic: 7, from: 1.1,  wide: [13, 33, 10],     tall: [-1, 37, 19] },    // arch
    { pic: 3, from: 1.1,  wide: [12, -33, 6] }                             // seal
  ];
  birds.forEach(function (b) {
    var box = b.box = document.createElement('div'), img = b.img = new Image();
    b.shape = H / W;
    img.alt = ''; img.decoding = 'async';
    box.appendChild(img); flock.appendChild(box);
  });

  // on a touch screen a tap does what pointing does with a mouse
  var faces = [].slice.call(story.querySelectorAll('.face'));
  faces.forEach(function (f) {
    f.addEventListener('click', function () {
      if (matchMedia('(hover: hover)').matches) return;
      var was = f.classList.contains('shown');
      faces.forEach(function (o) { o.classList.toggle('shown', o === f && !was); });
    });
  });

  var on = false, seen = false, frame = 0, last = 0, moved = 0, now = 0, step = -1, vw = 0, vh = 0;
  function goal() {
    var far = story.offsetHeight - pin.offsetHeight;
    return Math.min(Math.max(-story.getBoundingClientRect().top / far, 0), 1) * END;
  }
  function measure() {
    vw = pin.clientWidth; vh = pin.clientHeight;
    var upright = vw < vh, unit = upright ? Math.min(vw, vh * .47) / 100 : Math.min(vw, vh * 1.6) / 100;
    birds.forEach(function (b) {
      var at = upright ? b.tall : b.wide; b.off = !at; b.box.hidden = b.off; if (b.off) return;
      // a phone starts further back, so the first paintings already show beside the headline
      b.start = upright ? { '-1.7': -8, '-0.7': -3.6, '1.1': 0 }[b.from] : b.from;
      b.x = at[0] * vw / 100; b.y = at[1] * vh / 100; b.w = at[2] * unit; b.h = b.w * b.shape;
      b.box.style.width = b.w * BIG + 'px'; b.box.style.height = b.h * BIG + 'px';
      b.box.style.margin = -b.h * BIG / 2 + 'px 0 0 ' + -b.w * BIG / 2 + 'px';
    });
  }
  /* The words follow the scroll too. Between two parts there is a short stretch (SWAP) in which the old
     words rise, shrink and fade while the new ones come up from below and grow to full size. */
  var SWAP = .5, words = 0;
  function part(v) { return Math.min(Math.max(v, 0), 1); }
  function soft(v) { return v * v * (3 - 2 * v); }
  function swap(n) { return part((words - (n - .7)) / SWAP); } // how far part n has arrived
  function speak() {
    var move = Math.min(vh * .2, 180);
    beats.forEach(function (b, n) {
      var come = n ? swap(n) : 1, go = n < beats.length - 1 ? swap(n + 1) : 0;
      b.style.setProperty('--o', (part((come - .46) / .5) * (1 - part(go / .52))).toFixed(3));
      b.style.setProperty('--y', ((1 - soft(come)) * move - soft(go) * move).toFixed(1) + 'px');
      b.style.setProperty('--s', (1 - .2 * (1 - soft(come)) - .2 * soft(go)).toFixed(4));
    });
    var s = Math.min(Math.max(Math.floor(words + .45), 0), beats.length - 1);
    if (s !== step) { step = s; beats.forEach(function (b, n) { b.classList.toggle('on', n === s); }); }
  }
  // if the scrolling stops halfway through a swap, the words finish it, so the screen is never left between two parts
  function rest(to) {
    var n = Math.ceil(to - .2), far = (to - (n - .7)) / SWAP;
    return n > 0 && n < beats.length && far > 0 && far < 1 ? n - .7 + (far < .5 ? 0 : SWAP) : to;
  }
  function paint() {
    var clear = 1 - Math.min(Math.max((now - LEAVE) / .5, 0), 1);
    flock.style.opacity = clear;
    birds.forEach(function (b) {
      if (b.off) return;
      // a view moving away at an even pace: size is one over distance
      var k = now > b.start ? (LEAVE - b.start) / (now - b.start) : 99;
      var inside = clear > 0 && (Math.abs(b.x) - b.w / 2) * k < vw / 2 + 40 && (Math.abs(b.y) - b.h / 2) * k < vh / 2 + 40;
      b.box.style.visibility = inside ? 'visible' : 'hidden';
      if (inside) b.box.style.transform = 'translate3d(' + b.x * k + 'px,' + b.y * k + 'px,0) scale(' + k / BIG + ')';
    });
    speak();
  }
  function tick(time) {
    var dt = Math.min(time - last, 60), to = goal(); last = time;
    now += (to - now) * (1 - Math.exp(-dt / 150));
    if (Math.abs(to - now) < .0005) now = to;
    var idle = time - moved > 140, aim = idle ? rest(to) : to;
    words += (aim - words) * (1 - Math.exp(-dt / (idle ? 220 : 110)));
    if (Math.abs(aim - words) < .0005) words = aim;
    paint();
    frame = seen && on && (now !== to || words !== aim || !idle) ? requestAnimationFrame(tick) : 0;
  }
  function wake() { moved = performance.now(); if (on && seen && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); } }

  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  function choose() {
    on = !calm.matches && innerHeight >= 560;
    story.classList.toggle('flight', on);
    if (on) { measure(); now = goal(); words = rest(now); step = -1; paint(); }
  }
  choose();
  calm.addEventListener('change', choose);
  addEventListener('scroll', wake, { passive: true });
  var size = innerWidth + 'x' + innerHeight;
  addEventListener('resize', function () {
    var s = innerWidth + 'x' + innerHeight; if (s === size) return; size = s; choose();
  });
  // fetch the pictures shortly before they are needed
  new IntersectionObserver(function (es, o) {
    if (!es[0].isIntersecting) return; o.disconnect();
    birds.forEach(function (b) { b.img.src = srcs[b.pic]; if (b.img.decode) b.img.decode().catch(function () {}); });
  }, { rootMargin: '1600px 0px' }).observe(story);
  new IntersectionObserver(function (es) {
    seen = es[0].isIntersecting;
    if (seen && on) { now = goal(); words = rest(now); paint(); }
  }).observe(story);
})();
