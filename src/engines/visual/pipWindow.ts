import type { WakeLockManager } from '../session/WakeLockManager';
import type { TimerManager, TimerState } from '../session/TimerManager';
import type { WakeTimerManager, WakeTimerState } from '../session/WakeTimerManager';
import type { WakeLockStatus } from '../../types';
import { createSceneById } from './scenes/registry';
import type { IScene } from './SceneManager';

export interface DocumentPiPOptions {
  timer: TimerManager;
  wakeTimer: WakeTimerManager;
  wakeLock: WakeLockManager;
  getActiveSceneId: () => string;
  onSceneSync?: (listener: (sceneId: string) => void) => () => void;
}

function formatTimerPhaseLabel(state: TimerState): string {
  if (state.mode === 'pomodoro') return `FOCUS • C${state.cycle}`;
  if (state.mode === 'shortBreak') return 'BREATHE ○';
  if (state.mode === 'longBreak') return 'REST ○';
  if (state.mode === 'sleep') return 'SLEEP';
  return 'TIMER';
}

function formatWakeStatusText(status: WakeLockStatus): string {
  if (status === 'active') return 'Screen Awake Active';
  if (status === 'requesting') return 'Connecting...';
  if (status === 'unsupported') return 'Wake Lock Unsupported';
  return 'Wake Lock Idle • Tap to Wake';
}

/**
 * Opens a Document Picture-in-Picture mini window.
 * Shows the active Pomodoro countdown when a timer is running,
 * and shows the live ambient background canvas animation when idle.
 */
