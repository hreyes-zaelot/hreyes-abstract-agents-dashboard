import { useQuery } from '@tanstack/react-query';
import { getSpecPipeline } from '@/api/github';

const CANONICAL_STEPS = [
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

export interface PipelineStep {
  name: string;
  status: string;
  inputTokens: number | null;
  outputTokens: number | null;
  cost: number | null;
  isCurrentStep: boolean;
}

export const useSpecPipeline = (specId: string | null) => {
  const query = useQuery({
    queryKey: ['github', 'pipeline', 'spec', specId],
    queryFn: () => getSpecPipeline(specId!).then(res => res.data),
    enabled: specId !== null,
    staleTime: 10000,
  });

  const pipelineState = query.data?.pipeline_state;
  const stepResults = query.data?.step_results ?? {};

  const steps: PipelineStep[] = CANONICAL_STEPS.map(name => {
    const stepResult = stepResults[name];

    if (stepResult) {
      return {
        name,
        status: stepResult.status,
        inputTokens: stepResult.input_tokens,
        outputTokens: stepResult.output_tokens,
        cost: stepResult.total_cost_usd,
        isCurrentStep: false,
      };
    }

    const isCurrentStep =
      pipelineState?.step === name && pipelineState?.status === 'in_progress';

    return {
      name,
      status: isCurrentStep ? 'in_progress' : 'pending',
      inputTokens: null,
      outputTokens: null,
      cost: null,
      isCurrentStep,
    };
  });

  return {
    ...query,
    steps,
  };
};
