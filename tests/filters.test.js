import { describe, it, expect } from 'vitest';
import { isAllowedLinkHref, isAllowedImageSrc, isSameDomain, resolveUrl } from '../src/lib/filters.js';

const BASE = 'https://example.com/path/page.html';

describe('isAllowedLinkHref', () => {
  it('rejects javascript: scheme', () => {
    expect(isAllowedLinkHref('javascript:void(0)', BASE)).toBeNull();
    expect(isAllowedLinkHref('JavaScript:alert(1)', BASE)).toBeNull();
  });
  it('rejects data: scheme', () => {
    expect(isAllowedLinkHref('data:text/html,foo', BASE)).toBeNull();
  });
  it('rejects blob: scheme', () => {
    expect(isAllowedLinkHref('blob:https://example.com/abcd', BASE)).toBeNull();
  });
  it('rejects mailto: scheme', () => {
    expect(isAllowedLinkHref('mailto:foo@bar.com', BASE)).toBeNull();
  });
  it('rejects tel: scheme', () => {
    expect(isAllowedLinkHref('tel:+15551234567', BASE)).toBeNull();
  });
  it('rejects vbscript: scheme', () => {
    expect(isAllowedLinkHref('vbscript:msgbox', BASE)).toBeNull();
  });
  it('rejects file: scheme', () => {
    expect(isAllowedLinkHref('file:///etc/passwd', BASE)).toBeNull();
  });
  it('rejects empty/whitespace', () => {
    expect(isAllowedLinkHref('', BASE)).toBeNull();
    expect(isAllowedLinkHref('   ', BASE)).toBeNull();
    expect(isAllowedLinkHref(null, BASE)).toBeNull();
    expect(isAllowedLinkHref(undefined, BASE)).toBeNull();
  });
  it('rejects pure #fragment', () => {
    expect(isAllowedLinkHref('#section', BASE)).toBeNull();
    expect(isAllowedLinkHref('#', BASE)).toBeNull();
  });
  it('accepts absolute https', () => {
    expect(isAllowedLinkHref('https://other.com/page', BASE)).toBe('https://other.com/page');
  });
  it('accepts absolute http', () => {
    expect(isAllowedLinkHref('http://other.com/page', BASE)).toBe('http://other.com/page');
  });
  it('resolves protocol-relative against base', () => {
    expect(isAllowedLinkHref('//other.com/page', BASE)).toBe('https://other.com/page');
  });
  it('resolves relative path against base', () => {
    expect(isAllowedLinkHref('other.html', BASE)).toBe('https://example.com/path/other.html');
  });
  it('resolves absolute path against base', () => {
    expect(isAllowedLinkHref('/abs/path', BASE)).toBe('https://example.com/abs/path');
  });
  it('returns null for malformed URL with bad base', () => {
    expect(isAllowedLinkHref('foo', 'not a url')).toBeNull();
  });
  it('rejects same-page link with only fragment difference', () => {
    expect(isAllowedLinkHref('page.html#section', BASE)).toBeNull();
  });
  it('accepts same-host link with different path', () => {
    expect(isAllowedLinkHref('/other-page', BASE)).toBe('https://example.com/other-page');
  });
});

describe('isAllowedImageSrc', () => {
  it('rejects data: scheme', () => {
    expect(isAllowedImageSrc('data:image/png;base64,iVBOR...', BASE)).toBeNull();
  });
  it('rejects blob: scheme', () => {
    expect(isAllowedImageSrc('blob:https://example.com/x', BASE)).toBeNull();
  });
  it('rejects empty', () => {
    expect(isAllowedImageSrc('', BASE)).toBeNull();
    expect(isAllowedImageSrc(null, BASE)).toBeNull();
  });
  it('accepts absolute https', () => {
    expect(isAllowedImageSrc('https://cdn.example.com/img.png', BASE))
      .toBe('https://cdn.example.com/img.png');
  });
  it('resolves protocol-relative', () => {
    expect(isAllowedImageSrc('//cdn.example.com/img.png', BASE))
      .toBe('https://cdn.example.com/img.png');
  });
  it('resolves relative path', () => {
    expect(isAllowedImageSrc('img.png', BASE))
      .toBe('https://example.com/path/img.png');
  });
});

describe('isSameDomain', () => {
  it('matches identical hostname', () => {
    expect(isSameDomain('https://example.com/a', 'example.com')).toBe(true);
  });
  it('rejects different hostname', () => {
    expect(isSameDomain('https://other.com/a', 'example.com')).toBe(false);
  });
  it('does NOT fold subdomain (strict)', () => {
    expect(isSameDomain('https://docs.example.com/a', 'example.com')).toBe(false);
    expect(isSameDomain('https://www.example.com/a', 'example.com')).toBe(false);
    expect(isSameDomain('https://example.com/a', 'www.example.com')).toBe(false);
  });
  it('is case-insensitive', () => {
    expect(isSameDomain('https://EXAMPLE.com/a', 'example.com')).toBe(true);
    expect(isSameDomain('https://example.com/a', 'Example.COM')).toBe(true);
  });
  it('returns false for invalid input', () => {
    expect(isSameDomain('', 'example.com')).toBe(false);
    expect(isSameDomain('https://example.com', '')).toBe(false);
    expect(isSameDomain('not-a-url', 'example.com')).toBe(false);
  });
});

describe('resolveUrl', () => {
  it('resolves relative against base', () => {
    expect(resolveUrl('x/y', BASE)).toBe('https://example.com/path/x/y');
  });
  it('returns null on failure', () => {
    expect(resolveUrl('foo', 'bad-base')).toBeNull();
    expect(resolveUrl('', BASE)).toBeNull();
    expect(resolveUrl(null, BASE)).toBeNull();
  });
});
