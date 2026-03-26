'use client';

import Link from '@tiptap/extension-link';
import type { Editor } from '@tiptap/react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Fragment, useEffect, useRef } from 'react';
import { Markdown } from 'tiptap-markdown';
import { Label } from '@/components/atoms/Typography';

export interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
}

interface ToolbarButton {
  label: string;
  command: (editor: Editor) => void;
  isActive: (editor: Editor) => boolean;
}

const TOOLBAR_BUTTONS: ToolbarButton[] = [
  {
    label: 'Heading',
    command: editor => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    isActive: editor => editor.isActive('heading'),
  },
  {
    label: 'Bold',
    command: editor => editor.chain().focus().toggleBold().run(),
    isActive: editor => editor.isActive('bold'),
  },
  {
    label: 'Italic',
    command: editor => editor.chain().focus().toggleItalic().run(),
    isActive: editor => editor.isActive('italic'),
  },
  {
    label: 'Strikethrough',
    command: editor => editor.chain().focus().toggleStrike().run(),
    isActive: editor => editor.isActive('strike'),
  },
  {
    label: 'Code',
    command: editor => editor.chain().focus().toggleCode().run(),
    isActive: editor => editor.isActive('code'),
  },
  {
    label: 'Code block',
    command: editor => editor.chain().focus().toggleCodeBlock().run(),
    isActive: editor => editor.isActive('codeBlock'),
  },
  {
    label: 'Bullet list',
    command: editor => editor.chain().focus().toggleBulletList().run(),
    isActive: editor => editor.isActive('bulletList'),
  },
  {
    label: 'Numbered list',
    command: editor => editor.chain().focus().toggleOrderedList().run(),
    isActive: editor => editor.isActive('orderedList'),
  },
  {
    label: 'Link',
    command: editor => {
      const url = window.prompt('Enter URL');
      if (url) {
        editor
          .chain()
          .focus()
          .extendMarkRange('link')
          .setLink({ href: url })
          .run();
      }
    },
    isActive: editor => editor.isActive('link'),
  },
  {
    label: 'Blockquote',
    command: editor => editor.chain().focus().toggleBlockquote().run(),
    isActive: editor => editor.isActive('blockquote'),
  },
];

// Groups: [Heading] | [Bold, Italic, Strikethrough] | [Code, Code block] | [Bullet list, Numbered list, Link, Blockquote]
const TOOLBAR_GROUPS: ToolbarButton[][] = [
  [TOOLBAR_BUTTONS[0]],
  [TOOLBAR_BUTTONS[1], TOOLBAR_BUTTONS[2], TOOLBAR_BUTTONS[3]],
  [TOOLBAR_BUTTONS[4], TOOLBAR_BUTTONS[5]],
  [
    TOOLBAR_BUTTONS[6],
    TOOLBAR_BUTTONS[7],
    TOOLBAR_BUTTONS[8],
    TOOLBAR_BUTTONS[9],
  ],
];

export const MarkdownEditor = ({
  value,
  onChange,
  label,
  placeholder,
  disabled = false,
}: MarkdownEditorProps) => {
  const valueRef = useRef(value);
  valueRef.current = value;

  const editor = useEditor({
    extensions: [StarterKit, Link.configure({ openOnClick: false }), Markdown],
    content: value || '',
    editable: !disabled,
    onUpdate: ({ editor: updated }) => {
      const markdown = updated.storage.markdown.getMarkdown() as string;
      if (markdown !== valueRef.current) {
        onChange(markdown);
      }
    },
  });

  useEffect(() => {
    if (editor) {
      const currentMarkdown = editor.storage.markdown.getMarkdown() as string;
      if (currentMarkdown !== value) {
        editor.commands.setContent(value || '');
      }
    }
  }, [editor, value]);

  useEffect(() => {
    if (editor) {
      editor.setEditable(!disabled);
    }
  }, [editor, disabled]);

  return (
    <div
      data-testid="markdown-editor"
      className={disabled ? 'opacity-50 cursor-not-allowed' : ''}
    >
      {label && (
        <div className="mb-1.5 text-neutral-500">
          <Label as="span" weight="medium">
            {label}
          </Label>
        </div>
      )}
      <div className="border border-neutral-200 rounded-md bg-white transition-colors duration-fast ease-out-quart focus-within:border-primary-400 focus-within:ring-2 focus-within:ring-primary-400 focus-within:ring-offset-1">
        <div
          data-testid="markdown-editor-toolbar"
          className="flex flex-row items-center gap-1 px-2 py-1.5 border-b border-neutral-200"
        >
          {TOOLBAR_GROUPS.map((group, groupIdx) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: stable toolbar group order
            <Fragment key={groupIdx}>
              <div className="flex flex-row gap-0.5">
                {group.map(btn => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => editor && btn.command(editor)}
                    className={`text-caption h-6 px-1.5 rounded cursor-pointer transition-colors duration-fast ease-out-quart${
                      editor && btn.isActive(editor)
                        ? ' bg-neutral-100 text-neutral-900 border-b-2 border-primary-400'
                        : ' text-neutral-600 hover:bg-neutral-100'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
              {groupIdx < TOOLBAR_GROUPS.length - 1 && (
                <div
                  data-testid="toolbar-separator"
                  aria-hidden="true"
                  className="w-px mx-1 self-stretch bg-neutral-200"
                />
              )}
            </Fragment>
          ))}
        </div>
        <div
          data-testid="markdown-editor-content"
          data-placeholder={placeholder}
          className="min-h-52 p-3 text-sm text-neutral-950 overflow-y-auto leading-relaxed"
        >
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
};
