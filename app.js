/* ==========================================================================
   ORCHESTRATED-STYLE INTERACTIVE RUNTIME FOR JERRY LIN PORTFOLIO
   - Audio-aware Preloader Gate + Procedural Web Audio Synthesizer
   - 3-Layer Additive RGB Sine-Wave Sound Visualizer
   - Spring-Simulated Vertical Scroll Wave Indicator
   - Interactive Email Underline Wave Canvas
   - 4-State Custom Cursor & Magnetic Spotlight Glass Pills
   - Asymmetric 12-Col Gallery + Inset CaseOverlay with Scroll-to-Close
   - Bilingual ZH / EN Engine
   ========================================================================== */
(function () {
  'use strict';

  const DATA = window.PORTFOLIO_DATA;
  if (!DATA) return;

  let lang = 'zh';
  let activeFilter = 'all';
  let activeLens = 'uiux';
  let activeWorkIdx = 0;
  let activeSlideIdx = 0;
  let activeDrawerKey = null;
  let toastTimer = null;

  try {
    const saved = localStorage.getItem('jerry_orchestrated_lang');
    if (saved === 'en' || saved === 'zh') lang = saved;
  } catch (e) {}

  const t = (key) => (DATA.i18n[lang] && DATA.i18n[lang][key]) || DATA.i18n.zh[key] || key;

  /* ========================================================================
     1. PROCEDURAL WEB AUDIO ENGINE (NO EXTERNAL MP3 REQUIRED)
     ======================================================================== */
  const SoundEngine = {
    ctx: null,
    master: null,
    droneGain: null,
    enabled: false,
    pulseEnergy: 0,

    init(enableSound) {
      if (!enableSound) {
        this.enabled = false;
        this.updateUI();
        return;
      }
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!this.ctx) {
          this.ctx = new AudioCtx();
          this.master = this.ctx.createGain();
          this.master.gain.value = 0.0001;
          this.master.connect(this.ctx.destination);

          // Warm cinematic ambient loop matching dark fiery-orange editorial design
          this.musicGain=this.ctx.createGain(); this.musicGain.gain.value=.16; this.musicGain.connect(this.master);
          const delay=this.ctx.createDelay(); delay.delayTime.value=.38; const fb=this.ctx.createGain(); fb.gain.value=.28; const wet=this.ctx.createGain(); wet.gain.value=.18;
          delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(this.musicGain); this.musicDelay=delay;
          const chords=[[110,164.81,261.63,329.63],[87.31,174.61,220,349.23],[130.81,196,261.63,392],[98,146.83,246.94,293.66]];
          let step=0;
          const note=(f,t,d,type,g)=>{const o=this.ctx.createOscillator(),gn=this.ctx.createGain(),fl=this.ctx.createBiquadFilter();o.type=type;o.frequency.value=f;fl.type='lowpass';fl.frequency.value=1400;gn.gain.setValueAtTime(.0001,t);gn.gain.exponentialRampToValueAtTime(g,t+.04);gn.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(fl);fl.connect(gn);gn.connect(this.musicGain);gn.connect(this.musicDelay);o.start(t);o.stop(t+d+.05)};
          const bar=()=>{if(!this.ctx)return;const t=this.ctx.currentTime+.05,ch=chords[step%4];ch.forEach(f=>note(f,t,3.8,'triangle',.035));[0,1,2,3,2,1,2,3].forEach((i,j)=>note(ch[i]*2,t+j*.46,.7,'sine',.018));note(ch[0]/2,t,1.8,'sine',.05);note(ch[0]/2,t+1.84,1.8,'sine',.04);step++};
          bar(); this.musicTimer=setInterval(bar,3680);
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
        this.enabled = true;
        this.master.gain.cancelScheduledValues(this.ctx.currentTime);
        this.master.gain.exponentialRampToValueAtTime(0.45, this.ctx.currentTime + 0.8);
        this.pulseEnergy = 1.0;
        this.playChime(523.25, 0.16);
      } catch (e) {
        this.enabled = false;
      }
      this.updateUI();
    },

    toggle() {
      if (!this.ctx) {
        this.init(true);
        return;
      }
      this.enabled = !this.enabled;
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      if (this.enabled) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        this.master.gain.exponentialRampToValueAtTime(0.45, now + 0.35);
        this.pulseEnergy = 1.0;
        this.playChime(587.33, 0.12);
      } else {
        this.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      }
      this.updateUI();
    },

    playTick(freq) {
      if (!this.enabled || !this.ctx) return;
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq || 420, now);
        osc.frequency.exponentialRampToValueAtTime((freq || 420) * 1.18, now + 0.06);
        g.gain.setValueAtTime(0.035, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.09);
        this.pulseEnergy = Math.min(1.2, this.pulseEnergy + 0.35);
      } catch (e) {}
    },

    playChime(freq, dur) {
      if (!this.enabled || !this.ctx) return;
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq || 520, now);
        g.gain.setValueAtTime(0.06, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + (dur || 0.24));
        osc.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + (dur || 0.24) + 0.02);
        this.pulseEnergy = Math.min(1.4, this.pulseEnergy + 0.55);
      } catch (e) {}
    },

    updateUI() {
      const label = document.getElementById('soundLabel');
      if (label) label.textContent = this.enabled ? t('muteLabel') : t('unmuteLabel');
    }
  };

  /* ========================================================================
     2. PRELOADER GATE (TRACKS REAL PORTFOLIO ASSETS) & HERO REEL
     ======================================================================== */
  const preloader = document.getElementById('preloader');
  const preloaderFill = document.getElementById('preloaderFill');
  const preloaderPct = document.getElementById('preloaderPct');

  // Preload portrait + key portfolio cover assets so images paint instantly
  const preloadUrls = [
    DATA.portraitSrc,
    ...DATA.works.slice(0, 6).map((w) => w.images[0])
  ];
  let loadedCount = 0;
  let displayPct = 0;
  let targetPct = 15;

  function markAssetDone() {
    loadedCount++;
    targetPct = Math.max(targetPct, Math.round((loadedCount / preloadUrls.length) * 100));
  }

  preloadUrls.forEach((url) => {
    const im = new Image();
    im.onload = markAssetDone;
    im.onerror = markAssetDone;
    im.src = url;
  });

  // Fast non-blocking LCP Preloader: auto-dismisses smoothly so Core Web Vitals LCP stays optimal
  let preloaderDismissed = false;
  function dismissPreloader(withSound) {
    if (preloaderDismissed) return;
    preloaderDismissed = true;
    SoundEngine.init(withSound);
    if (preloader) preloader.classList.add('hidden');
    document.body.style.overflow = '';
  }

  // Brief safety ceiling (~480ms) so preloader never stalls LCP or mobile visitors
  setTimeout(() => { targetPct = 100; }, 480);

  const loadTimer = setInterval(() => {
    displayPct += Math.max(8, Math.ceil((targetPct - displayPct) * 0.45));
    if (displayPct >= 100 && targetPct >= 100) {
      displayPct = 100;
      clearInterval(loadTimer);
      if (preloader) preloader.classList.add('ready');
      setTimeout(() => dismissPreloader(false), 180);
    }
    if (preloaderFill) preloaderFill.style.width = Math.min(100, displayPct) + '%';
    if (preloaderPct) preloaderPct.textContent = String(Math.min(100, displayPct)).padStart(2, '0') + '%';
  }, 35);

  // Subtle pointer-reactive backlight inside the orange editorial Hero
  const heroEl = document.getElementById('hero');
  if (heroEl && window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
    heroEl.addEventListener('pointermove', (e) => {
      const rect = heroEl.getBoundingClientRect();
      const gx = 16 + ((e.clientX - rect.left) / Math.max(1, rect.width)) * 32;
      const gy = 18 + ((e.clientY - rect.top) / Math.max(1, rect.height)) * 28;
      heroEl.style.setProperty('--hero-gx', gx.toFixed(1) + '%');
      heroEl.style.setProperty('--hero-gy', gy.toFixed(1) + '%');
    }, { passive: true });
  }

  const enterSoundBtn = document.getElementById('enterSoundBtn');
  const enterMuteBtn = document.getElementById('enterMuteBtn');
  if (enterSoundBtn) enterSoundBtn.addEventListener('click', () => dismissPreloader(true));
  if (enterMuteBtn) enterMuteBtn.addEventListener('click', () => dismissPreloader(false));
  document.getElementById('soundToggle').addEventListener('click', () => SoundEngine.toggle());

  /* ========================================================================
     3. 3-LAYER ADDITIVE RGB SINE WAVE CANVAS (MUTE VISUALIZER)
     ======================================================================== */
  (function initSoundWave() {
    const canvas = document.getElementById('soundWaveCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const layers = [
      { color: '#ff0000', amp: 1.0, lag: -1.0 },
      { color: '#00ff00', amp: 0.8, lag: 0.0 },
      { color: '#0000ff', amp: 1.16, lag: 1.0 }
    ];

    let curAmp = 0.08;
    function draw(now) {
      if (!document.hidden) {
        const time = now * 0.004;
        const targetAmp = SoundEngine.enabled ? (0.42 + SoundEngine.pulseEnergy * 0.55) : 0.04;
        curAmp += (targetAmp - curAmp) * 0.09;
        SoundEngine.pulseEnergy *= 0.94;

        ctx.clearRect(0, 0, W, H);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let l = 0; l < layers.length; l++) {
          const lay = layers[l];
          ctx.beginPath();
          ctx.strokeStyle = lay.color;
          ctx.lineWidth = 1.6 + 1.2 * Math.min(1, curAmp);

          for (let x = 2; x <= W - 2; x += 2) {
            const nx = x / W;
            const env = Math.sin(nx * Math.PI);
            const wave =
              Math.sin(nx * 10.5 - time * 1.45 + lay.lag * 0.22) * 0.65 +
              Math.sin(nx * 18.0 + time * 1.9 + lay.lag * 0.35) * 0.35;
            const y = H * 0.5 + wave * env * (H * 0.36) * curAmp * lay.amp;
            if (x === 2) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.restore();
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  })();

  /* ========================================================================
     4. SPRING-SIMULATED VERTICAL SCROLL INDICATOR WAVE
     ======================================================================== */
  (function initScrollWave() {
    const canvas = document.getElementById('scrollWaveCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const N = 36;
    const pts = Array.from({ length: N }, () => ({ x: 0, v: 0 }));

    let ripplePhase = 0;
    let nextRipple = performance.now() + 1400;
    let mouseDistX = 0;
    let mouseNear = 0;

    window.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < 80) {
        mouseNear = 1 - dist / 80;
        mouseDistX = Math.max(-10, Math.min(10, dx * 0.16));
      } else {
        mouseNear = 0;
      }
    }, { passive: true });

    function draw(now) {
      if (!document.hidden) {
        if (now > nextRipple) {
          ripplePhase = 1;
          nextRipple = now + 1700 + Math.random() * 1100;
        }
        ripplePhase *= 0.96;

        ctx.clearRect(0, 0, W, H);
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.lineWidth = 2.1;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let i = 0; i < N; i++) {
          const u = i / (N - 1);
          const env = Math.sin(u * Math.PI);
          const target =
            Math.sin(u * Math.PI * 2.4 - now * 0.008) * 7.5 * ripplePhase * env +
            mouseDistX * mouseNear * env;
          const force = (target - pts[i].x) * 0.16;
          pts[i].v = (pts[i].v + force) * 0.82;
          pts[i].x += pts[i].v;

          const px = W * 0.5 + pts[i].x;
          const py = 4 + u * (H - 8);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  })();

  /* ========================================================================
     5. INTERACTIVE EMAIL UNDERLINE WAVE CANVAS
     ======================================================================== */
  (function initEmailWave() {
    const canvas = document.getElementById('emailWaveCanvas');
    const wrap = document.getElementById('emailWrap');
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');

    let hover = false;
    let hoverX = 0.5;
    let amp = 0;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(10, Math.floor(rect.width * dpr));
      canvas.height = Math.max(10, Math.floor(32 * dpr));
    }
    window.addEventListener('resize', resize);
    resize();

    wrap.addEventListener('pointerenter', () => {
      hover = true;
      SoundEngine.playTick(540);
    });
    wrap.addEventListener('pointerleave', () => { hover = false; });
    wrap.addEventListener('pointermove', (e) => {
      const rect = wrap.getBoundingClientRect();
      hoverX = (e.clientX - rect.left) / Math.max(1, rect.width);
    }, { passive: true });

    function draw(now) {
      if (!document.hidden) {
        const target = hover ? 1 : 0;
        amp += (target - amp) * 0.12;
        const W = canvas.width;
        const H = canvas.height;
        const tSec = now * 0.0055;

        ctx.clearRect(0, 0, W, H);
        ctx.beginPath();
        ctx.strokeStyle = hover ? '#ffffff' : 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = Math.max(2, H * 0.06);
        ctx.lineCap = 'round';

        const steps = 64;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const dist = Math.abs(u - hoverX);
          const localEnv = Math.exp(-dist * dist * 16.0);
          const y =
            H * 0.5 +
            Math.sin(u * 14.0 - tSec * 2.1) * (H * 0.34) * amp * (0.25 + localEnv * 0.95);
          const x = u * W;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  })();

  /* ========================================================================
     6. CUSTOM 4-STATE CURSOR & MAGNETIC SPOTLIGHT PILLS
     ======================================================================== */
  const cursorEl = document.getElementById('customCursor');
  if (cursorEl && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1025px)').matches) {
    let cx = -100, cy = -100, tx = -100, ty = -100;
    let visible = false;

    window.addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!visible) {
        visible = true;
        document.documentElement.classList.add('has-custom-cursor');
        cursorEl.classList.add('visible');
        cx = tx;
        cy = ty;
      }

      const target = e.target;
      if (target && target.closest('.case-frame')) {
        cursorEl.dataset.state = 'media';
      } else if (target && (target.id === 'caseOverlay' || target.id === 'creditsModal')) {
        cursorEl.dataset.state = 'cross';
      } else if (target && target.closest('a, button, .inline-trigger, .intro-portrait')) {
        cursorEl.dataset.state = 'ring';
      } else {
        cursorEl.dataset.state = 'dot';
      }
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      cursorEl.classList.remove('visible');
      visible = false;
    });

    (function animateCursor() {
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      cursorEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%)`;
      requestAnimationFrame(animateCursor);
    })();
  }

  function bindInteractiveSurfaces(root) {
    (root || document).querySelectorAll('.glass-pill, .case-frame, .intro-portrait').forEach((el) => {
      if (el.dataset.boundSpot) return;
      el.dataset.boundSpot = '1';
      el.addEventListener('pointermove', (e) => {
        const rect = el.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        el.style.setProperty('--spot-x', x + 'px');
        el.style.setProperty('--spot-y', y + 'px');

        if (el.hasAttribute('data-magnetic')) {
          const dx = (x / rect.width - 0.5) * 10;
          const dy = (y / rect.height - 0.5) * 8;
          el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        }
      });
      el.addEventListener('pointerenter', () => {
        el.dataset.hover = 'true';
        if (el.hasAttribute('data-sound-cloth')) SoundEngine.playTick(280);
        else if (el.classList.contains('glass-pill')) SoundEngine.playTick(480);
      });
      el.addEventListener('pointerleave', () => {
        el.dataset.hover = 'false';
        if (el.hasAttribute('data-magnetic')) {
          el.style.transform = '';
        }
      });
    });
  }

  /* ========================================================================
     7. RENDERERS (ABOUT, COLLABS, 12-COL GALLERY, EXPERIENCE, INTRO, CREDITS)
     ======================================================================== */
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function copyEmail() {
    const email = DATA.email;
    SoundEngine.playChime(659.25, 0.2);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email).then(() => showToast(t('toastCopied'))).catch(() => showToast(t('toastCopied')));
    } else {
      const ta = document.createElement('textarea');
      ta.value = email;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(t('toastCopied'));
    }
  }

  function renderAboutSplitText() {
    const el = document.getElementById('aboutLead');
    if (!el) return;
    const text = t('aboutLead');
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    let html = esc(text);

    if (lang === 'en') {
      html = html
        .replace(/AI Agent &amp; automation workflows/gi, '<span class="about-hl">$&</span>')
        .replace(/AI Agent and automation workflow specialist/gi, '<span class="about-hl">$&</span>')
        .replace(/multi-agent AI orchestration/gi, '<span class="about-hl">$&</span>')
        .replace(/UI\/UX systems/gi, '<span class="about-hl">$&</span>')
        .replace(/conversion marketing/gi, '<span class="about-hl">$&</span>')
        .replace(/automated pipelines/gi, '<span class="about-hl">$&</span>');
      const parts = html.split(/(?<=\.)\s+/);
      el.innerHTML = parts.map((p) => `<span class="about-para">${p}</span>`).join('');
    } else {
      html = html
        .replace(/AI Agent 實戰應用/g, '<span class="about-hl">$&</span>')
        .replace(/自動化工作流設計/g, '<span class="about-hl">$&</span>')
        .replace(/自動化工作流架構/g, '<span class="about-hl">$&</span>')
        .replace(/多代理 AI 系統/g, '<span class="about-hl">$&</span>')
        .replace(/UI\/UX 介面思維/g, '<span class="about-hl">$&</span>')
        .replace(/數位行銷轉換經驗/g, '<span class="about-hl">$&</span>')
        .replace(/自動化交付管線/g, '<span class="about-hl">$&</span>');
      const parts = html.split(/(?<=。)/).map((s) => s.trim()).filter(Boolean);
      el.innerHTML = parts.map((p) => `<span class="about-para">${p}</span>`).join('');
    }
  }

  function renderLenses() {
    const pillsEl = document.getElementById('lensPills');
    const list = DATA.lenses[lang];
    pillsEl.innerHTML = list
      .map((item) => `<button type="button" class="glass-pill compact ${item.id === activeLens ? 'active' : ''}" data-lens="${item.id}" data-magnetic>${item.tab}</button>`)
      .join('');

    pillsEl.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeLens = btn.dataset.lens;
        SoundEngine.playTick(560);
        renderLenses();
      });
    });

    const cur = list.find((x) => x.id === activeLens) || list[0];
    document.getElementById('lensHeadline').textContent = cur.headline;
    document.getElementById('lensBody').textContent = cur.body;
    bindInteractiveSurfaces(pillsEl);
  }

  function renderCollaborations() {
    const p = document.getElementById('collabText');
    p.innerHTML = `
      ${t('collabTextBefore1')}<button type="button" class="inline-trigger" data-drawer="companies">${t('collabTrigger1')}</button>${t('collabTextMid')}<button type="button" class="inline-trigger" data-drawer="skills">${t('collabTrigger2')}</button>${t('collabTextMid2')}<button type="button" class="inline-trigger" data-drawer="highlights">${t('collabTrigger3')}</button>${t('collabTextAfter')}
    `;
    p.querySelectorAll('.inline-trigger').forEach((btn) => {
      btn.addEventListener('click', () => openFloatingDrawer(btn.dataset.drawer));
    });
  }

  function createFallbackMarkup(work, indexNum) {
    const d = work[lang];
    return `
      <div class="case-fallback" style="--fb-a:${work.accent[0]}38;--fb-b:${work.accent[1]}38;">
        <div class="case-fallback-head">
          <span class="case-fallback-num">0${indexNum + 1} · ${d.client}</span>
          <span class="case-fallback-note">${work.images[0]}</span>
        </div>
        <div class="case-fallback-title">${d.title}</div>
      </div>
    `;
  }

  function renderCasesGrid() {
    const grid = document.getElementById('casesGrid');
    const filtered = DATA.works.filter((w) => activeFilter === 'all' || w.category === activeFilter);
    grid.classList.toggle('filtered', activeFilter !== 'all');
    grid.innerHTML = '';

    filtered.forEach((work) => {
      const d = work[lang];
      const realIdx = DATA.works.findIndex((item) => item.id === work.id);
      const card = document.createElement('article');
      card.className = 'case-card split-reveal is-visible';
      card.style.setProperty('--col-start', work.layout.colStart);
      card.style.setProperty('--col-end', work.layout.colEnd);
      card.style.setProperty('--ratio', work.layout.ratio);
      card.style.setProperty('--shift', work.layout.shift);

      const numStr = String(realIdx + 1).padStart(2, '0');
      const countStr = String(work.images.length).padStart(2, '0');
      const tagsHtml = d.tags.map((tg) => `<span class="case-tag">${tg}</span>`).join('');
      card.innerHTML = `
        <div class="case-card-top">
          <span class="case-client">${d.client}</span>
          <span class="case-cat">${numStr} / ${d.catLabel}</span>
        </div>
        <div class="case-frame" role="button" tabindex="0" aria-label="${d.title}">
          <img src="${work.images[0]}" alt="${d.title}" width="1280" height="905" decoding="async" loading="lazy" />
          <span class="glass-pill compact case-view-pill" data-magnetic>
            <span>${t('viewCase')}</span>
            <span aria-hidden="true">+</span>
          </span>
          <span class="case-count-ring" aria-label="${work.images.length} ${t('photosCount')}">${countStr}</span>
        </div>
        <div class="case-meta">
          <h3 class="case-title">${d.title}</h3>
          <p class="case-caption">${d.summary}</p>
          <div class="case-tags">${tagsHtml}</div>${work.link?`<a class="glass-pill compact" href="${work.link}" target="_blank" rel="noopener" style="display:flex;justify-content:center;align-items:center;margin:14px auto 0;width:100%;text-align:center">▶ 點擊遊玩（推薦使用PC遊玩）</a>`:``}
        </div>
      `;

      const frame = card.querySelector('.case-frame');
      const img = frame.querySelector('img');
      img.addEventListener('error', () => {
        img.style.display = 'none';
        frame.insertAdjacentHTML('afterbegin', createFallbackMarkup(work, realIdx));
      }, { once: true });

      frame.addEventListener('click', () => openCaseOverlay(realIdx));
      frame.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openCaseOverlay(realIdx);
        }
      });

      grid.appendChild(card);
    });

    bindInteractiveSurfaces(grid);
  }

  function renderVideos() {
    const grid = document.getElementById('videosGrid');
    if (!grid || !Array.isArray(DATA.videos) || DATA.videos.length === 0) return;

    const buildFacadeHtml = (vid) => {
      const d = vid[lang] || vid.zh;
      const isVert = vid.aspect === '9/16';
      const w = isVert ? 405 : 1280;
      const h = 720;
      return `
        <button type="button" class="video-facade-btn" data-yt-play="${vid.ytId}" aria-label="${t('videoPlayLabel')}：${d.title}">
          <img src="${vid.poster}" alt="${d.title}" width="${w}" height="${h}" decoding="async" loading="lazy" />
          <span class="video-scrim" aria-hidden="true"></span>
          <span class="video-badge">${d.badge}</span>
          <span class="video-play-orb" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>
          </span>
        </button>
      `;
    };

    const resetAllPlaying = () => {
      grid.querySelectorAll('.video-card.is-playing').forEach((card) => {
        const vid = DATA.videos.find((v) => v.ytId === card.dataset.ytId);
        if (!vid) return;
        card.classList.remove('is-playing');
        const stage = card.querySelector('.video-stage');
        if (stage) {
          stage.innerHTML = buildFacadeHtml(vid);
          bindFacadeClick(card, vid);
        }
      });
    };

    const bindFacadeClick = (card, vid) => {
      const btn = card.querySelector('.video-facade-btn');
      if (!btn) return;
      btn.addEventListener('click', () => {
        const d = vid[lang] || vid.zh;
        resetAllPlaying();
        card.classList.add('is-playing');
        SoundEngine.playChime(523.25, 0.14);
        const stage = card.querySelector('.video-stage');
        if (!stage) return;

        // YouTube Error 153 guard: local file:// protocol never sends an HTTP Referer header
        if (window.location.protocol === 'file:') {
          const msg = lang === 'en'
            ? 'Opened via local file:// (no HTTP Referer). YouTube blocks embeds with Error 153 unless served over http://localhost or GitHub Pages (https://).'
            : '目前以本機檔案（file://）直接開啟，瀏覽器不會送出 Referer，YouTube 會跳錯誤 153。部署到 GitHub Pages（https://）或用本地伺服器（http://127.0.0.1）開啟即可直接內嵌播放！';
          const openLabel = lang === 'en' ? 'Watch on YouTube ↗' : '直接前往 YouTube 觀看 ↗';
          const backLabel = lang === 'en' ? 'Back' : '返回封面';
          stage.innerHTML = `
            <div class="video-file-fallback">
              <p class="video-file-msg">${msg}</p>
              <div class="video-file-actions">
                <a href="${vid.url}" target="_blank" rel="noopener noreferrer" class="video-file-primary">${openLabel}</a>
                <button type="button" class="video-file-back">${backLabel}</button>
              </div>
            </div>
          `;
          const backBtn = stage.querySelector('.video-file-back');
          if (backBtn) backBtn.addEventListener('click', resetAllPlaying);
          return;
        }

        const iframe = document.createElement('iframe');
        iframe.className = 'video-embed-iframe';
        iframe.title = d.title;
        iframe.loading = 'eager';
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        iframe.allowFullscreen = true;
        const originParam = (window.location.origin && window.location.origin !== 'null')
          ? `&origin=${encodeURIComponent(window.location.origin)}`
          : '';
        iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(vid.ytId)}?autoplay=1&rel=0&playsinline=1${originParam}`;
        stage.innerHTML = '';
        stage.appendChild(iframe);
      });
    };

    const createCard = (vid) => {
      const d = vid[lang] || vid.zh;
      const isVert = vid.aspect === '9/16';
      const card = document.createElement('article');
      card.className = 'video-card' + (vid.featured ? ' video-card--featured' : '') + (isVert ? ' video-card--vertical' : '');
      card.dataset.ytId = vid.ytId;
      card.dataset.aspect = isVert ? '9/16' : '16/9';
      const tagsHtml = (d.tags || []).map((tg) => `<span class="case-tag">${tg}</span>`).join('');
      card.innerHTML = `
        <div class="video-stage${isVert ? ' is-vertical' : ''}">
          ${buildFacadeHtml(vid)}
        </div>
        <div class="video-meta">
          <div class="video-meta-top">
            <span class="video-cat"><span class="video-num">${d.num}</span> · ${d.category}</span>
            <a href="${vid.url}" target="_blank" rel="noopener noreferrer" class="video-yt-link">${t('videoWatchYt')} ↗</a>
          </div>
          <h3 class="video-title">${d.title}</h3>
          <p class="video-desc">${d.desc}</p>
          <div class="case-tags">${tagsHtml}</div>
        </div>
      `;
      bindFacadeClick(card, vid);
      return card;
    };

    const wideList = DATA.videos.filter((v) => v.aspect !== '9/16');
    const shortList = DATA.videos.filter((v) => v.aspect === '9/16');

    grid.innerHTML = '';

    if (wideList.length > 0) {
      const tier = document.createElement('div');
      tier.className = 'videos-tier';
      tier.innerHTML = `<div class="videos-tier-label">${t('videosTierWide')}</div><div class="videos-wide-grid"></div>`;
      const wideWrap = tier.querySelector('.videos-wide-grid');
      wideList.forEach((v) => wideWrap.appendChild(createCard(v)));
      grid.appendChild(tier);
    }

    if (shortList.length > 0) {
      const tier = document.createElement('div');
      tier.className = 'videos-tier';
      tier.innerHTML = `<div class="videos-tier-label">${t('videosTierShorts')}</div><div class="videos-shorts-grid"></div>`;
      const shortWrap = tier.querySelector('.videos-shorts-grid');
      shortList.forEach((v) => shortWrap.appendChild(createCard(v)));
      grid.appendChild(tier);
    }
  }

  function renderExperiences() {
    const wrap = document.getElementById('expListWrap');
    const openSet = new Set();
    wrap.querySelectorAll('.exp-row.open').forEach((el) => {
      if (el.dataset.idx !== undefined) openSet.add(Number(el.dataset.idx));
    });
    if (openSet.size === 0) openSet.add(0);

    wrap.innerHTML = '';
    DATA.experiences.forEach((exp, idx) => {
      const d = exp[lang];
      const isOpen = openSet.has(idx);
      const row = document.createElement('article');
      row.className = 'exp-row' + (isOpen ? ' open' : '');
      row.dataset.idx = idx;
      row.innerHTML = `
        <button type="button" class="exp-trigger" aria-expanded="${isOpen}">
          <span class="exp-role">${d.role}</span>
          <span class="exp-company">${d.company}</span>
          <span class="exp-duration">${d.duration}</span>
          <span class="exp-plus" aria-hidden="true">+</span>
        </button>
        <div class="exp-body">
          <div class="exp-body-inner">
            <ul class="exp-bullets">${d.bullets.map((b) => `<li>${b}</li>`).join('')}</ul>
          </div>
        </div>
      `;
      const btn = row.querySelector('.exp-trigger');
      btn.addEventListener('click', () => {
        const nowOpen = row.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(nowOpen));
        SoundEngine.playTick(nowOpen ? 520 : 380);
      });
      wrap.appendChild(row);
    });

    document.getElementById('highlightsGrid').innerHTML = DATA.highlights[lang]
      .map((item) => `<div class="highlight-item">${item}</div>`)
      .join('');
  }

  function renderServicesAndCredits() {
    document.getElementById('servicesList').innerHTML = DATA.servicesList[lang]
      .map((s, idx) => `<li><span class="service-idx">${String(idx + 1).padStart(2, '0')}</span><span>${s}</span></li>`)
      .join('');

    const c1 = t('creditsCol1Items');
    const c2 = t('creditsCol2Items');
    document.getElementById('creditsCols').innerHTML = `
      <div>
        <h4>${t('creditsCol1Title')}</h4>
        <ul>${c1.map((x) => `<li>${x}</li>`).join('')}</ul>
      </div>
      <div>
        <h4>${t('creditsCol2Title')}</h4>
        <ul>${c2.map((x) => `<li>${x}</li>`).join('')}</ul>
      </div>
    `;
  }

  function renderManifestoHighlights() {
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const leftEl = document.getElementById('manifestoLeft');
    const rightEl = document.getElementById('manifestoRight');

    if (leftEl) {
      let html = esc(t('manifestoLeft'));
      if (lang === 'en') {
        html = html
          .replace(/multi-agent AI workflows/gi, '<span class="about-hl">$&</span>')
          .replace(/design, engineering, and marketing/gi, '<span class="about-hl">$&</span>');
      } else {
        html = html
          .replace(/AI Agent/g, '<span class="about-hl">$&</span>')
          .replace(/多代理工作流/g, '<span class="about-hl">$&</span>');
      }
      leftEl.innerHTML = html;
    }

    if (rightEl) {
      let html = esc(t('manifestoRight'));
      if (lang === 'en') {
        html = html
          .replace(/9\+ years of UI\/UX craft/gi, '<span class="about-hl">$&</span>')
          .replace(/commercial quality/gi, '<span class="about-hl">$&</span>');
      } else {
        html = html
          .replace(/9\+ 年 UI\/UX 體驗/g, '<span class="about-hl">$&</span>')
          .replace(/UI\/UX 體驗底蘊/g, '<span class="about-hl">$&</span>')
          .replace(/商業級品質/g, '<span class="about-hl">$&</span>');
      }
      rightEl.innerHTML = html;
    }
  }

  function renderEeatSection() {
    const procEl = document.getElementById('processGrid');
    if (procEl && DATA.processSteps && DATA.processSteps[lang]) {
      procEl.innerHTML = DATA.processSteps[lang]
        .map((st, idx) => {
          const stroke = idx < 2 ? 'currentColor' : '#ffffff';
          return `
          <article class="eeat-step-card${idx === 3 ? ' is-active' : ''}" data-deck="${idx}">
            <div class="eeat-step-head">
              <div>
                <span class="eeat-step-num">${st.num}</span>
                <h3 class="eeat-step-title">${st.title}</h3>
              </div>
              <svg class="eeat-step-ring" viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="16" stroke="${stroke}" stroke-width="3" stroke-dasharray="68 24"/><circle cx="24" cy="24" r="9" stroke="${stroke}" stroke-width="1.4" opacity="0.55"/></svg>
            </div>
            <p class="eeat-step-desc">${st.desc}</p>
          </article>`;
        })
        .join('');

      const deckCards = Array.from(procEl.querySelectorAll('.eeat-step-card'));
      deckCards.forEach((card) => {
        const activate = () => {
          deckCards.forEach((c) => c.classList.toggle('is-active', c === card));
        };
        card.addEventListener('pointerenter', activate);
        card.addEventListener('click', () => {
          activate();
          SoundEngine.playTick(500);
        });
      });
    }

    const credEl = document.getElementById('credentialsGrid');
    if (credEl && DATA.credentials && DATA.credentials[lang]) {
      const statsMap = lang === 'en'
        ? [
            { stat: '9+ YRS', tag: 'CROSS-DOMAIN', path: 'M0,92 L65,78 L135,70 L215,48 L305,36 L400,12 L400,106 L0,106 Z', line: 'M0,92 L65,78 L135,70 L215,48 L305,36 L400,12' },
            { stat: 'CLASS C', tag: 'TECH LOGIC', path: 'M0,96 L80,82 L155,66 L245,54 L320,30 L400,16 L400,106 L0,106 Z', line: 'M0,96 L80,82 L155,66 L245,54 L320,30 L400,16' },
            { stat: '8-LEAD', tag: 'LEADERSHIP', path: 'M0,90 L70,84 L150,62 L230,44 L315,28 L400,10 L400,106 L0,106 Z', line: 'M0,90 L70,84 L150,62 L230,44 L315,28 L400,10' },
            { stat: '10K+', tag: 'SCALE IMPACT', path: 'M0,94 L75,76 L160,64 L250,40 L330,22 L400,8 L400,106 L0,106 Z', line: 'M0,94 L75,76 L160,64 L250,40 L330,22 L400,8' }
          ]
        : [
            { stat: '9+ YRS', tag: 'CROSS-DOMAIN', path: 'M0,92 L65,78 L135,70 L215,48 L305,36 L400,12 L400,106 L0,106 Z', line: 'M0,92 L65,78 L135,70 L215,48 L305,36 L400,12' },
            { stat: '丙級證照', tag: 'TECH LOGIC', path: 'M0,96 L80,82 L155,66 L245,54 L320,30 L400,16 L400,106 L0,106 Z', line: 'M0,96 L80,82 L155,66 L245,54 L320,30 L400,16' },
            { stat: '8 人組長', tag: 'LEADERSHIP', path: 'M0,90 L70,84 L150,62 L230,44 L315,28 L400,10 L400,106 L0,106 Z', line: 'M0,90 L70,84 L150,62 L230,44 L315,28 L400,10' },
            { stat: '10K+', tag: 'SCALE IMPACT', path: 'M0,94 L75,76 L160,64 L250,40 L330,22 L400,8 L400,106 L0,106 Z', line: 'M0,94 L75,76 L160,64 L250,40 L330,22 L400,8' }
          ];
      credEl.innerHTML = DATA.credentials[lang]
        .map((cr, idx) => {
          const imp = statsMap[idx] || statsMap[0];
          const gid = `impGradJs${idx}`;
          return `
          <article class="eeat-cred-item">
            <div class="impact-chart-top">
              <div class="impact-chart-header">
                <div>
                  <span class="eeat-cred-label">${cr.label}</span>
                  <strong class="eeat-cred-value">${cr.value}</strong>
                </div>
                <span class="impact-tag-badge">${imp.tag}</span>
              </div>
              <svg class="impact-chart-svg" viewBox="0 0 400 106" preserveAspectRatio="none" aria-hidden="true">
                <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ff5a1f" stop-opacity="0.92"/><stop offset="100%" stop-color="#ff5a1f" stop-opacity="0.06"/></linearGradient></defs>
                <path d="${imp.path}" fill="url(#${gid})" />
                <path d="${imp.line}" fill="none" stroke="#ff9457" stroke-width="2.4" />
              </svg>
            </div>
            <div class="impact-stat-bar">
              <span class="impact-stat-num">${imp.stat}</span>
              <span class="eeat-cred-meta">${cr.meta}</span>
            </div>
          </article>`;
        })
        .join('');
    }

    const faqEl = document.getElementById('faqList');
    if (faqEl && DATA.faqs && DATA.faqs[lang]) {
      const openIdx = new Set();
      faqEl.querySelectorAll('.faq-row.open').forEach((row) => {
        if (row.dataset.idx !== undefined) openIdx.add(Number(row.dataset.idx));
      });
      if (openIdx.size === 0) openIdx.add(0);

      faqEl.innerHTML = '';
      DATA.faqs[lang].forEach((fq, idx) => {
        const isOpen = openIdx.has(idx);
        const row = document.createElement('article');
        row.className = 'faq-row' + (isOpen ? ' open' : '');
        row.dataset.idx = idx;
        row.innerHTML = `
          <button type="button" class="faq-trigger" aria-expanded="${isOpen}">
            <span class="faq-q">${fq.q}</span>
            <span class="exp-plus" aria-hidden="true">+</span>
          </button>
          <div class="faq-body">
            <div class="faq-body-inner">
              <p class="faq-a">${fq.a}</p>
            </div>
          </div>
        `;
        const btn = row.querySelector('.faq-trigger');
        btn.addEventListener('click', () => {
          const nowOpen = row.classList.toggle('open');
          btn.setAttribute('aria-expanded', String(nowOpen));
          SoundEngine.playTick(nowOpen ? 540 : 380);
        });
        faqEl.appendChild(row);
      });
    }
  }

  /* Portrait image fallback if local portrait.webp not yet present */
  const portraitImg = document.getElementById('portraitImg');
  if (portraitImg) {
    portraitImg.addEventListener('error', () => {
      portraitImg.style.display = 'none';
      const holder = document.getElementById('introPortrait');
      holder.insertAdjacentHTML('afterbegin', `
        <div class="case-fallback" style="--fb-a:rgba(255,179,102,0.22);--fb-b:rgba(158,93,223,0.22);padding:18px;">
          <span class="case-fallback-num">PORTRAIT</span>
          <div class="case-fallback-title" style="font-size:20px;">林孝誠<br />Jerry Lin</div>
          <span class="case-fallback-note">assets/portrait.webp</span>
        </div>
      `);
    }, { once: true });
  }

  /* ========================================================================
     8. FLOATING HASH DRAWER (#companies / #skills / #highlights)
     ======================================================================== */
  const floatingDrawer = document.getElementById('floatingDrawer');
  const floatingTitle = document.getElementById('floatingTitle');
  const floatingContent = document.getElementById('floatingContent');

  function openFloatingDrawer(key) {
    if (activeDrawerKey === key && floatingDrawer.classList.contains('open')) {
      closeFloatingDrawer();
      return;
    }
    activeDrawerKey = key;
    SoundEngine.playChime(587.33, 0.14);

    if (key === 'companies') {
      floatingTitle.textContent = lang === 'zh' ? '合作經歷 · 6 間指標團隊' : 'ORGANIZATIONS · 6 TEAMS';
      floatingContent.innerHTML = `<div class="floating-chips">${DATA.experiences.map((e) => `<span class="floating-chip">${e[lang].shortName} · ${e[lang].duration}</span>`).join('')}</div>`;
      history.replaceState(null, '', '#companies');
    } else if (key === 'skills') {
      floatingTitle.textContent = lang === 'zh' ? '核心專長 · 22 項跨領域技能' : 'CORE CAPABILITIES · 22 SKILLS';
      const allSkills = DATA.capabilities.flatMap((c) => c[lang].items);
      floatingContent.innerHTML = `<div class="floating-chips">${allSkills.map((s) => `<span class="floating-chip">${s}</span>`).join('')}</div>`;
      history.replaceState(null, '', '#skills');
    } else if (key === 'highlights') {
      floatingTitle.textContent = lang === 'zh' ? '關鍵實戰數據與里程碑' : 'KEY METRICS & MILESTONES';
      floatingContent.innerHTML = `
        <div class="floating-metric-grid">
          ${DATA.metrics.map((m) => `
            <div class="floating-metric-box">
              <div class="floating-metric-val">${m.num}<span>${m.unit}</span></div>
              <div class="floating-metric-desc">${m[lang]}</div>
            </div>
          `).join('')}
        </div>
      `;
      history.replaceState(null, '', '#highlights');
    }

    floatingDrawer.classList.add('open');
    floatingDrawer.setAttribute('aria-hidden', 'false');
  }

  function closeFloatingDrawer() {
    activeDrawerKey = null;
    floatingDrawer.classList.remove('open');
    floatingDrawer.setAttribute('aria-hidden', 'true');
  }

  document.getElementById('floatingCloseBtn').addEventListener('click', closeFloatingDrawer);

  /* ========================================================================
     9. CASE OVERLAY MODAL (MULTI-IMAGE CAROUSEL + SCROLL-TO-CLOSE)
     ======================================================================== */
  const caseOverlay = document.getElementById('caseOverlay');
  const caseOverlayPanel = document.getElementById('caseOverlayPanel');
  const carouselTrack = document.getElementById('carouselTrack');
  const carouselThumbs = document.getElementById('carouselThumbs');
  const carouselPrev = document.getElementById('carouselPrev');
  const carouselNext = document.getElementById('carouselNext');
  const carouselCounter = document.getElementById('carouselCounter');
  const scrollCloseDisc = document.getElementById('scrollCloseDisc');
  let bottomPull = 0;

  function goToSlide(idx) {
    const imgs = DATA.works[activeWorkIdx].images;
    activeSlideIdx = Math.max(0, Math.min(idx, imgs.length - 1));
    carouselTrack.scrollTo({ left: activeSlideIdx * carouselTrack.clientWidth, behavior: 'smooth' });
    updateCarouselUI();
  }

  function updateCarouselUI() {
    const total = DATA.works[activeWorkIdx].images.length;
    carouselCounter.textContent = `${activeSlideIdx + 1} / ${total}`;
    carouselPrev.classList.toggle('hidden', total <= 1 || activeSlideIdx === 0);
    carouselNext.classList.toggle('hidden', total <= 1 || activeSlideIdx >= total - 1);
    carouselThumbs.querySelectorAll('.thumb-btn').forEach((th, i) => {
      th.classList.toggle('active', i === activeSlideIdx);
    });
  }

  function populateCaseOverlay(idx, slideIdx) {
    activeWorkIdx = (idx + DATA.works.length) % DATA.works.length;
    const work = DATA.works[activeWorkIdx];
    const d = work[lang];

    const numStr = String(activeWorkIdx + 1).padStart(2, '0');
    document.getElementById('caseOverlayClient').textContent = `${numStr} · ${d.client} · ${d.catLabel}`;
    document.getElementById('caseOverlayTitle').textContent = d.title;
    document.getElementById('caseOverlayLead').textContent = d.summary;
    document.getElementById('caseChallenge').textContent = d.challenge;
    document.getElementById('caseSolution').textContent = d.solution;
    document.getElementById('caseImpact').textContent = d.impact;
    document.getElementById('caseDeliverables').innerHTML = d.deliverables.map((x) => `<li>${x}</li>`).join('');

    carouselTrack.innerHTML = work.images.map(
      (src, i) => `<div class="carousel-slide"><img src="${src}" alt="${d.title} #${i + 1}" /></div>`
    ).join('');

    carouselTrack.querySelectorAll('img').forEach((img, i) => {
      img.addEventListener('error', () => {
        img.style.display = 'none';
        img.parentElement.insertAdjacentHTML('afterbegin', createFallbackMarkup(work, activeWorkIdx));
      }, { once: true });
    });

    carouselThumbs.innerHTML = work.images.length > 1
      ? work.images.map((src, i) => `<button type="button" class="thumb-btn ${i === 0 ? 'active' : ''}" data-slide="${i}" aria-label="Slide ${i + 1}"><img src="${src}" alt="" /></button>`).join('')
      : '';

    carouselThumbs.querySelectorAll('.thumb-btn').forEach((btn) => {
      btn.addEventListener('click', () => goToSlide(Number(btn.dataset.slide)));
    });

    activeSlideIdx = slideIdx || 0;
    bottomPull = 0;
    scrollCloseDisc.style.setProperty('--pull', '0');
    caseOverlayPanel.scrollTop = 0;

    requestAnimationFrame(() => {
      carouselTrack.scrollLeft = activeSlideIdx * carouselTrack.clientWidth;
      updateCarouselUI();
    });
  }

  function openCaseOverlay(idx) {
    closeFloatingDrawer();
    populateCaseOverlay(idx, 0);
    caseOverlay.classList.add('open');
    caseOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    SoundEngine.playChime(440, 0.18);
  }

  function closeCaseOverlay() {
    caseOverlay.classList.remove('open');
    caseOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    SoundEngine.playTick(320);
  }

  // Orchestrated-style bottom overscroll pull-to-close inside CaseOverlay
  caseOverlayPanel.addEventListener('wheel', (e) => {
    const atBottom = caseOverlayPanel.scrollTop + caseOverlayPanel.clientHeight >= caseOverlayPanel.scrollHeight - 6;
    if (atBottom && e.deltaY > 0) {
      bottomPull = Math.min(1, bottomPull + e.deltaY / 420);
      scrollCloseDisc.style.setProperty('--pull', bottomPull.toFixed(3));
      if (bottomPull >= 1) closeCaseOverlay();
    } else if (bottomPull > 0) {
      bottomPull = Math.max(0, bottomPull - 0.12);
      scrollCloseDisc.style.setProperty('--pull', bottomPull.toFixed(3));
    }
  }, { passive: true });

  carouselTrack.addEventListener('scroll', () => {
    if (!carouselTrack.clientWidth) return;
    const idx = Math.round(carouselTrack.scrollLeft / carouselTrack.clientWidth);
    if (idx !== activeSlideIdx) {
      activeSlideIdx = idx;
      updateCarouselUI();
    }
  }, { passive: true });

  carouselPrev.addEventListener('click', () => goToSlide(activeSlideIdx - 1));
  carouselNext.addEventListener('click', () => goToSlide(activeSlideIdx + 1));
  document.getElementById('prevCaseBtn').addEventListener('click', () => populateCaseOverlay(activeWorkIdx - 1, 0));
  document.getElementById('nextCaseBtn').addEventListener('click', () => populateCaseOverlay(activeWorkIdx + 1, 0));
  document.getElementById('closeCaseBtn').addEventListener('click', closeCaseOverlay);
  scrollCloseDisc.addEventListener('click', closeCaseOverlay);
  caseOverlay.addEventListener('click', (e) => { if (e.target === caseOverlay) closeCaseOverlay(); });

  /* ========================================================================
     10. CREDITS DIALOG, FILTERS, LANGUAGE & SCROLL CHOREOGRAPHY
     ======================================================================== */
  const creditsModal = document.getElementById('creditsModal');
  function openCredits() {
    creditsModal.classList.add('open');
    creditsModal.setAttribute('aria-hidden', 'false');
    SoundEngine.playChime(523.25, 0.14);
  }
  function closeCredits() {
    creditsModal.classList.remove('open');
    creditsModal.setAttribute('aria-hidden', 'true');
  }

  document.getElementById('openCreditsBtn').addEventListener('click', openCredits);
  document.getElementById('footerCreditsBtn').addEventListener('click', openCredits);
  document.getElementById('closeCreditsBtn').addEventListener('click', closeCredits);
  creditsModal.addEventListener('click', (e) => { if (e.target === creditsModal) closeCredits(); });

  // Mobile Glassmorphic Drawer Toggle (<= 960px)
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  function closeMobileDrawer() {
    if (!mobileDrawer || !mobileMenuBtn) return;
    mobileDrawer.classList.remove('open');
    mobileDrawer.setAttribute('aria-hidden', 'true');
    mobileMenuBtn.setAttribute('aria-expanded', 'false');
  }
  if (mobileMenuBtn && mobileDrawer) {
    mobileMenuBtn.addEventListener('click', () => {
      const willOpen = !mobileDrawer.classList.contains('open');
      mobileDrawer.classList.toggle('open', willOpen);
      mobileDrawer.setAttribute('aria-hidden', String(!willOpen));
      mobileMenuBtn.setAttribute('aria-expanded', String(willOpen));
      SoundEngine.playTick(willOpen ? 540 : 400);
    });
    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMobileDrawer);
    });
    const mobCredits = document.getElementById('mobileCreditsBtn');
    if (mobCredits) {
      mobCredits.addEventListener('click', () => {
        closeMobileDrawer();
        openCredits();
      });
    }
    const mobContact = document.getElementById('mobileContactBtn');
    if (mobContact) {
      mobContact.addEventListener('click', () => {
        closeMobileDrawer();
        copyEmail();
      });
    }
    document.addEventListener('click', (e) => {
      if (mobileDrawer.classList.contains('open') && !mobileDrawer.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
        closeMobileDrawer();
      }
    });
  }

  document.getElementById('headerAvailPill').addEventListener('click', copyEmail);
  document.getElementById('copyEmailGiant').addEventListener('click', copyEmail);
  document.getElementById('copyEmailPill').addEventListener('click', copyEmail);

  document.querySelectorAll('#filterBar button').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter;
      document.querySelectorAll('#filterBar button').forEach((b) => b.classList.toggle('active', b === btn));
      SoundEngine.playTick(500);
      renderCasesGrid();
    });
  });

  document.getElementById('langToggle').addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    try { localStorage.setItem('jerry_orchestrated_lang', lang); } catch (e) {}
    SoundEngine.playTick(620);
    applyLanguage();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (caseOverlay.classList.contains('open')) closeCaseOverlay();
      if (creditsModal.classList.contains('open')) closeCredits();
      if (floatingDrawer.classList.contains('open')) closeFloatingDrawer();
    } else if (caseOverlay.classList.contains('open')) {
      if (e.key === 'ArrowLeft') goToSlide(activeSlideIdx - 1);
      if (e.key === 'ArrowRight') goToSlide(activeSlideIdx + 1);
    }
  });

  // Smooth anchor scrolling
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const target = document.querySelector(anchor.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Header scroll state
  const siteHeader = document.getElementById('siteHeader');
  const scrollIndicator = document.getElementById('scrollIndicator');
  function onScroll() {
    const y = window.scrollY || 0;
    siteHeader.classList.toggle('scrolled', y > window.innerHeight * 0.32);
    if (scrollIndicator) scrollIndicator.classList.toggle('hidden', y > 80);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Reveal Observer
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14 });

  document.querySelectorAll('.split-reveal').forEach((el) => revealObs.observe(el));

  function applyLanguage() {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant';
    document.getElementById('langToggle').textContent = lang === 'zh' ? 'EN' : '中';

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (DATA.i18n[lang][key] !== undefined) {
        el.textContent = DATA.i18n[lang][key];
      }
    });

    SoundEngine.updateUI();
    renderAboutSplitText();
    renderManifestoHighlights();
    renderLenses();
    renderCollaborations();
    renderCasesGrid();
    renderVideos();
    renderExperiences();
    renderEeatSection();
    renderServicesAndCredits();

    if (caseOverlay.classList.contains('open')) {
      populateCaseOverlay(activeWorkIdx, activeSlideIdx);
    }
    if (activeDrawerKey && floatingDrawer.classList.contains('open')) {
      const prev = activeDrawerKey;
      activeDrawerKey = null;
      openFloatingDrawer(prev);
    }
  }

  // Boot everything
  if (typeof window.initOrchestratedWebGL === 'function') {
    window.initOrchestratedWebGL();
  }
  bindInteractiveSurfaces(document);
  applyLanguage();
})();
