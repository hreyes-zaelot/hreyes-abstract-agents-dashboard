## run-pwcli.sh
- **Implementation:** run-pwcli.sh
- **Summary:** E2E test runner that manages app lifecycle and executes playwright-cli scenario scripts
- **Dependencies:**
  - web/tests/e2e/_lib/playwright-wrapper.sh.ab

## user-configures-space-settings.spec.sh
- **Implementation:** user-configures-space-settings.spec.sh
- **Summary:** An authenticated user configures space settings
- **Dependencies:**
  - web/src/app/(app)/settings/page.ab
  - web/src/components/organisms/SpaceSettingsForm/SpaceSettingsForm.ab
  - web/src/components/organisms/GitHubIntegration/GitHubIntegration.ab
  - api/src/api/space_routes.ab

## user-connects-github-integration.spec.sh
- **Implementation:** user-connects-github-integration.spec.sh
- **Summary:** A user navigates to Settings and initiates GitHub connection via OAuth
- **Dependencies:**
  - web/src/app/(app)/settings/page.ab
  - web/src/components/organisms/GitHubIntegration/GitHubIntegration.ab
  - web/src/components/organisms/Sidebar/Sidebar.ab
  - api/src/api/github_routes.ab
  - web/src/app/api/github/callback/route.ab

## user-creates-account-and-auto-logs-in.spec.sh
- **Implementation:** user-creates-account-and-auto-logs-in.spec.sh
- **Summary:** A new user creates an account and is automatically logged in
- **Dependencies:**
  - web/src/app/(auth)/create-user/page.ab
  - web/src/components/organisms/CreateUserForm/CreateUserForm.ab
  - web/src/middleware.ab
  - web/src/store/auth.ab
  - web/src/api/auth/auth.api.ab

## user-creates-and-views-run.spec.sh
- **Implementation:** user-creates-and-views-run.spec.sh
- **Summary:** An authenticated user creates a run with specs and views the run detail
- **Dependencies:**
  - web/src/app/(app)/runs/page.ab
  - web/src/components/organisms/CreateRunPanel/CreateRunPanel.ab
  - web/src/components/molecules/RunCard/RunCard.ab
  - web/src/components/organisms/RunDetailPanel/RunDetailPanel.ab
  - web/src/components/organisms/LogViewerModal/LogViewerModal.ab
  - web/src/hooks/queries/useCompletedRunSpecs.ab

## user-creates-first-space-after-login.spec.sh
- **Implementation:** user-creates-first-space-after-login.spec.sh
- **Summary:** A new user logs in and is redirected to create their first space
- **Dependencies:**
  - web/src/app/(app)/layout.ab
  - web/src/app/(app)/create-space/page.ab
  - web/src/components/organisms/SpaceSelector/SpaceSelector.ab
  - api/src/api/space_routes.ab

## user-creates-new-spec.spec.sh
- **Implementation:** user-creates-new-spec.spec.sh
- **Summary:** Authenticated user creates a new spec via the From Scratch creation mode
- **Dependencies:**
  - web/src/app/(app)/specs/page.ab
  - web/src/components/organisms/CreateSpecPanel/CreateSpecPanel.ab
  - web/src/components/molecules/SidePanel/SidePanel.ab
  - web/src/components/molecules/MarkdownEditor/MarkdownEditor.ab
  - web/src/components/organisms/SpecDetailPanel/SpecDetailPanel.ab
  - api/src/api/spec_routes.ab
  - api/src/services/spec_service.ab
  - api/src/repositories/spec_repository.ab

## user-creates-spec-with-branch-selection.spec.sh
- **Implementation:** user-creates-spec-with-branch-selection.spec.sh
- **Summary:** E2E scenario for creating a spec using the From Branch creation mode
- **Dependencies:**
  - web/src/app/(app)/specs/page.ab
  - web/src/components/organisms/CreateSpecPanel/CreateSpecPanel.ab
  - web/src/hooks/queries/useSpecBranchFile.ab
  - web/src/hooks/queries/useBranches.ab
  - api/src/api/github_routes.ab
  - api/src/api/spec_routes.ab

## user-imports-spec-from-branch.spec.sh
- **Implementation:** user-imports-spec-from-branch.spec.sh
- **Summary:** E2E scenario for importing a spec from an existing GitHub branch
- **Dependencies:**
  - web/src/app/(app)/specs/page.ab
  - web/src/components/organisms/CreateSpecPanel/CreateSpecPanel.ab
  - web/src/hooks/queries/useSpecBranchFile.ab
  - web/src/hooks/queries/useBranches.ab
  - api/src/api/github_routes.ab
  - api/src/api/spec_routes.ab

