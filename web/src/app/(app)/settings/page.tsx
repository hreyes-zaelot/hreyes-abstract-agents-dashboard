'use client';

import { useState } from 'react';
import { H1 } from '@/components/atoms/Typography';
import { GitHubIntegration } from '@/components/organisms/GitHubIntegration';
import { SpaceSettingsForm } from '@/components/organisms/SpaceSettingsForm';
import { useSpaceStore } from '@/store/space';

const SECTIONS = [
  { label: 'Space Settings', value: 'space' },
  { label: 'GitHub Integration', value: 'github' },
] as const;

type SectionValue = (typeof SECTIONS)[number]['value'];

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState<SectionValue>('space');
  const { activeSpace } = useSpaceStore();

  return (
    <div data-testid="settings-page" className="flex flex-col h-full">
      <H1>Settings</H1>

      <div className="flex flex-1 mt-6">
        {/* Left section nav */}
        <nav className="w-48 shrink-0 flex flex-col">
          {SECTIONS.map(section => {
            const isActive = activeSection === section.value;
            return (
              <button
                key={section.value}
                type="button"
                data-testid={`settings-nav-${section.value}`}
                className={`w-full text-left px-3 py-2 text-sm rounded transition-colors ${
                  isActive
                    ? 'bg-neutral-800 border-l-[3px] border-l-primary-400 text-white font-semibold'
                    : 'text-neutral-400 hover:bg-neutral-800/50'
                }`}
                onClick={() => setActiveSection(section.value)}
              >
                {section.label}
              </button>
            );
          })}
        </nav>

        {/* Right content area */}
        <div className="flex-1 px-6 py-6 border-l border-neutral-700">
          {activeSection === 'space' && (
            <SpaceSettingsForm space={activeSpace} />
          )}
          {activeSection === 'github' && <GitHubIntegration />}
        </div>
      </div>
    </div>
  );
}
