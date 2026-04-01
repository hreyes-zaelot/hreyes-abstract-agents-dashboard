## page
- **Implementation:** page
- **Summary:** Runs Dashboard page at /runs route under the (app) group
- **Dependencies:**
  - web/src/hooks/queries/useRuns.ab
  - web/src/hooks/queries/useRunProgress.ab
  - web/src/components/molecules/RunCard/RunCard.ab
  - web/src/components/organisms/RunDetailPanel/RunDetailPanel.ab
  - web/src/components/organisms/CreateRunPanel/CreateRunPanel.ab
  - web/src/components/organisms/LogViewerModal/LogViewerModal.ab
  - web/src/components/atoms/Button/Button.ab
  - web/src/components/atoms/Typography/H1.ab
  - web/src/store/space.ab
  - web/src/hooks/queries/useGitHubConnection.ab

## page.test
- **Implementation:** page.test
- **Summary:** Unit tests for the Runs Dashboard page
- **Dependencies:**
  - web/src/app/(app)/runs/page.ab
