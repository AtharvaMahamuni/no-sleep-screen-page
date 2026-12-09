import { describe, it, expect } from 'vitest';
import { PreferencesEngine, DEFAULT_PRESETS } from '../../src/engines/preferences/PreferencesEngine';

describe('PreferencesEngine', () => {
  it('loads built-in default presets', () => {
    const engine = new PreferencesEngine();
    const active = engine.getActivePreset();
    expect(active).toBeTruthy();
    expect(active.id).toBe('cosmic-galaxy');
    expect(active.sceneId).toBe('galaxy');
    expect(active.sounds.length).toBeGreaterThan(0);
  });

  it('correctly encodes and decodes presets to/from URL hash', () => {
    const engine = new PreferencesEngine();
    const samplePreset = DEFAULT_PRESETS[0];

    const hash = engine.encodePresetToHash(samplePreset);
    expect(hash).toBeTruthy();
    expect(typeof hash).toBe('string');

    const decoded = engine.decodePresetFromHash(`#p=${hash}`);
    expect(decoded).toBeTruthy();
    expect(decoded?.sceneId).toBe(samplePreset.sceneId);
    expect(decoded?.masterVolume).toBe(samplePreset.masterVolume);
    expect(decoded?.sounds?.length).toBe(samplePreset.sounds.length);
  });

  it('manages analytics opt-out preference state', () => {
    const engine = new PreferencesEngine();
    expect(engine.getPreferences().analyticsOptOut).toBe(false);
    engine.setAnalyticsOptOut(true);
    expect(engine.getPreferences().analyticsOptOut).toBe(true);
  });

  it('provides distraction-free feature flag defaults and toggles them cleanly', () => {
    const engine = new PreferencesEngine();
    const { features } = engine.getPreferences();
    expect(features.autoHideOnWakeLock).toBe(true);
    expect(features.showAtmosphere).toBe(false);
    expect(features.showAmbientSound).toBe(false);
    expect(features.showPomodoro).toBe(false);
    expect(features.showUtilityTools).toBe(true);

    engine.setFeatureFlag('showPomodoro', true);
    engine.setFeatureFlag('showAmbientSound', true);
    const updated = engine.getPreferences().features;
    expect(updated.showPomodoro).toBe(true);
    expect(updated.showAmbientSound).toBe(true);
    expect(updated.showAtmosphere).toBe(false);
  });
});
