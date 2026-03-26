'use client';

import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import remarkGfm from 'remark-gfm';

export interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export const MarkdownRenderer = ({
  content,
  className,
}: MarkdownRendererProps) => {
  return (
    <div data-testid="markdown-renderer" className={className}>
      {content?.trim() ? (
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeRaw]}
          components={{
            h1: ({ children }) => (
              <h1
                style={{
                  fontSize: '1.5rem',
                  fontWeight: '700',
                  lineHeight: '1.25',
                  marginTop: '1.5rem',
                  marginBottom: '0.5rem',
                  color: 'var(--color-neutral-800)',
                  fontFamily: 'var(--font-sans)',
                }}
              >
                {children}
              </h1>
            ),
            h2: ({ children }) => (
              <h2
                style={{
                  fontSize: '1.25rem',
                  fontWeight: '700',
                  lineHeight: '1.25',
                  marginTop: '1.25rem',
                  marginBottom: '0.375rem',
                  color: 'var(--color-neutral-800)',
                  fontFamily: 'var(--font-sans)',
                }}
              >
                {children}
              </h2>
            ),
            h3: ({ children }) => (
              <h3
                style={{
                  fontSize: '1.125rem',
                  fontWeight: '600',
                  lineHeight: '1.25',
                  marginTop: '1rem',
                  marginBottom: '0.25rem',
                  color: 'var(--color-neutral-800)',
                  fontFamily: 'var(--font-sans)',
                }}
              >
                {children}
              </h3>
            ),
            h4: ({ children }) => (
              <h4
                style={{
                  fontSize: '1rem',
                  fontWeight: '600',
                  lineHeight: '1.25',
                  marginTop: '0.875rem',
                  marginBottom: '0.25rem',
                  color: 'var(--color-neutral-800)',
                  fontFamily: 'var(--font-sans)',
                }}
              >
                {children}
              </h4>
            ),
            h5: ({ children }) => (
              <h5
                style={{
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  lineHeight: '1.25',
                  marginTop: '0.75rem',
                  marginBottom: '0.25rem',
                  color: 'var(--color-neutral-800)',
                  fontFamily: 'var(--font-sans)',
                }}
              >
                {children}
              </h5>
            ),
            h6: ({ children }) => (
              <h6
                style={{
                  fontSize: '0.75rem',
                  fontWeight: '600',
                  lineHeight: '1.25',
                  marginTop: '0.75rem',
                  marginBottom: '0.25rem',
                  color: 'var(--color-neutral-800)',
                  fontFamily: 'var(--font-sans)',
                }}
              >
                {children}
              </h6>
            ),
            p: ({ children }) => (
              <p
                style={{
                  lineHeight: '1.65',
                  marginBottom: '0.75rem',
                  color: 'var(--color-neutral-600)',
                }}
              >
                {children}
              </p>
            ),
            pre: ({ children }) => (
              <pre
                style={{
                  backgroundColor: 'var(--color-neutral-850)',
                  borderRadius: '6px',
                  padding: '12px 16px',
                  overflowX: 'auto',
                  marginBottom: '0.75rem',
                  fontFamily:
                    'ui-monospace, SFMono-Regular, "SF Mono", Consolas, "Liberation Mono", Menlo, monospace',
                  fontSize: '13px',
                  lineHeight: '1.6',
                  color: 'var(--color-neutral-100)',
                }}
              >
                {children}
              </pre>
            ),
            code: ({ children, className: codeClassName }) => {
              const isBlock = Boolean(codeClassName?.startsWith('language-'));
              if (isBlock) {
                return (
                  <code
                    className={codeClassName}
                    style={{
                      fontFamily:
                        'ui-monospace, SFMono-Regular, "SF Mono", Consolas, "Liberation Mono", Menlo, monospace',
                    }}
                  >
                    {children}
                  </code>
                );
              }
              return (
                <code
                  style={{
                    backgroundColor: 'var(--color-neutral-100)',
                    borderRadius: '3px',
                    padding: '1px 4px',
                    fontFamily:
                      'ui-monospace, SFMono-Regular, "SF Mono", Consolas, "Liberation Mono", Menlo, monospace',
                    fontSize: '0.875em',
                  }}
                >
                  {children}
                </code>
              );
            },
            blockquote: ({ children }) => (
              <blockquote
                style={{
                  borderLeft: '3px solid var(--color-primary-400)',
                  paddingLeft: '12px',
                  color: 'var(--color-neutral-500)',
                  fontStyle: 'italic',
                  marginBottom: '0.75rem',
                }}
              >
                {children}
              </blockquote>
            ),
            ul: ({ children }) => (
              <ul
                style={{
                  listStyleType: 'disc',
                  paddingLeft: '1.5rem',
                  marginBottom: '0.75rem',
                }}
              >
                {children}
              </ul>
            ),
            ol: ({ children }) => (
              <ol
                style={{
                  listStyleType: 'decimal',
                  paddingLeft: '1.5rem',
                  marginBottom: '0.75rem',
                }}
              >
                {children}
              </ol>
            ),
            li: ({ children }) => (
              <li
                style={{
                  lineHeight: '1.65',
                  marginBottom: '0.25rem',
                }}
              >
                {children}
              </li>
            ),
            a: ({ href, children }) => (
              <a
                href={href}
                style={{
                  color: 'var(--color-primary-500)',
                  textDecoration: 'none',
                  transition: 'color var(--duration-fast) ease',
                }}
                className="hover:underline"
              >
                {children}
              </a>
            ),
            hr: () => (
              <hr
                style={{
                  border: 'none',
                  borderTop: '1px solid var(--color-neutral-200)',
                  margin: '1.5rem 0',
                }}
              />
            ),
            strong: ({ children }) => (
              <strong style={{ fontWeight: '600' }}>{children}</strong>
            ),
            em: ({ children }) => (
              <em style={{ fontStyle: 'italic' }}>{children}</em>
            ),
            del: ({ children }) => (
              <del style={{ textDecoration: 'line-through', opacity: 0.6 }}>
                {children}
              </del>
            ),
            img: ({ src, alt }) => (
              // biome-ignore lint/performance/noImgElement: markdown content rendering
              <img
                src={src}
                alt={alt ?? ''}
                style={{ maxWidth: '100%', height: 'auto' }}
              />
            ),
            table: ({ children }) => (
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  marginBottom: '0.75rem',
                  fontSize: '0.875rem',
                }}
              >
                {children}
              </table>
            ),
            thead: ({ children }) => (
              <thead style={{ backgroundColor: 'var(--color-neutral-50)' }}>
                {children}
              </thead>
            ),
            tbody: ({ children }) => <tbody>{children}</tbody>,
            tr: ({ children }) => (
              <tr
                style={{
                  borderBottom: '1px solid var(--color-neutral-200)',
                }}
              >
                {children}
              </tr>
            ),
            th: ({ children }) => (
              <th
                style={{
                  padding: '8px 12px',
                  fontWeight: '600',
                  textAlign: 'left',
                  borderBottom: '2px solid var(--color-neutral-200)',
                }}
              >
                {children}
              </th>
            ),
            td: ({ children }) => (
              <td
                style={{
                  padding: '8px 12px',
                  textAlign: 'left',
                }}
              >
                {children}
              </td>
            ),
          }}
        >
          {content}
        </ReactMarkdown>
      ) : null}
    </div>
  );
};
