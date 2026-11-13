export const BULK_CALCULATION_P95_INVESTIGATION_MS = 50;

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

export class BulkCalculationRecorder {
    private candidateCount = 0;
    private recursionNodes = 0;
    private cacheHits = 0;
    private cacheMisses = 0;
    private readonly startedAt: number;

    public constructor(private readonly now: () => number = () => performance.now()) {
        this.startedAt = now();
    }

    public recordCandidateLookup(candidateCount: number, cacheHit: boolean): void {
        this.candidateCount += candidateCount;
        if (cacheHit) this.cacheHits++;
        else this.cacheMisses++;
    }

    public recordRecursionNode(): void {
        this.recursionNodes++;
    }

    public finish(inventorySize: number): IBulkCalculationMetrics {
        const lookups = this.cacheHits + this.cacheMisses;
        return {
            elapsedMs: this.now() - this.startedAt,
            inventorySize,
            candidateCount: this.candidateCount,
            recursionNodes: this.recursionNodes,
            cacheHits: this.cacheHits,
            cacheMisses: this.cacheMisses,
            cacheHitRate: lookups === 0 ? 0 : this.cacheHits / lookups,
        };
    }
}

export function countNormalizedCandidates(
    inventory: readonly INormalizedBulkItem[],
    recipe: INormalizedBulkRecipe,
): number {
    let count = 0;
    for (const slotTypeId of recipe.slotTypeIds) {
        for (const item of inventory) {
            if (item.typeIds.includes(slotTypeId)) count++;
        }
    }
    return count;
}

export function percentile95(values: readonly number[]): number {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((left, right) => left - right);
    return sorted[Math.ceil(sorted.length * 0.95) - 1];
}
