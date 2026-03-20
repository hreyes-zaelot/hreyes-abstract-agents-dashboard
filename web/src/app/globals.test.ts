import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const cssContent = readFileSync(
  resolve(dirname(fileURLToPath(import.meta.url)), 'globals.css'),
  'utf-8'
);

describe('globals.css', () => {
  it('contains the Tailwind v4 import directive', () => {
    expect(cssContent).toContain('@import "tailwindcss"');
  });

  it('contains a @theme block', () => {
    expect(cssContent).toContain('@theme');
  });

  it('does not contain old Tailwind v3 directives', () => {
    expect(cssContent).not.toContain('@tailwind base');
    expect(cssContent).not.toContain('@tailwind components');
    expect(cssContent).not.toContain('@tailwind utilities');
  });
});
