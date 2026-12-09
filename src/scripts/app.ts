import { WakeLockManager } from '../engines/session/WakeLockManager';
import { TimerManager } from '../engines/session/TimerManager';
import { WakeTimerManager } from '../engines/session/WakeTimerManager';
import { SceneManager } from '../engines/visual/SceneManager';
import { registerAllScenes } from '../engines/visual/scenes/registry';
import { openDocumentPiP } from '../engines/visual/pipWindow';
import { AudioEngine } from '../engines/audio/AudioEngine';
import { PreferencesEngine } from '../engines/preferences/PreferencesEngine';
import { trackEvent, trackWakeLockStatus } from '../engines/analytics';
import type { FeatureFlags, TimerThemeId, WakeLockStatus } from '../types';

export class NoSleepApp {
  private wakeLock = new WakeLockManager();
  private wakeTimer = new WakeTimerManager();
  private timer = new TimerManager();
  private prefs = new PreferencesEngine();
  private audio = new AudioEngine();
  private sceneManager: SceneManager | null = null;
  private currentSceneId: string = 'galaxy';
  private sceneListeners: Set<(sceneId: string) => void> = new Set();
  private refreshAutoHide: (() => void) | null = null;
  private lastWakeLockSource: string = 'unknown';
  private prevWakeLockStatus: WakeLockStatus = 'idle';

  constructor() {}

  public init(): void {
    // 1. Initialize Visual Scene Manager
    const canvas = document.getElementById('ambient-canvas') as HTMLCanvasElement;
    if (canvas) {
      this.sceneManager = new SceneManager(canvas);
      registerAllScenes(this.sceneManager);
    }

    // 2. Apply saved theme, low power mode, feature visibility & check URL hash
    const initialPrefs = this.prefs.getPreferences();
    this.prefs.applyTheme(initialPrefs.theme);
    this.sceneManager?.setLowPowerMode(initialPrefs.lowPowerMode);
    this.applyFeatureFlags();

    const activePreset = this.prefs.getActivePreset();
    this.applyPreset(activePreset, true);

    // 3. Setup UI bindings
    this.bindWakeLockUI();
    this.bindWakeTimerUI();
    this.bindTimerUI();
    this.bindAudioMixerUI();
    this.bindModalsUI();
    this.bindSettingsUI();
    this.bindThemeUI();
    this.bindPresetSelectors();
    this.bindFullscreenAndPiP();
    this.bindShareButton();

    // Check URL preset hash on load
    if (window.location.hash) {
      const decoded = this.prefs.decodePresetFromHash(window.location.hash);
      if (decoded && decoded.sceneId) {
        this.switchVisualScene(decoded.sceneId);
        if (decoded.sounds) this.audio.applyPresetSounds(decoded.sounds);
      }
    }
  }

  private switchVisualScene(sceneId: string, deferAnimation: boolean = false): void {
    this.currentSceneId = sceneId;
    this.sceneManager?.switchScene(sceneId, deferAnimation);
    this.sceneListeners.forEach(cb => cb(sceneId));
  }

  private applyPreset(preset: any, deferAnimation: boolean = false): void {
    if (preset.sceneId) {
      this.switchVisualScene(preset.sceneId, deferAnimation);
    }
    if (preset.sounds) {
      this.audio.applyPresetSounds(preset.sounds);
    }
    if (preset.masterVolume !== undefined) {
      this.audio.setMasterVolume(preset.masterVolume);
    }
  }

