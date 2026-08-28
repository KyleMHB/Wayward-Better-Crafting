import assert from "node:assert/strict";
import test from "node:test";
import { loadTypeScriptModule } from "./load-typescript-module.mjs";

const { SERVER_OPERATION_IDLE_TIMEOUT_MS, ServerCraftOperationStore } = loadTypeScriptModule(
    new URL("../src/multiplayer/ServerCraftOperation.ts", import.meta.url),
);

const craft = (overrides = {}) => ({ kind: "craft", itemType: 10, requiredItemIds: [1, 2], consumedItemIds: [1], baseItemId: 3, ...overrides });

test("consumes approved craft fingerprints in order", () => {
    const store = new ServerCraftOperationStore(() => 1_000);
    store.create(7, 42, "bulkCraft", [craft(), craft({ requiredItemIds: [4, 5], consumedItemIds: [4] })]);
    assert.equal(store.consume(7, craft()), "accepted");
    assert.equal(store.consume(7, craft({ requiredItemIds: [4, 5], consumedItemIds: [4] })), "accepted");
    assert.equal(store.consume(7, craft()), "missing");
});

test("rejects altered, duplicate, and out-of-order actions and clears the operation", () => {
    for (const altered of [craft({ itemType: 11 }), craft({ requiredItemIds: [2, 1] }), craft({ consumedItemIds: [2] }), craft({ baseItemId: 9 })]) {
        const store = new ServerCraftOperationStore(() => 1_000);
        store.create(7, 42, "craft", [craft()]);
        assert.equal(store.consume(7, altered), "mismatch");
        assert.equal(store.consume(7, craft()), "missing");
    }
});

test("binds dismantle targets and required items", () => {
    const store = new ServerCraftOperationStore(() => 1_000);
    store.create(7, 42, "dismantle", [{ kind: "dismantle", itemType: 8, targetItemId: 90, requiredItemId: 91 }]);
    assert.equal(store.consume(7, { kind: "dismantle", itemType: 8, targetItemId: 90, requiredItemId: 92 }), "mismatch");
});

test("expires idle operations and supports idempotent aborts", () => {
    let now = 1_000;
    const store = new ServerCraftOperationStore(() => now);
    store.create(7, 42, "craft", [craft()]);
    now += SERVER_OPERATION_IDLE_TIMEOUT_MS + 1;
    assert.equal(store.consume(7, craft()), "expired");
    store.create(7, 43, "craft", [craft()]);
    assert.equal(store.abort(7, 43), true);
    assert.equal(store.abort(7, 43), false);
});

test("clears a disconnected player without affecting other operations", () => {
    const store = new ServerCraftOperationStore(() => 1_000);
    store.create(7, 42, "craft", [craft()]);
    store.create(8, 43, "craft", [craft()]);
    assert.equal(store.clearPlayer(7), true);
    assert.equal(store.clearPlayer(7), false);
    assert.equal(store.consume(8, craft()), "accepted");
});
