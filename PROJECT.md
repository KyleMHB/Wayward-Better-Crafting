# Better Crafting Project

## Purpose

Better Crafting provides exact, safe, and multiplayer-authoritative crafting and dismantling for Wayward.

## Supported release

- Mod version: 1.9.0
- Wayward version: 2.15.5-beta only
- Distribution: Steam Workshop and GitHub release archives
- Multiplayer: matching 1.9.0 installation and wire protocol required on the server and every client

## Architecture

- `betterCrafting.ts` is the composition root for Wayward registration, host adapters, and module wiring.
- `src/multiplayer/OperationLifecycle.ts` owns client operation transitions and the server authorization lifecycle; `src/multiplayer/ServerCraftOperation.ts` remains the sole store for exact ordered server operation state.
- `src/crafting/BulkSelectionPolicy.ts` owns shared UI and server bulk-selection rules, complete iteration planning, limits, and metrics.
- `src/dialog/SelectionSession.ts` owns normal, bulk, and dismantle selection state, repair, serialization, filter and sort transitions, and reset behavior without requiring a DOM.
- `SelectionSession` scopes section state through structured section identities instead of parsing flattened string keys.
- `BetterCraftingPanel` remains the stable rendering facade. Panel controllers, runtime bindings, and presentation helpers translate events and render session state.
- `src/multiplayer/BetterCraftingComposition.ts` connects packets and synchronous Wayward hooks to the lifecycle and authority modules.
- `src/multiplayer/ServerRequestPlanner.ts` owns normal, bulk, dismantle, and vanilla-bypass authority planning behind Wayward inventory adapters.
- `src/multiplayer/BetterCraftingProtocol.ts` defines the 1.9.0 wire contract.
- Generated JavaScript and declarations are committed and must match TypeScript source.

## Project boundaries

- No persistent save data is used for protected-item options.
- Safe crafting returns to safe when the dialog closes.
- Steam publication is manual.
- Pushing tags, publishing GitHub Releases, and updating the Workshop require separate approval.
- Git history is not rewritten.

## Release definition

A release is eligible only after all automated validation passes and every manual scenario in `TESTING.md` is recorded as Passed. Multiplayer, unload, packaging, or protected-item failures block publication.
