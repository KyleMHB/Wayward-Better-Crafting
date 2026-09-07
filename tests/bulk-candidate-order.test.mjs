import assert from "node:assert/strict";
import test from "node:test";

import { loadTypeScriptModule } from "./load-typescript-module.mjs";

test("validates an exact ordered candidate payload against current server inventory", () => {
    const { validateBulkCandidateOrder } = loadTypeScriptModule(
        new URL("../src/crafting/BulkCandidateOrder.ts", import.meta.url),
    );
    const inventory = new Map([
        ["-1:base", [{ id: 1 }]],
        ["0:consumed", [{ id: 2 }, { id: 3 }]],
        ["1:tool", [{ id: 10 }, { id: 11 }]],
    ]);
    const result = validateBulkCandidateOrder({
        entries: [
            { slotIndex: -1, semantic: "base", itemIds: [1] },
            { slotIndex: 0, semantic: "consumed", itemIds: [3, 2] },
            { slotIndex: 1, semantic: "tool", itemIds: [11, 10] },
        ],
        expectedSections: [
            { slotIndex: -1, semantic: "base" },
            { slotIndex: 0, semantic: "consumed" },
            { slotIndex: 1, semantic: "tool" },
        ],
        getAvailableCandidates: (slotIndex, semantic) => inventory.get(`${slotIndex}:${semantic}`) ?? [],
        excludedIds: new Set(),
        allowProtectedItems: false,
        getId: item => item.id,
        isProtected: () => false,
    });

    assert.equal(result.ok, true);
    assert.deepEqual(result.sections.get("0:consumed").map(item => item.id), [3, 2]);
    assert.deepEqual(result.sections.get("1:tool").map(item => item.id), [11, 10]);
});

test("rejects malformed, duplicate, excluded, protected, and stale candidate IDs", () => {
    const { validateBulkCandidateOrder } = loadTypeScriptModule(
        new URL("../src/crafting/BulkCandidateOrder.ts", import.meta.url),
    );
    const base = {
        expectedSections: [{ slotIndex: 0, semantic: "consumed" }],
        getAvailableCandidates: () => [{ id: 1 }, { id: 2, protected: true }],
        excludedIds: new Set([1]),
        allowProtectedItems: false,
        getId: item => item.id,
        isProtected: item => item.protected === true,
    };

    for (const entries of [
        undefined,
        [],
        [{ slotIndex: 0, semantic: "consumed", itemIds: [1, 1] }],
        [{ slotIndex: 0, semantic: "consumed", itemIds: [1] }],
        [{ slotIndex: 0, semantic: "consumed", itemIds: [2] }],
        [{ slotIndex: 0, semantic: "consumed", itemIds: [99] }],
        [{ slotIndex: 0, semantic: "tool", itemIds: [] }],
    ]) {
        assert.equal(validateBulkCandidateOrder({ ...base, entries }).ok, false);
    }
    assert.equal(validateBulkCandidateOrder({
        ...base,
        entries: [{ slotIndex: 0, semantic: "consumed", itemIds: [] }],
        excludedIds: new Set([99]),
    }).ok, false);
});
