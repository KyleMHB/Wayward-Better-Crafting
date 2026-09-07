import assert from "node:assert/strict";
import test from "node:test";
import { loadTypeScriptModule } from "./load-typescript-module.mjs";

const {
    BULK_CALCULATION_P95_INVESTIGATION_MS,
    BulkCalculationRecorder,
    countNormalizedCandidates,
    percentile95,
} = loadTypeScriptModule(new URL("../src/crafting/BulkCalculationMetrics.ts", import.meta.url));

function createFixture(size) {
    return Array.from({ length: size }, (_, index) => ({
        id: index + 1,
        typeIds: index % 5 === 0 ? [1, 2, 3] : index % 2 === 0 ? [1, 2] : [2],
        reusable: index % 7 === 0,
    }));
}

for (const size of [100, 500, 2_000]) {
    test(`normalized bulk fixture records overlapping candidates for ${size} items`, () => {
        const inventory = createFixture(size);
        const count = countNormalizedCandidates(inventory, { slotTypeIds: [1, 2, 3] });
        assert.ok(count > size);
        assert.ok(inventory.some(item => item.reusable));
    });
}

test("bulk calculation recorder reports timing, recursion, and cache hit rate", () => {
    let now = 10;
    const recorder = new BulkCalculationRecorder(() => now);
    recorder.recordCandidateLookup(20, false);
    recorder.recordCandidateLookup(20, true);
    recorder.recordRecursionNode();
    now = 22;
    assert.deepEqual(recorder.finish(100), {
        elapsedMs: 12,
        inventorySize: 100,
        candidateCount: 40,
        recursionNodes: 1,
        cacheHits: 1,
        cacheMisses: 1,
        cacheHitRate: 0.5,
    });
    assert.equal(percentile95([10, 20, 30, 40, 50]), 50);
    assert.equal(BULK_CALCULATION_P95_INVESTIGATION_MS, 50);
});