## user-logs-in-with-valid-credentials.spec.sh
- **Implementation:** user-logs-in-with-valid-credentials.spec.sh
- **Summary:** A user authenticates with valid credentials and gains access to the application
- **Dependencies:**
  - web/src/app/(auth)/login/page.ab
  - web/src/components/organisms/LoginForm/LoginForm.ab
  - web/src/middleware.ab
  - web/src/store/auth.ab
  - web/src/api/auth/auth.api.ab

## user-navigates-to-design-system.spec.sh
- **Implementation:** user-navigates-to-design-system.spec.sh
- **Summary:** A user navigates from the home page to the Design System page and verifies all sections are rendered
- **Dependencies:**
  - web/src/app/page.ab
  - web/src/app/design-system/page.ab
  - web/src/app/layout.ab
  - web/src/components/atoms/Button/Button.ab
  - web/src/components/atoms/Chip/Chip.ab
  - web/src/components/atoms/Typography/Display.ab
  - web/src/components/atoms/Typography/H1.ab
  - web/src/components/atoms/Typography/H2.ab
  - web/src/components/atoms/Typography/Body.ab
  - web/src/components/atoms/Typography/Label.ab

## user-navigates-via-sidebar.spec.sh
- **Implementation:** user-navigates-via-sidebar.spec.sh
- **Summary:** Authenticated user navigates between screens via the sidebar and observes active state
- **Dependencies:**
  - web/src/components/organisms/Sidebar/Sidebar.ab
  - web/src/components/molecules/NavButton/NavButton.ab
  - web/src/components/molecules/UserAvatarMenu/UserAvatarMenu.ab
  - web/src/app/(app)/layout.ab

## user-session-renews-after-token-expiry.spec.sh
- **Implementation:** user-session-renews-after-token-expiry.spec.sh
- **Summary:** An authenticated user's session renews transparently after access token expiry
- **Dependencies:**
  - web/src/api/fetch/fetch.ab
  - web/src/store/auth.ab
  - api/src/api/auth_routes.ab
  - api/src/services/auth_service.ab
  - web/src/middleware.ab

## user-views-spec-branch-commits.spec.sh
- **Implementation:** user-views-spec-branch-commits.spec.sh
- **Summary:** E2E scenario for viewing scoped branch commits with pipeline metrics on spec detail
- **Dependencies:**
  - web/src/components/organisms/SpecDetailPanel/SpecDetailPanel.ab
  - web/src/components/organisms/BranchCommitsSection/BranchCommitsSection.ab
  - web/src/components/molecules/MetricsSummaryBar/MetricsSummaryBar.ab
  - web/src/components/molecules/CommitRow/CommitRow.ab
  - api/src/api/github_routes.ab

## user-views-spec-pipeline-breakdown.spec.sh
- **Implementation:** user-views-spec-pipeline-breakdown.spec.sh
- **Summary:** A user with GitHub connected views pipeline status on specs list and opens detail panel for full breakdown
- **Dependencies:**
  - web/src/app/(app)/specs/page.ab
  - web/src/components/organisms/SpecsList/SpecsList.ab
  - web/src/components/molecules/SpecCard/SpecCard.ab
  - web/src/components/organisms/SpecDetailPanel/SpecDetailPanel.ab
  - web/src/components/organisms/PipelineBreakdown/PipelineBreakdown.ab
  - api/src/api/github_routes.ab

## user-views-specs-and-opens-detail.spec.sh
- **Implementation:** user-views-specs-and-opens-detail.spec.sh
- **Summary:** Authenticated user views the specs list and opens a spec detail panel
- **Dependencies:**
  - web/src/app/(app)/specs/page.ab
  - web/src/components/organisms/SpecsList/SpecsList.ab
  - web/src/components/molecules/SpecCard/SpecCard.ab
  - web/src/components/organisms/SpecDetailPanel/SpecDetailPanel.ab
  - web/src/components/molecules/SidePanel/SidePanel.ab
  - web/src/components/organisms/CreateSpecPanel/CreateSpecPanel.ab
  - api/src/api/spec_routes.ab
  - api/src/services/spec_service.ab

---

## Subdirectories
- [_lib/](_lib/_ab_index.md) — Code in _lib
