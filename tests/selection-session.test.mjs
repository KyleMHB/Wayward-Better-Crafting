import assert from "node:assert/strict";
import test from "node:test";

import { loadTypeScriptModule } from "./load-typescript-module.mjs";

const protocol = loadTypeScriptModule(new URL("../src/multiplayer/BetterCraftingProtocol.ts", import.meta.url));
const { SelectionSession } = loadTypeScriptModule(
    new URL("../src/dialog/SelectionSession.ts", import.meta.url),
    { "../multiplayer/BetterCraftingProtocol": protocol },
);

const normalInventory = {
    itemType: 100,
    components: [
        { slotIndex: 0, itemTypeOrGroup: 10, requiredAmount: 2, consumedAmount: 1 },
        { slotIndex: 1, itemTypeOrGroup: 11, requiredAmount: 1, consumedAmount: 0 },
        { slotIndex: 2, itemTypeOrGroup: 12, requiredAmount: 1, consumedAmount: 1 },
    ],
    baseItemTypeOrGroup: 20,
    sections: [
        { view: "normal", slotIndex: -1, semantic: "base", itemIds: [1, 2] },
        { view: "normal", slotIndex: 0, semantic: "used", itemIds: [3, 4, 5] },
        { view: "normal", slotIndex: 0, semantic: "consumed", itemIds: [3, 4, 5] },
        { view: "normal", slotIndex: 1, semantic: "tool", itemIds: [4, 6] },
        { view: "normal", slotIndex: 2, semantic: "consumed", itemIds: [7, 8] },
    ],
};

test("normal selection repairs stale identities and honors most-recent explicit reservations", () => {
    const session = new SelectionSession();
    session.configureCraft(100, normalInventory.components, 20);
    session.setNormalSelection(-1, "base", [1]);
    session.setNormalSelection(1, "tool", [4]);
    session.setNormalSelection(0, "used", [4]);
    session.setNormalSelection(0, "consumed", [3, 3, 99]);
    session.setNormalSelection(2, "consumed", [7]);

    const snapshot = session.refresh(normalInventory);
    assert.deepEqual(snapshot.normal.baseIds, [1]);
    assert.deepEqual(snapshot.normal.slots, [
        { slotIndex: 0, selectedIds: [3, 4], consumedIds: [3], usedIds: [4] },
        { slotIndex: 1, selectedIds: [6], consumedIds: [], usedIds: [] },
        { slotIndex: 2, selectedIds: [7], consumedIds: [7], usedIds: [] },
    ]);

    assert.deepEqual(session.serializeCraft(41), {
        protocolVersion: "1.9.0",
        requestId: 41,
        itemType: 100,
        slotSelections: [
            { slotIndex: 0, itemIds: [3, 4] },
            { slotIndex: 1, itemIds: [6] },
            { slotIndex: 2, itemIds: [7] },
        ],
        baseItemId: 1,
    });
});

test("filter and supported sort changes reselect from active order while direction preserves selection", () => {
    const session = new SelectionSession();
    session.configureCraft(100, [{ slotIndex: 0, itemTypeOrGroup: 11, requiredAmount: 1, consumedAmount: 0 }]);
    session.setNormalSelection(0, "tool", [4]);
    session.refresh({
        itemType: 100,
        components: [{ slotIndex: 0, itemTypeOrGroup: 11, requiredAmount: 1, consumedAmount: 0 }],
        sections: [{ view: "normal", slotIndex: 0, semantic: "tool", itemIds: [4, 6] }],
    });

    session.setFilter("normal", 0, "tool", "steel");
    session.refresh({
        itemType: 100,
        components: [{ slotIndex: 0, itemTypeOrGroup: 11, requiredAmount: 1, consumedAmount: 0 }],
        sections: [{ view: "normal", slotIndex: 0, semantic: "tool", itemIds: [6, 4] }],
    });
    assert.deepEqual(session.snapshot().normal.slots[0].selectedIds, [6]);

    session.setSort("normal", 0, "tool", 3, 1);
    session.refresh({
        itemType: 100,
        components: [{ slotIndex: 0, itemTypeOrGroup: 11, requiredAmount: 1, consumedAmount: 0 }],
        sections: [{ view: "normal", slotIndex: 0, semantic: "tool", itemIds: [4, 6] }],
    });
    assert.deepEqual(session.snapshot().normal.slots[0].selectedIds, [4]);

    session.setSortDirection("normal", 0, "tool", -1);
    session.refresh({
        itemType: 100,
        components: [{ slotIndex: 0, itemTypeOrGroup: 11, requiredAmount: 1, consumedAmount: 0 }],
        sections: [{ view: "normal", slotIndex: 0, semantic: "tool", itemIds: [6, 4] }],
    });
    assert.deepEqual(session.snapshot().normal.slots[0].selectedIds, [4]);
});

