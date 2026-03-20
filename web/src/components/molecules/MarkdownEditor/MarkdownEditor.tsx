'use client';

import Link from '@tiptap/extension-link';
import type { Editor } from '@tiptap/react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useRef } from 'react';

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
    extensions: [StarterKit, Link.configure({ openOnClick: false })],
    content: value || '',
    editable: !disabled,
    onUpdate: ({ editor: updated }) => {
      const html = updated.getHTML();
      if (html !== valueRef.current) {
        onChange(html);
      }
    },
  });

  useEffect(() => {
    if (editor && editor.getHTML() !== value) {
      editor.commands.setContent(value || '');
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
        <p className="text-caption font-medium text-neutral-500 mb-1">
          {label}
        </p>
      )}
      <div className="border-[1.5px] border-neutral-200 rounded-md bg-white transition-colors duration-150 focus-within:border-primary-400">
        <div
          data-testid="markdown-editor-toolbar"
          className="flex flex-row gap-1 p-2 border-b border-neutral-200"
        >
          {TOOLBAR_BUTTONS.map(btn => (
            <button
              key={btn.label}
              type="button"
              onClick={() => editor && btn.command(editor)}
              className={`text-caption px-1.5 py-0.5 rounded border-none cursor-pointer${
                editor && btn.isActive(editor) ? ' bg-neutral-100' : ''
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
        <div
          data-testid="markdown-editor-content"
          data-placeholder={placeholder}
          className="min-h-[200px] p-3 text-sm text-neutral-950 overflow-y-auto"
        >
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
};
