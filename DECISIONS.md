# Accepted Decisions

## 2026-09-07: Deep module boundaries

Multiplayer operation transitions belong to client and server lifecycle modules, with `ServerCraftOperationStore` as the sole live server-operation store. `ServerRequestPlanner` owns server authority planning, and shared bulk-selection policy owns candidate ordering and complete action planning for UI and server callers. `SelectionSession` owns dialog selection transitions without a DOM and uses structured section identities to scope recipe and view state. `BetterCraftingPanel` remains the stable rendering facade. The entrypoint is the composition root for Wayward registration and adapter wiring.

## 2026-09-07: Multiplayer wire protocol 1.9.0

Better Crafting 1.9.0 requires wire protocol 1.9.0. The protocol carries ordered bulk candidate data so the server-authoritative plan preserves the dialog's filter and sort behavior. Protocol 1.8.0 peers are rejected instead of accepting an incomplete payload.

## 2026-08-28: Latest beta only

Better Crafting 1.8.0 supports Wayward 2.15.5-beta only. The build pins the matching WaywardGame/types commit rather than maintaining multiple declaration sets.

## 2026-08-28: Strict server authority

The server resolves and approves the full ordered action sequence. Every incoming craft or dismantle action must match the next exact fingerprint before inventory mutation. Modified, duplicated, reordered, or expired actions are rejected and clear the operation.

## 2026-08-28: Session-only safety options

Bulk crafting and dismantling have independent `Allow protected items` options. Both default off and reset when the dialog closes or is destroyed. No new save data is introduced. Safe crafting also resets to safe on close.

## 2026-08-28: GPL-3.0-only

The original project is licensed under GNU GPL version 3 only. Kyle MHB is the copyright holder. Active project documentation contains no extra attribution or distribution restrictions.

## 2026-08-28: Dual distribution

The project prepares matching runtime files for Steam Workshop and GitHub release archives. Steam publication remains manual. Repository pushes, GitHub Release publication, and Workshop changes require explicit approval.

## 2026-08-28: Measured performance work

Bulk recalculation records timing and search metrics when diagnostics are enabled. A 50 ms 95th-percentile in-game recalculation is the investigation threshold. Solver rewrites require measured evidence.
