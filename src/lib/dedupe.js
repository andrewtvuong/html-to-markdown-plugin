export function dedupeByKey(items, keyFn) {
  if (!items || !items.length) return [];
  const seen = new Set();
  const result = [];
  for (const item of items) {
    const key = keyFn(item);
    if (key == null) continue;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}
