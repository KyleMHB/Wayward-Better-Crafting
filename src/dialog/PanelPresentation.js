define(["require", "exports", "../itemState"], function (require, exports, itemState_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getPanelChrome = getPanelChrome;
    exports.canToggleRowSelection = canToggleRowSelection;
    exports.getSectionCounterText = getSectionCounterText;
    exports.getRemainingUsesText = getRemainingUsesText;
    exports.getProgressPresentation = getProgressPresentation;
    exports.parseStrictQuantity = parseStrictQuantity;
    exports.getDismantleStaminaMax = getDismantleStaminaMax;
    exports.getDismantleQuantityMax = getDismantleQuantityMax;
    function getPanelChrome(mode, activeTab) {
        const dismantle = mode === "dismantle";
        const bulk = !dismantle && activeTab === "bulk";
        return {
            panelClasses: dismantle
                ? ["bc-panel-dismantle"]
                : ["bc-panel-craft", bulk ? "bc-panel-bulk" : "bc-panel-normal"],
            frameClasses: dismantle
                ? ["bc-craft-frame", "bc-craft-frame-neutral"]
                : ["bc-craft-frame"],
            footerClasses: [dismantle ? "bc-dismantle-footer" : bulk ? "bc-bulk-footer" : "bc-normal-footer"],
            normalTabClasses: ["bc-tab-btn", "bc-tab-normal", ...(!dismantle && !bulk ? ["bc-tab-active"] : [])],
            bulkTabClasses: ["bc-tab-btn", "bc-tab-bulk", ...(!dismantle && bulk ? ["bc-tab-active"] : [])],
            safeTogglePlacement: bulk ? "bulk-footer" : undefined,
        };
    }
    function canToggleRowSelection(autoExcluded, reserved) {
        return !autoExcluded && !reserved;
    }
    function getSectionCounterText(selected, required) {
        return `${selected}/${required}`;
    }
    function getRemainingUsesText(durability, perUseLoss, protect) {
        const remainingUses = (0, itemState_1.getRemainingDurabilityUses)(durability, perUseLoss, protect);
        return remainingUses >= Number.MAX_SAFE_INTEGER || remainingUses <= 0
            ? ""
            : `uses remaining ${remainingUses}`;
    }
    function getProgressPresentation(current, total, verb) {
        const safeTotal = Math.max(0, total);
        const safeCurrent = Math.max(0, Math.min(current, safeTotal));
        return {
            text: `${verb} ${safeCurrent} / ${safeTotal}`,
        };
    }
    function parseStrictQuantity(raw) {
        const normalized = raw.trim();
        return /^\d+$/.test(normalized) ? Number(normalized) : Number.NaN;
    }
    function getDismantleStaminaMax(currentStamina, safeCrafting) {
        return safeCrafting ? Math.max(0, Math.floor(currentStamina)) : Number.MAX_SAFE_INTEGER;
    }
    function getDismantleQuantityMax(targetMax, staminaMax, durabilityMax) {
        return Math.max(0, Math.min(targetMax, staminaMax, durabilityMax));
    }
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiUGFuZWxQcmVzZW50YXRpb24uanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyJQYW5lbFByZXNlbnRhdGlvbi50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7SUFjQSx3Q0FlQztJQUVELHNEQUVDO0lBRUQsc0RBRUM7SUFFRCxvREFTQztJQUVELDBEQVVDO0lBRUQsa0RBR0M7SUFFRCx3REFFQztJQUVELDBEQUVDO0lBM0RELFNBQWdCLGNBQWMsQ0FBQyxJQUFlLEVBQUUsU0FBbUI7UUFDL0QsTUFBTSxTQUFTLEdBQUcsSUFBSSxLQUFLLFdBQVcsQ0FBQztRQUN2QyxNQUFNLElBQUksR0FBRyxDQUFDLFNBQVMsSUFBSSxTQUFTLEtBQUssTUFBTSxDQUFDO1FBQ2hELE9BQU87WUFDSCxZQUFZLEVBQUUsU0FBUztnQkFDbkIsQ0FBQyxDQUFDLENBQUMsb0JBQW9CLENBQUM7Z0JBQ3hCLENBQUMsQ0FBQyxDQUFDLGdCQUFnQixFQUFFLElBQUksQ0FBQyxDQUFDLENBQUMsZUFBZSxDQUFDLENBQUMsQ0FBQyxpQkFBaUIsQ0FBQztZQUNwRSxZQUFZLEVBQUUsU0FBUztnQkFDbkIsQ0FBQyxDQUFDLENBQUMsZ0JBQWdCLEVBQUUsd0JBQXdCLENBQUM7Z0JBQzlDLENBQUMsQ0FBQyxDQUFDLGdCQUFnQixDQUFDO1lBQ3hCLGFBQWEsRUFBRSxDQUFDLFNBQVMsQ0FBQyxDQUFDLENBQUMscUJBQXFCLENBQUMsQ0FBQyxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUMsZ0JBQWdCLENBQUMsQ0FBQyxDQUFDLGtCQUFrQixDQUFDO1lBQ2pHLGdCQUFnQixFQUFFLENBQUMsWUFBWSxFQUFFLGVBQWUsRUFBRSxHQUFHLENBQUMsQ0FBQyxTQUFTLElBQUksQ0FBQyxJQUFJLENBQUMsQ0FBQyxDQUFDLENBQUMsZUFBZSxDQUFDLENBQUMsQ0FBQyxDQUFDLEVBQUUsQ0FBQyxDQUFDO1lBQ3BHLGNBQWMsRUFBRSxDQUFDLFlBQVksRUFBRSxhQUFhLEVBQUUsR0FBRyxDQUFDLENBQUMsU0FBUyxJQUFJLElBQUksQ0FBQyxDQUFDLENBQUMsQ0FBQyxlQUFlLENBQUMsQ0FBQyxDQUFDLENBQUMsRUFBRSxDQUFDLENBQUM7WUFDL0YsbUJBQW1CLEVBQUUsSUFBSSxDQUFDLENBQUMsQ0FBQyxhQUFhLENBQUMsQ0FBQyxDQUFDLFNBQVM7U0FDeEQsQ0FBQztJQUNOLENBQUM7SUFFRCxTQUFnQixxQkFBcUIsQ0FBQyxZQUFxQixFQUFFLFFBQWlCO1FBQzFFLE9BQU8sQ0FBQyxZQUFZLElBQUksQ0FBQyxRQUFRLENBQUM7SUFDdEMsQ0FBQztJQUVELFNBQWdCLHFCQUFxQixDQUFDLFFBQWdCLEVBQUUsUUFBZ0I7UUFDcEUsT0FBTyxHQUFHLFFBQVEsSUFBSSxRQUFRLEVBQUUsQ0FBQztJQUNyQyxDQUFDO0lBRUQsU0FBZ0Isb0JBQW9CLENBQ2hDLFVBQThCLEVBQzlCLFVBQWtCLEVBQ2xCLE9BQWdCO1FBRWhCLE1BQU0sYUFBYSxHQUFHLElBQUEsc0NBQTBCLEVBQUMsVUFBVSxFQUFFLFVBQVUsRUFBRSxPQUFPLENBQUMsQ0FBQztRQUNsRixPQUFPLGFBQWEsSUFBSSxNQUFNLENBQUMsZ0JBQWdCLElBQUksYUFBYSxJQUFJLENBQUM7WUFDakUsQ0FBQyxDQUFDLEVBQUU7WUFDSixDQUFDLENBQUMsa0JBQWtCLGFBQWEsRUFBRSxDQUFDO0lBQzVDLENBQUM7SUFFRCxTQUFnQix1QkFBdUIsQ0FDbkMsT0FBZSxFQUNmLEtBQWEsRUFDYixJQUFZO1FBRVosTUFBTSxTQUFTLEdBQUcsSUFBSSxDQUFDLEdBQUcsQ0FBQyxDQUFDLEVBQUUsS0FBSyxDQUFDLENBQUM7UUFDckMsTUFBTSxXQUFXLEdBQUcsSUFBSSxDQUFDLEdBQUcsQ0FBQyxDQUFDLEVBQUUsSUFBSSxDQUFDLEdBQUcsQ0FBQyxPQUFPLEVBQUUsU0FBUyxDQUFDLENBQUMsQ0FBQztRQUM5RCxPQUFPO1lBQ0gsSUFBSSxFQUFFLEdBQUcsSUFBSSxJQUFJLFdBQVcsTUFBTSxTQUFTLEVBQUU7U0FDaEQsQ0FBQztJQUNOLENBQUM7SUFFRCxTQUFnQixtQkFBbUIsQ0FBQyxHQUFXO1FBQzNDLE1BQU0sVUFBVSxHQUFHLEdBQUcsQ0FBQyxJQUFJLEVBQUUsQ0FBQztRQUM5QixPQUFPLE9BQU8sQ0FBQyxJQUFJLENBQUMsVUFBVSxDQUFDLENBQUMsQ0FBQyxDQUFDLE1BQU0sQ0FBQyxVQUFVLENBQUMsQ0FBQyxDQUFDLENBQUMsTUFBTSxDQUFDLEdBQUcsQ0FBQztJQUN0RSxDQUFDO0lBRUQsU0FBZ0Isc0JBQXNCLENBQUMsY0FBc0IsRUFBRSxZQUFxQjtRQUNoRixPQUFPLFlBQVksQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDLEdBQUcsQ0FBQyxDQUFDLEVBQUUsSUFBSSxDQUFDLEtBQUssQ0FBQyxjQUFjLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxNQUFNLENBQUMsZ0JBQWdCLENBQUM7SUFDNUYsQ0FBQztJQUVELFNBQWdCLHVCQUF1QixDQUFDLFNBQWlCLEVBQUUsVUFBa0IsRUFBRSxhQUFxQjtRQUNoRyxPQUFPLElBQUksQ0FBQyxHQUFHLENBQUMsQ0FBQyxFQUFFLElBQUksQ0FBQyxHQUFHLENBQUMsU0FBUyxFQUFFLFVBQVUsRUFBRSxhQUFhLENBQUMsQ0FBQyxDQUFDO0lBQ3ZFLENBQUMifQ==