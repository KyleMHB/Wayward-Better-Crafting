export declare const BULK_CALCULATION_P95_INVESTIGATION_MS = 50;
export interface IBulkCalculationMetrics {
    elapsedMs: number;
    inventorySize: number;
    candidateCount: number;
    recursionNodes: number;
    cacheHits: number;
    cacheMisses: number;
    cacheHitRate: number;
}
export interface INormalizedBulkItem {
    id: number;
    typeIds: readonly number[];
    reusable: boolean;
}
export interface INormalizedBulkRecipe {
    slotTypeIds: readonly number[];
}
export declare class BulkCalculationRecorder {
    private readonly now;
    private candidateCount;
    private recursionNodes;
    private cacheHits;
    private cacheMisses;
    private readonly startedAt;
    constructor(now?: () => number);
    recordCandidateLookup(candidateCount: number, cacheHit: boolean): void;
    recordRecursionNode(): void;
    finish(inventorySize: number): IBulkCalculationMetrics;
}
export declare function countNormalizedCandidates(inventory: readonly INormalizedBulkItem[], recipe: INormalizedBulkRecipe): number;
export declare function percentile95(values: readonly number[]): number;
