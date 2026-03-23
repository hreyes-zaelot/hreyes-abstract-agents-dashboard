'use client';

import { useState } from 'react';
import { H1 } from '@/components/atoms/Typography';
import { GitHubIntegration } from '@/components/organisms/GitHubIntegration';
import { SpaceSettingsForm } from '@/components/organisms/SpaceSettingsForm';
import { useSpaceStore } from '@/store/space';

const SECTIONS = [{ label: 'Space Settings', value: 'space' }] as const;

type SectionValue = (typeof SECTIONS)[number]['value'];

const SettingsPage = () => {
  const [activeSection, setActiveSection] = useState<SectionValue>('space');
  const { activeSpace } = useSpaceStore();

  return (
    <div data-testid="settings-page" className="flex flex-col h-full">
      <div style={{ marginBottom: 'var(--spacing-6)' }}>
        <H1>Settings</H1>
      </div>

      <div className="flex flex-1">
        {/* Left section nav */}
        <nav
          style={{ width: '200px', flexShrink: 0 }}
          className="flex flex-col"
        >
          {SECTIONS.map(section => {
            const isActive = activeSection === section.value;
            return (
              <button
                key={section.value}
                type="button"
                data-testid={`settings-nav-${section.value}`}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: 'var(--spacing-3) var(--spacing-4)',
                  borderLeft: isActive
                    ? '3px solid var(--color-primary-400)'
                    : '3px solid transparent',
                  backgroundColor: isActive
                    ? 'var(--color-neutral-100)'
                    : 'transparent',
                  color: isActive
                    ? 'var(--color-neutral-700)'
                    : 'var(--color-neutral-500)',
                  fontWeight: isActive ? 600 : 400,
                  cursor: 'pointer',
                  border: 'none',
                  borderLeftWidth: '3px',
                  borderLeftStyle: 'solid',
                  borderLeftColor: isActive
                    ? 'var(--color-primary-400)'
                    : 'transparent',
                }}
                onClick={() => setActiveSection(section.value)}
              >
                {section.label}
              </button>
            );
          })}
        </nav>

        {/* Right content area */}
        <div
          style={{
            flex: 1,
            padding: 'var(--spacing-8)',
            borderLeft: '1px solid var(--color-neutral-200)',
          }}
        >
          {activeSection === 'space' && (
            <div>
              <h2
                style={{
                  fontWeight: 600,
                  color: 'var(--color-neutral-700)',
                  marginBottom: 'var(--spacing-6)',
                }}
              >
                Space Settings
              </h2>
              {activeSpace ? (
                <>
                  <SpaceSettingsForm space={activeSpace} />
                  <div style={{ marginTop: 'var(--spacing-8)' }}>
                    <GitHubIntegration />
                  </div>
                </>
              ) : (
                <p
                  data-testid="settings-no-space"
                  style={{ color: 'var(--color-neutral-500)' }}
                >
                  No space selected
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
