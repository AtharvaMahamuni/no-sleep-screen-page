import type { IScene } from '../SceneManager';
import {
  clamp01,
  drawCanvasTimerBadge,
  getTimerThemePalette,
  lerp,
  resolveVisualProgress,
} from './timerSceneUtils';

interface EmberSpark {
  xDrift: number;
  phase: number;
  yProgress: number;
  speed: number;
  size: number;
}

/**
 * Calm vertical ember taper visualization whose wax glow slowly descends as time elapses.
 */
export class CandleEmberScene implements IScene {
  public id = 'candle-ember';
  public name = 'Candle Ember';

  private width = 0;
  private height = 0;
  private elapsed = 0;
  private timerProgress = 0;
  private remainingSeconds = 0;
  private totalSeconds = 0;
  private isTimedActive = false;
  private sparks: EmberSpark[] = [];

  public init(_ctx: CanvasRenderingContext2D, width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.elapsed = 0;
    this.sparks = Array.from({ length: 18 }, (_, i) => ({
      xDrift: ((i % 7) - 3) * 8,
      phase: i * 1.1,
      yProgress: i / 18,
      speed: 0.22 + (i % 4) * 0.08,
      size: 1.3 + (i % 3) * 0.55,
    }));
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

  public render(ctx: CanvasRenderingContext2D, delta: number): void {
    this.elapsed += Math.min(delta, 100);
    const t = this.elapsed * 0.001;
    const palette = getTimerThemePalette();
    const progress = resolveVisualProgress(this.timerProgress, this.isTimedActive, this.elapsed, 24000);
    const remaining = clamp01(1 - progress);

    const cx = this.width * 0.5;
    const baseBottom = this.height * 0.8;
    const maxCandleH = Math.min(this.height * 0.5, 320);
    const candleH = lerp(maxCandleH * 0.14, maxCandleH, remaining);
    const candleW = Math.max(28, Math.min(this.width * 0.14, 72));
    const waxTopY = baseBottom - candleH;
    const sway = Math.sin(t * 2.4) * 3.5;

    ctx.save();

    // 1. Broad Warm Radiant Horizon Aura
    const auraR = Math.min(this.width, this.height) * (0.44 + remaining * 0.15);
    const auraGrad = ctx.createRadialGradient(cx + sway, waxTopY - 18, 4, cx, waxTopY, auraR);
    auraGrad.addColorStop(0, 'rgba(245, 78, 0, 0.22)');
    auraGrad.addColorStop(0.45, 'rgba(192, 133, 50, 0.08)');
    auraGrad.addColorStop(1, 'rgba(245, 78, 0, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(cx, waxTopY, auraR, 0, Math.PI * 2);
    ctx.fill();

    // 2. Subtle Architectural Plinth Line & Translucent Candle Body
    ctx.strokeStyle = palette.frameStroke;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - candleW * 0.85, baseBottom);
    ctx.lineTo(cx + candleW * 0.85, baseBottom);
    ctx.stroke();

    const waxGrad = ctx.createLinearGradient(0, waxTopY, 0, baseBottom);
    waxGrad.addColorStop(0, palette.isDark ? 'rgba(247, 247, 244, 0.18)' : 'rgba(38, 37, 30, 0.12)');
    waxGrad.addColorStop(1, palette.isDark ? 'rgba(247, 247, 244, 0.05)' : 'rgba(38, 37, 30, 0.04)');

    ctx.fillStyle = waxGrad;
    ctx.strokeStyle = palette.frameStroke;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(cx - candleW * 0.5, waxTopY, candleW, candleH, [8, 8, 2, 2]);
    ctx.fill();
    ctx.stroke();

    // 3. Luminous Breathing Flame Core
    const flameH = Math.max(20, candleW * 0.72) * (0.94 + Math.sin(t * 4.2) * 0.06);
    const flameW = candleW * 0.26;
    const tipY = waxTopY - 8 - flameH;

    const flameGrad = ctx.createLinearGradient(cx, tipY, cx, waxTopY - 6);
    flameGrad.addColorStop(0, '#ffd8a8');
    flameGrad.addColorStop(0.45, palette.accentPrimary);
    flameGrad.addColorStop(1, 'rgba(245, 78, 0, 0.15)');

    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.moveTo(cx, waxTopY - 6);
    ctx.bezierCurveTo(cx - flameW, waxTopY - flameH * 0.35, cx - flameW * 0.5, tipY + flameH * 0.35, cx + sway, tipY);
    ctx.bezierCurveTo(cx + flameW * 0.5, tipY + flameH * 0.35, cx + flameW, waxTopY - flameH * 0.35, cx, waxTopY - 6);
    ctx.fill();

    // 4. Gently Ascending Ember Sparks
    const dtSec = Math.min(delta, 100) * 0.001;
    for (const s of this.sparks) {
      s.yProgress = (s.yProgress + dtSec * s.speed) % 1;
      const sy = lerp(tipY, tipY - Math.min(180, this.height * 0.32), s.yProgress);
      const sx = cx + sway + Math.sin(t * 1.8 + s.phase) * 12 + s.xDrift * s.yProgress;
      const alpha = (1 - s.yProgress) * 0.55;
      ctx.fillStyle = `rgba(245, 110, 30, ${alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.size * (1 - s.yProgress * 0.45), 0, Math.PI * 2);
      ctx.fill();
    }

    // Compact theme-aware timer readout neatly anchored below plinth
    drawCanvasTimerBadge(
      ctx,
      cx,
      baseBottom + 22,
      this.remainingSeconds,
      this.totalSeconds,
      this.isTimedActive,
      palette,
      this.height
    );

    ctx.restore();
  }

  public destroy(): void {
    this.sparks = [];
  }
}
