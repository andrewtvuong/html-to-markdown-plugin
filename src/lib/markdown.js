import { isAllowedLinkHref, isAllowedImageSrc, isSameDomain } from './filters.js';
import { escapeMdText, escapeMdTableCell } from './escape.js';

const DROP_TAGS = new Set([
  'script', 'style', 'noscript', 'iframe', 'svg', 'canvas',
  'video', 'audio', 'source', 'track', 'embed', 'object',
  'button', 'form', 'input', 'select', 'textarea', 'label',
  'template', 'link', 'meta', 'head', 'dialog', 'menu',
]);

export function htmlToMarkdown(html, { pageUrl = '', hostname = '' } = {}) {
  const doc = new DOMParser().parseFromString(html || '', 'text/html');
  const ctx = {
    pageUrl,
    hostname,
    references: [],
    images: [],
    listStack: [],
    insidePre: false,
    insideCode: false,
    insideLink: false,
  };
  const body = serializeChildren(doc.body, ctx);
  return {
    body: finalizeBody(body),
    references: ctx.references,
    images: ctx.images,
  };
}

function finalizeBody(s) {
  const out = String(s || '').replace(/\n{3,}/g, '\n\n');
  return out.trim();
}

function serialize(node, ctx) {
  if (!node) return '';
  if (node.nodeType === 3) {
    return serializeText(node.nodeValue, ctx);
  }
  if (node.nodeType !== 1) return '';
  const tag = node.tagName.toLowerCase();
  if (DROP_TAGS.has(tag)) return '';
  return serializeElement(node, tag, ctx);
}

function serializeChildren(node, ctx) {
  if (!node) return '';
  let out = '';
  for (const child of node.childNodes) {
    out += serialize(child, ctx);
  }
  return out;
}

function serializeText(text, ctx) {
  if (text == null) return '';
  if (ctx.insidePre || ctx.insideCode) return text;
  const collapsed = String(text).replace(/\s+/g, ' ');
  if (!collapsed) return '';
  return escapeMdText(collapsed);
}

function serializeInline(el, ctx) {
  return serializeChildren(el, ctx).replace(/\n+/g, ' ').trim();
}

function serializeElement(el, tag, ctx) {
  switch (tag) {
    case 'h1': case 'h2': case 'h3': case 'h4': case 'h5': case 'h6': {
      const level = Number(tag[1]);
      const inner = serializeInline(el, ctx);
      if (!inner) return '';
      return `\n\n${'#'.repeat(level)} ${inner}\n\n`;
    }
    case 'p': {
      const inner = serializeChildren(el, ctx).trim();
      if (!inner) return '';
      return `\n\n${inner}\n\n`;
    }
    case 'strong': case 'b': {
      const inner = serializeChildren(el, ctx).trim();
      if (!inner) return '';
      return `**${inner}**`;
    }
    case 'em': case 'i': {
      const inner = serializeChildren(el, ctx).trim();
      if (!inner) return '';
      return `*${inner}*`;
    }
    case 'del': case 's': case 'strike': {
      const inner = serializeChildren(el, ctx).trim();
      if (!inner) return '';
      return `~~${inner}~~`;
    }
    case 'code': {
      if (ctx.insidePre) {
        return serializeChildren(el, ctx);
      }
      const inner = el.textContent || '';
      if (!inner) return '';
      return formatInlineCode(inner);
    }
    case 'br': {
      if (ctx.insidePre) return '\n';
      return '  \n';
    }
    case 'hr': {
      return '\n\n---\n\n';
    }
    case 'a': {
      return serializeLink(el, ctx);
    }
    case 'img': {
      return serializeImage(el, ctx);
    }
    case 'ul': case 'ol': {
      return serializeList(el, tag, ctx);
    }
    case 'li': {
      return serializeChildren(el, ctx);
    }
    case 'blockquote': {
      const inner = serializeChildren(el, ctx).trim();
      if (!inner) return '';
      const quoted = inner
        .split('\n')
        .map((l) => (l.length ? `> ${l}` : '>'))
        .join('\n');
      return `\n\n${quoted}\n\n`;
    }
    case 'pre': {
      return serializePre(el, ctx);
    }
    case 'table': {
      return serializeTable(el, ctx);
    }
    case 'figure': {
      return serializeFigure(el, ctx);
    }
    case 'figcaption': {
      const inner = serializeInline(el, ctx);
      if (!inner) return '';
      return `\n\n*${inner}*\n\n`;
    }
    case 'dl': case 'dt': case 'dd': {
      return serializeDefList(el, tag, ctx);
    }
    case 'details': {
      return serializeDetails(el, ctx);
    }
    case 'summary': {
      const inner = serializeInline(el, ctx);
      if (!inner) return '';
      return `**${inner}**\n\n`;
    }
    case 'picture': {
      return serializeChildren(el, ctx);
    }
    case 'sup': case 'sub': case 'mark': case 'u': case 'span': case 'font':
    case 'small': case 'time': case 'cite': case 'abbr': case 'q': case 'kbd':
    case 'samp': case 'var': case 'bdi': case 'bdo': case 'ruby': case 'rt':
    case 'rp': case 'wbr': {
      return serializeChildren(el, ctx);
    }
    case 'div': case 'section': case 'article': case 'aside': case 'nav':
    case 'header': case 'footer': case 'main': case 'address': {
      return serializeChildren(el, ctx);
    }
    default:
      return serializeChildren(el, ctx);
  }
}

