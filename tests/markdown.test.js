import { describe, it, expect } from 'vitest';
import { htmlToMarkdown } from '../src/lib/markdown.js';

const PAGE_URL = 'https://example.com/posts/article';
const HOSTNAME = 'example.com';

function md(html) {
  return htmlToMarkdown(html, { pageUrl: PAGE_URL, hostname: HOSTNAME });
}

describe('headings', () => {
  it('h1 → # heading', () => {
    expect(md('<h1>Hello</h1>').body).toBe('# Hello');
  });
  it('h2-h6 produce correct hash counts', () => {
    for (let n = 1; n <= 6; n++) {
      const r = md(`<h${n}>T</h${n}>`);
      expect(r.body).toBe(`${'#'.repeat(n)} T`);
    }
  });
  it('preserves inline formatting inside headings', () => {
    expect(md('<h2>Hello <strong>world</strong></h2>').body).toBe('## Hello **world**');
  });
  it('allows link inside heading', () => {
    const r = md('<h3><a href="https://other.com/x">click</a></h3>');
    expect(r.body).toBe('### [click](https://other.com/x)');
  });
  it('collapses newlines in heading content', () => {
    expect(md('<h2>line\nbreak</h2>').body).toBe('## line break');
  });
});

describe('paragraphs and inline', () => {
  it('paragraph wraps text', () => {
    expect(md('<p>Hello world</p>').body).toBe('Hello world');
  });
  it('collapses interior whitespace', () => {
    expect(md('<p>a   b  c</p>').body).toBe('a b c');
  });
  it('strong → **', () => {
    expect(md('<p><strong>x</strong></p>').body).toBe('**x**');
  });
  it('b → **', () => {
    expect(md('<p><b>x</b></p>').body).toBe('**x**');
  });
  it('em → *', () => {
    expect(md('<p><em>x</em></p>').body).toBe('*x*');
  });
  it('i → *', () => {
    expect(md('<p><i>x</i></p>').body).toBe('*x*');
  });
  it('del → ~~', () => {
    expect(md('<p><del>gone</del></p>').body).toBe('~~gone~~');
  });
  it('br renders as two-space line break', () => {
    expect(md('<p>line one<br>line two</p>').body).toBe('line one  \nline two');
  });
});

describe('inline code', () => {
  it('wraps with single backtick', () => {
    expect(md('<p><code>foo</code></p>').body).toBe('`foo`');
  });
  it('escalates fence length when content contains backticks', () => {
    expect(md('<p><code>a`b</code></p>').body).toBe('``a`b``');
  });
  it('pads when content starts/ends with backtick', () => {
    expect(md('<p><code>`x`</code></p>').body).toBe('`` `x` ``');
  });
});

describe('lists', () => {
  it('renders flat unordered list', () => {
    const r = md('<ul><li>a</li><li>b</li></ul>');
    expect(r.body).toBe('- a\n- b');
  });
  it('renders flat ordered list', () => {
    const r = md('<ol><li>a</li><li>b</li></ol>');
    expect(r.body).toBe('1. a\n2. b');
  });
  it('respects ol[start] attribute', () => {
    const r = md('<ol start="5"><li>a</li><li>b</li></ol>');
    expect(r.body).toBe('5. a\n6. b');
  });
  it('renders nested list with 2-space indent', () => {
    const r = md('<ul><li>A<ul><li>B</li></ul></li></ul>');
    expect(r.body).toBe('- A\n  - B');
  });
  it('renders three-level nested list', () => {
    const r = md('<ul><li>A<ul><li>B<ul><li>C</li></ul></li></ul></li></ul>');
    expect(r.body).toBe('- A\n  - B\n    - C');
  });
  it('renders li with paragraph children', () => {
    const r = md('<ul><li><p>p1</p><p>p2</p></li></ul>');
    expect(r.body).toBe('- p1\n\n  p2');
  });
});

describe('blockquote', () => {
  it('prefixes each line with > ', () => {
    expect(md('<blockquote><p>hi</p></blockquote>').body).toBe('> hi');
  });
  it('supports nested blockquotes', () => {
    const r = md('<blockquote><p>outer</p><blockquote><p>inner</p></blockquote></blockquote>');
    expect(r.body).toContain('> outer');
    expect(r.body).toContain('> > inner');
  });
});