  private bindWakeLockUI(): void {
    // Header controls
    const headerBtn = document.getElementById('wakelock-toggle-btn');
    const headerBadge = document.getElementById('wakelock-status-badge');
    const headerLabel = document.getElementById('wakelock-status-text');

    // Hero controls
    const heroBtn = document.getElementById('hero-wakelock-toggle-btn');
    const heroBadge = document.getElementById('hero-wakelock-status-badge');
    const heroStatusText = document.getElementById('hero-wakelock-status-text');
    const heroBtnLabel = document.getElementById('hero-btn-label');
    const heroBtnSub = document.getElementById('hero-btn-sub');

    const toggle = (source: string) => {
      this.lastWakeLockSource = source;
      this.wakeLock.toggle();
    };

    headerBtn?.addEventListener('click', () => toggle('header_pill'));
    heroBtn?.addEventListener('click', () => toggle('hero_button'));

    // Keyboard shortcut: Space or W key
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (isInput) return;

      if (e.code === 'Space' && (target === document.body || target === document.documentElement || target.id === 'ambient-canvas')) {
        e.preventDefault();
        toggle('keyboard');
      } else if ((e.key === 'w' || e.key === 'W') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        toggle('keyboard');
      }
    });

    this.wakeLock.onStatusChange(status => {
      trackWakeLockStatus(status, this.prevWakeLockStatus, this.lastWakeLockSource);
      this.prevWakeLockStatus = status;

      // 1. Update Header Pill (respecting locale strings via dataset)
      if (headerBadge) headerBadge.setAttribute('data-status', status);
      if (headerBtn) {
        const hd = headerBtn.dataset;
        if (status === 'active') {
          headerBtn.classList.add('active');
          if (headerLabel) headerLabel.textContent = hd.labelActive || 'Active ●';
        } else if (status === 'requesting') {
          if (headerLabel) headerLabel.textContent = hd.labelRequesting || 'Connecting...';
        } else if (status === 'unsupported') {
          headerBtn.classList.remove('active');
          if (headerLabel) headerLabel.textContent = hd.labelUnsupported || 'Unsupported';
        } else {
          headerBtn.classList.remove('active');
          if (headerLabel) headerLabel.textContent = hd.labelIdle || 'Idle ○';
        }
      }

      // 2. Update Hero Wake Card (respecting locale strings via dataset)
      if (heroBadge) heroBadge.setAttribute('data-status', status);
      if (heroBtn) {
        const fd = heroBtn.dataset;
        if (status === 'active') {
          heroBtn.classList.add('active');
          if (heroStatusText) heroStatusText.textContent = (fd.statusActive || 'ACTIVE ●').toUpperCase();
          if (heroBtnLabel) heroBtnLabel.textContent = fd.titleActive || 'Screen Awake is Active';
          if (heroBtnSub) heroBtnSub.textContent = fd.subActive || 'Display will stay on while this tab is open • Tap to release';
        } else if (status === 'requesting') {
          if (heroStatusText) heroStatusText.textContent = (fd.statusRequesting || 'CONNECTING...').toUpperCase();
          if (heroBtnLabel) heroBtnLabel.textContent = fd.titleRequesting || 'Activating Screen Wake...';
          if (heroBtnSub) heroBtnSub.textContent = 'Screen Wake Lock API';
        } else if (status === 'unsupported') {
          heroBtn.classList.remove('active');
          if (heroStatusText) heroStatusText.textContent = (fd.statusUnsupported || 'UNSUPPORTED').toUpperCase();
          if (heroBtnLabel) heroBtnLabel.textContent = fd.titleUnsupported || 'Wake Lock Unsupported';
          if (heroBtnSub) heroBtnSub.textContent = 'Your browser does not support the Screen Wake Lock API.';
        } else {
          heroBtn.classList.remove('active');
          if (heroStatusText) heroStatusText.textContent = (fd.statusIdle || 'IDLE ○').toUpperCase();
          if (heroBtnLabel) heroBtnLabel.textContent = fd.titleIdle || 'Keep Screen Awake';
          if (heroBtnSub) heroBtnSub.textContent = fd.subIdle || 'Prevents your screen from sleeping, dimming, or locking.';
        }
      }

      // Sync countdown timer & idle auto-hide behavior whenever Wake Lock status changes
      if (status === 'active') {
        this.wakeTimer.start();
      } else if (status !== 'requesting') {
        this.wakeTimer.stopAndReset();
      }

      const wakeState = this.wakeTimer.getState();
      if (status === 'active' && !wakeState.isInfinite && headerLabel && headerBtn) {
        headerLabel.textContent = `${headerBtn.dataset.labelActive || 'Active ●'} ${wakeState.formattedTime}`;
      }

      this.refreshAutoHide?.();
    });
  }

  private bindWakeTimerUI(): void {
    const durationPills = document.querySelectorAll<HTMLButtonElement>('.duration-pill[data-wake-minutes]');
    const customBtn = document.getElementById('wake-custom-btn') as HTMLButtonElement | null;
    const customRow = document.getElementById('wake-custom-row');
    const customInput = document.getElementById('wake-custom-input') as HTMLInputElement | null;
    const customApplyBtn = document.getElementById('wake-custom-apply-btn');
    const themeRow = document.getElementById('wake-theme-row');
    const themeChips = document.querySelectorAll<HTMLButtonElement>('.theme-chip[data-timer-theme]');
    const heroTimerReadout = document.getElementById('hero-wake-timer-readout');
    const headerBtn = document.getElementById('wakelock-toggle-btn');
    const headerLabel = document.getElementById('wakelock-status-text');

    const syncDurationButtons = (minutes: number | null) => {
      const matchedPreset = ['25', '50', '120'].includes(String(minutes));
      durationPills.forEach(pill => {
        const val = pill.dataset.wakeMinutes;
        const isActive = minutes === null ? val === 'inf' : val === String(minutes);
        pill.classList.toggle('active', isActive);
        pill.setAttribute('aria-pressed', String(isActive));
      });

      const isCustom = minutes !== null && !matchedPreset;
      if (customBtn) {
        customBtn.classList.toggle('active', isCustom);
        customBtn.setAttribute('aria-pressed', String(isCustom));
        customBtn.textContent = isCustom ? `${minutes}m` : 'Custom';
      }

      if (themeRow) {
        themeRow.hidden = minutes === null;
      }
    };

    const syncThemeButtons = (themeId: TimerThemeId) => {
      themeChips.forEach(chip => {
        const isActive = chip.dataset.timerTheme === themeId;
        chip.classList.toggle('active', isActive);
        chip.setAttribute('aria-pressed', String(isActive));
      });
    };

    const applySelectedDuration = (minutes: number | null, deferAnimation: boolean = false) => {
      this.prefs.setWakeDuration(minutes);
      this.wakeTimer.setDuration(minutes);
      syncDurationButtons(minutes);

      if (minutes === null) {
        if (customRow) customRow.hidden = true;
        customBtn?.setAttribute('aria-expanded', 'false');
        const activePreset = this.prefs.getActivePreset();
        if (activePreset?.sceneId) {
          this.switchVisualScene(activePreset.sceneId, deferAnimation);
        }
      } else {
        const themeId = this.prefs.getPreferences().wakeTimerTheme || 'sand-hourglass';
        syncThemeButtons(themeId);
        this.switchVisualScene(themeId, deferAnimation);
      }
    };

    // Hydrate from saved preferences
    const savedPrefs = this.prefs.getPreferences();
    syncThemeButtons(savedPrefs.wakeTimerTheme || 'sand-hourglass');
    applySelectedDuration(savedPrefs.wakeDurationMinutes ?? null, true);

    durationPills.forEach(pill => {
      pill.addEventListener('click', () => {
        const raw = pill.dataset.wakeMinutes;
        const mins = raw === 'inf' ? null : parseInt(raw || '25', 10);
        if (customRow) customRow.hidden = true;
        customBtn?.setAttribute('aria-expanded', 'false');
        applySelectedDuration(mins);
        trackEvent('wake_timer_duration_selected', { duration_minutes: mins ?? 'infinity' });
      });
    });

    customBtn?.addEventListener('click', () => {
      if (!customRow) return;
      const willOpen = customRow.hidden;
      customRow.hidden = !willOpen;
      customBtn.setAttribute('aria-expanded', String(willOpen));
      if (willOpen && customInput) {
        const cur = this.prefs.getPreferences().wakeDurationMinutes;
        if (cur && ![25, 50, 120].includes(cur)) customInput.value = String(cur);
        customInput.focus();
      }
    });

    const commitCustomMinutes = () => {
      if (!customInput) return;
      const parsed = parseInt(customInput.value, 10);
      if (Number.isNaN(parsed) || parsed < 1) return;
      const clamped = Math.min(1440, parsed);
      customInput.value = String(clamped);
      if (customRow) customRow.hidden = true;
      customBtn?.setAttribute('aria-expanded', 'false');
      applySelectedDuration(clamped);
      trackEvent('wake_timer_duration_selected', { duration_minutes: clamped, custom: true });
    };

    customApplyBtn?.addEventListener('click', commitCustomMinutes);
    customInput?.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitCustomMinutes();
      }
    });

    themeChips.forEach(chip => {
      chip.addEventListener('click', () => {
        const themeId = chip.dataset.timerTheme as TimerThemeId | undefined;
        if (!themeId) return;
        this.prefs.setWakeTimerTheme(themeId);
        syncThemeButtons(themeId);
        this.switchVisualScene(themeId);
        trackEvent('wake_timer_theme_selected', { theme_id: themeId });
      });
    });

    this.wakeTimer.onTick(state => {
      if (heroTimerReadout) {
        heroTimerReadout.hidden = state.isInfinite;
        heroTimerReadout.textContent = state.formattedTime;
      }

      if (this.wakeLock.getStatus() === 'active' && headerLabel && headerBtn) {
        const activeBase = headerBtn.dataset.labelActive || 'Active ●';
        headerLabel.textContent = state.isInfinite ? activeBase : `${activeBase} ${state.formattedTime}`;
      }

      this.sceneManager?.setTimerProgress(
        state.progress,
        state.remainingSeconds,
        state.totalSeconds,
        !state.isInfinite && state.isRunning
      );
    });

    this.wakeTimer.onComplete(() => {
      this.wakeLock.release();
      trackEvent('wake_timer_complete', {
        duration_minutes: this.prefs.getPreferences().wakeDurationMinutes ?? 'infinity',
      });
    });
  }

  private bindModalsUI(): void {
    const modals: Array<[string, string, string]> = [
      ['sound-mixer-modal', 'open-mixer-btn', 'close-mixer-btn'],
      ['timer-modal', 'open-timer-modal-btn', 'close-timer-modal-btn'],
      ['settings-modal', 'open-settings-btn', 'close-settings-btn'],
    ];

    const closeAllModals = () => {
      modals.forEach(([modalId]) => {
        const modal = document.getElementById(modalId);
        if (modal) {
          modal.classList.remove('open');
          modal.setAttribute('aria-hidden', 'true');
        }
      });
    };

    modals.forEach(([modalId, openId, closeId]) => {
      const modal = document.getElementById(modalId);
      const openBtn = document.getElementById(openId);
      const closeBtn = document.getElementById(closeId);

      openBtn?.addEventListener('click', () => {
        closeAllModals();
        if (modal) {
          modal.classList.add('open');
          modal.setAttribute('aria-hidden', 'false');
        }
      });

      const closeThis = () => {
        if (modal) {
          modal.classList.remove('open');
          modal.setAttribute('aria-hidden', 'true');
        }
        this.refreshAutoHide?.();
      };

      closeBtn?.addEventListener('click', closeThis);
      modal?.addEventListener('click', e => {
        if (e.target === modal) closeThis();
      });
    });

    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        closeAllModals();
        this.refreshAutoHide?.();
      }
    });
  }

  private bindSettingsUI(): void {
    const prefs = this.prefs.getPreferences();

    const flagInputs = document.querySelectorAll<HTMLInputElement>('input[data-feature-flag]');
    flagInputs.forEach(input => {
      const key = input.dataset.featureFlag as keyof FeatureFlags | undefined;
      if (!key) return;
      input.checked = Boolean(prefs.features[key]);

      input.addEventListener('change', () => {
        this.prefs.setFeatureFlag(key, input.checked);
        this.applyFeatureFlags();
        this.refreshAutoHide?.();
        trackEvent('setting_feature_flag_change', { flag: key, enabled: input.checked });
      });
    });

    const lowPowerInput = document.getElementById('setting-low-power') as HTMLInputElement | null;
    if (lowPowerInput) {
      lowPowerInput.checked = prefs.lowPowerMode;
      lowPowerInput.addEventListener('change', () => {
        this.prefs.setLowPowerMode(lowPowerInput.checked);
        this.sceneManager?.setLowPowerMode(lowPowerInput.checked);
        trackEvent('setting_low_power_change', { enabled: lowPowerInput.checked });
      });
    }
  }

  private applyFeatureFlags(): void {
    const { features } = this.prefs.getPreferences();
    const atmosphereBar = document.getElementById('atmosphere-bar');
    const soundCluster = document.getElementById('sound-cluster');
    const timerCluster = document.getElementById('timer-cluster');
    const toolsCluster = document.getElementById('tools-cluster');
    const controlsDock = document.getElementById('controls-dock');
    const controlsWrapper = document.getElementById('controls-bar-wrapper');

    if (atmosphereBar) atmosphereBar.hidden = !features.showAtmosphere;
    if (soundCluster) soundCluster.hidden = !features.showAmbientSound;
    if (timerCluster) timerCluster.hidden = !features.showPomodoro;
    if (toolsCluster) toolsCluster.hidden = !features.showUtilityTools;

    const hasDockClusters = features.showAmbientSound || features.showPomodoro || features.showUtilityTools;
    if (controlsDock) controlsDock.hidden = !hasDockClusters;
    if (controlsWrapper) controlsWrapper.hidden = !features.showAtmosphere && !hasDockClusters;
  }

  private bindThemeUI(): void {
    const themeBtn = document.getElementById('theme-toggle-btn');
    if (!themeBtn) return;

    themeBtn.addEventListener('click', () => {
      const currentTheme = this.prefs.getPreferences().theme;
      const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
      this.prefs.setTheme(newTheme);
      this.prefs.applyTheme(newTheme);
    });
  }

  private bindTimerUI(): void {
    const timerText = document.getElementById('timer-display');
    const timerTag = document.getElementById('timer-mode-tag');
    const startPauseBtn = document.getElementById('timer-start-pause-btn');
    const resetBtn = document.getElementById('timer-reset-btn');
    const pomodoroBtn = document.getElementById('timer-mode-pomodoro');
    const breakBtn = document.getElementById('timer-mode-break');
    const longBreakBtn = document.getElementById('timer-mode-longbreak');
    const profile25Btn = document.getElementById('profile-25-5');
    const profile50Btn = document.getElementById('profile-50-10');
    const pomodoroDurationText = document.getElementById('pomodoro-duration-text');
    const breakDurationText = document.getElementById('break-duration-text');
    const sleepPills = document.querySelectorAll('.sleep-pill');
    const cyclePips = document.querySelectorAll('.cycle-pip');

    this.timer.onTick(state => {
      if (timerText) timerText.textContent = state.formattedTime;
      if (startPauseBtn) {
        startPauseBtn.textContent = state.isRunning ? 'Pause' : 'Start';
      }

      if (timerTag) {
        if (state.mode === 'pomodoro') {
          timerTag.textContent = `FOCUS • C${state.cycle}`;
        } else if (state.mode === 'shortBreak') {
          timerTag.textContent = 'BREATHE ○';
        } else if (state.mode === 'longBreak') {
          timerTag.textContent = 'REST ○';
        } else if (state.mode === 'sleep') {
          timerTag.textContent = 'SLEEP';
        } else {
          timerTag.textContent = 'TIMER';
        }
      }

      // Update cycle progress pips
      cyclePips.forEach((pip, idx) => {
        const pipCycle = idx + 1;
        if (pipCycle <= state.cycle) {
          pip.classList.add('active');
        } else {
          pip.classList.remove('active');
        }
      });
    });

    this.timer.onComplete(mode => {
      if (mode === 'pomodoro') {
        // Sprint complete: Auto-transition visual canvas to calming Breathing Orb
        this.switchVisualScene('breathing-orb');
        const next = this.timer.advancePhase();
        this.timer.start();
        trackEvent('pomodoro_sprint_complete', { nextMode: next.nextMode, cycle: next.cycle });
      } else if (mode === 'shortBreak' || mode === 'longBreak') {
        // Break complete: Restore active preset visual scene and advance to next focus sprint
        const activePreset = this.prefs.getActivePreset();
        if (activePreset?.sceneId) {
          this.switchVisualScene(activePreset.sceneId);
        }
        const next = this.timer.advancePhase();
        trackEvent('pomodoro_break_complete', { mode, nextCycle: next.cycle });
      } else if (mode === 'sleep') {
        this.audio.pause();
        this.wakeLock.release();
        trackEvent('sleep_timer_complete');
      }
    });

    startPauseBtn?.addEventListener('click', () => {
      const state = this.timer.getState();
      if (!state.isRunning && state.mode === 'pomodoro') {
        // Automatically ensure screen stays awake during focus sprints
        this.lastWakeLockSource = 'pomodoro_auto';
        this.wakeLock.acquire();
        trackEvent('pomodoro_start', { duration: state.totalSeconds / 60, cycle: state.cycle });
      }
      this.timer.toggle();
    });

    resetBtn?.addEventListener('click', () => this.timer.reset());

    // Rhythm Profile: 25/5 Classic
    profile25Btn?.addEventListener('click', () => {
      profile25Btn.classList.add('active');
      profile50Btn?.classList.remove('active');
      this.timer.setSprintProfile(25, 5);
      if (pomodoroDurationText) pomodoroDurationText.textContent = '25 min';
      if (breakDurationText) breakDurationText.textContent = '5 min';
      trackEvent('pomodoro_profile_change', { sprint: 25, break: 5 });
    });

    // Rhythm Profile: 50/10 Deep Flow
    profile50Btn?.addEventListener('click', () => {
      profile50Btn.classList.add('active');
      profile25Btn?.classList.remove('active');
      this.timer.setSprintProfile(50, 10);
      if (pomodoroDurationText) pomodoroDurationText.textContent = '50 min';
      if (breakDurationText) breakDurationText.textContent = '10 min';
      trackEvent('pomodoro_profile_change', { sprint: 50, break: 10 });
    });

    pomodoroBtn?.addEventListener('click', () => {
      this.timer.setMode('pomodoro');
      pomodoroBtn.classList.add('active');
      breakBtn?.classList.remove('active');
      longBreakBtn?.classList.remove('active');
      sleepPills.forEach(p => p.classList.remove('active'));
    });

    breakBtn?.addEventListener('click', () => {
      this.timer.setMode('shortBreak');
      breakBtn.classList.add('active');
      pomodoroBtn?.classList.remove('active');
      longBreakBtn?.classList.remove('active');
      sleepPills.forEach(p => p.classList.remove('active'));
      // Show Breathing Orb when explicitly selecting break
      this.switchVisualScene('breathing-orb');
    });

    longBreakBtn?.addEventListener('click', () => {
      this.timer.setMode('longBreak');
      longBreakBtn.classList.add('active');
      pomodoroBtn?.classList.remove('active');
      breakBtn?.classList.remove('active');
      sleepPills.forEach(p => p.classList.remove('active'));
      this.switchVisualScene('breathing-orb');
    });

    sleepPills.forEach(pill => {
      pill.addEventListener('click', () => {
        const mins = parseInt(pill.getAttribute('data-sleep-minutes') || '30', 10);
        this.timer.setMode('sleep', mins);
        sleepPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        pomodoroBtn?.classList.remove('active');
        breakBtn?.classList.remove('active');
        longBreakBtn?.classList.remove('active');
      });
    });
  }

  private bindAudioMixerUI(): void {
    const playPauseBtn = document.getElementById('audio-play-pause-btn');
    const playIcon = playPauseBtn?.querySelector('.play-icon') as HTMLElement;
    const pauseIcon = playPauseBtn?.querySelector('.pause-icon') as HTMLElement;
    const labelSpan = document.getElementById('audio-btn-label');
    const masterSlider = document.getElementById('mixer-master-slider') as HTMLInputElement;

    playPauseBtn?.addEventListener('click', async () => {
      await this.audio.togglePlay();
      const isPlaying = this.audio.isAudioPlaying();
      if (playPauseBtn) {
        playPauseBtn.classList.toggle('playing', isPlaying);
        if (labelSpan) labelSpan.textContent = isPlaying ? 'Pause Ambience' : 'Play Ambience';
        if (playIcon) playIcon.style.display = isPlaying ? 'none' : 'block';
        if (pauseIcon) pauseIcon.style.display = isPlaying ? 'block' : 'none';
      }
    });

    masterSlider?.addEventListener('input', e => {
      const vol = parseFloat((e.target as HTMLInputElement).value);
      this.audio.setMasterVolume(vol);
      this.prefs.setMasterVolume(vol);
    });

    // Individual channel sliders
    const channels = ['rain', 'brown-noise', 'ocean', 'forest', 'lofi'];
    channels.forEach(ch => {
      const slider = document.getElementById(`channel-slider-${ch}`) as HTMLInputElement;
      const muteBtn = document.getElementById(`channel-mute-${ch}`);

      slider?.addEventListener('input', e => {
        const vol = parseFloat((e.target as HTMLInputElement).value);
        this.audio.setChannelState({ soundId: ch, volume: vol, muted: false });
        if (muteBtn) muteBtn.classList.remove('muted');
      });

      muteBtn?.addEventListener('click', () => {
        const isMuted = muteBtn.classList.toggle('muted');
        const vol = slider ? parseFloat(slider.value) : 0.5;
        this.audio.setChannelState({ soundId: ch, volume: vol, muted: isMuted });
      });
    });
  }

  private bindPresetSelectors(): void {
    const presetPills = document.querySelectorAll('.preset-pill[data-preset-id]');
    const initialId = this.prefs.getActivePreset().id;
    presetPills.forEach(p => {
      const isMatch = p.getAttribute('data-preset-id') === initialId;
      p.classList.toggle('active', isMatch);
      p.setAttribute('aria-checked', String(isMatch));
    });

    presetPills.forEach(pill => {
      pill.addEventListener('click', () => {
        const presetId = pill.getAttribute('data-preset-id');
        if (!presetId) return;

        presetPills.forEach(p => {
          p.classList.remove('active');
          p.setAttribute('aria-checked', 'false');
        });
        pill.classList.add('active');
        pill.setAttribute('aria-checked', 'true');

        this.prefs.setActivePreset(presetId);
        trackEvent('preset_selected', { preset_id: presetId });
        const preset = this.prefs.getActivePreset();
        this.applyPreset(preset);

        // Update modal sliders
        preset.sounds.forEach(s => {
          const slider = document.getElementById(`channel-slider-${s.soundId}`) as HTMLInputElement;
          if (slider) slider.value = s.volume.toString();
        });
      });
    });

    // Make Atmosphere button interactive to cycle presets on click
    const atmosphereBtn = document.getElementById('atmosphere-btn');
    atmosphereBtn?.addEventListener('click', () => {
      this.cycleNextPreset();
    });
  }

  private cycleNextPreset(): void {
    const presetPills = Array.from(document.querySelectorAll<HTMLButtonElement>('.preset-pill[data-preset-id]'));
    if (!presetPills.length) return;

    const currentIdx = presetPills.findIndex(p => p.classList.contains('active'));
    const nextIdx = (currentIdx + 1) % presetPills.length;
    presetPills[nextIdx].click();
  }

  private bindFullscreenAndPiP(): void {
    const fsBtn = document.getElementById('fullscreen-toggle-btn');
    const pipBtn = document.getElementById('pip-toggle-btn');
    const container = document.querySelector('.ambient-app-container') || document.body;

    let idleTimeoutId: number | null = null;
    let manualZenMode = false;
    let idleAutoHidden = false;
    const IDLE_DELAY_MS = 2800; // 2.8s of no movement while fullscreen or screen awake active

    const syncIdleClass = () => {
      container.classList.toggle('ambient-idle-hidden', manualZenMode || idleAutoHidden);
    };

    const shouldAutoHide = (): boolean => {
      if (document.fullscreenElement) return true;
      const { features } = this.prefs.getPreferences();
      return Boolean(features?.autoHideOnWakeLock && this.wakeLock.getStatus() === 'active');
    };

    const hasOpenModal = (): boolean =>
      ['sound-mixer-modal', 'timer-modal', 'settings-modal'].some(id =>
        document.getElementById(id)?.classList.contains('open')
      );

    const hideOverlaysIfIdle = () => {
      if (!shouldAutoHide() || hasOpenModal()) return;
      idleAutoHidden = true;
      syncIdleClass();
    };

    const clearIdleTimer = () => {
      if (idleTimeoutId !== null) {
        window.clearTimeout(idleTimeoutId);
        idleTimeoutId = null;
      }
    };

    const resetIdleTimer = () => {
      idleAutoHidden = false;
      syncIdleClass();
      clearIdleTimer();

      if (shouldAutoHide()) {
        idleTimeoutId = window.setTimeout(hideOverlaysIfIdle, IDLE_DELAY_MS);
      }
    };

    this.refreshAutoHide = () => {
      if (shouldAutoHide()) {
        resetIdleTimer();
      } else {
        clearIdleTimer();
        idleAutoHidden = false;
        syncIdleClass();
      }
    };

    // Fullscreen state listener (guarantees zero side scrollbars across all viewports)
    document.addEventListener('fullscreenchange', () => {
      const isFs = !!document.fullscreenElement;
      document.documentElement.classList.toggle('is-fullscreen', isFs);
      this.refreshAutoHide?.();
    });

    // Inactivity listeners restore overlays and reset idle timer when active
    const activityEvents = ['mousemove', 'mousedown', 'pointermove', 'touchstart', 'keydown'];
    activityEvents.forEach(eventType => {
      window.addEventListener(
        eventType,
        (e: Event) => {
          if (eventType === 'keydown') {
            const ke = e as KeyboardEvent;
            if (ke.key === 'z' || ke.key === 'Z') return;
          }
          if (shouldAutoHide()) {
            resetIdleTimer();
          }
        },
        { passive: true }
      );
    });

    const toggleFullscreen = () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => {
          console.warn('[NoSleep] Fullscreen request denied:', err);
        });
      } else {
        document.exitFullscreen().catch(console.warn);
      }
    };

    fsBtn?.addEventListener('click', toggleFullscreen);

    // Keyboard shortcuts: F for Fullscreen, Z for Zen mode toggle
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (isInput) return;

      if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        toggleFullscreen();
      } else if ((e.key === 'z' || e.key === 'Z') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        manualZenMode = !manualZenMode;
        if (!manualZenMode) {
          idleAutoHidden = false;
        }
        syncIdleClass();
        if (!manualZenMode && shouldAutoHide()) {
          resetIdleTimer();
        }
      }
    });

    pipBtn?.addEventListener('click', async () => {
      try {
        await openDocumentPiP({
          timer: this.timer,
          wakeTimer: this.wakeTimer,
          wakeLock: this.wakeLock,
          getActiveSceneId: () => this.currentSceneId,
          onSceneSync: listener => {
            this.sceneListeners.add(listener);
            return () => this.sceneListeners.delete(listener);
          },
        });
      } catch (err) {
        console.warn('[NoSleep] Document PiP failed:', err);
      }
    });

    this.refreshAutoHide();
  }

  private bindShareButton(): void {
    const shareBtn = document.getElementById('share-preset-btn');
    const shareText = document.getElementById('share-btn-text');
    if (!shareBtn) return;

    shareBtn.addEventListener('click', async () => {
      const preset = this.prefs.getActivePreset();
      const hash = this.prefs.encodePresetToHash(preset);
      const url = `${window.location.origin}${window.location.pathname}#p=${hash}`;

      try {
        await navigator.clipboard.writeText(url);
        if (shareText) {
          const original = shareText.textContent;
          shareText.textContent = 'Copied!';
          setTimeout(() => {
            shareText.textContent = original;
          }, 2000);
        }
      } catch {
        prompt('Copy this shareable preset URL:', url);
      }
    });
  }
}

// Auto-boot on DOM ready with zero blocking on initial paint
if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => {
    requestAnimationFrame(() => {
      const app = new NoSleepApp();
      app.init();
    });
  });
}
