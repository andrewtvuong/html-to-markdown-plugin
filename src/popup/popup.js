import { htmlToMarkdown } from '../lib/markdown.js';
import { assembleMarkdown, filenameSlug } from '../lib/assemble.js';

const statusEl = document.getElementById('status');
const errorEl = document.getElementById('error');
const copyBtn = document.getElementById('copy');
const downloadBtn = document.getElementById('download');
const previewEl = document.getElementById('preview');

let markdownText = '';
let titleForSlug = 'page';

const UNSUPPORTED_URL_PREFIXES = [
  'chrome://',
  'chrome-extension://',
  'edge://',
  'about:',
  'view-source:',
  'https://chrome.google.com/webstore/',
  'https://chromewebstore.google.com/',
];

function setStatus(msg) {
  statusEl.textContent = msg;
}

function showError(msg) {
  errorEl.hidden = false;
  errorEl.textContent = msg;
  statusEl.textContent = '';
}

function isUnsupportedUrl(url) {
  if (!url) return false;
  const lower = url.toLowerCase();
  for (const p of UNSUPPORTED_URL_PREFIXES) {
    if (lower.startsWith(p)) return true;
  }
  if (lower.endsWith('.pdf')) return true;
  return false;
}

async function run() {
  setStatus('Reading page…');
  let tab;
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    tab = tabs && tabs[0];
  } catch (_e) {
    showError('Could not access the active tab.');
    return;
  }
  if (!tab || !tab.id) {
    showError('No active tab.');
    return;
  }
  if (tab.url && isUnsupportedUrl(tab.url)) {
    showError("This page can't be converted (browser/internal page).");
    return;
  }

  let injection;
  try {
    injection = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['vendor/readability/Readability.js', 'content/extract.js'],
    });
  } catch (e) {
    showError(`Couldn't read this page: ${String((e && e.message) || e)}`);
    return;
  }

  const result = injection && injection[0] && injection[0].result;
  if (!result || result.ok !== true) {
    const reason = result && result.reason;
    if (reason === 'unsupported-url') {
      showError("This page can't be converted (browser/internal page).");
    } else if (reason === 'pdf-page') {
      showError('PDF pages are not supported.');
    } else if (reason === 'no-content') {
      showError("Couldn't extract readable content from this page.");
    } else if (reason === 'extraction-error') {
      showError(`Extraction failed: ${result.message || 'unknown error'}`);
    } else {
      showError('Conversion failed.');
    }
    return;
  }

  const {
    contentHtml,
    title,
    readabilityTitle,
    h1Fallback,
    url,
    hostname,
    capturedAt,
    usedFallback,
  } = result;
  const titleCandidate = (title && title.trim()) || readabilityTitle || '';

  const conv = htmlToMarkdown(contentHtml, { pageUrl: url, hostname });
  const md = assembleMarkdown({
    title: titleCandidate,
    url,
    capturedAt,
    hostname,
    body: conv.body,
    references: conv.references,
    images: conv.images,
    h1Fallback,
  });

  markdownText = md;
  titleForSlug = titleCandidate || h1Fallback || hostname || 'page';

  copyBtn.disabled = false;
  downloadBtn.disabled = false;

  const refsCount = new Set(conv.references.map((r) => r.url)).size;
  const imgsCount = new Set(conv.images.map((i) => i.url)).size;
  const chars = md.length;
  const fallbackNote = usedFallback ? ' · fallback' : '';
  setStatus(
    `Converted ${chars.toLocaleString()} chars · ${refsCount} ref${refsCount === 1 ? '' : 's'} · ${imgsCount} img${imgsCount === 1 ? '' : 's'}${fallbackNote}`
  );
  previewEl.textContent = md;
}

copyBtn.addEventListener('click', async () => {
  if (!markdownText) return;
  try {
    await navigator.clipboard.writeText(markdownText);
    setStatus('Copied to clipboard.');
  } catch (e) {
    showError(`Copy failed: ${String((e && e.message) || e)}`);
  }
});

downloadBtn.addEventListener('click', () => {
  if (!markdownText) return;
  try {
    const blob = new Blob([markdownText], { type: 'text/markdown;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = `${filenameSlug(titleForSlug)}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    setStatus('Downloaded.');
  } catch (e) {
    showError(`Download failed: ${String((e && e.message) || e)}`);
  }
});

run();
