import type { ItemType } from "@wayward/game/game/item/IItem";

export type BetterCraftingRequestKind = "craft" | "bulkCraft" | "dismantle" | "vanillaBypass";
export const BETTER_CRAFTING_PROTOCOL_VERSION = "1.9.0";

export function isCompatibleBetterCraftingProtocolVersion(value: unknown): boolean {
    return value === BETTER_CRAFTING_PROTOCOL_VERSION;
}

export interface IBetterCraftingProtocolMessage {
    protocolVersion?: string;
}
export type BetterCraftingSelectionFailureReason =
    | "missingSelection"
    | "itemUnavailable"
    | "itemProtected"
    | "duplicateSelection"
    | "baseUnavailable"
    | "pinnedToolUnavailable";

export interface ISelectionFailureDetails {
    reason: BetterCraftingSelectionFailureReason;
    slotIndex?: number;
    itemTypeOrGroup?: number;
    requestedItemIds?: number[];
    candidateItemIds?: number[];
}

export interface ISelectionSlotIds {
    slotIndex: number;
    itemIds: number[];
}

export interface IBulkCandidateOrderEntry {
    slotIndex: number;
    semantic: "base" | "consumed" | "used" | "tool";
    itemIds: number[];
}

export interface ICraftSelectionRequest extends IBetterCraftingProtocolMessage {
    requestId: number;
    itemType: ItemType;
    slotSelections: ISelectionSlotIds[];
    baseItemId?: number;
}

export interface IBulkCraftRequest extends IBetterCraftingProtocolMessage {
    requestId: number;
    itemType: ItemType;
    quantity: number;
    excludedIds: number[];
    pinnedToolSelections: ISelectionSlotIds[];
    pinnedUsedSelections: ISelectionSlotIds[];
    candidateOrder: IBulkCandidateOrderEntry[];
    unsafeCrafting: boolean;
    allowProtectedItems: boolean;
}

function isIntegerId(value: unknown): value is number {
    return typeof value === "number" && Number.isFinite(value) && Number.isInteger(value);
}

function hasUniqueIntegerIds(value: unknown): value is number[] {
    return Array.isArray(value)
        && value.every(isIntegerId)
        && new Set(value).size === value.length;
}

function validatePinnedSelections(
    value: unknown,
    componentCount: number,
    seenItemIds: Set<number>,
): value is ISelectionSlotIds[] {
    if (!Array.isArray(value)) return false;

    const seenSlots = new Set<number>();
    for (const entry of value) {
        if (typeof entry !== "object" || entry === null) return false;
        const { slotIndex, itemIds } = entry as Partial<ISelectionSlotIds>;
        if (!isIntegerId(slotIndex) || slotIndex < 0 || slotIndex >= componentCount || seenSlots.has(slotIndex)) return false;
        if (!hasUniqueIntegerIds(itemIds) || itemIds.some(itemId => seenItemIds.has(itemId))) return false;
        seenSlots.add(slotIndex);
        for (const itemId of itemIds) seenItemIds.add(itemId);
    }
    return true;
}

/** Runtime guard for indexed-object data before server planning or authorization. */
export function isValidBulkCraftRequestPayload(value: unknown, componentCount: number): value is IBulkCraftRequest {
    if (typeof value !== "object" || value === null || !isIntegerId(componentCount) || componentCount < 0) return false;
    const request = value as Partial<IBulkCraftRequest>;
    if (!isIntegerId(request.requestId)
        || !isIntegerId(request.itemType)
        || !isIntegerId(request.quantity)
        || typeof request.unsafeCrafting !== "boolean"
        || typeof request.allowProtectedItems !== "boolean"
        || !hasUniqueIntegerIds(request.excludedIds)) return false;

    const seenPinnedItemIds = new Set<number>();
    if (!validatePinnedSelections(request.pinnedToolSelections, componentCount, seenPinnedItemIds)
        || !validatePinnedSelections(request.pinnedUsedSelections, componentCount, seenPinnedItemIds)
        || !Array.isArray(request.candidateOrder)) return false;

    const seenSections = new Set<string>();
    for (const entry of request.candidateOrder) {
        if (typeof entry !== "object" || entry === null) return false;
        const { slotIndex, semantic, itemIds } = entry as Partial<IBulkCandidateOrderEntry>;
        const validSemantic = semantic === "base" || semantic === "consumed" || semantic === "used" || semantic === "tool";
        const validSlot = isIntegerId(slotIndex)
            && ((semantic === "base" && slotIndex === -1)
                || (semantic !== "base" && slotIndex >= 0 && slotIndex < componentCount));
        const sectionKey = `${slotIndex}:${semantic}`;
        if (!validSemantic || !validSlot || !hasUniqueIntegerIds(itemIds) || seenSections.has(sectionKey)) return false;
        seenSections.add(sectionKey);
    }
    return true;
}

export interface IDismantleRequest extends IBetterCraftingProtocolMessage {
    requestId: number;
    itemType: ItemType;
    targetItemIds: number[];
    requiredItemId?: number;
    allowProtectedItems: boolean;
}

/** Runtime guard for dismantle packet data before inventory discovery or authorization. */
export function isValidDismantleRequestPayload(value: unknown): value is IDismantleRequest {
    if (typeof value !== "object" || value === null) return false;
    const request = value as Partial<IDismantleRequest>;
    return isIntegerId(request.requestId)
        && isIntegerId(request.itemType)
        && hasUniqueIntegerIds(request.targetItemIds)
        && request.targetItemIds.length > 0
        && (request.requiredItemId === undefined || isIntegerId(request.requiredItemId))
        && typeof request.allowProtectedItems === "boolean";
}

export interface ICraftApprovalResponse extends IBetterCraftingProtocolMessage {
    requestId: number;
    kind: BetterCraftingRequestKind;
    approved: boolean;
    actionCount?: number;
    message?: string;
    selectionFailure?: ISelectionFailureDetails;
}

export interface IBulkActionAbortRequest extends IBetterCraftingProtocolMessage {
    requestId: number;
}

export interface IBetterCraftingRequestStatus extends IBetterCraftingProtocolMessage {
    requestId: number;
    kind: BetterCraftingRequestKind;
    state: "progress" | "complete" | "error";
    current?: number;
    total?: number;
    verb?: string;
    message?: string;
    selectionFailure?: ISelectionFailureDetails;
}
