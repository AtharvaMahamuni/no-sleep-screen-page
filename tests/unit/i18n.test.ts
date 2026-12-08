import { describe, it, expect } from 'vitest';
import { LOCALES, DEFAULT_LOCALE } from '../../src/i18n/ui';
import { useTranslations, getLocaleFromUrl, getLocalizedPath } from '../../src/i18n/utils';
import { LOCALIZED_FAQS, buildLocaleHomeSchema } from '../../src/i18n/faqs';
import { LOCALIZED_LANDING } from '../../src/i18n/landingContent';

describe('i18n Multi-Language Module', () => {
  it('supports all 8 required global locales including Korean', () => {
    const supported = Object.keys(LOCALES);
    expect(supported).toContain('en');
    expect(supported).toContain('es');
    expect(supported).toContain('de');
    expect(supported).toContain('fr');
    expect(supported).toContain('pt');
    expect(supported).toContain('ja');
    expect(supported).toContain('zh');
    expect(supported).toContain('ko');
    expect(DEFAULT_LOCALE).toBe('en');
  });

  it('translates core UI keys across all supported locales', () => {
    for (const locale of Object.keys(LOCALES) as (keyof typeof LOCALES)[]) {
      const t = useTranslations(locale);
      expect(t('site.title')).toBeTruthy();
      expect(t('wakelock.idle')).toBeTruthy();
      expect(t('sound.mixer')).toBeTruthy();
      expect(t('timer.start')).toBeTruthy();
    }
  });

  it('parses locale correctly from URL paths', () => {
    expect(getLocaleFromUrl('/')).toBe('en');
    expect(getLocaleFromUrl('/es/')).toBe('es');
    expect(getLocaleFromUrl('/de/')).toBe('de');
    expect(getLocaleFromUrl('/ja/')).toBe('ja');
    expect(getLocaleFromUrl('/ko/')).toBe('ko');
    expect(getLocaleFromUrl('/unknown/')).toBe('en');
  });

  it('generates accurate localized paths with trailing slashes', () => {
    expect(getLocalizedPath('/', 'es')).toBe('/es/');
    expect(getLocalizedPath('/', 'ko')).toBe('/ko/');
    expect(getLocalizedPath('/', 'en')).toBe('/');
    expect(getLocalizedPath('/es/', 'en')).toBe('/');
    expect(getLocalizedPath('/ko/', 'de')).toBe('/de/');
    expect(getLocalizedPath('/sounds/rain/', 'fr')).toBe('/fr/');
  });

  it('provides deep landing content, FAQs, and compliant schema across all 8 locales', () => {
    for (const locale of Object.keys(LOCALES) as (keyof typeof LOCALES)[]) {
      const landing = LOCALIZED_LANDING[locale];
      expect(landing.h1.length).toBeGreaterThan(10);
      expect(landing.directAnswerHtml.length).toBeGreaterThan(40);
      expect(landing.useCases.length).toBe(3);
      expect(landing.comparisonRows.length).toBe(3);

      const faqs = LOCALIZED_FAQS[locale];
      expect(faqs.length).toBeGreaterThanOrEqual(4);

      const schema = buildLocaleHomeSchema(locale);
      expect(schema['@graph'].some((n) => n['@type'] === 'WebSite')).toBe(true);
      expect(schema['@graph'].some((n) => n['@type'] === 'WebApplication')).toBe(true);
      if (locale !== 'ko') {
        const faqNode = schema['@graph'].find((n) => n['@type'] === 'FAQPage') as {
          mainEntity: unknown[];
        };
        expect(faqNode).toBeTruthy();
        expect(faqNode.mainEntity.length).toBe(faqs.length);
      }
    }
  });
});