export async function openDocumentPiP(options: DocumentPiPOptions): Promise<void> {
  if (!('documentPictureInPicture' in window)) {
    alert('Picture-in-Picture window is currently supported in Chromium-based desktop browsers.');
    return;
  }

  const pipWindow: Window = await (window as any).documentPictureInPicture.requestWindow({
    width: 340,
    height: 220,
  });

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  pipWindow.document.body.innerHTML = `
    <style>
      * { box-sizing: border-box; }
      body {
        margin: 0;
        height: 100vh;
        width: 100vw;
        overflow: hidden;
        position: relative;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        background: ${isDark ? '#121210' : '#f7f7f4'};
        color: ${isDark ? '#f7f7f4' : '#26251e'};
        user-select: none;
      }
      #pip-canvas {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        display: block;
        transition: opacity 0.35s ease;
      }
      body.timer-running #pip-canvas {
        opacity: 0.25;
      }
      .pip-timer-stage {
        position: relative;
        z-index: 2;
        height: 100%;
        display: none;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 16px;
      }
      body.timer-running .pip-timer-stage {
        display: flex;
      }
      .pip-mode-tag {
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        color: #f54e00;
      }
      .pip-timer-digits {
        margin: 0;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 2.35rem;
        font-weight: 700;
        letter-spacing: 0.03em;
        font-variant-numeric: tabular-nums;
      }
      .pip-wake-pill {
        position: fixed;
        bottom: 12px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 3;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 12px;
        border-radius: 9999px;
        border: 1px solid ${isDark ? 'rgba(255,255,255,0.14)' : 'rgba(38,37,30,0.12)'};
        background: ${isDark ? 'rgba(24,23,19,0.72)' : 'rgba(255,255,255,0.78)'};
        backdrop-filter: blur(10px);
        color: ${isDark ? '#e6e4dc' : '#26251e'};
        font-size: 0.75rem;
        font-weight: 500;
        cursor: pointer;
        white-space: nowrap;
      }
      .pip-wake-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #807d72;
      }
      .pip-wake-dot[data-status="active"] {
        background: #f54e00;
        box-shadow: 0 0 8px rgba(245, 78, 0, 0.75);
      }
    </style>
    <canvas id="pip-canvas" aria-hidden="true"></canvas>
    <div class="pip-timer-stage" aria-live="polite">
      <span id="pip-mode-tag" class="pip-mode-tag">FOCUS</span>
      <h2 id="pip-timer" class="pip-timer-digits">25:00</h2>
    </div>
    <button id="pip-wake-btn" class="pip-wake-pill" type="button" title="Toggle Screen Wake Lock">
      <span id="pip-wake-dot" class="pip-wake-dot" data-status="idle"></span>
      <span id="pip-wake-label">Wake Lock Idle</span>
    </button>
  `;

  const pipCanvas = pipWindow.document.getElementById('pip-canvas') as HTMLCanvasElement | null;
  const pipCtx = pipCanvas?.getContext('2d', { alpha: true }) ?? null;
  const pipTimerEl = pipWindow.document.getElementById('pip-timer');
  const pipModeEl = pipWindow.document.getElementById('pip-mode-tag');
  const pipWakeBtn = pipWindow.document.getElementById('pip-wake-btn');
  const pipWakeDot = pipWindow.document.getElementById('pip-wake-dot');
  const pipWakeLabel = pipWindow.document.getElementById('pip-wake-label');

  let scene: IScene | null = null;
  let activeSceneId = '';
  let rafId: number | null = null;
  let lastTime = performance.now();
  let width = 340;
  let height = 220;
  let dpr = 1;

  const resizeCanvas = () => {
    if (!pipCanvas || !pipCtx) return;
    width = pipWindow.innerWidth || 340;
    height = pipWindow.innerHeight || 220;
    dpr = Math.min(pipWindow.devicePixelRatio || 1, 2);
    pipCanvas.width = Math.floor(width * dpr);
    pipCanvas.height = Math.floor(height * dpr);
    pipCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scene?.resize(width, height, dpr);
  };

  const mountScene = (sceneId: string) => {
    if (!pipCtx || activeSceneId === sceneId) return;
    activeSceneId = sceneId;
    scene?.destroy();
    scene = createSceneById(sceneId);
    scene.init(pipCtx, width, height, dpr);
    const wakeState = options.wakeTimer.getState();
    scene.onTimerProgress?.(
      wakeState.progress,
      wakeState.remainingSeconds,
      wakeState.totalSeconds,
      !wakeState.isInfinite && wakeState.isRunning
    );
    pipCtx.clearRect(0, 0, width, height);
    scene.render(pipCtx, 16);
  };

  const renderLoop = (now: number) => {
    const delta = Math.min(now - lastTime, 100);
    lastTime = now;
    if (pipCtx && scene) {
      pipCtx.clearRect(0, 0, width, height);
      scene.render(pipCtx, delta);
    }
    rafId = pipWindow.requestAnimationFrame(renderLoop);
  };

  resizeCanvas();
  mountScene(options.getActiveSceneId());
  if (!prefersReducedMotion) {
    lastTime = performance.now();
    rafId = pipWindow.requestAnimationFrame(renderLoop);
  }

  pipWindow.addEventListener('resize', resizeCanvas);
  pipWakeBtn?.addEventListener('click', () => options.wakeLock.toggle());

  const updateWakeLabel = (status: WakeLockStatus, wakeState: WakeTimerState) => {
    if (pipWakeDot) pipWakeDot.setAttribute('data-status', status);
    if (!pipWakeLabel) return;
    if (status === 'active' && !wakeState.isInfinite) {
      pipWakeLabel.textContent = `Awake • ${wakeState.formattedTime}`;
      return;
    }
    pipWakeLabel.textContent = formatWakeStatusText(status);
  };

  let latestWakeStatus = options.wakeLock.getStatus();
  let latestWakeState = options.wakeTimer.getState();
  updateWakeLabel(latestWakeStatus, latestWakeState);

  const unsubscribeWake = options.wakeLock.onStatusChange(status => {
    latestWakeStatus = status;
    updateWakeLabel(latestWakeStatus, latestWakeState);
  });

  const unsubscribeWakeTimer = options.wakeTimer.onTick(wakeState => {
    latestWakeState = wakeState;
    updateWakeLabel(latestWakeStatus, latestWakeState);
    scene?.onTimerProgress?.(
      wakeState.progress,
      wakeState.remainingSeconds,
      wakeState.totalSeconds,
      !wakeState.isInfinite && wakeState.isRunning
    );
  });

  const syncTimer = (state: TimerState) => {
    pipWindow.document.body.classList.toggle('timer-running', state.isRunning);
    if (pipTimerEl) pipTimerEl.textContent = state.formattedTime;
    if (pipModeEl) pipModeEl.textContent = formatTimerPhaseLabel(state);
  };
  const unsubscribeTick = options.timer.onTick(syncTimer);
  const unsubscribeScene = options.onSceneSync?.(nextId => mountScene(nextId));

  pipWindow.addEventListener('pagehide', () => {
    if (rafId !== null) pipWindow.cancelAnimationFrame(rafId);
    pipWindow.removeEventListener('resize', resizeCanvas);
    unsubscribeTick();
    unsubscribeWake();
    unsubscribeWakeTimer();
    unsubscribeScene?.();
    scene?.destroy();
    scene = null;
  });
}
