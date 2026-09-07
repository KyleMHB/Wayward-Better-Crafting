import type { ISelectionFailureDetails } from "../multiplayer/BetterCraftingProtocol";
import {
    getConsumedSelectionCount,
    getUsedSelectionCount,
    isSplitConsumption,
    partitionSelectedItems,
} from "../craftingSelection";

export type BulkSelectionSemantic = "base" | "consumed" | "used" | "tool";

export interface IBulkRecipeComponent {
    requiredAmount: number;
    consumedAmount: number;
    itemTypeOrGroup?: number;
}

export interface IBulkRecipe {
    components: readonly IBulkRecipeComponent[];
}

export interface IBulkCalculationRecorder {
    recordCandidateLookup(candidateCount: number, cacheHit: boolean): void;
    recordRecursionNode(): void;
}

export interface IBulkIterationInput<T> {
    recipe: IBulkRecipe;
    baseCandidates?: readonly T[];
    candidates(slotIndex: number, semantic: Exclude<BulkSelectionSemantic, "base">): readonly T[];
    pinnedToolSelections: ReadonlyMap<number, readonly number[]>;
    pinnedUsedSelections: ReadonlyMap<number, readonly number[]>;
    excludedIds: ReadonlySet<number>;
    permanentlyConsumedIds: ReadonlySet<number>;
    allowProtectedItems: boolean;
    getId(item: T): number | undefined;
    isProtected(item: T): boolean;
    recorder?: IBulkCalculationRecorder;
}

export interface IBulkIterationSelection<T> {
    required: T[];
    consumed: T[];
    base: T | undefined;
    permanentlyConsumedIds: Set<number>;
    slotSelections: Map<number, T[]>;
}

export interface IBulkSelectionSuccess<T> {
    ok: true;
    value: IBulkIterationSelection<T>;
}

export interface IBulkSelectionFailure {
    ok: false;
    failure: ISelectionFailureDetails;
}

export type BulkSelectionResult<T> = IBulkSelectionSuccess<T> | IBulkSelectionFailure;

export interface IBulkPlanSuccess<T> {
    ok: true;
    iterations: IBulkIterationSelection<T>[];
    permanentlyConsumedIds: Set<number>;
}

export type BulkPlanResult<T> = IBulkPlanSuccess<T> | IBulkSelectionFailure;

export interface IBulkLimitOptions<T> {
    staminaMax: number;
    materialIterationCap: number;
    getDurabilityUses(item: T, slotIndex: number): number;
}

export interface IBulkLimits {
    max: number;
    staminaMax: number;
    materialMax: number;
    durabilityMax: number;
}

type CandidateCache<T> = Map<string, T[]>;

export class BulkSelectionPolicy {
    public resolveIteration<T>(input: IBulkIterationInput<T>): BulkSelectionResult<T> {
        return this.resolveIterationWithCache(input, new Map());
    }

    public plan<T>(input: IBulkIterationInput<T>, quantity: number): BulkPlanResult<T> {
        const iterations: IBulkIterationSelection<T>[] = [];
        const permanentlyConsumedIds = new Set(input.permanentlyConsumedIds);
        const cache: CandidateCache<T> = new Map();

        for (let index = 0; index < quantity; index++) {
            const result = this.resolveIterationWithCache({ ...input, permanentlyConsumedIds }, cache);
            if (!result.ok) return result;
            iterations.push(result.value);
            for (const id of result.value.permanentlyConsumedIds) permanentlyConsumedIds.add(id);
        }

        return { ok: true, iterations, permanentlyConsumedIds };
    }

    public calculateLimits<T>(input: IBulkIterationInput<T>, options: IBulkLimitOptions<T>): IBulkLimits {
        const permanentlyConsumedIds = new Set(input.permanentlyConsumedIds);
        const cache: CandidateCache<T> = new Map();
        let materialMax = 0;
        let durabilityMax = Number.MAX_SAFE_INTEGER;

        for (let index = 0; index < options.materialIterationCap; index++) {
            const result = this.resolveIterationWithCache({ ...input, permanentlyConsumedIds }, cache);
            if (!result.ok) break;
            if (index === 0) {
                for (let slotIndex = 0; slotIndex < input.recipe.components.length; slotIndex++) {
                    const component = input.recipe.components[slotIndex];
                    const reusable = (result.value.slotSelections.get(slotIndex) ?? [])
                        .slice(getConsumedSelectionCount(component.requiredAmount, component.consumedAmount));
                    for (const item of reusable) {
                        durabilityMax = Math.min(durabilityMax, options.getDurabilityUses(item, slotIndex));
                    }
                }
            }
            for (const id of result.value.permanentlyConsumedIds) permanentlyConsumedIds.add(id);
            materialMax++;
        }

        if (materialMax === 0) durabilityMax = 0;
        return {
            max: Math.max(0, Math.min(options.staminaMax, materialMax, durabilityMax)),
            staminaMax: options.staminaMax,
            materialMax,
            durabilityMax,
        };
    }

