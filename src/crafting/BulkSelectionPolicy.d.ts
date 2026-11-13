import type { ISelectionFailureDetails } from "../multiplayer/BetterCraftingProtocol";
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
export declare class BulkSelectionPolicy {
    resolveIteration<T>(input: IBulkIterationInput<T>): BulkSelectionResult<T>;
    plan<T>(input: IBulkIterationInput<T>, quantity: number): BulkPlanResult<T>;
    calculateLimits<T>(input: IBulkIterationInput<T>, options: IBulkLimitOptions<T>): IBulkLimits;
    private resolveIterationWithCache;
}
