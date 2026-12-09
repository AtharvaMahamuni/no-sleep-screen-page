import type { IScene } from '../SceneManager';
import {
  drawCanvasTimerBadge,
  getTimerThemePalette,
  lerp,
  resolveVisualProgress,
} from './timerSceneUtils';

interface Bubble {
  xFrac: number;
  yOffset: number;
  radius: number;
  speed: number;
  alpha: number;
}

/**
 * Architectural Clepsydra (water clock) vessel with explicit start/end bounds,
 * graduated quarter-marks, and calm rising tide synced to Wake Timer progress.
 */
export class TidalBasinScene implements IScene {
  public id = 'tidal-basin';
  public name = 'Water Clock Tide';

  private width = 0;
  private height = 0;
  private elapsed = 0;
  private timerProgress = 0;
  private remainingSeconds = 0;
  private totalSeconds = 0;
  private isTimedActive = false;
  private bubbles: Bubble[] = [];

  public init(_ctx: CanvasRenderingContext2D, width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.elapsed = 0;
    this.bubbles = Array.from({ length: 20 }, (_, i) => ({
      xFrac: ((i * 37) % 90 + 5) / 100,
      yOffset: i / 20,
      radius: 1.4 + (i % 4) * 0.9,
      speed: 0.045 + (i % 5) * 0.018,
      alpha: 0.16 + (i % 3) * 0.08,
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

  private drawWaveLayer(
    ctx: CanvasRenderingContext2D,
    leftX: number,
    tankW: number,
    bottomY: number,
    baseY: number,
    amplitude: number,
    freq: number,
    phase: number,
    topColor: string,
    bottomColor: string,
    strokeColor?: string
  ): void {
    const grad = ctx.createLinearGradient(0, baseY - amplitude, 0, bottomY);
    grad.addColorStop(0, topColor);
    grad.addColorStop(1, bottomColor);

    ctx.beginPath();
    ctx.moveTo(leftX, bottomY);
    const step = Math.max(6, Math.floor(tankW / 48));
    for (let dx = 0; dx <= tankW + step; dx += step) {
      const x = leftX + dx;
      const y =
        baseY +
        Math.sin(dx * freq + phase) * amplitude +
        Math.cos(dx * freq * 0.55 - phase * 0.7) * (amplitude * 0.4);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(leftX + tankW, bottomY);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    if (strokeColor) {
      ctx.beginPath();
      for (let dx = 0; dx <= tankW + step; dx += step) {
        const x = leftX + dx;
        const y =
          baseY +
          Math.sin(dx * freq + phase) * amplitude +
          Math.cos(dx * freq * 0.55 - phase * 0.7) * (amplitude * 0.4);
        if (dx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  public render(ctx: CanvasRenderingContext2D, delta: number): void {
    this.elapsed += Math.min(delta, 100);
    const t = this.elapsed * 0.0012;
    const palette = getTimerThemePalette();
    const progress = resolveVisualProgress(this.timerProgress, this.isTimedActive, this.elapsed, 26000);

    const cx = this.width * 0.5;
    const cy = this.height * 0.48;
    const tankW = Math.min(this.width * 0.82, 560);
    const tankH = Math.min(this.height * 0.66, 460);
    const leftX = cx - tankW * 0.5;
    const rightX = cx + tankW * 0.5;
    const topY = cy - tankH * 0.5;
    const bottomY = cy + tankH * 0.5;
    const cornerRadius = Math.min(18, tankW * 0.04);

    // Explicit water travel between bottom floor and top limit line
    const usableBottom = bottomY - 4;
    const usableTop = topY + 12;
    const visualFill = Math.max(0.03, progress);
    const waterLineY = lerp(usableBottom, usableTop, visualFill);
    const waveAmp = Math.max(3, Math.min(11, tankH * 0.02));

    ctx.save();

    // 1. Subtle Glass Tank Backdrop
    ctx.beginPath();
    ctx.roundRect(leftX, topY, tankW, tankH, cornerRadius);
    ctx.fillStyle = palette.glassFill;
    ctx.fill();

    // 2. Clipped Water Waves & Buoyant Bubbles Inside Vessel Bounds
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(leftX + 1, topY + 1, tankW - 2, tankH - 2, Math.max(4, cornerRadius - 1));
    ctx.clip();

    this.drawWaveLayer(
      ctx,
      leftX,
      tankW,
      bottomY,
      waterLineY - 3,
      waveAmp * 0.8,
      0.009,
      t * 0.85,
      palette.isDark ? 'rgba(192, 133, 50, 0.2)' : 'rgba(192, 133, 50, 0.16)',
      palette.isDark ? 'rgba(245, 78, 0, 0.28)' : 'rgba(245, 78, 0, 0.2)'
    );

    this.drawWaveLayer(
      ctx,
      leftX,
      tankW,
      bottomY,
      waterLineY,
      waveAmp,
      0.012,
      t * 1.25 + 1.4,
      palette.isDark ? 'rgba(245, 78, 0, 0.32)' : 'rgba(245, 78, 0, 0.24)',
      palette.isDark ? 'rgba(245, 78, 0, 0.5)' : 'rgba(245, 78, 0, 0.34)',
      'rgba(245, 78, 0, 0.65)'
    );

    const dtSec = Math.min(delta, 100) * 0.001;
    const depth = bottomY - waterLineY;
    if (depth > 18) {
      for (const b of this.bubbles) {
        b.yOffset = (b.yOffset + dtSec * b.speed) % 1;
        const bx = leftX + b.xFrac * tankW + Math.sin(t * 1.6 + b.yOffset * 7) * 5;
        const by = bottomY - b.yOffset * depth;
        if (by > waterLineY + 5) {
          ctx.beginPath();
          ctx.arc(bx, by, b.radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(245, 78, 0, ${b.alpha})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    ctx.restore();

    // 3. Vessel Outline + Graduated Quarter-Level Scale Ticks (0%, 25%, 50%, 75%, 100%)
    ctx.beginPath();
    ctx.roundRect(leftX, topY, tankW, tankH, cornerRadius);
    ctx.strokeStyle = palette.frameStroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Target Full Line at Top Rim (END)
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = palette.frameStroke;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftX + 12, usableTop);
    ctx.lineTo(rightX - 12, usableTop);
    ctx.stroke();
    ctx.setLineDash([]);

    // Right & Left Architectural Tick Gauge
    ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'middle';
    const marks = [
      { frac: 0, label: '0%' },
      { frac: 0.25, label: '25%' },
      { frac: 0.5, label: '50%' },
      { frac: 0.75, label: '75%' },
      { frac: 1, label: 'END' },
    ];
    for (const m of marks) {
      const tickY = lerp(usableBottom, usableTop, m.frac);
      const isMajor = m.frac === 0 || m.frac === 0.5 || m.frac === 1;
      const tickLen = isMajor ? 10 : 6;
      const reached = visualFill >= m.frac;

      ctx.strokeStyle = reached ? palette.accentPrimary : palette.frameStroke;
      ctx.lineWidth = isMajor ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(rightX - tickLen, tickY);
      ctx.lineTo(rightX, tickY);
      ctx.moveTo(leftX, tickY);
      ctx.lineTo(leftX + tickLen, tickY);
      ctx.stroke();

      if (isMajor && tankW > 260) {
        ctx.fillStyle = reached ? palette.accentPrimary : palette.textMuted;
        ctx.textAlign = 'left';
        ctx.fillText(m.label, rightX + 8, tickY);
      }
    }

    // 4. Compact Theme-Aware Countdown Readout Anchored Below Vessel Base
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
    this.bubbles = [];
  }
}
