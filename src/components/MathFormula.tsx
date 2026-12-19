import React from 'react';
import katex from 'katex';

interface RichTextProps {
  text: string;
}

/**
 * Safely renders prose containing inline KaTeX ($...$), display KaTeX ($$...$$),
 * **bold**, and `inline code` without arbitrary HTML injection.
 */
export const RichText: React.FC<RichTextProps> = ({ text }) => {
  const tokens: React.ReactNode[] = [];
  const pattern = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\*\*[^*]+?\*\*|`[^`\n]+?`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('$$') && raw.endsWith('$$')) {
      const expr = raw.slice(2, -2).trim();
      const html = katex.renderToString(expr, { displayMode: true, throwOnError: false });
      tokens.push(<span key={key++} className="math-display" dangerouslySetInnerHTML={{ __html: html }} />);
    } else if (raw.startsWith('$') && raw.endsWith('$')) {
      const expr = raw.slice(1, -1).trim();
      const html = katex.renderToString(expr, { displayMode: false, throwOnError: false });
      tokens.push(<span key={key++} dangerouslySetInnerHTML={{ __html: html }} />);
    } else if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(<strong key={key++}>{raw.slice(2, -2)}</strong>);
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(<code key={key++}>{raw.slice(1, -1)}</code>);
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return <>{tokens}</>;
};

export const MathBlock: React.FC<{ tex: string; display?: boolean }> = ({ tex, display = true }) => {
  const html = katex.renderToString(tex, { displayMode: display, throwOnError: false });
  return <div className={display ? 'math-block' : 'math-inline'} dangerouslySetInnerHTML={{ __html: html }} />;
};
