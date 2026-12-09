import type { IScene } from '../SceneManager';
import { getTimerThemePalette, lerp, resolveVisualProgress } from './timerSceneUtils';

interface Bubble {
  xFrac: number;
  yOffset: number;
  radius: number;
  speed: number;
  alpha: number;
}

/**
 * Water clock (clepsydra) rising tide visualization synced to Wake Timer progress.
 */
export class TidalBasinScene implements IScene {
  public id = 'tidal-basin';
  public name = 'Water Clock Tide';

  private width = 0;
  private height = 0;
  private elapsed = 0;
  private timerProgress = 0;
  private isTimedActive = false;
  private bubbles: Bubble[] = [];

  public init(_ctx: CanvasRenderingContext2D, width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.elapsed = 0;
    this.bubbles = Array.from({ length: 22 }, (_, i) => ({
      xFrac: ((i * 37) % 94 + 3) / 100,
      yOffset: i / 22,
      radius: 1.5 + (i % 4) * 1.1,
      speed: 0.04 + (i % 5) * 0.018,
      alpha: 0.14 + (i % 3) * 0.08,
    }));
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

  private drawWaveLayer(
    ctx: CanvasRenderingContext2D,
    baseY: number,
    amplitude: number,
    freq: number,
    phase: number,
    topColor: string,
    bottomColor: string,
    strokeColor?: string
  ): void {
    const grad = ctx.createLinearGradient(0, baseY - amplitude, 0, this.height);
    grad.addColorStop(0, topColor);
    grad.addColorStop(1, bottomColor);

    ctx.beginPath();
    ctx.moveTo(0, this.height);
    const step = Math.max(8, Math.floor(this.width / 64));
    for (let x = 0; x <= this.width + step; x += step) {
      const y = baseY + Math.sin(x * freq + phase) * amplitude + Math.cos(x * freq * 0.55 - phase * 0.7) * (amplitude * 0.45);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    if (strokeColor) {
      ctx.beginPath();
      for (let x = 0; x <= this.width + step; x += step) {
        const y = baseY + Math.sin(x * freq + phase) * amplitude + Math.cos(x * freq * 0.55 - phase * 0.7) * (amplitude * 0.45);
        if (x === 0) ctx.moveTo(x, y);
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

    const waterLineY = lerp(this.height * 0.88, this.height * 0.14, progress);
    const waveAmp = Math.max(5, Math.min(18, this.height * 0.025));

    ctx.save();

    // Back warm amber wave
    this.drawWaveLayer(
      ctx,
      waterLineY - 4,
      waveAmp * 0.85,
      0.0042,
      t * 0.85,
      palette.isDark ? 'rgba(192, 133, 50, 0.16)' : 'rgba(192, 133, 50, 0.14)',
      palette.isDark ? 'rgba(245, 78, 0, 0.22)' : 'rgba(245, 78, 0, 0.16)'
    );

    // Front Cursor Orange primary wave with crisp meniscus line
    this.drawWaveLayer(
      ctx,
      waterLineY,
      waveAmp,
      0.0058,
      t * 1.25 + 1.4,
      palette.isDark ? 'rgba(245, 78, 0, 0.24)' : 'rgba(245, 78, 0, 0.18)',
      palette.isDark ? 'rgba(245, 78, 0, 0.42)' : 'rgba(245, 78, 0, 0.28)',
      'rgba(245, 78, 0, 0.55)'
    );

    // Buoyant bubbles inside the filled water basin
    const dtSec = Math.min(delta, 100) * 0.001;
    const depth = this.height - waterLineY;
    if (depth > 24) {
      for (const b of this.bubbles) {
        b.yOffset = (b.yOffset + dtSec * b.speed) % 1;
        const bx = b.xFrac * this.width + Math.sin(t * 1.5 + b.yOffset * 8) * 6;
        const by = this.height - b.yOffset * depth;
        if (by > waterLineY + 6) {
          ctx.beginPath();
          ctx.arc(bx, by, b.radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(245, 78, 0, ${b.alpha})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  }

  public destroy(): void {
    this.bubbles = [];
  }
}
