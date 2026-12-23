import * as CookieConsent from 'vanilla-cookieconsent';
import 'vanilla-cookieconsent/dist/cookieconsent.css';
import { analyticsEnvironment } from './config';

const regionPath = '/consent-region.json';
const cookieName = 'cc_cookie';

/**
 * What to do before the visitor has said anything: a
 * browser that sends Global Privacy Control has said no; where the law wants a
 * yes first, ask; elsewhere the privacy policy is the notice.
 */
export function startingChoice({ gpc, ask }: { gpc: boolean; ask: boolean }): boolean | 'ask' {
  if (gpc) return false;
  return ask ? 'ask' : true;
}

/** The edge knows roughly where the visitor is. Without an answer, ask. */
async function mustAsk(): Promise<boolean> {
  try {
    const response = await fetch(regionPath);
    return !response.ok || ((await response.json()) as { ask?: unknown }).ask !== false;
  } catch {
    return true;
  }
}

/** Calls `choose` with the visitor's choice, now and each time it changes, and shows the banner where it is needed. */
export async function startConsent(choose: (allowed: boolean) => void): Promise<void> {
  const chosen = document.cookie.split('; ').some((each) => each.startsWith(`${cookieName}=`));
  const start = chosen
    ? 'ask'
    : startingChoice({
        gpc: (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true,
        ask: await mustAsk(),
      });
  const apply = () => choose(CookieConsent.acceptedCategory('analytics'));
  await CookieConsent.run({
    mode: start === true ? 'opt-out' : 'opt-in',
    autoShow: start === 'ask',
    cookie: {
      name: cookieName,
      // One choice for stephook.com and docs.stephook.com.
      ...(analyticsEnvironment(location.hostname) && { domain: 'stephook.com' }),
      expiresAfterDays: 182,
    },
    categories: {
      necessary: { enabled: true, readOnly: true },
      analytics: { enabled: start === true, autoClear: { cookies: [{ name: /^ph_/ }] } },
    },
    guiOptions: {
      consentModal: { layout: 'box', position: 'bottom left', equalWeightButtons: true },
      preferencesModal: { layout: 'box', equalWeightButtons: true },
    },
    onConsent: apply,
    onChange: apply,
    language: {
      default: 'en',
      translations: {
        en: {
          consentModal: {
            title: 'May we use cookies?',
            description:
              'They show us which pages help people. If you say no, we count your visit without them.',
            acceptAllBtn: 'Accept',
            acceptNecessaryBtn: 'Reject',
            footer: '<a href="https://stephook.com/privacy/">Privacy policy</a>',
          },
          preferencesModal: {
            title: 'Cookie settings',
            acceptAllBtn: 'Accept all',
            acceptNecessaryBtn: 'Reject all',
            savePreferencesBtn: 'Save',
            closeIconLabel: 'Close',
            sections: [
              {
                title: 'Necessary',
                description: 'These remember your choice here.',
                linkedCategory: 'necessary',
              },
              {
                title: 'Analytics',
                description:
                  'These show us which pages help people. Without them, we still count your visit.',
                linkedCategory: 'analytics',
              },
            ],
          },
        },
      },
    },
  });
  if (start !== 'ask') choose(start);
}

export const openConsentSettings = () => CookieConsent.showPreferences();
