'use client';

import { useMemo } from 'react';
import { renderMarkdown } from '@/lib/markdown';

export default function Markdown({ content }) {
  const html = useMemo(() => renderMarkdown(content), [content]);

  const handleClick = async (event) => {
    const button = event.target.closest?.('.copy-code-btn');
    if (!button) return;
    const code = button.getAttribute('data-code') || '';
    try {
      await navigator.clipboard.writeText(code);
      button.textContent = 'Copied!';
      window.setTimeout(() => {
        button.textContent = 'Copy';
      }, 1500);
    } catch {
      // clipboard can be blocked by the browser
    }
  };

  return (
    <div
      className="md"
      onClick={handleClick}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
