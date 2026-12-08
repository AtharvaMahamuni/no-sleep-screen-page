// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { trackEvent, trackWakeLockStatus } from '../../src/engines/analytics';

describe('Analytics Engine', () => {
  beforeEach(() => {
    localStorage.clear();
    delete (window as unknown as { gtag?: unknown }).gtag;
  });

  it('safely no-ops when gtag is not defined', () => {
    expect(() => trackEvent('test_event', { foo: 'bar' })).not.toThrow();
  });

  it('dispatches events to window.gtag when available', () => {
    const mockGtag = vi.fn();
    (window as unknown as { gtag: typeof mockGtag }).gtag = mockGtag;

    trackEvent('wake_lock_toggle', { status: 'active' });

    expect(mockGtag).toHaveBeenCalledWith('event', 'wake_lock_toggle', { status: 'active' });
  });

  it('respects analyticsOptOut preference from localStorage', () => {
    const mockGtag = vi.fn();
    (window as unknown as { gtag: typeof mockGtag }).gtag = mockGtag;

    localStorage.setItem(
      'nosleep_prefs_v1',
      JSON.stringify({ version: 1, analyticsOptOut: true })
    );

    trackEvent('wake_lock_toggle', { status: 'active' });

    expect(mockGtag).not.toHaveBeenCalled();
  });

  it('emits wake_lock_activated only on fresh transition into active', () => {
    const mockGtag = vi.fn();
    (window as unknown as { gtag: typeof mockGtag }).gtag = mockGtag;

    trackWakeLockStatus('active', 'idle', 'hero_button');
    expect(mockGtag).toHaveBeenCalledWith('event', 'wake_lock_status', { status: 'active' });
    expect(mockGtag).toHaveBeenCalledWith('event', 'wake_lock_activated', {
      page_path: '/',
      source: 'hero_button',
    });

    mockGtag.mockClear();
    trackWakeLockStatus('active', 'active', 'visibility_restore');
    expect(mockGtag).toHaveBeenCalledTimes(1);
    expect(mockGtag).toHaveBeenCalledWith('event', 'wake_lock_status', { status: 'active' });
  });
});
