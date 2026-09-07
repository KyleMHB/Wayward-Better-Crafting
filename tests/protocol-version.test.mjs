import assert from "node:assert/strict";
import test from "node:test";

import { loadTypeScriptModule } from "./load-typescript-module.mjs";

const protocol = loadTypeScriptModule(new URL("../src/multiplayer/BetterCraftingProtocol.ts", import.meta.url));

test("only the 1.9.0 multiplayer wire protocol is accepted", () => {
    assert.equal(protocol.BETTER_CRAFTING_PROTOCOL_VERSION, "1.9.0");
    assert.equal(protocol.isCompatibleBetterCraftingProtocolVersion("1.9.0"), true);
    assert.equal(protocol.isCompatibleBetterCraftingProtocolVersion("1.8.0"), false);
    assert.equal(protocol.isCompatibleBetterCraftingProtocolVersion(undefined), false);
    assert.equal(protocol.isCompatibleBetterCraftingProtocolVersion(1.9), false);
});

test("bulk craft packets reject malformed pinned selections and protection opt-ins", () => {
    const valid = {
        protocolVersion: "1.9.0",
        requestId: 1,
        itemType: 2,
        quantity: 1,
        excludedIds: [],
        pinnedToolSelections: [{ slotIndex: 0, itemIds: [10] }],
        pinnedUsedSelections: [{ slotIndex: 1, itemIds: [11] }],
        candidateOrder: [],
        unsafeCrafting: false,
        allowProtectedItems: false,
    };

    assert.equal(protocol.isValidBulkCraftRequestPayload(valid, 3), true);

    for (const mutation of [
        { pinnedToolSelections: { 0: { slotIndex: 0, itemIds: [10] } } },
        { pinnedUsedSelections: null },
        { pinnedToolSelections: [null] },
        { pinnedToolSelections: [{}] },
        { pinnedToolSelections: [{ slotIndex: -1, itemIds: [10] }] },
        { pinnedToolSelections: [{ slotIndex: 0.5, itemIds: [10] }] },
        { pinnedToolSelections: [{ slotIndex: 3, itemIds: [10] }] },
        { pinnedToolSelections: [{ slotIndex: 0, itemIds: "10" }] },
        { pinnedToolSelections: [{ slotIndex: 0, itemIds: [NaN] }] },
        { pinnedToolSelections: [{ slotIndex: 0, itemIds: [10, 10] }] },
        { pinnedToolSelections: [{ slotIndex: 0, itemIds: [10] }, { slotIndex: 0, itemIds: [11] }] },
        { pinnedUsedSelections: [{ slotIndex: 1, itemIds: [11] }, { slotIndex: 2, itemIds: [11] }] },
        { candidateOrder: { 0: { slotIndex: 0, semantic: "tool", itemIds: [10] } } },
        { candidateOrder: [null] },
        { candidateOrder: [{ slotIndex: 0.5, semantic: "tool", itemIds: [10] }] },
        { candidateOrder: [{ slotIndex: 0, semantic: "unknown", itemIds: [10] }] },
        { candidateOrder: [{ slotIndex: 0, semantic: "tool", itemIds: "10" }] },
        { candidateOrder: [{ slotIndex: 0, semantic: "tool", itemIds: [10, 10] }] },
        { candidateOrder: [
            { slotIndex: 0, semantic: "tool", itemIds: [10] },
            { slotIndex: 0, semantic: "tool", itemIds: [11] },
        ] },
        { excludedIds: [12, 12] },
        { allowProtectedItems: 1 },
        { allowProtectedItems: "true" },
    ]) {
        assert.equal(protocol.isValidBulkCraftRequestPayload({ ...valid, ...mutation }, 3), false);
    }
});

test("dismantle packets require a unique integer target list and a valid shape", () => {
    const valid = {
        protocolVersion: "1.9.0",
        requestId: 1,
        itemType: 2,
        targetItemIds: [10, 11],
        requiredItemId: 12,
        allowProtectedItems: false,
    };

    assert.equal(protocol.isValidDismantleRequestPayload(valid), true);
    assert.equal(protocol.isValidDismantleRequestPayload({ ...valid, requiredItemId: undefined }), true);

    for (const mutation of [
        { requestId: 1.5 },
        { itemType: "2" },
        { targetItemIds: { 0: 10 } },
        { targetItemIds: [] },
        { targetItemIds: [10, 10] },
        { targetItemIds: [10, NaN] },
        { requiredItemId: "12" },
        { allowProtectedItems: 0 },
    ]) {
        assert.equal(protocol.isValidDismantleRequestPayload({ ...valid, ...mutation }), false);
    }
});
