(function () {
  'use strict';

  /**
   * Clean, Non-Invasive Christmas Snowfall & Little Trees Layer
   * - Preserves 100% of existing website colors, layout, forms, and behavior.
   * - Runs across all pages (index, blog, privacy-policy, terms, 404, instagram).
   */

  function isDarkPage() {
    const path = (window.location.pathname || '').toLowerCase();
    return path.includes('404') || path.includes('instagram');
  }

  class CleanSnowfallEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: true });
      this.flakes = [];
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.rafId = null;
      this.running = false;
      this.windTarget = 0;
      this.windCurrent = 0;
      this.lastTime = 0;
      this.dark = isDarkPage();

      this.resize = this.resize.bind(this);
      this.tick = this.tick.bind(this);
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      const targetCount = this.width <= 768 ? 38 : 72;
      this.syncFlakeCount(targetCount);
    }

    createFlake(randomY = false) {
      const isCrystal = Math.random() < 0.36;
      const radius = isCrystal ? 4.2 + Math.random() * 3.2 : 2.0 + Math.random() * 2.8;
      return {
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : -16 - Math.random() * 40,
        r: radius,
        isCrystal,
        speedY: 22 + Math.random() * 28,
        swayAmp: 0.4 + Math.random() * 0.75,
        swayFreq: 0.55 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.7,
        alpha: isCrystal ? 0.65 + Math.random() * 0.25 : 0.6 + Math.random() * 0.3
      };
    }

    syncFlakeCount(targetCount) {
      while (this.flakes.length < targetCount) {
        this.flakes.push(this.createFlake(true));
      }
      if (this.flakes.length > targetCount) {
        this.flakes.length = targetCount;
      }
    }

    setWindFromPointer(clientX) {
      const normalized = (clientX / Math.max(1, this.width)) * 2 - 1;
      this.windTarget = normalized * 14;
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.canvas.style.display = 'block';
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this.tick);
    }

    stop() {
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.ctx.clearRect(0, 0, this.width, this.height);
      this.canvas.style.display = 'none';
    }

    drawCrystal(ctx, f) {
      const r = f.r;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.globalAlpha = f.alpha;
      ctx.lineCap = 'round';

      // Crisp ice-blue tone on light pages, luminous snow-white on dark pages
      ctx.strokeStyle = this.dark ? '#e0f2fe' : '#38bdf8';
      ctx.lineWidth = this.dark ? 1.5 : 1.7;

      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate((Math.PI / 3) * i);
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.stroke();

        // Tiny crystal branches
        const b = r * 0.55;
        const d = r * 0.28;
        ctx.beginPath();
        ctx.moveTo(b, 0);
        ctx.lineTo(b + d, d);
        ctx.moveTo(b, 0);
        ctx.lineTo(b + d, -d);
        ctx.moveTo(-b, 0);
        ctx.lineTo(-b - d, d);
        ctx.moveTo(-b, 0);
        ctx.lineTo(-b - d, -d);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawSoftFlake(ctx, f) {
      ctx.save();
      ctx.globalAlpha = f.alpha;
      // Soft icy blue halo + bright snow core so snowflakes show cleanly over white backgrounds
      ctx.fillStyle = this.dark ? 'rgba(224, 242, 254, 0.35)' : 'rgba(56, 189, 248, 0.32)';
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 1.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    tick(now) {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;

      this.windCurrent += (this.windTarget - this.windCurrent) * 0.04;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      for (let i = 0; i < this.flakes.length; i++) {
        const f = this.flakes[i];
        f.y += f.speedY * dt;
        f.x += (Math.sin(now * 0.001 * f.swayFreq + f.phase) * f.swayAmp * 16 + this.windCurrent) * dt;
        f.rot += f.rotSpeed * dt;

        if (f.y > this.height + 16) {
          this.flakes[i] = this.createFlake(false);
          continue;
        }
        if (f.x > this.width + 16) f.x = -12;
        if (f.x < -16) f.x = this.width + 12;

        if (f.isCrystal) {
          this.drawCrystal(ctx, f);
        } else {
          this.drawSoftFlake(ctx, f);
        }
      }

      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  function injectScopingStyles() {
    if (document.getElementById('glm-xmas-minimal-styles')) return;
    const style = document.createElement('style');
    style.id = 'glm-xmas-minimal-styles';
    style.textContent = `
      #glm-snow-canvas {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        pointer-events: none;
        z-index: 9990;
      }

      #glm-little-trees-corner {
        position: fixed;
        bottom: 12px;
        left: 16px;
        width: 78px;
        height: 78px;
        pointer-events: none;
        z-index: 9988;
        opacity: 0.94;
        filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.12));
      }

      #glm-little-trees-footer-right {
        position: absolute;
        bottom: 14px;
        right: 92px;
        width: 64px;
        height: 64px;
        pointer-events: none;
        z-index: 3;
        opacity: 0.9;
      }

      .glm-little-santa-banner {
        position: fixed;
        top: 14px;
        left: -140px;
        width: 118px;
        height: 36px;
        pointer-events: none;
        z-index: 9989;
        opacity: 0.78;
        animation: glmLittleSantaFly 28s linear infinite;
      }

      @keyframes glmLittleSantaFly {
        0%   { transform: translateX(0) translateY(4px); opacity: 0; }
        6%   { opacity: 0.82; }
        94%  { opacity: 0.82; }
        100% { transform: translateX(calc(100vw + 220px)) translateY(-6px); opacity: 0; }
      }

      @media (max-width: 768px) {
        #glm-little-trees-corner {
          width: 54px;
          height: 54px;
          bottom: 10px;
          left: 10px;
        }
        #glm-little-trees-footer-right {
          display: none;
        }
        .glm-little-santa-banner {
          width: 88px;
          height: 28px;
          top: 8px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        #glm-snow-canvas,
        .glm-little-santa-banner {
          display: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function createLittleTreesSVG() {
    return `
      <svg viewBox="0 0 96 96" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- Soft Snow Mound -->
        <ellipse cx="48" cy="86" rx="40" ry="7" fill="#e0f2fe" stroke="#bae6fd" stroke-width="1"/>
        <!-- Small Second Tree -->
        <rect x="64" y="74" width="6" height="10" rx="1" fill="#6b4226"/>
        <path d="M67 36 L54 55 L60 55 L50 70 L60 70 L48 80 L86 80 L74 70 L84 70 L74 55 L80 55 Z" fill="#15803d"/>
        <path d="M67 36 L60 47 Q67 50 74 47 Z" fill="#ffffff" opacity="0.88"/>
        <circle cx="64" cy="61" r="2.2" fill="#fbbf24"/>
        <circle cx="72" cy="70" r="2.2" fill="#e20001"/>
        <!-- Main Little Tree -->
        <rect x="31" y="72" width="8" height="12" rx="1.5" fill="#5c361d"/>
        <path d="M35 16 L20 38 L27 38 L14 58 L23 58 L10 76 L60 76 L47 58 L56 58 L43 38 L50 38 Z" fill="#166534"/>
        <path d="M35 16 L26 29 Q35 33 44 29 Z" fill="#ffffff" opacity="0.92"/>
        <path d="M24 39 Q35 44 46 39 L48 43 Q35 48 22 43 Z" fill="#e0f2fe" opacity="0.72"/>
        <!-- Star -->
        <path d="M35 6 L37 11.2 L42.5 11.6 L38.2 15 L39.6 20.4 L35 17.4 L30.4 20.4 L31.8 15 L27.5 11.6 L33 11.2 Z" fill="#fbbf24" stroke="#d97706" stroke-width="0.6"/>
        <!-- Ornaments -->
        <circle cx="30" cy="46" r="2.6" fill="#e20001"/>
        <circle cx="40" cy="52" r="2.5" fill="#fbbf24"/>
        <circle cx="25" cy="64" r="2.6" fill="#fbbf24"/>
        <circle cx="37" cy="67" r="2.8" fill="#e20001"/>
        <circle cx="47" cy="65" r="2.4" fill="#38bdf8"/>
        <!-- Tiny Gift Box -->
        <rect x="46" y="76" width="11" height="9" rx="1.5" fill="#e20001"/>
        <rect x="50.5" y="76" width="2" height="9" fill="#fbbf24"/>
        <rect x="46" y="79.5" width="11" height="2" fill="#fbbf24"/>
      </svg>
    `;
  }

  function createLittleSantaSVG(dark) {
    const reindeer = dark ? '#fde68a' : '#92400e';
    const sleigh = dark ? '#fbbf24' : '#b91c1c';
    const trim = dark ? '#fef08a' : '#d97706';
    return `
      <svg viewBox="0 0 180 54" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M52 31 C74 28, 96 25, 138 20" stroke="${trim}" stroke-width="1.2" stroke-dasharray="2 2" opacity="0.8"/>
        <!-- Sleigh & Santa -->
        <path d="M12 42 C20 46, 44 46, 55 41 C59 39, 61 36, 59 34 C57 37, 54 39, 50 39 L16 39 C13 39, 10 37, 10 34 C8 38, 9 41, 12 42 Z" fill="${trim}"/>
        <path d="M14 26 C14 33, 19 37, 29 37 L46 37 C52 37, 56 32, 56 27 L45 29 C38 30, 32 30, 27 26 C22 22, 17 22, 14 26 Z" fill="${sleigh}"/>
        <circle cx="38" cy="19" r="3.6" fill="#fde68a"/>
        <path d="M33 23 C33 21, 43 21, 44 29 L32 29 Z" fill="#e20001"/>
        <path d="M35 16 C37 11, 42 11, 44 15 Z" fill="#e20001"/>
        <circle cx="44.5" cy="15" r="1.4" fill="#ffffff"/>
        <!-- Two Little Reindeer -->
        <path d="M90 25 C94 24, 99 24, 103 23 L107 16 C108 14, 110 15, 111 17 L108 22 C109 25, 107 29, 103 29 L100 35 L98 35 L100 29 L93 29 L89 35 L87 34 L90 28 L86 24 Z" fill="${reindeer}"/>
        <path d="M108 15 L110 10 M109 12 L112 11" stroke="${reindeer}" stroke-width="1.1" stroke-linecap="round"/>
        <path d="M128 22 C132 21, 137 21, 141 20 L145 13 C146 11, 148 12, 149 14 L146 19 C147 22, 145 26, 141 26 L138 32 L136 32 L138 26 L131 26 L127 32 L125 31 L128 25 L124 21 Z" fill="${reindeer}"/>
        <path d="M146 12 L148 7 M147 9 L150 8" stroke="${reindeer}" stroke-width="1.1" stroke-linecap="round"/>
        <circle cx="150" cy="14.5" r="1.7" fill="#ff2a2a"/>
      </svg>
    `;
  }

  class CleanChristmasLayer {
    constructor() {
      this.abortController = new AbortController();
      this.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.snowEngine = null;
      this.observer = null;
    }

    init() {
      injectScopingStyles();
      this.mountSnowCanvas();
      this.mountLittleTrees();
      this.mountLittleSanta();
      this.mountFooterLittleTree();
      this.bindEvents();
    }

    mountSnowCanvas() {
      if (document.getElementById('glm-snow-canvas')) return;
      const canvas = document.createElement('canvas');
      canvas.id = 'glm-snow-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);

      this.snowEngine = new CleanSnowfallEngine(canvas);
      this.snowEngine.resize();
      if (!this.motionQuery.matches) {
        this.snowEngine.start();
      } else {
        this.snowEngine.stop();
      }
    }

    mountLittleTrees() {
      if (document.getElementById('glm-little-trees-corner')) return;
      const box = document.createElement('div');
      box.id = 'glm-little-trees-corner';
      box.setAttribute('aria-hidden', 'true');
      box.innerHTML = createLittleTreesSVG();
      document.body.appendChild(box);
    }

    mountLittleSanta() {
      if (document.querySelector('.glm-little-santa-banner')) return;
      const santa = document.createElement('div');
      santa.className = 'glm-little-santa-banner';
      santa.setAttribute('aria-hidden', 'true');
      santa.innerHTML = createLittleSantaSVG(isDarkPage());
      document.body.appendChild(santa);
    }

    mountFooterLittleTree() {
      const tryAttach = () => {
        const footer = document.querySelector('footer.glb-footer') || document.querySelector('footer');
        if (!footer) return false;
        if (document.getElementById('glm-little-trees-footer-right')) return true;

        const box = document.createElement('div');
        box.id = 'glm-little-trees-footer-right';
        box.setAttribute('aria-hidden', 'true');
        box.innerHTML = createLittleTreesSVG();
        footer.appendChild(box);
        return true;
      };

      if (tryAttach()) return;
      this.observer = new MutationObserver(() => {
        if (tryAttach() && this.observer) {
          this.observer.disconnect();
          this.observer = null;
        }
      });
      this.observer.observe(document.body, { childList: true, subtree: true });
    }

    bindEvents() {
      const { signal } = this.abortController;

      let resizeTimer = null;
      window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          if (this.snowEngine) this.snowEngine.resize();
        }, 120);
      }, { signal, passive: true });

      window.addEventListener('pointermove', (e) => {
        if (this.snowEngine && !this.motionQuery.matches) {
          this.snowEngine.setWindFromPointer(e.clientX);
        }
      }, { signal, passive: true });

      document.addEventListener('visibilitychange', () => {
        if (!this.snowEngine) return;
        if (document.hidden || this.motionQuery.matches) {
          this.snowEngine.stop();
        } else {
          this.snowEngine.start();
        }
      }, { signal });

      const onMotionChange = (e) => {
        if (!this.snowEngine) return;
        if (e.matches) this.snowEngine.stop();
        else this.snowEngine.start();
      };

      if (this.motionQuery.addEventListener) {
        this.motionQuery.addEventListener('change', onMotionChange, { signal });
      }
    }

    destroy() {
      this.abortController.abort();
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }
      if (this.snowEngine) this.snowEngine.stop();
    }
  }

  function boot() {
    if (window.__glmChristmasTheme) return;
    const layer = new CleanChristmasLayer();
    layer.init();
    window.__glmChristmasTheme = layer;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
