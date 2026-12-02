export class Player {
  constructor(bounds) {
    this.bounds = bounds;
    this.w = 64;
    this.h = 22;
    this.speed = 520;
    this.reset();
  }

  reset() {
    this.x = this.bounds.w / 2;
    this.y = this.bounds.h - 46;
    this.vx = 0;
    this.tilt = 0;
  }

  update(dt, input) {
    let targetVx = 0;
    if (input.left) targetVx -= this.speed;
    if (input.right) targetVx += this.speed;

    if (input.pointerX !== null && input.pointerX !== undefined) {
      const diff = input.pointerX - this.x;
      const move = diff * Math.min(1, 20 * dt);
      this.x += move;
      targetVx = move / dt;
    } else {
      this.x += targetVx * dt;
    }

    const halfW = this.w / 2;
    const minX = 8 + halfW;
    const maxX = this.bounds.w - 8 - halfW;
    if (this.x < minX) {
      this.x = minX;
      targetVx = 0;
    } else if (this.x > maxX) {
      this.x = maxX;
      targetVx = 0;
    }

    const targetTilt = Math.max(-1, Math.min(1, targetVx / this.speed)) * 0.35;
    this.tilt += (targetTilt - this.tilt) * Math.min(1, 15 * dt);
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.tilt);

    const hw = this.w / 2;
    const hh = this.h / 2;

    const glowGrad = ctx.createRadialGradient(0, hh + 4, 2, 0, hh + 4, hw);
    glowGrad.addColorStop(0, 'rgba(0, 240, 255, 0.6)');
    glowGrad.addColorStop(1, 'rgba(0, 100, 255, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.ellipse(0, hh + 2, hw * 0.9, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    const hullGrad = ctx.createLinearGradient(0, -hh, 0, hh);
    hullGrad.addColorStop(0, '#80f8ff');
    hullGrad.addColorStop(0.5, '#00c4e8');
    hullGrad.addColorStop(1, '#005f8a');

    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = '#cffcff';
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(-hw + 8, -hh);
    ctx.lineTo(hw - 8, -hh);
    ctx.quadraticCurveTo(hw, -hh, hw - 2, 0);
    ctx.lineTo(hw - 10, hh);
    ctx.quadraticCurveTo(hw - 12, hh + 2, hw - 16, hh);
    ctx.lineTo(-hw + 16, hh);
    ctx.quadraticCurveTo(-hw + 12, hh + 2, -hw + 10, hh);
    ctx.lineTo(-hw + 2, 0);
    ctx.quadraticCurveTo(-hw, -hh, -hw + 8, -hh);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const rimGrad = ctx.createLinearGradient(0, -hh - 4, 0, -hh);
    rimGrad.addColorStop(0, '#ffffff');
    rimGrad.addColorStop(1, '#00e5ff');
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.roundRect(-hw + 12, -hh - 5, this.w - 24, 6, 3);
    ctx.fill();

    const domeGrad = ctx.createRadialGradient(-2, -hh - 3, 1, 0, -hh - 2, 10);
    domeGrad.addColorStop(0, '#ffffff');
    domeGrad.addColorStop(0.4, '#a0f0ff');
    domeGrad.addColorStop(1, '#006699');
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.arc(0, -hh - 2, 8, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}
