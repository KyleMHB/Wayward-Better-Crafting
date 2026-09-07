import {
    SelectionSession,
    type ISelectionInventory,
    type ISelectionSessionSnapshot,
    type SelectionSemantic,
    type SelectionView,
} from "./SelectionSession";
import type {
    IBulkCraftRequest,
    ICraftSelectionRequest,
    IDismantleRequest,
    ISelectionFailureDetails,
} from "../multiplayer/BetterCraftingProtocol";

/**
 * Translates panel events into session transitions and exposes only immutable
 * snapshots to the renderer. It intentionally contains no selection state.
 */
export class PanelSelectionController {
    public constructor(
        private readonly session: SelectionSession = new SelectionSession(),
        private readonly render: (snapshot: ISelectionSessionSnapshot) => void = () => undefined,
    ) {}

    public snapshot(): ISelectionSessionSnapshot { return this.session.snapshot(); }

    public configureCraft(itemType: number, components: ISelectionInventory["components"], baseItemTypeOrGroup?: number): void {
        this.transition(() => this.session.configureCraft(itemType, components, baseItemTypeOrGroup));
    }

    public configureBulk(itemType: number, quantity?: number): void {
        this.transition(() => this.session.configureBulk(itemType, quantity));
    }

    public configureDismantle(itemType: number, quantity?: number): void {
        this.transition(() => this.session.configureDismantle(itemType, quantity));
    }

    public setMode(mode: ISelectionSessionSnapshot["mode"]): void { this.transition(() => this.session.setMode(mode)); }
    public setActiveTab(tab: ISelectionSessionSnapshot["activeTab"]): void { this.transition(() => this.session.setActiveTab(tab)); }

    public setNormalSelection(slotIndex: number, semantic: SelectionSemantic, itemIds: readonly number[]): void {
        this.transition(() => this.session.setNormalSelection(slotIndex, semantic, itemIds));
    }

    public setBulkExcluded(slotIndex: number, itemIds: readonly number[]): void {
        this.transition(() => this.session.setBulkExcluded(slotIndex, itemIds));
    }

    public setBulkPinnedSelection(slotIndex: number, semantic: "used" | "tool", itemIds: readonly number[]): void {
        this.transition(() => this.session.setBulkPinnedSelection(slotIndex, semantic, itemIds));
    }

    public setBulkPreserveDurability(slotIndex: number, preserve: boolean): void {
        this.transition(() => this.session.setBulkPreserveDurability(slotIndex, preserve));
    }

    public setBulkQuantity(quantity: number): void { this.transition(() => this.session.setBulkQuantity(quantity)); }
    public setSafeCrafting(enabled: boolean): void { this.transition(() => this.session.setSafeCrafting(enabled)); }
    public setAllowProtectedBulkItems(allow: boolean): void { this.transition(() => this.session.setAllowProtectedBulkItems(allow)); }
    public setBulkResolutionFailure(message: string | undefined): void { this.transition(() => this.session.setBulkResolutionFailure(message)); }

    public setDismantleTargets(itemIds: readonly number[], manuallyEdited = true): void {
        this.transition(() => this.session.setDismantleTargets(itemIds, manuallyEdited));
    }

    public setDismantleExcluded(itemIds: readonly number[]): void { this.transition(() => this.session.setDismantleExcluded(itemIds)); }
    public setDismantleRequiredSelection(itemId: number | undefined): void { this.transition(() => this.session.setDismantleRequiredSelection(itemId)); }
    public setPreserveDismantleRequiredDurability(preserve: boolean): void { this.transition(() => this.session.setPreserveDismantleRequiredDurability(preserve)); }
    public setAllowProtectedDismantleItems(allow: boolean): void { this.transition(() => this.session.setAllowProtectedDismantleItems(allow)); }

    public setFilter(view: SelectionView, slotIndex: number, semantic: SelectionSemantic, filterText: string): void {
        this.transition(() => this.session.setFilter(view, slotIndex, semantic, filterText));
    }

    public setSort(view: SelectionView, slotIndex: number, semantic: SelectionSemantic, sort: number, sortDirection: number): void {
        this.transition(() => this.session.setSort(view, slotIndex, semantic, sort, sortDirection));
    }

    public setSortDirection(view: SelectionView, slotIndex: number, semantic: SelectionSemantic, sortDirection: number): void {
        this.transition(() => this.session.setSortDirection(view, slotIndex, semantic, sortDirection));
    }

    public serializeCraft(requestId: number): ICraftSelectionRequest | ISelectionFailureDetails { return this.session.serializeCraft(requestId); }
    public serializeBulk(requestId: number, quantity?: number): IBulkCraftRequest | ISelectionFailureDetails { return this.session.serializeBulk(requestId, quantity); }
    public serializeDismantle(requestId: number, quantity?: number): IDismantleRequest | ISelectionFailureDetails { return this.session.serializeDismantle(requestId, quantity); }

    public refresh(inventory: ISelectionInventory): ISelectionSessionSnapshot {
        const snapshot = this.session.refresh(inventory);
        this.render(snapshot);
        return snapshot;
    }

    public reset(): void {
        this.session.reset();
        this.render(this.session.snapshot());
    }

    private transition(action: () => void): void {
        action();
        this.render(this.session.snapshot());
    }
}
