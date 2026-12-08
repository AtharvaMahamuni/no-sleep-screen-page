import type { WakeLockStatus } from '../types';

/**
 * Safe client-side analytics event dispatcher for Google Analytics 4.
 * Operates gracefully whether GA is active, ad-blocked, or opt-out is enabled.
 */
export function trackEvent(name: string, params?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  if (typeof navigator !== 'undefined' && navigator.webdriver === true) return;

  try {
    if (localStorage.getItem('ga_disable_local') === '1') return;
    const prefs = localStorage.getItem('nosleep_prefs_v1');
    if (prefs && JSON.parse(prefs).analyticsOptOut) {
      return;
    }
  } catch {
    // Ignore storage parse errors
  }

  const w = window as unknown as { gtag?: (...args: unknown[]) => void };
  if (typeof w.gtag === 'function') {
    w.gtag('event', name, params);
  }
}

/**
 * Tracks wake lock status updates and emits a dedicated `wake_lock_activated`
 * key event whenever a session transitions into the active state.
 */
export function trackWakeLockStatus(
  status: WakeLockStatus,
  prevStatus?: WakeLockStatus,
  source: string = 'unknown'
): void {
  trackEvent('wake_lock_status', { status });

  if (status === 'active' && prevStatus !== 'active') {
    const pagePath = typeof window !== 'undefined' ? window.location.pathname : '/';
    trackEvent('wake_lock_activated', {
      page_path: pagePath,
      source,
    });
  }
}
