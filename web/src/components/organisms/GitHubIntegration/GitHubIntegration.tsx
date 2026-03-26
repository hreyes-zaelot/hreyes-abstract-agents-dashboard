'use client';

import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Label } from '@/components/atoms/Typography';
import { ConfirmDialog } from '@/components/molecules/ConfirmDialog';
import { Dropdown } from '@/components/molecules/Dropdown';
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
    style={{ color: 'var(--color-neutral-500)', flexShrink: 0 }}
  >
    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
  </svg>
);

export const GitHubIntegration = () => {
  const [isDisconnectDialogOpen, setIsDisconnectDialogOpen] = useState(false);

  const { data: connection, isLoading } = useGitHubConnection();
  const isConnected = connection?.connected ?? false;
  const username = connection?.username;
  const currentRepo = connection?.selected_repository ?? null;

  const { data: reposData } = useRepositories(isConnected);
  const repos = reposData ?? [];

  const { connect } = useConnectGitHub();
  const { mutate: disconnect, isPending: isDisconnecting } =
    useDisconnectGitHub();
  const { mutate: selectRepo } = useSelectRepository();

  const repoOptions = repos.map(repo => ({
    value: repo.full_name,
    label: repo.full_name,
  }));

  if (isLoading) {
    return (
      <div data-testid="github-integration" className="flex flex-col gap-4">
        {/* Skeleton heading */}
        <div
          className="animate-pulse rounded bg-neutral-200"
          style={{ height: '24px', width: '192px' }}
        />
        {/* Skeleton card */}
        <div className="flex gap-3 rounded-lg border border-neutral-200 bg-white p-5">
          <div
            className="animate-pulse rounded bg-neutral-200"
            style={{ height: '32px', width: '32px' }}
          />
          <div className="flex flex-1 flex-col gap-2">
            <div
              className="animate-pulse rounded bg-neutral-200"
              style={{ height: '16px', width: '160px' }}
            />
            <div
              className="animate-pulse rounded bg-neutral-200"
              style={{ height: '12px', width: '224px' }}
            />
          </div>
          <div
            className="animate-pulse rounded bg-neutral-200"
            style={{ height: '32px', width: '80px' }}
          />
        </div>
      </div>
    );
  }

  return (
    <div data-testid="github-integration">
      <h2
        className="text-h2 font-semibold"
        style={{ color: 'var(--color-neutral-700)' }}
      >
        GitHub Connection
      </h2>

      {!isConnected ? (
        <>
          <p
            className="text-sm"
            style={{
              color: 'var(--color-neutral-500)',
              marginTop: 'var(--spacing-2)',
            }}
          >
            Connect your GitHub account to view pipeline status and branch
            information for your specs directly in the dashboard.
          </p>

          {/* Not-connected card */}
          <div
            className="flex items-center rounded-lg border bg-white"
            style={{
              gap: 'var(--spacing-3)',
              border: '1px solid var(--color-neutral-200)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--spacing-4) var(--spacing-6)',
              marginTop: 'var(--spacing-8)',
            }}
          >
            <GitHubIcon />
            <div className="flex flex-col" style={{ gap: '2px' }}>
              <span
                className="font-semibold text-sm"
                style={{ color: 'var(--color-neutral-700)' }}
              >
                Connect to GitHub
              </span>
              <span
                className="text-caption"
                style={{ color: 'var(--color-neutral-500)' }}
              >
                Authorize read access to your repository contents
              </span>
            </div>
            <Button
              variant="primary"
              style={{ marginLeft: 'auto' }}
              onClick={() => void connect()}
            >
              Connect
            </Button>
          </div>
        </>
      ) : (
        <>
          {/* Connected card */}
          <div
            className="flex items-center rounded-lg border bg-white"
            style={{
              gap: 'var(--spacing-3)',
              border: '1px solid var(--color-neutral-200)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--spacing-4) var(--spacing-6)',
              marginTop: 'var(--spacing-4)',
            }}
          >
            <GitHubIcon />
            <div className="flex flex-col" style={{ gap: '2px' }}>
              <span
                className="flex items-center gap-2 font-semibold text-sm"
                style={{ color: 'var(--color-neutral-700)' }}
              >
                {/* Green status dot */}
                <span
                  data-testid="github-connected-indicator"
                  className="h-2 w-2 shrink-0 rounded-full bg-green-500"
                  aria-hidden="true"
                />
                {`Connected as ${username ?? ''}`}
              </span>
              <span
                className="text-caption"
                style={{ color: 'var(--color-neutral-500)' }}
              >
                Repository access authorized
              </span>
            </div>
            <Button
              variant="secondary"
              style={{ marginLeft: 'auto' }}
              disabled={isDisconnecting}
              loading={isDisconnecting}
              onClick={() => setIsDisconnectDialogOpen(true)}
            >
              Disconnect
            </Button>
          </div>

          {/* Repository Selection */}
          <div
            className="flex flex-col"
            style={{
              marginTop: 'var(--spacing-10)',
              gap: '8px',
            }}
          >
            <Label>Repository</Label>
            <Dropdown
              options={repoOptions}
              value={currentRepo}
              onChange={value => selectRepo(value)}
              placeholder="Select a repository"
              searchable
            />
            {currentRepo && (
              <span
                className="text-xs"
                style={{ color: 'var(--color-success-500)' }}
              >
                Repository selected
              </span>
            )}
          </div>
        </>
      )}

      {isDisconnectDialogOpen && (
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
      )}
    </div>
  );
};
