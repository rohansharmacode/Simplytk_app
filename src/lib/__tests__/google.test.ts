import { googleSessionError, googleSignInUrl, isOAuthReturn, readOAuthReturn } from '../google';
import { hrefForIncomingUrl } from '../routes';

describe('Google sign-in', () => {
  it('asks the website broker to come back to the app scheme', () => {
    const url = new URL(googleSignInUrl('s1'));
    expect(url.origin + url.pathname).toBe('https://simplytk.com/~oauth/initiate');
    expect(url.searchParams.get('provider')).toBe('google');
    expect(url.searchParams.get('redirect_uri')).toBe('simplytk://auth-callback');
    expect(googleSignInUrl('s1')).toContain('redirect_uri=simplytk%3A%2F%2Fauth-callback');
    expect(url.searchParams.get('state')).toBe('s1');
  });

  it('reads tokens from the fragment or the query', () => {
    expect(readOAuthReturn('https://simplytk.com/auth#access_token=a&refresh_token=r&state=s1', 's1')).toEqual({
      tokens: { access_token: 'a', refresh_token: 'r' },
    });
    expect(readOAuthReturn('https://simplytk.com/auth?state=s1&access_token=a&refresh_token=r', 's1')).toEqual({
      tokens: { access_token: 'a', refresh_token: 'r' },
    });
  });

  it('reads the app-scheme return, with the fragment winning over the query', () => {
    expect(
      readOAuthReturn('simplytk://auth-callback#access_token=a&expires_in=3600&refresh_token=r&state=s1', 's1'),
    ).toEqual({ tokens: { access_token: 'a', refresh_token: 'r' } });
    expect(readOAuthReturn('simplytk://auth-callback?state=old#access_token=a&refresh_token=r&state=s1', 's1')).toEqual({
      tokens: { access_token: 'a', refresh_token: 'r' },
    });
  });

  it('keeps tokens whole when other values hold a slash or an equals sign', () => {
    // React Native's URL cuts a fragment at the first "/", which would lose the tokens here.
    expect(
      readOAuthReturn('simplytk://auth-callback#provider_refresh_token=1//0g/x&access_token=a.b-c_d&refresh_token=r=1&state=s1', 's1'),
    ).toEqual({ tokens: { access_token: 'a.b-c_d', refresh_token: 'r=1' } });
    expect(readOAuthReturn('simplytk://auth-callback#access_token=a%2Fb&refresh_token=r&state=s1', 's1')).toEqual({
      tokens: { access_token: 'a/b', refresh_token: 'r' },
    });
  });

  it('refuses something that is not an address', () => {
    expect(readOAuthReturn('not a url', 's1')).toHaveProperty('error');
    expect(readOAuthReturn('simplytk://auth-callback#access_token=%E0%A4%A&refresh_token=r&state=s1', 's1')).toHaveProperty('error');
  });

  it('refuses a return for another request', () => {
    expect(readOAuthReturn('https://simplytk.com/auth#access_token=a&refresh_token=r&state=other', 's1')).toHaveProperty('error');
  });

  it('passes on the broker’s error', () => {
    expect(readOAuthReturn('https://simplytk.com/auth?error=access_denied&error_description=Cancelled&state=s1', 's1')).toEqual({
      error: 'Cancelled',
    });
    expect(readOAuthReturn('https://simplytk.com/auth?state=s1', 's1')).toHaveProperty('error');
  });
});

describe('isOAuthReturn', () => {
  it('spots the broker return so the router never opens it', () => {
    expect(isOAuthReturn('simplytk://auth-callback#access_token=a')).toBe(true);
    expect(isOAuthReturn('simplytk://cv-rater')).toBe(false);
    expect(hrefForIncomingUrl('simplytk://auth-callback#access_token=a&refresh_token=r')).toBe('/');
  });
});

describe('googleSessionError', () => {
  it('stays quiet when the person closes the sheet', () => {
    expect(googleSessionError(null)).toBeNull();
    expect(
      googleSessionError('The operation couldn’t be completed. (com.apple.AuthenticationServices.WebAuthenticationSession error 1.)'),
    ).toBeNull();
  });

  it('shows why the sheet could not open', () => {
    expect(
      googleSessionError('The operation couldn’t be completed. (com.apple.AuthenticationServices.WebAuthenticationSession error 2.)'),
    ).toMatch(/Google sign-in couldn’t open \(.*error 2\.\)\)/);
  });
});
