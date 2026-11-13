import assert from "node:assert/strict";
import test from "node:test";
import { loadTypeScriptModule } from "./load-typescript-module.mjs";

const RecipeLevel = { Simple: 0, Intermediate: 1, Advanced: 2, Expert: 3, Master: 4 };
const stamina = loadTypeScriptModule(
    new URL("../src/craftStamina.ts", import.meta.url),
    { "@wayward/game/game/item/IItem": { RecipeLevel } },
);

test("craft stamina policy uses fixed recipe costs and safe-mode gating", () => {
    assert.equal(stamina.getCraftStaminaCost(RecipeLevel.Simple), 2);
    assert.equal(stamina.getCraftStaminaCost(RecipeLevel.Intermediate), 5);
    assert.equal(stamina.getCraftStaminaCost(RecipeLevel.Advanced), 10);
    assert.equal(stamina.getCraftStaminaCost(RecipeLevel.Expert), 16);
    assert.equal(stamina.getCraftStaminaCost(RecipeLevel.Master), 25);
    assert.equal(stamina.getCraftStaminaCost(99), 4);
    assert.equal(stamina.canCraftWithStamina(RecipeLevel.Advanced, 9, true), false);
    assert.equal(stamina.canCraftWithStamina(RecipeLevel.Advanced, 10, true), true);
    assert.equal(stamina.canCraftWithStamina(RecipeLevel.Advanced, 0, false), true);
    assert.equal(stamina.getCraftStaminaValidationMessage(RecipeLevel.Advanced, 9, true), "Need 10 stamina to craft (have 9)");
    assert.equal(stamina.getCraftStaminaValidationMessage(RecipeLevel.Advanced, 9, false), undefined);
});
