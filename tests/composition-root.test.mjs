import assert from "node:assert/strict";
import test from "node:test";
import { loadTypeScriptModule } from "./load-typescript-module.mjs";

const protocol = loadTypeScriptModule(new URL("../src/multiplayer/BetterCraftingProtocol.ts", import.meta.url));
const serverOperations = loadTypeScriptModule(new URL("../src/multiplayer/ServerCraftOperation.ts", import.meta.url));
const operationLifecycle = loadTypeScriptModule(
    new URL("../src/multiplayer/OperationLifecycle.ts", import.meta.url),
    {
        "./BetterCraftingProtocol": protocol,
        "./ServerCraftOperation": serverOperations,
    },
);
const { BetterCraftingComposition } = loadTypeScriptModule(
    new URL("../src/multiplayer/BetterCraftingComposition.ts", import.meta.url),
    {
        "./BetterCraftingProtocol": protocol,
        "./OperationLifecycle": operationLifecycle,
        "./ServerCraftOperation": serverOperations,
    },
);

function createComposition(overrides = {}) {
    const events = [];
    const adapters = {
        scheduleTimeout: () => 1,
        clearScheduledTimeout: () => {},
        abortRemote: request => events.push(["abort", request]),
        setBypass: active => events.push(["bypass", active]),
        resolvePlayerKey: connection => connection.playerKey,
        planServerRequest: (_connection, kind, request) => ({
            actions: [{
                kind: "craft",
                itemType: request.itemType,
                requiredItemIds: [11],
                consumedItemIds: [11],
            }],
            actionCount: 1,
        }),
        sendApproval: (connection, approval) => events.push(["approval", connection.playerKey, approval]),
        presentMessage: message => events.push(["message", message]),
        ...overrides,
    };
    return { composition: new BetterCraftingComposition(adapters), events };
}

test("server request composition creates the exact action plan before approval", () => {
    let operationAtApproval;
    const { composition, events } = createComposition({
        planServerRequest: () => {
            events.push(["planned"]);
            return {
                actions: [{ kind: "craft", itemType: 7, requiredItemIds: [11], consumedItemIds: [11] }],
                actionCount: 1,
            };
        },
        sendApproval: (connection, approval) => {
            operationAtApproval = composition.getServerOperation(connection.playerKey);
            events.push(["approval", connection.playerKey, approval]);
        },
    });
    composition.processServerRequest({ playerKey: 4 }, "craft", {
        protocolVersion: protocol.BETTER_CRAFTING_PROTOCOL_VERSION,
        requestId: 23,
        itemType: 7,
    });

    assert.deepEqual(events, [
        ["planned"],
        ["approval", 4, {
            protocolVersion: protocol.BETTER_CRAFTING_PROTOCOL_VERSION,
            requestId: 23,
            kind: "craft",
            approved: true,
            actionCount: 1,
        }],
    ]);
    assert.equal(operationAtApproval.requestId, 23);
    assert.equal(operationAtApproval.nextActionIndex, 0);
    assert.equal(composition.authorizeAction(4, {
        kind: "craft",
        itemType: 7,
        requiredItemIds: [11],
        consumedItemIds: [11],
    }), true);
    assert.equal(composition.authorizeAction(4, {
        kind: "craft",
        itemType: 7,
        requiredItemIds: [11],
        consumedItemIds: [11],
    }), false);
});

test("composition preserves request, approval, abort, and status payloads with the wire version", async () => {
    const { composition, events } = createComposition();
    const request = { requestId: 9, itemType: 7, slotSelections: [], baseItemId: 8 };
    const sent = composition.packetPayload(request);
    assert.deepEqual(sent, { ...request, protocolVersion: protocol.BETTER_CRAFTING_PROTOCOL_VERSION });

    let executions = 0;
    const running = composition.run({
        kind: "craft",
        remote: true,
        dispatch: requestId => events.push(["request", composition.packetPayload({ ...request, requestId })]),
        execute: () => executions++,
    });
    assert.equal(composition.handleApproval({
        protocolVersion: protocol.BETTER_CRAFTING_PROTOCOL_VERSION,
        requestId: 1,
        kind: "craft",
        approved: true,
    }), true);
    assert.equal((await running).state, "completed");
    assert.equal(executions, 1);
    assert.deepEqual(events.at(-1), ["abort", {
        protocolVersion: protocol.BETTER_CRAFTING_PROTOCOL_VERSION,
        requestId: 1,
    }]);

    composition.handleStatus({
        protocolVersion: protocol.BETTER_CRAFTING_PROTOCOL_VERSION,
        requestId: 1,
        kind: "craft",
        state: "error",
        message: "selection changed",
    });
    assert.deepEqual(events.at(-1), ["message", "selection changed"]);
});

