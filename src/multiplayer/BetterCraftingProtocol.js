define(["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.BETTER_CRAFTING_PROTOCOL_VERSION = void 0;
    exports.isCompatibleBetterCraftingProtocolVersion = isCompatibleBetterCraftingProtocolVersion;
    exports.isValidBulkCraftRequestPayload = isValidBulkCraftRequestPayload;
    exports.isValidDismantleRequestPayload = isValidDismantleRequestPayload;
    exports.BETTER_CRAFTING_PROTOCOL_VERSION = "1.9.0";
    function isCompatibleBetterCraftingProtocolVersion(value) {
        return value === exports.BETTER_CRAFTING_PROTOCOL_VERSION;
    }
    function isIntegerId(value) {
        return typeof value === "number" && Number.isFinite(value) && Number.isInteger(value);
    }
    function hasUniqueIntegerIds(value) {
        return Array.isArray(value)
            && value.every(isIntegerId)
            && new Set(value).size === value.length;
    }
    function validatePinnedSelections(value, componentCount, seenItemIds) {
        if (!Array.isArray(value))
            return false;
        const seenSlots = new Set();
        for (const entry of value) {
            if (typeof entry !== "object" || entry === null)
                return false;
            const { slotIndex, itemIds } = entry;
            if (!isIntegerId(slotIndex) || slotIndex < 0 || slotIndex >= componentCount || seenSlots.has(slotIndex))
                return false;
            if (!hasUniqueIntegerIds(itemIds) || itemIds.some(itemId => seenItemIds.has(itemId)))
                return false;
            seenSlots.add(slotIndex);
            for (const itemId of itemIds)
                seenItemIds.add(itemId);
        }
        return true;
    }
    function isValidBulkCraftRequestPayload(value, componentCount) {
        if (typeof value !== "object" || value === null || !isIntegerId(componentCount) || componentCount < 0)
            return false;
        const request = value;
        if (!isIntegerId(request.requestId)
            || !isIntegerId(request.itemType)
            || !isIntegerId(request.quantity)
            || typeof request.unsafeCrafting !== "boolean"
            || typeof request.allowProtectedItems !== "boolean"
            || !hasUniqueIntegerIds(request.excludedIds))
            return false;
        const seenPinnedItemIds = new Set();
        if (!validatePinnedSelections(request.pinnedToolSelections, componentCount, seenPinnedItemIds)
            || !validatePinnedSelections(request.pinnedUsedSelections, componentCount, seenPinnedItemIds)
            || !Array.isArray(request.candidateOrder))
            return false;
        const seenSections = new Set();
        for (const entry of request.candidateOrder) {
            if (typeof entry !== "object" || entry === null)
                return false;
            const { slotIndex, semantic, itemIds } = entry;
            const validSemantic = semantic === "base" || semantic === "consumed" || semantic === "used" || semantic === "tool";
            const validSlot = isIntegerId(slotIndex)
                && ((semantic === "base" && slotIndex === -1)
                    || (semantic !== "base" && slotIndex >= 0 && slotIndex < componentCount));
            const sectionKey = `${slotIndex}:${semantic}`;
            if (!validSemantic || !validSlot || !hasUniqueIntegerIds(itemIds) || seenSections.has(sectionKey))
                return false;
            seenSections.add(sectionKey);
        }
        return true;
    }
    function isValidDismantleRequestPayload(value) {
        if (typeof value !== "object" || value === null)
            return false;
        const request = value;
        return isIntegerId(request.requestId)
            && isIntegerId(request.itemType)
            && hasUniqueIntegerIds(request.targetItemIds)
            && request.targetItemIds.length > 0
            && (request.requiredItemId === undefined || isIntegerId(request.requiredItemId))
            && typeof request.allowProtectedItems === "boolean";
    }
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiQmV0dGVyQ3JhZnRpbmdQcm90b2NvbC5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIkJldHRlckNyYWZ0aW5nUHJvdG9jb2wudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7OztJQUtBLDhGQUVDO0lBaUZELHdFQTRCQztJQVdELHdFQVNDO0lBcklZLFFBQUEsZ0NBQWdDLEdBQUcsT0FBTyxDQUFDO0lBRXhELFNBQWdCLHlDQUF5QyxDQUFDLEtBQWM7UUFDcEUsT0FBTyxLQUFLLEtBQUssd0NBQWdDLENBQUM7SUFDdEQsQ0FBQztJQW1ERCxTQUFTLFdBQVcsQ0FBQyxLQUFjO1FBQy9CLE9BQU8sT0FBTyxLQUFLLEtBQUssUUFBUSxJQUFJLE1BQU0sQ0FBQyxRQUFRLENBQUMsS0FBSyxDQUFDLElBQUksTUFBTSxDQUFDLFNBQVMsQ0FBQyxLQUFLLENBQUMsQ0FBQztJQUMxRixDQUFDO0lBRUQsU0FBUyxtQkFBbUIsQ0FBQyxLQUFjO1FBQ3ZDLE9BQU8sS0FBSyxDQUFDLE9BQU8sQ0FBQyxLQUFLLENBQUM7ZUFDcEIsS0FBSyxDQUFDLEtBQUssQ0FBQyxXQUFXLENBQUM7ZUFDeEIsSUFBSSxHQUFHLENBQUMsS0FBSyxDQUFDLENBQUMsSUFBSSxLQUFLLEtBQUssQ0FBQyxNQUFNLENBQUM7SUFDaEQsQ0FBQztJQUVELFNBQVMsd0JBQXdCLENBQzdCLEtBQWMsRUFDZCxjQUFzQixFQUN0QixXQUF3QjtRQUV4QixJQUFJLENBQUMsS0FBSyxDQUFDLE9BQU8sQ0FBQyxLQUFLLENBQUM7WUFBRSxPQUFPLEtBQUssQ0FBQztRQUV4QyxNQUFNLFNBQVMsR0FBRyxJQUFJLEdBQUcsRUFBVSxDQUFDO1FBQ3BDLEtBQUssTUFBTSxLQUFLLElBQUksS0FBSyxFQUFFLENBQUM7WUFDeEIsSUFBSSxPQUFPLEtBQUssS0FBSyxRQUFRLElBQUksS0FBSyxLQUFLLElBQUk7Z0JBQUUsT0FBTyxLQUFLLENBQUM7WUFDOUQsTUFBTSxFQUFFLFNBQVMsRUFBRSxPQUFPLEVBQUUsR0FBRyxLQUFtQyxDQUFDO1lBQ25FLElBQUksQ0FBQyxXQUFXLENBQUMsU0FBUyxDQUFDLElBQUksU0FBUyxHQUFHLENBQUMsSUFBSSxTQUFTLElBQUksY0FBYyxJQUFJLFNBQVMsQ0FBQyxHQUFHLENBQUMsU0FBUyxDQUFDO2dCQUFFLE9BQU8sS0FBSyxDQUFDO1lBQ3RILElBQUksQ0FBQyxtQkFBbUIsQ0FBQyxPQUFPLENBQUMsSUFBSSxPQUFPLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FBQyxFQUFFLENBQUMsV0FBVyxDQUFDLEdBQUcsQ0FBQyxNQUFNLENBQUMsQ0FBQztnQkFBRSxPQUFPLEtBQUssQ0FBQztZQUNuRyxTQUFTLENBQUMsR0FBRyxDQUFDLFNBQVMsQ0FBQyxDQUFDO1lBQ3pCLEtBQUssTUFBTSxNQUFNLElBQUksT0FBTztnQkFBRSxXQUFXLENBQUMsR0FBRyxDQUFDLE1BQU0sQ0FBQyxDQUFDO1FBQzFELENBQUM7UUFDRCxPQUFPLElBQUksQ0FBQztJQUNoQixDQUFDO0lBR0QsU0FBZ0IsOEJBQThCLENBQUMsS0FBYyxFQUFFLGNBQXNCO1FBQ2pGLElBQUksT0FBTyxLQUFLLEtBQUssUUFBUSxJQUFJLEtBQUssS0FBSyxJQUFJLElBQUksQ0FBQyxXQUFXLENBQUMsY0FBYyxDQUFDLElBQUksY0FBYyxHQUFHLENBQUM7WUFBRSxPQUFPLEtBQUssQ0FBQztRQUNwSCxNQUFNLE9BQU8sR0FBRyxLQUFtQyxDQUFDO1FBQ3BELElBQUksQ0FBQyxXQUFXLENBQUMsT0FBTyxDQUFDLFNBQVMsQ0FBQztlQUM1QixDQUFDLFdBQVcsQ0FBQyxPQUFPLENBQUMsUUFBUSxDQUFDO2VBQzlCLENBQUMsV0FBVyxDQUFDLE9BQU8sQ0FBQyxRQUFRLENBQUM7ZUFDOUIsT0FBTyxPQUFPLENBQUMsY0FBYyxLQUFLLFNBQVM7ZUFDM0MsT0FBTyxPQUFPLENBQUMsbUJBQW1CLEtBQUssU0FBUztlQUNoRCxDQUFDLG1CQUFtQixDQUFDLE9BQU8sQ0FBQyxXQUFXLENBQUM7WUFBRSxPQUFPLEtBQUssQ0FBQztRQUUvRCxNQUFNLGlCQUFpQixHQUFHLElBQUksR0FBRyxFQUFVLENBQUM7UUFDNUMsSUFBSSxDQUFDLHdCQUF3QixDQUFDLE9BQU8sQ0FBQyxvQkFBb0IsRUFBRSxjQUFjLEVBQUUsaUJBQWlCLENBQUM7ZUFDdkYsQ0FBQyx3QkFBd0IsQ0FBQyxPQUFPLENBQUMsb0JBQW9CLEVBQUUsY0FBYyxFQUFFLGlCQUFpQixDQUFDO2VBQzFGLENBQUMsS0FBSyxDQUFDLE9BQU8sQ0FBQyxPQUFPLENBQUMsY0FBYyxDQUFDO1lBQUUsT0FBTyxLQUFLLENBQUM7UUFFNUQsTUFBTSxZQUFZLEdBQUcsSUFBSSxHQUFHLEVBQVUsQ0FBQztRQUN2QyxLQUFLLE1BQU0sS0FBSyxJQUFJLE9BQU8sQ0FBQyxjQUFjLEVBQUUsQ0FBQztZQUN6QyxJQUFJLE9BQU8sS0FBSyxLQUFLLFFBQVEsSUFBSSxLQUFLLEtBQUssSUFBSTtnQkFBRSxPQUFPLEtBQUssQ0FBQztZQUM5RCxNQUFNLEVBQUUsU0FBUyxFQUFFLFFBQVEsRUFBRSxPQUFPLEVBQUUsR0FBRyxLQUEwQyxDQUFDO1lBQ3BGLE1BQU0sYUFBYSxHQUFHLFFBQVEsS0FBSyxNQUFNLElBQUksUUFBUSxLQUFLLFVBQVUsSUFBSSxRQUFRLEtBQUssTUFBTSxJQUFJLFFBQVEsS0FBSyxNQUFNLENBQUM7WUFDbkgsTUFBTSxTQUFTLEdBQUcsV0FBVyxDQUFDLFNBQVMsQ0FBQzttQkFDakMsQ0FBQyxDQUFDLFFBQVEsS0FBSyxNQUFNLElBQUksU0FBUyxLQUFLLENBQUMsQ0FBQyxDQUFDO3VCQUN0QyxDQUFDLFFBQVEsS0FBSyxNQUFNLElBQUksU0FBUyxJQUFJLENBQUMsSUFBSSxTQUFTLEdBQUcsY0FBYyxDQUFDLENBQUMsQ0FBQztZQUNsRixNQUFNLFVBQVUsR0FBRyxHQUFHLFNBQVMsSUFBSSxRQUFRLEVBQUUsQ0FBQztZQUM5QyxJQUFJLENBQUMsYUFBYSxJQUFJLENBQUMsU0FBUyxJQUFJLENBQUMsbUJBQW1CLENBQUMsT0FBTyxDQUFDLElBQUksWUFBWSxDQUFDLEdBQUcsQ0FBQyxVQUFVLENBQUM7Z0JBQUUsT0FBTyxLQUFLLENBQUM7WUFDaEgsWUFBWSxDQUFDLEdBQUcsQ0FBQyxVQUFVLENBQUMsQ0FBQztRQUNqQyxDQUFDO1FBQ0QsT0FBTyxJQUFJLENBQUM7SUFDaEIsQ0FBQztJQVdELFNBQWdCLDhCQUE4QixDQUFDLEtBQWM7UUFDekQsSUFBSSxPQUFPLEtBQUssS0FBSyxRQUFRLElBQUksS0FBSyxLQUFLLElBQUk7WUFBRSxPQUFPLEtBQUssQ0FBQztRQUM5RCxNQUFNLE9BQU8sR0FBRyxLQUFtQyxDQUFDO1FBQ3BELE9BQU8sV0FBVyxDQUFDLE9BQU8sQ0FBQyxTQUFTLENBQUM7ZUFDOUIsV0FBVyxDQUFDLE9BQU8sQ0FBQyxRQUFRLENBQUM7ZUFDN0IsbUJBQW1CLENBQUMsT0FBTyxDQUFDLGFBQWEsQ0FBQztlQUMxQyxPQUFPLENBQUMsYUFBYSxDQUFDLE1BQU0sR0FBRyxDQUFDO2VBQ2hDLENBQUMsT0FBTyxDQUFDLGNBQWMsS0FBSyxTQUFTLElBQUksV0FBVyxDQUFDLE9BQU8sQ0FBQyxjQUFjLENBQUMsQ0FBQztlQUM3RSxPQUFPLE9BQU8sQ0FBQyxtQkFBbUIsS0FBSyxTQUFTLENBQUM7SUFDNUQsQ0FBQyJ9