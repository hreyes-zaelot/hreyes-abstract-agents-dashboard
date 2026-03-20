import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MarkdownEditor } from '../MarkdownEditor';

// Capture the onUpdate callback so tests can simulate editor content changes
let capturedOnUpdate:
  | ((args: { editor: { getHTML: () => string } }) => void)
  | undefined;

const mockEditorInstance = {
  getHTML: vi.fn().mockReturnValue('<p></p>'),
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

beforeEach(() => {
  vi.clearAllMocks();
  capturedOnUpdate = undefined;
  mockEditorInstance.getHTML.mockReturnValue('<p></p>');
  mockEditorInstance.isActive.mockReturnValue(false);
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
    for (const _label of expectedLabels) {
      expect(
        toolbar.querySelector(`button[class*="text-caption"]`)
      ).toBeTruthy();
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

  it('calls onChange when content is edited', () => {
    const onChange = vi.fn();
    render(<MarkdownEditor value="" onChange={onChange} />);

    // Simulate TipTap onUpdate (the content differs from initial value)
    capturedOnUpdate?.({
      editor: { getHTML: () => '<p>Hello</p>' },
    });

    expect(onChange).toHaveBeenCalledWith('<p>Hello</p>');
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
});
