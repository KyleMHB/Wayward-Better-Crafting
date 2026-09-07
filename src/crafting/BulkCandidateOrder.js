define(["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getBulkCandidateSectionKey = getBulkCandidateSectionKey;
    exports.validateBulkCandidateOrder = validateBulkCandidateOrder;
    function getBulkCandidateSectionKey(slotIndex, semantic) {
        return `${slotIndex}:${semantic}`;
    }
    function validateBulkCandidateOrder(input) {
        const fail = (slotIndex, requestedItemIds, candidateItemIds) => ({
            ok: false,
            failure: { reason: "itemUnavailable", slotIndex, requestedItemIds, candidateItemIds },
        });
        if (!Array.isArray(input.entries))
            return fail();
        const expected = new Map(input.expectedSections.map(section => [
            getBulkCandidateSectionKey(section.slotIndex, section.semantic),
            section,
        ]));
        if (expected.size !== input.expectedSections.length || input.entries.length !== expected.size)
            return fail();
        const availableBySection = new Map();
        const availableIds = new Set();
        for (const [key, section] of expected) {
            const available = input.getAvailableCandidates(section.slotIndex, section.semantic);
            availableBySection.set(key, available);
            for (const item of available) {
                const id = input.getId(item);
                if (id !== undefined)
                    availableIds.add(id);
            }
        }
        for (const id of input.excludedIds) {
            if (!Number.isFinite(id) || !Number.isInteger(id) || !availableIds.has(id))
                return fail(undefined, [...input.excludedIds]);
        }
        const sections = new Map();
        for (const rawEntry of input.entries) {
            if (!isBulkCandidateOrderEntry(rawEntry))
                return fail();
            const key = getBulkCandidateSectionKey(rawEntry.slotIndex, rawEntry.semantic);
            const expectedSection = expected.get(key);
            if (!expectedSection || sections.has(key))
                return fail(rawEntry.slotIndex, rawEntry.itemIds);
            const requestedIds = rawEntry.itemIds;
            if (new Set(requestedIds).size !== requestedIds.length)
                return fail(rawEntry.slotIndex, requestedIds);
            const available = availableBySection.get(key) ?? [];
            const byId = new Map();
            for (const item of available) {
                const id = input.getId(item);
                if (id !== undefined && !byId.has(id))
                    byId.set(id, item);
            }
            const candidateIds = [...byId.keys()];
            const resolved = [];
            for (const id of requestedIds) {
                const item = byId.get(id);
                if (!item
                    || input.excludedIds.has(id)
                    || (!input.allowProtectedItems && input.isProtected(item))) {
                    return fail(rawEntry.slotIndex, requestedIds, candidateIds);
                }
                resolved.push(item);
            }
            sections.set(key, resolved);
        }
        for (const key of expected.keys()) {
            if (!sections.has(key))
                return fail();
        }
        return { ok: true, sections };
    }
    function isBulkCandidateOrderEntry(value) {
        if (typeof value !== "object" || value === null)
            return false;
        const entry = value;
        return Number.isInteger(entry.slotIndex)
            && (entry.semantic === "base" || entry.semantic === "consumed" || entry.semantic === "used" || entry.semantic === "tool")
            && Array.isArray(entry.itemIds)
            && entry.itemIds.every(id => typeof id === "number" && Number.isFinite(id) && Number.isInteger(id));
    }
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiQnVsa0NhbmRpZGF0ZU9yZGVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiQnVsa0NhbmRpZGF0ZU9yZGVyLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7OztJQXNCQSxnRUFFQztJQUVELGdFQThEQztJQWxFRCxTQUFnQiwwQkFBMEIsQ0FBQyxTQUFpQixFQUFFLFFBQStCO1FBQ3pGLE9BQU8sR0FBRyxTQUFTLElBQUksUUFBUSxFQUFFLENBQUM7SUFDdEMsQ0FBQztJQUVELFNBQWdCLDBCQUEwQixDQUN0QyxLQUE0QztRQUU1QyxNQUFNLElBQUksR0FBRyxDQUFDLFNBQWtCLEVBQUUsZ0JBQTJCLEVBQUUsZ0JBQTJCLEVBQXlDLEVBQUUsQ0FBQyxDQUFDO1lBQ25JLEVBQUUsRUFBRSxLQUFLO1lBQ1QsT0FBTyxFQUFFLEVBQUUsTUFBTSxFQUFFLGlCQUFpQixFQUFFLFNBQVMsRUFBRSxnQkFBZ0IsRUFBRSxnQkFBZ0IsRUFBRTtTQUN4RixDQUFDLENBQUM7UUFDSCxJQUFJLENBQUMsS0FBSyxDQUFDLE9BQU8sQ0FBQyxLQUFLLENBQUMsT0FBTyxDQUFDO1lBQUUsT0FBTyxJQUFJLEVBQUUsQ0FBQztRQUVqRCxNQUFNLFFBQVEsR0FBRyxJQUFJLEdBQUcsQ0FBQyxLQUFLLENBQUMsZ0JBQWdCLENBQUMsR0FBRyxDQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7WUFDM0QsMEJBQTBCLENBQUMsT0FBTyxDQUFDLFNBQVMsRUFBRSxPQUFPLENBQUMsUUFBUSxDQUFDO1lBQy9ELE9BQU87U0FDVixDQUFDLENBQUMsQ0FBQztRQUNKLElBQUksUUFBUSxDQUFDLElBQUksS0FBSyxLQUFLLENBQUMsZ0JBQWdCLENBQUMsTUFBTSxJQUFJLEtBQUssQ0FBQyxPQUFPLENBQUMsTUFBTSxLQUFLLFFBQVEsQ0FBQyxJQUFJO1lBQUUsT0FBTyxJQUFJLEVBQUUsQ0FBQztRQUU3RyxNQUFNLGtCQUFrQixHQUFHLElBQUksR0FBRyxFQUF3QixDQUFDO1FBQzNELE1BQU0sWUFBWSxHQUFHLElBQUksR0FBRyxFQUFVLENBQUM7UUFDdkMsS0FBSyxNQUFNLENBQUMsR0FBRyxFQUFFLE9BQU8sQ0FBQyxJQUFJLFFBQVEsRUFBRSxDQUFDO1lBQ3BDLE1BQU0sU0FBUyxHQUFHLEtBQUssQ0FBQyxzQkFBc0IsQ0FBQyxPQUFPLENBQUMsU0FBUyxFQUFFLE9BQU8sQ0FBQyxRQUFRLENBQUMsQ0FBQztZQUNwRixrQkFBa0IsQ0FBQyxHQUFHLENBQUMsR0FBRyxFQUFFLFNBQVMsQ0FBQyxDQUFDO1lBQ3ZDLEtBQUssTUFBTSxJQUFJLElBQUksU0FBUyxFQUFFLENBQUM7Z0JBQzNCLE1BQU0sRUFBRSxHQUFHLEtBQUssQ0FBQyxLQUFLLENBQUMsSUFBSSxDQUFDLENBQUM7Z0JBQzdCLElBQUksRUFBRSxLQUFLLFNBQVM7b0JBQUUsWUFBWSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsQ0FBQztZQUMvQyxDQUFDO1FBQ0wsQ0FBQztRQUNELEtBQUssTUFBTSxFQUFFLElBQUksS0FBSyxDQUFDLFdBQVcsRUFBRSxDQUFDO1lBQ2pDLElBQUksQ0FBQyxNQUFNLENBQUMsUUFBUSxDQUFDLEVBQUUsQ0FBQyxJQUFJLENBQUMsTUFBTSxDQUFDLFNBQVMsQ0FBQyxFQUFFLENBQUMsSUFBSSxDQUFDLFlBQVksQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDO2dCQUFFLE9BQU8sSUFBSSxDQUFDLFNBQVMsRUFBRSxDQUFDLEdBQUcsS0FBSyxDQUFDLFdBQVcsQ0FBQyxDQUFDLENBQUM7UUFDL0gsQ0FBQztRQUVELE1BQU0sUUFBUSxHQUFHLElBQUksR0FBRyxFQUFlLENBQUM7UUFDeEMsS0FBSyxNQUFNLFFBQVEsSUFBSSxLQUFLLENBQUMsT0FBTyxFQUFFLENBQUM7WUFDbkMsSUFBSSxDQUFDLHlCQUF5QixDQUFDLFFBQVEsQ0FBQztnQkFBRSxPQUFPLElBQUksRUFBRSxDQUFDO1lBQ3hELE1BQU0sR0FBRyxHQUFHLDBCQUEwQixDQUFDLFFBQVEsQ0FBQyxTQUFTLEVBQUUsUUFBUSxDQUFDLFFBQVEsQ0FBQyxDQUFDO1lBQzlFLE1BQU0sZUFBZSxHQUFHLFFBQVEsQ0FBQyxHQUFHLENBQUMsR0FBRyxDQUFDLENBQUM7WUFDMUMsSUFBSSxDQUFDLGVBQWUsSUFBSSxRQUFRLENBQUMsR0FBRyxDQUFDLEdBQUcsQ0FBQztnQkFBRSxPQUFPLElBQUksQ0FBQyxRQUFRLENBQUMsU0FBUyxFQUFFLFFBQVEsQ0FBQyxPQUFPLENBQUMsQ0FBQztZQUU3RixNQUFNLFlBQVksR0FBRyxRQUFRLENBQUMsT0FBTyxDQUFDO1lBQ3RDLElBQUksSUFBSSxHQUFHLENBQUMsWUFBWSxDQUFDLENBQUMsSUFBSSxLQUFLLFlBQVksQ0FBQyxNQUFNO2dCQUFFLE9BQU8sSUFBSSxDQUFDLFFBQVEsQ0FBQyxTQUFTLEVBQUUsWUFBWSxDQUFDLENBQUM7WUFDdEcsTUFBTSxTQUFTLEdBQUcsa0JBQWtCLENBQUMsR0FBRyxDQUFDLEdBQUcsQ0FBQyxJQUFJLEVBQUUsQ0FBQztZQUNwRCxNQUFNLElBQUksR0FBRyxJQUFJLEdBQUcsRUFBYSxDQUFDO1lBQ2xDLEtBQUssTUFBTSxJQUFJLElBQUksU0FBUyxFQUFFLENBQUM7Z0JBQzNCLE1BQU0sRUFBRSxHQUFHLEtBQUssQ0FBQyxLQUFLLENBQUMsSUFBSSxDQUFDLENBQUM7Z0JBQzdCLElBQUksRUFBRSxLQUFLLFNBQVMsSUFBSSxDQUFDLElBQUksQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDO29CQUFFLElBQUksQ0FBQyxHQUFHLENBQUMsRUFBRSxFQUFFLElBQUksQ0FBQyxDQUFDO1lBQzlELENBQUM7WUFDRCxNQUFNLFlBQVksR0FBRyxDQUFDLEdBQUcsSUFBSSxDQUFDLElBQUksRUFBRSxDQUFDLENBQUM7WUFDdEMsTUFBTSxRQUFRLEdBQVEsRUFBRSxDQUFDO1lBQ3pCLEtBQUssTUFBTSxFQUFFLElBQUksWUFBWSxFQUFFLENBQUM7Z0JBQzVCLE1BQU0sSUFBSSxHQUFHLElBQUksQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLENBQUM7Z0JBQzFCLElBQUksQ0FBQyxJQUFJO3VCQUNGLEtBQUssQ0FBQyxXQUFXLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQzt1QkFDekIsQ0FBQyxDQUFDLEtBQUssQ0FBQyxtQkFBbUIsSUFBSSxLQUFLLENBQUMsV0FBVyxDQUFDLElBQUksQ0FBQyxDQUFDLEVBQUUsQ0FBQztvQkFDN0QsT0FBTyxJQUFJLENBQUMsUUFBUSxDQUFDLFNBQVMsRUFBRSxZQUFZLEVBQUUsWUFBWSxDQUFDLENBQUM7Z0JBQ2hFLENBQUM7Z0JBQ0QsUUFBUSxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsQ0FBQztZQUN4QixDQUFDO1lBQ0QsUUFBUSxDQUFDLEdBQUcsQ0FBQyxHQUFHLEVBQUUsUUFBUSxDQUFDLENBQUM7UUFDaEMsQ0FBQztRQUVELEtBQUssTUFBTSxHQUFHLElBQUksUUFBUSxDQUFDLElBQUksRUFBRSxFQUFFLENBQUM7WUFDaEMsSUFBSSxDQUFDLFFBQVEsQ0FBQyxHQUFHLENBQUMsR0FBRyxDQUFDO2dCQUFFLE9BQU8sSUFBSSxFQUFFLENBQUM7UUFDMUMsQ0FBQztRQUNELE9BQU8sRUFBRSxFQUFFLEVBQUUsSUFBSSxFQUFFLFFBQVEsRUFBRSxDQUFDO0lBQ2xDLENBQUM7SUFFRCxTQUFTLHlCQUF5QixDQUFDLEtBQWM7UUFDN0MsSUFBSSxPQUFPLEtBQUssS0FBSyxRQUFRLElBQUksS0FBSyxLQUFLLElBQUk7WUFBRSxPQUFPLEtBQUssQ0FBQztRQUM5RCxNQUFNLEtBQUssR0FBRyxLQUEwQyxDQUFDO1FBQ3pELE9BQU8sTUFBTSxDQUFDLFNBQVMsQ0FBQyxLQUFLLENBQUMsU0FBUyxDQUFDO2VBQ2pDLENBQUMsS0FBSyxDQUFDLFFBQVEsS0FBSyxNQUFNLElBQUksS0FBSyxDQUFDLFFBQVEsS0FBSyxVQUFVLElBQUksS0FBSyxDQUFDLFFBQVEsS0FBSyxNQUFNLElBQUksS0FBSyxDQUFDLFFBQVEsS0FBSyxNQUFNLENBQUM7ZUFDdEgsS0FBSyxDQUFDLE9BQU8sQ0FBQyxLQUFLLENBQUMsT0FBTyxDQUFDO2VBQzVCLEtBQUssQ0FBQyxPQUFPLENBQUMsS0FBSyxDQUFDLEVBQUUsQ0FBQyxFQUFFLENBQUMsT0FBTyxFQUFFLEtBQUssUUFBUSxJQUFJLE1BQU0sQ0FBQyxRQUFRLENBQUMsRUFBRSxDQUFDLElBQUksTUFBTSxDQUFDLFNBQVMsQ0FBQyxFQUFFLENBQUMsQ0FBQyxDQUFDO0lBQzVHLENBQUMifQ==