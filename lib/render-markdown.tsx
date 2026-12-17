import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown, { type Components } from 'react-markdown';

const components: Components = {
  img({ node: _node, ...props }) {
    return <img {...props} loading="lazy" decoding="async" />;
  },
};

export function renderMarkdown(content: string, skipHtml = false): string {
  return renderToStaticMarkup(
    <ReactMarkdown skipHtml={skipHtml} components={components}>{content}</ReactMarkdown>,
  );
}
