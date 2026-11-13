define(["require", "exports", "../craftingSelection"], function (require, exports, craftingSelection_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.BulkSelectionPolicy = void 0;
    class BulkSelectionPolicy {
        resolveIteration(input) {
            return this.resolveIterationWithCache(input, new Map());
        }
        plan(input, quantity) {
            const iterations = [];
            const permanentlyConsumedIds = new Set(input.permanentlyConsumedIds);
            const cache = new Map();
            for (let index = 0; index < quantity; index++) {
                const result = this.resolveIterationWithCache({ ...input, permanentlyConsumedIds }, cache);
                if (!result.ok)
                    return result;
                iterations.push(result.value);
                for (const id of result.value.permanentlyConsumedIds)
                    permanentlyConsumedIds.add(id);
            }
            return { ok: true, iterations, permanentlyConsumedIds };
        }
        calculateLimits(input, options) {
            const permanentlyConsumedIds = new Set(input.permanentlyConsumedIds);
            const cache = new Map();
            let materialMax = 0;
            let durabilityMax = Number.MAX_SAFE_INTEGER;
            for (let index = 0; index < options.materialIterationCap; index++) {
                const result = this.resolveIterationWithCache({ ...input, permanentlyConsumedIds }, cache);
                if (!result.ok)
                    break;
                if (index === 0) {
                    for (let slotIndex = 0; slotIndex < input.recipe.components.length; slotIndex++) {
                        const component = input.recipe.components[slotIndex];
                        const reusable = (result.value.slotSelections.get(slotIndex) ?? [])
                            .slice((0, craftingSelection_1.getConsumedSelectionCount)(component.requiredAmount, component.consumedAmount));
                        for (const item of reusable) {
                            durabilityMax = Math.min(durabilityMax, options.getDurabilityUses(item, slotIndex));
                        }
                    }
                }
                for (const id of result.value.permanentlyConsumedIds)
                    permanentlyConsumedIds.add(id);
                materialMax++;
            }
            if (materialMax === 0)
                durabilityMax = 0;
            return {
                max: Math.max(0, Math.min(options.staminaMax, materialMax, durabilityMax)),
                staminaMax: options.staminaMax,
                materialMax,
                durabilityMax,
            };
        }
        resolveIterationWithCache(input, cache) {
            const reservedIds = new Set(input.permanentlyConsumedIds);
            const newlyConsumedIds = new Set();
            const slotSelections = new Map();
            const preReservedUsedSelections = new Map();
            const preReservedToolSelections = new Map();
            const getCandidates = (slotIndex, semantic) => {
                const key = `${slotIndex}:${semantic}`;
                const cached = cache.get(key);
                if (cached) {
                    input.recorder?.recordCandidateLookup(cached.length, true);
                    return cached;
                }
                const source = semantic === "base"
                    ? input.baseCandidates ?? []
                    : input.candidates(slotIndex, semantic);
                const seen = new Set();
                const normalized = [];
                for (const item of source) {
                    const id = input.getId(item);
                    if (id === undefined || seen.has(id))
                        continue;
                    seen.add(id);
                    normalized.push(item);
                }
                cache.set(key, normalized);
                input.recorder?.recordCandidateLookup(normalized.length, false);
                return normalized;
            };
            const eligible = (items) => items.filter(item => {
                const id = input.getId(item);
                return id !== undefined
                    && !input.excludedIds.has(id)
                    && !reservedIds.has(id)
                    && (input.allowProtectedItems || !input.isProtected(item));
            });
            const failure = (reason, slotIndex, requestedItemIds = [], candidateItemIds = []) => ({
                ok: false,
                failure: {
                    reason,
                    slotIndex,
                    itemTypeOrGroup: slotIndex >= 0 ? input.recipe.components[slotIndex]?.itemTypeOrGroup : undefined,
                    requestedItemIds: [...requestedItemIds],
                    candidateItemIds: [...candidateItemIds],
                },
            });
            const reservePinned = (slotIndex, semantic, pinnedIds, requiredCount) => {
                const candidates = eligible(getCandidates(slotIndex, semantic));
                const candidateMap = new Map();
                for (const candidate of candidates) {
                    const id = input.getId(candidate);
                    if (!candidateMap.has(id))
                        candidateMap.set(id, candidate);
                }
                const selected = [];
                for (const id of pinnedIds) {
                    const candidate = candidateMap.get(id);
                    if (!candidate || reservedIds.has(id)) {
                        return failure("pinnedToolUnavailable", slotIndex, pinnedIds, candidates.map(item => input.getId(item)));
                    }
                    reservedIds.add(id);
                    selected.push(candidate);
                    if (selected.length >= requiredCount)
                        break;
                }
                if (selected.length < requiredCount) {
                    return failure("pinnedToolUnavailable", slotIndex, pinnedIds, candidates.map(item => input.getId(item)));
                }
                return { ok: true, value: selected };
            };
            for (let slotIndex = 0; slotIndex < input.recipe.components.length; slotIndex++) {
                const component = input.recipe.components[slotIndex];
                if ((0, craftingSelection_1.isSplitConsumption)(component.requiredAmount, component.consumedAmount)) {
                    const pinnedIds = input.pinnedUsedSelections.get(slotIndex) ?? [];
                    if (pinnedIds.length === 0)
                        continue;
                    const selected = reservePinned(slotIndex, "used", pinnedIds, (0, craftingSelection_1.getUsedSelectionCount)(component.requiredAmount, component.consumedAmount));
                    if (!selected.ok)
                        return selected;
                    preReservedUsedSelections.set(slotIndex, selected.value);
                    continue;
                }
                if (component.consumedAmount > 0)
                    continue;
                const pinnedIds = input.pinnedToolSelections.get(slotIndex) ?? [];
                if (pinnedIds.length === 0)
                    continue;
                const selected = reservePinned(slotIndex, "tool", pinnedIds, component.requiredAmount);
                if (!selected.ok)
                    return selected;
                preReservedToolSelections.set(slotIndex, selected.value);
            }
            let base;
            if (input.baseCandidates !== undefined) {
                const candidates = eligible(getCandidates(-1, "base"));
                if (candidates.length === 0)
                    return failure("baseUnavailable", -1);
                base = candidates[0];
                const id = input.getId(base);
                reservedIds.add(id);
                newlyConsumedIds.add(id);
            }
            for (let slotIndex = 0; slotIndex < input.recipe.components.length; slotIndex++) {
                const component = input.recipe.components[slotIndex];
                if ((0, craftingSelection_1.isSplitConsumption)(component.requiredAmount, component.consumedAmount)) {
                    const consumedCount = (0, craftingSelection_1.getConsumedSelectionCount)(component.requiredAmount, component.consumedAmount);
                    const usedCount = (0, craftingSelection_1.getUsedSelectionCount)(component.requiredAmount, component.consumedAmount);
                    const used = preReservedUsedSelections.get(slotIndex) ?? [];
                    if (used.length < usedCount) {
                        const requested = input.pinnedUsedSelections.get(slotIndex) ?? [];
                        return failure("pinnedToolUnavailable", slotIndex, requested, getCandidates(slotIndex, "used").map(item => input.getId(item)).filter(id => id !== undefined));
                    }
                    const candidates = eligible(getCandidates(slotIndex, "consumed"));
                    if (candidates.length < consumedCount)
                        return failure("itemUnavailable", slotIndex);
                    const picked = candidates.slice(0, consumedCount);
                    for (const item of picked) {
                        const id = input.getId(item);
                        reservedIds.add(id);
                        newlyConsumedIds.add(id);
                    }
                    slotSelections.set(slotIndex, [...picked, ...used]);
                    continue;
                }
                if (component.consumedAmount <= 0)
                    continue;
                const candidates = eligible(getCandidates(slotIndex, "consumed"));
                if (candidates.length < component.requiredAmount)
                    return failure("itemUnavailable", slotIndex);
                const picked = candidates.slice(0, component.requiredAmount);
                const partitioned = (0, craftingSelection_1.partitionSelectedItems)(picked, component.requiredAmount, component.consumedAmount);
                const consumedIds = new Set(partitioned.consumed.map(item => input.getId(item)));
                for (const item of partitioned.required) {
                    const id = input.getId(item);
                    reservedIds.add(id);
                    if (consumedIds.has(id))
                        newlyConsumedIds.add(id);
                }
                slotSelections.set(slotIndex, partitioned.required);
            }
            const toolSlots = input.recipe.components
                .map((component, index) => component.consumedAmount <= 0 ? index : -1)
                .filter(index => index >= 0);
            const resolveToolSlots = (position) => {
                input.recorder?.recordRecursionNode();
                if (position >= toolSlots.length)
                    return true;
                const slotIndex = toolSlots[position];
                const component = input.recipe.components[slotIndex];
                const preReserved = preReservedToolSelections.get(slotIndex);
                if (preReserved) {
                    slotSelections.set(slotIndex, [...preReserved]);
                    return resolveToolSlots(position + 1);
                }
                const candidates = eligible(getCandidates(slotIndex, "tool"));
                const pick = (startIndex, picked) => {
                    input.recorder?.recordRecursionNode();
                    if (picked.length >= component.requiredAmount) {
                        slotSelections.set(slotIndex, [...picked]);
                        if (resolveToolSlots(position + 1))
                            return true;
                        slotSelections.delete(slotIndex);
                        return false;
                    }
                    const remaining = component.requiredAmount - picked.length;
                    for (let index = startIndex; index <= candidates.length - remaining; index++) {
                        const candidate = candidates[index];
                        const id = input.getId(candidate);
                        if (reservedIds.has(id))
                            continue;
                        reservedIds.add(id);
                        picked.push(candidate);
                        if (pick(index + 1, picked))
                            return true;
                        picked.pop();
                        reservedIds.delete(id);
                    }
                    return false;
                };
                return pick(0, []);
            };
            if (!resolveToolSlots(0))
                return failure("itemUnavailable", toolSlots.find(slot => !slotSelections.has(slot)) ?? -1);
            const required = [];
            const consumed = [];
            for (let slotIndex = 0; slotIndex < input.recipe.components.length; slotIndex++) {
                const component = input.recipe.components[slotIndex];
                const partitioned = (0, craftingSelection_1.partitionSelectedItems)(slotSelections.get(slotIndex) ?? [], component.requiredAmount, component.consumedAmount);
                required.push(...partitioned.required);
                consumed.push(...partitioned.consumed);
            }
            return {
                ok: true,
                value: { required, consumed, base, permanentlyConsumedIds: newlyConsumedIds, slotSelections },
            };
        }
    }
    exports.BulkSelectionPolicy = BulkSelectionPolicy;
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiQnVsa1NlbGVjdGlvblBvbGljeS5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIkJ1bGtTZWxlY3Rpb25Qb2xpY3kudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7OztJQWtGQSxNQUFhLG1CQUFtQjtRQUNyQixnQkFBZ0IsQ0FBSSxLQUE2QjtZQUNwRCxPQUFPLElBQUksQ0FBQyx5QkFBeUIsQ0FBQyxLQUFLLEVBQUUsSUFBSSxHQUFHLEVBQUUsQ0FBQyxDQUFDO1FBQzVELENBQUM7UUFFTSxJQUFJLENBQUksS0FBNkIsRUFBRSxRQUFnQjtZQUMxRCxNQUFNLFVBQVUsR0FBaUMsRUFBRSxDQUFDO1lBQ3BELE1BQU0sc0JBQXNCLEdBQUcsSUFBSSxHQUFHLENBQUMsS0FBSyxDQUFDLHNCQUFzQixDQUFDLENBQUM7WUFDckUsTUFBTSxLQUFLLEdBQXNCLElBQUksR0FBRyxFQUFFLENBQUM7WUFFM0MsS0FBSyxJQUFJLEtBQUssR0FBRyxDQUFDLEVBQUUsS0FBSyxHQUFHLFFBQVEsRUFBRSxLQUFLLEVBQUUsRUFBRSxDQUFDO2dCQUM1QyxNQUFNLE1BQU0sR0FBRyxJQUFJLENBQUMseUJBQXlCLENBQUMsRUFBRSxHQUFHLEtBQUssRUFBRSxzQkFBc0IsRUFBRSxFQUFFLEtBQUssQ0FBQyxDQUFDO2dCQUMzRixJQUFJLENBQUMsTUFBTSxDQUFDLEVBQUU7b0JBQUUsT0FBTyxNQUFNLENBQUM7Z0JBQzlCLFVBQVUsQ0FBQyxJQUFJLENBQUMsTUFBTSxDQUFDLEtBQUssQ0FBQyxDQUFDO2dCQUM5QixLQUFLLE1BQU0sRUFBRSxJQUFJLE1BQU0sQ0FBQyxLQUFLLENBQUMsc0JBQXNCO29CQUFFLHNCQUFzQixDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsQ0FBQztZQUN6RixDQUFDO1lBRUQsT0FBTyxFQUFFLEVBQUUsRUFBRSxJQUFJLEVBQUUsVUFBVSxFQUFFLHNCQUFzQixFQUFFLENBQUM7UUFDNUQsQ0FBQztRQUVNLGVBQWUsQ0FBSSxLQUE2QixFQUFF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