export function mulberry32(seed) {
  let t = seed >>> 0;
  return function() {
    t += 0x6D2B79F5;
    let z = Math.imul(t ^ t >>> 15, t | 1);
    z ^= z + Math.imul(z ^ z >>> 7, z | 61);
    return ((z ^ z >>> 14) >>> 0) / 4294967296;
  };
}

export class FallField {
  constructor(bounds, rng) {
    this.bounds = bounds;
    this.rng = rng;
    this.items = [];
    this.spawnTimer = 0;
    this.spawnedCount = 0;
    this.currentWave = 1;
  }

  reset() {
    this.items = [];
    this.spawnTimer = 0;
    this.spawnedCount = 0;
    this.currentWave = 1;
  }

  update(dt, wave, catcher, canSpawnHeart, onEvent) {
    if (this.currentWave !== wave) {
      this.currentWave = wave;
      this.spawnedCount = 0;
      this.spawnTimer = 0;
    }

    const spawnInterval = Math.max(0.32, 0.85 - 0.06 * (wave - 1));
    const maxSpawns = 30;

    if (this.spawnedCount < maxSpawns) {
      this.spawnTimer += dt;
      if (this.spawnTimer >= spawnInterval) {
        this.spawnTimer -= spawnInterval;
        this.spawnedCount++;

        const roll = this.rng();
        let kind = 'orb';
        if (canSpawnHeart) {
          if (roll < 0.68) kind = 'orb';
          else if (roll < 0.88) kind = 'mine';
          else if (roll < 0.97) kind = 'gold';
          else kind = 'heart';
        } else {
          const r2 = roll * 0.97;
          if (r2 < 0.68) kind = 'orb';
          else if (r2 < 0.88) kind = 'mine';
          else kind = 'gold';
        }

        let r = 12;
        if (kind === 'gold') r = 10;
        else if (kind === 'mine') r = 14;
        else if (kind === 'heart') r = 12;
        else r = 12;

        const x = r + this.rng() * (this.bounds.w - 2 * r);
        const baseSpeed = 120 + 22 * wave;
        const vy = baseSpeed + (this.rng() * 40 - 20);
        const spin = this.rng() * Math.PI * 2;
        const spinSpeed = (this.rng() - 0.5) * 4;

        this.items.push({ kind, x, y: -r, r, vy, spin, spinSpeed });
      }
    }

    // Update and check collisions
    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      item.y += item.vy * dt;
      item.spin += item.spinSpeed * dt;

      // Check against catcher (player rect: {x, y, w, h})
      const cX = catcher.x;
      const cY = catcher.y;
      const cW = catcher.w;
      const cH = catcher.h || 22;

      // Check bottom miss first
      if (item.y - item.r > this.bounds.h) {
        this.items.splice(i, 1);
        onEvent({ type: 'miss', kind: item.kind, x: item.x, y: item.y });
        continue;
      }

      // Collision check with catcher
      const hitBoxTop = cY;
      const hitBoxBottom = cY + cH;
      const hitBoxLeft = cX;
      const hitBoxRight = cX + cW;

      if (
        item.y + item.r >= hitBoxTop &&
        item.y - item.r <= hitBoxBottom &&
        item.x >= hitBoxLeft - item.r &&
        item.x <= hitBoxRight + item.r
      ) {
        this.items.splice(i, 1);
        if (item.kind === 'mine') {
          onEvent({ type: 'hit', x: item.x, y: item.y });
        } else {
          onEvent({ type: 'catch', kind: item.kind, x: item.x, y: item.y });
        }
      }
    }

    return this.spawnedCount >= maxSpawns && this.items.length === 0;
  }

  draw(ctx) {
    for (const item of this.items) {
      ctx.save();
      ctx.translate(item.x, item.y);

      if (item.kind === 'orb') {
        // Glowing green circle with inner core
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, item.r * 1.8);
        glow.addColorStop(0, 'rgba(0, 255, 136, 0.5)');
        glow.addColorStop(1, 'rgba(0, 255, 136, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, item.r * 1.8, 0, Math.PI * 2);
        ctx.fill();

        const grad = ctx.createLinearGradient(-item.r, -item.r, item.r, item.r);
        grad.addColorStop(0, '#80ffcc');
        grad.addColorStop(0.5, '#00cc7a');
        grad.addColorStop(1, '#006633');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;

        ctx.beginPath();
        ctx.arc(0, 0, item.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-3, -3, item.r * 0.35, 0, Math.PI * 2);
        ctx.fill();

      } else if (item.kind === 'gold') {
        // Smaller golden circle with sparkle cross
        const grad = ctx.createRadialGradient(-2, -2, 1, 0, 0, item.r);
        grad.addColorStop(0, '#fff3b3');
        grad.addColorStop(0.5, '#ffcc00');
        grad.addColorStop(1, '#996600');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;

        ctx.beginPath();
        ctx.arc(0, 0, item.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.lineTo(5, 0);
        ctx.moveTo(0, -5);
        ctx.lineTo(0, 5);
        ctx.stroke();

      } else if (item.kind === 'mine') {
        // Dark red spiky circle (8 spikes) with rotating spin and blinking core
        ctx.rotate(item.spin);
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, item.r);
        grad.addColorStop(0, '#ff4d4d');
        grad.addColorStop(0.5, '#990000');
        grad.addColorStop(1, '#3d0a0a');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#ff1a1a';
        ctx.lineWidth = 1.5;

        ctx.beginPath();
        const spikes = 8;
        for (let i = 0; i < spikes * 2; i++) {
          const angle = (i * Math.PI) / spikes;
          const rad = i % 2 === 0 ? item.r : item.r * 0.55;
          const px = Math.cos(angle) * rad;
          const py = Math.sin(angle) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Blinking core
        const pulse = 0.6 + 0.4 * Math.sin(Date.now() * 0.015);
        ctx.fillStyle = `rgba(255, 255, 0, ${pulse})`;
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();

      } else if (item.kind === 'heart') {
        // Pink heart path
        const hR = item.r;
        const grad = ctx.createLinearGradient(-hR, -hR, hR, hR);
        grad.addColorStop(0, '#ff66b2');
        grad.addColorStop(1, '#cc0066');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#ffccff';
        ctx.lineWidth = 1.5;

        ctx.beginPath();
        const x = 0, y = 0;
        ctx.moveTo(x, y + hR * 0.3);
        ctx.bezierCurveTo(x, y - hR * 0.2, x - hR, y - hR * 0.8, x - hR, y - hR * 0.2);
        ctx.bezierCurveTo(x - hR, y + hR * 0.4, x - hR * 0.5, y + hR * 0.8, x, y + hR * 1.1);
        ctx.bezierCurveTo(x + hR * 0.5, y + hR * 0.8, x + hR, y + hR * 0.4, x + hR, y - hR * 0.2);
        ctx.bezierCurveTo(x + hR, y - hR * 0.8, x, y - hR * 0.2, x, y + hR * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }
  }
}
