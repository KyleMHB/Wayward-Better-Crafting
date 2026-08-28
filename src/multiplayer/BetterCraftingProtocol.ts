import type { ItemType } from "@wayward/game/game/item/IItem";

export type BetterCraftingRequestKind = "craft" | "bulkCraft" | "dismantle" | "vanillaBypass";
export const BETTER_CRAFTING_PROTOCOL_VERSION = "1.8.0";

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
    unsafeCrafting: boolean;
    allowProtectedItems: boolean;
}

export interface IDismantleRequest extends IBetterCraftingProtocolMessage {
    requestId: number;
    itemType: ItemType;
    targetItemIds: number[];
    requiredItemId?: number;
    allowProtectedItems: boolean;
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