test("new section state uses the panel's BestForCrafting ascending defaults", () => {
    const session = new SelectionSession();
    session.configureCraft(100, [{ slotIndex: 0, itemTypeOrGroup: 11, requiredAmount: 1, consumedAmount: 0 }]);
    session.setFilter("normal", 0, "tool", "steel");

    assert.deepEqual(session.snapshot().sections, [{
        view: "normal",
        itemType: 100,
        slotIndex: 0,
        semantic: "tool",
        filterText: "steel",
        sort: 9,
        sortDirection: 0,
        pendingFilterReselect: true,
        pendingSortReselect: false,
    }]);
});

test("bulk state repairs pins, excludes protected candidates, and serializes approved candidate order", () => {
    const session = new SelectionSession();
    session.configureBulk(200, 3);
    session.setBulkExcluded(0, [12, 12]);
    session.setBulkPinnedSelection(1, "used", [20, 99]);
    session.setBulkPinnedSelection(2, "tool", [30]);
    session.setBulkPreserveDurability(2, false);
    session.setSafeCrafting(false);
    session.setAllowProtectedBulkItems(true);
    session.setBulkResolutionFailure("Waiting for materials");
    session.refresh({
        itemType: 200,
        components: [
            { slotIndex: 0, itemTypeOrGroup: 1, requiredAmount: 1, consumedAmount: 1 },
            { slotIndex: 1, itemTypeOrGroup: 2, requiredAmount: 2, consumedAmount: 1 },
            { slotIndex: 2, itemTypeOrGroup: 3, requiredAmount: 1, consumedAmount: 0 },
        ],
        sections: [
            { view: "bulk", slotIndex: 0, semantic: "consumed", itemIds: [10, 12] },
            { view: "bulk", slotIndex: 1, semantic: "consumed", itemIds: [21] },
            { view: "bulk", slotIndex: 1, semantic: "used", itemIds: [20, 21] },
            { view: "bulk", slotIndex: 2, semantic: "tool", itemIds: [30, 31] },
        ],
    });

    assert.deepEqual(session.serializeBulk(42), {
        protocolVersion: "1.9.0",
        requestId: 42,
        itemType: 200,
        quantity: 3,
        excludedIds: [12],
        pinnedToolSelections: [{ slotIndex: 2, itemIds: [30] }],
        pinnedUsedSelections: [{ slotIndex: 1, itemIds: [20] }],
        candidateOrder: [
            { slotIndex: 0, semantic: "consumed", itemIds: [10] },
            { slotIndex: 1, semantic: "consumed", itemIds: [21] },
            { slotIndex: 1, semantic: "used", itemIds: [20, 21] },
            { slotIndex: 2, semantic: "tool", itemIds: [30, 31] },
        ],
        unsafeCrafting: true,
        allowProtectedItems: true,
    });
});

test("dismantle required item takes reservation precedence over targets", () => {
    const session = new SelectionSession();
    session.configureDismantle(300, 2);
    session.setDismantleRequiredSelection(51);
    session.setDismantleTargets([51, 50, 50, 52], true);
    session.setDismantleExcluded([52]);
    session.setAllowProtectedDismantleItems(true);
    session.refresh({
        itemType: 300,
        components: [],
        sections: [
            { view: "dismantle", slotIndex: -1, semantic: "consumed", itemIds: [50, 51, 52] },
            { view: "dismantle", slotIndex: -2, semantic: "tool", itemIds: [51, 53] },
        ],
    });

    assert.deepEqual(session.serializeDismantle(43), {
        protocolVersion: "1.9.0",
        requestId: 43,
        itemType: 300,
        targetItemIds: [50],
        requiredItemId: 51,
        allowProtectedItems: true,
    });
});

