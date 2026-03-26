'use client';

import { useState } from 'react';
import { H1, H2 } from '@/components/atoms/Typography';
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
      <div className="mb-8">
        <H1>Settings</H1>
      </div>

      <div className="flex flex-1">
        {/* Left section nav */}
        <nav style={{ width: '200px' }} className="flex-shrink-0 flex flex-col">
          {SECTIONS.map(section => {
            const isActive = activeSection === section.value;
            return (
              <button
                key={section.value}
                type="button"
                data-testid={`settings-nav-${section.value}`}
                className={`w-full text-left px-4 py-3 border-l-2 transition-colors duration-fast ease-out-quart ${
                  isActive
                    ? 'border-primary-400 bg-neutral-100 text-neutral-700 font-semibold'
                    : 'border-transparent text-neutral-500 font-normal hover:bg-neutral-50 hover:text-neutral-700'
                }`}
                onClick={() => setActiveSection(section.value)}
              >
                {section.label}
              </button>
            );
          })}
        </nav>

        {/* Right content area */}
        <div className="flex-1 p-8 border-l border-neutral-200">
          {activeSection === 'space' && (
            <div>
              <H2>Space Settings</H2>
              <div className="mt-6">
                {activeSpace ? (
                  <>
                    <SpaceSettingsForm space={activeSpace} />
                    <div className="mt-10">
                      <GitHubIntegration />
                    </div>
                  </>
                ) : (
                  <p
                    data-testid="settings-no-space"
                    className="text-neutral-500"
                  >
                    No space selected
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
