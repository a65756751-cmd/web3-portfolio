/* ==========================================================================
   ORCHESTRATED-STYLE WEBGL CLOTH & SCROLL-VELOCITY IMAGE WARP ENGINE
   - Synchronizes a shared full-viewport WebGL canvas (#gl-media-layer) to all
     [data-gl-media] DOM containers (.case-frame & .intro-portrait).
   - 28x28 subdivided cloth mesh per image with:
     * Scroll-velocity barrel curvature & asymmetric silk twist
     * Interactive cursor liquid-cloth ripple & spring inertia on hover
     * Subtle RGB chromatic dispersion during fast scroll / ripple
     * Iridescent oil-sheen Fresnel highlight along curved cloth peaks
   - Automatic graceful fallback to 3D CSS perspective twist + skew when
     opened via file:// (where Chrome blocks WebGL texImage2D on local files).
   ========================================================================== */
(function () {
  'use strict';

  const MESH_SEGMENTS = 28;

  function buildGridGeometry(segs) {
    const positions = [];
    const indices = [];
    for (let y = 0; y <= segs; y++) {
      for (let x = 0; x <= segs; x++) {
        positions.push(x / segs, y / segs);
      }
    }
    const stride = segs + 1;
    for (let y = 0; y < segs; y++) {
      for (let x = 0; x < segs; x++) {
        const a = y * stride + x;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    return {
      positions: new Float32Array(positions),
      indices: new Uint16Array(indices)
    };
  }

  const ImageWarpEngine = {
    canvas: null,
    gl: null,
    prog: null,
    indexCount: 0,
    items: new Map(), // el -> state
    fallbackMode: false,
    reducedMotion: false,
    initialized: false,
    locs: {},

    init() {
      if (this.initialized) return;
      this.initialized = true;

      this.reducedMotion = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.canvas = document.getElementById('gl-media-layer');

      if (!this.canvas || this.reducedMotion) {
        this.fallbackMode = true;
        if (this.canvas) this.canvas.style.display = 'none';
        this.startLoop();
        return;
      }

      const ctxOpts = {
        alpha: true,
        antialias: true,
        premultipliedAlpha: true,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance'
      };
      const gl2 = this.canvas.getContext('webgl2', ctxOpts);
      const gl = gl2 || this.canvas.getContext('webgl', ctxOpts);
      this.isWebGL2 = Boolean(gl2);

      if (!gl) {
        this.fallbackMode = true;
        this.canvas.style.display = 'none';
        this.startLoop();
        return;
      }

      this.gl = gl;

      const vertSrc = `
        precision highp float;
        attribute vec2 aUv;

        uniform vec4 uRect;      // x, y (from top), width, height in CSS px
        uniform vec2 uViewport;  // viewport width, height in CSS px
        uniform float uTime;
        uniform float uScrollVel; // normalized -1.6 .. 1.6
        uniform float uSeed;
        uniform vec2 uHoverUv;   // 0..1 inside card
        uniform float uHoverAmp; // 0..1 smooth hover presence
        uniform vec2 uHoverVel;  // pointer velocity inside card

        varying vec2 vUv;
        varying float vWave;
        varying float vRipple;

        void main() {
          vUv = aUv;

          // Local pixel coordinate inside card
          vec2 localPx = aUv * uRect.zw;

          // 1. Scroll-velocity barrel curvature & organic silk twist
          float archX = sin(aUv.x * 3.14159265);
          float archY = sin(aUv.y * 3.14159265);
          float cornerPhase = (aUv.x - 0.5) * 2.0;

          // Vertical bow (center lags behind edges as you scroll)
          float bowY = archX * uScrollVel * 46.0;
          // Diagonal silk twist (opposite sides ripple slightly out of phase)
          float twistY = sin(aUv.x * 3.8 + uSeed + uTime * 2.4) * archY * uScrollVel * 16.0;
          float twistX = sin(aUv.y * 3.6 + uSeed * 1.3 - uTime * 2.0) * archX * uScrollVel * 14.0;
          // Subtle corner pinch/flare on fast scroll
          float pinchX = cornerPhase * archY * abs(uScrollVel) * 9.0;

          // 2. Interactive cursor liquid-cloth ripple on hover
          vec2 toHover = aUv - uHoverUv;
          float dist = length(toHover * vec2(uRect.z / max(uRect.w, 1.0), 1.0));
          float hoverMask = exp(-dist * dist * 8.5) * uHoverAmp;
          float ripple = sin(dist * 18.0 - uTime * 7.2) * exp(-dist * 4.2) * uHoverAmp;

          vec2 hoverDisp = vec2(
            uHoverVel.x * 18.0 * hoverMask + toHover.x * ripple * 14.0,
            uHoverVel.y * 18.0 * hoverMask + toHover.y * ripple * 14.0
          );

          vec2 warpedPx = vec2(
            uRect.x + localPx.x + twistX - pinchX + hoverDisp.x,
            uRect.y + localPx.y + bowY + twistY + hoverDisp.y
          );

          // Convert CSS pixels (top-left origin) to WebGL clip space (-1..1)
          vec2 clip = (warpedPx / uViewport) * 2.0 - 1.0;
          clip.y = -clip.y;

          vWave = (bowY + twistY) / 48.0;
          vRipple = ripple * 0.8 + hoverMask * 0.45;

          gl_Position = vec4(clip, 0.0, 1.0);
        }
      `;

      const fragSrc = `
        precision highp float;

        uniform sampler2D uTex;
        uniform vec2 uImgSize;
        uniform vec2 uRectSize;
        uniform float uTopAlign; // 1.0 for portrait (top center), 0.5 for center
        uniform float uScrollVel;
        uniform float uHoverAmp;
        uniform vec2 uHoverUv;
        uniform float uAlpha;

        varying vec2 vUv;
        varying float vWave;
        varying float vRipple;

        vec2 coverUv(vec2 uv, vec2 imgSz, vec2 boxSz, float yAlign) {
          float imgAspect = imgSz.x / max(imgSz.y, 1.0);
          float boxAspect = boxSz.x / max(boxSz.y, 1.0);
          vec2 scale = vec2(1.0);
          if (boxAspect > imgAspect) {
            scale.y = imgAspect / boxAspect;
          } else {
            scale.x = boxAspect / imgAspect;
          }
          vec2 offset = vec2((1.0 - scale.x) * 0.5, (1.0 - scale.y) * (1.0 - yAlign));
          return uv * scale + offset;
        }

        void main() {
          // Subtle hover zoom matching CSS scale(1.045)
          float zoom = 1.0 - uHoverAmp * 0.042;
          vec2 zoomedUv = (vUv - 0.5) * zoom + 0.5;

          // Apply soft cloth UV ripple refraction
          vec2 refractedUv = zoomedUv + vec2(vRipple * 0.012, vWave * 0.014);
          vec2 uv = coverUv(refractedUv, uImgSize, uRectSize, uTopAlign);

          // Cinema-grade RGB chromatic aberration during fast scroll or hover ripple
          float chroma = min(0.014, abs(uScrollVel) * 0.0065 + abs(vRipple) * 0.005);
          vec2 chromaDir = vec2(chroma * 0.65, chroma * 1.15 * sign(uScrollVel + 0.0001));

          // Preserve real alpha channel (premultiplied on upload for razor-smooth cutout edges)
          vec4 sR = texture2D(uTex, clamp(uv + chromaDir, 0.001, 0.999));
          vec4 sG = texture2D(uTex, clamp(uv, 0.001, 0.999));
          vec4 sB = texture2D(uTex, clamp(uv - chromaDir, 0.001, 0.999));
          float texA = sG.a;
          vec3 col = vec3(sR.r, sG.g, sB.b);

          // Cloth fold shading (subtle highlight on peaks, velvety depth in troughs)
          col *= 1.0 + vWave * 0.09 + vRipple * 0.06;

          // Iridescent oil-sheen Fresnel glow (masked by texA so transparent cutouts stay clean)
          float dHover = length(vUv - uHoverUv);
          float sheenSpot = exp(-dHover * dHover * 6.0) * uHoverAmp;
          float edgeFresnel = smoothstep(0.32, 0.52, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)));
          vec3 oilSheen = mix(vec3(1.0, 0.796, 0.78), vec3(0.62, 0.365, 0.875), vUv.x + vWave * 0.5);

          col += oilSheen * sheenSpot * 0.14 * texA;
          col += oilSheen * edgeFresnel * (abs(uScrollVel) * 0.12 + uHoverAmp * 0.09) * texA;

          // Subpixel-smooth analytical anti-aliasing along outer cloth borders
          float edgeX = smoothstep(0.0, 0.008, vUv.x) * smoothstep(1.0, 0.992, vUv.x);
          float edgeY = smoothstep(0.0, 0.008, vUv.y) * smoothstep(1.0, 0.992, vUv.y);
          float outerMask = uAlpha * edgeX * edgeY;

          gl_FragColor = vec4(col * outerMask, texA * outerMask);
        }
      `;

      const vs = this.compile(gl.VERTEX_SHADER, vertSrc);
      const fs = this.compile(gl.FRAGMENT_SHADER, fragSrc);
      if (!vs || !fs) {
        this.enableFallback();
        this.startLoop();
        return;
      }

      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        this.enableFallback();
        this.startLoop();
        return;
      }

      this.prog = prog;
      gl.useProgram(prog);

      const geom = buildGridGeometry(MESH_SEGMENTS);
      this.indexCount = geom.indices.length;

      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, geom.positions, gl.STATIC_DRAW);

      const ibo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geom.indices, gl.STATIC_DRAW);

      const aUv = gl.getAttribLocation(prog, 'aUv');
      gl.enableVertexAttribArray(aUv);
      gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

      this.locs = {
        uRect: gl.getUniformLocation(prog, 'uRect'),
        uViewport: gl.getUniformLocation(prog, 'uViewport'),
        uTime: gl.getUniformLocation(prog, 'uTime'),
        uScrollVel: gl.getUniformLocation(prog, 'uScrollVel'),
        uSeed: gl.getUniformLocation(prog, 'uSeed'),
        uHoverUv: gl.getUniformLocation(prog, 'uHoverUv'),
        uHoverAmp: gl.getUniformLocation(prog, 'uHoverAmp'),
        uHoverVel: gl.getUniformLocation(prog, 'uHoverVel'),
        uTex: gl.getUniformLocation(prog, 'uTex'),
        uImgSize: gl.getUniformLocation(prog, 'uImgSize'),
        uRectSize: gl.getUniformLocation(prog, 'uRectSize'),
        uTopAlign: gl.getUniformLocation(prog, 'uTopAlign'),
        uAlpha: gl.getUniformLocation(prog, 'uAlpha')
      };

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      window.addEventListener('resize', () => this.resize());
      this.resize();
      this.startLoop();
    },

    compile(type, src) {
      const sh = this.gl.createShader(type);
      this.gl.shaderSource(sh, src);
      this.gl.compileShader(sh);
      if (!this.gl.getShaderParameter(sh, this.gl.COMPILE_STATUS)) {
        console.warn('ImageWarp shader warning:', this.gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    },

    resize() {
      if (!this.canvas || !this.gl || this.fallbackMode) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const w = Math.max(1, Math.floor(window.innerWidth * dpr));
      const h = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
        this.gl.viewport(0, 0, w, h);
      }
    },

    enableFallback() {
      this.fallbackMode = true;
      if (this.canvas) this.canvas.style.display = 'none';
      this.items.forEach((st) => {
        if (st.img) st.img.style.opacity = '';
        st.el.classList.remove('gl-active');
      });
    },

    syncDom() {
      // Remove stale detached nodes & release their textures
      for (const [el, st] of this.items.entries()) {
        if (!document.body.contains(el)) {
          if (st.tex && this.gl) this.gl.deleteTexture(st.tex);
          this.items.delete(el);
        }
      }

      const nodes = document.querySelectorAll('[data-gl-media]');
      nodes.forEach((el, idx) => {
        if (this.items.has(el)) return;
        const img = el.querySelector('img');
        if (!img) return;

        const st = {
          el,
          img,
          tex: null,
          ready: false,
          seed: (idx + 1) * 1.73,
          topAlign: el.dataset.glAlign === 'top' ? 1.0 : 0.5,
          hoverTarget: 0,
          hoverAmp: 0,
          hoverU: 0.5,
          hoverV: 0.5,
          targetU: 0.5,
          targetV: 0.5,
          hoverVx: 0,
          hoverVy: 0
        };

        el.addEventListener('pointerenter', () => { st.hoverTarget = 1; });
        el.addEventListener('pointerleave', () => { st.hoverTarget = 0; });
        el.addEventListener('pointermove', (e) => {
          const rect = el.getBoundingClientRect();
          const nu = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
          const nv = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
          st.hoverVx = Math.max(-1, Math.min(1, (nu - st.targetU) * 16));
          st.hoverVy = Math.max(-1, Math.min(1, (nv - st.targetV) * 16));
          st.targetU = nu;
          st.targetV = nv;
        }, { passive: true });

        this.items.set(el, st);

        if (img.complete && img.naturalWidth > 0) {
          this.uploadTexture(st);
        } else {
          img.addEventListener('load', () => this.uploadTexture(st), { once: true });
        }
      });
    },

    uploadTexture(st) {
      if (this.fallbackMode || !this.gl || !st.img || st.img.naturalWidth === 0) return;
      const gl = this.gl;
      try {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, st.img);
        if (this.isWebGL2) {
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        } else {
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        }
        st.tex = tex;
        st.ready = true;
        // Hide underlying DOM img only once WebGL cloth plane is ready
        st.el.classList.add('gl-active');
      } catch (err) {
        // Likely opened directly via file:// -> switch smoothly to CSS 3D warp fallback
        this.enableFallback();
      }
    },

    startLoop() {
      const start = performance.now();
      const render = (now) => {
        if (!document.hidden) {
          const t = (now - start) * 0.001;
          const m = window.ORCH_MOTION || { scrollVelNorm: 0 };
          const sv = m.scrollVelNorm || 0;
          const modalOpen = document.getElementById('caseOverlay')?.classList.contains('open') ||
                            document.getElementById('creditsModal')?.classList.contains('open');

          if (this.fallbackMode || !this.gl) {
            this.renderFallback(sv, modalOpen);
          } else {
            this.renderWebGL(t, sv, modalOpen);
          }
        }
        requestAnimationFrame(render);
      };
      requestAnimationFrame(render);
    },

    renderFallback(sv, modalOpen) {
      if (this.reducedMotion || modalOpen) return;
      const vh = window.innerHeight;
      this.items.forEach((st) => {
        const rect = st.el.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) return;

        st.hoverAmp += (st.hoverTarget - st.hoverAmp) * 0.12;
        st.hoverU += (st.targetU - st.hoverU) * 0.14;
        st.hoverV += (st.targetV - st.hoverV) * 0.14;

        const tiltX = sv * 6.5 + (0.5 - st.hoverV) * 7.0 * st.hoverAmp;
        const tiltY = (st.hoverU - 0.5) * 7.0 * st.hoverAmp;
        const skewY = sv * 2.4 * (st.seed % 2 > 1 ? 1 : -1);
        const scaleY = 1 + Math.min(0.045, Math.abs(sv) * 0.025);

        st.el.style.transform =
          `perspective(920px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) skewY(${skewY.toFixed(2)}deg) scaleY(${scaleY.toFixed(3)})`;
      });
    },

    renderWebGL(t, sv, modalOpen) {
      this.resize();
      const gl = this.gl;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (modalOpen) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      gl.useProgram(this.prog);
      gl.uniform2f(this.locs.uViewport, vw, vh);
      gl.uniform1f(this.locs.uTime, t);
      gl.uniform1f(this.locs.uScrollVel, sv);
      gl.uniform1i(this.locs.uTex, 0);

      for (const st of this.items.values()) {
        if (!st.ready || !st.tex) continue;

        const rect = st.el.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 2) continue;
        if (rect.bottom < -140 || rect.top > vh + 140) continue;

        // Smooth hover & ripple physics
        st.hoverAmp += (st.hoverTarget - st.hoverAmp) * 0.11;
        st.hoverU += (st.targetU - st.hoverU) * 0.14;
        st.hoverV += (st.targetV - st.hoverV) * 0.14;
        st.hoverVx *= 0.88;
        st.hoverVy *= 0.88;

        // Respect section opacity when revealing
        const cardOpacity = parseFloat(window.getComputedStyle(st.el.closest('.split-reveal') || st.el).opacity) || 1;
        if (cardOpacity <= 0.01) continue;

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, st.tex);

        gl.uniform4f(this.locs.uRect, rect.left, rect.top, rect.width, rect.height);
        gl.uniform2f(this.locs.uImgSize, st.img.naturalWidth || 1280, st.img.naturalHeight || 905);
        gl.uniform2f(this.locs.uRectSize, rect.width, rect.height);
        gl.uniform1f(this.locs.uTopAlign, st.topAlign);
        gl.uniform1f(this.locs.uSeed, st.seed);
        gl.uniform2f(this.locs.uHoverUv, st.hoverU, st.hoverV);
        gl.uniform1f(this.locs.uHoverAmp, st.hoverAmp);
        gl.uniform2f(this.locs.uHoverVel, st.hoverVx, st.hoverVy);
        gl.uniform1f(this.locs.uAlpha, cardOpacity);

        gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0);
      }
    }
  };

  window.ImageWarpEngine = ImageWarpEngine;
})();
