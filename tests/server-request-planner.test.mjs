import assert from "node:assert/strict";
import test from "node:test";
import { loadTypeScriptModule } from "./load-typescript-module.mjs";

const protocol = loadTypeScriptModule(new URL("../src/multiplayer/BetterCraftingProtocol.ts", import.meta.url));
const craftingSelection = loadTypeScriptModule(new URL("../src/craftingSelection.ts", import.meta.url));
const bulkPolicy = loadTypeScriptModule(
    new URL("../src/crafting/BulkSelectionPolicy.ts", import.meta.url),
    { "../craftingSelection": craftingSelection, "../multiplayer/BetterCraftingProtocol": protocol },
);
const candidateOrder = loadTypeScriptModule(
    new URL("../src/crafting/BulkCandidateOrder.ts", import.meta.url),
    { "../multiplayer/BetterCraftingProtocol": protocol, "./BulkSelectionPolicy": bulkPolicy },
);
const { ServerRequestPlanner } = loadTypeScriptModule(
    new URL("../src/multiplayer/ServerRequestPlanner.ts", import.meta.url),
    {
        "../craftingSelection": craftingSelection,
        "../crafting/BulkSelectionPolicy": bulkPolicy,
        "../crafting/BulkCandidateOrder": candidateOrder,
        "./BetterCraftingProtocol": protocol,
    },
);

function createPlanner() {
    const items = [
        { id: undefined, type: 10, protected: false },
        { id: 1, type: 10, protected: false },
        { id: 2, type: 10, protected: false },
        { id: 3, type: 11, protected: false },
        { id: 4, type: 12, protected: false },
    ];
    const recipes = new Map([
        [20, { components: [{ type: 10, requiredAmount: 1, consumedAmount: 1 }, { type: 11, requiredAmount: 1, consumedAmount: 0 }] }],
    ]);
    return new ServerRequestPlanner({
        getRecipe: itemType => recipes.get(itemType),
        getDismantle: itemType => itemType === 12 ? { required: 11 } : undefined,
        findMatchingItems: (_player, type) => items.filter(item => item.type === type),
        getItemId: item => item.id,
        isProtected: item => item.protected,
        createSelectionFailure: (reason, details) => ({ reason, ...details, message: `selection:${reason}` }),
    });
}

test("server planner owns exact normal selection and cross-slot reservation", () => {
    const planner = createPlanner();
    const valid = planner.plan({}, "craft", {
        protocolVersion: "1.9.0",
        requestId: 1,
        itemType: 20,
        slotSelections: [{ slotIndex: 0, itemIds: [1] }, { slotIndex: 1, itemIds: [3] }],
    });
    assert.deepEqual(valid, {
        actions: [{ kind: "craft", itemType: 20, requiredItemIds: [1, 3], consumedItemIds: [1], baseItemId: undefined }],
        actionCount: 1,
    });

    const duplicate = planner.plan({}, "craft", {
        protocolVersion: "1.9.0",
        requestId: 2,
        itemType: 20,
        slotSelections: [{ slotIndex: 0, itemIds: [1] }, { slotIndex: 1, itemIds: [1] }],
    });
    assert.equal(duplicate.selectionFailure.reason, "duplicateSelection");
    assert.deepEqual(duplicate.actions, undefined);
});

test("server planner resolves every bulk iteration into one ordered authority plan", () => {
    const planner = createPlanner();
    const request = {
        protocolVersion: "1.9.0",
        requestId: 3,
        itemType: 20,
        quantity: 2,
        excludedIds: [],
        pinnedToolSelections: [{ slotIndex: 1, itemIds: [3] }],
        pinnedUsedSelections: [],
        candidateOrder: [
            { slotIndex: 0, semantic: "consumed", itemIds: [1, 2] },
            { slotIndex: 1, semantic: "tool", itemIds: [3] },
        ],
        unsafeCrafting: false,
        allowProtectedItems: false,
    };
    assert.equal(planner.validate("bulkCraft", request), undefined);
    assert.deepEqual(planner.plan({}, "bulkCraft", request), {
        actions: [
            { kind: "craft", itemType: 20, requiredItemIds: [1, 3], consumedItemIds: [1], baseItemId: undefined },
            { kind: "craft", itemType: 20, requiredItemIds: [2, 3], consumedItemIds: [2], baseItemId: undefined },
        ],
        actionCount: 2,
    });
});

test("server planner validates dismantle packets before inventory planning", () => {
    const planner = createPlanner();
    const malformed = {
        protocolVersion: "1.9.0",
        requestId: 4,
        itemType: 12,
        targetItemIds: [4, 4],
        requiredItemId: 3,
        allowProtectedItems: false,
    };
    assert.deepEqual(planner.validate("dismantle", malformed), { message: "Malformed dismantle request payload." });

    const valid = { ...malformed, targetItemIds: [4] };
    assert.deepEqual(planner.plan({}, "dismantle", valid), {
        actions: [{ kind: "dismantle", itemType: 12, targetItemId: 4, requiredItemId: 3 }],
        actionCount: 1,
    });
});
