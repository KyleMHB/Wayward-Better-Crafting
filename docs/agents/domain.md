# Domain docs

This repo uses a single-context domain-doc layout.

## Before exploring

- Read `CONTEXT.md` at the repo root when it exists.
- Read ADRs under `docs/adr/` that affect the area being changed.
- If either location is absent, proceed silently. The domain-modeling workflow creates domain documents only when terms or decisions are resolved.

## Layout

```text
/
|-- CONTEXT.md
|-- docs/
|   `-- adr/
`-- src/
```

## Use the glossary's vocabulary

When output names a domain concept, use the term defined in `CONTEXT.md`. Do not replace it with a synonym that the glossary explicitly avoids.

If a needed concept is missing, first reconsider whether the project already uses another term. If the gap is real, note it for the domain-modeling workflow.

## Flag ADR conflicts

If proposed work contradicts an existing ADR, identify the conflict explicitly instead of silently overriding the decision.
