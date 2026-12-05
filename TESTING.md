# Testing and Release Acceptance

## Automated validation

Run from a clean clone with Node.js 22 or newer, npm, and Git:

```powershell
npm ci
npm run verify
npm run build
node ./scripts/stage-runtime-package.mjs
git diff --exit-code
```

The commands automatically acquire WaywardGame/types commit `257c6ea6cb41ace337394b58026b4a624e785a11` and verify version 2.15.5-beta.

### Local CI replay

`npm run ci:local` replays the `run:` steps of `.github/workflows/validate.yml` before you push.

- It clones the committed `HEAD` into a temporary folder, so uncommitted and untracked files are not included.
- Steps run with `CI=true` in the workflow's default shell for this OS. Pass `--shell bash` to run them in bash, as the ubuntu-latest job does.
- `uses:` steps are skipped. If the local Node major differs from the workflow's `node-version`, the run is labelled as a mismatch. Pass `--node <path to node.exe or its folder>` to run the steps with a matching Node.
- Pass `--keep` to leave the clone in place for inspection.
- It stops at the first failing step and exits with code 1, like a CI job.

Local CI replay on 2026-11-13, Windows, PowerShell 5.1, Node 24.20.0 (the workflow uses Node 22): all 7 run steps passed on `830d259`. A throwaway commit with a failing test stopped at Verify and exited 1.

Local automated result on 2026-09-07: Passed. Version synchronization completed at 1.9.0, TypeScript typecheck completed without errors, all 87 tests passed, the forced build completed, and the staged package matched its 28-file runtime allowlist for Better Crafting 1.9.0 and Wayward 2.15.5-beta. A second forced build produced no unstaged generated-artifact diff, and the staged patch passed Git's whitespace check.

Automated coverage must confirm:

- exact ordered operation fingerprints and expiry;
- altered, duplicate, reordered, wrong-output, and wrong-required-item rejection;
- idempotent abort behavior;
- protected-item request flags and default rejection;
- filter keyboard isolation without blocking normal editing;
- runtime package allowlisting and synchronized versions;
- clean generated JavaScript and declarations.

The executable architecture seams cover:

- client and server operation lifecycles, approval gating, cancellation, bypass scope, expiry, and idempotent cleanup;
- shared bulk selection and complete ordered planning for UI and server adapters;
- server request planning for normal, bulk, dismantle, and vanilla-bypass authority;
- DOM-free normal, bulk, and dismantle selection-session transitions, structured section identity, and serialization;
- panel presentation, runtime binding, and interaction translation;
- composition-root packet, action-hook, interruption, and cleanup behavior;
- multiplayer wire protocol 1.9.0 compatibility and payload validation.

## Performance fixtures

Bulk feasibility fixtures cover normalized inventories of 100, 500, and 2,000 items with overlapping groups and reusable-tool candidates. When diagnostics are enabled, record elapsed time, candidate count, recursion nodes, and cache-hit rate.

Investigate when the 95th percentile of an in-game bulk recalculation exceeds 50 ms. Optimize only after profiling identifies the cause.

## Manual Wayward 2.15.5-beta matrix

Every scenario below is unverified. Record each applicable row as Passed, Failed, or Blocked after running it in Wayward; `Not run` does not count as acceptance evidence.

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
