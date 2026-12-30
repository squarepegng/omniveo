/* The opening is one living surface. The woman breathes, sways and blinks, and a glint crosses
   her glass. Scrolling sends a wave through everything, headline included, and the mouse
   or a finger leaves ripples, as a finger does on water: strong where it touches, spreading, then gone.
   The real headline and the still picture stay underneath, for screen readers, for people who
   ask for less motion, and for browsers that cannot do this. */
(function () {
  var still = document.querySelector('.open-art');
  if (!still || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Ripples and movement are worked out on a fine grid of points, which is light work; the pixels
  // between them only look up the painting.
  var VERT = [
    'precision highp float;',
    'attribute vec2 a; uniform vec2 size, look; uniform vec4 box, drops[8]; uniform float t, wave, roll;',
    'varying vec2 place, at; varying float light;',
    'const float A = 1.5;',
    'void main(){',
    // p is a place in the painting; the field and the headline reach beyond its edges
    '  vec2 v = a, p = (v * size - box.xy) / box.zw, v0 = p;',
    // the scroll wave: broad swells with a finer one riding on them, calm at the outer edges
    '  float calm = smoothstep(0., .10, 1. - p.x) * smoothstep(0., .07, 1. - p.y);',
    // ripples: each drop is (place, age, strength). Its ring starts sharp, widens and weakens as it travels
    '  float glow = 0.; vec2 push = vec2(0.);',
    '  for (int i = 0; i < 8; i++) {',
    '    vec4 o = drops[i]; if (o.w <= 0.) continue;',
    '    vec2 q = (p - o.xy) * vec2(A, 1.); float far = length(q); vec2 way = q / max(far, .004);',
    '    float front = .40 * (1. - exp(-o.z * 1.15)), off = far - front, wide = .030 + .045 * o.z;',
    '    float ring = exp(-off * off / (wide * wide)) * o.w * exp(-o.z * 2.7) * smoothstep(0., .02, far);',
    '    push += way * ring * sin(off * 62.);',
    '    glow += ring * cos(off * 62.) * dot(way, vec2(-.6, -.8));',
    '  }',
    '  p += push * vec2(1. / A, 1.) * .0092 * calm;',
    '  float swell = sin(p.y * 15. + roll + sin(p.x * 5. + roll * .4)) + .4 * sin(p.y * 34. - roll * 1.5 + p.x * 6.);',
    '  float her = smoothstep(.44, .56, p.x);',
    '  p.x += wave * calm * mix(.0080, .0065, her) * swell;',
    '  p.y += wave * calm * .0045 * sin(p.x * 13. + roll * .8);',
    '  at = p * box.zw + box.xy;',
    // whole figure leans from the waist, head and glass most, nothing at the bottom edge
    '  float up = 1. - smoothstep(.50, 1., p.y);',
    '  float side = smoothstep(.40, .56, p.x);',
    '  float w = up * side;',
    '  float lean = .0085 * sin(t * .83) + .0035 * sin(t * 1.37 + 1.);',
    '  p.x -= w * (lean + look.x * .006);',
    '  p.y -= w * (.0030 * sin(t * .61 + 2.) + look.y * .003);',
    // the head nods a little around the neck
    '  vec2 c = vec2(.745, .70), d = (p - c) * vec2(A, 1.);',
    '  float turn = .0125 * sin(t * .69 + .6) * w;',
    '  p = c + vec2(cos(turn) * d.x - sin(turn) * d.y, sin(turn) * d.x + cos(turn) * d.y) / vec2(A, 1.);',
    // breathing: shoulders and chest lift
    '  float chest = smoothstep(.62, .80, p.y) * (1. - smoothstep(.90, 1., p.y)) * smoothstep(.56, .68, p.x);',
    '  p.y += chest * .0075 * (.5 + .5 * sin(t * 1.45));',
    // loose hair at the nape and bun trails behind
    '  float hair = smoothstep(.78, .86, p.x) * smoothstep(.12, .24, p.y) * (1. - smoothstep(.50, .60, p.y));',
    '  p.x += hair * (.0032 * sin(t * .83 - .9) + .0016 * sin(t * 2.1 + p.y * 22.));',
    // each swell catches light on one side and shade on the other, so the plain green ripples too
    '  float slope = cos(v0.y * 15. + roll + sin(v0.x * 5. + roll * .4)) + .45 * cos(v0.y * 34. - roll * 1.5 + v0.x * 6.);',
    '  light = 1. + wave * calm * mix(.10, .04, her) * slope + glow * calm * mix(.13, .07, her);',
    '  place = p;',
    '  gl_Position = vec4(v.x * 2. - 1., 1. - v.y * 2., 0., 1.);',
    '}'
  ].join('\n');
  var FRAG = [
    'precision highp float;',
    'uniform sampler2D open, shut, words, wall; uniform vec2 size; uniform vec4 frame; uniform float across, said, blink, glint;',
    'varying vec2 place, at; varying float light;',
    'void main(){',
    '  vec2 p = place;',
    '  vec3 col = texture2D(open, p).rgb;',
    // the lid comes down like a lid, in the same printed dots
    '  vec2 e = (p * vec2(1248., 832.) - vec2(680., 220.)) / vec2(220., 140.);',
    '  if (blink > 0. && e.x > 0. && e.x < 1. && e.y > .08 && e.y < .96) {',
    '    float line = mix(.34, .92, blink);',
    '    col = mix(col, texture2D(shut, e).rgb, 1. - smoothstep(line - .05, line + .02, e.y));',
    '  }',
    // a soft glint travels across the glass only
    '  float gx = (p.x - .521) / .207;',
    '  float top = mix(.237, .201, gx), bot = mix(.545, .577, gx);',
    '  float pane = step(0., gx) * step(gx, 1.) * step(top, p.y) * step(p.y, bot);',
    '  float band = exp(-pow((gx + (p.y - .39) * .9 - glint) * 5.5, 2.));',
    '  col += pane * band * .20 * (.35 + col);',
    // the painting melts into the flat green on its open side
    '  vec2 in01 = (at - frame.xy) / frame.zw;',
    '  float show = across > .5 ? clamp(in01.x / .18, 0., 1.) : clamp(in01.y / .12, 0., 1.);',
    '  col = mix(vec3(85., 91., 64.) / 255., col, show);',
    // brushwork on the wall behind her only: anything olive is wall, so skin, hair and dress stay clean.
    // It hangs still while she sways, and bends with the water
    '  float hi = max(col.g, .004);',
    '  float bare = smoothstep(-.03, .04, (col.g - col.r) / hi) * smoothstep(.12, .24, (col.g - col.b) / hi) * smoothstep(.196, .306, col.g);',
    '  float grain = fract(sin(dot(mod(floor(at * 1.5), 512.), vec2(12.9898, 78.233))) * 43758.5453) - .5;',
    '  col += bare * (texture2D(wall, at / 720.).rgb - vec3(85., 91., 64.) / 255. + grain * .016);',
    '  col *= light;',
    '  col = mix(col, vec3(1.), texture2D(words, at / size).a * said);',
    '  gl_FragColor = vec4(col, 1.);',
    '}'
  ].join('\n');

  function load(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }

  Promise.all([load(still.currentSrc || still.src), load('img/hero-blink.jpg?v=7520d375'), load('img/olive-brush.jpg?v=70602800'), document.fonts ? document.fonts.ready : 0]).then(function (pics) {
    var c = document.createElement('canvas');
    c.className = 'open-water'; c.setAttribute('aria-hidden', 'true');
    var g = c.getContext('webgl', { alpha: false, antialias: false });
    if (!g) return;
    function shader(kind, text) {
      var s = g.createShader(kind); g.shaderSource(s, text); g.compileShader(s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s));
      return s;
    }
    var prog = g.createProgram();
    g.attachShader(prog, shader(g.VERTEX_SHADER, VERT)); g.attachShader(prog, shader(g.FRAGMENT_SHADER, FRAG));
    g.linkProgram(prog); g.useProgram(prog);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    var COLS = 220, ROWS = 140, pts = [], tris = [];
    for (var y = 0; y <= ROWS; y++) for (var x = 0; x <= COLS; x++) {
      pts.push(x / COLS, y / ROWS);
      if (x < COLS && y < ROWS) { var n0 = y * (COLS + 1) + x, n1 = n0 + COLS + 1; tris.push(n0, n1, n0 + 1, n0 + 1, n1, n1 + 1); }
    }
    g.bufferData(g.ARRAY_BUFFER, new Float32Array(pts), g.STATIC_DRAW);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(tris), g.STATIC_DRAW);
    var at = g.getAttribLocation(prog, 'a'); g.enableVertexAttribArray(at); g.vertexAttribPointer(at, 2, g.FLOAT, false, 0, 0);
    var ink = document.createElement('canvas'), pen = ink.getContext('2d'); ink.width = ink.height = 2;
    [pics[0], pics[1], ink].forEach(function (pic, n) {
      g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, g.createTexture());
      var kind = n === 2 ? g.RGBA : g.RGB; g.texImage2D(g.TEXTURE_2D, 0, kind, kind, g.UNSIGNED_BYTE, pic);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    });
    g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, g.createTexture());
    g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, pics[2]); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    var u = {}; ['wall', 'open', 'shut', 'words', 'size', 'box', 'frame', 'across', 'said', 't', 'blink', 'glint', 'look', 'wave', 'roll', 'drops'].forEach(function (k) { u[k] = g.getUniformLocation(prog, k); });
    g.uniform1i(u.open, 0); g.uniform1i(u.shut, 1); g.uniform1i(u.words, 2); g.uniform1i(u.wall, 3);

    var hero = still.closest('.open'), title = hero.querySelector('h1'), ease = 1, box = [0, 0, 1, 1];

    // copy the headline letter by letter from where the browser has set it
    function write(b, k) {
      ink.width = c.width; ink.height = c.height; pen.fillStyle = '#fff'; pen.textBaseline = 'alphabetic';
      var walk = document.createTreeWalker(title, NodeFilter.SHOW_TEXT), node, span = document.createRange();
      while ((node = walk.nextNode())) {
        var cs = getComputedStyle(node.parentNode);
        pen.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + parseFloat(cs.fontSize) * k + 'px ' + cs.fontFamily;
        var rise = pen.measureText('H').fontBoundingBoxAscent;
        for (var n = 0; n < node.data.length; n++) {
          if (!node.data[n].trim()) continue;
          span.setStart(node, n); span.setEnd(node, n + 1);
          var q = span.getBoundingClientRect();
          pen.fillText(node.data[n], (q.left - b.left) * k, (q.top - b.top) * k + rise);
        }
      }
      g.activeTexture(g.TEXTURE2); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, ink);
    }
    function fit() {
      var b = hero.getBoundingClientRect(), a = still.getBoundingClientRect(), cs = getComputedStyle(still);
      if (!b.width || !b.height) return;
      var k = Math.max(Math.min(window.devicePixelRatio || 1, 2) * ease, 1);
      c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); g.viewport(0, 0, c.width, c.height);
      var pos = cs.objectPosition.split(' ').map(parseFloat), cover = cs.objectFit === 'cover';
      var z = (cover ? Math.max : Math.min)(a.width / 1248, a.height / 832), w = 1248 * z, h = 832 * z;
      box = [a.left - b.left + (a.width - w) * pos[0] / 100, a.top - b.top + (a.height - h) * pos[1] / 100, w, h];
      g.uniform2f(u.size, b.width, b.height); g.uniform4fv(u.box, box);
      g.uniform4f(u.frame, a.left - b.left, a.top - b.top, a.width, a.height); g.uniform1f(u.across, cover ? 0 : 1);
      write(b, k);
    }
    var want = [0, 0], look = [0, 0];
    if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', function (e) {
      want = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1];
    }, { passive: true });

    // where the mouse is, measured in the painting's own space
    var aim = [.5, .5], mouse = null, drops = [], from = null, shed = 0, flat = new Float32Array(32);
    function place() {
      var b = hero.getBoundingClientRect();
      aim = [(mouse[0] - b.left - box[0]) / box[2], (mouse[1] - b.top - box[1]) / box[3]];
    }
    // a drop falls each time the mouse has travelled a little way, and a fainter one now and then
    // while it rests; once it leaves, the water goes still
    var over = false;
    function drip(force) {
      from = mouse; shed = performance.now(); place();
      drops.push({ x: aim[0], y: aim[1], age: 0, force: force });
      if (drops.length > 8) drops.shift();
    }
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var since = performance.now() - shed;
      mouse = [e.clientX, e.clientY];
      var gone = over && from ? Math.hypot(mouse[0] - from[0], mouse[1] - from[1]) : 999;
      over = true;
      if (gone < 26 || since < 150) return;
      drip(.55 + Math.min(gone / since, 1.5) * .3);
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { over = false; });
    // a finger: one clear drop where it lands, then a trail as it drags or scrolls. These are touch events
    // because the browser stops sending pointer events once a scroll begins. Nothing here blocks the scroll.
    function finger(e) {
      var f = e.touches[0], since = performance.now() - shed, lands = e.type === 'touchstart';
      if (!f) return;
      mouse = [f.clientX, f.clientY];
      if (!lands && (since < 110 || (from && Math.hypot(mouse[0] - from[0], mouse[1] - from[1]) < 22))) return;
      touched = true; drip(lands ? 1.25 : .95);
    }
    var touched = false;
    hero.addEventListener('touchstart', finger, { passive: true });
    hero.addEventListener('touchmove', finger, { passive: true });
    // on a phone nothing hints at the water, so one soft drop falls by her glass as the page opens
    if (matchMedia('(hover: none)').matches) setTimeout(function () {
      if (touched || !seen || scrollY > 40) return;
      var b = hero.getBoundingClientRect(); mouse = [b.left + box[0] + box[2] * .62, b.top + box[1] + box[3] * .4]; drip(.9);
    }, 1100);

    // one blink: 90ms down, 50ms closed, 170ms up
    function lid(ms) { return ms < 0 || ms > 310 ? 0 : ms < 90 ? ms / 90 : ms < 140 ? 1 : 1 - (ms - 140) / 170; }
    var clock = 0, last = 0, next = 1600, frame = 0, seen = false, at0 = scrollY, wave = 0, roll = 0, count = 0, slow = 0, mark = 0, bent = false;
    function draw(now) {
      frame = seen ? requestAnimationFrame(draw) : 0;
      var real = Math.min(now - last, 400), dt = Math.min(real, 50); last = now; clock += dt;
      // on a slower computer, draw fewer pixels rather than fewer frames
      if (dt > 24) slow++;
      if (++count % 90 === 0) { mark = slow > 65 ? mark + 1 : 0; slow = 0; if (mark > 2 && ease > .75) { ease -= .15; mark = 0; fit(); } }
      if (clock > next + 320) next = clock + (Math.random() < .18 ? 160 : 2800 + Math.random() * 3200);
      look[0] += (want[0] - look[0]) * dt * .0022; look[1] += (want[1] - look[1]) * dt * .0022;
      // the wave rises quickly with scroll speed and dies away over about a second
      var moved = scrollY - at0; at0 = scrollY;
      var push = Math.min(Math.abs(moved) / Math.max(dt, 8) / 1.6, 1);
      wave += (push - wave) * (1 - Math.exp(-dt / (push > wave ? 90 : 420)));
      if (wave < .002) wave = 0;
      roll += moved * .006 + dt * .0032 * wave;
      g.uniform1f(u.wave, wave); g.uniform1f(u.roll, roll % 62.8319);
      if (over && now - shed > 950) drip(.45);
      drops = drops.filter(function (d) { d.age += real / 1000; return d.age < 2.4; });
      flat.fill(0);
      drops.forEach(function (d, n) { flat.set([d.x, d.y, d.age, d.force * Math.min((2.4 - d.age) / .5, 1)], n * 4); });
      g.uniform4fv(u.drops, flat);
      // while nothing bends, the real headline shows, as sharp as the screen allows
      var bend = drops.length > 0 || wave > .012;
      if (bend !== bent) { bent = bend; hero.classList.toggle('live', bent); }
      g.uniform1f(u.said, bent ? 1 : 0);
      g.uniform1f(u.t, clock / 1000);
      g.uniform1f(u.blink, lid(clock - next));
      g.uniform1f(u.glint, (clock / 1000 % 9) / 2.6 * 1.9 - .5);
      g.uniform2f(u.look, look[0], look[1]);
      g.drawElements(g.TRIANGLES, tris.length, g.UNSIGNED_SHORT, 0);
    }
    fit(); new ResizeObserver(fit).observe(hero);
    if (document.fonts) document.fonts.addEventListener('loadingdone', fit);
    c.addEventListener('webglcontextlost', function () { seen = false; c.remove(); hero.classList.remove('live'); });
    still.after(c);
    new IntersectionObserver(function (es) {
      seen = es[0].isIntersecting;
      if (seen && !frame) { last = performance.now(); at0 = scrollY; frame = requestAnimationFrame(draw); }
    }).observe(c);
  }).catch(function () { /* the still picture is already there */ });
})();
