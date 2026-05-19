import { dedupeByKey } from './dedupe.js';
import { escapeMdText } from './escape.js';

export function assembleMarkdown({
  title,
  url,
  capturedAt,
  hostname,
  body,
  references,
  images,
  h1Fallback,
}) {
  const finalTitle = pickTitle({ title, hostname, h1Fallback });
  const dedupedRefs = dedupeByKey(references || [], (r) => r.url);
  const dedupedImgs = dedupeByKey(images || [], (i) => i.url);

  const parts = [];
  parts.push(`# ${finalTitle}`);
  parts.push('');
  if (body && body.trim()) {
    parts.push(body.trim());
    parts.push('');
  }
  if (dedupedRefs.length) {
    parts.push('## References');
    parts.push('');
    for (const r of dedupedRefs) {
      const text = (r.text || '').trim() || r.url;
      parts.push(`- [${escapeMdText(text)}](${r.url})`);
    }
    parts.push('');
  }
  if (dedupedImgs.length) {
    parts.push('## Images');
    parts.push('');
    for (const im of dedupedImgs) {
      const alt = (im.alt || '').trim();
      parts.push(`- ![${escapeMdText(alt)}](${im.url})`);
    }
    parts.push('');
  }
  parts.push('---');
  parts.push(`_Source: ${url || ''} — Captured: ${capturedAt || ''}_`);

  let out = parts.join('\n');
  out = out.replace(/\n{3,}/g, '\n\n');
  if (!out.endsWith('\n')) out += '\n';
  return out;
}

function pickTitle({ title, hostname, h1Fallback }) {
  const t = (title || '').trim();
  if (t) return t;
  const h = (h1Fallback || '').trim();
  if (h) return h;
  if (hostname) return String(hostname).trim();
  return 'Untitled';
}

export function filenameSlug(title) {
  const t = (title || '').toLowerCase().trim();
  if (!t) return 'page';
  let slug = t.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (!slug) return 'page';
  if (slug.length > 60) slug = slug.slice(0, 60).replace(/-+$/, '');
  return slug;
}
