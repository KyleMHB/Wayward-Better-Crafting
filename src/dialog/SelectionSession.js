define(["require", "exports", "../multiplayer/BetterCraftingProtocol"], function (require, exports, BetterCraftingProtocol_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.SelectionSession = void 0;
    const DEFAULT_SORT = 9;
    const DEFAULT_SORT_DIRECTION = 0;
    function uniqueIds(ids) {
        const seen = new Set();
        const result = [];
        for (const id of ids) {
            if (!Number.isInteger(id) || seen.has(id))
                continue;
            seen.add(id);
            result.push(id);
        }
        return result;
    }
    function consumedCount(component) {
        return Math.min(component.requiredAmount, Math.max(0, component.consumedAmount));
    }
    function usedCount(component) {
        return component.consumedAmount > 0
            ? Math.max(0, component.requiredAmount - consumedCount(component))
            : 0;
    }
    function sectionKey(section) {
        return JSON.stringify([
            section.view,
            section.itemType,
            section.slotIndex,
            section.semantic,
        ]);
    }
    function cloneSlots(source) {
        return [...source]
            .sort(([left], [right]) => left - right)
            .map(([slotIndex, itemIds]) => ({ slotIndex, itemIds: [...itemIds] }));
    }
    class SelectionSession {
        constructor() {
            this.mode = "craft";
            this.activeTab = "normal";
            this.itemType = 0;
            this.components = [];
            this.normalSelections = new Map();
            this.explicitSelections = new Map();
            this.explicitSequence = 0;
            this.inventorySections = new Map();
            this.availableInventorySections = new Map();
            this.inventorySectionOrder = [];
            this.sectionStates = new Map();
            this.bulkQuantity = 1;
            this.bulkExcluded = new Map();
            this.bulkPinnedTools = new Map();
            this.bulkPinnedUsed = new Map();
            this.bulkPreserveDurability = new Map();
            this.safeCrafting = true;
            this.allowProtectedBulkItems = false;
            this.dismantleQuantity = 1;
            this.dismantleTargetIds = [];
            this.dismantleExcludedIds = [];
            this.dismantleTargetsManuallyEdited = false;
            this.preserveDismantleRequiredDurability = true;
            this.allowProtectedDismantleItems = false;
        }
        static emptySnapshot() {
            return {
                mode: "craft",
                activeTab: "normal",
                itemType: 0,
                normal: { baseIds: [], slots: [] },
                bulk: {
                    quantity: 1,
                    excluded: [],
                    pinnedTools: [],
                    pinnedUsed: [],
                    preserveDurability: [],
                    safeCrafting: true,
                    allowProtectedItems: false,
                    lastFailure: undefined,
                },
                dismantle: {
                    itemType: undefined,
                    quantity: 1,
                    targetItemIds: [],
                    excludedIds: [],
                    requiredItemId: undefined,
                    targetsManuallyEdited: false,
                    preserveRequiredDurability: true,
                    allowProtectedItems: false,
                },
                sections: [],
            };
        }
        configureCraft(itemType, components, baseItemTypeOrGroup) {
            if (this.itemType !== 0 && this.itemType !== itemType) {
                this.normalSelections.clear();
                this.bulkExcluded.clear();
                this.bulkPinnedTools.clear();
                this.bulkPinnedUsed.clear();
                this.bulkPreserveDurability.clear();
                this.lastBulkFailure = undefined;
            }
            this.itemType = itemType;
            this.components = components.map(component => ({ ...component }));
            this.baseItemTypeOrGroup = baseItemTypeOrGroup;
            this.inventorySections.clear();
            this.availableInventorySections.clear();
            this.inventorySectionOrder = [];
        }
        configureBulk(itemType, quantity = 1) {
            this.itemType = itemType;
            this.bulkQuantity = Math.max(1, Math.trunc(quantity));
        }
        configureDismantle(itemType, quantity = 1) {
            if (this.dismantleItemType !== undefined && this.dismantleItemType !== itemType) {
                this.dismantleTargetIds = [];
                this.dismantleExcludedIds = [];
                this.dismantleRequiredItemId = undefined;
                this.dismantleTargetsManuallyEdited = false;
            }
            this.mode = "dismantle";
            this.dismantleItemType = itemType;
            this.dismantleQuantity = Math.max(1, Math.trunc(quantity));
        }
        setMode(mode) { this.mode = mode; }
        setActiveTab(tab) { this.activeTab = tab; }
        setNormalSelection(slotIndex, semantic, itemIds) {
            const section = this.getSectionIdentity("normal", slotIndex, semantic);
            const key = sectionKey(section);
            const ids = uniqueIds(itemIds);
            this.normalSelections.set(key, ids);
            if (ids.length === 0) {
                this.explicitSelections.delete(key);
            }
            else {
                this.explicitSelections.set(key, { section, itemIds: ids, role: semantic, sequence: ++this.explicitSequence });
            }
        }
        setBulkExcluded(slotIndex, itemIds) {
            this.bulkExcluded.set(slotIndex, uniqueIds(itemIds));
        }
        setBulkPinnedSelection(slotIndex, semantic, itemIds) {
            const target = semantic === "used" ? this.bulkPinnedUsed : this.bulkPinnedTools;
            const ids = uniqueIds(itemIds);
            target.set(slotIndex, ids);
            const section = this.getSectionIdentity("bulk", slotIndex, semantic);
            const key = sectionKey(section);
            if (ids.length === 0) {
                this.explicitSelections.delete(key);
            }
            else {
                this.explicitSelections.set(key, { section, itemIds: ids, role: semantic, sequence: ++this.explicitSequence });
            }
        }
        setBulkPreserveDurability(slotIndex, preserve) {
            this.bulkPreserveDurability.set(slotIndex, preserve);
        }
        setBulkQuantity(quantity) { this.bulkQuantity = Math.max(1, Math.trunc(quantity)); }
        setSafeCrafting(enabled) { this.safeCrafting = enabled; }
        setAllowProtectedBulkItems(allow) { this.allowProtectedBulkItems = allow; }
        setBulkResolutionFailure(message) { this.lastBulkFailure = message; }
        setDismantleTargets(itemIds, manuallyEdited = true) {
            this.dismantleTargetIds = uniqueIds(itemIds);
            this.dismantleTargetsManuallyEdited = manuallyEdited;
        }
        setDismantleExcluded(itemIds) { this.dismantleExcludedIds = uniqueIds(itemIds); }
        setDismantleRequiredSelection(itemId) { this.dismantleRequiredItemId = itemId; }
        setPreserveDismantleRequiredDurability(preserve) { this.preserveDismantleRequiredDurability = preserve; }
        setAllowProtectedDismantleItems(allow) { this.allowProtectedDismantleItems = allow; }
        setFilter(view, slotIndex, semantic, filterText) {
            const state = this.getSectionState(view, slotIndex, semantic);
            state.filterText = filterText;
            state.pendingFilterReselect = true;
        }
        setSort(view, slotIndex, semantic, sort, sortDirection) {
            const state = this.getSectionState(view, slotIndex, semantic);
            state.sort = sort;
            state.sortDirection = sortDirection;
            state.pendingSortReselect = this.shouldSortReselect(view, slotIndex, semantic);
        }
        setSortDirection(view, slotIndex, semantic, sortDirection) {
            this.getSectionState(view, slotIndex, semantic).sortDirection = sortDirection;
        }
        refresh(inventory) {
            this.itemType = inventory.itemType;
            this.components = inventory.components.map(component => ({ ...component }));
            this.baseItemTypeOrGroup = inventory.baseItemTypeOrGroup;
            this.inventorySections.clear();
            this.availableInventorySections.clear();
            this.inventorySectionOrder = inventory.sections.map(section => ({
                ...section,
                itemIds: uniqueIds(section.itemIds),
                availableItemIds: section.availableItemIds === undefined ? undefined : uniqueIds(section.availableItemIds),
            }));
            for (const section of this.inventorySectionOrder) {
                const key = sectionKey({ ...section, itemType: inventory.itemType });
                this.inventorySections.set(key, [...section.itemIds]);
                this.availableInventorySections.set(key, [...(section.availableItemIds ?? section.itemIds)]);
            }
            this.repairNormalSelections();
            this.repairBulkSelections();
            this.repairDismantleSelections();
            return this.snapshot();
        }
        serializeCraft(requestId) {
            const slotSelections = [];
            for (const component of this.components) {
                const consumed = this.getNormalIds(component.slotIndex, component.consumedAmount <= 0 ? "tool" : "consumed");
                const used = usedCount(component) > 0 ? this.getNormalIds(component.slotIndex, "used") : [];
                const selected = component.consumedAmount > 0 ? [...consumed, ...used] : consumed;
                if (selected.length < component.requiredAmount) {
                    return {
                        reason: "itemUnavailable",
                        slotIndex: component.slotIndex,
                        itemTypeOrGroup: component.itemTypeOrGroup,
                        requestedItemIds: selected,
                        candidateItemIds: this.getComponentCandidateIds(component),
                    };
                }
                slotSelections.push({ slotIndex: component.slotIndex, itemIds: selected.slice(0, component.requiredAmount) });
            }
            let baseItemId;
            if (this.baseItemTypeOrGroup !== undefined) {
                baseItemId = this.getNormalIds(-1, "base")[0];
                if (baseItemId === undefined) {
                    return {
                        reason: "baseUnavailable",
                        slotIndex: -1,
                        itemTypeOrGroup: this.baseItemTypeOrGroup,
                        candidateItemIds: this.getCandidates("normal", -1, "base"),
                    };
                }
            }
            const allIds = slotSelections.flatMap(selection => selection.itemIds);
            if (baseItemId !== undefined)
                allIds.push(baseItemId);
            if (uniqueIds(allIds).length !== allIds.length)
                return { reason: "duplicateSelection" };
            return {
                protocolVersion: BetterCraftingProtocol_1.BETTER_CRAFTING_PROTOCOL_VERSION,
                requestId,
                itemType: this.itemType,
                slotSelections,
                baseItemId,
            };
        }
        serializeBulk(requestId, quantity = this.bulkQuantity) {
            for (const [slotIndex, itemIds] of this.bulkPinnedTools) {
                const component = this.components.find(entry => entry.slotIndex === slotIndex);
                if (component && itemIds.length < component.requiredAmount) {
                    return { reason: "pinnedToolUnavailable", slotIndex, itemTypeOrGroup: component.itemTypeOrGroup, requestedItemIds: [...itemIds] };
                }
            }
            for (const [slotIndex, itemIds] of this.bulkPinnedUsed) {
                const component = this.components.find(entry => entry.slotIndex === slotIndex);
                if (component && itemIds.length < usedCount(component)) {
                    return { reason: "itemUnavailable", slotIndex, itemTypeOrGroup: component.itemTypeOrGroup, requestedItemIds: [...itemIds] };
                }
            }
            const excludedIds = uniqueIds([...this.bulkExcluded.values()].flat());
            const excluded = new Set(excludedIds);
            const candidateOrder = this.inventorySectionOrder
                .filter(section => section.view === "bulk")
                .map(section => ({
                slotIndex: section.slotIndex,
                semantic: section.semantic,
                itemIds: section.itemIds.filter(itemId => !excluded.has(itemId)),
            }));
            return {
                protocolVersion: BetterCraftingProtocol_1.BETTER_CRAFTING_PROTOCOL_VERSION,
                requestId,
                itemType: this.itemType,
                quantity,
                excludedIds,
                pinnedToolSelections: cloneSlots(this.bulkPinnedTools),
                pinnedUsedSelections: cloneSlots(this.bulkPinnedUsed),
                candidateOrder,
                unsafeCrafting: !this.safeCrafting,
                allowProtectedItems: this.allowProtectedBulkItems,
            };
        }
        serializeDismantle(requestId, quantity = this.dismantleQuantity) {
            const targetItemIds = this.dismantleTargetIds.slice(0, quantity);
            if (targetItemIds.length === 0)
                return { reason: "missingSelection" };
            if (this.dismantleRequiredItemId !== undefined && targetItemIds.includes(this.dismantleRequiredItemId)) {
                return { reason: "duplicateSelection" };
            }
            return {
                protocolVersion: BetterCraftingProtocol_1.BETTER_CRAFTING_PROTOCOL_VERSION,
                requestId,
                itemType: (this.dismantleItemType ?? this.itemType),
                targetItemIds,
                requiredItemId: this.dismantleRequiredItemId,
                allowProtectedItems: this.allowProtectedDismantleItems,
            };
        }
        snapshot() {
            return {
                mode: this.mode,
                activeTab: this.activeTab,
                itemType: this.itemType,
                normal: {
                    baseIds: [...this.getNormalIds(-1, "base")],
                    slots: this.components.map(component => {
                        const consumed = component.consumedAmount > 0 ? this.getNormalIds(component.slotIndex, "consumed") : [];
                        const used = usedCount(component) > 0 ? this.getNormalIds(component.slotIndex, "used") : [];
                        const selected = component.consumedAmount > 0
                            ? [...consumed, ...used]
                            : this.getNormalIds(component.slotIndex, "tool");
                        return { slotIndex: component.slotIndex, selectedIds: [...selected], consumedIds: [...consumed], usedIds: [...used] };
                    }),
                },
                bulk: {
                    quantity: this.bulkQuantity,
                    excluded: cloneSlots(this.bulkExcluded),
                    pinnedTools: cloneSlots(this.bulkPinnedTools),
                    pinnedUsed: cloneSlots(this.bulkPinnedUsed),
                    preserveDurability: [...this.bulkPreserveDurability]
                        .sort(([left], [right]) => left - right)
                        .map(([slotIndex, preserve]) => ({ slotIndex, preserve })),
                    safeCrafting: this.safeCrafting,
                    allowProtectedItems: this.allowProtectedBulkItems,
                    lastFailure: this.lastBulkFailure,
                },
                dismantle: {
                    itemType: this.dismantleItemType,
                    quantity: this.dismantleQuantity,
                    targetItemIds: [...this.dismantleTargetIds],
                    excludedIds: [...this.dismantleExcludedIds],
                    requiredItemId: this.dismantleRequiredItemId,
                    targetsManuallyEdited: this.dismantleTargetsManuallyEdited,
                    preserveRequiredDurability: this.preserveDismantleRequiredDurability,
                    allowProtectedItems: this.allowProtectedDismantleItems,
                },
                sections: [...this.sectionStates.values()].map(state => ({ ...state })),
            };
        }
        reset() {
            this.mode = "craft";
            this.activeTab = "normal";
            this.itemType = 0;
            this.components = [];
            this.baseItemTypeOrGroup = undefined;
            this.normalSelections.clear();
            this.explicitSelections.clear();
            this.explicitSequence = 0;
            this.inventorySections.clear();
            this.availableInventorySections.clear();
            this.inventorySectionOrder = [];
            this.sectionStates.clear();
            this.bulkQuantity = 1;
            this.bulkExcluded.clear();
            this.bulkPinnedTools.clear();
            this.bulkPinnedUsed.clear();
            this.bulkPreserveDurability.clear();
            this.safeCrafting = true;
            this.allowProtectedBulkItems = false;
            this.lastBulkFailure = undefined;
            this.dismantleItemType = undefined;
            this.dismantleQuantity = 1;
            this.dismantleTargetIds = [];
            this.dismantleExcludedIds = [];
            this.dismantleRequiredItemId = undefined;
            this.dismantleTargetsManuallyEdited = false;
            this.preserveDismantleRequiredDurability = true;
            this.allowProtectedDismantleItems = false;
        }
        repairNormalSelections() {
            const explicitOwners = this.collectExplicitOwners("normal");
            const allocated = new Set();
            const repair = (slotIndex, semantic, maxCount) => {
                const section = this.getSectionIdentity("normal", slotIndex, semantic);
                const key = sectionKey(section);
                const repaired = this.repairCraftSelection(section, this.getNormalIds(slotIndex, semantic), maxCount, explicitOwners, allocated);
                this.normalSelections.set(key, repaired);
            };
            if (this.baseItemTypeOrGroup !== undefined)
                repair(-1, "base", 1);
            for (const component of this.components)
                if (usedCount(component) > 0)
                    repair(component.slotIndex, "used", usedCount(component));
            for (const component of this.components)
                if (component.consumedAmount <= 0)
                    repair(component.slotIndex, "tool", component.requiredAmount);
            for (const component of this.components)
                if (component.consumedAmount > 0)
                    repair(component.slotIndex, "consumed", consumedCount(component));
        }
        repairBulkSelections() {
            const explicitOwners = this.collectExplicitOwners("bulk");
            const allocated = new Set();
            const excluded = new Set([...this.bulkExcluded.values()].flat());
            const repair = (target, slotIndex, semantic, maxCount) => {
                const section = this.getSectionIdentity("bulk", slotIndex, semantic);
                const repaired = this.repairCraftSelection(section, target.get(slotIndex) ?? [], maxCount, explicitOwners, allocated, excluded);
                target.set(slotIndex, repaired);
            };
            for (const component of this.components)
                if (usedCount(component) > 0)
                    repair(this.bulkPinnedUsed, component.slotIndex, "used", usedCount(component));
            for (const component of this.components)
                if (component.consumedAmount <= 0)
                    repair(this.bulkPinnedTools, component.slotIndex, "tool", component.requiredAmount);
        }
        repairDismantleSelections() {
            const requiredCandidates = this.getCandidates("dismantle", -2, "tool");
            const requiredState = this.sectionStates.get(sectionKey(this.getSectionIdentity("dismantle", -2, "tool")));
            if (requiredState?.pendingFilterReselect || requiredState?.pendingSortReselect) {
                this.dismantleRequiredItemId = requiredCandidates[0];
                requiredState.pendingFilterReselect = false;
                requiredState.pendingSortReselect = false;
            }
            else if (this.dismantleRequiredItemId !== undefined && !requiredCandidates.includes(this.dismantleRequiredItemId)) {
                this.dismantleRequiredItemId = undefined;
            }
            const excluded = new Set(this.dismantleExcludedIds);
            const visibleTargets = this.getCandidates("dismantle", -1, "consumed")
                .filter(id => id !== this.dismantleRequiredItemId && !excluded.has(id));
            const availableTargets = this.getAvailableCandidates("dismantle", -1, "consumed")
                .filter(id => id !== this.dismantleRequiredItemId && !excluded.has(id));
            const targetState = this.sectionStates.get(sectionKey(this.getSectionIdentity("dismantle", -1, "consumed")));
            if (targetState?.pendingFilterReselect && !this.dismantleTargetsManuallyEdited) {
                this.dismantleTargetIds = visibleTargets.slice(0, this.dismantleQuantity);
            }
            else {
                const preserved = this.dismantleTargetIds.filter(id => availableTargets.includes(id));
                this.dismantleTargetIds = this.supplement(preserved, availableTargets, this.dismantleQuantity);
            }
            if (targetState) {
                targetState.pendingFilterReselect = false;
                targetState.pendingSortReselect = false;
            }
        }
        getSectionState(view, slotIndex, semantic) {
            const section = this.getSectionIdentity(view, slotIndex, semantic);
            const key = sectionKey(section);
            let state = this.sectionStates.get(key);
            if (!state) {
                state = {
                    ...section,
                    filterText: "",
                    sort: DEFAULT_SORT,
                    sortDirection: DEFAULT_SORT_DIRECTION,
                    pendingFilterReselect: false,
                    pendingSortReselect: false,
                };
                this.sectionStates.set(key, state);
            }
            return state;
        }
        shouldSortReselect(view, slotIndex, semantic) {
            return view === "normal"
                || (view === "bulk" && slotIndex >= 0 && (semantic === "used" || semantic === "tool"))
                || (view === "dismantle" && slotIndex === -2 && semantic === "tool");
        }
        repairCraftSelection(section, currentIds, maxCount, explicitOwners, allocated, excluded = new Set()) {
            const key = sectionKey(section);
            const candidates = this.getCandidates(section.view, section.slotIndex, section.semantic).filter(id => {
                const owner = explicitOwners.get(id);
                return !excluded.has(id) && !allocated.has(id) && (owner === undefined || owner === key);
            });
            const state = this.sectionStates.get(key);
            const forceTop = state?.pendingFilterReselect === true || state?.pendingSortReselect === true;
            const current = forceTop ? [] : currentIds.filter(id => candidates.includes(id));
            const repaired = this.supplement(current, candidates, maxCount);
            this.pruneExplicit(key, repaired);
            for (const id of repaired)
                allocated.add(id);
            if (state) {
                state.pendingFilterReselect = false;
                state.pendingSortReselect = false;
            }
            return repaired;
        }
        collectExplicitOwners(view) {
            const owners = new Map();
            const itemType = this.getActiveItemType(view);
            const entries = [...this.explicitSelections]
                .filter(([, explicit]) => explicit.section.view === view && explicit.section.itemType === itemType)
                .sort((left, right) => right[1].sequence - left[1].sequence);
            for (const [key, explicit] of entries) {
                for (const itemId of explicit.itemIds)
                    if (!owners.has(itemId))
                        owners.set(itemId, key);
            }
            return owners;
        }
        pruneExplicit(key, selectedIds) {
            const explicit = this.explicitSelections.get(key);
            if (!explicit)
                return;
            explicit.itemIds = explicit.itemIds.filter(id => selectedIds.includes(id));
            if (explicit.itemIds.length === 0)
                this.explicitSelections.delete(key);
        }
        supplement(current, candidates, maxCount) {
            const result = uniqueIds(current).slice(0, maxCount);
            if (result.length >= maxCount)
                return result;
            for (const candidate of candidates) {
                if (result.includes(candidate))
                    continue;
                result.push(candidate);
                if (result.length >= maxCount)
                    break;
            }
            return result;
        }
        getCandidates(view, slotIndex, semantic) {
            return [...(this.inventorySections.get(sectionKey(this.getSectionIdentity(view, slotIndex, semantic))) ?? [])];
        }
        getAvailableCandidates(view, slotIndex, semantic) {
            return [...(this.availableInventorySections.get(sectionKey(this.getSectionIdentity(view, slotIndex, semantic))) ?? [])];
        }
        getComponentCandidateIds(component) {
            if (component.consumedAmount <= 0)
                return this.getCandidates("normal", component.slotIndex, "tool");
            return uniqueIds([
                ...this.getCandidates("normal", component.slotIndex, "consumed"),
                ...this.getCandidates("normal", component.slotIndex, "used"),
            ]);
        }
        getNormalIds(slotIndex, semantic) {
            return [...(this.normalSelections.get(sectionKey(this.getSectionIdentity("normal", slotIndex, semantic))) ?? [])];
        }
        getActiveItemType(view) {
            return view === "dismantle" ? this.dismantleItemType ?? 0 : this.itemType;
        }
        getSectionIdentity(view, slotIndex, semantic) {
            return { view, itemType: this.getActiveItemType(view), slotIndex, semantic };
        }
    }
    exports.SelectionSession = SelectionSession;
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiU2VsZWN0aW9uU2Vzc2lvbi5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIlNlbGVjdGlvblNlc3Npb24udHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7OztJQTBIQSxNQUFNLFlBQVksR0FBRyxDQUFDLENBQUM7SUFDdkIsTUFBTSxzQkFBc0IsR0FBRyxDQUFDLENBQUM7SUFFakMsU0FBUyxTQUFTLENBQUMsR0FBc0I7UUFDckMsTUFBTSxJQUFJLEdBQUcsSUFBSSxHQUFHLEVBQVUsQ0FBQztRQUMvQixNQUFNLE1BQU0sR0FBYSxFQUFFLENBQUM7UUFDNUIsS0FBSyxNQUFNLEVBQUUsSUFBSSxHQUFHLEVBQUUsQ0FBQztZQUNuQixJQUFJLENBQUMsTUFBTSxDQUFDLFNBQVMsQ0FBQyxFQUFFLENBQUMsSUFBSSxJQUFJLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQztnQkFBRSxTQUFTO1lBQ3BELElBQUksQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLENBQUM7WUFDYixNQUFNLENBQUMsSUFBSSxDQUFDLEVBQUUsQ0FBQyxDQUFDO1FBQ3BCLENBQUM7UUFDRCxPQUFPLE1BQU0sQ0FBQztJQUNsQixDQUFDO0lBRUQsU0FBUyxhQUFhLENBQUMsU0FBOEI7UUFDakQsT0FBTyxJQUFJLENBQUMsR0FBRyxDQUFDLFNBQVMsQ0FBQyxjQUFjLEVBQUUsSUFBSSxDQUFDLEdBQUcsQ0FBQyxDQUFDLEVBQUUsU0FBUyxDQUFDLGNBQWMsQ0FBQyxDQUFDLENBQUM7SUFDckYsQ0FBQztJQUVELFNBQVMsU0FBUyxDQUFDLFNBQThCO1FBQzdDLE9BQU8sU0FBUyxDQUFDLGNBQWMsR0FBRyxDQUFDO1lBQy9CLENBQUMsQ0FBQyxJQUFJLENBQUMsR0FBRyxDQUFDLENBQUMsRUFBRSxTQUFTLENBQUMsY0FBYyxHQUFHLGFBQWEsQ0FBQyxTQUFTLENBQUMsQ0FBQztZQUNsRSxDQUFDLENBQUMsQ0FBQyxDQUFDO0lBQ1osQ0FBQztJQUVELFNBQVMsVUFBVSxDQUFDLE9BQXdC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