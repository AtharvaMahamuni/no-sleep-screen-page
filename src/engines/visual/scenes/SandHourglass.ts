import type { IScene } from '../SceneManager';
import {
  clamp01,
  drawCanvasTimerBadge,
  getTimerThemePalette,
  lerp,
  resolveVisualProgress,
} from './timerSceneUtils';

interface SandGrain {
  xOffset: number;
  yFrac: number;
  speed: number;
  size: number;
  alpha: number;
}

interface SplashGrain {
  angle: number;
  phase: number;
  dist: number;
  size: number;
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
  private remainingSeconds = 0;
  private totalSeconds = 0;
  private isTimedActive = false;
  private grains: SandGrain[] = [];
  private splashes: SplashGrain[] = [];

  public init(_ctx: CanvasRenderingContext2D, width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.elapsed = 0;
    this.initParticles();
  }

  public resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }

  public onTimerProgress(
    progress: number,
    remainingSeconds: number,
    totalSeconds: number,
    isTimedActive: boolean
  ): void {
    this.timerProgress = progress;
    this.remainingSeconds = remainingSeconds;
    this.totalSeconds = totalSeconds;
    this.isTimedActive = isTimedActive;
  }

  private initParticles(): void {
    this.grains = Array.from({ length: 42 }, (_, i) => ({
      xOffset: ((i % 7) - 3) * 0.45,
      yFrac: i / 42,
      speed: 0.52 + (i % 5) * 0.14,
      size: 1.0 + (i % 3) * 0.45,
      alpha: 0.5 + (i % 4) * 0.12,
    }));

    this.splashes = Array.from({ length: 14 }, (_, i) => ({
      angle: ((i % 2 === 0 ? -1 : 1) * (0.35 + (i % 7) * 0.12)),
      phase: i / 14,
      dist: 8 + (i % 5) * 5,
      size: 1.0 + (i % 2) * 0.4,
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
    ctx.bezierCurveTo(
      cx + halfW,
      lerp(yStart, yMid, 0.55),
      cx + neckHalfW,
      lerp(yStart, yMid, 0.74),
      cx + neckHalfW,
      yMid
    );
    ctx.bezierCurveTo(
      cx + neckHalfW,
      lerp(yMid, yEnd, 0.26),
      cx + halfW,
      lerp(yMid, yEnd, 0.45),
      cx + halfW,
      yEnd
    );
    ctx.lineTo(cx - halfW, yEnd);
    ctx.bezierCurveTo(
      cx - halfW,
      lerp(yMid, yEnd, 0.45),
      cx - neckHalfW,
      lerp(yMid, yEnd, 0.26),
      cx - neckHalfW,
      yMid
    );
    ctx.bezierCurveTo(
      cx - neckHalfW,
      lerp(yStart, yMid, 0.74),
      cx - halfW,
      lerp(yStart, yMid, 0.55),
      cx - halfW,
      yStart
    );
    ctx.closePath();
  }

  public render(ctx: CanvasRenderingContext2D, delta: number): void {
    this.elapsed += Math.min(delta, 100);
    const palette = getTimerThemePalette();
    const progress = resolveVisualProgress(this.timerProgress, this.isTimedActive, this.elapsed);

    const cx = this.width * 0.5;
    const cy = this.height * 0.48;
    const totalH = Math.min(this.height * 0.68, this.width * 0.76, 480);
    const halfH = totalH * 0.5;
    const halfW = totalH * 0.34;
    const neckHalfW = Math.max(3, totalH * 0.017);
    const topY = cy - halfH;
    const bottomY = cy + halfH;

    ctx.save();

    // Subtle recessed glass chamber tint
    this.traceBulbHalf(ctx, cx, topY, cy, bottomY, halfW, neckHalfW);
    ctx.fillStyle = palette.glassFill;
    ctx.fill();

    // Clipped sand rendering (upper funnel + falling stream + lower conical dune)
    ctx.save();
    this.traceBulbHalf(ctx, cx, topY, cy, bottomY, halfW - 1.5, neckHalfW);
    ctx.clip();

    // 1. Upper Chamber Sand (remaining = 1 - progress) with realistic funnel dip
    const remainingRatio = clamp01(1 - progress);
    if (remainingRatio > 0.01) {
      const upperSandTop = lerp(cy - 2, topY + halfH * 0.14, Math.pow(remainingRatio, 0.62));
      const fillH = cy - upperSandTop;
      const funnelDepth = Math.min(22, fillH * 0.38, 5 + progress * 22);

      const upperGrad = ctx.createLinearGradient(0, upperSandTop, 0, cy);
      upperGrad.addColorStop(0, '#e3963e');
      upperGrad.addColorStop(0.55, palette.accentWarm);
      upperGrad.addColorStop(1, palette.accentPrimary);

      ctx.fillStyle = upperGrad;
      ctx.beginPath();
      ctx.moveTo(cx - halfW - 4, upperSandTop);
      ctx.quadraticCurveTo(cx - halfW * 0.35, upperSandTop + funnelDepth * 0.25, cx, upperSandTop + funnelDepth);
      ctx.quadraticCurveTo(cx + halfW * 0.35, upperSandTop + funnelDepth * 0.25, cx + halfW + 4, upperSandTop);
      ctx.lineTo(cx + halfW + 4, cy + 1);
      ctx.lineTo(cx - halfW - 4, cy + 1);
      ctx.closePath();
      ctx.fill();

      // Meniscus rim highlight on upper sand
      ctx.strokeStyle = palette.isDark ? 'rgba(255, 224, 178, 0.32)' : 'rgba(255, 240, 215, 0.55)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx - halfW - 4, upperSandTop);
      ctx.quadraticCurveTo(cx - halfW * 0.35, upperSandTop + funnelDepth * 0.25, cx, upperSandTop + funnelDepth);
      ctx.quadraticCurveTo(cx + halfW * 0.35, upperSandTop + funnelDepth * 0.25, cx + halfW + 4, upperSandTop);
      ctx.stroke();
    }

    // 2. Lower Chamber Conical Dune (grows smoothly with progress, always starts with subtle cushion when active)
    const activeBase = this.isTimedActive ? 0.025 : 0;
    const effectiveFill = Math.max(activeBase, progress);
    const duneApexY = bottomY - halfH * 0.78 * Math.pow(effectiveFill, 0.68);
    const shoulderY = lerp(bottomY, duneApexY, 0.16 + effectiveFill * 0.34);

    if (effectiveFill > 0.005) {
      const lowerGrad = ctx.createRadialGradient(cx, duneApexY + 12, 6, cx, bottomY, halfW * 1.1);
      lowerGrad.addColorStop(0, palette.accentPrimary);
      lowerGrad.addColorStop(0.55, palette.accentWarm);
      lowerGrad.addColorStop(1, palette.isDark ? '#804110' : '#a84710');

      ctx.fillStyle = lowerGrad;
      ctx.beginPath();
      ctx.moveTo(cx - halfW - 4, bottomY);
      ctx.lineTo(cx - halfW - 2, shoulderY);
      ctx.bezierCurveTo(
        cx - halfW * 0.42,
        lerp(shoulderY, duneApexY, 0.5),
        cx - 10,
        duneApexY,
        cx,
        duneApexY
      );
      ctx.bezierCurveTo(
        cx + 10,
        duneApexY,
        cx + halfW * 0.42,
        lerp(shoulderY, duneApexY, 0.5),
        cx + halfW + 2,
        shoulderY
      );
      ctx.lineTo(cx + halfW + 4, bottomY);
      ctx.closePath();
      ctx.fill();

      // Sunlit slope edge highlight on the left dune slope
      ctx.strokeStyle = 'rgba(255, 224, 178, 0.28)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx - halfW * 0.88, lerp(shoulderY, duneApexY, 0.2));
      ctx.quadraticCurveTo(cx - 12, duneApexY + 2, cx, duneApexY);
      ctx.stroke();
    }

    // 3. Falling Sand Stream, Grains & Apex Splash Sparkles
    const isFlowing = remainingRatio > 0.015;
    if (isFlowing) {
      const targetY = Math.max(cy + 4, duneApexY + 1);
      const streamGrad = ctx.createLinearGradient(0, cy, 0, targetY);
      streamGrad.addColorStop(0, 'rgba(245, 78, 0, 0.92)');
      streamGrad.addColorStop(0.7, 'rgba(227, 150, 62, 0.72)');
      streamGrad.addColorStop(1, 'rgba(245, 78, 0, 0.38)');

      ctx.strokeStyle = streamGrad;
      ctx.lineWidth = Math.max(1.5, neckHalfW * 0.4);
      ctx.beginPath();
      ctx.moveTo(cx, cy - 1);
      ctx.lineTo(cx, targetY);
      ctx.stroke();

      const dtSec = Math.min(delta, 100) * 0.001;
      for (const grain of this.grains) {
        grain.yFrac = (grain.yFrac + dtSec * grain.speed) % 1;
        const gy = lerp(cy + 1, targetY, grain.yFrac);
        const spread = Math.sin(this.elapsed * 0.007 + grain.xOffset * 12) * grain.xOffset * (0.5 + grain.yFrac * 1.4);
        ctx.fillStyle = `rgba(245, 92, 20, ${grain.alpha * (1 - grain.yFrac * 0.2)})`;
        ctx.beginPath();
        ctx.arc(cx + spread, gy, grain.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Micro splash grains bouncing softly off the dune apex
      for (const sp of this.splashes) {
        sp.phase = (sp.phase + dtSec * 1.35) % 1;
        const arcX = cx + sp.angle * sp.dist * sp.phase;
        const arcY = targetY - Math.sin(sp.phase * Math.PI) * 7 + sp.phase * 5;
        ctx.fillStyle = `rgba(245, 118, 40, ${(1 - sp.phase) * 0.58})`;
        ctx.beginPath();
        ctx.arc(arcX, arcY, sp.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();

    // Specular Glass Highlights on Left Bulbs
    ctx.strokeStyle = palette.isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - halfW * 0.82, topY + halfH * 0.16);
    ctx.quadraticCurveTo(cx - halfW * 0.72, lerp(topY, cy, 0.56), cx - neckHalfW * 2.2, cy - halfH * 0.18);
    ctx.moveTo(cx - neckHalfW * 2.2, cy + halfH * 0.22);
    ctx.quadraticCurveTo(cx - halfW * 0.72, lerp(cy, bottomY, 0.44), cx - halfW * 0.82, bottomY - halfH * 0.16);
    ctx.stroke();

    // Architectural Glass Outline & Double End-Plate Caps + Side Pillars
    this.traceBulbHalf(ctx, cx, topY, cy, bottomY, halfW, neckHalfW);
    ctx.strokeStyle = palette.frameStroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const capW = halfW * 1.14;
    ctx.strokeStyle = palette.frameStroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - capW, topY);
    ctx.lineTo(cx + capW, topY);
    ctx.moveTo(cx - capW, bottomY);
    ctx.lineTo(cx + capW, bottomY);
    ctx.stroke();

    // Minimalist structural side rods + 50% waist notch
    ctx.strokeStyle = palette.trackStroke;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(cx - capW * 0.96, topY + 2);
    ctx.lineTo(cx - capW * 0.96, bottomY - 2);
    ctx.moveTo(cx + capW * 0.96, topY + 2);
    ctx.lineTo(cx + capW * 0.96, bottomY - 2);
    ctx.stroke();

    // Compact theme-aware timer readout neatly anchored below base plate
    drawCanvasTimerBadge(
      ctx,
      cx,
      bottomY + 22,
      this.remainingSeconds,
      this.totalSeconds,
      this.isTimedActive,
      palette,
      this.height
    );

    ctx.restore();
  }

  public destroy(): void {
    this.grains = [];
    this.splashes = [];
  }
}
