import type { IBulkCandidateOrderEntry, ISelectionFailureDetails } from "../multiplayer/BetterCraftingProtocol";
import type { BulkSelectionSemantic } from "./BulkSelectionPolicy";

export interface IBulkCandidateSection {
    slotIndex: number;
    semantic: BulkSelectionSemantic;
}

export interface IBulkCandidateOrderValidationInput<T> {
    entries: unknown;
    expectedSections: readonly IBulkCandidateSection[];
    getAvailableCandidates(slotIndex: number, semantic: BulkSelectionSemantic): readonly T[];
    excludedIds: ReadonlySet<number>;
    allowProtectedItems: boolean;
    getId(item: T): number | undefined;
    isProtected(item: T): boolean;
}

export type BulkCandidateOrderValidationResult<T> =
    | { ok: true; sections: Map<string, T[]> }
    | { ok: false; failure: ISelectionFailureDetails };

export function getBulkCandidateSectionKey(slotIndex: number, semantic: BulkSelectionSemantic): string {
    return `${slotIndex}:${semantic}`;
}

export function validateBulkCandidateOrder<T>(
    input: IBulkCandidateOrderValidationInput<T>,
): BulkCandidateOrderValidationResult<T> {
    const fail = (slotIndex?: number, requestedItemIds?: number[], candidateItemIds?: number[]): BulkCandidateOrderValidationResult<T> => ({
        ok: false,
        failure: { reason: "itemUnavailable", slotIndex, requestedItemIds, candidateItemIds },
    });
    if (!Array.isArray(input.entries)) return fail();

    const expected = new Map(input.expectedSections.map(section => [
        getBulkCandidateSectionKey(section.slotIndex, section.semantic),
        section,
    ]));
    if (expected.size !== input.expectedSections.length || input.entries.length !== expected.size) return fail();

    const availableBySection = new Map<string, readonly T[]>();
    const availableIds = new Set<number>();
    for (const [key, section] of expected) {
        const available = input.getAvailableCandidates(section.slotIndex, section.semantic);
        availableBySection.set(key, available);
        for (const item of available) {
            const id = input.getId(item);
            if (id !== undefined) availableIds.add(id);
        }
    }
    for (const id of input.excludedIds) {
        if (!Number.isFinite(id) || !Number.isInteger(id) || !availableIds.has(id)) return fail(undefined, [...input.excludedIds]);
    }

    const sections = new Map<string, T[]>();
    for (const rawEntry of input.entries) {
        if (!isBulkCandidateOrderEntry(rawEntry)) return fail();
        const key = getBulkCandidateSectionKey(rawEntry.slotIndex, rawEntry.semantic);
        const expectedSection = expected.get(key);
        if (!expectedSection || sections.has(key)) return fail(rawEntry.slotIndex, rawEntry.itemIds);

        const requestedIds = rawEntry.itemIds;
        if (new Set(requestedIds).size !== requestedIds.length) return fail(rawEntry.slotIndex, requestedIds);
        const available = availableBySection.get(key) ?? [];
        const byId = new Map<number, T>();
        for (const item of available) {
            const id = input.getId(item);
            if (id !== undefined && !byId.has(id)) byId.set(id, item);
        }
        const candidateIds = [...byId.keys()];
        const resolved: T[] = [];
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
        if (!sections.has(key)) return fail();
    }
    return { ok: true, sections };
}

function isBulkCandidateOrderEntry(value: unknown): value is IBulkCandidateOrderEntry {
    if (typeof value !== "object" || value === null) return false;
    const entry = value as Partial<IBulkCandidateOrderEntry>;
    return Number.isInteger(entry.slotIndex)
        && (entry.semantic === "base" || entry.semantic === "consumed" || entry.semantic === "used" || entry.semantic === "tool")
        && Array.isArray(entry.itemIds)
        && entry.itemIds.every(id => typeof id === "number" && Number.isFinite(id) && Number.isInteger(id));
}
