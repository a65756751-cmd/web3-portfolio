/* ==========================================================================
   MINIMAL OBSIDIAN & SUBTLE EMBER AMBIENCE ENGINE
   1. Pure Pitch-Black (#050505) WebGL Canvas:
      - Ultra-clean matte obsidian surface (zero moon / rocky terrain clutter)
      - Soft, interactive warm-ember cursor lamp (#ff5a1f -> #ff9a52)
      - Subtle warm ambient breath & micro film grain to prevent gradient banding
   2. Delicate Floating Ember Particle Layer (#particle-canvas):
      - Warm tangerine / ember-gold / champagne motes with gentle drift
      - Exposes window.ORCH_MOTION for image-warp.js scroll cloth-warping sync
   ========================================================================== */
(function () {
  'use strict';

  // Shared live physics state exposed for image-warp.js synchronization
  window.ORCH_MOTION = {
    scrollY: 0,
    scrollVel: 0,
    scrollVelNorm: 0,
    mouseX: 0.5,
    mouseY: 0.5,
    mouseVx: 0,
    mouseVy: 0
  };

  function initMotionTracker() {
    let lastY = window.scrollY || 0;
    let smoothVel = 0;
    let lastMx = window.innerWidth * 0.5;
    let lastMy = window.innerHeight * 0.5;
    let targetMx = 0.5;
    let targetMy = 0.5;
    let mvx = 0;
    let mvy = 0;

    window.addEventListener('pointermove', (e) => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      mvx = Math.max(-40, Math.min(40, e.clientX - lastMx));
      mvy = Math.max(-40, Math.min(40, e.clientY - lastMy));
      lastMx = e.clientX;
      lastMy = e.clientY;
      targetMx = e.clientX / w;
      targetMy = e.clientY / h;
    }, { passive: true });

    function tick() {
      const y = window.scrollY || 0;
      const rawDelta = y - lastY;
      lastY = y;

      smoothVel += (rawDelta - smoothVel) * 0.24;
      if (Math.abs(rawDelta) < 0.05) smoothVel *= 0.89;
      if (Math.abs(smoothVel) < 0.01) smoothVel = 0;

      mvx *= 0.86;
      mvy *= 0.86;

      window.ORCH_MOTION.scrollY = y;
      window.ORCH_MOTION.scrollVel = smoothVel;
      window.ORCH_MOTION.scrollVelNorm = Math.max(-1.6, Math.min(1.6, smoothVel / 42));
      window.ORCH_MOTION.mouseX += (targetMx - window.ORCH_MOTION.mouseX) * 0.12;
      window.ORCH_MOTION.mouseY += (targetMy - window.ORCH_MOTION.mouseY) * 0.12;
      window.ORCH_MOTION.mouseVx = mvx;
      window.ORCH_MOTION.mouseVy = mvy;

      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ========================================================================
     PART 1: PURE OBSIDIAN + SUBTLE EMBER CURSOR GLOW WEBGL BACKDROP
     ======================================================================== */
  function initOrchestratedWebGL() {
    initMotionTracker();
    initParticleOverlay();

    const canvas = document.getElementById('bg-webgl');
    if (!canvas) return;

    const reducedMotion = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance'
    });

    if (!gl) {
      canvas.style.background = '#050505';
      return;
    }

    const vertSrc = `
      attribute vec2 aPos;
      varying vec2 vUv;
      void main() {
        vUv = aPos * 0.5 + 0.5;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const fragSrc = `
      precision mediump float;
      varying vec2 vUv;

      uniform vec2 uRes;
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uScroll;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      void main() {
        vec2 uv = vUv;
        float aspect = uRes.x / max(uRes.y, 1.0);
        vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
        vec2 mouseN = (uMouse - 0.5) * vec2(aspect, 1.0);

        // Deep matte obsidian base (#050505)
        vec3 col = vec3(0.020, 0.020, 0.022);

        // Subtle interactive warm-ember cursor glow
        float dCursor = length(p - mouseN);
        float cursorGlow = exp(-dCursor * dCursor * 3.4);
        col += vec3(1.0, 0.36, 0.12) * cursorGlow * 0.075;
        col += vec3(1.0, 0.62, 0.34) * exp(-dCursor * dCursor * 10.0) * 0.032;

        // Ultra-soft slow ambient ember pool near page edges so dark space breathes
        vec2 emberPos = vec2(sin(uTime * 0.14) * 0.55 * aspect, cos(uTime * 0.11 + uScroll * 0.35) * 0.38);
        float emberPool = exp(-length(p - emberPos) * 1.9);
        col += vec3(0.95, 0.30, 0.08) * emberPool * 0.038;

        // Subtle micro film grain to prevent dark gradient banding
        float grain = (hash21(gl_FragCoord.xy + fract(uTime) * 64.0) - 0.5) * (2.4 / 255.0);
        col = clamp(col + grain, 0.0, 1.0);

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    }

    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) {
      canvas.style.background = '#050505';
      return;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      canvas.style.background = '#050505';
      return;
    }

    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'uRes');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uMouse = gl.getUniformLocation(prog, 'uMouse');
    const uScroll = gl.getUniformLocation(prog, 'uScroll');

    let curScroll = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(window.innerWidth * dpr));
      const h = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    }

    window.addEventListener('resize', resize);
    resize();

    const start = performance.now();
    function render(now) {
      if (!document.hidden) {
        const t = reducedMotion ? 0 : (now - start) * 0.001;
        const targetScroll = (window.scrollY || 0) / Math.max(1, window.innerHeight);
        curScroll += (targetScroll - curScroll) * 0.24;

        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uTime, t);
        gl.uniform2f(uMouse, window.ORCH_MOTION.mouseX, 1.0 - window.ORCH_MOTION.mouseY);
        gl.uniform1f(uScroll, curScroll);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (!reducedMotion) {
        requestAnimationFrame(render);
      }
    }

    requestAnimationFrame(render);
  }

  /* ========================================================================
     PART 2: DELICATE WARM EMBER FLOATING PARTICLE LAYER
     ======================================================================== */
  function initParticleOverlay() {
    const canvas = document.getElementById('particle-canvas');
    if (!canvas) return;
    const reducedMotion = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      canvas.style.display = 'none';
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let W = 0, H = 0, dpr = 1;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener('resize', resize);
    resize();

    const palette = [
      { r: 255, g: 102, b: 36 },  // #ff6624 fiery ember orange
      { r: 255, g: 152, b: 78 },  // #ff984e warm tangerine
      { r: 255, g: 204, b: 156 }  // #ffcc9c soft champagne spark
    ];

    const count = W < 768 ? 20 : 40;
    const particles = [];

    for (let i = 0; i < count; i++) {
      const depth = 0.4 + Math.random() * 0.9;
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.25 * depth,
        vy: -(0.14 + Math.random() * 0.34) * depth,
        depth,
        radius: (0.9 + Math.random() * 1.9) * depth,
        alpha: 0.24 + Math.random() * 0.38,
        phase: Math.random() * Math.PI * 2,
        freq: 0.8 + Math.random() * 1.6,
        col: palette[i % palette.length]
      });
    }

    function draw(now) {
      if (!document.hidden) {
        const t = now * 0.001;
        const m = window.ORCH_MOTION;
        const mx = m.mouseX * W;
        const my = m.mouseY * H;
        const scrollVel = m.scrollVel;

        ctx.clearRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter';

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const driftX = Math.sin(t * 0.4 + p.phase + p.y * 0.004) * 0.22 * p.depth;
          const dx = p.x - mx;
          const dy = p.y - my;
          const dist = Math.hypot(dx, dy);
          let cursorGlow = 0;
          if (dist < 180 && dist > 1) {
            const force = 1 - dist / 180;
            cursorGlow = force;
            p.vx += (dx / dist * 0.12 - dy / dist * 0.16) * force * p.depth;
            p.vy += (dy / dist * 0.12 + dx / dist * 0.16) * force * p.depth;
          }

          p.vx += (driftX - p.vx) * 0.04;
          p.vy += ((-0.22 * p.depth) - p.vy) * 0.04;
          p.x += p.vx;
          p.y += p.vy - scrollVel * (0.1 * p.depth);

          const pad = 28;
          if (p.x < -pad) p.x = W + pad;
          if (p.x > W + pad) p.x = -pad;
          if (p.y < -pad) p.y = H + pad;
          if (p.y > H + pad) p.y = -pad;

          const twinkle = 0.55 + 0.45 * Math.sin(t * p.freq + p.phase);
          const visAlpha = p.alpha * twinkle * (0.62 + cursorGlow * 0.55);
          const { r, g, b } = p.col;
          const haloR = p.radius * (3.2 + cursorGlow * 1.4);

          const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR);
          halo.addColorStop(0, `rgba(255,244,232,${Math.min(1, visAlpha * 0.9).toFixed(3)})`);
          halo.addColorStop(0.32, `rgba(${r},${g},${b},${(visAlpha * 0.52).toFixed(3)})`);
          halo.addColorStop(1, `rgba(${r},${g},${b},0)`);

          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      requestAnimationFrame(draw);
    }

    requestAnimationFrame(draw);
  }

  window.initOrchestratedWebGL = initOrchestratedWebGL;
})();
