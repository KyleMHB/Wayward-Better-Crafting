import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("blocked remote craft reports via status packet instead of server-side translation messages", async () => {
    const source = await readFile(new URL("../betterCrafting.ts", import.meta.url), "utf8");

    assert.match(source, /private sendStatus\(to: any, status: IBetterCraftingRequestStatus\): void/);
    assert.match(source, /this\.reportBlockedRemoteCraft\(player, "That vanilla craft could not be validated in multiplayer\. Try again without bypass if it keeps happening\."/);
    assert.doesNotMatch(source, /playerMessages\.send\(TranslationImpl\.generator\("That vanilla craft could not be validated in multiplayer\. Try again without bypass if it keeps happening\."\)\)/);
    assert.doesNotMatch(source, /playerMessages\.send\(TranslationImpl\.generator\(message\)\)/);
});

test("multiplayer diagnostics include operation tracing for blocked craft handling", async () => {
    const source = await readFile(new URL("../betterCrafting.ts", import.meta.url), "utf8");

    assert.match(source, /Evaluating remote \$\{ActionType\[actionType\]\} action on server\./);
    assert.match(source, /this\.serverCraftOperations\.get\(playerKey\)/);
    assert.match(source, /Blocked remote \$\{ActionType\[diagnostics\.actionType\]\} action: \$\{diagnostics\.reason\}\./);
});

test("vanilla bypass is queued for approval and replayed only after approval", async () => {
    const source = await readFile(new URL("../betterCrafting.ts", import.meta.url), "utf8");

    assert.match(source, /private readonly pendingVanillaBypasses = new Map<number, IPendingVanillaBypass>\(\)/);
    assert.match(source, /kind: "vanillaBypass"/);
    assert.match(source, /Queued vanilla bypass request \$\{currentRequestId\}\./);
    assert.match(source, /Blocked original vanilla craft pending bypass approval \$\{requestId\}\./);
    assert.match(source, /Replaying approved vanilla bypass \$\{approval\.requestId\}\./);
    assert.match(source, /private async replayApprovedVanillaBypass\(pendingBypass: IPendingVanillaBypass, requestId: number\): Promise<void>/);
    assert.match(source, /Granted vanilla bypass operation \$\{request\.requestId\} to player \$\{key\}\./);
    assert.match(source, /this\.serverCraftOperations\.create\(/);
    assert.doesNotMatch(source, /serverVanillaBypassPermits/);
});

test("remote multiplayer bypass intercept blocks the original craft while approval is pending", async () => {
    const source = await readFile(new URL("../betterCrafting.ts", import.meta.url), "utf8");

    assert.match(source, /Intercepted vanilla bypass craft and blocked the original action pending approval\./);
    assert.match(source, /const queued = this\.trySendVanillaBypassPermit\(args\);/);
    assert.match(source, /if \(queued\) \{/);
    assert.match(source, /return false;/);
    assert.doesNotMatch(source, /return this\.trySendVanillaBypassPermit\(args\) \? undefined : false;/);
});

test("shift-held tooltip handlers are shared with bulk and dismantle row builders", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    assert.match(source, /private bindTooltipRowHandlers\(/);
    assert.match(source, /this\.bindTooltipRowHandlers\(row, item, displayName, !autoExcluded && !isReservedSelection\(\)/);
    assert.match(source, /this\.bindTooltipRowHandlers\(row, item, displayName, \{/);
    assert.match(source, /this\.bindTooltipRowHandlers\(row, item, displayName\);/);
});

test("normal and bulk tabs keep distinct gold and blue identities", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    assert.match(source, /\.bc-tab-normal \{/);
    assert.match(source, /\.bc-tab-normal\.bc-tab-active \{/);
    assert.match(source, /\.bc-tab-bulk \{/);
    assert.match(source, /\.bc-tab-bulk\.bc-tab-active \{/);
    assert.doesNotMatch(source, /\.bc-tab-btn\.bc-tab-active \{/);
});

test("craft frame follows panel accent while dismantle neutralizes the frame", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    assert.match(source, /private craftFrame!: Component;/);
    assert.match(source, /\.bc-panel-close \{[\s\S]*top: 0;/);
    assert.match(source, /\.bc-craft-frame \{[\s\S]*border: 1px solid var\(--bc-panel-accent\);/);
    assert.match(source, /\.bc-panel-bulk \.bc-craft-frame \{[\s\S]*border-color: var\(--bc-panel-accent\) !important;/);
    assert.match(source, /\.bc-panel-dismantle \.bc-craft-frame \{[\s\S]*border: 0 !important;/);
    assert.doesNotMatch(source, /Footer[\s\S]*?style\.set\("border-top", "1px solid var\(--color-border, #554433\)"\)/);
});

test("craft stamina is normalized through the shared helper for bulk and normal craft", async () => {
    const helperSource = await readFile(new URL("../src/craftStamina.ts", import.meta.url), "utf8");
    const dialogSource = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");
    const runtimeSource = await readFile(new URL("../betterCrafting.ts", import.meta.url), "utf8");

    assert.match(helperSource, /export const STAMINA_COST_PER_LEVEL: Partial<Record<RecipeLevel, number>> = \{/);
    assert.match(helperSource, /export function getCraftStaminaCost\(level: RecipeLevel\): number \{/);
    assert.match(dialogSource, /import \{ getCraftStaminaCost \} from "\.\/craftStamina";/);
    assert.match(runtimeSource, /import \{ getCraftStaminaCost \} from "\.\/src\/craftStamina";/);

    for (const [level, stamina] of [
        ["Simple", 2],
        ["Intermediate", 5],
        ["Advanced", 10],
        ["Expert", 16],
        ["Master", 25],
    ]) {
        assert.match(helperSource, new RegExp(`\\[RecipeLevel\\.${level}\\]:\\s+${stamina}`));
    }

    assert.match(dialogSource, /const staminaCost = getCraftStaminaCost\(this\.recipe\.level\);/);
    assert.match(runtimeSource, /const staminaCost = getCraftStaminaCost\(recipe\.level\);/);
    assert.match(runtimeSource, /if \(this\.panel\?\.isSafeCraftingEnabled\(\) && getCurrentStamina\(\) < staminaCost\) break;/);
    assert.match(dialogSource, /if \(this\.safeCraftingEnabled && currentStamina < staminaCost\) \{/);
});

test("normal craft blocks on low stamina before execution and surfaces a validation error", async () => {
    const dialogSource = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");
    const runtimeSource = await readFile(new URL("../betterCrafting.ts", import.meta.url), "utf8");

    assert.match(dialogSource, /const staminaCost = getCraftStaminaCost\(this\.recipe\.level\);/);
    assert.match(dialogSource, /if \(this\.safeCraftingEnabled && currentStamina < staminaCost\) \{/);
    assert.match(dialogSource, /this\.showValidationError\(`Need \$\{staminaCost\} stamina to craft \(have \$\{currentStamina\}\)`\);/);
    assert.match(runtimeSource, /const recipe = itemDescriptions\[itemType\]\?\.recipe;/);
    assert.match(runtimeSource, /const staminaCost = getCraftStaminaCost\(recipe\.level\);/);
    assert.match(runtimeSource, /if \(this\.panel\?\.isSafeCraftingEnabled\(\) && getCurrentStamina\(\) < staminaCost\) return;/);
});

test("dismantle safety gates use the safe toggle for stamina only", async () => {
    const source = await readFile(new URL("../betterCrafting.ts", import.meta.url), "utf8");

    assert.doesNotMatch(source, /isUnsafeCraftingEnabled/);
    assert.doesNotMatch(source, /if \(!this\.panel\?\.isSafeCraftingEnabled\(\)\) return true;/);
    assert.match(source, /getCurrentStamina\(\) < 1/);
    assert.doesNotMatch(source, /DISMANTLE_STAMINA_COST/);
    assert.match(source, /this\.canUseForDismantle\(resolvedRequiredItem, preserveDurability\)/);
});

test("dismantle max calculation separates safe stamina logic from protect durability logic", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    assert.match(source, /private computeDismantleStaminaMax\(\): number \{/);
    assert.match(source, /const staminaMax = this\.computeDismantleStaminaMax\(\);/);
    assert.match(source, /return Math\.max\(0, Math\.floor\(currentStamina\)\);/);
    assert.doesNotMatch(source, /DISMANTLE_STAMINA_COST/);
    assert.match(source, /const durabilityMax = !this\.dismantleRequiredSelection/);
    assert.match(source, /Math\.max\(0, Math\.min\(targetMax, staminaMax, durabilityMax\)\)/);
    assert.match(source, /this\.hasDismantleStaminaLimit\(\)/);
});

test("dismantle required item is reserved from overlapping target selections", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    assert.match(source, /private isReservedDismantleRequiredItem\(item: Item\): boolean \{/);
    assert.match(source, /return itemId === requiredItemId;/);
    assert.match(source, /return item === requiredItem;/);
    assert.match(source, /const selectableItems = this\.getSelectableDismantleRequiredItems\(visibleItems\);/);
    assert.match(source, /private getSelectableDismantleRequiredItems\(visibleItems: readonly Item\[\]\): Item\[\] \{/);
    assert.match(source, /if \(!currentSelection \|\| !visibleItems\.includes\(currentSelection\)\) \{[\s\S]*return \[\.\.\.visibleItems\];/);
    assert.match(source, /return visibleItems\.filter\(item => item === currentSelection \|\| !this\.isIncludedDismantleTargetItem\(item\)\);/);
    assert.match(source, /private getIncludedDismantleTargetIds\(\): Set<number> \{/);
    assert.match(source, /for \(const item of this\.findMatchingItems\(this\.dismantleSelectedItemType\)\) \{/);
    assert.match(source, /includedIds\.add\(itemId\);/);
    assert.match(source, /this\.getIncludedDismantleTargetIds\(\)\.has\(itemId\)/);
    assert.match(source, /return !this\.isReservedDismantleRequiredItem\(item\)/);
    assert.match(source, /const targets = this\.sanitizeSelectedItems\(this\.getIncludedDismantleItems\(\)\.slice\(0, quantity\)/);
    assert.match(source, /const targets = this\.getIncludedDismantleItems\(\)\.slice\(0, this\.bulkQuantity\);/);
});

test("safe toggle is shown only in bulk footer and refreshes bulk state with safe-on semantics", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    assert.match(source, /private bulkSafeToggleEl: CheckButton \| null = null;/);
    assert.match(source, /this\.bulkSafeToggleWrap = this\.createSafeToggle/);
    assert.match(source, /label\.textContent = "Safe";/);
    assert.match(source, /toggle\.setChecked\(this\.safeCraftingEnabled, false\);/);
    assert.match(source, /const limits = this\.computeBulkUiLimits\(\);/);
    assert.match(source, /this\.updateBulkMaxDisplay\(limits\);/);
    assert.match(source, /this\.updateBulkCraftBtnState\(limits\);/);
    assert.doesNotMatch(source, /private normalSafeToggleEl: CheckButton \| null = null;/);
    assert.doesNotMatch(source, /this\.normalSafeToggleWrap = this\.createSafeToggle/);
});

test("remaining uses are shown for all eligible non-consumed craft rows", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    assert.match(source, /if \(maxUses >= Number\.MAX_SAFE_INTEGER \|\| maxUses <= 0\) return "";/);
    assert.match(source, /return `uses remaining \$\{maxUses\}`;/);
    assert.match(source, /getRemainingDurabilityUses\(item\.durability, perUseLoss, protect\)/);
    assert.match(source, /this\.appendRemainingUsesHint\(row\.element, item, getCraftDurabilityLoss\(item\), false\);/);
    assert.match(source, /this\.appendRemainingUsesHint\(row\.element, item, getCraftDurabilityLoss\(item\), this\.bulkPreserveDurabilityBySlot\.get\(slotIndex\) \?\? true\);/);
    assert.match(source, /this\.appendRemainingUsesHint\(row\.element, item, getDismantleDurabilityLoss\(item, ActionType\.Dismantle\), this\.preserveDismantleRequiredDurability\);/);
});

test("dismantle runtime and UI share the same preserve-one-use semantics", async () => {
    const source = await readFile(new URL("../betterCrafting.ts", import.meta.url), "utf8");
    const helperSource = await readFile(new URL("../src/itemState.ts", import.meta.url), "utf8");

    assert.match(source, /getDismantleDurabilityLoss\(requiredItem, ActionType\.Dismantle\)/);
    assert.match(source, /canUseDurability\(requiredItem\.durability, perUseLoss, leaveOneUse\)/);
    assert.match(helperSource, /export function getRemainingDurabilityUses/);
    assert.match(helperSource, /const usableActions = Math\.ceil\(durability \/ perUseLoss\);/);
    assert.match(helperSource, /return Math\.max\(0, usableActions - \(leaveOneUse \? 1 : 0\)\);/);
    assert.match(source, /private canUseForDismantle\(requiredItem\?: Item, leaveOneUse = false\): boolean \{/);
});

test("bulk approval validates quantity and simulates every requested iteration", async () => {
    const source = await readFile(new URL("../betterCrafting.ts", import.meta.url), "utf8");

    assert.match(source, /const MAX_BULK_CRAFT_QUANTITY = 256;/);
    assert.match(source, /request\.quantity > MAX_BULK_CRAFT_QUANTITY/);
    assert.match(source, /Bulk craft quantity must be between 1 and \$\{MAX_BULK_CRAFT_QUANTITY\}\./);
    assert.match(source, /for \(let i = 0; i < request\.quantity; i\+\+\)/);
    assert.match(source, /sessionConsumedIds = resolved\.value\.sessionConsumedIds;/);
});

test("server approvals reject live operations instead of overwriting them", async () => {
    const source = await readFile(new URL("../betterCrafting.ts", import.meta.url), "utf8");

    assert.match(source, /private getLiveServerOperation\(playerKey: number\): IServerCraftOperation \| undefined \{/);
    assert.match(source, /private rejectLiveOperation\(/);
    assert.match(source, /message: "A previous crafting batch is still active\."/);
    assert.match(source, /kind: "vanillaBypass" \}, key\)\) return;/);
    assert.match(source, /kind: "craft" \}, key\)\) return;/);
    assert.match(source, /kind: "bulkCraft" \}, key\)\) return;/);
    assert.match(source, /kind: "dismantle" \}, key\)\) return;/);
});

test("server action wiring consumes exact operation fingerprints", async () => {
    const source = await readFile(new URL("../betterCrafting.ts", import.meta.url), "utf8");
    const consumeStart = source.indexOf("private consumeServerOperation(");
    const consumeEnd = source.indexOf("// ── Panel management", consumeStart);
    const consumeSource = source.slice(consumeStart, consumeEnd);

    assert.match(consumeSource, /this\.serverCraftOperations\.consume\(key, fingerprint\)/);
    assert.match(consumeSource, /let fingerprint: BetterCraftingActionFingerprint \| undefined/);
    assert.match(consumeSource, /const target = isItemArg\(args\[0\]\) \? args\[0\] : undefined;/);
    assert.match(consumeSource, /requiredItemId: getItemId\(requiredItem\)/);
});

test("multiplayer requests and responses enforce the 1.8.0 protocol", async () => {
    const protocolSource = await readFile(new URL("../src/multiplayer/BetterCraftingProtocol.ts", import.meta.url), "utf8");
    const runtimeSource = await readFile(new URL("../betterCrafting.ts", import.meta.url), "utf8");
    const dialogSource = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    assert.match(protocolSource, /BETTER_CRAFTING_PROTOCOL_VERSION = "1\.8\.0"/);
    assert.match(runtimeSource, /private rejectProtocolMismatch\(/);
    assert.match(runtimeSource, /approval\.protocolVersion !== BETTER_CRAFTING_PROTOCOL_VERSION/);
    assert.match(runtimeSource, /status\.protocolVersion !== BETTER_CRAFTING_PROTOCOL_VERSION/);
    assert.match(dialogSource, /protocolVersion: BETTER_CRAFTING_PROTOCOL_VERSION/);
});

test("bulk approval reuses request-local matching item cache while preserving exact simulation", async () => {
    const source = await readFile(new URL("../betterCrafting.ts", import.meta.url), "utf8");
    const bulkStart = source.indexOf("public processBulkCraftRequest(");
    const bulkEnd = source.indexOf("/**\r\n     * Server-side: validates the dismantle request", bulkStart);
    const bulkSource = source.slice(bulkStart, bulkEnd);

    assert.match(source, /type MatchingItemCache = Map<string, Item\[]>;/);
    assert.match(source, /function getMatchingItemCacheKey\(type: ItemType \| ItemTypeGroup\): string \{/);
    assert.match(source, /private findMatchingItems\(player: Player, type: ItemType \| ItemTypeGroup, cache\?: MatchingItemCache\): Item\[] \{/);
    assert.match(bulkSource, /const matchingItemCache = new Map<string, Item\[]>\(\);/);
    assert.match(bulkSource, /for \(let i = 0; i < request\.quantity; i\+\+\) \{/);
    assert.match(bulkSource, /this\.resolveBulkSelection\(player, request, sessionConsumedIds, matchingItemCache\)/);
    assert.doesNotMatch(bulkSource, /Math\.min\(request\.quantity/);
});

test("bulk abort hooks cover movement damage and user stop", async () => {
    const source = await readFile(new URL("../betterCrafting.ts", import.meta.url), "utf8");

    assert.match(source, /if \(fromTile !== toTile\) this\.abortBulkCraft\("movement"\);/);
    assert.match(source, /this\.abortBulkCraft\("damage"\);/);
    assert.match(source, /this\.panel\?\.setBulkAbortCallback\(\(\) => \{[\s\S]*this\.abortBulkCraft\("user_stop"\);/);
});

test("dialog hardening preserves manual dismantle exclusions and strict quantity input", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    assert.match(source, /private dismantleTargetsManuallyEdited = false;/);
    assert.match(source, /if \(this\.shouldReselectSection\("dismantle", -1, "consumed"\) && !this\.dismantleTargetsManuallyEdited\) \{/);
    assert.match(source, /this\.dismantleTargetsManuallyEdited = true;/);
    assert.match(source, /this\.dismantleTargetsManuallyEdited = false;/);
    assert.match(source, /const raw = this\.bulkQtyInputEl!\.value\.trim\(\);/);
    assert.ok(source.includes("const v = /^\\d+$/.test(raw) ? Number(raw) : NaN;"));
    assert.doesNotMatch(source, /parseInt\(this\.bulkQtyInputEl!\.value, 10\)/);
});

test("dialog matching uses id set dedup and leaves sorting to section sorter", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");
    const matchStart = source.indexOf("private findMatchingItems(type: ItemType | ItemTypeGroup): Item[] {");
    const matchEnd = source.indexOf("// ── Craft action", matchStart);
    const matchSource = source.slice(matchStart, matchEnd);

    assert.match(matchSource, /const seenIds = new Set/);
    assert.match(matchSource, /seenIds\.has\(itemId\)/);
    assert.doesNotMatch(matchSource, /result\.includes\(item\)/);
    assert.doesNotMatch(matchSource, /\.sort\(/);
});

test("split component checks are inlined through shared split-consumption helper", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    assert.doesNotMatch(source, /private isSplitComponent\(/);
    assert.doesNotMatch(source, /this\.isSplitComponent\(/);
    assert.match(source, /isSplitConsumption\(component\.requiredAmount, component\.consumedAmount\)/);
    assert.match(source, /isSplitConsumption\(comp\.requiredAmount, comp\.consumedAmount\)/);
});

test("bulk durability limits only preserve one use when Protect remains enabled", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    assert.match(source, /const preserveDurability = this\.bulkPreserveDurabilityBySlot\.get\(i\) !== false;/);
    assert.match(source, /if \(comp\.consumedAmount > 0\) continue;/);
    assert.match(source, /const pinned = this\.bulkPinnedToolSelections\.get\(slotIndex\) \?\? \[\];/);
    assert.match(source, /if \(pinned\.length > 0\) \{/);
});

test("bulk limit updates reuse a shared snapshot instead of recomputing max twice", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    assert.match(source, /private computeBulkUiLimits\(\): IBulkLimitSnapshot \{/);
    assert.match(source, /const limits = this\.computeBulkUiLimits\(\);/);
    assert.match(source, /this\.updateBulkMaxDisplay\(limits\);/);
    assert.match(source, /this\.updateBulkCraftBtnState\(limits\);/);
    assert.match(source, /const materialIterationCap = this\.safeCraftingEnabled/);
    assert.doesNotMatch(source, /for \(let i = 0; i < 9999; i\+\+\)/);
    assert.doesNotMatch(source, /return \{ staminaMax, materialMax, durabilityMax \};\s*\/\//);
});

test("section filters drive visible item ordering and active reselection", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");
    const sortChangeBody = source.match(/sort\.addEventListener\("change", \(\) => \{([\s\S]*?)\n        \}\);/)?.[1] ?? "";
    const directionClickBody = source.match(/direction\.addEventListener\("click", \(\) => \{([\s\S]*?)\n        \}\);/)?.[1] ?? "";

    assert.match(source, /private getFilteredSortedSectionItems\(/);
    assert.match(source, /ItemSort\.createSorter\(state\.sort, state\.sortDirection\)/);
    assert.match(source, /private pendingSectionReselectKeys: Set<string> = new Set\(\);/);
    assert.match(source, /private pendingSortReselectKeys: Set<string> = new Set\(\);/);
    assert.match(source, /private getDefaultSectionSortDirection\(sort: ContainerSort\): SortDirection \{/);
    assert.match(source, /sort === ContainerSort\.Quality[\s\S]*SortDirection\.Descending[\s\S]*SortDirection\.Ascending/);
    assert.match(source, /private shouldSortReselectSection\(view: SectionView, slotIndex: number, semantic: SectionSemantic\): boolean \{/);
    assert.match(source, /view === "normal"[\s\S]*view === "bulk" && slotIndex >= 0 && \(semantic === "used" \|\| semantic === "tool"\)[\s\S]*view === "dismantle" && slotIndex === -2 && semantic === "tool"/);
    assert.match(source, /private normalizeNormalSelectionsForRender\(\): void \{/);
    assert.match(source, /this\.normalizeNormalSelectionsForRender\(\);/);
    assert.match(source, /private normalizeBulkSelectionsForRender\(\): void \{/);
    assert.match(source, /this\.normalizeBulkSelectionsForRender\(\);/);
    assert.match(source, /this\.dismantleExcludedIds\.clear\(\);/);
    assert.match(source, /if \(this\.isTypingInEditableControl\(e\.target\)\) return;/);
    assert.match(source, /filter\.addEventListener\("input", \(\) => \{[\s\S]*this\.pendingSectionReselectKeys\.add\(key\);[\s\S]*rebuild\(\);/);
    assert.match(sortChangeBody, /const selectedSort = Number\(sort\.value\) as ContainerSort;/);
    assert.match(sortChangeBody, /state\.sort = selectedSort;/);
    assert.match(sortChangeBody, /state\.sortDirection = this\.getDefaultSectionSortDirection\(selectedSort\);/);
    assert.match(sortChangeBody, /this\.shouldSortReselectSection\(view, slotIndex, semantic\)/);
    assert.match(sortChangeBody, /this\.pendingSortReselectKeys\.add\(key\);/);
    assert.doesNotMatch(sortChangeBody, /pendingSectionReselectKeys\.add\(key\)/);
    assert.doesNotMatch(directionClickBody, /pendingSortReselectKeys\.add\(key\)/);
    assert.doesNotMatch(directionClickBody, /pendingSectionReselectKeys\.add\(key\)/);
    assert.match(source, /direction\.textContent = "↕";/);
    assert.doesNotMatch(source, /direction\.textContent = state\.sortDirection === SortDirection\.Descending/);
});

test("normal craft auto-fill selects from rendered sorted section candidates", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");
    const updateStart = source.indexOf("public updateRecipe(itemType: number, clearResults = true, preserveScroll = false) {");
    const updateEnd = source.indexOf("public refreshNormalCraftView", updateStart);
    const updateSource = source.slice(updateStart, updateEnd);

    assert.match(updateSource, /const items = this\.getFilteredSortedSectionItems\("normal", -1, "base", this\.findMatchingItems\(this\.recipe\.baseComponent\)\);/);
    assert.match(updateSource, /const usedItems = this\.getFilteredSortedSectionItems\("normal", i, "used", this\.findMatchingItems\(component\.type\)\);/);
    assert.match(updateSource, /const consumedItems = this\.getFilteredSortedSectionItems\("normal", i, "consumed", this\.findMatchingItems\(component\.type\)\);/);
    assert.match(updateSource, /this\.repairSplitSelection\(i, component, usedItems, consumedItems, pendingSplitIds\?\.get\(i\)\)/);
    assert.match(updateSource, /const semantic: SectionSemantic = component\.consumedAmount <= 0 \? "tool" : "consumed";/);
    assert.match(updateSource, /const items = this\.getFilteredSortedSectionItems\("normal", i, semantic, this\.findMatchingItems\(component\.type\)\);/);
    assert.doesNotMatch(updateSource, /const items = this\.findMatchingItems\(component\.type\);/);
});

test("filter inputs do not update mod-level hotkey state", async () => {
    const source = await readFile(new URL("../betterCrafting.ts", import.meta.url), "utf8");

    assert.match(source, /private isTypingInEditableControl\(target: EventTarget \| null = document\.activeElement\): boolean \{/);
    assert.match(source, /if \(this\.isTypingInEditableControl\(\)\) return false;/);
    assert.match(source, /private onKeyDown = \(e: KeyboardEvent\) => \{\s+if \(this\.isTypingInEditableControl\(e\.target\)\) return;/);
});

test("bulk consumed and base sections reserve pinned nonconsumed selections", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    assert.match(source, /private getBulkReservedNonconsumedIds\(\): Set<number> \{/);
    assert.match(source, /addSelectionIds\(this\.bulkPinnedUsedSelections\);[\s\S]*addSelectionIds\(this\.bulkPinnedToolSelections\);/);
    assert.match(source, /const isConsumedSide = sectionSemantic === "base" \|\| semantic === "consumed";/);

    assert.match(source, /this\.bulkPinnedUsedSelections\.set\(/);
    assert.match(source, /this\.bulkPinnedToolSelections\.set\(/);
    assert.match(source, /!reservedNonconsumedIds\.has\(itemId\)/);
});

test("bulk nonconsumed selection changes rebuild consumed and base sections", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    assert.match(source, /this\.bulkPinnedUsedSelections\.set\(slotIndex, \[\.\.\.selected\]\);\s*this\.setExplicitSelection\("bulk", slotIndex, "used", "used", selected\);\s*this\.buildBulkContent\(false, true\);/);
    assert.match(source, /this\.bulkPinnedToolSelections\.set\(slotIndex, selected\);\s*this\.setExplicitSelection\("bulk", slotIndex, "tool", "tool", selected\);\s*this\.buildBulkContent\(false, true\);/);
    assert.match(source, /this\.bulkExcludedIds\.set\(slotIndex, excludedSet\);\s*this\.buildBulkContent\(false, true\);/);
    assert.doesNotMatch(source, /let needsRebuild = false;/);
});

test("crafting selections reserve duplicate item ids across roles", async () => {
    const dialogSource = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");
    const runtimeSource = await readFile(new URL("../betterCrafting.ts", import.meta.url), "utf8");

    assert.match(dialogSource, /type SelectionReservationRole = "base" \| "consumed" \| "used" \| "tool" \| "required" \| "target" \| "excluded";/);
    assert.match(dialogSource, /private explicitSelections: Map<string, IExplicitSelection> = new Map\(\);/);
    assert.match(dialogSource, /private collectExplicitReservations\(entries: Array<\[string, IExplicitSelection\]>\): Map<number, SelectionReservationRole> \{/);
    assert.match(dialogSource, /private normalRenderReservations: Map<number, SelectionReservationRole> = new Map\(\);/);
    assert.match(dialogSource, /this\.normalRenderReservations = this\.collectExplicitReservations\(explicitEntries\);/);
    assert.match(dialogSource, /this\.setExplicitSelection\("normal", slotIndex, semantic,/);
    assert.match(dialogSource, /this\.reserveItemsForRole\(this\.normalRenderReservations, repaired, role\);/);
    assert.match(dialogSource, /this\.getReservationRoleLabel\(conflictRole\)/);
    assert.match(dialogSource, /this\.selectedItems\.set\(slotIndex, selected\);\s*this\.setExplicitSelection\("normal", slotIndex, semantic, semantic === "tool" \? "tool" : semantic === "base" \? "base" : "consumed", selected\);\s*this\.rebuildNormalContent\(false\);/);
    assert.match(dialogSource, /this\.hasDuplicateIds\(selectedIdsForRequest\)/);
    assert.match(dialogSource, /this\.getSelectionFailureMessage\(\{ reason: "duplicateSelection" \}\)/);

    assert.match(runtimeSource, /if \(reservedIds\.has\(itemId\)\) \{/);
    assert.match(runtimeSource, /failure: this\.createSelectionFailure\("duplicateSelection"/);
});

test("normal craft reserves used and tool selections before consumed defaults", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    const splitRepairStart = source.indexOf("private repairSplitSelection(");
    const splitRepairEnd = source.indexOf("private normalizeNormalSelectionsForRender", splitRepairStart);
    const splitRepairSource = source.slice(splitRepairStart, splitRepairEnd);
    assert.match(splitRepairSource, /usedCandidates: readonly Item\[\],[\s\S]*consumedCandidates: readonly Item\[\],/);
    assert.match(splitRepairSource, /return repairSplitSelection\(component, current, usedCandidates, consumedCandidates, getItemId\);/);

    const normalizeStart = source.indexOf("private normalizeNormalSelectionsForRender(): void {");
    const normalizeEnd = source.indexOf("private reportSelectionUnavailable", normalizeStart);
    const normalizeSource = source.slice(normalizeStart, normalizeEnd);
    assert.match(normalizeSource, /this\.shouldReselectSectionForSort\("normal", slotIndex, semantic\)/);
    assert.match(normalizeSource, /this\.clearSectionSortReselect\("normal", slotIndex, semantic\);/);
    assert.ok(normalizeSource.indexOf('repairRole(i, "used", "used"')
        < normalizeSource.indexOf('repairRole(i, "consumed", "consumed"'));
    assert.ok(normalizeSource.indexOf('repairRole(i, "tool", "tool"')
        < normalizeSource.indexOf('repairRole(i, "consumed", "consumed"'));
});

test("normal section counters render from current selected counts", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    assert.match(source, /private getSelectedCountForSection\(slotIndex: number, semantic: SectionSemantic\): number \{/);
    assert.match(source, /counter\.setText\(TranslationImpl\.generator\(`\$\{this\.getSelectedCountForSection\(-1, "base"\)\}\/1`\)\);/);
    assert.match(source, /counter\.setText\(TranslationImpl\.generator\(`\$\{this\.getSelectedCountForSection\(index, semantic\)\}\/\$\{maxSelect\}`\)\);/);
    assert.match(source, /const count = this\.getSelectedCountForSection\(slotIndex, semantic\);/);
});

test("closing crafting clears per-window selections exclusions reservations and filters", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    const resetStart = source.indexOf("private resetWindowSessionState(): void {");
    const resetEnd = source.indexOf("private canAccessElements", resetStart);
    const resetSource = source.slice(resetStart, resetEnd);
    assert.match(resetSource, /this\.selectedItems\.clear\(\);/);
    assert.match(resetSource, /this\.splitSelectedItems\.clear\(\);/);
    assert.match(resetSource, /this\._pendingSelectionIds = null;/);
    assert.match(resetSource, /this\._pendingSplitSelectionIds = null;/);
    assert.match(resetSource, /this\.explicitSelections\.clear\(\);/);
    assert.match(resetSource, /this\.normalRenderReservations\.clear\(\);/);
    assert.match(resetSource, /this\.sectionCounters\.clear\(\);/);
    assert.match(resetSource, /this\.pendingSectionReselectKeys\.clear\(\);/);
    assert.match(resetSource, /this\.pendingSortReselectKeys\.clear\(\);/);
    assert.match(resetSource, /this\.clearSectionFilterStates\(\);/);
    assert.match(resetSource, /this\.bulkExcludedIds\.clear\(\);/);
    assert.match(resetSource, /this\.bulkPinnedToolSelections\.clear\(\);/);
    assert.match(resetSource, /this\.bulkPinnedUsedSelections\.clear\(\);/);
    assert.match(resetSource, /this\.bulkQuantity = 1;/);
    assert.match(resetSource, /this\.dismantleExcludedIds\.clear\(\);/);
    assert.match(resetSource, /this\.dismantleRequiredSelection = undefined;/);
    assert.match(source, /public hidePanel\(\) \{[\s\S]*this\.resetWindowSessionState\(\);/);
});

test("fresh crafting sections default to best for crafting after reset", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    assert.match(source, /private clearSectionFilterStates\(\): void \{[\s\S]*this\.sectionFilterStates\.clear\(\);/);
    assert.match(source, /sort: ContainerSort\.BestForCrafting,\s+sortDirection: this\.getDefaultSectionSortDirection\(ContainerSort\.BestForCrafting\),/);
    assert.match(source, /state\.sort === ContainerSort\.Quality[\s\S]*compareQuality\(a, b, state\.sortDirection\)/);
    assert.match(source, /public showPanel\(\) \{[\s\S]*if \(!wasVisible\) \{[\s\S]*this\.clearSectionFilterStates\(\);/);
});

test("bulk and dismantle reserve nonconsumed selections before consumed targets", async () => {
    const dialogSource = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");
    const runtimeSource = await readFile(new URL("../betterCrafting.ts", import.meta.url), "utf8");

    assert.match(dialogSource, /const preReservedUsedSelections = new Map<number, Item\[\]>\(\);/);
    assert.match(dialogSource, /const preReservedToolSelections = new Map<number, Item\[\]>\(\);/);
    assert.match(dialogSource, /preReservedUsedSelections\.set\(i, resolvedUsed\);/);
    assert.match(dialogSource, /preReservedToolSelections\.set\(i, resolvedPinned\);/);
    assert.match(dialogSource, /const preReserved = preReservedToolSelections\.get\(slotIndex\);/);
    assert.match(dialogSource, /this\.shouldReselectSectionForSort\("bulk", slotIndex, semantic\)/);
    assert.match(dialogSource, /this\.clearSectionSortReselect\("bulk", slotIndex, semantic\);/);
    assert.match(dialogSource, /this\.shouldReselectSectionForSort\("dismantle", -2, "tool"\)/);
    assert.match(dialogSource, /this\.clearSectionSortReselect\("dismantle", -2, "tool"\);/);
    assert.match(dialogSource, /private isIncludedDismantleTargetItem\(item: Item\): boolean \{/);
    assert.match(dialogSource, /const lockedByRequired = this\.isReservedDismantleRequiredItem\(item\);/);
    assert.match(dialogSource, /targetItemIds\.includes\(requiredItemId\)/);

    assert.match(runtimeSource, /const preReservedUsedSelections = new Map<number, Item\[\]>\(\);/);
    assert.match(runtimeSource, /const preReservedToolSelections = new Map<number, Item\[\]>\(\);/);
    assert.match(runtimeSource, /preReservedUsedSelections\.set\(i, resolvedUsed\.value\.slice\(0, usedCount\)\);/);
    assert.match(runtimeSource, /preReservedToolSelections\.set\(i, resolvedPinned\.value\.slice\(0, component\.requiredAmount\)\);/);
    assert.match(runtimeSource, /if \(request\.requiredItemId !== undefined && request\.targetItemIds\.includes\(request\.requiredItemId\)\) return;/);
});

test("new selections are promoted to the front and selection order is preserved through refresh", async () => {
    const source = await readFile(new URL("../src/BetterCraftingDialog.ts", import.meta.url), "utf8");

    assert.match(source, /selected\.unshift\(item\);/);
    assert.match(source, /target\.unshift\(item\);/);
    assert.match(source, /this\.bulkPinnedUsedSelections\.set\(slotIndex, \[\.\.\.selected\]\);/);
    assert.match(source, /this\._pendingSelectionIds = this\.collectCurrentNormalSelectionIds\(\);/);
    assert.match(source, /this\._pendingSplitSelectionIds = this\.collectCurrentSplitSelectionIds\(\);/);
    assert.doesNotMatch(source, /private scrollRestoreGeneration = 0;/);
    assert.doesNotMatch(source, /setTimeout\(applyRestore, 0\);/);
});
