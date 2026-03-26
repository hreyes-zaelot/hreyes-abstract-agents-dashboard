import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MarkdownRenderer } from '../MarkdownRenderer';

describe('MarkdownRenderer', () => {
  it('container has data-testid attribute', () => {
    render(<MarkdownRenderer content="text" />);
    expect(screen.getByTestId('markdown-renderer')).toBeInTheDocument();
  });

  it('renders heading elements from markdown heading syntax', () => {
    render(
      <MarkdownRenderer content="# Main Heading\n## Sub Heading\n### Third Heading" />
    );
    expect(
      screen.getByRole('heading', { name: 'Main Heading', level: 1 })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Sub Heading', level: 2 })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Third Heading', level: 3 })
    ).toBeInTheDocument();
  });

  it('renders paragraph text from plain markdown', () => {
    render(<MarkdownRenderer content="This is a paragraph." />);
    expect(screen.getByText('This is a paragraph.')).toBeInTheDocument();
  });

  it('renders fenced code blocks with pre and code elements', () => {
    render(<MarkdownRenderer content={'```\nconst x = 1;\n```'} />);
    const container = screen.getByTestId('markdown-renderer');
    const pre = container.querySelector('pre');
    expect(pre).not.toBeNull();
    const code = pre?.querySelector('code');
    expect(code).not.toBeNull();
    expect(code?.textContent).toContain('const x = 1;');
  });

  it('renders inline code with code element', () => {
    render(<MarkdownRenderer content="Use `const x = 1` in your code" />);
    const container = screen.getByTestId('markdown-renderer');
    const code = container.querySelector('code');
    expect(code).not.toBeNull();
    expect(code?.textContent).toContain('const x = 1');
  });

  it('renders unordered lists from markdown list syntax', () => {
    render(<MarkdownRenderer content="- Item one\n- Item two\n- Item three" />);
    expect(screen.getByRole('list')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('renders ordered lists from numbered markdown syntax', () => {
    render(<MarkdownRenderer content="1. First\n2. Second\n3. Third" />);
    const container = screen.getByTestId('markdown-renderer');
    const ol = container.querySelector('ol');
    expect(ol).not.toBeNull();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('renders blockquotes from markdown blockquote syntax', () => {
    render(<MarkdownRenderer content="> This is a quote" />);
    const container = screen.getByTestId('markdown-renderer');
    const blockquote = container.querySelector('blockquote');
    expect(blockquote).not.toBeNull();
    expect(blockquote?.textContent).toContain('This is a quote');
  });

  it('renders links from markdown link syntax', () => {
    render(<MarkdownRenderer content="Visit [Example](https://example.com)" />);
    const link = screen.getByRole('link', { name: 'Example' });
    expect(link).toHaveAttribute('href', 'https://example.com');
  });

  it('renders horizontal rules from markdown syntax', () => {
    render(<MarkdownRenderer content={'Above\n\n---\n\nBelow'} />);
    const container = screen.getByTestId('markdown-renderer');
    const hr = container.querySelector('hr');
    expect(hr).not.toBeNull();
  });

  it('renders bold and italic text', () => {
    render(<MarkdownRenderer content="This is **bold** and *italic* text" />);
    const container = screen.getByTestId('markdown-renderer');
    const strong = container.querySelector('strong');
    const em = container.querySelector('em');
    expect(strong?.textContent).toContain('bold');
    expect(em?.textContent).toContain('italic');
  });

  it('handles empty content gracefully', () => {
    render(<MarkdownRenderer content="" />);
    const container = screen.getByTestId('markdown-renderer');
    expect(container).toBeInTheDocument();
    expect(container).toBeEmptyDOMElement();
  });

  it('handles null-like content without crashing', () => {
    render(<MarkdownRenderer content="" />);
    expect(screen.getByTestId('markdown-renderer')).toBeInTheDocument();
  });

  it('applies optional className to the container', () => {
    render(<MarkdownRenderer content="text" className="custom-class" />);
    expect(screen.getByTestId('markdown-renderer')).toHaveClass('custom-class');
  });
});
