import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { htmlToMarkdown } from '../src/lib/markdown.js';
import { assembleMarkdown } from '../src/lib/assemble.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES = join(__dirname, 'fixtures');

const FOOTER_RE = /\n---\n_Source: https?:\/\/[^ ]+ — Captured: [\dT:.Z+-]+_\n$/;

function loadFixture(name) {
  return readFileSync(join(FIXTURES, name), 'utf8');
}

function bodyOf(html) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  return doc.body.innerHTML;
}

function process(html, { url, hostname, title }) {
  const conv = htmlToMarkdown(bodyOf(html), { pageUrl: url, hostname });
  return assembleMarkdown({
    title,
    url,
    capturedAt: '2026-05-18T12:00:00.000Z',
    hostname,
    body: conv.body,
    references: conv.references,
    images: conv.images,
  });
}

describe('integration: blog-post.html', () => {
  const html = loadFixture('blog-post.html');
  const md = process(html, {
    url: 'https://example.com/posts/things',
    hostname: 'example.com',
    title: 'Blog Post Title',
  });

  it('matches H1 from page', () => {
    expect(md).toContain('# Blog Post Title');
  });
  it('omits script and style content', () => {
    expect(md).not.toContain('SCRIPT_PAYLOAD');
    expect(md).not.toContain('color: red');
  });
  it('renders fenced code block with language', () => {
    expect(md).toContain('```js\nfunction hello() {');
  });
  it('renders nested lists', () => {
    expect(md).toContain('- First item');
    expect(md).toContain('  - Nested item');
  });
  it('keeps cross-domain link inline', () => {
    expect(md).toContain('[cross-domain link](https://elsewhere.io/article)');
  });
  it('References section contains only same-domain link', () => {
    expect(md).toContain('## References');
    expect(md).toContain('- [same-domain link](https://example.com/related-post)');
    // Cross-domain link is kept inline in body but not listed in References.
    const refsSection = md.slice(md.indexOf('## References'), md.indexOf('## Images') > 0 ? md.indexOf('## Images') : md.length);
    expect(refsSection).not.toContain('elsewhere.io');
  });
  it('Images section contains the diagram image', () => {
    expect(md).toContain('## Images');
    expect(md).toContain('- ![Diagram](https://example.com/img/diagram.png)');
  });
  it('strips javascript: link, keeps inner text', () => {
    expect(md).toContain('bad link');
    expect(md).not.toContain('javascript:');
  });
  it('strips pure-fragment link, keeps inner text', () => {
    expect(md).toContain('jump');
    expect(md).not.toContain('](#section-1)');
  });
  it('has footer with em-dash and ISO date', () => {
    expect(md).toMatch(FOOTER_RE);
  });
});

describe('integration: docs-page.html', () => {
  const html = loadFixture('docs-page.html');
  const md = process(html, {
    url: 'https://docs.example.com/web/fetch',
    hostname: 'docs.example.com',
    title: 'Fetch API',
  });

  it('matches H1', () => {
    expect(md).toContain('# Fetch API');
  });
  it('renders GFM table with center alignment', () => {
    expect(md).toContain('| Option | Type | Default |');
    expect(md).toContain('| --- | --- | :---: |');
    expect(md).toContain('| method | string | GET |');
  });
  it('renders code block', () => {
    expect(md).toContain("```js\nfetch('/api/data')");
  });
  it('dedupes References section', () => {
    expect(md).toContain('## References');
    const bodyMatches = md.match(/docs\.example\.com\/docs\/body/g) || [];
    // Should appear once in References (deduped) + twice inline (kept)
    // total occurrences in the assembled doc:
    //  - 2 inline links to body
    //  - 1 in references section (deduped)
    expect(bodyMatches.length).toBe(3);
  });
});

describe('integration: wikipedia-snippet.html', () => {
  const html = loadFixture('wikipedia-snippet.html');
  const md = process(html, {
    url: 'https://en.wikipedia.org/wiki/Markdown',
    hostname: 'en.wikipedia.org',
    title: 'Markdown - Wikipedia',
  });

  it('excludes pure-fragment citation anchors from References', () => {
    expect(md).not.toMatch(/]\(#cite/);
    expect(md).not.toContain('](#cite-1)');
  });
  it('dedupes CommonMark link in References (appears twice inline, once in refs)', () => {
    expect(md).toContain('## References');
    const matches = md.match(/wiki\/CommonMark/g) || [];
    // 2 inline + 1 ref = 3
    expect(matches.length).toBe(3);
  });
  it('dedupes the logo image', () => {
    expect(md).toContain('## Images');
    const matches = md.match(/static\/images\/logo\.png/g) || [];
    // 2 inline + 1 in images section = 3
    expect(matches.length).toBe(3);
  });
});

describe('integration: empty-title.html', () => {
  const html = loadFixture('empty-title.html');
  const md = process(html, {
    url: 'https://example.com/page',
    hostname: 'example.com',
    title: '',
  });

  it('falls back to hostname when title is empty and no h1Fallback provided', () => {
    expect(md).toContain('# example.com');
  });
});

describe('integration: shadow-dom.html', () => {
  const html = loadFixture('shadow-dom.html');
  const md = process(html, {
    url: 'https://example.com/shadow',
    hostname: 'example.com',
    title: 'Shadow Host',
  });

  it('renders light-DOM content only (shadow trees not traversed)', () => {
    expect(md).toContain('Light DOM paragraph one.');
    expect(md).toContain('Light DOM paragraph two.');
  });
});
