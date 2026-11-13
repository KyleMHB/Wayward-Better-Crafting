# Changelog

## 2026-09-07 - 1.9.0

### Changed

- Moved multiplayer approval, execution, cancellation, expiry, bypass scope, and terminal cleanup behind dedicated client and server lifecycle interfaces.
- Unified UI preview and server-authoritative bulk planning under one selection policy, including candidate order, reservations, exclusions, protected items, pinned selections, split consumption, durability limits, and full-iteration planning.
- Moved normal, bulk, and dismantle selection transitions into a DOM-free session while keeping `BetterCraftingPanel` as the rendering facade.
- Scoped session sections by structured recipe and view identity and consolidated shared selection repair behavior.
- Reduced `betterCrafting.ts` to Wayward registration, adapter construction, and module wiring through the composition root.
- Moved normal, bulk, dismantle, and vanilla-bypass server authority planning into a dedicated request planner.
- Changed the multiplayer wire protocol to 1.9.0 so clients can transmit the ordered candidate data needed to preserve filter and sort behavior during server-authoritative bulk planning.
- Replaced overlapping source-pattern regression checks with executable lifecycle, policy, session, panel runtime, input, planner, and composition tests.

### Release

- Updated mod and release workflow metadata to 1.9.0 while retaining Wayward 2.15.5-beta support.
- Verified 87 automated tests and a 28-file staged runtime package. Manual Wayward scenarios remain unverified and block publication until recorded as passed.

## 2026-10-06 - 1.8.1

### Fixed

- Added a divider and bottom spacing to separate Better Crafting settings from the next mod.


## 2026-08-28 - 1.8.0

### Added

- Added reproducible setup for Wayward 2.15.5-beta declarations pinned to commit `257c6ea6cb41ace337394b58026b4a624e785a11`.
- Added exact, ordered server operation records for normal crafting, bulk crafting, dismantling, and approved vanilla bypass actions.
- Added independent session-only protected-item options for bulk crafting and dismantling.
- Added executable server operation and filter input isolation tests.
- Added release, decision, history, project, and testing documentation.

### Changed

- Changed multiplayer crafting to require matching Better Crafting 1.8.0 installations and server approval of exact item fingerprints.
- Changed status messages to remain visible outside mode-specific scrolling areas and use independent lifetimes.
- Changed filter fields to isolate keydown, keyup, and keypress events from game controls.
- Changed inventory and document listener cleanup to retain and unsubscribe from the exact original source.
- Changed project licensing to GPL-3.0-only under Kyle MHB.
- Changed CI and package preparation to install and verify pinned Wayward declarations automatically.

### Fixed

- Fixed duplicate, reordered, altered, expired, and wrong-output multiplayer actions being able to reuse broad approval state.
- Fixed stale server operations and client action state during abort, close, player replacement, disconnect, and unload paths.
- Fixed protected-item eligibility so server validation matches the explicit mode opt-in.
- Fixed older message timers removing newer status messages.
- Fixed filter typing reaching outer game handlers.

### Release

- Prepared a versioned GitHub Actions artifact for tag or manual runs. Publishing a GitHub Release and Steam Workshop update remains a separate approval-gated action.

## 2026-05-02

### Added

- Added updated README, Steam Workshop description, and normalized changelog naming for the documentation refresh.
- Added exact material selection for consumed ingredients, base items, tools, and used requirements.
- Added smart auto-fill for normal crafting based on the rendered and sorted candidate lists.
- Added bulk crafting with quantity controls, exclusion-based material selection, pinned tool selections, and exact iteration simulation.
- Added precise and bulk dismantling support with target selection and required-item handling.
- Added safety stops for bulk actions when the player moves, takes damage, loses health, closes the menu, or manually stops the batch.
- Added stamina validation for normal crafting, bulk crafting, and dismantling.
- Added durability protection rules for tools and required items, including preserve-one-use behavior.
- Added section filters and sort controls for large inventories.
- Added hover inspect details for durability, weight, item grouping, and action tier values.
- Added pre-craft and dismantle information cards.
- Added multiplayer-compatible approval and bypass handling for Better Crafting actions.
- Added runtime package staging, deployment tooling, version synchronization, release packaging, validation workflows, and TypeScript typechecking.
- Added test coverage for crafting selection helpers, dialog modules, multiplayer regressions, runtime packaging, version synchronization, and TypeScript runner behavior.
- Added README and Steam Workshop documentation for Better Crafting.

### Changed

- Changed Better Crafting into a full crafting, bulk crafting, and dismantling workflow.
- Changed crafting, bulk crafting, and dismantling lists to default to Best for Crafting sorting.
- Changed quality sorting to use descending quality value semantics.
- Changed the crafting dialog frame, tabs, footer spacing, close button placement, and visual identity for craft and dismantle flows.
- Changed multiplayer blocked craft reporting to use status packets instead of server-side translation messages.
- Changed deploy behavior to use the configured local Wayward mods path without cleaning the target by default.

### Fixed

- Fixed non-split consumed component counters.
- Fixed split-selection defaults so consumed and used item counts are reported separately.
- Fixed overlapping reservations between consumed, base, used, tool, and dismantle target selections.
- Fixed explicit tool reservations during auto-selection.
- Fixed dismantle target reservation overlap when required items are present.
- Fixed low-stamina validation before normal craft execution.
- Fixed filtered list reselection so meaningful selected items remain visible.
- Fixed manual dismantle exclusions so they are preserved across sort and filter changes.
- Fixed filter inputs so they do not mutate mod-level hotkey state.
- Fixed multiplayer approval handling so live passes are not overwritten and exhausted passes are consumed correctly.

### Removed

- Removed stale superseded dialog files from the Better Crafting codebase.
- Removed stale local checkout artifacts and generated files from version control.

### Internal

- Refactored dialog helper logic into smaller selection, sorting, theme, DOM, item identity, item state, and crafting selection modules.
- Refactored server pre-execute and client pre-execute handling into clearer multiplayer paths.
- Updated repository ignore rules for generated, cache, local, and OS metadata files.
