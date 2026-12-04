/**
 * FestiveEffects — Canvas Snowfall, Golden Embers, Confetti & Interactive Fireworks
 */
(function (global) {
  'use strict';

  const THEME_SPARK_COLORS = {
    'royal-crimson': ['#ffd97d', '#ff5978', '#fff4cc', '#46d89f', '#ffb347'],
    'winter-aurora': ['#9beeff', '#ffffff', '#63a4ff', '#d6b6ff', '#ffd97d'],
    'midnight-gala': ['#ffe699', '#f5b841', '#ffffff', '#ff9ec7', '#b8e8ff'],
    'nordic-pine': ['#ffd97d', '#ff6374', '#6ee7b7', '#fff8e1', '#fbbf24']
  };

  class FestiveEffectsEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = 0;
      this.height = 0;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.snowEnabled = true;
      this.fireworksEnabled = true;
      this.theme = 'royal-crimson';
      this.pointerX = 0;
      this.autoShowActive = false;
      this.autoShowCooldown = 0;

      this.flakes = [];
      this.embers = [];
      this.rockets = [];
      this.sparks = [];
      this.confetti = [];

      this.lastTime = 0;
      this.rafId = null;

      this.resize();
      this.seedParticles();
      this.bindEvents();
      this.start();
    }

    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    seedParticles() {
      const snowCount = Math.min(95, Math.max(45, Math.floor(this.width / 15)));
      this.flakes = Array.from({ length: snowCount }, () => this.makeFlake(true));
      this.embers = Array.from({ length: 24 }, () => this.makeEmber(true));
    }

    makeFlake(randomY = false) {
      const depth = Math.random(); // 0 = far, 1 = near
      return {
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : -12,
        r: 1.1 + depth * 3.1,
        vy: 18 + depth * 44,
        vx: (Math.random() - 0.5) * 14,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.25 + depth * 0.55,
        depth
      };
    }

    makeEmber(randomY = false) {
      return {
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : this.height + 10,
        r: 1 + Math.random() * 2.2,
        vy: -(12 + Math.random() * 22),
        phase: Math.random() * Math.PI * 2,
        alpha: 0.2 + Math.random() * 0.45
      };
    }

    bindEvents() {
      window.addEventListener('resize', () => {
        this.resize();
        this.seedParticles();
      });

      window.addEventListener('pointermove', (e) => {
        if (this.width > 0) {
          this.pointerX = (e.clientX / this.width - 0.5) * 2;
        }
      });

      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.fireworksEnabled) return;
        this.launchFirework(e.clientX, e.clientY, true);
      });
    }

    setOptions({ snow, fireworks, theme, autoShow }) {
      if (typeof snow === 'boolean') this.snowEnabled = snow;
      if (typeof fireworks === 'boolean') this.fireworksEnabled = fireworks;
      if (theme) this.theme = theme;
      if (typeof autoShow === 'boolean') this.autoShowActive = autoShow;
    }

    launchFirework(targetX, targetY, withSound = false) {
      if (!this.fireworksEnabled) return;
      const tx = targetX ?? (this.width * (0.16 + Math.random() * 0.68));
      const ty = targetY ?? (this.height * (0.14 + Math.random() * 0.34));
      const startX = tx + (Math.random() - 0.5) * 80;
      const startY = this.height + 10;
      const colors = THEME_SPARK_COLORS[this.theme] || THEME_SPARK_COLORS['royal-crimson'];
      const color = colors[Math.floor(Math.random() * colors.length)];

      this.rockets.push({
        x: startX,
        y: startY,
        tx,
        ty,
        color,
        progress: 0,
        duration: 0.48 + Math.random() * 0.22,
        withSound
      });
    }

    launchSalvo(count = 5) {
      if (!this.fireworksEnabled) return;
      for (let i = 0; i < count; i++) {
        setTimeout(() => {
          this.launchFirework(
            this.width * (0.14 + Math.random() * 0.72),
            this.height * (0.15 + Math.random() * 0.32),
            i === 0
          );
        }, i * 240);
      }
    }

    explodeRocket(x, y, baseColor, withSound) {
      if (withSound && global.FestiveAudio) {
        global.FestiveAudio.playFireworkPop();
      }
      const colors = THEME_SPARK_COLORS[this.theme] || THEME_SPARK_COLORS['royal-crimson'];
      const secondary = colors[Math.floor(Math.random() * colors.length)];
      const count = 46;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const speed = 70 + Math.random() * 190;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.9 + Math.random() * 0.65,
          maxLife: 1.55,
          color: i % 3 === 0 ? secondary : baseColor,
          size: 1.6 + Math.random() * 2.2
        });
      }
    }

    burstConfetti(cx = this.width / 2, cy = this.height / 2) {
      const colors = THEME_SPARK_COLORS[this.theme] || THEME_SPARK_COLORS['royal-crimson'];
      for (let i = 0; i < 64; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
        const speed = 140 + Math.random() * 280;
        this.confetti.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          w: 6 + Math.random() * 6,
          h: 4 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 10,
          color: colors[i % colors.length],
          life: 1.9 + Math.random() * 0.9
        });
      }
    }

    start() {
      const loop = (ts) => {
        if (!this.lastTime) this.lastTime = ts;
        const dt = Math.min(0.05, (ts - this.lastTime) / 1000);
        this.lastTime = ts;
        this.updateAndDraw(dt, ts / 1000);
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    updateAndDraw(dt, nowSec) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      // Gentle auto-fireworks in Greeting mode
      if (this.autoShowActive && this.fireworksEnabled) {
        this.autoShowCooldown -= dt;
        if (this.autoShowCooldown <= 0) {
          this.launchFirework(undefined, undefined, false);
          this.autoShowCooldown = 2.6 + Math.random() * 2.8;
        }
      }

      // 1. Floating warm embers
      for (let i = 0; i < this.embers.length; i++) {
        const e = this.embers[i];
        e.y += e.vy * dt;
        e.x += Math.sin(nowSec * 1.4 + e.phase) * 12 * dt;
        if (e.y < -12) {
          this.embers[i] = this.makeEmber(false);
        }
        ctx.fillStyle = `rgba(255, 224, 148, ${e.alpha * (0.65 + 0.35 * Math.sin(nowSec * 3 + e.phase))})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. 3D Parallax Snowfall
      if (this.snowEnabled) {
        for (let i = 0; i < this.flakes.length; i++) {
          const f = this.flakes[i];
          f.y += f.vy * dt;
          f.x += (f.vx + Math.sin(nowSec * 1.2 + f.phase) * 14 + this.pointerX * 22 * f.depth) * dt;
          if (f.y > this.height + 12) {
            this.flakes[i] = this.makeFlake(false);
          } else if (f.x < -15) {
            f.x = this.width + 12;
          } else if (f.x > this.width + 15) {
            f.x = -12;
          }

          ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Firework Rockets
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const rk = this.rockets[i];
        rk.progress += dt / rk.duration;
        const ease = 1 - Math.pow(1 - Math.min(1, rk.progress), 2);
        const startX = rk.x;
        const cx = startX + (rk.tx - startX) * ease;
        const cy = this.height + (rk.ty - this.height) * ease;

        ctx.fillStyle = rk.color;
        ctx.beginPath();
        ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
        ctx.fill();

        if (rk.progress >= 1) {
          this.explodeRocket(rk.tx, rk.ty, rk.color, rk.withSound);
          this.rockets.splice(i, 1);
        }
      }

      // 4. Firework Sparks
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.life -= dt;
        if (sp.life <= 0) {
          this.sparks.splice(i, 1);
          continue;
        }
        sp.vx *= 0.975;
        sp.vy = sp.vy * 0.975 + 95 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;

        const alpha = Math.max(0, Math.min(1, sp.life / 0.9));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 5. Confetti
      for (let i = this.confetti.length - 1; i >= 0; i--) {
        const cf = this.confetti[i];
        cf.life -= dt;
        if (cf.life <= 0) {
          this.confetti.splice(i, 1);
          continue;
        }
        cf.vx *= 0.985;
        cf.vy += 260 * dt;
        cf.x += cf.vx * dt;
        cf.y += cf.vy * dt;
        cf.rot += cf.vrot * dt;

        ctx.save();
        ctx.globalAlpha = Math.min(1, cf.life);
        ctx.translate(cf.x, cf.y);
        ctx.rotate(cf.rot);
        ctx.fillStyle = cf.color;
        ctx.fillRect(-cf.w / 2, -cf.h / 2, cf.w, cf.h);
        ctx.restore();
      }
    }
  }

  function buildFairyLights(container, theme) {
    if (!container) return;
    const colors = THEME_SPARK_COLORS[theme] || THEME_SPARK_COLORS['royal-crimson'];
    const count = Math.min(28, Math.max(14, Math.floor(window.innerWidth / 52)));
    container.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const bulb = document.createElement('span');
      bulb.className = 'fairy-bulb';
      const color = colors[i % colors.length];
      bulb.style.background = color;
      bulb.style.boxShadow = `0 0 12px ${color}`;
      bulb.style.animationDelay = `${(i * 0.22) % 2.4}s`;
      container.appendChild(bulb);
    }
  }

  global.FestiveEffects = {
    init(canvas) {
      return new FestiveEffectsEngine(canvas);
    },
    buildFairyLights
  };
})(window);
