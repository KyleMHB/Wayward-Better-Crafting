import { RecipeLevel } from "@wayward/game/game/item/IItem";

/**
 * Recipe-level stamina cost table shared by the dialog and runtime craft paths.
 */
export const STAMINA_COST_PER_LEVEL: Partial<Record<RecipeLevel, number>> = {
    [RecipeLevel.Simple]: 2,
    [RecipeLevel.Intermediate]: 5,
    [RecipeLevel.Advanced]: 10,
    [RecipeLevel.Expert]: 16,
    [RecipeLevel.Master]: 25,
};

export const DEFAULT_CRAFT_STAMINA_COST = 4;

export function getCraftStaminaCost(level: RecipeLevel): number {
    return STAMINA_COST_PER_LEVEL[level] ?? DEFAULT_CRAFT_STAMINA_COST;
}

export function canCraftWithStamina(level: RecipeLevel, currentStamina: number, safeCrafting: boolean): boolean {
    return !safeCrafting || currentStamina >= getCraftStaminaCost(level);
}

export function getCraftStaminaValidationMessage(
    level: RecipeLevel,
    currentStamina: number,
    safeCrafting: boolean,
): string | undefined {
    if (canCraftWithStamina(level, currentStamina, safeCrafting)) return undefined;
    return `Need ${getCraftStaminaCost(level)} stamina to craft (have ${currentStamina})`;
}
