import { describe, it, expect } from 'vitest';
import { escapeMdText, escapeMdTableCell } from '../src/lib/escape.js';

describe('escapeMdText', () => {
  it('escapes backslash', () => {
    expect(escapeMdText('a\\b')).toBe('a\\\\b');
  });
  it('escapes backticks', () => {
    expect(escapeMdText('a`b')).toBe('a\\`b');
  });
  it('escapes asterisks', () => {
    expect(escapeMdText('*emph*')).toBe('\\*emph\\*');
  });
  it('escapes brackets', () => {
    expect(escapeMdText('[label]')).toBe('\\[label\\]');
  });
  it('escapes underscores at word boundary', () => {
    expect(escapeMdText('_emph_')).toBe('\\_emph\\_');
    expect(escapeMdText('a _b_ c')).toBe('a \\_b\\_ c');
  });
  it('does NOT escape underscore inside word', () => {
    expect(escapeMdText('snake_case_var')).toBe('snake_case_var');
  });
  it('escapes leading # at line start', () => {
    expect(escapeMdText('# heading')).toBe('\\# heading');
    expect(escapeMdText('hello\n# foo')).toBe('hello\n\\# foo');
  });
  it('escapes leading -, +, > at line start', () => {
    expect(escapeMdText('- item')).toBe('\\- item');
    expect(escapeMdText('+ item')).toBe('\\+ item');
    expect(escapeMdText('> quote')).toBe('\\> quote');
  });
  it('escapes ordered-list marker at line start', () => {
    expect(escapeMdText('1. item')).toBe('1\\. item');
    expect(escapeMdText('  42. item')).toBe('  42\\. item');
  });
  it('escapes < when it looks like a tag start', () => {
    expect(escapeMdText('<div>')).toBe('\\<div>');
    expect(escapeMdText('a <b c')).toBe('a \\<b c');
  });
  it('does not escape < followed by digit', () => {
    expect(escapeMdText('5 < 10')).toBe('5 < 10');
  });
  it('escapes > at line start only', () => {
    expect(escapeMdText('> quote')).toBe('\\> quote');
    expect(escapeMdText('a > b')).toBe('a > b');
  });
  it('does not escape - mid-line', () => {
    expect(escapeMdText('a - b')).toBe('a - b');
  });
  it('returns empty for null/undefined', () => {
    expect(escapeMdText(null)).toBe('');
    expect(escapeMdText(undefined)).toBe('');
  });
});

describe('escapeMdTableCell', () => {
  it('escapes pipe characters', () => {
    expect(escapeMdTableCell('a | b')).toBe('a \\| b');
  });
  it('collapses newlines to spaces', () => {
    expect(escapeMdTableCell('a\nb\nc')).toBe('a b c');
  });
  it('applies normal md escaping too', () => {
    expect(escapeMdTableCell('[x] | *y*')).toBe('\\[x\\] \\| \\*y\\*');
  });
});
