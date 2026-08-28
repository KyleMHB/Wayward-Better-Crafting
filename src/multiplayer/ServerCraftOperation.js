define(["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ServerCraftOperationStore = exports.SERVER_OPERATION_ABSOLUTE_TIMEOUT_MS = exports.SERVER_OPERATION_IDLE_TIMEOUT_MS = void 0;
    exports.actionFingerprintsEqual = actionFingerprintsEqual;
    exports.SERVER_OPERATION_IDLE_TIMEOUT_MS = 15_000;
    exports.SERVER_OPERATION_ABSOLUTE_TIMEOUT_MS = 10 * 60_000;
    function equalNumberArrays(left, right) {
        return left.length === right.length && left.every((value, index) => value === right[index]);
    }
    function actionFingerprintsEqual(expected, actual) {
        if (expected.kind !== actual.kind || expected.itemType !== actual.itemType)
            return false;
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
    class ServerCraftOperationStore {
        constructor(now = Date.now) {
            this.now = now;
            this.operations = new Map();
        }
        create(playerKey, requestId, kind, actions) {
            if (actions.length === 0)
                throw new Error("A server craft operation requires at least one action.");
            const currentTime = this.now();
            const operation = {
                requestId,
                kind,
                actions: actions.map(action => action.kind === "craft"
                    ? { ...action, requiredItemIds: [...action.requiredItemIds], consumedItemIds: [...action.consumedItemIds] }
                    : { ...action }),
                nextActionIndex: 0,
                idleExpiresAt: currentTime + exports.SERVER_OPERATION_IDLE_TIMEOUT_MS,
                absoluteExpiresAt: currentTime + exports.SERVER_OPERATION_ABSOLUTE_TIMEOUT_MS,
            };
            this.operations.set(playerKey, operation);
            return operation;
        }
        get(playerKey) {
            const operation = this.operations.get(playerKey);
            if (!operation)
                return;
            if (this.isExpired(operation)) {
                this.operations.delete(playerKey);
                return;
            }
            return operation;
        }
        has(playerKey) {
            return this.get(playerKey) !== undefined;
        }
        abort(playerKey, requestId) {
            const operation = this.operations.get(playerKey);
            if (!operation || operation.requestId !== requestId)
                return false;
            this.operations.delete(playerKey);
            return true;
        }
        consume(playerKey, actual) {
            const operation = this.operations.get(playerKey);
            if (!operation)
                return "missing";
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
            }
            else {
                operation.idleExpiresAt = Math.min(this.now() + exports.SERVER_OPERATION_IDLE_TIMEOUT_MS, operation.absoluteExpiresAt);
            }
            return "accepted";
        }
        clear() {
            this.operations.clear();
        }
        clearPlayer(playerKey) {
            return this.operations.delete(playerKey);
        }
        isExpired(operation) {
            const currentTime = this.now();
            return operation.idleExpiresAt < currentTime || operation.absoluteExpiresAt < currentTime;
        }
    }
    exports.ServerCraftOperationStore = ServerCraftOperationStore;
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiU2VydmVyQ3JhZnRPcGVyYXRpb24uanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyJTZXJ2ZXJDcmFmdE9wZXJhdGlvbi50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7O0lBbUNBLDBEQVdDO0lBOUNZLFFBQUEsZ0NBQWdDLEdBQUcsTUFBTSxDQUFDO0lBQzFDLFFBQUEsb0NBQW9DLEdBQUcsRUFBRSxHQUFHLE1BQU0sQ0FBQztJQThCaEUsU0FBUyxpQkFBaUIsQ0FBQyxJQUF1QixFQUFFLEtBQXdCO1FBQ3hFLE9BQU8sSUFBSSxDQUFDLE1BQU0sS0FBSyxLQUFLLENBQUMsTUFBTSxJQUFJLElBQUksQ0FBQyxLQUFLLENBQUMsQ0FBQyxLQUFLLEVBQUUsS0FBSyxFQUFFLEVBQUUsQ0FBQyxLQUFLLEtBQUssS0FBSyxDQUFDLEtBQUssQ0FBQyxDQUFDLENBQUM7SUFDaEcsQ0FBQztJQUVELFNBQWdCLHVCQUF1QixDQUFDLFFBQXlDLEVBQUUsTUFBdUM7UUFDdEgsSUFBSSxRQUFRLENBQUMsSUFBSSxLQUFLLE1BQU0sQ0FBQyxJQUFJLElBQUksUUFBUSxDQUFDLFFBQVEsS0FBSyxNQUFNLENBQUMsUUFBUTtZQUFFLE9BQU8sS0FBSyxDQUFDO1FBQ3pGLElBQUksUUFBUSxDQUFDLElBQUksS0FBSyxXQUFXLElBQUksTUFBTSxDQUFDLElBQUksS0FBSyxXQUFXLEVBQUUsQ0FBQztZQUMvRCxPQUFPLFFBQVEsQ0FBQyxZQUFZLEtBQUssTUFBTSxDQUFDLFlBQVksSUFBSSxRQUFRLENBQUMsY0FBYyxLQUFLLE1BQU0sQ0FBQyxjQUFjLENBQUM7UUFDOUcsQ0FBQztRQUNELElBQUksUUFBUSxDQUFDLElBQUksS0FBSyxPQUFPLElBQUksTUFBTSxDQUFDLElBQUksS0FBSyxPQUFPLEVBQUUsQ0FBQztZQUN2RCxPQUFPLFFBQVEsQ0FBQyxVQUFVLEtBQUssTUFBTSxDQUFDLFVBQVU7bUJBQ3pDLGlCQUFpQixDQUFDLFFBQVEsQ0FBQyxlQUFlLEVBQUUsTUFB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