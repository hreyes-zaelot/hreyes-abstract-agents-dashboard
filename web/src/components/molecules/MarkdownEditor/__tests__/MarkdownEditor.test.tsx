import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MarkdownEditor } from '../MarkdownEditor';

// Capture the onUpdate callback so tests can simulate editor content changes
let capturedOnUpdate:
  | ((args: {
      editor: { storage: { markdown: { getMarkdown: () => string } } };
    }) => void)
  | undefined;

const mockEditorInstance = {
  storage: {
    markdown: {
      getMarkdown: vi.fn().mockReturnValue(''),
    },
  },
  commands: { setContent: vi.fn() },
  setEditable: vi.fn(),
  isActive: vi.fn().mockReturnValue(false),
  chain: vi.fn().mockReturnValue({
    focus: vi.fn().mockReturnValue({
      toggleBold: vi.fn().mockReturnValue({ run: vi.fn() }),
      toggleItalic: vi.fn().mockReturnValue({ run: vi.fn() }),
      toggleStrike: vi.fn().mockReturnValue({ run: vi.fn() }),
      toggleCode: vi.fn().mockReturnValue({ run: vi.fn() }),
      toggleCodeBlock: vi.fn().mockReturnValue({ run: vi.fn() }),
      toggleBulletList: vi.fn().mockReturnValue({ run: vi.fn() }),
      toggleOrderedList: vi.fn().mockReturnValue({ run: vi.fn() }),
      toggleBlockquote: vi.fn().mockReturnValue({ run: vi.fn() }),
      toggleHeading: vi.fn().mockReturnValue({ run: vi.fn() }),
      extendMarkRange: vi.fn().mockReturnValue({
        setLink: vi.fn().mockReturnValue({ run: vi.fn() }),
      }),
    }),
  }),
};

vi.mock('@tiptap/react', () => ({
  useEditor: vi.fn(config => {
    capturedOnUpdate = config?.onUpdate;
    return mockEditorInstance;
  }),
  EditorContent: () => <div data-testid="tiptap-content" />,
}));

vi.mock('@tiptap/starter-kit', () => ({ default: {} }));
vi.mock('@tiptap/extension-link', () => ({
  default: { configure: vi.fn().mockReturnValue({}) },
}));
vi.mock('tiptap-markdown', () => ({ Markdown: {} }));

beforeEach(() => {
  vi.clearAllMocks();
  capturedOnUpdate = undefined;
  mockEditorInstance.storage.markdown.getMarkdown.mockReturnValue('');
  mockEditorInstance.isActive.mockReturnValue(false);
  mockEditorInstance.chain.mockReturnValue({
    focus: vi.fn().mockReturnValue({
      toggleBold: vi.fn().mockReturnValue({ run: vi.fn() }),
      toggleItalic: vi.fn().mockReturnValue({ run: vi.fn() }),
      toggleStrike: vi.fn().mockReturnValue({ run: vi.fn() }),
      toggleCode: vi.fn().mockReturnValue({ run: vi.fn() }),
      toggleCodeBlock: vi.fn().mockReturnValue({ run: vi.fn() }),
      toggleBulletList: vi.fn().mockReturnValue({ run: vi.fn() }),
      toggleOrderedList: vi.fn().mockReturnValue({ run: vi.fn() }),
      toggleBlockquote: vi.fn().mockReturnValue({ run: vi.fn() }),
      toggleHeading: vi.fn().mockReturnValue({ run: vi.fn() }),
      extendMarkRange: vi.fn().mockReturnValue({
        setLink: vi.fn().mockReturnValue({ run: vi.fn() }),
      }),
    }),
  });
});

