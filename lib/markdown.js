const ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

function highlightCode(code, lang) {
  const hashComment = /^(python|py|bash|sh|shell|yaml|yml|ruby|rb|toml|dockerfile)$/.test(lang || '');
  const KEYWORDS =
    'function|const|let|var|if|else|return|for|while|do|switch|case|break|continue|new|class|extends|import|export|from|default|try|catch|finally|throw|async|await|this|typeof|instanceof|in|of|null|undefined|true|false|def|elif|lambda|None|True|False|pass|with|as|print|public|private|static|void|int|string|bool|echo|fi|then';
  const re = new RegExp(
    '(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/' +
      (hashComment ? '|#[^\\n]*' : '') +
      ')|("(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'|`(?:\\\\.|[^`\\\\])*`)|\\b(' +
      KEYWORDS +
      ')\\b|\\b(\\d+(?:\\.\\d+)?)\\b|([A-Za-z_$][\\w$]*)(?=\\()|(===|!==|==|=>|\\+\\+|--|[+\\-*/=<>!&|]+)',
    'g'
  );

  let out = '';
  let last = 0;
  let match;
  while ((match = re.exec(code)) !== null) {
    out += escapeHtml(code.slice(last, match.index));
    const cls = match[1]
      ? 'comment'
      : match[2]
        ? 'string'
        : match[3]
          ? 'keyword'
          : match[4]
            ? 'number'
            : match[5]
              ? 'function'
              : 'operator';
    out += `<span class="token-${cls}">${escapeHtml(match[0])}</span>`;
    last = match.index + match[0].length;
    if (match[0].length === 0) re.lastIndex += 1;
  }
  return out + escapeHtml(code.slice(last));
}

function inlineFormat(text) {
  const codeTokens = [];
  let out = text.replace(/`([^`\n]+)`/g, (_, code) => {
    const token = `\u0000CODE${codeTokens.length}\u0000`;
    codeTokens.push(`<code class="inline-code">${code}</code>`);
    return token;
  });

  out = out.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  );
  out = out.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');
  out = out.replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');
  out = out.replace(/\u0000CODE(\d+)\u0000/g, (_, index) => codeTokens[Number(index)] || '');
  return out;
}

function renderTextBlocks(escapedText) {
  const lines = escapedText.split('\n');
  const html = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^\|.*\|$/.test(trimmed)) {
      const rows = [];
      while (i < lines.length && /^\|.*\|$/.test(lines[i].trim())) {
        const rowLine = lines[i].trim();
        if (!/^\|[\s:|-]+\|$/.test(rowLine)) {
          rows.push(
            rowLine
              .split('|')
              .slice(1, -1)
              .map((cell) => cell.trim())
          );
        }
        i += 1;
      }
      if (rows.length) {
        const [head, ...body] = rows;
        html.push(
          '<div class="table-wrapper"><table class="md-table"><thead><tr>' +
            head.map((cell) => `<th>${inlineFormat(cell)}</th>`).join('') +
            '</tr></thead><tbody>' +
            body
              .map(
                (row) =>
                  '<tr>' +
                  row.map((cell) => `<td>${inlineFormat(cell)}</td>`).join('') +
                  '</tr>'
              )
              .join('') +
            '</tbody></table></div>'
        );
      }
      continue;
    }

    const heading = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      html.push(`<h${level}>${inlineFormat(heading[2])}</h${level}>`);
      i += 1;
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      const parts = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        parts.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      html.push(`<blockquote>${inlineFormat(parts.join(' '))}</blockquote>`);
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      html.push('<ul>' + items.map((item) => `<li>${inlineFormat(item)}</li>`).join('') + '</ul>');
      continue;
    }

    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
        i += 1;
      }
      html.push('<ol>' + items.map((item) => `<li>${inlineFormat(item)}</li>`).join('') + '</ol>');
      continue;
    }

    const paragraph = [];
    while (i < lines.length) {
      const current = lines[i].trim();
      if (!current) break;
      if (
        /^#{1,4}\s+/.test(current) ||
        /^>\s?/.test(current) ||
        /^[-*]\s+/.test(current) ||
        /^\d+[.)]\s+/.test(current) ||
        /^\|.*\|$/.test(current)
      ) {
        break;
      }
      paragraph.push(current);
      i += 1;
    }
    html.push(`<p>${paragraph.map(inlineFormat).join('<br>')}</p>`);
  }

  return html.join('');
}

export function renderMarkdown(source) {
  const text = String(source ?? '');
  const parts = text.split(/(```[\s\S]*?```)/g);

  return parts
    .map((part) => {
      if (part.startsWith('```') && part.endsWith('```')) {
        const match = part.match(/```(\w*)\n?([\s\S]*?)```/);
        const lang = match ? match[1].toLowerCase() : 'text';
        const rawCode = match ? match[2].trim() : part.replace(/```/g, '').trim();
        return `<div class="code-wrapper"><button class="copy-code-btn" type="button" data-code="${escapeHtml(
          rawCode
        )}">Copy</button><pre><code>${highlightCode(rawCode, lang)}</code></pre></div>`;
      }

      return renderTextBlocks(escapeHtml(part));
    })
    .join('');
}
