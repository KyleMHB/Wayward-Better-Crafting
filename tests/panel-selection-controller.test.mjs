import assert from "node:assert/strict";
import test from "node:test";
import { loadTypeScriptModule } from "./load-typescript-module.mjs";

const { PanelSelectionController } = loadTypeScriptModule(
    new URL("../src/dialog/PanelSelectionController.ts", import.meta.url),
    { "./SelectionSession": { SelectionSession: class {} } },
);
const protocol = loadTypeScriptModule(new URL("../src/multiplayer/BetterCraftingProtocol.ts", import.meta.url));
const { SelectionSession } = loadTypeScriptModule(
    new URL("../src/dialog/SelectionSession.ts", import.meta.url),
    { "../multiplayer/BetterCraftingProtocol": protocol },
);

test("panel interactions transition the session and render its resulting snapshot", () => {
    const rendered = [];
    const controller = new PanelSelectionController(new SelectionSession(), snapshot => rendered.push(snapshot));

    controller.configureCraft(70, [{ slotIndex: 0, itemTypeOrGroup: 4, requiredAmount: 2, consumedAmount: 2 }]);
    controller.refresh({
        itemType: 70,
        components: [{ slotIndex: 0, itemTypeOrGroup: 4, requiredAmount: 2, consumedAmount: 2 }],
        sections: [{ view: "normal", slotIndex: 0, semantic: "consumed", itemIds: [12, 13, 14] }],
    });
    controller.setNormalSelection(0, "consumed", [12, 13]);
    controller.setBulkExcluded(1, [21]);
    controller.setFilter("bulk", 1, "used", "iron");

    assert.deepEqual(rendered.at(-1).normal.slots, [
        { slotIndex: 0, selectedIds: [12, 13], consumedIds: [12, 13], usedIds: [] },
    ]);
    assert.deepEqual(rendered.at(-1).bulk.excluded, [{ slotIndex: 1, itemIds: [21] }]);
    assert.equal(rendered.at(-1).sections[0].view, "bulk");
    assert.equal(rendered.at(-1).sections[0].semantic, "used");
    assert.equal(rendered.at(-1).sections[0].filterText, "iron");
});

test("inventory refresh renders repaired state and close/destroy reset idempotently", () => {
    const rendered = [];
    const controller = new PanelSelectionController(new SelectionSession(), snapshot => rendered.push(snapshot));
    const inventory = { itemType: 77, components: [], sections: [] };

    controller.configureCraft(77, []);
    controller.refresh(inventory);
    controller.reset();
    controller.reset();

    assert.equal(rendered[1].itemType, 77);
    assert.deepEqual(rendered.at(-1), SelectionSession.emptySnapshot());
});

test("panel facade serializes the session-owned 1.9.0 bulk candidate order", () => {
    const controller = new PanelSelectionController(new SelectionSession());
    controller.configureCraft(90, [{ slotIndex: 0, itemTypeOrGroup: 4, requiredAmount: 1, consumedAmount: 1 }]);
    controller.setBulkExcluded(0, [12]);
    controller.refresh({
        itemType: 90,
        components: [{ slotIndex: 0, itemTypeOrGroup: 4, requiredAmount: 1, consumedAmount: 1 }],
        sections: [{ view: "bulk", slotIndex: 0, semantic: "consumed", itemIds: [11, 12, 13] }],
    });

    assert.deepEqual(controller.serializeBulk(7, 2), {
        protocolVersion: "1.9.0",
        requestId: 7,
        itemType: 90,
        quantity: 2,
        excludedIds: [12],
        pinnedToolSelections: [],
        pinnedUsedSelections: [],
        candidateOrder: [{ slotIndex: 0, semantic: "consumed", itemIds: [11, 13] }],
        unsafeCrafting: false,
        allowProtectedItems: false,
    });
});
