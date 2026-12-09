import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function enableFeatureInSettings(
  page: Page,
  flagId: 'flag-showAtmosphere' | 'flag-showAmbientSound' | 'flag-showPomodoro' | 'flag-showUtilityTools'
) {
  await page.locator('#open-settings-btn').click();
  const modal = page.locator('#settings-modal');
  await expect(modal).toHaveClass(/open/);
  const toggle = page.locator(`label[for="${flagId}"]`);
  await toggle.click();
  await page.locator('#close-settings-btn').click();
  await expect(modal).not.toHaveClass(/open/);
}

test.describe('NoSleep Core Application', () => {
  test('loads distraction-free default view with canvas, wake lock, and compact tools', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/NoSleep/);

    await expect(page.locator('#ambient-canvas')).toBeVisible();
    await expect(page.locator('#wakelock-toggle-btn')).toBeVisible();
    await expect(page.locator('#open-settings-btn')).toBeVisible();
    await expect(page.locator('#tools-cluster')).toBeVisible();

    // Distraction-prone bars remain hidden until enabled via Settings
    await expect(page.locator('#atmosphere-bar')).toBeHidden();
    await expect(page.locator('#sound-cluster')).toBeHidden();
    await expect(page.locator('#timer-cluster')).toBeHidden();
    await expect(page.locator('#wake-theme-row')).toBeHidden();
  });

  test('screen wake timers (25m, 50m, 120m, custom) and time themes work and persist', async ({ page }) => {
    await page.goto('/');

    // Select 25m
    await page.locator('.duration-pill[data-wake-minutes="25"]').click();
    await expect(page.locator('#hero-wake-timer-readout')).toBeVisible();
    await expect(page.locator('#hero-wake-timer-readout')).toHaveText('25:00');
    await expect(page.locator('#wake-theme-row')).toBeVisible();

    // Select 50m & 120m
    await page.locator('.duration-pill[data-wake-minutes="50"]').click();
    await expect(page.locator('#hero-wake-timer-readout')).toHaveText('50:00');
    await page.locator('.duration-pill[data-wake-minutes="120"]').click();
    await expect(page.locator('#hero-wake-timer-readout')).toHaveText('2:00:00');

    // Select Custom -> 90m and switch visual theme to Tide
    await page.locator('#wake-custom-btn').click();
    await page.locator('#wake-custom-input').fill('90');
    await page.locator('#wake-custom-apply-btn').click();
    await expect(page.locator('#hero-wake-timer-readout')).toHaveText('1:30:00');

    await page.locator('.theme-chip[data-timer-theme="tidal-basin"]').click();
    await expect(page.locator('.theme-chip[data-timer-theme="tidal-basin"]')).toHaveClass(/active/);

    // Persists across reload
    await page.reload();
    await expect(page.locator('#hero-wake-timer-readout')).toHaveText('1:30:00');
    await expect(page.locator('.theme-chip[data-timer-theme="tidal-basin"]')).toHaveClass(/active/);

    // Switching back to Infinity hides timer readout & theme selector
    await page.locator('.duration-pill[data-wake-minutes="inf"]').click();
    await expect(page.locator('#hero-wake-timer-readout')).toBeHidden();
    await expect(page.locator('#wake-theme-row')).toBeHidden();
  });

  test('settings feature flags toggle on-screen modules and persist across reload', async ({ page }) => {
    await page.goto('/');

    await enableFeatureInSettings(page, 'flag-showPomodoro');
    await expect(page.locator('#timer-cluster')).toBeVisible();
    await expect(page.locator('#timer-display')).toHaveText('25:00');

    await enableFeatureInSettings(page, 'flag-showAmbientSound');
    await expect(page.locator('#sound-cluster')).toBeVisible();
    await expect(page.locator('#open-mixer-btn')).toBeVisible();

    // Reload persists enabled modules from localStorage
    await page.reload();
    await expect(page.locator('#timer-cluster')).toBeVisible();
    await expect(page.locator('#sound-cluster')).toBeVisible();
    await expect(page.locator('#atmosphere-bar')).toBeHidden();
  });

  test('atmosphere bar and preset pills work when enabled in settings', async ({ page }) => {
    await page.goto('/');
    await enableFeatureInSettings(page, 'flag-showAtmosphere');

    const atmosphereBtn = page.locator('#atmosphere-btn');
    await expect(atmosphereBtn).toBeVisible();

    // Default active is rainy-evening
    await expect(page.locator('[data-preset-id="rainy-evening"]')).toHaveClass(/active/);

    // Click Atmosphere -> cycles through presets
    await atmosphereBtn.click();
    await expect(page.locator('[data-preset-id="deep-focus"]')).toHaveClass(/active/);

    await atmosphereBtn.click();
    await expect(page.locator('[data-preset-id="ocean-calm"]')).toHaveClass(/active/);

    await atmosphereBtn.click();
    await expect(page.locator('[data-preset-id="cosmic-galaxy"]')).toHaveClass(/active/);
  });

  test('sound mixer and timer modals open and close when enabled', async ({ page }) => {
    await page.goto('/');
    await enableFeatureInSettings(page, 'flag-showAmbientSound');
    await enableFeatureInSettings(page, 'flag-showPomodoro');

    // Sound mixer modal
    await page.locator('#open-mixer-btn').click();
    const mixerModal = page.locator('#sound-mixer-modal');
    await expect(mixerModal).toHaveClass(/open/);
    await page.locator('#close-mixer-btn').click();
    await expect(mixerModal).not.toHaveClass(/open/);

    // Timer modal
    await page.locator('#open-timer-modal-btn').click();
    const timerModal = page.locator('#timer-modal');
    await expect(timerModal).toHaveClass(/open/);
    await page.locator('#close-timer-modal-btn').click();
    await expect(timerModal).not.toHaveClass(/open/);
  });

  test('active wake lock auto-hides menus after idle and restores on movement', async ({ page }) => {
    // Headless Chromium may deny real hardware wake locks; stub W3C Screen Wake Lock API sentinel for deterministic UI testing
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'wakeLock', {
        configurable: true,
        get() {
          return {
            request: async () => ({
              released: false,
              type: 'screen',
              release: async () => {},
              addEventListener: () => {},
              removeEventListener: () => {},
            }),
          };
        },
      });
    });

    await page.goto('/');

    // Activate wake lock using hero button
    const heroBtn = page.locator('#hero-wakelock-toggle-btn');
    await heroBtn.click();
    const container = page.locator('.ambient-app-container');
    await expect(page.locator('#wakelock-toggle-btn')).toHaveClass(/active/);

    // Verify light-mode active center button uses a warm light background (not dark block)
    const activeBg = await heroBtn.evaluate(el => getComputedStyle(el).backgroundImage + getComputedStyle(el).backgroundColor);
    expect(activeBg).not.toContain('rgb(38, 37, 30)');

    // Wait past 2.8s idle delay to verify menus auto-hide even outside fullscreen
    await page.waitForTimeout(3200);
    await expect(container).toHaveClass(/ambient-idle-hidden/);

    // Pointer movement restores overlays cleanly
    await page.mouse.move(120, 120);
    await expect(container).not.toHaveClass(/ambient-idle-hidden/);
  });

  test('zen mode keyboard toggle hides overlays on idle', async ({ page }) => {
    await page.goto('/');
    const container = page.locator('.ambient-app-container');
    await expect(page.locator('#ambient-canvas')).toBeVisible();
    await expect(container).not.toHaveClass(/ambient-idle-hidden/);

    // Focus document outside buttons so keydown delivers reliably
    await page.mouse.click(20, 200);

    // Press Z to trigger Zen mode
    await page.keyboard.press('z');
    await expect(container).toHaveClass(/ambient-idle-hidden/);

    // Press Z again to restore overlays
    await page.keyboard.press('z');
    await expect(container).not.toHaveClass(/ambient-idle-hidden/);
  });

  test('dedicated high-intent SEO pages load with canonical and wake lock', async ({ page }) => {
    await page.goto('/keep-screen-on/');
    await expect(page).toHaveTitle(/Keep Screen On/);
    await expect(page.locator('#hero-wakelock-toggle-btn')).toBeVisible();

    await page.goto('/no-screen-off/');
    await expect(page).toHaveTitle(/No Screen Off/);
    await expect(page.locator('#hero-wakelock-toggle-btn')).toBeVisible();

    await page.goto('/prevent-screen-sleep/');
    await expect(page).toHaveTitle(/Prevent Screen Sleep/);
    await expect(page.locator('#hero-wakelock-toggle-btn')).toBeVisible();

    await page.goto('/for/ai-agents/');
    await expect(page).toHaveTitle(/AI Agents/);
    await expect(page.locator('#hero-wakelock-toggle-btn')).toBeVisible();
  });

  test('passes axe-core accessibility audit across default view, open settings modal, and locales', async ({ page }) => {
    for (const path of ['/', '/keep-screen-on/', '/prevent-screen-sleep/', '/pt/', '/zh/', '/ko/']) {
      await page.goto(path);
      const scanDefault = await new AxeBuilder({ page }).analyze();
      expect(scanDefault.violations).toEqual([]);
    }

    await page.goto('/');
    await page.locator('.duration-pill[data-wake-minutes="25"]').click();
    await page.locator('#wake-custom-btn').click();
    const scanTimed = await new AxeBuilder({ page }).analyze();
    expect(scanTimed.violations).toEqual([]);

    await page.locator('#open-settings-btn').click();
    await expect(page.locator('#settings-modal')).toHaveClass(/open/);
    const scanModal = await new AxeBuilder({ page }).analyze();
    expect(scanModal.violations).toEqual([]);
  });

  test('local E2E session makes zero Google Analytics or GTM network requests', async ({ page }) => {
    const analyticsRequests: string[] = [];
    page.on('request', req => {
      if (/googletagmanager\.com|google-analytics\.com/.test(req.url())) {
        analyticsRequests.push(req.url());
      }
    });

    await page.goto('/');
    await page.waitForTimeout(300);

    const telemetryState = await page.evaluate(() => ({
      hasDataLayer: 'dataLayer' in window,
      hasGtag: 'gtag' in window,
      hasScript: !!document.querySelector('script[src*="googletagmanager"]'),
    }));

    expect(telemetryState).toEqual({
      hasDataLayer: false,
      hasGtag: false,
      hasScript: false,
    });
    expect(analyticsRequests).toEqual([]);
  });
});
