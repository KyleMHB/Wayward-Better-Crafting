import {
    BETTER_CRAFTING_PROTOCOL_VERSION,
    type IBulkCandidateOrderEntry,
    type IBulkCraftRequest,
    type ICraftSelectionRequest,
    type IDismantleRequest,
    type ISelectionFailureDetails,
    type ISelectionSlotIds,
} from "../multiplayer/BetterCraftingProtocol";

export type SelectionView = "normal" | "bulk" | "dismantle";
export type SelectionSemantic = "base" | "consumed" | "used" | "tool";
export type SelectionRole = SelectionSemantic;
export type SelectionMode = "craft" | "dismantle";
export type SelectionTab = "normal" | "bulk";

export interface ISelectionComponent {
    slotIndex: number;
    itemTypeOrGroup: number;
    requiredAmount: number;
    consumedAmount: number;
}

export interface ISelectionInventorySection {
    view: SelectionView;
    slotIndex: number;
    semantic: SelectionSemantic;
    /** Ordered, currently visible identities after the production adapter applies filtering and sorting. */
    itemIds: readonly number[];
    /** All currently valid identities, including those hidden by the section filter. */
    availableItemIds?: readonly number[];
}

export interface ISelectionInventory {
    itemType: number;
    components: readonly ISelectionComponent[];
    baseItemTypeOrGroup?: number;
    sections: readonly ISelectionInventorySection[];
}

export interface ISelectionSectionState {
    view: SelectionView;
    itemType: number;
    slotIndex: number;
    semantic: SelectionSemantic;
    filterText: string;
    sort: number;
    sortDirection: number;
    pendingFilterReselect: boolean;
    pendingSortReselect: boolean;
}

export interface INormalSelectionSlotSnapshot {
    slotIndex: number;
    selectedIds: number[];
    consumedIds: number[];
    usedIds: number[];
}

export interface ISelectionSessionSnapshot {
    mode: SelectionMode;
    activeTab: SelectionTab;
    itemType: number;
    normal: {
        baseIds: number[];
        slots: INormalSelectionSlotSnapshot[];
    };
    bulk: {
        quantity: number;
        excluded: ISelectionSlotIds[];
        pinnedTools: ISelectionSlotIds[];
        pinnedUsed: ISelectionSlotIds[];
        preserveDurability: Array<{ slotIndex: number; preserve: boolean }>;
        safeCrafting: boolean;
        allowProtectedItems: boolean;
        lastFailure?: string;
    };
    dismantle: {
        itemType?: number;
        quantity: number;
        targetItemIds: number[];
        excludedIds: number[];
        requiredItemId?: number;
        targetsManuallyEdited: boolean;
        preserveRequiredDurability: boolean;
        allowProtectedItems: boolean;
    };
    sections: ISelectionSectionState[];
}

interface IExplicitSelection {
    section: SectionIdentity;
    itemIds: number[];
    role: SelectionRole;
    sequence: number;
}

interface SectionIdentity {
    view: SelectionView;
    itemType: number;
    slotIndex: number;
    semantic: SelectionSemantic;
}

declare const sectionKeyBrand: unique symbol;
type SectionKey = string & { readonly [sectionKeyBrand]: true };

interface IMutableSectionState {
    view: SelectionView;
    itemType: number;
    slotIndex: number;
    semantic: SelectionSemantic;
    filterText: string;
    sort: number;
    sortDirection: number;
    pendingFilterReselect: boolean;
    pendingSortReselect: boolean;
}

// Wayward 2.15.5 uses 9 for BestForCrafting and 0 for Ascending. Keep the
// session's DOM-free state aligned with the panel defaults without coupling
// this state owner to the game's runtime enum modules.
const DEFAULT_SORT = 9;
const DEFAULT_SORT_DIRECTION = 0;

function uniqueIds(ids: readonly number[]): number[] {
    const seen = new Set<number>();
    const result: number[] = [];
    for (const id of ids) {
        if (!Number.isInteger(id) || seen.has(id)) continue;
        seen.add(id);
        result.push(id);
    }
    return result;
}

