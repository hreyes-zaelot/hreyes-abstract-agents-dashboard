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

  it('contains primary color tokens in @theme', () => {
    expect(cssContent).toContain('--color-primary-50');
    expect(cssContent).toContain('--color-primary-400');
    expect(cssContent).toContain('--color-primary-500');
  });

  it('contains all neutral color tokens in @theme', () => {
    expect(cssContent).toContain('--color-neutral-50');
    expect(cssContent).toContain('--color-neutral-100');
    expect(cssContent).toContain('--color-neutral-200');
    expect(cssContent).toContain('--color-neutral-400');
    expect(cssContent).toContain('--color-neutral-500');
    expect(cssContent).toContain('--color-neutral-700');
    expect(cssContent).toContain('--color-neutral-950');
  });

  it('contains font-sans override with Instrument Sans', () => {
    expect(cssContent).toContain('--font-sans');
    expect(cssContent).toContain('Instrument Sans');
  });

  it('contains custom font size tokens', () => {
    expect(cssContent).toContain('--font-size-display');
    expect(cssContent).toContain('--font-size-h1');
    expect(cssContent).toContain('--font-size-h2');
    expect(cssContent).toContain('--font-size-label');
  });

  it('contains Google Fonts import for Instrument Sans', () => {
    expect(cssContent).toContain('fonts.googleapis.com');
    expect(cssContent).toContain('Instrument+Sans');
  });

  it('does not contain a separate :root block', () => {
    expect(cssContent).not.toContain(':root');
  });
});
