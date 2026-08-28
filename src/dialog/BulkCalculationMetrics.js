define(["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.BulkCalculationRecorder = void 0;
    exports.countNormalizedCandidates = countNormalizedCandidates;
    exports.percentile95 = percentile95;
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiQnVsa0NhbGN1bGF0aW9uTWV0cmljcy5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIkJ1bGtDYWxjdWxhdGlvbk1ldHJpY3MudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7OztJQXVEQSw4REFXQztJQUVELG9DQUlDO0lBcERELE1BQWEsdUJBQXVCO1FBT2hDLFlBQW9DLE1BQW9CLEdBQUcsRUFBRSxDQUFDLFdBQVcsQ0FBQyxHQUFHLEVBQUU7WUFBM0MsUUFBRyxHQUFILEdBQUcsQ0FBd0M7WUFOdkUsbUJBQWMsR0FBRyxDQUFDLENBQUM7WUFDbkIsbUJBQWMsR0FBRyxDQUFDLENBQUM7WUFDbkIsY0FBUyxHQUFHLENBQUMsQ0FBQztZQUNkLGdCQUFXLEdBQUcsQ0FBQyxDQUFDO1lBSXBCLElBQUksQ0FBQyxTQUFTLEdBQUcsR0FBRyxFQUFFLENBQUM7UUFDM0IsQ0FBQztRQUVNLHFCQUFxQixDQUFDLGNBQXNCLEVBQUUsUUFBaUI7WUFDbEUsSUFBSSxDQUFDLGNBQWMsSUFBSSxjQUFjLENBQUM7WUFDdEMsSUFBSSxRQUFRO2dCQUFFLElBQUksQ0FBQyxTQUFTLEVBQUUsQ0FBQzs7Z0JBQzFCLElBQUksQ0FBQyxXQUFXLEVBQUUsQ0FBQztRQUM1QixDQUFDO1FBRU0sbUJBQW1CO1lBQ3RCLElBQUksQ0FBQyxjQUFjLEVBQUUsQ0FBQztRQUMxQixDQUFDO1FBRU0sTUFBTSxDQUFDLGFBQXFCO1lBQy9CLE1BQU0sT0FBTyxHQUFHLElBQUksQ0FBQyxTQUFTLEdBQUcsSUFBSSxDQUFDLFdBQVcsQ0FBQztZQUNsRCxPQUFPO2dCQUNILFNBQVMsRUFBRSxJQUFJLENBQUMsR0FBRyxFQUFFLEdBQUcsSUFBSSxDQUFDLFNBQVM7Z0JBQ3RDLGFBQWE7Z0JBQ2IsY0FBYyxFQUFFLElBQUksQ0FBQyxjQUFjO2dCQUNuQyxjQUFjLEVBQUUsSUFBSSxDQUFDLGNBQWM7Z0JBQ25DLFNBQVMsRUFBRSxJQUFJLENBQUMsU0FBUztnQkFDekIsV0FBVyxFQUFFLElBQUksQ0FBQyxXQUFXO2dCQUM3QixZQUFZLEVBQUUsT0FBTyxLQUFLLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUMsU0FBUyxHQUFHLE9BQU87YUFDN0QsQ0FBQztRQUNOLENBQUM7S0FDSjtJQWpDRCwwREFpQ0M7SUFFRCxTQUFnQix5QkFBeUIsQ0FDckMsU0FBeUMsRUFDekMsTUFBNkI7UUFFN0IsSUFBSSxLQUFLLEdBQUcsQ0FBQyxDQUFDO1FBQ2QsS0FBSyxNQUFNLFVBQVUsSUFBSSxNQUFNLENBQUMsV0FBVyxFQUFFLENBQUM7WUFDMUMsS0FBSyxNQUFNLElBQUksSUFBSSxTQUFTLEVBQUUsQ0FBQztnQkFDM0IsSUFBSSxJQUFJLENBQUMsT0FBTyxDQUFDLFFBQVEsQ0FBQyxVQUFVLENBQUM7b0JBQUUsS0FBSyxFQUFFLENBQUM7WUFDbkQsQ0FBQztRQUNMLENBQUM7UUFDRCxPQUFPLEtBQUssQ0FBQztJQUNqQixDQUFDO0lBRUQsU0FBZ0IsWUFBWSxDQUFDLE1BQXlCO1FBQ2xELElBQUksTUFBTSxDQUFDLE1BQU0sS0FBSyxDQUFDO1lBQUUsT0FBTyxDQUFDLENBQUM7UUFDbEMsTUFBTSxNQUFNLEdBQUcsQ0FBQyxHQUFHLE1BQU0sQ0FBQyxDQUFDLElBQUksQ0FBQyxDQUFDLElBQUksRUFBRSxLQUFLLEVBQUUsRUFBRSxDQUFDLElBQUksR0FBRyxLQUFLLENBQUMsQ0FBQztRQUMvRCxPQUFPLE1BQU0sQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FBQyxNQUFNLEdBQUcsSUFBSSxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUM7SUFDdkQsQ0FBQyJ9