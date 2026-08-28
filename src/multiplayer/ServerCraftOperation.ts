export const SERVER_OPERATION_IDLE_TIMEOUT_MS = 15_000;
export const SERVER_OPERATION_ABSOLUTE_TIMEOUT_MS = 10 * 60_000;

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

function equalNumberArrays(left: readonly number[], right: readonly number[]): boolean {
    return left.length === right.length && left.every((value, index) => value === right[index]);
}

export function actionFingerprintsEqual(expected: BetterCraftingActionFingerprint, actual: BetterCraftingActionFingerprint): boolean {
    if (expected.kind !== actual.kind || expected.itemType !== actual.itemType) return false;
    if (expected.kind === "dismantle" && actual.kind === "dismantle") {
        return expected.targetItemId === actual.targetItemId && expected.requiredItemId === actual.requiredItemId;
    }
    if (expected.kind === "craft" && actual.kind === "craft") {
        return expected.baseItemId === actual.baseItemId
            && equalNumberArrays(expected.requiredItemIds, actual.requiredItemIds)
            && equalNumberArrays(expected.consumedItemIds, actual.consumedItemIds);
    }
    return false;
}

export class ServerCraftOperationStore {
    private readonly operations = new Map<number, IServerCraftOperation>();

    public constructor(private readonly now: () => number = Date.now) {}

    public create(playerKey: number, requestId: number, kind: IServerCraftOperation["kind"], actions: readonly BetterCraftingActionFingerprint[]): IServerCraftOperation {
        if (actions.length === 0) throw new Error("A server craft operation requires at least one action.");
        const currentTime = this.now();
        const operation: IServerCraftOperation = {
            requestId,
            kind,
            actions: actions.map(action => action.kind === "craft"
                ? { ...action, requiredItemIds: [...action.requiredItemIds], consumedItemIds: [...action.consumedItemIds] }
                : { ...action }),
            nextActionIndex: 0,
            idleExpiresAt: currentTime + SERVER_OPERATION_IDLE_TIMEOUT_MS,
            absoluteExpiresAt: currentTime + SERVER_OPERATION_ABSOLUTE_TIMEOUT_MS,
        };
        this.operations.set(playerKey, operation);
        return operation;
    }

    public get(playerKey: number): IServerCraftOperation | undefined {
        const operation = this.operations.get(playerKey);
        if (!operation) return;
        if (this.isExpired(operation)) {
            this.operations.delete(playerKey);
            return;
        }
        return operation;
    }

    public has(playerKey: number): boolean {
        return this.get(playerKey) !== undefined;
    }

    public abort(playerKey: number, requestId: number): boolean {
        const operation = this.operations.get(playerKey);
        if (!operation || operation.requestId !== requestId) return false;
        this.operations.delete(playerKey);
        return true;
    }

    public consume(playerKey: number, actual: BetterCraftingActionFingerprint): ServerOperationConsumeResult {
        const operation = this.operations.get(playerKey);
        if (!operation) return "missing";
        if (this.isExpired(operation)) {
            this.operations.delete(playerKey);
            return "expired";
        }
        const expected = operation.actions[operation.nextActionIndex];
        if (!expected || !actionFingerprintsEqual(expected, actual)) {
            this.operations.delete(playerKey);
            return "mismatch";
        }
        operation.nextActionIndex++;
        if (operation.nextActionIndex >= operation.actions.length) {
            this.operations.delete(playerKey);
        } else {
            operation.idleExpiresAt = Math.min(this.now() + SERVER_OPERATION_IDLE_TIMEOUT_MS, operation.absoluteExpiresAt);
        }
        return "accepted";
    }

    public clear(): void {
        this.operations.clear();
    }

    public clearPlayer(playerKey: number): boolean {
        return this.operations.delete(playerKey);
    }

    private isExpired(operation: IServerCraftOperation): boolean {
        const currentTime = this.now();
        return operation.idleExpiresAt < currentTime || operation.absoluteExpiresAt < currentTime;
    }
}
