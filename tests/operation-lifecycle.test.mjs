import assert from "node:assert/strict";
import test from "node:test";
import { loadTypeScriptModule } from "./load-typescript-module.mjs";

const { MultiplayerOperationLifecycle, ServerOperationLifecycle } = loadTypeScriptModule(
    new URL("../src/multiplayer/OperationLifecycle.ts", import.meta.url),
);
const { ServerCraftOperationStore } = loadTypeScriptModule(
    new URL("../src/multiplayer/ServerCraftOperation.ts", import.meta.url),
);

test("remote operation execution waits for its matching approval", async () => {
    const events = [];
    const lifecycle = new MultiplayerOperationLifecycle({
        scheduleTimeout: () => 1,
        clearScheduledTimeout: () => {},
        abortRemote: requestId => events.push(`abort:${requestId}`),
        setBypass: active => events.push(`bypass:${active}`),
    });

    const running = lifecycle.run({
        kind: "craft",
        remote: true,
        dispatch: requestId => events.push(`dispatch:${requestId}`),
        execute: context => events.push(`execute:${context.requestId}`),
    });

    await Promise.resolve();
    assert.deepEqual(events, ["dispatch:1"]);
    assert.equal(lifecycle.handleApproval({ requestId: 1, kind: "bulkCraft", approved: true }), false);
    await Promise.resolve();
    assert.deepEqual(events, ["dispatch:1"]);
    assert.equal(lifecycle.handleApproval({ requestId: 1, kind: "craft", approved: true }), true);
    assert.equal(lifecycle.handleApproval({ requestId: 1, kind: "craft", approved: true }), false);
    assert.equal((await running).state, "completed");
    assert.deepEqual(events, ["dispatch:1", "execute:1", "abort:1"]);
});

test("operation programs report progress through the lifecycle adapter", async () => {
    const progress = [];
    const lifecycle = new MultiplayerOperationLifecycle({
        scheduleTimeout: () => 1,
        clearScheduledTimeout: () => {},
        abortRemote: () => {},
        setBypass: () => {},
        reportProgress: (requestId, kind, current, total, verb) => progress.push({ requestId, kind, current, total, verb }),
    });
    const result = await lifecycle.run({
        kind: "dismantle",
        remote: false,
        execute: context => context.reportProgress(2, 4, "Dismantling"),
    });

    assert.equal(result.state, "completed");
    assert.deepEqual(progress, [{ requestId: undefined, kind: "dismantle", current: 2, total: 4, verb: "Dismantling" }]);
});

test("cancellation sources stop an active program and terminal cleanup is idempotent", async () => {
    const events = [];
    let release;
    const lifecycle = new MultiplayerOperationLifecycle({
        scheduleTimeout: () => 1,
        clearScheduledTimeout: () => {},
        abortRemote: requestId => events.push(`abort:${requestId}`),
        setBypass: active => events.push(`bypass:${active}`),
    });

    const running = lifecycle.run({
        kind: "bulkCraft",
        remote: true,
        bypass: true,
        dispatch: () => {},
        execute: async context => {
            events.push(`execute:${context.cancelled}`);
            await new Promise(resolve => { release = resolve; });
            events.push(`cancelled:${context.cancelled}`);
        },
    });
    lifecycle.handleApproval({ requestId: 1, kind: "bulkCraft", approved: true });
    await Promise.resolve();
    assert.equal(lifecycle.cancel(1, "movement"), true);
    assert.equal(lifecycle.cancel(1, "damage"), false);
    release();

    assert.equal((await running).state, "cancelled");
    assert.deepEqual(events, ["bypass:true", "execute:false", "cancelled:true", "bypass:false", "abort:1"]);
});

test("timeout and dispatch failure cannot execute an operation", async () => {
    const timers = [];
    let executions = 0;
    const lifecycle = new MultiplayerOperationLifecycle({
        scheduleTimeout: callback => (timers.push(callback), timers.length),
        clearScheduledTimeout: () => {},
        abortRemote: () => {},
        setBypass: () => {},
    });

    const timedOut = lifecycle.run({ kind: "craft", remote: true, dispatch: () => {}, execute: () => executions++ });
    timers[0]();
    assert.equal((await timedOut).state, "rejected");

    const dispatchFailed = await lifecycle.run({ kind: "craft", remote: true, dispatch: () => false, execute: () => executions++ });
    assert.equal(dispatchFailed.state, "rejected");
    assert.equal(executions, 0);
});