test("dismantle refresh clears stale explicit tools and applies active reselection only", () => {
    const session = new SelectionSession();
    session.configureDismantle(300, 2);
    session.setDismantleRequiredSelection(51);
    session.setDismantleTargets([50, 52], false);
    session.refresh({
        itemType: 300,
        components: [],
        sections: [
            { view: "dismantle", slotIndex: -1, semantic: "consumed", itemIds: [50, 52, 54] },
            { view: "dismantle", slotIndex: -2, semantic: "tool", itemIds: [53] },
        ],
    });
    assert.equal(session.snapshot().dismantle.requiredItemId, undefined);
    assert.deepEqual(session.snapshot().dismantle.targetItemIds, [50, 52]);

    session.setFilter("dismantle", -2, "tool", "axe");
    session.refresh({
        itemType: 300,
        components: [],
        sections: [
            { view: "dismantle", slotIndex: -1, semantic: "consumed", itemIds: [54, 52, 50] },
            { view: "dismantle", slotIndex: -2, semantic: "tool", itemIds: [55, 53] },
        ],
    });
    assert.equal(session.snapshot().dismantle.requiredItemId, 55);
    assert.deepEqual(session.snapshot().dismantle.targetItemIds, [50, 52]);

    session.setSortDirection("dismantle", -1, "consumed", -1);
    session.refresh({
        itemType: 300,
        components: [],
        sections: [
            { view: "dismantle", slotIndex: -1, semantic: "consumed", itemIds: [52, 50, 54] },
            { view: "dismantle", slotIndex: -2, semantic: "tool", itemIds: [55, 53] },
        ],
    });
    assert.deepEqual(session.snapshot().dismantle.targetItemIds, [50, 52]);
});

test("recipe-scoped filters do not leak and duplicate bulk pins are repaired globally", () => {
    const session = new SelectionSession();
    session.configureCraft(100, [{ slotIndex: 0, itemTypeOrGroup: 10, requiredAmount: 1, consumedAmount: 0 }]);
    session.setFilter("normal", 0, "tool", "first recipe");
    session.configureCraft(101, [
        { slotIndex: 0, itemTypeOrGroup: 10, requiredAmount: 1, consumedAmount: 0 },
        { slotIndex: 1, itemTypeOrGroup: 11, requiredAmount: 1, consumedAmount: 0 },
    ]);
    session.setBulkPinnedSelection(0, "tool", [9]);
    session.setBulkPinnedSelection(1, "tool", [9]);
    session.refresh({
        itemType: 101,
        components: [
            { slotIndex: 0, itemTypeOrGroup: 10, requiredAmount: 1, consumedAmount: 0 },
            { slotIndex: 1, itemTypeOrGroup: 11, requiredAmount: 1, consumedAmount: 0 },
        ],
        sections: [
            { view: "bulk", slotIndex: 0, semantic: "tool", itemIds: [9, 10] },
            { view: "bulk", slotIndex: 1, semantic: "tool", itemIds: [9, 11] },
        ],
    });

    assert.deepEqual(session.snapshot().sections.map(state => [state.itemType, state.filterText]), [[100, "first recipe"]]);
    assert.deepEqual(session.snapshot().bulk.pinnedTools, [
        { slotIndex: 0, itemIds: [10] },
        { slotIndex: 1, itemIds: [9] },
    ]);
    assert.equal(protocol.isValidBulkCraftRequestPayload(session.serializeBulk(46), 2), true);
});

test("section identity keeps explicit reservations isolated by recipe and view", () => {
    const session = new SelectionSession();
    const components = [{ slotIndex: 0, itemTypeOrGroup: 10, requiredAmount: 1, consumedAmount: 0 }];

    session.configureCraft(100, components);
    session.setNormalSelection(0, "tool", [9]);
    session.setBulkPinnedSelection(0, "tool", [9]);
    session.refresh({
        itemType: 100,
        components,
        sections: [
            { view: "normal", slotIndex: 0, semantic: "tool", itemIds: [9, 10] },
            { view: "bulk", slotIndex: 0, semantic: "tool", itemIds: [9, 11] },
        ],
    });

    assert.deepEqual(session.snapshot().normal.slots[0].selectedIds, [9]);
    assert.deepEqual(session.snapshot().bulk.pinnedTools, [{ slotIndex: 0, itemIds: [9] }]);

    session.configureCraft(101, components);
    session.refresh({
        itemType: 101,
        components,
        sections: [{ view: "normal", slotIndex: 0, semantic: "tool", itemIds: [9, 12] }],
    });

    assert.deepEqual(session.snapshot().normal.slots[0].selectedIds, [9]);
});

