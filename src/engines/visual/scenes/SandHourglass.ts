import type { IScene } from '../SceneManager';
import { clamp01, getTimerThemePalette, lerp, resolveVisualProgress } from './timerSceneUtils';

interface SandGrain {
  xOffset: number;
  yFrac: number;
  speed: number;
  size: number;
  alpha: number;
}

/**
 * Architectural falling-sand hourglass scene synced to active timer completion progress.
 */
export class SandHourglassScene implements IScene {
  public id = 'sand-hourglass';
  public name = 'Hourglass Sand';

  private width = 0;
  private height = 0;
  private elapsed = 0;
  private timerProgress = 0;
  private isTimedActive = false;
  private grains: SandGrain[] = [];

  public init(_ctx: CanvasRenderingContext2D, width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.elapsed = 0;
    this.initGrains();
  }

  public resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }

  public onTimerProgress(
    progress: number,
    _remainingSeconds: number,
    _totalSeconds: number,
    isTimedActive: boolean
  ): void {
    this.timerProgress = progress;
    this.isTimedActive = isTimedActive;
  }

  private initGrains(): void {
    this.grains = Array.from({ length: 34 }, (_, i) => ({
      xOffset: ((i % 7) - 3) * 0.55,
      yFrac: i / 34,
      speed: 0.45 + (i % 5) * 0.12,
      size: 1.2 + (i % 3) * 0.55,
      alpha: 0.45 + (i % 4) * 0.14,
    }));
  }

  private traceBulbHalf(
    ctx: CanvasRenderingContext2D,
    cx: number,
    yStart: number,
    yMid: number,
    yEnd: number,
    halfW: number,
    neckHalfW: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(cx - halfW, yStart);
    ctx.lineTo(cx + halfW, yStart);
    ctx.bezierCurveTo(cx + halfW, lerp(yStart, yMid, 0.52), cx + neckHalfW, lerp(yStart, yMid, 0.72), cx + neckHalfW, yMid);
    ctx.bezierCurveTo(cx + neckHalfW, lerp(yMid, yEnd, 0.28), cx + halfW, lerp(yMid, yEnd, 0.48), cx + halfW, yEnd);
    ctx.lineTo(cx - halfW, yEnd);
    ctx.bezierCurveTo(cx - halfW, lerp(yMid, yEnd, 0.48), cx - neckHalfW, lerp(yMid, yEnd, 0.28), cx - neckHalfW, yMid);
    ctx.bezierCurveTo(cx - neckHalfW, lerp(yStart, yMid, 0.72), cx - halfW, lerp(yStart, yMid, 0.52), cx - halfW, yStart);
    ctx.closePath();
  }

  public render(ctx: CanvasRenderingContext2D, delta: number): void {
    this.elapsed += Math.min(delta, 100);
    const palette = getTimerThemePalette();
    const progress = resolveVisualProgress(this.timerProgress, this.isTimedActive, this.elapsed);

    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const totalH = Math.min(this.height * 0.78, this.width * 0.78, 520);
    const halfH = totalH * 0.5;
    const halfW = totalH * 0.34;
    const neckHalfW = Math.max(3, totalH * 0.018);
    const topY = cy - halfH;
    const bottomY = cy + halfH;

    ctx.save();

    // Subtle glass backdrop inside hourglass frame
    this.traceBulbHalf(ctx, cx, topY, cy, bottomY, halfW, neckHalfW);
    ctx.fillStyle = palette.glassFill;
    ctx.fill();

    // Clipped sand rendering (upper chamber shrinks, lower dune grows)
    ctx.save();
    this.traceBulbHalf(ctx, cx, topY, cy, bottomY, halfW - 1.5, neckHalfW);
    ctx.clip();

    // 1. Upper Chamber Sand (remaining = 1 - progress)
    const remainingRatio = clamp01(1 - progress);
    if (remainingRatio > 0.01) {
      const upperSandTop = lerp(cy - 2, topY + halfH * 0.14, Math.pow(remainingRatio, 0.65));
      const funnelDip = Math.min(14, (cy - upperSandTop) * 0.28);
      const upperGrad = ctx.createLinearGradient(0, upperSandTop, 0, cy);
      upperGrad.addColorStop(0, palette.accentWarm);
      upperGrad.addColorStop(1, palette.accentPrimary);

      ctx.fillStyle = upperGrad;
      ctx.beginPath();
      ctx.moveTo(cx - halfW - 4, upperSandTop);
      ctx.quadraticCurveTo(cx, upperSandTop + funnelDip, cx + halfW + 4, upperSandTop);
      ctx.lineTo(cx + halfW + 4, cy);
      ctx.lineTo(cx - halfW - 4, cy);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Lower Chamber Conical Dune (grows with progress)
    const duneHeight = halfH * 0.76 * Math.pow(progress, 0.72);
    const duneApexY = bottomY - duneHeight;
    if (progress > 0.005) {
      const lowerGrad = ctx.createLinearGradient(0, duneApexY, 0, bottomY);
      lowerGrad.addColorStop(0, palette.accentPrimary);
      lowerGrad.addColorStop(0.55, palette.accentWarm);
      lowerGrad.addColorStop(1, palette.isDark ? '#8a4c14' : '#b85014');

      ctx.fillStyle = lowerGrad;
      ctx.beginPath();
      ctx.moveTo(cx - halfW - 4, bottomY);
      ctx.lineTo(cx - halfW * 0.92, lerp(bottomY, duneApexY, 0.22));
      ctx.quadraticCurveTo(cx, duneApexY - 4, cx + halfW * 0.92, lerp(bottomY, duneApexY, 0.22));
      ctx.lineTo(cx + halfW + 4, bottomY);
      ctx.closePath();
      ctx.fill();
    }

    // 3. Falling Sand Stream & Animated Grains
    const isFlowing = remainingRatio > 0.015;
    if (isFlowing) {
      const streamGrad = ctx.createLinearGradient(0, cy, 0, duneApexY);
      streamGrad.addColorStop(0, 'rgba(245, 78, 0, 0.85)');
      streamGrad.addColorStop(0.6, 'rgba(245, 130, 50, 0.65)');
      streamGrad.addColorStop(1, 'rgba(192, 133, 50, 0.25)');

      ctx.strokeStyle = streamGrad;
      ctx.lineWidth = Math.max(1.4, neckHalfW * 0.42);
      ctx.beginPath();
      ctx.moveTo(cx, cy - 2);
      ctx.lineTo(cx, Math.max(cy + 2, duneApexY));
      ctx.stroke();

      const dtSec = Math.min(delta, 100) * 0.001;
      for (const grain of this.grains) {
        grain.yFrac = (grain.yFrac + dtSec * grain.speed) % 1;
        const gy = lerp(cy + 1, Math.max(cy + 4, duneApexY + 2), grain.yFrac);
        const wobble = Math.sin(this.elapsed * 0.006 + grain.xOffset * 10) * grain.xOffset * (0.4 + grain.yFrac * 1.4);
        ctx.fillStyle = `rgba(245, 78, 0, ${grain.alpha * (1 - grain.yFrac * 0.25)})`;
        ctx.beginPath();
        ctx.arc(cx + wobble, gy, grain.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();

    // Architectural Glass Outline & Top/Bottom Caps
    this.traceBulbHalf(ctx, cx, topY, cy, bottomY, halfW, neckHalfW);
    ctx.strokeStyle = palette.frameStroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const capW = halfW * 1.12;
    ctx.strokeStyle = palette.frameStroke;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - capW, topY);
    ctx.lineTo(cx + capW, topY);
    ctx.moveTo(cx - capW, bottomY);
    ctx.lineTo(cx + capW, bottomY);
    ctx.stroke();

    ctx.restore();
  }

  public destroy(): void {
    this.grains = [];
  }
}
