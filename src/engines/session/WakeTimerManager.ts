export interface WakeTimerState {
  durationMinutes: number | null; // null = Infinity (indefinite wake lock)
  isInfinite: boolean;
  isRunning: boolean;
  totalSeconds: number;
  remainingSeconds: number;
  progress: number; // 0 at start -> 1 at completion (0 in infinite mode)
  formattedTime: string;
}

export type WakeTimerTickCallback = (state: WakeTimerState) => void;
export type WakeTimerCompleteCallback = () => void;

/**
 * Wall-clock countdown controller scoped to the Screen Wake Lock session.
 * Supports Infinite wake lock as well as finite durations (25m, 50m, 120m, custom).
 */
export class WakeTimerManager {
  private durationMinutes: number | null = null;
  private totalSeconds: number = 0;
  private remainingSeconds: number = 0;
  private isRunning: boolean = false;
  private targetTimestamp: number = 0;
  private intervalId: ReturnType<typeof setInterval> | null = null;

  private tickListeners: WakeTimerTickCallback[] = [];
  private completeListeners: WakeTimerCompleteCallback[] = [];

  constructor(initialMinutes: number | null = null) {
    this.setDuration(initialMinutes);
  }

  /** Sets the wake lock duration in minutes, or null for infinite duration. */
  public setDuration(minutes: number | null): void {
    const wasRunning = this.isRunning;
    this.clearInterval();

    if (minutes === null) {
      this.durationMinutes = null;
      this.totalSeconds = 0;
      this.remainingSeconds = 0;
      this.isRunning = wasRunning;
      this.notifyTick();
      return;
    }

    const clamped = Math.max(1, Math.min(1440, Math.round(minutes)));
    this.durationMinutes = clamped;
    this.totalSeconds = clamped * 60;
    this.remainingSeconds = this.totalSeconds;

    if (wasRunning) {
      this.isRunning = false;
      this.start();
    } else {
      this.notifyTick();
    }
  }

  /** Starts or resumes the active wake timer countdown cleanly from remaining seconds. */
  public start(): void {
    if (this.durationMinutes === null) {
      this.isRunning = true;
      this.notifyTick();
      return;
    }

    if (this.remainingSeconds <= 0) {
      this.remainingSeconds = this.totalSeconds;
    }

    this.clearInterval();
    this.isRunning = true;
    this.targetTimestamp = Date.now() + this.remainingSeconds * 1000;
    this.intervalId = setInterval(() => this.tick(), 250);
    this.notifyTick();
  }

  /** Stops countdown and resets remaining time back to configured preset duration. */
  public stopAndReset(): void {
    this.clearInterval();
    this.isRunning = false;
    this.remainingSeconds = this.totalSeconds;
    this.notifyTick();
  }

  public getState(): WakeTimerState {
    const isInfinite = this.durationMinutes === null;
    const progress =
      !isInfinite && this.totalSeconds > 0
        ? Math.min(1, Math.max(0, (this.totalSeconds - this.remainingSeconds) / this.totalSeconds))
        : 0;

    return {
      durationMinutes: this.durationMinutes,
      isInfinite,
      isRunning: this.isRunning,
      totalSeconds: this.totalSeconds,
      remainingSeconds: this.remainingSeconds,
      progress,
      formattedTime: isInfinite ? '∞' : this.formatDuration(this.remainingSeconds),
    };
  }

  public onTick(callback: WakeTimerTickCallback): () => void {
    this.tickListeners.push(callback);
    callback(this.getState());
    return () => {
      this.tickListeners = this.tickListeners.filter(cb => cb !== callback);
    };
  }

  public onComplete(callback: WakeTimerCompleteCallback): () => void {
    this.completeListeners.push(callback);
    return () => {
      this.completeListeners = this.completeListeners.filter(cb => cb !== callback);
    };
  }

  private tick(): void {
    if (!this.isRunning || this.durationMinutes === null) return;

    const remainingMs = Math.max(0, this.targetTimestamp - Date.now());
    this.remainingSeconds = Math.ceil(remainingMs / 1000);
    this.notifyTick();

    if (this.remainingSeconds <= 0) {
      this.stopAndReset();
      this.completeListeners.forEach(cb => cb());
    }
  }

  private clearInterval(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private notifyTick(): void {
    const state = this.getState();
    this.tickListeners.forEach(cb => cb(state));
  }

  private formatDuration(totalSeconds: number): string {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
}