function serializeLink(el, ctx) {
  if (ctx.insideLink) {
    return serializeChildren(el, ctx);
  }
  const rawHref = el.getAttribute('href');
  const filtered = isAllowedLinkHref(rawHref, ctx.pageUrl);
  if (!filtered) {
    return serializeChildren(el, ctx);
  }
  ctx.insideLink = true;
  const innerText = serializeChildren(el, ctx).replace(/\s+/g, ' ').trim();
  ctx.insideLink = false;
  const text = innerText || filtered;
  if (isSameDomain(filtered, ctx.hostname)) {
    ctx.references.push({ text, url: filtered });
  }
  return `[${text}](${filtered})`;
}

function serializeImage(el, ctx) {
  const rawSrc = el.getAttribute('src') || '';
  const filtered = isAllowedImageSrc(rawSrc, ctx.pageUrl);
  if (!filtered) return '';
  const alt = (el.getAttribute('alt') || '').trim();
  ctx.images.push({ alt, url: filtered });
  return `![${escapeMdText(alt)}](${filtered})`;
}

function serializeList(el, tag, ctx) {
  const isOrdered = tag === 'ol';
  let counter = isOrdered ? parseInt(el.getAttribute('start') || '1', 10) : 1;
  if (!Number.isFinite(counter)) counter = 1;
  const items = [];
  for (const child of el.children) {
    if (!child) continue;
    const childTag = child.tagName.toLowerCase();
    if (childTag !== 'li') continue;
    const marker = isOrdered ? `${counter}.` : '-';
    counter++;
    ctx.listStack.push({ type: tag });
    const inner = serializeChildren(child, ctx).trim();
    ctx.listStack.pop();
    if (!inner) continue;
    const lines = inner.split('\n');
    let formatted = `${marker} ${lines[0]}`;
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].length === 0) {
        formatted += '\n';
      } else {
        formatted += `\n  ${lines[i]}`;
      }
    }
    items.push(formatted);
  }
  if (!items.length) return '';
  const joined = items.join('\n');
  if (ctx.listStack.length === 0) {
    return `\n\n${joined}\n\n`;
  }
  return `\n${joined}`;
}

