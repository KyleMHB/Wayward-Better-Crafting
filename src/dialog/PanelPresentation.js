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
            footerClasses: [dismantle ? "bc-dismantle-footer" : bulk ? "bc-bulk-footer" : "bc-normal-footer"],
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiUGFuZWxQcmVzZW50YXRpb24uanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyJQYW5lbFByZXNlbnRhdGlvbi50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7SUFXQSx3Q0FVQztJQUVELHNEQUVDO0lBRUQsc0RBRUM7SUFFRCxvREFTQztJQUVELDBEQVVDO0lBRUQsa0RBR0M7SUFFRCx3REFFQztJQUVELDBEQUVDO0lBdERELFNBQWdCLGNBQWMsQ0FBQyxJQUFlLEVBQUUsU0FBbUI7UUFDL0QsTUFBTSxTQUFTLEdBQUcsSUFBSSxLQUFLLFdBQVcsQ0FBQztRQUN2QyxNQUFNLElBQUksR0FBRyxDQUFDLFNBQVMsSUFBSSxTQUFTLEtBQUssTUFBTSxDQUFDO1FBQ2hELE9BQU87WUFDSCxZQUFZLEVBQUUsU0FBUztnQkFDbkIsQ0FBQyxDQUFDLENBQUMsb0JBQW9CLENBQUM7Z0JBQ3hCLENBQUMsQ0FBQyxDQUFDLGdCQUFnQixFQUFFLElBQUksQ0FBQyxDQUFDLENBQUMsZUFBZSxDQUFDLENBQUMsQ0FBQyxpQkFBaUIsQ0FBQztZQUNwRSxhQUFhLEVBQUUsQ0FBQyxTQUFTLENBQUMsQ0FBQyxDQUFDLHFCQUFxQixDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUMsQ0FBQyxDQUFDLGdCQUFnQixDQUFDLENBQUMsQ0FBQyxrQkFBa0IsQ0FBQztZQUNqRyxtQkFBbUIsRUFBRSxJQUFJLENBQUMsQ0FBQyxDQUFDLGFBQWEsQ0FBQyxDQUFDLENBQUMsU0FBUztTQUN4RCxDQUFDO0lBQ04sQ0FBQztJQUVELFNBQWdCLHFCQUFxQixDQUFDLFlBQXFCLEVBQUUsUUFBaUI7UUFDMUUsT0FBTyxDQUFDLFlBQVksSUFBSSxDQUFDLFFBQVEsQ0FBQztJQUN0QyxDQUFDO0lBRUQsU0FBZ0IscUJBQXFCLENBQUMsUUFBZ0IsRUFBRSxRQUFnQjtRQUNwRSxPQUFPLEdBQUcsUUFBUSxJQUFJLFFBQVEsRUFBRSxDQUFDO0lBQ3JDLENBQUM7SUFFRCxTQUFnQixvQkFBb0IsQ0FDaEMsVUFBOEIsRUFDOUIsVUFBa0IsRUFDbEIsT0FBZ0I7UUFFaEIsTUFBTSxhQUFhLEdBQUcsSUFBQSxzQ0FBMEIsRUFBQyxVQUFVLEVBQUUsVUFBVSxFQUFFLE9BQU8sQ0FBQyxDQUFDO1FBQ2xGLE9BQU8sYUFBYSxJQUFJLE1BQU0sQ0FBQyxnQkFBZ0IsSUFBSSxhQUFhLElBQUksQ0FBQztZQUNqRSxDQUFDLENBQUMsRUFBRTtZQUNKLENBQUMsQ0FBQyxrQkFBa0IsYUFBYSxFQUFFLENBQUM7SUFDNUMsQ0FBQztJQUVELFNBQWdCLHVCQUF1QixDQUNuQyxPQUFlLEVBQ2YsS0FBYSxFQUNiLElBQVk7UUFFWixNQUFNLFNBQVMsR0FBRyxJQUFJLENBQUMsR0FBRyxDQUFDLENBQUMsRUFBRSxLQUFLLENBQUMsQ0FBQztRQUNyQyxNQUFNLFdBQVcsR0FBRyxJQUFJLENBQUMsR0FBRyxDQUFDLENBQUMsRUFBRSxJQUFJLENBQUMsR0FBRyxDQUFDLE9BQU8sRUFBRSxTQUFTLENBQUMsQ0FBQyxDQUFDO1FBQzlELE9BQU87WUFDSCxJQUFJLEVBQUUsR0FBRyxJQUFJLElBQUksV0FBVyxNQUFNLFNBQVMsRUFBRTtTQUNoRCxDQUFDO0lBQ04sQ0FBQztJQUVELFNBQWdCLG1CQUFtQixDQUFDLEdBQVc7UUFDM0MsTUFBTSxVQUFVLEdBQUcsR0FBRyxDQUFDLElBQUksRUFBRSxDQUFDO1FBQzlCLE9BQU8sT0FBTyxDQUFDLElBQUksQ0FBQyxVQUFVLENBQUMsQ0FBQyxDQUFDLENBQUMsTUFBTSxDQUFDLFVBQVUsQ0FBQyxDQUFDLENBQUMsQ0FBQyxNQUFNLENBQUMsR0FBRyxDQUFDO0lBQ3RFLENBQUM7SUFFRCxTQUFnQixzQkFBc0IsQ0FBQyxjQUFzQixFQUFFLFlBQXFCO1FBQ2hGLE9BQU8sWUFBWSxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUMsR0FBRyxDQUFDLENBQUMsRUFBRSxJQUFJLENBQUMsS0FBSyxDQUFDLGNBQWMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLE1BQU0sQ0FBQyxnQkFBZ0IsQ0FBQztJQUM1RixDQUFDO0lBRUQsU0FBZ0IsdUJBQXVCLENBQUMsU0FBaUIsRUFBRSxVQUFrQixFQUFFLGFBQXFCO1FBQ2hHLE9BQU8sSUFBSSxDQUFDLEdBQUcsQ0FBQyxDQUFDLEVBQUUsSUFBSSxDQUFDLEdBQUcsQ0FBQyxTQUFTLEVBQUUsVUFBVSxFQUFFLGFBQWEsQ0FBQyxDQUFDLENBQUM7SUFDdkUsQ0FBQyJ9