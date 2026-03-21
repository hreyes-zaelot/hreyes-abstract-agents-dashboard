import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import type { SpecPipelineDetail, StepRowData } from '@/api/github';
import { getSpecPipeline } from '@/api/github';

const PIPELINE_STEPS = [
  'initialize',
  'load_specs',
  'load_state',
  'load_external_context',
  'plan',
  'generate_ab_files',
  'translate_ab_to_code',
  'validate_mapping',
  'lint_code',
  'fix_compilation_errors',
  'review_code',
  'test_and_fix',
  'install_and_start',
  'e2e_test_and_fix',
] as const;

export const useSpecPipeline = (specId: string | null) => {
  const query = useQuery<SpecPipelineDetail>({
    queryKey: ['github', 'pipeline', specId],
    queryFn: async () => {
      const res = await getSpecPipeline(specId ?? '');
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch pipeline detail');
      }
      return res.data;
    },
    enabled: Boolean(specId),
  });

  const steps = useMemo<StepRowData[]>(() => {
    const data = query.data;
    if (!data) {
      return PIPELINE_STEPS.map((name, i) => ({
        number: i + 1,
        name,
        status: 'pending' as const,
        inputTokens: null,
        outputTokens: null,
        cost: null,
        error: null,
        isCurrentStep: false,
      }));
    }

    const { pipeline_state, step_results } = data;
    const isInProgress = pipeline_state.status === 'in_progress';

    return PIPELINE_STEPS.map((name, i) => {
      const result = step_results[name];

      if (result) {
        return {
          number: i + 1,
          name,
          status: result.status,
          inputTokens: result.input_tokens,
          outputTokens: result.output_tokens,
          cost: result.total_cost_usd,
          error: result.error,
          isCurrentStep: false,
        };
      }

      if (isInProgress && pipeline_state.step === name) {
        return {
          number: i + 1,
          name,
          status: 'in_progress' as const,
          inputTokens: null,
          outputTokens: null,
          cost: null,
          error: null,
          isCurrentStep: true,
        };
      }

      return {
        number: i + 1,
        name,
        status: 'pending' as const,
        inputTokens: null,
        outputTokens: null,
        cost: null,
        error: null,
        isCurrentStep: false,
      };
    });
  }, [query.data]);

  return { ...query, steps };
};
