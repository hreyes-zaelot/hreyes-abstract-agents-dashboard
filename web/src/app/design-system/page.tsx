import type { Metadata } from 'next';
import { Button } from '@/components/atoms/Button';
import { Chip } from '@/components/atoms/Chip';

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
    <h1 className="mb-12 text-h1 font-bold text-neutral-950">Design System</h1>

    {/* Colors Section */}
    <section data-testid="colors-section" className="mb-12">
      <h2 className="mb-4 text-h2 font-semibold text-neutral-950">Colors</h2>
      <div className="flex flex-wrap gap-3">
        {colorSwatches.map(swatch => (
          <div
            key={swatch.name}
            className="w-24 overflow-hidden rounded-xl border border-neutral-200"
          >
            <div className={`h-16 ${swatch.bgClass}`} />
            <div className="p-2">
              <p className="text-label font-semibold text-neutral-950">
                {swatch.name}
              </p>
              <p className="text-label font-normal text-neutral-400">
                {swatch.hex}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>

    {/* Typography Section */}
    <section data-testid="typography-section" className="mb-12">
      <h2 className="mb-4 text-h2 font-semibold text-neutral-950">
        Typography
      </h2>
      <div className="flex flex-col gap-6">
        <div>
          <p className="mb-1 text-label text-neutral-400">
            Display &nbsp;52px · Bold
          </p>
          <p className="text-display font-bold text-neutral-950">
            SpecRun Platform
          </p>
        </div>
        <div>
          <p className="mb-1 text-label text-neutral-400">
            H1 &nbsp;32px · Bold
          </p>
          <p className="text-h1 font-bold text-neutral-950">Spec Dashboard</p>
        </div>
        <div>
          <p className="mb-1 text-label text-neutral-400">
            H2 &nbsp;22px · SemiBold
          </p>
          <p className="text-h2 font-semibold text-neutral-950">
            Run Dashboard
          </p>
        </div>
        <div>
          <p className="mb-1 text-label text-neutral-400">
            Body &nbsp;14px · Regular
          </p>
          <p className="text-sm font-normal text-neutral-950">
            The quick brown fox
          </p>
        </div>
        <div>
          <p className="mb-1 text-label text-neutral-400">
            Label &nbsp;11px · SemiBold
          </p>
          <p className="text-label font-semibold text-neutral-950">
            SPEC STATUS
          </p>
        </div>
      </div>
    </section>

    {/* Borders Section */}
    <section data-testid="borders-section" className="mb-12">
      <h2 className="mb-4 text-h2 font-semibold text-neutral-950">Borders</h2>
      <div className="flex flex-wrap gap-6">
        {borderExamples.map(item => (
          <div key={item.label} className="flex flex-col items-center gap-2">
            <div
              className={`h-16 w-16 border border-neutral-200 bg-neutral-100 ${item.className}`}
            />
            <p className="text-label font-semibold text-neutral-500">
              {item.label}
            </p>
          </div>
        ))}
      </div>
    </section>

    {/* Buttons Section */}
    <section data-testid="buttons-section" className="mb-12">
      <h2 className="mb-4 text-h2 font-semibold text-neutral-950">Buttons</h2>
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
      <h2 className="mb-4 text-h2 font-semibold text-neutral-950">Chips</h2>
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