    private resolveIterationWithCache<T>(input: IBulkIterationInput<T>, cache: CandidateCache<T>): BulkSelectionResult<T> {
        const reservedIds = new Set(input.permanentlyConsumedIds);
        const newlyConsumedIds = new Set<number>();
        const slotSelections = new Map<number, T[]>();
        const preReservedUsedSelections = new Map<number, T[]>();
        const preReservedToolSelections = new Map<number, T[]>();

        const getCandidates = (slotIndex: number, semantic: BulkSelectionSemantic): T[] => {
            const key = `${slotIndex}:${semantic}`;
            const cached = cache.get(key);
            if (cached) {
                input.recorder?.recordCandidateLookup(cached.length, true);
                return cached;
            }
            const source = semantic === "base"
                ? input.baseCandidates ?? []
                : input.candidates(slotIndex, semantic);
            const seen = new Set<number>();
            const normalized: T[] = [];
            for (const item of source) {
                const id = input.getId(item);
                if (id === undefined || seen.has(id)) continue;
                seen.add(id);
                normalized.push(item);
            }
            cache.set(key, normalized);
            input.recorder?.recordCandidateLookup(normalized.length, false);
            return normalized;
        };

        const eligible = (items: readonly T[]): T[] => items.filter(item => {
            const id = input.getId(item);
            return id !== undefined
                && !input.excludedIds.has(id)
                && !reservedIds.has(id)
                && (input.allowProtectedItems || !input.isProtected(item));
        });

        const failure = (
            reason: ISelectionFailureDetails["reason"],
            slotIndex: number,
            requestedItemIds: readonly number[] = [],
            candidateItemIds: readonly number[] = [],
        ): IBulkSelectionFailure => ({
            ok: false,
            failure: {
                reason,
                slotIndex,
                itemTypeOrGroup: slotIndex >= 0 ? input.recipe.components[slotIndex]?.itemTypeOrGroup : undefined,
                requestedItemIds: [...requestedItemIds],
                candidateItemIds: [...candidateItemIds],
            },
        });

        const reservePinned = (
            slotIndex: number,
            semantic: "used" | "tool",
            pinnedIds: readonly number[],
            requiredCount: number,
        ): { ok: true; value: T[] } | IBulkSelectionFailure => {
            const candidates = eligible(getCandidates(slotIndex, semantic));
            const candidateMap = new Map<number, T>();
            for (const candidate of candidates) {
                const id = input.getId(candidate)!;
                if (!candidateMap.has(id)) candidateMap.set(id, candidate);
            }
            const selected: T[] = [];
            for (const id of pinnedIds) {
                const candidate = candidateMap.get(id);
                if (!candidate || reservedIds.has(id)) {
                    return failure("pinnedToolUnavailable", slotIndex, pinnedIds, candidates.map(item => input.getId(item)!));
                }
                reservedIds.add(id);
                selected.push(candidate);
                if (selected.length >= requiredCount) break;
            }
            if (selected.length < requiredCount) {
                return failure("pinnedToolUnavailable", slotIndex, pinnedIds, candidates.map(item => input.getId(item)!));
            }
            return { ok: true, value: selected };
        };

        for (let slotIndex = 0; slotIndex < input.recipe.components.length; slotIndex++) {
            const component = input.recipe.components[slotIndex];
            if (isSplitConsumption(component.requiredAmount, component.consumedAmount)) {
                const pinnedIds = input.pinnedUsedSelections.get(slotIndex) ?? [];
                if (pinnedIds.length === 0) continue;
                const selected = reservePinned(slotIndex, "used", pinnedIds, getUsedSelectionCount(component.requiredAmount, component.consumedAmount));
                if (!selected.ok) return selected;
                preReservedUsedSelections.set(slotIndex, selected.value);
                continue;
            }
            if (component.consumedAmount > 0) continue;
            const pinnedIds = input.pinnedToolSelections.get(slotIndex) ?? [];
            if (pinnedIds.length === 0) continue;
            const selected = reservePinned(slotIndex, "tool", pinnedIds, component.requiredAmount);
            if (!selected.ok) return selected;
            preReservedToolSelections.set(slotIndex, selected.value);
        }

        let base: T | undefined;
        if (input.baseCandidates !== undefined) {
            const candidates = eligible(getCandidates(-1, "base"));
            if (candidates.length === 0) return failure("baseUnavailable", -1);
            base = candidates[0];
            const id = input.getId(base)!;
            reservedIds.add(id);
            newlyConsumedIds.add(id);
        }

        for (let slotIndex = 0; slotIndex < input.recipe.components.length; slotIndex++) {
            const component = input.recipe.components[slotIndex];
            if (isSplitConsumption(component.requiredAmount, component.consumedAmount)) {
                const consumedCount = getConsumedSelectionCount(component.requiredAmount, component.consumedAmount);
                const usedCount = getUsedSelectionCount(component.requiredAmount, component.consumedAmount);
                const used = preReservedUsedSelections.get(slotIndex) ?? [];
                if (used.length < usedCount) {
                    const requested = input.pinnedUsedSelections.get(slotIndex) ?? [];
                    return failure("pinnedToolUnavailable", slotIndex, requested, getCandidates(slotIndex, "used").map(item => input.getId(item)!).filter(id => id !== undefined));
                }
                const candidates = eligible(getCandidates(slotIndex, "consumed"));
                if (candidates.length < consumedCount) return failure("itemUnavailable", slotIndex);
                const picked = candidates.slice(0, consumedCount);
                for (const item of picked) {
                    const id = input.getId(item)!;
                    reservedIds.add(id);
                    newlyConsumedIds.add(id);
                }
                slotSelections.set(slotIndex, [...picked, ...used]);
                continue;
            }
            if (component.consumedAmount <= 0) continue;
            const candidates = eligible(getCandidates(slotIndex, "consumed"));
            if (candidates.length < component.requiredAmount) return failure("itemUnavailable", slotIndex);
            const picked = candidates.slice(0, component.requiredAmount);
            const partitioned = partitionSelectedItems(picked, component.requiredAmount, component.consumedAmount);
            const consumedIds = new Set(partitioned.consumed.map(item => input.getId(item)!));
            for (const item of partitioned.required) {
                const id = input.getId(item)!;
                reservedIds.add(id);
                if (consumedIds.has(id)) newlyConsumedIds.add(id);
            }
            slotSelections.set(slotIndex, partitioned.required);
        }

        const toolSlots = input.recipe.components
            .map((component, index) => component.consumedAmount <= 0 ? index : -1)
            .filter(index => index >= 0);

        const resolveToolSlots = (position: number): boolean => {
            input.recorder?.recordRecursionNode();
            if (position >= toolSlots.length) return true;
            const slotIndex = toolSlots[position];
            const component = input.recipe.components[slotIndex];
            const preReserved = preReservedToolSelections.get(slotIndex);
            if (preReserved) {
                slotSelections.set(slotIndex, [...preReserved]);
                return resolveToolSlots(position + 1);
            }

            const candidates = eligible(getCandidates(slotIndex, "tool"));
            const pick = (startIndex: number, picked: T[]): boolean => {
                input.recorder?.recordRecursionNode();
                if (picked.length >= component.requiredAmount) {
                    slotSelections.set(slotIndex, [...picked]);
                    if (resolveToolSlots(position + 1)) return true;
                    slotSelections.delete(slotIndex);
                    return false;
                }
                const remaining = component.requiredAmount - picked.length;
                for (let index = startIndex; index <= candidates.length - remaining; index++) {
                    const candidate = candidates[index];
                    const id = input.getId(candidate)!;
                    if (reservedIds.has(id)) continue;
                    reservedIds.add(id);
                    picked.push(candidate);
                    if (pick(index + 1, picked)) return true;
                    picked.pop();
                    reservedIds.delete(id);
                }
                return false;
            };
            return pick(0, []);
        };

        if (!resolveToolSlots(0)) return failure("itemUnavailable", toolSlots.find(slot => !slotSelections.has(slot)) ?? -1);

        const required: T[] = [];
        const consumed: T[] = [];
        for (let slotIndex = 0; slotIndex < input.recipe.components.length; slotIndex++) {
            const component = input.recipe.components[slotIndex];
            const partitioned = partitionSelectedItems(slotSelections.get(slotIndex) ?? [], component.requiredAmount, component.consumedAmount);
            required.push(...partitioned.required);
            consumed.push(...partitioned.consumed);
        }

        return {
            ok: true,
            value: { required, consumed, base, permanentlyConsumedIds: newlyConsumedIds, slotSelections },
        };
    }
}