test("stale responses and repeated cleanup are harmless", async () => {
    let unloads = 0;
    const { composition } = createComposition({ onUnload: () => unloads++ });
    assert.equal(composition.handleApproval({
        protocolVersion: protocol.BETTER_CRAFTING_PROTOCOL_VERSION,
        requestId: 99,
        kind: "craft",
        approved: true,
    }), false);

    composition.processServerRequest({ playerKey: 4 }, "craft", {
        protocolVersion: protocol.BETTER_CRAFTING_PROTOCOL_VERSION,
        requestId: 2,
        itemType: 7,
    });
    assert.equal(composition.disconnectPlayer(4), true);
    assert.equal(composition.disconnectPlayer(4), false);
    assert.equal(composition.authorizeAction(4, {
        kind: "craft",
        itemType: 7,
        requiredItemIds: [11],
        consumedItemIds: [11],
    }), false);
    composition.unload();
    composition.unload();
    assert.equal(unloads, 1);
});

test("protocol mismatches reject requests and never create authority", () => {
    const { composition, events } = createComposition();
    composition.processServerRequest({ playerKey: 4 }, "craft", {
        protocolVersion: "0.0.0",
        requestId: 23,
        itemType: 7,
    });
    assert.equal(composition.authorizeAction(4, {
        kind: "craft",
        itemType: 7,
        requiredItemIds: [11],
        consumedItemIds: [11],
    }), false);
    assert.equal(events[0][0], "approval");
    assert.equal(events[0][2].approved, false);
    assert.equal(events[0][2].protocolVersion, protocol.BETTER_CRAFTING_PROTOCOL_VERSION);
});

test("unmatched player connections receive an explicit rejection without planning", () => {
    let plans = 0;
    const connection = {};
    const { composition, events } = createComposition({
        resolvePlayerKey: () => undefined,
        planServerRequest: () => {
            plans++;
            return { actions: [] };
        },
        sendApproval: (target, approval) => events.push(["approval", target, approval]),
    });

    assert.equal(composition.processServerRequest(connection, "craft", {
        protocolVersion: protocol.BETTER_CRAFTING_PROTOCOL_VERSION,
        requestId: 31,
        itemType: 7,
    }), false);
    assert.equal(plans, 0);
    assert.deepEqual(events, [["approval", connection, {
        protocolVersion: protocol.BETTER_CRAFTING_PROTOCOL_VERSION,
        requestId: 31,
        kind: "craft",
        approved: false,
        message: "The requesting player could not be resolved.",
        selectionFailure: undefined,
    }]]);
});

test("a competing request cannot replace an approved ordered operation", () => {
    let plans = 0;
    const { composition, events } = createComposition({
        planServerRequest: (_connection, _kind, request) => {
            plans++;
            return {
                actions: [{
                    kind: "craft",
                    itemType: request.itemType,
                    requiredItemIds: [request.requestId],
                    consumedItemIds: [request.requestId],
                }],
            };
        },
    });
    for (const requestId of [1, 2]) {
        composition.processServerRequest({ playerKey: 4 }, "craft", {
            protocolVersion: protocol.BETTER_CRAFTING_PROTOCOL_VERSION,
            requestId,
            itemType: 7,
        });
    }

    assert.equal(plans, 1);
    assert.equal(events.at(-1)[2].approved, false);
    assert.match(events.at(-1)[2].message, /previous crafting batch/i);
    assert.equal(composition.authorizeAction(4, {
        kind: "craft",
        itemType: 7,
        requiredItemIds: [1],
        consumedItemIds: [1],
    }), true);
});

