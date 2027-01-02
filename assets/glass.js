// Draws the colour blocks on the home page (.stack) and the small pieces on section rules (.shelf) as liquid glass.
// One WebGL 2 fragment shader, no library. Shapes and colours come from the page; without WebGL 2 the plain pieces stay.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)'), dark = matchMedia('(prefers-color-scheme: dark)');
  const pointer = { x: -1e4, y: -1e4 };

  // All lengths in the shader are in units of the element's height.
  const vert = '#version 300 es\nin vec2 a; void main() { gl_Position = vec4(a, 0, 1); }';
  const frag = `#version 300 es
  precision highp float; out vec4 colour;
  uniform vec2 size, turn[5], lamp; uniform vec3 tint[5], touch; uniform vec4 box[5]; uniform float curve[5], unit, room, time, night, wave; uniform int count;

  float sdf(vec2 p, int i) { // distance to rounded piece i, negative inside
    p -= box[i].xy; p = vec2(turn[i].x * p.x + turn[i].y * p.y, turn[i].x * p.y - turn[i].y * p.x);
    vec2 q = abs(p) - box[i].zw + curve[i];
    return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - curve[i];
  }
  vec3 look(vec2 p, float bend) { // follow one ray down through the glass
    vec3 pass = vec3(1); float shine = 0., px = .75 / unit;
    for (int i = count - 1; i >= 0; i--) {
      float d = sdf(p, i), edge = .45 * min(box[i].z, box[i].w), in_ = smoothstep(px, -px, d);
      vec2 e = vec2(.002, 0), n = normalize(vec2(sdf(p + e, i) - sdf(p - e, i), sdf(p + e.yx, i) - sdf(p - e.yx, i)) + 1e-6);
      float rim = pow(clamp(1. + d / edge, 0., 1.), 2.), lit = dot(n, normalize(vec2(-.5, -.85) + .6 * (lamp - .5)));
      float glow = .24 * exp(-1.6 * max(sdf(p - vec2(0, .5 * edge), i), 0.) / edge) * (1. - in_) * (1. - .6 * night); // light falling through
      pass *= mix(vec3(1), tint[i], glow + in_ * (.62 + .2 * (p.y - box[i].y) / box[i].w - .2 * rim));
      shine += in_ * (pow(rim, 5.) * (.5 * max(lit, 0.) + .22 * max(-lit, 0.)) + .05 * rim * lit);
      p -= n * bend * edge * rim * rim * smoothstep(0., -4. * px, d); // the curved edge bends what lies below
    }
    return mix(pass, 1. - pass, night) + shine * mix(1., .55, night);
  }
  void main() {
    vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / unit - room;
    vec2 q = p - touch.xy; float r = length(q); // a ripple around the pointer
    p += q / (r + .02) * touch.z * sin(r * 34. * wave - time * 7.) * exp(-r * 6. * wave);
    colour = vec4(look(p, .75).r, look(p, .84).g, look(p, .93).b, 1);
  }`;

  function glass(el) {
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { antialias: false });
    if (!gl) return;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const names = {}, u = name => names[name] ??= gl.getUniformLocation(prog, name);

    const shelf = el.matches('.shelf'), room = shelf ? .3 : .14;
    const pieces = [...el.querySelectorAll('.card')].map(piece => ({ piece, off: [0, shelf ? -.28 : 0, 0], vel: [0, 0, 0] }));
    const touch = { x: 99, y: 99, stir: 0 };
    let lamp = [.5, .5], landed = !shelf, frame = 0, last = 0, seen = false, unit = 1;

    function measure() {
      const H = el.clientHeight, W = el.clientWidth, scale = Math.min(devicePixelRatio, 2);
      unit = H * scale;
      canvas.width = Math.round((W / H + 2 * room) * unit); canvas.height = Math.round((1 + 2 * room) * unit);
      Object.assign(canvas.style, { left: -room * H + 'px', top: -room * H + 'px', width: W + 2 * room * H + 'px', height: (1 + 2 * room) * H + 'px' });
      gl.viewport(0, 0, canvas.width, canvas.height);
      for (const p of pieces) {
        const s = p.piece, css = getComputedStyle(s), hex = css.getPropertyValue('--glass').trim();
        p.w = s.offsetWidth / 2 / H; p.h = s.offsetHeight / 2 / H;
        p.home = [s.offsetLeft / H + p.w, s.offsetTop / H + p.h, parseFloat(css.getPropertyValue('--r')) * Math.PI / 180];
        p.curve = Math.min(parseFloat(css.borderTopLeftRadius) / H, p.w, p.h);
        p.tint = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => dark.matches ? 1 - v : v);
      }
      gl.uniform2f(u('size'), canvas.width, canvas.height);
      gl.uniform1f(u('unit'), unit); gl.uniform1f(u('room'), room); gl.uniform1f(u('wave'), shelf ? .4 : 1);
      gl.uniform1i(u('count'), pieces.length); gl.uniform1f(u('night'), dark.matches ? 1 : 0);
      gl.uniform3fv(u('tint'), pieces.flatMap(p => p.tint)); gl.uniform1fv(u('curve'), pieces.map(p => p.curve));
    }

    function draw(t, dt) {
      const r = el.getBoundingClientRect(), x = (pointer.x - r.left) / r.height, y = (pointer.y - r.top) / r.height;
      const near = x > -.3 && x < r.width / r.height + .3 && y > -.3 && y < 1.3;
      if (near && touch.near) touch.stir = Math.min(touch.stir + Math.hypot(x - touch.x, y - touch.y) * .02, shelf ? .02 : .011);
      Object.assign(touch, { x, y, near }); touch.stir *= Math.exp(-2.2 * dt);
      if (!landed && r.bottom < innerHeight * .9) landed = true;
      // The light follows the pointer over the blocks, and the scroll position on a shelf.
      const light = (shelf ? [1 - r.top / innerHeight, .5] : near ? [x, y] : [.5, .5]).map(v => Math.min(Math.max(v, 0), 1));
      lamp = lamp.map((v, i) => v + (light[i] - v) * Math.min(4 * dt, 1));
      let busy = touch.stir + Math.abs(light[0] - lamp[0]) * .1;
      pieces.forEach((p, i) => { // pieces make way for the pointer and spring back; on a shelf they are set down once, then only hop and tilt
        const dx = p.home[0] - x, dy = p.home[1] - y, pull = Math.exp(-(shelf ? 3 : 7) * (dx * dx + dy * dy));
        const goal = shelf
          ? [0, (landed ? 0 : -.28) - pull * .14, dx * pull * .7]
          : [Math.sin(t * .5 + i * 2) * .006 + dx * pull * .22, Math.sin(t * .6 + i * 1.3) * .009 + dy * pull * .22, Math.sin(t * .4 + i) * .012 + dx * pull * .5];
        goal.forEach((g, k) => {
          p.vel[k] += ((g - p.off[k]) * (55 + (shelf ? 25 * i : 0)) - p.vel[k] * 8) * dt; p.off[k] += p.vel[k] * dt;
          busy += Math.abs(p.vel[k]) + Math.abs(g - p.off[k]);
        });
      });
      if (shelf && dt && busy < .002) return; // at rest: nothing to redraw
      const at = (p, k) => p.home[k] + p.off[k];
      gl.uniform1f(u('time'), t); gl.uniform2fv(u('lamp'), lamp); gl.uniform3f(u('touch'), x, y, touch.stir);
      gl.uniform4fv(u('box'), pieces.flatMap(p => [at(p, 0), at(p, 1), p.w, p.h]));
      gl.uniform2fv(u('turn'), pieces.flatMap(p => [Math.cos(at(p, 2)), Math.sin(at(p, 2))]));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    const tick = now => { draw(now / 1000, Math.min((now - last) / 1000, 1 / 30)); last = now; frame = requestAnimationFrame(tick); };
    const start = () => { // runs only while on screen; one still frame under Reduce Motion
      cancelAnimationFrame(frame); measure();
      if (still.matches) { landed = true; pieces.forEach(p => { p.off = [0, 0, 0]; p.vel = [0, 0, 0]; }); }
      draw(0, 0);
      if (seen && !still.matches) frame = requestAnimationFrame(tick);
    };
    el.append(canvas); el.classList.add('is-glass');
    addEventListener('resize', start);
    for (const q of [still, dark]) q.addEventListener('change', start);
    return on => { seen = on; start(); };
  }

  // Each element gets its canvas just before it scrolls into view.
  const views = new Map(), watch = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
    if (isIntersecting && !views.has(target)) views.set(target, glass(target));
    views.get(target)?.(isIntersecting);
  }), { rootMargin: '80px' });
  document.querySelectorAll('.stack, .shelf').forEach(el => watch.observe(el));

  addEventListener('pointermove', e => {
    pointer.x = e.clientX; pointer.y = e.clientY;
    const card = e.target.closest?.('.card'); // the light on a coloured card follows the pointer
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', e.clientX - r.left + 'px'); card.style.setProperty('--my', e.clientY - r.top + 'px');
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.x = pointer.y = -1e4; });
})();
