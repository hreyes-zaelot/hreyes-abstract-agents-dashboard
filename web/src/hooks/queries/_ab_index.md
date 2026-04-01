## useAvailableSpecs
- **Implementation:** useAvailableSpecs
- **Summary:** TanStack Query hook for fetching specs not assigned to any run
- **Dependencies:**
  - web/src/api/runs/index.ab
  - web/src/store/space.ab

## useBranches
- **Implementation:** useBranches
- **Summary:** TanStack Query hook for fetching branch names from the connected repository
- **Dependencies:**
  - web/src/api/github/index.ab

## useCompletedRunSpecs
- **Implementation:** useCompletedRunSpecs
- **Summary:** TanStack Query hook for fetching completed run specs usable as starting points
- **Dependencies:**
  - web/src/api/runs/index.ab
  - web/src/store/space.ab

## useCompletedSpecs
- **Implementation:** useCompletedSpecs
- **Summary:** TanStack Query hook for fetching completed spec IDs
- **Dependencies:**
  - web/src/api/specs/index.ab

## useGitHubConnection
- **Implementation:** useGitHubConnection
- **Summary:** TanStack Query hook for fetching GitHub connection status
- **Dependencies:**
  - web/src/api/github/index.ab

## useMergedSpecs
- **Implementation:** useMergedSpecs
- **Summary:** Orchestration hook that merges DB specs, folder specs, and completed index into a unified list
- **Dependencies:**
  - web/src/hooks/queries/useSpecs.ab
  - web/src/hooks/queries/useSpecsFolder.ab
  - web/src/hooks/queries/useCompletedSpecs.ab
  - web/src/api/specs/index.ab
  - web/src/store/space.ab

## useRepositories
- **Implementation:** useRepositories
- **Summary:** TanStack Query hook for fetching GitHub repository list
- **Dependencies:**
  - web/src/api/github/index.ab

## useRun
- **Implementation:** useRun
- **Summary:** TanStack Query hook for fetching a single run by ID
- **Dependencies:**
  - web/src/api/runs/index.ab

## useRunLog
- **Implementation:** useRunLog
- **Summary:** TanStack Query hook for fetching run log content
- **Dependencies:**
  - web/src/api/runs/index.ab

## useRunProgress
- **Implementation:** useRunProgress
- **Summary:** TanStack Query hook for polling run progress
- **Dependencies:**
  - web/src/api/runs/index.ab

## useRuns
- **Implementation:** useRuns
- **Summary:** TanStack Query hook for fetching runs list
- **Dependencies:**
  - web/src/api/runs/index.ab
  - web/src/store/space.ab

## useSpaces
- **Implementation:** useSpaces
- **Summary:** TanStack Query hook for fetching user's spaces
- **Dependencies:**
  - web/src/api/spaces/index.ab
  - web/src/store/auth.ab

## useSpec
- **Implementation:** useSpec
- **Summary:** TanStack Query hook for fetching a single spec by ID
- **Dependencies:**
  - web/src/api/specs/index.ab

## useSpecBranchCommits
- **Implementation:** useSpecBranchCommits
- **Summary:** TanStack Query hook for fetching branch commits for a spec
- **Dependencies:**
  - web/src/api/github/index.ab

## useSpecBranchFile
- **Implementation:** useSpecBranchFile
- **Summary:** TanStack Query hook for fetching a spec file from a branch
- **Dependencies:**
  - web/src/api/github/index.ab

## useSpecPipeline
- **Implementation:** useSpecPipeline
- **Summary:** TanStack Query hook for fetching a single spec's pipeline detail
- **Dependencies:**
  - web/src/api/github/index.ab

## useSpecs
- **Implementation:** useSpecs
- **Summary:** TanStack Query hook for fetching paginated specs list
- **Dependencies:**
  - web/src/api/specs/index.ab

## useSpecsFolder
- **Implementation:** useSpecsFolder
- **Summary:** TanStack Query hook for fetching folder specs from disk
- **Dependencies:**
  - web/src/api/specs/index.ab

## useSpecsPipelineData
- **Implementation:** useSpecsPipelineData
- **Summary:** TanStack Query hook for fetching bulk specs pipeline data
- **Dependencies:**
  - web/src/api/github/index.ab

---

## Subdirectories
- [__tests__/](__tests__/_ab_index.md) — Code in __tests__