function consumedCount(component: ISelectionComponent): number {
    return Math.min(component.requiredAmount, Math.max(0, component.consumedAmount));
}

function usedCount(component: ISelectionComponent): number {
    return component.consumedAmount > 0
        ? Math.max(0, component.requiredAmount - consumedCount(component))
        : 0;
}

function sectionKey(section: SectionIdentity): SectionKey {
    return JSON.stringify([
        section.view,
        section.itemType,
        section.slotIndex,
        section.semantic,
    ]) as SectionKey;
}

function cloneSlots(source: ReadonlyMap<number, readonly number[]>): ISelectionSlotIds[] {
    return [...source]
        .sort(([left], [right]) => left - right)
        .map(([slotIndex, itemIds]) => ({ slotIndex, itemIds: [...itemIds] }));
}

/**
 * ID-centric state owner for a single open Better Crafting window.
 *
 * UI adapters provide ordered visible candidate identities. The session never retains Item or DOM
 * objects, so refresh can repair stale object instances without changing the public panel facade.
 */
export class SelectionSession {
    private mode: SelectionMode = "craft";
    private activeTab: SelectionTab = "normal";
    private itemType = 0;
    private components: ISelectionComponent[] = [];
    private baseItemTypeOrGroup?: number;
    private normalSelections = new Map<SectionKey, number[]>();
    private explicitSelections = new Map<SectionKey, IExplicitSelection>();
    private explicitSequence = 0;
    private inventorySections = new Map<SectionKey, number[]>();
    private availableInventorySections = new Map<SectionKey, number[]>();
    private inventorySectionOrder: ISelectionInventorySection[] = [];
    private sectionStates = new Map<SectionKey, IMutableSectionState>();

    private bulkQuantity = 1;
    private bulkExcluded = new Map<number, number[]>();
    private bulkPinnedTools = new Map<number, number[]>();
    private bulkPinnedUsed = new Map<number, number[]>();
    private bulkPreserveDurability = new Map<number, boolean>();
    private safeCrafting = true;
    private allowProtectedBulkItems = false;
    private lastBulkFailure?: string;

    private dismantleItemType?: number;
    private dismantleQuantity = 1;
    private dismantleTargetIds: number[] = [];
    private dismantleExcludedIds: number[] = [];
    private dismantleRequiredItemId?: number;
    private dismantleTargetsManuallyEdited = false;
    private preserveDismantleRequiredDurability = true;
    private allowProtectedDismantleItems = false;

