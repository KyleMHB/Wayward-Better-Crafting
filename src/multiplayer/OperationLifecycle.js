define(["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ServerOperationLifecycle = exports.MultiplayerOperationLifecycle = void 0;
    class MultiplayerOperationLifecycle {
        constructor(adapters) {
            this.adapters = adapters;
            this.nextRequestId = 1;
            this.pending = new Map();
            this.active = new Map();
            this.bypassDepth = 0;
        }
        handleApproval(approval) {
            const pending = this.pending.get(approval.requestId);
            if (!pending || pending.kind !== approval.kind)
                return false;
            this.pending.delete(approval.requestId);
            this.adapters.clearScheduledTimeout(pending.timeout);
            pending.resolve(approval.approved);
            return true;
        }
        requestApproval(kind, dispatch) {
            const requestId = this.nextRequestId++;
            const promise = new Promise(resolve => {
                const timeout = this.adapters.scheduleTimeout(() => {
                    const pending = this.pending.get(requestId);
                    if (!pending)
                        return;
                    this.pending.delete(requestId);
                    this.adapters.onApprovalTimeout?.(requestId, kind);
                    pending.resolve(false);
                }, this.adapters.approvalTimeoutMs ?? 10_000);
                this.pending.set(requestId, { kind, timeout, resolve });
            });
            try {
                if (dispatch(requestId) === false) {
                    this.adapters.onDispatchFailure?.(requestId, kind);
                    this.cancel(requestId);
                }
            }
            catch (error) {
                this.adapters.onDispatchFailure?.(requestId, kind, error);
                this.cancel(requestId);
            }
            void promise.then(approved => {
                if (!approved)
                    this.adapters.abortRemote(requestId);
            });
            return { requestId, promise };
        }
        beginBypass() {
            if (this.bypassDepth++ === 0)
                this.adapters.setBypass(true);
            let active = true;
            return () => {
                if (!active)
                    return;
                active = false;
                if (--this.bypassDepth === 0)
                    this.adapters.setBypass(false);
            };
        }
        async withBypass(execute) {
            const cleanup = this.beginBypass();
            try {
                return await execute();
            }
            finally {
                cleanup();
            }
        }
        async run(program) {
            let requestId;
            if (program.remote) {
                const approval = this.requestApproval(program.kind, program.dispatch ?? (() => false));
                requestId = approval.requestId;
                if (!await approval.promise)
                    return { requestId, state: "rejected" };
            }
            const active = { cancelled: false };
            if (requestId !== undefined)
                this.active.set(requestId, active);
            try {
                const context = {
                    requestId,
                    get cancelled() { return active.cancelled; },
                    get cancellationReason() { return active.cancellationReason; },
                    reportProgress: (current, total, verb) => this.adapters.reportProgress?.(requestId, program.kind, current, total, verb),
                };
                const value = program.bypass
                    ? await this.withBypass(() => program.execute(context))
                    : await program.execute(context);
                return active.cancelled
                    ? { requestId, state: "cancelled" }
                    : { requestId, state: "completed", value };
            }
            catch (error) {
                return { requestId, state: "failed", error };
            }
            finally {
                if (requestId !== undefined)
                    this.active.delete(requestId);
                if (requestId !== undefined)
                    this.adapters.abortRemote(requestId);
            }
        }
        cancel(requestId, reason) {
            const pending = this.pending.get(requestId);
            if (pending) {
                this.pending.delete(requestId);
                this.adapters.clearScheduledTimeout(pending.timeout);
                pending.resolve(false);
                return true;
            }
            const active = this.active.get(requestId);
            if (!active || active.cancelled)
                return false;
            active.cancelled = true;
            active.cancellationReason = reason;
            return true;
        }
        cancelAll() {
            for (const requestId of [...this.pending.keys()])
                this.cancel(requestId);
            for (const requestId of [...this.active.keys()])
                this.cancel(requestId, "cancel_all");
        }
        cancelCurrent(reason) {
            const requestIds = this.active.size > 0 ? [...this.active.keys()] : [...this.pending.keys()];
            const requestId = requestIds[requestIds.length - 1];
            return requestId === undefined ? false : this.cancel(requestId, reason);
        }
    }
    exports.MultiplayerOperationLifecycle = MultiplayerOperationLifecycle;
    function isItemId(value) {
        return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
    }
    function isSerializableFingerprint(value) {
        if (typeof value !== "object" || value === null)
            return false;
        const action = value;
        if (!isItemId(action.itemType))
            return false;
        if (action.kind === "dismantle") {
            return isItemId(action.targetItemId)
                && (action.requiredItemId === undefined || isItemId(action.requiredItemId));
        }
        const requiredItemIds = action.requiredItemIds;
        const consumedItemIds = action.consumedItemIds;
        if (action.kind !== "craft" || !Array.isArray(requiredItemIds) || !Array.isArray(consumedItemIds))
            return false;
        if (!requiredItemIds.every(isItemId) || !consumedItemIds.every(isItemId))
            return false;
        if (new Set(requiredItemIds).size !== requiredItemIds.length)
            return false;
        if (new Set(consumedItemIds).size !== consumedItemIds.length)
            return false;
        if (!consumedItemIds.every(itemId => requiredItemIds.includes(itemId)))
            return false;
        return action.baseItemId === undefined || isItemId(action.baseItemId);
    }
    class ServerOperationLifecycle {
        constructor(store) {
            this.store = store;
        }
        authorize(playerKey, requestId, kind, actions) {
            if (!isItemId(playerKey) || !isItemId(requestId) || actions.length === 0 || !actions.every(isSerializableFingerprint)) {
                return "invalid";
            }
            if (this.store.has(playerKey))
                return "occupied";
            this.store.create(playerKey, requestId, kind, actions);
            return "authorized";
        }
        consume(playerKey, action) {
            if (!isSerializableFingerprint(action)) {
                this.store.clearPlayer(playerKey);
                return "mismatch";
            }
            return this.store.consume(playerKey, action);
        }
        abort(playerKey, requestId) {
            return this.store.abort(playerKey, requestId);
        }
        invalidate(playerKey) {
            return this.store.clearPlayer(playerKey);
        }
        disconnect(playerKey) {
            this.store.clearPlayer(playerKey);
        }
        unload() {
            this.store.clear();
        }
    }
    exports.ServerOperationLifecycle = ServerOperationLifecycle;
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiT3BlcmF0aW9uTGlmZWN5Y2xlLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiT3BlcmF0aW9uTGlmZWN5Y2xlLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7SUFvREEsTUFBYSw2QkFBNkI7UUFNdEMsWUFBb0MsUUFBcUM7WUFBckMsYUFBUSxHQUFSLFFBQVEsQ0FBNkI7WUFMakUsa0JBQWEsR0FBRyxDQUFDLENBQUM7WUFDVCxZQUFPLEdBQUcsSUFBSSxHQUFHLEVBQTZCLENBQUM7WUFDL0MsV0FBTSxHQUFHLElBQUksR0FBRyxFQUE0QixDQUFDO1lBQ3RELGdCQUFXLEdBQUcsQ0FBQyxDQUFDO1FBRW9ELENBQUM7UUFFdEUsY0FBYyxDQUFDLFFBQXlFO1lBQzNGLE1BQU0sT0FBTyxHQUFHLElBQUksQ0FBQyxPQUFPLENBQUMsR0FBRyxDQUFDLFFBQVEsQ0FBQyxTQUFTLENBQUMsQ0FBQztZQUNyRCxJQUFJLENBQUMsT0FBTyxJQUFJLE9BQU8sQ0FBQyxJQUFJLEtBQUssUUFBUSxDQUFDLElBQUk7Z0JBQUUsT0FBTyxLQUFLLENBQUM7WUFDN0QsSUFBSSxDQUFDLE9BQU8sQ0FBQyxNQUFNLENBQUMsUUFBUSxDQUFDLFNBQVMsQ0FBQyxDQUFDO1lBQ3hDLElBQUksQ0FBQyxRQUFRLENBQUMscUJBQXFCLENBQUMsT0FBTyxDQUFDLE9BQU8sQ0FBQyxDQUFDO1lBQ3JELE9BQU8sQ0FBQyxPQUFPLENBQUMsUUFBUSxDQUFDLFFBQVEsQ0FBQyxDQUFDO1lBQ25DLE9BQU8sSUFBSSxDQUFDO1FBQ2hCLENBQUM7UUFFTSxlQUFlLENBQUMsSUFBK0IsRUFBRSxRQUErQztZQUNuRyxNQUFNLFNBQVMsR0FBRyxJQUFJLENBQUMsYUFBYSxFQUFFLENBQUM7WUFDdkMsTUFBTSxPQUFPLEdBQUcsSUFBSSxPQUFPLENBQVUsT0FBTyxDQUFDLEVBQUU7Z0JBQzNDLE1BQU0sT0FBTyxHQUFHLElBQUksQ0FBQyxRQUFRLENBQUMsZUFBZSxDQUFDLEdBQUcsRUFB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