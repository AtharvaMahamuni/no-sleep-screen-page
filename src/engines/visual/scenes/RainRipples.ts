import type { IScene } from '../SceneManager';

interface RainDrop {
  x: number;
  y: number;
  length: number;
  speed: number;
  layer: number; // 0 = far, 1 = mid, 2 = near
  alpha: number;
  slant: number;
}

interface WaterRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  progress: number;
}

export class RainRipplesScene implements IScene {
  public id = 'rain-ripples';
  public name = 'Rain & Water Ripples';

  private width: number = 0;
  private height: number = 0;
  private drops: RainDrop[] = [];
  private ripples: WaterRipple[] = [];
  private maxRipples = 40;
  private pointerX: number = -9999;
  private pointerY: number = -9999;
  private pointerSpawnCooldown: number = 0;
  private mistGradient: CanvasGradient | null = null;

  public init(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.updateMistGradient(ctx);
    this.spawnRain();
  }

  public resize(width: number, height: number, _dpr?: number): void {
    this.width = width;
    this.height = height;
    this.mistGradient = null;
    this.spawnRain();
  }

  private updateMistGradient(ctx: CanvasRenderingContext2D): void {
    const grad = ctx.createLinearGradient(0, this.height - 80, 0, this.height);
    grad.addColorStop(0, 'rgba(245, 78, 0, 0)');
    grad.addColorStop(1, 'rgba(245, 78, 0, 0.06)');
    this.mistGradient = grad;
  }

  public onPointerMove(x: number, y: number): void {
    this.pointerX = x;
    this.pointerY = y;
  }

  public render(ctx: CanvasRenderingContext2D, delta: number): void {
    const dt = Math.min(delta, 100) * 0.001; // Clamp delta to prevent jumps

    ctx.save();

    // 1. Interactive ripples from cursor / touch
    if (this.pointerX > 0 && this.pointerY > 0) {
      this.pointerSpawnCooldown -= dt;
      if (this.pointerSpawnCooldown <= 0) {
        this.addRipple(this.pointerX, this.pointerY, 25 + Math.random() * 20);
        this.pointerSpawnCooldown = 0.12;
      }
    }

    // 2. Render & update expanding water ripples at ground / water surface
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.progress += dt * 1.4;
      if (r.progress >= 1.0) {
        this.ripples.splice(i, 1);
        continue;
      }

      const currentRadius = r.maxRadius * Math.sin((r.progress * Math.PI) / 2);
      const alpha = (1 - r.progress) * r.alpha;

      // Outer ripple
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, currentRadius, currentRadius * 0.32, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(245, 78, 0, ${alpha * 0.75})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Inner faint secondary ripple
      if (currentRadius > 8) {
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, currentRadius * 0.55, currentRadius * 0.18, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(245, 78, 0, ${alpha * 0.35})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    // 3. Update raindrops & batch strokes by parallax layer (3 GPU calls instead of 100+)
    const byLayer: [RainDrop[], RainDrop[], RainDrop[]] = [[], [], []];
    for (const drop of this.drops) {
      drop.x += drop.slant * drop.speed * dt;
      drop.y += drop.speed * dt;

      const groundHitY = this.height - 20 - (1 - drop.layer * 0.4) * 40;
      if (drop.y >= groundHitY) {
        if (Math.random() < (drop.layer === 2 ? 0.85 : 0.35)) {
          this.addRipple(drop.x, groundHitY + Math.random() * 15, 12 + drop.layer * 12);
        }
        drop.y = -drop.length - Math.random() * 50;
        drop.x = Math.random() * (this.width + 100) - 50;
      }
      byLayer[drop.layer]?.push(drop);
    }

    const layerStyles = [
      { stroke: 'rgba(245, 120, 50, 0.14)', width: 0.8 },
      { stroke: 'rgba(245, 90, 20, 0.33)', width: 1.1 },
      { stroke: 'rgba(245, 78, 0, 0.78)', width: 1.6 },
    ];
    for (let layerIdx = 0; layerIdx < 3; layerIdx++) {
      const group = byLayer[layerIdx];
      if (!group.length) continue;
      ctx.beginPath();
      for (const drop of group) {
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - drop.slant * drop.length, drop.y - drop.length);
      }
      ctx.strokeStyle = layerStyles[layerIdx].stroke;
      ctx.lineWidth = layerStyles[layerIdx].width;
      ctx.stroke();
    }

    // 4. Cached subtle ambient mist glow at bottom
    if (!this.mistGradient) {
      this.updateMistGradient(ctx);
    }
    if (this.mistGradient) {
      ctx.fillStyle = this.mistGradient;
      ctx.fillRect(0, this.height - 80, this.width, 80);
    }

    ctx.restore();
  }

  public destroy(): void {
    this.drops = [];
    this.ripples = [];
  }

  private addRipple(x: number, y: number, maxRadius: number): void {
    if (this.ripples.length >= this.maxRipples) {
      this.ripples.shift();
    }
    this.ripples.push({
      x,
      y,
      radius: 0,
      maxRadius,
      alpha: 0.55 + Math.random() * 0.35,
      progress: 0,
    });
  }

  private spawnRain(): void {
    const area = this.width * this.height;
    // Optimal density for buttery smooth 60fps
    const count = Math.min(180, Math.max(50, Math.floor(area / 9000)));
    this.drops = [];

    for (let i = 0; i < count; i++) {
      // 3 Layers: 50% far, 35% mid, 15% near
      const rand = Math.random();
      let layer = 0;
      let length = 12 + Math.random() * 10;
      let speed = 480 + Math.random() * 180;
      let alpha = 0.25 + Math.random() * 0.25;

      if (rand > 0.85) {
        layer = 2; // Near
        length = 32 + Math.random() * 22;
        speed = 1000 + Math.random() * 300;
        alpha = 0.65 + Math.random() * 0.3;
      } else if (rand > 0.5) {
        layer = 1; // Mid
        length = 20 + Math.random() * 14;
        speed = 720 + Math.random() * 200;
        alpha = 0.4 + Math.random() * 0.3;
      }

      this.drops.push({
        x: Math.random() * (this.width + 100) - 50,
        y: Math.random() * this.height,
        length,
        speed,
        layer,
        alpha,
        slant: 0.12 + (Math.random() - 0.5) * 0.04, // Gentle rightward wind slant
      });
    }
  }
}