    public static emptySnapshot(): ISelectionSessionSnapshot {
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

    public configureCraft(itemType: number, components: readonly ISelectionComponent[], baseItemTypeOrGroup?: number): void {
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

    public configureBulk(itemType: number, quantity = 1): void {
        this.itemType = itemType;
        this.bulkQuantity = Math.max(1, Math.trunc(quantity));
    }

    public configureDismantle(itemType: number, quantity = 1): void {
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

    public setMode(mode: SelectionMode): void { this.mode = mode; }
    public setActiveTab(tab: SelectionTab): void { this.activeTab = tab; }

    public setNormalSelection(slotIndex: number, semantic: SelectionSemantic, itemIds: readonly number[]): void {
        const section = this.getSectionIdentity("normal", slotIndex, semantic);
        const key = sectionKey(section);
        const ids = uniqueIds(itemIds);
        this.normalSelections.set(key, ids);
        if (ids.length === 0) {
            this.explicitSelections.delete(key);
        } else {
            this.explicitSelections.set(key, { section, itemIds: ids, role: semantic, sequence: ++this.explicitSequence });
        }
    }

    public setBulkExcluded(slotIndex: number, itemIds: readonly number[]): void {
        this.bulkExcluded.set(slotIndex, uniqueIds(itemIds));
    }

    public setBulkPinnedSelection(slotIndex: number, semantic: "used" | "tool", itemIds: readonly number[]): void {
        const target = semantic === "used" ? this.bulkPinnedUsed : this.bulkPinnedTools;
        const ids = uniqueIds(itemIds);
        target.set(slotIndex, ids);
        const section = this.getSectionIdentity("bulk", slotIndex, semantic);
        const key = sectionKey(section);
        if (ids.length === 0) {
            this.explicitSelections.delete(key);
        } else {
            this.explicitSelections.set(key, { section, itemIds: ids, role: semantic, sequence: ++this.explicitSequence });
        }
    }

    public setBulkPreserveDurability(slotIndex: number, preserve: boolean): void {
        this.bulkPreserveDurability.set(slotIndex, preserve);
    }

    public setBulkQuantity(quantity: number): void { this.bulkQuantity = Math.max(1, Math.trunc(quantity)); }
    public setSafeCrafting(enabled: boolean): void { this.safeCrafting = enabled; }
    public setAllowProtectedBulkItems(allow: boolean): void { this.allowProtectedBulkItems = allow; }
    public setBulkResolutionFailure(message: string | undefined): void { this.lastBulkFailure = message; }

    public setDismantleTargets(itemIds: readonly number[], manuallyEdited = true): void {
        this.dismantleTargetIds = uniqueIds(itemIds);
        this.dismantleTargetsManuallyEdited = manuallyEdited;
    }

    public setDismantleExcluded(itemIds: readonly number[]): void { this.dismantleExcludedIds = uniqueIds(itemIds); }
    public setDismantleRequiredSelection(itemId: number | undefined): void { this.dismantleRequiredItemId = itemId; }
    public setPreserveDismantleRequiredDurability(preserve: boolean): void { this.preserveDismantleRequiredDurability = preserve; }
    public setAllowProtectedDismantleItems(allow: boolean): void { this.allowProtectedDismantleItems = allow; }

    public setFilter(view: SelectionView, slotIndex: number, semantic: SelectionSemantic, filterText: string): void {
        const state = this.getSectionState(view, slotIndex, semantic);
        state.filterText = filterText;
        state.pendingFilterReselect = true;
    }

    public setSort(view: SelectionView, slotIndex: number, semantic: SelectionSemantic, sort: number, sortDirection: number): void {
        const state = this.getSectionState(view, slotIndex, semantic);
        state.sort = sort;
        state.sortDirection = sortDirection;
        state.pendingSortReselect = this.shouldSortReselect(view, slotIndex, semantic);
    }

    public setSortDirection(view: SelectionView, slotIndex: number, semantic: SelectionSemantic, sortDirection: number): void {
        this.getSectionState(view, slotIndex, semantic).sortDirection = sortDirection;
    }

    public refresh(inventory: ISelectionInventory): ISelectionSessionSnapshot {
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

    public serializeCraft(requestId: number): ICraftSelectionRequest | ISelectionFailureDetails {
        const slotSelections: ISelectionSlotIds[] = [];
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

        let baseItemId: number | undefined;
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
        if (baseItemId !== undefined) allIds.push(baseItemId);
        if (uniqueIds(allIds).length !== allIds.length) return { reason: "duplicateSelection" };

        return {
            protocolVersion: BETTER_CRAFTING_PROTOCOL_VERSION,
            requestId,
            itemType: this.itemType as ICraftSelectionRequest["itemType"],
            slotSelections,
            baseItemId,
        };
    }

    public serializeBulk(requestId: number, quantity = this.bulkQuantity): IBulkCraftRequest | ISelectionFailureDetails {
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
        const candidateOrder: IBulkCandidateOrderEntry[] = this.inventorySectionOrder
            .filter(section => section.view === "bulk")
            .map(section => ({
                slotIndex: section.slotIndex,
                semantic: section.semantic as IBulkCandidateOrderEntry["semantic"],
                itemIds: section.itemIds.filter(itemId => !excluded.has(itemId)),
            }));

        return {
            protocolVersion: BETTER_CRAFTING_PROTOCOL_VERSION,
            requestId,
            itemType: this.itemType as IBulkCraftRequest["itemType"],
            quantity,
            excludedIds,
            pinnedToolSelections: cloneSlots(this.bulkPinnedTools),
            pinnedUsedSelections: cloneSlots(this.bulkPinnedUsed),
            candidateOrder,
            unsafeCrafting: !this.safeCrafting,
            allowProtectedItems: this.allowProtectedBulkItems,
        };
    }

    public serializeDismantle(requestId: number, quantity = this.dismantleQuantity): IDismantleRequest | ISelectionFailureDetails {
        const targetItemIds = this.dismantleTargetIds.slice(0, quantity);
        if (targetItemIds.length === 0) return { reason: "missingSelection" };
        if (this.dismantleRequiredItemId !== undefined && targetItemIds.includes(this.dismantleRequiredItemId)) {
            return { reason: "duplicateSelection" };
        }
        return {
            protocolVersion: BETTER_CRAFTING_PROTOCOL_VERSION,
            requestId,
            itemType: (this.dismantleItemType ?? this.itemType) as IDismantleRequest["itemType"],
            targetItemIds,
            requiredItemId: this.dismantleRequiredItemId,
            allowProtectedItems: this.allowProtectedDismantleItems,
        };
    }

    public snapshot(): ISelectionSessionSnapshot {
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

    public reset(): void {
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

    private repairNormalSelections(): void {
        const explicitOwners = this.collectExplicitOwners("normal");
        const allocated = new Set<number>();
        const repair = (slotIndex: number, semantic: SelectionSemantic, maxCount: number): void => {
            const section = this.getSectionIdentity("normal", slotIndex, semantic);
            const key = sectionKey(section);
            const repaired = this.repairCraftSelection(
                section,
                this.getNormalIds(slotIndex, semantic),
                maxCount,
                explicitOwners,
                allocated,
            );
            this.normalSelections.set(key, repaired);
        };

        if (this.baseItemTypeOrGroup !== undefined) repair(-1, "base", 1);
        for (const component of this.components) if (usedCount(component) > 0) repair(component.slotIndex, "used", usedCount(component));
        for (const component of this.components) if (component.consumedAmount <= 0) repair(component.slotIndex, "tool", component.requiredAmount);
        for (const component of this.components) if (component.consumedAmount > 0) repair(component.slotIndex, "consumed", consumedCount(component));
    }

    private repairBulkSelections(): void {
        const explicitOwners = this.collectExplicitOwners("bulk");
        const allocated = new Set<number>();
        const excluded = new Set([...this.bulkExcluded.values()].flat());
        const repair = (target: Map<number, number[]>, slotIndex: number, semantic: "used" | "tool", maxCount: number): void => {
            const section = this.getSectionIdentity("bulk", slotIndex, semantic);
            const repaired = this.repairCraftSelection(
                section,
                target.get(slotIndex) ?? [],
                maxCount,
                explicitOwners,
                allocated,
                excluded,
            );
            target.set(slotIndex, repaired);
        };
        for (const component of this.components) if (usedCount(component) > 0) repair(this.bulkPinnedUsed, component.slotIndex, "used", usedCount(component));
        for (const component of this.components) if (component.consumedAmount <= 0) repair(this.bulkPinnedTools, component.slotIndex, "tool", component.requiredAmount);
    }

    private repairDismantleSelections(): void {
        const requiredCandidates = this.getCandidates("dismantle", -2, "tool");
        const requiredState = this.sectionStates.get(sectionKey(this.getSectionIdentity("dismantle", -2, "tool")));
        if (requiredState?.pendingFilterReselect || requiredState?.pendingSortReselect) {
            this.dismantleRequiredItemId = requiredCandidates[0];
            requiredState.pendingFilterReselect = false;
            requiredState.pendingSortReselect = false;
        } else if (this.dismantleRequiredItemId !== undefined && !requiredCandidates.includes(this.dismantleRequiredItemId)) {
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
        } else {
            const preserved = this.dismantleTargetIds.filter(id => availableTargets.includes(id));
            this.dismantleTargetIds = this.supplement(preserved, availableTargets, this.dismantleQuantity);
        }
        if (targetState) {
            targetState.pendingFilterReselect = false;
            targetState.pendingSortReselect = false;
        }
    }

    private getSectionState(view: SelectionView, slotIndex: number, semantic: SelectionSemantic): IMutableSectionState {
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

    private shouldSortReselect(view: SelectionView, slotIndex: number, semantic: SelectionSemantic): boolean {
        return view === "normal"
            || (view === "bulk" && slotIndex >= 0 && (semantic === "used" || semantic === "tool"))
            || (view === "dismantle" && slotIndex === -2 && semantic === "tool");
    }

    private repairCraftSelection(
        section: SectionIdentity,
        currentIds: readonly number[],
        maxCount: number,
        explicitOwners: ReadonlyMap<number, SectionKey>,
        allocated: Set<number>,
        excluded: ReadonlySet<number> = new Set<number>(),
    ): number[] {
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
        for (const id of repaired) allocated.add(id);
        if (state) {
            state.pendingFilterReselect = false;
            state.pendingSortReselect = false;
        }
        return repaired;
    }

    private collectExplicitOwners(view: SelectionView): Map<number, SectionKey> {
        const owners = new Map<number, SectionKey>();
        const itemType = this.getActiveItemType(view);
        const entries = [...this.explicitSelections]
            .filter(([, explicit]) => explicit.section.view === view && explicit.section.itemType === itemType)
            .sort((left, right) => right[1].sequence - left[1].sequence);
        for (const [key, explicit] of entries) {
            for (const itemId of explicit.itemIds) if (!owners.has(itemId)) owners.set(itemId, key);
        }
        return owners;
    }

    private pruneExplicit(key: SectionKey, selectedIds: readonly number[]): void {
        const explicit = this.explicitSelections.get(key);
        if (!explicit) return;
        explicit.itemIds = explicit.itemIds.filter(id => selectedIds.includes(id));
        if (explicit.itemIds.length === 0) this.explicitSelections.delete(key);
    }

    private supplement(current: readonly number[], candidates: readonly number[], maxCount: number): number[] {
        const result = uniqueIds(current).slice(0, maxCount);
        if (result.length >= maxCount) return result;
        for (const candidate of candidates) {
            if (result.includes(candidate)) continue;
            result.push(candidate);
            if (result.length >= maxCount) break;
        }
        return result;
    }

    private getCandidates(view: SelectionView, slotIndex: number, semantic: SelectionSemantic): number[] {
        return [...(this.inventorySections.get(sectionKey(this.getSectionIdentity(view, slotIndex, semantic))) ?? [])];
    }

    private getAvailableCandidates(view: SelectionView, slotIndex: number, semantic: SelectionSemantic): number[] {
        return [...(this.availableInventorySections.get(sectionKey(this.getSectionIdentity(view, slotIndex, semantic))) ?? [])];
    }

    private getComponentCandidateIds(component: ISelectionComponent): number[] {
        if (component.consumedAmount <= 0) return this.getCandidates("normal", component.slotIndex, "tool");
        return uniqueIds([
            ...this.getCandidates("normal", component.slotIndex, "consumed"),
            ...this.getCandidates("normal", component.slotIndex, "used"),
        ]);
    }

    private getNormalIds(slotIndex: number, semantic: SelectionSemantic): number[] {
        return [...(this.normalSelections.get(sectionKey(this.getSectionIdentity("normal", slotIndex, semantic))) ?? [])];
    }

    private getActiveItemType(view: SelectionView): number {
        return view === "dismantle" ? this.dismantleItemType ?? 0 : this.itemType;
    }

    private getSectionIdentity(view: SelectionView, slotIndex: number, semantic: SelectionSemantic): SectionIdentity {
        return { view, itemType: this.getActiveItemType(view), slotIndex, semantic };
    }

}
