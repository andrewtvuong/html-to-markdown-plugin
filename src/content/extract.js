(() => {
  const UNSUPPORTED_PROTOCOLS = new Set([
    'chrome:',
    'chrome-extension:',
    'view-source:',
    'about:',
    'edge:',
    'moz-extension:',
  ]);

  const STRIP_SELECTORS = [
    'script', 'style', 'noscript', 'iframe',
    'nav', 'header', 'footer', 'aside', 'form',
    '[hidden]', '[aria-hidden="true"]',
    'template', 'link', 'meta',
    '[data-html-to-markdown-plugin]',
  ].join(',');

  function buildFallbackHtmlString() {
    const node =
      document.querySelector('main') ||
      document.querySelector('[role="main"]') ||
      document.querySelector('article') ||
      document.body;
    if (!node) return '';
    const clone = node.cloneNode(true);
    clone.querySelectorAll(STRIP_SELECTORS).forEach((el) => el.remove());
    return clone.innerHTML;
  }

  function absolutizeUrls(html) {
    if (!html) return '';
    try {
      const tmp = document.implementation.createHTMLDocument('');
      const base = tmp.createElement('base');
      base.setAttribute('href', location.href);
      tmp.head.appendChild(base);
      tmp.body.innerHTML = html;
      tmp.querySelectorAll('a[href]').forEach((a) => {
        try {
          a.setAttribute('href', a.href);
        } catch (_e) {
          /* leave as-is */
        }
      });
      tmp.querySelectorAll('img[src]').forEach((img) => {
        try {
          img.setAttribute('src', img.src);
        } catch (_e) {
          /* leave as-is */
        }
      });
      return tmp.body.innerHTML;
    } catch (_e) {
      return html;
    }
  }

  try {
    if (UNSUPPORTED_PROTOCOLS.has(location.protocol)) {
      return { ok: false, reason: 'unsupported-url', protocol: location.protocol };
    }
    if (
      location.pathname.toLowerCase().endsWith('.pdf') ||
      (document.contentType && document.contentType === 'application/pdf')
    ) {
      return { ok: false, reason: 'pdf-page' };
    }

    let article = null;
    try {
      if (typeof Readability !== 'undefined') {
        const docClone = document.cloneNode(true);
        article = new Readability(docClone, { charThreshold: 100 }).parse();
      }
    } catch (_e) {
      article = null;
    }

    let rawContent = '';
    let usedFallback = false;
    let readabilityTitle = '';
    if (article && article.content && article.content.trim()) {
      rawContent = article.content;
      readabilityTitle = (article.title || '').trim();
    } else {
      usedFallback = true;
      rawContent = buildFallbackHtmlString();
    }

    const contentHtml = absolutizeUrls(rawContent);
    if (!contentHtml || !contentHtml.trim()) {
      return { ok: false, reason: 'no-content' };
    }

    let h1Fallback = '';
    try {
      const h1 = document.querySelector('h1');
      if (h1) h1Fallback = (h1.textContent || '').trim();
    } catch (_e) {
      h1Fallback = '';
    }

    return {
      ok: true,
      title: document.title || '',
      readabilityTitle,
      h1Fallback,
      url: location.href,
      hostname: location.hostname,
      contentHtml,
      capturedAt: new Date().toISOString(),
      usedFallback,
    };
  } catch (e) {
    return {
      ok: false,
      reason: 'extraction-error',
      message: String((e && e.message) || e),
    };
  }
})();
