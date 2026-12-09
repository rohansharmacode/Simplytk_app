import { iosInAppSitePath } from '../web-pages';

// Hoisted above the import by babel-jest.
jest.mock('expo-router', () => ({ router: { push: jest.fn(), navigate: jest.fn() } }));

describe('iosInAppSitePath', () => {
  it('keeps simplytk.com out of Safari on iOS, where checkout would be one tap away', () => {
    expect(iosInAppSitePath('https://simplytk.com/auth', 'ios')).toBe('/auth');
    expect(iosInAppSitePath('https://simplytk.com', 'ios')).toBe('/');
    expect(iosInAppSitePath('https://www.simplytk.com/pricing?redirect=%2Fcv-review#plans', 'ios')).toBe(
      '/pricing?redirect=%2Fcv-review#plans',
    );
  });

  it('leaves other hosts and schemes to the browser sheet or their own app', () => {
    expect(iosInAppSitePath('https://www.linkedin.com/in/someone', 'ios')).toBeNull();
    expect(iosInAppSitePath('https://simplytk.com.evil.example/pricing', 'ios')).toBeNull();
    expect(iosInAppSitePath('mailto:hello@simplytk.com', 'ios')).toBeNull();
    expect(iosInAppSitePath('not a url', 'ios')).toBeNull();
  });

  it('changes nothing on Android, which sells through the site as before', () => {
    expect(iosInAppSitePath('https://simplytk.com/pricing', 'android')).toBeNull();
  });
});
