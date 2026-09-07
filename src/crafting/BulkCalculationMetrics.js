define(["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.BulkCalculationRecorder = exports.BULK_CALCULATION_P95_INVESTIGATION_MS = void 0;
    exports.countNormalizedCandidates = countNormalizedCandidates;
    exports.percentile95 = percentile95;
    exports.BULK_CALCULATION_P95_INVESTIGATION_MS = 50;
    class BulkCalculationRecorder {
        constructor(now = () => performance.now()) {
            this.now = now;
            this.candidateCount = 0;
            this.recursionNodes = 0;
            this.cacheHits = 0;
            this.cacheMisses = 0;
            this.startedAt = now();
        }
        recordCandidateLookup(candidateCount, cacheHit) {
            this.candidateCount += candidateCount;
            if (cacheHit)
                this.cacheHits++;
            else
                this.cacheMisses++;
        }
        recordRecursionNode() {
            this.recursionNodes++;
        }
        finish(inventorySize) {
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
    exports.BulkCalculationRecorder = BulkCalculationRecorder;
    function countNormalizedCandidates(inventory, recipe) {
        let count = 0;
        for (const slotTypeId of recipe.slotTypeIds) {
            for (const item of inventory) {
                if (item.typeIds.includes(slotTypeId))
                    count++;
            }
        }
        return count;
    }
    function percentile95(values) {
        if (values.length === 0)
            return 0;
        const sorted = [...values].sort((left, right) => left - right);
        return sorted[Math.ceil(sorted.length * 0.95) - 1];
    }
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiQnVsa0NhbGN1bGF0aW9uTWV0cmljcy5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIkJ1bGtDYWxjdWxhdGlvbk1ldHJpY3MudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7OztJQXlEQSw4REFXQztJQUVELG9DQUlDO0lBMUVZLFFBQUEscUNBQXFDLEdBQUcsRUFBRSxDQUFDO0lBc0J4RCxNQUFhLHVCQUF1QjtRQU9oQyxZQUFvQyxNQUFvQixHQUFHLEVBQUUsQ0FBQyxXQUFXLENBQUMsR0FBRyxFQUFFO1lBQTNDLFFBQUcsR0FBSCxHQUFHLENBQXdDO1lBTnZFLG1CQUFjLEdBQUcsQ0FBQyxDQUFDO1lBQ25CLG1CQUFjLEdBQUcsQ0FBQyxDQUFDO1lBQ25CLGNBQVMsR0FBRyxDQUFDLENBQUM7WUFDZCxnQkFBVyxHQUFHLENBQUMsQ0FBQztZQUlwQixJQUFJLENBQUMsU0FBUyxHQUFHLEdBQUcsRUFBRSxDQUFDO1FBQzNCLENBQUM7UUFFTSxxQkFBcUIsQ0FBQyxjQUFzQixFQUFFLFFBQWlCO1lBQ2xFLElBQUksQ0FBQyxjQUFjLElBQUksY0FBYyxDQUFDO1lBQ3RDLElBQUksUUFBUTtnQkFBRSxJQUFJLENBQUMsU0FBUyxFQUFFLENBQUM7O2dCQUMxQixJQUFJLENBQUMsV0FBVyxFQUFFLENBQUM7UUFDNUIsQ0FBQztRQUVNLG1CQUFtQjtZQUN0QixJQUFJLENBQUMsY0FBYyxFQUFFLENBQUM7UUFDMUIsQ0FBQztRQUVNLE1BQU0sQ0FBQyxhQUFxQjtZQUMvQixNQUFNLE9BQU8sR0FBRyxJQUFJLENBQUMsU0FBUyxHQUFHLElBQUksQ0FBQyxXQUFXLENBQUM7WUFDbEQsT0FBTztnQkFDSCxTQUFTLEVBQUUsSUFBSSxDQUFDLEdBQUcsRUFBRSxHQUFHLElBQUksQ0FBQyxTQUFTO2dCQUN0QyxhQUFhO2dCQUNiLGNBQWMsRUFBRSxJQUFJLENBQUMsY0FBYztnQkFDbkMsY0FBYyxFQUFFLElBQUksQ0FBQyxjQUFjO2dCQUNuQyxTQUFTLEVBQUUsSUFBSSxDQUFDLFNBQVM7Z0JBQ3pCLFdBQVcsRUFBRSxJQUFJLENBQUMsV0FBVztnQkFDN0IsWUFBWSxFQUFFLE9BQU8sS0FBSyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDLFNBQVMsR0FBRyxPQUFPO2FBQzdELENBQUM7UUFDTixDQUFDO0tBQ0o7SUFqQ0QsMERBaUNDO0lBRUQsU0FBZ0IseUJBQXlCLENBQ3JDLFNBQXlDLEVBQ3pDLE1BQTZCO1FBRTdCLElBQUksS0FBSyxHQUFHLENBQUMsQ0FBQztRQUNkLEtBQUssTUFBTSxVQUFVLElBQUksTUFBTSxDQUFDLFdBQVcsRUFBRSxDQUFDO1lBQzFDLEtBQUssTUFBTSxJQUFJLElBQUksU0FBUyxFQUFFLENBQUM7Z0JBQzNCLElBQUksSUFBSSxDQUFDLE9BQU8sQ0FBQyxRQUFRLENBQUMsVUFBVSxDQUFDO29CQUFFLEtBQUssRUFBRSxDQUFDO1lBQ25ELENBQUM7UUFDTCxDQUFDO1FBQ0QsT0FBTyxLQUFLLENBQUM7SUFDakIsQ0FBQztJQUVELFNBQWdCLFlBQVksQ0FBQyxNQUF5QjtRQUNsRCxJQUFJLE1BQU0sQ0FBQyxNQUFNLEtBQUssQ0FBQztZQUFFLE9BQU8sQ0FBQyxDQUFDO1FBQ2xDLE1BQU0sTUFBTSxHQUFHLENBQUMsR0FBRyxNQUFNLENBQUMsQ0FBQyxJQUFJLENBQUMsQ0FBQyxJQUFJLEVBQUUsS0FBSyxFQUFFLEVBQUUsQ0FBQyxJQUFJLEdBQUcsS0FBSyxDQUFDLENBQUM7UUFDL0QsT0FBTyxNQUFNLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxNQUFNLENBQUMsTUFBTSxHQUFHLElBQUksQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDO0lBQ3ZELENBQUMifQ==