'use client';

import { Chip } from '@/components/atoms/Chip';
import { Body, H2, Label } from '@/components/atoms/Typography';

export interface ExecutionReportProps {
  report: {
    started_at: string;
    completed_at: string | null;
    duration_seconds: number;
    status: string;
    files_created: number;
    files_updated: number;
    tokens_by_skill: Record<string, number>;
  };
}

const formatDatetime = (iso: string): string => {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  const year = d.getUTCFullYear();
  const month = pad(d.getUTCMonth() + 1);
  const day = pad(d.getUTCDate());
  const hours = pad(d.getUTCHours());
  const minutes = pad(d.getUTCMinutes());
  const seconds = pad(d.getUTCSeconds());
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
};

const formatDuration = (seconds: number): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const parts: string[] = [];
  if (h > 0) parts.push(`${h}h`);
  if (m > 0 || h > 0) parts.push(`${m}m`);
  parts.push(`${s}s`);
  return parts.join(' ');
};

export const ExecutionReport = ({ report }: ExecutionReportProps) => {
  const {
    started_at,
    completed_at,
    duration_seconds,
    status,
    files_created,
    files_updated,
    tokens_by_skill,
  } = report;

  const skillEntries = Object.entries(tokens_by_skill).sort(
    ([, a], [, b]) => b - a
  );
  const maxTokens = skillEntries.length > 0 ? (skillEntries[0][1] ?? 1) : 1;

  return (
    <div data-testid="execution-report" className="flex flex-col gap-3">
      <H2 className="text-white font-semibold">Execution Report</H2>

      {/* Summary grid */}
      <div className="grid grid-cols-2 divide-x divide-y divide-neutral-800 border border-neutral-800 rounded-lg">
        {/* Started */}
        <div className="p-3 flex flex-col gap-1">
          <Label className="text-neutral-400">Started</Label>
          <span className="text-white font-semibold text-sm">
            {formatDatetime(started_at)}
          </span>
        </div>

        {/* Completed */}
        <div className="p-3 flex flex-col gap-1">
          <Label className="text-neutral-400">Completed</Label>
          <span className="text-white font-semibold text-sm">
            {completed_at ? formatDatetime(completed_at) : '—'}
          </span>
        </div>

        {/* Duration */}
        <div className="p-3 flex flex-col gap-1">
          <Label className="text-neutral-400">Duration</Label>
          <span className="text-white font-semibold text-sm">
            {formatDuration(duration_seconds)}
          </span>
        </div>

        {/* Overall Status */}
        <div className="p-3 flex flex-col gap-1">
          <Label className="text-neutral-400">Overall Status</Label>
          <Chip status={status as Parameters<typeof Chip>[0]['status']}>
            {status}
          </Chip>
        </div>

        {/* Files Created */}
        <div className="p-3 flex flex-col gap-1">
          <Label className="text-neutral-400">Files Created</Label>
          <span className="text-white font-semibold text-sm">
            {files_created}
          </span>
        </div>

        {/* Files Updated */}
        <div className="p-3 flex flex-col gap-1">
          <Label className="text-neutral-400">Files Updated</Label>
          <span className="text-white font-semibold text-sm">
            {files_updated}
          </span>
        </div>
      </div>

      {/* Tokens by skill */}
      {skillEntries.length > 0 && (
        <div className="flex flex-col gap-2">
          <Body className="text-white font-semibold">Tokens by Skill</Body>
          {skillEntries.map(([skill, count]) => (
            <div key={skill} className="flex items-center gap-2">
              <span
                className="shrink-0 font-mono text-neutral-200 text-sm"
                style={{ width: '180px' }}
              >
                {skill}
              </span>
              <span
                className="shrink-0 text-right text-neutral-200 text-sm"
                style={{ width: '80px' }}
              >
                {count.toLocaleString('en-US')}
              </span>
              <div className="flex-grow h-2 rounded-full bg-neutral-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary-400"
                  style={{ width: `${(count / maxTokens) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
