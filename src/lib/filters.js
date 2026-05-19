const DISALLOWED_LINK_SCHEMES = ['javascript:', 'data:', 'blob:', 'mailto:', 'tel:', 'vbscript:', 'file:'];

export function resolveUrl(raw, base) {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (!s) return null;
  try {
    return new URL(s, base).href;
  } catch {
    return null;
  }
}

export function isAllowedLinkHref(rawHref, baseUrl) {
  if (rawHref == null) return null;
  const s = String(rawHref).trim();
  if (!s) return null;
  if (s.startsWith('#')) return null;
  const lower = s.toLowerCase();
  for (const scheme of DISALLOWED_LINK_SCHEMES) {
    if (lower.startsWith(scheme)) return null;
  }
  let url;
  try {
    url = new URL(s, baseUrl);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  try {
    const base = new URL(baseUrl);
    if (
      url.origin === base.origin &&
      url.pathname === base.pathname &&
      url.search === base.search &&
      url.hash
    ) {
      return null;
    }
  } catch {
    /* baseUrl couldn't parse — skip fragment-equality check */
  }
  return url.href;
}

export function isAllowedImageSrc(rawSrc, baseUrl) {
  if (rawSrc == null) return null;
  const s = String(rawSrc).trim();
  if (!s) return null;
  const lower = s.toLowerCase();
  if (lower.startsWith('data:') || lower.startsWith('blob:')) return null;
  let url;
  try {
    url = new URL(s, baseUrl);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  return url.href;
}

export function isSameDomain(absoluteUrl, pageHostname) {
  if (!absoluteUrl || !pageHostname) return false;
  try {
    const u = new URL(absoluteUrl);
    return u.hostname.toLowerCase() === String(pageHostname).toLowerCase();
  } catch {
    return false;
  }
}