describe('pre/code', () => {
  it('renders fenced block without language', () => {
    const r = md('<pre><code>const x = 1;</code></pre>');
    expect(r.body).toBe('```\nconst x = 1;\n```');
  });
  it('renders fenced block with language from class', () => {
    const r = md('<pre><code class="language-js">const x = 1;</code></pre>');
    expect(r.body).toBe('```js\nconst x = 1;\n```');
  });
  it('supports lang-* class', () => {
    const r = md('<pre><code class="lang-python">x = 1</code></pre>');
    expect(r.body).toBe('```python\nx = 1\n```');
  });
  it('escalates fence when content contains triple backticks', () => {
    const r = md('<pre><code>say ```hi```</code></pre>');
    expect(r.body).toBe('````\nsay ```hi```\n````');
  });
  it('preserves whitespace and indentation', () => {
    const r = md('<pre><code>  if (x) {\n    y();\n  }</code></pre>');
    expect(r.body).toBe('```\n  if (x) {\n    y();\n  }\n```');
  });
});

describe('horizontal rule', () => {
  it('renders ---', () => {
    expect(md('<p>a</p><hr><p>b</p>').body).toBe('a\n\n---\n\nb');
  });
});

describe('links', () => {
  it('renders absolute link inline', () => {
    const r = md('<p><a href="https://other.com/x">click</a></p>');
    expect(r.body).toBe('[click](https://other.com/x)');
  });
  it('renders relative link resolved against pageUrl', () => {
    const r = md('<p><a href="other">click</a></p>');
    expect(r.body).toBe('[click](https://example.com/posts/other)');
  });
  it('renders URL as text when link has no inner text', () => {
    const r = md('<p><a href="https://other.com/x"></a></p>');
    expect(r.body).toBe('[https://other.com/x](https://other.com/x)');
  });
  it('drops link wrapper for javascript: href, keeps inner text', () => {
    const r = md('<p><a href="javascript:alert(1)">click</a></p>');
    expect(r.body).toBe('click');
  });
  it('drops link wrapper for pure fragment href', () => {
    const r = md('<p><a href="#section">jump</a></p>');
    expect(r.body).toBe('jump');
  });
  it('collects same-domain link into references', () => {
    const r = md('<p><a href="/other">click</a></p>');
    expect(r.references).toEqual([{ text: 'click', url: 'https://example.com/other' }]);
  });
  it('does NOT collect cross-domain link into references', () => {
    const r = md('<p><a href="https://other.com/x">click</a></p>');
    expect(r.references).toEqual([]);
  });
  it('handles nested-anchor source (HTML5 parser auto-splits into siblings)', () => {
    const r = md('<p><a href="https://a.com/x">outer<a href="https://b.com/y">inner</a></a></p>');
    // HTML5 parser closes the outer <a> at the inner <a>, producing two
    // sibling links. We expect both to be rendered.
    expect(r.body).toContain('[outer](https://a.com/x)');
    expect(r.body).toContain('[inner](https://b.com/y)');
  });
});

describe('images', () => {
  it('renders absolute image inline', () => {
    const r = md('<p><img src="https://cdn.example.com/i.png" alt="alt"></p>');
    expect(r.body).toBe('![alt](https://cdn.example.com/i.png)');
  });
  it('resolves relative image against pageUrl', () => {
    const r = md('<p><img src="i.png" alt="A"></p>');
    expect(r.body).toBe('![A](https://example.com/posts/i.png)');
  });
  it('drops image with data: src', () => {
    const r = md('<p><img src="data:image/png;base64,AAAA" alt="A"></p>');
    expect(r.body).toBe('');
    expect(r.images).toEqual([]);
  });
  it('drops image with blob: src', () => {
    const r = md('<p><img src="blob:https://example.com/x" alt="A"></p>');
    expect(r.body).toBe('');
  });
  it('emits empty alt when missing', () => {
    const r = md('<p><img src="https://cdn.example.com/i.png"></p>');
    expect(r.body).toBe('![](https://cdn.example.com/i.png)');
  });
  it('collects images into images array', () => {
    const r = md('<p><img src="https://cdn.example.com/a.png" alt="A"><img src="https://cdn.example.com/b.png" alt="B"></p>');
    expect(r.images).toEqual([
      { alt: 'A', url: 'https://cdn.example.com/a.png' },
      { alt: 'B', url: 'https://cdn.example.com/b.png' },
    ]);
  });
});