function serializePre(el, ctx) {
  const codeEl = el.querySelector('code');
  let lang = '';
  if (codeEl) {
    const className = codeEl.className || '';
    const match = className.match(/(?:^|\s)(?:language|lang)-([a-zA-Z0-9_+#-]+)/);
    if (match) lang = match[1];
  }
  ctx.insidePre = true;
  const content = (codeEl || el).textContent || '';
  ctx.insidePre = false;
  let fence = '```';
  const runs = content.match(/`{3,}/g);
  if (runs) {
    const maxRun = Math.max(...runs.map((r) => r.length));
    fence = '`'.repeat(maxRun + 1);
  }
  const trimmed = content.replace(/\n+$/, '');
  return `\n\n${fence}${lang}\n${trimmed}\n${fence}\n\n`;
}

function serializeTable(el, ctx) {
  const trList = Array.from(
    el.querySelectorAll(':scope > thead > tr, :scope > tbody > tr, :scope > tfoot > tr, :scope > tr')
  );
  if (!trList.length) return '';
  const rows = [];
  for (const tr of trList) {
    const cells = [];
    const alignments = [];
    for (const cell of tr.children) {
      const t = cell.tagName.toLowerCase();
      if (t !== 'td' && t !== 'th') continue;
      const inline = serializeChildren(cell, ctx).replace(/\n+/g, ' ').trim();
      cells.push(escapeMdTableCell(inline));
      const align =
        (cell.getAttribute('align') ||
          (cell.style && cell.style.textAlign) ||
          '').toLowerCase();
      alignments.push(align);
    }
    if (!cells.length) continue;
    const parentTag = tr.parentElement ? tr.parentElement.tagName.toLowerCase() : '';
    rows.push({ cells, alignments, isHeader: parentTag === 'thead' });
  }
  if (!rows.length) return '';
  const headerRow = rows.find((r) => r.isHeader) || rows[0];
  const dataRows = rows.filter((r) => r !== headerRow);
  const colCount = Math.max(...rows.map((r) => r.cells.length));
  const header = pad(headerRow.cells, colCount);
  const align = pad(headerRow.alignments, colCount);
  const sep = align.map((a) => {
    const v = (a || '').toLowerCase();
    if (v === 'center') return ':---:';
    if (v === 'right') return '---:';
    if (v === 'left') return ':---';
    return '---';
  });
  const lines = [];
  lines.push(`| ${header.join(' | ')} |`);
  lines.push(`| ${sep.join(' | ')} |`);
  for (const r of dataRows) {
    lines.push(`| ${pad(r.cells, colCount).join(' | ')} |`);
  }
  return `\n\n${lines.join('\n')}\n\n`;
}

function pad(arr, n) {
  const out = arr.slice();
  while (out.length < n) out.push('');
  return out;
}

function serializeFigure(el, ctx) {
  let imgMd = '';
  let captionMd = '';
  for (const child of el.children) {
    const t = child.tagName.toLowerCase();
    if (t === 'img') {
      imgMd = serializeImage(child, ctx);
    } else if (t === 'picture') {
      const innerImg = child.querySelector('img');
      if (innerImg) imgMd = serializeImage(innerImg, ctx);
    } else if (t === 'figcaption') {
      const inner = serializeInline(child, ctx);
      if (inner) captionMd = `*${inner}*`;
    }
  }
  if (!imgMd && !captionMd) return serializeChildren(el, ctx);
  const parts = [imgMd, captionMd].filter(Boolean);
  return `\n\n${parts.join('\n\n')}\n\n`;
}

function serializeDefList(el, tag, ctx) {
  if (tag !== 'dl') {
    return serializeChildren(el, ctx);
  }
  let out = '';
  for (const child of el.children) {
    const t = child.tagName.toLowerCase();
    if (t === 'dt') {
      const term = serializeInline(child, ctx);
      if (term) out += `\n**${term}**\n`;
    } else if (t === 'dd') {
      const def = serializeChildren(child, ctx).trim();
      if (def) {
        const indented = def
          .split('\n')
          .map((l) => (l.length ? `  ${l}` : ''))
          .join('\n');
        out += `${indented}\n`;
      }
    }
  }
  return out.trim() ? `\n\n${out.trim()}\n\n` : '';
}

function serializeDetails(el, ctx) {
  let summaryMd = '';
  let bodyMd = '';
  for (const child of el.childNodes) {
    if (child.nodeType !== 1) {
      bodyMd += serialize(child, ctx);
      continue;
    }
    const t = child.tagName.toLowerCase();
    if (t === 'summary') {
      const inner = serializeInline(child, ctx);
      if (inner) summaryMd = `**${inner}**`;
    } else {
      bodyMd += serialize(child, ctx);
    }
  }
  const combined = [summaryMd, bodyMd.trim()].filter(Boolean).join('\n\n');
  if (!combined) return '';
  return `\n\n${combined}\n\n`;
}

function formatInlineCode(content) {
  const matches = content.match(/`+/g);
  const max = matches ? Math.max(...matches.map((m) => m.length)) : 0;
  const fence = '`'.repeat(max + 1);
  const needsPad = content.startsWith('`') || content.endsWith('`');
  const inner = needsPad ? ` ${content} ` : content;
  return `${fence}${inner}${fence}`;
}
