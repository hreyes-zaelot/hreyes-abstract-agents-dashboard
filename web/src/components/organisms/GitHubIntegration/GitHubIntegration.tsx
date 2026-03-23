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

  const repoOptions = (repos ?? []).map(repo => ({
    value: repo.full_name,
    label: repo.full_name,
  }));

  if (isLoading) {
    return (
      <div
        data-testid="github-integration"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--spacing-4)',
        }}
      >
        <div
          className="animate-pulse"
          style={{
            height: '24px',
            width: '192px',
            borderRadius: '4px',
            backgroundColor: 'var(--color-neutral-200)',
          }}
        />
        <div
          style={{
            display: 'flex',
            gap: 'var(--spacing-3)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--color-neutral-200)',
            backgroundColor: 'white',
            padding: 'var(--spacing-5)',
          }}
        >
          <div
            className="animate-pulse"
            style={{
              height: '32px',
              width: '32px',
              borderRadius: '4px',
              backgroundColor: 'var(--color-neutral-200)',
            }}
          />
          <div
            style={{
              display: 'flex',
              flex: 1,
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div
              className="animate-pulse"
              style={{
                height: '16px',
                width: '160px',
                borderRadius: '4px',
                backgroundColor: 'var(--color-neutral-200)',
              }}
            />
            <div
              className="animate-pulse"
              style={{
                height: '12px',
                width: '224px',
                borderRadius: '4px',
                backgroundColor: 'var(--color-neutral-200)',
              }}
            />
          </div>
          <div
            className="animate-pulse"
            style={{
              height: '32px',
              width: '80px',
              borderRadius: '4px',
              backgroundColor: 'var(--color-neutral-200)',
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div data-testid="github-integration">
      <h2
        style={{
          fontWeight: 600,
          color: 'var(--color-neutral-700)',
          fontSize: 'var(--font-size-h2)',
        }}
      >
        GitHub Connection
      </h2>

      {!isConnected ? (
        <>
          <p
            style={{
              color: 'var(--color-neutral-500)',
              marginTop: 'var(--spacing-4)',
            }}
          >
            Connect your GitHub account to view pipeline status and branch
            information for your specs directly in the dashboard.
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--spacing-3)',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--color-neutral-200)',
              backgroundColor: 'white',
              padding: 'var(--spacing-5)',
              marginTop: 'var(--spacing-6)',
            }}
          >
            <GitHubIcon />
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '2px',
              }}
            >
              <span
                style={{
                  color: 'var(--color-neutral-700)',
                  fontWeight: 600,
                  fontSize: '14px',
                }}
              >
                Connect to GitHub
              </span>
              <span
                style={{
                  color: 'var(--color-neutral-500)',
                  fontSize: 'var(--font-size-caption)',
                }}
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
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--spacing-3)',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--color-neutral-200)',
              backgroundColor: 'white',
              padding: 'var(--spacing-5)',
              marginTop: 'var(--spacing-4)',
            }}
          >
            <GitHubIcon />
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '2px',
              }}
            >
              <span
                style={{
                  color: 'var(--color-neutral-700)',
                  fontWeight: 600,
                  fontSize: '14px',
                }}
              >
                {`Connected as ${username ?? ''}`}
              </span>
              <span
                style={{
                  color: 'var(--color-neutral-500)',
                  fontSize: 'var(--font-size-caption)',
                }}
              >
                Repository access authorized
              </span>
            </div>
            <Button
              variant="secondary"
              style={{ marginLeft: 'auto' }}
              disabled={isDisconnecting}
              onClick={() => setIsDisconnectDialogOpen(true)}
            >
              Disconnect
            </Button>
          </div>

          {/* Repository Selection */}
          <div
            style={{
              marginTop: 'var(--spacing-6)',
              display: 'flex',
              flexDirection: 'column',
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
                style={{
                  color: 'var(--color-success-500)',
                  fontSize: '12px',
                }}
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
