'use client';

import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Label } from '@/components/atoms/Typography';
import { ConfirmDialog } from '@/components/molecules/ConfirmDialog';
import {
  useConnectGitHub,
  useDisconnectGitHub,
  useSelectRepository,
} from '@/hooks/mutations/useGitHubActions';
import { useGitHubConnection } from '@/hooks/queries/useGitHubConnection';
import { useRepositories } from '@/hooks/queries/useRepositories';

const GitHubIcon = () => (
  <svg
    aria-hidden="true"
    width="32"
    height="32"
    viewBox="0 0 24 24"
    fill="currentColor"
    className="text-neutral-200 shrink-0"
  >
    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
  </svg>
);

export const GitHubIntegration = () => {
  const [isDisconnectDialogOpen, setIsDisconnectDialogOpen] = useState(false);

  const { data: connection, isLoading } = useGitHubConnection();
  const isConnected = connection?.connected ?? false;
  const username = connection?.username;
  const currentRepo = connection?.selected_repository ?? '';

  const { data: reposData } = useRepositories(isConnected);
  const repos = reposData ?? [];

  const { connect } = useConnectGitHub();
  const { mutate: disconnect } = useDisconnectGitHub();
  const { mutate: selectRepo } = useSelectRepository();

  const handleSelectRepo = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (value) selectRepo(value);
  };

  if (isLoading) {
    return (
      <div data-testid="github-integration" className="flex flex-col gap-4">
        <div className="h-6 w-48 rounded bg-neutral-700 animate-pulse" />
        <div className="flex gap-3 rounded-lg border border-neutral-700 bg-neutral-800 p-5">
          <div className="h-8 w-8 rounded bg-neutral-700 animate-pulse" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-4 w-40 rounded bg-neutral-700 animate-pulse" />
            <div className="h-3 w-56 rounded bg-neutral-700 animate-pulse" />
          </div>
          <div className="h-8 w-20 rounded bg-neutral-700 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div data-testid="github-integration" className="flex flex-col gap-4">
      <h2 className="text-white font-semibold text-lg">GitHub Integration</h2>

      {!isConnected ? (
        <>
          <p className="text-neutral-400 text-sm">
            Connect your GitHub account to view pipeline status and branch
            information for your specs directly in the dashboard.
          </p>

          <div className="flex items-center gap-3 rounded-lg border border-neutral-700 bg-neutral-800 p-5">
            <GitHubIcon />
            <div className="flex flex-col gap-0.5 ml-3">
              <span className="text-white font-semibold text-sm">
                Connect to GitHub
              </span>
              <span className="text-neutral-400 text-xs">
                Authorize read access to your repository contents
              </span>
            </div>
            <Button
              variant="primary"
              className="ml-auto"
              onClick={() => void connect()}
            >
              Connect
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center gap-3 rounded-lg border border-neutral-700 bg-neutral-800 p-5">
            <GitHubIcon />
            <div className="flex flex-col gap-0.5 ml-3">
              <span className="text-white font-semibold text-sm">
                Connected as {username}
              </span>
              <span className="text-neutral-400 text-xs">
                Repository access authorized
              </span>
            </div>
            <Button
              variant="secondary"
              className="ml-auto"
              onClick={() => setIsDisconnectDialogOpen(true)}
            >
              Disconnect
            </Button>
          </div>

          {/* Repository Selection */}
          <div className="mt-6 flex flex-col gap-2">
            <Label>Repository</Label>
            <select
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary-400"
              value={currentRepo}
              onChange={handleSelectRepo}
            >
              <option value="" disabled>
                Select a repository
              </option>
              {repos.map(repo => (
                <option key={repo.full_name} value={repo.full_name}>
                  {repo.full_name}
                </option>
              ))}
            </select>
            {currentRepo && (
              <span className="text-green-500 text-xs">
                Repository selected
              </span>
            )}
          </div>
        </>
      )}

      <ConfirmDialog
        isOpen={isDisconnectDialogOpen}
        title="Disconnect GitHub"
        message="This will remove your GitHub connection and pipeline data will no longer be available. Are you sure?"
        variant="destructive"
        confirmLabel="Disconnect"
        onConfirm={() => {
          disconnect();
          setIsDisconnectDialogOpen(false);
        }}
        onCancel={() => setIsDisconnectDialogOpen(false)}
      />
    </div>
  );
};
