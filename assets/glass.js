// Home page: draws the .stack colour blocks as liquid glass. One WebGL fragment shader, no library.
// Shapes and colours come from the HTML and site.css. Without WebGL 2 or JavaScript the plain blocks stay.
(() => {
  const stack = document.querySelector('.stack'), canvas = document.createElement('canvas');
  const gl = stack && canvas.getContext('webgl2', { antialias: false });
  if (!gl) return;
  const M = 0.14; // room around the square for movement and shadow
  const still = matchMedia('(prefers-reduced-motion: reduce)'), dark = matchMedia('(prefers-color-scheme: dark)');

  const frag = `#version 300 es
  precision highp float; out vec4 colour;
  uniform vec2 size; uniform vec3 bg, tint[5], touch; uniform vec2 lamp; uniform vec4 box[5]; uniform vec2 turn[5]; uniform float time, night;

  float sdf(vec2 p, int i) { // distance to rounded block i, negative inside
    p -= box[i].xy; p = vec2(turn[i].x * p.x + turn[i].y * p.y, turn[i].x * p.y - turn[i].y * p.x);
    vec2 q = abs(p) - box[i].zw + .078;
    return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .078;
  }
  vec3 look(vec2 p, float bend) { // follow one ray down through the stack
    vec3 pass = vec3(1); float shine = 0.;
    for (int i = 4; i >= 0; i--) {
      float d = sdf(p, i), px = .75 * ${1 + 2 * M} / size.x, in_ = smoothstep(px, -px, d);
      vec2 e = vec2(.002, 0), n = normalize(vec2(sdf(p + e, i) - sdf(p - e, i), sdf(p + e.yx, i) - sdf(p - e.yx, i)) + 1e-6);
      float rim = pow(clamp(1. + d / .07, 0., 1.), 2.), lit = dot(n, normalize(vec2(-.5, -.85) + .6 * (lamp - .5)));
      float glow = .24 * exp(-22. * max(sdf(p - vec2(0, .035), i), 0.)) * (1. - in_) * (1. - .6 * night); // light falling through
      pass *= mix(vec3(1), tint[i], glow + in_ * (.62 + .2 * (p.y - box[i].y) / box[i].w - .2 * rim));
      shine += in_ * (pow(rim, 5.) * (.5 * max(lit, 0.) + .22 * max(-lit, 0.)) + .05 * rim * lit);
      p -= n * bend * rim * rim * smoothstep(0., -4. * px, d); // the curved edge bends what lies below
    }
    return mix(bg * pass, 1. - (1. - bg) * pass, night) + shine * mix(1., .55, night);
  }
  void main() {
    vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size * ${1 + 2 * M} - ${M};
    vec2 q = p - touch.xy; float r = length(q); // a ripple around the pointer
    p += q / (r + .02) * touch.z * sin(r * 34. - time * 7.) * exp(-r * 6.);
    colour = vec4(look(p, .054).r, look(p, .060).g, look(p, .066).b, 1);
  }`;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 a; void main() { gl_Position = vec4(a, 0, 1); }'], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = name => gl.getUniformLocation(prog, name);

  const css = (el, name) => getComputedStyle(el).getPropertyValue(name).trim();
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const blocks = [...stack.children].map(el => {
    const [x, y, w, h, r] = ['--x', '--y', '--w', '--h', '--r'].map(n => parseFloat(css(el, n)) / 100);
    return { el, w: w / 2, h: h / 2, home: [x + w / 2, y + h / 2, r * 100 * Math.PI / 180], off: [0, 0, 0], vel: [0, 0, 0] };
  });
  const mouse = { x: 9, y: 9, stir: 0, lamp: [.5, .5] }; // 9 = away

  function colours() {
    gl.uniform3fv(u('bg'), rgb(css(stack, '--bg')));
    gl.uniform3fv(u('tint'), blocks.flatMap(b => { const c = rgb(css(b.el, '--glass')); return dark.matches ? c.map(v => 1 - v) : c; }));
    gl.uniform1f(u('night'), dark.matches ? 1 : 0);
  }
  function draw(t, dt) {
    const side = Math.round(stack.clientWidth * (1 + 2 * M) * Math.min(devicePixelRatio, 2));
    if (canvas.width !== side) { canvas.width = canvas.height = side; gl.viewport(0, 0, side, side); }
    mouse.stir *= Math.exp(-2.2 * dt);
    mouse.lamp = mouse.lamp.map((v, i) => v + ((mouse.x === 9 ? .5 : Math.min(Math.max([mouse.x, mouse.y][i], 0), 1)) - v) * 3 * dt);
    blocks.forEach((b, i) => { // each block drifts a little, leans away from the pointer and springs back
      const dx = b.home[0] - mouse.x, dy = b.home[1] - mouse.y, near = Math.exp(-7 * (dx * dx + dy * dy));
      const goal = [Math.sin(t * .5 + i * 2) * .006 + dx * near * .22, Math.sin(t * .6 + i * 1.3) * .009 + dy * near * .22, Math.sin(t * .4 + i) * .012 + dx * near * .5];
      goal.forEach((g, k) => { b.vel[k] += ((g - b.off[k]) * 55 - b.vel[k] * 8) * dt; b.off[k] += b.vel[k] * dt; });
    });
    const at = (b, k) => b.home[k] + b.off[k];
    gl.uniform2f(u('size'), side, side);
    gl.uniform1f(u('time'), t);
    gl.uniform3f(u('touch'), mouse.x, mouse.y, mouse.stir);
    gl.uniform2fv(u('lamp'), mouse.lamp);
    gl.uniform4fv(u('box'), blocks.flatMap(b => [at(b, 0), at(b, 1), b.w, b.h]));
    gl.uniform2fv(u('turn'), blocks.flatMap(b => [Math.cos(at(b, 2)), Math.sin(at(b, 2))]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let frame = 0, last = 0, seen = true;
  const tick = now => { draw(now / 1000, Math.min((now - last) / 1000, 1 / 30)); last = now; frame = requestAnimationFrame(tick); };
  const start = () => { // runs only while the stack is on screen; one still frame under Reduce Motion
    cancelAnimationFrame(frame); colours();
    if (still.matches) draw(0, 0); else if (seen) frame = requestAnimationFrame(tick);
  };
  addEventListener('pointermove', e => {
    const r = stack.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (mouse.x !== 9 && x > -.2 && x < 1.2 && y > -.2 && y < 1.2) mouse.stir = Math.min(mouse.stir + Math.hypot(x - mouse.x, y - mouse.y) * .02, .011);
    mouse.x = x; mouse.y = y;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = 9; });
  addEventListener('resize', start);
  for (const q of [still, dark]) q.addEventListener('change', start);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; start(); }).observe(stack);
  stack.append(canvas); stack.classList.add('is-glass'); start();
})();
