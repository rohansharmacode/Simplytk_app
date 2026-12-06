import {
  base64Bytes,
  canSendFeedback,
  deviceLine,
  feedbackBody,
  feedbackFailure,
  feedbackMailto,
  SCREENSHOT_PASSES,
  screenshotResize,
} from '../feedback';
import { SiteApiError, SiteApiMissing } from '../site-api';

jest.mock('@/lib/supabase', () => ({ supabase: { auth: { getSession: jest.fn() } } }));

describe('reporting a bug or sending feedback', () => {
  it('needs a message within the limit', () => {
    expect(canSendFeedback('   ')).toBe(false);
    expect(canSendFeedback('It froze')).toBe(true);
    expect(canSendFeedback('x'.repeat(5001))).toBe(false);
  });

  it('names the phone without repeating the brand', () => {
    expect(deviceLine({ brand: 'Apple', modelName: 'iPhone 15 Pro', osName: 'iOS', osVersion: '19.1' })).toBe('Apple iPhone 15 Pro, iOS 19.1');
    expect(deviceLine({ brand: 'Google', modelName: 'Google Pixel 9', osName: 'Android', osVersion: '16' })).toBe('Google Pixel 9, Android 16');
    expect(deviceLine({ brand: null, modelName: null, osName: 'ios', osVersion: null })).toBe('ios');
    expect(deviceLine({})).toBe('');
  });

  it('leaves empty optional fields out of the body', () => {
    expect(feedbackBody({ kind: 'idea', message: ' Dark mode ', screen: '', appVersion: '1.0.0', device: null, screenshot: undefined })).toEqual({
      kind: 'idea',
      message: 'Dark mode',
      appVersion: '1.0.0',
    });
    expect(feedbackBody({ kind: 'bug', message: 'x', screen: 'More', screenshot: '/9j/4A==' })).toEqual({
      kind: 'bug',
      message: 'x',
      screen: 'More',
      screenshot: '/9j/4A==',
    });
  });

  it('counts the bytes a base64 string decodes to', () => {
    expect(base64Bytes(Buffer.from('hello').toString('base64'))).toBe(5);
    expect(base64Bytes(Buffer.from('hell').toString('base64'))).toBe(4);
    expect(base64Bytes(Buffer.from('hel').toString('base64'))).toBe(3);
    expect(base64Bytes('')).toBe(0);
  });

  it('scales the longest edge down, never up', () => {
    expect(screenshotResize(1179, 2556)).toEqual({ height: 1600 });
    expect(screenshotResize(2556, 1179)).toEqual({ width: 1600 });
    expect(screenshotResize(800, 1200)).toBeNull();
    expect(screenshotResize(0, 0)).toBeNull();
    expect(screenshotResize(2000, 1000, 900)).toEqual({ width: 900 });
  });

  it('tries smaller, harder passes in turn', () => {
    for (let i = 1; i < SCREENSHOT_PASSES.length; i += 1) {
      expect(SCREENSHOT_PASSES[i].edge).toBeLessThan(SCREENSHOT_PASSES[i - 1].edge);
      expect(SCREENSHOT_PASSES[i].compress).toBeLessThanOrEqual(SCREENSHOT_PASSES[i - 1].compress);
    }
  });

  it('shows the site’s own message, or the email while the route is missing', () => {
    expect(feedbackFailure(new SiteApiError('The screenshot has to be a JPEG.', 400))).toEqual({
      kind: 'message',
      text: 'The screenshot has to be a JPEG.',
    });
    expect(feedbackFailure(new SiteApiError('You have sent a lot of reports this hour.', 429)).kind).toBe('message');
    expect(feedbackFailure(new SiteApiMissing('/api/app/feedback'))).toEqual({ kind: 'missing' });
    expect(feedbackFailure(new SiteApiError('boom', 500))).toEqual({ kind: 'message', text: 'Something went wrong. Please try again.' });
  });

  it('writes the same report as an email', () => {
    const url = feedbackMailto({ kind: 'bug', message: 'It froze', screen: 'More', appVersion: '1.0.0', device: 'Apple iPhone', hasScreenshot: true });
    expect(url.startsWith('mailto:simplytk.business@gmail.com?subject=simplytk%3A%20Bug%20report&body=')).toBe(true);
    const body = decodeURIComponent(url.split('&body=')[1]);
    expect(body).toContain('It froze');
    expect(body).toContain('App version: 1.0.0');
    expect(body).toContain('Device: Apple iPhone');
    expect(body).toContain('Attach your screenshot');
  });
});