describe('figure + figcaption', () => {
  it('renders image then italic caption', () => {
    const r = md('<figure><img src="https://cdn.example.com/i.png" alt="A"><figcaption>Caption</figcaption></figure>');
    expect(r.body).toContain('![A](https://cdn.example.com/i.png)');
    expect(r.body).toContain('*Caption*');
  });
});

describe('tables', () => {
  it('renders GFM table with header row', () => {
    const html = '<table><thead><tr><th>H1</th><th>H2</th></tr></thead><tbody><tr><td>a</td><td>b</td></tr></tbody></table>';
    const r = md(html);
    expect(r.body).toBe('| H1 | H2 |\n| --- | --- |\n| a | b |');
  });
  it('uses first row as header when no thead', () => {
    const html = '<table><tr><th>H1</th><th>H2</th></tr><tr><td>a</td><td>b</td></tr></table>';
    const r = md(html);
    expect(r.body).toContain('| H1 | H2 |');
    expect(r.body).toContain('| a | b |');
  });
  it('escapes pipes in cells', () => {
    const html = '<table><tr><th>A</th></tr><tr><td>a | b</td></tr></table>';
    const r = md(html);
    expect(r.body).toContain('| a \\| b |');
  });
  it('honors center/right alignment from align attribute', () => {
    const html = '<table><thead><tr><th align="center">C</th><th align="right">R</th></tr></thead><tbody><tr><td>x</td><td>y</td></tr></tbody></table>';
    const r = md(html);
    expect(r.body).toContain('| :---: | ---: |');
  });
});

describe('dropped elements', () => {
  it('script content is not emitted', () => {
    const r = md('<p>before</p><script>alert(1)</script><p>after</p>');
    expect(r.body).not.toContain('alert');
    expect(r.body).toContain('before');
    expect(r.body).toContain('after');
  });
  it('style content is not emitted', () => {
    const r = md('<p>x</p><style>.x{color:red}</style>');
    expect(r.body).not.toContain('color:red');
  });
  it('iframe content is not emitted', () => {
    const r = md('<p>x</p><iframe src="https://other.com"></iframe>');
    expect(r.body).not.toContain('iframe');
    expect(r.body).not.toContain('other.com');
  });
  it('form/input/button not emitted', () => {
    const r = md('<form><input type="text"><button>Go</button></form><p>after</p>');
    expect(r.body).toBe('after');
  });
  it('svg content is not emitted', () => {
    const r = md('<p>x</p><svg><text>SVGTEXT</text></svg>');
    expect(r.body).not.toContain('SVGTEXT');
  });
});

describe('transparency for unknown elements', () => {
  it('div/section/article/main recurse children', () => {
    expect(md('<div><p>hi</p></div>').body).toBe('hi');
    expect(md('<section><p>hi</p></section>').body).toBe('hi');
    expect(md('<article><p>hi</p></article>').body).toBe('hi');
    expect(md('<main><p>hi</p></main>').body).toBe('hi');
  });
  it('unknown tags recurse', () => {
    expect(md('<custom-el>hello</custom-el>').body).toBe('hello');
  });
});

describe('text escaping in normal flow', () => {
  it('escapes brackets', () => {
    expect(md('<p>see [link]</p>').body).toBe('see \\[link\\]');
  });
  it('escapes asterisks', () => {
    expect(md('<p>2 * 3 = 6</p>').body).toBe('2 \\* 3 = 6');
  });
  it('does not escape inside inline code', () => {
    const r = md('<p><code>a * b</code></p>');
    expect(r.body).toBe('`a * b`');
  });
});

describe('finalize body', () => {
  it('collapses 3+ blank lines to 2', () => {
    const r = md('<p>a</p><p>b</p><p>c</p>');
    expect(r.body).toBe('a\n\nb\n\nc');
  });
  it('trims outer whitespace', () => {
    const r = md('   <p>hello</p>   ');
    expect(r.body).toBe('hello');
  });
});
