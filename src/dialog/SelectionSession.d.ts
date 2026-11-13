import { type IBulkCraftRequest, type ICraftSelectionRequest, type IDismantleRequest, type ISelectionFailureDetails, type ISelectionSlotIds } from "../multiplayer/BetterCraftingProtocol";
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
    itemIds: readonly number[];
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
        preserveDurability: Array<{
            slotIndex: number;
            preserve: boolean;
        }>;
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
export declare class SelectionSession {
    private mode;
    private activeTab;
    private itemType;
    private components;
    private baseItemTypeOrGroup?;
    private normalSelections;
    private explicitSelections;
    private explicitSequence;
    private inventorySections;
    private availableInventorySections;
    private inventorySectionOrder;
    private sectionStates;
    private bulkQuantity;
    private bulkExcluded;
    private bulkPinnedTools;
    private bulkPinnedUsed;
    private bulkPreserveDurability;
    private safeCrafting;
    private allowProtectedBulkItems;
    private lastBulkFailure?;
    private dismantleItemType?;
    private dismantleQuantity;
    private dismantleTargetIds;
    private dismantleExcludedIds;
    private dismantleRequiredItemId?;
    private dismantleTargetsManuallyEdited;
    private preserveDismantleRequiredDurability;
    private allowProtectedDismantleItems;
    static emptySnapshot(): ISelectionSessionSnapshot;
    configureCraft(itemType: number, components: readonly ISelectionComponent[], baseItemTypeOrGroup?: number): void;
    configureBulk(itemType: number, quantity?: number): void;
    configureDismantle(itemType: number, quantity?: number): void;
    setMode(mode: SelectionMode): void;
    setActiveTab(tab: SelectionTab): void;
    setNormalSelection(slotIndex: number, semantic: SelectionSemantic, itemIds: readonly number[]): void;
    setBulkExcluded(slotIndex: number, itemIds: readonly number[]): void;
    setBulkPinnedSelection(slotIndex: number, semantic: "used" | "tool", itemIds: readonly number[]): void;
    setBulkPreserveDurability(slotIndex: number, preserve: boolean): void;
    setBulkQuantity(quantity: number): void;
    setSafeCrafting(enabled: boolean): void;
    setAllowProtectedBulkItems(allow: boolean): void;
    setBulkResolutionFailure(message: string | undefined): void;
    setDismantleTargets(itemIds: readonly number[], manuallyEdited?: boolean): void;
    setDismantleExcluded(itemIds: readonly number[]): void;
    setDismantleRequiredSelection(itemId: number | undefined): void;
    setPreserveDismantleRequiredDurability(preserve: boolean): void;
    setAllowProtectedDismantleItems(allow: boolean): void;
    setFilter(view: SelectionView, slotIndex: number, semantic: SelectionSemantic, filterText: string): void;
    setSort(view: SelectionView, slotIndex: number, semantic: SelectionSemantic, sort: number, sortDirection: number): void;
    setSortDirection(view: SelectionView, slotIndex: number, semantic: SelectionSemantic, sortDirection: number): void;
    refresh(inventory: ISelectionInventory): ISelectionSessionSnapshot;
    serializeCraft(requestId: number): ICraftSelectionRequest | ISelectionFailureDetails;
    serializeBulk(requestId: number, quantity?: number): IBulkCraftRequest | ISelectionFailureDetails;
    serializeDismantle(requestId: number, quantity?: number): IDismantleRequest | ISelectionFailureDetails;
    snapshot(): ISelectionSessionSnapshot;
    reset(): void;
    private repairNormalSelections;
    private repairBulkSelections;
    private repairDismantleSelections;
    private getSectionState;
    private shouldSortReselect;
    private repairCraftSelection;
    private collectExplicitOwners;
    private pruneExplicit;
    private supplement;
    private getCandidates;
    private getAvailableCandidates;
    private getComponentCandidateIds;
    private getNormalIds;
    private getActiveItemType;
    private getSectionIdentity;
}
