export declare const SERVER_OPERATION_IDLE_TIMEOUT_MS = 15000;
export declare const SERVER_OPERATION_ABSOLUTE_TIMEOUT_MS: number;
export interface ICraftActionFingerprint {
    kind: "craft";
    itemType: number;
    requiredItemIds: number[];
    consumedItemIds: number[];
    baseItemId?: number;
}
export interface IDismantleActionFingerprint {
    kind: "dismantle";
    itemType: number;
    targetItemId: number;
    requiredItemId?: number;
}
export type BetterCraftingActionFingerprint = ICraftActionFingerprint | IDismantleActionFingerprint;
export interface IServerCraftOperation {
    requestId: number;
    kind: "craft" | "bulkCraft" | "dismantle" | "vanillaBypass";
    actions: BetterCraftingActionFingerprint[];
    nextActionIndex: number;
    idleExpiresAt: number;
    absoluteExpiresAt: number;
}
export type ServerOperationConsumeResult = "accepted" | "missing" | "expired" | "mismatch";
export declare function actionFingerprintsEqual(expected: BetterCraftingActionFingerprint, actual: BetterCraftingActionFingerprint): boolean;
export declare class ServerCraftOperationStore {
    private readonly now;
    private readonly operations;
    constructor(now?: () => number);
    create(playerKey: number, requestId: number, kind: IServerCraftOperation["kind"], actions: readonly BetterCraftingActionFingerprint[]): IServerCraftOperation;
    get(playerKey: number): IServerCraftOperation | undefined;
    has(playerKey: number): boolean;
    abort(playerKey: number, requestId: number): boolean;
    consume(playerKey: number, actual: BetterCraftingActionFingerprint): ServerOperationConsumeResult;
    clear(): void;
    clearPlayer(playerKey: number): boolean;
    private isExpired;
}