test("bulk exclusions are global when repairing pinned selections", () => {
    const session = new SelectionSession();
    session.configureCraft(101, [
        { slotIndex: 0, itemTypeOrGroup: 10, requiredAmount: 1, consumedAmount: 1 },
        { slotIndex: 1, itemTypeOrGroup: 11, requiredAmount: 1, consumedAmount: 0 },
    ]);
    session.setBulkExcluded(0, [9]);
    session.setBulkPinnedSelection(1, "tool", [9]);
    session.refresh({
        itemType: 101,
        components: [
            { slotIndex: 0, itemTypeOrGroup: 10, requiredAmount: 1, consumedAmount: 1 },
            { slotIndex: 1, itemTypeOrGroup: 11, requiredAmount: 1, consumedAmount: 0 },
        ],
        sections: [
            { view: "bulk", slotIndex: 0, semantic: "consumed", itemIds: [9, 10] },
            { view: "bulk", slotIndex: 1, semantic: "tool", itemIds: [9, 11] },
        ],
    });

    assert.deepEqual(session.snapshot().bulk.pinnedTools, [{ slotIndex: 1, itemIds: [11] }]);
    assert.deepEqual(session.serializeBulk(47).excludedIds, [9]);
});

test("dismantle refresh supplements a stale target while preserving surviving order", () => {
    const session = new SelectionSession();
    session.configureDismantle(300, 2);
    session.setDismantleTargets([50, 51], false);
    session.refresh({
        itemType: 300,
        components: [],
        sections: [{ view: "dismantle", slotIndex: -1, semantic: "consumed", itemIds: [52, 50, 53] }],
    });

    assert.deepEqual(session.snapshot().dismantle.targetItemIds, [50, 52]);
});

test("dismantle filtering preserves manually edited targets hidden from the visible order", () => {
    const session = new SelectionSession();
    session.configureDismantle(300, 2);
    session.setDismantleTargets([50, 51], true);
    session.setFilter("dismantle", -1, "consumed", "visible match");
    session.refresh({
        itemType: 300,
        components: [],
        sections: [{
            view: "dismantle",
            slotIndex: -1,
            semantic: "consumed",
            itemIds: [52],
            availableItemIds: [50, 51, 52],
        }],
    });

    assert.deepEqual(session.snapshot().dismantle.targetItemIds, [50, 51]);
});

test("serialization reports exact failure details for unavailable and duplicate selections", () => {
    const session = new SelectionSession();
    session.configureCraft(100, [{ slotIndex: 0, itemTypeOrGroup: 10, requiredAmount: 2, consumedAmount: 2 }]);
    session.setNormalSelection(0, "consumed", [3, 3]);
    session.refresh({
        itemType: 100,
        components: [{ slotIndex: 0, itemTypeOrGroup: 10, requiredAmount: 2, consumedAmount: 2 }],
        sections: [{ view: "normal", slotIndex: 0, semantic: "consumed", itemIds: [3] }],
    });
    assert.deepEqual(session.serializeCraft(44), {
        reason: "itemUnavailable",
        slotIndex: 0,
        itemTypeOrGroup: 10,
        requestedItemIds: [3],
        candidateItemIds: [3],
    });

    session.configureCraft(100, [
        { slotIndex: 0, itemTypeOrGroup: 10, requiredAmount: 1, consumedAmount: 1 },
        { slotIndex: 1, itemTypeOrGroup: 11, requiredAmount: 1, consumedAmount: 1 },
    ]);
    session.setNormalSelection(0, "consumed", [3]);
    session.setNormalSelection(1, "consumed", [3]);
    assert.equal(session.serializeCraft(45).reason, "duplicateSelection");
});

test("reset is complete and idempotent", () => {
    const session = new SelectionSession();
    session.configureCraft(100, normalInventory.components, 20);
    session.setMode("dismantle");
    session.setActiveTab("bulk");
    session.setNormalSelection(0, "consumed", [3]);
    session.setBulkExcluded(0, [3]);
    session.setBulkPinnedSelection(1, "used", [4]);
    session.setBulkPreserveDurability(1, false);
    session.setBulkQuantity(7);
    session.setSafeCrafting(false);
    session.setAllowProtectedBulkItems(true);
    session.setDismantleRequiredSelection(4);
    session.setDismantleTargets([5], true);
    session.setDismantleExcluded([6]);
    session.setPreserveDismantleRequiredDurability(false);
    session.setAllowProtectedDismantleItems(true);
    session.setFilter("normal", 0, "consumed", "cordage");
    session.setSort("normal", 0, "consumed", 2, -1);
    session.setBulkResolutionFailure("No materials");

    session.reset();
    session.reset();

    assert.deepEqual(session.snapshot(), SelectionSession.emptySnapshot());
});
