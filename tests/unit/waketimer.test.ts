import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { WakeTimerManager } from '../../src/engines/session/WakeTimerManager';

describe('WakeTimerManager', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('defaults to infinite mode cleanly', () => {
    const wt = new WakeTimerManager();
    const state = wt.getState();
    expect(state.isInfinite).toBe(true);
    expect(state.durationMinutes).toBeNull();
    expect(state.formattedTime).toBe('∞');
    expect(state.progress).toBe(0);
  });

  it('formats 25m, 50m, 120m, and custom minutes properly', () => {
    const wt = new WakeTimerManager();
    wt.setDuration(25);
    expect(wt.getState().formattedTime).toBe('25:00');
    expect(wt.getState().isInfinite).toBe(false);

    wt.setDuration(50);
    expect(wt.getState().formattedTime).toBe('50:00');

    wt.setDuration(120);
    expect(wt.getState().formattedTime).toBe('2:00:00');

    wt.setDuration(90);
    expect(wt.getState().formattedTime).toBe('1:30:00');
  });

  it('counts down progress accurately and invokes onComplete at zero', () => {
    const wt = new WakeTimerManager(1); // 60 seconds
    const onComplete = vi.fn();
    wt.onComplete(onComplete);

    wt.start();
    vi.advanceTimersByTime(30000);
    const mid = wt.getState();
    expect(mid.remainingSeconds).toBe(30);
    expect(mid.progress).toBeCloseTo(0.5, 2);

    vi.advanceTimersByTime(30000);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(wt.getState().isRunning).toBe(false);
    expect(wt.getState().remainingSeconds).toBe(60);
  });
});
