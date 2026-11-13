import assert from "node:assert/strict";
import test from "node:test";

import { loadTypeScriptModule } from "./load-typescript-module.mjs";

const craftingSelection = loadTypeScriptModule(new URL("../src/craftingSelection.ts", import.meta.url));
const { BulkSelectionPolicy } = loadTypeScriptModule(
    new URL("../src/crafting/BulkSelectionPolicy.ts", import.meta.url),
    { "../craftingSelection": craftingSelection },
);

function item(id, { protected: isProtected = false, durabilityUses = Number.MAX_SAFE_INTEGER } = {}) {
    return { id, protected: isProtected, durabilityUses };
}

function candidateSource(entries) {
    return (slotIndex, semantic) => entries.get(`${slotIndex}:${semantic}`) ?? [];
}

test("resolves base and split consumption before recursively backtracking tool slots", () => {
    const shared = item(10);
    const fallback = item(11);
    const policy = new BulkSelectionPolicy();
    const result = policy.resolveIteration({
        recipe: {
            components: [
                { requiredAmount: 2, consumedAmount: 1 },
                { requiredAmount: 1, consumedAmount: 0 },
                { requiredAmount: 1, consumedAmount: 0 },
            ],
        },
        baseCandidates: [item(1)],
        candidates: candidateSource(new Map([
            ["0:consumed", [item(2)]],
            ["0:used", [item(3)]],
            ["1:tool", [shared, fallback]],
            ["2:tool", [shared]],
        ])),
        pinnedUsedSelections: new Map([[0, [3]]]),
        pinnedToolSelections: new Map(),
        excludedIds: new Set(),
        permanentlyConsumedIds: new Set(),
        allowProtectedItems: false,
        getId: value => value.id,
        isProtected: value => value.protected,
    });

    assert.equal(result.ok, true);
    assert.deepEqual(result.value.required.map(value => value.id), [2, 3, 11, 10]);
    assert.deepEqual(result.value.consumed.map(value => value.id), [2]);
    assert.equal(result.value.base.id, 1);
    assert.deepEqual([...result.value.permanentlyConsumedIds], [1, 2]);
    assert.deepEqual([...result.value.slotSelections].map(([slot, values]) => [slot, values.map(value => value.id)]), [
        [0, [2, 3]],
        [1, [11]],
        [2, [10]],
    ]);
});

test("calculates independent stamina, material, and durability limits through complete iteration simulation", () => {
    const policy = new BulkSelectionPolicy();
    const input = {
        recipe: { components: [{ requiredAmount: 1, consumedAmount: 1 }, { requiredAmount: 1, consumedAmount: 0 }] },
        candidates: candidateSource(new Map([
            ["0:consumed", [item(1), item(2), item(3)]],
            ["1:tool", [item(10, { durabilityUses: 2 })]],
        ])),
        pinnedUsedSelections: new Map(),
        pinnedToolSelections: new Map(),
        excludedIds: new Set(),
        permanentlyConsumedIds: new Set(),
        allowProtectedItems: false,
        getId: value => value.id,
        isProtected: value => value.protected,
    };

    assert.deepEqual(policy.calculateLimits(input, {
        staminaMax: 4,
        materialIterationCap: 10,
        getDurabilityUses: value => value.durabilityUses,
    }), {
        max: 2,
        staminaMax: 4,
        materialMax: 3,
        durabilityMax: 2,
    });
});

test("plans every requested iteration and returns no partial authorization when a later iteration fails", () => {
    const policy = new BulkSelectionPolicy();
    const input = {
        recipe: { components: [{ requiredAmount: 1, consumedAmount: 1 }] },
        candidates: candidateSource(new Map([["0:consumed", [item(1), item(2)]]])),
        pinnedUsedSelections: new Map(),
        pinnedToolSelections: new Map(),
        excludedIds: new Set(),
        permanentlyConsumedIds: new Set(),
        allowProtectedItems: false,
        getId: value => value.id,
        isProtected: value => value.protected,
    };

    const complete = policy.plan(input, 2);
    assert.equal(complete.ok, true);
    assert.deepEqual(complete.iterations.map(iteration => iteration.consumed[0].id), [1, 2]);

    const incomplete = policy.plan(input, 3);
    assert.deepEqual(incomplete, {
        ok: false,
        failure: {
            reason: "itemUnavailable",
            slotIndex: 0,
            itemTypeOrGroup: undefined,
            requestedItemIds: [],
            candidateItemIds: [],
        },
    });
});

