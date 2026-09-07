define(["require", "exports", "@wayward/game/game/item/IItem"], function (require, exports, IItem_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DEFAULT_CRAFT_STAMINA_COST = exports.STAMINA_COST_PER_LEVEL = void 0;
    exports.getCraftStaminaCost = getCraftStaminaCost;
    exports.canCraftWithStamina = canCraftWithStamina;
    exports.getCraftStaminaValidationMessage = getCraftStaminaValidationMessage;
    exports.STAMINA_COST_PER_LEVEL = {
        [IItem_1.RecipeLevel.Simple]: 2,
        [IItem_1.RecipeLevel.Intermediate]: 5,
        [IItem_1.RecipeLevel.Advanced]: 10,
        [IItem_1.RecipeLevel.Expert]: 16,
        [IItem_1.RecipeLevel.Master]: 25,
    };
    exports.DEFAULT_CRAFT_STAMINA_COST = 4;
    function getCraftStaminaCost(level) {
        return exports.STAMINA_COST_PER_LEVEL[level] ?? exports.DEFAULT_CRAFT_STAMINA_COST;
    }
    function canCraftWithStamina(level, currentStamina, safeCrafting) {
        return !safeCrafting || currentStamina >= getCraftStaminaCost(level);
    }
    function getCraftStaminaValidationMessage(level, currentStamina, safeCrafting) {
        if (canCraftWithStamina(level, currentStamina, safeCrafting))
            return undefined;
        return `Need ${getCraftStaminaCost(level)} stamina to craft (have ${currentStamina})`;
    }
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY3JhZnRTdGFtaW5hLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiY3JhZnRTdGFtaW5hLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7SUFlQSxrREFFQztJQUVELGtEQUVDO0lBRUQsNEVBT0M7SUF6QlksUUFBQSxzQkFBc0IsR0FBeUM7UUFDeEUsQ0FBQyxtQkFBVyxDQUFDLE1BQU0sQ0FBQyxFQUFFLENBQUM7UUFDdkIsQ0FBQyxtQkFBVyxDQUFDLFlBQVksQ0FBQyxFQUFFLENBQUM7UUFDN0IsQ0FBQyxtQkFBVyxDQUFDLFFBQVEsQ0FBQyxFQUFFLEVBQUU7UUFDMUIsQ0FBQyxtQkFBVyxDQUFDLE1BQU0sQ0FBQyxFQUFFLEVBQUU7UUFDeEIsQ0FBQyxtQkFBVyxDQUFDLE1BQU0sQ0FBQyxFQUFFLEVBQUU7S0FDM0IsQ0FBQztJQUVXLFFBQUEsMEJBQTBCLEdBQUcsQ0FBQyxDQUFDO0lBRTVDLFNBQWdCLG1CQUFtQixDQUFDLEtBQWtCO1FBQ2xELE9BQU8sOEJBQXNCLENBQUMsS0FBSyxDQUFDLElBQUksa0NBQTBCLENBQUM7SUFDdkUsQ0FBQztJQUVELFNBQWdCLG1CQUFtQixDQUFDLEtBQWtCLEVBQUUsY0FBc0IsRUFBRSxZQUFxQjtRQUNqRyxPQUFPLENBQUMsWUFBWSxJQUFJLGNBQWMsSUFBSSxtQkFBbUIsQ0FBQyxLQUFLLENBQUMsQ0FBQztJQUN6RSxDQUFDO0lBRUQsU0FBZ0IsZ0NBQWdDLENBQzVDLEtBQWtCLEVBQ2xCLGNBQXNCLEVBQ3RCLFlBQXFCO1FBRXJCLElBQUksbUJBQW1CLENBQUMsS0FBSyxFQUFFLGNBQWMsRUFBRSxZQUFZLENBQUM7WUFBRSxPQUFPLFNBQVMsQ0FBQztRQUMvRSxPQUFPLFFBQVEsbUJBQW1CLENBQUMsS0FBSyxDQUFDLDJCQUEyQixjQUFjLEdBQUcsQ0FBQztJQUMxRixDQUFDIn0=