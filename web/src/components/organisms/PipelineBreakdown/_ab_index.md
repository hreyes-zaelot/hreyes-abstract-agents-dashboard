## PipelineBreakdown
- **Implementation:** PipelineBreakdown
- **Summary:** Pipeline breakdown organism showing pipeline steps, summary, and execution report for a spec
- **Dependencies:**
  - web/src/hooks/queries/useSpecPipeline.ab
  - web/src/components/atoms/Chip/Chip.ab
  - web/src/components/atoms/Typography/H2.ab
  - web/src/components/atoms/Typography/Body.ab
  - web/src/components/atoms/Typography/Label.ab

---

## index.ab
- **Implementation:** index.ts
- **Summary:** Barrel export re-exporting PipelineBreakdown component and PipelineBreakdownProps type.
- **Dependencies:**
  - web/src/components/organisms/PipelineBreakdown/PipelineBreakdown.ab

---

## Subdirectories
- [__tests__/](__tests__/_ab_index.md) — Code in __tests__
