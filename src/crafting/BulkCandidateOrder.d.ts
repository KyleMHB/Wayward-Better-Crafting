import type { ISelectionFailureDetails } from "../multiplayer/BetterCraftingProtocol";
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
export type BulkCandidateOrderValidationResult<T> = {
    ok: true;
    sections: Map<string, T[]>;
} | {
    ok: false;
    failure: ISelectionFailureDetails;
};
export declare function getBulkCandidateSectionKey(slotIndex: number, semantic: BulkSelectionSemantic): string;
export declare function validateBulkCandidateOrder<T>(input: IBulkCandidateOrderValidationInput<T>): BulkCandidateOrderValidationResult<T>;
