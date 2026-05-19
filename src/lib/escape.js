export function escapeMdText(s) {
  if (s == null) return '';
  let out = String(s);

  out = out.replace(/([\\`*[\]])/g, '\\$1');

  out = out.replace(/(^|\s)_/g, '$1\\_');
  out = out.replace(/_(?=\s|$)/g, '\\_');

  out = out.replace(/<(?=[a-zA-Z/!?]|https?:|mailto:)/g, '\\<');

  const lines = out.split('\n');
  for (let i = 0; i < lines.length; i++) {
    lines[i] = lines[i]
      .replace(/^(\s*)([#\-+>])/, '$1\\$2')
      .replace(/^(\s*)(\d+)\./, '$1$2\\.');
  }
  return lines.join('\n');
}

export function escapeMdTableCell(s) {
  if (s == null) return '';
  let out = String(s).replace(/\r?\n/g, ' ');
  out = escapeMdText(out);
  out = out.replace(/\|/g, '\\|');
  return out;
}
