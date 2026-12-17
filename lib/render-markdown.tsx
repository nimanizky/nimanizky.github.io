import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';

export function renderMarkdown(content: string, skipHtml = false): string {
  return renderToStaticMarkup(<ReactMarkdown skipHtml={skipHtml}>{content}</ReactMarkdown>);
}