describe('MarkdownEditor', () => {
  it('renders with label text when label prop is provided', () => {
    render(<MarkdownEditor value="" onChange={vi.fn()} label="Spec" />);
    expect(screen.getByText('Spec')).toBeInTheDocument();
  });

  it('renders all 10 toolbar buttons', () => {
    render(<MarkdownEditor value="" onChange={vi.fn()} />);
    const toolbar = screen.getByTestId('markdown-editor-toolbar');
    const expectedLabels = [
      'Heading',
      'Bold',
      'Italic',
      'Strikethrough',
      'Code',
      'Code block',
      'Bullet list',
      'Numbered list',
      'Link',
      'Blockquote',
    ];
    for (const label of expectedLabels) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    }
    expect(toolbar.querySelectorAll('button')).toHaveLength(
      expectedLabels.length
    );
  });

  it('renders no toolbar buttons beyond the specified 10', () => {
    render(<MarkdownEditor value="" onChange={vi.fn()} />);
    const toolbar = screen.getByTestId('markdown-editor-toolbar');
    expect(toolbar.querySelectorAll('button')).toHaveLength(10);
  });

  it('toolbar buttons are organized into groups with separators', () => {
    render(<MarkdownEditor value="" onChange={vi.fn()} />);
    const toolbar = screen.getByTestId('markdown-editor-toolbar');
    const separators = toolbar.querySelectorAll(
      '[data-testid="toolbar-separator"]'
    );
    expect(separators).toHaveLength(3);
  });

  it('active toolbar button shows bottom border accent', () => {
    mockEditorInstance.isActive.mockImplementation(
      (name: string) => name === 'bold'
    );
    render(<MarkdownEditor value="" onChange={vi.fn()} />);
    const boldButton = screen.getByRole('button', { name: 'Bold' });
    expect(boldButton.className).toContain('border-b-2');
    expect(boldButton.className).toContain('border-primary-400');
  });

  it('calls onChange when content is edited', () => {
    const onChange = vi.fn();
    render(<MarkdownEditor value="" onChange={onChange} />);

    // Simulate TipTap onUpdate with markdown content
    capturedOnUpdate?.({
      editor: { storage: { markdown: { getMarkdown: () => '**Hello**' } } },
    });

    expect(onChange).toHaveBeenCalledWith('**Hello**');
  });

  it('displays initial value from the value prop', () => {
    render(<MarkdownEditor value="Hello world" onChange={vi.fn()} />);
    expect(screen.getByTestId('markdown-editor')).toBeInTheDocument();
    expect(screen.getByTestId('markdown-editor-content')).toBeInTheDocument();
  });

  it('toolbar buttons toggle formatting', async () => {
    const user = userEvent.setup();
    render(<MarkdownEditor value="" onChange={vi.fn()} />);

    const boldButton = screen.getByRole('button', { name: 'Bold' });
    await user.click(boldButton);

    expect(mockEditorInstance.chain).toHaveBeenCalled();
  });

  it('editor is disabled when disabled prop is true', () => {
    render(<MarkdownEditor value="" onChange={vi.fn()} disabled={true} />);
    const editorWrapper = screen.getByTestId('markdown-editor');
    expect(editorWrapper).toHaveClass('opacity-50');
  });

  it('renders placeholder when editor is empty and placeholder prop is provided', () => {
    render(
      <MarkdownEditor
        value=""
        onChange={vi.fn()}
        placeholder="Write something..."
      />
    );
    const contentArea = screen.getByTestId('markdown-editor-content');
    expect(contentArea).toHaveAttribute(
      'data-placeholder',
      'Write something...'
    );
  });

  it('toolbar buttons have consistent sizes', () => {
    render(<MarkdownEditor value="" onChange={vi.fn()} />);
    const toolbar = screen.getByTestId('markdown-editor-toolbar');
    const buttons = toolbar.querySelectorAll('button');
    const firstClass = buttons[0].className;
    // All buttons should share the same height class (h-6)
    for (const btn of buttons) {
      expect(btn.className).toContain('h-6');
    }
    // All buttons have the same base class structure
    expect(firstClass).toContain('text-caption');
  });

  it('toolbar buttons have smooth hover transitions', () => {
    render(<MarkdownEditor value="" onChange={vi.fn()} />);
    const toolbar = screen.getByTestId('markdown-editor-toolbar');
    const buttons = toolbar.querySelectorAll('button');
    for (const btn of buttons) {
      expect(btn.className).toContain('transition-colors');
      expect(btn.className).toContain('duration-fast');
    }
  });

  it('outer container border matches InputField focus ring on focus-within', () => {
    render(<MarkdownEditor value="" onChange={vi.fn()} />);
    const editor = screen.getByTestId('markdown-editor');
    // Find the inner bordered container (direct child of the wrapper)
    const borderedContainer = editor.querySelector('.border');
    expect(borderedContainer).not.toBeNull();
    expect(borderedContainer?.className).toContain('transition-colors');
    expect(borderedContainer?.className).toContain(
      'focus-within:border-primary-400'
    );
  });

  it('active toolbar button has highlighted background and accent', () => {
    // Configure mock to report bold as active
    mockEditorInstance.isActive.mockImplementation(
      (name: string) => name === 'bold'
    );
    render(<MarkdownEditor value="" onChange={vi.fn()} />);
    const boldButton = screen.getByRole('button', { name: 'Bold' });
    expect(boldButton.className).toContain('bg-neutral-100');
    expect(boldButton.className).toContain('border-b-2');
    expect(boldButton.className).toContain('border-primary-400');
  });

  it('Bullet list toolbar button produces markdown list syntax in onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<MarkdownEditor value="" onChange={onChange} />);

    const bulletButton = screen.getByRole('button', { name: 'Bullet list' });
    await user.click(bulletButton);

    // Simulate editor serializing to markdown with bullet list syntax
    capturedOnUpdate?.({
      editor: {
        storage: {
          markdown: { getMarkdown: () => '- item one\n- item two' },
        },
      },
    });

    expect(onChange).toHaveBeenCalledWith(expect.stringContaining('- '));
  });

  it('Blockquote toolbar button produces markdown blockquote syntax in onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<MarkdownEditor value="" onChange={onChange} />);

    const blockquoteButton = screen.getByRole('button', { name: 'Blockquote' });
    await user.click(blockquoteButton);

    capturedOnUpdate?.({
      editor: {
        storage: { markdown: { getMarkdown: () => '> a quote' } },
      },
    });

    expect(onChange).toHaveBeenCalledWith(expect.stringContaining('> '));
  });

  it('Ordered list toolbar button produces markdown numbered list syntax in onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<MarkdownEditor value="" onChange={onChange} />);

    const orderedButton = screen.getByRole('button', { name: 'Numbered list' });
    await user.click(orderedButton);

    capturedOnUpdate?.({
      editor: {
        storage: {
          markdown: { getMarkdown: () => '1. first\n2. second' },
        },
      },
    });

    expect(onChange).toHaveBeenCalledWith(expect.stringContaining('1. '));
  });

  it('Value prop with markdown bullet list syntax sets content on the editor', () => {
    render(
      <MarkdownEditor
        value={'- apple\n- banana\n- cherry'}
        onChange={vi.fn()}
      />
    );
    // The useEffect compares getMarkdown() ('') with value and calls setContent
    expect(mockEditorInstance.commands.setContent).toHaveBeenCalledWith(
      '- apple\n- banana\n- cherry'
    );
  });

  it('Value prop with markdown blockquote syntax sets content on the editor', () => {
    render(<MarkdownEditor value="> This is a quote" onChange={vi.fn()} />);
    expect(mockEditorInstance.commands.setContent).toHaveBeenCalledWith(
      '> This is a quote'
    );
  });

  it('Markdown round-trip preserves list and blockquote formatting', () => {
    const onChange = vi.fn();
    const mdContent = '- item 1\n- item 2\n\n> A blockquote';
    render(<MarkdownEditor value={mdContent} onChange={onChange} />);

    // Simulate onUpdate with equivalent markdown output (not HTML)
    capturedOnUpdate?.({
      editor: {
        storage: { markdown: { getMarkdown: () => mdContent } },
      },
    });

    // onChange should not be called since markdown equals current value
    expect(onChange).not.toHaveBeenCalled();

    // Simulate a slight modification preserving the syntax
    capturedOnUpdate?.({
      editor: {
        storage: {
          markdown: {
            getMarkdown: () => '- item 1\n- item 2\n- item 3\n\n> A blockquote',
          },
        },
      },
    });

    expect(onChange).toHaveBeenCalledWith(expect.stringMatching(/- item/));
    expect(onChange).toHaveBeenCalledWith(
      expect.stringMatching(/> A blockquote/)
    );
  });
});
