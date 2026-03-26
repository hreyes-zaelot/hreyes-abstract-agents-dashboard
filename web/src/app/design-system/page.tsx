import type { Metadata } from 'next';
import { Button } from '@/components/atoms/Button';
import { Chip } from '@/components/atoms/Chip';
import { Body, Display, H1, H2, Label } from '@/components/atoms/Typography';

export const metadata: Metadata = {
  title: 'Design System',
};

const colorSwatches = [
  { name: 'primary-50', hex: '#FEF9E0', bgClass: 'bg-primary-50' },
  { name: 'primary-400', hex: '#E8C030', bgClass: 'bg-primary-400' },
  { name: 'primary-500', hex: '#C9A41F', bgClass: 'bg-primary-500' },
  { name: 'neutral-50', hex: '#F7F7F7', bgClass: 'bg-neutral-50' },
  { name: 'neutral-100', hex: '#EFEFEF', bgClass: 'bg-neutral-100' },
  { name: 'neutral-200', hex: '#DEDEDE', bgClass: 'bg-neutral-200' },
  { name: 'neutral-400', hex: '#9D9D9D', bgClass: 'bg-neutral-400' },
  { name: 'neutral-500', hex: '#6B6B6B', bgClass: 'bg-neutral-500' },
  { name: 'neutral-700', hex: '#1A1A1A', bgClass: 'bg-neutral-700' },
  { name: 'neutral-950', hex: '#111111', bgClass: 'bg-neutral-950' },
  { name: 'white', hex: '#FFFFFF', bgClass: 'bg-white' },
];

const borderExamples = [
  { label: 'XS 4px', className: 'rounded' },
  { label: 'SM 6px', className: 'rounded-md' },
  { label: 'MD 8px', className: 'rounded-lg' },
  { label: 'LG 12px', className: 'rounded-xl' },
  { label: 'Pill 999px', className: 'rounded-full' },
];

const DesignSystemPage = () => (
  <main className="mx-auto max-w-5xl px-6 py-12">
    <div className="mb-12">
      <H1>Design System</H1>
    </div>

    {/* Colors Section */}
    <section data-testid="colors-section" className="mb-12">
      <div className="mb-4">
        <H2>Colors</H2>
      </div>
      <div className="flex flex-wrap gap-3">
        {colorSwatches.map(swatch => (
          <div
            key={swatch.name}
            className="w-24 overflow-hidden rounded-xl border border-neutral-200"
          >
            <div className={`h-16 ${swatch.bgClass}`} />
            <div className="p-2">
              <span className="text-neutral-950">
                <Label as="p">{swatch.name}</Label>
              </span>
              <span className="text-neutral-400">
                <Label as="p" weight="regular">
                  {swatch.hex}
                </Label>
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>

    {/* Typography Section */}
    <section data-testid="typography-section" className="mb-12">
      <span className="mb-4 block text-neutral-500">
        <Label>TYPOGRAPHY — Instrument Sans</Label>
      </span>
      <div className="flex flex-col gap-7">
        <div>
          <span className="mb-2.5 block text-label font-normal text-neutral-400">
            Display&nbsp; 52px · Bold
          </span>
          <span className="text-neutral-950">
            <Display>SpecRun Platform</Display>
          </span>
        </div>
        <div>
          <span className="mb-2.5 block text-label font-normal text-neutral-400">
            H1&nbsp; 32px · Bold
          </span>
          <span className="text-neutral-950">
            <H1>Spec Dashboard</H1>
          </span>
        </div>
        <div>
          <span className="mb-2.5 block text-label font-normal text-neutral-400">
            H2&nbsp; 22px · SemiBold
          </span>
          <span className="text-neutral-950">
            <H2>Run Dashboard</H2>
          </span>
        </div>
        <div>
          <span className="mb-2.5 block text-label font-normal text-neutral-400">
            Body&nbsp; 14px · Regular
          </span>
          <span className="text-neutral-950">
            <Body>The quick brown fox</Body>
          </span>
        </div>
        <div>
          <span className="mb-2.5 block text-label font-normal text-neutral-400">
            Label&nbsp; 11px · SemiBold
          </span>
          <span className="text-neutral-950">
            <Label as="p">SPEC STATUS</Label>
          </span>
        </div>
      </div>
    </section>

    {/* Borders Section */}
    <section data-testid="borders-section" className="mb-12">
      <div className="mb-4">
        <H2>Borders</H2>
      </div>
      <div className="flex flex-wrap gap-6">
        {borderExamples.map(item => (
          <div key={item.label} className="flex flex-col items-center gap-2">
            <div
              className={`h-16 w-16 border border-neutral-200 bg-neutral-100 ${item.className}`}
            />
            <span className="text-neutral-500">
              <Label>{item.label}</Label>
            </span>
          </div>
        ))}
      </div>
    </section>

    {/* Buttons Section */}
    <section data-testid="buttons-section" className="mb-12">
      <div className="mb-4">
        <H2>Buttons</H2>
      </div>
      <div className="flex flex-wrap gap-4">
        <Button variant="primary">Primary Button</Button>
        <Button variant="secondary">Secondary Button</Button>
        <Button variant="tertiary">Outline Button</Button>
        <Button variant="ghost">Ghost Button</Button>
        <Button variant="primary" disabled>
          Disabled
        </Button>
        <Button variant="primary" loading>
          Loading
        </Button>
      </div>
    </section>

    {/* Chips Section */}
    <section data-testid="chips-section" className="mb-12">
      <div className="mb-4">
        <H2>Chips</H2>
      </div>
      <div className="flex flex-wrap gap-3">
        <Chip status="backlog">Backlog</Chip>
        <Chip status="in-progress">In Progress</Chip>
        <Chip status="ready-for-review">Ready for Review</Chip>
        <Chip status="need-attention">Need Attention</Chip>
        <Chip status="done">Done</Chip>
        <Chip status="backlog" disabled>
          Disabled
        </Chip>
      </div>
    </section>
  </main>
);

export default DesignSystemPage;
