# Project History

## Origins

Better Crafting is an original Wayward mod by Kyle MHB, conceptually inspired by the need for finer control over crafting inputs. It developed into its own single-craft, bulk-craft, dismantle, safety, and multiplayer workflow.

## 1.7 series

The 1.7 series established exact selections, bulk workflows, dismantling, sorting, safety controls, packaging scripts, and initial multiplayer approvals. The 2026-08-28 health review identified reproducibility, lifecycle, authority, UI, documentation, and licensing gaps.

## 1.8.0 remediation

Version 1.8.0 targets Wayward 2.15.5-beta only. It pins the matching declarations, replaces broad server passes with exact ordered operations, adds session-only protected-item options, hardens dialog cleanup and filter input, adopts GPL-3.0-only, and restores validated release packaging.

Historical release details remain in `CHANGELOG.md`. Accepted technical and product decisions are recorded in `DECISIONS.md`.

## 1.9.0 architecture deepening

Version 1.9.0 separates multiplayer lifecycle and authority, shared bulk selection, dialog selection state, panel presentation, and Wayward integration behind explicit interfaces. The UI and server now use the same ordered bulk policy, selection transitions can be tested without a DOM, and `betterCrafting.ts` serves as the composition root. Executable tests cover these boundaries in place of overlapping source-pattern checks. The multiplayer wire protocol also moves to 1.9.0 to carry the ordered candidate data required for server-authoritative filter and sort parity.