test("execution failure leaves bypass scope and revokes incomplete authorization once", async () => {
    const events = [];
    const lifecycle = new MultiplayerOperationLifecycle({
        scheduleTimeout: () => 1,
        clearScheduledTimeout: () => {},
        abortRemote: requestId => events.push(`abort:${requestId}`),
        setBypass: active => events.push(`bypass:${active}`),
    });
    const running = lifecycle.run({
        kind: "vanillaBypass",
        remote: true,
        bypass: true,
        dispatch: () => {},
        execute: () => { throw new Error("boom"); },
    });
    lifecycle.handleApproval({ requestId: 1, kind: "vanillaBypass", approved: true });

    assert.equal((await running).state, "failed");
    assert.deepEqual(events, ["bypass:true", "bypass:false", "abort:1"]);
});

test("vanilla bypass blocks until approval and replays inside one scoped authorization", async () => {
    const events = [];
    const lifecycle = new MultiplayerOperationLifecycle({
        scheduleTimeout: () => 1,
        clearScheduledTimeout: () => {},
        abortRemote: requestId => events.push(`abort:${requestId}`),
        setBypass: active => events.push(`bypass:${active}`),
    });
    const running = lifecycle.run({
        kind: "vanillaBypass",
        remote: true,
        bypass: true,
        dispatch: requestId => events.push(`dispatch:${requestId}`),
        execute: () => events.push("replay"),
    });

    await Promise.resolve();
    assert.deepEqual(events, ["dispatch:1"]);
    assert.equal(lifecycle.handleApproval({ requestId: 1, kind: "vanillaBypass", approved: true }), true);
    assert.equal(lifecycle.handleApproval({ requestId: 1, kind: "vanillaBypass", approved: true }), false);
    assert.equal((await running).state, "completed");
    assert.deepEqual(events, ["dispatch:1", "bypass:true", "replay", "bypass:false", "abort:1"]);
});

test("server lifecycle stores a complete plan before approval and never replaces a live operation", () => {
    const store = new ServerCraftOperationStore(() => 1_000);
    const lifecycle = new ServerOperationLifecycle(store);
    const firstPlan = [
        { kind: "craft", itemType: 10, requiredItemIds: [1, 2], consumedItemIds: [1] },
        { kind: "craft", itemType: 10, requiredItemIds: [2, 3], consumedItemIds: [3] },
    ];

    assert.equal(lifecycle.authorize(7, 41, "bulkCraft", firstPlan), "authorized");
    assert.deepEqual(store.get(7).actions, firstPlan);
    assert.equal(lifecycle.authorize(7, 42, "craft", [firstPlan[0]]), "occupied");
    assert.equal(store.get(7).requestId, 41);
});

test("server lifecycle rejects unserializable plans and cleans terminal state idempotently", () => {
    const store = new ServerCraftOperationStore(() => 1_000);
    const lifecycle = new ServerOperationLifecycle(store);

    assert.equal(lifecycle.authorize(7, 41, "craft", [{
        kind: "craft",
        itemType: 10,
        requiredItemIds: [1, Number.NaN],
        consumedItemIds: [1],
    }]), "invalid");
    assert.equal(lifecycle.authorize(7, 41, "craft", [{
        kind: "craft", itemType: 10, requiredItemIds: null, consumedItemIds: [],
    }]), "invalid");
    assert.equal(store.has(7), false);

    assert.equal(lifecycle.authorize(7, 42, "dismantle", [{
        kind: "dismantle", itemType: 8, targetItemId: 90,
    }]), "authorized");
    assert.equal(lifecycle.consume(7, { kind: "dismantle", itemType: 8, targetItemId: Number.NaN }), "mismatch");
    assert.equal(store.has(7), false);
    assert.equal(lifecycle.authorize(7, 42, "dismantle", [{
        kind: "dismantle", itemType: 8, targetItemId: 90,
    }]), "authorized");
    assert.equal(lifecycle.abort(7, 42), true);
    assert.equal(lifecycle.abort(7, 42), false);
    lifecycle.disconnect(7);
    lifecycle.unload();
});
