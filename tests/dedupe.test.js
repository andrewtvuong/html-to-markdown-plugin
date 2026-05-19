import { describe, it, expect } from 'vitest';
import { dedupeByKey } from '../src/lib/dedupe.js';

describe('dedupeByKey', () => {
  it('preserves first occurrence and stable order', () => {
    const items = [
      { url: 'a', text: 'first-a' },
      { url: 'b', text: 'first-b' },
      { url: 'a', text: 'second-a' },
      { url: 'c', text: 'first-c' },
      { url: 'b', text: 'second-b' },
    ];
    const out = dedupeByKey(items, (i) => i.url);
    expect(out).toEqual([
      { url: 'a', text: 'first-a' },
      { url: 'b', text: 'first-b' },
      { url: 'c', text: 'first-c' },
    ]);
  });
  it('skips items with null/undefined key', () => {
    const items = [
      { url: 'a' },
      { url: null },
      { url: 'b' },
      { url: undefined },
    ];
    expect(dedupeByKey(items, (i) => i.url)).toEqual([{ url: 'a' }, { url: 'b' }]);
  });
  it('returns empty for empty/null input', () => {
    expect(dedupeByKey([], (i) => i)).toEqual([]);
    expect(dedupeByKey(null, (i) => i)).toEqual([]);
  });
});
