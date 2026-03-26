export const BrandPanel = () => (
  <div
    data-testid="brand-panel"
    className="relative flex h-screen w-full flex-col justify-center overflow-hidden bg-primary-400 p-12"
  >
    {/* Decorative circles */}
    <div
      aria-hidden="true"
      className="absolute -bottom-16 -left-16 h-[300px] w-[300px] rounded-full"
      style={{ background: 'rgba(242, 206, 68, 0.5)' }}
    />
    <div
      aria-hidden="true"
      className="absolute -bottom-8 left-8 h-[240px] w-[240px] rounded-full bg-primary-500"
    />

    {/* Content — z-index above decorative circles */}
    <div className="relative z-10 flex flex-col gap-8">
      {/* Logo row */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-[10px] bg-neutral-950">
          <span className="text-lg font-bold text-primary-400">SR</span>
        </div>
        <span className="text-h2 font-bold text-neutral-950">SpecRun</span>
      </div>

      {/* Headline */}
      <div className="leading-tight">
        <p className="text-display font-bold text-neutral-950 leading-tight">
          QA testing,
        </p>
        <p className="text-display font-bold text-neutral-950 leading-tight">
          streamlined.
        </p>
      </div>

      {/* Description */}
      <p className="max-w-[480px] text-lg font-normal text-neutral-700">
        Run your end-to-end specs faster with AI-powered test generation, smart
        retries, and real-time reporting.
      </p>

      {/* Feature list */}
      <ul className="flex flex-col gap-2">
        {[
          'AI-generated test scenarios',
          'Parallel spec execution',
          'Instant failure analysis',
        ].map(item => (
          <li key={item} className="flex items-center gap-2">
            <svg
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-green-600"
              viewBox="0 0 16 16"
              fill="currentColor"
            >
              <path d="M6.5 11.5L3 8l1.06-1.06 2.44 2.44 5.44-5.44L13 5 6.5 11.5z" />
            </svg>
            <span className="text-sm font-medium text-neutral-950">{item}</span>
          </li>
        ))}
      </ul>

      {/* Stats card — gentle fade-up entrance */}
      <div
        className="flex w-[300px] items-center gap-3 rounded-xl bg-white p-4 animate-[fadeUp_0.6s_ease-out_0.2s_both]"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50">
          <span className="text-xl" role="img" aria-label="lightning">
            ⚡
          </span>
        </div>
        <div>
          <p className="text-caption font-semibold text-neutral-950">
            3 runs completed today
          </p>
          <p className="text-xs font-normal text-neutral-400">
            12 specs passed · 0 failed
          </p>
        </div>
      </div>
    </div>
  </div>
);
