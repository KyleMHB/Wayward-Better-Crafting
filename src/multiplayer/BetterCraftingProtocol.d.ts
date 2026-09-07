import type { ItemType } from "@wayward/game/game/item/IItem";
export type BetterCraftingRequestKind = "craft" | "bulkCraft" | "dismantle" | "vanillaBypass";
export declare const BETTER_CRAFTING_PROTOCOL_VERSION = "1.9.0";
export declare function isCompatibleBetterCraftingProtocolVersion(value: unknown): boolean;
export interface IBetterCraftingProtocolMessage {
    protocolVersion?: string;
}
export type BetterCraftingSelectionFailureReason = "missingSelection" | "itemUnavailable" | "itemProtected" | "duplicateSelection" | "baseUnavailable" | "pinnedToolUnavailable";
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
export declare function isValidBulkCraftRequestPayload(value: unknown, componentCount: number): value is IBulkCraftRequest;
export interface IDismantleRequest extends IBetterCraftingProtocolMessage {
    requestId: number;
    itemType: ItemType;
    targetItemIds: number[];
    requiredItemId?: number;
    allowProtectedItems: boolean;
}
export declare function isValidDismantleRequestPayload(value: unknown): value is IDismantleRequest;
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