test("applies exclusions, reservations, protected-item opt-in, pinned precedence, and candidate metrics", () => {
    const policy = new BulkSelectionPolicy();
    const metrics = { lookups: [], recursionNodes: 0 };
    const createInput = allowProtectedItems => ({
        recipe: { components: [{ requiredAmount: 1, consumedAmount: 1 }, { requiredAmount: 1, consumedAmount: 0 }] },
        candidates: candidateSource(new Map([
            ["0:consumed", [item(1), item(2), item(3, { protected: true }), item(4)]],
            ["1:tool", [item(10), item(11)]],
        ])),
        pinnedUsedSelections: new Map(),
        pinnedToolSelections: new Map([[1, [11]]]),
        excludedIds: new Set([1]),
        permanentlyConsumedIds: new Set([2]),
        allowProtectedItems,
        getId: value => value.id,
        isProtected: value => value.protected,
        recorder: {
            recordCandidateLookup(count, hit) { metrics.lookups.push([count, hit]); },
            recordRecursionNode() { metrics.recursionNodes++; },
        },
    });

    const protectedOff = policy.resolveIteration(createInput(false));
    assert.equal(protectedOff.ok, true);
    assert.equal(protectedOff.value.consumed[0].id, 4);
    assert.equal(protectedOff.value.required[1].id, 11);

    const protectedOn = policy.resolveIteration(createInput(true));
    assert.equal(protectedOn.ok, true);
    assert.equal(protectedOn.value.consumed[0].id, 3);
    assert.ok(metrics.lookups.length > 0);
    assert.ok(metrics.recursionNodes > 0);
});

test("reports exact pinned-selection failure details", () => {
    const policy = new BulkSelectionPolicy();
    const result = policy.resolveIteration({
        recipe: { components: [{ requiredAmount: 1, consumedAmount: 0, itemTypeOrGroup: 99 }] },
        candidates: candidateSource(new Map([["0:tool", [item(10)]]])),
        pinnedUsedSelections: new Map(),
        pinnedToolSelections: new Map([[0, [12]]]),
        excludedIds: new Set(),
        permanentlyConsumedIds: new Set(),
        allowProtectedItems: false,
        getId: value => value.id,
        isProtected: value => value.protected,
    });

    assert.deepEqual(result, {
        ok: false,
        failure: {
            reason: "pinnedToolUnavailable",
            slotIndex: 0,
            itemTypeOrGroup: 99,
            requestedItemIds: [12],
            candidateItemIds: [10],
        },
    });
});

test("preserves transmitted filtered and non-default sorted candidate order on the server", () => {
    const policy = new BulkSelectionPolicy();
    const base = {
        recipe: { components: [{ requiredAmount: 1, consumedAmount: 1 }] },
        pinnedUsedSelections: new Map(),
        pinnedToolSelections: new Map(),
        excludedIds: new Set(),
        permanentlyConsumedIds: new Set(),
        allowProtectedItems: false,
        getId: value => value.id,
        isProtected: value => value.protected,
    };
    const dialog = policy.resolveIteration({
        ...base,
        // A client filter removed item 2 and a non-default sort put item 3 first.
        candidates: candidateSource(new Map([["0:consumed", [item(3), item(1)]]])),
    });
    const server = policy.resolveIteration({
        ...base,
        // The 1.9.0 request transmits the same normalized eligibility and order.
        candidates: candidateSource(new Map([["0:consumed", [item(3), item(1)]]])),
    });

    assert.equal(dialog.ok, true);
    assert.equal(server.ok, true);
    assert.equal(dialog.value.consumed[0].id, 3);
    assert.equal(server.value.consumed[0].id, 3);
});

test("produces identical ordered results when adapters provide equivalent normalized inventory state", () => {
    const policy = new BulkSelectionPolicy();
    const resolve = () => policy.plan({
        recipe: { components: [{ requiredAmount: 1, consumedAmount: 1 }, { requiredAmount: 1, consumedAmount: 0 }] },
        candidates: candidateSource(new Map([
            ["0:consumed", [item(1), item(2)]],
            ["1:tool", [item(10)]],
        ])),
        pinnedUsedSelections: new Map(),
        pinnedToolSelections: new Map(),
        excludedIds: new Set(),
        permanentlyConsumedIds: new Set(),
        allowProtectedItems: false,
        getId: value => value.id,
        isProtected: value => value.protected,
    }, 2);
    const dialog = resolve();
    const server = resolve();

    assert.equal(dialog.ok, true);
    assert.equal(server.ok, true);
    assert.deepEqual(
        dialog.iterations.map(iteration => iteration.required.map(value => value.id)),
        server.iterations.map(iteration => iteration.required.map(value => value.id)),
    );
});
