import { Player } from './player.js';
import { SoundBank } from './audio.js';
import { FallField, mulberry32 } from './entities.js';

class ParticlePool {
  constructor() {
    this.particles = [];
  }
  spawn(x, y, color) {
    const count = 8 + Math.floor(Math.random() * 5);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 100;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        alpha: 1,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.3,
        size: 2 + Math.random() * 2
      });
    }
  }
  spawnTrail(x, y, color) {
    for (let i = 0; i < 2; i++) {
      const angle = Math.PI / 2 + (Math.random() - 0.5) * 0.6;
      const speed = 30 + Math.random() * 40;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 32,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + 30,
        color,
        alpha: 0.7,
        life: 0,
        maxLife: 0.25 + Math.random() * 0.1,
        size: 1.5 + Math.random() * 1.5
      });
    }
  }
  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 250 * dt;
      p.life += dt;
      p.alpha = 1 - p.life / p.maxLife;
      if (p.life >= p.maxLife || p.alpha <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }
  draw(ctx) {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const statusEl = document.getElementById('status');

  const W = 960;
  const H = 540;

  const sound = new SoundBank();
  const player = new Player({ w: W, h: H });
  const particlePool = new ParticlePool();

  const starRng = mulberry32(1337);
  const stars = Array.from({ length: 120 }, () => ({
    x: starRng() * W,
    y: starRng() * H,
    size: starRng() * 1.5 + 0.5,
    speed: starRng() * 15 + 5,
    alpha: starRng() * 0.7 + 0.3
  }));

  let rng = mulberry32(Date.now());
  let fallField = new FallField({ w: W, h: H }, rng);

  let state = 'title'; // 'title' | 'play' | 'waveclear' | 'over'
  let wave = 1;
  let score = 0;
  let lives = 3;
  const maxLives = 5;
  let combo = 1;

  let shakeTimer = 0;
  let flashTimer = 0;
  let waveClearTimer = 0;

  let bestScore = Number(localStorage.getItem('orbfall-best') || '0');

  const input = {
    left: false,
    right: false,
    pointerX: null
  };

  function updateStatus() {
    if (statusEl) {
      statusEl.textContent = `State: ${state}, Wave: ${wave}, Score: ${score}, Lives: ${lives}, Combo: x${combo}`;
    }
  }

  function resetGame() {
    wave = 1;
    score = 0;
    lives = 3;
    combo = 1;
    rng = mulberry32(Date.now());
    fallField = new FallField({ w: W, h: H }, rng);
    fallField.reset();
    player.reset();
    particlePool.particles = [];
    state = 'play';
    updateStatus();
  }

  // Input listeners
  window.addEventListener('keydown', (e) => {
    sound.ensure();
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
    if (e.code === 'KeyM') {
      sound.toggleMute();
    }
    if (e.code === 'Enter' || e.code === 'Space') {
      if (state === 'title' || state === 'over') {
        resetGame();
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
  });

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    input.pointerX = (e.clientX - rect.left) * scaleX;
  });

  canvas.addEventListener('pointerdown', (e) => {
    sound.ensure();
    if (state === 'title' || state === 'over') {
      resetGame();
    }
  });

  // Event handler for FallField
  function handleFallEvent(e) {
    if (e.type === 'catch') {
      if (e.kind === 'orb' || e.kind === 'gold') {
        const base = e.kind === 'gold' ? 50 : 10;
        score += base * combo;
        combo = Math.min(5, combo + 1);
        sound.blip(combo);
        particlePool.spawn(e.x, e.y, e.kind === 'gold' ? '#ffd700' : '#00ff88');
      } else if (e.kind === 'heart') {
        lives = Math.min(maxLives, lives + 1);
        sound.chime();
        particlePool.spawn(e.x, e.y, '#ff3399');
      }
    } else if (e.type === 'hit') {
      lives--;
      combo = 1;
      shakeTimer = 0.3;
      flashTimer = 0.2;
      sound.thud();
      particlePool.spawn(e.x, e.y, '#ff3333');
      if (lives <= 0) {
        sound.gameOver();
        if (score > bestScore) {
          bestScore = score;
          localStorage.setItem('orbfall-best', bestScore);
        }
        state = 'over';
      }
    } else if (e.type === 'miss') {
      if (e.kind === 'orb' || e.kind === 'gold') {
        combo = 1;
      }
    }
    updateStatus();
  }

  // Draw background starfield
  function drawStarfield(ctx) {
    ctx.fillStyle = '#070a14';
    ctx.fillRect(0, 0, W, H);
    for (const star of stars) {
      ctx.fillStyle = `rgba(200, 230, 255, ${star.alpha})`;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
  }

  // Draw HUD
  function drawHUD(ctx) {
    ctx.save();
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#80f8ff';
    ctx.textAlign = 'left';
    ctx.fillText(`WAVE ${wave}`, 24, 36);

    // Score center
    ctx.font = 'bold 36px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    const scoreStr = String(score).padStart(6, '0');
    ctx.fillText(`SCORE ${scoreStr}`, W / 2, 44);

    // Combo under score
    if (combo >= 2) {
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillStyle = '#ffcc00';
      ctx.fillText(`COMBO x${combo}`, W / 2, 68);
    }

    // Lives top-right (pod icons)
    ctx.textAlign = 'right';
    let lx = W - 24;
    for (let i = 0; i < lives; i++) {
      ctx.fillStyle = '#00e5ff';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(lx - 20, 20, 20, 10, 5);
      ctx.fill();
      ctx.stroke();
      lx -= 26;
    }

    ctx.restore();
  }

  // Draw Title Screen
  function drawTitleScreen(ctx) {
    drawStarfield(ctx);

    ctx.save();
    ctx.textAlign = 'center';

    // Glow logo
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 30;
    ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('ORBFALL', W / 2, H / 2 - 60);
    ctx.shadowBlur = 0;

    // Tagline
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#80f8ff';
    ctx.fillText('Catch the fall. Dodge the mines.', W / 2, H / 2 - 10);

    // Controls
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#a0aec0';
    ctx.fillText('Move: arrow keys or mouse · M mutes', W / 2, H / 2 + 50);

    // Prompt
    const pulse = 0.5 + 0.5 * Math.sin(Date.now() * 0.008);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + pulse * 0.6})`;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Press Enter or click to start', W / 2, H / 2 + 110);

    ctx.restore();
  }

  // Draw Game Over Screen
  function drawGameOverScreen(ctx) {
    drawStarfield(ctx);

    ctx.save();
    ctx.fillStyle = 'rgba(7, 10, 20, 0.85)';
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff3333';
    ctx.shadowBlur = 25;
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillStyle = '#ff4d4d';
    ctx.fillText('GAME OVER', W / 2, H / 2 - 80);
    ctx.shadowBlur = 0;

    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`FINAL SCORE: ${score}`, W / 2, H / 2 - 15);

    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = '#80f8ff';
    ctx.fillText(`BEST: ${bestScore}`, W / 2, H / 2 + 25);

    const pulse = 0.5 + 0.5 * Math.sin(Date.now() * 0.008);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + pulse * 0.6})`;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Press Enter or click to play again', W / 2, H / 2 + 90);

    ctx.restore();
  }

  // Draw Wave Clear Banner
  function drawWaveClearBanner(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, H / 2 - 60, W, 120);

    ctx.textAlign = 'center';
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 20;
    ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`WAVE ${wave} CLEAR`, W / 2, H / 2 - 10);
    ctx.shadowBlur = 0;

    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#ffcc00';
    ctx.fillText(`BONUS +${100 * wave}`, W / 2, H / 2 + 30);

    ctx.restore();
  }

  // Main loop variables
  let lastTime = performance.now();

  function frame(now) {
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;

    // Update stars
    for (const star of stars) {
      star.y += star.speed * dt;
      if (star.y > H) {
        star.y = 0;
        star.x = Math.random() * W;
      }
    }

    if (state === 'title') {
      drawTitleScreen(ctx);
    } else if (state === 'play') {
      // Update player & field
      const prevPlayerX = player.x;
      player.update(dt, input);
      if (Math.abs(player.x - prevPlayerX) > 0.01) {
        particlePool.spawnTrail(player.x, player.y + player.h / 2, '#00e5ff');
      }
      const catcherBox = {
        x: player.x - player.w / 2,
        y: player.y - player.h / 2,
        w: player.w,
        h: player.h
      };

      const canSpawnHeart = lives < maxLives;
      const waveCompleted = fallField.update(dt, wave, catcherBox, canSpawnHeart, handleFallEvent);
      particlePool.update(dt);

      if (shakeTimer > 0) shakeTimer -= dt;
      if (flashTimer > 0) flashTimer -= dt;

      if (waveCompleted && lives > 0) {
        score += 100 * wave;
        sound.jingle();
        waveClearTimer = 2.0;
        state = 'waveclear';
      }

      // Render play
      ctx.save();
      if (shakeTimer > 0) {
        const sax = (Math.random() - 0.5) * 10;
        const say = (Math.random() - 0.5) * 10;
        ctx.translate(sax, say);
      }

      drawStarfield(ctx);
      fallField.draw(ctx);
      particlePool.draw(ctx);
      player.draw(ctx);
      drawHUD(ctx);

      if (flashTimer > 0) {
        ctx.fillStyle = 'rgba(255, 0, 0, 0.35)';
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();

    } else if (state === 'waveclear') {
      waveClearTimer -= dt;
      particlePool.update(dt);

      drawStarfield(ctx);
      fallField.draw(ctx);
      particlePool.draw(ctx);
      player.draw(ctx);
      drawHUD(ctx);
      drawWaveClearBanner(ctx);

      if (waveClearTimer <= 0) {
        wave++;
        fallField = new FallField({ w: W, h: H }, rng);
        state = 'play';
        updateStatus();
      }

    } else if (state === 'over') {
      drawGameOverScreen(ctx);
    }

    requestAnimationFrame(frame);
  }

  // Check URLSearchParams for screenshot staging mode
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || '12345');

  if (shot) {
    // Staging mode: render exactly one frame and skip loop
    if (shot === 'start') {
      drawTitleScreen(ctx);
    } else if (shot === 'play') {
      wave = 3;
      score = 340;
      lives = 2;
      combo = 3;
      player.x = 430;
      player.y = H - 46;

      const stagedRng = mulberry32(seed);
      fallField = new FallField({ w: W, h: H }, stagedRng);
      const itemKinds = [
        'orb', 'orb', 'orb', 'orb', 'orb',
        'gold', 'gold',
        'mine', 'mine',
        'heart'
      ];
      fallField.items = itemKinds.map(kind => {
        let r = 12;
        if (kind === 'gold') r = 10;
        else if (kind === 'mine') r = 14;
        else if (kind === 'heart') r = 12;
        const x = r + 60 + stagedRng() * (W - 2 * r - 120);
        const y = 80 + stagedRng() * (H - 220);
        const vy = 150 + stagedRng() * 60;
        const spin = stagedRng() * Math.PI * 2;
        const spinSpeed = (stagedRng() - 0.5) * 4;
        return { kind, x, y, r, vy, spin, spinSpeed };
      });
      particlePool.spawn(430, player.y - player.h / 2, '#00ff88');
      particlePool.spawn(520, 240, '#ffd700');

      drawStarfield(ctx);
      fallField.draw(ctx);
      particlePool.draw(ctx);
      player.draw(ctx);
      drawHUD(ctx);
    } else if (shot === 'end') {
      score = 1280;
      bestScore = 2450;
      drawGameOverScreen(ctx);
    }
  } else {
    requestAnimationFrame(frame);
  }
});
