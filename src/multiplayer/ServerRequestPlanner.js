define(["require", "exports", "../craftingSelection", "../crafting/BulkCandidateOrder", "../crafting/BulkSelectionPolicy", "./BetterCraftingProtocol"], function (require, exports, craftingSelection_1, BulkCandidateOrder_1, BulkSelectionPolicy_1, BetterCraftingProtocol_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ServerRequestPlanner = void 0;
    class ServerRequestPlanner {
        constructor(adapters, maxBulkQuantity = 256) {
            this.adapters = adapters;
            this.maxBulkQuantity = maxBulkQuantity;
            this.bulkSelectionPolicy = new BulkSelectionPolicy_1.BulkSelectionPolicy();
        }
        validate(kind, request) {
            if (kind === "dismantle") {
                return (0, BetterCraftingProtocol_1.isValidDismantleRequestPayload)(request)
                    ? undefined
                    : { message: "Malformed dismantle request payload." };
            }
            if (kind !== "bulkCraft")
                return;
            const bulkRequest = request;
            if (!Number.isInteger(bulkRequest?.quantity)
                || bulkRequest.quantity <= 0
                || bulkRequest.quantity > this.maxBulkQuantity) {
                return { message: `Bulk craft quantity must be between 1 and ${this.maxBulkQuantity}.` };
            }
            const recipe = this.adapters.getRecipe(bulkRequest.itemType);
            if (!recipe)
                return { message: "No recipe was found for that craft request." };
            return (0, BetterCraftingProtocol_1.isValidBulkCraftRequestPayload)(bulkRequest, recipe.components.length)
                ? undefined
                : { message: "Malformed bulk craft request payload." };
        }
        plan(player, kind, request) {
            switch (kind) {
                case "craft": return this.planCraft(player, request);
                case "bulkCraft": return this.planBulkCraft(player, request);
                case "dismantle": return this.planDismantle(player, request);
                case "vanillaBypass": return this.planVanillaBypass(request);
            }
        }
        planCraft(player, request) {
            const resolved = this.resolveCraftSelection(player, request);
            if (!resolved.value)
                return this.failed("Craft request", request.requestId, resolved.failure, "Your crafting selection is no longer valid.");
            return {
                actions: [{
                        kind: "craft",
                        itemType: request.itemType,
                        requiredItemIds: resolved.value.required.map(item => this.adapters.getItemId(item)),
                        consumedItemIds: resolved.value.consumed.map(item => this.adapters.getItemId(item)),
                        baseItemId: resolved.value.base === undefined ? undefined : this.adapters.getItemId(resolved.value.base),
                    }],
                actionCount: 1,
            };
        }
        planBulkCraft(player, request) {
            const policyInput = this.createBulkPolicyInput(player, request, new Set(), new Map());
            const plan = policyInput.value ? this.bulkSelectionPolicy.plan(policyInput.value, request.quantity) : undefined;
            if (!plan?.ok) {
                const failure = policyInput.failure ?? (plan?.failure
                    ? this.adapters.createSelectionFailure(plan.failure.reason, plan.failure)
                    : this.adapters.createSelectionFailure("itemUnavailable", { requestedItemIds: [], candidateItemIds: [] }));
                return this.failed("Bulk craft request", request.requestId, failure, failure.message);
            }
            return {
                actions: plan.iterations.map(resolved => ({
                    kind: "craft",
                    itemType: request.itemType,
                    requiredItemIds: resolved.required.map(item => this.adapters.getItemId(item)),
                    consumedItemIds: resolved.consumed.map(item => this.adapters.getItemId(item)),
                    baseItemId: resolved.base === undefined ? undefined : this.adapters.getItemId(resolved.base),
                })),
                actionCount: request.quantity,
            };
        }
        planDismantle(player, request) {
            if (!this.adapters.getDismantle(request.itemType))
                return { message: "No dismantle data was found for that item." };
            const targets = this.resolveDismantleTargets(player, request);
            if (!targets?.length)
                return { message: "Your dismantle targets are no longer valid." };
            return {
                actions: targets.map(target => ({
                    kind: "dismantle",
                    itemType: request.itemType,
                    targetItemId: this.adapters.getItemId(target),
                    requiredItemId: request.requiredItemId,
                })),
                actionCount: targets.length,
            };
        }
        planVanillaBypass(request) {
            if (!this.adapters.getRecipe(request.itemType))
                return { message: "No recipe was found for that vanilla bypass request." };
            return {
                actions: [{
                        kind: "craft",
                        itemType: request.itemType,
                        requiredItemIds: request.requiredItemIds,
                        consumedItemIds: request.consumedItemIds,
                        baseItemId: request.baseItemId,
                    }],
                actionCount: 1,
            };
        }
        resolveCraftSelection(player, request) {
            const recipe = this.adapters.getRecipe(request.itemType);
            if (!recipe)
                return { failure: this.failure("itemUnavailable", { requestedItemIds: [], candidateItemIds: [] }) };
            const selections = this.buildSlotSelectionMap(request.slotSelections);
            const reservedIds = new Set();
            const resolvedSelections = [];
            for (let slotIndex = 0; slotIndex < recipe.components.length; slotIndex++) {
                const component = recipe.components[slotIndex];
                const selectedIds = selections.get(slotIndex) ?? [];
                if (selectedIds.length < component.requiredAmount) {
                    return { failure: this.failure("missingSelection", {
                            slotIndex,
                            itemTypeOrGroup: component.type,
                            requestedItemIds: selectedIds,
                            candidateItemIds: this.ids(this.adapters.findMatchingItems(player, component.type)),
                        }) };
                }
                const resolved = this.resolveSelectedItems(player, component.type, selectedIds, reservedIds, { slotIndex });
                if (!resolved.value || resolved.value.length < component.requiredAmount)
                    return { failure: resolved.failure };
                resolvedSelections.push((0, craftingSelection_1.partitionSelectedItems)(resolved.value, component.requiredAmount, component.consumedAmount).required);
            }
            let base;
            if (recipe.baseComponent !== undefined) {
                if (request.baseItemId === undefined) {
                    return { failure: this.failure("missingSelection", {
                            slotIndex: -1,
                            itemTypeOrGroup: recipe.baseComponent,
                            candidateItemIds: this.ids(this.adapters.findMatchingItems(player, recipe.baseComponent)),
                        }) };
                }
                const resolved = this.resolveSelectedItems(player, recipe.baseComponent, [request.baseItemId], reservedIds, {
                    slotIndex: -1,
                    failureReason: "baseUnavailable",
                });
                if (!resolved.value?.length)
                    return { failure: resolved.failure };
                base = resolved.value[0];
            }
            const payload = (0, craftingSelection_1.buildCraftExecutionPayload)(resolvedSelections, (_, slotIndex) => recipe.components[slotIndex]);
            return { value: { required: payload.required, consumed: payload.consumed, base } };
        }
        resolveSelectedItems(player, type, itemIds, reservedIds, options = {}) {
            const candidates = this.adapters.findMatchingItems(player, type, options.cache);
            const candidateItemIds = this.ids(candidates);
            const byId = new Map();
            for (const candidate of candidates) {
                const id = this.adapters.getItemId(candidate);
                if (id !== undefined && !byId.has(id))
                    byId.set(id, candidate);
            }
            const resolved = [];
            for (const itemId of itemIds) {
                if (reservedIds.has(itemId))
                    return { failure: this.failure("duplicateSelection", { slotIndex: options.slotIndex, itemTypeOrGroup: type, requestedItemIds: [...itemIds], candidateItemIds }) };
                const item = byId.get(itemId);
                if (!item)
                    return { failure: this.failure(options.failureReason ?? "itemUnavailable", { slotIndex: options.slotIndex, itemTypeOrGroup: type, requestedItemIds: [...itemIds], candidateItemIds }) };
                if (this.adapters.isProtected(item) && !options.allowProtectedItems)
                    return { failure: this.failure("itemProtected", { slotIndex: options.slotIndex, itemTypeOrGroup: type, requestedItemIds: [...itemIds], candidateItemIds }) };
                reservedIds.add(itemId);
                resolved.push(item);
            }
            return { value: resolved };
        }
        createBulkPolicyInput(player, request, permanentlyConsumedIds, cache) {
            const recipe = this.adapters.getRecipe(request.itemType);
            if (!recipe)
                return { failure: this.failure("itemUnavailable", { requestedItemIds: [], candidateItemIds: [] }) };
            const expectedSections = [];
            if (recipe.baseComponent !== undefined)
                expectedSections.push({ slotIndex: -1, semantic: "base" });
            for (let slotIndex = 0; slotIndex < recipe.components.length; slotIndex++) {
                const component = recipe.components[slotIndex];
                if ((0, craftingSelection_1.isSplitConsumption)(component.requiredAmount, component.consumedAmount)) {
                    expectedSections.push({ slotIndex, semantic: "consumed" }, { slotIndex, semantic: "used" });
                }
                else {
                    expectedSections.push({ slotIndex, semantic: component.consumedAmount > 0 ? "consumed" : "tool" });
                }
            }
            const excludedIds = new Set(request.excludedIds);
            const validated = (0, BulkCandidateOrder_1.validateBulkCandidateOrder)({
                entries: request.candidateOrder,
                expectedSections,
                getAvailableCandidates: (slotIndex, semantic) => {
                    const type = semantic === "base" ? recipe.baseComponent : recipe.components[slotIndex]?.type;
                    return type === undefined ? [] : this.adapters.findMatchingItems(player, type, cache);
                },
                excludedIds,
                allowProtectedItems: request.allowProtectedItems,
                getId: item => this.adapters.getItemId(item),
                isProtected: item => this.adapters.isProtected(item),
            });
            if (!validated.ok) {
                const { reason, ...details } = validated.failure;
                return { failure: this.failure(reason, details) };
            }
            const section = (slotIndex, semantic) => validated.sections.get((0, BulkCandidateOrder_1.getBulkCandidateSectionKey)(slotIndex, semantic)) ?? [];
            return { value: {
                    recipe: { components: recipe.components.map(component => ({ ...component, itemTypeOrGroup: component.type })) },
                    baseCandidates: recipe.baseComponent === undefined ? undefined : section(-1, "base"),
                    candidates: (slotIndex, semantic) => section(slotIndex, semantic),
                    pinnedToolSelections: this.buildSlotSelectionMap(request.pinnedToolSelections),
                    pinnedUsedSelections: this.buildSlotSelectionMap(request.pinnedUsedSelections),
                    excludedIds,
                    permanentlyConsumedIds,
                    allowProtectedItems: request.allowProtectedItems,
                    getId: item => this.adapters.getItemId(item),
                    isProtected: item => this.adapters.isProtected(item),
                } };
        }
        resolveDismantleTargets(player, request) {
            const dismantle = this.adapters.getDismantle(request.itemType);
            if (!dismantle || (request.requiredItemId !== undefined && request.targetItemIds.includes(request.requiredItemId)))
                return;
            if (request.requiredItemId !== undefined) {
                if (dismantle.required === undefined)
                    return;
                const required = this.adapters.findMatchingItems(player, dismantle.required).find(item => this.adapters.getItemId(item) === request.requiredItemId);
                if (!required || (this.adapters.isProtected(required) && !request.allowProtectedItems))
                    return;
            }
            const byId = new Map(this.adapters.findMatchingItems(player, request.itemType).map(item => [this.adapters.getItemId(item), item]));
            const resolved = [];
            for (const itemId of request.targetItemIds) {
                const item = byId.get(itemId);
                if (!item || (this.adapters.isProtected(item) && !request.allowProtectedItems))
                    return;
                resolved.push(item);
            }
            return resolved;
        }
        buildSlotSelectionMap(selections) {
            return new Map(selections.map(selection => [selection.slotIndex, [...selection.itemIds]]));
        }
        ids(items) {
            return items.map(item => this.adapters.getItemId(item)).filter((id) => id !== undefined);
        }
        failure(reason, details) {
            return this.adapters.createSelectionFailure(reason, details);
        }
        failed(context, requestId, failure, fallback) {
            if (failure)
                this.adapters.onSelectionFailure?.(context, requestId, failure);
            return { message: failure?.message ?? fallback, selectionFailure: failure };
        }
    }
    exports.ServerRequestPlanner = ServerRequestPlanner;
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiU2VydmVyUmVxdWVzdFBsYW5uZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyJTZXJ2ZXJSZXF1ZXN0UGxhbm5lci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7O0lBbUVBLE1BQWEsb0JBQW9CO1FBRzdCLFlBQ3FCLFFBQXVELEVBQ3ZELGtCQUFrQixHQUFHO1lBRHJCLGFBQVEsR0FBUixRQUFRLENBQStDO1lBQ3ZELG9CQUFlLEdBQWYsZUFBZSxDQUFNO1lBSnpCLHdCQUFtQixHQUFHLElBQUkseUNBQW1CLEVBQUUsQ0FBQztRQUs5RCxDQUFDO1FBRUcsUUFBUSxDQUFDLElBQStCLEVBQUUsT0FBZ0I7WUFDN0QsSUFBSSxJQUFJLEtBQUssV0FBVyxFQUFFLENBQUM7Z0JBQ3ZCLE9BQU8sSUFBQSx1REFBOEIsRUFBQyxPQUFPLENBQUM7b0JBQzFDLENBQUMsQ0FBQyxTQUFTO29CQUNYLENBQUMsQ0FBQyxFQUFFLE9BQU8sRUFBRSxzQ0FBc0MsRUFBRSxDQUFDO1lBQzlELENBQUM7WUFDRCxJQUFJLElBQUksS0FBSyxXQUFXO2dCQUFFLE9BQU87WUFDakMsTUFBTSxXQUFXLEdBQUcsT0FBNEIsQ0FBQztZQUNqRCxJQUFJLENBQUMsTUFBTSxDQUFDLFNBQVMsQ0FBQyxXQUFXLEVBQUUsUUFBUSxDQUFDO21CQUNyQyxXQUFXLENBQUMsUUFBUSxJQUFJLENBQUM7bUJBQ3pCLFdBQVcsQ0FBQyxRQUFRLEdBQUcsSUFBSSxDQUFDLGVBQWUsRUFBRSxDQUFDO2dCQUNqRCxPQUFPLEVBQUUsT0FBTyxFQUFFLDZDQUE2QyxJQUFJLENBQUMsZUFBZSxHQUFHLEVBQUUsQ0FBQztZQUM3RixDQUFDO1lBQ0QsTUFBTSxNQUFNLEdBQUcsSUFBSSxDQUFDLFFBQVEsQ0FBQyxTQUFTLENBQUMsV0FBVyxDQUFDLFFBQVEsQ0FBQyxDQUFDO1lBQzdELElBQUksQ0FBQyxNQUFNO2dCQUFFLE9BQU8sRUFBRSxPQUFPLEVBQUUsNkNBQTZDLEVBQUUsQ0FBQztZQUMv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