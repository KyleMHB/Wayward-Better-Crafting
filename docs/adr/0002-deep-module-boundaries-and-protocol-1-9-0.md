# Deep module boundaries and wire protocol 1.9.0

- Status: Accepted

Multiplayer operation transitions belong to client and server lifecycle modules, with `ServerCraftOperationStore` as the sole live server-operation store. `ServerRequestPlanner` owns server authority planning, and the shared bulk-selection policy owns candidate ordering and complete action planning for UI and server callers. `SelectionSession` owns dialog selection transitions without a DOM and scopes recipe and view state through structured section identities. `BetterCraftingPanel` remains the stable rendering facade, and `betterCrafting.ts` is the composition root for Wayward registration and adapter wiring.

Better Crafting 1.9.0 requires wire protocol 1.9.0. The protocol carries ordered bulk candidate data so the server-authoritative plan preserves the dialog's filter and sort behavior. Protocol 1.8.0 peers are rejected instead of accepting an incomplete payload.
