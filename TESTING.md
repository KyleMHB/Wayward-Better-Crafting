# Testing and Release Acceptance

## Automated validation

Run from a clean clone with Node.js 20 or newer, npm, and Git:

```powershell
npm ci
npm run verify
npm run build
node ./scripts/stage-runtime-package.mjs
git diff --exit-code
```

The commands automatically acquire WaywardGame/types commit `257c6ea6cb41ace337394b58026b4a624e785a11` and verify version 2.15.5-beta.

Local automated result on 2026-08-28: Passed. TypeScript typecheck completed without errors, 65 tests passed, generated artifacts were stable across a forced rebuild, and the staged package matched its 17-file runtime allowlist.

Automated coverage must confirm:

- exact ordered operation fingerprints and expiry;
- altered, duplicate, reordered, wrong-output, and wrong-required-item rejection;
- idempotent abort behavior;
- protected-item request flags and default rejection;
- filter keyboard isolation without blocking normal editing;
- runtime package allowlisting and synchronized versions;
- clean generated JavaScript and declarations.

## Performance fixtures

Bulk feasibility fixtures cover normalized inventories of 100, 500, and 2,000 items with overlapping groups and reusable-tool candidates. When diagnostics are enabled, record elapsed time, candidate count, recursion nodes, and cache-hit rate.

Investigate when the 95th percentile of an in-game bulk recalculation exceeds 50 ms. Optimize only after profiling identifies the cause.

## Manual Wayward 2.15.5-beta matrix

Record each row as Passed, Failed, or Blocked before release.

| Scenario | Single-player | Host | Remote client | Result / notes |
| --- | --- | --- | --- | --- |
| Normal crafting with ordinary, favorite, protected, damaged, decaying, and reusable items | Not run | Not run | Not run | |
| Bulk crafting with ordinary and protected-item opt-in paths | Not run | Not run | Not run | |
| Dismantling with ordinary and protected-item opt-in paths | Not run | Not run | Not run | |
| Protected toggles update eligibility immediately and reset on close | Not run | Not run | Not run | |
| Stop, movement, damage, health, stamina, materials, and tool-break interruption | Not run | Not run | Not run | |
| Menu close, disconnect, player replacement, unload, and reload cleanup | Not run | Not run | Not run | |
| Modified, mismatched, reordered, duplicate, and expired action rejection | N/A | Not run | Not run | |
| Filter focus blocks game movement and action bindings | Not run | Not run | Not run | |
| Overlapping status messages remain visible for their intended lifetime | Not run | Not run | Not run | |
| 100, 500, and 2,000 item performance fixtures | Not run | Not run | Not run | Record p95 and diagnostics. |
| ZIP installation into an empty mod directory | Not run | N/A | N/A | |
| GitHub archive and Workshop package runtime files match | Not run | N/A | N/A | |

## Release gate

All automated checks and every applicable manual row must be Passed. A Failed or Blocked multiplayer, unload, packaging, or protected-item scenario prevents publication.

## Settings section divider

Updated through 1.8.1 on 2026-10-06.

Preconditions: restart Wayward with Better Crafting enabled and another mod with settings immediately after it. Record the display scaling.

Open Options > Mods and scroll to the last Better Crafting setting. Confirm a visible divider and gap before the next mod heading. Close and reopen options twice; confirm there is one divider each time and the existing controls still work.

Expected: the final control does not touch the next mod heading, and settings behavior remains unchanged.

Status: Pending in-game. The typecheck, 65 automated tests, build, and 17-file staged package check passed on 2026-10-06 for 1.8.1. These checks do not render the native game layout.

Cleanup: restore the original enabled mods and display scaling.
