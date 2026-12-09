export interface TimerThemePalette {
  isDark: boolean;
  frameStroke: string;
  trackStroke: string;
  accentPrimary: string;
  accentWarm: string;
  softGlow: string;
  glassFill: string;
  textPrimary: string;
  textMuted: string;
}

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Resolves DESIGN.md-faithful surface/ink/accent tokens for timer canvas scenes. */
export function getTimerThemePalette(): TimerThemePalette {
  const isDark =
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-theme') === 'dark';

  return isDark
    ? {
        isDark: true,
        frameStroke: 'rgba(247, 247, 244, 0.24)',
        trackStroke: 'rgba(247, 247, 244, 0.1)',
        accentPrimary: '#f54e00',
        accentWarm: '#c08532',
        softGlow: 'rgba(245, 78, 0, 0.24)',
        glassFill: 'rgba(255, 255, 255, 0.03)',
        textPrimary: '#f7f7f4',
        textMuted: '#b5b2a6',
      }
    : {
        isDark: false,
        frameStroke: 'rgba(38, 37, 30, 0.2)',
        trackStroke: 'rgba(38, 37, 30, 0.09)',
        accentPrimary: '#f54e00',
        accentWarm: '#c08532',
        softGlow: 'rgba(245, 78, 0, 0.18)',
        glassFill: 'rgba(38, 37, 30, 0.02)',
        textPrimary: '#26251e',
        textMuted: '#4e4c44',
      };
}

/**
 * Resolves displayed completion ratio: follows timer progress when active,
 * or glides in a gentle meditative preview cycle when infinite or idle preview.
 */
export function resolveVisualProgress(
  timerProgress: number,
  isTimedActive: boolean,
  elapsedMs: number,
  previewCycleMs: number = 22000
): number {
  if (isTimedActive || timerProgress > 0) {
    return clamp01(timerProgress);
  }
  return (Math.sin((elapsedMs / previewCycleMs) * Math.PI * 2 - Math.PI / 2) + 1) * 0.32 + 0.14;
}

export function formatCanvasDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Draws a compact, high-contrast theme-aware countdown readout anchored near a timer visual.
 */
export function drawCanvasTimerBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  remainingSeconds: number,
  totalSeconds: number,
  isTimedActive: boolean,
  palette: TimerThemePalette,
  viewportHeight?: number
): void {
  if (totalSeconds <= 0) return;
  if (viewportHeight !== undefined && y + 38 > viewportHeight) return;

  const label = formatCanvasDuration(remainingSeconds);
  ctx.save();
  ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  const textWidth = ctx.measureText(label).width;
  const dotRadius = 3;
  const gap = 7;
  const pillW = textWidth + gap + dotRadius * 2 + 20;
  const pillH = 24;

  // Subtle architectural pill backing matching current canvas theme
  ctx.fillStyle = palette.isDark ? 'rgba(24, 23, 21, 0.72)' : 'rgba(255, 255, 255, 0.78)';
  ctx.strokeStyle = palette.frameStroke;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(cx - pillW * 0.5, y - pillH * 0.5, pillW, pillH, pillH * 0.5);
  ctx.fill();
  ctx.stroke();

  // Status dot (Cursor Orange when live, muted when paused/ready)
  const contentLeft = cx - (textWidth + gap + dotRadius * 2) * 0.5;
  ctx.fillStyle = isTimedActive ? palette.accentPrimary : palette.textMuted;
  ctx.beginPath();
  ctx.arc(contentLeft + dotRadius, y, dotRadius, 0, Math.PI * 2);
  ctx.fill();

  // Crisp countdown numerals
  ctx.fillStyle = palette.textPrimary;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, contentLeft + dotRadius * 2 + gap, y + 0.5);
  ctx.restore();
}
