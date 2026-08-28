# Better Crafting Project

## Purpose

Better Crafting provides exact, safe, and multiplayer-authoritative crafting and dismantling for Wayward.

## Supported release

- Mod version: 1.8.0
- Wayward version: 2.15.5-beta only
- Distribution: Steam Workshop and GitHub release archives
- Multiplayer: matching 1.8.0 installation required on the server and every client

## Architecture

- `betterCrafting.ts` is the mod entrypoint and multiplayer coordinator.
- `BetterCraftingPanel` remains the stable dialog facade.
- `src/multiplayer/ServerCraftOperation.ts` owns exact ordered server operation state and expiry.
- `src/dialog/inputIsolation.ts` owns reusable filter keyboard isolation.
- Pure selection, sorting, item state, and identity helpers support executable tests.
- Generated JavaScript and declarations are committed and must match TypeScript source.

## Project boundaries

- No persistent save data is used for protected-item options.
- Safe crafting returns to safe when the dialog closes.
- Steam publication is manual.
- Pushing tags, publishing GitHub Releases, and updating the Workshop require separate approval.
- Git history is not rewritten.

## Release definition

A release is eligible only after all automated validation passes and every manual scenario in `TESTING.md` is recorded as Passed. Multiplayer, unload, packaging, or protected-item failures block publication.
