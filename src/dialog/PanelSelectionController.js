define(["require", "exports", "./SelectionSession"], function (require, exports, SelectionSession_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.PanelSelectionController = void 0;
    class PanelSelectionController {
        constructor(session = new SelectionSession_1.SelectionSession(), render = () => undefined) {
            this.session = session;
            this.render = render;
        }
        snapshot() { return this.session.snapshot(); }
        configureCraft(itemType, components, baseItemTypeOrGroup) {
            this.transition(() => this.session.configureCraft(itemType, components, baseItemTypeOrGroup));
        }
        configureBulk(itemType, quantity) {
            this.transition(() => this.session.configureBulk(itemType, quantity));
        }
        configureDismantle(itemType, quantity) {
            this.transition(() => this.session.configureDismantle(itemType, quantity));
        }
        setMode(mode) { this.transition(() => this.session.setMode(mode)); }
        setActiveTab(tab) { this.transition(() => this.session.setActiveTab(tab)); }
        setNormalSelection(slotIndex, semantic, itemIds) {
            this.transition(() => this.session.setNormalSelection(slotIndex, semantic, itemIds));
        }
        setBulkExcluded(slotIndex, itemIds) {
            this.transition(() => this.session.setBulkExcluded(slotIndex, itemIds));
        }
        setBulkPinnedSelection(slotIndex, semantic, itemIds) {
            this.transition(() => this.session.setBulkPinnedSelection(slotIndex, semantic, itemIds));
        }
        setBulkPreserveDurability(slotIndex, preserve) {
            this.transition(() => this.session.setBulkPreserveDurability(slotIndex, preserve));
        }
        setBulkQuantity(quantity) { this.transition(() => this.session.setBulkQuantity(quantity)); }
        setSafeCrafting(enabled) { this.transition(() => this.session.setSafeCrafting(enabled)); }
        setAllowProtectedBulkItems(allow) { this.transition(() => this.session.setAllowProtectedBulkItems(allow)); }
        setBulkResolutionFailure(message) { this.transition(() => this.session.setBulkResolutionFailure(message)); }
        setDismantleTargets(itemIds, manuallyEdited = true) {
            this.transition(() => this.session.setDismantleTargets(itemIds, manuallyEdited));
        }
        setDismantleExcluded(itemIds) { this.transition(() => this.session.setDismantleExcluded(itemIds)); }
        setDismantleRequiredSelection(itemId) { this.transition(() => this.session.setDismantleRequiredSelection(itemId)); }
        setPreserveDismantleRequiredDurability(preserve) { this.transition(() => this.session.setPreserveDismantleRequiredDurability(preserve)); }
        setAllowProtectedDismantleItems(allow) { this.transition(() => this.session.setAllowProtectedDismantleItems(allow)); }
        setFilter(view, slotIndex, semantic, filterText) {
            this.transition(() => this.session.setFilter(view, slotIndex, semantic, filterText));
        }
        setSort(view, slotIndex, semantic, sort, sortDirection) {
            this.transition(() => this.session.setSort(view, slotIndex, semantic, sort, sortDirection));
        }
        setSortDirection(view, slotIndex, semantic, sortDirection) {
            this.transition(() => this.session.setSortDirection(view, slotIndex, semantic, sortDirection));
        }
        serializeCraft(requestId) { return this.session.serializeCraft(requestId); }
        serializeBulk(requestId, quantity) { return this.session.serializeBulk(requestId, quantity); }
        serializeDismantle(requestId, quantity) { return this.session.serializeDismantle(requestId, quantity); }
        refresh(inventory) {
            const snapshot = this.session.refresh(inventory);
            this.render(snapshot);
            return snapshot;
        }
        reset() {
            this.session.reset();
            this.render(this.session.snapshot());
        }
        transition(action) {
            action();
            this.render(this.session.snapshot());
        }
    }
    exports.PanelSelectionController = PanelSelectionController;
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiUGFuZWxTZWxlY3Rpb25Db250cm9sbGVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiUGFuZWxTZWxlY3Rpb25Db250cm9sbGVyLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7SUFrQkEsTUFBYSx3QkFBd0I7UUFDakMsWUFDcUIsVUFBNEIsSUFBSSxtQ0FBZ0IsRUFBRSxFQUNsRCxTQUF3RCxHQUFHLEVBQUUsQ0FBQyxTQUFTO1lBRHZFLFlBQU8sR0FBUCxPQUFPLENBQTJDO1lBQ2xELFdBQU0sR0FBTixNQUFNLENBQWlFO1FBQ3pGLENBQUM7UUFFRyxRQUFRLEtBQWdDLE9BQU8sSUFBSSxDQUFDLE9BQU8sQ0FBQyxRQUFRLEVBQUUsQ0FBQyxDQUFDLENBQUM7UUFFekUsY0FBYyxDQUFDLFFBQWdCLEVBQUUsVUFBNkMsRUFBRSxtQkFBNEI7WUFDL0csSUFBSSxDQUFDLFVBQVUsQ0FBQyxHQUFHLEVBQUUsQ0FBQyxJQUFJLENBQUMsT0FBTyxDQUFDLGNBQWMsQ0FBQyxRQUFRLEVBQUUsVUFBVSxFQUFFLG1CQUFtQixDQUFDLENBQUMsQ0FBQztRQUNsRyxDQUFDO1FBRU0sYUFBYSxDQUFDLFFBQWdCLEVBQUUsUUFBaUI7WUFDcEQsSUFBSSxDQUFDLFVBQVUsQ0FBQyxHQUFHLEVBQUUsQ0FBQyxJQUFJLENBQUMsT0FBTyxDQUFDLGFBQWEsQ0FBQyxRQUFRLEVBQUUsUUFBUSxDQUFDLENBQUMsQ0FBQztRQUMxRSxDQUFDO1FBRU0sa0JBQWtCLENBQUMsUUFBZ0IsRUFBRSxRQUFpQjtZQUN6RCxJQUFJLENBQUMsVUFBVSxDQUFDLEdBQUcsRUFBRSxDQUFDLElBQUksQ0FBQyxPQUFPLENBQUMsa0JBQWtCLENBQUMsUUFBUSxFQUFFLFFBQVEsQ0FBQyxDQUFDLENBQUM7UUFDL0UsQ0FBQztRQUVNLE9BQU8sQ0FBQyxJQUF1QyxJQUFVLElBQUksQ0FBQyxVQUFVLENBQUMsR0FBRyxFQUFFLENBQUMsSUFBSSxDQUFDLE9BQU8sQ0FBQyxPQUFPLENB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