test("malformed dismantle packets create no operation and do not disturb live authority", () => {
    let plans = 0;
    const { composition, events } = createComposition({
        validateServerRequest: (kind, request) => kind === "dismantle"
            && !protocol.isValidDismantleRequestPayload(request)
            ? { message: "Malformed dismantle request payload." }
            : undefined,
        planServerRequest: (_connection, _kind, request) => {
            plans++;
            return {
                actions: [{
                    kind: "dismantle",
                    itemType: request.itemType,
                    targetItemId: request.targetItemIds[0],
                    requiredItemId: request.requiredItemId,
                }],
            };
        },
    });
    const valid = {
        protocolVersion: protocol.BETTER_CRAFTING_PROTOCOL_VERSION,
        requestId: 1,
        itemType: 7,
        targetItemIds: [11],
        requiredItemId: 22,
        allowProtectedItems: false,
    };
    assert.equal(composition.processServerRequest({ playerKey: 4 }, "dismantle", valid), true);

    const duplicateTargets = { ...valid, requestId: 2, targetItemIds: [11, 11] };
    assert.equal(composition.processServerRequest({ playerKey: 4 }, "dismantle", duplicateTargets), false);
    assert.equal(composition.processServerRequest({ playerKey: 5 }, "dismantle", duplicateTargets), false);
    assert.equal(plans, 1);
    assert.equal(composition.getServerOperation(5), undefined);
    assert.equal(events.at(-1)[2].approved, false);
    assert.equal(composition.authorizeAction(4, {
        kind: "dismantle",
        itemType: 7,
        targetItemId: 11,
        requiredItemId: 22,
    }), true);
});

test("missing, malformed, and mismatched synchronous actions block and revoke authority", () => {
    for (const action of [
        undefined,
        { kind: "craft", itemType: 7, requiredItemIds: [11], consumedItemIds: [12] },
        { kind: "craft", itemType: 8, requiredItemIds: [11], consumedItemIds: [11] },
    ]) {
        const { composition } = createComposition();
        composition.processServerRequest({ playerKey: 4 }, "craft", {
            protocolVersion: protocol.BETTER_CRAFTING_PROTOCOL_VERSION,
            requestId: 1,
            itemType: 7,
        });
        assert.equal(composition.authorizeAction(4, action), false);
        assert.equal(composition.authorizeAction(4, {
            kind: "craft",
            itemType: 7,
            requiredItemIds: [11],
            consumedItemIds: [11],
        }), false);
    }
});

test("abort packets revoke only the matching player's matching request", () => {
    const { composition } = createComposition();
    composition.processServerRequest({ playerKey: 4 }, "craft", {
        protocolVersion: protocol.BETTER_CRAFTING_PROTOCOL_VERSION,
        requestId: 7,
        itemType: 7,
    });
    assert.equal(composition.abortServerRequest({ playerKey: 4 }, {
        protocolVersion: protocol.BETTER_CRAFTING_PROTOCOL_VERSION,
        requestId: 8,
    }), false);
    assert.equal(composition.abortServerRequest({ playerKey: 4 }, {
        protocolVersion: protocol.BETTER_CRAFTING_PROTOCOL_VERSION,
        requestId: 7,
    }), true);
    assert.equal(composition.abortServerRequest({ playerKey: 4 }, {
        protocolVersion: protocol.BETTER_CRAFTING_PROTOCOL_VERSION,
        requestId: 7,
    }), false);
});

test("host interruption reasons cancel a pending remote operation without execution", async () => {
    for (const reason of ["movement", "damage", "user_stop"]) {
        let executions = 0;
        const { composition, events } = createComposition();
        const running = composition.run({
            kind: "bulkCraft",
            remote: true,
            dispatch: () => true,
            execute: () => executions++,
        });
        await Promise.resolve();

        assert.equal(composition.cancelCurrent(reason), true);
        assert.equal((await running).state, "rejected");
        assert.equal(executions, 0);
        assert.equal(events.at(-1)[0], "abort");
    }
});
