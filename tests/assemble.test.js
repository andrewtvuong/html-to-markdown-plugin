import { describe, it, expect } from 'vitest';
import { assembleMarkdown, filenameSlug } from '../src/lib/assemble.js';

describe('assembleMarkdown', () => {
  const BASE = {
    title: 'Hello World',
    url: 'https://example.com/p',
    capturedAt: '2026-05-18T12:00:00.000Z',
    hostname: 'example.com',
    body: 'Body content.',
    references: [],
    images: [],
  };

  it('renders title, body, and footer', () => {
    const md = assembleMarkdown(BASE);
    expect(md).toContain('# Hello World');
    expect(md).toContain('Body content.');
    expect(md).toContain('---\n_Source: https://example.com/p — Captured: 2026-05-18T12:00:00.000Z_');
  });

  it('uses em-dash (U+2014) in footer', () => {
    const md = assembleMarkdown(BASE);
    expect(md).toContain('—');
    expect(md).not.toContain(' - Captured');
  });

  it('ends with a single trailing newline', () => {
    const md = assembleMarkdown(BASE);
    expect(md.endsWith('\n')).toBe(true);
    expect(md.endsWith('\n\n')).toBe(false);
  });

  it('skips References section when empty', () => {
    const md = assembleMarkdown({ ...BASE, references: [] });
    expect(md).not.toContain('## References');
  });

  it('skips Images section when empty', () => {
    const md = assembleMarkdown({ ...BASE, images: [] });
    expect(md).not.toContain('## Images');
  });

  it('renders References section with deduped same-domain links', () => {
    const md = assembleMarkdown({
      ...BASE,
      references: [
        { text: 'a', url: 'https://example.com/a' },
        { text: 'b', url: 'https://example.com/b' },
        { text: 'a-again', url: 'https://example.com/a' },
      ],
    });
    expect(md).toContain('## References');
    expect(md).toContain('- [a](https://example.com/a)');
    expect(md).toContain('- [b](https://example.com/b)');
    expect(md.match(/example\.com\/a/g).length).toBe(1);
  });

  it('renders Images section with deduped entries', () => {
    const md = assembleMarkdown({
      ...BASE,
      images: [
        { alt: 'one', url: 'https://cdn.example.com/a.png' },
        { alt: 'two', url: 'https://cdn.example.com/b.png' },
        { alt: 'one again', url: 'https://cdn.example.com/a.png' },
      ],
    });
    expect(md).toContain('## Images');
    expect(md).toContain('- ![one](https://cdn.example.com/a.png)');
    expect(md).toContain('- ![two](https://cdn.example.com/b.png)');
    expect(md.match(/cdn\.example\.com\/a\.png/g).length).toBe(1);
  });

  it('escapes md-special chars in reference text', () => {
    const md = assembleMarkdown({
      ...BASE,
      references: [{ text: '*emph* link', url: 'https://example.com/x' }],
    });
    expect(md).toContain('- [\\*emph\\* link](https://example.com/x)');
  });

  it('title fallback: hostname when no title', () => {
    const md = assembleMarkdown({ ...BASE, title: '' });
    expect(md).toContain('# example.com');
  });

  it('title fallback: h1Fallback when title and hostname missing', () => {
    const md = assembleMarkdown({ ...BASE, title: '', hostname: '', h1Fallback: 'From H1' });
    expect(md).toContain('# From H1');
  });

  it("title fallback: 'Untitled' when everything missing", () => {
    const md = assembleMarkdown({ ...BASE, title: '', hostname: '', h1Fallback: '' });
    expect(md).toContain('# Untitled');
  });

  it('collapses excess blank lines', () => {
    const md = assembleMarkdown({ ...BASE, body: 'line1\n\n\n\nline2' });
    expect(md).not.toMatch(/\n{3,}/);
  });

  it('omits body block when empty', () => {
    const md = assembleMarkdown({ ...BASE, body: '' });
    expect(md).toContain('# Hello World');
    expect(md).toContain('Source:');
  });
});

describe('filenameSlug', () => {
  it('lowercases and dashes', () => {
    expect(filenameSlug('Hello World')).toBe('hello-world');
  });
  it('strips non-alnum', () => {
    expect(filenameSlug("Foo's Bar / Baz")).toBe('foo-s-bar-baz');
  });
  it('caps at 60 chars and trims trailing dashes', () => {
    const long = 'a'.repeat(70);
    expect(filenameSlug(long).length).toBeLessThanOrEqual(60);
  });
  it('falls back to "page" for empty', () => {
    expect(filenameSlug('')).toBe('page');
    expect(filenameSlug('!!!')).toBe('page');
    expect(filenameSlug(null)).toBe('page');
  });
});
