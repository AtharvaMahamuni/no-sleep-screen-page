import type { IScene } from '../SceneManager';
import {
  clamp01,
  drawCanvasTimerBadge,
  getTimerThemePalette,
  resolveVisualProgress,
} from './timerSceneUtils';

/**
 * Precision astronomical dial showing remaining timer arc, orbiting ember, and readout.
 */
export class SolarArcScene implements IScene {
  public id = 'solar-arc';
  public name = 'Solar Dial';

  private width = 0;
  private height = 0;
  private elapsed = 0;
  private timerProgress = 0;
  private remainingSeconds = 0;
  private totalSeconds = 0;
  private isTimedActive = false;

  public init(_ctx: CanvasRenderingContext2D, width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.elapsed = 0;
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
    const palette = getTimerThemePalette();
    const progress = resolveVisualProgress(this.timerProgress, this.isTimedActive, this.elapsed, 24000);
    const remaining = clamp01(1 - progress);

    const cx = this.width * 0.5;
    const cy = this.height * 0.48;
    const radius = Math.min(this.width, this.height) * 0.33;
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + Math.PI * 2 * remaining;

    ctx.save();

    // 1. Hairline Track Circle
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = palette.trackStroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 2. Architectural Dial Ticks (12 major marks + 60 fine subdivisions)
    for (let i = 0; i < 60; i++) {
      const isMajor = i % 5 === 0;
      const angle = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const innerR = radius - (isMajor ? 10 : 4);
      const outerR = radius + (isMajor ? 3 : 0);

      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
      ctx.lineTo(cx + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR);
      ctx.strokeStyle = isMajor ? palette.frameStroke : palette.trackStroke;
      ctx.lineWidth = isMajor ? 1.5 : 1;
      ctx.stroke();
    }

    // 3. Active Countdown Progress Arc
    if (remaining > 0.003) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, startAngle, endAngle);
      ctx.strokeStyle = palette.accentPrimary;
      ctx.lineWidth = Math.max(2.5, radius * 0.028);
      ctx.lineCap = 'round';
      ctx.stroke();

      // Orbiting Solar Ember Head + Soft Corona
      const headX = cx + Math.cos(endAngle) * radius;
      const headY = cy + Math.sin(endAngle) * radius;
      const pulse = 1 + 0.14 * Math.sin(this.elapsed * 0.003);

      const corona = ctx.createRadialGradient(headX, headY, 2, headX, headY, 22 * pulse);
      corona.addColorStop(0, 'rgba(245, 78, 0, 0.75)');
      corona.addColorStop(0.5, 'rgba(192, 133, 50, 0.25)');
      corona.addColorStop(1, 'rgba(245, 78, 0, 0)');
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(headX, headY, 22 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.accentPrimary;
      ctx.beginPath();
      ctx.arc(headX, headY, Math.max(4, radius * 0.036), 0, Math.PI * 2);
      ctx.fill();
    }

    // Compact theme-aware timer readout anchored below dial perimeter
    drawCanvasTimerBadge(
      ctx,
      cx,
      cy + radius + 22,
      this.remainingSeconds,
      this.totalSeconds,
      this.isTimedActive,
      palette,
      this.height
    );

    ctx.restore();
  }

  public destroy(): void {}
}
