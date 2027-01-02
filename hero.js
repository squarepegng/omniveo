/* The opening is one living surface. The woman holds still, breathes and blinks. Her hand and the glass are
   a separate layer in front of her: the glass drifts a little, and the printed dots belong to it, so they
   show whatever is behind it at that moment and nothing of her ever comes through it. Scrolling sends a wave through everything, headline included, and the mouse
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
    'attribute vec2 a; uniform vec2 size, arm; uniform vec4 box, drops[8]; uniform float t, wave, roll;',
    'varying vec2 place, at, hold; varying float light;',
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
// her hand and the glass, in the painting's own pixels: they turn about the elbow, which is below the picture
    '  vec2 elbow = vec2(1000., 1080.), r = (p * vec2(1248., 832.) - elbow) / arm.y;',
    '  hold = elbow + vec2(cos(arm.x) * r.x + sin(arm.x) * r.y, cos(arm.x) * r.y - sin(arm.x) * r.x);',
        // breathing: shoulders and chest lift
    '  float chest = smoothstep(.62, .80, p.y) * (1. - smoothstep(.90, 1., p.y)) * smoothstep(.56, .68, p.x);',
    '  p.y += chest * .0075 * (.5 + .5 * sin(t * 1.45));',
    // each swell catches light on one side and shade on the other, so the plain green ripples too
    '  float slope = cos(v0.y * 15. + roll + sin(v0.x * 5. + roll * .4)) + .45 * cos(v0.y * 34. - roll * 1.5 + v0.x * 6.);',
    '  light = 1. + wave * calm * mix(.10, .04, her) * slope + glow * calm * mix(.13, .07, her);',
    '  place = p;',
    '  gl_Position = vec4(v.x * 2. - 1., 1. - v.y * 2., 0., 1.);',
    '}'
  ].join('\n');
  var FRAG = [
    'precision highp float;',
    'const float EYE = 302., UP = 160., DOWN = 226., FAR = .87, LEAN = .03, LEFT = 642., RIGHT = 884., THICK = 5., AWAY = 27., TILT = -.04, BEND = -.20, EDGE = 1537., DROP = 36.;',
    'uniform sampler2D open, shut, words, wall, hand, tone; uniform vec2 size; uniform vec4 frame; uniform float across, said, blink, glint, fine;',
    'varying vec2 place, at, hold; varying float light;',
    // the woman as the glass shows her, in the greys of the old print
    'vec3 cubic(vec3 a, vec3 b, vec3 c, vec3 d, float x){ return a + x * (b + x * (c + x * d)); }',
    'vec3 bare(vec2 q, float own){ return own > .5 ? texture2D(open, q / vec2(1248., 832.)).rgb : texture2D(tone, (q - vec2(620., 140.)) / vec2(310., 372.)).rgb; }',
    'vec3 her(vec2 q, float own){',
    '  vec3 c = bare(q, own); if (own < .5) c = mix(c, vec3(dot(texture2D(open, q / vec2(1248., 832.)).rgb, vec3(.36, .69, .13))), smoothstep(503., 511., q.y)); vec2 e = q - vec2(725., 255.);',
    '  if (blink > 0. && e.x > 0. && e.x < 150. && e.y > 1. && e.y < 89.) {',
    // the far eye is only a sliver beside her nose: its lid comes down with the other one
    '    float slip = 5. * blink * smoothstep(33., 41., e.y) * (1. - smoothstep(47., 60., e.y)) * (1. - smoothstep(13., 16., e.x));',
    '    if (slip > 0.) c = bare(q - vec2(0., slip), own);',
    // three curves drawn from the painting: the crease, the rim of the open lid, the rim of the shut one.
    // The painted shut lid unrolls from the crease, and its lashes ride down on the rim
    '    float x = (e.x - 80.) / 25.;',
    '    vec3 k = vec3(24.66, 36.03, 52.09) + x * (vec3(11.56, 10.62, -.73) + x * (vec3(9.84, 2.88, -1.62) + x * vec3(-6.33, -2.79, -1.44)));',
    '    float rim = mix(k.y, k.z, blink), part = clamp((e.y - k.x) / max(rim - k.x, 1.), 0., 1.);',
    '    float from = e.y < k.x ? e.y : e.y < rim ? mix(k.x, k.z, part) : min(k.z + e.y - rim, 89.);',
    '    vec3 s = texture2D(shut, vec2(e.x, from + own * 90.) / vec2(150., 180.)).rgb, rest = texture2D(shut, (e + vec2(0., own * 90.)) / vec2(150., 180.)).rgb;',
    '    float across = smoothstep(50., 58., e.x) * (1. - smoothstep(104., 114., e.x)), early = smoothstep(0., .22, blink);',
    '    float lid = smoothstep(k.x - 1., k.x + 3., e.y) * (1. - smoothstep(rim - .6, rim + .8, e.y));',
    '    vec3 eye = mix(mix(c, min(c, s), smoothstep(rim - 1., rim, e.y) * early), s, lid * early);',
    '    vec3 round = e.x < 30. ? c : mix(c, rest, smoothstep(.15, .9, blink));',
    '    c = mix(mix(round, eye, across), e.x < 30. ? c : rest, smoothstep(.86, 1., blink));',
    '  }',
    '  return c;',
    '}',
    // a part of the hand picture, nothing outside it. The forearm carries on below the picture
    'vec4 over(vec2 h, vec4 b, float from){',
    '  vec2 q = h - b.xy; if (q.x < .5 || q.x > b.z - .5 || q.y < .5) return vec4(0.);',
    '  if (q.y > b.w - .5) { if (b.w < 100.) return vec4(0.); q.y = max(2. * b.w - q.y - 1., b.w - 120.); }',
    '  return texture2D(hand, vec2(q.x + from, q.y) / vec2(224., 467.));',
    '}',
    // we see her from her left, so it is her left hand, on the edge nearest us: fingers outside, thumb on her side of the
    // glass, forearm going down to her own elbow. The painted hand is a right one, so it is turned over
    'vec2 turned(vec2 v, float a){ return vec2(cos(a) * v.x - sin(a) * v.y, cos(a) * v.y + sin(a) * v.x); }',
    'vec2 limb(vec2 h){',
    '  h = vec2(EDGE - h.x, h.y - DROP);',
    '  vec2 g = turned(h - vec2(728., 480.), TILT) + vec2(728., 480.), w = g - vec2(688., 650.);',
    '  return turned(w, BEND * smoothstep(-35., 75., w.y)) + vec2(688., 650.);',
    '}',
    'void main(){',
    '  vec2 p = place, h = hold;',
    // she holds it well out in front of her, not against her face
    '  h.x += AWAY;', '  vec2 g = limb(h);',
    // the glass, as a square from 0 to 1. Its far side is on the left, and its top and bottom edges draw
    // together towards her eye line, as her brow, nose and lips do. It leans a little, the way she holds it
    '  vec2 q = h - vec2(690., 470.); q = vec2(cos(LEAN) * q.x + sin(LEAN) * q.y, cos(LEAN) * q.y - sin(LEAN) * q.x) + vec2(690., 470.);',
    '  float gx = (q.x - LEFT) / (RIGHT - LEFT), near = mix(FAR, 1., gx), top = EYE - UP * near, bot = EYE + DOWN * near, gy = (q.y - top) / (bot - top);',
    '  vec2 rim = vec2(min(q.x - LEFT, RIGHT - q.x), min(q.y - top, bot - q.y)), nook = max(4. - rim, 0.); float in4 = min(max(rim.x, 4.), max(rim.y, 4.)) - length(nook);',
    '  float pane = clamp(in4 * fine + .5, 0., 1.);',
    '  vec3 col = texture2D(open, p).rgb;',
    // brushwork on the wall behind her only: anything olive is wall, so skin, hair and dress stay clean.
    // It hangs still while she sways, and bends with the water
    '  float hi = max(col.g, .004);',
    '  float bare = smoothstep(-.03, .04, (col.g - col.r) / hi) * smoothstep(.12, .24, (col.g - col.b) / hi) * smoothstep(.196, .306, col.g);',
    '  float grain = fract(sin(dot(mod(floor(at * 1.5), 512.), vec2(12.9898, 78.233))) * 43758.5453) - .5;',
    '  col += bare * (texture2D(wall, at / 720.).rgb - vec3(85., 91., 64.) / 255. + grain * .016);',
    // it hangs clear of her, so its shadow falls wide and soft on her cheek and hair, with no dark line against the edge
    '  float gone = q.x - RIGHT;',
    '  float shade = smoothstep(-26., 8., gone) * (1. - smoothstep(10., 62., gone)) * smoothstep(6., 52., q.y - EYE + UP) * smoothstep(14., -40., q.y - EYE - DOWN);',
    '  col *= 1. - vec3(.20, .27, .32) * shade * (1. - bare);',
    // the edge nearest us: slim and ground round. It turns back towards her, so it draws in where the front opens out,
    // and the light rolls over it from a bright shoulder into green shade
    '  vec2 rim2 = vec2(RIGHT + THICK - q.x, min(q.y - EYE + UP - 1.2, EYE + DOWN - 1.6 - q.y)), nook2 = max(5. - rim2, 0.);',
    '  float back = clamp((min(max(rim2.x, 5.), max(rim2.y, 5.)) - length(nook2)) * fine + .5, 0., 1.) * step(RIGHT - 8., q.x);',
    '  if (back > 0.) {',
    '    float v = clamp(gone / THICK, 0., 1.), y = (q.y - EYE + UP) / (UP + DOWN);',
    '    vec3 side = mix(vec3(.50, .58, .50), vec3(.15, .20, .165), smoothstep(.15, .85, v)) * (.92 + .16 * sin(y * 5. + .6)) + texture2D(open, p).rgb * .22;',
    '    side += vec3(.34, .36, .33) * exp(-pow((v - .28) / .16, 2.));',
    '    col = mix(col, side, back);',
    '  }',
    // through the glass everything is printed in dots: white on dark, black on light, on a diagonal grid
    // fixed to the glass. Her thumb is on the far side, hidden behind her fingers
    '  if (pane > 0.) {',
    '    vec3 seen = her(p * vec2(1248., 832.), 0.);',
    '    float lum = dot(seen, vec3(.30, .59, .11));',
    // the grid is ruled on the glass itself, so it shrinks with it towards the far side
    '    vec2 on = vec2(gx * (RIGHT - LEFT) * 1.08, q.y - EYE) / near * .99;',
    '    float one = on.x + on.y, two = on.x - on.y;',
    '    float grid = .5 + .25 * (cos(one) + cos(two));',
    // dots grow with the light behind them, and cover exactly as much as it asks for
    '    float area = clamp((lum - .09) / .84, .025, .975), cover = area + .07 * sin(6.2831853 * area), soft = clamp(.32 / fine / near, .10, .40);',
    // the glass is see-through: her own colour shows in the light parts and the olive wall in the dark ones
    '    vec3 real = her(p * vec2(1248., 832.), 1.); float deep = dot(real, vec3(.30, .59, .11));',
    '    vec3 ink = real * min(.34, .10 / max(deep, .02)), paper = mix(vec3(.985, .970, .950), real / max(max(real.r, real.g), .02), .34);',
    '    vec3 dots = mix(ink, paper, smoothstep(-soft, soft, cover + grid - 1.)); dots = mix(dots, real, .26);',
    // a soft glint travels across the glass
    '    float band = exp(-pow((gx + gy * .30 - .3 - glint) * 5.5, 2.));',
    '    dots = mix(dots, vec3(1., .975, .955), band * .15);',
    // a fine line of light along its softened edge, a touch brighter nearest us
    '    dots = mix(dots, vec3(.90, .93, .88), (1. - smoothstep(.5, 1.7, in4)) * mix(.62, .88, smoothstep(.6, 1., gx)));',
    '    col = mix(col, dots, pane);',
    '  }',
    // her fingers hold it from the front
    // its shadow falls softly to the right, on her neck and blouse; the steps are scattered so no bands show
    '  float cast2 = 0., jog = fract(grain * 7.3 + .5); if (h.x > 740. && h.x < 1120. && h.y > 370. && bare < 1.) for (int i = 0; i < 9; i++) { float f = float(i) + jog; cast2 += over(limb(h - vec2(2. + 3.4 * f, 2. + 1.9 * f)), vec4(588., 365., 160., 467.), 0.).a * (.2 - .0195 * f); }',
    '  col *= 1. - vec3(.22, .28, .32) * cast2 * (1. - bare) * (1. - pane);',
    '  vec4 fist = over(g, vec4(588., 365., 160., 467.), 0.); col = col * (1. - fist.a) + fist.rgb;',
    // the painting melts into the flat green on its open side
    '  vec2 in01 = (at - frame.xy) / frame.zw;',
    '  float show = across > .5 ? clamp(in01.x / .18, 0., 1.) : clamp(in01.y / .12, 0., 1.);',
    '  col = mix(vec3(85., 91., 64.) / 255., col, show);',
    '  col *= light;',
    '  col = mix(col, vec3(1.), texture2D(words, at / size).a * said);',
    '  gl_FragColor = vec4(col, 1.);',
    '}'
  ].join('\n');

  function load(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }

  Promise.all([load('img/hero-woman.jpg?v=3368c707'), load('img/hero-blink.jpg?v=9523ec09'), load('img/olive-brush.jpg?v=70602800'), load('img/hero-hand.png?v=3b4825c2'), load('img/hero-glass.jpg?v=f9f9a501'), document.fonts ? document.fonts.ready : 0]).then(function (pics) {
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
    g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, pics[3]); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, g.createTexture());
    g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, pics[4]);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    var u = {}; ['tone', 'hand', 'arm', 'fine', 'wall', 'open', 'shut', 'words', 'size', 'box', 'frame', 'across', 'said', 't', 'blink', 'glint', 'wave', 'roll', 'drops'].forEach(function (k) { u[k] = g.getUniformLocation(prog, k); });
    g.uniform1i(u.open, 0); g.uniform1i(u.shut, 1); g.uniform1i(u.words, 2); g.uniform1i(u.wall, 3); g.uniform1i(u.hand, 4); g.uniform1i(u.tone, 5);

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
      g.uniform2f(u.size, b.width, b.height); g.uniform4fv(u.box, box); g.uniform1f(u.fine, w * k / 1248);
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

    function soft(x) { return x * x * (3 - 2 * x); }
    // one blink: the lid falls in an eighth of a second, rests a moment, and opens twice as slowly, easing to a stop
    function lid(ms) { return ms <= 0 || ms >= 470 ? 0 : ms < 130 ? soft(ms / 130) : ms < 175 ? 1 : Math.pow(1 - (ms - 175) / 295, 2) * (1 + 2 * (ms - 175) / 295); }
    var clock = 0, last = 0, next = 2200, frame = 0, seen = false, at0 = scrollY, wave = 0, roll = 0, count = 0, slow = 0, mark = 0, bent = false;
    function draw(now) {
      frame = seen ? requestAnimationFrame(draw) : 0;
      var real = Math.min(now - last, 400), dt = Math.min(real, 50); last = now; clock += dt;
      // on a slower computer, draw fewer pixels rather than fewer frames
      if (dt > 24) slow++;
      if (++count % 90 === 0) { mark = slow > 65 ? mark + 1 : 0; slow = 0; if (mark > 2 && ease > .75) { ease -= .15; mark = 0; fit(); } }
      if (clock > next + 480) next = clock + 3600 + Math.random() * 3000;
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
      // the hand: the glass rests over her face, drifts a little to the side and comes back, never quite still
      var s = clock / 1000, out = .5 - .5 * Math.cos(s * .62);
      g.uniform2f(u.arm, -(.0125 * out + .0011 * Math.sin(s * 1.13) + .0006 * Math.sin(s * 2.3) - look[0] * .002), 1 + .006 * out);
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
