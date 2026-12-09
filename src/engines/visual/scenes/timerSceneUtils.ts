export interface TimerThemePalette {
  isDark: boolean;
  frameStroke: string;
  trackStroke: string;
  accentPrimary: string;
  accentWarm: string;
  softGlow: string;
  glassFill: string;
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
        frameStroke: 'rgba(247, 247, 244, 0.22)',
        trackStroke: 'rgba(247, 247, 244, 0.1)',
        accentPrimary: '#f54e00',
        accentWarm: '#c08532',
        softGlow: 'rgba(245, 78, 0, 0.24)',
        glassFill: 'rgba(255, 255, 255, 0.03)',
      }
    : {
        isDark: false,
        frameStroke: 'rgba(38, 37, 30, 0.16)',
        trackStroke: 'rgba(38, 37, 30, 0.08)',
        accentPrimary: '#f54e00',
        accentWarm: '#c08532',
        softGlow: 'rgba(245, 78, 0, 0.18)',
        glassFill: 'rgba(38, 37, 30, 0.02)',
      };
}

/**
 * Resolves displayed completion ratio: follows timer progress when active,
 * or glides in a gentle meditative breath/preview cycle when idle/infinite.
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
  return (Math.sin((elapsedMs / previewCycleMs) * Math.PI * 2 - Math.PI / 2) + 1) * 0.35 + 0.12;
}
